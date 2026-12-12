import { analyze, prepareRoutes } from './coverage';
import { compareIds, comparePaths } from './graph';
import { baseline, type Accessibility, type Scenario, type Snapshot, type Tier } from './model';

export interface OptimizationOptions {
  readonly tier: Tier;
  readonly threshold: number;
  readonly k: number;
  readonly budget?: number;
  readonly scenarios?: readonly Scenario[];
  readonly robust?: boolean;
  readonly minPriorityPopulation?: number;
  readonly candidateIds?: readonly string[];
  readonly includeComparison?: boolean;
}

export type OptimizationResult =
  | { status: 'infeasible'; evaluated_combinations: number; feasible_combinations: 0 }
  | {
    status: 'optimal'; method: 'exact_enumeration'; robust: boolean;
    selected_candidates: string[]; cost_units: number; evaluated_combinations: number; feasible_combinations: number;
    scenarios: { id: string; baseline_population: number; covered_population: number; additional_population: number; covered_villages: string[] }[];
    worst_case_population: number;
    comparison?: {
      alternatives: { ids: string[]; population: number; additional: number; cost: number }[];
      byScenario: { id: string; uncovered: string[]; overlapping: string[]; priorityPopulation: number }[];
    };
  };

export function optimize(snapshot: Snapshot, options: OptimizationOptions): OptimizationResult {
  const { tier, threshold, k, budget, robust = false, minPriorityPopulation = 0, scenarios = [baseline], candidateIds, includeComparison = false } = options;
  const candidates = [...(snapshot.candidates ?? [])].filter(candidate => candidate.feasible && (candidateIds === undefined || candidateIds.includes(candidate.id))).sort((a, b) => compareIds(a.id, b.id));
  if (!Number.isInteger(k) || k < 0 || k > 15 || candidates.length > 15) throw new Error('Exact demo limit is 15 feasible upgrades and k from 0 to 15');
  if (scenarios.length < 1 || scenarios.length > 12 || (!robust && scenarios.length !== 1)) throw new Error('Select one scenario, or 1–12 in robust mode');
  if ([budget ?? 0, minPriorityPopulation].some(value => !Number.isSafeInteger(value) || value < 0)) {
    throw new Error('Budget and priority floor must be nonnegative integers');
  }

  const villages = [...snapshot.villages].sort((a, b) => compareIds(a.id, b.id));
  const bits = new Map(villages.map((village, i) => [village.id, 1n << BigInt(i)]));
  const popCache = new Map([[0n, 0]]);
  const population = (mask: bigint) => {
    const previous = popCache.get(mask);
    if (previous !== undefined) return previous;
    const total = villages.reduce((sum, village) => sum + ((mask & bits.get(village.id)!) ? village.population : 0), 0);
    popCache.set(mask, total);
    return total;
  };
  const priorityMask = villages.reduce((mask, village) => village.priority_group ? mask | bits.get(village.id)! : mask, 0n);
  const coveredMask = (result: Accessibility) => result.rows.reduce(
    (mask, row) => row.status === 'confirmed_within' ? mask | bits.get(row.village_id)! : mask, 0n,
  );
  const cases = scenarios.map(scenario => {
    const roads = prepareRoutes(snapshot, scenario);
    const base = analyze(snapshot, tier, threshold, scenario, [], roads);
    return {
      id: scenario.id,
      baseline: coveredMask(base),
      baselinePopulation: base.confirmed_population,
      masks: candidates.map(candidate => coveredMask(analyze(snapshot, tier, threshold, scenario, [candidate.id], roads))),
    };
  });

  type Choice = { ids: string[]; cost: number; sets: bigint[]; coverage: number[]; worst: number; gain: bigint };
  let winner: Choice | undefined;
  const ranked: Choice[] = [];
  let evaluated = 0;
  let feasible = 0;
  function better(choice: Choice, current: Choice) {
    if (robust && choice.worst !== current.worst) return choice.worst > current.worst;
    if (choice.gain !== current.gain) return choice.gain > current.gain;
    return (choice.cost - current.cost || choice.ids.length - current.ids.length || comparePaths(choice.ids, current.ids)) < 0;
  }

  function enumerate(start: number, ids: string[], cost: number, sets: bigint[]) {
    evaluated++;
    if ((budget === undefined || cost <= budget) && sets.every(set => population(set & priorityMask) >= minPriorityPopulation)) {
      feasible++;
      const coverage = sets.map(population);
      const gain = coverage.reduce((sum, covered, i) => sum + BigInt(covered - cases[i].baselinePopulation), 0n);
      const choice = { ids, cost, sets, coverage, worst: Math.min(...coverage), gain };
      if (!winner || better(choice, winner)) winner = choice;
      if (includeComparison) {
        const aheadOf = ranked.findIndex(other => better(choice, other));
        ranked.splice(aheadOf === -1 ? ranked.length : aheadOf, 0, choice);
        if (ranked.length > 6) ranked.pop();
      }
    }
    if (ids.length >= k) return;
    for (let i = start; i < candidates.length; i++) {
      const candidate = candidates[i];
      enumerate(i + 1, [...ids, candidate.id], cost + candidate.cost_units, sets.map((set, j) => set | cases[j].masks[i]));
    }
  }
  enumerate(0, [], 0, cases.map(item => item.baseline));
  const best = winner;
  if (!best) return { status: 'infeasible', evaluated_combinations: evaluated, feasible_combinations: 0 };

  return {
    status: 'optimal', method: 'exact_enumeration', robust, selected_candidates: best.ids, cost_units: best.cost,
    evaluated_combinations: evaluated, feasible_combinations: feasible, worst_case_population: best.worst,
    ...(includeComparison ? { comparison: {
      alternatives: ranked.filter(choice => choice !== best).map(choice => ({
        ids: choice.ids, population: choice.worst, cost: choice.cost,
        additional: Math.min(...choice.coverage.map((population, i) => population - cases[i].baselinePopulation)),
      })),
      byScenario: cases.map((entry, index) => {
        const chosen = candidates.flatMap((candidate, i) => best.ids.includes(candidate.id) ? [entry.masks[i] & ~entry.baseline] : []);
        return { id: entry.id,
          uncovered: villages.filter(village => !(best.sets[index] & bits.get(village.id)!)).map(village => village.id),
          overlapping: villages.filter(village => chosen.filter(mask => mask & bits.get(village.id)!).length > 1).map(village => village.id),
          priorityPopulation: population(best.sets[index] & priorityMask),
        };
      }),
    } } : {}),
    scenarios: cases.map((item, index) => ({
      id: item.id,
      baseline_population: item.baselinePopulation,
      covered_population: best.coverage[index],
      additional_population: best.coverage[index] - item.baselinePopulation,
      covered_villages: villages.filter(village => best.sets[index] & bits.get(village.id)!).map(village => village.id),
    })),
  };
}

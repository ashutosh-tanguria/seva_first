import { buildGraph, compareIds, dijkstra } from './graph';
import {
  baseline, tiers, type AccessRow, type Accessibility, type AccessStatus, type FacilityRoute,
  type Scenario, type Snapshot, type Tier,
} from './model';
import { eligibility, facilityStates } from './readiness';
import { assertScenario } from './validation';

export function prepareRoutes(snapshot: Snapshot, scenario: Scenario = baseline) {
  assertScenario(snapshot, scenario);
  const graph = buildGraph(snapshot, scenario);
  return new Map(snapshot.villages.map(village => [village.id, dijkstra(graph, village.node)]));
}
type Routes = ReturnType<typeof prepareRoutes>;

function classify(limit: number, routes: readonly FacilityRoute[], hasFacilities: boolean) {
  const confirmed = routes.filter(route => route.eligibility === 'confirmed').slice(0, 3);
  const nearest = confirmed[0] ?? null;
  const potential = routes.find(route => route.eligibility !== 'ineligible') ?? null;
  let status: AccessStatus;
  let reason: string;
  if (nearest && nearest.seconds <= limit) {
    status = 'confirmed_within';
    reason = 'confirmed_route_within_threshold';
  } else if (potential && potential.seconds <= limit) {
    status = 'uncertain_within';
    reason = 'unverified_route_within_threshold';
  } else if (!hasFacilities) {
    status = reason = 'no_facility_records';
  } else if (!routes.length) {
    status = 'no_road_route';
    reason = 'no_reachable_facility_nodes';
  } else {
    status = 'no_confirmed_within';
    reason = nearest ? 'confirmed_route_beyond_threshold' : 'no_reachable_confirmed_facility';
  }
  return { status, reason, nearest_confirmed: nearest, nearest_potential: potential, confirmed_alternatives: confirmed };
}

export function analyze(
  snapshot: Snapshot, tier: Tier = 'asv', threshold = 30, scenario: Scenario = baseline,
  selected: readonly string[] = [], prepared?: Routes,
): Accessibility {
  if (!Object.hasOwn(tiers, tier) || !Number.isInteger(threshold) || threshold < 1 || threshold > 240) {
    throw new Error('Planning tier or threshold is invalid');
  }
  const candidates = new Map(snapshot.candidates?.filter(candidate => candidate.feasible).map(candidate => [candidate.id, candidate]));
  if (new Set(selected).size !== selected.length || selected.some(id => !candidates.has(id))) {
    throw new Error('Invalid selected candidates');
  }
  const upgrades = new Map(selected.map(id => {
    const candidate = candidates.get(id)!;
    return [candidate.facility_id, candidate.upgrades];
  }));
  const routesByVillage = prepared ?? prepareRoutes(snapshot, scenario);
  const states = Object.fromEntries(snapshot.facilities.map(f => [
    f.id, facilityStates(snapshot, f, scenario, upgrades.get(f.id) ?? []),
  ]));
  const counts: Partial<Record<AccessStatus, number>> = {};
  const people: Partial<Record<AccessStatus, number>> = {};
  let population = 0;
  let priorityPopulation = 0;
  let priorityCovered = 0;
  const rows: AccessRow[] = [...snapshot.villages].sort((a, b) => compareIds(a.id, b.id)).map(village => {
    const distances = routesByVillage.get(village.id)!;
    const routes = snapshot.facilities.flatMap(facility => {
      const path = distances.get(facility.node);
      return path ? [{ ...path, facility_id: facility.id, eligibility: eligibility(states[facility.id], tier) }] : [];
    }).sort((a, b) => a.seconds - b.seconds || compareIds(a.facility_id, b.facility_id));
    const classification = classify(threshold * 60, routes, snapshot.facilities.length > 0);
    const { status } = classification;
    counts[status] = (counts[status] ?? 0) + 1;
    people[status] = (people[status] ?? 0) + village.population;
    population += village.population;
    if (village.priority_group) {
      priorityPopulation += village.population;
      if (status === 'confirmed_within') priorityCovered += village.population;
    }
    return {
      village_id: village.id, population: village.population, priority_group: village.priority_group,
      ...classification, routes, reachable_facilities: routes.length,
    };
  });
  const confirmed = people.confirmed_within ?? 0;
  return {
    dataset_id: snapshot.dataset_id, as_of: snapshot.as_of, tier, threshold_minutes: threshold,
    scenario_id: scenario.id, selected_candidates: [...selected].sort(compareIds),
    total_population: population, total_villages: rows.length, confirmed_population: confirmed,
    potential_population: confirmed + (people.uncertain_within ?? 0),
    population_without_confirmed_coverage: population - confirmed,
    counts_by_status: counts, population_by_status: people, priority_population: priorityPopulation,
    priority_covered: priorityCovered, facility_effective_states: states, rows,
  };
}

import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import expected from '../../fixtures/expected-results.json';
import { datasets } from '../src/datasets';
import { analyze } from '../src/domain/coverage';
import { buildGraph, dijkstra } from '../src/domain/graph';
import { baseline, type Snapshot, type Tier } from '../src/domain/model';
import { optimize } from '../src/domain/optimization';
import { effective } from '../src/domain/readiness';
import { compareCoverage, planningReport } from '../src/domain/scenarios';
import { reportJson, villageCsv } from '../src/domain/reports';
import { validateSnapshot } from '../src/domain/validation';

const [atlas, hero, stockout, five] = datasets.map(dataset => dataset.snapshot);
const cases = datasets.flatMap(({ snapshot }) => Object.entries(expected[snapshot.dataset_id as keyof typeof expected]).map(
  ([caseId, value]) => ({ snapshot, caseId, value, title: `${snapshot.dataset_id}/${caseId}` }),
));

function compute(snapshot: Snapshot, caseId: string) {
  if (caseId.endsWith('-two')) {
    const robust = caseId === 'robust-two';
    return optimize(snapshot, { tier: 'asv', threshold: 30, k: 2, robust, scenarios: robust ? [baseline, ...snapshot.scenarios!] : [baseline] });
  }
  const [, tier, minutes, id] = /^(asv|advanced|renal)-(\d+)-(.+)$/.exec(caseId)!;
  return analyze(snapshot, tier as Tier, Number(minutes), snapshot.scenarios?.find(scenario => scenario.id === id) ?? baseline);
}

describe('P01 reference parity', () => {
  it.each(cases)('$title', ({ snapshot, caseId, value }) => {
    const result = compute(snapshot, caseId);
    if ('rows' in result) {
      const { rows, ...summary } = result;
      expect({ ...summary, villages: Object.fromEntries(rows.map(row => [row.village_id, row])) }).toMatchObject(value);
    } else expect(result).toEqual(value);
  });

  it('matches complete live Python results for every fixture case', () => {
    const script = `
import json, re, sys
from oracle.engine import analyze, optimize
results = []
for name, case in json.load(sys.stdin):
    with open(f'fixtures/{name}.json') as f:
        data = json.load(f)
    if case.endswith('-two'):
        robust = case == 'robust-two'
        results.append(optimize(data, robust=robust, scenarios=[{'id':'baseline'}]+data['scenarios'] if robust else None))
    else:
        tier, limit, case_id = re.fullmatch(r'(asv|advanced|renal)-(\\d+)-(.+)', case).groups()
        scenario = next((s for s in data['scenarios'] if s['id'] == case_id), None)
        results.append(analyze(data, tier, int(limit), scenario))
print(json.dumps(results))
`;
    const live = JSON.parse(execFileSync('python3', ['-c', script], {
      cwd: new URL('../../', import.meta.url), input: JSON.stringify(cases.map(({ snapshot, caseId }) => [snapshot.dataset_id, caseId])),
      encoding: 'utf8', maxBuffer: 4 * 1024 * 1024,
    }));
    cases.forEach(({ snapshot, caseId }, index) => {
      const clean = (key: string, value: unknown) => ['node_ids', 'routes'].includes(key) ? undefined : value;
      expect(JSON.parse(JSON.stringify(compute(snapshot, caseId), clean))).toEqual(live[index]);
    });
  });
});

describe('P01 edge cases and invariants', () => {
  it('preserves hero route times, ordered nodes, inclusive limit and bridge effect', () => {
    const row = analyze(hero).rows[0];
    expect(row.routes.map(route => route.seconds)).toEqual([900, 2100, 3900]);
    for (const route of row.routes) {
      route.edge_ids.forEach((id, i) => expect(hero.edges.find(edge => edge.id === id)).toMatchObject({
        from: route.node_ids[i], to: route.node_ids[i + 1],
      }));
    }
    expect(analyze(hero, 'asv', 34).rows[0].status).toBe('uncertain_within');
    expect(analyze(hero, 'asv', 35).rows[0].status).toBe('confirmed_within');
    expect(analyze(hero, 'asv', 30, hero.scenarios![0]).rows[0].routes.map(route => route.seconds)).toEqual([900]);
  });

  it('uses deterministic paths for equal-cost parallel routes, without implicit reverse arcs', () => {
    const graph = new Map([
      ['a', [{ id: 'z', to: 'b', seconds: 3 }, { id: 'a', to: 'b', seconds: 3 }]], ['b', []],
    ]);
    expect(dijkstra(graph, 'a').get('b')?.edge_ids).toEqual(['a']);
    expect(dijkstra(graph, 'b').has('a')).toBe(false);
    expect(() => dijkstra(graph, 'c')).toThrow(/origin/);
  });

  it('keeps freshness inclusive and treats stale, conflicting and missing provenance conservatively', () => {
    const asOf = '2026-12-12T00:00:00Z';
    const record = { state: 'unavailable', verified_at: '2026-11-12T00:00:00Z', source: 'fixture' } as const;
    expect(effective(record, asOf, 30)).toBe('unavailable');
    expect(effective(record, asOf, 29)).toBe('stale');
    expect(effective({ ...record, source: null }, asOf, 30)).toBe('unknown');
    expect(effective({ ...record, state: 'conflicting' }, asOf, 30)).toBe('conflicting');
    expect(() => effective({ ...record, verified_at: '2026-12-13T00:00:00Z' }, asOf, 30)).toThrow(/future/);
  });

  it('separates empty registry, disconnected roads, and ineligible facilities', () => {
    expect(analyze({ ...hero, facilities: [], scenarios: [], candidates: [] }).rows[0].status).toBe('no_facility_records');
    expect(analyze({ ...hero, edges: [], scenarios: [] }).rows[0].status).toBe('no_road_route');
    const after = analyze(stockout, 'asv', 30, stockout.scenarios![0]);
    expect(after.rows.find(row => row.village_id === 'V3')).toMatchObject({ status: 'no_confirmed_within', nearest_confirmed: null });
  });

  it('counts zero-population villages while conserving population and threshold monotonicity', () => {
    const sample = validateSnapshot({ ...atlas, villages: [{ ...atlas.villages[0], population: 0 }, ...atlas.villages.slice(1)] });
    const report = planningReport(sample, 'asv', 30);
    expect(report.current.total_villages).toBe(sample.villages.length);
    expect(Object.values(report.current.population_by_status).reduce((a, b) => a + b, 0)).toBe(report.current.total_population);
    expect(report.sensitivity.map(point => point.confirmed)).toEqual(report.sensitivity.map(point => point.confirmed).sort((a, b) => a - b));
  });

  it('composes failures with upgrades and leaves baseline reusable after reset', () => {
    const before = JSON.stringify(five);
    const mixed = { id: 'mixed', closed_facilities: ['PA'], failed_capabilities: { PB: ['power'] as const } };
    const result = analyze(five, 'asv', 30, mixed, ['A', 'B', 'C']);
    expect(result.facility_effective_states.PA.antivenom).toBe('unavailable');
    expect(result.facility_effective_states.PB.power).toBe('unavailable');
    expect(result.confirmed_population).toBe(6000);
    expect(JSON.stringify(five)).toBe(before);
    expect(analyze(five).confirmed_population).toBe(0);
  });

  it('never improves route times after closure or slowdown across deterministic edge samples', () => {
    const graph = buildGraph(atlas, baseline);
    for (const [i, village] of atlas.villages.entries()) {
      const closed = atlas.edges[(i * 13 + 5) % atlas.edges.length];
      const changed = buildGraph(atlas, { id: 'sample', closed_edges: [closed.id], speed_factors: { [closed.risk_group]: 137 } });
      const old = dijkstra(graph, village.node);
      for (const [node, route] of dijkstra(changed, village.node)) expect(route.seconds).toBeGreaterThanOrEqual(old.get(node)!.seconds);
    }
  });

  it('calculates unique pair gains, respects budget/equity and breaks ties stably', () => {
    expect([['A', 'B'], ['A', 'C'], ['B', 'C']].map(ids => analyze(five, 'asv', 30, baseline, ids).confirmed_population)).toEqual([14000, 10000, 15000]);
    const settings = { tier: 'asv', threshold: 30, k: 2 } as const;
    expect(optimize(five, { ...settings, budget: 1 })).toMatchObject({ selected_candidates: ['A'], worst_case_population: 9000 });
    expect(optimize(five, { ...settings, k: 0 })).toMatchObject({ selected_candidates: [], worst_case_population: 0 });
    expect(optimize(five, { ...settings, minPriorityPopulation: 20000 })).toMatchObject({ status: 'infeasible' });
    expect(optimize(five, { ...settings, robust: true, scenarios: [baseline, five.scenarios![0]] })).toMatchObject({
      selected_candidates: ['A', 'C'], worst_case_population: 10000,
    });
  });

  it('reports stockout transitions and exports the selected version, scope and planning assumptions', () => {
    const scenario = stockout.scenarios![0];
    const before = analyze(stockout);
    const report = planningReport(stockout, 'asv', 30, scenario);
    const delta = compareCoverage(before, report.current);
    expect(before.counts_by_status.confirmed_within).toBe(5);
    expect(report.current.counts_by_status.confirmed_within).toBe(2);
    expect(delta.newlyUnderserved).toHaveLength(3);
    expect(delta.disconnected).toHaveLength(0);
    expect(report.current.rows.find(row => row.village_id === 'V1')?.nearest_confirmed?.seconds).toBe(2400);
    expect(JSON.parse(reportJson(datasets[2], scenario, report))).toMatchObject({ mode: 'synthetic', dataset_version: 1, scenario_overlay: scenario });
    expect(villageCsv(datasets[2], report)).toContain('"synthetic","Clinical distribution locked","stockout-six","1"');
    expect(() => compareCoverage(before, analyze(hero))).toThrow(/same snapshot/);
  });
});

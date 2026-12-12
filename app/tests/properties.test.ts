import { describe, expect, it } from 'vitest';
import { datasets } from '../src/datasets';
import { baseline, type Scenario } from '../src/domain/model';
import { buildGraph, dijkstra } from '../src/domain/graph';
import { analyze } from '../src/domain/coverage';
import { optimize } from '../src/domain/optimization';
import { villageCsv } from '../src/domain/reports';
import { planningReport } from '../src/domain/scenarios';
import { makeLocalPackage, verify } from '../src/offline/package';

const atlas = datasets[0].snapshot;
const five = datasets[3].snapshot;
function random(seed: number) {
  return (max: number) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed % max;
  };
}

describe('Seeded invariant checks', () => {
  it('E01–E09 conserve population and coverage monotonicity through seeded road closures', () => {
    const choose = random(351);
    const network = buildGraph(atlas, baseline);
    const total = atlas.villages.reduce((sum, row) => sum + row.population, 0);
    for (let i = 0; i < 12; i++) {
      const source = atlas.villages[choose(atlas.villages.length)].node;
      const closed_edges = Array.from(new Set(Array.from({ length: 4 }, () => atlas.edges[choose(atlas.edges.length)].id)));
      const scenario: Scenario = { id: 'test', closed_edges };
      const before = dijkstra(network, source);
      const after = dijkstra(buildGraph(atlas, scenario), source);
      for (const [id, route] of after) expect(route.seconds).toBeGreaterThanOrEqual(before.get(id)!.seconds);
      const narrow = analyze(atlas, 'asv', 20, scenario);
      const wide = analyze(atlas, 'asv', 60, scenario);
      expect(narrow.total_population).toBe(total);
      expect(Object.values(narrow.population_by_status).reduce((sum, value) => sum + value, 0)).toBe(total);
      expect(narrow.confirmed_population).toBeLessThanOrEqual(wide.confirmed_population);
      expect(wide.confirmed_population).toBeLessThanOrEqual(wide.potential_population);
      for (const row of wide.rows.filter(row => row.status === 'confirmed_within')) {
        expect(row.nearest_confirmed?.eligibility).toBe('confirmed');
        expect(row.nearest_confirmed!.seconds).toBeLessThanOrEqual(3600);
      }
    }
  });

  it('E06/E07 reports unique alternative coverage, remaining villages and overlapping catchments', () => {
    const result = optimize(five, { tier: 'asv', threshold: 30, k: 2, includeComparison: true });
    expect(result).toMatchObject({
      status: 'optimal', selected_candidates: ['B', 'C'], worst_case_population: 15000,
      comparison: {
        alternatives: expect.arrayContaining([expect.objectContaining({ ids: ['A', 'B'], population: 14000 }),
          expect.objectContaining({ ids: ['A', 'C'], population: 10000 })]),
        byScenario: [expect.objectContaining({ uncovered: [] })],
      },
    });
    expect(optimize(five, { tier: 'asv', threshold: 30, k: 2, candidateIds: ['A', 'C'] }))
      .toMatchObject({ status: 'optimal', selected_candidates: ['A', 'C'] });
  });

  it('E27 escapes CSV formulas before quoting user-facing fields', () => {
    const report = planningReport(five, 'asv', 30, { id: '=sample-formula' });
    expect(villageCsv(datasets[3], report)).toContain(`"'=sample-formula"`);
  });

  it('E19 rejects a correctly hashed package with altered directory identities', async () => {
    const trusted = await makeLocalPackage(atlas, 2);
    await expect(verify(trusted)).resolves.toMatchObject({ manifest: { version: 2 } });
    await expect(makeLocalPackage({
      ...atlas, facilities: atlas.facilities.map((facility, index) => index ? facility : { ...facility, name: 'Unlisted facility' }),
    }, 2)).rejects.toThrow('outside the synthetic directory');
  });
});

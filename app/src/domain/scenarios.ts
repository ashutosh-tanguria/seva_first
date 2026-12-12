import { analyze, prepareRoutes } from './coverage';
import { baseline, type Accessibility, type Scenario, type Snapshot, type Tier } from './model';

export function compareCoverage(before: Accessibility, after: Accessibility) {
  if (before.dataset_id !== after.dataset_id || before.as_of !== after.as_of ||
      before.threshold_minutes !== after.threshold_minutes || before.tier !== after.tier ||
      before.rows.length !== after.rows.length ||
      before.rows.some((row, index) => row.village_id !== after.rows[index].village_id || row.population !== after.rows[index].population)) {
    throw new Error('Scenario comparison requires the same snapshot, tier and threshold');
  }
  const villages = before.rows.map((old, index) => {
    const current = after.rows[index];
    const previousTime = old.nearest_confirmed?.seconds;
    const currentTime = current.nearest_confirmed?.seconds;
    const currentIds = new Set(current.routes.filter(route => route.eligibility === 'confirmed').map(route => route.facility_id));
    return {
      village: old.village_id,
      before: old.status,
      after: current.status,
      changeSeconds: previousTime === undefined || currentTime === undefined ? null : currentTime - previousTime,
      lostFacilities: old.routes.filter(route => route.eligibility === 'confirmed' && !currentIds.has(route.facility_id)).map(route => route.facility_id),
    };
  });
  return {
    confirmedPopulationDelta: after.confirmed_population - before.confirmed_population,
    newlyUnderserved: villages.filter(row => row.before === 'confirmed_within' && row.after !== 'confirmed_within'),
    newlyCovered: villages.filter(row => row.before !== 'confirmed_within' && row.after === 'confirmed_within'),
    disconnected: villages.filter(row => row.after === 'no_road_route'),
    villages,
  };
}

export function planningReport(snapshot: Snapshot, tier: Tier, threshold: number, scenario: Scenario = baseline, selected: readonly string[] = []) {
  const roads = prepareRoutes(snapshot, scenario);
  const current = analyze(snapshot, tier, threshold, scenario, selected, roads);
  const base = scenario === baseline && selected.length === 0 ? current : analyze(snapshot, tier, threshold);
  const sensitivity = [...new Set([20, 30, 45, 60, threshold])].sort((a, b) => a - b).map(minutes => {
    const result = minutes === threshold ? current : analyze(snapshot, tier, minutes, scenario, selected, roads);
    return { minutes, confirmed: result.confirmed_population, additionalUncertain: result.potential_population - result.confirmed_population };
  });
  const tiers = {
    asv: tier === 'asv' ? current : analyze(snapshot, 'asv', 30, scenario, selected, roads),
    advanced: tier === 'advanced' ? current : analyze(snapshot, 'advanced', 60, scenario, selected, roads),
    renal: tier === 'renal' ? current : analyze(snapshot, 'renal', 60, scenario, selected, roads),
  };
  return { current, base, comparison: compareCoverage(base, current), sensitivity, tiers };
}

import { capabilities, type DatasetVersion, type Scenario } from './model';
import type { OptimizationResult } from './optimization';
import type { planningReport } from './scenarios';

type Report = ReturnType<typeof planningReport>;

export function reportJson(dataset: DatasetVersion, scenario: Scenario, report: Report, optimization?: OptimizationResult) {
  return JSON.stringify({
    mode: 'synthetic', notice: 'Synthetic demonstration. Clinical distribution locked.',
    dataset_id: dataset.snapshot.dataset_id, dataset_version: dataset.version, snapshot_as_of: dataset.snapshot.as_of,
    snapshot_digest: dataset.digest, provenance: dataset.source, scenario_overlay: scenario, optimization, ...report,
  }, null, 2) + '\n';
}

function csvCell(value: string | number) {
  const text = String(value);
  const safe = typeof value === 'string' && /^[\s]*[=+\-@]|^[\t\r]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function villageCsv(dataset: DatasetVersion, report: Report) {
  const analysis = report.current;
  const header = ['mode', 'notice', 'dataset', 'version', 'as_of', 'sha256', 'provenance', 'scenario', 'upgrades', 'tier', 'limit_minutes', 'village_id',
    'population', 'status', 'nearest_confirmed', 'travel_seconds'];
  const rows = analysis.rows.map(row => [
    'synthetic', 'Clinical distribution locked', analysis.dataset_id, dataset.version, analysis.as_of, dataset.digest ?? '', dataset.source ?? '', analysis.scenario_id,
    analysis.selected_candidates.join(', '), analysis.tier, analysis.threshold_minutes, row.village_id, row.population,
    row.status, row.nearest_confirmed?.facility_id ?? '', row.nearest_confirmed?.seconds ?? '',
  ]);
  return [header, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

export function facilityCsv(dataset: DatasetVersion, report: Report) {
  const analysis = report.current;
  const header = ['mode', 'notice', 'dataset', 'version', 'as_of', 'sha256', 'provenance', 'scenario', 'upgrades', 'facility_id',
    'facility_name', 'capability', 'recorded_state', 'baseline_effective', 'scenario_effective', 'observed_at', 'verification_source'];
  const rows = dataset.snapshot.facilities.flatMap(facility => capabilities.map(capability => {
    const record = facility.capabilities[capability];
    return ['synthetic', 'Clinical distribution locked', analysis.dataset_id, dataset.version, analysis.as_of,
      dataset.digest ?? '', dataset.source ?? '', analysis.scenario_id, analysis.selected_candidates.join(', '),
      facility.id, facility.name, capability, record.state, report.base.facility_effective_states[facility.id][capability],
      analysis.facility_effective_states[facility.id][capability], record.verified_at ?? '', record.source ?? ''];
  }));
  return [header, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

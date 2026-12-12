import type { DatasetVersion, Scenario } from './model';
import type { planningReport } from './scenarios';

type Report = ReturnType<typeof planningReport>;

export function reportJson(dataset: DatasetVersion, scenario: Scenario, report: Report) {
  return JSON.stringify({
    mode: 'synthetic', notice: 'Synthetic demonstration. Clinical distribution locked.',
    dataset_id: dataset.snapshot.dataset_id, dataset_version: dataset.version, snapshot_as_of: dataset.snapshot.as_of,
    scenario_overlay: scenario, ...report,
  }, null, 2) + '\n';
}

function csvCell(value: string | number) {
  const text = String(value);
  const safe = typeof value === 'string' && /^[\s]*[=+\-@]|^[\t\r]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function villageCsv(dataset: DatasetVersion, report: Report) {
  const analysis = report.current;
  const header = ['mode', 'notice', 'dataset', 'version', 'as_of', 'scenario', 'upgrades', 'tier', 'limit_minutes', 'village_id',
    'population', 'status', 'nearest_confirmed', 'travel_seconds'];
  const rows = analysis.rows.map(row => [
    'synthetic', 'Clinical distribution locked', analysis.dataset_id, dataset.version, analysis.as_of, analysis.scenario_id,
    analysis.selected_candidates.join(', '), analysis.tier, analysis.threshold_minutes, row.village_id, row.population,
    row.status, row.nearest_confirmed?.facility_id ?? '', row.nearest_confirmed?.seconds ?? '',
  ]);
  return [header, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

import type { DatasetVersion, Scenario } from '../domain/model';
import type { OptimizationResult } from '../domain/optimization';
import { facilityCsv, reportJson, villageCsv } from '../domain/reports';
import type { Report } from './Inspector';
import { Icon, number, percent, scenarioLabel, statusLabels, tierLabels } from './presentation';

function download(name: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ReportPanel({ dataset, scenario, report, setLimit, exports = false, optimization }: {
  dataset: DatasetVersion; scenario: Scenario; report: Report; setLimit: (limit: number) => void; exports?: boolean; optimization?: OptimizationResult;
}) {
  const result = report.current;
  const prefix = `synthetic-${result.dataset_id}-v${dataset.version}-${scenario.id}-${result.tier}-${result.threshold_minutes}min`;
  function printReport() {
    document.body.classList.add('print-planning');
    window.addEventListener('afterprint', () => document.body.classList.remove('print-planning'), { once: true });
    window.print();
  }
  return <section className={`panel work-panel report-panel ${exports ? 'printable-planning-report' : ''}`} aria-label="Coverage sensitivity">
    <div className="work-heading">
      <div><h2>Coverage by planning limit</h2><p className="small">Confirmed and additional uncertain residents · {number.format(result.total_population)} total</p></div>
      {exports && <div className="export-actions">
        <button className="button subtle" onClick={() => download(`${prefix}.csv`, villageCsv(dataset, report), 'text/csv')}><Icon name="download" size={16} /> Village CSV</button>
        <button className="button subtle" onClick={() => download(`${prefix}-facilities.csv`, facilityCsv(dataset, report), 'text/csv')}>Facility CSV</button>
        <button className="button subtle" onClick={printReport}>Print report</button>
        <button className="button subtle" onClick={() => download(`${prefix}.json`, reportJson(dataset, scenario, report, optimization), 'application/json')}><Icon name="download" size={16} /> Planning JSON</button>
      </div>}
    </div>
    {exports && <div className="report-context">
      <strong>Synthetic demonstration · Clinical distribution locked</strong>
      <p className="small">{result.dataset_id} · v{dataset.version} · {dataset.source} · {result.as_of} · {tierLabels[result.tier]} · {result.threshold_minutes} min</p>
      <p>{scenario.id === 'baseline' && !result.selected_candidates.length ? 'Baseline' : `Hypothetical · ${scenarioLabel(scenario.id)}`}
        {result.selected_candidates.length > 0 && ` · Upgrades ${result.selected_candidates.join(' + ')}`}</p>
      <p className="small report-digest">SHA-256 {dataset.digest ?? 'Unavailable'}</p>
      <dl className="offline-facts">
        <div><dt>Baseline → modelled unique residents with confirmed access</dt><dd>{number.format(report.base.confirmed_population)} → {number.format(result.confirmed_population)}</dd></div>
        <div><dt>Population outside confirmed coverage</dt><dd>{number.format(result.population_without_confirmed_coverage)}</dd></div>
        <div><dt>Additional uncertain population within limit</dt><dd>{number.format(result.potential_population - result.confirmed_population)}</dd></div>
        <div><dt>Priority group covered / total</dt><dd>{number.format(result.priority_covered)} / {number.format(result.priority_population)}</dd></div>
        <div><dt>Villages without a road route</dt><dd>{result.counts_by_status.no_road_route ?? 0}</dd></div>
        <div><dt>Stale baseline capability records</dt><dd>{Object.values(report.base.facility_effective_states).flatMap(Object.values).filter(value => value === 'stale').length}</dd></div>
      </dl>
      {optimization?.status === 'optimal' && <p><strong>Exact optimizer reviewed</strong> · {optimization.selected_candidates.join(' + ') || 'Zero upgrades'} ·
        {' '}{number.format(optimization.worst_case_population)} unique residents in {optimization.robust ? 'the worst evaluated case' : 'the evaluated case'}</p>}
      <details><summary>Village access register ({result.rows.length})</summary>
        <table className="scenario-results"><thead><tr><th>Village</th><th>Population</th><th>Access status</th></tr></thead>
          <tbody>{result.rows.map(row => <tr key={row.village_id}><td>{row.village_id}</td><td>{number.format(row.population)}</td>
            <td>{statusLabels[row.status]}</td></tr>)}</tbody></table>
      </details>
    </div>}
    <div className="sensitivity">
      {report.sensitivity.map(point => {
        const confirmed = point.confirmed / result.total_population;
        const uncertain = point.additionalUncertain / result.total_population;
        return <button key={point.minutes} className="sensitivity-row" aria-pressed={result.threshold_minutes === point.minutes}
          aria-label={`${point.minutes} minutes, ${number.format(point.confirmed)} confirmed residents, ${number.format(point.additionalUncertain)} additional uncertain residents`}
          onClick={() => setLimit(point.minutes)}>
          <strong>{point.minutes} min</strong>
          <span className="chart-track"><span className="confirmed-bar" style={{ width: `${confirmed * 100}%` }} /><span className="uncertain-bar" style={{ width: `${uncertain * 100}%` }} /></span>
          <span>{percent.format(confirmed)}</span>
        </button>;
      })}
    </div>
    <div className="chart-key"><span><i className="legend-dot confirmed_within" /> Confirmed</span><span><i className="legend-dot uncertain_within" /> Additional uncertain</span></div>
  </section>;
}

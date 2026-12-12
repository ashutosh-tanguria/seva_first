import type { DatasetVersion, Scenario } from '../domain/model';
import { reportJson, villageCsv } from '../domain/reports';
import type { Report } from './Inspector';
import { Icon, number, percent } from './presentation';

function download(name: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ReportPanel({ dataset, scenario, report, setLimit, exports = false }: {
  dataset: DatasetVersion; scenario: Scenario; report: Report; setLimit: (limit: number) => void; exports?: boolean;
}) {
  const result = report.current;
  const prefix = `synthetic-${result.dataset_id}-v${dataset.version}-${scenario.id}-${result.tier}-${result.threshold_minutes}min`;
  return <section className="panel work-panel report-panel" aria-label="Coverage sensitivity">
    <div className="work-heading">
      <div><h2>Coverage by planning limit</h2><p className="small">Confirmed and additional uncertain residents · {number.format(result.total_population)} total</p></div>
      {exports && <div className="export-actions">
        <button className="button subtle" onClick={() => download(`${prefix}.csv`, villageCsv(dataset, report), 'text/csv')}><Icon name="download" size={16} /> Village CSV</button>
        <button className="button subtle" onClick={() => download(`${prefix}.json`, reportJson(dataset, scenario, report), 'application/json')}><Icon name="download" size={16} /> Planning JSON</button>
      </div>}
    </div>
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

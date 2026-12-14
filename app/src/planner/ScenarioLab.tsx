import { useState, type FormEvent } from 'react';
import { baseline, capabilities, type Capability, type Scenario, type Snapshot } from '../domain/model';
import type { Report } from './Inspector';
import { capabilityLabels, Icon, number, percent, scenarioLabel } from './presentation';

const changes = {
  capability: 'Capability failure',
  facility: 'Facility closure',
  edge: 'Directed road closure',
  group: 'Shared road or bridge closure',
  slowdown: 'Shared road or bridge slowdown',
} as const;
type Change = keyof typeof changes;

export function ScenarioLab({ snapshot, scenario, report, change, preview }: {
  snapshot: Snapshot; scenario: Scenario; report: Report | null; change: (scenario: Scenario) => void; preview: () => void;
}) {
  const [kind, setKind] = useState<Change>('capability');
  const [capability, setCapability] = useState<Capability>('antivenom');
  const groups = [...new Set(snapshot.edges.map(edge => edge.risk_group).filter(Boolean))].sort();
  const targets = kind === 'capability' || kind === 'facility'
    ? snapshot.facilities.map(f => [f.id, f.name])
    : kind === 'edge' ? snapshot.edges.map(edge => [edge.id, `${edge.from} → ${edge.to}`])
      : groups.map(group => [group, scenarioLabel(group)]);
  const [target, setTarget] = useState('');
  const [factor, setFactor] = useState(140);
  const active = targets.some(([id]) => id === target) ? target : targets[0]?.[0];
  function add(event: FormEvent) {
    event.preventDefault();
    if (!active) return;
    const custom = { ...scenario, id: 'custom' };
    if (kind === 'capability') {
      const failed = scenario.failed_capabilities ?? {};
      change({ ...custom, failed_capabilities: { ...failed, [active]: [...new Set([...(failed[active] ?? []), capability])] } });
    }
    if (kind === 'facility') change({ ...custom, closed_facilities: [...new Set([...(scenario.closed_facilities ?? []), active])] });
    if (kind === 'edge') change({ ...custom, closed_edges: [...new Set([...(scenario.closed_edges ?? []), active])] });
    if (kind === 'group') change({ ...custom, closed_risk_groups: [...new Set([...(scenario.closed_risk_groups ?? []), active])] });
    if (kind === 'slowdown') change({ ...custom, speed_factors: { ...scenario.speed_factors, [active]: factor } });
  }
  const changed = scenario.id !== 'baseline';
  const provisions: { key: string; label: string; remove: () => void }[] = [
    ...(scenario.closed_facilities ?? []).map(id => ({
      key: `fac:${id}`, label: `${id} facility closed`,
      remove: () => change({ ...scenario, id: 'custom', closed_facilities: (scenario.closed_facilities ?? []).filter(x => x !== id) }),
    })),
    ...(scenario.closed_edges ?? []).map(id => ({
      key: `edge:${id}`, label: `${id} directed segment closed`,
      remove: () => change({ ...scenario, id: 'custom', closed_edges: (scenario.closed_edges ?? []).filter(x => x !== id) }),
    })),
    ...(scenario.closed_risk_groups ?? []).map(id => ({
      key: `grp:${id}`, label: `${scenarioLabel(id)} closed`,
      remove: () => change({ ...scenario, id: 'custom', closed_risk_groups: (scenario.closed_risk_groups ?? []).filter(x => x !== id) }),
    })),
    ...Object.entries(scenario.failed_capabilities ?? {}).flatMap(([id, list]) => list.map(key => ({
      key: `cap:${id}:${key}`, label: `${id} · ${capabilityLabels[key]} failure`,
      remove: () => {
        const nextList = list.filter(x => x !== key);
        const failed = { ...(scenario.failed_capabilities ?? {}) };
        if (nextList.length) failed[id] = nextList; else delete failed[id];
        change({ ...scenario, id: 'custom', failed_capabilities: failed });
      },
    }))),
    ...Object.entries(scenario.speed_factors ?? {}).map(([id, value]) => ({
      key: `spd:${id}`, label: `${scenarioLabel(id)} · ${value}% of baseline travel time`,
      remove: () => {
        const factors = { ...(scenario.speed_factors ?? {}) };
        delete factors[id];
        change({ ...scenario, id: 'custom', speed_factors: factors });
      },
    })),
  ];
  return <section className="panel work-panel scenario-lab" aria-label="Scenario controls">
    <div className="work-heading"><h2>Build a disruption</h2>
      <button className="button subtle" disabled={!changed} onClick={() => change(baseline)}><Icon name="reset" size={16} /> Reset baseline</button>
    </div>
    <div className="scenario-setup">
      <div className="form-grid">
      <label>Scenario preset<select value={scenario.id} onChange={event => change(snapshot.scenarios?.find(s => s.id === event.target.value) ?? baseline)}>
        <option value="baseline">Baseline</option>
        {snapshot.scenarios?.map(option => <option key={option.id} value={option.id}>{scenarioLabel(option.id)}</option>)}
        {scenario.id === 'custom' && <option value="custom">Custom disruption</option>}
      </select></label>
    </div>
    <form className="form-grid" onSubmit={add}>
      <label>Disruption<select aria-label="Disruption" value={kind} onChange={event => setKind(event.target.value as Change)}>
        {Object.entries(changes).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      <label>Target<select aria-label="Target" value={active ?? ''} onChange={event => setTarget(event.target.value)} disabled={!active}>
        {!active && <option value="">No matching targets</option>}
        {targets.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      {kind === 'capability' && <label>Capability<select value={capability} onChange={event => setCapability(event.target.value as Capability)}>
        {capabilities.map(key => <option key={key} value={key}>{capabilityLabels[key]}</option>)}
      </select></label>}
      {kind === 'slowdown' && <label>Travel time (%)<input type="number" min="100" max="1000" step="1" required value={factor} onChange={event => setFactor(Number(event.target.value))} /></label>}
      <button className="button primary" type="submit" disabled={!active}>Add disruption</button>
    </form></div>
    {provisions.length > 0 && <ul className="disruptions">{provisions.map(item => <li key={item.key}><span>{item.label}</span>{' '}
      <button type="button" className="text-button remove-disruption" aria-label={`Remove ${item.label}`} onClick={item.remove}>Remove</button>
    </li>)}</ul>}
    {report && <section className="scenario-impact" aria-label="Impact comparison">
      <div className="scenario-impact-heading"><div><div className="eyebrow">Impact comparison</div><h3>Residents in confirmed coverage</h3></div>
        {changed && <button className="button subtle" onClick={preview}>Show on coverage map <Icon name="arrow" size={15} /></button>}
      </div>
      <div className="scenario-measures">{([['Baseline', report.base], [changed ? 'Disruption active' : 'Current model', report.current]] as const).map(([label, analysis]) => {
        const ratio = analysis.confirmed_population / analysis.total_population;
        return <div className="scenario-measure" key={label}>
          <div><span>{label}</span><strong>{number.format(analysis.confirmed_population)} <small>· {percent.format(ratio)}</small></strong></div>
          <meter aria-label={label + ' resident coverage'} min={0} max={analysis.total_population} value={analysis.confirmed_population} />
        </div>;
      })}</div>
      <div className="comparison"><span><strong>{report.base.counts_by_status.confirmed_within ?? 0} → {report.current.counts_by_status.confirmed_within ?? 0}</strong> villages with confirmed access</span>
      <span><strong>{number.format(report.comparison.confirmedPopulationDelta)}</strong> change in residents covered</span>
      <span><strong>{report.comparison.newlyUnderserved.length}</strong> newly outside confirmed coverage</span>
      <span><strong>{report.comparison.disconnected.length}</strong> without a modelled road route</span>
      </div>
      {changed && <p className="small scenario-plain-note">
        Hypothetical model only: {report.comparison.newlyUnderserved.length === 0
          ? 'no additional villages lose confirmed coverage under this change.'
          : `${report.comparison.newlyUnderserved.length} ${report.comparison.newlyUnderserved.length === 1 ? 'village loses' : 'villages lose'} confirmed coverage (${number.format(Math.abs(report.comparison.confirmedPopulationDelta))} fewer residents covered).`}
        {' '}Published community records are unaffected.
      </p>}
      {!!report.comparison.newlyUnderserved.length && <details className="affected-villages">
        <summary>Villages losing confirmed coverage</summary>
        <ul>{report.comparison.newlyUnderserved.map(row => <li key={row.village}>
          {snapshot.villages.find(village => village.id === row.village)?.name ?? row.village}
        </li>)}</ul>
      </details>}
    </section>}
  </section>;
}

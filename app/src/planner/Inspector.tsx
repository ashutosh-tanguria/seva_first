import { capabilities, type FacilityRoute, type Snapshot, type Tier } from '../domain/model';
import type { planningReport } from '../domain/scenarios';
import {
  capabilityLabels, date, Icon, minutes, number, stateLabels, statusLabels, tierDefaults, tierLabels,
} from './presentation';
import type { Selection } from './RoadMap';

export type Report = ReturnType<typeof planningReport>;

const reasons: Record<string, string> = {
  confirmed_route_within_threshold: 'At least one facility meets the dated readiness criteria within the selected limit.',
  unverified_route_within_threshold: 'A facility is reachable within the limit, but its capability records leave coverage uncertain.',
  confirmed_route_beyond_threshold: 'A confirmed facility is reachable beyond the selected planning limit.',
  no_reachable_confirmed_facility: 'Road access exists, but no reachable facility meets the confirmed readiness criteria.',
  no_reachable_facility_nodes: 'The current graph has no traversable path to any facility node.',
  no_facility_records: 'This snapshot has no facility records.',
};

export function Inspector({ snapshot, report, selection, route, selectRoute, manageScenarios, published }: {
  snapshot: Snapshot; report: Report; selection: Selection; route?: FacilityRoute;
  selectRoute: (id: string) => void; manageScenarios: () => void; published: boolean;
}) {
  const current = report.current;
  const facilityName = (id: string) => snapshot.facilities.find(facility => facility.id === id)!.name;
  if (selection.kind === 'facility') {
    const facility = snapshot.facilities.find(f => f.id === selection.id)!;
    const states = (published ? report.base : current).facility_effective_states[facility.id];
    return <aside className="inspector panel" aria-label="Facility inspector">
      <div className="inspector-heading">
        <span className="eyebrow"><Icon name="facilities" size={15} /> Facility inspector</span>
        <h2>{facility.name}</h2>
        <p>{facility.type} <span>·</span> {facility.id}</p>
      </div>
      <div className="inspector-body">
        <h3>Capability records</h3>
        <p className="small">Effective on {date.format(new Date(snapshot.as_of))} · synthetic observations</p>
        <dl className="capabilities">
          {capabilities.map(key => {
            const record = facility.capabilities[key];
            const altered = !published && (current.scenario_id !== 'baseline' || current.selected_candidates.length > 0);
            const overlay = altered && report.base.facility_effective_states[facility.id][key] !== states[key];
            return <div key={key}>
              <dt>{capabilityLabels[key]}</dt>
              <dd><span className={`state-text ${states[key]}`}>{overlay ? `Modelled ${states[key]}` : stateLabels[states[key]]}</span>
                <small>{record.verified_at ? date.format(new Date(record.verified_at)) : 'No dated observation'}
                  {record.source && <> · {record.source}</>}</small>
              </dd>
            </div>;
          })}
        </dl>
        <button className="button subtle" onClick={manageScenarios}>Open scenario lab <Icon name="arrow" size={15} /></button>
      </div>
    </aside>;
  }
  const village = snapshot.villages.find(item => item.id === selection.id)!;
  const row = current.rows.find(item => item.village_id === village.id)!;
  const alternative = row.confirmed_alternatives.filter(item => item.facility_id !== row.nearest_confirmed?.facility_id);
  const uncertain = row.nearest_potential?.eligibility === 'uncertain' ? row.nearest_potential : undefined;
  return <aside className="inspector panel" aria-label="Village inspector">
    <div className="inspector-heading">
      <span className="eyebrow"><Icon name="villages" size={15} /> Village inspector</span>
      <h2>{village.name}</h2>
      <p>{village.id} <span>·</span> {number.format(village.population)} residents{village.priority_group && <> <span>·</span> Priority group</>}</p>
    </div>
    <div className="inspector-body">
      <div className={`coverage-note ${row.status}`}>
        <strong>{statusLabels[row.status]}</strong>
        <p>{reasons[row.reason]}</p>
      </div>
      <div className="inspector-section">
        <h3>Nearest confirmed facility</h3>
        {row.nearest_confirmed ? <button className="route-row primary-route" aria-pressed={route?.facility_id === row.nearest_confirmed.facility_id}
          onClick={() => selectRoute(row.nearest_confirmed!.facility_id)}>
          <strong>{facilityName(row.nearest_confirmed.facility_id)}</strong>
          <b>{minutes(row.nearest_confirmed.seconds)}</b>
        </button> : <p className="small">No reachable confirmed facility for this layer.</p>}
        {uncertain && <button className="route-row uncertain-route" aria-pressed={route?.facility_id === uncertain.facility_id} onClick={() => selectRoute(uncertain.facility_id)}>
          <span><strong>{facilityName(uncertain.facility_id)}</strong><small>Readiness uncertain</small></span>
          <b>{minutes(uncertain.seconds)}</b>
        </button>}
        {alternative.length > 0 && <details className="alternatives">
          <summary>{alternative.length} confirmed {alternative.length === 1 ? 'alternative' : 'alternatives'}</summary>
          {alternative.map(item => <button key={item.facility_id} className="route-row" aria-pressed={route?.facility_id === item.facility_id}
            onClick={() => selectRoute(item.facility_id)}>
            <span>{facilityName(item.facility_id)}</span><b>{minutes(item.seconds)}</b>
          </button>)}
        </details>}
        {route && <details className="route-details">
          <summary className="small route-count">{route.edge_ids.length} directed road {route.edge_ids.length === 1 ? 'segment' : 'segments'} · planning estimate ({minutes(route.seconds)})</summary>
          <p className="small route-path">Path nodes: {route.node_ids.join(' → ')}<br />Segments: {route.edge_ids.join(', ')}</p>
        </details>}
      </div>
      <div className="inspector-section tier-summary">
        <h3>Capability access</h3>
        {(Object.keys(tierLabels) as Tier[]).map(tier => {
          const status = report.tiers[tier].rows.find(item => item.village_id === village.id)!.status;
          return <div key={tier}>
            <span>{tierLabels[tier]} <small>{tier === current.tier ? current.threshold_minutes : tierDefaults[tier]} min</small></span>
            <span className={`tier-status ${status}`} title={statusLabels[status]}>
              {({ confirmed_within: 'Confirmed', uncertain_within: 'Uncertain', no_confirmed_within: 'Gap', no_road_route: 'No route', no_facility_records: 'No records' })[status]}
            </span>
          </div>;
        })}
      </div>
    </div>
    <p className="inspector-foot"><Icon name="info" size={15} /> Dated readiness records and modelled travel times are analytical planning estimates, not safe waiting limits or patient navigation.</p>
  </aside>;
}

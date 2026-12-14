import { useState, type FormEvent } from 'react';
import { baseline, type Scenario, type Snapshot, type Tier } from '../domain/model';
import type { OptimizationResult } from '../domain/optimization';
import type { OptimizeJob } from '../domain/planner.worker';
import { usePlannerJob } from '../usePlannerJob';
import { capabilityLabels, Icon, number, scenarioLabel } from './presentation';

export function OptimizationPanel({ snapshot, tier, threshold, scenario, apply }: {
  snapshot: Snapshot; tier: Tier; threshold: number; scenario: Scenario;
  apply: (scenario: Scenario, selected: readonly string[], review: Extract<OptimizationResult, { status: 'optimal' }>) => void;
}) {
  const [k, setK] = useState(String(Math.min(2, snapshot.candidates?.filter(candidate => candidate.feasible).length ?? 0)));
  const [budget, setBudget] = useState('');
  const [floor, setFloor] = useState('0');
  const [robust, setRobust] = useState(false);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [job, setJob] = useState<OptimizeJob | null>(null);
  const reply = usePlannerJob(job);
  const candidateContext = robust
    ? [baseline, ...(snapshot.scenarios ?? []), ...(scenario.id === 'custom' ? [scenario] : [])] : [scenario];
  function run(event: FormEvent) {
    event.preventDefault();
    setJob({ type: 'optimize', snapshot, options: {
      tier, threshold, k: Number(k), budget: budget === '' ? undefined : Number(budget), minPriorityPopulation: Number(floor),
      scenarios: candidateContext, robust, includeComparison: true,
      candidateIds: candidates.filter(candidate => !excluded.includes(candidate.id)).map(candidate => candidate.id),
    } });
  }
  const result = reply?.type === 'optimize' ? reply.value : null;
  const pending = job && !reply;
  const candidates = snapshot.candidates ?? [];
  return <section className="panel work-panel" aria-label="Resource optimizer">
    <div className="work-heading">
      <div><span className="eyebrow">Exact unique-population model</span><h2>Resource optimizer</h2></div>
    </div>
    {candidates.length ? <>
      <p className="small">Each village counts once, even when multiple upgrades reach it. Costs use illustrative units.</p>
      <details className="candidate-list"><summary>Candidate assumptions ({candidates.length})</summary>
        <ul>{candidates.map(item => <li key={item.id}><label className="checkbox">
          <input type="checkbox" aria-label={`Include candidate ${item.id}`} checked={item.feasible && !excluded.includes(item.id)}
            disabled={!item.feasible} onChange={event => {
              setExcluded(current => event.target.checked ? current.filter(id => id !== item.id) : [...current, item.id]);
              setJob(null);
            }} />
          <strong>{item.id}</strong> · {item.facility_id} · {item.upgrades.map(capability => capabilityLabels[capability]).join(', ')} · {item.cost_units} units
          {!item.feasible && ' · Excluded as infeasible'}</label></li>)}</ul>
      </details>
      <form className="form-grid" onSubmit={run} onChange={() => setJob(null)}>
        <label>Maximum upgrades<input type="number" min="0" max="15" required value={k} onChange={event => setK(event.target.value)} /></label>
        <label>Budget (demo units)<input type="number" min="0" max={Number.MAX_SAFE_INTEGER} placeholder="No limit" value={budget} onChange={event => setBudget(event.target.value)} /></label>
        <label>Priority residents floor<input type="number" min="0" max={Number.MAX_SAFE_INTEGER} required value={floor} onChange={event => setFloor(event.target.value)} /></label>
        <label className="checkbox"><input type="checkbox" checked={robust} onChange={event => setRobust(event.target.checked)} /> Robust across all fixture scenarios</label>
        {pending ? <button className="button subtle" type="button" onClick={() => setJob(null)}>Cancel calculation</button>
          : <button className="button primary" type="submit">Run exact model <Icon name="arrow" size={15} /></button>}
      </form>
      {pending && <p role="status" className="small">Evaluating feasible combinations…</p>}
      {reply?.type === 'error' && <p role="alert" className="error">{reply.message}</p>}
      {result?.status === 'infeasible' && <p role="status" className="error">No upgrade set satisfies the current budget and priority requirements.</p>}
      {result?.status === 'optimal' && <div className="optimization-result" aria-live="polite">
        <div><span className="eyebrow">Selected upgrades</span><h3>{result.selected_candidates.join(' + ') || 'Zero upgrades'}</h3>
          <p>{result.cost_units} demo cost units · {result.evaluated_combinations} combinations evaluated</p></div>
        <div><span className="eyebrow">{result.robust ? 'Worst-case coverage' : 'Modelled coverage'}</span>
          <h3>{number.format(result.worst_case_population)} residents</h3>
          <p>{result.robust ? 'Across the evaluated scenarios' : `+${number.format(result.scenarios[0].additional_population)} unique residents`}</p></div>
        <table className="scenario-results"><thead><tr><th>Scenario</th><th>Baseline</th><th>Modelled</th><th>Remaining</th></tr></thead>
          <tbody>{result.scenarios.map(item => <tr key={item.id}><td>{scenarioLabel(item.id)}</td>
            <td>{number.format(item.baseline_population)}</td><td>{number.format(item.covered_population)}</td>
            <td>{number.format(snapshot.villages.reduce((sum, village) => sum + village.population, 0) - item.covered_population)}</td>
          </tr>)}</tbody></table>
        {result.comparison && <div className="combination-comparison">
          <h4>Alternative combinations</h4>
          <table className="scenario-results"><thead><tr><th>Upgrades</th><th>{robust ? 'Worst case' : 'Unique coverage'}</th><th>Cost</th></tr></thead>
          <tbody>{result.comparison.alternatives.map(choice => <tr key={choice.ids.join('+')}>
            <td>{choice.ids.join(' + ') || 'Zero upgrades'}</td><td>{number.format(choice.population)}</td><td>{choice.cost}</td></tr>)}</tbody></table>
          {result.comparison.byScenario.map(row => <p key={row.id} className="small"><strong>{scenarioLabel(row.id)}</strong> ·
            {' '}{number.format(row.priorityPopulation)} priority residents covered · Remaining villages {row.uncovered.join(', ') || 'none'} ·
            {' '}New catchment overlaps {row.overlapping.join(', ') || 'none'}</p>)}
        </div>}
        <p className="small">Selected via exact enumeration (deterministic tie-break: higher coverage, lower cost, fewer upgrades, alphabetical ID). Assumes fixed illustrative cost units and synthetic road times; does not decide real-world procurement.</p>
        <button className="button subtle" onClick={() => apply(scenario, result.selected_candidates, result)}>Show upgrades on map <Icon name="arrow" size={15} /></button>
      </div>}
    </> : <p>No upgrade candidates in this dataset. Select Optimization / 5 villages to compare candidate overlaps.</p>}
  </section>;
}

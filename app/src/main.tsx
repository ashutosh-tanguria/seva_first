import { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { datasets } from './datasets';
import { baseline } from './domain/model';
import { usePlannerJob } from './usePlannerJob';
import './styles.css';

function App() {
  const [index, setIndex] = useState(0);
  const { snapshot, version } = datasets[index];
  const job = useMemo(() => ({ type: 'report', snapshot, tier: 'asv', threshold: 30, scenario: baseline, selected: [] } as const), [snapshot]);
  const reply = usePlannerJob(job);
  const nodes = new Map(snapshot.nodes.map(node => [node.id, node]));
  return <>
    <header><strong>Readiness Atlas</strong> <span>Synthetic demonstration • Clinical distribution locked</span></header>
    <main id="workspace">
      <nav aria-label="Planner"><a href="#workspace" aria-current="page">Map workspace</a></nav>
      <h1>Government planning</h1>
      <label>Dataset <select value={index} onChange={event => setIndex(Number(event.target.value))}>
        {datasets.map(({ label }, i) => <option key={label} value={i}>{label}</option>)}
      </select></label>
      <p>{snapshot.dataset_id} · {version} · As of {snapshot.as_of.slice(0, 10)}</p>
      <p role="status">{reply?.type === 'report' ? `Evaluated ${reply.value.current.total_villages} villages` : reply?.type === 'error' ? reply.message : 'Calculating road access…'}</p>
      <svg viewBox="0 0 100 100" role="img" aria-label="Schematic road network">
        {snapshot.edges.map(edge => {
          const from = nodes.get(edge.from)!;
          const to = nodes.get(edge.to)!;
          return <line key={edge.id} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />;
        })}
        {snapshot.villages.map(village => {
          const node = nodes.get(village.node)!;
          return <circle key={village.id} cx={node.x} cy={node.y} r="0.75" />;
        })}
      </svg>
      <p>Planning workspace · Schematic geography</p>
    </main>
  </>;
}

const root = createRoot(document.getElementById('root')!);
root.render(<App />);

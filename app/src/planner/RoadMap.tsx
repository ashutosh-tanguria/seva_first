import { useRef, type Dispatch, type KeyboardEvent, type PointerEvent, type SetStateAction } from 'react';
import type { Accessibility, FacilityRoute, Scenario, Snapshot } from '../domain/model';
import { eligibility } from '../domain/readiness';
import { Icon, statusLabels } from './presentation';

export type Selection = { kind: 'village' | 'facility'; id: string };
const width = 780;
const height = 475;
export const initialView = { x: 0, y: 0, scale: 1 };
type MapViewport = typeof initialView;
const symbols = {
  confirmed_within: '✓', uncertain_within: '?', no_confirmed_within: '−',
  no_road_route: '×', no_facility_records: '?',
};
const h = (y: number) => 23 + y * 4.26;
const w = (x: number) => 34 + x * 7.12;
export function RoadMap({ snapshot, analysis, scenario, selected, select, route, showRoads, statusFilter, view, setView }: {
  snapshot: Snapshot; analysis: Accessibility; scenario: Scenario; selected: Selection; select: (selection: Selection) => void;
  route: FacilityRoute | undefined; showRoads: boolean; statusFilter: string;
  view: MapViewport; setView: Dispatch<SetStateAction<MapViewport>>;
}) {
  const drag = useRef<{ cx: number; cy: number; x: number; y: number; ratio: number } | null>(null);
  const nodes = new Map(snapshot.nodes.map(node => [node.id, [w(node.x), h(node.y)] as const]));
  const isClosed = (id: string, group: string) => scenario.closed_edges?.includes(id) || scenario.closed_risk_groups?.includes(group) || false;
  const roads = new Map<string, { id: string; path: string; closed: boolean; bridge: boolean; x: number; y: number }>();
  for (const edge of snapshot.edges) {
    const [x1, y1] = nodes.get(edge.from)!;
    const [x2, y2] = nodes.get(edge.to)!;
    const closed = isClosed(edge.id, edge.risk_group);
    const key = JSON.stringify([[edge.from, edge.to].sort(), closed]);
    if (!roads.has(key)) roads.set(key, {
      id: edge.id, path: `M${x1} ${y1}L${x2} ${y2}`, closed, bridge: edge.risk_group.startsWith('bridge'),
      x: (x1 + x2) / 2, y: (y1 + y2) / 2,
    });
  }
  const bridges = [...roads.values()].filter(road => road.bridge);
  const riverX = bridges.length ? bridges.reduce((value, bridge) => value + bridge.x, 0) / bridges.length : null;
  const river = riverX === null ? '' : `M ${riverX - 26} -30 C ${riverX + 22} 120 ${riverX - 24} 230 ${riverX + 6} 336 S ${riverX - 10} 440 ${riverX + 10} 505`;
  const rows = new Map(analysis.rows.map(row => [row.village_id, row]));
  const extent = (x: number, y: number, scale: number) => ({
    x: Math.max(width * (1 - scale), Math.min(0, x)), y: Math.max(height * (1 - scale), Math.min(0, y)), scale,
  });
  function zoom(factor: number) {
    setView(previous => {
      const scale = Math.max(1, Math.min(3.5, previous.scale * factor));
      const ratio = scale / previous.scale;
      return extent(width / 2 - (width / 2 - previous.x) * ratio, height / 2 - (height / 2 - previous.y) * ratio, scale);
    });
  }
  function pointerDown(event: PointerEvent<SVGSVGElement>) {
    if (event.button !== 0 || view.scale === 1 || (event.target as Element).closest('[data-marker]')) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    drag.current = { cx: event.clientX, cy: event.clientY, ...view, ratio: width / bounds.width };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function pointerMove(event: PointerEvent<SVGSVGElement>) {
    const point = drag.current;
    if (point) setView(extent(point.x + (event.clientX - point.cx) * point.ratio, point.y + (event.clientY - point.cy) * point.ratio, view.scale));
  }
  function keyboard(event: KeyboardEvent<SVGGElement>, selection: Selection) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      select(selection);
    }
  }

  return <div className="map-frame">
    <svg className={view.scale > 1 ? 'map-svg zoomed' : 'map-svg'} viewBox={`0 0 ${width} ${height}`}
      role="group" aria-label="Schematic road network" onPointerDown={pointerDown} onPointerMove={pointerMove}
      onLostPointerCapture={() => { drag.current = null; }} onPointerUp={() => { drag.current = null; }}>
      <defs>
        <pattern id="parcels" width="78" height="62" patternUnits="userSpaceOnUse" patternTransform="rotate(-6)">
          <rect x="2" y="2" width="48" height="28" rx="3" fill="#dbe5ce" />
          <path d="M53 2h23v41l-23-9z" fill="#e2e8d7" />
          <path d="M2 33h48v27H2zM53 38l23 8v14H53z" fill="#ece9d4" />
        </pattern>
        <pattern id="map-grid" width="39" height="38" patternUnits="userSpaceOnUse">
          <path d="M39 0H0v38" stroke="#677d71" strokeOpacity=".20" fill="none" />
        </pattern>
        <marker id="route-arrow" markerWidth="8" markerHeight="8" refX="5" refY="4" orient="auto" markerUnits="userSpaceOnUse">
          <path d="M2 1l4 3-4 3" fill="none" stroke="#fffdf8" strokeWidth="1.3" />
        </marker>
      </defs>
      <rect width={width} height={height} fill="#edf0e4" />
      <g transform={`translate(${view.x} ${view.y}) scale(${view.scale})`}>
        <rect x="-60" y="-60" width={width + 120} height={height + 120} fill="url(#parcels)" opacity={snapshot.dataset_id === 'atlas-45' ? '.68' : '.35'} />
        <rect width={width} height={height} fill="url(#map-grid)" />
        {river && <g aria-label="Illustrative waterway">
          <path d={river} stroke="#cee3de" strokeWidth="43" fill="none" />
          <path d={river} stroke="#acd2d9" strokeWidth="25" fill="none" />
          <path d={river} stroke="#d1e9e7" strokeWidth="1.2" fill="none" />
        </g>}
        {showRoads && <>
          {[...roads.values()].filter(road => !road.closed).map(road => <path key={road.id} d={road.path} className="road-outline" />)}
          {[...roads.values()].filter(road => !road.closed).map(road => <path key={road.id} d={road.path} className="road" />)}
          {bridges.filter(bridge => !bridge.closed).map(bridge => <g key={bridge.id} transform={`translate(${bridge.x},${bridge.y})`}>
            <rect className="bridge" x="-9" y="-5" width="18" height="10" rx="2"><title>Shared bridge</title></rect>
            <path d="M-5-6v12M5-6v12" stroke="#527e80" strokeWidth="1" />
          </g>)}
          {snapshot.nodes.map(node => <circle key={node.id} cx={nodes.get(node.id)![0]} cy={nodes.get(node.id)![1]} r="2" fill="#8d9d91" />)}
        </>}
        {[...roads.values()].filter(road => road.closed).map(road => <path key={road.id} data-closed-edge={road.id} d={road.path} className="road-closed" />)}
        {route?.edge_ids.map((id, index) => {
          const [x1, y1] = nodes.get(route.node_ids[index])!;
          const [x2, y2] = nodes.get(route.node_ids[index + 1])!;
          const path = `M${x1} ${y1}L${(x1 + x2) / 2} ${(y1 + y2) / 2}L${x2} ${y2}`;
          return <g key={id} data-route-edge={id}>
            <path d={path} className="route-casing" />
            <path d={path} className={route.eligibility === 'confirmed' ? 'active-route' : 'active-route potential-route'} markerMid="url(#route-arrow)" />
          </g>;
        })}
        {snapshot.villages.map(village => {
          const [x, y] = nodes.get(village.node)!;
          const row = rows.get(village.id)!;
          const selection: Selection = { kind: 'village', id: village.id };
          const active = selected.kind === 'village' && selected.id === village.id;
          if (statusFilter && statusFilter !== row.status && !active) return null;
          const radius = Math.min(10.5, 4 + Math.sqrt(village.population) / 12);
          return <g role="button" tabIndex={0} key={village.id} data-marker="village" aria-pressed={active}
            aria-label={`${village.name}, ${statusLabels[row.status]}`} onClick={() => select(selection)}
            onKeyDown={event => keyboard(event, selection)} className={`village-marker ${row.status}`} transform={`translate(${x},${y})`}>
            <title>{village.name} · {statusLabels[row.status]}</title>
            <circle r="13" fill="transparent" />
            {active && <circle r={radius + 7} className="selection-ring" />}
            <circle r={radius} className="village-core" />
            <text className="marker-symbol" y="3">{symbols[row.status]}</text>
            {active && <text className="village-label" y={radius + 17}>{village.id}</text>}
          </g>;
        })}
        {snapshot.facilities.map(facility => {
          const [x, y] = nodes.get(facility.node)!;
          const selection: Selection = { kind: 'facility', id: facility.id };
          const active = selected.kind === 'facility' && selected.id === facility.id;
          const state = eligibility(analysis.facility_effective_states[facility.id], analysis.tier);
          const offset = snapshot.villages.some(village => village.node === facility.node) ? 18 : 0;
          return <g key={facility.id} role="button" tabIndex={0} data-marker="facility" aria-pressed={active}
            aria-label={`${facility.name}, ${state}`} onClick={() => select(selection)}
            onKeyDown={event => keyboard(event, selection)} className={`facility-marker ${state}`}
            transform={`translate(${x + offset},${y - offset})`}>
            <title>{facility.name} · {state}</title>
            {offset > 0 && <path d={`M-${offset} ${offset}L-6 6`} stroke="currentColor" strokeWidth="1.2" />}
            {active && <rect className="selection-ring" x="-15" y="-15" width="30" height="30" rx="7" />}
            <rect className="facility-core" x="-10.5" y="-10.5" width="21" height="21" rx="4" />
            <path className="facility-mark" d="M-4.5 0h9M0-4.5v9" />
            <text className="facility-label" x="15" y="4">{facility.id}</text>
          </g>;
        })}
      </g>
    </svg>
    <span className="map-stamp">SCHEMATIC GEOGRAPHY</span>
    <span className="compass" aria-label="North up"><b>N</b><Icon name="compass" size={19} /></span>
    <div className="map-tools" aria-label="Map zoom">
      <button title="Zoom in" aria-label="Zoom in" disabled={view.scale >= 3.5} onClick={() => zoom(1.35)}><Icon name="plus" /></button>
      <button title="Zoom out" aria-label="Zoom out" disabled={view.scale <= 1} onClick={() => zoom(1 / 1.35)}><Icon name="minus" /></button>
      <button title="Reset map view" aria-label="Reset map view" onClick={() => setView(initialView)}><Icon name="reset" size={16} /></button>
    </div>
    <span className="map-credit">Fixture road graph · drag when zoomed</span>
  </div>;
}

export function MapLegend() {
  return <div className="map-legend" aria-label="Map legend">
    <span><i className="legend-dot confirmed_within" /> Confirmed</span>
    <span><i className="legend-dot uncertain_within" /> Uncertain</span>
    <span><i className="legend-dot no_confirmed_within" /> Coverage gap</span>
    <span><i className="legend-dot no_road_route" /> No road route</span>
    <span><b className="legend-facility">+</b> Facility</span>
    <span><i className="legend-route" /> Selected route</span>
  </div>;
}

import { dijkstra } from '../domain/graph';
import { covers, type Point, type Region } from './region';

export function metres(a: Point, b: Point) {
  const rad = Math.PI / 180;
  const h = Math.sin((a[0] - b[0]) * rad / 2) ** 2
    + Math.sin((a[1] - b[1]) * rad / 2) ** 2 * Math.cos(a[0] * rad) * Math.cos(b[0] * rad);
  return 12_742_000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function geographicPath(region: Region, from: Point, to: Point) {
  type Arc = { to: string; id: string; seconds: number };
  const graph = new Map<string, Arc[]>();
  const add = (from: string, arc: Arc) => {
    if (!graph.has(from)) graph.set(from, []);
    if (!graph.has(arc.to)) graph.set(arc.to, []);
    graph.get(from)!.push(arc);
  };
  for (const f of region.features) {
    if (f.kind !== 'road' || !f.modelled) continue;
    f.refs.slice(1).forEach((b, i) => {
      const a = f.refs[i];
      if (a === b || !covers(region.bounds, region.nodes[a]) || !covers(region.bounds, region.nodes[b])) return;
      // The original solver sums positive weights. This adapter supplies integer metres in its weight slot.
      const weight = Math.max(1, Math.round(metres(region.nodes[a], region.nodes[b])));
      if (f.direction !== -1) add(a, { id: `${f.id}:${i}>`, to: b, seconds: weight });
      if (f.direction !== 1) add(b, { id: `${f.id}:${i}<`, to: a, seconds: weight });
    });
  }
  const snap = (point: Point) => {
    let match: string | undefined;
    let nearest = 750;
    for (const id of graph.keys()) {
      const distance = metres(region.nodes[id], point);
      if (distance < nearest || (distance === nearest && match && id < match)) {
        nearest = distance;
        match = id;
      }
    }
    return match ? { id: match, distance: Math.round(nearest) } : undefined;
  };
  const origin = snap(from);
  const destination = snap(to);
  if (!origin || !destination) return { status: 'no-snap' } as const;
  if (origin.id === destination.id) return { status: 'same-node' } as const;
  const result = dijkstra(graph, origin.id).get(destination.id);
  if (!result) return { status: 'no-path' } as const;
  return {
    status: 'ok', distance: result.seconds, points: result.node_ids.map(id => region.nodes[id]),
    offsets: [origin.distance, destination.distance],
  } as const;
}

export type GeographyPath = ReturnType<typeof geographicPath>;

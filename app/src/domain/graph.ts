import type { Path, Scenario, Snapshot } from './model';

export function compareIds(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function comparePaths(a: readonly string[], b: readonly string[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const order = compareIds(a[i], b[i]);
    if (order) return order;
  }
  return a.length - b.length;
}

interface Arc { to: string; id: string; seconds: number }
export type Graph = ReadonlyMap<string, readonly Arc[]>;

export function buildGraph(snapshot: Snapshot, scenario: Scenario): Graph {
  const graph = new Map(snapshot.nodes.map(node => [node.id, [] as Arc[]]));
  const closedEdges = new Set(scenario.closed_edges);
  const closedGroups = new Set(scenario.closed_risk_groups);
  for (const edge of snapshot.edges) {
    if (closedEdges.has(edge.id) || closedGroups.has(edge.risk_group)) continue;
    const factor = Object.hasOwn(scenario.speed_factors ?? {}, edge.risk_group) ? scenario.speed_factors![edge.risk_group] : 100;
    graph.get(edge.from)!.push({ to: edge.to, id: edge.id, seconds: Math.ceil(edge.seconds * factor / 100) });
  }
  return graph;
}

function compare(a: Path, b: Path) {
  return a.seconds - b.seconds || comparePaths(a.edge_ids, b.edge_ids);
}

export function dijkstra(graph: Graph, source: string): ReadonlyMap<string, Path> {
  if (!graph.has(source)) throw new Error(`Unknown route origin: ${source}`);
  const origin: Path = { seconds: 0, edge_ids: [], node_ids: [source] };
  const best = new Map([[source, origin]]);
  const frontier = new Map([[source, origin]]);
  // The demo graph is small. A linear frontier keeps ordering and path ties explicit.
  while (frontier.size) {
    let next: [string, Path] | undefined;
    for (const entry of frontier) {
      if (!next || compare(entry[1], next[1]) < 0) next = entry;
    }
    const [node, current] = next!;
    frontier.delete(node);
    for (const arc of graph.get(node)!) {
      const path: Path = {
        seconds: current.seconds + arc.seconds,
        edge_ids: [...current.edge_ids, arc.id],
        node_ids: [...current.node_ids, arc.to],
      };
      const previous = best.get(arc.to);
      if (!previous || compare(path, previous) < 0) {
        best.set(arc.to, path);
        frontier.set(arc.to, path);
      }
    }
  }
  return best;
}

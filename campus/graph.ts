// The campus as a weighted waypoint graph: free coordinates, curved desire paths, no grid.
import type { CampusEdge, CampusNode, NodeId, WingId } from './types.ts';

const N = (id: NodeId, label: string, x: number, y: number, kind: CampusNode['kind'], wing: WingId | null = null): CampusNode => ({ id, label, x, y, kind, wing });

export const NODES: Record<NodeId, CampusNode> = Object.fromEntries([
  N('cafe_core', 'Café Core (mass-timber atrium)', 0, 0, 'interior'),
  N('boardgame_wing', 'Boardgame Wing', -38.5, 14.2, 'interior', 'boardgame_wing'),
  N('study_wing', 'Study Wing (booths + conveyor)', 34.1, 22.7, 'interior', 'study_wing'),
  N('library_annex', 'Library Annex', 61.3, 47.9, 'interior', 'library_annex'),
  N('climbing_gym_ground', 'Climbing Gym floor', -22.4, -41.6, 'interior', 'climbing_gym'),
  N('climbing_gym_mezzanine', 'Climbing Gym mezzanine gallery', -14.8, -33.1, 'interior', 'climbing_gym'),
  N('outdoor_patio', 'Outdoor patio', 12.6, -29.8, 'outdoor'),
  N('sunken_plaza', 'Sunken plaza', 47.2, -66.4, 'outdoor'),
  N('brutalist_hall_shell', 'Brutalist lecture hall', 108.3, -52.1, 'shell'),
  N('glass_pavilion_shell', 'Glass science pavilion', -71.6, -95.2, 'shell'),
  N('quad_kiosk', 'Quad kiosk (flyer board)', 88.4, -118.7, 'outdoor'),
].map((n) => [n.id, n])) as Record<NodeId, CampusNode>;

const dist = (a: NodeId, b: NodeId) => Math.hypot(NODES[a].x - NODES[b].x, NODES[a].y - NODES[b].y);
// `bend` stretches the straight line into the curved desire path people actually walk; `extra` is stairs.
const E = (a: NodeId, b: NodeId, bend: number, extra = 0): CampusEdge => ({ a, b, metres: Math.round(dist(a, b) * bend + extra) });

export const EDGES: CampusEdge[] = [
  E('cafe_core', 'boardgame_wing', 1.05),
  E('cafe_core', 'study_wing', 1.05),
  E('study_wing', 'library_annex', 1.1),
  E('cafe_core', 'climbing_gym_ground', 1.1),
  E('climbing_gym_ground', 'climbing_gym_mezzanine', 1, 18),
  E('climbing_gym_mezzanine', 'cafe_core', 1.15, 12), // gallery bridge into the atrium's upper level
  E('cafe_core', 'outdoor_patio', 1),
  E('outdoor_patio', 'sunken_plaza', 1.25),
  E('outdoor_patio', 'glass_pavilion_shell', 1.35),
  E('sunken_plaza', 'brutalist_hall_shell', 1.2),
  E('sunken_plaza', 'quad_kiosk', 1.3),
  E('quad_kiosk', 'brutalist_hall_shell', 1.15),
  E('quad_kiosk', 'glass_pavilion_shell', 1.4),
  E('glass_pavilion_shell', 'climbing_gym_ground', 1.2), // the gym's own street door under the evergreens
];

export const WALK_M_PER_MIN = 75;
export const legMinutes = (metres: number) => Math.max(1, Math.round(metres / WALK_M_PER_MIN));

const ADJ = new Map<NodeId, { to: NodeId; metres: number }[]>();
for (const { a, b, metres } of EDGES) {
  (ADJ.get(a) ?? ADJ.set(a, []).get(a)!).push({ to: b, metres });
  (ADJ.get(b) ?? ADJ.set(b, []).get(b)!).push({ to: a, metres });
}
export const neighbours = (id: NodeId) => ADJ.get(id) ?? [];
export const edgeMetres = (a: NodeId, b: NodeId) => neighbours(a).find((e) => e.to === b)?.metres;

/** A node can be stood on if its wing (if any) is leased. */
export const passable = (id: NodeId, leased: (w: WingId) => boolean) => !NODES[id].wing || leased(NODES[id].wing!);

/**
 * Shortest walk from → to (Dijkstra; 11 nodes, so a linear scan beats a heap). Returns the waypoints after `from`,
 * ending in `to`, or null if unreachable. Shells are buildings: you may start or end at one, never walk through.
 * Ties break by node order so the same inputs always give the same path.
 */
export function shortestPath(from: NodeId, to: NodeId, leased: (w: WingId) => boolean): NodeId[] | null {
  if (from === to) return [];
  if (!passable(to, leased)) return null;
  const best = new Map<NodeId, number>([[from, 0]]), prev = new Map<NodeId, NodeId>(), done = new Set<NodeId>();
  for (;;) {
    let cur: NodeId | null = null;
    for (const [id, d] of best) if (!done.has(id) && (cur === null || d < best.get(cur)!)) cur = id;
    if (cur === null) return null;
    if (cur === to) break;
    done.add(cur);
    if (cur !== from && NODES[cur].kind === 'shell') continue;
    for (const { to: nb, metres } of neighbours(cur)) {
      if (done.has(nb) || !passable(nb, leased)) continue;
      const d = best.get(cur)! + metres;
      if (d < (best.get(nb) ?? Infinity)) { best.set(nb, d); prev.set(nb, cur); }
    }
  }
  const path: NodeId[] = [];
  for (let n: NodeId = to; n !== from; n = prev.get(n)!) path.unshift(n);
  return path;
}

// The outdoor campus (zone id 'street', kept so old saves still load): organic layout in tile units, no grid.
// Shared so client collision, server spawns and the stray-mug spots agree. Drawing lives in src/campusView.ts.
import type { NodeId } from '../campus/types.ts';

export type Pt = { x: number; y: number };
/** A closed collider blocks its inside and a radius round its edges; an open one is a wall you can't cross. */
export interface Collider { pts: Pt[]; closed: boolean }

export const CAMPUS_W = 100, CAMPUS_H = 76;
/** The café interior sits inside the Student Hub footprint: café (x, y) is campus (HUB.x + x, HUB.y + y). */
export const HUB = { x: 38, y: 46, w: 24, h: 16 };
export const HUB_DOOR = { x: HUB.x + 12, y: HUB.y + HUB.h };

const P = (x: number, y: number): Pt => ({ x, y });

/** Corners of a w×d rectangle centred on (cx, cy), turned `deg` clockwise. */
export function rotRect(cx: number, cy: number, w: number, d: number, deg: number): Pt[] {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, y]) => P(cx + x * c - y * s, cy + x * s + y * c));
}
/** Points round an ellipse from angle a0 to a1 (radians, 0 = east, clockwise on screen). */
export function arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 12): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return P(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); });
}

// ───────── buildings (footprints are the ground polygon; heights in px are drawn in campusView) ─────────
export const BRUTALIST = { base: rotRect(17, 15, 20, 10, 24), upper: rotRect(18, 15.5, 24, 12, 24), stair: rotRect(30.2, 20.6, 3, 7, 24) };
export const PAVILION = { base: rotRect(80, 15, 19, 10, -20), roof: rotRect(80, 15.1, 20.6, 11, -20) };
export const HUB_POLY: Pt[] = [P(HUB.x, HUB.y), P(HUB.x + HUB.w, HUB.y), P(HUB.x + HUB.w, HUB.y + HUB.h), P(HUB.x, HUB.y + HUB.h)];

// ───────── elevation: one terrace step up to the quad, and the sunken fountain plaza ─────────
/** Terrace risers, south faces of the raised quad; gaps between them are the west stair, centre stair and the ramp. */
export const RISERS: Pt[][] = [
  [P(1, 40.6), P(10, 40.2), P(18, 40.4), P(26, 40)],
  [P(31, 40), P(38, 39.4), P(47, 40)],
  [P(53, 40), P(58, 39.6), P(64, 40)],
  [P(70, 40), P(80, 40.5), P(90, 40.1), P(99, 40.4)],
];
export const TERRACE_H = 18; // px
export const STAIRS_OUT: { x: number; y: number; w: number }[] = [{ x: 26, y: 40, w: 5 }, { x: 47, y: 40, w: 6 }];
export const RAMP = { x: 64, y: 40, w: 6 };

export const PLAZA = { cx: 28, cy: 33, rx: 7.5, ry: 4.6, depth: 14 };
export const FOUNTAIN = { cx: 28, cy: 33, rx: 2.3, ry: 1.4 };
/** Stair gaps in the plaza rim (radians): north-west to the hall, east to the quad, south down from the terrace. */
export const PLAZA_GAPS: [number, number][] = [[-2.2, -1.75], [-0.3, 0.3], [1.35, 1.8]];
const plazaRim = (): Pt[][] => {
  const cuts = [...PLAZA_GAPS].sort((a, b) => a[0] - b[0]);
  return cuts.map(([, end], i) => { const next = cuts[(i + 1) % cuts.length][0] + (i === cuts.length - 1 ? Math.PI * 2 : 0); return arc(PLAZA.cx, PLAZA.cy, PLAZA.rx, PLAZA.ry, end, next, 10); });
};

// ───────── paths: campus graph edges are the paved walks and worn desire lines walkers follow ─────────
export interface Path { pts: Pt[]; w: number; kind: 'paved' | 'dirt' }
/** Polylines per campus-graph edge, from the first node to the second. Interior legs (inside the hub) are absent. */
export const EDGE_PATHS: Partial<Record<`${NodeId}|${NodeId}`, Pt[]>> = {
  'cafe_core|outdoor_patio': [P(50, 63), P(54, 65.2), P(58, 66)],
  'outdoor_patio|sunken_plaza': [P(58, 66), P(48, 67.4), P(36, 66.4), P(31, 62), P(29.5, 52), P(28.5, 43), P(28.5, 38.5), P(28.2, 37.2)],
  'outdoor_patio|glass_pavilion_shell': [P(58, 66), P(65, 65.4), P(67.6, 60), P(67.4, 46), P(67, 40.5), P(68, 37), P(71.5, 31), P(74.5, 26.6)],
  'sunken_plaza|brutalist_hall_shell': [P(28.2, 37.2), P(25.2, 36.4), P(23.4, 34.2), P(23.4, 30.6), P(25.6, 27.6)],
  'sunken_plaza|quad_kiosk': [P(28.2, 37.2), P(32.5, 35.8), P(35.6, 33), P(40, 32.4), P(45, 33.2)],
  'quad_kiosk|brutalist_hall_shell': [P(45, 33.2), P(40, 29.4), P(33.6, 27.5), P(28, 27.4), P(25.6, 27.6)],
  'quad_kiosk|glass_pavilion_shell': [P(45, 33.2), P(51, 34.4), P(58, 32), P(66, 28.6), P(74.5, 26.6)],
  'glass_pavilion_shell|climbing_gym_ground': [P(74.5, 26.6), P(64, 33.4), P(55, 37.2), P(51, 39.6), P(50, 41.6), P(42, 43.4), P(34.2, 45.6), P(33.4, 52), P(34.4, 57), P(37.2, 58.4)],
  'cafe_core|climbing_gym_ground': [P(50, 63), P(44, 64.6), P(36.4, 63.4), P(34.2, 60), P(37.2, 58.4)],
};
const edge = (k: keyof typeof EDGE_PATHS) => EDGE_PATHS[k]!;
export const PATHS: Path[] = [
  { pts: edge('outdoor_patio|sunken_plaza'), w: 2.4, kind: 'paved' },
  { pts: edge('outdoor_patio|glass_pavilion_shell'), w: 2.4, kind: 'paved' },
  { pts: edge('quad_kiosk|glass_pavilion_shell'), w: 2.2, kind: 'paved' },
  { pts: edge('sunken_plaza|quad_kiosk'), w: 2, kind: 'paved' },
  { pts: edge('cafe_core|climbing_gym_ground'), w: 2, kind: 'paved' },
  { pts: [P(47, 40.4), P(48.4, 37), P(50, 34.4), P(50, 33)], w: 3, kind: 'paved' }, // centre stair up to the clocktower
  { pts: edge('glass_pavilion_shell|climbing_gym_ground'), w: 1.3, kind: 'dirt' }, // the diagonal everyone cuts across the quad
  { pts: edge('quad_kiosk|brutalist_hall_shell'), w: 1.2, kind: 'dirt' },
  { pts: [P(10, 72), P(20, 66), P(29.5, 60)], w: 1.1, kind: 'dirt' },
  { pts: [P(86, 70), P(78, 62), P(68, 58)], w: 1.1, kind: 'dirt' },
];
/** Paved forecourt in front of the hub, and the ring round the clocktower. */
export const FORECOURT: Pt[] = [P(31, 62), P(69, 62), P(71, 66), P(66, 70.5), P(34, 70.5), P(29, 66.5)];
export const QUAD_RING = { cx: 50, cy: 30, r: 4.2 };

/** Where each campus-graph node is drawn: the door you vanish into for interior nodes. */
export const ANCHORS: Record<NodeId, Pt> = {
  cafe_core: P(50, 63), boardgame_wing: P(50, 63), study_wing: P(62.6, 55), library_annex: P(62.6, 51),
  climbing_gym_ground: P(37.2, 58.4), climbing_gym_mezzanine: P(37.2, 52), outdoor_patio: P(58, 66),
  sunken_plaza: P(28.2, 37.2), brutalist_hall_shell: P(25.6, 27.6), glass_pavilion_shell: P(74.5, 26.6), quad_kiosk: P(45, 33.2),
};

export const COLLIDERS: Collider[] = [
  { pts: BRUTALIST.base, closed: true }, { pts: BRUTALIST.stair, closed: true },
  { pts: PAVILION.base, closed: true },
  { pts: HUB_POLY, closed: true },
  ...RISERS.map((pts) => ({ pts, closed: false })),
  ...plazaRim().map((pts) => ({ pts, closed: false })),
  { pts: arc(FOUNTAIN.cx, FOUNTAIN.cy, FOUNTAIN.rx, FOUNTAIN.ry, 0, Math.PI * 2, 16), closed: true },
];

// ───────── geometry ─────────
export function segDist(p: Pt, a: Pt, b: Pt) {
  const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}
export function inPoly(pts: Pt[], x: number, y: number) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
export function hits(c: Collider, x: number, y: number, r: number) {
  if (c.closed && inPoly(c.pts, x, y)) return true;
  const n = c.pts.length, p = P(x, y);
  for (let i = 0; i < (c.closed ? n : n - 1); i++) if (segDist(p, c.pts[i], c.pts[(i + 1) % n]) < r) return true;
  return false;
}

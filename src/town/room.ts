// v3 interiors: a room in the street's 2:1 iso projection, its back walls standing and its front walls cut down to a sill
// (docs/v3/README.md). Gameplay stays on the logical tiles of shared/world.ts; this file only projects them. Pieces come
// from the iso atlas (`in/…`, names in docs/v3/PILOT_CAFE.md) and stand in as shaded blocks until their art exists.
import type { ZoneId } from '../../shared/state.ts';
import { ZONES, type Rect } from '../../shared/world.ts';
import { actorItem, artItem, bake, box, depthSort, isoX, isoY, mix, onWall, sprItem, type Item } from './iso.ts';
import type { Actor } from './render.ts';

type C2 = CanvasRenderingContext2D;
export type Foot = [number, number, number, number];
export const WALL_Z = 64, SILL_Z = 10;
/** Back-wall height: the climbing gym's lead walls stand taller than the rest. */
export const wallZ = (zone: ZoneId) => (zone === 'gym' ? 150 : WALL_Z);
const foot = (r: Rect): Foot => [r.x, r.y, r.x + r.w, r.y + r.h];

/** A shaded block standing on `f` from z0 to z1 (art px). */
export function block(id: string, f: Foot, z0: number, z1: number, color: string, top?: string): Item {
  const [x0, y0, x1, y1] = f;
  const l = Math.floor(isoX(x0, y1)), r = Math.ceil(isoX(x1, y0)), t = Math.floor(isoY(x0, y0, z1)), b = Math.ceil(isoY(x1, y1, z0));
  const s = bake(`blk/${f}/${z0}/${z1}/${color}/${top}`, l, t, r - l + 1, b - t + 1, (g) => box(g, x0, y0, x1, y1, z0, z1, color, top));
  return sprItem(id, s, 0, 0, f, z1 > 40);
}
/** Atlas art anchored at the footprint's back corner (lifted by z), else a block of that height and colour. */
export function piece(id: string, art: string, f: Foot | Rect, z1: number, color: string, z = 0): Item {
  const ft = Array.isArray(f) ? f : foot(f);
  return artItem(id, art, isoX(ft[0], ft[1]), isoY(ft[0], ft[1], z), ft, z1 > 40) ?? block(id, ft, z, z + z1, color, mix(color, '#fff1d6', 0.18));
}
/** Several pieces sorted as one (a counter and what stands on it). */
export function group(id: string, f: Foot, parts: Item[], extra?: (c: C2) => void): Item {
  const l = Math.min(...parts.map((p) => p.l)), t = Math.min(...parts.map((p) => p.t)), r = Math.max(...parts.map((p) => p.r)), b = Math.max(...parts.map((p) => p.b));
  return { id, x0: f[0], y0: f[1], x1: f[2], y1: f[3], l, t, r, b, tall: false, draw: (c) => { for (const p of parts) p.draw(c); extra?.(c); } };
}

/** Which wall an exit sits in. */
const sideOf = (zone: ZoneId, r: Rect) => { const z = ZONES[zone]; return r.y < 2.5 ? 'n' : r.y + r.h > z.h - 1.6 ? 's' : r.x + r.w > z.w - 1.6 ? 'e' : 'w'; };
/** Spans of [a, b] left once the gaps are cut out. */
function spans(a: number, b: number, gaps: [number, number][]) {
  const out: [number, number][] = [];
  let at = a;
  for (const [g0, g1] of gaps.sort((p, q) => p[0] - q[0])) { if (g0 > at) out.push([at, g0]); at = Math.max(at, g1); }
  if (b > at) out.push([at, b]);
  return out;
}

/** The room's shell: `back` is drawn first in a fixed order (floor, walls, things on them); `front` (sills, stairs) sorts with the rest. */
export function shell(zone: ZoneId, look: { floor: string; wall: string; trim: string }) {
  const z = ZONES[zone], X1 = z.w - 1, Y1 = z.h - 1, art = `in/${zone}/`;
  const back: Item[] = [], front: Item[] = [];
  back.push(artItem(`${zone}:floor`, art + 'floor', isoX(1, 1), isoY(1, 1), [1, 1, X1, Y1], false) ?? floor(zone, look.floor));
  const stairs = z.exits.filter((e) => sideOf(zone, e.r) === 'n');
  back.push(artItem(`${zone}:wallN`, art + 'wallN', isoX(1, 1), isoY(1, 1), [1, 0.7, X1, 1], true) ?? wall(zone, 'n', look, stairs.map((e) => [e.r.x, e.r.x + e.r.w])));
  back.push(artItem(`${zone}:wallW`, art + 'wallW', isoX(1, 1), isoY(1, 1), [0.7, 1, 1, Y1], true) ?? wall(zone, 'w', look, []));
  const gaps = (s: string) => z.exits.filter((e) => sideOf(zone, e.r) === s).map((e) => [s === 's' ? e.r.x : e.r.y, s === 's' ? e.r.x + e.r.w : e.r.y + e.r.h] as [number, number]);
  const sillS = artItem(`${zone}:sillS`, art + 'sillS', isoX(1, Y1), isoY(1, Y1), [1, Y1, X1 + 0.3, Y1 + 0.3], false);
  if (sillS) front.push(sillS); else spans(0.7, X1 + 0.3, gaps('s')).forEach(([a, b], i) => front.push(block(`${zone}:sillS${i}`, [a, Y1, b, Y1 + 0.3], 0, SILL_Z, look.trim)));
  const sillE = artItem(`${zone}:sillE`, art + 'sillE', isoX(X1, 1), isoY(X1, 1), [X1, 0.7, X1 + 0.3, Y1], false);
  if (sillE) front.push(sillE); else spans(0.7, Y1, gaps('e')).forEach(([a, b], i) => front.push(block(`${zone}:sillE${i}`, [X1, a, X1 + 0.3, b], 0, SILL_Z, look.trim)));
  for (const e of stairs) front.push(artItem(`${zone}:stairs`, art + 'stairs', isoX(e.r.x, 1), isoY(e.r.x, 1), [e.r.x, 1, e.r.x + e.r.w, 2.3], true) ?? steps(e.r));
  return { back, front };
}

function floor(zone: ZoneId, c: string): Item {
  const z = ZONES[zone], X1 = z.w - 1, Y1 = z.h - 1;
  const l = isoX(1, Y1), t = isoY(1, 1), w = isoX(X1, 1) - l + 1, h = isoY(X1, Y1) - t + 1;
  const s = bake(`floor/${zone}/${c}`, l, t, w, h, (g) => {
    for (let y = 1; y < Y1; y++) for (let x = 1; x < X1; x++) {
      g.fillStyle = (x + y) % 2 ? c : mix(c, '#000', 0.06);
      g.beginPath();
      [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]].forEach(([px, py], i) => g[i ? 'lineTo' : 'moveTo'](Math.round(isoX(px, py)), Math.round(isoY(px, py))));
      g.fill();
    }
  });
  return sprItem(`${zone}:floor`, s, 0, 0, [1, 1, X1, Y1], false);
}

function wall(zone: ZoneId, side: 'n' | 'w', look: { wall: string; trim: string }, holes: [number, number][]): Item {
  const z = ZONES[zone], X1 = z.w - 1, Y1 = z.h - 1;
  const f: Foot = side === 'n' ? [0.7, 0.7, X1, 1] : [0.7, 1, 1, Y1];
  const l = Math.floor(isoX(f[0], f[3])), r = Math.ceil(isoX(f[2], f[1])), t = Math.floor(isoY(f[0], f[1], wallZ(zone))), b = Math.ceil(isoY(f[2], f[3]));
  const s = bake(`wall/${zone}/${side}/${look.wall}`, l, t, r - l + 1, b - t + 1, (g) => {
    box(g, ...f, 0, wallZ(zone), look.wall, look.trim);
    const face = side === 'n' ? 's' : 'e', at = side === 'n' ? 1 : 1, u1 = side === 'n' ? X1 : Y1;
    onWall(g, face, at, 1, u1, 0, 14, look.trim);
    for (const [a, b2] of holes) onWall(g, face, at, a, b2, 0, 54, '#2a2030', false);
    if (zone === 'gym') climbingWall(g, face, u1);
  });
  return sprItem(`${zone}:wall${side}`, s, 0, 0, f, true);
}

/** Holds scattered up a lead wall, with rope lines on the back wall. Deterministic. */
function climbingWall(g: C2, face: 'n' | 'e' | 's', u1: number) {
  const C = ['#d9534f', '#f2c230', '#4f9c8f', '#8a6aa8', '#e07a3a'], n = face === 's' ? 110 : 70, top = face === 's' ? 19 : 13;
  for (let i = 0; i < n; i++) { const u = 1.5 + (((i * 37 + 3) % 97) / 97) * (top - 1.5), z = 18 + (((i * 53 + 11) % 89) / 89) * 124; onWall(g, face as 's', 1, u, u + 0.22, z, z + 4, C[i % 5]); }
  if (face === 's') for (const u of [3.4, 6.4, 9.4, 12.4, 15.4]) onWall(g, 's', 1, u, u + 0.06, 0, 148, '#f0ead8', false);
  void u1;
}

/** Stairs up through the back wall: steps rising towards it. */
function steps(r: Rect): Item {
  const n = 6, f: Foot = [r.x, 1, r.x + r.w, 2.3];
  const l = Math.floor(isoX(f[0], f[3])), rr = Math.ceil(isoX(f[2], f[1])), t = Math.floor(isoY(f[0], f[1], 54)), b = Math.ceil(isoY(f[2], f[3]));
  const s = bake(`steps/${r.x}`, l, t, rr - l + 1, b - t + 1, (g) => {
    for (let i = 0; i < n; i++) box(g, f[0], 1, f[2], 2.3 - i * (1.3 / n), 0, (i + 1) * 9, '#8a5a3c', '#b07a4c');
  });
  return sprItem(`stairs/${r.x}`, s, 0, 0, f, true);
}

export interface RoomFrame { cam: { x: number; y: number }; w: number; h: number; back: Item[]; items: Item[]; actors: Actor[] }
/** Clears the buffer and paints the room: the fixed back layer, then everything else in painter's order. */
export function drawRoom(b: C2, f: RoomFrame) {
  b.setTransform(1, 0, 0, 1, 0, 0);
  b.globalCompositeOperation = 'source-over';
  b.globalAlpha = 1;
  b.fillStyle = '#1f1d2e';
  b.fillRect(0, 0, f.w, f.h);
  b.setTransform(1, 0, 0, 1, -f.cam.x, -f.cam.y);
  b.imageSmoothingEnabled = false;
  for (const it of f.back) it.draw(b);
  for (const it of depthSort([...f.items, ...f.actors.map(actorItem)])) it.draw(b);
}

/** The camera's reach for a room (art px). */
export const roomBounds = (zone: ZoneId) => {
  const z = ZONES[zone];
  return { l: isoX(0, z.h) - 24, r: isoX(z.w, 0) + 24, t: isoY(0, 0, wallZ(zone)) - 40, b: isoY(z.w, z.h) + 24 };
};

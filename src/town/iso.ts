// v2.1 outdoor renderer: the block in 2:1 isometric, drawn at native art resolution into an offscreen buffer that the
// caller scales up by a whole number. Gameplay stays on the logical square grid (shared/townMap.ts); this file only
// projects it: +x runs to the lower right, +y to the lower left, z (px) straight up. Light comes from the upper left,
// so south faces are lit and east faces fall into cool shade.
//
// Art comes from the `iso` atlas (scripts/iso/*, names in docs/iso/ART_CONTRACT.md) once it has loaded; anything without
// art yet falls back to the gate-1 blockout primitives below.
import type { ZoneId } from '../../shared/state.ts';
import { BUILDINGS, CROSSINGS, DECALS, DOORS, HANGBOARD, STREET_GRID, STREET_H, STREET_LIGHTS, STREET_PROPS, STREET_W, footOf, type Building, type Prop } from '../../shared/townMap.ts';
import { a11y } from '../a11y.ts';
import { isoReady, isoSprite } from '../sprites.ts';
import BG from '../../scripts/iso/backdrop.json' with { type: 'json' };
import { drift, grade, rain, SEASON, sky, type Actor, type Frame } from './render.ts';

type C2 = CanvasRenderingContext2D;
type V3 = [number, number, number];
const INK = '#141322';
export const HW = 16, HH = 8; // half a tile's diamond, px

/** Logical tiles (+ height px) → art px. */
export const isoX = (x: number, y: number) => (x - y) * HW;
export const isoY = (x: number, y: number, z = 0) => (x + y) * HH - z;
/** Art px on the ground plane → logical tiles. */
export const unIso = (sx: number, sy: number) => ({ x: sx / (2 * HW) + sy / (2 * HH), y: sy / (2 * HH) - sx / (2 * HW) });

// ───────── colour ─────────
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c: number[]) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a: string, b: string, k: number) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => v + (B[i] - v) * k)); };
const L: V3 = [-0.2, 0.55, 0.81];
/** Face colour from its normal: lit faces warm a touch, shade slides towards a cool violet instead of plain black. */
function shade(c: string, n: V3) {
  const d = n[0] * L[0] + n[1] * L[1] + n[2] * L[2], k = 0.7 + 0.32 * d;
  const base = hex(rgb(c).map((v) => v * Math.min(1.08, k)));
  return k < 0.8 ? mix(base, '#3b3358', (0.8 - k) * 0.9) : d > 0.7 ? mix(base, '#fff1d6', 0.06) : base;
}
function normal(p: V3[]): V3 {
  const [a, b, c] = p, u = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) / 20], v = [c[0] - a[0], c[1] - a[1], (c[2] - a[2]) / 20];
  const n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
  const s = n[2] < 0 || (n[2] === 0 && n[0] + n[1] < 0) ? -1 : 1; // faces point outwards/up: flip the ones that came out backwards
  return [(n[0] / l) * s, (n[1] / l) * s, (n[2] / l) * s];
}
function poly(g: C2, p: V3[], fill: string, lit = true, ox = 0, oy = 0) {
  g.fillStyle = lit ? shade(fill, normal(p)) : fill;
  g.beginPath();
  p.forEach(([x, y, z], i) => g[i ? 'lineTo' : 'moveTo'](Math.round(isoX(x, y) + ox), Math.round(isoY(x, y, z) + oy)));
  g.closePath();
  g.fill();
}
/** An axis-aligned box: top, south and east faces (the ones the camera sees). */
export function box(g: C2, x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, c: string, top = c) {
  poly(g, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], c);
  poly(g, [[x1, y1, z0], [x1, y0, z0], [x1, y0, z1], [x1, y1, z1]], c);
  poly(g, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], top);
}
/** A quad flat on a south (`s`) or east (`e`) wall plane: u along the wall, z up. */
export function onWall(g: C2, face: 's' | 'e', at: number, u0: number, u1: number, z0: number, z1: number, c: string, lit = true) {
  const P = (u: number, z: number): V3 => (face === 's' ? [u, at, z] : [at, u, z]);
  poly(g, [P(u0, z0), P(u1, z0), P(u1, z1), P(u0, z1)], c, lit);
}
const hash = (x: number, y: number) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 997;

// ───────── sprites: drawn once into a canvas, outlined, cached by key ─────────
export interface Spr { cv: HTMLCanvasElement; ax: number; ay: number }
const sprites = new Map<string, Spr>();
/** Bakes `draw` (local coords, origin = the anchor) into a padded canvas, then rings the silhouette in ink. */
export function bake(key: string, l: number, t: number, w: number, h: number, draw: (g: C2) => void): Spr {
  const hit = sprites.get(key);
  if (hit) return hit;
  const cv = document.createElement('canvas');
  Object.assign(cv, { width: w + 2, height: h + 2 });
  const g = cv.getContext('2d')!;
  g.translate(1 - l, 1 - t);
  draw(g);
  // crop to what was drawn, so screen boxes (sorting, occlusion) hug the art
  const px = g.getImageData(0, 0, cv.width, cv.height).data;
  let x0 = cv.width, y0 = cv.height, x1 = -1, y1 = -1;
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (px[(y * cv.width + x) * 4 + 3] > 8) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (x1 < 0) x0 = y0 = x1 = y1 = 0;
  // selective outline: ink one px outside the silhouette, behind the art
  const o = document.createElement('canvas');
  Object.assign(o, { width: x1 - x0 + 3, height: y1 - y0 + 3 });
  const og = o.getContext('2d')!;
  og.translate(1 - x0, 1 - y0);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) og.drawImage(cv, dx, dy);
  og.setTransform(1, 0, 0, 1, 0, 0);
  og.globalCompositeOperation = 'source-in';
  og.fillStyle = INK;
  og.fillRect(0, 0, o.width, o.height);
  og.globalCompositeOperation = 'source-over';
  og.drawImage(cv, 1 - x0, 1 - y0);
  const s = { cv: o, ax: 1 - l - x0 + 1, ay: 1 - t - y0 + 1 };
  if (sprites.size > 400) sprites.clear(); // shortcut: crude cap, fine while keys are few (kinds × seasons × night steps)
  sprites.set(key, s);
  return s;
}

// ───────── ground: baked once (plus a snow layer), with the streets running on past the edges ─────────
const E = 10; // tiles of city drawn beyond the map on every side
const GX0 = isoX(-E, STREET_H + E), GY0 = isoY(-E, -E);
const GW = (STREET_W + STREET_H + 4 * E) * HW, GH = (STREET_W + STREET_H + 4 * E) * HH;
const cell = (x: number, y: number) => STREET_GRID[Math.max(0, Math.min(STREET_H - 1, y))][Math.max(0, Math.min(STREET_W - 1, x))];
const GROUND: Record<string, [string, string]> = {
  r: ['#4b4b57', '#484853'], s: ['#bdb2a2', '#b5aa99'], p: ['#cfae86', '#c6a47c'], t: ['#b9785a', '#ae6f52'],
  a: ['#8f8b86', '#85817c'], g: ['#76a052', '#6e984c'], f: ['#6a4a36', '#634433'], k: ['#55555f', '#51515b'],
  w: ['#4f90b4', '#4a89ad'], B: ['#57524f', '#57524f'],
};
function diamond(g: C2, x: number, y: number, w = 1, d = 1) {
  g.beginPath();
  g.moveTo(isoX(x, y) - GX0, isoY(x, y) - GY0);
  g.lineTo(isoX(x + w, y) - GX0, isoY(x + w, y) - GY0);
  g.lineTo(isoX(x + w, y + d) - GX0, isoY(x + w, y + d) - GY0);
  g.lineTo(isoX(x, y + d) - GX0, isoY(x, y + d) - GY0);
  g.closePath();
}
function edge(g: C2, x0: number, y0: number, x1: number, y1: number, c: string, dy = 0) {
  g.strokeStyle = c;
  g.beginPath();
  g.moveTo(Math.round(isoX(x0, y0) - GX0) + 0.5, Math.round(isoY(x0, y0) - GY0) + 0.5 + dy);
  g.lineTo(Math.round(isoX(x1, y1) - GX0) + 0.5, Math.round(isoY(x1, y1) - GY0) + 0.5 + dy);
  g.stroke();
}
let groundCv: HTMLCanvasElement | null = null, groundArt = false, groundSeason = '';
function ground() {
  if (groundCv && groundArt === isoReady() && groundSeason === sky.season) return groundCv;
  groundArt = isoReady(); groundSeason = sky.season;
  groundCv = document.createElement('canvas');
  Object.assign(groundCv, { width: GW, height: GH });
  const g = groundCv.getContext('2d')!;
  g.lineWidth = 1;
  for (let y = -E; y < STREET_H + E; y++) for (let x = -E; x < STREET_W + E; x++) {
    const c = cell(x, y), h = hash(x + 99, y + 99), out = Math.max(-x, -y, x - STREET_W + 1, y - STREET_H + 1, 0);
    let col = GROUND[c][(x + y) & 1];
    if (c === 'g' && h % 5 === 0) col = mix(col, '#8db35e', 0.5);
    if ((c === 'r' || c === 'k') && h % 7 === 0) col = mix(col, '#3e3e48', 0.6);
    if (c === 'f') col = h % 3 ? col : mix(col, '#4f7a3a', 0.7);
    const tile = isoSprite(`tile/${c}/${h % 4}`);
    if (tile) {
      g.drawImage(tile.img, ...tile.r, Math.round(isoX(x, y) - GX0 - tile.a[0]), Math.round(isoY(x, y) - GY0 - tile.a[1]), tile.r[2], tile.r[3]);
      if (out) { g.fillStyle = `rgba(31,29,46,${Math.min(0.75, out * 0.09)})`; diamond(g, x, y); g.fill(); } // the city fades into the distance off the map
      continue;
    }
    g.fillStyle = mix(col, '#1f1d2e', Math.min(0.75, out * 0.09)); // the city fades into the distance off the map
    diamond(g, x, y);
    g.fill();
    // slab joints on paving, flower dots in beds, ripples on water
    if (c === 's' && !out) edge(g, x, y + 1, x + 1, y + 1, 'rgba(90,80,70,.18)');
    if ((c === 'p' || c === 't') && !out) { edge(g, x, y + 1, x + 1, y + 1, 'rgba(80,50,30,.16)'); edge(g, x + 1, y, x + 1, y + 1, 'rgba(80,50,30,.12)'); }
    if (c === 'f') for (let i = 0; i < 3; i++) { const q = hash(x * 3 + i, y); g.fillStyle = ['#e9c46a', '#e76f51', '#f4a6c0', '#f1f1e6'][q % 4]; g.fillRect(Math.round(isoX(x + 0.2 + (q % 6) / 10, y + 0.3 + ((q >> 3) % 5) / 10) - GX0), Math.round(isoY(x + 0.2 + (q % 6) / 10, y + 0.3 + ((q >> 3) % 5) / 10) - GY0), 2, 1); }
  }
  // curbs: a pale lip and a dark drop wherever pavement meets road or lot
  for (let y = -E; y < STREET_H + E; y++) for (let x = -E; x < STREET_W + E; x++) {
    const c = cell(x, y);
    if (c === 'r' || c === 'w') continue;
    const road = (cc: string) => cc === 'r';
    if (road(cell(x, y + 1))) { edge(g, x, y + 1, x + 1, y + 1, '#e7e0d2'); edge(g, x, y + 1, x + 1, y + 1, '#2c2a36', 1); }
    if (road(cell(x + 1, y))) { edge(g, x + 1, y, x + 1, y + 1, '#e7e0d2'); edge(g, x + 1, y, x + 1, y + 1, '#2c2a36', 1); }
    if (road(cell(x, y - 1))) edge(g, x, y, x + 1, y, '#d9d1c2');
    if (road(cell(x - 1, y))) edge(g, x, y, x, y + 1, '#d9d1c2');
    if (c === 'g' && 'spta'.includes(cell(x, y + 1))) edge(g, x, y + 1, x + 1, y + 1, '#4f7a3a');
  }
  // fountain rim
  g.strokeStyle = '#d8d0c0'; g.lineWidth = 2; diamond(g, 31, 24, 4, 4); g.stroke(); g.lineWidth = 1;
  // centre lines (dashed, skipping junctions and crossings), zebras, parking bays
  const junction = (x: number, y: number) => (x >= 6 && x < 12 || x >= 49 && x < 55) && (y >= 4 && y < 10 || y >= 36 && y < 42);
  const zebra = (x: number, y: number) => CROSSINGS.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
  g.fillStyle = '#e8d27a';
  const dash = (x: number, y: number, along: 'x' | 'y') => {
    if (junction(Math.floor(x), Math.floor(y)) || zebra(Math.floor(x), Math.floor(y))) return;
    diamond(g, x, y, along === 'x' ? 0.7 : 0.08, along === 'x' ? 0.08 : 0.7); g.fill();
  };
  for (let x = -E; x < STREET_W + E; x += 1.5) { dash(x, 6.96, 'x'); dash(x, 39.56, 'x'); }
  for (let y = -E; y < STREET_H + E; y += 1.5) { dash(8.96, y, 'y'); dash(51.96, y, 'y'); }
  g.fillStyle = '#ecebe4';
  for (const r of CROSSINGS) {
    const alongX = r.h > r.w; // pedestrians walk along y, cars along x: bars lie along x
    for (let i = 0.15; i < (alongX ? r.h : r.w) - 0.1; i += 0.7) {
      if (alongX) diamond(g, r.x + 0.2, r.y + i, r.w - 0.4, 0.38); else diamond(g, r.x + i, r.y + 0.2, 0.38, r.h - 0.4);
      g.fill();
    }
  }
  for (let x = 15.5; x < 30; x += 2) { diamond(g, x, 46.4, 0.07, 3.1); g.fill(); diamond(g, x, 50.5, 0.07, 3.1); g.fill(); }
  for (let x = 13; x < 46; x += 3.5) if (!zebra(Math.floor(x), 37)) { diamond(g, x, 37.72, 0.07, -1.6 + 1.7); g.fill(); }
  diamond(g, 13, 37.72, 33, 0.06); g.fill();
  for (const d of DECALS) { // drains, manholes, grates, fallen leaves (petals in spring and summer, nothing in winter)
    if (d.k === 'leaves' && sky.season === 'winter') continue;
    const s = isoSprite(`decal/${d.k === 'leaves' && sky.season !== 'autumn' ? 'leavesGreen' : d.k}`);
    if (s) g.drawImage(s.img, ...s.r, Math.round(isoX(d.x, d.y) - GX0 - s.a[0]), Math.round(isoY(d.x, d.y) - GY0 - s.a[1]), s.r[2], s.r[3]);
  }
  return groundCv;
}
let snowCv: HTMLCanvasElement | null = null;
function snowGround() {
  if (snowCv) return snowCv;
  snowCv = document.createElement('canvas');
  Object.assign(snowCv, { width: GW, height: GH });
  const g = snowCv.getContext('2d')!;
  for (let y = -E; y < STREET_H + E; y++) for (let x = -E; x < STREET_W + E; x++) {
    const c = cell(x, y);
    if (c === 'r' || c === 'w') continue; // traffic keeps the roads clear; the fountain stays open water
    g.fillStyle = (x + y) & 1 ? 'rgba(242,245,252,.82)' : 'rgba(232,237,248,.82)';
    diamond(g, x, y); g.fill();
  }
  return snowCv;
}

// ───────── buildings ─────────
export const PAINT = ['#2f5d46', '#2c3e63', '#6e2a2e', '#c99a2e', '#3a3a40'];
export const AWNING = ['#b8433a', '#3f7a4f', '#2c3e63', '#d0a03a'];
export interface Look { paint: number; awning: number; patio: number }
const rise = (b: Building) => Math.min(b.w, b.d) * (b.roof === 'mansard' ? 4 : 7);
/** Roof faces, back to front. `o` is the eave overhang. */
function roof(g: C2, b: Building, snow: number) {
  const o = 0.25, x0 = b.x - o, y0 = b.y - o, x1 = b.x + b.w + o, y1 = b.y + b.d + o, h = b.h, r = rise(b);
  const rc = mix(b.roofC, '#f3f5fb', snow * 0.85), wall = b.wall;
  const xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
  switch (b.roof) {
    case 'flat': {
      box(g, b.x, b.y, b.x + b.w, b.y + b.d, h, h + 6, b.trim, mix('#6b6f78', '#f3f5fb', snow * 0.85));
      box(g, b.x + 1, b.y + 1, b.x + 3, b.y + 2.2, h + 6, h + 16, '#9aa1aa'); // a rooftop plant unit
      box(g, b.x + b.w - 2, b.y + 1.5, b.x + b.w - 1.4, b.y + 2.1, h + 6, h + 26, '#7d5a4a'); // chimney flue
      return;
    }
    case 'gable-x':
      poly(g, [[x0, y0, h], [x1, y0, h], [x1, ym, h + r], [x0, ym, h + r]], rc);
      poly(g, [[x0, ym, h + r], [x1, ym, h + r], [x1, y1, h], [x0, y1, h]], rc);
      poly(g, [[b.x + b.w, b.y, h], [b.x + b.w, b.y + b.d, h], [b.x + b.w, (b.y * 2 + b.d) / 2, h + r - 2]], wall);
      box(g, b.x + 1.2, ym - 0.3, b.x + 1.8, ym + 0.3, h + r - 6, h + r + 12, '#7d4a3a'); // chimney
      return;
    case 'gable-y':
      poly(g, [[x0, y0, h], [xm, y0, h + r], [xm, y1, h + r], [x0, y1, h]], rc);
      poly(g, [[xm, y0, h + r], [x1, y0, h], [x1, y1, h], [xm, y1, h + r]], rc);
      poly(g, [[b.x, b.y + b.d, h], [b.x + b.w, b.y + b.d, h], [(b.x * 2 + b.w) / 2, b.y + b.d, h + r - 2]], wall);
      return;
    case 'hip': {
      const k = Math.min(b.w, b.d) / 2 + o, along = b.w >= b.d;
      const a: V3 = along ? [x0 + k, ym, h + r] : [xm, y0 + k, h + r], z: V3 = along ? [x1 - k, ym, h + r] : [xm, y1 - k, h + r];
      const p00: V3 = [x0, y0, h], p10: V3 = [x1, y0, h], p01: V3 = [x0, y1, h], p11: V3 = [x1, y1, h];
      poly(g, along ? [p00, p10, z, a] : [p00, p10, a], rc);
      poly(g, along ? [p00, a, p01] : [p00, a, z, p01], rc);
      poly(g, along ? [a, z, p11, p01] : [z, p11, p01], rc);
      poly(g, along ? [p10, p11, z] : [p10, p11, z, a], rc);
      if (along) for (let x = b.x + 2; x < b.x + b.w - 1.5; x += 3) dormer(g, x, y1 - 0.9, h + 4, rc, b.trim);
      return;
    }
    case 'mansard': {
      const i = 0.9, t: [number, number, number, number] = [x0 + i, y0 + i, x1 - i, y1 - i], hz = h + r * 2.4;
      poly(g, [[x0, y0, h], [x1, y0, h], [t[2], t[1], hz], [t[0], t[1], hz]], rc);
      poly(g, [[x0, y0, h], [t[0], t[1], hz], [t[0], t[3], hz], [x0, y1, h]], rc);
      poly(g, [[t[0], t[1], hz], [t[2], t[1], hz], [t[2], t[3], hz], [t[0], t[3], hz]], mix('#5b6477', '#f3f5fb', snow * 0.85));
      poly(g, [[t[0], t[3], hz], [t[2], t[3], hz], [x1, y1, h], [x0, y1, h]], rc);
      poly(g, [[x1, y0, h], [x1, y1, h], [t[2], t[3], hz], [t[2], t[1], hz]], rc);
      for (let x = b.x + 1.4; x < b.x + b.w - 1; x += 2.2) dormer(g, x, y1 - 0.55, h + 6, rc, b.trim);
      for (let y = b.y + 1.4; y < b.y + b.d - 1; y += 2.2) dormer(g, x1 - 0.55, y, h + 6, rc, b.trim, 'e');
      // cresting along the top edge: the café's crown
      g.fillStyle = '#c9a24a';
      for (let x = t[0]; x <= t[2]; x += 0.5) g.fillRect(Math.round(isoX(x, t[3])), Math.round(isoY(x, t[3], hz)) - 3, 1, 3);
      return;
    }
    case 'sawtooth':
      for (let y = b.y; y < b.y + b.d - 0.1; y += 4) {
        const ya = y, yb = Math.min(b.y + b.d, y + 4);
        onWall(g, 's', ya, b.x, b.x + b.w, h, h + r, '#9fc3d6', false); // the north-light glazing, catching the sky
        poly(g, [[x0, ya, h + r], [x1, ya, h + r], [x1, yb, h], [x0, yb, h]], rc);
        poly(g, [[b.x + b.w, ya, h], [b.x + b.w, yb, h], [b.x + b.w, ya, h + r]], wall);
      }
  }
}
function dormer(g: C2, x: number, y: number, z: number, rc: string, trim: string, face: 's' | 'e' = 's') {
  const [x0, y0, x1, y1] = face === 's' ? [x - 0.45, y - 0.5, x + 0.45, y] : [x - 0.5, y - 0.45, x, y + 0.45];
  box(g, x0, y0, x1, y1, z, z + 14, '#e8e0d0', rc);
  onWall(g, face, face === 's' ? y1 : x1, (face === 's' ? x0 : y0) + 0.2, (face === 's' ? x1 : y1) - 0.2, z + 3, z + 11, win(), false);
  void trim;
}
let nightK = 0;
const win = (lit = true) => (lit ? mix('#36445e', '#ffd27a', nightK) : '#2a3040');
/** Floors by height: a tall shop floor, then ~28 px upper storeys. */
function walls(g: C2, b: Building, open: boolean, look?: Look) {
  const { x, y, w, d, h } = b, x1 = x + w, y1 = y + d, cafe = b.id === 'cafe';
  const shop = cafe && look ? PAINT[look.paint] ?? b.trim : b.trim;
  box(g, x, y, x1, y1, 0, h, b.wall, b.roofC);
  // brick/stone coursing for texture: faint lines every 4 px
  for (let z = 6; z < h; z += 4) for (const f of ['s', 'e'] as const) {
    const u0 = f === 's' ? x : y, u1 = f === 's' ? x1 : y1, at = f === 's' ? y1 : x1;
    onWall(g, f, at, u0, u1, z, z + 1, mix(b.wall, '#000000', f === 's' ? 0.08 : 0.14), false);
  }
  for (const f of ['s', 'e'] as const) {
    const at = f === 's' ? y1 : x1, u0 = f === 's' ? x : y, u1 = f === 's' ? x1 : y1;
    const sh = f === 'e' ? 0.18 : 0;
    onWall(g, f, at, u0, u1, 0, 5, mix(mix(b.wall, '#3a3030', 0.45), '#000', sh), false); // plinth
    onWall(g, f, at, u0, u1, h - 5, h, mix(b.trim, '#000', sh), false); // cornice
    // ground floor: a painted shopfront band, big glazing between pilasters
    onWall(g, f, at, u0 + 0.15, u1 - 0.15, 5, 36, mix(shop, '#000', sh), false);
    for (let u = u0 + 0.5; u < u1 - 0.6; u += 2) onWall(g, f, at, u + 0.15, Math.min(u + 1.6, u1 - 0.45), 10, 30, open ? win() : '#5e5a58', false);
    // upper storeys
    for (let z = 44; z < h - 14; z += 28) for (let u = u0 + 0.7; u < u1 - 0.8; u += 1.6) {
      onWall(g, f, at, u - 0.06, u + 0.86, z - 2, z + 16, mix(b.trim, '#000', sh + 0.05), false);
      onWall(g, f, at, u, u + 0.8, z, z + 14, win(hash(Math.round(u * 3), z) % 3 > 0), false);
    }
    if (cafe) { // striped awning along the shopfront
      const a = look ? AWNING[look.awning] ?? AWNING[0] : AWNING[0];
      for (let u = u0 + 0.2; u < u1 - 0.2; u += 0.5) {
        const c = Math.round((u - u0) * 2) % 2 ? '#efe3c8' : a, ue = Math.min(u + 0.5, u1 - 0.2);
        const P = (uu: number, out: number, z: number): V3 => (f === 's' ? [uu, at + out, z] : [at + out, uu, z]);
        poly(g, [P(u, 0, 38), P(ue, 0, 38), P(ue, 0.8, 30), P(u, 0.8, 30)], c);
      }
    }
  }
  for (const dr of DOORS.filter((q) => q.zone === b.zone)) {
    const at = dr.face === 's' ? dr.y : dr.x, u = dr.face === 's' ? dr.x : dr.y, sh = dr.face === 'e' ? 0.18 : 0;
    onWall(g, dr.face, at, u - 0.75, u + 0.75, 0, 30, mix(b.trim, '#000', sh + 0.1), false);
    onWall(g, dr.face, at, u - 0.55, u + 0.55, 0, 27, open ? mix('#3a2e2a', '#ffcf80', nightK * 0.8) : '#6c6866', false);
    if (!open) for (let z = 3; z < 27; z += 3) onWall(g, dr.face, at, u - 0.55, u + 0.55, z, z + 1, '#4a4644', false); // roller shutter
  }
  if (b.id === 'gym') { // the pull-up bar people hang from
    onWall(g, 's', y1, HANGBOARD.x - HANGBOARD.w / 2, HANGBOARD.x + HANGBOARD.w / 2, 40, 46, '#8a6a4a', false);
    for (let i = 0; i < 6; i++) onWall(g, 's', y1, 59 + i * 1.3, 59.6 + i * 1.3, 52 + (i % 3) * 8, 57 + (i % 3) * 8, ['#e76f51', '#2a9d8f', '#e9c46a', '#8ab17d'][i % 4], false); // holds on the wall
  }
}
function buildingSprite(b: Building, open: boolean, look?: Look): Spr {
  const snow = Math.round(sky.cover * 4) / 4, key = `b:${b.id}:${open}:${snow}:${Math.round(nightK * 6)}:${look ? `${look.paint}${look.awning}` : ''}`;
  const l = isoX(b.x - 1, b.y + b.d + 1), r = isoX(b.x + b.w + 1, b.y - 1), t = isoY(b.x, b.y, b.h + rise(b) * 2.5 + 30), bt = isoY(b.x + b.w + 1, b.y + b.d + 1);
  return bake(key, Math.floor(l), Math.floor(t), Math.ceil(r - l), Math.ceil(bt - t), (g) => { walls(g, b, open, look); roof(g, b, snow); });
}

/** Distant buildings behind the north and west edges: the rest of the city. Not walkable, never in front of anyone. */
const BACKDROP: Building[] = [];
{
  const pal = [['#b98b6e', '#6e4a3a'], ['#8e9aa6', '#4b5468'], ['#d4c09a', '#7a3b3b'], ['#9c7b6b', '#4f4a5a'], ['#c7a98a', '#5d6670']];
  let i = 0;
  for (let x = -E + 1; x < STREET_W + 4; i++) {
    const w = 4 + (hash(i, 1) % 4);
    if (!(x < 12 && x + w > 6) && !(x < 55 && x + w > 49)) {
      const [wall, roofC] = pal[i % pal.length];
      BACKDROP.push({ id: `bn${i}`, name: '', x, y: -E + 2, w, d: E - 3, h: 70 + (hash(i, 2) % 5) * 16, roof: (['flat', 'gable-x', 'hip', 'mansard'] as const)[i % 4], wall, trim: '#e4dccb', roofC });
    }
    x += w + (hash(i, 3) % 2);
  }
  for (let y = 1; y < STREET_H + 4; i++) {
    const d = 4 + (hash(i, 4) % 4);
    if (!(y < 10 && y + d > 4) && !(y < 42 && y + d > 36)) {
      const [wall, roofC] = pal[i % pal.length];
      BACKDROP.push({ id: `bw${i}`, name: '', x: -E + 2, y, w: E - 1, d, h: 64 + (hash(i, 5) % 5) * 14, roof: (['gable-y', 'flat', 'hip'] as const)[i % 3], wall, trim: '#e4dccb', roofC });
    }
    y += d + (hash(i, 6) % 2);
  }
}

/** Backdrop art for a slot: the biggest `bg/<n>` that fits (chosen by hash among equals), pushed to the side facing the
 *  map so its lit faces line up with the street edge. Null when the atlas has no backdrop art. */
function backdropArt(bd: Building, i: number) {
  const north = bd.id.startsWith('bn');
  const fits = BG.filter((g) => g.w <= bd.w && g.d <= bd.d && isoSprite(g.name));
  if (!fits.length) return null;
  const best = Math.max(...fits.map((g) => (north ? g.w : g.d)));
  const pick = fits.filter((g) => (north ? g.w : g.d) === best);
  const g = pick[hash(i, 9) % pick.length];
  const x = north ? bd.x : bd.x + bd.w - g.w, y = north ? bd.y + bd.d - g.d : bd.y;
  return { name: g.name, x, y, foot: [x, y, x + g.w, y + g.d] as [number, number, number, number] };
}

// ───────── props (blockout primitives) ─────────
const LEAF: Record<string, string[]> = { spring: ['#6fa85a', '#93c66e'], summer: ['#4d8a3e', '#6eab4c'], autumn: ['#c8742f', '#e0a33e'], winter: ['#6b5a4c', '#857262'] };
const CAR = ['#c0473a', '#3a6ea5', '#e8c26a', '#5d8a6a', '#e7e2d6', '#3a3a44', '#8a5a9a', '#d98a4a', '#6e8fa3', '#a83a52'];
function carBody(g: C2, along: 'x' | 'y', skin: number) {
  const c = CAR[skin % CAR.length], [a, b] = along === 'x' ? [1.25, 0.6] : [0.6, 1.25];
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, sx * (a - 0.35) - 0.12, sy * (b - 0.1) - 0.12, sx * (a - 0.35) + 0.12, sy * (b - 0.1) + 0.12, 0, 5, '#22212b'); // small wheels
  box(g, -a, -b, a, b, 3, 12, c);
  const [ca, cb] = along === 'x' ? [0.7, 0.52] : [0.52, 0.7];
  box(g, -ca, -cb, ca, cb, 12, 20, '#a9c4d4', mix(c, '#ffffff', 0.15)); // glasshouse, roof in body colour
}
function propSprite(p: Prop): Spr {
  const k = p.k.split('/')[0], skin = +(p.k.split('/')[1] ?? 0), season = sky.season, snow = Math.round(sky.cover * 4) / 4;
  const key = `p:${p.k}:${season}:${snow}:${Math.round(nightK * 6)}`;
  const tall = k === 'tree' ? 70 : k === 'lamp' ? 56 : k === 'shelter' || k === 'umbrella' || k === 'statue' ? 46 : 34;
  return bake(key, -64, -tall - 10, 128, tall + 44, (g) => {
    const snowTop = (c: string) => mix(c, '#f3f5fb', snow * 0.8);
    g.fillStyle = 'rgba(20,19,34,.22)'; // contact shadow, cast down-right away from the light
    const f = footOf(p) ?? [0.4, 0.4];
    if (k !== 'lanterns' && k !== 'spout') { g.beginPath(); g.ellipse(4, 2, Math.max(6, (f[0] + f[1]) * 9), Math.max(3, (f[0] + f[1]) * 4.5), 0, 0, Math.PI * 2); g.fill(); }
    switch (k) {
      case 'tree': {
        const [dk, lt] = LEAF[season];
        box(g, -0.1, -0.1, 0.1, 0.1, 0, 30, '#6b4a35');
        if (season === 'winter') {
          g.strokeStyle = '#5a4434'; g.lineWidth = 1; g.beginPath();
          for (const [dx, dy] of [[-10, -46], [9, -50], [-4, -58], [12, -40], [-13, -36]]) { g.moveTo(0, -28); g.lineTo(dx, dy); }
          g.stroke();
          if (snow) { g.fillStyle = '#f3f5fb'; for (const [dx, dy] of [[-10, -46], [9, -50], [-4, -58]]) g.fillRect(dx - 1, dy, 3, 1); }
          break;
        }
        const blob = (x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
        blob(2, -40, 15, mix(dk, '#2b2840', 0.35)); blob(-8, -46, 11, dk); blob(8, -50, 11, dk); blob(-2, -56, 10, dk);
        blob(-6, -52, 7, lt); blob(-11, -44, 5, lt); blob(4, -58, 5, lt);
        g.fillStyle = mix(lt, '#ffffff', 0.35); for (const [x, y] of [[-8, -56], [-12, -47], [2, -61]]) g.fillRect(x, y, 2, 1);
        if (season === 'spring') { g.fillStyle = '#f4b6c8'; for (let i = 0; i < 9; i++) g.fillRect(-12 + hash(i, 7) % 24, -60 + hash(i, 8) % 24, 2, 2); }
        if (snow) { g.fillStyle = 'rgba(243,245,251,.9)'; g.fillRect(-10, -60, 12, 2); g.fillRect(2, -63, 8, 2); }
        break;
      }
      case 'lamp':
        box(g, -0.05, -0.05, 0.05, 0.05, 0, 44, '#2d2f3a');
        box(g, -0.14, -0.14, 0.14, 0.14, 42, 50, mix('#c9b58a', '#ffe1a0', nightK), '#2d2f3a');
        box(g, -0.18, -0.18, 0.18, 0.18, 50, 52, '#2d2f3a');
        break;
      case 'bench': case 'benchY': {
        const ax = k === 'bench';
        const [a, b] = ax ? [0.9, 0.22] : [0.22, 0.9];
        for (const s of [-1, 1]) box(g, ax ? s * 0.7 - 0.05 : -0.18, ax ? -0.18 : s * 0.7 - 0.05, ax ? s * 0.7 + 0.05 : 0.18, ax ? 0.18 : s * 0.7 + 0.05, 0, 7, '#2d2f3a');
        box(g, -a, -b, a, b, 7, 9, '#a06e45', snowTop('#b07a4c'));
        if (ax) box(g, -a, -b, a, -b + 0.08, 9, 17, '#a06e45'); else box(g, -a, -b, -a + 0.08, b, 9, 17, '#a06e45');
        break;
      }
      case 'table': box(g, -0.04, -0.04, 0.04, 0.04, 0, 11, '#2d2f3a'); box(g, -0.32, -0.32, 0.32, 0.32, 11, 13, '#2d2f3a', '#e8e0d0'); break;
      case 'umbrella': {
        box(g, -0.04, -0.04, 0.04, 0.04, 0, 11, '#2d2f3a'); box(g, -0.32, -0.32, 0.32, 0.32, 11, 13, '#2d2f3a', '#e8e0d0');
        box(g, -0.03, -0.03, 0.03, 0.03, 13, 34, '#e8e0d0');
        const c = '#2f5d46', r = 0.75, z = 32, top: V3 = [0, 0, 42];
        poly(g, [[-r, -r, z], [r, -r, z], top], snowTop(c)); poly(g, [[-r, -r, z], top, [-r, r, z]], snowTop('#efe3c8'));
        poly(g, [[-r, r, z], top, [r, r, z]], snowTop('#efe3c8')); poly(g, [[r, -r, z], [r, r, z], top], snowTop(c));
        break;
      }
      case 'planter': case 'planterY': case 'hedge': case 'hedgeY': {
        const [a, b] = footOf(p)!.map((v) => v / 2), hedge = k.startsWith('hedge');
        if (!hedge) box(g, -a, -b, a, b, 0, 9, '#8a6a52');
        box(g, -a + 0.05, -b + 0.05, a - 0.05, b - 0.05, hedge ? 0 : 9, hedge ? 15 : 15, season === 'autumn' && !hedge ? '#b8743a' : '#4f8a3e', snowTop(season === 'autumn' && !hedge ? '#c88a4a' : '#5f9a48'));
        if (!hedge && season !== 'winter') { g.fillStyle = '#e76f51'; for (let i = 0; i < 5; i++) g.fillRect(Math.round(isoX(-a + 0.3 + i * (a * 2 - 0.6) / 4, 0)), Math.round(isoY(-a + 0.3 + i * (a * 2 - 0.6) / 4, 0, 16)), 2, 2); }
        break;
      }
      case 'bin': box(g, -0.22, -0.22, 0.22, 0.22, 0, 14, '#3c5a4a', '#2d2f3a'); break;
      case 'hydrant': box(g, -0.13, -0.13, 0.13, 0.13, 0, 11, '#c0473a'); box(g, -0.08, -0.08, 0.08, 0.08, 11, 14, '#d8a03a'); break;
      case 'postBox': box(g, -0.22, -0.2, 0.22, 0.2, 0, 20, '#c0392b', '#a83226'); break;
      case 'chess': {
        box(g, -0.08, -0.08, 0.08, 0.08, 0, 9, '#8a8478');
        box(g, -0.45, -0.45, 0.45, 0.45, 9, 11, '#cfc6b4', '#e8e0d0');
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) & 1) poly(g, [[-0.4 + i * 0.2, -0.4 + j * 0.2, 11], [-0.2 + i * 0.2, -0.4 + j * 0.2, 11], [-0.2 + i * 0.2, -0.2 + j * 0.2, 11], [-0.4 + i * 0.2, -0.2 + j * 0.2, 11]], '#3a3530', false);
        box(g, -0.95, -0.15, -0.65, 0.15, 0, 7, '#8a8478'); box(g, 0.65, -0.15, 0.95, 0.15, 0, 7, '#8a8478');
        break;
      }
      case 'bikeRack': for (let i = -2; i <= 2; i++) { box(g, i * 0.4 - 0.03, -0.2, i * 0.4 + 0.03, 0.2, 0, 10, '#6c7480'); } break;
      case 'buckets': for (let i = 0; i < 4; i++) { const x = -0.75 + i * 0.5; box(g, x - 0.18, -0.2, x + 0.18, 0.2, 0, 8, '#7a8a96'); box(g, x - 0.15, -0.17, x + 0.15, 0.17, 8, 13, ['#e76f51', '#f4b6c8', '#e9c46a', '#f1f1e6'][i]); } break;
      case 'sign': poly(g, [[-0.2, 0.12, 0], [0.2, 0.12, 0], [0.2, 0, 16], [-0.2, 0, 16]], '#2d2f3a'); poly(g, [[-0.15, 0.1, 3], [0.15, 0.1, 3], [0.15, 0.02, 14], [-0.15, 0.02, 14]], '#efe3c8', false); break;
      case 'shelter':
        box(g, -1.5, -0.55, 1.5, -0.45, 0, 30, '#9fc3d6'); // glass back
        for (const s of [-1, 1]) box(g, s * 1.45 - 0.05, -0.5, s * 1.45 + 0.05, 0.5, 0, 32, '#2d2f3a');
        box(g, -0.9, -0.4, 0.9, -0.1, 7, 9, '#a06e45');
        box(g, -1.6, -0.65, 1.6, 0.6, 32, 35, '#2f5d46', snowTop('#3d6e55'));
        break;
      case 'carX': case 'carY': carBody(g, k === 'carX' ? 'x' : 'y', skin); break;
      case 'crashPad': box(g, -0.9, -0.5, 0.9, 0.5, 0, 7, '#3b6fb0', '#4a80c4'); break;
      case 'kiosk':
        box(g, -0.38, -0.38, 0.38, 0.38, 0, 32, '#2f5d46');
        onWall(g, 's', 0.38, -0.3, 0.3, 6, 26, '#efe3c8', false); onWall(g, 'e', 0.38, -0.3, 0.3, 6, 26, '#e9c46a', false);
        box(g, -0.48, -0.48, 0.48, 0.48, 32, 36, '#2f5d46', snowTop('#3d6e55'));
        break;
      case 'dumpster': box(g, -0.8, -0.4, 0.8, 0.4, 0, 14, '#3c6a4a', '#2d4a3a'); break;
      case 'crates': box(g, -0.4, -0.4, 0.4, 0.4, 0, 11, '#a07a4a'); box(g, -0.3, -0.25, 0.15, 0.2, 11, 19, '#b08a5a'); break;
      case 'statue':
        box(g, -0.5, -0.5, 0.5, 0.5, 0, 14, '#b8b0a0', snowTop('#cfc6b4'));
        box(g, -0.16, -0.12, 0.16, 0.12, 14, 36, '#5f7f6a'); box(g, -0.1, -0.1, 0.1, 0.1, 36, 43, '#5f7f6a');
        break;
      case 'spout':
        box(g, -0.3, -0.3, 0.3, 0.3, 0, 12, '#cfc6b4');
        box(g, -0.7, -0.7, 0.7, 0.7, 12, 15, '#b8b0a0', '#5a9ac0');
        box(g, -0.1, -0.1, 0.1, 0.1, 15, 26, '#cfc6b4');
        g.fillStyle = '#d8eef8'; g.fillRect(-1, -34, 2, 6); g.fillRect(-4, -30, 1, 3); g.fillRect(3, -30, 1, 3);
        break;
      case 'lanterns': {
        g.strokeStyle = '#2d2f3a'; g.lineWidth = 1; g.beginPath();
        g.moveTo(isoX(0, -1), isoY(0, -1, 52)); g.quadraticCurveTo(isoX(0, 0), isoY(0, 0, 44), isoX(0, 1), isoY(0, 1, 52)); g.stroke();
        for (const s of [-0.5, 0, 0.5]) { g.fillStyle = mix('#d8a05a', '#ffd27a', nightK); g.fillRect(Math.round(isoX(0, s)) - 1, Math.round(isoY(0, s, 48 - (1 - Math.abs(s)) * 4)), 3, 4); }
        break;
      }
      default: box(g, -0.3, -0.3, 0.3, 0.3, 0, 12, '#ff00ff');
    }
  });
}
/** Things that rise above head height: these fade when they hide you. */
const TALL = new Set(['tree', 'lamp', 'shelter', 'umbrella', 'statue', 'kiosk', 'streetSign', 'noticeBoard']);

// ───────── the scene ─────────
export interface Item { x0: number; y0: number; x1: number; y1: number; l: number; t: number; r: number; b: number; id: string; draw: (c: C2) => void; tall: boolean; actor?: Actor }
const fades = new Map<string, number>();
export interface IsoFrame extends Frame { actors: Actor[]; open: (z: ZoneId) => boolean; look?: Look }

/** Lit overlays to add into the light map (so windows and lamp heads glow through the night multiply): name, left, top. */
const emit: [string, number, number][] = [];
/** An item drawn from the iso atlas: `base` plus overlays faded by [suffix-or-name, alpha]. Null if there's no art. */
export function artItem(id: string, base: string, sx: number, sy: number, f: [number, number, number, number], tall: boolean, extra: [string, number][] = []): Item | null {
  // a quarter-turned piece (`…/r`) with no art of its own is the unturned art mirrored: in 2:1 iso that swaps x and y
  const flip = !isoSprite(base) && base.endsWith('/r');
  if (flip) base = base.slice(0, -2);
  const s = isoSprite(base);
  if (!s) return null;
  const [w, h] = [s.r[2], s.r[3]], l = Math.round(sx - (flip ? w - s.a[0] : s.a[0])), t = Math.round(sy - s.a[1]);
  const layers = [...extra, ['@snow', sky.cover] as [string, number]].map(([n, a]) => [isoSprite(n.startsWith('@') ? base + n : n), a] as const).filter(([o, a]) => o && a > 0.02);
  const lit = nightK > 0.02 && isoSprite(base + '@lit');
  return {
    x0: f[0], y0: f[1], x1: f[2], y1: f[3], l, t, r: l + w, b: t + h, id, tall,
    draw: (c) => {
      if (flip) { c.save(); c.translate(2 * l + w, 0); c.scale(-1, 1); }
      c.drawImage(s.img, ...s.r, l, t, w, h);
      const a0 = c.globalAlpha;
      for (const [o, a] of layers) { c.globalAlpha = a0 * a; c.drawImage(o!.img, ...o!.r, l, t, w, h); }
      if (lit) { c.globalAlpha = a0 * nightK; c.drawImage(lit.img, ...lit.r, l, t, w, h); if (!flip) emit.push([base + '@lit', l, t]); }
      c.globalAlpha = a0;
      if (flip) c.restore();
    },
  };
}
/** Atlas name for a prop key: cars by heading (`carX` parks facing +x, `carY` nosed in facing +y), seasonal kinds first. */
function artName(k: string) {
  const [kind, v = '0'] = k.split('/');
  if (kind === 'carX' || kind === 'carY') return `car/${kind === 'carX' ? 'E' : 'S'}/${v}`;
  if (kind === 'car' || kind === 'bicycle' || kind === 'bicycleY') return k;
  return isoSprite(`${kind}/${sky.season}`) ? `${kind}/${sky.season}` : kind;
}
function spr(c: C2, s: Spr, sx: number, sy: number) { c.drawImage(s.cv, Math.round(sx - s.ax), Math.round(sy - s.ay)); }
export function sprItem(id: string, s: Spr, sx: number, sy: number, f: [number, number, number, number], tall: boolean): Item {
  const l = Math.round(sx - s.ax), t = Math.round(sy - s.ay);
  return { x0: f[0], y0: f[1], x1: f[2], y1: f[3], l, t, r: l + s.cv.width, b: t + s.cv.height, id, tall, draw: (c) => c.drawImage(s.cv, l, t) };
}

/** Someone (or something small) standing at logical (x, y), as a sortable item. */
export function actorItem(a: Actor): Item {
  const sx = isoX(a.x, a.y), sy = isoY(a.x, a.y), hw = a.hw ?? 0.3, hd = a.hd ?? 0.3, top = a.h ?? 28;
  const ext = Math.max(hw, hd) * 2 * HW + 18;
  return { x0: a.x - hw, y0: a.y - hd, x1: a.x + hw, y1: a.y + hd, l: sx - ext, r: sx + ext, t: sy - top - 6, b: sy + 12, id: '', tall: false, actor: a, draw: (c) => a.draw(c, sx, sy) };
}
/** A is behind B: B's footprint lies wholly beyond A's along x or y (with no overlap the other way). */
function behind(a: Item, b: Item) {
  if (a.x1 <= b.x0 + 1e-3 && !(b.y1 <= a.y0 + 1e-3)) return true;
  if (a.y1 <= b.y0 + 1e-3 && !(b.x1 <= a.x0 + 1e-3)) return true;
  if (b.x1 <= a.x0 + 1e-3 || b.y1 <= a.y0 + 1e-3) return false;
  return a.x0 + a.x1 + a.y0 + a.y1 < b.x0 + b.x1 + b.y0 + b.y1; // overlapping footprints (actors on a prop): by centre depth
}
/** Topological painter's order: only items whose screen boxes overlap constrain each other. */
export function depthSort(items: Item[]) {
  const n = items.length, before: number[][] = items.map(() => []);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = items[i], b = items[j];
    if (a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t) continue;
    if (behind(a, b)) before[j].push(i); else if (behind(b, a)) before[i].push(j);
  }
  const out: Item[] = [], state = new Uint8Array(n);
  const visit = (i: number) => {
    if (state[i]) return; // 1 = visiting (a cycle: give up on that edge), 2 = done
    state[i] = 1;
    for (const j of before[i]) visit(j);
    state[i] = 2;
    out.push(items[i]);
  };
  // seed in rough depth order so ties fall out naturally
  [...items.keys()].sort((i, j) => items[i].x0 + items[i].y0 + items[i].x1 + items[i].y1 - (items[j].x0 + items[j].y0 + items[j].x1 + items[j].y1)).forEach(visit);
  return out;
}

let lm: HTMLCanvasElement | null = null, silCv: HTMLCanvasElement | null = null, maskCv: HTMLCanvasElement | null = null, probeCv: HTMLCanvasElement | null = null;
/** Building name signs to draw at screen resolution: [name, art x, art y]. */
export const signs: [string, number, number][] = [];

export function drawIso(b: C2, f: IsoFrame) {
  const { cam, w, h, t } = f;
  nightK = Math.min(1, sky.dark * 1.3);
  b.setTransform(1, 0, 0, 1, 0, 0);
  b.globalCompositeOperation = 'source-over';
  b.globalAlpha = 1;
  b.fillStyle = '#1f1d2e';
  b.fillRect(0, 0, w, h);
  b.setTransform(1, 0, 0, 1, -cam.x, -cam.y);
  b.imageSmoothingEnabled = false;
  b.drawImage(ground(), GX0, GY0);
  if (sky.cover > 0.02) { b.globalAlpha = sky.cover; b.drawImage(snowGround(), GX0, GY0); b.globalAlpha = 1; }
  if (sky.wet > 0.02) { b.globalCompositeOperation = 'multiply'; b.fillStyle = `rgba(150,160,190,${0.4 * sky.wet})`; b.fillRect(cam.x, cam.y, w, h); b.globalCompositeOperation = 'source-over'; }
  // water shimmer
  b.fillStyle = 'rgba(220,240,250,.55)';
  for (let i = 0; i < 6; i++) { const q = (t * 0.6 + i * 0.37) % 1, x = 31.4 + ((i * 1.7) % 3.2), y = 24.4 + ((i * 2.3) % 3.2); b.globalAlpha = Math.sin(q * Math.PI) * 0.8; b.fillRect(Math.round(isoX(x, y)), Math.round(isoY(x, y)), 3, 1); }
  b.globalAlpha = 1;

  const vis = (it: Item) => it.r > cam.x && it.l < cam.x + w && it.b > cam.y && it.t < cam.y + h;
  const items: Item[] = [];
  BACKDROP.forEach((bd, i) => {
    const g = backdropArt(bd, i), art = g && artItem(bd.id, g.name, isoX(g.x, g.y), isoY(g.x, g.y), g.foot, false);
    const it = art ?? sprItem(bd.id, buildingSprite(bd, true), 0, 0, [bd.x, bd.y, bd.x + bd.w, bd.y + bd.d], false);
    if (vis(it)) items.push(it);
  });
  for (const bd of BUILDINGS) {
    const open = !bd.zone || f.open(bd.zone), foot: [number, number, number, number] = [bd.x, bd.y, bd.x + bd.w, bd.y + bd.d];
    const look = bd.id === 'cafe' && f.look ? [[`bld/cafe/paint/${f.look.paint}`, 1], [`bld/cafe/awning/${f.look.awning}`, 1]] as [string, number][] : [];
    const art = artItem(bd.id, `bld/${bd.id}`, isoX(bd.x, bd.y), isoY(bd.x, bd.y), foot, true, [...look, ...(open ? [] : [['@shut', 1]] as [string, number][])]);
    if (art) { if (vis(art)) items.push(art); continue; }
    const it = sprItem(bd.id, buildingSprite(bd, open, bd.id === 'cafe' ? f.look : undefined), 0, 0, [bd.x, bd.y, bd.x + bd.w, bd.y + bd.d], !bd.id.startsWith('b'));
    if (vis(it)) items.push(it);
  }
  STREET_PROPS.forEach((p, i) => {
    const [fw, fd] = footOf(p) ?? [0.2, 0.2];
    // the fountain sorts as its whole basin; a lantern string as the thin line it hangs along (y ± 1)
    const foot: [number, number, number, number] = p.k === 'spout' ? [31, 24, 35, 28] : p.k === 'lanterns' ? [p.x - 0.05, p.y - 1, p.x + 0.05, p.y + 1] : [p.x - fw / 2, p.y - fd / 2, p.x + fw / 2, p.y + fd / 2];
    const tall = TALL.has(p.k.split('/')[0]);
    const it = artItem(`p${i}`, artName(p.k), isoX(p.x, p.y), isoY(p.x, p.y), foot, tall) ?? sprItem(`p${i}`, propSprite(p), isoX(p.x, p.y), isoY(p.x, p.y), foot, tall);
    if (!vis(it)) return;
    items.push(it);
  });
  for (const a of f.actors) { const it = actorItem(a); if (vis(it)) items.push(it); }

  emit.length = 0;
  const order = depthSort(items);
  // occlusion: whatever is drawn after you and covers your sprite fades (eased); anyone still hidden gets a silhouette
  const meIt = order.find((it) => it.actor?.me);
  const box = (it: Item, a: Item) => it.tall && it.l < a.r - 8 && it.r > a.l + 8 && it.t < a.b - 6 && it.b > a.t + 10 && it.b > a.b - 4;
  // a box overlap is only a hint (tall art has wide empty corners): confirm real pixels sit over the body
  const hides = (it: Item, a: Item) => {
    if (!box(it, a)) return false;
    const cx = Math.round((a.l + a.r) / 2), x0 = cx - 10, y0 = Math.round(a.t + 6), ph = Math.round(a.b - 12) - y0;
    probeCv ??= document.createElement('canvas');
    Object.assign(probeCv, { width: 20, height: ph });
    const p = probeCv.getContext('2d', { willReadFrequently: true })!;
    p.setTransform(1, 0, 0, 1, -x0, -y0); it.draw(p);
    return p.getImageData(0, 0, 20, ph).data.some((v, i) => i % 4 === 3 && v > 0);
  };
  const after = new Set<Item>();
  if (meIt) for (let i = order.indexOf(meIt) + 1; i < order.length; i++) if (hides(order[i], meIt)) after.add(order[i]);
  const k = a11y.calm ? 1 : 0.18;
  for (const it of order) {
    if (!it.id) continue;
    const want = after.has(it) ? 0.38 : 1, cur = fades.get(it.id) ?? 1, nx = cur + (want - cur) * k;
    if (Math.abs(nx - 1) < 0.01) fades.delete(it.id); else fades.set(it.id, nx);
    it.draw = ((d) => (c: C2) => { const a = fades.get(it.id) ?? 1; c.globalAlpha = a; d(c); c.globalAlpha = 1; })(it.draw);
  }
  for (const it of order) it.draw(b);

  // silhouettes: players with something drawn over them show through as a soft violet shape
  const covers = (o: Item, it: Item) => o.tall && o.l < it.r && o.r > it.l && o.t < it.b - 8 && o.b > it.t + 12 && o.b > it.b - 4;
  const hidden = order.filter((it, i) => it.actor?.player && order.slice(i + 1).some((o) => covers(o, it)));
  if (hidden.length) {
    // only where an occluder's pixels really sit over the player (bounding boxes alone would tint uncovered players)
    maskCv ??= document.createElement('canvas');
    if (maskCv.width !== w || maskCv.height !== h) Object.assign(maskCv, { width: w, height: h });
    const m = maskCv.getContext('2d')!;
    m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, w, h); m.setTransform(1, 0, 0, 1, -cam.x, -cam.y);
    for (const it of hidden) for (const o of order.slice(order.indexOf(it) + 1)) if (covers(o, it)) { o.draw(m); m.globalAlpha = 1; }
    silCv ??= document.createElement('canvas');
    if (silCv.width !== w || silCv.height !== h) Object.assign(silCv, { width: w, height: h });
    const s = silCv.getContext('2d')!;
    s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, w, h); s.globalCompositeOperation = 'source-over';
    s.setTransform(1, 0, 0, 1, -cam.x, -cam.y);
    for (const it of hidden) it.draw(s);
    s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'destination-in'; s.drawImage(maskCv, 0, 0);
    s.globalCompositeOperation = 'source-in'; s.fillStyle = '#b9a8ff'; s.fillRect(0, 0, w, h);
    b.save(); b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 0.5; b.drawImage(silCv, 0, 0); b.restore();
  }

  light(b, f);
  signs.length = 0;
  for (const bd of BUILDINGS) {
    const d = DOORS.find((q) => q.zone === bd.zone && q.face === 's') ?? { x: bd.x + bd.w / 2, y: bd.y + bd.d };
    signs.push([bd.name, isoX(d.x, d.y), isoY(d.x, d.y, 56)]);
  }
  grade(b, f);
  if (sky.rain > 0.02) rain(b, f);
  if (sky.snow > 0.02) drift(b, f, Math.round(220 * sky.snow), '#f4f7ff', 28, 2);
  const fall = SEASON[sky.season].fall;
  if (fall && sky.rain + sky.snow < 0.5 && !a11y.calm) drift(b, f, 14, fall, 22, 1);
}

/** Ambient multiply with additive pools (lamps, lanterns, doorways, headlights); iso pools are squashed 2:1. */
function light(b: C2, f: IsoFrame) {
  const { w, h, cam, t } = f, dark = sky.dark;
  lm ??= document.createElement('canvas');
  if (lm.width !== w || lm.height !== h) Object.assign(lm, { width: w, height: h });
  const l = lm.getContext('2d')!;
  l.setTransform(1, 0, 0, 1, 0, 0);
  l.globalCompositeOperation = 'source-over';
  l.fillStyle = `rgb(${sky.ambient.map(Math.round).join()})`;
  l.fillRect(0, 0, w, h);
  l.setTransform(1, 0, 0, 1, -cam.x, -cam.y);
  l.globalCompositeOperation = 'lighter';
  if (dark > 0.02) for (const s of STREET_LIGHTS) {
    if (s.zone && !f.open(s.zone)) continue;
    const sx = isoX(s.x, s.y), sy = isoY(s.x, s.y), r = s.r * HW * 1.45;
    if (sx + r < cam.x || sx - r > cam.x + w || sy + r < cam.y || sy - r > cam.y + h) continue;
    const g = l.createRadialGradient(sx, sy, 0, sx, sy, r);
    g.addColorStop(0, s.color); g.addColorStop(1, 'rgba(0,0,0,0)');
    l.globalAlpha = Math.min(1, dark) * (s.r < 2 ? 0.85 + 0.15 * Math.sin(t * 9 + s.x) : 1);
    l.fillStyle = g;
    l.beginPath(); l.ellipse(sx, sy, r, r / 2, 0, 0, Math.PI * 2); l.fill();
    if (s.r > 3 && !isoSprite('lamp@lit')) { l.globalAlpha = Math.min(1, dark); l.fillStyle = '#fff0c8'; l.fillRect(Math.round(sx) - 3, Math.round(sy) - 52, 7, 12); } // the lamp head stays bright
  }
  l.globalAlpha = Math.min(1, dark * 1.3);
  for (const [n, x, y] of emit) { const s = isoSprite(n)!; l.drawImage(s.img, ...s.r, x, y, s.r[2], s.r[3]); } // lit windows and lamp heads shine through the dark
  l.globalAlpha = 1;
  for (const a of f.actors) a.lights?.(l, dark, isoX(a.x, a.y), isoY(a.x, a.y));
  b.save();
  b.setTransform(1, 0, 0, 1, 0, 0);
  b.globalCompositeOperation = 'multiply';
  b.drawImage(lm, 0, 0);
  b.restore();
  if (sky.warm > 0.02) { // golden hour: a low warm sun raking in from the upper left
    b.save();
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalCompositeOperation = 'soft-light';
    const g = b.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, `rgba(255,190,110,${0.55 * sky.warm})`);
    g.addColorStop(1, `rgba(120,70,120,${0.35 * sky.warm})`);
    b.fillStyle = g;
    b.fillRect(0, 0, w, h);
    b.restore();
  }
}

/** The camera's reach in art px (the map's projected bounds, a little past the edges). */
export const BOUNDS = { l: isoX(-3, STREET_H + 1), r: isoX(STREET_W + 1, -3), t: isoY(-3, -3) - 120, b: isoY(STREET_W + 1, STREET_H + 1) };
export { spr };
/** A prop by kind (e.g. `car/E/3`, or the blockout `carX/3`), feet at (sx, sy) art px: atlas art when there is some. */
export function drawProp(c: C2, k: string, sx: number, sy: number, fallback = k) {
  const it = artItem('', artName(k), sx, sy, [0, 0, 0, 0], false);
  if (it) it.draw(c); else spr(c, propSprite({ k: fallback, x: 0, y: 0 }), sx, sy);
}

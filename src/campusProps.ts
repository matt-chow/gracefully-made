// Outdoor props: PNW foliage, street furniture and the touchpoints you can walk up to. Layout: shared/campusMap.ts. All px.
import { FLYER_TYPES, type Flyer } from '../campus/types.ts';
import {
  BENCHES, BIKE_SHELTER, BOLLARDS, CLOCKTOWER, HANGBOARD, KIOSKS, LAMPS, PATIO, PLANTERS, STRAY_SPOTS, TOTEMS, TREES, type TreeKind,
} from '../shared/campusMap.ts';
import type { State } from '../shared/state.ts';
import { ink, INK, label, rr, shadow, T, type Ctx } from './draw.ts';
import { concrete, hourOf, nightOf, prism, sortY, viewer } from './campusView.ts';
import { rng, type Drawable } from './scene.ts';
import { prop, propIn } from './sprites.ts';

const TREE_PX: Record<TreeKind, [number, number]> = { fir: [64, 150], cedar: [72, 124], maple: [64, 100] }; // atlas cell sizes

/** Live campus-sim facts the props show; step 4's traffic sim keeps it fed. */
export const campusLive: { flyers: Flyer[]; now: number } = { flyers: [], now: 0 };

const FLYER_LOOK = { bouldering_comp: ['#e0703a', 'BOULDER COMP'], boardgame_night: ['#5b8fd6', 'BOARD GAMES'], exam_fuel: ['#e8c24a', 'EXAM FUEL'] } as const;

/** Behind something tall and close enough to be hidden by it. */
const behind = (x: number, y: number, w: number, h: number) => viewer.y < y && viewer.y > y - h && Math.abs(viewer.x - x) < w;

function tree(c: Ctx, x: number, y: number, k: TreeKind, s: number, seed: number) {
  const X = x * T, Y = y * T, r = rng(seed);
  c.fillStyle = 'rgba(150,95,50,.35)'; // fallen needles
  for (let i = 0; i < 14; i++) c.fillRect(X + (r() - 0.5) * 2.4 * T * s, Y + (r() - 0.5) * T * s, 3, 1);
  shadow(c, X, Y, 1.2 * T * s, 0.45 * T * s);
  for (const f of [-1, 1]) fern(c, X + f * 0.8 * T * s, Y + 4, 0.8);
  ink(c);
  c.globalAlpha = behind(x, y, 1.4 * s, 4.5 * s) ? 0.4 : 1;
  const [w, h] = TREE_PX[k];
  if (propIn(c, k, X - (w * s) / 2, Y - h * s, w * s, h * s)) return void (c.globalAlpha = 1);
  c.globalAlpha = 1;
  c.fillStyle = k === 'cedar' ? '#7b4a2c' : '#5c3b24';
  c.fillRect(X - 4 * s, Y - 26 * s, 8 * s, 26 * s); c.strokeRect(X - 4 * s, Y - 26 * s, 8 * s, 26 * s);
  c.globalAlpha = behind(x, y, 1.4 * s, 4.5 * s) ? 0.4 : 1;
  if (k === 'maple') {
    for (const [dx, dy, rad] of [[-10, -50, 20], [12, -54, 18], [0, -70, 22]]) {
      c.beginPath(); c.arc(X + dx * s, Y + dy * s, rad * s, 0, 7); c.fillStyle = '#6f9a3e'; c.fill(); c.stroke();
    }
  } else {
    const tiers = k === 'fir' ? 4 : 3, top = (k === 'fir' ? 150 : 120) * s;
    for (let i = 0; i < tiers; i++) { // layered tiers, darkest at the bottom
      const yb = Y - 20 * s - (i * (top - 20 * s)) / tiers, w = (1 - i / (tiers + 0.6)) * (k === 'fir' ? 30 : 36) * s;
      c.beginPath(); c.moveTo(X - w, yb); c.quadraticCurveTo(X, yb + 6 * s, X + w, yb);
      c.lineTo(X, yb - (top / tiers) * 1.5); c.closePath();
      c.fillStyle = k === 'fir' ? ['#24452f', '#2c5536', '#35643e', '#3e7246'][i] : ['#3c5a2c', '#4a6b33', '#58793c'][i];
      c.fill(); c.stroke();
    }
  }
  c.globalAlpha = 1;
}

function fern(c: Ctx, X: number, Y: number, s: number) {
  if (propIn(c, 'fern', X - 14 * s, Y - 16 * s, 28 * s, 16 * s)) return;
  c.strokeStyle = '#3f7a3a'; c.lineWidth = 2;
  for (let a = -2.6; a <= -0.5; a += 0.42) { c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + Math.cos(a) * 8 * s, Y + Math.sin(a) * 12 * s, X + Math.cos(a) * 14 * s, Y + Math.sin(a) * 6 * s); c.stroke(); }
  ink(c);
}

function planter(c: Ctx, p: (typeof PLANTERS)[number]) {
  const X = p.cx * T, Y = p.cy * T, rx = p.rx * T, ry = p.ry * T, H = 14;
  if (propIn(c, 'planter', X - rx, Y + ry - (2 * ry + H + 2), 2 * rx, 2 * ry + H + 2)) return;
  c.beginPath(); c.ellipse(X, Y, rx, ry, 0, 0, Math.PI); c.lineTo(X - rx, Y - H); c.ellipse(X, Y - H, rx, ry, 0, Math.PI, 0, true); c.closePath();
  c.fillStyle = concrete(c); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(X, Y - H, rx, ry, 0, 0, 7); c.fillStyle = '#8a8478'; c.fill(); c.stroke();
  c.beginPath(); c.ellipse(X, Y - H, rx - 4, ry - 3, 0, 0, 7); c.fillStyle = '#5d7d3a'; c.fill(); // moss
  for (let i = -1; i <= 1; i++) fern(c, X + i * rx * 0.5, Y - H + 2, 0.7);
}

function bench(c: Ctx, b: (typeof BENCHES)[number]) {
  // shortcut: one angled sprite (right end raised) covers every turned bench, redraw per angle if a bench turns the other way
  const [a, e] = b.pts, tilt = Math.atan2(e.y - a.y, e.x - a.x);
  if (prop(c, tilt < -0.2 ? 'benchAngled' : 'bench', b.x * T, Math.max(...b.pts.map((p) => p.y)) * T)) return;
  prism(c, b.pts, 0, 10, concrete(c), '#b9b2a4');
  const [p0, p1, p2, p3] = b.pts; // timber slats on the lid
  c.strokeStyle = '#a5773f'; c.lineWidth = 3;
  for (const f of [0.3, 0.5, 0.7]) {
    c.beginPath(); c.moveTo((p0.x + (p3.x - p0.x) * f) * T, (p0.y + (p3.y - p0.y) * f) * T - 11); c.lineTo((p1.x + (p2.x - p1.x) * f) * T, (p1.y + (p2.y - p1.y) * f) * T - 11); c.stroke();
  }
  ink(c);
}

function strayMug(c: Ctx, X: number, Y: number) {
  if (prop(c, 'strayMug', X, Y)) return;
  rr(c, X - 4, Y - 7, 8, 7, 2, '#f4ead5');
  c.fillStyle = 'rgba(90,50,20,.6)'; c.fillRect(X - 3, Y - 6, 6, 2);
  c.beginPath(); c.arc(X + 5, Y - 4, 2.5, -1.4, 1.4); c.stroke();
}

function lamp(c: Ctx, x: number, y: number, night: number) {
  const X = x * T, Y = y * T;
  if (!prop(c, `streetLamp/${night > 0.03 ? 1 : 0}`, X, Y)) {
    shadow(c, X, Y, 6, 3);
    c.fillStyle = '#3b3a40'; c.fillRect(X - 2, Y - 70, 4, 70); c.strokeRect(X - 2, Y - 70, 4, 70);
    rr(c, X - 7, Y - 80, 14, 10, 3, night > 0.03 ? '#ffe2a0' : '#d9d3c4');
  }
  if (night > 0.03) { // warm pool on the ground and a halo
    for (const [cy, rad] of [[Y - 74, 26], [Y, 44]] as const) {
      const g = c.createRadialGradient(X, cy, 0, X, cy, rad);
      g.addColorStop(0, `rgba(255,210,130,${0.45 * night})`); g.addColorStop(1, 'rgba(255,210,130,0)');
      c.fillStyle = g; c.fillRect(X - rad, cy - rad, rad * 2, rad * 2);
    }
  }
}

function kiosk(c: Ctx, x: number, y: number) {
  const X = x * T, Y = y * T, now = campusLive.now;
  if (!prop(c, 'kiosk', X, Y)) {
    shadow(c, X, Y, 22, 6);
    rr(c, X - 18, Y - 58, 36, 58, 3, '#4b5a52');
    rr(c, X - 21, Y - 64, 42, 8, 2, '#3a463f');
  }
  for (const [i, type] of FLYER_TYPES.entries()) {
    const live = campusLive.flyers.some((f) => f.type === type && f.until > now), fx = X - 15 + i * 10.5, fy = Y - 50 + (i % 2) * 4;
    if (propIn(c, live ? `flyer/${type}` : 'flyerTorn', fx, fy, 10, 14)) continue;
    c.globalAlpha = live ? 1 : 0.45;
    c.fillStyle = live ? FLYER_LOOK[type][0] : '#d8d0bf';
    c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + 9, fy); c.lineTo(fx + 9, fy + (live ? 14 : 9)); c.lineTo(fx + 4, fy + (live ? 14 : 12)); c.lineTo(fx, fy + 14); c.closePath(); c.fill(); c.stroke(); // a stale one is torn
    c.fillStyle = INK; c.fillRect(fx + 2, fy + 3, 5, 1); if (live) c.fillRect(fx + 2, fy + 6, 4, 1);
    c.globalAlpha = 1;
  }
  if (Math.hypot(viewer.x - x, viewer.y - y) < 3) {
    const up = FLYER_TYPES.filter((t) => campusLive.flyers.some((f) => f.type === t && f.until > now)).map((t) => FLYER_LOOK[t][1]);
    label(c, up.length ? up.join(' · ') : 'NOTHING POSTED', X, Y - 68);
  }
}

function clocktower(c: Ctx, s: State) {
  const H = 170, [a, b] = [CLOCKTOWER[0], CLOCKTOWER[2]], X = ((a.x + b.x) / 2) * T, Y = Math.max(a.y, b.y) * T;
  c.globalAlpha = behind((a.x + b.x) / 2, Math.max(a.y, b.y), 1.2, 5.3) ? 0.4 : 1;
  const art = prop(c, 'clocktower', X, Y), cy = art ? Y - 184 + 26 : Y - H + 26, h = (hourOf(s) + 12) % 12; // sprite face centre is (28, 26)
  if (!art) {
    prism(c, CLOCKTOWER, 0, H, concrete(c), '#8f897d');
    c.beginPath(); c.arc(X, cy, 13, 0, 7); c.fillStyle = '#f4ead5'; c.fill(); c.stroke();
  }
  for (const [ang, len] of [[(h / 12) * Math.PI * 2, 7], [((h % 1) * Math.PI * 2), 11]]) {
    c.beginPath(); c.moveTo(X, cy); c.lineTo(X + Math.sin(ang) * len, cy - Math.cos(ang) * len); c.stroke();
  }
  c.globalAlpha = 1;
}

function hangboard(c: Ctx) {
  const { x, y, w } = HANGBOARD, X0 = (x - w / 2) * T, X1 = (x + w / 2) * T, Y = y * T;
  if (prop(c, 'hangboard', x * T, Y)) return label(c, 'HANG', x * T, Y - 96);
  shadow(c, x * T, Y, w * T * 0.6, 6);
  for (const X of [X0, X1]) { c.fillStyle = '#5c3b24'; c.fillRect(X - 3, Y - 78, 6, 78); c.strokeRect(X - 3, Y - 78, 6, 78); }
  c.fillStyle = '#8a8f96'; c.fillRect(X0, Y - 76, X1 - X0, 4); c.strokeRect(X0, Y - 76, X1 - X0, 4); // pull-up bar
  rr(c, x * T - 22, Y - 64, 44, 12, 3, '#c4935a'); // hangboard with jugs and crimps
  c.fillStyle = INK; for (const dx of [-16, -6, 4, 14]) c.fillRect(x * T + dx - 2, Y - 60, 4, 3);
  label(c, 'HANG', x * T, Y - 82);
}

function patioLights(c: Ctx, t: number) {
  const [a, b, d, e] = PATIO.poles;
  for (const p of PATIO.poles) { c.fillStyle = '#5c3b24'; c.fillRect(p.x * T - 2, p.y * T - 72, 4, 72); c.strokeRect(p.x * T - 2, p.y * T - 72, 4, 72); }
  for (const [p, q] of [[a, b], [d, e], [a, e], [b, d]]) { // sagging strings, bulbs twinkle
    const x0 = p.x * T, y0 = p.y * T - 70, x1 = q.x * T, y1 = q.y * T - 70, n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 18);
    c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 24, x1, y1); c.stroke();
    for (let i = 1; i < n; i++) {
      const f = i / n, bx = x0 + (x1 - x0) * f, by = y0 + (y1 - y0) * f + 24 * 2 * f * (1 - f) + 3;
      c.globalAlpha = 0.75 + 0.25 * Math.sin(t * 2 + i * 1.7 + x0);
      c.beginPath(); c.arc(bx, by, 2.5, 0, 7); c.fillStyle = '#ffd98a'; c.fill();
    }
    c.globalAlpha = 1;
  }
  ink(c);
}

function patioTable(c: Ctx, x: number, y: number) {
  const X = x * T, Y = y * T;
  if (prop(c, 'patioTable', X, Y)) return;
  shadow(c, X, Y, 18, 6);
  c.fillStyle = '#3b3a40'; c.fillRect(X - 2, Y - 20, 4, 20);
  c.beginPath(); c.ellipse(X, Y - 20, 16, 7, 0, 0, 7); c.fillStyle = '#c4935a'; c.fill(); c.stroke();
  for (const f of [-1, 1]) rr(c, X + f * 20 - 5, Y - 12, 10, 12, 2, '#6f7f74'); // chairs
}

function bikeShelter(c: Ctx) {
  prism(c, BIKE_SHELTER, 52, 58, '#4f6b5a', '#6f9a5e');
  const [p0, p1] = [BIKE_SHELTER[3], BIKE_SHELTER[2]];
  for (let i = 0; i < 5; i++) { // racks with bikes parked under the green roof
    const f = (i + 0.5) / 5, X = (p0.x + (p1.x - p0.x) * f) * T, Y = (p0.y + (p1.y - p0.y) * f) * T - 6;
    if (prop(c, `bike/${i}`, X, Y)) continue;
    c.lineWidth = 1.5;
    for (const dx of [-7, 7]) { c.beginPath(); c.arc(X + dx, Y - 7, 6, 0, 7); c.stroke(); }
    c.strokeStyle = ['#c0392b', '#2e86c1', '#27ae60', '#e0a030', '#7d3c98'][i]; c.lineWidth = 2;
    c.beginPath(); c.moveTo(X - 7, Y - 7); c.lineTo(X, Y - 14); c.lineTo(X + 7, Y - 7); c.moveTo(X, Y - 14); c.lineTo(X - 2, Y - 17); c.stroke();
    ink(c);
  }
  for (const p of BIKE_SHELTER) { c.fillStyle = '#3b3a40'; c.fillRect(p.x * T - 2, p.y * T - 52, 4, 52); }
}

function totem(c: Ctx, t: (typeof TOTEMS)[number]) {
  const X = t.x * T, Y = t.y * T;
  if (!prop(c, 'totem', X, Y)) {
    shadow(c, X, Y, 10, 4);
    rr(c, X - 9, Y - 56, 18, 56, 2, '#2f3d4a');
    c.fillStyle = '#e8c24a'; c.fillRect(X - 9, Y - 56, 18, 5);
  }
  c.font = '600 5px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#f4ead5';
  t.say.forEach((s, i) => c.fillText(s, X, Y - 40 + i * 10));
}

function bollard(c: Ctx, x: number, y: number) {
  const X = x * T, Y = y * T;
  if (prop(c, 'bollard', X, Y)) return;
  rr(c, X - 4, Y - 16, 8, 16, 3, '#9b958a');
  c.fillStyle = '#e8c24a'; c.fillRect(X - 4, Y - 12, 8, 2);
}

export function outdoorProps(c: Ctx, s: State, t: number): Drawable[] {
  const night = nightOf(s), out: Drawable[] = [];
  const put = (x: number, y: number, draw: () => void) => out.push({ y: sortY(x, y), draw });
  TREES.forEach((tr, i) => put(tr.x, tr.y, () => tree(c, tr.x, tr.y, tr.k, tr.s, i * 7919 + 1)));
  for (const p of PLANTERS) put(p.cx, p.cy + p.ry, () => planter(c, p));
  for (const b of BENCHES) put(b.x, Math.max(...b.pts.map((p) => p.y)), () => bench(c, b));
  for (const m of s.strays) { const sp = STRAY_SPOTS[m.i]; if (sp) put(sp.x, sp.y + 0.4, () => strayMug(c, sp.x * T, sp.y * T - sp.z)); }
  for (const l of LAMPS) put(l.x, l.y, () => lamp(c, l.x, l.y, night));
  for (const k of KIOSKS) put(k.x, k.y + 0.25, () => kiosk(c, k.x, k.y + 0.25));
  for (const p of PATIO.tables) put(p.x, p.y, () => patioTable(c, p.x, p.y));
  for (const tt of TOTEMS) put(tt.x, tt.y, () => totem(c, tt));
  for (const p of BOLLARDS) put(p.x, p.y, () => bollard(c, p.x, p.y));
  put(HANGBOARD.x, HANGBOARD.y + 0.15, () => hangboard(c));
  put(50, 30.8, () => clocktower(c, s));
  put(85, Math.max(...BIKE_SHELTER.map((p) => p.y)), () => bikeShelter(c));
  out.push({ y: 70.5, draw: () => patioLights(c, t) }); // strung overhead: drawn over the patio crowd
  return out;
}

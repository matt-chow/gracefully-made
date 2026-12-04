// The outdoor campus in the same chunky-ink 2.5D style as the café. Layout data: shared/campusMap.ts. All px.
import {
  BRUTALIST, CAMPUS_H, CAMPUS_W, FORECOURT, FOUNTAIN, HUB_POLY, PATHS, PAVILION, PLAZA, PLAZA_GAPS, QUAD_RING, RAMP, RISERS, STAIRS_OUT, TERRACE_H, type Pt,
} from '../shared/campusMap.ts';
import type { State } from '../shared/state.ts';
import { ink, INK, pattern, T, type Ctx } from './draw.ts';
import type { Drawable } from './scene.ts';

/** Moves along pts as a smooth curve (quadratics through the midpoints), in tile units. */
export function curve(c: Ctx, pts: Pt[]) {
  c.moveTo(pts[0].x * T, pts[0].y * T);
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    c.quadraticCurveTo(a.x * T, a.y * T, ((a.x + b.x) / 2) * T, ((a.y + b.y) / 2) * T);
  }
  const z = pts.at(-1)!;
  c.lineTo(z.x * T, z.y * T);
}
export function poly(c: Ctx, pts: Pt[]) {
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p.x * T, p.y * T) : c.moveTo(p.x * T, p.y * T)));
  c.closePath();
}

const grass = (c: Ctx) => pattern(c, 'campusGrass', 64, 64, (g) => {
  g.fillStyle = '#6f9a5a'; g.fillRect(0, 0, 64, 64);
  const blades = [[5, 9, '#7fac67'], [22, 4, '#5f8a4d'], [40, 14, '#7fac67'], [55, 30, '#5f8a4d'], [12, 34, '#86b26c'], [30, 46, '#5f8a4d'], [48, 52, '#7fac67'], [8, 58, '#5f8a4d'], [34, 24, '#86b26c']] as const;
  for (const [x, y, col] of blades) { g.fillStyle = col; g.fillRect(x, y, 2, 3); g.fillRect(x + 3, y + 1, 1, 2); }
  g.fillStyle = 'rgba(40,60,30,.12)'; g.fillRect(18, 28, 9, 5); g.fillRect(44, 2, 7, 4);
});
const paving = (c: Ctx) => pattern(c, 'campusPaving', 48, 24, (g) => {
  g.fillStyle = '#c9c2b4'; g.fillRect(0, 0, 48, 24);
  g.fillStyle = '#b3ab9c'; g.fillRect(0, 11, 48, 1); g.fillRect(0, 23, 48, 1); g.fillRect(23, 0, 1, 11); g.fillRect(11, 12, 1, 11); g.fillRect(35, 12, 1, 11);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(3, 2, 8, 1); g.fillRect(27, 14, 6, 1);
});
const sunkPaving = (c: Ctx) => pattern(c, 'campusSunk', 32, 32, (g) => {
  g.fillStyle = '#a9a294'; g.fillRect(0, 0, 32, 32);
  g.fillStyle = '#958e80'; g.fillRect(0, 15, 32, 1); g.fillRect(15, 0, 1, 32); g.fillRect(0, 31, 32, 1); g.fillRect(31, 0, 1, 32);
});
/** Board-formed concrete: horizontal plank lines with grain. */
export const concrete = (c: Ctx, base = '#a9a49a') => pattern(c, `boardConcrete${base}`, 64, 24, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 64, 24);
  g.fillStyle = 'rgba(40,36,30,.16)'; g.fillRect(0, 7, 64, 1); g.fillRect(0, 15, 64, 1); g.fillRect(0, 23, 64, 1);
  g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(4, 2, 18, 1); g.fillRect(30, 10, 22, 1); g.fillRect(12, 18, 14, 1);
});

export function drawCampusGround(c: Ctx, t: number) {
  ink(c);
  c.fillStyle = '#4f7046'; // beyond the map edge: deep forest floor
  c.fillRect(-20 * T, -20 * T, (CAMPUS_W + 40) * T, (CAMPUS_H + 40) * T);
  c.fillStyle = grass(c);
  c.fillRect(0, 0, CAMPUS_W * T, CAMPUS_H * T);
  // shade the raised quad a touch lighter so the terrace reads as a level
  c.fillStyle = 'rgba(255,240,190,.06)';
  c.fillRect(0, 0, CAMPUS_W * T, 40 * T);

  // building pads: the shells stand on these (and you see them first, before the atlases load)
  for (const pts of [BRUTALIST.base, PAVILION.base, HUB_POLY]) { poly(c, pts); c.fillStyle = '#8d877c'; c.fill(); }

  // forecourt and the clocktower ring
  poly(c, FORECOURT); c.fillStyle = paving(c); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(QUAD_RING.cx * T, QUAD_RING.cy * T, QUAD_RING.r * T, QUAD_RING.r * T * 0.7, 0, 0, 7); c.fill(); c.stroke();

  // desire paths first so the paved walks sit over their ends
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const p of PATHS.filter((p) => p.kind === 'dirt')) {
    c.beginPath(); curve(c, p.pts);
    c.strokeStyle = 'rgba(150,118,78,.85)'; c.lineWidth = p.w * T; c.stroke();
    c.setLineDash([3, 9]); c.strokeStyle = 'rgba(110,150,85,.7)'; c.lineWidth = p.w * T * 0.3; c.stroke(); c.setLineDash([]); // grass growing back up the middle
  }
  for (const p of PATHS.filter((p) => p.kind === 'paved')) {
    c.beginPath(); curve(c, p.pts);
    c.strokeStyle = INK; c.lineWidth = p.w * T + 4; c.stroke();
    c.strokeStyle = '#8d877c'; c.lineWidth = p.w * T + 1; c.stroke();
    c.strokeStyle = paving(c); c.lineWidth = p.w * T - 4; c.stroke();
  }
  ink(c);

  sunkenPlaza(c, t);
  // terrace: retaining wall faces, then the stairs and ramp that cut through them
  for (const r of RISERS) riser(c, r);
  for (const s of STAIRS_OUT) steps(c, s.x, s.y, s.w);
  ramp(c, RAMP.x, RAMP.y, RAMP.w);
}

/** A retaining wall face rising TERRACE_H px from the lower ground line, mossy capstone on top. */
function riser(c: Ctx, pts: Pt[]) {
  const h = TERRACE_H;
  c.beginPath();
  curve(c, pts);
  for (const p of [...pts].reverse()) c.lineTo(p.x * T, p.y * T - h);
  c.closePath();
  c.fillStyle = concrete(c); c.fill(); c.stroke();
  c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x * T, p.y * T - h) : c.moveTo(p.x * T, p.y * T - h)));
  c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
  c.lineWidth = 3; c.strokeStyle = '#d3cdc0'; c.stroke();
  // moss creeping over the cap
  c.fillStyle = '#5f8a4d';
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0.15; k < 1; k += 0.27) {
    const x = pts[i].x + (pts[i + 1].x - pts[i].x) * k, y = pts[i].y + (pts[i + 1].y - pts[i].y) * k;
    c.fillRect(x * T - 3, y * T - h - 2, 6 + ((i * 7 + k * 10) % 5), 3);
  }
  ink(c);
}

/** Concrete steps up the terrace: treads stacked from the ground line to the top. */
function steps(c: Ctx, x: number, y: number, w: number) {
  const h = TERRACE_H, n = 4;
  for (let i = 0; i < n; i++) {
    const y0 = y * T - (h * (i + 1)) / n;
    c.fillStyle = i % 2 ? '#c9c2b4' : '#bdb5a6';
    c.fillRect(x * T, y0, w * T, h / n);
    c.strokeRect(x * T, y0, w * T, h / n);
  }
  railing(c, x * T + 3, y * T, h); railing(c, (x + w) * T - 3, y * T, h);
}
function railing(c: Ctx, x: number, y: number, h: number) {
  c.lineWidth = 2; c.strokeStyle = '#3a3f44';
  c.beginPath(); c.moveTo(x, y + 2); c.lineTo(x, y - h - 12); c.stroke();
  ink(c);
}

/** The accessible ramp: a long gentle slope with a handrail along its open side. */
function ramp(c: Ctx, x: number, y: number, w: number) {
  const h = TERRACE_H;
  c.beginPath();
  c.moveTo(x * T, y * T); c.lineTo((x + w) * T, y * T); c.lineTo((x + w) * T, y * T - h); c.lineTo(x * T, y * T - h);
  c.closePath();
  const g = c.createLinearGradient(0, y * T, 0, y * T - h);
  g.addColorStop(0, '#bdb5a6'); g.addColorStop(1, '#d6cfc1');
  c.fillStyle = g; c.fill(); c.stroke();
  c.fillStyle = '#3f6fb3'; c.fillRect((x + w / 2) * T - 5, y * T - h / 2 - 5, 10, 10); // accessibility mark
  c.fillStyle = '#f4ead5'; c.fillRect((x + w / 2) * T - 1, y * T - h / 2 - 3, 2, 6);
  c.lineWidth = 2; c.strokeStyle = '#3a3f44';
  c.beginPath(); c.moveTo(x * T + 2, y * T - 10); c.lineTo(x * T + 2, y * T - h - 10); c.moveTo((x + w) * T - 2, y * T - 10); c.lineTo((x + w) * T - 2, y * T - h - 10); c.stroke();
  ink(c);
}

/** The sunken plaza: its far rim wall shows as a crescent; steps go down through the gaps; a fountain in the middle. */
function sunkenPlaza(c: Ctx, t: number) {
  const { cx, cy, rx, ry, depth } = PLAZA, X = cx * T, Y = cy * T;
  c.beginPath(); c.ellipse(X, Y, rx * T, ry * T, 0, 0, 7);
  c.fillStyle = concrete(c, '#9b958a'); c.fill();
  c.save(); c.clip();
  c.beginPath(); c.ellipse(X, Y + depth, rx * T, ry * T, 0, 0, 7); c.fillStyle = sunkPaving(c); c.fill(); c.stroke();
  c.restore();
  // stairs down through each gap in the rim
  for (const [a0, a1] of PLAZA_GAPS) for (let k = 1; k <= 3; k++) {
    const s = 1 - k * 0.07;
    c.beginPath(); c.ellipse(X, Y + (depth * k) / 4, rx * T * s, ry * T * s, 0, a0, a1);
    c.lineWidth = 4; c.strokeStyle = k % 2 ? '#d3cdc0' : '#b3ab9c'; c.stroke();
  }
  ink(c);
  for (const [i, [a0]] of PLAZA_GAPS.entries()) { // the rim itself, broken at the stairs
    const a1 = PLAZA_GAPS[(i + PLAZA_GAPS.length - 1) % PLAZA_GAPS.length][1];
    c.beginPath(); c.ellipse(X, Y, rx * T, ry * T, 0, a1, a0 + (a0 < a1 ? Math.PI * 2 : 0));
    c.lineWidth = 6; c.strokeStyle = INK; c.stroke();
    c.lineWidth = 4; c.strokeStyle = '#d3cdc0'; c.stroke();
  }
  ink(c);
  fountain(c, t);
}

function fountain(c: Ctx, t: number) {
  const X = FOUNTAIN.cx * T, Y = FOUNTAIN.cy * T + PLAZA.depth / 2, rx = FOUNTAIN.rx * T, ry = FOUNTAIN.ry * T;
  c.beginPath(); c.ellipse(X, Y, rx, ry, 0, 0, 7); c.fillStyle = '#8d877c'; c.fill(); c.stroke();
  c.beginPath(); c.ellipse(X, Y + 2, rx - 6, ry - 5, 0, 0, 7); c.fillStyle = '#4f8fa8'; c.fill();
  c.save(); c.clip();
  c.strokeStyle = 'rgba(220,240,250,.55)'; c.lineWidth = 2; // ripples spreading from the jet
  for (let k = 0; k < 3; k++) {
    const f = (t * 0.5 + k / 3) % 1;
    c.globalAlpha = 1 - f;
    c.beginPath(); c.ellipse(X, Y + 2, (rx - 6) * f, (ry - 5) * f, 0, 0, 7); c.stroke();
  }
  c.restore();
  c.globalAlpha = 1;
  // the jet: a column of droplets rising and falling
  c.fillStyle = 'rgba(225,245,255,.85)';
  for (let i = 0; i < 10; i++) {
    const f = (t * 1.4 + i / 10) % 1, a = i * 2.4;
    c.fillRect(X + Math.cos(a) * f * 14 - 1, Y - 6 - Math.sin(f * Math.PI) * 26, 2, 3);
  }
  ink(c);
}

/** Y-sorted campus scenery (main.ts merges players and walkers in). */
export function campusProps(_c: Ctx, _s: State, _t: number): Drawable[] {
  return [];
}

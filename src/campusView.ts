// The outdoor campus in the same chunky-ink 2.5D style as the café. Layout data: shared/campusMap.ts. All px.
import {
  BRUTALIST, CAMPUS_H, HUB, HUB_DOOR, CAMPUS_W, FORECOURT, FOUNTAIN, HUB_POLY, PATHS, PAVILION, PLAZA, PLAZA_GAPS, QUAD_RING, RAMP, RISERS, STAIRS_OUT, TERRACE_H, type Pt,
} from '../shared/campusMap.ts';
import type { State } from '../shared/state.ts';
import { brick, ink, INK, label, pattern, T, type Ctx } from './draw.ts';
import type { Drawable } from './scene.ts';
import { outdoorProps } from './campusProps.ts';
import { fillTile, prop, tile } from './sprites.ts';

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

const grass = (c: Ctx) => tile(c, 'campusGrass') ?? pattern(c, 'campusGrass', 64, 64, (g) => {
  g.fillStyle = '#6f9a5a'; g.fillRect(0, 0, 64, 64);
  const blades = [[5, 9, '#7fac67'], [22, 4, '#5f8a4d'], [40, 14, '#7fac67'], [55, 30, '#5f8a4d'], [12, 34, '#86b26c'], [30, 46, '#5f8a4d'], [48, 52, '#7fac67'], [8, 58, '#5f8a4d'], [34, 24, '#86b26c']] as const;
  for (const [x, y, col] of blades) { g.fillStyle = col; g.fillRect(x, y, 2, 3); g.fillRect(x + 3, y + 1, 1, 2); }
  g.fillStyle = 'rgba(40,60,30,.12)'; g.fillRect(18, 28, 9, 5); g.fillRect(44, 2, 7, 4);
});
const paving = (c: Ctx) => tile(c, 'campusPaving') ?? pattern(c, 'campusPaving', 48, 24, (g) => {
  g.fillStyle = '#c9c2b4'; g.fillRect(0, 0, 48, 24);
  g.fillStyle = '#b3ab9c'; g.fillRect(0, 11, 48, 1); g.fillRect(0, 23, 48, 1); g.fillRect(23, 0, 1, 11); g.fillRect(11, 12, 1, 11); g.fillRect(35, 12, 1, 11);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(3, 2, 8, 1); g.fillRect(27, 14, 6, 1);
});
const sunkPaving = (c: Ctx) => tile(c, 'plazaPaving') ?? pattern(c, 'campusSunk', 32, 32, (g) => {
  g.fillStyle = '#a9a294'; g.fillRect(0, 0, 32, 32);
  g.fillStyle = '#958e80'; g.fillRect(0, 15, 32, 1); g.fillRect(15, 0, 1, 32); g.fillRect(0, 31, 32, 1); g.fillRect(31, 0, 1, 32);
});
/** Board-formed concrete: horizontal plank lines with grain. */
export const concrete = (c: Ctx, base = '#a9a49a') => tile(c, parseInt(base.slice(1, 3), 16) > 0xb0 ? 'boardConcreteLight' : 'boardConcrete') ?? pattern(c, `boardConcrete${base}`, 64, 24, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 64, 24);
  g.fillStyle = 'rgba(40,36,30,.16)'; g.fillRect(0, 7, 64, 1); g.fillRect(0, 15, 64, 1); g.fillRect(0, 23, 64, 1);
  g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(4, 2, 18, 1); g.fillRect(30, 10, 22, 1); g.fillRect(12, 18, 14, 1);
});

export function drawCampusGround(c: Ctx, t: number) {
  ink(c);
  c.fillStyle = tile(c, 'forestFloor') ?? '#4f7046'; // beyond the map edge: deep forest floor
  c.fillRect(-20 * T, -20 * T, (CAMPUS_W + 40) * T, (CAMPUS_H + 40) * T);
  c.fillStyle = grass(c);
  c.fillRect(0, 0, CAMPUS_W * T, CAMPUS_H * T);
  // shade the raised quad a touch lighter so the terrace reads as a level
  c.fillStyle = 'rgba(255,240,190,.06)';
  c.fillRect(0, 0, CAMPUS_W * T, 40 * T);

  // building pads: the shells stand on these (and you see them first, before the atlases load)
  for (const pts of [BRUTALIST.base, PAVILION.base, HUB_POLY]) { poly(c, pts); c.fillStyle = '#8d877c'; c.fill(); }


  // desire paths first so the paved walks sit over their ends
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const p of PATHS.filter((p) => p.kind === 'dirt')) {
    c.beginPath(); curve(c, p.pts);
    c.strokeStyle = tile(c, 'dirtPath') ?? 'rgba(150,118,78,.85)'; c.lineWidth = p.w * T; c.stroke();
    c.setLineDash([3, 9]); c.strokeStyle = 'rgba(110,150,85,.7)'; c.lineWidth = p.w * T * 0.3; c.stroke(); c.setLineDash([]); // grass growing back up the middle
  }
  for (const p of PATHS.filter((p) => p.kind === 'paved')) {
    c.beginPath(); curve(c, p.pts);
    c.strokeStyle = INK; c.lineWidth = p.w * T + 4; c.stroke();
    c.strokeStyle = '#8d877c'; c.lineWidth = p.w * T + 1; c.stroke();
    c.strokeStyle = paving(c); c.lineWidth = p.w * T - 4; c.stroke();
  }
  ink(c);
  // forecourt and the clocktower ring
  poly(c, FORECOURT); c.fillStyle = paving(c); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(QUAD_RING.cx * T, QUAD_RING.cy * T, QUAD_RING.r * T, QUAD_RING.r * T * 0.7, 0, 0, 7); c.fill(); c.stroke();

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
  if (fillTile(c, 'stairTread', x * T, y * T - h, w * T, h)) c.strokeRect(x * T, y * T - h, w * T, h);
  else for (let i = 0; i < n; i++) {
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
  if (!prop(c, 'accessSign', (x + w / 2) * T, y * T - h / 2, true)) { // accessibility mark
    c.fillStyle = '#3f6fb3'; c.fillRect((x + w / 2) * T - 5, y * T - h / 2 - 5, 10, 10);
    c.fillStyle = '#f4ead5'; c.fillRect((x + w / 2) * T - 1, y * T - h / 2 - 3, 2, 6);
  }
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
  if (prop(c, `fountain/${Math.floor(t * 6) % 4}`, X, Y + ry + 1)) return; // sprite rim ellipse is centred 45 px above its base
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

// ───────────────────────────── building shells ─────────────────────────────

/** Where the player is and how open the hub is; main.ts sets this each frame (roof/glass 1 = closed shell seen from outside). */
export const viewer = { x: 0, y: 0, roof: 1, glass: 1 };
export const nightOf = (s: State) => Math.max(0, -Math.cos((s.time / 480) * Math.PI * 2));

const span = (pts: Pt[]) => { const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; };
/** Lowest (southmost) footprint edge at column x, or null outside the footprint's width. */
function southAt(pts: Pt[], x: number) {
  let best: number | null = null;
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length];
    if ((x - a.x) * (x - b.x) > 0 || a.x === b.x) return;
    const y = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
    best = best === null ? y : Math.max(best, y);
  });
  return best;
}
const FOOTPRINTS = [BRUTALIST.upper, BRUTALIST.stair, PAVILION.roof, HUB_POLY];
/** Y-sort key for anything standing at (x, y): south of a tilted wall but north of the footprint's lowest corner still draws in front. */
export function sortY(x: number, y: number) {
  for (const pts of FOOTPRINTS) {
    const s = southAt(pts, x), b = span(pts);
    if (s !== null && y >= s && y < b.y1) return b.y1 + 0.01;
  }
  return y;
}
/** Is the viewer hidden behind this footprint extruded h px? (Then the shell fades so you can see yourself.) */
function hides(pts: Pt[], h: number) {
  const b = span(pts), s = southAt(pts, viewer.x);
  return s !== null && viewer.y < s && viewer.y > b.y0 - h / T - 0.6;
}

/** Edges whose outward side faces the camera (south), as [a, b] pairs. Convex footprints only. */
function southEdges(pts: Pt[]) {
  const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length, cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  return pts.flatMap((a, i) => {
    const b = pts[(i + 1) % pts.length];
    let nx = b.y - a.y, ny = a.x - b.x;
    if (nx * ((a.x + b.x) / 2 - cx) + ny * ((a.y + b.y) / 2 - cy) < 0) { nx = -nx; ny = -ny; }
    return ny > 0.01 ? [[a, b] as const] : [];
  });
}
const at = (a: Pt, b: Pt, f: number): Pt => ({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
/** A wall-aligned quad from f0..f1 along edge a→b, between heights z0 and z1 px. */
function quad(c: Ctx, a: Pt, b: Pt, f0: number, f1: number, z0: number, z1: number) {
  const p = at(a, b, f0), q = at(a, b, f1);
  c.beginPath();
  c.moveTo(p.x * T, p.y * T - z0); c.lineTo(q.x * T, q.y * T - z0); c.lineTo(q.x * T, q.y * T - z1); c.lineTo(p.x * T, p.y * T - z1);
  c.closePath();
}
/** Footprint extruded from z0 to z1 px: camera-facing walls, then the lid. `wall` decorates each face. */
export function prism(c: Ctx, pts: Pt[], z0: number, z1: number, side: string | CanvasPattern, lid: string | CanvasPattern, wall?: (a: Pt, b: Pt) => void) {
  for (const [a, b] of southEdges(pts)) {
    quad(c, a, b, 0, 1, z0, z1); c.fillStyle = side; c.fill();
    wall?.(a, b);
    ink(c); quad(c, a, b, 0, 1, z0, z1); c.stroke();
  }
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p.x * T, p.y * T - z1) : c.moveTo(p.x * T, p.y * T - z1)));
  c.closePath(); c.fillStyle = lid; c.fill(); c.stroke();
}
const len = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y);

/** Brutalist hall: recessed glass ground floor on pilotis, a heavy board-formed mass cantilevered over it, deep window bays. */
function brutalist(c: Ctx, night: number) {
  const { base, upper, stair } = BRUTALIST, Z = 44, H = 118;
  c.globalAlpha = hides(upper, H) ? 0.45 : 1;
  prism(c, base, 0, Z, '#3b4248', '#3b4248', (a, b) => { // dark lobby glass behind the columns
    c.fillStyle = night > 0.3 ? 'rgba(255,200,120,.35)' : 'rgba(140,170,185,.25)';
    quad(c, a, b, 0.04, 0.96, 4, Z - 6); c.fill();
  });
  for (const [a, b] of southEdges(upper)) for (let f = 0.08; f < 1; f += 0.21) { // pilotis under the cantilever
    const p = at(a, b, f);
    c.fillStyle = concrete(c, '#9c978c'); c.fillRect(p.x * T - 4, p.y * T - Z, 8, Z); c.strokeRect(p.x * T - 4, p.y * T - Z, 8, Z);
  }
  prism(c, upper, Z, H, concrete(c), concrete(c, '#b9b4a9'), (a, b) => {
    const n = Math.max(3, Math.round(len(a, b) / 2.6));
    for (let i = 0; i < n; i++) for (const [z0, z1] of [[Z + 12, Z + 34], [Z + 44, Z + 66]]) {
      const f0 = (i + 0.18) / n, f1 = (i + 0.82) / n;
      quad(c, a, b, f0, f1, z0, z1); c.fillStyle = '#2b3036'; c.fill(); c.stroke(); // deep bay
      quad(c, a, b, f0, f1, z1 - 6, z1); c.fillStyle = 'rgba(0,0,0,.35)'; c.fill(); // soffit shadow
      quad(c, a, b, f0 + 0.02, f1 - 0.02, z0 + 2, z1 - 8);
      c.fillStyle = night > 0.3 && (i * 3 + z0) % 4 < 2 ? 'rgba(255,205,130,.75)' : 'rgba(150,180,195,.35)'; c.fill();
    }
  });
  const top = span(upper), m = { x: (top.x0 + top.x1) / 2, y: (top.y0 + top.y1) / 2 }; // rooftop plant room
  prism(c, [at(m, upper[0], 0.3), at(m, upper[1], 0.3), at(m, upper[2], 0.3), at(m, upper[3], 0.3)], H, H + 16, concrete(c, '#8f8a80'), '#a49f94');
  // exterior concrete stair up the side to the upper level
  prism(c, stair, 0, Z, concrete(c, '#a29d92'), '#c4beb2', (a, b) => {
    for (let k = 1; k < 8; k++) { quad(c, a, b, 0, 1, (Z * k) / 8, (Z * k) / 8 + 1.5); c.fillStyle = 'rgba(40,36,30,.3)'; c.fill(); }
  });
  { const [p, q, r, s] = stair; c.strokeStyle = 'rgba(40,36,30,.45)'; c.beginPath(); for (let k = 1; k < 10; k++) { const a = at(p, s, k / 10), b = at(q, r, k / 10); c.moveTo(a.x * T, a.y * T - Z); c.lineTo(b.x * T, b.y * T - Z); } c.stroke(); ink(c); } // treads
  c.globalAlpha = 1;
  const s = southEdges(upper)[0];
  if (s) { const p = at(s[0], s[1], 0.5); label(c, 'CONCRETE HALL', p.x * T, p.y * T - H + 20, '#e9e3d6'); }
}

const glassFill = (c: Ctx, a: Pt, b: Pt, z0: number, z1: number, night: number, alpha = 1): string | CanvasGradient | CanvasPattern => {
  const p = tile(c, night > 0.3 ? 'glassNight' : 'glassDay');
  if (p && alpha >= 1) return p; // translucent glass: callers fade with globalAlpha instead
  const g = c.createLinearGradient(0, a.y * T - z1, 0, a.y * T - z0);
  if (night > 0.3) { g.addColorStop(0, `rgba(255,190,110,${0.75 * alpha})`); g.addColorStop(1, `rgba(255,225,160,${0.9 * alpha})`); }
  else { g.addColorStop(0, `rgba(190,220,230,${0.8 * alpha})`); g.addColorStop(1, `rgba(120,160,175,${0.7 * alpha})`); }
  return g;
};
/** Mullions every ~1.4 tiles and a transom line. */
function mullions(c: Ctx, a: Pt, b: Pt, z0: number, z1: number) {
  const n = Math.max(2, Math.round(len(a, b) / 1.4));
  c.lineWidth = 2; c.strokeStyle = '#3a3f44';
  c.beginPath();
  for (let i = 1; i < n; i++) { const p = at(a, b, i / n); c.moveTo(p.x * T, p.y * T - z0); c.lineTo(p.x * T, p.y * T - z1); }
  const z = z0 + (z1 - z0) * 0.62;
  c.moveTo(a.x * T, a.y * T - z); c.lineTo(b.x * T, b.y * T - z);
  c.stroke(); ink(c);
}

/** Glass and mass-timber pavilion: curtain wall glowing warm from inside, timber soffit under a green-roof overhang. */
function pavilion(c: Ctx, night: number) {
  const { base, roof } = PAVILION, H = 62;
  c.globalAlpha = hides(roof, H + 12) ? 0.45 : 1;
  prism(c, base, 0, H, '#6d8f99', '#6d8f99', (a, b) => {
    quad(c, a, b, 0, 1, 0, H); c.fillStyle = glassFill(c, a, b, 0, H, night); c.fill();
    for (let i = 1; i < 5; i++) { const p = at(a, b, i / 5); c.fillStyle = '#b8864f'; c.fillRect(p.x * T - 3, p.y * T - H, 6, H); } // glulam columns inside
    mullions(c, a, b, 0, H);
  });
  prism(c, roof, H, H + 12, planks(c), green(c), (a, b) => { quad(c, a, b, 0, 1, H, H + 4); c.fillStyle = 'rgba(60,30,10,.3)'; c.fill(); }); // timber soffit
  c.globalAlpha = 1;
  const s = southEdges(base)[0];
  if (s) { const p = at(s[0], s[1], 0.5); label(c, 'TIMBER PAVILION', p.x * T, p.y * T - H - 18); }
}
const planks = (c: Ctx) => tile(c, 'timberSoffit') ?? pattern(c, 'soffit', 16, 12, (g) => { g.fillStyle = '#c4935a'; g.fillRect(0, 0, 16, 12); g.fillStyle = '#a5773f'; g.fillRect(7, 0, 1, 12); g.fillRect(15, 0, 1, 12); });
const green = (c: Ctx) => tile(c, 'greenRoof') ?? pattern(c, 'greenRoof', 24, 24, (g) => {
  g.fillStyle = '#6d8f52'; g.fillRect(0, 0, 24, 24);
  for (const [x, y, col] of [[3, 4, '#86a862'], [14, 2, '#5a7a44'], [8, 14, '#9cb56e'], [18, 17, '#86a862'], [2, 19, '#c9a24a']] as const) { g.fillStyle = col; g.fillRect(x, y, 4, 3); }
});

/** Student Hub: brick café core framed by glass curtain walls. Roof and glass fade with `viewer` (step inside → cutaway). */
function hub(c: Ctx, night: number) {
  const H = 84, X0 = HUB.x * T, X1 = (HUB.x + HUB.w) * T, Y = (HUB.y + HUB.h) * T, D0 = (HUB_DOOR.x - 3) * T, D1 = (HUB_DOOR.x + 3) * T;
  const roof = hides(HUB_POLY, H) ? Math.min(viewer.roof, 0.35) : viewer.roof;
  if (viewer.glass > 0.01) {
    c.globalAlpha = viewer.glass;
    for (const [x0, x1] of [[X0, D0], [D1, X1]]) { // glass wings
      const a = { x: x0 / T, y: HUB.y + HUB.h }, b = { x: x1 / T, y: a.y };
      c.globalAlpha = viewer.glass * (0.55 + 0.4 * viewer.roof);
      c.fillStyle = glassFill(c, a, b, 0, H, night); c.fillRect(x0, Y - H, x1 - x0, H);
      c.globalAlpha = viewer.glass;
      mullions(c, a, b, 0, H); c.strokeRect(x0, Y - H, x1 - x0, H);
    }
    if (!prop(c, `hubFront/${night > 0.3 ? 1 : 0}`, HUB_DOOR.x * T, Y)) { // café core
      c.fillStyle = brick(c, '#a65a3f', '#7d3f2c'); c.fillRect(D0, Y - H, D1 - D0, H); c.strokeRect(D0, Y - H, D1 - D0, H);
      c.fillStyle = night > 0.3 ? '#ffd08a' : '#8fb4be'; c.fillRect(HUB_DOOR.x * T - 26, Y - 46, 52, 46); c.strokeRect(HUB_DOOR.x * T - 26, Y - 46, 52, 46);
      c.fillStyle = '#c8553d'; c.beginPath(); c.moveTo(D0 + 4, Y - 52); c.lineTo(D1 - 4, Y - 52); c.lineTo(D1, Y - 40); c.lineTo(D0, Y - 40); c.closePath(); c.fill(); c.stroke(); // awning
      c.fillStyle = '#f4ead5'; for (let x = D0 + 10; x < D1 - 6; x += 16) c.fillRect(x, Y - 51, 6, 10);
    }
    label(c, 'GRACEFULLY MADE', HUB_DOOR.x * T, Y - 58, '#ffd98a');
    c.globalAlpha = 1;
  }
  if (roof > 0.01) {
    c.globalAlpha = roof;
    c.fillStyle = tile(c, 'roofMembrane') ?? '#5f6a64'; c.fillRect(X0, HUB.y * T - H, X1 - X0, HUB.h * T); c.strokeRect(X0, HUB.y * T - H, X1 - X0, HUB.h * T);
    c.fillStyle = green(c); c.fillRect(X0 + 12, HUB.y * T - H + 12, (X1 - X0) * 0.38, HUB.h * T - 24); // green roof over the west wing
    for (let x = X0 + (X1 - X0) * 0.55; x < X1 - 30; x += 40) { c.fillStyle = tile(c, 'skylight') ?? 'rgba(170,205,215,.8)'; c.fillRect(x, HUB.y * T - H + 20, 26, HUB.h * T - 40); c.strokeRect(x, HUB.y * T - H + 20, 26, HUB.h * T - 40); } // skylights
    c.lineWidth = 4; c.strokeRect(X0, HUB.y * T - H, X1 - X0, HUB.h * T); ink(c); // parapet
    label(c, 'STUDENT HUB', (X0 + X1) / 2, HUB.y * T - H + 30);
    c.globalAlpha = 1;
  }
}

/** Y-sorted campus scenery (main.ts merges players and walkers in). */
export function campusProps(c: Ctx, s: State, t: number): Drawable[] {
  const night = nightOf(s);
  return [
    { y: span(BRUTALIST.upper).y1, draw: () => brutalist(c, night) },
    { y: span(PAVILION.roof).y1, draw: () => pavilion(c, night) },
    { y: HUB.y + HUB.h, draw: () => hub(c, night) },
    ...outdoorProps(c, s, t),
  ];
}

/** Café clock hour, 0–24: the 8-minute day starts at noon and is darkest at midnight (matches nightOf). */
export const hourOf = (s: State) => ((s.time / 480) * 24 + 12) % 24;
const bump = (h: number, a: number, b: number) => (h <= a || h >= b ? 0 : Math.sin(((h - a) / (b - a)) * Math.PI));

/** Screen-space weather over the campus: morning mist, slanting afternoon sunbeams, a warm dusk wash. */
export function sky(c: Ctx, s: State, w: number, h: number, t: number) {
  const hr = hourOf(s), mist = bump(hr, 4.5, 10), beams = bump(hr, 12.5, 17.5), dusk = bump(hr, 16.5, 20.5);
  if (mist > 0.01) {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, `rgba(225,232,236,${0.32 * mist})`); g.addColorStop(0.6, `rgba(225,232,236,${0.12 * mist})`); g.addColorStop(1, `rgba(225,232,236,${0.3 * mist})`);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) { // drifting banks
      const x = ((i * 0.27 + t * 0.008) % 1.4 - 0.2) * w, y = (0.2 + i * 0.16) * h;
      const r = c.createRadialGradient(x, y, 0, x, y, w * 0.25);
      r.addColorStop(0, `rgba(240,244,246,${0.22 * mist})`); r.addColorStop(1, 'rgba(240,244,246,0)');
      c.fillStyle = r; c.fillRect(x - w * 0.25, y - w * 0.25, w * 0.5, w * 0.5);
    }
  }
  if (beams > 0.01) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const x = ((i * 0.31 + t * 0.004) % 1.3 - 0.15) * w, bw = w * (0.05 + 0.03 * (i % 2));
      c.fillStyle = `rgba(255,214,140,${0.07 * beams})`;
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x + bw, 0); c.lineTo(x + bw - h * 0.5, h); c.lineTo(x - h * 0.5, h); c.closePath(); c.fill();
    }
    c.restore();
  }
  if (dusk > 0.01) { c.fillStyle = `rgba(255,140,70,${0.14 * dusk})`; c.fillRect(0, 0, w, h); }
}

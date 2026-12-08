// Cosmetic, client-local traffic round the block: cars follow townMap ROUTES (two loops that turn at the corners,
// through routes that enter and leave the map), round their corners, brake for anyone on a crossing or in the lane
// ahead, queue behind each other, and a different car comes along each time one leaves.
import { CROSSINGS, ROUTES, type Pt } from '../../shared/townMap.ts';
import { drawProp, HW, isoX, isoY } from './iso.ts';
import type { Actor } from './render.ts';

const VARIANTS = 10, CRUISE = 3.4, R = 1.6; // tiles/s; corner radius in tiles
const routes = ROUTES.map((r) => {
  const pts = r.loop ? [...r.pts, r.pts[0]] : r.pts, len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return { loop: !!r.loop, pts, len, total: len.at(-1)! };
});
interface Car { r: number; s: number; v: number; skin: number; brake: number; stuck: number }
const cars: Car[] = routes.flatMap((r, i) => Array.from({ length: r.loop ? 3 : 1 }, (_, j) => ({ r: i, s: (r.total * (j + 0.3 + i * 0.17)) / (r.loop ? 3 : 1) % r.total, v: CRUISE, skin: (i * 3 + j * 7) % VARIANTS, brake: 0, stuck: 0 })));

const lerp = (a: Pt, b: Pt, k: number): Pt => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
function raw(ri: number, s: number): Pt {
  const r = routes[ri];
  s = r.loop ? ((s % r.total) + r.total) % r.total : Math.max(0, Math.min(r.total, s));
  let i = 1;
  while (i < r.len.length - 1 && r.len[i] < s) i++;
  return lerp(r.pts[i - 1], r.pts[i], (s - r.len[i - 1]) / (r.len[i] - r.len[i - 1] || 1));
}
/** Position along a route with its corners rounded: near a vertex, a quadratic curve from R before it to R after. */
export function along(ri: number, s: number): Pt {
  const r = routes[ri];
  const ss = r.loop ? ((s % r.total) + r.total) % r.total : s;
  for (let i = 1; i < r.len.length - (r.loop ? 0 : 1); i++) {
    const d = ss - r.len[i];
    const dw = r.loop && i === r.len.length - 1 ? [d, d + r.total].find((v) => Math.abs(v) < R) : Math.abs(d) < R ? d : undefined;
    if (dw === undefined) continue;
    const at = r.len[i], k = (dw + R) / (2 * R), a = raw(ri, at - R), c = raw(ri, at + R), b = r.pts[i % (r.pts.length - (r.loop ? 1 : 0))];
    return lerp(lerp(a, b, k), lerp(b, c, k), k);
  }
  return raw(ri, s);
}
const near = (p: Pt, q: Pt, d: number) => Math.abs(p.x - q.x) < d && Math.abs(p.y - q.y) < d;
const inCrossing = (p: Pt, pad = 0) => CROSSINGS.find((c) => p.x > c.x - pad && p.x < c.x + c.w + pad && p.y > c.y - pad && p.y < c.y + c.h + pad);

/** `people`: foot points in tiles. */
export function stepCars(dt: number, people: Pt[]) {
  const pos = cars.map((c) => along(c.r, c.s));
  cars.forEach((c, i) => {
    const r = routes[c.r], me = pos[i], next = along(c.r, c.s + 0.5), hd = { x: next.x - me.x, y: next.y - me.y };
    let stop = false;
    for (const d of [1.6, 2.4, 3.2]) {
      const p = along(c.r, c.s + d), cr = inCrossing(p);
      if (people.some((q) => near(q, p, 0.9))) stop = true; // someone in the lane ahead
      if (cr && people.some((q) => inCrossing(q, 0.6) === cr)) stop = true; // someone on (or stepping onto) the zebra
      if (c.stuck < 3) cars.forEach((o, j) => { // queue behind cars ahead; at a junction, yield to whoever is already in it
        if (j === i || !near(pos[j], p, 0.9)) return;
        const on = along(o.r, o.s + 0.5), od = { x: on.x - pos[j].x, y: on.y - pos[j].y };
        if (hd.x * od.x + hd.y * od.y > 0.05 || d < 2 || j < i) stop = true;
      });
    }
    const want = stop ? 0 : CRUISE;
    c.brake = want < c.v ? 1 : 0;
    c.v += Math.max(-9 * dt, Math.min(2 * dt, want - c.v));
    c.stuck = c.v < 0.1 ? c.stuck + dt : 0;
    if (c.stuck > 4.5) c.stuck = 0; // waited long enough: creep on through (cosmetic, never a gridlock)
    c.s += c.v * dt;
    if (r.loop) c.s %= r.total;
    else if (c.s > r.total) Object.assign(c, { s: 0, skin: (c.skin + 3) % VARIANTS });
  });
}

/** Is (x, y) tiles inside a car's body? */
export const carAt = (x: number, y: number) => cars.some((c) => near(along(c.r, c.s), { x, y }, 0.9));

export const carActors = (): Actor[] => cars.map((car) => {
  const p = along(car.r, car.s), n = along(car.r, car.s + 0.4), dx = n.x - p.x, dy = n.y - p.y, alongX = Math.abs(dx) >= Math.abs(dy);
  return {
    x: p.x, y: p.y, hw: alongX ? 1.25 : 0.6, hd: alongX ? 0.6 : 1.25, h: 28,
    draw: (c, sx, sy) => drawProp(c, `car/${alongX ? (dx > 0 ? 'E' : 'W') : dy > 0 ? 'S' : 'N'}/${car.skin}`, sx, sy, `${alongX ? 'carX' : 'carY'}/${car.skin}`),
    lights: (l, dark) => {
      if (dark < 0.2 && !car.brake) return;
      const m = Math.hypot(dx, dy) || 1, ux = dx / m, uy = dy / m;
      const glow = (x: number, y: number, r: number, color: string, k: number) => {
        const sx = isoX(x, y), sy = isoY(x, y), g = l.createRadialGradient(sx, sy, 0, sx, sy, r);
        g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
        l.globalAlpha = Math.min(1, k); l.fillStyle = g; l.beginPath(); l.ellipse(sx, sy, r, r / 2, 0, 0, Math.PI * 2); l.fill(); l.globalAlpha = 1;
      };
      if (dark > 0.2) glow(p.x + ux * 3, p.y + uy * 3, HW * 3, '#ffe3a0', dark);
      if (car.brake) glow(p.x - ux * 1.4, p.y - uy * 1.4, HW * 1.2, '#ff5040', 0.8);
    },
  };
});

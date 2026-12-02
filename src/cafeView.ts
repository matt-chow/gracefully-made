// Café interior entities: stations, counter, furniture, guests, held items and timers.
import { BOOK, COUNTER, DRINKS, drinkFor, FURNITURE, hasStation, PICKUP, REGISTER, seats, STATIONS, TABLET } from '../shared/cafe.ts';
import { randomLook, type Held, type Look, type State, type Station, type ZoneId } from '../shared/state.ts';
import { box, drawChar, ink, INK, label, rr, shadow, T, type Ctx } from './draw.ts';
import { rng, type Drawable } from './scene.ts';
import { icon, iconFor, npc } from './sprites.ts';

const looks = new Map<number, Look>();
const lookFor = (seed: number) => looks.get(seed) ?? (looks.set(seed, randomLook(rng(seed))), looks.get(seed)!);

const TOP = '#e9dcc0', FRONT = '#6b4a33';

// The server moves guests and staff in 5 Hz steps. Replay each step over one tick so they glide
// instead of hopping (they render ~200 ms behind, which nobody notices on NPCs).
const TICK = 0.2;
const glide = new Map<number, { x: number; y: number; fx: number; fy: number; tx: number; ty: number; t0: number }>();
function smooth(e: { id: number; x: number; y: number }, t: number) {
  let g = glide.get(e.id);
  if (!g || Math.hypot(e.x - g.tx, e.y - g.ty) > 3) glide.set(e.id, (g = { x: e.x, y: e.y, fx: e.x, fy: e.y, tx: e.x, ty: e.y, t0: t }));
  else if (e.x !== g.tx || e.y !== g.ty) Object.assign(g, { fx: g.x, fy: g.y, tx: e.x, ty: e.y, t0: t });
  const k = Math.min(1, (t - g.t0) / TICK);
  g.x = g.fx + (g.tx - g.fx) * k;
  g.y = g.fy + (g.ty - g.fy) * k;
  return { x: g.x, y: g.y, moving: k < 1 };
}
const STATION_H = 0.75 * T;

export function drawStains(c: Ctx, s: State) {
  for (const st of s.stains) {
    const r = rng(st.id);
    c.fillStyle = 'rgba(70,40,20,.35)';
    c.beginPath();
    for (let i = 0; i < 3; i++) c.ellipse(st.x * T + (r() - 0.5) * 10, st.y * T + (r() - 0.5) * 6, 7 + r() * 6, 4 + r() * 3, 0, 0, 7);
    c.fill();
  }
}

export function cafeProps(c: Ctx, s: State, t: number): Drawable[] {
  const out: Drawable[] = [];
  for (const st of STATIONS) {
    if (!hasStation(s, st.kind)) continue;
    const { r, kind } = st;
    out.push({ y: r.y + r.h, draw: () => station(c, kind, s.st[kind], r.x * T, r.y * T, r.w * T, r.h * T, t) });
  }
  out.push({ y: COUNTER.y + COUNTER.h, draw: () => counter(c, s) });

  out.push(...furnitureProps(c, s, 'cafe', t));
  for (const seat of seats(s)) out.push({ y: seat.y - 0.05, draw: () => chair(c, seat.x * T, seat.y * T, seat.x < seat.mug.x) });
  for (const m of s.mugs) out.push({ y: m.y + 0.7, draw: () => mug(c, m.x * T, m.y * T - 0.5 * T) });

  for (const b of s.boxes) out.push({ y: b.y, draw: () => crate(c, b.x * T, b.y * T, b.item) });
  const live = new Set([...s.workers, ...s.guests].map((e) => e.id));
  for (const id of glide.keys()) if (!live.has(id)) glide.delete(id);
  for (const w of s.workers) {
    const to = w.path[0], p = smooth(w, t);
    const dir = to ? (Math.abs(to.x - w.x) > Math.abs(to.y - w.y) ? (to.x < w.x ? 1 : 2) : to.y < w.y ? 3 : 0) : w.y < 4 ? 3 : 0;
    out.push({ y: p.y, draw: () => {
      drawChar(c, p.x * T, p.y * T, lookFor(w.seed), dir, t + w.id, !!to || p.moving, true);
      drawHeld(c, p.x * T, p.y * T, w.held, dir);
      label(c, w.kind === 'barista' ? 'Barista' : 'Cleaner', p.x * T, p.y * T - 50, '#e9dcc0');
    } });
  }

  for (const g of s.guests) {
    const to = g.path[0], p = smooth(g, t);
    const moving = !!to || p.moving;
    const dir = to ? (Math.abs(to.x - g.x) > Math.abs(to.y - g.y) ? (to.x < g.x ? 1 : 2) : to.y < g.y ? 3 : 0) : g.seat && g.st === 'drink' ? (seatFacing(s, g.seat) ?? 0) : 3;
    out.push({ y: p.y, draw: () => {
      npc(c, g.seed, dir, t + g.id, moving, p.x * T, p.y * T) || drawChar(c, p.x * T, p.y * T, lookFor(g.seed), dir, t + g.id, moving);
      if (g.st === 'drink' && !moving) drawHeld(c, p.x * T, p.y * T, { k: 'cup', parts: DRINKS[g.drink!].parts }, dir);
      if (g.st === 'wait') bubble(c, p.x * T, p.y * T - 50, g.drink!);
      if (g.st === 'queue' && !moving && g.x < 3 && g.y < 5.7) bubble(c, p.x * T, p.y * T - 50, null);
    } });
  }
  return out;
}

export function furnitureProps(c: Ctx, s: State, zone: ZoneId, t: number): Drawable[] {
  return s.furniture.filter((f) => f.zone === zone).map((f) => {
    const d = FURNITURE[f.kind];
    return { y: d.floor ? -99 : f.y + d.h, draw: () => drawFurniture(c, f.kind, f.x * T, f.y * T, d.w * T, d.h * T, t) };
  });
}

const seatFacing = (s: State, key: string) => {
  const seat = seats(s).find((x) => x.key === key);
  return seat ? ((seat.x < seat.mug.x ? 2 : 1) as 1 | 2) : null;
};

function station(c: Ctx, kind: string, st: Station, x: number, y: number, w: number, d: number, t: number) {
  ink(c);
  if (kind === 'trash') {
    shadow(c, x + w / 2, y + d, w / 2, 4);
    box(c, x + 2, y + 4, w - 4, d - 4, 0.8 * T, '#3d4a4f', '#56656b');
    rr(c, x, y - 0.8 * T + 1, w, 6, 2, '#2f3a3f');
    return timer(c, st, x + w / 2, y, t);
  }
  box(c, x, y, w, d, STATION_H, TOP, FRONT);
  c.fillStyle = 'rgba(0,0,0,.12)';
  c.fillRect(x + 3, y + d - STATION_H + 6, w - 6, 2);
  const top = y - STATION_H; // y of the counter surface's back edge
  const cx = x + w / 2, sy = top + d * 0.6; // where things stand on the surface
  const busy = st.t > 0;
  switch (kind) {
    case 'cups':
      for (let i = 0; i < 3; i++) rr(c, cx - 6, sy - 10 - i * 5, 12, 8, 2, i === 2 ? '#f4ead5' : '#e9dcc0');
      break;
    case 'grinder':
      rr(c, cx - 8, sy - 22, 16, 22, 3, '#c8553d');
      c.beginPath(); c.moveTo(cx - 10, sy - 36); c.lineTo(cx + 10, sy - 36); c.lineTo(cx + 5, sy - 22); c.lineTo(cx - 5, sy - 22); c.closePath();
      c.fillStyle = 'rgba(180,220,235,.7)'; c.fill(); c.stroke();
      c.fillStyle = '#4a2a18'; c.fillRect(cx - 6, sy - 30, 12, 7);
      if (busy) steam(c, cx, sy - 36, t);
      if (st.ready) portafilter(c, cx, sy + 2);
      break;
    case 'espresso': {
      rr(c, x + 3, sy - 28, w - 6, 28, 4, '#b9c2c6');
      rr(c, x + 3, sy - 32, w - 6, 7, 3, '#8a9499');
      for (const gx of [cx - 11, cx + 11]) rr(c, gx - 4, sy - 12, 8, 5, 1, INK);
      c.beginPath(); c.arc(cx, sy - 20, 3, 0, 7); c.fillStyle = st.n === 2 ? '#7bd36a' : st.n === 1 ? '#e0a43a' : '#c8553d'; c.fill(); c.stroke();
      if (st.cup) drawCup(c, cx - 11, sy, st.cup);
      if (busy) steam(c, cx, sy - 34, t);
      break;
    }
    case 'steamer':
      rr(c, cx - 3, sy - 30, 6, 22, 2, '#8a9499');
      rr(c, cx + 1, sy - 12, 10, 12, 2, '#c9d1d4'); // pitcher
      if (st.cup) drawCup(c, cx - 8, sy, st.cup);
      if (busy) steam(c, cx, sy - 30, t);
      break;
    case 'assembly':
      rr(c, x + 5, sy - 18, 7, 18, 2, '#7a4a32');
      rr(c, x + 15, sy - 12, 9, 12, 2, '#8db36a');
      rr(c, x + 27, sy - 11, 12, 11, 3, '#a9d0de');
      rr(c, x + 42, sy - 16, 10, 16, 3, '#2f3a3f');
      break;
    case 'sink':
      rr(c, x + 6, sy - 9, w - 12, 9, 3, '#7ea6b8');
      rr(c, cx - 2, sy - 22, 4, 13, 2, '#b9c2c6');
      for (let i = 0; i < Math.min(st.n, 6); i++) mug(c, x + 12 + (i % 3) * 10, sy - 2 - Math.floor(i / 3) * 6);
      if (busy) bubbles(c, cx, sy - 10, t);
      break;
    case 'dishReturn':
      rr(c, x + 4, sy - 20, w - 8, 20, 2, '#a46f44');
      for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + 4, sy - i * 5); c.lineTo(x + w - 4, sy - i * 5); c.stroke(); }
      break;
  }
  timer(c, st, cx, top, t);
}

/** Progress ring while working; bouncing "!" when something's ready to collect. */
function timer(c: Ctx, st: Station, x: number, y: number, t: number) {
  const ready = st.t <= 0 && (st.ready || !!st.cup);
  if (st.t <= 0 && !ready) return;
  const ry = y - 30 - (ready ? Math.abs(Math.sin(t * 5)) * 4 : 0);
  ink(c);
  c.beginPath(); c.arc(x, ry, 9, 0, 7); c.fillStyle = '#f4ead5'; c.fill(); c.stroke();
  if (ready) {
    c.fillStyle = '#4f7a5a';
    c.font = '700 12px Fredoka, system-ui, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('!', x, ry + 1);
    return;
  }
  c.beginPath();
  c.moveTo(x, ry);
  c.arc(x, ry, 6, -Math.PI / 2, -Math.PI / 2 + (1 - st.t / st.dur) * Math.PI * 2);
  c.fillStyle = '#4f7a5a';
  c.fill();
}

function steam(c: Ctx, x: number, y: number, t: number) {
  c.fillStyle = 'rgba(255,255,255,.7)';
  for (let i = 0; i < 3; i++) {
    const k = (t * 1.5 + i / 3) % 1;
    c.beginPath(); c.arc(x + Math.sin(k * 6 + i) * 4, y - k * 16, 2 + k * 3, 0, 7); c.fill();
  }
}

function bubbles(c: Ctx, x: number, y: number, t: number) {
  c.strokeStyle = 'rgba(255,255,255,.9)';
  c.lineWidth = 1;
  for (let i = 0; i < 4; i++) { const k = (t + i / 4) % 1; c.beginPath(); c.arc(x - 10 + i * 7, y - k * 10, 2, 0, 7); c.stroke(); }
  ink(c);
}

function counter(c: Ctx, s: State) {
  ink(c);
  const { x, y, w, h } = COUNTER;
  box(c, x * T, y * T, w * T, h * T, 0.85 * T, '#e9dcc0', '#7a4f33');
  for (let px = x * T + 0.9 * T; px < (x + w) * T - 8; px += 1.2 * T) rr(c, px, (y + h) * T - 0.85 * T + 5, 0.9 * T, 0.85 * T - 10, 2, '#86593b');
  // pickup mat along the front edge, where waiting guests collect their drinks
  const py = (PICKUP.y + PICKUP.h) * T - 0.85 * T;
  rr(c, PICKUP.x * T + 4, py - 0.42 * T, PICKUP.w * T - 8, 0.36 * T, 3, '#4f7a5a');
  label(c, 'PICKUP', (PICKUP.x + PICKUP.w / 2) * T, py + 0.62 * T, '#f4ead5');
  for (const cup of s.counter) drawCup(c, cup.x * T, (y + 0.45) * T - 0.85 * T, cup.parts);
  const rx = REGISTER.x * T, ry = REGISTER.y * T - 0.85 * T;
  rr(c, rx + 6, ry + 2, REGISTER.w * T - 12, 14, 2, '#2f3a3f');
  rr(c, rx + 8, ry - 14, REGISTER.w * T - 16, 15, 2, '#2f3a3f');
  c.fillStyle = '#7bd36a';
  c.fillRect(rx + 11, ry - 11, REGISTER.w * T - 22, 9);
  const tx = TABLET.x * T + 6, ty = TABLET.y * T - 0.85 * T - 4;
  rr(c, tx, ty - 12, TABLET.w * T - 12, 16, 3, '#2f3a3f');
  c.fillStyle = '#a9d0de';
  c.fillRect(tx + 3, ty - 9, TABLET.w * T - 18, 10);
  // open recipe book: leather cover peeking out under two cream pages
  const bx = BOOK.x * T + 3, by = BOOK.y * T - 0.85 * T - 2, bw = BOOK.w * T - 6;
  rr(c, bx - 2, by - 10, bw + 4, 13, 3, '#7a2e2e');
  rr(c, bx, by - 12, bw / 2, 12, 2, '#fffaf0');
  rr(c, bx + bw / 2, by - 12, bw / 2, 12, 2, '#fffaf0');
  c.fillStyle = '#c9b48f';
  for (let i = 0; i < 3; i++) { c.fillRect(bx + 3, by - 9 + i * 3, bw / 2 - 6, 1); c.fillRect(bx + bw / 2 + 3, by - 9 + i * 3, bw / 2 - 6, 1); }
  c.fillStyle = '#e0a43a';
  c.fillRect(bx + bw / 2 - 1, by - 12, 2, 16); // ribbon bookmark
}

export function drawFurniture(c: Ctx, kind: string, x: number, y: number, w: number, d: number, t: number) {
  ink(c);
  if (kind === 'table') {
    shadow(c, x + w / 2, y + d - 2, w / 2, 5);
    rr(c, x + w / 2 - 3, y + d - 0.55 * T, 6, 0.55 * T - 4, 1, '#5a3a26');
    box(c, x - 2, y + 4, w + 4, d - 8, 0.55 * T, '#c08a55', '#8a5a3c');
  } else if (kind === 'rug') {
    rr(c, x, y, w, d, 6, '#9b5d9a');
    rr(c, x + 6, y + 6, w - 12, d - 12, 4, '#c8553d', false);
    c.strokeStyle = '#e0a43a';
    c.strokeRect(x + 12, y + 12, w - 24, d - 24);
  } else if (kind === 'lamp') {
    c.fillStyle = 'rgba(255,220,150,.18)';
    c.beginPath(); c.ellipse(x + w / 2, y + d, 26, 10, 0, 0, 7); c.fill();
    shadow(c, x + w / 2, y + d - 2, w / 2, 3);
    rr(c, x + w / 2 - 2, y + d - 44, 4, 40, 1, '#2f3a3f');
    c.beginPath(); c.moveTo(x - 2, y + d - 44); c.lineTo(x + w + 2, y + d - 44); c.lineTo(x + w - 4, y + d - 60); c.lineTo(x + 4, y + d - 60); c.closePath();
    c.fillStyle = '#f2d9a0'; c.fill(); c.stroke();
  } else if (kind === 'shelf') {
    shadow(c, x + w / 2, y + d, w / 2, 4);
    box(c, x, y, w, d, 1.6 * T, '#8a5a3c', '#6b4a33');
    const top = y + d - 1.6 * T;
    const books = ['#c8553d', '#3f7f6e', '#e0a43a', '#5b6fb5', '#9b5d9a'];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
      c.fillStyle = books[(i + r * 2) % books.length];
      c.fillRect(x + 4 + i * ((w - 8) / 6), top + 6 + r * 16, (w - 8) / 6 - 1, 12);
    }
  } else if (kind === 'sofa') {
    shadow(c, x + w / 2, y + d, w / 2, 5);
    box(c, x, y, w, d * 0.4, 0.95 * T, '#8c4763', '#6e3550');
    box(c, x, y + d * 0.4, w, d * 0.6, 0.45 * T, '#7a3b55', '#5e2c41');
    box(c, x - 4, y, 8, d, 0.6 * T, '#6e3550', '#5e2c41');
    box(c, x + w - 4, y, 8, d, 0.6 * T, '#6e3550', '#5e2c41');
  } else if (kind === 'plant') {
    shadow(c, x + w / 2, y + d - 2, w / 2, 4);
    box(c, x + 4, y + 6, w - 8, d - 8, 12, '#c8553d', '#9a3f2c');
    const sway = Math.sin(t * 1.4 + x) * 1.2;
    for (const [dx, dy, r] of [[-7, -22, 8], [7, -24, 8], [0, -32, 9]] as const) {
      c.beginPath(); c.arc(x + w / 2 + dx + sway, y + d / 2 + dy, r, 0, 7); c.fillStyle = '#5e8a4f'; c.fill(); c.stroke();
    }
  }
}

function crate(c: Ctx, x: number, y: number, item: string) {
  ink(c);
  shadow(c, x, y, 12, 4);
  box(c, x - 10, y - 8, 20, 10, 14, '#d9a86c', '#b8844f');
  c.fillStyle = '#8a5a3c';
  c.fillRect(x - 2, y - 22, 4, 10);
  label(c, item, x, y - 26);
}

function chair(c: Ctx, x: number, y: number, facingRight: boolean) {
  ink(c);
  box(c, x - 8, y - 6, 16, 10, 10, '#a46f44', '#7a4f33');
  rr(c, facingRight ? x - 10 : x + 6, y - 26, 4, 22, 1, '#7a4f33');
}

function mug(c: Ctx, x: number, y: number) {
  rr(c, x - 4, y - 7, 8, 7, 2, '#f4ead5');
  c.fillStyle = 'rgba(90,50,20,.6)';
  c.fillRect(x - 3, y - 6, 6, 2);
}

function portafilter(c: Ctx, x: number, y: number) {
  c.beginPath(); c.ellipse(x, y - 4, 7, 4, 0, 0, 7); c.fillStyle = '#4a2a18'; c.fill(); c.stroke();
  rr(c, x + 6, y - 6, 10, 4, 2, INK);
}

export function drawCup(c: Ctx, x: number, y: number, parts: string[]) {
  ink(c);
  const d = drinkFor(parts);
  rr(c, x - 5, y - 12, 10, 12, 2, '#f4ead5');
  rr(c, x - 5, y - 8, 10, 4, 0, '#a46f44');
  const fill = d ? DRINKS[d].color : parts.includes('matcha') ? '#8db36a' : parts.includes('espresso') || parts.includes('coldbrew') ? '#4a2a18' : parts.includes('milk') ? '#efe4cc' : null;
  if (fill) { c.fillStyle = parts.includes('foam') ? '#fffaf0' : fill; c.fillRect(x - 3, y - 11, 6, 2); }
  if (parts.includes('ice')) { c.fillStyle = '#a9d0de'; c.fillRect(x - 3, y - 14, 3, 3); c.fillRect(x + 1, y - 13, 3, 3); }
}

export function drawHeld(c: Ctx, x: number, y: number, h: Held | null, dir: number) {
  if (!h) return;
  const hx = x + (dir === 1 ? -11 : dir === 2 ? 11 : 0), hy = y - 14;
  if (icon(c, iconFor(h), Math.round(hx) - 8, Math.round(hy) - 12, 16)) return;
  if (h.k === 'cup') drawCup(c, hx, hy, h.parts);
  else if (h.k === 'grounds') { ink(c); portafilter(c, hx, hy); }
  else { ink(c); for (let i = 0; i < Math.min(h.n, 4); i++) mug(c, hx, hy - i * 6); }
}

/** 32×32 inventory icon for the hotbar. */
export function drawIcon(c: Ctx, h: Held | null) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, 32, 32);
  if (!h || icon(c, iconFor(h), 0, 0)) return;
  c.setTransform(2, 0, 0, 2, 0, 0);
  drawHeld(c, 8, h.k === 'mugs' ? 26 : 22, h, 0);
}

function bubble(c: Ctx, x: number, y: number, drink: string | null) {
  ink(c);
  rr(c, x - 13, y - 22, 26, 20, 7, '#fffaf0');
  c.beginPath(); c.moveTo(x - 4, y - 3); c.lineTo(x, y + 3); c.lineTo(x + 4, y - 3); c.fillStyle = '#fffaf0'; c.fill();
  if (drink) {
    drawCup(c, x, y - 6, DRINKS[drink].parts);
    label(c, DRINKS[drink].name, x, y - 24);
  } else {
    c.fillStyle = INK;
    c.font = '700 12px Fredoka, system-ui, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('…', x, y - 13);
  }
}

// Café interior entities: stations, counter, furniture, guests, held items and timers.
import { BACK, BOOK, builtInSeat, COUNTER, DRINKS, drinkFor, FURNITURE, furnRect, hasStation, surface, persona, PICKUP, REGISTER, seats, STATIONS, TABLET, WALL_BAND } from '../shared/cafe.ts';
import { cleanerRole, offDuty } from '../shared/workers.ts';
import { randomLook, type Dir, type Held, type Look, type State, type Station, type ZoneId } from '../shared/state.ts';
import { FIXTURES, NOOK } from '../shared/world.ts';
import { isoFacing } from '../shared/townMap.ts';
import { isoX, isoY, type Item } from './town/iso.ts';
import { block, group, piece, shell } from './town/room.ts';
import type { Actor } from './town/render.ts';
import { box, ink, INK, label, rr, T, type Ctx } from './draw.ts';
import { rng, type Drawable } from './scene.ts';
import { a11y } from './a11y.ts';
import { band, CharacterSpriteRenderer, env, icon, iconFor, iconsReady, isoSprite, prop, slab, type Act } from './sprites.ts';

/** A player standing at a station that's running works it with their hands. */
export const actAt = (s: State, x: number, y: number): Act | null =>
  STATIONS.some((st) => s.st[st.kind]?.t > 0 && x > st.r.x - 0.6 && x < st.r.x + st.r.w + 0.6 && y < st.r.y + st.r.h + 1.4) ? 'craft' : null;

const looks = new Map<number, Look>();
export const lookFor = (seed: number) => looks.get(seed) ?? (looks.set(seed, randomLook(rng(seed))), looks.get(seed)!);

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
const STATION_H = 0.75 * T, CH = 0.85 * T; // back-counter and front-counter heights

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
  // one continuous back counter under the machines (and the gaps between them), sink run included
  out.push({ y: 1.89, draw: () => { for (const r of BACK) slab(c, r.x * T, r.y * T, r.w * T, r.h * T, STATION_H); } });
  // cups parked on the back counter sit on its surface, in front of the machines
  out.push({ y: 1.91, draw: () => { for (const cup of s.counter) if (cup.y !== undefined) drawCup(c, cup.x * T, (cup.y + 0.55) * T - STATION_H, cup.parts); } });
  for (const st of STATIONS) {
    if (!hasStation(s, st.kind)) continue;
    const { r, kind } = st;
    out.push({ y: r.y + r.h, draw: () => station(c, kind, s.st[kind], r.x * T, r.y * T, r.w * T, r.h * T, t) });
  }
  out.push({ y: COUNTER.y + COUNTER.h, draw: () => counter(c, s) });

  out.push(...furnitureProps(c, s, 'cafe', t));
  for (const seat of seats(s)) if (!builtInSeat(seat.key)) out.push({ y: seat.y - 0.05, draw: () => chair(c, seat.x * T, seat.y * T, seat.x < seat.mug.x) });
  for (const m of s.mugs) out.push({ y: m.y + 0.7, draw: () => mug(c, m.x * T, m.y * T - 0.5 * T) });

  for (const b of s.boxes) out.push({ y: b.y, draw: () => crate(c, b.x * T, b.y * T, b.item) });
  const live = new Set([...s.workers, ...s.guests].map((e) => e.id));
  for (const id of glide.keys()) if (!live.has(id)) glide.delete(id);
  for (const w of s.workers.filter((w) => !offDuty(s, w))) {
    const to = w.path[0], p = smooth(w, t);
    const dir = to ? (Math.abs(to.x - w.x) > Math.abs(to.y - w.y) ? (to.x < w.x ? 1 : 2) : to.y < w.y ? 3 : 0) : w.y < 4 ? 3 : 0;
    out.push({ y: p.y, draw: () => {
      const job = w.todo[0], busy = !to && !p.moving && !!job && w.t > 0 && job.k !== 'idle';
      CharacterSpriteRenderer.draw(c, p.x * T, p.y * T, lookFor(w.seed), dir, t + w.id, !!to || p.moving, { role: w.kind === 'barista' ? 'barista' : 'cleaner', held: w.held, act: busy ? (w.kind === 'barista' ? 'craft' : 'clean') : null });
      if (job && job.secs > 0 && w.t > 0 && job.k !== 'idle') ring(c, p.x * T, p.y * T - 64, w.t / job.secs, JOB_ICON[job.k === 'carry' ? (job.part ?? 'carry') : job.k] ?? 'cups');
      else label(c, w.kind === 'barista' ? 'Barista' : { dishes: 'Dishwasher', floors: 'Janitor', both: 'Cleaner' }[cleanerRole(s, w)], p.x * T, p.y * T - 50, '#e9dcc0');
    } });
  }

  const waiting = s.guests.filter((g) => g.st === 'wait'); // numbered like the orders list (see orders())
  for (const g of s.guests) {
    const to = g.path[0], p = smooth(g, t);
    const moving = !!to || p.moving;
    const dir = to ? (Math.abs(to.x - g.x) > Math.abs(to.y - g.y) ? (to.x < g.x ? 1 : 2) : to.y < g.y ? 3 : 0) : g.seat && g.st === 'drink' ? (seatFacing(s, g.seat) ?? 0) : 3;
    out.push({ y: p.y, draw: () => {
      const sipping = g.st === 'drink' && !moving, holding = sipping || (g.togo && g.st === 'leave');
      CharacterSpriteRenderer.draw(c, p.x * T, p.y * T, lookFor(g.seed), dir, t + g.id, moving, { role: 'visitor', seed: g.seed, sit: sipping && !!g.seat, act: 'drink', held: holding && g.drink ? { k: 'cup', parts: DRINKS[g.drink].parts } : null, persona: persona(g.seed) });
      if (g.st === 'wait') bubble(c, p.x * T, p.y * T - 50, g.drink!, waiting.indexOf(g) + 1);
      if (g.st === 'queue' && !moving && g.x < 3 && g.y < 5.7) bubble(c, p.x * T, p.y * T - 50, null);
    } });
  }
  return out;
}

export function furnitureProps(c: Ctx, s: State, zone: ZoneId, t: number): Drawable[] {
  const tops = s.furniture.filter((f) => f.zone === zone && surface(f.kind)).map(furnRect);
  return s.furniture.filter((f) => f.zone === zone).map((f) => {
    const r = furnRect(f), d = FURNITURE[f.kind];
    // Table pieces sort just in front of the table they stand on; wall pieces behind everything on the floor.
    const host = d.anchor === 'table' ? tops.find((o) => r.x >= o.x && r.x < o.x + o.w && r.y >= o.y && r.y < o.y + o.h) : undefined;
    return { y: d.floor ? -99 : d.anchor === 'wall' ? -50 : host ? host.y + host.h + 0.01 : r.y + r.h, draw: () => drawPlaced(c, f, t) };
  });
}

/** A piece in its footprint, turned: a quarter turn shows its side profile, a half turn its back (flat pieces turn the image, never upside down). */
const TABLE_TOP = 14;
export function drawPlaced(c: Ctx, f: { kind: string; x: number; y: number; rot?: number }, t: number) {
  const d = FURNITURE[f.kind], r = furnRect(f), rot = (f.rot ?? 0) % 4;
  // A table piece stands on the table top, which is drawn TABLE_TOP px above the footprint.
  if (d.sprite) return void env(c, d.sprite, (r.x + r.w / 2) * T, (r.y + r.h) * T - (d.anchor === 'table' ? TABLE_TOP : 0));
  if (!rot) return drawFurniture(c, f.kind, r.x * T, r.y * T, d.w * T, d.h * T, t);
  if (!d.floor) { // `<sprite>Side` faces right; rot 1 turns the front to the left, so mirror it
    c.save();
    c.translate((r.x + r.w / 2) * T, 0);
    if (rot === 1) c.scale(-1, 1);
    drawFurniture(c, f.kind, (-r.w / 2) * T, r.y * T, r.w * T, r.h * T, t, rot === 2 ? 'Back' : 'Side');
    return void c.restore();
  }
  c.save();
  c.translate((r.x + r.w / 2) * T, (r.y + r.h / 2) * T);
  if (rot === 2) c.scale(-1, 1); else c.rotate(rot === 1 ? Math.PI / 2 : -Math.PI / 2);
  drawFurniture(c, f.kind, (-d.w / 2) * T, (-d.h / 2) * T, d.w * T, d.h * T, t);
  c.restore();
}

const seatFacing = (s: State, key: string) => {
  const seat = seats(s).find((x) => x.key === key);
  return seat ? (seat.dir ?? ((seat.x < seat.mug.x ? 2 : 1) as 1 | 2)) : null;
};

/** v2 sprites for the machines that have one so far. */
const V2_MACHINES: Record<string, string> = { cups: 'cupStack', grinder: 'grinder', espresso: 'espressoMachine', kettle: 'teaKettle', fridge: 'miniFridge', syrup: 'syrupRack' };
const MACHINES: Record<string, string> = { cups: 'cupStack', grinder: 'grinder', espresso: 'espresso', steamer: 'steamer', sink: 'sink', dishReturn: 'dishRack' };

function station(c: Ctx, kind: string, st: Station, x: number, y: number, w: number, d: number, t: number) {
  ink(c);
  if (kind === 'trash') {
    prop(c, 'trash', x + w / 2, y + d);
    return timer(c, st, x + w / 2, y, t, kind);
  }
  if (!slab(c, x, y, w, d, STATION_H)) { box(c, x, y, w, d, STATION_H, TOP, FRONT); band(c, 'counterFront', x, y + d, w, STATION_H); }
  const top = y - STATION_H; // y of the counter surface's back edge
  const cx = x + w / 2, sy = top + d * 0.6; // where things stand on the surface
  const busy = st.t > 0;
  if (!env(c, V2_MACHINES[kind] ?? '', cx, sy)) prop(c, MACHINES[kind], cx, sy);
  // live state drawn over the machine sprites
  if (kind === 'grinder' && st.ready) portafilter(c, cx, sy + 2);
  if (kind === 'espresso') {
    c.beginPath(); c.arc(cx, sy - 20, 3, 0, 7); c.fillStyle = st.n === 2 ? '#7bd36a' : st.n === 1 ? '#e0a43a' : '#c8553d'; c.fill(); c.stroke();
    // shape as well as colour (colour-blind safe): full = plain, one shot left = a bar, empty = a cross
    c.beginPath();
    if (st.n === 1) { c.moveTo(cx - 2, sy - 20); c.lineTo(cx + 2, sy - 20); }
    if (st.n === 0) { c.moveTo(cx - 2, sy - 22); c.lineTo(cx + 2, sy - 18); c.moveTo(cx + 2, sy - 22); c.lineTo(cx - 2, sy - 18); }
    c.stroke();
  }
  if (st.cup) drawCup(c, kind === 'espresso' ? cx - 11 : cx - 8, sy, st.cup);
  if (kind === 'sink') for (let i = 0; i < Math.min(st.n, 6); i++) mug(c, x + 12 + (i % 3) * 10, sy - 2 - Math.floor(i / 3) * 6);
  if (busy) kind === 'sink' ? bubbles(c, cx, sy - 10, t) : steam(c, cx, sy - 34, t);
  timer(c, st, cx, top, t, kind);
}

/** What each machine is working on, shown inside its timer. */
const STATION_ICON: Record<string, (st: Station) => string> = {
  cups: () => 'emptyCup', grinder: () => 'grounds', espresso: (st) => (st.cup ? 'espresso' : 'portafilter'), steamer: () => 'steamedMilk',
  fridge: () => 'latte', trash: () => 'dirtyDishes', sink: () => 'mug', dishReturn: () => 'dirtyMug', kettle: () => 'earlGrey', syrup: () => 'latte',
};
const JOB_ICON: Record<string, string> = { order: 'cups', wash: 'sponge', sink: 'dirtyMug', mug: 'dirtyMug', stain: 'mop', wipe: 'sponge', serve: 'latte', espresso: 'espresso', milk: 'steamedMilk', carry: 'emptyCup' };

/** Progress ring around an item icon; when `frac` is null it bounces with a "!" instead (ready to collect). */
function ring(c: Ctx, x: number, y: number, frac: number | null, item: string, t = 0) {
  const ry = y - (frac === null ? Math.abs(Math.sin(t * 5)) * 4 : 0);
  ink(c);
  c.beginPath(); c.arc(x, ry, 13, 0, 7); c.fillStyle = '#f4ead5'; c.fill(); c.stroke();
  if (frac !== null) {
    c.strokeStyle = '#4f7a5a'; c.lineWidth = 3;
    c.beginPath(); c.arc(x, ry, 11, -Math.PI / 2, -Math.PI / 2 + Math.min(1, frac) * Math.PI * 2); c.stroke();
    ink(c);
  }
  icon(c, item, x - 8, ry - 8, 16);
  if (frac === null) {
    c.beginPath(); c.arc(x + 11, ry - 10, 6, 0, 7); c.fillStyle = '#4f7a5a'; c.fill(); c.stroke();
    c.fillStyle = '#f4ead5'; c.font = '700 10px Fredoka, system-ui, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', x + 11, ry - 9);
  }
}

/** Timer over a machine: progress while it works (tamping included), "!" when something's ready. */
function timer(c: Ctx, st: Station, x: number, y: number, t: number, kind: string) {
  const ready = st.t <= 0 && (st.ready || !!st.cup);
  if (st.t <= 0 && !ready) return;
  ring(c, x, y - 32, ready ? null : 1 - st.t / st.dur, ready && st.cup ? iconFor({ k: 'cup', parts: st.cup }) : STATION_ICON[kind]?.(st) ?? 'cups', t);
}

function steam(c: Ctx, x: number, y: number, t: number) {
  if (a11y.calm) t = 0.2; // reduce motion: a still puff
  c.fillStyle = 'rgba(255,255,255,.7)';
  for (let i = 0; i < 3; i++) {
    const k = (t * 1.5 + i / 3) % 1;
    c.beginPath(); c.arc(x + Math.sin(k * 6 + i) * 4, y - k * 16, 2 + k * 3, 0, 7); c.fill();
  }
}

function bubbles(c: Ctx, x: number, y: number, t: number) {
  if (a11y.calm) t = 0.2;
  c.strokeStyle = 'rgba(255,255,255,.9)';
  c.lineWidth = 1;
  for (let i = 0; i < 4; i++) { const k = (t + i / 4) % 1; c.beginPath(); c.arc(x - 10 + i * 7, y - k * 10, 2, 0, 7); c.stroke(); }
  ink(c);
}

function counter(c: Ctx, s: State) {
  ink(c);
  const { x, y, w, h } = COUNTER;
  if (!slab(c, x * T, y * T, w * T, h * T, CH)) { box(c, x * T, y * T, w * T, h * T, CH, '#e9dcc0', '#7a4f33'); band(c, 'counterFront', x * T, (y + h) * T, w * T, CH); }
  // pickup mat along the front edge, where waiting guests collect their drinks
  const py = (PICKUP.y + PICKUP.h) * T - CH;
  rr(c, PICKUP.x * T + 4, py - 0.42 * T, PICKUP.w * T - 8, 0.36 * T, 3, '#4f7a5a');
  label(c, 'PICKUP', (PICKUP.x + PICKUP.w / 2) * T, py + 0.62 * T, '#f4ead5');
  for (const cup of s.counter) if (cup.y === undefined) drawCup(c, cup.x * T, (y + 0.45) * T - CH, cup.parts);
  const rx = (REGISTER.x + REGISTER.w / 2) * T, ry = REGISTER.y * T - CH + 14;
  if (!env(c, 'register', rx, ry)) prop(c, 'register', rx, ry);
  prop(c, 'tablet', (TABLET.x + TABLET.w / 2) * T, TABLET.y * T - CH + 2);
  prop(c, 'recipeBook', (BOOK.x + BOOK.w / 2) * T, BOOK.y * T - CH + 2);
}

export function drawFurniture(c: Ctx, kind: string, x: number, y: number, w: number, d: number, t: number, view: '' | 'Side' | 'Back' = '') {
  if (kind === 'lamp') {
    c.fillStyle = 'rgba(255,220,150,.18)';
    c.beginPath(); c.ellipse(x + w / 2, y + d, 26, 10, 0, 0, 7); c.fill();
  }
  // rugs and mats lie flat, so they're centred on their footprint rather than standing on its front edge
  const flat = !!FURNITURE[kind]?.floor;
  const name = kind === 'lamp' ? 'floorLamp' : kind;
  // no Side/Back sprite = looks the same from every side (plants, lamps), so it just stands upright
  if (!(view && prop(c, name + view, x + w / 2, y + d))) prop(c, name, x + w / 2, flat ? y + d / 2 : y + d, flat);
}

function crate(c: Ctx, x: number, y: number, item: string) {
  prop(c, 'crate', x, y);
  label(c, item, x, y - 36);
}

const chair = (c: Ctx, x: number, y: number, facingRight: boolean) => prop(c, facingRight ? 'chairR' : 'chairL', x, y + 4);

function mug(c: Ctx, x: number, y: number) {
  rr(c, x - 4, y - 7, 8, 7, 2, '#f4ead5');
  c.fillStyle = 'rgba(90,50,20,.6)';
  c.fillRect(x - 3, y - 6, 6, 2);
}

function portafilter(c: Ctx, x: number, y: number) {
  c.beginPath(); c.ellipse(x, y - 4, 7, 4, 0, 0, 7); c.fillStyle = '#4a2a18'; c.fill(); c.stroke();
  rr(c, x + 6, y - 6, 10, 4, 2, INK);
}

const cupIcons = new Map<string, string>();
/** A data URL of the drink's cup for HTML lists, drawn once per drink. */
export function cupIcon(drink: string) {
  if (!cupIcons.has(drink) && iconsReady()) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 40;
    const g = cv.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    g.scale(2, 2);
    drawCup(g, 5, 14, DRINKS[drink].parts);
    cupIcons.set(drink, cv.toDataURL());
  }
  return cupIcons.get(drink) ?? '';
}

export function drawCup(c: Ctx, x: number, y: number, parts: string[]) {
  icon(c, iconFor({ k: 'cup', parts }), x - 8, y - 15, 16); // the same per-drink art as the hotbar
}

/** 32×32 inventory icon for the hotbar. */
export function drawIcon(c: Ctx, h: Held | null) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, 32, 32);
  if (h) icon(c, iconFor(h), 0, 0);
}

/** Beveled steel-blue pixel panel (matches the HUD frames). */
function bevel(c: Ctx, x: number, y: number, w: number, h: number) {
  c.fillStyle = INK; c.fillRect(x, y, w, h);
  c.fillStyle = '#b9d0e6'; c.fillRect(x + 2, y + 2, w - 4, h - 4);
  c.fillStyle = '#33475c'; c.fillRect(x + 3, y + 3, w - 5, h - 5);
  c.fillStyle = '#4A6580'; c.fillRect(x + 3, y + 3, w - 6, h - 6);
  c.fillStyle = '#7EA2C4'; c.fillRect(x + 3, y + 3, w - 6, (h - 6) / 2);
}

function bubble(c: Ctx, x: number, y: number, drink: string | null, n = 0) {
  ink(c);
  rr(c, x - 13, y - 22, 26, 20, 7, '#fffaf0');
  c.beginPath(); c.moveTo(x - 4, y - 3); c.lineTo(x, y + 3); c.lineTo(x + 4, y - 3); c.fillStyle = '#fffaf0'; c.fill();
  if (n) { // order number, matching the orders list
    ink(c);
    c.beginPath(); c.arc(x - 14, y - 21, 6.5, 0, 7); c.fillStyle = '#9c4630'; c.fill(); c.stroke();
    c.fillStyle = '#fffaf0'; c.font = '700 9px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(String(n), x - 14, y - 20.5);
  }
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

// ───────── v3: the café in iso (src/town/room.ts) ─────────
/** Block heights (art px) and colours for pieces whose iso art isn't in the atlas yet. */
const BLOCK: Record<string, [number, string]> = {
  table: [14, '#6d4529'], plant: [26, '#4f7f3a'], lamp: [44, '#e8c46a'], floorLamp: [44, '#e8c46a'], shelf: [40, '#6d4529'], sofa: [16, '#7a4a6a'],
  coffeeTable: [9, '#6d4529'], monstera: [30, '#3f7a3a'], fiddleFig: [40, '#4f7f3a'], plantStand: [20, '#6d4529'], armchair: [18, '#2f5d46'],
  chair: [12, '#4a2f20'], crate: [14, '#a67c52'], bin: [16, '#3d4a44'], belt: [10, '#9aa4ad'],
  readingDesk: [14, '#5a3a26'], fireplace: [40, '#7a4a3a'], chesterfield: [16, '#6b2e2e'], bookCart: [20, '#6d4529'], cardCatalog: [22, '#6d4529'], globe: [24, '#3f6f8a'],
  gameTable: [14, '#6d4529'], chessTable: [14, '#6d4529'], cardTable: [14, '#2f5d46'], jengaTable: [20, '#6d4529'], puzzleTable: [14, '#6d4529'], goTable: [14, '#c99a62'],
  gameShelf: [40, '#8a5a3c'], arcade: [44, '#3a3550'], beanbag: [12, '#c8553d'], floorCushion: [5, '#e0a43a'], catBed: [6, '#a67c52'],
  studyPod: [30, '#2a3160'], vending: [46, '#3a3550'], whiteboard: [36, '#e9eef5'], cactus: [22, '#4f7f3a'], planterBox: [20, '#4f7f3a'],
  wallShelf: [80, '#4a2f20'], spiralStair: [50, '#6d4529'], stack: [46, '#4a2f20'], studyTable: [14, '#6d4529'], partition: [46, '#2f4a3a'], mapCabinet: [52, '#4a2f20'],
  docTable: [16, '#6d4529'], planChest: [22, '#8a7a5a'], alcoveWall: [26, '#4a2f20'], circDesk: [20, '#4a2f20'], bookDrop: [18, '#8a6a3a'], lowShelf: [24, '#6d4529'],
  readingTent: [24, '#c9a77a'], mapTable: [16, '#6d4529'],
  podDesk: [14, '#c9a77a'], podWall: [44, '#8a6a4a'], kitchenette: [40, '#e9e4dc'], sharedDesk: [14, '#c9a77a'], lowSofa: [12, '#7a4a6a'], frontDesk: [18, '#8a6a4a'],
  boulderBlock: [64, '#d8cfbf'], slabWing: [40, '#cbbfa8'], lockers: [44, '#4f7f9c'], chalkStation: [24, '#cfd6da'], routeTable: [16, '#8a6a4a'],
  reception: [18, '#5d6670'], receptionSide: [18, '#5d6670'], pullBench: [10, '#3d4a44'], glassRail: [16, '#cfe3e6'], juiceCart: [18, '#e2b84a'],
  growBed: [10, '#6d4529'], pottingBench: [16, '#8a6a4a'], glassWall: [44, '#bcd8c8'], bucketTiers: [24, '#6c8e4e'], displayTable: [14, '#8a6a4a'],
  bouquetBench: [18, '#6d4529'], floristCounter: [18, '#6c8e4e'], potShelf: [36, '#8a6a4a'],
  gameBench: [18, '#4f9c8f'], boothTableLong: [14, '#6d4529'], boothDivider: [30, '#8a5a3c'], longTable: [14, '#8a5a3c'], rentalCounter: [18, '#5a3420'], drinkFridge: [40, '#cfd6da'],
  gymBench: [10, '#3b3f47'], boulder: [40, '#8a8f99'], holdBin: [12, '#e0a43a'], shoeRack: [16, '#6d4529'], waterCooler: [30, '#9fc4d8'], piano: [30, '#2a1f1a'],
  boothL: [24, '#7a3b3b'], boothR: [24, '#7a3b3b'], boothTable: [14, '#6d4529'], planter: [26, '#4f7f3a'], retailShelf: [46, '#6d4529'], coatRack: [44, '#4a2f20'],
};
export const blockOf = (k: string): [number, string] => BLOCK[k.replace('/r', '')] ?? [16, '#8a6a4a'];
/** Station machines (art px tall above the counter top) and colours, until their art lands. */
const MACHINE: Record<string, [number, string]> = {
  cups: [12, '#f4ead5'], grinder: [14, '#3d4a44'], espresso: [16, '#b7bcc4'], steamer: [12, '#b7bcc4'], kettle: [8, '#b87333'],
  fridge: [16, '#cfd6da'], syrup: [12, '#8b3a2b'], sink: [4, '#9fb4c0'], dishReturn: [10, '#8aa0aa'], trash: [16, '#3d4a44'],
};
const ISO_CH = 18; // counter top, art px
const onBar = (r: { x: number; y: number }) => BACK.some((b) => r.x >= b.x && r.x < b.x + b.w && r.y < 2);
/** Top-down facing (0 down, 1 left, 2 right, 3 up) as a step, turned to the diagonal iso facing. */
const isoDir = (d: Dir) => { const [dx, dy] = [[0, 1], [-1, 0], [1, 0], [0, -1]][d]; return isoFacing(dx, dy); };

export function cafeIso(s: State, t: number) {
  const { back, front } = shell('cafe', { floor: '#9a6844', wall: '#e8d9bb', trim: '#2f5d46' });
  const items: Item[] = [...front], actors: Actor[] = [];
  back.push(piece('nook', 'in/cafe/nook', NOOK, 4, '#8a5a3c')); // the raised sofa corner: a low step
  // the bar: back counter runs with their machines on top
  const bar: Item[] = BACK.map((r, i) => piece(`bar${i}`, i ? 'in/cafe/washBar' : 'in/cafe/backBar', r, ISO_CH, '#6b4a33'));
  for (const st of STATIONS) if (hasStation(s, st.kind) && onBar(st.r)) { const [h, c] = MACHINE[st.kind]; bar.push(piece(`st:${st.kind}`, `in/cafe/st/${st.kind}`, st.r, h, c, ISO_CH)); }
  items.push(group('bar', [1, 1, 17.2, 1.9], bar));
  STATIONS.filter((st) => st.kind === 'trash').forEach((st, i) => items.push(piece(`bin${i}`, 'in/cafe/st/trash', st.r, ...blockOf('bin'))));
  items.push(group('counter', [COUNTER.x, COUNTER.y, COUNTER.x + COUNTER.w, COUNTER.y + COUNTER.h], [
    piece('counter', 'in/cafe/counter', COUNTER, ISO_CH, '#2f5d46'),
    ...(isoSprite('in/cafe/counter') ? [] : [piece('register', '', REGISTER, 10, '#3d4a44', ISO_CH), piece('tablet', '', TABLET, 3, '#2a3040', ISO_CH), piece('book', '', BOOK, 4, '#8b3a2b', ISO_CH),
      block('pickup', [PICKUP.x + 0.2, PICKUP.y + 0.2, PICKUP.x + PICKUP.w - 0.2, PICKUP.y + PICKUP.h - 0.1], ISO_CH, ISO_CH + 1, '#4f7a5a')]),
  ]));
  // built-ins and placed furniture; rugs and wall pieces lie in the back layer
  for (const [i, f] of FIXTURES.cafe.entries()) if (!f.flat) items.push(piece(`fx${i}`, `in/f/${f.k}`, f, ...blockOf(f.k), 0));
  placedIso(s, 'cafe', back, items);
  for (const seat of seats(s)) if (!builtInSeat(seat.key)) items.push(piece(`ch:${seat.key}`, 'in/f/chair', [seat.x - 0.25, seat.y - 0.25, seat.x + 0.25, seat.y + 0.25], ...blockOf('chair')));
  for (const b of s.boxes) items.push(piece(`box${b.id}`, 'in/cafe/crate', [b.x - 0.3, b.y - 0.3, b.x + 0.3, b.y + 0.3], ...blockOf('crate')));
  return cafeRest(s, t, back, items, actors);
}
/** A room's placed furniture in iso: rugs and wall pieces in the back layer, the rest sorted with everything else. */
export function placedIso(s: State, zone: ZoneId, back: Item[], items: Item[]) {
  const tops = s.furniture.filter((f) => f.zone === zone && surface(f.kind)).map(furnRect);
  for (const f of s.furniture.filter((f) => f.zone === zone)) {
    const d = FURNITURE[f.kind], r = furnRect(f), art = `in/f/${f.kind}${(f.rot ?? 0) % 2 ? "/r" : ""}`;
    if (d.floor) back.push(isoPiece(f, `f${f.id}`));
    else if (d.anchor === 'wall') back.push(piece(`f${f.id}`, art, [r.x, 0.9, r.x + r.w, 1], 14, '#c9a77a', 24 + (WALL_BAND.bottom - r.y - r.h) * 16));
    else if (d.anchor === 'table') {
      const host = tops.find((o) => r.x >= o.x && r.x < o.x + o.w && r.y >= o.y && r.y < o.y + o.h);
      const y1 = host ? host.y + host.h : r.y + r.h; // sorts just in front of its table
      items.push(piece(`f${f.id}`, art, [r.x, y1 - 0.02, r.x + r.w, y1], 8, '#4f7f3a', 14));
    } else items.push(isoPiece(f, `f${f.id}`));
  }
}
function cafeRest(s: State, t: number, back: Item[], items: Item[], actors: Actor[]) {

  // people: staff on duty and guests, gliding between server steps
  const live = new Set([...s.workers, ...s.guests].map((e) => e.id));
  for (const id of glide.keys()) if (!live.has(id)) glide.delete(id);
  const tags: ((c: Ctx) => void)[] = [];
  for (const w of s.workers.filter((w) => !offDuty(s, w))) {
    const to = w.path[0], p = smooth(w, t), dir = to ? isoFacing(to.x - w.x, to.y - w.y) : isoDir(w.y < 4 ? 3 : 0);
    const job = w.todo[0], busy = !to && !p.moving && !!job && w.t > 0 && job.k !== 'idle';
    actors.push({ x: p.x, y: p.y, draw: (c, sx, sy) => CharacterSpriteRenderer.draw(c, sx, sy, lookFor(w.seed), dir, t + w.id, !!to || p.moving, { iso: true, role: w.kind === 'barista' ? 'barista' : 'cleaner', held: w.held, act: busy ? (w.kind === 'barista' ? 'craft' : 'clean') : null }) });
    const sx = isoX(p.x, p.y), sy = isoY(p.x, p.y);
    tags.push((c) => job && job.secs > 0 && w.t > 0 && job.k !== 'idle' ? ring(c, sx, sy - 56, w.t / job.secs, JOB_ICON[job.k === 'carry' ? (job.part ?? 'carry') : job.k] ?? 'cups')
      : label(c, w.kind === 'barista' ? 'Barista' : { dishes: 'Dishwasher', floors: 'Janitor', both: 'Cleaner' }[cleanerRole(s, w)], sx, sy - 44, '#e9dcc0'));
  }
  const waiting = s.guests.filter((g) => g.st === 'wait');
  for (const g of s.guests) {
    const to = g.path[0], p = smooth(g, t), moving = !!to || p.moving;
    const dir = to ? isoFacing(to.x - g.x, to.y - g.y) : isoDir(g.seat && g.st === 'drink' ? (seatFacing(s, g.seat) ?? 0) : 3);
    const sipping = g.st === 'drink' && !moving, holding = sipping || (g.togo && g.st === 'leave');
    actors.push({ x: p.x, y: p.y, draw: (c, sx, sy) => CharacterSpriteRenderer.draw(c, sx, sy, lookFor(g.seed), dir, t + g.id, moving, { iso: true, role: 'visitor', seed: g.seed, sit: sipping && !!g.seat, act: 'drink', held: holding && g.drink ? { k: 'cup', parts: DRINKS[g.drink].parts } : null, persona: persona(g.seed) }) });
    const sx = isoX(p.x, p.y), sy = isoY(p.x, p.y);
    if (g.st === 'wait') tags.push((c) => bubble(c, sx, sy - 44, g.drink!, waiting.indexOf(g) + 1));
    if (g.st === 'queue' && !moving && g.x < 3 && g.y < 5.7) tags.push((c) => bubble(c, sx, sy - 44, null));
  }

  /** Drawn over the scene at screen resolution: cups, mugs, steam, timers, bubbles and tags. */
  const over = (c: Ctx) => {
    for (const st of STATIONS) {
      if (!hasStation(s, st.kind)) continue;
      const k = st.kind, x = st.r.x + st.r.w / 2, y = st.r.y + st.r.h / 2, base = onBar(st.r) ? ISO_CH : 0, top = base + MACHINE[k][0];
      const sx = isoX(x, y), sy = isoY(x, y, base), q = s.st[k];
      if (q.cup) drawCup(c, sx - 8, sy, q.cup);
      if (k === 'sink') for (let i = 0; i < Math.min(q.n, 6); i++) mug(c, sx - 8 + (i % 3) * 8, sy - Math.floor(i / 3) * 5);
      if (q.t > 0) k === 'sink' ? bubbles(c, sx, sy - 6, t) : steam(c, sx, isoY(x, y, top + 4), t);
      timer(c, q, sx, isoY(x, y, top), t, k);
    }
    for (const cup of s.counter) {
      const [x, y, z] = cup.y === undefined ? [cup.x, COUNTER.y + 0.45, ISO_CH] : [cup.x, cup.y + 0.45, ISO_CH];
      drawCup(c, isoX(x, y), isoY(x, y, z), cup.parts);
    }
    for (const m of s.mugs) mug(c, isoX(m.x, m.y), isoY(m.x, m.y, 14));
    for (const b of s.boxes) label(c, b.item, isoX(b.x, b.y), isoY(b.x, b.y, 30));
    for (const d of tags) d(c);
  };
  return { back, items, actors, over };
}
/** A placed (or ghost) piece standing on the floor, in iso. */
export const isoPiece = (f: { kind: string; x: number; y: number; rot?: number }, id = 'ghost') =>
  piece(id, `in/f/${f.kind}${(f.rot ?? 0) % 2 ? '/r' : ''}`, furnRect(f), ...(FURNITURE[f.kind].floor ? [1, '#a8453a'] as [number, string] : blockOf(f.kind)));

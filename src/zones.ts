// Room shells, doorways and set dressing for every indoor room, plus the themed rooms' rotating regulars.
import { DOOR, OUTSIDE, unlocked } from '../shared/cafe.ts';
import { randomLook, type Dir, type Look, type State, type ZoneId } from '../shared/state.ts';
import { below, FIXTURES, H as HH, pathLen, STAIRS, STREET_ENTRANCES, THEMED, W as WW, ZONES, type Exit, type Fixture, type Pt, type Themed, walkPath } from '../shared/world.ts';
import { box, ink, label, planks, rr, shadow, T, type Ctx } from './draw.ts';
import { rng, stringLights, WALL_H, type Drawable } from './scene.ts';
import { christmas } from './settings.ts';
import { band, CharacterSpriteRenderer, env, envFill, fillTile, prop, propIn } from './sprites.ts';

const W = WW * T, H = HH * T;

interface Theme { floor: (c: Ctx) => string | CanvasPattern; wall: string; top: string; trim: string; wallH: number }
const THEMES: Record<Themed, Theme> = {
  library: { floor: (c) => planks(c, '#5a3a26', '#4e3220'), wall: '#2f4a3a', top: '#1e2a22', trim: '#4a2f20', wallH: 2.8 },
  boardgame: { floor: (c) => planks(c, '#c99a62', '#bd8e57'), wall: '#d9824f', top: '#5a3420', trim: '#8a5a3c', wallH: 2.4 },
  lounge: { floor: () => '#1d2340', wall: '#2a3160', top: '#151a33', trim: '#55e0d0', wallH: 2.6 },
  gym: { floor: () => '#3f6fb3', wall: '#8a8f99', top: '#3b3f47', trim: '#2f3a3f', wallH: 3 },
};

/** v2 wall dressing per room: [sprite, x, y] in tiles, anchored bottom-centre. Stairwells (library x 3.4 & 20.6,
 *  boardgame x 3.4) stay clear. */
const DRESS: Record<Themed, [string, number, number][]> = {
  library: [['bookcase', 6.2, 1], ['archWindow', 8.8, -0.4], ['frame/0', 12, -1.4], ['sconce', 10.2, -1.2], ['sconce', 13.8, -1.2], ['archWindow', 15.2, -0.4], ['bookcase', 17.6, 1]],
  boardgame: [['pennants', 7, -2.2], ['pennants', 10, -2.2], ['pennants', 13, -2.2], ['pennants', 16, -2.2], ['pennants', 19, -2.2], ['gameWall', 8.2, -0.2], ['posterDice', 12, -0.7], ['gameWall', 15.8, -0.2], ['posterDice', 20.4, -0.7]],
  lounge: [['cityWindow', 3.6, -0.2], ['cityWindow', 6.9, -0.2], ['clock', 12, -1.98], ['cityWindow', 17.1, -0.2], ['cityWindow', 20.4, -0.2]],
  gym: [['gymSign', 12, -2.1], ['pullUpBar', 20.6, -0.9]],
};

/** The floor tile a room's chosen flooring uses (null: the room's own). Indexes line up with FLOORS. */
const FLOOR_TILES = [null, 'floorOak', 'floor/walnut', 'floorChecker', 'floor/terracotta', 'floor/marble', 'floor/library', 'floor/lounge', 'floor/oakPlank', 'floor/ash', 'floor/slate'];
export const floorTile = (s: State, zone: ZoneId) => FLOOR_TILES[s.floors?.[zone] ?? 0] ?? null;

export function zoneGround(c: Ctx, s: State, zone: Themed, t: number, hideDoorTo?: ZoneId) {
  const th = THEMES[zone], wall = WALL_H * T;
  if (envFill(c, `backWall/${zone}`, 0, T - wall, W, wall)) { // v2 shell
    envFill(c, floorTile(s, zone) ?? `floor/${zone}`, T, T, W - 2 * T, H - 2 * T);
    if (STREET_ENTRANCES.includes(zone)) env(c, 'doorMat', W / 2, (HH - 1) * T);
    for (const [k, x, y] of DRESS[zone]) env(c, k, x * T, y * T);
    for (const x of [0, W - T]) envFill(c, `wallTop/${zone}`, x, T - wall, T, H + wall - T);
    for (const f of FIXTURES[zone]) if (f.flat) drawFixture(c, f, t);
    doorways(c, s, zone, t, WALL_H, hideDoorTo);
    return;
  }
  ink(c);
  c.fillStyle = th.floor(c);
  c.fillRect(T, T, W - 2 * T, H - 2 * T);
  box(c, 0, 0, W, T, th.wallH * T, th.top, th.wall);
  rr(c, 0, 0.5 * T, W, 0.5 * T, 0, th.trim);
  DECOR[zone].wall(c, t);
  box(c, 0, -th.wallH * T + T, T, H + th.wallH * T - T, 0, th.top, th.top);
  box(c, W - T, -th.wallH * T + T, T, H + th.wallH * T - T, 0, th.top, th.top);
  DECOR[zone].floor?.(c, t);
  for (const f of FIXTURES[zone]) if (f.flat) drawFixture(c, f, t);
  doorways(c, s, zone, t, th.wallH, hideDoorTo);
}

export function zoneProps(c: Ctx, s: State, zone: Themed, t: number): Drawable[] {
  const th = THEMES[zone];
  // rooms with a street door get the café's 2-tile gap in the middle of the sill
  const spans = STREET_ENTRANCES.includes(zone) ? [[0, W / 2 - T], [W / 2 + T, W]] : [[0, W]];
  const front = { y: HH - 0.8, draw: () => {
    for (const [a, b] of spans) if (!envFill(c, `frontSill/${zone}`, a, H - 26, b - a, 26)) { ink(c); box(c, a, (HH - 1) * T, b - a, T, 0.6 * T, th.top, th.wall); }
  } };
  const extra = zone === 'lounge' ? lounge(c, s, t) : [];
  return [front, ...fixtureProps(c, zone, t), ...extra, ...regulars(c, s, zone, t)];
}

/** Standing fixtures of a room, y-sorted with everyone else. */
export function fixtureProps(c: Ctx, zone: ZoneId, t: number): Drawable[] {
  return FIXTURES[zone].filter((f) => !f.flat && f.k !== 'belt').map((f) => ({ y: f.y + f.h, draw: () => drawFixture(c, f, t) }));
}

function drawFixture(c: Ctx, f: Fixture, t: number) {
  const x = f.x * T, y = f.y * T, w = f.w * T, d = f.h * T, cx = x + w / 2;
  ink(c);
  if (f.k === 'floorLamp' || f.k === 'fireplace') glow(c, cx, y + d, f.k === 'fireplace' ? 70 : 40, t);
  if (f.k === 'fiddleFig' && christmas()) { glow(c, cx, y + d, 46, t); if (env(c, 'christmasTree', cx, y + d)) return; } // same footprint, so nothing new to walk around
  if (prop(c, f.k, cx, f.flat ? y + d / 2 : y + d, f.flat)) {
    if (f.k === 'fireplace') flames(c, cx, y + d - 10, t);
    return;
  }
  // fallbacks until the atlas has this sprite
  if (f.flat) return rr(c, x, y, w, d, 8, '#6b2e2e');
  shadow(c, cx, y + d, w / 2, 5);
  if (f.k === 'fireplace') { box(c, x, y, w, d, 1.2 * T, '#7a6a5a', '#5a4a3e'); rr(c, cx - 14, y + d - 26, 28, 22, 4, '#1f1720'); flames(c, cx, y + d - 8, t); return; }
  if (/monstera|plant|fig|cactus|planter|Stand/i.test(f.k)) { box(c, x + w * 0.2, y, w * 0.6, d, 0.4 * T, '#b5543c', '#8a3f2c'); for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(cx + (i - 1.5) * 7, y + d - 0.6 * T - (i % 2) * 8, 9, 0, 7); c.fillStyle = '#5e8a4f'; c.fill(); c.stroke(); } return; }
  box(c, x, y, w, d, 0.6 * T, '#a46f44', '#7a4f33');
}

/** Warm pool of light on the floor. */
function glow(c: Ctx, x: number, y: number, r: number, t: number) {
  const g = c.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, `rgba(255,200,120,${0.28 + 0.04 * Math.sin(t * 3)})`);
  g.addColorStop(1, 'rgba(255,200,120,0)');
  c.fillStyle = g;
  c.beginPath(); c.ellipse(x, y, r, r * 0.45, 0, 0, 7); c.fill();
}

function flames(c: Ctx, x: number, y: number, t: number) {
  if (prop(c, `fire/${Math.floor(t * 8) % 4}`, x, y + 2)) return;
  for (let i = 0; i < 3; i++) {
    c.fillStyle = ['#e0703a', '#f0a840', '#ffe08a'][i];
    c.beginPath(); c.ellipse(x + (i - 1) * 4, y - 6 - i * 2, 6 - i * 1.5, 8 + Math.sin(t * 9 + i) * 2 - i, 0, 0, 7); c.fill();
  }
  ink(c);
}

// ───────── doorways: stair openings, stairwell holes and side doors ─────────

const nameOf = (z: ZoneId) => (z === 'cafe' ? 'Café' : THEMED[z as Themed].name);

/** Every doorway in `zone`'s walls and floor. The café calls this too. */
export function doorways(c: Ctx, s: State, zone: ZoneId, t: number, wallH: number, hide?: ZoneId) {
  for (const e of ZONES[zone].exits) {
    if (e.to === 'street' || e.to === hide) continue;
    const up = STAIRS[e.to as Themed]?.from === zone; // a staircase climbing out of this room
    const down = STAIRS[zone as Themed]?.from === e.to; // the stairwell back down
    const room = e.to !== 'cafe' && below(e.to as Themed) === zone ? (e.to as Themed) : null; // only the way in is locked
    const open = !room || unlocked(s, room);
    if (up) stairsUp(c, e, open, room!, wallH, t);
    else if (down) stairsDown(c, e, wallH, t);
    else sideDoor(c, e, open, room, room ?? (zone as Themed), t);
  }
}

function arrow(c: Ctx, x: number, y: number, up: boolean, t: number) {
  const b = Math.sin(t * 4) * 3 * (up ? -1 : 1);
  c.beginPath();
  if (up) { c.moveTo(x - 12, y + 6 + b); c.lineTo(x, y - 8 + b); c.lineTo(x + 12, y + 6 + b); }
  else { c.moveTo(x - 12, y - 6 + b); c.lineTo(x, y + 8 + b); c.lineTo(x + 12, y - 6 + b); }
  c.closePath();
  c.fillStyle = '#ffd98a'; c.fill(); c.stroke();
}

/** A wide archway in the back wall with steps running off into the dark. Both floors of a stairwell use it. */
function archway(c: Ctx, e: Exit, wallH: number, down = false) {
  const x = e.r.x * T, w = e.r.w * T, top = (1 - wallH + 0.3) * T, h = T - top;
  ink(c);
  if (env(c, down ? 'stairsDown' : 'stairsUp', x + w / 2, T)) return { x, w, top: T - 112, h: 0, cx: x + w / 2 }; // v2: its own lit arch
  if (!propIn(c, 'stairwellUp', x - 6, top - 6, w + 12, h + 6)) {
    rr(c, x - 6, top - 6, w + 12, h + 6, 6, '#6b4a33'); // frame
    rr(c, x, top, w, h, 4, '#241a1c');
    for (let i = 0; i < 5; i++) { // treads
      const k = i / 5;
      c.fillStyle = `rgb(${150 - k * 70},${110 - k * 55},${75 - k * 40})`;
      c.fillRect(x + 6 + k * 10, T - 8 - i * (h / 6), w - 12 - k * 20, h / 9);
    }
  }
  return { x, w, top, h, cx: x + w / 2 };
}

/** The stairwell up, roped off with a price while locked. */
function stairsUp(c: Ctx, e: Exit, open: boolean, room: Themed, wallH: number, t: number) {
  const { x, w, top, h, cx } = archway(c, e, wallH);
  if (open) { c.fillStyle = `rgba(255,217,138,${0.18 + 0.08 * Math.sin(t * 2)})`; c.fillRect(x, top, w, h); }
  else {
    c.strokeStyle = '#a8323a'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(x + 2, T - 14); c.quadraticCurveTo(cx, T - 2, x + w - 2, T - 14); c.stroke();
    ink(c);
    for (const px of [x + 2, x + w - 2]) rr(c, px - 3, T - 24, 6, 22, 2, '#e0a43a');
  }
  arrow(c, cx, top - 18, true, t);
  label(c, `▲ Upstairs: ${THEMED[room].name}`, cx, top - 36, '#f4ead5');
  if (!open) label(c, `$${THEMED[room].price} to unlock`, cx, top - 22 - 28, '#e9dcc0');
}

/** The stairwell back down: the same archway, its steps leading down out of sight. */
function stairsDown(c: Ctx, e: Exit, wallH: number, t: number) {
  const { x, w, top, h, cx } = archway(c, e, wallH, true);
  c.fillStyle = 'rgba(255,217,138,.12)'; c.fillRect(x, top, w, h);
  ink(c);
  arrow(c, cx, top - 18, false, t);
  label(c, `▼ Downstairs: ${nameOf(e.to)}`, cx, top - 36, '#f4ead5');
}

/** A tall framed doorway through a side wall, dressed for `door`'s room; padlocked with a price while locked. */
function sideDoor(c: Ctx, e: Exit, open: boolean, room: Themed | null, door: Themed, t: number) {
  const left = e.r.x < WW / 2, x = left ? 0 : W - T, y = e.r.y * T, h = e.r.h * T;
  ink(c);
  if (!propIn(c, `${door}Door`, x - 2, y - 8, T + 4, h + 10)) {
    rr(c, x - 2, y - 8, T + 4, h + 10, 4, '#6b4a33');
    rr(c, x + 4, y - 2, T - 8, h, 3, '#241a1c');
  }
  if (!open) rr(c, x + 4, y - 2, T - 8, h, 3, '#8a5a3c');
  if (open) {
    const g = c.createLinearGradient(left ? x + T : x, 0, left ? x + T + 2 * T : x - 2 * T, 0);
    g.addColorStop(0, `rgba(255,217,138,${0.35 + 0.1 * Math.sin(t * 2)})`);
    g.addColorStop(1, 'rgba(255,217,138,0)');
    c.fillStyle = g;
    c.fillRect(left ? x + T : x - 2 * T, y, 2 * T, h);
    c.fillStyle = 'rgba(255,217,138,.25)'; c.fillRect(x + 6, y, T - 12, h - 4);
  } else {
    rr(c, x + T / 2 - 6, y + h / 2 - 2, 12, 10, 2, '#e0a43a');
    c.beginPath(); c.arc(x + T / 2, y + h / 2 - 2, 4, Math.PI, 0); c.stroke();
  }
  const sx = left ? x + T + 34 : x - 34;
  arrow(c, left ? x + T + 10 : x - 10, y - 18, true, t);
  label(c, `${left ? '◀' : '▶'} ${nameOf(e.to)}`, sx, y - 34, '#f4ead5');
  if (!open && room) label(c, `$${THEMED[room].price} to unlock`, sx, y - 20, '#e9dcc0');
}

// ───────── the lounge's sushi-style order loop ─────────

/** Students along both long sides of the ring; the belt brings each order round to its desk. */
const RING = FIXTURES.lounge[0];
const DESKS = [7, 9, 11, 13, 15, 17].flatMap((x) => [{ x, y: RING.y - 0.25, dir: 0 as Dir }, { x, y: RING.y + RING.h + 0.45, dir: 3 as Dir }]);
const L = 2 * (RING.w + RING.h), DROP = RING.w / 2; // the bartender sets orders down at the top middle
const deskU = (d: (typeof DESKS)[number]) => (d.dir === 0 ? d.x - RING.x : RING.w + RING.h + (RING.x + RING.w - d.x));
function ringPos(u: number) {
  u = ((u % L) + L) % L;
  const { x, y, w, h } = RING, m = 0.35;
  if (u < w) return { x: x + u, y: y + m };
  if ((u -= w) < h) return { x: x + w - m, y: y + u };
  if ((u -= h) < w) return { x: x + w - u, y: y + h - m };
  return { x: x + m, y: y + h - (u - w) };
}
const ORDERS = 4, CYCLE = 16, SPEED = 1.4;
const hash = (a: number, b: number) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 1, 0xc2b2ae35); h ^= h >>> 13; return (Math.imul(h, 0x27d4eb2f) ^ (h >>> 15)) >>> 0; };
/** Order k right now: which desk, and where it is on the belt (null once taken). Deterministic in shared time. */
function order(k: number, time: number) {
  const tt = time + (k * CYCLE) / ORDERS, n = Math.floor(tt / CYCLE), ph = tt % CYCLE;
  const desk = hash(n, k) % DESKS.length, dist = (deskU(DESKS[desk]) - DROP + L) % L;
  return { desk, n, u: ph * SPEED < dist ? DROP + ph * SPEED : null, taken: ph * SPEED >= dist && ph * SPEED < dist + 6 };
}

function lounge(c: Ctx, s: State, t: number): Drawable[] {
  const { x, y, w, h } = RING, X = x * T, Y = y * T, Wd = w * T, D = h * T, top = 0.45 * T;
  const items = ['#e0a43a', '#f4ead5', '#8db36a', '#c8553d'];
  const ring: Drawable = { y: y + h, draw: () => {
    ink(c);
    shadow(c, X + Wd / 2, Y + D, Wd / 2, 6);
    box(c, X, Y, Wd, D, top, '#151a33', '#2a3160');
    c.fillStyle = `rgba(85,224,208,${0.7 + 0.3 * Math.sin(t * 3)})`; c.fillRect(X, Y + D - 4, Wd, 2);
    // the belt: a track running round the rim, chevrons drifting with it
    c.lineWidth = 0.5 * T; c.strokeStyle = '#3b4650';
    c.strokeRect(X + 0.35 * T, Y - top + 0.35 * T, Wd - 0.7 * T, D - 0.7 * T);
    c.lineWidth = 1; c.strokeStyle = 'rgba(85,224,208,.6)';
    c.strokeRect(X + 0.1 * T, Y - top + 0.1 * T, Wd - 0.2 * T, D - 0.2 * T);
    c.strokeRect(X + 0.6 * T, Y - top + 0.6 * T, Wd - 1.2 * T, D - 1.2 * T);
    for (let u = (s.time * SPEED) % 1; u < L; u += 1) { const p = ringPos(u); c.fillStyle = 'rgba(85,224,208,.35)'; c.fillRect(p.x * T - 1, p.y * T - top - 1, 3, 3); }
    // the bartender, working in the middle
    CharacterSpriteRenderer.draw(c, (x + w / 2) * T, Y + D / 2 - top + 10, lookOf('bartender', 0), 0, t, false, { role: 'barista', act: 'craft' });
    for (let k = 0; k < ORDERS; k++) {
      const o = order(k, s.time);
      if (o.u === null) continue;
      const p = ringPos(o.u);
      ink(c);
      rr(c, p.x * T - 7, p.y * T - top - 6, 14, 8, 3, '#e9eef5'); // plate
      rr(c, p.x * T - 4, p.y * T - top - 13, 8, 9, 2, items[o.n % items.length]);
    }
  } };
  // the holographic ORDERS board on the back wall
  const board: Drawable = { y: 0, draw: () => {
    const bx = 9 * T, by = -1.9 * T;
    c.fillStyle = 'rgba(21,26,51,.85)'; c.fillRect(bx, by, 6 * T, 1.8 * T);
    c.strokeStyle = `rgba(85,224,208,${0.7 + 0.3 * Math.sin(t * 2)})`; c.lineWidth = 2; c.strokeRect(bx, by, 6 * T, 1.8 * T);
    c.fillStyle = '#55e0d0'; c.font = '700 9px Fredoka, system-ui, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top';
    c.fillText('ORDERS ▸ ON THE BELT', bx + 6, by + 4);
    for (let k = 0; k < ORDERS; k++) {
      const o = order(k, s.time);
      c.fillStyle = o.u === null ? 'rgba(85,224,208,.4)' : '#f4ead5';
      c.fillText(`#${(o.n * ORDERS + k) % 900 + 100}  desk ${o.desk + 1}  ${o.u === null ? '✓ taken' : '→ en route'}`, bx + 6, by + 18 + k * 11);
    }
    ink(c);
  } };
  // stools and the students at the desks; whoever's order just arrived is holding it
  const holding = new Map<number, string>();
  for (let k = 0; k < ORDERS; k++) { const o = order(k, s.time); if (o.taken) holding.set(o.desk, items[o.n % items.length]); }
  const people = DESKS.map((d, i): Drawable => ({ y: d.y, draw: () => {
    ink(c);
    rr(c, d.x * T - 7, d.y * T - 6, 14, 8, 3, '#55e0d0');
    const who = Math.floor((s.time + i * 23) / 90);
    if (hash(who, i + 50) % 100 > 80 && !holding.has(i)) return; // an empty stool now and then
    CharacterSpriteRenderer.draw(c, d.x * T, d.y * T, lookOf(`lounge${i}`, who), d.dir, t + i, false, { role: 'visitor', seed: who + i, sit: true, act: 'drink', held: holding.has(i) ? { k: 'cup', parts: ['espresso'] } : null });
    if (d.dir === 3) { c.fillStyle = `rgba(85,224,208,${0.25 + 0.1 * Math.sin(t * 3 + i)})`; c.beginPath(); c.arc(d.x * T, d.y * T - 0.9 * T, 8, 0, 7); c.fill(); }
  } }));
  return [ring, board, ...people];
}

// ───────── regulars: deterministic NPCs so both players see the same scene with zero sync ─────────
// Each spot's occupant changes every few minutes of shared time, and some spots sit empty, so it's never the same crowd.

type Act = 'read' | 'play' | 'study' | 'climb' | 'rest' | 'browse' | 'chat';
interface Spot { x: number; y: number; dir: Dir; act: Act; sit?: boolean }
const deskSeats = (x: number, y: number): Spot[] => [{ x: x + 0.7, y: y + 1.4, dir: 3, act: 'read', sit: true }, { x: x + 1.9, y: y + 1.4, dir: 3, act: 'read', sit: true }];
const gameSeats = (f: Fixture): Spot[] => [{ x: f.x - 0.35, y: f.y + 1, dir: 2, act: 'play', sit: true }, { x: f.x + f.w + 0.35, y: f.y + 1, dir: 1, act: 'play', sit: true }];
const sofaSeats = (x: number, y: number, act: Act = 'chat'): Spot[] => [{ x: x + 0.55, y: y + 0.95, dir: 0, act, sit: true }, { x: x + 1.45, y: y + 0.95, dir: 0, act, sit: true }];

const SPOTS: Record<Themed, Spot[]> = {
  library: [
    ...deskSeats(3, 6.5), ...deskSeats(3, 10.5), ...deskSeats(15.5, 6.5), ...deskSeats(15.5, 10.5),
    { x: 11.3, y: 12.25, dir: 0, act: 'read', sit: true }, { x: 12.7, y: 12.25, dir: 0, act: 'read', sit: true },
    { x: 9.85, y: 4.25, dir: 0, act: 'read', sit: true }, { x: 14.15, y: 4.25, dir: 0, act: 'read', sit: true },
    { x: 8.7, y: 8.6, dir: 3, act: 'browse' }, { x: 15.3, y: 8.6, dir: 3, act: 'browse' },
  ],
  boardgame: [
    ...FIXTURES.boardgame.filter((f) => /Table/.test(f.k)).flatMap(gameSeats),
    { x: 2.25, y: 13.6, dir: 2, act: 'rest', sit: true }, { x: 20.65, y: 14.2, dir: 1, act: 'rest', sit: true }, { x: 20.3, y: 2.6, dir: 3, act: 'play' },
  ],
  lounge: [{ x: 2.9, y: 4.1, dir: 3, act: 'study' }, { x: 2.9, y: 14.3, dir: 3, act: 'study' }, { x: 20.3, y: 14.3, dir: 3, act: 'study' }, { x: 19.85, y: 5.25, dir: 0, act: 'rest', sit: true }, { x: 7.8, y: 13.5, dir: 3, act: 'study' }],
  gym: [
    ...[3, 6.5, 10, 13.5, 17, 20].map((x): Spot => ({ x, y: 2.2, dir: 3, act: 'climb' })),
    { x: 3.8, y: 7.5, dir: 0, act: 'rest', sit: true }, { x: 10, y: 7.5, dir: 0, act: 'chat', sit: true }, { x: 16.2, y: 7.5, dir: 0, act: 'rest', sit: true },
    ...sofaSeats(13.8, 10.6), ...sofaSeats(17.4, 10.6), { x: 6.6, y: 11.3, dir: 3, act: 'climb' },
  ],
};
/** A floor lane each room's passers-by wander along. */
const LANES: Record<Themed, { y: number; x0: number; x1: number }> = {
  library: { y: 9.4, x0: 2.5, x1: 21 }, boardgame: { y: 7.6, x0: 2.5, x1: 21 }, lounge: { y: 11.2, x0: 2.5, x1: 21 }, gym: { y: 8.4, x0: 3.6, x1: 21 },
};

const looks = new Map<string, Look>();
function lookOf(key: string, n: number) {
  const k = `${key}/${n}`;
  if (looks.size > 600) looks.clear();
  if (!looks.has(k)) looks.set(k, randomLook(rng(hash(n, key.length * 131 + key.charCodeAt(key.length - 1)))));
  return looks.get(k)!;
}

const WALK_SPEED = 1.6; // tiles/s, a little slower than café guests

/** Where people come in: the room's doorway or stairwell to the floor below, nudged onto the walkable floor. */
function doorPoint(zone: Themed): Pt {
  const z = ZONES[zone], w = z.walk, r = z.exits.find((e) => e.to === below(zone))!.r;
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi - 0.3, Math.max(lo + 0.3, v));
  return { x: clamp(r.x + r.w / 2, w.x, w.x + w.w), y: clamp(r.y + r.h / 2, w.y, w.y + w.h) };
}

/** Position and facing `d` tiles along a path. */
function along(p: Pt[], d: number): Pt & { dir: Dir } {
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], len = Math.hypot(b.x - a.x, b.y - a.y);
    const dir: Dir = Math.abs(b.x - a.x) > Math.abs(b.y - a.y) ? (b.x < a.x ? 1 : 2) : b.y < a.y ? 3 : 0;
    if (d <= len || i === p.length - 1) { const k = len ? Math.min(1, d / len) : 1; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dir }; }
    d -= len;
  }
  return { ...p[0], dir: 0 };
}

/** Server time advances in 200 ms steps; fill the gaps with the local clock so walkers glide instead of hopping. */
let sync = { at: -1, t: 0 };
function smoothTime(s: State, t: number) {
  if (s.time !== sync.at) sync = { at: s.time, t };
  return s.time + Math.min(t - sync.t, 0.4);
}

// Each room's visits run on fixed clocks; the café reads the same clocks to walk those visitors through itself.
const spotClock = (i: number, now: number) => { const stay = 60 + (i % 5) * 25, clock = now + i * 17.3; return { stay, who: Math.floor(clock / stay), u: clock % stay }; };
const visits = (zone: Themed, i: number, who: number) => hash(who, i * 7 + zone.length) % 100 <= 68;
const lapClock = (k: number, now: number) => { const cycle = 50 + k * 13, clock = now + k * 29; return { cycle, lap: Math.floor(clock / cycle), u: clock % cycle }; };
const browses = (lap: number, k: number) => hash(lap, k + 99) % 100 <= 70;

/** The café leg of every visit to a room off the café: in at the front door, across to that room's doorway, and back. */
export function cafeWalkers(c: Ctx, s: State, t: number): Drawable[] {
  const now = smoothTime(s, t), out: Drawable[] = [];
  for (const zone of Object.keys(THEMED) as Themed[]) {
    if (below(zone) !== 'cafe' || !unlocked(s, zone)) continue;
    const r = ZONES.cafe.exits.find((e) => e.to === zone)!.r, w = ZONES.cafe.walk;
    const to = { x: Math.min(w.x + w.w - 0.3, Math.max(w.x + 0.3, r.x + r.w / 2)), y: Math.min(w.y + w.h - 0.3, Math.max(w.y + 0.3, r.y + r.h / 2)) };
    const path = [OUTSIDE, ...walkPath('cafe', DOOR, to)], leg = pathLen(path) / WALK_SPEED;
    const walker = (look: Look, d: number, inbound: boolean, seed: number) => {
      const pos = along(path, d * WALK_SPEED), dir = inbound ? pos.dir : ([3, 2, 1, 0] as const)[pos.dir];
      out.push({ y: pos.y, draw: () => CharacterSpriteRenderer.draw(c, pos.x * T, pos.y * T, look, dir, t + seed, true, { role: 'visitor', seed }) });
    };
    // A regular crosses the café just before their stay starts, and again just after it ends.
    SPOTS[zone].forEach((_, i) => {
      const { stay, who, u } = spotClock(i, now);
      if (u > stay - leg && visits(zone, i, who + 1)) walker(lookOf(`${zone}${i}`, who + 1), u - (stay - leg), true, who + 1 + i);
      if (u < leg && visits(zone, i, who - 1)) walker(lookOf(`${zone}${i}`, who - 1), leg - u, false, who - 1 + i);
    });
    // Browsers cross in just before their lap, and back out once they've left the room.
    const d0 = doorPoint(zone), lane = LANES[zone];
    for (let k = 0; k < 2; k++) {
      const { cycle, lap, u } = lapClock(k, now);
      if (u > cycle - leg && browses(lap + 1, k)) walker(lookOf(`${zone}walk${k}`, lap + 1), u - (cycle - leg), true, lap + 1 + k);
      if (!browses(lap, k)) continue;
      const goal = { x: lane.x0 + (hash(lap, k + 7) % Math.floor(lane.x1 - lane.x0)), y: lane.y + k * 0.6 };
      const gone = 2 * (pathLen(walkPath(zone, d0, goal)) / WALK_SPEED) + 8;
      if (u > gone && u < gone + leg) walker(lookOf(`${zone}walk${k}`, lap), gone + leg - u, false, lap + k);
    }
  }
  return out;
}

function regulars(c: Ctx, s: State, zone: Themed, t: number): Drawable[] {
  const now = smoothTime(s, t), door = doorPoint(zone);
  const out: Drawable[] = SPOTS[zone].flatMap((r, i) => {
    const { stay, who, u } = spotClock(i, now);
    if (!visits(zone, i, who)) return []; // nobody here this stretch
    // walk in from the door, settle, and walk back out before the next person's turn
    const path = walkPath(zone, door, r), walk = pathLen(path) / WALK_SPEED;
    const look = lookOf(`${zone}${i}`, who);
    if (u < walk || u > stay - walk) {
      const pos = along(path, (u < walk ? u : stay - u) * WALK_SPEED), dir = u < walk ? pos.dir : (([3, 2, 1, 0] as const)[pos.dir]);
      return [{ y: pos.y, draw: () => CharacterSpriteRenderer.draw(c, pos.x * T, pos.y * T, look, dir, t + i, true, { role: 'visitor', seed: who + i }) }];
    }
    // Climbers inch up the wall and abseil back down on a slow loop.
    const k = (t / 14 + i * 0.37) % 1;
    const lift = r.act === 'climb' && r.y < 3 ? (k < 0.8 ? k / 0.8 : 1 - (k - 0.8) / 0.2) * 2.4 : 0;
    const y = r.y - lift;
    return [{ y: r.act === 'climb' && r.y < 3 ? 1.05 : r.y, draw: () => {
      if (lift || (r.act === 'climb' && r.y < 3)) { c.strokeStyle = '#e9dcc0'; c.lineWidth = 1; c.beginPath(); c.moveTo(r.x * T, -2 * T); c.lineTo(r.x * T, y * T - 30); c.stroke(); ink(c); }
      CharacterSpriteRenderer.draw(c, r.x * T, y * T, look, r.dir, t + i, r.act === 'climb' && k < 0.8, { role: 'visitor', seed: who + i, sit: r.sit });
      if (r.act === 'read' && Math.sin(t * 0.7 + i * 2) > 0.95) label(c, '📖', r.x * T, y * T - 46);
      if (r.act === 'play' && Math.sin(t * 0.9 + i * 3) > 0.9) label(c, '🎲', r.x * T, y * T - 46);
      if (r.act === 'chat' && Math.sin(t * 0.6 + i * 5) > 0.85) label(c, '💬', r.x * T, y * T - 46);
      if (r.act === 'study') { c.fillStyle = `rgba(85,224,208,${0.25 + 0.1 * Math.sin(t * 3 + i)})`; c.beginPath(); c.arc(r.x * T, y * T - 26, 10, 0, 7); c.fill(); }
      if (r.act === 'rest' && Math.sin(t * 0.5 + i) > 0.6) label(c, 'z', r.x * T + 10, y * T - 46 - ((t * 8) % 8));
    } }];
  });
  // two browsers per room: in through the door, over to a spot on the main lane, a look around, and back out
  const lane = LANES[zone];
  for (let k = 0; k < 2; k++) {
    const { cycle, lap, u } = lapClock(k, now);
    if (!browses(lap, k)) continue;
    const goal = { x: lane.x0 + (hash(lap, k + 7) % Math.floor(lane.x1 - lane.x0)), y: lane.y + k * 0.6 };
    const path = walkPath(zone, door, goal), walk = pathLen(path) / WALK_SPEED;
    if (u > 2 * walk + 8) continue; // gone until the next lap
    const back = u > walk + 8, idle = u >= walk && !back;
    const pos = along(path, back ? 2 * walk + 8 - u : Math.min(u, walk)) , look = lookOf(`${zone}walk${k}`, lap);
    const dir = idle ? 3 : back ? ([3, 2, 1, 0] as const)[pos.dir] : pos.dir;
    out.push({ y: pos.y, draw: () => CharacterSpriteRenderer.draw(c, pos.x * T, pos.y * T, look, dir, t + k, !idle, { role: 'visitor', seed: lap + k }) });
  }
  return out;
}

// ───────── per-theme set dressing ─────────

type Decor = { wall: (c: Ctx, t: number) => void; floor?: (c: Ctx, t: number) => void };

const BOOKS = ['#7a2e2e', '#2f4a3a', '#6b4a33', '#3a3550', '#8a6a2e'];

function bookcase(c: Ctx, x: number) {
  if (prop(c, 'wallBookcase', x + 1.3 * T, 0.5 * T)) return;
  rr(c, x, -1.7 * T, 2.6 * T, 2.2 * T, 2, '#4a2f20');
  for (let r = 0; r < 4; r++) for (let b = 0; b < 9; b++) {
    c.fillStyle = BOOKS[(b * 3 + r) % BOOKS.length];
    c.fillRect(x + 4 + b * 8.6, -1.6 * T + r * 17, 7, 14 - ((b + r) % 3) * 2);
  }
  ink(c);
}

function nightWindow(c: Ctx, x: number) {
  if (!prop(c, 'archWindow', x + T, 0)) rr(c, x, -1.6 * T, 2 * T, 1.6 * T, 3, '#1b2440');
  c.fillStyle = '#f4ead5';
  for (let i = 0; i < 5; i++) c.fillRect(x + 0.2 * T + ((i * 37) % 56), -1.5 * T + ((i * 23) % 40), 2, 2);
  ink(c);
}

/** Brass wall sconce with a flickering candle (on the wall, not on the shelves). */
function sconce(c: Ctx, x: number, y: number, t: number) {
  glow(c, x, y + 6, 22, t);
  rr(c, x - 5, y + 4, 10, 4, 2, '#c9a25a');
  rr(c, x - 2, y - 6, 4, 10, 1, '#f4ead5');
  c.fillStyle = '#ffd98a';
  c.beginPath(); c.ellipse(x, y - 10, 2.5, 4 + Math.sin(t * 9 + x) * 1.2, 0, 0, 7); c.fill();
  ink(c);
}

/** Trailing pothos hanging off the top of a wall. */
function vines(c: Ctx, x0: number, x1: number, y: number, seed: number) {
  const r = rng(seed);
  for (let x = x0; x < x1; x += 0.9 * T + r() * T) {
    const len = 10 + r() * 28;
    c.strokeStyle = '#3f6b3a'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 2, y + len); c.stroke();
    c.fillStyle = '#6fa35a';
    for (let k = 4; k < len; k += 7) { c.beginPath(); c.ellipse(x + (k % 14 ? 4 : -3), y + k, 4, 2.5, 0.5, 0, 7); c.fill(); }
  }
  ink(c);
}

const DECOR: Record<Themed, Decor> = {
  library: {
    wall(c, t) {
      // the archway up to the boardgame café is at x≈3.4; keep the wall clear there
      bookcase(c, 4.9 * T); nightWindow(c, 8 * T);
      rr(c, 10.5 * T, -1.8 * T, 3 * T, 2.3 * T, 2, '#5a4a3e'); // chimney breast with a painting
      rr(c, 11.1 * T, -1.5 * T, 1.8 * T, 1.1 * T, 2, '#c9a25a'); rr(c, 11.25 * T, -1.4 * T, 1.5 * T, 0.9 * T, 0, '#3f6b5a');
      nightWindow(c, 14 * T); bookcase(c, 16.5 * T); bookcase(c, 19.6 * T);
      for (const x of [7.75, 10.1, 13.9, 16.25]) sconce(c, x * T, -1 * T, t);
      vines(c, 1.2 * T, 23 * T, -1.8 * T, 11);
    },
  },
  boardgame: {
    wall(c, t) {
      if (!band(c, 'gameWall', 5.5 * T, 0.4 * T, 13 * T, 1.9 * T)) {
        rr(c, 5.5 * T, -1.5 * T, 13 * T, 1.9 * T, 2, '#8a5a3c');
        const cols = ['#c8553d', '#3f7f6e', '#e0a43a', '#5b6fb5', '#9b5d9a', '#f2ede1'];
        for (let r = 0; r < 3; r++) for (let b = 0; b < 27; b++) {
          if ((b * 7 + r * 3) % 11 === 0) continue;
          c.fillStyle = cols[(b + r * 2) % cols.length];
          c.fillRect(5.6 * T + b * 15, -1.4 * T + r * 19, 13, 15);
        }
      }
      // bunting
      const cols = ['#c8553d', '#e0a43a', '#3f7f6e', '#5b6fb5'];
      for (let i = 0; i < 28; i++) { c.fillStyle = cols[i % 4]; c.beginPath(); c.moveTo((1.5 + i * 0.75) * T, -2 * T); c.lineTo((1.875 + i * 0.75) * T, -1.7 * T); c.lineTo((2.25 + i * 0.75) * T, -2 * T); c.fill(); }
      c.fillStyle = '#f4ead5';
      c.font = '700 10px Fredoka, system-ui, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('ROLL FOR COFFEE', 12 * T, -1.75 * T);
      stringLights(c, t, W);
      vines(c, 19 * T, 23 * T, -1.4 * T, 22);
    },
  },
  lounge: {
    wall(c, t) {
      for (const [x0, x1] of [[1, 8.6], [15.4, 23]]) { // panoramic night windows either side of the orders board
        rr(c, x0 * T, -1.8 * T, (x1 - x0) * T, 1.6 * T, 3, '#0d1026');
        for (let i = 0; i < 16; i++) {
          c.fillStyle = `rgba(244,234,213,${0.4 + 0.5 * Math.abs(Math.sin(t * 0.8 + i + x0))})`;
          c.fillRect(x0 * T + 4 + ((i * 53) % ((x1 - x0) * T - 8)), -1.7 * T + ((i * 29) % (1.3 * T)), 2, 2);
        }
        for (let i = 0; i < (x1 - x0) / 1.35; i++) { c.fillStyle = '#232a52'; c.fillRect((x0 + 0.1 + i * 1.35) * T, -0.2 * T - (i % 3 + 1) * 8, 0.9 * T, (i % 3 + 1) * 8); }
        c.strokeStyle = '#55e0d0'; c.lineWidth = 2;
        c.strokeRect(x0 * T, -1.8 * T, (x1 - x0) * T, 1.6 * T);
      }
      ink(c);
    },
    floor(c, t) {
      c.strokeStyle = 'rgba(85,224,208,.12)'; c.lineWidth = 1;
      for (let x = 1; x < WW - 1; x++) { c.beginPath(); c.moveTo(x * T, T); c.lineTo(x * T, H - T); c.stroke(); }
      for (let y = 1; y < HH - 1; y++) { c.beginPath(); c.moveTo(T, y * T); c.lineTo(W - T, y * T); c.stroke(); }
      // light strips leading round the ring
      c.fillStyle = `rgba(85,224,208,${0.12 + 0.06 * Math.sin(t)})`;
      c.fillRect(5 * T, 4.6 * T, 14 * T, 0.12 * T); c.fillRect(5 * T, 10.4 * T, 14 * T, 0.12 * T);
      ink(c);
    },
  },
  gym: {
    wall(c) {
      const tiled = fillTile(c, 'climbWall', 1 * T, -2.9 * T, 22 * T, 3.3 * T);
      if (!tiled) rr(c, 1 * T, -2.9 * T, 22 * T, 3.3 * T, 3, '#d9d2c3');
      const r = rng(4242);
      const holds = ['#c8553d', '#3f7f6e', '#e0a43a', '#5b6fb5', '#9b5d9a', '#7bd36a'];
      for (let i = 0; i < (tiled ? 40 : 120); i++) {
        c.fillStyle = holds[i % holds.length];
        c.beginPath(); c.ellipse(1.2 * T + r() * 21.6 * T, -2.8 * T + r() * 3 * T, 3 + r() * 3, 2 + r() * 2, r() * 3, 0, 7); c.fill(); c.stroke();
      }
      c.fillStyle = '#2f3a3f';
      c.fillRect(1 * T, -2.95 * T, 22 * T, 4);
    },
  },
};

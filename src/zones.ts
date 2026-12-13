// Room shells and set dressing for every indoor room, plus the themed rooms' rotating regulars.
import { randomLook, type Dir, type Look, type State, type ZoneId } from '../shared/state.ts';
import { jobRects, jobStep } from '../shared/rooms.ts';
import { FIXTURES, H as HH, pathLen, SIDE_DOOR, STAIRS, STREET_ENTRANCES, THEMED, W as WW, ZONES, type Exit, type Fixture, type Pt, type Themed, walkPath } from '../shared/world.ts';
import { box, ink, label, planks, rr, shadow, T, type Ctx } from './draw.ts';
import { blockOf, lookFor, placedIso } from './cafeView.ts';
import { isoFacing } from '../shared/townMap.ts';
import { isoX, isoY, type Item } from './town/iso.ts';
import { block, piece, shell } from './town/room.ts';
import type { Actor } from './town/render.ts';
import { offDuty } from '../shared/workers.ts';
import { rng, stringLights, WALL_H, type Drawable } from './scene.ts';
import { christmas } from './settings.ts';
import { band, CharacterSpriteRenderer, env, envFill, fillTile, prop, propIn } from './sprites.ts';

const W = WW * T, H = HH * T;
/** Every indoor room but the café: the themed rooms, and the café's own upper floors. */
type Room = Exclude<ZoneId, 'street' | 'cafe'>;
/** The café's upper floors wear its v2 shell (`backWall`, `wallTop`, `frontSill`); themed rooms have their own. */
const skin = (zone: Room) => (zone in THEMED ? `/${zone}` : '');

interface Theme { floor: (c: Ctx) => string | CanvasPattern; wall: string; top: string; trim: string; wallH: number; iso?: string }
const CAFE_SHELL: Theme = { floor: (c) => planks(c, '#8a5a3c', '#7e5134'), wall: '#a9503a', top: '#3b2a22', trim: '#2f5d46', wallH: 3.5, iso: '#8a5a3c' };
const THEMES: Record<Room, Theme> = {
  staff: CAFE_SHELL, storage: CAFE_SHELL,
  library: { floor: (c) => planks(c, '#5a3a26', '#4e3220'), wall: '#2f4a3a', top: '#1e2a22', trim: '#4a2f20', wallH: 2.8, iso: '#5a3a26' },
  boardgame: { floor: (c) => planks(c, '#c99a62', '#bd8e57'), wall: '#d9824f', top: '#5a3420', trim: '#8a5a3c', wallH: 2.4, iso: '#c99a62' },
  florist: { floor: () => '#c4b59a', wall: '#e9dcc4', top: '#6c8e4e', trim: '#6c8e4e', wallH: 2.6, iso: '#c4b59a' },
  lounge: { floor: () => '#b49a7a', wall: '#8aa3b5', top: '#4a5a6a', trim: '#6d5440', wallH: 2.6, iso: '#b49a7a' },
  gym: { floor: () => '#8c8f93', wall: '#c9c2b6', top: '#3b3f47', trim: '#3d4a6a', wallH: 3, iso: '#8c8f93' },
};

/** v2 wall dressing per room: [sprite, x, y] in tiles, anchored bottom-centre. Stairwells (library x 3.4 & 20.6,
 *  boardgame x 3.4) stay clear. */
const DRESS: Record<Room, [string, number, number][]> = {
  // café floors: stairwells at x 3.4 (up to storage / down from it) and 20.2 (down to the café) stay clear
  staff: [['frame/0', 9.2, -1.1], ['clock', 12, -1.98], ['frame/1', 14.8, -0.8], ['noticeBoard', 16.8, -0.5], ['sconce', 10.2, -1], ['sconce', 13.8, -1], ['sconce', 22.4, -1]],
  storage: [['shelfJars', 11.2, -0.6], ['frame/1', 11.2, -1.7], ['sconce', 5.6, -1], ['sconce', 19, -1]],
  library: [['bookcase', 6.2, 1], ['archWindow', 8.8, -0.4], ['frame/0', 12, -1.4], ['sconce', 10.2, -1.2], ['sconce', 13.8, -1.2], ['archWindow', 15.2, -0.4], ['bookcase', 17.6, 1]],
  boardgame: [['pennants', 7, -2.2], ['pennants', 10, -2.2], ['pennants', 13, -2.2], ['pennants', 16, -2.2], ['pennants', 19, -2.2], ['gameWall', 8.2, -0.2], ['posterDice', 12, -0.7], ['gameWall', 15.8, -0.2], ['posterDice', 20.4, -0.7]],
  lounge: [['cityWindow', 3.6, -0.2], ['cityWindow', 6.9, -0.2], ['clock', 12, -1.98], ['cityWindow', 17.1, -0.2], ['cityWindow', 20.4, -0.2]],
  gym: [['gymSign', 12, -2.1], ['pullUpBar', 20.6, -0.9]],
  florist: [],
};

/** The floor tile a room's chosen flooring uses (null: the room's own). Indexes line up with FLOORS. */
const FLOOR_TILES = [null, 'floorOak', 'floor/walnut', 'floorChecker', 'floor/terracotta', 'floor/marble', 'floor/library', 'floor/lounge', 'floor/oakPlank', 'floor/ash', 'floor/slate'];
export const floorTile = (s: State, zone: ZoneId) => FLOOR_TILES[s.floors?.[zone] ?? 0] ?? null;

const OWN_FLOOR: Partial<Record<Room, string>> = { staff: 'floor/walnut', storage: 'floorOak' };

export function zoneGround(c: Ctx, s: State, zone: Room, t: number) {
  const th = THEMES[zone], wall = WALL_H * T;
  if (envFill(c, `backWall${skin(zone)}`, 0, T - wall, W, wall)) { // v2 shell
    envFill(c, floorTile(s, zone) ?? OWN_FLOOR[zone] ?? `floor/${zone}`, T, T, W - 2 * T, H - 2 * T);
    if ((STREET_ENTRANCES as Room[]).includes(zone)) env(c, 'doorMat', W / 2, (HH - 1) * T);
    for (const [k, x, y] of DRESS[zone]) env(c, k, x * T, y * T);
    for (const x of [0, W - T]) envFill(c, `wallTop${skin(zone)}`, x, T - wall, T, H + wall - T);
    doorways(c, zone, t);
    for (const f of FIXTURES[zone]) if (f.flat) drawFixture(c, f, t);
    return;
  }
  ink(c);
  c.fillStyle = th.floor(c);
  c.fillRect(T, T, W - 2 * T, H - 2 * T);
  box(c, 0, 0, W, T, th.wallH * T, th.top, th.wall);
  rr(c, 0, 0.5 * T, W, 0.5 * T, 0, th.trim);
  DECOR[zone as Themed]?.wall(c, t);
  box(c, 0, -th.wallH * T + T, T, H + th.wallH * T - T, 0, th.top, th.top);
  box(c, W - T, -th.wallH * T + T, T, H + th.wallH * T - T, 0, th.top, th.top);
  DECOR[zone as Themed]?.floor?.(c, t);
  doorways(c, zone, t);
  for (const f of FIXTURES[zone]) if (f.flat) drawFixture(c, f, t);
}

export function zoneProps(c: Ctx, s: State, zone: Room, t: number): Drawable[] {
  const th = THEMES[zone];
  // rooms with a street door get the café's 2-tile gap in the middle of the sill
  const spans = (STREET_ENTRANCES as Room[]).includes(zone) ? [[0, W / 2 - T], [W / 2 + T, W]] : [[0, W]];
  const front = { y: HH - 0.8, draw: () => {
    for (const [a, b] of spans) if (!envFill(c, `frontSill${skin(zone)}`, a, H - 26, b - a, 26)) { ink(c); box(c, a, (HH - 1) * T, b - a, T, 0.6 * T, th.top, th.wall); }
  } };
  const extra = zone === 'lounge' ? lounge(c, s, t) : zone === 'staff' ? onBreak(c, s, t) : [];
  return [front, ...fixtureProps(c, zone, t), ...extra, ...(zone in THEMED ? regulars(c, s, zone as Themed, t) : [])];
}

// ───────── the café's stairwells and side door ─────────

const FLOOR_NAME: Partial<Record<ZoneId, string>> = { cafe: 'Café', staff: 'Staff room', storage: 'Storage' };

/** Stairwells in the back wall (a lit arch, up or down) and the café's side door. The café calls this too. */
export function doorways(c: Ctx, zone: ZoneId, t: number) {
  for (const e of ZONES[zone].exits) {
    if (e.r === SIDE_DOOR) { sideDoor(c, e, t); continue; }
    const st = STAIRS.find((x) => (x.from === zone && x.to === e.to) || (x.to === zone && x.from === e.to));
    if (!st) continue;
    const up = st.from === zone, cx = st.x * T, b = Math.sin(t * 4) * 3;
    ink(c);
    if (!env(c, up ? 'stairsUp' : 'stairsDown', cx, T)) rr(c, cx - 36, T - 112, 72, 112, 6, '#241a1c');
    label(c, `${up ? '▲ Upstairs' : '▼ Downstairs'}: ${FLOOR_NAME[e.to]}`, cx, T - 92 + (up ? -b : b), '#f4ead5');
  }
}

/** A framed doorway through the café's east wall, warm light spilling in from the street. */
function sideDoor(c: Ctx, e: Exit, t: number) {
  const x = W - T, y = e.r.y * T, h = e.r.h * T;
  ink(c);
  rr(c, x - 2, y - 8, T + 4, h + 10, 4, '#6b4a33');
  rr(c, x + 4, y - 2, T - 8, h, 3, '#241a1c');
  const g = c.createLinearGradient(x, 0, x - 2 * T, 0);
  g.addColorStop(0, `rgba(255,217,138,${0.35 + 0.1 * Math.sin(t * 2)})`);
  g.addColorStop(1, 'rgba(255,217,138,0)');
  c.fillStyle = g; c.fillRect(x - 2 * T, y, 2 * T, h);
  c.fillStyle = 'rgba(255,217,138,.25)'; c.fillRect(x + 6, y, T - 12, h - 4);
  label(c, '▶ Side door', x - 34, y + h + 14, '#f4ead5'); // under the door: the starter plant stands just above it
}

/** Staff on a break, lounging on the staff room's sofas and armchairs. */
const breakSeats = (): Spot[] => [...sofaSeats(9, 7.2, 'rest'), ...sofaSeats(13, 7.2, 'rest'), { x: 7.65, y: 9.75, dir: 2, act: 'chat', sit: true }, { x: 16.45, y: 9.75, dir: 1, act: 'chat', sit: true }];
/** Off-duty staff and the sofa spot each one has taken. */
export const onBreakSeats = (s: State) => s.workers.filter((w) => offDuty(s, w)).slice(0, 6).map((w, i) => ({ w, r: breakSeats()[i], i }));
function onBreak(c: Ctx, s: State, t: number): Drawable[] {
  return s.workers.filter((w) => offDuty(s, w)).slice(0, 6).map((w, i) => {
    const r = breakSeats()[i];
    return { y: r.y, draw: () => {
      CharacterSpriteRenderer.draw(c, r.x * T, r.y * T, lookFor(w.seed), r.dir, t + w.id, false, { role: w.kind === 'barista' ? 'barista' : 'cleaner', sit: true });
      if (Math.sin(t * 0.5 + i) > 0.6) label(c, i % 2 ? '☕' : 'z', r.x * T + 10, r.y * T - 46 - ((t * 8) % 8));
    } };
  });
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

// ───────── the lounge's sushi-style order loop ─────────

/** Students along both long sides of the ring; the belt brings each order round to its desk. */
const RING = FIXTURES.lounge[0];
/** A student at each pod's desk, two to a pod, facing the back wall. */
const DESKS = [1.8, 5.4, 9.8, 13.4].flatMap((x) => [x + 1, x + 2.2].map((dx) => ({ x: dx, y: 2.6, dir: 3 as Dir })));
const L = 2 * (RING.w + RING.h), DROP = RING.w / 2; // the bartender sets orders down at the top middle
const deskU = (d: (typeof DESKS)[number]) => d.x - RING.x; // the belt's back run passes the pods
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
  const sat = new Map(deskCrowd(s).map((p) => [p.i, p]));
  const people = DESKS.map((d, i): Drawable => ({ y: d.y, draw: () => {
    ink(c);
    rr(c, d.x * T - 7, d.y * T - 6, 14, 8, 3, '#55e0d0');
    const p = sat.get(i);
    if (!p) return;
    CharacterSpriteRenderer.draw(c, d.x * T, d.y * T, p.look, d.dir, t + i, false, { role: 'visitor', seed: p.seed, sit: true, act: 'drink', held: p.held ? { k: 'cup', parts: ['espresso'] } : null });
    if (d.dir === 3) { c.fillStyle = `rgba(85,224,208,${0.25 + 0.1 * Math.sin(t * 3 + i)})`; c.beginPath(); c.arc(d.x * T, d.y * T - 0.9 * T, 8, 0, 7); c.fill(); }
  } }));
  return [ring, board, ...people];
}

/** Who's on each stool round the belt (some sit empty now and then); `held`: their order just came. */
function deskCrowd(s: State) {
  const holding = new Set<number>();
  for (let k = 0; k < ORDERS; k++) { const o = order(k, s.time); if (o.taken) holding.add(o.desk); }
  return DESKS.flatMap((d, i) => {
    const who = Math.floor((s.time + i * 23) / 90);
    return hash(who, i + 50) % 100 > 80 && !holding.has(i) ? [] : [{ d, i, look: lookOf(`lounge${i}`, who), seed: who + i, held: holding.has(i) }];
  });
}

// ───────── v3: every other room in iso (docs/v3), on the café's renderer ─────────

const isoDirOf = (d: Dir) => { const [dx, dy] = [[0, 1], [-1, 0], [1, 0], [0, -1]][d]; return isoFacing(dx, dy); };
/** A room drawn in iso: its shell, fixtures and placed furniture, regulars, staff on a break, and the lounge's belt. */
/** Floor mats that aren't rugs. */
const MATS: Record<string, string> = { belayFloor: '#3d4a6a', crashMat: '#2f3a5a', trainMat: '#2c2c34', loungeRug: '#7a4a2c' };
export function roomIso(s: State, zone: Room, t: number) {
  const th = THEMES[zone], { back, front } = shell(zone, { floor: th.iso ?? '#5a3a26', wall: th.wall, trim: th.trim });
  const items: Item[] = [...front], actors: Actor[] = [], tags: ((c: Ctx) => void)[] = [];
  for (const [i, f] of FIXTURES[zone].entries()) {
    const [h, col] = blockOf(f.k);
    (f.flat ? back : items).push(piece(`fx${i}`, `in/f/${f.k}`, f, f.flat ? 1 : h, f.flat ? (MATS[f.k] ?? '#a8453a') : col));
  }
  placedIso(s, zone, back, items);
  // draw-only chairs where regulars sit: the study hall, the communal tables, the pods and the shared desk
  const chairs = { library: SPOTS.library.slice(0, 12), boardgame: SPOTS.boardgame.slice(12, 24), lounge: [...DESKS, ...SPOTS.lounge.slice(0, 4)] }[zone as string] ?? [];
  chairs.forEach((r, i) => items.push(piece(`ch${i}`, 'in/f/chair', [r.x - 0.25, r.y - 0.25, r.x + 0.25, r.y + 0.25], ...blockOf('chair'))));
  const person = (x: number, y: number, look: Look, dir: Dir, tt: number, moving: boolean, o: Parameters<typeof CharacterSpriteRenderer.draw>[7], z = 0) =>
    actors.push({ x, y, draw: (c, sx, sy) => CharacterSpriteRenderer.draw(c, sx, sy - z, look, isoDirOf(dir), tt, moving, { ...o, iso: true }) });
  if (zone in THEMED) for (const r of crowd(s, zone as Themed, t)) {
    const z = (r.lift ?? 0) * 20;
    person(r.x, r.y, r.look, r.dir, t + r.i, r.moving, { role: 'visitor', seed: r.seed, sit: r.sit }, z);
    const sx = isoX(r.x, r.y), sy = isoY(r.x, r.y, z), m = mood(r, t);
    if (r.rope) tags.push((c) => { c.strokeStyle = '#e9dcc0'; c.lineWidth = 1; c.beginPath(); c.moveTo(sx, isoY(r.x, 1, 148)); c.lineTo(sx, sy - 30); c.stroke(); });
    if (m) tags.push((c) => label(c, m, sx + (m === 'z' ? 8 : 0), sy - 46 - (m === 'z' ? (t * 8) % 8 : 0)));
  }
  // the room's job: a bobbing marker over wherever its next step is done
  const job = zone in THEMED ? jobStep(s, zone as Themed) : null;
  if (job) for (const r of jobRects(zone as Themed, job)) {
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2, top = blockOf(r.k)[0];
    tags.push((c) => label(c, '!', isoX(cx, cy), isoY(cx, cy, top + 16) - Math.abs(Math.sin(t * 3)) * 4, '#f2c230'));
  }
  if (zone === 'staff') for (const { w, r, i } of onBreakSeats(s)) {
    person(r.x, r.y, lookFor(w.seed), r.dir, t + w.id, false, { role: w.kind === 'barista' ? 'barista' : 'cleaner', sit: true });
    if (Math.sin(t * 0.5 + i) > 0.6) tags.push((c) => label(c, i % 2 ? '☕' : 'z', isoX(r.x, r.y) + 8, isoY(r.x, r.y) - 46 - ((t * 8) % 8)));
  }
  if (zone === 'lounge') {
    person(3.9, 8, lookOf('bartender', 0), 0, t, false, { role: 'barista' }); // on the front desk
    for (const p of deskCrowd(s)) person(p.d.x, p.d.y, p.look, p.d.dir, t + p.i, false, { role: 'visitor', seed: p.seed, sit: true, act: 'drink', held: p.held ? { k: 'cup', parts: ['espresso'] } : null });
    const plates = ['#e0a43a', '#f4ead5', '#8db36a', '#c8553d'];
    tags.push((c) => { for (let k = 0; k < ORDERS; k++) { const o = order(k, s.time); if (o.u === null) continue; const p = ringPos(o.u), sx = isoX(p.x, p.y), sy = isoY(p.x, p.y, 10); ink(c); rr(c, sx - 6, sy - 3, 12, 6, 3, '#e9eef5'); rr(c, sx - 3, sy - 9, 6, 7, 2, plates[o.n % plates.length]); } });
  }
  return { back, items, actors, over: (c: Ctx) => { for (const d of tags) d(c); } };
}

// ───────── regulars: deterministic NPCs so both players see the same scene with zero sync ─────────
// Each spot's occupant changes every few minutes of shared time, and some spots sit empty, so it's never the same crowd.

type Act = 'read' | 'play' | 'study' | 'climb' | 'rest' | 'browse' | 'chat';
interface Spot { x: number; y: number; dir: Dir; act: Act; sit?: boolean }
const sofaSeats = (x: number, y: number, act: Act = 'chat'): Spot[] => [{ x: x + 0.55, y: y + 0.95, dir: 0, act, sit: true }, { x: x + 1.45, y: y + 0.95, dir: 0, act, sit: true }];

const SPOTS: Record<Themed, Spot[]> = {
  library: [ // the study hall's two long tables, fireside, the alcoves, the story corner, and browsers at the stacks
    ...[9.6, 13.8].flatMap((x) => [0.45, 1.65, 2.85].flatMap((u): Spot[] => [{ x: x + u, y: 8.7, dir: 0, act: 'read', sit: true }, { x: x + u, y: 10.65, dir: 3, act: 'read', sit: true }])),
    { x: 12.05, y: 3.3, dir: 2, act: 'read', sit: true }, { x: 14.95, y: 3.3, dir: 1, act: 'read', sit: true },
    { x: 12.7, y: 5.7, dir: 3, act: 'chat', sit: true }, { x: 14.1, y: 5.7, dir: 3, act: 'chat', sit: true },
    ...[8, 11.2, 14.4].map((y): Spot => ({ x: 26.05, y: y + 1.2, dir: 1, act: 'read', sit: true })),
    { x: 5.25, y: 14.6, dir: 0, act: 'read', sit: true }, { x: 5.65, y: 16.6, dir: 1, act: 'rest', sit: true },
    { x: 4, y: 5.6, dir: 3, act: 'browse' }, { x: 6.2, y: 8, dir: 3, act: 'browse' }, { x: 22.4, y: 5, dir: 3, act: 'browse' }, { x: 9.2, y: 14.4, dir: 3, act: 'browse' },
  ],
  boardgame: [ // booths, the communal tables' benches, the arcade and the beanbag pit
    ...[1.4, 4.4, 7.4].flatMap((y) => [2.2, 3.4].flatMap((x): Spot[] => [{ x, y: y + 0.35, dir: 0, act: 'play', sit: true }, { x, y: y + 2.4, dir: 3, act: 'play', sit: true }])),
    ...[4.05, 7.45].flatMap((y) => [6.05, 7.65, 9.25].flatMap((x): Spot[] => [{ x, y, dir: 0, act: 'play', sit: true }, { x, y: y + 1.9, dir: 3, act: 'play', sit: true }])),
    ...[13.15, 14.45, 15.75].map((x): Spot => ({ x, y: 2.5, dir: 3, act: 'play' })),
    { x: 13.05, y: 9.5, dir: 3, act: 'rest', sit: true }, { x: 15.85, y: 9.5, dir: 3, act: 'chat', sit: true },
  ],
  florist: [ // bucket browsers, the display table, the gardener, a customer at the register
    { x: 3.3, y: 6.4, dir: 2, act: 'browse' }, { x: 3.3, y: 8.6, dir: 2, act: 'browse' }, { x: 6.5, y: 8.9, dir: 3, act: 'browse' },
    { x: 11, y: 3.5, dir: 3, act: 'browse' }, { x: 11.4, y: 6.3, dir: 3, act: 'chat' }, { x: 12.1, y: 9.9, dir: 3, act: 'chat' },
  ],
  lounge: [ // the shared desk, the nap corner, a kettle run
    ...[6.25, 7.85, 9.45, 11.05].map((x): Spot => ({ x, y: 7.65, dir: 3, act: 'study', sit: true })),
    { x: 13.85, y: 8.4, dir: 0, act: 'rest', sit: true }, { x: 15.85, y: 8.6, dir: 1, act: 'rest', sit: true }, { x: 13.7, y: 10.3, dir: 3, act: 'chat', sit: true }, { x: 14.9, y: 10.3, dir: 3, act: 'chat', sit: true },
    { x: 2.3, y: 6.5, dir: 1, act: 'browse' },
  ],
  gym: [
    ...[3.4, 6.4, 9.4, 12.4, 15.4].map((x): Spot => ({ x: x + 0.05, y: 2.2, dir: 3, act: 'climb' })), // on lead, up the back wall
    { x: 12, y: 12, dir: 3, act: 'climb' }, { x: 14.6, y: 12, dir: 3, act: 'climb' }, { x: 17, y: 8.6, dir: 1, act: 'climb' }, // bouldering
    ...sofaSeats(8.6, 15.8), ...sofaSeats(12, 15.8), { x: 3.8, y: 15.5, dir: 0, act: 'rest', sit: true }, { x: 21.3, y: 8, dir: 3, act: 'browse' },
  ],
};
/** A floor lane each room's passers-by wander along. */
const LANES: Record<Themed, { y: number; x0: number; x1: number }> = {
  library: { y: 12, x0: 3, x1: 23 }, boardgame: { y: 2.6, x0: 5, x1: 12 }, lounge: { y: 5.2, x0: 3, x1: 16 }, gym: { y: 13.8, x0: 6, x1: 20 }, florist: { y: 9.7, x0: 4.8, x1: 9.6 },
};

const looks = new Map<string, Look>();
function lookOf(key: string, n: number) {
  const k = `${key}/${n}`;
  if (looks.size > 600) looks.clear();
  if (!looks.has(k)) looks.set(k, randomLook(rng(hash(n, key.length * 131 + key.charCodeAt(key.length - 1)))));
  return looks.get(k)!;
}

const WALK_SPEED = 1.6; // tiles/s, a little slower than café guests

/** Where people come in: the room's street door. */
function doorPoint(zone: Themed): Pt {
  const z = ZONES[zone], w = z.walk, r = z.exits.find((e) => e.to === 'street')!.r;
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

// Each room's visits run on fixed clocks.
const spotClock = (i: number, now: number) => { const stay = 60 + (i % 5) * 25, clock = now + i * 17.3; return { stay, who: Math.floor(clock / stay), u: clock % stay }; };
const visits = (zone: Themed, i: number, who: number) => hash(who, i * 7 + zone.length) % 100 <= 68;
const lapClock = (k: number, now: number) => { const cycle = 50 + k * 13, clock = now + k * 29; return { cycle, lap: Math.floor(clock / cycle), u: clock % cycle }; };
const browses = (lap: number, k: number) => hash(lap, k + 99) % 100 <= 70;

/** One regular this frame: where they are, and what they're up to. `lift` is how far up the wall a climber is (tiles). */
export interface Regular { x: number; y: number; dir: Dir; look: Look; moving: boolean; seed: number; i: number; sit?: boolean; act?: Act; lift?: number; rope?: boolean }
export function crowd(s: State, zone: Themed, t: number): Regular[] {
  const now = smoothTime(s, t), door = doorPoint(zone);
  const out: Regular[] = SPOTS[zone].flatMap((r, i): Regular[] => {
    const { stay, who, u } = spotClock(i, now);
    if (!visits(zone, i, who)) return []; // nobody here this stretch
    // walk in from the door, settle, and walk back out before the next person's turn
    const path = walkPath(zone, door, r), walk = pathLen(path) / WALK_SPEED;
    const look = lookOf(`${zone}${i}`, who);
    if (u < walk || u > stay - walk) {
      const pos = along(path, (u < walk ? u : stay - u) * WALK_SPEED), dir = u < walk ? pos.dir : (([3, 2, 1, 0] as const)[pos.dir]);
      return [{ x: pos.x, y: pos.y, dir, look, moving: true, seed: who + i, i }];
    }
    // Climbers inch up the wall and abseil back down on a slow loop.
    const k = (t / 14 + i * 0.37) % 1;
    const lift = r.act === 'climb' && r.y < 3 ? (k < 0.8 ? k / 0.8 : 1 - (k - 0.8) / 0.2) * 5.5 : 0; // up to ~110 px on the gym's 150 px wall
    const rope = r.act === 'climb' && r.y < 3;
    return [{ x: r.x, y: r.y, dir: r.dir, look, moving: r.act === 'climb' && k < 0.8, seed: who + i, i, sit: r.sit, act: r.act, lift, rope }];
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
    out.push({ x: pos.x, y: pos.y, dir, look, moving: !idle, seed: lap + k, i: k });
  }
  return out;
}
/** What a regular's doing, floated over their head now and then (null: nothing to show). */
export function mood(r: Regular, t: number): string | null {
  const i = r.i;
  if (r.act === 'read' && Math.sin(t * 0.7 + i * 2) > 0.95) return '📖';
  if (r.act === 'play' && Math.sin(t * 0.9 + i * 3) > 0.9) return '🎲';
  if (r.act === 'chat' && Math.sin(t * 0.6 + i * 5) > 0.85) return '💬';
  if (r.act === 'rest' && Math.sin(t * 0.5 + i) > 0.6) return 'z';
  return null;
}
function regulars(c: Ctx, s: State, zone: Themed, t: number): Drawable[] {
  return crowd(s, zone, t).map((r) => {
    const y = r.y - (r.lift ?? 0);
    return { y: r.rope ? 1.05 : r.y, draw: () => {
      if (r.rope) { c.strokeStyle = '#e9dcc0'; c.lineWidth = 1; c.beginPath(); c.moveTo(r.x * T, -2 * T); c.lineTo(r.x * T, y * T - 30); c.stroke(); ink(c); }
      CharacterSpriteRenderer.draw(c, r.x * T, y * T, r.look, r.dir, t + r.i, r.moving, { role: 'visitor', seed: r.seed, sit: r.sit });
      const m = mood(r, t);
      if (m) label(c, m, r.x * T + (m === 'z' ? 10 : 0), y * T - 46 - (m === 'z' ? (t * 8) % 8 : 0));
      if (r.act === 'study') { c.fillStyle = `rgba(85,224,208,${0.25 + 0.1 * Math.sin(t * 3 + r.i)})`; c.beginPath(); c.arc(r.x * T, y * T - 26, 10, 0, 7); c.fill(); }
    } };
  });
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
  florist: { wall() {} }, // iso only
  library: {
    wall(c, t) {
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

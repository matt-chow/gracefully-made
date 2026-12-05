// Procedural 2.5D scenery: chunky ink outlines, warm brick and wood. All units in world px (T per tile).
import type { State, ZoneId } from '../shared/state.ts';
import { COUNTER } from '../shared/cafe.ts';
import { NOOK, ZONES } from '../shared/world.ts';
import { box, ink, INK, planks, rr, T, type Ctx } from './draw.ts';
import { env, envFill } from './sprites.ts';
import { cafeWalkers, floorTile, doorways, fixtureProps, zoneGround, zoneProps } from './zones.ts';


export interface Drawable { y: number; draw: () => void }

export function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Static ground + walls, drawn before any sorted entity. */
/** `hideDoorTo` leaves out that doorway: a wing drawn beside the café shares the café's door instead of doubling it. */
export function drawGround(c: Ctx, s: State, zone: ZoneId, t: number, hideDoorTo?: ZoneId) {
  ink(c);
  if (zone === 'street') return; // main street draws itself (town/render.ts)
  if (zone === 'cafe') { cafe(c, s, t); doorways(c, s, 'cafe', t, WALL_H); }
  else zoneGround(c, s, zone, t, hideDoorTo);
}

/** Y-sorted scenery for the zone (main.ts merges players/guests in). */
export function props(c: Ctx, _s: State, zone: ZoneId, t: number): Drawable[] {
  if (zone === 'street') return [];
  if (zone !== 'cafe') return zoneProps(c, _s, zone, t);
  return [{ y: ZONES.cafe.h - 0.8, draw: () => cafeFrontWall(c) }, ...fixtureProps(c, 'cafe', t), ...cafeWalkers(c, _s, t)];
}

// ───────────────────────────── Café ─────────────────────────────

/** The v2 back wall is 112 px tall (3.5 tiles); doorways in it size themselves from this. */
export const WALL_H = 3.5;
const WALL = WALL_H * T;

function cafe(c: Ctx, _s: State, _t: number) {
  const z = ZONES.cafe, W = z.w * T, H = z.h * T;
  if (!envFill(c, floorTile(_s, 'cafe') ?? 'floor/oakPlank', T, T, W - 2 * T, H - 2 * T)) { c.fillStyle = planks(c, '#b07a4c', '#a46f44'); c.fillRect(T, T, W - 2 * T, H - 2 * T); }
  envFill(c, 'floorChecker', T, T, (COUNTER.x + COUNTER.w - 1) * T, (COUNTER.y + COUNTER.h - 1) * T); // tiled floor behind the bar
  env(c, 'doorMat', W / 2, (z.h - 1) * T);
  nook(c);
  // back wall: oak wainscot and cream plaster, dressed with the menu board, jar shelves, pictures and sconces
  if (!envFill(c, 'backWall', 0, T - WALL, W, WALL)) { c.fillStyle = '#a9503a'; c.fillRect(0, T - WALL, W, WALL); }
  for (const [k, x, y] of [['menuBoard', 6.2, -0.75], ['shelfJars', 12.4, -0.6], ['frame/0', 16.6, -1.1], ['frame/1', 17.8, -0.8], ['sconce', 10.6, -1], ['sconce', 18.9, -1], ['sconce', 22.4, -1]] as const) env(c, k, x * T, y * T);
  // side walls are seen from above as their top caps, down to the front wall
  for (const x of [0, W - T]) if (!envFill(c, 'wallTop', x, T - WALL, T, H + WALL - T)) { c.fillStyle = '#3b2a22'; c.fillRect(x, T - WALL, T, H + WALL - T); }
}

/** The step-up corner nook: a raised wooden platform with a lip you can see, a rug and plants hanging over it. */
function nook(c: Ctx) {
  const { x, y, w, h } = NOOK, lip = 6;
  ink(c);
  c.fillStyle = planks(c, '#8a5a3c', '#7e5134');
  c.fillRect(x * T, y * T - lip, w * T, h * T);
  c.strokeRect(x * T, y * T - lip, w * T, h * T);
  c.fillStyle = '#5a3a26'; c.fillRect(x * T, (y + h) * T - lip, w * T, lip); // riser along the front
  // the step up, running along its open sides
  c.fillStyle = '#b07a4c'; c.fillRect(x * T - 8, y * T - lip, 8, h * T); c.fillRect(x * T - 8, y * T - lip - 8, w * T + 8, 8);
  c.strokeRect(x * T - 8, y * T - lip - 8, w * T + 8, h * T + 8);
  rr(c, (x + 0.6) * T, (y + 1.4) * T, (w - 1.2) * T, 2.2 * T, 10, '#a8453a'); // rug
  c.strokeStyle = '#e0a43a'; c.strokeRect((x + 0.8) * T, (y + 1.55) * T, (w - 1.6) * T, 1.9 * T);
  ink(c);
}

export function stringLights(c: Ctx, t: number, W: number) {
  c.strokeStyle = INK;
  c.lineWidth = 1;
  c.beginPath();
  for (let x = T; x <= W - T; x += 2) c.lineTo(x, -1.75 * T + Math.sin(((x - T) / (W - 2 * T)) * Math.PI * 4) * 6);
  c.stroke();
  for (let x = 1.5 * T; x < W - T; x += 0.8 * T) {
    const y = -1.75 * T + Math.sin(((x - T) / (W - 2 * T)) * Math.PI * 4) * 6 + 4;
    c.globalAlpha = 0.75 + 0.25 * Math.sin(t * 2 + x);
    c.beginPath(); c.arc(x, y, 2.5, 0, 7); c.fillStyle = '#ffd98a'; c.fill();
    c.globalAlpha = 1;
  }
  ink(c);
}

function cafeFrontWall(c: Ctx) {
  const H = ZONES.cafe.h, half = ZONES.cafe.w / 2 - 1; // a 2-tile doorway in the middle
  for (const x of [0, half + 2]) if (!envFill(c, 'frontSill', x * T, H * T - 26, half * T, 26)) { ink(c); box(c, x * T, (H - 1) * T, half * T, T, 0.6 * T, '#3b2a22', '#a9503a'); }
}

// Procedural 2.5D scenery: chunky ink outlines, warm brick and wood. All units in world px (T per tile).
import type { State, ZoneId } from '../shared/state.ts';
import { COUNTER } from '../shared/cafe.ts';
import { NOOK, ZONES } from '../shared/world.ts';
import { campusProps, drawCampusGround } from './campusView.ts';
import { box, brick, ink, INK, planks, rr, T, type Ctx } from './draw.ts';
import { fillTile } from './sprites.ts';
import { cafeWalkers, doorways, fixtureProps, zoneGround, zoneProps } from './zones.ts';

/** Brick face from the tileset (keeps the procedural fill underneath until it loads). */
const brickFace = (c: Ctx, x: number, y: number, w: number, h: number) => { if (fillTile(c, 'brick', x, y, w, h)) c.strokeRect(x, y, w, h); };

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
  if (zone === 'street') drawCampusGround(c, t);
  else if (zone === 'cafe') { cafe(c, s, t); doorways(c, s, 'cafe', t, WALL_H); }
  else zoneGround(c, s, zone, t, hideDoorTo);
}

/** Y-sorted scenery for the zone (main.ts merges players/guests in). */
export function props(c: Ctx, _s: State, zone: ZoneId, t: number): Drawable[] {
  if (zone === 'street') return campusProps(c, _s, t);
  if (zone !== 'cafe') return zoneProps(c, _s, zone, t);
  return [{ y: ZONES.cafe.h - 0.8, draw: () => cafeFrontWall(c) }, ...fixtureProps(c, 'cafe', t), ...cafeWalkers(c, _s, t)];
}

// ───────────────────────────── Café ─────────────────────────────

const WALL_H = 2.4;

function cafe(c: Ctx, _s: State, t: number) {
  const z = ZONES.cafe, W = z.w * T, H = z.h * T;
  c.fillStyle = planks(c, '#b07a4c', '#a46f44');
  c.fillRect(T, T, W - 2 * T, H - 2 * T);
  fillTile(c, 'planks', T, T, W - 2 * T, H - 2 * T);
  fillTile(c, 'checker', T, T, (COUNTER.x + COUNTER.w - 1) * T, (COUNTER.y + COUNTER.h - 1) * T); // tiled floor behind the bar
  // soft vignette near walls for depth
  const g = c.createLinearGradient(0, T, 0, 2.5 * T);
  g.addColorStop(0, 'rgba(40,20,10,.35)');
  g.addColorStop(1, 'rgba(40,20,10,0)');
  c.fillStyle = g;
  c.fillRect(T, T, W - 2 * T, 1.5 * T);
  // door mat
  rr(c, (W / T / 2 - 1) * T, (z.h - 1.7) * T, 2 * T, 0.7 * T, 4, '#8a5a3c');
  nook(c);
  // back wall: tall brick face with wainscot, chalkboard, string lights
  ink(c);
  box(c, 0, 0, W, T, WALL_H * T, '#3b2a22', brick(c, '#a9503a', 'rgba(60,25,20,.5)'));
  brickFace(c, 0, T - WALL_H * T, W, WALL_H * T);
  rr(c, 0, 0.35 * T, W, 0.65 * T, 0, '#6b4a33');
  rr(c, 13.4 * T, -1.2 * T, 3.4 * T, 1.5 * T, 3, '#2f3a3f'); // chalkboard
  c.fillStyle = '#f4ead5';
  c.font = '600 8px Fredoka, system-ui, sans-serif';
  c.textAlign = 'left';
  c.textBaseline = 'top';
  c.fillText('TODAY ♥', 13.6 * T, -1.05 * T);
  for (let i = 0; i < 3; i++) c.fillRect(13.6 * T, (-0.6 + i * 0.25) * T, (1.6 + (i % 2)) * T, 2);
  for (let i = 0; i < 2; i++) { rr(c, (17.3 + i * 0.9) * T, -1 * T, 0.7 * T, 0.9 * T, 1, '#e0a43a'); rr(c, (17.4 + i * 0.9) * T, -0.9 * T, 0.5 * T, 0.7 * T, 0, i ? '#7ea6b8' : '#c8553d'); }
  stringLights(c, t, W);
  // side walls are seen from above as thick strips
  box(c, 0, -WALL_H * T + T, T, H + WALL_H * T - T, 0, '#3b2a22', '#3b2a22'); // down to the front wall, no lawn peeking through
  box(c, W - T, -WALL_H * T + T, T, H + WALL_H * T - T, 0, '#3b2a22', '#3b2a22');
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
  ink(c);
  const H = ZONES.cafe.h;
  const face = brick(c, '#a9503a', 'rgba(60,25,20,.5)');
  const half = ZONES.cafe.w / 2 - 1; // a 2-tile doorway in the middle
  for (const x of [0, half + 2]) {
    box(c, x * T, (H - 1) * T, half * T, T, 0.6 * T, '#3b2a22', face);
    brickFace(c, x * T, (H - 0.6) * T, half * T, 0.6 * T);
  }
}

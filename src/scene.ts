// Procedural 2.5D scenery: chunky ink outlines, warm brick and wood. All units in world px (T per tile).
import { randomLook, type Dir, type State, type ZoneId } from '../shared/state.ts';
import { COUNTER } from '../shared/cafe.ts';
import { NOOK, STREET_DOOR, ZONES } from '../shared/world.ts';
import { box, brick, ink, INK, label, planks, pattern, rr, shadow, T, type Ctx } from './draw.ts';
import { car as carSprite, CharacterSpriteRenderer, fillTile, prop } from './sprites.ts';
import { doorways, fixtureProps, zoneGround, zoneProps } from './zones.ts';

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
export function drawGround(c: Ctx, s: State, zone: ZoneId, t: number) {
  ink(c);
  if (zone === 'street') street(c, t);
  else if (zone === 'cafe') { cafe(c, s, t); doorways(c, s, 'cafe', t, WALL_H); }
  else zoneGround(c, s, zone, t);
}

/** Y-sorted scenery for the zone (main.ts merges players/guests in). */
export function props(c: Ctx, _s: State, zone: ZoneId, t: number): Drawable[] {
  if (zone === 'street') return streetProps(c, t);
  if (zone !== 'cafe') return zoneProps(c, _s, zone, t);
  return [{ y: ZONES.cafe.h - 0.8, draw: () => cafeFrontWall(c) }, ...fixtureProps(c, 'cafe', t)];
}

// ───────────────────────────── Street ─────────────────────────────

interface Building { name: string; x: number; w: number; h: number; wall: string; brick?: boolean; awning: [string, string]; trim: string }
export const BUILDINGS: Building[] = [
  { name: 'Paper Moon Books', x: 0, w: 9, h: 4.6, wall: '#7d8f6a', awning: ['#2f4a3c', '#e9dcc0'], trim: '#2f4a3c' },
  { name: 'Suds Laundromat', x: 9, w: 9, h: 3.9, wall: '#d9c7a0', awning: ['#3f6fb3', '#f4ead5'], trim: '#3f6fb3' },
  // Ours is wider and taller: three floors (café, library, boardgame café) plus room for the side rooms.
  { name: 'Gracefully Made', x: 18, w: 14, h: 6.8, wall: '#b5543c', brick: true, awning: ['#4f7a5a', '#f4ead5'], trim: '#3b2a22' },
  { name: 'Petal & Stem', x: 32, w: 10, h: 4.2, wall: '#e3a6a0', awning: ['#c94f6b', '#fff6ec'], trim: '#8a3a50' },
  { name: 'Spin Records', x: 42, w: 10, h: 5.7, wall: '#5a4a6b', brick: true, awning: ['#e0a43a', '#2b2024'], trim: '#2b2024' },
  { name: 'Crumb Bakery', x: 52, w: 10, h: 4.0, wall: '#e8c178', awning: ['#b5543c', '#f4ead5'], trim: '#7a3b2a' },
];

const FACADE_Y = 6; // ground line of the building fronts

function street(c: Ctx, t: number) {
  const W = ZONES.street.w * T;
  const sky = c.createLinearGradient(0, -3 * T, 0, FACADE_Y * T);
  sky.addColorStop(0, '#f2b36b');
  sky.addColorStop(1, '#f7d9a4');
  c.fillStyle = sky;
  c.fillRect(0, -3 * T, W, (FACADE_Y + 3) * T);
  // distant skyline silhouettes
  c.fillStyle = '#d7a57a';
  const r = rng(7);
  for (let x = 0; x < W; x += 40 + r() * 30) c.fillRect(x, (0.6 + r() * 1.2) * T, 30 + r() * 30, 6 * T);

  for (const b of BUILDINGS) building(c, b, t);

  // near sidewalk
  c.fillStyle = pattern(c, 'slab', 32, 32, (g) => {
    g.fillStyle = '#b9b2a6'; g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#a39b8f'; g.fillRect(0, 31, 32, 1); g.fillRect(31, 0, 1, 32);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(3, 3, 10, 2);
  });
  c.fillRect(0, FACADE_Y * T, W, 3.2 * T);
  c.fillRect(0, 13.2 * T, W, 2.8 * T);
  fillTile(c, 'sidewalk', 0, FACADE_Y * T, W, 3.2 * T);
  fillTile(c, 'sidewalk', 0, 13.2 * T, W, 2.8 * T);
  fillTile(c, 'curb', 0, 9.25 * T - 32, W, 32);
  // curbs
  c.fillStyle = '#8a8378';
  c.fillRect(0, 9.05 * T, W, 0.2 * T);
  c.fillRect(0, 13.15 * T, W, 0.2 * T);
  // road
  c.fillStyle = pattern(c, 'asphalt', 32, 32, (g) => {
    g.fillStyle = '#4b4a52'; g.fillRect(0, 0, 32, 32);
    g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(5, 9, 2, 2); g.fillRect(21, 25, 2, 1); g.fillRect(14, 3, 1, 1);
  });
  c.fillRect(0, 9.25 * T, W, 3.9 * T);
  if (fillTile(c, 'asphalt', 0, 9.25 * T, W, 3.9 * T)) fillTile(c, 'laneLine', 0, 11.15 * T + 2 - 16, W, 32);
  else {
    c.fillStyle = '#e9c45a';
    for (let x = 0; x < W; x += 2 * T) c.fillRect(x + 8, 11.15 * T, T, 4);
  }
  // crosswalk in front of the café
  c.fillStyle = '#e9e2d4';
  for (let y = 9.5; y < 13; y += 0.55) c.fillRect((STREET_DOOR.x - 1.2) * T, y * T, 2.4 * T, 0.3 * T);
  // far-side parking lot: nose-in cars in 2-tile bays, a bush in every fourth bay
  c.fillStyle = '#4b4a52';
  c.fillRect(0, 14.5 * T, W, 1.5 * T);
  fillTile(c, 'asphalt', 0, 14.5 * T, W, 1.5 * T);
  for (let i = 0; i * 2 * T < W; i++) {
    fillTile(c, 'parkingBay', i * 2 * T, 14.5 * T, 6, 1.5 * T); // left 6px of the tile is the bay stripe
    const bx = (i * 2 + 1) * T;
    if (i % 4 === 3) prop(c, 'bush', bx, 16 * T);
    else prop(c, `${i % 2 ? 'carFront' : 'carRear'}/${(i * 3) % 5}`, bx, 16 * T);
  }
}

function building(c: Ctx, b: Building, t: number) {
  const x = (b.x + 0.15) * T, w = (b.w - 0.3) * T, top = (FACADE_Y - b.h) * T, gy = FACADE_Y * T;
  ink(c);
  // roof strip + facade
  box(c, x, top, w, 0.4 * T, 0, '#3b2a22', '#3b2a22');
  rr(c, x, top, w, gy - top, 0, b.brick ? brick(c, b.wall, 'rgba(60,25,20,.45)') : b.wall);
  if (!b.brick) fillTile(c, 'siding', x, top, w, gy - top);
  else if (fillTile(c, b.name === 'Gracefully Made' ? 'brick' : 'brickDark', x, top, w, gy - top)) c.strokeRect(x, top, w, gy - top);
  fillTile(c, 'roof', x - 4, top - 0.6 * T, w + 8, 0.6 * T); // pitched roof edge above the cornice
  rr(c, x - 3, top - 4, w + 6, 8, 2, b.trim); // cornice
  // upper windows
  const nw = Math.round(w / T / 3.2), wx = (w / T - (nw - 1) * 3 - 1.2) / 2;
  for (let wy = top + 0.6 * T; wy < gy - 3.7 * T; wy += 1.5 * T)
    for (let i = 0; i < nw; i++) {
      const lit = (i + b.x) % 3 === 0, wl = x + (wx + i * 3) * T;
      if (!prop(c, lit ? 'window' : 'windowDark', wl + 0.6 * T, wy + 0.95 * T + 1)) win(c, wl, wy, 1.2 * T, 0.95 * T, b.trim, lit);
    }
  // shop front
  const cx = x + w / 2;
  const sww = w / 2 - 1.85 * T;
  win(c, x + 0.8 * T, gy - 2.3 * T, sww, 1.7 * T, b.trim, true);
  win(c, cx + 1 * T, gy - 2.3 * T, sww, 1.7 * T, b.trim, true);
  if (!prop(c, 'door', cx, gy)) {
    rr(c, cx - 0.7 * T, gy - 2.1 * T, 1.4 * T, 2.1 * T, 2, '#4a2f22');
    c.fillStyle = '#f7d27a';
    c.fillRect(cx - 0.45 * T, gy - 1.85 * T, 0.9 * T, 0.7 * T);
    c.strokeRect(cx - 0.45 * T, gy - 1.85 * T, 0.9 * T, 0.7 * T);
    c.beginPath(); c.arc(cx + 0.45 * T, gy - 0.95 * T, 2, 0, 7); c.fillStyle = '#e0a43a'; c.fill();
  }
  // awning: striped, scalloped, gently flapping
  const ay = gy - 2.75 * T;
  const ns = Math.round(w / (0.8 * T));
  for (let i = 0; i < ns; i++) {
    const sx = x + 0.4 * T + (i * (w - 0.8 * T)) / ns;
    const sw = (w - 0.8 * T) / ns;
    c.beginPath();
    c.moveTo(sx, ay);
    c.lineTo(sx + sw, ay);
    c.lineTo(sx + sw, ay + 0.5 * T);
    c.quadraticCurveTo(sx + sw / 2, ay + 0.75 * T + Math.sin(t * 2 + i) * 1.5, sx, ay + 0.5 * T);
    c.closePath();
    c.fillStyle = b.awning[i % 2];
    c.fill();
    c.stroke();
  }
  // sign
  c.font = '700 11px Fredoka, system-ui, sans-serif';
  const sw = c.measureText(b.name).width + 16;
  rr(c, cx - sw / 2, ay - 0.62 * T, sw, 0.55 * T, 4, '#f4ead5');
  c.fillStyle = b.trim;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(b.name, cx, ay - 0.34 * T);
  if (b.name === 'Gracefully Made') cupIcon(c, cx + sw / 2 + 10, ay - 0.34 * T);
}

function cupIcon(c: Ctx, x: number, y: number) {
  rr(c, x - 6, y - 5, 12, 11, 3, '#f4ead5');
  c.beginPath(); c.arc(x + 7, y, 3.5, -1.2, 1.2); c.stroke();
  c.strokeStyle = 'rgba(244,234,213,.8)';
  c.beginPath(); c.moveTo(x - 2, y - 8); c.quadraticCurveTo(x - 4, y - 12, x - 1, y - 15); c.stroke();
  ink(c);
}

function win(c: Ctx, x: number, y: number, w: number, h: number, trim: string, lit: boolean) {
  rr(c, x - 3, y - 3, w + 6, h + 6, 2, trim);
  rr(c, x, y, w, h, 1, lit ? '#f7d27a' : '#7ea6b8');
  c.fillStyle = 'rgba(255,255,255,.35)';
  c.fillRect(x + 3, y + 3, w * 0.25, 3);
  c.beginPath();
  c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h);
  c.stroke();
  rr(c, x - 4, y + h + 2, w + 8, 4, 1, trim); // sill
}

const CARS = [
  { lane: 10.4, speed: 3.4, off: 0, color: '#c8553d' },
  { lane: 10.4, speed: 3.4, off: 31, color: '#3f7f6e' },
  { lane: 12.4, speed: -2.8, off: 9, color: '#e0a43a' },
  { lane: 12.4, speed: -2.8, off: 44, color: '#5b6fb5' },
  { lane: 10.4, speed: 3.4, off: 52, color: '#f2ede1' },
];

const PEDS = Array.from({ length: 9 }, (_, i) => {
  const r = rng(100 + i);
  return { look: randomLook(r), y: i < 4 ? 8.6 + r() * 0.3 : 13.5 + r() * 0.6, speed: (0.9 + r() * 0.7) * (r() < 0.5 ? -1 : 1), off: r() * 70 };
});

const wrap = (v: number, span: number) => ((v % span) + span) % span;

function streetProps(c: Ctx, t: number): Drawable[] {
  const W = ZONES.street.w;
  const out: Drawable[] = [];
  for (const x of [4.5, 13.5, 36.5, 47, 57.5]) out.push({ y: 8.95, draw: () => lamp(c, x * T, 8.95 * T) });
  for (const x of [9, 18.6, 31.4, 52]) out.push({ y: 8.7, draw: () => tree(c, x * T, 8.7 * T, t) });
  out.push({ y: 6.9, draw: () => sandwichBoard(c, 27.3 * T, 6.9 * T) });
  CARS.forEach((car, i) => {
    const x = wrap(car.off + t * car.speed, W + 12) - 6;
    out.push({ y: car.lane, draw: () => carSprite(c, i, x * T, car.lane * T + 8, car.speed < 0) || drawCar(c, x * T, car.lane * T, car.color, car.speed < 0, t) });
  });
  PEDS.forEach((p, i) => {
    const x = wrap(p.off + t * p.speed, W + 6) - 3, dir = (p.speed < 0 ? 1 : 2) as Dir;
    out.push({ y: p.y, draw: () => CharacterSpriteRenderer.draw(c, x * T, p.y * T, p.look, dir, t + p.off, true, { role: 'visitor', seed: i }) });
  });
  return out;
}

function lamp(c: Ctx, x: number, y: number) {
  if (prop(c, 'lamp', x, y)) return;
  ink(c);
  shadow(c, x, y, 8, 3);
  rr(c, x - 3, y - 2.6 * T, 6, 2.6 * T, 2, '#2f3a3f');
  rr(c, x - 7, y - 2.9 * T, 14, 12, 4, '#f7d27a');
  rr(c, x - 9, y - 3 * T, 18, 5, 2, '#2f3a3f');
}

function tree(c: Ctx, x: number, y: number, t: number) {
  if (prop(c, 'tree', x, y + 4)) return;
  ink(c);
  shadow(c, x, y, 18, 6);
  box(c, x - 14, y - 10, 28, 10, 8, '#6b4a33', '#8a5a3c'); // planter
  rr(c, x - 3, y - 2 * T, 6, 1.5 * T, 2, '#6b4a33');
  const sway = Math.sin(t * 1.3 + x) * 1.5;
  for (const [dx, dy, r] of [[-11, -64, 14], [11, -62, 13], [0, -78, 16], [0, -58, 12]] as const) {
    c.beginPath(); c.arc(x + dx + sway, y + dy, r, 0, 7); c.fillStyle = '#5e8a4f'; c.fill(); c.stroke();
  }
  c.fillStyle = 'rgba(255,255,255,.15)';
  c.beginPath(); c.arc(x - 4 + sway, y - 84, 6, 0, 7); c.fill();
}

function sandwichBoard(c: Ctx, x: number, y: number) {
  ink(c);
  shadow(c, x, y, 10, 3);
  rr(c, x - 10, y - 26, 20, 26, 3, '#3b2a22');
  rr(c, x - 7, y - 23, 14, 16, 2, '#2f3a3f');
  c.fillStyle = '#f4ead5';
  c.fillRect(x - 5, y - 20, 10, 2);
  c.fillRect(x - 4, y - 15, 8, 2);
  c.fillRect(x - 5, y - 11, 6, 2);
}

function drawCar(c: Ctx, x: number, y: number, color: string, left: boolean, t: number) {
  ink(c);
  shadow(c, x, y + 2, 44, 8);
  const L = 84, bounce = Math.sin(t * 9 + x) * 0.6;
  for (const wx of [x - L / 2 + 16, x + L / 2 - 16]) {
    c.beginPath(); c.arc(wx, y, 8, 0, 7); c.fillStyle = INK; c.fill();
    c.beginPath(); c.arc(wx, y, 3, 0, 7); c.fillStyle = '#8a8f99'; c.fill();
  }
  box(c, x - L / 2, y - 14 + bounce, L, 10, 16, color, shade(color));
  const cab = left ? x - 30 : x - 22;
  box(c, cab, y - 30 + bounce, 52, 10, 16, color, shade(color));
  c.fillStyle = '#a9d0de';
  c.fillRect(cab + 5, y - 33 + bounce, 18, 9);
  c.fillRect(cab + 28, y - 33 + bounce, 18, 9);
  c.strokeRect(cab + 5, y - 33 + bounce, 18, 9);
  c.strokeRect(cab + 28, y - 33 + bounce, 18, 9);
  c.fillStyle = '#f7d27a';
  c.fillRect(left ? x - L / 2 + 1 : x + L / 2 - 6, y - 13 + bounce, 5, 5);
}

export function shade(hex: string, k = 0.78) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(v * k).toString(16).padStart(2, '0');
  return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`;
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
  rr(c, (W / T / 2 - 1) * T, (z.h - 1.7) * T, 2 * T, 0.7 * T, 4, '#4f7a5a');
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
  box(c, 0, -WALL_H * T + T, T, H - T, 0, '#3b2a22', '#3b2a22');
  box(c, W - T, -WALL_H * T + T, T, H - T, 0, '#3b2a22', '#3b2a22');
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
  label(c, 'THE NOOK', (x + w / 2) * T, y * T - lip - 8, '#f4ead5');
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

// Zone layouts in tile units. Shared so client collision and server range checks agree.
import type { Dir, ZoneId } from './state.ts';
import { CAFE_DOOR_X, doorRect, DOORS, FRONT_Y, STREET_H, STREET_SOLIDS, STREET_W } from './townMap.ts';

export interface Rect { x: number; y: number; w: number; h: number }
export interface Exit { r: Rect; to: ZoneId; spawn: { x: number; y: number }; dir: Dir }
export interface Zone { w: number; h: number; walk: Rect; solids: Rect[]; exits: Exit[] }

export type Themed = 'library' | 'boardgame' | 'lounge' | 'gym';

/** Upstairs rooms, stacked: café → library (1st floor) → boardgame café (2nd). A stairwell is an opening in the back
 *  wall of the room below; the room above has the matching hole in its floor at the same x. Walk into either. */
export const STAIRS: Partial<Record<Themed, { from: ZoneId; x: number }>> = {
  library: { from: 'cafe', x: 20.6 },
  boardgame: { from: 'library', x: 3.4 },
};
/** The room a themed room is entered from. */
export const below = (z: Themed): ZoneId => STAIRS[z]?.from ?? 'cafe';
/** A stairwell's walk-in strip against the back wall (the same on both floors). */
export const stairwell = (x: number): Rect => ({ x: x - 1.1, y: 1.3, w: 2.2, h: 0.5 });
/** Side doorways are 2 tiles tall. */
export const DOOR_H = 2;

/** Unlockable rooms. `door` is where you stand to enter (in the room below): a side-wall doorway, or a stairwell. */
export const THEMED: Record<Themed, { name: string; price: number; attr: number; door: { x: number; y: number } }> = {
  library: { name: 'Dark Academia Library', price: 400, attr: 8, door: { x: 20.6, y: 1.9 } },
  boardgame: { name: 'Boardgame Café', price: 700, attr: 10, door: { x: 3.4, y: 1.9 } },
  lounge: { name: 'Overnight Study Lounge', price: 1200, attr: 12, door: { x: 22.9, y: 9 } },
  gym: { name: 'Rock Climbing Gym', price: 1800, attr: 15, door: { x: 1.1, y: 12.4 } },
};

/** Every indoor room is the same size, so floors line up. */
export const W = 24, H = 16;
const WALK: Rect = { x: 1.3, y: 1.4, w: 21.4, h: 13.4 };
/** The café's raised corner nook: a step-up platform with built-in sofas and coffee tables. */
export const NOOK: Rect = { x: 15.2, y: 10.6, w: 7.5, h: 4.2 };

/** Built-in furniture of each room; `k` names the sprite. Flat ones (rugs, mats) don't block. Drawn and collided from here. */
export interface Fixture extends Rect { k: string; flat?: boolean }
const F = (k: string, x: number, y: number, w: number, h: number, flat = false): Fixture => ({ k, x, y, w, h, flat });
const GAME = (k: string, x: number, y: number) => F(k, x, y, 1.6, 1.2);
export const FIXTURES: Record<ZoneId, Fixture[]> = {
  street: [],
  // nook sofas first, then their coffee tables: cafe.ts pairs them by index for seats
  cafe: [
    F('sofa', 15.9, 11.2, 2, 0.9), F('sofa', 19.7, 11.2, 2, 0.9), F('coffeeTable', 16.2, 13.2, 1.4, 0.7), F('coffeeTable', 20, 13.2, 1.4, 0.7),
    F('floorLamp', 18.5, 11.4, 0.6, 0.6), F('monstera', 21.8, 13.9, 0.8, 0.8), F('fiddleFig', 21.6, 3.8, 1, 0.9), F('plantStand', 18.2, 4.6, 1.2, 0.6),
  ],
  library: [
    F('libraryRug', 9, 11, 6, 2.4, true),
    F('readingDesk', 3, 6.5, 2.6, 1), F('readingDesk', 3, 10.5, 2.6, 1), F('readingDesk', 15.5, 6.5, 2.6, 1), F('readingDesk', 15.5, 10.5, 2.6, 1),
    F('fireplace', 11, 1.4, 2, 0.7), F('armchair', 9.4, 3.4, 0.9, 0.8), F('armchair', 13.7, 3.4, 0.9, 0.8),
    F('chesterfield', 10.6, 11.3, 2.8, 0.9), F('coffeeTable', 11.3, 13.3, 1.4, 0.7),
    F('shelf', 8, 7.6, 1.4, 0.6), F('shelf', 14.6, 7.6, 1.4, 0.6), F('bookCart', 20, 8.6, 1.2, 0.6),
    F('cardCatalog', 7, 13.8, 1.2, 0.6), F('globe', 20, 13.8, 0.7, 0.6), F('plant', 1.6, 13.8, 0.8, 0.8), F('fiddleFig', 21.4, 4.4, 1, 0.9),
    F('plantStand', 6.6, 2.4, 1.2, 0.6),
  ],
  boardgame: [
    F('rugRound', 9.8, 7.4, 2, 1.2, true), F('rugRound', 14.2, 7.4, 2, 1.2, true),
    GAME('gameTable', 7, 4.6), GAME('chessTable', 11.4, 4.6), GAME('cardTable', 15.8, 4.6),
    GAME('jengaTable', 4.6, 9), GAME('puzzleTable', 9, 9), GAME('goTable', 13.4, 9), GAME('gameTable', 17.8, 9),
    F('gameShelf', 7, 1.4, 1.5, 0.6), F('gameShelf', 8.8, 1.4, 1.5, 0.6), F('gameShelf', 14.2, 1.4, 1.5, 0.6), F('gameShelf', 16, 1.4, 1.5, 0.6),
    F('arcade', 19.8, 1.5, 0.9, 0.7), F('arcade', 21.2, 1.5, 0.9, 0.7),
    F('beanbag', 1.8, 12.8, 0.9, 0.8), F('beanbag', 3.2, 13.6, 0.9, 0.8), F('beanbag', 20.2, 13.4, 0.9, 0.8), F('floorCushion', 21.5, 12.6, 0.8, 0.8),
    F('monstera', 21.7, 5.2, 0.8, 0.8), F('plant', 1.6, 6.2, 0.8, 0.8), F('plantStand', 11, 13.8, 1.2, 0.6), F('catBed', 6.4, 13.8, 0.9, 0.7),
  ],
  lounge: [
    F('belt', 6, 6, 12, 2.8),
    F('studyPod', 2, 2.6, 1.8, 1.1), F('studyPod', 2, 12.8, 1.8, 1.1), F('studyPod', 19.4, 12.8, 1.8, 1.1),
    F('vending', 18.6, 1.5, 1.2, 0.7), F('whiteboard', 7, 12.6, 1.6, 0.4), F('whiteboard', 14.6, 12.6, 1.6, 0.4),
    F('beanbag', 19.4, 4.4, 0.9, 0.8), F('beanbag', 20.6, 5.2, 0.9, 0.8),
    F('monstera', 9.4, 13.8, 0.8, 0.8), F('plantStand', 14, 13.8, 1.2, 0.6), F('cactus', 1.6, 6, 0.6, 0.6), F('planterBox', 4, 1.6, 2, 0.6), F('planterBox', 14.4, 1.6, 2, 0.6),
  ],
  gym: [
    F('crashMat', 1.5, 1.5, 3.6, 1.8, true), F('crashMat', 5.3, 1.5, 3.6, 1.8, true), F('crashMat', 9.1, 1.5, 3.6, 1.8, true),
    F('crashMat', 12.9, 1.5, 3.6, 1.8, true), F('crashMat', 16.7, 1.5, 3.6, 1.8, true), F('rugRound', 15.7, 12.1, 2, 1.2, true),
    F('gymBench', 3, 6.6, 2.4, 0.7), F('gymBench', 9, 6.6, 2.4, 0.7), F('gymBench', 15, 6.6, 2.4, 0.7),
    F('boulder', 5.6, 9.6, 2, 1.2), F('holdBin', 12.6, 6.6, 0.9, 0.7), F('shoeRack', 1.6, 8.6, 1.4, 0.5), F('waterCooler', 21.8, 6.6, 0.7, 0.6),
    F('sofa', 13.8, 10.6, 2, 0.9), F('sofa', 17.4, 10.6, 2, 0.9), F('coffeeTable', 15.6, 12.7, 1.4, 0.7), F('floorLamp', 16.4, 10.8, 0.6, 0.6),
    F('monstera', 12.6, 10.8, 0.8, 0.8), F('plant', 20.2, 10.8, 0.8, 0.8), F('fiddleFig', 4.4, 13.6, 1, 0.9), F('planterBox', 8.6, 13.9, 2, 0.6),
  ],
};
const room = (zone: ZoneId): Zone => ({ w: W, h: H, walk: WALK, solids: FIXTURES[zone].filter((f) => !f.flat), exits: [] });

export const ZONES: Record<ZoneId, Zone> = {
  // Main street (layout: townMap.ts). Only the café's door leads in; the other rooms are reached through the café.
  street: {
    w: STREET_W, h: STREET_H,
    walk: { x: 0.4, y: 0.4, w: STREET_W - 0.8, h: STREET_H - 0.8 },
    solids: STREET_SOLIDS,
    exits: [{ r: doorRect(CAFE_DOOR_X), to: 'cafe', spawn: { x: 12, y: 13.9 }, dir: 3 }],
  },
  cafe: room('cafe'),
  library: room('library'),
  boardgame: room('boardgame'),
  lounge: room('lounge'),
  gym: room('gym'),
};
/** The front door in the middle of a room's bottom wall, out to the pavement. */
const FRONT_DOOR: Rect = { x: 11, y: 14.65, w: 2, h: 0.6 };
ZONES.cafe.exits.push({ r: FRONT_DOOR, to: 'street', spawn: { x: CAFE_DOOR_X, y: FRONT_Y + 0.9 }, dir: 0 });
/** Rooms with their own street door besides the café's: once unlocked, walk straight in from the pavement. */
export const STREET_ENTRANCES: Themed[] = ['gym', 'lounge'];
for (const z of STREET_ENTRANCES) {
  const x = DOORS.find((d) => d.zone === z)!.x;
  ZONES[z].exits.push({ r: FRONT_DOOR, to: 'street', spawn: { x, y: FRONT_Y + 0.9 }, dir: 0 });
  ZONES.street.exits.push({ r: doorRect(x), to: z, spawn: { x: 12, y: 13.9 }, dir: 3 });
}

// Every way between floors is a pair of exits: a stairwell (same x up and down) or a side door (the themed room's
// door is in its wall facing the café, at the same height as the café's).
for (const [id, z] of Object.entries(THEMED) as [Themed, (typeof THEMED)[Themed]][]) {
  const st = STAIRS[id], from = below(id);
  if (st) {
    const r = stairwell(st.x);
    ZONES[from].exits.push({ r, to: id, spawn: { x: st.x, y: 2.7 }, dir: 0 });
    ZONES[id].exits.push({ r, to: from, spawn: { x: st.x, y: 2.7 }, dir: 0 });
    continue;
  }
  const left = z.door.x < W / 2, y = z.door.y - DOOR_H / 2;
  const near = { x: 0.7, y, w: 0.8, h: DOOR_H }, far = { x: W - 1.5, y, w: 0.8, h: DOOR_H };
  ZONES[from].exits.push({ r: left ? near : far, to: id, spawn: { x: left ? W - 2.3 : 2.3, y: z.door.y }, dir: left ? 1 : 2 });
  ZONES[id].exits.push({ r: left ? far : near, to: from, spawn: { x: left ? 2.3 : W - 2.3, y: z.door.y }, dir: left ? 2 : 1 });
}

export const R = 0.3; // character collision radius

export const inRect = (r: Rect, x: number, y: number, pad = 0) =>
  x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad;

export function blocked(zone: Zone, solids: Rect[], x: number, y: number) {
  const w = zone.walk;
  if (x < w.x || x > w.x + w.w || y < w.y || y > w.y + w.h) return true;
  return solids.some((s) => inRect(s, x, y, R));
}

// Axis-separated so players slide along walls instead of sticking.
export function move(zone: Zone, solids: Rect[], x: number, y: number, dx: number, dy: number) {
  if (!blocked(zone, solids, x + dx, y)) x += dx;
  if (!blocked(zone, solids, x, y + dy)) y += dy;
  return { x, y };
}

/** Distance from a point to the nearest edge of a rect (0 inside). */
export function distToRect(r: Rect, x: number, y: number) {
  const dx = Math.max(r.x - x, 0, x - (r.x + r.w));
  const dy = Math.max(r.y - y, 0, y - (r.y + r.h));
  return Math.hypot(dx, dy);
}

export type Pt = { x: number; y: number };
const G = 0.5; // path grid, in tiles
/** Shortest walk round the room's built-in furniture on a half-tile grid; cached, since rooms and spots never move.
 *  shortcut: ignores player-placed furniture in themed rooms, add it to the grid if people start clipping through it. */
const routes = new Map<string, Pt[]>();
export function walkPath(zone: ZoneId, a: Pt, b: Pt): Pt[] {
  const key = `${zone}:${a.x},${a.y}:${b.x},${b.y}`;
  const hit = routes.get(key);
  if (hit) return hit;
  const z = ZONES[zone], w = z.walk, cols = Math.floor(w.w / G), rows = Math.floor(w.h / G);
  const at = (i: number): Pt => ({ x: w.x + ((i % cols) + 0.5) * G, y: w.y + (Math.floor(i / cols) + 0.5) * G });
  const free = Array.from({ length: cols * rows }, (_, i) => !z.solids.some((r) => inRect(r, at(i).x, at(i).y, 0.2)));
  const near = (q: Pt) => { let best = 0, bd = Infinity; free.forEach((f, i) => { const d = Math.hypot(at(i).x - q.x, at(i).y - q.y); if (f && d < bd) { bd = d; best = i; } }); return best; };
  const from = near(a), to = near(b), prev = new Int32Array(cols * rows).fill(-1), queue = [from];
  prev[from] = from;
  for (let q = 0; q < queue.length && prev[to] < 0; q++) {
    const i = queue[q], cx = i % cols, cy = Math.floor(i / cols);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy, n = ny * cols + nx;
      if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && free[n] && prev[n] < 0) { prev[n] = i; queue.push(n); }
    }
  }
  const cells: Pt[] = [];
  if (prev[to] >= 0) for (let i = to; ; i = prev[i]) { cells.unshift(at(i)); if (i === from) break; }
  // keep only the corners
  const pts = [a, ...cells.filter((c, i) => i === 0 || i === cells.length - 1 || (cells[i - 1].x === c.x) !== (c.x === cells[i + 1].x)), b];
  routes.set(key, pts);
  return pts;
}
export const pathLen = (p: Pt[]) => p.slice(1).reduce((n, q, i) => n + Math.hypot(q.x - p[i].x, q.y - p[i].y), 0);

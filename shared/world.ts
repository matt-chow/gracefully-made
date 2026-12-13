// Zone layouts in tile units. Shared so client collision and server range checks agree.
import type { Dir, ZoneId } from './state.ts';
import { CAFE_OUT, doorOut, doorRect, DOORS, STREET_H, STREET_SOLIDS, STREET_W } from './townMap.ts';

export interface Rect { x: number; y: number; w: number; h: number }
export interface Exit { r: Rect; to: ZoneId; spawn: { x: number; y: number }; dir: Dir }
export interface Zone { w: number; h: number; walk: Rect; solids: Rect[]; exits: Exit[] }

export type Themed = 'library' | 'boardgame' | 'lounge' | 'gym' | 'florist';

/** Unlockable rooms, bought at their street door. Rooms don't connect indoors: every building is entered from the street. */
export const THEMED: Record<Themed, { name: string; price: number; attr: number }> = {
  library: { name: 'Dark Academia Library', price: 400, attr: 8 },
  florist: { name: 'Florist', price: 550, attr: 9 },
  boardgame: { name: 'Boardgame Café', price: 700, attr: 10 },
  lounge: { name: 'Overnight Study Lounge', price: 1200, attr: 12 },
  gym: { name: 'Rock Climbing Gym', price: 1800, attr: 15 },
};

/** Every indoor room is the same size, so floors line up. */
export const W = 24, H = 16;
const WALK: Rect = { x: 1.3, y: 1.4, w: 21.4, h: 13.4 };
/** The café's raised corner nook: a step-up platform with built-in sofas and coffee tables. */
export const NOOK: Rect = { x: 16.9, y: 10.4, w: 5.8, h: 4.4 };
/** v3 café: four window booths along the front sill, each a bench either side of a table (seats in cafe.ts). */
export const BOOTHS = [0, 1, 2, 3].map((i) => 5.3 + i * 2.85);

/** Built-in furniture of each room; `k` names the sprite. Flat ones (rugs, mats) don't block. Drawn and collided from here. */
export interface Fixture extends Rect { k: string; flat?: boolean }
const F = (k: string, x: number, y: number, w: number, h: number, flat = false): Fixture => ({ k, x, y, w, h, flat });
export const FIXTURES: Record<ZoneId, Fixture[]> = {
  street: [],
  // nook sofas first, then their coffee tables: cafe.ts pairs them by index for seats
  cafe: [
    F('sofa', 17.2, 11, 2, 0.9), F('sofa', 20.4, 11, 2, 0.9), F('coffeeTable', 17.5, 13, 1.4, 0.7), F('coffeeTable', 20.7, 13, 1.4, 0.7),
    F('floorLamp', 19.5, 11.1, 0.6, 0.6), F('monstera', 21.9, 13.9, 0.8, 0.8), F('fiddleFig', 21.6, 3.8, 1, 0.9), F('plantStand', 18.2, 4.6, 1.2, 0.6),
    ...BOOTHS.flatMap((x) => [F('boothL', x, 12.8, 0.6, 1.9), F('boothTable', x + 0.8, 13.15, 0.9, 1.2), F('boothR', x + 1.9, 12.8, 0.6, 1.9)]),
    F('planter', 4.3, 6.9, 0.5, 4), F('retailShelf', 1.3, 6, 0.55, 3), F('coatRack', 1.4, 13.7, 0.6, 0.6),
  ],
  // v3 (docs/v3/concepts/library.png): 26×18 inside. Stacks and a gallery along the back, fireside lounge, study hall,
  // the archive behind its arch, three reading alcoves, the circulation desk by the door and a story corner.
  library: [
    F('libraryRug', 10.7, 8.4, 6, 2.4, true), F('rugRound', 12.4, 3.2, 2, 1.2, true),
    ...[1.6, 4.6, 7.6, 14, 17].map((x) => F('wallShelf', x, 1.05, 3, 0.6)), F('spiralStair', 10.7, 1.8, 0.8, 0.8),
    F('wallShelf/r', 1.05, 1.8, 0.6, 3), F('wallShelf/r', 1.05, 7, 0.6, 3),
    ...[4, 6.4, 8.8].map((y) => F('stack', 2.6, y, 5.6, 0.8)),
    F('fireplace', 11.9, 1.1, 2, 0.7), F('armchair', 11.6, 2.8, 0.9, 0.8), F('armchair', 14.5, 2.8, 0.9, 0.8), F('coffeeTable', 12.7, 3.7, 1.4, 0.7), F('chesterfield', 12, 5.1, 2.8, 0.9),
    ...[9.6, 13.8].map((x) => F('studyTable', x, 9.1, 3.8, 1.2)),
    F('partition/r', 20.2, 1, 0.25, 5.8), F('partition', 20.2, 6.6, 2.4, 0.25), F('partition', 24.4, 6.6, 2.6, 0.25),
    F('mapCabinet', 20.6, 1.2, 1.6, 0.6), F('mapCabinet', 24.6, 1.2, 1.6, 0.6), F('docTable', 21, 3.4, 2.8, 1.2), F('planChest', 25.4, 2.8, 1.2, 2.4),
    ...[8, 11.2, 14.4, 17.6].map((y) => F('alcoveWall', 24.4, y, 2.6, 0.3)),
    ...[8, 11.2, 14.4].flatMap((y) => [F('armchair', 25.6, y + 0.8, 0.9, 0.8), F('lamp', 25, y + 1.9, 0.4, 0.4)]),
    F('circDesk', 19.4, 13.6, 3.8, 1), F('circDesk/r', 19.4, 14.6, 1, 2), F('bookDrop', 15.2, 14.4, 0.9, 0.7), F('bookCart', 15.2, 16.4, 1.2, 0.6),
    F('lowShelf/r', 1.05, 13.2, 0.6, 5.2), F('readingTent', 2.6, 13.6, 1.6, 1.4), F('beanbag', 4.8, 14.2, 0.9, 0.8), F('beanbag', 2.6, 16.4, 0.9, 0.8), F('beanbag', 5.2, 16.2, 0.9, 0.8),
    F('cardCatalog', 8.6, 13.4, 1.2, 0.6), F('globe', 11.2, 13.6, 0.7, 0.6), F('mapTable', 9.2, 15.6, 2.6, 1.4),
    F('plant', 18.8, 6.4, 0.8, 0.8), F('plant', 23.2, 17.7, 0.8, 0.8), F('plant', 8.2, 17.7, 0.8, 0.8), F('plant', 13.2, 17.7, 0.8, 0.8), F('plant', 18.6, 11.4, 0.7, 0.7),
  ],
  // v3 (docs/v3/concepts/gamenight.png): 16×10 inside. Booths down the west wall, the game-box wall and the arcade along
  // the back, two communal tables, the rental and snack counter by the door, and a beanbag pit.
  boardgame: [
    F('rugGame', 5.2, 3.6, 5.2, 2.8, true), F('rugGame', 5.2, 7, 5.2, 2.8, true), F('rugPit', 12.2, 8.6, 4.4, 2.2, true),
    F('gameWall', 4.6, 1.05, 5.6, 0.6), ...[12.7, 14, 15.3].map((x) => F('arcade', x, 1.4, 0.9, 0.7)),
    ...[1.4, 4.4, 7.4].flatMap((y) => [F('gameBench', 1.4, y, 2.8, 0.6), F('boothTableLong', 1.6, y + 0.8, 2.4, 1.1), F('gameBench', 1.4, y + 2.1, 2.8, 0.6)]),
    ...[4.3, 7.3].map((y) => F('boothDivider', 1.1, y, 3.3, 0.15)),
    F('longTable', 5.6, 4.4, 4.4, 1.2), F('longTable', 5.6, 7.8, 4.4, 1.2),
    F('rentalCounter', 12, 6.8, 4.6, 0.9), F('drinkFridge', 16.1, 4.6, 0.8, 0.9),
    F('beanbag', 12.6, 9, 0.9, 0.8), F('beanbag', 14, 9.6, 0.9, 0.8), F('beanbag', 15.4, 9, 0.9, 0.8),
    F('plant', 10.4, 1.5, 0.7, 0.7), F('plant', 16.2, 3.2, 0.6, 0.6),
  ],
  // v3 (docs/v3/concepts/lounge.png): 16×10 inside. Four study pods on the back wall with the snack conveyor in front
  // (zones.ts runs orders along it; it must stay first), a kitchenette, the shared desk, a nap corner and the front desk.
  lounge: [
    F('belt', 1.8, 4, 14.8, 0.5), F('rugNap', 12.6, 7.6, 4, 3, true),
    ...[1.8, 5.4, 9.8, 13.4].flatMap((x) => [F('podDesk', x + 0.2, 1.3, 2.8, 0.8), F('podWall/r', x, 1.2, 0.15, 2.4), F('podWall/r', x + 3.05, 1.2, 0.15, 2.4)]),
    F('kitchenette/r', 1.05, 5, 0.8, 3), F('sharedDesk', 5.6, 6, 6.4, 1.2),
    F('lowSofa', 13, 9.8, 2.4, 0.9), F('beanbag', 13.4, 8, 0.9, 0.8), F('beanbag', 15.4, 8.2, 0.9, 0.8), F('floorLamp', 15.9, 9.9, 0.6, 0.6),
    F('frontDesk', 2.6, 8.4, 2.6, 0.9), F('plant', 5.3, 4.7, 0.6, 0.6), F('plant', 11.6, 9.8, 0.8, 0.8), F('plant', 1.4, 9.6, 0.7, 0.7),
  ],
  // v3 (docs/v3/concepts/florist.png): 14×10 inside, new in v3. A greenhouse of grow beds behind a glass partition,
  // bucket tiers three deep, a display table, the bouquet bench, pot shelves and the register by the door.
  florist: [
    F('growBed', 1.6, 1.5, 5.4, 1.3), F('growBed', 8.6, 1.5, 5.6, 1.3), F('pottingBench', 1.6, 3.2, 5.4, 0.8),
    F('glassWall', 1, 4.4, 5.8, 0.15), F('glassWall', 8.6, 4.4, 6.4, 0.15),
    F('bucketTiers/r', 1.1, 5, 1.8, 5.4), F('displayTable', 5.4, 6.2, 2.2, 2.2), F('bouquetBench', 9.4, 5, 4, 0.9),
    F('floristCounter', 10.6, 8.4, 3, 0.9), F('potShelf/r', 13.9, 6.4, 1, 1.8),
    F('plant', 13.8, 9.8, 0.8, 0.8), F('plant', 3.4, 10, 0.6, 0.6), F('plant', 4.2, 10, 0.6, 0.6),
  ],
  // v3 (docs/v3/concepts/gym.png): 26×18 inside under 150 px walls. Lead and belay routes up the back wall, a freestanding
  // bouldering block ringed by mats, lockers, the route-setting table, a training corner, a viewing lounge, reception by the door.
  gym: [
    F('belayFloor', 1.4, 1.3, 17.6, 1.8, true), F('belayFloor', 1.3, 3.1, 1.8, 10, true), F('crashMat', 7.2, 5.2, 11, 7.8, true),
    F('trainMat', 1.4, 13.6, 4.6, 5, true), F('loungeRug', 8, 15, 10, 3.6, true),
    F('slabWing', 8.4, 7.6, 1.6, 3.2), F('boulderBlock', 10, 6.6, 6.5, 4.9),
    F('lockers', 19.8, 1.1, 6.8, 0.8), F('chalkStation', 20, 3.2, 1.2, 0.7), F('routeTable', 20, 6.4, 2.6, 1.2),
    F('reception', 22.6, 13.4, 4, 1), F('receptionSide', 22.6, 14.4, 1, 2.4),
    F('gymBench', 2.6, 14.4, 2.4, 0.7), F('pullBench', 2.6, 16.6, 2.6, 0.6),
    F('glassRail', 8, 14.6, 10, 0.15), F('sofa', 8.6, 15.8, 2, 0.9), F('sofa', 12, 15.8, 2, 0.9), F('sofa', 15.2, 15.8, 2, 0.9),
    F('coffeeTable', 10.6, 17.4, 1.4, 0.7), F('juiceCart', 17.4, 17.6, 0.8, 0.6),
    F('plant', 6.6, 17.6, 0.9, 0.9), F('plant', 18.6, 14.2, 0.8, 0.8), F('plant', 25.6, 9.4, 0.9, 0.9),
  ],
  // 2nd floor: where staff put their feet up between shifts (zones.ts seats off-duty staff on the two sofas)
  staff: [
    F('libraryRug', 9, 8.6, 6, 2.4, true), F('rugRound', 17.2, 4.6, 2, 1.2, true),
    F('sofa', 9, 7.2, 2, 0.9), F('sofa', 13, 7.2, 2, 0.9), F('coffeeTable', 11.3, 9.4, 1.4, 0.7),
    F('armchair', 7.2, 9, 0.9, 0.8), F('armchair', 16, 9, 0.9, 0.8), F('floorLamp', 15.6, 7.4, 0.6, 0.6),
    F('table', 17.6, 4.8, 1.2, 0.8), F('fireplace', 11, 1.4, 2, 0.7), F('vending', 6.4, 1.5, 1.2, 0.7), F('waterCooler', 8, 1.6, 0.7, 0.6),
    F('piano', 1.8, 11.6, 1.8, 0.9), F('catBed', 4.4, 13.6, 0.9, 0.7), F('beanbag', 19.8, 12.6, 0.9, 0.8), F('beanbag', 21, 13.4, 0.9, 0.8),
    F('monstera', 21.8, 7.6, 0.8, 0.8), F('plant', 1.6, 6.4, 0.8, 0.8), F('fiddleFig', 13.6, 13.6, 1, 0.9),
  ],
  // 3rd floor: the stock room, kept snug with a rug, a lamp and a reading chair among the crates
  storage: [
    F('rugRunner', 9.4, 8.2, 5.2, 1.2, true),
    // boxes stacked two deep along the back wall (no pantry-shelf sprite; bookcases read as a library)
    ...[6.2, 6.9, 7.6, 8.3, 13.4, 14.1, 14.8, 16.2, 16.9, 17.6].flatMap((x) => [F('crate', x, 1.4, 0.7, 0.7), F('crate', x, 2.1, 0.7, 0.7)]),
    ...[[2.4, 5.2], [3.2, 5.2], [2.4, 6], [10.4, 11.6], [11.2, 11.6], [18.6, 6.4], [19.4, 6.4], [20.2, 6.4], [18.6, 7.2], [19.4, 7.2],
      [5.8, 10.6], [6.6, 10.6], [5.8, 11.4], [17.4, 11.8], [18.2, 11.8], [21.6, 3.6]].map(([x, y]) => F('crate', x, y, 0.7, 0.7)),
    F('armchair', 12.6, 6.4, 0.9, 0.8), F('floorLamp', 13.8, 6.5, 0.6, 0.6), F('catBed', 11.2, 6.6, 0.9, 0.7),
    F('plantStand', 2, 13.8, 1.2, 0.6), F('monstera', 21.8, 13.8, 0.8, 0.8), F('plant', 21.6, 10.2, 0.8, 0.8),
  ],
};
/** An indoor room, `w` × `h` tiles including its one-tile walls. */
const room = (zone: ZoneId, w = W, h = H): Zone => ({ w, h, walk: { ...WALK, w: w - 2.6, h: h - 2.6 }, solids: FIXTURES[zone].filter((f) => !f.flat), exits: [] });

export const ZONES: Record<ZoneId, Zone> = {
  // Main street (layout: townMap.ts).
  street: {
    w: STREET_W, h: STREET_H,
    walk: { x: 0.4, y: 0.4, w: STREET_W - 0.8, h: STREET_H - 0.8 },
    solids: STREET_SOLIDS,
    // every street door (the café has two) leads in through that room's front door
    exits: DOORS.map((d) => ({ r: doorRect(d), to: d.zone, spawn: { x: 12, y: 13.9 }, dir: 3 as const })),
  },
  cafe: room('cafe'),
  library: room('library', 28, 20),
  boardgame: room('boardgame', 18, 12),
  lounge: room('lounge', 18, 12),
  gym: room('gym', 28, 20),
  florist: room('florist', 16, 12),
  staff: room('staff'),
  storage: room('storage'),
};
/** A room's front door in its bottom wall, out to the pavement: in the middle unless its layout puts it elsewhere. */
const FRONT_X: Partial<Record<ZoneId, number>> = { library: 16.6, boardgame: 8.4, lounge: 4.4, gym: 20.4, florist: 8.2 };
export const frontDoor = (zone: ZoneId): Rect => ({ x: FRONT_X[zone] ?? ZONES[zone].w / 2 - 1, y: ZONES[zone].h - 1.35, w: 2, h: 0.6 });
/** The café's front door opens straight onto the queue lane, at the west end of the front wall. */
export const CAFE_FRONT: Rect = { x: 2.6, y: 14.65, w: 1.8, h: 0.6 };
ZONES.street.exits.find((e) => e.to === 'cafe')!.spawn = { x: CAFE_FRONT.x + CAFE_FRONT.w / 2, y: 13.9 };
ZONES.cafe.exits.push({ r: CAFE_FRONT, to: 'street', spawn: { x: CAFE_OUT.x, y: CAFE_OUT.y }, dir: CAFE_OUT.dir });
/** Rooms with their own street door besides the café's: once unlocked, walk straight in from the pavement. */
export const STREET_ENTRANCES: Themed[] = ['gym', 'lounge', 'library', 'boardgame', 'florist'];
for (const z of STREET_ENTRANCES) {
  const { x, y, dir } = doorOut(DOORS.find((d) => d.zone === z)!);
  const r = frontDoor(z);
  ZONES[z].exits.push({ r, to: 'street', spawn: { x, y }, dir });
  ZONES.street.exits.find((e) => e.to === z)!.spawn = { x: r.x + r.w / 2, y: r.y - 0.75 };
}

/** The café's side door, halfway up its east wall: the street's east café door leads in here, not through the front. */
export const SIDE_DOOR: Rect = { x: 22.2, y: 7.6, w: 0.6, h: 1.6 }; // below the starter plant at y 6.2–7
const SIDE = DOORS.findIndex((d) => d.zone === 'cafe' && d.face === 'e');
ZONES.cafe.exits.push({ r: SIDE_DOOR, to: 'street', spawn: doorOut(DOORS[SIDE]), dir: 2 });
Object.assign(ZONES.street.exits[SIDE], { spawn: { x: 21.6, y: SIDE_DOOR.y + SIDE_DOOR.h / 2 }, dir: 1 });

/** Upstairs, floor by floor: café → staff room (2nd) → storage (3rd). A stairwell is a strip against the back wall,
 *  at the same x on both floors it joins. */
export const STAIRS: { from: ZoneId; to: ZoneId; x: number }[] = [{ from: 'cafe', to: 'staff', x: 20.2 }, { from: 'staff', to: 'storage', x: 3.4 }];
for (const { from, to, x } of STAIRS) {
  const r: Rect = { x: x - 1.1, y: 1.3, w: 2.2, h: 0.5 }, spawn = { x, y: 2.7 };
  ZONES[from].exits.push({ r, to, spawn, dir: 0 });
  ZONES[to].exits.push({ r, to: from, spawn, dir: 0 });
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
// Whatever you already overlap (the sofa you sat on, furniture placed on top of you) never traps you: you can always step off it.
export function move(zone: Zone, solids: Rect[], x: number, y: number, dx: number, dy: number) {
  solids = solids.filter((s) => !inRect(s, x, y, R));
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
/** Shortest walk round the room's built-in furniture on a half-tile grid; cached by grid cell (rooms never move), so any start point is cheap.
 *  shortcut: ignores player-placed furniture in themed rooms, add it to the grid if people start clipping through it. */
const routes = new Map<string, Pt[]>(), grids = new Map<ZoneId, boolean[]>();
export function walkPath(zone: ZoneId, a: Pt, b: Pt): Pt[] {
  const z = ZONES[zone], w = z.walk, cols = Math.floor(w.w / G), rows = Math.floor(w.h / G);
  const at = (i: number): Pt => ({ x: w.x + ((i % cols) + 0.5) * G, y: w.y + (Math.floor(i / cols) + 0.5) * G });
  if (!grids.has(zone)) grids.set(zone, Array.from({ length: cols * rows }, (_, i) => !z.solids.some((r) => inRect(r, at(i).x, at(i).y, 0.2))));
  const free = grids.get(zone)!;
  const near = (q: Pt) => { let best = 0, bd = Infinity; free.forEach((f, i) => { const d = Math.hypot(at(i).x - q.x, at(i).y - q.y); if (f && d < bd) { bd = d; best = i; } }); return best; };
  const from = near(a), to = near(b), key = `${zone}:${from}:${to}`;
  const hit = routes.get(key);
  if (hit) return [a, ...hit, b];
  const prev = new Int32Array(cols * rows).fill(-1), queue = [from];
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
  const mid = cells.filter((c, i) => i === 0 || i === cells.length - 1 || (cells[i - 1].x === c.x) !== (c.x === cells[i + 1].x));
  routes.set(key, mid);
  return [a, ...mid, b];
}
export const pathLen = (p: Pt[]) => p.slice(1).reduce((n, q, i) => n + Math.hypot(q.x - p[i].x, q.y - p[i].y), 0);

/** Where, in `from`'s tile coordinates, to point someone looking for a teammate standing at (x, y) in `to`:
 *  at them when they share a room, otherwise at the first door or stairwell on the way there. */
export function towards(from: ZoneId, to: ZoneId, x: number, y: number): { x: number; y: number } {
  if (from === to) return { x, y };
  const first = new Map<ZoneId, Exit>(), queue: ZoneId[] = [from]; // breadth-first over the exits: rooms are few
  for (let i = 0; i < queue.length && !first.has(to); i++)
    for (const e of ZONES[queue[i]].exits) if (e.to !== from && !first.has(e.to)) { first.set(e.to, first.get(queue[i]) ?? e); queue.push(e.to); }
  const r = first.get(to)?.r ?? frontDoor(from);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

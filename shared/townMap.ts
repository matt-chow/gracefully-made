// The outdoor block (zone id 'street'), v2.1: a compact neighbourhood seen in 2:1 isometric. Pure data, shared so client
// collision, server spawns and stray-mug spots agree. Everything here is in LOGICAL TILES on a square grid; only the
// client renderer (src/town/iso.ts) projects it. +x runs to the screen's lower right, +y to its lower left, so the
// south (+y) and east (+x) faces of buildings are the ones you see.
//
//   Church St (north, E–W)   y 4–9       Maple Ave (west, N–S)  x 6–11
//   Front St  (main, E–W)    y 36–41     Mill Lane (east, N–S)  x 49–54
// Inside the ring: Game Night, Gracefully Made (corner café + wraparound patio), the library, the study lounge and the
// florist round a pedestrian plaza with a fountain; lantern alley and a courtyard cut through. East of Mill Lane: the
// climbing gym. South of Front St: a parking lot and a pocket garden. Background buildings line the far (north/west) edges.
import type { NodeId } from '../campus/types.ts';
import type { Dir, ZoneId } from './state.ts';

export const T = 32;
export type Pt = { x: number; y: number };
type Rect = { x: number; y: number; w: number; h: number };

export const STREET_W = 68, STREET_H = 56;

/** Ground legend: r road · s sidewalk · p plaza pavers · t patio pavers · a cobble (alley/courtyard) · g grass ·
 *  f garden bed · k parking asphalt · w fountain water · B building or background block (solid). */
const grid: string[][] = Array.from({ length: STREET_H }, () => Array(STREET_W).fill('g'));
const paint = (c: string, x: number, y: number, w: number, h: number) => {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (grid[j]?.[i] !== undefined) grid[j][i] = c;
};
// background blocks along the far edges; the streets run through them off the map
paint('B', 0, 0, 3, STREET_H); paint('B', 0, 0, STREET_W, 1);
// sidewalks first, then the carriageways over them
paint('s', 0, 1, STREET_W, 12); paint('s', 3, 0, 12, STREET_H); paint('s', 0, 33, STREET_W, 12); paint('s', 46, 0, 12, STREET_H);
export const ROADS: Rect[] = [{ x: 0, y: 4, w: STREET_W, h: 6 }, { x: 6, y: 0, w: 6, h: STREET_H }, { x: 0, y: 36, w: STREET_W, h: 6 }, { x: 49, y: 0, w: 6, h: STREET_H }];
for (const r of ROADS) paint('r', r.x, r.y, r.w, r.h);
// the inner block
paint('p', 15, 13, 31, 20);
paint('a', 15, 20, 10, 2); // lantern alley, Maple → plaza
paint('t', 15, 29, 10, 4); paint('t', 22, 22, 3, 7); // the café's wraparound patio: street side and plaza side
paint('a', 22, 13, 3, 7); paint('f', 22, 14, 1, 4); // courtyard between Game Night and the library
paint('a', 37, 13, 2, 6); // passage to Church St
paint('w', 31, 24, 4, 4); // fountain basin
paint('f', 26, 23, 1, 6); paint('f', 39, 23, 1, 6); // beds flanking the fountain
// east of Mill Lane: the gym's forecourt and a strip of green
paint('s', 58, 30, 10, 3);
// south of Front St: parking lot with its driveway, pocket garden with a path
paint('k', 15, 46, 16, 8); paint('k', 17, 45, 3, 1);
paint('s', 33, 45, 13, 1); paint('s', 38, 45, 2, 9); paint('f', 34, 47, 3, 2); paint('f', 41, 47, 4, 2); paint('f', 34, 51, 3, 2);

export type Roof = 'gable-x' | 'gable-y' | 'hip' | 'mansard' | 'flat' | 'sawtooth';
/** A building: footprint in tiles, wall height in px, the room behind its door (if any). */
export interface Building {
  id: string; name: string; x: number; y: number; w: number; d: number; h: number; roof: Roof;
  wall: string; trim: string; roofC: string; zone?: Exclude<ZoneId, 'street'>;
}
export const BUILDINGS: Building[] = [
  { id: 'gamenight', name: 'Game Night', x: 15, y: 13, w: 7, d: 7, h: 72, roof: 'gable-x', wall: '#5f9c8f', trim: '#e2b84a', roofC: '#7a3b3b', zone: 'boardgame' },
  { id: 'cafe', name: 'Gracefully Made', x: 15, y: 22, w: 7, d: 7, h: 92, roof: 'mansard', wall: '#a8503b', trim: '#2f5d46', roofC: '#4b5468', zone: 'cafe' },
  { id: 'library', name: 'Library', x: 25, y: 13, w: 12, d: 6, h: 104, roof: 'hip', wall: '#d2b98c', trim: '#7d3a3a', roofC: '#4b5468', zone: 'library' },
  { id: 'lounge', name: 'Study Lounge', x: 39, y: 13, w: 7, d: 6, h: 88, roof: 'flat', wall: '#8aa3b5', trim: '#e9f1f5', roofC: '#59666f', zone: 'lounge' },
  { id: 'florist', name: 'Florist', x: 40, y: 25, w: 6, d: 6, h: 64, roof: 'gable-y', wall: '#e9dcc4', trim: '#6c8e4e', roofC: '#8a4f3c', zone: 'florist' },
  { id: 'gym', name: 'Climbing Gym', x: 58, y: 14, w: 9, d: 16, h: 100, roof: 'sawtooth', wall: '#8c8f93', trim: '#f2c230', roofC: '#5d6670', zone: 'gym' },
];
for (const b of BUILDINGS) paint('B', b.x, b.y, b.w, b.d);
export const STREET_GRID = grid.map((r) => r.join(''));

/** Doors you can walk up to: a point on a building's south (`s`) or east (`e`) face, in tiles. */
export interface Door { zone: Exclude<ZoneId, 'street'>; x: number; y: number; face: 's' | 'e' }
export const DOORS: Door[] = [
  { zone: 'boardgame', x: 18.5, y: 20, face: 's' }, { zone: 'cafe', x: 18.5, y: 29, face: 's' }, { zone: 'cafe', x: 22, y: 25.5, face: 'e' },
  { zone: 'library', x: 31, y: 19, face: 's' }, { zone: 'lounge', x: 42.5, y: 19, face: 's' }, { zone: 'gym', x: 61.5, y: 30, face: 's' }, { zone: 'florist', x: 43, y: 31, face: 's' },
];
export const doorRect = (d: Door): Rect => d.face === 's' ? { x: d.x - 0.8, y: d.y, w: 1.6, h: 0.6 } : { x: d.x, y: d.y - 0.8, w: 0.6, h: 1.6 };
/** Where you come out of a door, and which way you face. */
export const doorOut = (d: Door): Pt & { dir: Dir } => d.face === 's' ? { x: d.x, y: d.y + 0.9, dir: 0 } : { x: d.x + 0.9, y: d.y, dir: 2 };
/** Which diagonal a street sprite faces when moving by (dx, dy) tiles: 0 +y (SW), 1 −x (NW), 2 +x (SE), 3 −y (NE).
 *  Straight screen moves sit between two diagonals: keep `prev` if it's one of them, else prefer facing the camera. */
export function isoFacing(dx: number, dy: number, prev: Dir = 0): Dir {
  const xd: Dir = dx < 0 ? 1 : 2, yd: Dir = dy < 0 ? 3 : 0;
  if (Math.abs(dx) > Math.abs(dy) * 1.25) return xd;
  if (Math.abs(dy) > Math.abs(dx) * 1.25) return yd;
  if (prev === xd || prev === yd) return prev;
  return yd === 0 ? 0 : xd === 2 ? 2 : 3;
}
/** The café's main (street) door: where people spawn. */
export const CAFE_DOOR = DOORS[1];
export const CAFE_OUT = doorOut(CAFE_DOOR);

// ───────── props: furniture of the block, in tiles. `w × d` is the collision footprint centred on (x, y) ─────────
export interface Prop { k: string; x: number; y: number; w?: number; d?: number; flip?: boolean; zone?: ZoneId }
/** Footprints by kind; kinds not listed are walk-through (decals, overhead lanterns). */
export const FOOT: Record<string, [number, number]> = {
  tree: [0.7, 0.7], lamp: [0.3, 0.3], bench: [1.8, 0.5], benchY: [0.5, 1.8], table: [0.8, 0.8], umbrella: [0.9, 0.9],
  planter: [1.8, 0.6], planterY: [0.6, 1.8], hedge: [3, 0.7], hedgeY: [0.7, 3], bin: [0.5, 0.5], hydrant: [0.4, 0.4], chess: [1, 1],
  bikeRack: [1.8, 0.4], buckets: [1.8, 0.6], sign: [0.5, 0.3], spout: [0, 0], postBox: [0.5, 0.5], shelter: [3, 1.1],
  carX: [2.6, 1.3], carY: [1.3, 2.6], crashPad: [1.8, 1], kiosk: [0.8, 0.8], dumpster: [1.6, 0.8], crates: [0.8, 0.8], statue: [1, 1],
  bollard: [0.3, 0.3], flowerPot: [0.4, 0.4], topiary: [0.6, 0.6], planterCube: [0.7, 0.7], noticeBoard: [1.3, 0.4], flowerCart: [1.4, 0.7],
  bookReturn: [0.6, 0.5], streetSign: [0.2, 0.2], padStack: [1, 0.6], bicycle: [1.5, 0.3], bicycleY: [0.3, 1.5], newsBox: [0.5, 0.4],
};
const P = (k: string, x: number, y: number, extra: Partial<Prop> = {}): Prop => ({ k, x, y, ...extra });
const row = (k: string, xs: number[], y: number) => xs.map((x) => P(k, x, y));
const col = (k: string, x: number, ys: number[]) => ys.map((y) => P(k, x, y));
export const STREET_PROPS: Prop[] = [
  // street lamps along every curb, trees on the boulevards
  ...row('lamp', [4, 20, 30, 40, 60], 12.6), ...row('lamp', [20, 30, 44], 35.6), ...row('lamp', [24, 44, 62], 42.4), ...row('lamp', [16, 28, 40, 61], 3.4),
  ...col('lamp', 5.6, [16, 26, 47]), ...col('lamp', 12.4, [16, 30, 48]), ...col('lamp', 48.6, [16, 26]), ...col('lamp', 55.4, [20, 48]),
  ...row('tree', [17, 27, 35, 43, 63], 12.4), ...row('tree', [60, 64], 43.5), ...col('tree', 4.2, [20, 30, 50]), ...col('tree', 56.6, [37.5, 50]),
  ...row('tree', [26, 42], 35.3),
  // café: the patio round two sides, an A-frame and planters edging the pavement
  ...([['umbrella', 16.5, 31.2], ['umbrella', 21, 31.2], ['umbrella', 23.5, 24], ['umbrella', 23.5, 27.4], ['table', 19.8, 31.4], ['table', 23.8, 29.5]] as const)
    .flatMap(([k, x, y]) => [P(k, x, y), P('chair', x + 0.22, y - 0.36), P('chairN', x - 0.25, y + 0.35)]), // a chair each side, props at their backrests
  P('planter', 16.5, 32.6), P('planter', 21.5, 32.6), P('planterY', 24.6, 23.5), P('sign', 20.5, 29.6), P('bikeRack', 13.5, 31),
  // lantern alley: strings overhead, crates and a bin by Game Night's side
  ...[16, 18.5, 21, 23.5].map((x) => P('lanterns', x, 21)), P('crates', 15.6, 20.4), P('bin', 24.5, 20.3),
  // courtyard: hidden bench under a tree
  P('benchY', 23.8, 16.5), P('tree', 23.4, 13.8),
  // plaza: fountain, chess corner, benches facing the water, trees in the beds, the library's notice kiosk
  P('spout', 33, 26), ...col('tree', 26.5, [23.6, 28.4]), ...col('tree', 39.5, [23.6, 28.4]),
  P('chess', 28.5, 24.5), P('chess', 28.5, 27.5), P('chess', 36.5, 30.5),
  P('bench', 33, 22.6), P('bench', 33, 29.6), P('benchY', 30, 26), P('benchY', 36, 26),
  P('kiosk', 35, 20.4), P('statue', 44, 21.5), P('bin', 30, 31.5), P('lamp', 29.6, 22.4), P('lamp', 36.4, 22.4), P('lamp', 36.4, 29.6),
  // florist: buckets and a planter on its forecourt
  P('buckets', 41.2, 31.7), P('planter', 44.6, 31.9),
  // library & lounge
  P('bikeRack', 44.5, 20), P('planter', 27.5, 19.7),
  // passage & Church St
  P('crates', 38.6, 15), P('postBox', 25.5, 12.4), P('hydrant', 46.6, 12.5),
  // gym forecourt
  P('crashPad', 64.5, 31.5), P('bench', 59.5, 32.4),
  // Front St: bus shelter on the south side, parked cars in the bays along the north curb
  P('shelter', 46, 43.8), P('hydrant', 31.5, 35.6), P('bin', 36, 35.7),
  ...[[24, 2], [27.5, 5], [38, 7], [41.5, 1]].map(([x, s]) => P(`carX/${s}`, x, 37)),
  // parking lot: a few cars nosed into the stalls
  ...[[16.5, 48, 3], [20.5, 48, 6], [24.5, 48, 0], [18.5, 52, 8], [26.5, 52, 4]].map(([x, y, s]) => P(`carY/${s}`, x, y)),
  // pocket garden: hedges for privacy, hidden benches, trees
  P('hedge', 36, 45.9), P('hedge', 43, 45.9), P('benchY', 37.2, 50), P('bench', 42.5, 51.4), ...[[35, 53.5], [44, 53], [33.6, 49.6]].map(([x, y]) => P('tree', x, y)),
  // small details: pots by the doors, bikes in the racks, signs at the corners
  P('topiary', 17.3, 29.65), P('topiary', 19.7, 29.65), // either side of the café door
  P('flowerPot', 17.6, 20.6), P('flowerPot', 19.4, 20.6), P('flowerPot', 29.8, 19.9), P('flowerPot', 41.6, 19.8), P('flowerPot', 43.4, 19.8),
  P('bookReturn', 32.3, 20), P('planterCube', 33.6, 19.8), P('planterCube', 40, 19.8),
  P('bicycleY/1', 13, 31.2), P('bicycleY/0', 14.1, 31.2), P('bicycleY/2', 44, 20.2),
  P('noticeBoard', 31.2, 21.9), P('flowerCart', 38.4, 32.9), P('chalkBucket', 63.2, 31.2), P('padStack', 66.6, 31.4),
  P('bollard', 13.3, 20.3), P('bollard', 13.3, 21.7), P('newsBox', 48.3, 43.6),
  P('streetSign', 12.6, 35.4), P('streetSign', 48.4, 35.4), P('streetSign', 12.6, 10.6), P('streetSign', 48.4, 10.6),
  // the green strips
  ...[[60, 47], [65, 46], [62, 52], [66, 54], [9, 53]].map(([x, y]) => P('tree', x, y)).filter((t) => grid[Math.floor(t.y)][Math.floor(t.x)] === 'g'),
];

/** Flat ground details painted into the street's ground layer (atlas `decal/<k>`, tiles). `leaves` swaps per season. */
export const DECALS: { k: string; x: number; y: number }[] = [
  ...[[20, 38.6], [44, 39.6], [8.6, 25], [51.6, 18], [30, 6.6], [52, 44]].map(([x, y]) => ({ k: 'manhole', x, y })),
  ...[[22, 36.15], [38, 36.15], [28, 41.85], [34, 9.85], [20, 4.15]].map(([x, y]) => ({ k: 'drain', x, y })),
  ...[[11.85, 28], [6.15, 16], [49.15, 24], [54.85, 30]].map(([x, y]) => ({ k: 'drainY', x, y })),
  ...STREET_PROPS.filter((p) => p.k === 'tree' && grid[Math.floor(p.y)]?.[Math.floor(p.x)] === 's').map((p) => ({ k: 'treeGrate', x: p.x, y: p.y })),
  ...[[18, 33], [26.5, 34.2], [42.5, 34.5], [5, 22], [57.5, 38], [28, 13.2], [33.5, 31], [61, 33.5]].map(([x, y]) => ({ k: 'leaves', x, y })),
  { k: 'bikeLane', x: 26, y: 41.3 }, { k: 'bikeLane', x: 44, y: 36.7 }, { k: 'bikeLaneY', x: 6.7, y: 28 }, { k: 'bikeLaneY', x: 54.3, y: 22 },
  ...[[12.5, 24], [46, 11.5], [30.5, 34.8], [58, 41.5]].map(([x, y]) => ({ k: 'crack', x, y })),
];

/** Street seats (tiles): every bistro chair and two places on each bench. `dir` is the way you face sitting down; keys are
 *  `st:<prop index>:<n>`. Seats sit just in front of their backrest, so sitters sort between the chair back and the table. */
type Seat = { key: string; x: number; y: number; dir: Dir; patio: boolean };
export const STREET_SEATS: Seat[] = STREET_PROPS.flatMap((p, i): Seat[] =>
  p.k === 'chair' || p.k === 'chairN' ? [{ key: `st:${i}:0`, x: p.x, y: p.y + (p.k === 'chair' ? 0.08 : -0.08), dir: (p.k === 'chair' ? 0 : 3) as Dir, patio: true }]
  : p.k === 'bench' ? [-0.45, 0.45].map((u, n) => ({ key: `st:${i}:${n}`, x: p.x + u, y: p.y + 0.04, dir: 0 as Dir, patio: false }))
  : p.k === 'benchY' ? [-0.45, 0.45].map((u, n) => ({ key: `st:${i}:${n}`, x: p.x + 0.04, y: p.y + u, dir: 2 as Dir, patio: false }))
  : []);

/** Cosmetic lights that switch on at dusk (lamps, shop windows spilling onto the pavement), in tiles. */
export interface Light { x: number; y: number; r: number; color: string; zone?: ZoneId }
export const STREET_LIGHTS: Light[] = [
  ...STREET_PROPS.filter((p) => p.k === 'lamp').map((p) => ({ x: p.x, y: p.y, r: 3.2, color: '#ffc874' })),
  ...STREET_PROPS.filter((p) => p.k === 'lanterns').map((p) => ({ x: p.x, y: p.y, r: 1.8, color: '#ffb35c' })),
  ...DOORS.map((d) => ({ ...doorOut(d), r: 2.4, color: '#ffcf80', zone: d.zone })),
];

/** Blocked ground (buildings, water, background) as merged tile rects, plus every prop footprint. */
export const STREET_SOLIDS: Rect[] = [];
STREET_GRID.forEach((r, y) => {
  for (const m of r.matchAll(/[Bw]+/g)) {
    const up = STREET_SOLIDS.find((s) => s.x === m.index && s.w === m[0].length && s.y + s.h === y);
    if (up) up.h++;
    else STREET_SOLIDS.push({ x: m.index!, y, w: m[0].length, h: 1 });
  }
});
export const footOf = (p: Prop): [number, number] | undefined => FOOT[p.k.split('/')[0]];
for (const p of STREET_PROPS) { const f = footOf(p); if (f && f[0]) STREET_SOLIDS.push({ x: p.x - f[0] / 2, y: p.y - f[1] / 2, w: f[0], h: f[1] }); }

// ───────── traffic: zebra crossings and the lanes cars drive (right-hand traffic) ─────────
export const CROSSINGS: Rect[] = [
  { x: 32, y: 36, w: 3, h: 6 }, { x: 16, y: 36, w: 3, h: 6 }, // Front St: plaza ↔ garden, café ↔ lot
  { x: 6, y: 33, w: 6, h: 3 }, { x: 6, y: 20, w: 6, h: 2 }, // Maple: along Front St's north pavement, at lantern alley
  { x: 49, y: 33, w: 6, h: 3 }, { x: 49, y: 10, w: 6, h: 3 }, // Mill Lane, at both corners
  { x: 37, y: 4, w: 2, h: 6 }, // Church St at the passage
];
/** Car routes as polylines in tiles. Loops circle the block (one each way); through routes enter and leave the map. */
const FE = 40.8, FW = 38.5, CE = 8.5, CW = 5.5, MS = 7.5, MN = 10.5, LS = 50.5, LN = 53.5;
export const ROUTES: { loop?: boolean; pts: Pt[] }[] = [
  { loop: true, pts: [{ x: MS, y: FE }, { x: LN, y: FE }, { x: LN, y: CW }, { x: MS, y: CW }] }, // anticlockwise: left turns
  { loop: true, pts: [{ x: MN, y: FW }, { x: MN, y: CE }, { x: LS, y: CE }, { x: LS, y: FW }] }, // clockwise: right turns
  { pts: [{ x: -4, y: FE }, { x: STREET_W + 4, y: FE }] }, { pts: [{ x: STREET_W + 4, y: FW }, { x: -4, y: FW }] },
  { pts: [{ x: -4, y: CE }, { x: STREET_W + 4, y: CE }] }, { pts: [{ x: STREET_W + 4, y: CW }, { x: -4, y: CW }] },
  { pts: [{ x: MS, y: -4 }, { x: MS, y: STREET_H + 4 }] }, { pts: [{ x: LN, y: STREET_H + 4 }, { x: LN, y: -4 }] },
  { pts: [{ x: -4, y: FE }, { x: LN, y: FE }, { x: LN, y: -4 }] }, { pts: [{ x: MN, y: STREET_H + 4 }, { x: MN, y: FW }, { x: -4, y: FW }] },
];

// ───────── gameplay spots (tiles) ─────────
/** Where to-go customers abandon mugs: benches, patio tables and planter ledges. `z` lifts the mug onto the surface (px). */
const benchSpots = STREET_PROPS.filter((p) => p.k === 'bench' || p.k === 'benchY');
export const STRAY_SPOTS = [
  ...benchSpots.map((p) => ({ x: p.x, y: p.y + (p.k === 'bench' ? 0.4 : 0), z: 10, w: p.k === 'bench' ? 1.6 : 0.4, h: p.k === 'bench' ? 0.3 : 1.6 })),
  ...STREET_PROPS.filter((p) => p.k === 'table' || p.k === 'umbrella').map((p) => ({ x: p.x, y: p.y + 0.5, z: 16, w: 0.8, h: 0.3 })),
];
export const strayRect = (i: number): Rect => { const s = STRAY_SPOTS[i]; return { x: s.x - s.w / 2, y: s.y - s.h / 2, w: s.w, h: s.h }; };
/** Pull-up bar on the climbing gym's front wall. */
export const HANGBOARD = { x: 64.5, y: 30, w: 2.4 };

const pt = (x: number, y: number): Pt => ({ x, y });
const CAFE = pt(CAFE_OUT.x, CAFE_OUT.y), PATIO = pt(23.5, 31.8), PARK = pt(33, 28.7), GYM = pt(61.5, 30.9), KIOSK = pt(35, 21.2);
const WEST = pt(-1, 34.3), EAST = pt(STREET_W + 1, 34.3), FRONT = (x: number) => pt(x, 34.3);
/** Walker routes per campus-graph edge (the campus sim's nodes mapped onto the block), from the first node to the second. */
export const EDGE_PATHS: Partial<Record<`${NodeId}|${NodeId}`, Pt[]>> = {
  'cafe_core|outdoor_patio': [CAFE, pt(CAFE.x, 30.2), pt(PATIO.x, 30.2), PATIO],
  'outdoor_patio|sunken_plaza': [PATIO, pt(PATIO.x, 30.2), pt(35, 30.2), pt(35, PARK.y), PARK],
  'outdoor_patio|glass_pavilion_shell': [PATIO, FRONT(PATIO.x), EAST],
  'sunken_plaza|brutalist_hall_shell': [PARK, pt(35, PARK.y), FRONT(35), WEST],
  'sunken_plaza|quad_kiosk': [PARK, pt(37.6, 28.7), pt(37.6, 21.2), KIOSK],
  'quad_kiosk|brutalist_hall_shell': [KIOSK, pt(24, 21.2), pt(13.6, 21.2), pt(5, 21.2), pt(5, 34.3), WEST],
  'quad_kiosk|glass_pavilion_shell': [KIOSK, pt(37.8, 21.2), pt(37.8, 11.4), pt(STREET_W + 1, 11.4)],
  'glass_pavilion_shell|climbing_gym_ground': [EAST, FRONT(GYM.x), GYM],
  'cafe_core|climbing_gym_ground': [CAFE, FRONT(CAFE.x), FRONT(GYM.x), GYM],
};

// Main street (zone id 'street'): one long block, west → east: corner green, florist, climbing gym, boardgame café,
// café, library, alley, study lounge, pocket park. The rooms inside join side by side in the same order. Pure data, shared so client collision, server spawns and stray-mug spots agree.
// Units: world px (1 tile = T px) for art; tiles for gameplay (doors, strays, walker paths, solids).
import type { NodeId } from '../campus/types.ts';
import type { ZoneId } from './state.ts';

export const T = 32;
export type Pt = { x: number; y: number };
type Rect = { x: number; y: number; w: number; h: number };

export interface Decal { k: string; x: number; y: number; rot?: boolean; wet?: boolean }
export interface Prop {
  k: string; x: number; y: number;
  /** collision footprint, relative to the anchor (px); none = walk-through */
  foot?: [number, number, number, number];
  flip?: boolean;
  /** sorted with this y instead of its anchor (wall-mounted things sort with their wall) */
  sortY?: number;
  /** canopy-style: drawn above everyone, fades when a character is underneath */
  over?: boolean;
  /** emissive parts switched off (parked vehicles) */
  off?: boolean;
  /** a building front: drawn with its `/closed` overlay and no glow while that room is locked */
  zone?: ZoneId;
}
export interface Light { x: number; y: number; r: number; color: string; /** 0 = always, 1 = only when dark */ night?: number; flicker?: boolean; zone?: ZoneId }

const tx = (n: number) => n * T;
const box = (w: number, d: number): [number, number, number, number] => [-w / 2, -d, w, d];
const tree = (x: number, y: number): Prop[] => [{ k: 'treeTrunk', x, y, foot: box(14, 8) }, { k: 'treeCanopy', x, y, over: true }];

/** Building fronts stand on this line (tiles). */
export const FRONT_Y = 9;
/** Walkers' sidewalk lanes (tiles), north and south of the road. */
const LANE = 11.9, SOUTH = 20.7;
/** Mid-block zebra crossings: west tile column of each 3-tile crossing. */
export const CROSSINGS = [41, 66];
/** Road rows (tiles) and the two traffic lanes (px, westbound north / eastbound south). */
export const ROAD = { y0: 13, y1: 19 };
export const LANES = [{ y: tx(15) + 22, dir: -1 as const }, { y: tx(17) + 24, dir: 1 as const }];

/** Ground legend: r road · s sidewalk · p patio pavers · a alley cobble · g grass · f flower soil · B building · . nothing */
const row = (parts: [number, string][]) => parts.map(([n, c]) => c.repeat(n)).join('');
export const STREET_GRID = [
  ...Array.from({ length: 9 }, (_, y) => row([
    [4, 'g'], [47, 'B'], [4, y < 5 ? 'g' : 'a'], [10, 'B'],
    [2, 'g'], [3, y === 6 || y === 7 ? 'f' : 'g'], [1, 'g'], [5, y >= 7 ? 's' : 'g'], [4, 'g'],
  ])),
  ...[0, 1].map(() => row([[28, 's'], [12, 'p'], [40, 's']])),
  ...[0, 1].map(() => 's'.repeat(80)),
  ...Array.from({ length: ROAD.y1 - ROAD.y0 }, () => 'r'.repeat(80)),
  'g'.repeat(80),
  ...[0, 1].map(() => 's'.repeat(80)),
];
export const STREET_W = STREET_GRID[0].length, STREET_H = STREET_GRID.length;

/** Doors you can walk up to, by front-centre tile x (west → east, matching the room row inside). */
export const DOORS: { zone: Exclude<ZoneId, 'street'>; x: number }[] = [
  { zone: 'gym', x: 14 }, { zone: 'boardgame', x: 23.5 }, { zone: 'cafe', x: 34 }, { zone: 'library', x: 45.5 }, { zone: 'lounge', x: 60 },
];
export const doorRect = (x: number): Rect => ({ x: x - 0.8, y: FRONT_Y, w: 1.6, h: 0.6 });
export const CAFE_DOOR_X = 34;

// ───────── decals: paint, ironwork and wear ─────────
const onCrossing = (x: number) => CROSSINGS.some((c) => x > tx(c) - 24 && x < tx(c + 3));
export const STREET_DECALS: Decal[] = [
  ...Array.from({ length: 40 }, (_, i) => ({ k: 'laneDash', x: i * 64 + 18, y: tx(16) - 2 })).filter((d) => !onCrossing(d.x)),
  ...[5, 8.5, 12, 47, 50.5, 54, 57.5].map((x) => ({ k: 'bayLine', x: tx(x), y: tx(ROAD.y0) + 4 })),
  ...CROSSINGS.flatMap((c) => [
    ...Array.from({ length: 11 }, (_, i) => ({ k: 'zebra', x: tx(c) + 8, y: tx(ROAD.y0) + 6 + i * 17, rot: true })),
    { k: 'stopLine', x: tx(c - 1) + 14, y: tx(16) + 2 }, { k: 'stopLine', x: tx(c + 3) + 12, y: tx(14) + 2 },
  ]),
  ...[[9, 16], [33, 17], [61, 16], [76, 17]].map(([x, y]) => ({ k: 'manhole', x: tx(x) + 4, y: tx(y) + 4 })),
  ...[17, 38, 64].map((x) => ({ k: 'stormDrain', x: tx(x), y: tx(13) + 2 })), { k: 'stormDrain', x: tx(27), y: tx(18) + 20 },
  { k: 'oil/0', x: tx(48) + 6, y: tx(13) + 18 }, { k: 'oil/1', x: tx(55), y: tx(13) + 12 }, { k: 'oil/0', x: tx(7), y: tx(13) + 14 },
  { k: 'oil/1', x: tx(30), y: tx(15) + 20 },
  { k: 'patch', x: tx(24), y: tx(17) + 2 }, { k: 'patch', x: tx(70), y: tx(15) + 6 },
  { k: 'crack/0', x: tx(19) + 8, y: tx(15) + 6 }, { k: 'crack/1', x: tx(35) + 4, y: tx(17) + 10 }, { k: 'crack/2', x: tx(58), y: tx(14) + 20 },
  { k: 'crack/1', x: tx(3), y: tx(18) + 4 },
  { k: 'puddle/0', x: tx(26), y: tx(14) + 10, wet: true }, { k: 'puddle/1', x: tx(36), y: tx(17) + 8, wet: true },
  { k: 'puddle/1', x: tx(52) + 6, y: tx(7) + 8, wet: true }, { k: 'puddle/0', x: tx(20), y: tx(20) + 10, wet: true },
  { k: 'puddle/0', x: tx(62), y: tx(16) + 10, wet: true }, { k: 'puddle/1', x: tx(10), y: tx(11) + 20, wet: true },
];

// ───────── props ─────────
/** Behind the block: a treeline whose canopies peek over the roofs, and a little garden at the back of the alley. */
const BACKYARD: Prop[] = [
  ...[1, 6, 10.5, 15, 19.5, 24, 28.5, 33, 37.5, 42, 47, 58, 62.5].map((x, i): Prop => ({ k: i % 3 === 1 ? 'treeCanopy/autumn' : 'treeCanopy', x: tx(x) + (i % 2) * 10, y: tx(4) + (i % 3) * 8, sortY: 0 })),
  ...tree(tx(52) + 8, tx(3) + 4),
  { k: 'hedge', x: tx(54), y: tx(2) + 4, foot: box(64, 12) },
  { k: 'shrub/0', x: tx(51) + 18, y: tx(4) + 4, foot: box(30, 10) },
];
const front = (k: string, x: number, zone?: ZoneId): Prop => ({ k, x: tx(x), y: tx(FRONT_Y), sortY: tx(FRONT_Y) - 1, zone });
export const STREET_PROPS: Prop[] = [
  front('floristFront', 6.5), front('gymFront', 14, 'gym'), front('boardgameFront', 23.5, 'boardgame'), front('cafeFront', 34),
  front('libraryFront', 45.5, 'library'), front('loungeFront', 60, 'lounge'),
  ...BACKYARD,
  // corner green
  ...tree(tx(1) + 24, tx(6) + 4), { k: 'shrub/1', x: tx(3) + 4, y: tx(8) + 10, foot: box(30, 10) }, { k: 'hedge', x: tx(1), y: tx(3) + 10, foot: box(64, 12) },
  // florist
  { k: 'flowerBuckets', x: tx(4) + 4, y: tx(9) + 14, foot: box(58, 10) },
  { k: 'pottedTopiary', x: tx(8) + 6, y: tx(9) + 12, foot: box(14, 6) },
  { k: 'flowerCart', x: tx(2), y: tx(10) + 4, foot: box(56, 12) },
  // climbing gym
  { k: 'chalkBucket', x: tx(12) + 14, y: tx(9) + 12, foot: box(14, 6) },
  { k: 'crashPadStack', x: tx(16) + 28, y: tx(9) + 16, foot: box(56, 12) },
  { k: 'gymBlade', x: tx(18) + 4, y: tx(10) + 4, foot: box(10, 6) },
  // café: awnings, and the patio fenced from the sidewalk by planters
  { k: 'awning/red', x: tx(28) + 92, y: tx(FRONT_Y) - 72, sortY: tx(FRONT_Y) },
  { k: 'awning/red', x: tx(28) + 292, y: tx(FRONT_Y) - 72, sortY: tx(FRONT_Y) },
  { k: 'umbrellaTable', x: tx(30) + 24, y: tx(10) + 22, foot: box(30, 12) },
  { k: 'bistroSet', x: tx(36) + 8, y: tx(10) + 18, foot: box(56, 12) },
  { k: 'bistroSet', x: tx(38) + 16, y: tx(10) + 18, foot: box(56, 12) },
  { k: 'planterBox', x: tx(29) + 30, y: tx(11) + 6, foot: box(60, 14) },
  { k: 'planterBox', x: tx(31) + 30, y: tx(11) + 6, foot: box(60, 14) },
  { k: 'planterBox', x: tx(37) + 2, y: tx(11) + 6, foot: box(60, 14) },
  { k: 'aFrameSign', x: tx(32) + 16, y: tx(10) + 2, foot: box(18, 8) },
  // study lounge
  { k: 'bikeDock', x: tx(57), y: tx(10) + 4, foot: box(64, 10) },
  { k: 'planterCube', x: tx(62) + 16, y: tx(9) + 20, foot: box(30, 10) },
  // alley
  { k: 'alleyWall', x: tx(53), y: tx(5), foot: [-64, -16, 128, 16] },
  { k: 'dumpster', x: tx(52) + 4, y: tx(7) + 6, foot: box(60, 18) },
  { k: 'crates', x: tx(54) + 10, y: tx(8) + 12, foot: box(28, 12) },
  { k: 'bollard', x: tx(51) + 2, y: tx(12) + 28, foot: box(8, 6) },
  { k: 'bollard', x: tx(54) - 2, y: tx(12) + 28, foot: box(8, 6) },
  { k: 'hydrant', x: tx(55) + 8, y: tx(12) + 26, foot: box(14, 8) },
  { k: 'bin', x: tx(50) + 4, y: tx(12) + 24, foot: box(18, 8) },
  // library
  { k: 'bookReturn', x: tx(42) + 16, y: tx(9) + 14, foot: box(22, 10) },
  { k: 'noticeBoard', x: tx(48) + 16, y: tx(9) + 16, foot: box(40, 8) },
  // boardgame café
  { k: 'gameSign', x: tx(21) + 8, y: tx(9) + 20, foot: box(12, 6) },
  { k: 'outdoorChess', x: tx(26) + 8, y: tx(10) + 4, foot: box(56, 12) },
  // pocket park
  ...Array.from({ length: 8 }, (_, i): Prop => ({ k: i % 3 === 1 ? 'parkWall/ivy' : 'parkWall', x: tx(65) + 32 + i * 64, y: tx(4) + 8, foot: [-32, -12, 64, 12] })),
  { k: 'bench', x: tx(73), y: tx(6) + 8, foot: box(64, 12) },
  { k: 'flowerBed', x: tx(68) + 16, y: tx(7) + 20, foot: box(60, 14) },
  { k: 'shrub/0', x: tx(65) + 20, y: tx(8) + 20, foot: box(30, 10) },
  { k: 'shrub/1', x: tx(78) + 4, y: tx(8) + 24, foot: box(30, 10) },
  { k: 'hedge', x: tx(66), y: tx(5) + 10, foot: box(64, 12) },
  { k: 'hedge', x: tx(79), y: tx(5) + 10, foot: box(64, 12) },
  ...tree(tx(70) + 16, tx(6) + 4),
  ...tree(tx(77), tx(10) + 20),
  // sidewalk furniture: lamps along both curbs, a sign and a post box
  ...[4, 16, 31, 40, 57, 66, 78].map((x): Prop => ({ k: 'lampPost', x: tx(x), y: tx(12) + 24, foot: box(10, 6) })),
  ...[10, 31, 52, 76].map((x): Prop => ({ k: 'lampPost', x: tx(x), y: tx(20) + 4, foot: box(10, 6) })),
  { k: 'streetSign', x: tx(0) + 16, y: tx(12) + 20, foot: box(6, 4) },
  { k: 'postBox', x: tx(28) + 16, y: tx(12) + 20, foot: box(22, 10) },
  // far side: boulevard trees and benches
  ...[5, 15, 26, 37, 47, 58, 72].flatMap((x) => tree(tx(x), tx(20) + 10)),
  ...[20, 33, 62].map((x): Prop => ({ k: 'bench', x: tx(x), y: tx(21) + 20, foot: box(64, 10) })),
  // parked cars and a delivery van in the north bays
  { k: 'carE/7', x: tx(6.75), y: tx(14) + 12, foot: box(92, 22), flip: true, off: true },
  { k: 'carE/2', x: tx(10.25), y: tx(14) + 12, foot: box(92, 22), flip: true, off: true },
  { k: 'carE/4', x: tx(48.75), y: tx(14) + 12, foot: box(92, 22), flip: true, off: true },
  { k: 'vanE/0', x: tx(55.75), y: tx(14) + 14, foot: box(112, 24), flip: true, off: true },
];
// trees standing in pavement get an iron grate round their base
STREET_DECALS.push(...STREET_PROPS.filter((p) => p.k === 'treeTrunk' && STREET_GRID[Math.floor(p.y / T)]?.[Math.floor(p.x / T)] === 's')
  .map((p) => ({ k: 'treeGrate', x: p.x - 22, y: p.y - 16 })));

/** Lights that switch on at dusk: lamp heads, shop windows spilling onto the pavement, the alley lamp. */
export const STREET_LIGHTS: Light[] = [
  ...STREET_PROPS.filter((p) => p.k === 'lampPost').map((p) => ({ x: p.x, y: p.y - 4, r: 92, color: '#ffc874', night: 1 })),
  { x: tx(28) + 92, y: tx(FRONT_Y) + 20, r: 110, color: '#ffb35c', night: 1 },
  { x: tx(28) + 292, y: tx(FRONT_Y) + 20, r: 110, color: '#ffb35c', night: 1 },
  { x: tx(6.5), y: tx(FRONT_Y) + 16, r: 70, color: '#ffc8a0', night: 1 },
  ...DOORS.map((d) => ({ x: tx(d.x), y: tx(FRONT_Y) + 12, r: 64, color: '#ffcf80', night: 1, zone: d.zone })),
  { x: tx(53), y: tx(5) + 14, r: 70, color: '#ffd9a0', night: 1, flicker: true },
];

/** Blocked ground (buildings, the alley's back) as merged tile rects, plus every prop footprint. */
export const STREET_SOLIDS: Rect[] = [];
STREET_GRID.forEach((r, y) => {
  for (const m of r.matchAll(/[B.]+/g)) {
    const up = STREET_SOLIDS.find((s) => s.x === m.index && s.w === m[0].length && s.y + s.h === y);
    if (up) up.h++;
    else STREET_SOLIDS.push({ x: m.index!, y, w: m[0].length, h: 1 });
  }
});
for (const p of STREET_PROPS) if (p.foot) STREET_SOLIDS.push({ x: (p.x + p.foot[0]) / T, y: (p.y + p.foot[1]) / T, w: p.foot[2] / T, h: p.foot[3] / T });

// ───────── gameplay spots (tiles) ─────────
/** Where to-go customers abandon mugs: benches, patio tables and planter ledges. `z` lifts the mug onto the surface (px). */
export const STRAY_SPOTS = [
  { x: 73, y: 6.0, z: 12, w: 2, h: 0.4 },
  ...[20, 33, 62].map((x) => ({ x, y: 21.3, z: 12, w: 2, h: 0.3 })),
  { x: 36.25, y: 10.3, z: 20, w: 1, h: 0.3 }, { x: 38.5, y: 10.3, z: 20, w: 1, h: 0.3 },
  { x: 29.94, y: 10.95, z: 22, w: 1.6, h: 0.3 }, { x: 31.94, y: 10.95, z: 22, w: 1.6, h: 0.3 },
  { x: 30.75, y: 10.45, z: 22, w: 0.8, h: 0.3 },
];
export const strayRect = (i: number): Rect => { const s = STRAY_SPOTS[i]; return { x: s.x - s.w / 2, y: s.y - s.h / 2, w: s.w, h: s.h }; };
/** Pull-up bar outside the climbing gym. */
export const HANGBOARD = { x: 11, y: 9.4, w: 2.4 };

const P = (x: number, y: number): Pt => ({ x, y });
const CAFE = P(34, 9.7), PATIO = P(33, 10.3), GYM = P(14, 9.7), PARK = P(72, 7.6), KIOSK = P(48.5, 10.6), WEST = P(-1, LANE), EAST = P(81, SOUTH);
const park = [PARK, P(72, 9.5), P(70, LANE)];
const cross = (c: number) => [P(c + 1.5, LANE), P(c + 1.5, SOUTH)];
/** Walker routes per campus-graph edge (the campus sim's nodes mapped onto the street), from the first node to the second. */
export const EDGE_PATHS: Partial<Record<`${NodeId}|${NodeId}`, Pt[]>> = {
  'cafe_core|outdoor_patio': [CAFE, PATIO],
  'outdoor_patio|sunken_plaza': [PATIO, P(34, LANE), ...park.slice().reverse()],
  'outdoor_patio|glass_pavilion_shell': [PATIO, P(34, LANE), ...cross(66), EAST],
  'sunken_plaza|brutalist_hall_shell': [...park, WEST],
  'sunken_plaza|quad_kiosk': [...park, P(KIOSK.x, LANE), KIOSK],
  'quad_kiosk|brutalist_hall_shell': [KIOSK, P(KIOSK.x, LANE), WEST],
  'quad_kiosk|glass_pavilion_shell': [KIOSK, P(KIOSK.x, LANE), ...cross(41), EAST],
  'glass_pavilion_shell|climbing_gym_ground': [EAST, ...cross(41).reverse(), P(GYM.x, LANE), GYM],
  'cafe_core|climbing_gym_ground': [CAFE, P(CAFE.x, LANE), P(GYM.x, LANE), GYM],
};

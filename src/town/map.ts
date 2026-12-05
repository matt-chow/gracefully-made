// v2 scenes: main street (layout shared with the server in shared/townMap.ts) and the pilot café interior.
// Units: world px (1 tile = 32 px). Ground is a character grid; props are anchored at their ground-contact point.
import { CAFE_DOOR_X, FRONT_Y, T, type Decal, type Light, type Prop } from '../../shared/townMap.ts';

export { STREET_DECALS, STREET_GRID, STREET_H, STREET_LIGHTS, STREET_PROPS, STREET_W, T, type Decal, type Light, type Prop } from '../../shared/townMap.ts';

/** Café interior, 16 × 12: W/E side walls, back wall rows 0–2, front knee wall on row 11 with the door gap. */
export const CAFE_GRID = [
  'WWWWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWWWW',
  'WkkkkkkkkkoooooW',
  'WCCCCCCCCCoooooW',
  'WCCCCCCCCCoooooW',
  ...Array.from({ length: 5 }, () => 'W' + 'o'.repeat(14) + 'W'),
  'WFFFFFFoooFFFFFW',
];
export const CAFE_W = 16, CAFE_H = CAFE_GRID.length;

export type SceneId = 'street' | 'cafe';

const tx = (n: number) => n * T;
const box = (w: number, d: number): [number, number, number, number] => [-w / 2, -d, w, d];

/** Where you walk in/out: the café's recessed door on the street, the door gap in the café's front wall. */
export const CAFE_DOOR = { x: tx(CAFE_DOOR_X) - 22, y: tx(FRONT_Y) - 6, w: 44, h: 12 };
export const CAFE_EXIT = { x: tx(7) + 4, y: tx(11) + 18, w: 3 * T - 8, h: 14 };
export const SPAWN = { street: { x: tx(CAFE_DOOR_X), y: tx(FRONT_Y) + 22 }, cafe: { x: tx(8) + 16, y: tx(10) + 12 } };

// ───────── café interior ─────────
export const CAFE_DECALS: Decal[] = [{ k: 'doorMat', x: tx(8) - 16, y: tx(10) + 10 }];
export const CAFE_PROPS: Prop[] = [
  ...[2, 6, 10, 14].map((x): Prop => ({ k: 'backWall', x: tx(x), y: tx(3) })),
  { k: 'menuBoard', x: tx(4) + 16, y: tx(2) + 6, sortY: tx(3) },
  { k: 'shelfJars', x: tx(9) + 8, y: tx(2) + 8, sortY: tx(3) },
  { k: 'frame/0', x: tx(12) + 8, y: tx(1) + 24, sortY: tx(3) },
  { k: 'frame/1', x: tx(13) + 24, y: tx(2) + 4, sortY: tx(3) },
  { k: 'sconce', x: tx(11) + 8, y: tx(2) + 2, sortY: tx(3) },
  { k: 'sconce', x: tx(15) - 2, y: tx(2) + 2, sortY: tx(3) },
  { k: 'plantPot', x: tx(1) + 18, y: tx(4) + 2, foot: box(20, 10) },
  { k: 'plantPot', x: tx(15) - 14, y: tx(10) + 24, foot: box(20, 10) },
  // bar: counter top + front, and what stands on it (sorted with the counter's front edge)
  { k: 'espressoMachine', x: tx(3) + 8, y: tx(4) + 12, sortY: tx(6) },
  { k: 'grinder', x: tx(5) + 10, y: tx(4) + 12, sortY: tx(6) },
  { k: 'cupStack', x: tx(6) + 2, y: tx(4) + 12, sortY: tx(6) },
  { k: 'register', x: tx(7) + 6, y: tx(4) + 12, sortY: tx(6) },
  { k: 'tipJar', x: tx(8) - 2, y: tx(4) + 12, sortY: tx(6) },
  { k: 'pastryCase', x: tx(9) + 2, y: tx(4) + 12, sortY: tx(6) },
  ...[1.5, 6.6].map((x): Prop => ({ k: 'pendantLamp', x: tx(x) + 30, y: tx(3) + 2, over: true })),
  // seating
  ...([[11.4, 6.6], [13.6, 8.4], [11.4, 9.8]] as const).flatMap(([x, y]): Prop[] => [
    { k: 'chair/s', x: tx(x), y: tx(y) - 16, foot: box(16, 8) },
    { k: 'bistroTable', x: tx(x), y: tx(y) + 6, foot: box(28, 10) },
    { k: 'chair/n', x: tx(x), y: tx(y) + 30, foot: box(16, 8) },
  ]),
  { k: 'sofa', x: tx(3), y: tx(8) + 2, foot: box(72, 18) },
  { k: 'bistroTable', x: tx(3), y: tx(9) + 10, foot: box(28, 10) },
  { k: 'armchair', x: tx(5) + 16, y: tx(9) + 22, foot: box(36, 16) },
  { k: 'plantSmall', x: tx(3) + 2, y: tx(9) - 6, sortY: tx(9) + 11 },
];
export const CAFE_LIGHTS: Light[] = [
  ...[1.5, 6.6].map((x) => ({ x: tx(x) + 30, y: tx(5) + 8, r: 96, color: '#ffc27a' })),
  { x: tx(11) + 8, y: tx(3) + 6, r: 56, color: '#ffcf8a' }, { x: tx(15) - 2, y: tx(3) + 6, r: 56, color: '#ffcf8a' },
  { x: tx(9) + 2, y: tx(4) + 4, r: 40, color: '#fff0c8' },
];

/** The bar counter (top + front), drawn by the renderer from tiles. */
export const COUNTER = { x: tx(1), y: tx(4) - 4, w: tx(9), top: 24, front: 44 };

// v2 visual pilot: one block of main street (café, alley, pocket park, side street) and the café interior.
// Units: world px (1 tile = 32 px). Ground is a character grid; props are anchored at their ground-contact point.

export const T = 32;

/** Ground legend: r road · s sidewalk · p patio pavers · a alley cobble · g grass · f flower soil · B building · . nothing */
export const STREET_GRID = [
  'rrrsBBBBBBBBBBBB....gggggggggggg',
  'rrrsBBBBBBBBBBBB....gggggggggggg',
  'rrrsBBBBBBBBBBBB....gggggggggggg',
  'rrrsBBBBBBBBBBBB....gggggggggggg',
  'rrrsBBBBBBBBBBBBaaaagggggggggggg',
  'rrrsBBBBBBBBBBBBaaaaggfffggggggg',
  'rrrsBBBBBBBBBBBBaaaaggfffgsssggg',
  'rrrsBBBBBBBBBBBBaaaagggggsssssgg',
  'rrrsspppppppppppsssssssssssssssss',
  'rrrsspppppppppppssssssssssssssss',
  'rrrssssssssssssssssssssssssssssss',
  'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
  'gggggggggggggggggggggggggggggggg',
  'ssssssssssssssssssssssssssssssss',
  'ssssssssssssssssssssssssssssssss',
].map((r) => r.slice(0, 32));
export const STREET_W = 32, STREET_H = STREET_GRID.length;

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
}
export interface Light { x: number; y: number; r: number; color: string; /** 0 = always, 1 = only when dark */ night?: number; flicker?: boolean }

const tx = (n: number) => n * T;

// ───────── street decals: paint, ironwork and wear ─────────
export const STREET_DECALS: Decal[] = [
  ...Array.from({ length: 16 }, (_, i) => ({ k: 'laneDash', x: i * 64 + 18, y: tx(14) - 2 })),
  ...[21, 24.5, 28, 31.5].map((x) => ({ k: 'bayLine', x: tx(x), y: tx(11) + 4 })),
  // mid-block crossing from the alley mouth (bars rotated to run with the traffic) and one over the side street
  ...Array.from({ length: 11 }, (_, i) => ({ k: 'zebra', x: tx(16) + 8, y: tx(11) + 6 + i * 17, rot: true })),
  ...Array.from({ length: 5 }, (_, i) => ({ k: 'zebra', x: 6 + i * 18, y: tx(8) + 8 })),
  { k: 'stopLine', x: tx(15) + 14, y: tx(14) + 2 }, { k: 'stopLine', x: tx(19) + 12, y: tx(12) + 2 },
  { k: 'manhole', x: tx(24) + 4, y: tx(15) + 4 }, { k: 'manhole', x: tx(1) + 4, y: tx(3) },
  { k: 'stormDrain', x: tx(14), y: tx(11) + 2 }, { k: 'stormDrain', x: tx(27), y: tx(16) + 20 },
  { k: 'oil/0', x: tx(23) + 6, y: tx(11) + 18 }, { k: 'oil/1', x: tx(29), y: tx(11) + 12 }, { k: 'oil/0', x: tx(7), y: tx(11) + 14 },
  { k: 'patch', x: tx(9), y: tx(15) + 2 }, { k: 'patch', x: tx(1), y: tx(6) + 4 },
  { k: 'crack/0', x: tx(4) + 8, y: tx(13) + 6 }, { k: 'crack/1', x: tx(19) + 4, y: tx(15) + 10 }, { k: 'crack/2', x: tx(27), y: tx(12) + 20 },
  { k: 'puddle/0', x: tx(11), y: tx(12) + 10, wet: true }, { k: 'puddle/1', x: tx(21), y: tx(15) + 8, wet: true },
  { k: 'puddle/1', x: tx(17) + 6, y: tx(6) + 8, wet: true }, { k: 'puddle/0', x: tx(5), y: tx(18) + 10, wet: true },
];

// ───────── street props ─────────
const box = (w: number, d: number): [number, number, number, number] => [-w / 2, -d, w, d];
const tree = (x: number, y: number): Prop[] => [
  { k: 'treeTrunk', x, y, foot: box(14, 8) },
  { k: 'treeCanopy', x, y, over: true },
];
export const STREET_PROPS: Prop[] = [
  { k: 'cafeFront', x: tx(10), y: tx(8), sortY: tx(8) - 1 },
  { k: 'awning/red', x: tx(4) + 92, y: tx(8) - 72, sortY: tx(8) },
  { k: 'awning/red', x: tx(4) + 292, y: tx(8) - 72, sortY: tx(8) },
  { k: 'alleyWall', x: tx(18), y: tx(4), foot: [-64, -16, 128, 16] },
  ...Array.from({ length: 7 }, (_, i): Prop => ({ k: i % 3 === 1 ? 'parkWall/ivy' : 'parkWall', x: tx(20) + 32 + i * 64, y: tx(3) + 8, foot: [-32, -12, 64, 12] })),
  { k: 'dumpster', x: tx(17) + 4, y: tx(6) + 6, foot: box(60, 18) },
  { k: 'crates', x: tx(19) + 10, y: tx(7) + 12, foot: box(28, 12) },
  // patio in front of the café, fenced from the curb by planters
  { k: 'umbrellaTable', x: tx(6) + 24, y: tx(9) + 22, foot: box(30, 12) },
  { k: 'bistroSet', x: tx(12) + 8, y: tx(9) + 18, foot: box(56, 12) },
  { k: 'bistroSet', x: tx(14) + 16, y: tx(9) + 18, foot: box(56, 12) },
  { k: 'planterBox', x: tx(5) + 30, y: tx(10) + 30, foot: box(60, 14) },
  { k: 'planterBox', x: tx(7) + 30, y: tx(10) + 30, foot: box(60, 14) },
  { k: 'planterBox', x: tx(13) + 2, y: tx(10) + 30, foot: box(60, 14) },
  { k: 'aFrameSign', x: tx(8) + 20, y: tx(9) + 2, foot: box(18, 8) },
  { k: 'benchPlanter', x: tx(6), y: tx(8) + 14, foot: box(66, 10) },
  // corner & sidewalk furniture
  { k: 'lampPost', x: tx(4) + 8, y: tx(10) + 24, foot: box(10, 6) },
  { k: 'lampPost', x: tx(17) + 30, y: tx(10) + 24, foot: box(10, 6) },
  { k: 'lampPost', x: tx(29), y: tx(10) + 24, foot: box(10, 6) },
  { k: 'lampPost', x: tx(10), y: tx(18) + 4, foot: box(10, 6) },
  { k: 'lampPost', x: tx(22), y: tx(18) + 4, foot: box(10, 6) },
  { k: 'streetSign', x: tx(3) + 8, y: tx(8) + 6, foot: box(6, 4) },
  { k: 'postBox', x: tx(3) + 16, y: tx(10) + 4, foot: box(22, 10) },
  { k: 'hydrant', x: tx(15) + 20, y: tx(10) + 26, foot: box(14, 8) },
  { k: 'bin', x: tx(19) + 4, y: tx(10) + 20, foot: box(18, 8) },
  { k: 'bikeRack', x: tx(24), y: tx(10) + 14, foot: box(50, 8) },
  { k: 'bollard', x: tx(16) + 2, y: tx(10) + 28, foot: box(8, 6) },
  { k: 'bollard', x: tx(19) - 2, y: tx(10) + 28, foot: box(8, 6) },
  // pocket park
  { k: 'bench', x: tx(28), y: tx(5) + 8, foot: box(64, 12) },
  { k: 'flowerBed', x: tx(23) + 16, y: tx(6) + 20, foot: box(60, 14) },
  { k: 'shrub/0', x: tx(20) + 20, y: tx(7) + 20, foot: box(30, 10) },
  { k: 'shrub/1', x: tx(30) + 20, y: tx(7) + 24, foot: box(30, 10) },
  { k: 'hedge', x: tx(21), y: tx(4) + 10, foot: box(64, 12) },
  { k: 'hedge', x: tx(31), y: tx(4) + 10, foot: box(64, 12) },
  ...tree(tx(25) + 16, tx(5) + 4),
  ...tree(tx(21), tx(9) + 20),
  // far side: boulevard trees and a lamp
  ...tree(tx(5), tx(18) + 10),
  ...tree(tx(13), tx(18) + 10),
  ...tree(tx(26), tx(18) + 10),
  { k: 'bench', x: tx(18), y: tx(19) + 20, foot: box(64, 10) },
  // a parked car and a parked delivery van in the north bays
  { k: 'carE/4', x: tx(22.75), y: tx(12) + 12, foot: box(92, 22), flip: true, off: true },
  { k: 'vanE/0', x: tx(29.75), y: tx(12) + 14, foot: box(112, 24), flip: true, off: true },
];
// trees standing in pavement get an iron grate round their base
STREET_DECALS.push(...STREET_PROPS.filter((p) => p.k === 'treeTrunk' && STREET_GRID[Math.floor(p.y / T)]?.[Math.floor(p.x / T)] === 's')
  .map((p) => ({ k: 'treeGrate', x: p.x - 22, y: p.y - 16 })));

/** Lights that switch on at dusk: lamp heads, the café's windows spilling onto the pavement, the alley lamp. */
export const STREET_LIGHTS: Light[] = [
  ...STREET_PROPS.filter((p) => p.k === 'lampPost').map((p) => ({ x: p.x, y: p.y - 4, r: 92, color: '#ffc874', night: 1 })),
  { x: tx(4) + 92, y: tx(8) + 20, r: 110, color: '#ffb35c', night: 1 },
  { x: tx(4) + 292, y: tx(8) + 20, r: 110, color: '#ffb35c', night: 1 },
  { x: tx(10), y: tx(8) + 12, r: 60, color: '#ffcf80', night: 1 },
  { x: tx(18), y: tx(4) + 14, r: 70, color: '#ffd9a0', night: 1, flicker: true },
];

/** Where you walk in/out: the café's recessed door on the street, the door gap in the café's front wall. */
export const CAFE_DOOR = { x: tx(10) - 22, y: tx(8) - 6, w: 44, h: 12 };
export const CAFE_EXIT = { x: tx(7) + 4, y: tx(11) + 18, w: 3 * T - 8, h: 14 };
export const SPAWN = { street: { x: tx(10), y: tx(8) + 22 }, cafe: { x: tx(8) + 16, y: tx(10) + 12 } };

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

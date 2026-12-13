import { ellipse, px, seeded } from '../pixel.mjs';
import { BRASS, CERAMIC, CREAM, FABRIC_TEAL, GLASS, IRON, LEATHER, OAK, WALNUT } from '../env/palette.mjs';
import { elevation } from './architecture.mjs';
import { brassSconce, cafeWall, interiorSprite, oakStairs, plane, sill, stairOpening, vessel, window } from './interior.mjs';
import { floor } from './rooms.mjs';
import { box, edge3, mix } from './lib.mjs';

// The café's 2nd floor (staff room) and 3rd floor (storage): same shell family as downstairs. docs/v3/ROOMS_ART.md "Upstairs".
export const art = [];
const sprite = (name, w, d, h, draw, outline = true) => art.push(interiorSprite(name, w, d, h, draw, outline));
const furniture = (name, w, d, h, draw) => sprite('f/' + name, w, d, h, draw);

const RED = ['#3c1a22', '#66293a', '#934049', '#bf6560', '#d98a80'];
const BLUE = ['#1e3550', '#2f5478', '#4a7aa6', '#79a8cf', '#b8d8ee'];
const CARD = ['#4a3424', '#7a5a3a', '#a57d52', '#c49c6c', '#dcbf8e'];
const GINGER = ['#5a2e14', '#a5582a', '#d9853f', '#f0b06a'];
const SNACKS = [RED[3], '#e8c34a', '#5aa36b', BLUE[3], '#d9853f', CERAMIC[2]];

// wallN u = x − 1: the stair openings sit where STAIRS puts the stairwells (shared/world.ts)
const STAFF_STAIRS = [[1.3, 3.5], [18.1, 20.3]], STORE_STAIRS = [[1.3, 3.5]];

function frame({ band, edge }, u, w, z, h, picture) {
  band(u, u + w, z, z + h, WALNUT[1]);
  band(u + 0.07, u + w - 0.07, z + 2, z + h - 2, picture[0]);
  band(u + 0.07, u + w - 0.07, z + 2, z + 2 + (h - 4) / 2, picture[1]);
  edge(u, z + h, u + w, z + h, WALNUT[3]);
}

function noticeBoard({ band, edge }, u, w, z, h) {
  band(u, u + w, z, z + h, WALNUT[1]);
  band(u + 0.08, u + w - 0.08, z + 2, z + h - 2, OAK[3]);
  const random = seeded(311);
  for (let i = 0; i < 6; i++) {
    const a = u + 0.14 + random() * (w - 0.5), b = z + 4 + random() * (h - 14);
    band(a, a + 0.26, b, b + 7, [CREAM[3], '#f0e08a', '#bfe0d0'][i % 3]);
    band(a + 0.11, a + 0.15, b + 6, b + 7, RED[3]);
  }
  edge(u, z + h, u + w, z + h, WALNUT[3]);
}

// ── staff room ─────────────────────────────────────────────
sprite('staff/floor', 22, 14, 0, (c) => {
  floor(c, 22, 14, WALNUT[2], 'planks', WALNUT);
}, false);
sprite('staff/wallN', 22, 0, 64, (c) => {
  const w = cafeWall(c, 's', 22);
  for (const [a, b] of STAFF_STAIRS) stairOpening(w, a, b);
  for (const x of [9.5, 12.5]) brassSconce(w, x);
  frame(w, 13.4, 0.8, 30, 14, [FABRIC_TEAL[2], CREAM[2]]);
  frame(w, 14.5, 1, 34, 12, [OAK[3], BLUE[3]]);
  noticeBoard(w, 15.8, 1.8, 22, 26);
});
sprite('staff/wallW', 0, 14, 64, (c) => {
  const w = cafeWall(c, 'e', 14);
  window(c, 'e', 3.2, 2.4, 26, 26);
  frame(w, 8.4, 1.2, 28, 16, [LEATHER[2], CREAM[3]]);
});
sprite('staff/sillS', 22.3, 0.3, 23, (c) => sill(c, true, [[0, 22.3]], null, 22.3));
sprite('staff/sillE', 0.3, 14, 10, (c) => sill(c, false, [[-0.3, 14]], null, 14));
sprite('staff/stairs', 2.2, 1.3, 68, oakStairs);

// ── storage ────────────────────────────────────────────────
sprite('storage/floor', 22, 14, 0, (c) => {
  floor(c, 22, 14, OAK[2], 'planks', OAK);
  const random = seeded(733);
  for (let i = 0; i < 40; i++) { // scuffs where crates get dragged
    const x = 0.5 + random() * 21, y = 0.5 + random() * 13, l = 0.2 + random() * 0.5;
    edge3(c, [x, y, 0], [x + l, y, 0], mix(OAK[2], OAK[0], 0.35));
  }
}, false);
function worn(c, side, span, seed) {
  const w = cafeWall(c, side, span), random = seeded(seed);
  for (let i = 0; i < span / 2; i++) { // faded patches on the plaster
    const u = random() * (span - 1), z = 20 + random() * 30;
    w.band(u, u + 0.4 + random() * 0.6, z, z + 4 + random() * 6, mix(CREAM[side === 's' ? 2 : 1], CREAM[0], 0.14));
  }
  return w;
}
sprite('storage/wallN', 22, 0, 64, (c) => {
  const w = worn(c, 's', 22, 401);
  for (const [a, b] of STORE_STAIRS) stairOpening(w, a, b);
  for (const x of [5.6, 18]) brassSconce(w, x);
});
sprite('storage/wallW', 0, 14, 64, (c) => {
  worn(c, 'e', 14, 402);
  window(c, 'e', 5, 1.6, 40, 16);
});
sprite('storage/sillS', 22.3, 0.3, 23, (c) => sill(c, true, [[0, 22.3]], null, 22.3));
sprite('storage/sillE', 0.3, 14, 10, (c) => sill(c, false, [[-0.3, 14]], null, 14));
sprite('storage/stairs', 2.2, 1.3, 68, oakStairs);

// ── pieces ─────────────────────────────────────────────────
furniture('vending', 1.2, 0.7, 48, (c) => {
  box(c, 0, 0, 1.2, 0.7, 0, 48, RED);
  const { band, edge } = elevation(c, 's', 0.7);
  band(0.08, 0.84, 9, 44, GLASS[1]);
  for (const [r, z] of [14, 22, 30, 38].entries()) {
    edge(0.08, z - 1, 0.84, z - 1, GLASS[3]);
    for (let i = 0; i < 6; i++) band(0.12 + i * 0.12, 0.2 + i * 0.12, z, z + 5, SNACKS[(i + r * 2) % SNACKS.length]);
  }
  edge(0.12, 43, 0.4, 36, GLASS[4]);
  band(0.9, 1.12, 26, 40, IRON[1]);
  for (let z = 28; z < 38; z += 3) { band(0.93, 0.99, z, z + 1, CERAMIC[2]); band(1.03, 1.09, z, z + 1, CERAMIC[2]); }
  band(0.92, 1.1, 18, 21, IRON[0]);
  band(0.1, 0.82, 2, 7, IRON[0]);
  edge(0, 47, 1.2, 47, RED[4]);
});

furniture('waterCooler', 0.7, 0.6, 34, (c) => {
  box(c, 0.12, 0.08, 0.58, 0.52, 0, 20, CERAMIC);
  const { band } = elevation(c, 's', 0.52);
  band(0.24, 0.32, 12, 15, BLUE[2]);
  band(0.38, 0.46, 12, 15, RED[3]);
  band(0.2, 0.5, 4, 6, IRON[2]);
  box(c, 0.58, 0.22, 0.68, 0.34, 6, 18, CERAMIC);
  vessel(c, 0.35, 0.3, 20, 6, 13, BLUE, BLUE[3], 0);
});

furniture('piano', 1.8, 0.9, 30, (c) => {
  box(c, 0, 0, 1.8, 0.5, 0, 30, WALNUT);
  const back = elevation(c, 's', 0.5);
  back.band(0.2, 1.6, 2, 12, WALNUT[3]);
  back.band(0.3, 1.5, 3, 11, WALNUT[2]);
  back.band(0.7, 1.1, 21, 28, CREAM[3]); // sheet music on the stand
  back.edge(0.75, 26, 1.05, 26, CREAM[1]);
  back.edge(0.75, 24, 1.05, 24, CREAM[1]);
  for (const x of [0.12, 1.58]) box(c, x, 0.72, x + 0.1, 0.84, 0, 15, WALNUT);
  box(c, 0.06, 0.5, 1.74, 0.86, 14, 18, WALNUT);
  plane(c, 0.12, 0.54, 1.56, 0.24, 18, CERAMIC[3]);
  for (let x = 0.2; x < 1.62; x += 0.11) if (Math.round(x / 0.11) % 7 !== 2) edge3(c, [x, 0.55, 18], [x, 0.66, 18], IRON[0]);
  for (const x of [0.8, 0.9, 1.0]) px(c.img, ...c.P(x, 0.5, 1), BRASS[3]);
  plane(c, 1.5, 0.1, 0.16, 0.16, 30, BRASS[2]); // a small brass candlestick on top
});

furniture('catBed', 0.9, 0.7, 10, (c) => {
  vessel(c, 0.45, 0.35, 0, 11, 5, LEATHER, LEATHER[1], 1);
  const [u, v] = c.P(0.45, 0.35, 5);
  ellipse(c.img, u - 1, v - 2, 7, 3, GINGER[1]);
  ellipse(c.img, u - 1, v - 3, 6, 2, GINGER[2]);
  for (const x of [-4, 0, 3]) px(c.img, u + x, v - 3, GINGER[1]); // tabby stripes
  ellipse(c.img, u + 5, v - 4, 3, 2, GINGER[2]);
  px(c.img, u + 4, v - 7, GINGER[2]); px(c.img, u + 7, v - 7, GINGER[2]);
  px(c.img, u + 5, v - 4, GINGER[0]); px(c.img, u + 7, v - 4, GINGER[0]); // closed eyes
  ellipse(c.img, u - 6, v - 1, 2, 1, GINGER[3]);
});

furniture('crate', 0.7, 0.7, 16, (c) => {
  box(c, 0.02, 0.02, 0.68, 0.68, 0, 16, CARD);
  edge3(c, [0.02, 0.35, 16], [0.68, 0.35, 16], CARD[1]); // flap seam
  plane(c, 0.3, 0.02, 0.1, 0.66, 16, mix(CARD[4], CERAMIC[2], 0.4));
  const { band, edge } = elevation(c, 's', 0.68);
  band(0.3, 0.4, 11, 16, mix(CARD[4], CERAMIC[2], 0.4));
  band(0.08, 0.24, 4, 9, CREAM[3]);
  edge(0.1, 6, 0.22, 6, IRON[3]);
  edge(0.5, 2, 0.6, 5, RED[2]); // a "this way up" tick
});

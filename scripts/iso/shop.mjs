import { ellipse, line, px, seeded } from '../pixel.mjs';
import { BLOOM, BRASS, CERAMIC, CHROME, CREAM, FOLIAGE, GLASS, IRON, LEATHER, OAK, SLATE, SOIL, WALNUT } from '../env/palette.mjs';
import { elevation } from './architecture.mjs';
import { interiorSprite, plane, vessel } from './interior.mjs';
import { CLAY, GOLD, NAVY, PLUM, PLY, RED, TEAL, books, casework, climbingHolds, paper, stems, studyDesk, table } from './rooms.mjs';
import { box, dot, edge3, mix } from './lib.mjs';

// The shop catalogue's pieces (shared/cafe.ts FURNITURE) that no room fixture already draws. Footprints match the catalogue;
// a quarter-turned copy with no `/r` art is drawn mirrored (src/town/iso.ts artItem).
export const art = [];
const BLUE_INK = '#3b5f9a';
const furniture = (name, w, d, h, draw) => art.push(interiorSprite('f/' + name, w, d, h, (c) => draw(c, w, d, h)));

// ── tables with something on top ───────────────────────────
furniture('readingDesk', 2.6, 1, 22, (c, w, d) => {
  table(c, w, d, 14, WALNUT);
  plane(c, 0.3, 0.2, 1.4, 0.6, 14, mix(WALNUT[1], OAK[2], 0.3)); // leather blotter
  paper(c, 0.6, 0.32, 0.5, 0.36, 14);
  vessel(c, 2.05, 0.4, 14, 3, 2, BRASS, BRASS[3], 1); // banker's lamp
  edge3(c, [2.05, 0.4, 16], [2.05, 0.4, 20], BRASS[2]);
  box(c, 1.85, 0.32, 2.25, 0.48, 19, 22, GLASS.map((g) => mix(g, '#2f7a4a', 0.6)));
});
const gameTop = (name, top, draw, h = 14) => furniture(name, 1.6, 1.2, h, (c, w, d) => { table(c, w, d, 14, top); draw(c, w, d); });
gameTop('gameTable', OAK, (c) => {
  plane(c, 0.45, 0.3, 0.7, 0.6, 14, TEAL[2]); // an open board
  plane(c, 0.52, 0.37, 0.56, 0.46, 14, CREAM[3]);
  for (const [x, y, col] of [[0.6, 0.45, RED], [0.85, 0.7, GOLD], [0.95, 0.5, TEAL]]) dot(c, [x, y, 15], col[2]);
  box(c, 1.25, 0.25, 1.4, 0.4, 14, 16, CERAMIC); // dice
});
gameTop('chessTable', WALNUT, (c) => {
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) plane(c, 0.44 + i * 0.12, 0.24 + j * 0.12, 0.12, 0.12, 14, (i + j) % 2 ? WALNUT[1] : CREAM[3]);
  for (const [x, y, col] of [[0.5, 0.3, CERAMIC[3]], [0.74, 0.3, CERAMIC[3]], [0.98, 0.9, IRON[0]], [1.1, 0.78, IRON[0]]]) {
    const [u, v] = c.P(x, y, 14);
    line(c.img, u, v, u, v - 3, col); px(c.img, u, v - 4, col);
  }
});
gameTop('cardTable', OAK, (c) => {
  plane(c, 0.15, 0.12, 1.3, 0.96, 14, mix(TEAL[1], '#1f5a3a', 0.6)); // green felt
  for (const [x, y] of [[0.35, 0.3], [0.95, 0.25], [0.6, 0.75], [1.15, 0.8]]) plane(c, x, y, 0.16, 0.12, 14, CERAMIC[3]);
  for (const [i, col] of [RED, GOLD, TEAL].entries()) box(c, 0.75, 0.45 + i * 0.1, 0.83, 0.53 + i * 0.1, 14, 16 + i, col); // chip stacks
});
gameTop('jengaTable', OAK, (c) => {
  for (let k = 0; k < 9; k++) { // a block tower, alternate layers turned
    const z = 14 + k * 2;
    if (k % 2) box(c, 0.65, 0.45, 0.95, 0.55, z, z + 2, OAK.map((o) => mix(o, CREAM[3], 0.35)));
    else box(c, 0.75, 0.35, 0.85, 0.65, z, z + 2, OAK.map((o) => mix(o, CREAM[3], 0.35)));
  }
  box(c, 1.15, 0.7, 1.35, 0.78, 14, 15, OAK);
}, 34);
gameTop('puzzleTable', OAK, (c) => {
  plane(c, 0.3, 0.25, 0.8, 0.6, 14, GLASS[2]);
  plane(c, 0.3, 0.25, 0.8, 0.3, 14, FOLIAGE[3]); // a half-done landscape
  const random = seeded(77);
  for (let i = 0; i < 8; i++) plane(c, 1.15 + random() * 0.25, 0.2 + random() * 0.8, 0.08, 0.08, 14, [GLASS[3], FOLIAGE[3], BRASS[3]][i % 3]);
});
gameTop('goTable', OAK, (c) => {
  plane(c, 0.4, 0.2, 0.8, 0.8, 14, mix(OAK[3], BRASS[3], 0.4));
  for (let i = 0; i <= 6; i++) {
    edge3(c, [0.45 + i * 0.117, 0.25, 14], [0.45 + i * 0.117, 0.95, 14], WALNUT[1]);
    edge3(c, [0.45, 0.25 + i * 0.117, 14], [1.15, 0.25 + i * 0.117, 14], WALNUT[1]);
  }
  const random = seeded(19);
  for (let i = 0; i < 9; i++) dot(c, [0.45 + Math.floor(random() * 7) * 0.117, 0.25 + Math.floor(random() * 7) * 0.117, 14.5], i % 2 ? CERAMIC[3] : IRON[0]);
});

furniture('gameShelf', 1.5, 0.6, 40, (c, w, d, h) => books(c, w, d, h, 3, false, true));

// ── study ──────────────────────────────────────────────────
furniture('studyDesk', 1.4, 0.8, 24, (c, w, d, h) => studyDesk(c, w, d, h, 1));
furniture('studyPod', 1.8, 1.1, 30, (c, w, d, h) => {
  box(c, 0, 0, w, 0.12, 0, h, NAVY); // back
  box(c, 0, 0.12, 0.12, d, 0, h, NAVY); // sides, open at the front
  studyDesk(c, w - 0.24, 0.6, 24, 1);
  box(c, w - 0.12, 0.12, w, d, 0, h, NAVY);
  plane(c, 0, 0, w, d, h, NAVY[3]); // acoustic roof
  edge3(c, [0, d, h], [w, d, h], NAVY[4]);
});
furniture('whiteboard', 1.6, 0.4, 36, (c, w, d, h) => {
  for (const x of [0.1, w - 0.16]) { box(c, x, 0.05, x + 0.06, d - 0.05, 0, h - 2, CHROME); box(c, x - 0.06, 0, x + 0.12, d, 0, 1, IRON); }
  box(c, 0.04, 0.17, w - 0.04, 0.23, 10, h, CERAMIC);
  const { band, edge } = elevation(c, 's', 0.23);
  band(0.1, w - 0.1, 12, h - 2, '#eef2f4');
  edge(0.25, 28, 0.7, 30, BLUE_INK); edge(0.25, 25, 0.6, 26, BLUE_INK); // a scribbled plan
  edge(0.85, 20, 1.3, 30, RED[2]); edge(1.3, 30, 1.25, 27, RED[2]);
  box(c, 0.2, 0.23, w - 0.2, 0.3, 10, 11, CHROME); // marker tray
});

// ── gym ────────────────────────────────────────────────────
furniture('boulder', 2, 1.2, 40, (c, w, d, h) => {
  box(c, 0, 0, w, d, 0, h, PLY);
  plane(c, 0.3, 0.3, w - 0.6, d - 0.6, h, CREAM[3]); // padded top
  climbingHolds(c, 's', d, w, 2, h - 1, 515);
  climbingHolds(c, 'e', w, d, 2, h - 1, 516);
});
furniture('holdBin', 0.9, 0.7, 12, (c, w, d) => {
  box(c, 0.05, 0.05, w - 0.05, d - 0.05, 0, 9, SLATE);
  const random = seeded(88);
  for (let i = 0; i < 9; i++) {
    const [u, v] = c.P(0.15 + random() * 0.6, 0.15 + random() * 0.4, 9 + random() * 2);
    const col = [RED, GOLD, TEAL, PLUM, CLAY][i % 5];
    ellipse(c.img, u, v, 2, 1, col[2]); px(c.img, u - 1, v - 1, col[4]);
  }
});
furniture('shoeRack', 1.4, 0.5, 16, (c, w, d, h) => {
  const { band, edge } = casework(c, w, d, h, OAK);
  for (const z of [3, 9]) {
    band(0.06, w - 0.06, z, z + 5, OAK[0]);
    for (let i = 0; i < 4; i++) { // pairs of climbing shoes
      const col = [RED, TEAL, GOLD, PLUM][(i + z) % 4], a = 0.12 + i * 0.32;
      band(a, a + 0.12, z, z + 3, col[2]); band(a + 0.14, a + 0.26, z, z + 3, col[2]);
      edge(a, z + 3, a + 0.26, z + 3, col[4]);
    }
  }
});

// ── plants and soft things ─────────────────────────────────
furniture('cactus', 0.6, 0.6, 22, (c) => {
  vessel(c, 0.3, 0.3, 0, 5, 6, CLAY, SOIL[1], 1);
  const [u, v] = c.P(0.3, 0.3, 6);
  const G = FOLIAGE;
  for (let y = 0; y < 15; y++) { px(c.img, u - 2, v - y, G[2]); px(c.img, u - 1, v - y, G[3]); px(c.img, u, v - y, G[4]); px(c.img, u + 1, v - y, G[3]); }
  for (const [s, y0, len] of [[-1, 6, 5], [1, 9, 4]]) { // arms
    for (let x = 2; x < 5; x++) px(c.img, u + s * x, v - y0, G[3]);
    for (let y = 0; y < len; y++) { px(c.img, u + s * 4, v - y0 - y, G[s < 0 ? 2 : 4]); px(c.img, u + s * 5, v - y0 - y, G[3]); }
  }
  px(c.img, u, v - 16, BLOOM.pink[2]); px(c.img, u - 1, v - 15, BLOOM.pink[1]);
});
furniture('planterBox', 2, 0.6, 20, (c, w, d) => {
  box(c, 0, 0, w, d, 0, 8, OAK);
  plane(c, 0.07, 0.07, w - 0.14, d - 0.14, 8, SOIL[1]);
  const flowers = [BLOOM.pink, BLOOM.yellow, BLOOM.white, BLOOM.violet];
  for (let i = 0; i < 6; i++) stems(c, 0.2 + i * 0.32, 0.3, 8, 640 + i, flowers[i % 4], 11);
  edge3(c, [0, d, 8], [w, d, 8], OAK[4]);
});
furniture('floorCushion', 0.8, 0.8, 5, (c) => {
  const [u, v] = c.P(0.4, 0.4, 0);
  ellipse(c.img, u, v - 2, 11, 5, GOLD[1]);
  ellipse(c.img, u, v - 3, 10, 4, GOLD[3]);
  ellipse(c.img, u - 2, v - 4, 5, 2, GOLD[4]);
  px(c.img, u, v - 3, GOLD[0]); // button
});

// ── wall pieces: anchor (x, 0.9, z) on the back wall; they face +y ──────
const onWall = (name, w, h, draw) => furniture(name, w, 0.1, h, (c) => draw(elevation(c, 's', 0.1), c));
const picture = (name, paint) => onWall(name, 1, 18, ({ band, edge }) => {
  band(0.1, 0.9, 0, 18, BRASS[1]);
  band(0.16, 0.84, 2, 16, CREAM[3]);
  paint(band, edge);
  edge(0.1, 18, 0.9, 18, BRASS[3]);
});
picture('framePrint', (band) => { band(0.3, 0.7, 5, 13, TEAL[2]); band(0.42, 0.58, 8, 11, GOLD[3]); });
picture('frameLandscape', (band, edge) => {
  band(0.2, 0.8, 4, 14, GLASS[3]);
  band(0.2, 0.8, 4, 8, FOLIAGE[3]);
  edge(0.2, 8, 0.45, 12, FOLIAGE[2]); edge(0.45, 12, 0.8, 9, FOLIAGE[2]);
  band(0.6, 0.68, 11, 13, CERAMIC[3]);
});
onWall('wallClock', 0.6, 14, (w, c) => {
  const [u, v] = c.P(0.3, 0.1, 7);
  ellipse(c.img, u, v, 6, 7, WALNUT[1]);
  ellipse(c.img, u, v, 5, 6, CREAM[3]);
  line(c.img, u, v, u, v - 4, IRON[0]); line(c.img, u, v, u + 3, v + 1, IRON[0]);
});
onWall('sconce', 0.4, 16, ({ band }, c) => {
  band(0.14, 0.26, 0, 6, BRASS[2]);
  vessel(c, 0.2, 0.2, 6, 3, 6, CREAM, '#ffe3a0', -1);
});
onWall('jarShelf', 3.2, 16, ({ band, edge }, c) => {
  box(c, 0, 0, 3.2, 0.1, 0, 2, WALNUT); // the board sticks out a little
  for (const x of [0.4, 2.8]) band(x - 0.04, x + 0.04, -4, 0, BRASS[2]);
  const fills = [BRASS, CLAY, FOLIAGE, CREAM, RED, GOLD];
  for (let i = 0; i < 7; i++) {
    const x = 0.25 + i * 0.42, f = fills[i % fills.length];
    vessel(c, x, 0.05, 2, 3, 6 + (i % 3) * 2, GLASS.map((g) => mix(g, f[2], 0.55)), f[1], 0);
    plane(c, x - 0.08, 0.02, 0.16, 0.06, 8 + (i % 3) * 2, WALNUT[2]); // lid
  }
});

// ── table-top pieces: anchor (x, front edge, 14), standing on the table ──
furniture('tablePlant', 0.5, 0.02, 12, (c) => {
  vessel(c, 0.25, 0, 0, 3, 4, CLAY, SOIL[1], 1);
  const [u, v] = c.P(0.25, 0, 4);
  for (const [dx, dy] of [[-4, 4], [-1, 7], [3, 6], [4, 2], [0, 4]]) { line(c.img, u, v, u + dx, v - dy, FOLIAGE[3]); ellipse(c.img, u + dx, v - dy, 2, 1, FOLIAGE[4]); }
});
furniture('deskLamp', 0.5, 0.02, 12, (c) => {
  vessel(c, 0.25, 0, 0, 3, 2, BRASS, BRASS[3], 1);
  edge3(c, [0.25, 0, 2], [0.25, 0, 8], BRASS[2]);
  box(c, 0.07, -0.06, 0.43, 0.06, 8, 12, GLASS.map((g) => mix(g, '#2f7a4a', 0.6)));
});

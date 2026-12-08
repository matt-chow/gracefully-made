import { box, dot, edge3, face, onWall } from './lib.mjs';
import { ellipse, line, px, seeded } from '../pixel.mjs';
import {
  BARK, BLOOM, BRASS, BRICK, CAR_PAINT, CERAMIC, CHROME, CREAM, FABRIC_TEAL, FOLIAGE, GLASS, GRANITE, IRON, LIMESTONE,
  OAK, PAINT_YELLOW, POST_RED, SHOPFRONT_GREEN, SOIL, VERDIGRIS, WARM_LIGHT,
} from '../env/palette.mjs';
import { states } from './states.mjs';

const snowCap = [CHROME[2], CERAMIC[1], CERAMIC[2], CERAMIC[3]];
const cold = (ramp, snow) => snow ? snowCap : ramp;
const groundBox = (c, w, d, z0, z1, ramp, top) => box(c, -w / 2, -d / 2, w / 2, d / 2, z0, z1, ramp, top);
const flat = (c, x0, y0, x1, y1, z, color) => face(c, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], color);

function lamp(c, { lit, snow }) {
  groundBox(c, 0.30, 0.30, 0, 3, IRON);
  groundBox(c, 0.24, 0.24, 3, 9, IRON);
  groundBox(c, 0.12, 0.12, 9, 43, IRON);
  groundBox(c, 0.20, 0.20, 36, 39, IRON);
  groundBox(c, 0.32, 0.32, 42, 44, IRON);
  for (const side of ['s', 'e']) {
    const P = (u, z) => side === 's' ? [u, 0.17, z] : [0.17, u, z];
    face(c, [P(-0.11, 44), P(0.11, 44), P(0.21, 52), P(-0.21, 52)], IRON[2]);
    face(c, [P(-0.07, 45), P(0.06, 45), P(0.13, 51), P(-0.13, 51)],
      lit ? WARM_LIGHT[side === 's' ? 4 : 2] : CREAM[side === 's' ? 2 : 0]);
    edge3(c, P(0.02, 45), P(0.02, 51), BRASS[0]);
  }
  groundBox(c, 0.48, 0.48, 51, 53, IRON, cold(IRON, snow)[3]);
  groundBox(c, 0.30, 0.30, 53, 55, cold(IRON, snow));
  groundBox(c, 0.08, 0.08, 55, 57, BRASS);
}

function bench(c, { snow }, turned) {
  function slat(u0, v0, u1, v1, z0, z1, ramp, top) {
    if (turned) box(c, v0, u0, v1, u1, z0, z1, ramp, top);
    else box(c, u0, v0, u1, v1, z0, z1, ramp, top);
  }
  for (const end of [-0.71, 0.71]) {
    slat(end - 0.07, -0.23, end + 0.07, -0.11, 0, 16, IRON);
    slat(end - 0.07, 0.10, end + 0.07, 0.22, 0, 11, IRON);
  }
  for (const z of [11, 14, 17]) slat(-0.90, -0.23, 0.90, -0.15, z, z + 2, OAK, snow && z === 17 ? CERAMIC[3] : OAK[4]);
  for (const v of [-0.15, -0.02, 0.11]) slat(-0.90, v, 0.90, v + 0.12, 7, 9, OAK, cold(OAK, snow).at(-1));
  for (const end of [-0.71, 0.71]) slat(end - 0.07, -0.18, end + 0.07, 0.22, 11, 12, IRON);
}

/** A bistro chair drawn about its backrest (the sort point, so whoever sits in it lands on the right side of it).
 *  Faces +y (towards the viewer's lower left); `north` turns it to face -y with the backrest nearest the viewer. */
function chair(c, { snow }, north) {
  const s = north ? -1 : 1, y = 0.08 * s;
  for (const dx of [-0.10, 0.10]) for (const dy of [-0.08, 0.08]) edge3(c, [dx, y + dy, 0], [dx, y + dy, dy * s < 0 ? 11 : 5], IRON[2]);
  box(c, -0.13, y - 0.11, 0.13, y + 0.11, 5, 6, OAK, cold(OAK, snow).at(-1));
  box(c, -0.13, -0.03, 0.13, 0.03, 9, 11, SHOPFRONT_GREEN);
}

function bistro(c, { snow }, umbrella) {
  groundBox(c, 0.12, 0.12, 0, 12, IRON);
  flat(c, -0.23, -0.09, 0.23, 0.09, 1, IRON[2]);
  const rim = [[-0.21, -0.32], [0.21, -0.32], [0.32, -0.21], [0.32, 0.21],
    [0.21, 0.32], [-0.21, 0.32], [-0.32, 0.21], [-0.32, -0.21]];
  face(c, rim.map(([x, y]) => [x, y, 11]), OAK[1]);
  face(c, rim.map(([x, y]) => [x, y, 13]), snow && !umbrella ? CERAMIC[3] : CREAM[3]);
  if (!umbrella) return;
  groundBox(c, 0.06, 0.06, 13, 43, OAK);
  const corners = [[-0.66, -0.66], [0.66, -0.66], [0.66, 0.66], [-0.66, 0.66]];
  for (const i of [0, 3, 2, 1]) {
    const [x0, y0] = corners[i];
    const [x1, y1] = corners[(i + 1) % 4];
    const at = (t, z) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z];
    for (let j = 0; j < 4; j++) {
      const cloth = j % 2 ? CREAM : SHOPFRONT_GREEN;
      const lo = j / 4, hi = (j + 1) / 4;
      face(c, [[0, 0, 43], at(lo, 32), at(hi, 32)], cloth[i === 1 ? 1 : 3]);
      face(c, [at(lo, 32), at(hi, 32), at(hi, 30), at(lo, 30)], cloth[i === 1 ? 0 : 2]);
      if (snow) {
        const inside = (t, r) => at(t, 43 - 11 * r).map((n, axis) => axis === 2 ? n : n * r);
        face(c, [[0, 0, 43], inside(lo, 0.71), inside((lo + hi) / 2, 0.81), inside(hi, 0.68)],
          CERAMIC[i === 1 ? 1 : 3]);
      }
    }
  }
  groundBox(c, 0.09, 0.09, 42, 45, BRASS);
}

function planting(c, { snow }, turned, hedge) {
  const [w, d] = turned ? [0.6, hedge ? 3 : 1.8] : [hedge ? 3 : 1.8, 0.6];
  const random = seeded(92);
  if (!hedge) {
    groundBox(c, w - 0.14, d - 0.13, 0, 8, OAK);
    groundBox(c, w, d, 7, 10, OAK);
    flat(c, -w / 2 + 0.11, -d / 2 + 0.09, w / 2 - 0.11, d / 2 - 0.09, 10, SOIL[0]);
    for (const z of [3, 6]) {
      edge3(c, [-w / 2 + 0.08, d / 2 - 0.065, z], [w / 2 - 0.08, d / 2 - 0.065, z], OAK[1]);
      edge3(c, [w / 2 - 0.07, -d / 2 + 0.065, z], [w / 2 - 0.07, d / 2 - 0.065, z], BARK[0]);
    }
  }
  const count = hedge ? 13 : 8;
  for (let i = 0; i < count; i++) {
    const u = (i / (count - 1) - 0.5) * ((turned ? d : w) - 0.5);
    const v = (random() - 0.5) * 0.23;
    const [x, y] = c.P(turned ? v : u, turned ? u : v, hedge ? 8 : 11);
    ellipse(c.img, x, y, hedge ? 6 : 4, hedge ? 7 : 4, FOLIAGE[1]);
    ellipse(c.img, x - 1, y - 2, hedge ? 4 : 3, hedge ? 4 : 2, FOLIAGE[3]);
    if (snow) ellipse(c.img, x - 1, y - 4, hedge ? 4 : 3, 2, CERAMIC[2 + i % 2]);
    else if (!hedge) {
      const bloom = BLOOM[i % 3 === 0 ? 'yellow' : i % 2 ? 'pink' : 'white'];
      ellipse(c.img, x - 1, y - 3, 2, 2, bloom[1]);
      px(c.img, x - 2, y - 4, bloom[2]);
    } else px(c.img, x - 2, y - 4, FOLIAGE[4]);
  }
}

function chess(c, { snow }) {
  function stool(x, y) {
    box(c, x - 0.10, y - 0.10, x + 0.10, y + 0.10, 0, 5, GRANITE);
    box(c, x - 0.15, y - 0.14, x + 0.15, y + 0.14, 5, 7, cold(LIMESTONE, snow));
  }
  stool(0.32, -0.30);
  groundBox(c, 0.24, 0.24, 0, 10, GRANITE);
  groundBox(c, 0.78, 0.78, 9, 12, cold(LIMESTONE, snow));
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const x = (i - 4) * 0.085, y = (j - 4) * 0.085;
    flat(c, x, y, x + 0.085, y + 0.085, 12,
      snow && j < 2 ? CERAMIC[2] : (i + j) % 2 ? LIMESTONE[0] : CREAM[3]);
  }
  for (const [x, y, color] of [[-0.22, 0.19, CREAM[3]], [0.08, -0.22, IRON[2]], [0.22, -0.13, IRON[2]]]) {
    edge3(c, [x, y, 12], [x, y, 15], color);
    if (snow) edge3(c, [x, y, 14], [x, y, 15], CERAMIC[2]);
  }
  stool(-0.30, 0.33);
}

function kiosk(c, { lit, snow }) {
  groundBox(c, 0.74, 0.74, 0, 4, SHOPFRONT_GREEN);
  groundBox(c, 0.66, 0.66, 4, 31, SHOPFRONT_GREEN);
  for (const f of ['s', 'e']) {
    const wall = (u0, u1, z0, z1, color) => onWall(c, f, 0.33, u0, u1, z0, z1, color);
    wall(-0.29, 0.29, 7, 28, BRASS[1]);
    wall(-0.25, 0.25, 8, 27, lit ? WARM_LIGHT[f === 's' ? 4 : 2] : CREAM[f === 's' ? 2 : 1]);
    wall(-0.16, 0.16, 22, 24, POST_RED[2]);
    for (const z of [11, 14, 17]) wall(-0.16, 0.10, z, z + 1, BRASS[1]);
  }
  groundBox(c, 0.81, 0.81, 30, 33, SHOPFRONT_GREEN, cold(SHOPFRONT_GREEN, snow).at(-1));
  groundBox(c, 0.67, 0.67, 33, 35, cold(SHOPFRONT_GREEN, snow));
  groundBox(c, 0.42, 0.42, 35, 37, cold(VERDIGRIS, snow));
  groundBox(c, 0.10, 0.10, 37, 40, BRASS);
}

function shelter(c, { snow }) {
  for (const x of [-1.43, 0, 1.43]) {
    box(c, x - 0.05, -0.49, x + 0.05, -0.39, 0, 32, IRON);
  }
  for (const [x0, x1] of [[-1.40, -0.05], [0.05, 1.40]]) {
    onWall(c, 's', -0.44, x0, x1, 4, 30, GLASS[2]);
    onWall(c, 's', -0.44, x0, x1, 19, 21, GLASS[3]);
    edge3(c, [x0 + 0.12, -0.44, 14], [x0 + 0.60, -0.44, 28], GLASS[3]);
  }
  onWall(c, 'e', 1.43, -0.43, 0.47, 4, 30, GLASS[1]);
  onWall(c, 'e', 1.43, -0.43, 0.47, 19, 21, GLASS[3]);
  box(c, -1.05, -0.40, 0.81, -0.09, 7, 9, OAK);
  for (const x of [-1.43, 1.43]) box(c, x - 0.05, 0.42, x + 0.05, 0.52, 0, 33, IRON);
  groundBox(c, 3.08, 1.14, 32, 35, SHOPFRONT_GREEN, cold(VERDIGRIS, snow).at(-1));
  box(c, -1.45, -0.49, 1.45, 0.28, 35, 38, cold(SHOPFRONT_GREEN, snow));
  onWall(c, 's', 0.57, -1.20, -0.62, 32, 35, CREAM[2]);
}

function statue(c, { snow }) {
  groundBox(c, 1, 1, 0, 3, GRANITE);
  groundBox(c, 0.76, 0.76, 3, 13, LIMESTONE);
  groundBox(c, 0.90, 0.90, 13, 16, cold(LIMESTONE, snow));
  onWall(c, 's', 0.38, -0.20, 0.20, 6, 10, BRASS[1]);
  box(c, -0.17, -0.11, 0.15, 0.16, 16, 21, VERDIGRIS);
  box(c, -0.12, -0.11, 0.12, 0.09, 20, 31, VERDIGRIS);
  box(c, -0.24, -0.14, 0.20, 0.13, 30, 37, VERDIGRIS);
  box(c, -0.10, -0.09, 0.10, 0.13, 36, 43, VERDIGRIS);
  box(c, -0.16, -0.16, 0.16, 0.16, 42, 44, cold(VERDIGRIS, snow));
  box(c, 0.13, 0.07, 0.24, 0.30, 29, 34, BRASS);
  edge3(c, [-0.22, 0.12, 34], [-0.10, 0.26, 25], VERDIGRIS[3]);
}

function hydrant(c, { snow }) {
  groundBox(c, 0.36, 0.36, 0, 2, POST_RED);
  groundBox(c, 0.24, 0.24, 2, 12, POST_RED);
  box(c, -0.10, 0.10, 0.10, 0.23, 6, 10, POST_RED);
  groundBox(c, 0.30, 0.30, 11, 14, PAINT_YELLOW, snow ? CERAMIC[3] : PAINT_YELLOW[2]);
  groundBox(c, 0.12, 0.12, 14, 16, PAINT_YELLOW);
}

function postBox(c, { snow }) {
  groundBox(c, 0.50, 0.50, 0, 3, POST_RED);
  groundBox(c, 0.42, 0.42, 3, 19, POST_RED);
  groundBox(c, 0.50, 0.50, 19, 21, POST_RED, snow ? CERAMIC[2] : POST_RED[3]);
  groundBox(c, 0.33, 0.33, 21, 23, cold(POST_RED, snow));
  onWall(c, 's', 0.21, -0.15, 0.15, 15, 17, POST_RED[0]);
  onWall(c, 's', 0.21, -0.09, 0.09, 10, 13, CREAM[2]);
}

function bin(c, { snow }) {
  groundBox(c, 0.40, 0.40, 0, 14, SHOPFRONT_GREEN);
  for (const u of [-0.13, 0, 0.13]) edge3(c, [u, 0.20, 2], [u, 0.20, 12], SHOPFRONT_GREEN[1]);
  groundBox(c, 0.48, 0.48, 13, 15, IRON, snow ? CERAMIC[3] : IRON[3]);
  flat(c, -0.12, -0.10, 0.12, 0.10, 15, IRON[0]);
}

function bikeRack(c, { snow }) {
  for (const x of [-0.77, -0.25, 0.25, 0.77]) {
    const [a, b, d, e] = [[x, -0.17, 0], [x, -0.17, 9], [x, 0.16, 9], [x, 0.16, 0]];
    edge3(c, a, b, CHROME[1]);
    edge3(c, e, d, CHROME[2]);
    edge3(c, b, d, snow ? CERAMIC[3] : CHROME[2]);
  }
  const bike = (x, z) => [x, 0.11, z];
  for (const x of [-0.57, 0.57]) {
    const [sx, sy] = c.P(...bike(x, 5));
    const rim = [[-5, -1], [-3, -4], [0, -5], [3, -3], [5, 0], [4, 3], [1, 5], [-3, 4]];
    for (let i = 0; i < rim.length; i++) {
      const [ax, ay] = rim[i], [bx, by] = rim[(i + 1) % rim.length];
      line(c.img, sx + ax, sy + ay, sx + bx, sy + by, i < 3 ? CHROME[2] : IRON[2]);
    }
    line(c.img, sx - 3, sy + 1, sx + 3, sy - 1, CHROME[1]);
  }
  for (const [a, b] of [
    [bike(-0.57, 5), bike(-0.23, 11)], [bike(-0.57, 5), bike(0.04, 5)],
    [bike(0.04, 5), bike(-0.23, 11)], [bike(-0.23, 11), bike(0.38, 12)],
    [bike(0.04, 5), bike(0.38, 12)], [bike(0.38, 12), bike(0.57, 5)],
    [bike(0.38, 12), bike(0.33, 16)],
  ]) edge3(c, a, b, VERDIGRIS[3]);
  edge3(c, bike(-0.37, 12), bike(-0.19, 12), OAK[2]);
  edge3(c, [0.30, -0.03, 16], [0.39, 0.19, 16], CHROME[2]);
}

function buckets(c, { snow }) {
  for (const [i, x] of [-0.65, -0.22, 0.22, 0.65].entries()) {
    const y = i % 2 ? 0.10 : -0.08;
    box(c, x - 0.15, y - 0.15, x + 0.15, y + 0.15, 0, 7, CHROME);
    box(c, x - 0.18, y - 0.17, x + 0.18, y + 0.17, 7, 9, CHROME);
    const bloom = BLOOM[['pink', 'yellow', 'violet', 'white'][i]];
    for (const [dx, dy, z] of [[-0.10, -0.03, 14], [0.11, -0.08, 15], [0.03, 0.11, 12]]) {
      const [sx, sy] = c.P(x + dx, y + dy, z);
      edge3(c, [x, y, 8], [x + dx, y + dy, z], FOLIAGE[3]);
      ellipse(c.img, sx, sy, 2, 2, bloom[1]);
      px(c.img, sx - 1, sy - 1, snow ? CERAMIC[3] : bloom[2]);
    }
  }
}

function sign(c, { snow }) {
  const panel = (u, z) => [u, 0.15 - z * 0.009, z];
  face(c, [[-0.22, -0.15, 0], [0.22, -0.15, 0], panel(0.22, 16), panel(-0.22, 16)], OAK[1]);
  face(c, [panel(-0.25, 0), panel(0.25, 0), panel(0.25, 17), panel(-0.25, 17)], OAK[3]);
  face(c, [panel(-0.18, 3), panel(0.18, 3), panel(0.18, 15), panel(-0.18, 15)], IRON[2]);
  for (const [width, z] of [[0.24, 12], [0.16, 9], [0.22, 7]]) edge3(c, panel(-0.12, z), panel(width - 0.12, z), CREAM[2]);
  edge3(c, panel(-0.25, 17), panel(0.25, 17), snow ? CERAMIC[3] : OAK[4]);
}

function crates(c, { snow }) {
  function crate(x0, y0, x1, y1, z0, z1, exposed) {
    box(c, x0, y0, x1, y1, z0, z1, OAK, exposed && snow ? CERAMIC[3] : OAK[4]);
    for (let z = z0 + 2; z < z1; z += 3) {
      edge3(c, [x0, y1, z], [x1, y1, z], OAK[1]);
      edge3(c, [x1, y0, z], [x1, y1, z], BARK[0]);
    }
    edge3(c, [x0 + 0.06, y1, z0 + 1], [x1 - 0.06, y1, z1 - 1], OAK[3]);
  }
  crate(-0.40, -0.40, 0.40, 0.40, 0, 10, true);
  crate(-0.33, -0.32, 0.20, 0.25, 10, 18, true);
}

function dumpster(c, { snow }) {
  groundBox(c, 1.49, 0.72, 0, 13, SHOPFRONT_GREEN);
  for (const x of [-0.60, -0.31, 0, 0.31, 0.60]) edge3(c, [x, 0.36, 2], [x, 0.36, 12], SHOPFRONT_GREEN[3]);
  groundBox(c, 1.60, 0.80, 13, 16, IRON, snow ? CERAMIC[3] : SHOPFRONT_GREEN[3]);
  edge3(c, [0, -0.36, 16], [0, 0.38, 16], snow ? CERAMIC[1] : IRON[2]);
  onWall(c, 's', 0.36, -0.14, 0.14, 7, 10, CREAM[2]);
}

function crashPad(c, { snow }) {
  const blue = CAR_PAINT[3];
  groundBox(c, 1.8, 1, 0, 7, blue, snow ? CERAMIC[2] : blue[3]);
  edge3(c, [0, -0.46, 7], [0, 0.46, 7], snow ? CHROME[2] : blue[1]);
  edge3(c, [-0.87, 0.50, 5], [0.87, 0.50, 5], blue[4]);
  onWall(c, 's', 0.50, 0.22, 0.45, 2, 4, IRON[1]);
}

function fountain(c, { snow }) {
  groundBox(c, 4, 4, 0, 5, GRANITE);
  flat(c, -1.82, -1.82, 1.82, 1.82, 5, GLASS[2]);
  const stone = cold(LIMESTONE, snow);
  box(c, -2, -2, 2, -1.78, 5, 8, stone);
  box(c, -2, -1.78, -1.78, 2, 5, 8, stone);
  edge3(c, [-1.68, -1.69, 5], [1.67, -1.69, 5], GLASS[1]);
  edge3(c, [-1.69, -1.68, 5], [-1.69, 1.67, 5], GLASS[1]);
  for (const [x, y, length] of [[-1.1, 0.6, 0.6], [0.7, -0.8, 0.55], [-0.9, -0.75, 0.48], [0.25, 1.18, 0.7], [1.07, 0.40, 0.40]]) {
    edge3(c, [x, y, 5], [x + length, y - length, 5], GLASS[3]);
  }
  groundBox(c, 0.62, 0.62, 5, 10, GRANITE);
  groundBox(c, 0.32, 0.32, 10, 19, LIMESTONE);
  groundBox(c, 1.36, 1.36, 18, 21, stone);
  flat(c, -0.57, -0.57, 0.57, 0.57, 21, GLASS[3]);
  groundBox(c, 0.25, 0.25, 21, 31, LIMESTONE);
  for (const [x, y, width] of [[-0.52, 0.13, 0.16], [0.19, -0.48, 0.23], [0.18, 0.40, 0.24]]) {
    edge3(c, [x, y, 21], [x + width, y - width, 21], GLASS[4]);
  }
  for (const direction of [-1, 1]) {
    const [x, y] = c.P(0, 0, 31);
    line(c.img, x, y, x + 3 * direction, y - 5, CERAMIC[3]);
    line(c.img, x + 3 * direction, y - 5, x + 6 * direction, y - 4, CERAMIC[3]);
    line(c.img, x + 6 * direction, y - 4, x + 9 * direction, y + 2, GLASS[4]);
    line(c.img, x + 9 * direction, y + 2, x + 11 * direction, y + 8, GLASS[3]);
    line(c.img, x + 9 * direction, y + 9, x + 13 * direction, y + 9, GLASS[4]);
  }
  box(c, -2, 1.78, 2, 2, 5, 8, stone);
  box(c, 1.78, -1.78, 2, 1.78, 5, 8, stone);
  for (let i = -1.5; i < 2; i += 0.5) {
    edge3(c, [i, 1.78, 8], [i, 2, 8], stone[1]);
    edge3(c, [1.78, i, 8], [2, i, 8], stone[1]);
  }
}

function lanterns(c, { lit, snow }) {
  const path = Array.from({ length: 9 }, (_, i) => [0, -1 + i / 4, 54 - 5 * Math.sin(Math.PI * i / 8)]);
  for (let i = 1; i < path.length; i++) edge3(c, path[i - 1], path[i], IRON[2]);
  for (const i of [1, 3, 5, 7]) {
    const [, y, z] = path[i];
    groundLantern(y, z);
  }
  function groundLantern(y, z) {
    box(c, -0.07, y - 0.07, 0.07, y + 0.07, z - 6, z - 1, BRASS);
    const [x, py] = c.P(0, y, z - 4);
    px(c.img, x, py, lit ? WARM_LIGHT[4] : CREAM[2]);
    px(c.img, x, py + 1, lit ? WARM_LIGHT[3] : CREAM[0]);
    box(c, -0.10, y - 0.10, 0.10, y + 0.10, z - 2, z, IRON, snow ? CERAMIC[3] : IRON[3]);
  }
}

const lit = { '@lit': { lit: true } };
const snow = { '@snow': { snow: true } };

function bollard(c, { snow }) {
  groundBox(c, 0.26, 0.26, 0, 2, IRON);
  groundBox(c, 0.17, 0.17, 2, 11, IRON);
  groundBox(c, 0.19, 0.19, 8, 10, BRASS);
  groundBox(c, 0.22, 0.22, 10, 12, IRON, snow ? CERAMIC[3] : IRON[4]);
}

function flowerCluster(c, x, y, z, radius, bloom, snow) {
  const [sx, sy] = c.P(x, y, z);
  ellipse(c.img, sx, sy, radius, radius - 1, FOLIAGE[1]);
  ellipse(c.img, sx - 1, sy - 1, radius - 1, radius - 2, FOLIAGE[3]);
  px(c.img, sx, sy - 2, bloom[1]);
  px(c.img, sx - 1, sy - 3, snow ? CERAMIC[3] : bloom[2]);
  px(c.img, sx + 1, sy - 2, snow ? CERAMIC[1] : bloom[1]);
}

function flowerPot(c, { snow }) {
  const [x, y] = c.P(0, 0, 0);
  ellipse(c.img, x, y - 2, 4, 2, BRICK[1]);
  ellipse(c.img, x, y - 4, 5, 4, BRICK[3]);
  ellipse(c.img, x, y - 7, 6, 3, BRICK[2]);
  ellipse(c.img, x - 1, y - 8, 5, 2, BRICK[4]);
  ellipse(c.img, x, y - 8, 4, 1, SOIL[0]);
  flowerCluster(c, -0.14, 0, 11, 3, BLOOM.pink, snow);
  flowerCluster(c, 0.13, -0.07, 12, 3, BLOOM.yellow, snow);
  flowerCluster(c, 0, 0.14, 11, 3, BLOOM.white, snow);
}

function topiary(c, { snow }) {
  groundBox(c, 0.56, 0.56, 0, 7, OAK);
  for (const x of [-0.15, 0.05, 0.22]) edge3(c, [x, 0.28, 1], [x, 0.28, 6], OAK[2]);
  groundBox(c, 0.64, 0.64, 6, 9, OAK, snow ? CERAMIC[2] : OAK[4]);
  flat(c, -0.23, -0.23, 0.23, 0.23, 9, SOIL[1]);
  groundBox(c, 0.10, 0.10, 9, 17, BARK);
  const [x, y] = c.P(0, 0, 19);
  ellipse(c.img, x, y, 8, 7, FOLIAGE[1]);
  ellipse(c.img, x - 1, y - 1, 7, 6, FOLIAGE[2]);
  for (const [dx, dy, r] of [[-4, -2, 3], [0, -4, 3], [3, -1, 3], [-2, 2, 3], [2, 3, 2]]) {
    ellipse(c.img, x + dx, y + dy, r, r - 1, FOLIAGE[3]);
  }
  ellipse(c.img, x - 2, y - 4, 4, 2, snow ? CERAMIC[2] : FOLIAGE[4]);
  ellipse(c.img, x - 3, y - 5, 2, 1, snow ? CERAMIC[3] : FOLIAGE[5]);
}

function planterCube(c, { snow }) {
  groundBox(c, 0.64, 0.64, 0, 7, LIMESTONE);
  groundBox(c, 0.70, 0.70, 6, 8, LIMESTONE, snow ? CERAMIC[2] : LIMESTONE[4]);
  flat(c, -0.27, -0.27, 0.27, 0.27, 8, SOIL[0]);
  flowerCluster(c, -0.15, -0.12, 10, 4, BLOOM.violet, snow);
  flowerCluster(c, 0.17, -0.09, 10, 4, BLOOM.pink, snow);
  flowerCluster(c, -0.16, 0.22, 9, 4, BLOOM.white, snow);
  edge3(c, [0.12, 0.35, 8], [0.22, 0.35, 3], FOLIAGE[2]);
  dot(c, [0.19, 0.35, 5], BLOOM.pink[1]);
  dot(c, [0.09, 0.35, 7], FOLIAGE[4]);
}

function noticeBoard(c, { snow }) {
  for (const x of [-0.52, 0.52]) box(c, x - 0.06, -0.10, x + 0.06, 0.04, 0, 26, OAK);
  box(c, -0.60, -0.08, 0.60, 0.08, 9, 25, OAK);
  const front = (x0, x1, z0, z1, color) => onWall(c, 's', 0.08, x0, x1, z0, z1, color);
  front(-0.52, 0.52, 11, 24, BRASS[2]);
  for (const [x, z, width, height, color] of [
    [-0.45, 17, 0.22, 5, CREAM[3]], [-0.16, 18, 0.19, 5, BLOOM.pink[2]],
    [0.12, 15, 0.30, 7, VERDIGRIS[4]], [-0.37, 12, 0.21, 4, BLOOM.yellow[2]],
    [-0.07, 12, 0.17, 3, CERAMIC[2]],
  ]) {
    front(x, x + width, z, z + height, color);
    dot(c, [x + width / 2, 0.08, z + height - 1], OAK[1]);
  }
  groundBox(c, 1.38, 0.48, 25, 28, SHOPFRONT_GREEN, snow ? CERAMIC[2] : SHOPFRONT_GREEN[4]);
  box(c, -0.64, -0.22, 0.64, 0.03, 28, 30, SHOPFRONT_GREEN, snow ? CERAMIC[3] : SHOPFRONT_GREEN[4]);
}

function flowerCart(c, { snow }) {
  const wheel = (y) => {
    rim(c, (u, z) => [u - 0.12, y, z + 5], 0.23, 5, IRON[2], OAK[2]);
    edge3(c, [-0.26, y, 2], [0.02, y, 8], OAK[3]);
    edge3(c, [-0.27, y, 5], [0.03, y, 5], OAK[3]);
    dot(c, [-0.12, y, 5], BRASS[2]);
  };
  wheel(-0.33);
  box(c, 0.34, -0.13, 0.45, 0.13, 0, 7, OAK);
  box(c, -0.68, -0.29, 0.47, 0.29, 6, 11, OAK, snow ? CERAMIC[2] : OAK[4]);
  edge3(c, [-0.68, 0.29, 8], [0.47, 0.29, 8], OAK[1]);
  for (const y of [-0.23, 0.23]) edge3(c, [0.42, y, 9], [0.72, y, 14], OAK[3]);
  edge3(c, [0.72, -0.23, 14], [0.72, 0.23, 14], snow ? CERAMIC[3] : OAK[4]);
  wheel(0.33);
  for (const [x, y, bloom] of [[-0.46, -0.10, BLOOM.yellow], [0.24, -0.09, BLOOM.violet], [-0.15, 0.10, BLOOM.pink]]) {
    box(c, x - 0.12, y - 0.12, x + 0.12, y + 0.12, 11, 16, CHROME);
    flowerCluster(c, x, y, 18, 4, bloom, snow);
  }
}

function bookReturn(c, { snow }) {
  groundBox(c, 0.65, 0.51, 0, 2, IRON);
  groundBox(c, 0.61, 0.47, 2, 16, SHOPFRONT_GREEN);
  groundBox(c, 0.68, 0.54, 16, 18, SHOPFRONT_GREEN, snow ? CERAMIC[3] : SHOPFRONT_GREEN[4]);
  onWall(c, 's', 0.235, -0.23, 0.23, 10, 15, BRASS[2]);
  onWall(c, 's', 0.235, -0.19, 0.19, 11, 13, IRON[0]);
  onWall(c, 's', 0.235, -0.14, 0.14, 4, 8, SHOPFRONT_GREEN[1]);
  edge3(c, [-0.08, 0.235, 6], [0.08, 0.235, 6], CREAM[2]);
}

function streetSign(c, { snow }) {
  groundBox(c, 0.20, 0.20, 0, 2, IRON);
  groundBox(c, 0.09, 0.09, 2, 40, CHROME, snow ? CERAMIC[3] : CHROME[3]);
  for (const [side, lo, hi, z] of [['e', -0.59, 0.47, 28], ['s', -0.46, 0.65, 34]]) {
    const blade = (a, b, low, high, color) => onWall(c, side, 0.05, a, b, low, high, color);
    blade(lo, hi, z, z + 6, snow ? CERAMIC[3] : CERAMIC[2]);
    blade(lo + 0.06, hi - 0.06, z + 1, z + 5, SHOPFRONT_GREEN[side === 's' ? 3 : 2]);
    const point = (u) => side === 's' ? [u, 0.05, z + 3] : [0.05, u, z + 3];
    edge3(c, point(lo + 0.16), point(hi - 0.23), CREAM[2]);
  }
}

function chalkBucket(c, { snow }) {
  const [x, y] = c.P(0, 0, 0);
  ellipse(c.img, x, y - 2, 3, 2, CHROME[1]);
  ellipse(c.img, x, y - 4, 4, 2, CHROME[2]);
  ellipse(c.img, x - 1, y - 5, 3, 1, snow ? CERAMIC[3] : CERAMIC[2]);
  px(c.img, x, y - 6, CERAMIC[3]);
  px(c.img, x + 2, y - 3, snow ? CERAMIC[2] : CHROME[0]);
}

function padStack(c, { snow }) {
  for (const [i, ramp] of [CAR_PAINT[3], FABRIC_TEAL, POST_RED].entries()) {
    const w = 1.06 - i * 0.07, d = 0.66 - i * 0.04, z = i * 4;
    groundBox(c, w, d, z, z + 4, ramp, i === 2 && snow ? CERAMIC[2] : ramp.at(-1));
    edge3(c, [-w / 2 + 0.05, d / 2, z + 1], [w / 2 - 0.05, d / 2, z + 1], ramp[1]);
    onWall(c, 's', d / 2, -0.10, 0.10, z + 1, z + 2, IRON[0]);
  }
  edge3(c, [0.07, -0.26, 12], [0.07, 0.26, 12], snow ? CERAMIC[1] : POST_RED[1]);
}

// Sample a circle in the wheel's vertical plane, then project each segment.
function rim(c, point, width, height, dark, light, snow) {
  const ring = Array.from({ length: 16 }, (_, i) => {
    const angle = i * Math.PI / 8;
    return point(width * Math.cos(angle), height * Math.sin(angle));
  });
  ring.forEach((p, i) => {
    const color = i >= 2 && i <= 5 ? (snow ? CERAMIC[3] : light) : dark;
    edge3(c, p, ring[(i + 1) % ring.length], color);
  });
}

function bicycle(c, { snow }, turned, paint) {
  const point = (u, z, v = 0) => turned ? [v, u, z] : [u, v, z];
  const tube = (a, b, color) => edge3(c, point(...a), point(...b), color);
  const rear = [-0.51, 5], front = [0.51, 5], crank = [-0.02, 5];
  const saddle = [-0.22, 12], head = [0.35, 13];
  for (const [u, z] of [rear, front]) {
    rim(c, (du, dz) => point(u + du, z + dz), 0.28, 5, IRON[1], CHROME[2], snow);
    tube([u - 0.17, z - 1], [u + 0.17, z + 1], CHROME[1]);
  }
  for (const [a, b] of [[rear, saddle], [rear, crank], [crank, saddle], [crank, head], [head, front]]) tube(a, b, paint[2]);
  tube(saddle, head, snow ? CERAMIC[2] : paint[3]);
  tube([-0.32, 13], [-0.15, 13], snow ? CERAMIC[3] : OAK[1]);
  tube(head, [0.32, 16], CHROME[2]);
  tube([0.30, 16, -0.12], [0.38, 16, 0.13], snow ? CERAMIC[3] : CHROME[2]);
  dot(c, point(...crank), CHROME[2]);
}

function newsBox(c, { snow }) {
  groundBox(c, 0.52, 0.41, 0, 2, IRON);
  groundBox(c, 0.14, 0.14, 2, 7, IRON);
  groundBox(c, 0.53, 0.45, 7, 20, POST_RED);
  groundBox(c, 0.58, 0.49, 20, 22, POST_RED, snow ? CERAMIC[3] : POST_RED[3]);
  onWall(c, 's', 0.225, -0.21, 0.21, 11, 19, IRON[2]);
  onWall(c, 's', 0.225, -0.15, 0.13, 12, 18, CREAM[3]);
  edge3(c, [-0.12, 0.225, 16], [0.09, 0.225, 16], SHOPFRONT_GREEN[2]);
  edge3(c, [-0.12, 0.225, 14], [0.05, 0.225, 14], CREAM[0]);
  dot(c, [0.19, 0.225, 9], BRASS[3]);
}

export const streetDetails = [
  ...states('bollard', bollard, snow, [4, 3]),
  ...states('flowerPot', flowerPot, snow, [6, 3]),
  ...states('topiary', topiary, snow, [7, 4]),
  ...states('planterCube', planterCube, snow, [8, 4]),
  ...states('noticeBoard', noticeBoard, snow, [11, 4]),
  ...states('flowerCart', flowerCart, snow, [13, 5]),
  ...states('bookReturn', bookReturn, snow, [7, 4]),
  ...states('streetSign', streetSign, snow, [4, 3]),
  ...states('chalkBucket', chalkBucket, snow, [4, 2]),
  ...states('padStack', padStack, snow, [10, 5]),
  ...['bicycle', 'bicycleY'].flatMap((name) => {
    const paint = [POST_RED, VERDIGRIS, CAR_PAINT[3]];
    const turned = name === 'bicycleY';
    const variant = (suffix, ramp) => states(name + suffix, (c, o) => bicycle(c, o, turned, ramp), snow, [12, 4]);
    return [...variant('', paint[0]), ...paint.flatMap((ramp, i) => variant('/' + i, ramp))];
  }),
  ...states('newsBox', newsBox, snow, [6, 4]),
];

export const art = [
  ...states('lamp', lamp, { ...lit, ...snow }, [7, 4]),
  ...states('bench', (c, o) => bench(c, o, false), snow, [16, 6]),
  ...states('benchY', (c, o) => bench(c, o, true), snow, [16, 6]),
  ...states('table', (c, o) => bistro(c, o, false), snow, [10, 6]),
  ...states('umbrella', (c, o) => bistro(c, o, true), snow, [12, 7]),
  ...states('chair', (c, o) => chair(c, o, false), snow, [5, 3]),
  ...states('chairN', (c, o) => chair(c, o, true), snow, [5, 3]),
  ...states('planter', (c, o) => planting(c, o, false, false), snow, [16, 6]),
  ...states('planterY', (c, o) => planting(c, o, true, false), snow, [16, 6]),
  ...states('hedge', (c, o) => planting(c, o, false, true), snow, [23, 9]),
  ...states('hedgeY', (c, o) => planting(c, o, true, true), snow, [23, 9]),
  ...states('chess', chess, snow, [12, 7]),
  ...states('kiosk', kiosk, { ...lit, ...snow }, [11, 6]),
  ...states('shelter', shelter, snow, [24, 10]),
  ...states('statue', statue, snow, [12, 8]),
  ...states('hydrant', hydrant, snow, [6, 4]),
  ...states('postBox', postBox, snow, [7, 4]),
  ...states('bin', bin, snow, [7, 4]),
  ...states('bikeRack', bikeRack, snow, [15, 6]),
  ...states('buckets', buckets, snow, [15, 6]),
  ...states('sign', sign, snow, [6, 4]),
  ...states('crates', crates, snow, [10, 5]),
  ...states('dumpster', dumpster, snow, [14, 7]),
  ...states('crashPad', crashPad, snow, [17, 7]),
  ...states('spout', fountain, snow),
  ...states('lanterns', lanterns, { ...lit, ...snow }),
  ...streetDetails,
];

import { BUILDINGS, DOORS } from '../../shared/townMap.ts';
import { px } from '../pixel.mjs';
import {
  AWNING_RED, BRASS, BRICK, CERAMIC, CREAM, IRON, LIMESTONE,
  OAK, POST_RED, SHOPFRONT_GREEN, SLATE, WARM_LIGHT,
} from '../env/palette.mjs';
import { AWNING_DEPTH, awning, brickWall, door, dormer, elevation, flowers, glazing, projectingTrim, roofCourses, shutter, wallPoint } from './architecture.mjs';
import { box, edge3, face, mix } from './lib.mjs';
import { states } from './states.mjs';

const { x, y, w, d, h } = BUILDINGS.find(({ id }) => id === 'cafe');
const doors = DOORS.filter(({ zone }) => zone === 'cafe');
const paints = [SHOPFRONT_GREEN, SLATE, [AWNING_RED[0], ...POST_RED], BRASS, IRON];
const stripes = [AWNING_RED, SHOPFRONT_GREEN.slice(0, 4), SLATE.slice(0, 4), BRASS.slice(0, 4)];
// The stock finish has softer highlights than a freshly selected finish.
const stockPaint = SHOPFRONT_GREEN.map((color, i) => i === 4 ? mix(color, SHOPFRONT_GREEN[3], 0.20) : color);
const stockStripe = AWNING_RED.map((color, i) => i >= 2 ? mix(color, AWNING_RED[i - 1], 0.16) : color);

// Small lettering marks laid into the fascia in wall coordinates.
const letters = [
  ['111', '100', '101', '111'], ['110', '101', '110', '101'], ['010', '101', '111', '101'],
  ['111', '100', '100', '111'], ['111', '110', '100', '111'], ['111', '110', '100', '100'],
  ['101', '101', '101', '111'], ['100', '100', '100', '111'], ['100', '100', '100', '111'],
  ['101', '101', '010', '010'], [], ['101', '111', '101', '101'], ['010', '101', '111', '101'],
  ['110', '101', '101', '110'], ['111', '110', '100', '111'],
];

function fascia(c, side, at, lit) {
  const color = lit ? WARM_LIGHT[3] : BRASS[3];
  for (const [i, letter] of letters.entries()) for (const [row, bits] of letter.entries()) {
    for (const [col, mark] of [...bits].entries()) {
      if (mark === '1') {
        const offset = 1.59 + i * 0.254 + col * 0.0625;
        const u = side === 's' ? offset : d - offset;
        const z = 42 - row;
        const [sx, sy] = c.P(...wallPoint(side, at, u, z));
        px(c.img, sx, sy, color);
      }
    }
  }
}

function shop(c, side, at, width, centre, paint, { lit, shut }) {
  const sun = side === 's';
  const { band, edge } = elevation(c, side, at);
  band(0, width, 1, 42, paint[sun ? 2 : 1]);
  band(0, width, 34, 44, paint[1]);
  for (const z of [5, 30, 35, 43]) edge(0, z, width, z, paint[sun ? 4 : 3]);
  for (const u of [0.04, 1.42, 2.72, 4.16, 5.56, width - 0.18]) {
    band(u, u + 0.13, 3, 33, paint[sun ? 3 : 2]);
    edge(u + 0.12, 3, u + 0.12, 33, paint[0]);
    band(u - 0.02, u + 0.15, 29, 33, paint[sun ? 4 : 3]);
  }
  const bays = [0.20, 1.55, 4.32, 5.72];
  for (const u of bays) {
    glazing(c, side, at, u, 1.03, 9, 21, { lit, transomOnly: true, frame: paint, display: true });
    band(u + 0.06, u + 0.98, 3, 8, paint[0]);
    band(u + 0.13, u + 0.90, 4, 7, paint[sun ? 3 : 2]);
  }
  door(c, side, at, centre, paint, lit);
  if (shut) {
    for (const [u, span, bottom, top] of [...bays.map((u) => [u + 0.13, 0.77, 11, 23]), [centre - 0.47, 0.94, 2, 21]]) {
      shutter(c, side, at, u, span, bottom, top);
    }
  }
  fascia(c, side, at, lit);
}

function masonry(c, side, at, width, { lit, snow }) {
  const sun = side === 's';
  const { band, edge } = elevation(c, side, at);
  brickWall(c, side, at, width, 42, h);
  for (let z = 45; z < h - 6; z += 5) {
    for (const u of [0, width - 0.42]) band(u, u + (z % 2 ? 0.42 : 0.29), z, z + 3, LIMESTONE[sun ? 3 : 2]);
  }
  for (const z of [48, 75]) {
    for (const [i, u] of [0.77, 2.30, 3.82, 5.36].entries()) {
      glazing(c, side, at, u, 0.92, z, 13, { lit: lit && (i + z + (sun ? 0 : 1)) % 3 !== 0 });
      band(u - 0.06, u + 0.98, z + 13, z + 15, LIMESTONE[sun ? 3 : 2]);
      band(u + 0.37, u + 0.54, z + 13, z + 16, LIMESTONE[sun ? 4 : 3]);
      projectingTrim(c, side, at, u - 0.12, u + 1.02, z - 2, z, LIMESTONE, 0.16, snow ? CERAMIC[3] : LIMESTONE[4]);
      if (z === 48 || i % 2 === 0) flowers(c, side, at + 0.03, u, z - 1, snow);
    }
  }
  edge(0, 69, width, 69, LIMESTONE[sun ? 2 : 1]);
}

function mansard(c, { lit, snow }) {
  const eave = -0.25, apron = w - eave;
  const shoulder = 0.79, shoulderEnd = w - shoulder;
  const ridge = 1.81, ridgeEnd = w - ridge;
  const breakHeight = h + 48, crown = h + 64;
  const P = (side, u, at, z) => wallPoint(side, at, u, z);
  box(c, eave, eave, apron, apron, h - 3, h, LIMESTONE);
  function slope(side, low, high, bottom, top, light, upper) {
    const p = (u, t) => P(side, u, low + (high - low) * t, bottom + (top - bottom) * t);
    const near = (t) => low + (high - low) * t;
    const far = (t) => w - near(t);
    face(c, [p(far(0), 0), p(near(0), 0), p(near(1), 1), p(far(1), 1)], snow && upper ? CERAMIC[light ? 3 : 2] : SLATE[light ? 3 : 2]);
    roofCourses(c, p, far, near, upper ? 4 : 10, SLATE, light, snow && upper);
    if (snow && !upper) {
      face(c, [p(far(1), 1), p(near(1), 1), p(near(0.82) - 0.04, 0.82), p(4.5, 0.91),
        p(3.7, 0.84), p(2.1, 0.93), p(far(0.89) + 0.05, 0.89)], CERAMIC[light ? 3 : 2]);
    }
  }
  box(c, ridge, ridge, ridgeEnd, ridgeEnd, crown - 2, crown, SLATE, snow ? CERAMIC[3] : SLATE[4]);
  for (const side of ['s', 'e']) {
    slope(side, shoulderEnd, ridgeEnd, breakHeight, crown, side === 's', true);
    slope(side, apron, shoulderEnd, h, breakHeight, side === 's', false);
    edge3(c, P(side, shoulder, shoulderEnd, breakHeight), P(side, shoulderEnd, shoulderEnd, breakHeight), SLATE[4]);
  }
  for (const [cx, cy] of [[2.05, 1.9], [4.63, 2.65]]) {
    box(c, cx, cy, cx + 0.48, cy + 0.55, crown - 2, crown + 13, BRICK);
    for (const z of [crown + 3, crown + 8]) {
      edge3(c, [cx, cy + 0.55, z], [cx + 0.48, cy + 0.55, z], BRICK[2]);
    }
    box(c, cx - 0.06, cy - 0.07, cx + 0.54, cy + 0.61, crown + 12, crown + 14, LIMESTONE, snow ? CERAMIC[3] : LIMESTONE[4]);
    box(c, cx + 0.10, cy + 0.14, cx + 0.36, cy + 0.40, crown + 14, crown + 17, BRICK, BRICK[0]);
  }
  for (const side of ['s', 'e']) {
    for (const [i, u] of [1.22, 3.05, 4.92].entries()) {
      const at = apron - 0.13, z = h + 9, width = 0.87;
      dormer(c, side, at, u, z, width, { lit: lit && i !== 1, snow });
    }
    edge3(c, P(side, ridge, ridgeEnd, crown + 2), P(side, ridgeEnd, ridgeEnd, crown + 2), BRASS[1]);
    for (let u = ridge; u <= ridgeEnd + 0.01; u += 0.28) {
      const tip = P(side, u, ridgeEnd, crown + 5);
      edge3(c, P(side, u, ridgeEnd, crown), tip, BRASS[2]);
      const [sx, sy] = c.P(...tip);
      px(c.img, sx, sy, BRASS[3]);
    }
  }
}

function blade(c, lit) {
  const at = w - 0.29;
  edge3(c, [at, d, 53], [at, d + 0.91, 53], IRON[3]);
  edge3(c, [at, d, 57], [at, d + 0.91, 53], IRON[2]);
  projectingTrim(c, 'e', at - 0.07, d + 0.23, d + 0.91, 40, 52, OAK, 0.09);
  const { band, edge } = elevation(c, 'e', at + 0.03);
  band(d + 0.25, d + 0.88, 41, 51, BRASS[2]);
  band(d + 0.30, d + 0.83, 42, 50, SHOPFRONT_GREEN[1]);
  const motif = lit ? WARM_LIGHT[4] : CREAM[3];
  band(d + 0.41, d + 0.67, 45, 48, motif);
  edge(d + 0.36, 47, d + 0.45, 47, motif);
  edge(d + 0.35, 44, d + 0.76, 44, motif);
}

function cafe(c, options) {
  const { paint, stripe, lit, snow } = options;
  const timber = paints[paint] ?? stockPaint;
  const cloth = stripes[stripe] ?? stockStripe;
  box(c, 0, 0, w, d, 0, h, BRICK);
  for (const { face: side, x: dx, y: dy } of doors) {
    const at = side === 's' ? d : w, width = side === 's' ? w : d;
    masonry(c, side, at, width, options);
    shop(c, side, at, width, side === 's' ? dx - x : dy - y, timber, options);
  }
  for (const side of ['s', 'e']) awning(c, side, side === 's' ? d : w, 0.1, 7, 38, cloth);
  const east = w + AWNING_DEPTH, south = d + AWNING_DEPTH;
  face(c, [[w, d, 38], [w, south, 32], [east, south, 32]], cloth[3]);
  face(c, [[w, d, 38], [east, south, 32], [east, d, 32]], cloth[2]);
  edge3(c, [w, south, 31], [east, south, 31], cloth[2]);
  edge3(c, [east, d, 31], [east, south, 31], cloth[1]);
  edge3(c, [w, d, 38], [east, south, 32], CREAM[2]);
  blade(c, lit);
  mansard(c, { lit, snow });
}

export const art = states('bld/cafe', cafe, {
  '@lit': { lit: true },
  '@snow': { snow: true },
  '@shut': { shut: true },
  ...Object.fromEntries(paints.map((_, paint) => [`/paint/${paint}`, { paint }])),
  ...Object.fromEntries(stripes.map((_, stripe) => [`/awning/${stripe}`, { stripe }])),
});

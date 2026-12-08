import { BUILDINGS, DOORS, HANGBOARD } from '../../shared/townMap.ts';
import {
  AWNING_RED, BLOOM, BRASS, BRICK_BROWN, CAR_PAINT, CERAMIC, CHROME, CREAM, FABRIC_TEAL,
  GLASS, IRON, LIMESTONE, PAINT_WHITE, POST_RED, SANDSTONE, SHOPFRONT_GREEN, SLATE, WARM_LIGHT,
} from '../env/palette.mjs';
import {
  archedWindow, awning, bays, brickWall, BUILDING_Z, buildingStates, door, elevation, flowers, glazing,
  projectingTrim, shutter, wallPoint,
} from './architecture.mjs';
import { box, dot, edge3, face, mix } from './lib.mjs';
import { roof } from './roofs.mjs';

const green = SHOPFRONT_GREEN;
const teal = [...FABRIC_TEAL, '#82b7a7'];
const mustard = CAR_PAINT[2];
const steel = CAR_PAINT[7];
const cream = ['#675950', ...CREAM];
const oxblood = [AWNING_RED[0], AWNING_RED[1], '#733b45', '#95504b', '#b76a5b'];
const siding = [IRON[2], SLATE[3], steel[1], steel[2], steel[3]];
const white = [...CHROME.slice(0, 2), ...PAINT_WHITE];

function shell(c, b, material, trim, pattern, drawWall) {
  box(c, 0, 0, b.w, b.d, 0, b.h, material);
  for (const side of ['s', 'e']) {
    const south = side === 's';
    const at = south ? b.d : b.w, span = south ? b.w : b.d;
    const shade = south ? 0 : 1;
    const wall = elevation(c, side, at);
    pattern(wall, span, shade, side, at);
    wall.band(0, span, 0, 4, material[1 - shade]);
    wall.edge(0, 5, span, 5, material[3 - shade]);
    drawWall({ ...wall, side, at, span, shade,
      window: (u, width, z, height, opts) => glazing(c, side, at, u, width, z, height, opts),
      trim: (u, v, bottom, top, ramp = trim, depth = 0.12) => projectingTrim(c, side, at, u, v, bottom, top, ramp, depth),
    });
    wall.band(0, span, b.h - 5, b.h, trim[2 - shade]);
    wall.edge(0, b.h - 5, span, b.h - 5, trim[4 - shade]);
  }
}

function entry(c, b, options, frame) {
  const mapped = DOORS.find((d) => d.zone === b.zone);
  const u = mapped ? mapped.x - b.x : b.w / 2;
  const at = mapped ? mapped.y - b.y : b.d;
  door(c, 's', at, u, frame, options.lit);
  if (options.shut) shutter(c, 's', at, u - 0.50, 1, 2, 22);
  return u;
}

function gameNight(c, b, options) {
  const { lit, shut, snow } = options;
  shell(c, b, teal, mustard, ({ edge }, span, shade) => {
    for (let z = 43; z < b.h; z += 5) edge(0, z, span, z, mix(teal[3 - shade], teal[1], 0.25));
  }, ({ side, at, span, shade, band, edge, window, trim }) => {
    band(0, span, 4, 39, teal[2 - shade]);
    band(0, span, 32, 42, teal[1]);
    for (const z of [32, 41, 48]) edge(0, z, span, z, mustard[3 - shade]);
    const south = side === 's';
    const displays = south ? [0.36, 4.62] : [0.38, 2.63, 4.88];
    for (const [i, u] of displays.entries()) {
      window(u, 1.98, 8, 22, { frame: mustard, panes: 3, lit, transomOnly: true });
      band(u + 0.14, u + 1.84, 11, 13, teal[4 - shade]);
      for (const [j, color] of [POST_RED[3], mustard[4], CERAMIC[3]].entries()) {
        const p = u + 0.22 + j * 0.56, z = 14 + (i + j) % 2 * 3;
        band(p, p + 0.26, z, z + 4, color);
        dot(c, wallPoint(side, at, p + 0.07, z + 1), IRON[2]);
        dot(c, wallPoint(side, at, p + 0.19, z + 3), IRON[2]);
      }
      trim(u - 0.05, u + 2.03, 6, 8, mustard);
      if (shut) shutter(c, side, at, u + 0.13, 1.72, 10, 24);
    }
    for (const u of bays(span, 3, 1.1)) {
      window(u, 1.1, 51, 14, { lit, frame: mustard });
      trim(u - 0.07, u + 1.17, 49, 51, mustard);
    }
    if (south) {
      entry(c, b, options, mustard);
      awning(c, side, at, 0.16, span - 0.16, 33, teal.slice(0, 4));
    }
  });
  roof(c, b, options, { tile: oxblood, trim: mustard, wall: teal, rise: 32 });
  const ridge = b.d / 2, cap = b.h + 44;
  box(c, 1.17, ridge - 0.27, 1.69, ridge + 0.29, b.h + 26, cap, BRICK_BROWN);
  box(c, 1.11, ridge - 0.33, 1.75, ridge + 0.35, cap - 2, cap, BRICK_BROWN,
    snow ? CERAMIC[3] : BRICK_BROWN[4]);
  const x = b.w - 0.57;
  edge3(c, [x, b.d, 48], [x, b.d + 1.08, 48], IRON[3]);
  edge3(c, [x, b.d, 52], [x, b.d + 1.08, 48], IRON[2]);
  projectingTrim(c, 'e', x - 0.09, b.d + 0.28, b.d + 1.06, 34, 47, mustard, 0.11);
  const { band, edge } = elevation(c, 'e', x + 0.025);
  band(b.d + 0.34, b.d + 1, 35, 46, teal[1]);
  const gold = lit ? WARM_LIGHT[4] : mustard[4];
  band(b.d + 0.59, b.d + 0.77, 42, 44, gold);
  band(b.d + 0.44, b.d + 0.90, 39, 42, gold);
  for (const u of [b.d + 0.49, b.d + 0.75]) edge(u, 37, u + 0.10, 40, gold);
  if (snow) edge3(c, [x, b.d + 0.28, 47], [x, b.d + 1.06, 47], CERAMIC[3]);
}

function library(c, b, options) {
  shell(c, b, SANDSTONE, LIMESTONE, ({ edge }, span, shade) => {
    for (let z = 8; z < b.h; z += 7) {
      edge(0, z, span, z, mix(SANDSTONE[3 - shade], SANDSTONE[1], 0.25));
      for (let u = z % 2 ? 0.55 : 1.10; u < span; u += 1.05) {
        edge(u, z, u, z + 6, mix(SANDSTONE[3 - shade], SANDSTONE[1], 0.20));
      }
    }
  }, ({ side, at, span, shade, band, trim }) => {
    const south = side === 's';
    for (const [i, u] of bays(span, south ? 7 : 4, 0.99).entries()) {
      if (south && i === 3) continue;
      archedWindow(c, side, at, u, 0.99, 14, 32, { lit: options.lit && i % 4 !== 1 });
      archedWindow(c, side, at, u, 0.99, 65, 26, { lit: options.lit && i % 4 !== 2 });
    }
    trim(0, span, 54, 57);
    trim(0, span, 95, 98);
    for (let z = 8; z < 94; z += 7) for (const u of [0, span - 0.32]) band(u, u + 0.32, z, z + 4, LIMESTONE[3 - shade]);
  });
  const mapped = DOORS.find(({ zone }) => zone === b.zone);
  const u = mapped.x - b.x, at = mapped.y - b.y;
  const bay = elevation(c, 's', at + 0.34);
  box(c, u - 1.25, at, u + 1.25, at + 0.32, 31, 93, LIMESTONE);
  for (const x of [u - 1.25, u + 1.00]) box(c, x, at, x + 0.25, at + 0.32, 4, 31, LIMESTONE);
  entry(c, b, options, oxblood);
  // Open passage between the two pilasters to the mapped door plane.
  for (const x of [u - 1.14, u + 0.83]) {
    box(c, x, at + 0.26, x + 0.31, at + 0.52, 4, 50, LIMESTONE);
    for (const z of [5, 8, 47, 50]) box(c, x - 0.07, at + 0.23, x + 0.38, at + 0.59, z, z + 2, LIMESTONE);
  }
  box(c, u - 1.44, at, u + 1.44, at + 0.84, 0, 2, LIMESTONE);
  box(c, u - 1.34, at, u + 1.34, at + 0.57, 2, 4, LIMESTONE);
  const p = (x, z) => [x, at + 0.58, z];
  face(c, [p(u - 1.38, 51), p(u, 65), p(u + 1.38, 51)], SANDSTONE[2]);
  edge3(c, p(u - 1.38, 51), p(u, 65), LIMESTONE[4]);
  edge3(c, p(u, 65), p(u + 1.38, 51), LIMESTONE[3]);
  edge3(c, p(u - 1.38, 51), p(u + 1.38, 51), LIMESTONE[4]);
  bay.band(u - 0.85, u + 0.85, 69, 70, SANDSTONE[2]);
  bay.band(u - 0.85, u + 0.85, 89, 90, SANDSTONE[2]);
  bay.band(u - 0.36, u + 0.36, 74, 86, LIMESTONE[2]);
  bay.band(u - 0.26, u + 0.26, 76, 84, CERAMIC[3]);
  bay.band(u - 0.15, u + 0.15, 75, 85, CERAMIC[3]);
  bay.edge(u, 80, u - 0.02, 84, IRON[2]);
  bay.edge(u, 80, u + 0.17, 79, IRON[2]);
  roof(c, b, options, { dormers: true, rise: 29 });
}

function lounge(c, b, options) {
  shell(c, b, steel, white, ({ edge }, span, shade) => {
    for (const z of [5, 33, 61, 81]) edge(0, z, span, z, steel[1 - shade]);
    for (let u = 0.25; u < span; u += 0.95) edge(u, 5, u, b.h - 6, steel[2 - shade]);
  }, ({ side, span, shade, band, edge, window }) => {
    for (const z of [35, 62, 82]) {
      band(0, span, z, z + 3, white[4 - shade]);
      edge(0, z, span, z, steel[1]);
    }
    const south = side === 's';
    for (const [i, u] of bays(span, 3, south ? 1.9 : 1.65).entries()) {
      const width = south ? 1.9 : 1.65;
      for (const z of [40, 67]) {
        window(u, width, z, z === 40 ? 19 : 13, { lit: options.lit, frame: steel, panes: 4 });
        edge(u + 0.17, z + 3, u + width - 0.17, z + 3, GLASS[3 - shade]);
      }
      if (side === 'e' || i !== 1) window(u, width, 7, 25, { lit: options.lit, frame: steel, panes: 3 });
    }
    if (south) entry(c, b, options, steel);
  });
  roof(c, b, options, { trim: white });
  box(c, 1.4, 1.35, 4.18, 2.95, b.h + 2, b.h + 15, steel, options.snow ? CERAMIC[3] : steel[4]);
  const vents = elevation(c, 's', 2.95);
  for (let z = b.h + 6; z < b.h + 14; z += 2) vents.edge(1.58, z, 3.99, z, steel[0]);
  for (const x of [1.82, 2.75, 3.68]) box(c, x, 1.78, x + 0.35, 2.18, b.h + 15, b.h + 17, SLATE);
}

function florist(c, b, options) {
  shell(c, b, cream, green, (wall, span, shade, side, at) => {
    brickWall(c, side, at, span, 0, 9, BRICK_BROWN);
    wall.edge(0, 39, span, 39, cream[2 - shade]);
  }, ({ side, at, span, shade, band, window, trim }) => {
    const south = side === 's';
    for (const u of bays(span, 3, 0.95)) {
      window(u, 0.95, 45, 13, { lit: options.lit, frame: green });
      flowers(c, side, at, u, 45, options.snow);
    }
    for (const u of south ? [0.30, 3.93] : [0.47, 2.20, 3.93]) {
      const width = south ? 1.74 : 1.35;
      window(u, width, 10, 22, { lit: options.lit, frame: green, panes: 3 });
      band(u + 0.1, u + width - 0.1, 8, 11, green[2 - shade]);
      flowers(c, side, at, u + 0.13, 13, options.snow);
      if (south) flowers(c, side, at, u + 0.7, 9, options.snow);
      trim(u - 0.04, u + width + 0.04, 7, 9);
    }
    if (south) {
      entry(c, b, options, green);
      awning(c, side, at, 0.17, span - 0.17, 36, green.slice(0, 4));
    }
  });
  roof(c, b, options, { tile: BRICK_BROWN, trim: green, wall: cream, rise: 35 });
}

function gym(c, b, options) {
  shell(c, b, siding, mustard, ({ edge, band }, span, shade, side, at) => {
    brickWall(c, side, at, span, 0, 11, BRICK_BROWN);
    for (let u = 0.12; u < span - 0.05; u += 0.31) {
      edge(u, 11, u, b.h - 6, mix(siding[3 - shade], siding[0], 0.32));
      edge(u + 0.07, 12, u + 0.07, b.h - 6, siding[4 - shade]);
    }
    band(0, span, 11, 14, mustard[2 - shade]);
  }, ({ side, at, span, shade, band, window, trim }) => {
    for (const [i, u] of bays(span, side === 's' ? 3 : 6, 1.95).entries()) {
      window(u, 1.95, 76, 14, { lit: options.lit && i % 3 !== 1, frame: IRON, panes: 4 });
      trim(u - 0.06, u + 2.01, 73, 76, mustard);
    }
    if (side === 'e') {
      for (const u of bays(span, 4, 2.1)) window(u, 2.1, 31, 22, { lit: options.lit, frame: IRON, panes: 4 });
      return;
    }
    band(0.28, 2.59, 1, 43, mustard[3 - shade]);
    band(0.40, 2.47, 0, 40, IRON[1]);
    shutter(c, side, at, 0.46, 1.95, options.shut ? 2 : 9, 39, steel);
    entry(c, b, options, mustard);
    const x = HANGBOARD.x - b.x, y = HANGBOARD.y - b.y;
    const left = x - HANGBOARD.w / 2, right = x + HANGBOARD.w / 2;
    const k = 1 / BUILDING_Z; // the pull-up bar stays at reach height for people
    for (const u of [left, right - 0.12]) box(c, u, y, u + 0.12, y + 0.32, 40 * k, 48 * k, IRON);
    box(c, left, y + 0.23, right, y + 0.36, 42 * k, 45 * k, BRASS);
    const colors = [POST_RED, CAR_PAINT[1], mustard, BLOOM.violet, CAR_PAINT[5]];
    for (const [i, [u, z]] of [[4.7, 51], [5.21, 60], [5.83, 54], [6.16, 66], [6.8, 55], [7.3, 63],
      [7.87, 52], [8.39, 61], [8.54, 69], [4.78, 67], [7.35, 70], [5.65, 68]].entries()) {
      const ramp = colors[i % colors.length];
      projectingTrim(c, side, at, u, u + (i % 2 ? 0.21 : 0.31), z, z + 3, ramp, 0.10);
    }
  });
  roof(c, b, options, { trim: mustard, wall: siding });
}

const painters = { gamenight: gameNight, library, lounge, florist, gym };
export const art = BUILDINGS.filter(({ id }) => painters[id]).flatMap((b) =>
  buildingStates(`bld/${b.id}`, b, (c, options) => painters[b.id](c, b, options), {
    '@lit': { lit: true }, '@snow': { snow: true }, ...(b.zone && { '@shut': { shut: true } }),
  }));

import { box, canvas, edge3, face, mix, onWall } from './lib.mjs';
import { ellipse, px, seeded } from '../pixel.mjs';
import { BLOOM, BRASS, BRICK, BRICK_BROWN, CERAMIC, CREAM, FOLIAGE, GLASS, LIMESTONE, OAK, SLATE, WARM_LIGHT } from '../env/palette.mjs';

import { states } from './states.mjs';

export const wallPoint = (side, at, u, z) => side === 's' ? [u, at, z] : [at, u, z];

/** Coordinates are in tiles along the wall and pixels above grade. */
export function elevation(c, side, at) {
  return {
    band: (u0, u1, z0, z1, color) => onWall(c, side, at, u0, u1, z0, z1, color),
    edge: (u0, z0, u1, z1, color) => edge3(c, wallPoint(side, at, u0, z0), wallPoint(side, at, u1, z1), color),
  };
}

export function brickWall(c, side, at, width, lower, upper, brick = BRICK) {
  const { band, edge } = elevation(c, side, at);
  const sun = side === 's';
  const random = seeded(sun ? 157 : 267);
  const clay = brick[sun ? 3 : 2];
  const shade = mix(clay, brick[sun ? 2 : 1], 0.40);
  const glint = mix(clay, sun ? brick[4] : BRICK_BROWN[3], 0.57);
  band(0, width, lower, upper, clay);
  for (let z = lower; z < upper; z += 4) {
    for (let u = ((z - lower) % 8 === 0 ? -0.19 : 0); u < width; u += 0.38) {
      const start = Math.max(0, u), end = Math.min(u + 0.34, width);
      const tone = random();
      if (end <= start) continue;
      if (tone < 0.30) band(start, end, z, Math.min(upper, z + 3), shade);
      if (tone > 0.72) edge(start, z + 2, end, z + 2, glint);
      if (u > 0) edge(u, z, u, z + 2, shade);
      if (tone > 0.40) edge(start, z, end, z, shade);
    }
  }
}

export function glazing(c, side, at, u, width, sill, height, {
  lit, transomOnly = false, frame = LIMESTONE, panes = 2, display = false,
} = {}) {
  const { band, edge } = elevation(c, side, at);
  const sun = side === 's', top = sill + height;
  band(u, u + width, sill, top, frame[sun ? 3 : 2]);
  band(u + 0.08, u + width - 0.08, sill + 1, top - 2, frame[0]);
  const glass = lit && !transomOnly ? WARM_LIGHT : GLASS;
  band(u + 0.14, u + width - 0.14, sill + 3, top - 3, glass[sun ? 2 : 1]);
  if (lit && transomOnly) band(u + 0.14, u + width - 0.14, top - 7, top - 3, WARM_LIGHT[sun ? 3 : 2]);
  if (display) {
    band(u + 0.15, u + width - 0.15, sill + 4, sill + 6, OAK[sun ? 2 : 1]);
    for (const [dx, dh] of [[0.23, 3], [0.39, 2], [width - 0.29, 4]]) {
      band(u + dx, u + dx + 0.09, sill + 6, sill + 6 + dh, CREAM[sun ? 2 : 1]);
    }
  }
  edge(u + 0.19, top - 6, u + 0.37, top - 6, (lit ? WARM_LIGHT : glass)[sun ? 4 : 3]);
  for (let i = 1; i < panes; i++) {
    const mullion = u + width * i / panes;
    edge(mullion, sill + 1, mullion, top - 2, frame[sun ? 2 : 1]);
  }
  edge(u + 0.1, top - 7, u + width - 0.1, top - 7, frame[sun ? 2 : 1]);
}

export const AWNING_DEPTH = 0.58;

export function awning(c, side, at, left, right, height, stripe) {
  const P = (u, depth, z) => wallPoint(side, at + depth, u, z);
  const count = 14;
  for (let i = 0; i < count; i++) {
    const a = left + (right - left) * i / count;
    const b = left + (right - left) * (i + 1) / count;
    const cloth = i % 2 ? CREAM : stripe;
    const shade = side === 's' ? 0 : 1;
    const depth = AWNING_DEPTH;
    face(c, [P(a, 0, height), P(b, 0, height), P(b, depth, height - 6), P(a, depth, height - 6)], cloth[3 - shade]);
    face(c, [P(a, depth, height - 6), P(b, depth, height - 6), P(b, depth, height - 8),
      P(b - 0.08, depth, height - 9), P(a + 0.07, depth, height - 9), P(a, depth, height - 8)], cloth[2 - shade]);
    edge3(c, P(a + 0.03, 0.20, height - 2), P(a + 0.03, depth - 0.08, height - 5), cloth[2 - shade]);
  }
}

export function shutter(c, side, at, u, width, bottom, top, ramp = SLATE) {
  const { band, edge } = elevation(c, side, at);
  const shade = side === 's' ? 0 : 1;
  band(u, u + width, bottom, top, ramp[3 - shade]);
  for (let z = bottom + 2; z < top - 1; z += 3) {
    edge(u, z, u + width, z, ramp[1]);
    edge(u + 0.06, z + 1, u + width - 0.06, z + 1, ramp[4 - shade]);
  }
}

export function projectingTrim(c, side, at, u0, u1, z0, z1, ramp, depth, top) {
  if (side === 's') box(c, u0, at, u1, at + depth, z0, z1, ramp, top);
  else box(c, at, u0, at + depth, u1, z0, z1, ramp, top);
}

export function flowers(c, side, at, u, z, snow) {
  projectingTrim(c, side, at, u - 0.08, u + 0.91, z - 3, z, OAK, 0.19);
  for (let i = 0; i < 5; i++) {
    const [sx, sy] = c.P(...wallPoint(side, at + 0.11, u + i * 0.18, z + 1));
    ellipse(c.img, sx, sy, 2, 2, FOLIAGE[i % 2 + 2]);
    const bloom = i % 2 ? BLOOM.pink : BLOOM.yellow;
    px(c.img, sx - 1, sy - 1, snow ? CERAMIC[3] : bloom[1]);
    px(c.img, sx, sy - 2, snow ? CERAMIC[2] : bloom[2]);
  }
}

export function door(c, side, at, centre, paint, lit) {
  const { band, edge } = elevation(c, side, at);
  const sun = side === 's';
  band(centre - 0.65, centre + 0.65, 0, 30, paint[sun ? 3 : 2]);
  band(centre - 0.55, centre + 0.55, 1, 29, paint[0]);
  glazing(c, side, at, centre - 0.48, 0.96, 9, 19, { lit, transomOnly: true, frame: OAK });
  band(centre - 0.43, centre + 0.43, 2, 8, paint[sun ? 2 : 1]);
  edge(centre, 1, centre, 11, paint[0]);
  for (const u of [centre - 0.11, centre + 0.11]) edge(u, 8, u, 11, BRASS[3]);
  projectingTrim(c, side, at, centre - 0.59, centre + 0.59, 0, 2, LIMESTONE, 0.20);
}


export function roofCourses(c, p, left, right, rows, ramp, light, snow) {
  const slate = ramp[light ? 3 : 2];
  for (let r = 0; r < rows; r++) {
    const t = (r + 0.25) / rows, t1 = (r + 0.81) / rows;
    const muted = snow ? mix(CERAMIC[light ? 3 : 2], CERAMIC[1], 0.25) : mix(slate, ramp[0], 0.22);
    for (let u = left(t1) + 0.08 + (r % 2) * 0.24; u < right(t1) - 0.11; u += 0.51) {
      const end = Math.min(u + 0.45, right(t1) - 0.05);
      edge3(c, p(u, t), p(end, t), muted);
      if ((r + Math.round(u * 2)) % 4 === 0 && !(snow)) {
        face(c, [p(u, t), p(end, t), p(end, t1), p(u, t1)], mix(slate, ramp[4], 0.19));
      }
    }
  }
}

export function dormer(c, side, at, u, z, width, { lit, snow }) {
  const P = (faceSide, along, plane, height) => wallPoint(faceSide, plane, along, height);
  projectingTrim(c, side, at - 0.65, u, u + width, z, z + 16, LIMESTONE, 0.65);
  const roof = [P(side, u - 0.09, at + 0.06, z + 15), P(side, u + width / 2, at + 0.06, z + 22),
    P(side, u + width + 0.09, at + 0.06, z + 15)];
  face(c, roof, LIMESTONE[side === 's' ? 3 : 2]);
  face(c, [roof[1], P(side, u + width / 2, at - 0.57, z + 26),
    P(side, u + width + 0.09, at - 0.57, z + 19), roof[2]], snow ? CERAMIC[2] : SLATE[2]);
  edge3(c, roof[0], roof[1], snow ? CERAMIC[3] : LIMESTONE[4]);
  edge3(c, roof[1], roof[2], snow ? CERAMIC[2] : SLATE[2]);
  glazing(c, side, at + 0.01, u + 0.07, width - 0.14, z + 1, 14, { lit });
  projectingTrim(c, side, at, u - 0.05, u + width + 0.05, z, z + 2, LIMESTONE, 0.12, snow ? CERAMIC[3] : LIMESTONE[4]);
}

export function archedWindow(c, side, at, u, width, sill, height, options = {}) {
  const { band, edge } = elevation(c, side, at);
  const shade = side === 's' ? 0 : 1;
  const frame = options.frame ?? LIMESTONE;
  const top = sill + height;
  const cap = (inset, z, color) => {
    const p = (f, y) => wallPoint(side, at, u + inset + (width - inset * 2) * f, y);
    face(c, [p(0, z - 5), p(0.10, z - 2), p(0.29, z), p(0.71, z), p(0.90, z - 2),
      p(1, z - 5), p(1, z - 8), p(0, z - 8)], color);
  };
  glazing(c, side, at, u, width, sill, height - 5, options);
  cap(0, top, frame[3 - shade]);
  cap(0.14, top - 2, (options.lit ? WARM_LIGHT : GLASS)[2 - shade]);
  edge(u + width / 2, top - 2, u + width / 2, top - 8, frame[2 - shade]);
  band(u + width * 0.43, u + width * 0.57, top - 1, top + 2, frame[4 - shade]);
  projectingTrim(c, side, at, u - 0.09, u + width + 0.09, sill - 2, sill, frame, 0.12);
}

/** Buildings are drawn in design px and stretched this much upward, so storeys stand tall over the street characters. */
export const BUILDING_Z = 1.4;

export function buildingStates(name, b, paint, variants) {
  const ox = Math.ceil((b.d + 2) * 16), up = Math.ceil((b.h + 105) * BUILDING_Z);
  return states(name, paint, variants, undefined,
    () => canvas(ox + Math.ceil((b.w + 2) * 16), up + (b.w + b.d) * 8 + 27, ox, up, BUILDING_Z));
}

export function bays(span, count, width) {
  return Array.from({ length: count }, (_, i) => (i + 0.5) * span / count - width / 2);
}


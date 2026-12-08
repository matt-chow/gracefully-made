import {
  AWNING_RED, BRASS, BRICK, BRICK_BROWN, CERAMIC, CREAM, GRANITE, IRON,
  LIMESTONE, SANDSTONE, SHOPFRONT_GREEN, SLATE, VERDIGRIS,
} from '../env/palette.mjs';
import { archedWindow, bays, brickWall, buildingStates, door, elevation, glazing, projectingTrim } from './architecture.mjs';
import { box, edge3, face, mix } from './lib.mjs';
import { roof } from './roofs.mjs';

// Width and depth are logical tiles. Heights are eave heights in pixels.
export const blocks = [
  { w: 5, d: 6, h: 78, roof: 'gable-x', kind: 'terrace', wall: BRICK, frame: LIMESTONE },
  { w: 6, d: 5, h: 82, roof: 'hip', kind: 'bank', wall: LIMESTONE, frame: LIMESTONE },
  { w: 5, d: 5, h: 71, roof: 'hip', kind: 'pub', wall: BRICK_BROWN, frame: SHOPFRONT_GREEN, tile: VERDIGRIS },
  { w: 4, d: 5, h: 87, roof: 'flat', kind: 'church', wall: SANDSTONE, frame: LIMESTONE },
  { w: 6, d: 5, h: 64, roof: 'gable-y', kind: 'hall', wall: SANDSTONE, frame: BRICK_BROWN },
  { w: 7, d: 7, h: 99, roof: 'flat', kind: 'warehouse', wall: BRICK, frame: SLATE },
  { w: 6, d: 6, h: 93, roof: 'mansard', kind: 'apartments', wall: SANDSTONE, frame: LIMESTONE },
  { w: 4, d: 7, h: 78, roof: 'gable-y', kind: 'steps', wall: BRICK, frame: LIMESTONE, tile: BRICK_BROWN },
  { w: 7, d: 4, h: 70, roof: 'flat', kind: 'commercial', wall: BRICK_BROWN, frame: AWNING_RED },
  { w: 6, d: 6, h: 101, roof: 'flat', kind: 'commercial', wall: SANDSTONE, frame: VERDIGRIS },
  { w: 5, d: 6, h: 70, roof: 'mansard', kind: 'apartments', wall: BRICK_BROWN, frame: LIMESTONE },
  { w: 5, d: 7, h: 91, roof: 'gable-y', kind: 'steps', wall: BRICK_BROWN, frame: SANDSTONE, tile: SLATE },
  { w: 6, d: 7, h: 79, roof: 'gable-x', kind: 'terrace', wall: BRICK_BROWN, frame: SANDSTONE, tile: BRICK },
  { w: 7, d: 5, h: 92, roof: 'flat', kind: 'warehouse', wall: BRICK_BROWN, frame: GRANITE },
].map((b, i) => ({ ...b, name: `bg/${i}` }));

function tower(c, b, options) {
  const { w, d, h, wall } = b;
  box(c, -0.1, -0.1, w + 0.1, d + 0.1, h - 3, h + 3, LIMESTONE, options.snow ? CERAMIC[3] : LIMESTONE[4]);
  box(c, 0.66, 1, w - 0.66, d - 1, h + 3, h + 24, wall);
  archedWindow(c, 's', d - 1, w / 2 - 0.52, 1.04, h + 5, 16, options);
  archedWindow(c, 'e', w - 0.66, d / 2 - 0.52, 1.04, h + 5, 16, options);
  const z = h + 24;
  const top = [w / 2, d / 2, z + 15];
  face(c, [[0.52, d - 0.86, z], [w - 0.52, d - 0.86, z], top], options.snow ? CERAMIC[3] : VERDIGRIS[3]);
  face(c, [[w - 0.52, d - 0.86, z], [w - 0.52, 0.86, z], top], options.snow ? CERAMIC[2] : VERDIGRIS[2]);
  edge3(c, top, [w / 2, d / 2, z + 19], BRASS[3]);
}

function steppedGable(c, b, options) {
  const { w, d, h, wall } = b;
  for (let i = 0; i < 5; i++) {
    const inset = 0.16 + i * w * 0.088;
    const z = h + i * 5;
    box(c, inset, d - 0.06, w - inset, d + 0.17, z, z + 5, wall, options.snow ? CERAMIC[3] : b.frame[4]);
    edge3(c, [inset, d + 0.17, z + 4], [w - inset, d + 0.17, z + 4], b.frame[3]);
  }
  glazing(c, 's', d + 0.18, w / 2 - 0.38, 0.76, h + 3, 14, { lit: options.lit, frame: b.frame });
}

function backdrop(c, b, { lit, snow }) {
  const { w, d, h, wall, frame, kind } = b;
  const shop = kind === 'pub' || kind === 'commercial';
  const brick = wall === BRICK || wall === BRICK_BROWN;
  const arched = ['bank', 'church', 'hall', 'warehouse'].includes(kind);
  box(c, 0, 0, w, d, 0, h, wall);
  for (const side of ['s', 'e']) {
    const south = side === 's', span = south ? w : d, at = south ? d : w;
    const shade = south ? 0 : 1;
    const { band, edge } = elevation(c, side, at);
    if (brick) brickWall(c, side, at, span, 0, h, wall);
    else for (let z = 7; z < h; z += kind === 'bank' ? 6 : 8) {
      edge(0, z, span, z, mix(wall[south ? 3 : 1], wall[0], 0.23));
      for (let u = (z % 3 + 1) * 0.26; u < span; u += 1.05) edge(u, z, u, Math.min(h, z + 5), wall[2 - shade]);
    }
    band(0, span, 0, 5, wall[1 - shade]);
    const count = Math.max(2, Math.round(span / (kind === 'warehouse' ? 1.8 : 1.5)));
    const width = kind === 'church' ? 0.73 : kind === 'warehouse' ? 1.16 : 0.88;
    for (const [i, u] of bays(span, count, width).entries()) {
      const glow = lit && (i + shade + w) % 3 !== 0;
      for (let z = shop ? 42 : 38; z + 20 < h; z += 23) {
        if (arched) archedWindow(c, side, at, u, width, z, kind === 'church' ? 19 : 17, { frame, lit: glow });
        else {
          glazing(c, side, at, u, width, z, 15, { frame, lit: glow });
          projectingTrim(c, side, at, u - 0.1, u + width + 0.1, z - 2, z, LIMESTONE, 0.13);
        }
      }
      if (south && i === Math.floor(count / 2)) continue;
      if (shop) {
        const display = Math.min(span / count - 0.11, 1.43);
        glazing(c, side, at, u + (width - display) / 2, display, 7, 24, { frame, lit: glow, panes: 3, display: true });
      } else if (arched) archedWindow(c, side, at, u, width, 9, 24, { frame, lit: glow });
      else glazing(c, side, at, u, width, 10, 20, { frame, lit: glow });
    }
    if (south) door(c, side, at, (Math.floor(count / 2) + 0.5) * span / count, frame, lit);
    if (shop) {
      band(0, span, 31, 39, frame[2 - shade]);
      edge(0, 31, span, 31, frame[0]);
      for (let u = 0.3; u < span - 0.32; u += 0.4) {
        band(u, u + 0.16, 34, 36, lit ? BRASS[4] : CREAM[2 - shade]);
      }
    } else projectingTrim(c, side, at, 0, span, 32, 35, frame, 0.13);
    projectingTrim(c, side, at, 0, span, h - 7, h - 4, frame, 0.16);
    for (let u = 0.17; u < span - 0.15; u += 0.34) band(u, u + 0.12, h - 9, h - 6, frame[2 - shade]);
    if (kind === 'bank') {
      for (const u of [0.12, span - 0.26]) band(u, u + 0.14, 6, h - 8, LIMESTONE[4 - shade]);
      if (south) {
        const centre = (Math.floor(count / 2) + 0.5) * span / count;
        for (const u of [centre - 0.84, centre + 0.62]) {
          projectingTrim(c, side, at, u, u + 0.22, 2, 32, LIMESTONE, 0.2);
          projectingTrim(c, side, at, u - 0.04, u + 0.26, 28, 32, LIMESTONE, 0.23);
        }
        const left = [centre - 0.94, at + 0.24, 32], right = [centre + 0.94, at + 0.24, 32];
        const peak = [centre, at + 0.24, 40];
        face(c, [left, peak, right], SANDSTONE[2]);
        edge3(c, left, peak, LIMESTONE[4]);
        edge3(c, peak, right, LIMESTONE[3]);
      }
    }
  }
  const options = { lit, snow };
  if (kind === 'church') tower(c, b, options);
  else roof(c, b, options, {
    tile: b.tile, trim: kind === 'pub' ? SHOPFRONT_GREEN : frame, wall,
    rise: kind === 'steps' ? 25 : kind === 'apartments' ? 29 : 26,
    dormers: kind === 'apartments',
  });
  if (kind === 'steps') steppedGable(c, b, options);
  if (kind === 'pub') {
    const x = w - 0.24;
    edge3(c, [x, d, 48], [x, d + 0.75, 48], IRON[2]);
    projectingTrim(c, 'e', x - 0.06, d + 0.15, d + 0.73, 37, 47, BRASS, 0.1);
    const { band } = elevation(c, 'e', x + 0.05);
    band(d + 0.22, d + 0.66, 38, 46, SHOPFRONT_GREEN[1]);
    band(d + 0.34, d + 0.54, 40, 44, lit ? BRASS[4] : CREAM[2]);
  }
  if (kind === 'warehouse' || kind === 'commercial') {
    const top = h + 2;
    box(c, w - 1.5, 0.7, w - 0.8, 1.42, top, top + 13, BRICK_BROWN, snow ? CERAMIC[3] : BRICK_BROWN[4]);
    box(c, w - 1.57, 0.63, w - 0.73, 1.49, top + 12, top + 14, GRANITE, snow ? CERAMIC[3] : GRANITE[4]);
  }
}

export const art = blocks.flatMap((b) => {
  const entries = buildingStates(b.name, b, (c, options) => backdrop(c, b, options), {
    '@lit': { lit: true }, '@snow': { snow: true },
  });
  entries[0].foot = [b.w, b.d];
  return entries;
});

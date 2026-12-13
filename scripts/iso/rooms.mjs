import { ellipse, line, polygon, px, seeded } from '../pixel.mjs';
import {
  BLOOM, BRASS, BRICK, CERAMIC, CHROME, CONCRETE, CREAM, FABRIC_TEAL, FOLIAGE, GLASS,
  IRON, LEATHER, LIMESTONE, OAK, SHOPFRONT_GREEN as GREEN, SLATE, SOIL, WALNUT,
} from '../env/palette.mjs';
import { elevation, wallPoint } from './architecture.mjs';
import { foliage, interiorSprite, legs, plane, vessel } from './interior.mjs';
import { box, dot, edge3, face, mix } from './lib.mjs';

export const art = [];

function sprite(name, w, d, h, draw, outline) {
  art.push(interiorSprite(name, w, d, h, (c) => draw(c, w, d, h), outline));
}

/** Each piece's draw routine by name, so the shop's pieces (scripts/iso/shop.mjs) can reuse them at other footprints. */
export const DRAW = {};
const furniture = (name, w, d, h, draw) => { DRAW[name] = draw; sprite('f/' + name, w, d, h, draw, h > 0); };
const tint = (base, ramp) => [
  mix(base, ramp[0], 0.76), mix(base, ramp[0], 0.47), mix(base, ramp[1], 0.25),
  base, mix(base, ramp.at(-1), 0.45),
];
export const SAGE = tint('#bcd8c8', GLASS);
export const BLUE = tint('#8aa3b5', SLATE);
export const NAVY = tint('#424c70', IRON);
export const CLAY = tint('#d9824f', BRICK);
export const CREAM_WALL = tint('#e9dcc4', LIMESTONE);
export const FOREST = tint('#2f4a3a', GREEN);
export const PLY = tint('#c9c2b6', LIMESTONE);
export const GOLD = tint('#dfb349', BRASS);
export const PLUM = tint('#805072', LEATHER);
export const RED = tint('#c4524d', LEATHER);
export const TEAL = tint('#569f92', FABRIC_TEAL);
const HOLDS = [RED, GOLD, TEAL, PLUM, CLAY];

export function floor(c, w, d, base, kind, woodRamp = OAK) {
  const random = seeded(146);
  const wood = kind === 'planks' || kind === 'herringbone';
  const shadow = wood ? woodRamp[0] : LIMESTONE[0];
  const light = wood ? woodRamp.at(-1) : LIMESTONE.at(-1);
  plane(c, 0, 0, w, d, 0, base);
  function tile(x, y, width, depth, vertical = false) {
    const a = Math.max(0, x), b = Math.min(w, x+width);
    const p = Math.max(0, y), q = Math.min(d, y+depth);
    if (a >= b || p >= q) return;
    const tone = random() - 0.5;
    const color = mix(base, tone < 0 ? shadow : light, Math.abs(tone) * (wood ? 0.26 : 0.16));
    const seam = mix(color, shadow, wood ? 0.22 : 0.34);
    plane(c, a, p, b-a, q-p, 0, color);
    edge3(c, [a, p, 0], [b, p, 0], seam);
    edge3(c, [a, p, 0], [a, q, 0], seam);
    for (let i = 0; i < (wood ? 3 : 2); i++) {
      const u = a + random()*(b-a), v = p + random()*(q-p);
      edge3(c, [u, v, 0], [vertical ? u : Math.min(b, u+0.25), vertical ? Math.min(q, v+0.25) : v, 0],
        mix(color, i % 2 ? shadow : light, 0.15));
    }
  }
  if (kind === 'herringbone') {
    // Four short boards per bundle. The two orientations interlock along diagonal runs.
    const step = 0.42, count = 4, span = step*count;
    for (let row = -1; row*span < d; row++) {
      for (let col = -2; col*span < w; col++) {
        if ((row+col) % 2) continue;
        for (let i = 0; i < count; i++) {
          tile(col*span, row*span+i*step, span, step);
          tile((col+1)*span+i*step, row*span, step, span, true);
        }
      }
    }
  } else {
    const depth = wood ? 0.4 : kind === 'stone' ? 0.95 : 2;
    const width = wood ? 2.6 : kind === 'stone' ? 1.55 : 2.6;
    for (let row = 0; row*depth < d; row++) {
      for (let x = -(row % 4)*width/4; x < w; x += width) tile(x, row*depth, width, depth);
    }
  }
}

export function windowBand(c, side, u, w, bottom, top, panes, frame = CERAMIC, glass = GLASS) {
  const { band, edge } = elevation(c, side, 0);
  const light = side === 's' ? 0 : 1;
  band(u, u+w, bottom, top, frame[0]);
  band(u+0.06, u+w-0.06, bottom+1, top-1, frame.at(-1-light));
  for (let i = 0; i < panes; i++) {
    const a = u+i*w/panes+0.11, b = u+(i+1)*w/panes-0.11;
    band(a, b, bottom+3, top-3, glass.at(-1-light));
    band(a, b, bottom+3, bottom+8, glass.at(-2-light));
    edge(a+0.06, bottom+9, b-0.08, top-6, mix(glass.at(-1-light), CERAMIC[3], 0.43));
    edge(a+0.06, bottom+6, b-0.08, top-9, mix(glass.at(-1-light), CERAMIC[3], 0.3));
  }
  band(u, u+w, bottom, bottom+2, frame.at(-1-light));
}

function archedWindow(c, side, u) {
  const point = (x, z) => wallPoint(side, 0, u+x, z);
  const { band, edge } = elevation(c, side, 0);
  face(c, [[0, 19], [2, 19], [2, 47], [1.8, 53], [1.45, 57], [1, 59],
    [0.55, 57], [0.2, 53], [0, 47]].map(([x, z]) => point(x, z)), WALNUT[0]);
  face(c, [[0.12, 21], [1.88, 21], [1.88, 46], [1.71, 51], [1.37, 55], [1, 57],
    [0.63, 55], [0.29, 51], [0.12, 46]].map(([x, z]) => point(x, z)), GLASS[4]);
  face(c, [[0.14, 22], [0.68, 22], [1.85, 40], [1.85, 46]].map(([x, z]) => point(x, z)), CERAMIC[2]);
  band(u-0.08, u+2.08, 19, 22, WALNUT[3]);
  edge(u+1, 21, u+1, 56, WALNUT[2]);
  edge(u+0.1, 45, u+1.9, 45, WALNUT[2]);
}

export function climbingHolds(c, side, at, span, bottom, top, seed) {
  const { band, edge } = elevation(c, side, at);
  const random = seeded(seed);
  for (let z = bottom+3; z < top-5; z += 9) {
    for (let x = 0.24; x < span-0.3; x += 0.67) {
      if (random() < 0.46) continue;
      const u = x+random()*0.25, v = z+Math.floor(random()*5);
      const width = 0.12+random()*0.12;
      const color = HOLDS[Math.floor(random()*HOLDS.length)];
      const Q = (a, b) => wallPoint(side, at, a, b);
      face(c, [Q(u, v+1), Q(u+width*0.72, v), Q(u+width, v+2), Q(u+width*0.82, v+4), Q(u+0.04, v+4)], color[0]);
      band(u+0.05, u+width-0.02, v+1, v+3, color[2]);
      edge(u+0.04, v+4, u+width*0.78, v+4, color[4]);
    }
  }
}

function wall(c, side, span, h, ramp, zone) {
  const north = side === 's';
  const shade = north ? 0 : 1;
  const { band, edge } = elevation(c, side, 0);
  const random = seeded(north ? 82 : 37);
  band(0, span, 0, h, ramp[3-shade]);
  for (let i = 0; i < span*h/7; i++) {
    const u = random()*(span-0.18), z = 4+random()*(h-9);
    edge(u, z, u+0.08+random()*0.1, z, mix(ramp[3-shade], ramp[i % 2 ? 0 : 4], 0.11));
  }
  if (zone === 'library') {
    for (let u = 0; u < span; u += 1) {
      band(u+0.05, u+0.95, 5, 59, ramp[1-shade]);
      band(u+0.12, u+0.88, 7, 57, ramp[3-shade]);
      edge(u+0.12, 56, u+0.88, 56, ramp[4-shade]);
      edge(u+0.88, 8, u+0.88, 57, ramp[2-shade]);
    }
    if (north) for (const u of [7, 14]) archedWindow(c, side, u);
    for (const u of north ? [4.5, 11.2, 18.8, 22.8] : [4.4, 10.9, 15.2]) {
      band(u-0.06, u+0.06, 51, 57, BRASS[1]);
      band(u-0.28, u+0.28, 52, 55, BRASS[2-shade]);
      edge(u-0.24, 54, u+0.24, 54, BRASS[4-shade]);
      edge(u-0.2, 51, u+0.2, 51, CREAM[2-shade]);
    }
  }
  if (zone === 'boardgame') {
    for (let u = 0.25; u+0.5 < span; u += 0.55) {
      const i = Math.round((u-0.25)/0.55), drop = [0, 2, 3, 3, 2][i % 5];
      const next = [2, 3, 3, 2, 0][i % 5];
      const color = [TEAL, GOLD, RED, BLUE][i % 4];
      const P = (x, z) => wallPoint(side, 0, x, z);
      edge(u, 57-drop, Math.min(span, u+0.55), 57-next, WALNUT[1]);
      face(c, [P(u+0.06, 56-drop), P(u+0.44, 56-next), P(u+0.24, 48-drop)], color[3-shade]);
      edge(u+0.07, 55-drop, u+0.24, 49-drop, color[4-shade]);
    }
    if (north) {
      band(10.2, 11.9, 24, 45, WALNUT[2]);
      band(10.28, 11.82, 26, 43, FOREST[0]);
      for (let z = 29; z < 41; z += 3) {
        edge(10.49, z, 10.57, z, CREAM[1]);
        edge(10.7, z, 11.5-(z % 4)*0.07, z, FOREST[4]);
      }
    }
  }
  if (zone === 'lounge') {
    if (north) {
      windowBand(c, side, 0.55, span-1.1, 22, 58, 12);
      band(7.25, 8.75, 43, 52, GOLD[1]);
      band(7.32, 8.68, 44, 51, GOLD[4]);
      edge(7.6, 47, 8.4, 47, SLATE[2]);
    } else {
      band(2.9, 5.3, 23, 51, NAVY[1]);
      for (let v = 25; v < 51; v += 4) edge(3.04, v, 5.14, v, NAVY[2]);
    }
  }
  if (zone === 'gym') {
    const end = north ? 18 : 12.6;
    for (let u = 0; u < end; u += 2.1) {
      const stop = Math.min(end, u+2.1);
      band(u, stop, 5, h-4, ramp[(Math.round(u/2.1) % 2 ? 4 : 3)-shade]);
      edge(u, 5, u, h-4, ramp[1-shade]);
      for (let z = 10; z < h-4; z += 7) {
        edge(u+0.13, z, u+0.18, z, ramp[1]);
        edge(stop-0.18, z, stop-0.13, z, ramp[1]);
      }
    }
    for (const z of [49, 96]) edge(0, z, end, z, ramp[1-shade]);
    climbingHolds(c, side, 0, end, 7, h-5, north ? 374 : 687);
    if (north) windowBand(c, side, 19, 4, 70, 110, 4, PLY);
    else {
      band(14.2, 17.5, 28, 37, WALNUT[2]);
      for (const z of [31, 35]) edge(14.3, z, 17.4, z, OAK[4]);
    }
  }
  if (zone === 'florist') {
    const end = north ? span-0.2 : 3.4;
    windowBand(c, side, 0.08, end-0.08, 11, 61, north ? 11 : 3, CERAMIC, SAGE);
    band(0.08, end, 37, 39, CERAMIC[3-shade]);
    for (let u = 0.25; u < end-0.14; u += 0.22) {
      const z = 9+random()*11, tip = u+0.07;
      const P = (a, b) => wallPoint(side, 0, a, b);
      face(c, [P(u-0.1, 6), P(u-0.08, z-2), P(tip, z), P(u+0.12, z-3), P(u+0.1, 6)], FOLIAGE[2+Math.floor(random()*3)-shade]);
      edge(u, 7, tip, z-1, FOLIAGE[4-shade]);
    }
  }
  band(0, span, 0, 3, ramp[1-shade]);
  edge(0, 3, span, 3, ramp[2-shade]);
  band(0, span, h-3, h, ramp[2-shade]);
  plane(c, north ? 0 : -0.3, north ? -0.3 : 0, north ? span : 0.3, north ? 0.3 : span, h, ramp[4-shade]);
}

function sill(c, northSouth, span, ramp, gap) {
  const slab = (a, b, z, h, material) => northSouth
    ? box(c, a, 0, b, 0.3, z, h, material)
    : box(c, 0, a, 0.3, b, z, h, material);
  const runs = gap ? [[0, gap[0]], [gap[1], span]] : [[-0.3, span]];
  if (gap) slab(gap[0], gap[1], 0, 2, BRASS);
  for (const [a, b] of runs) {
    slab(a, b, 0, 8, ramp);
    slab(a, b, 8, 10, ramp);
    const { edge } = elevation(c, northSouth ? 's' : 'e', 0.3);
    edge(a, 8, b, 8, ramp[4]);
    edge(a, 2, b, 2, ramp[1]);
  }
}

for (const [zone, w, d, gap, floorColor, pattern, ramp, h] of [
  ['library', 26, 18, [16.6, 18.6], '#5a3a26', 'herringbone', FOREST, 64],
  ['boardgame', 16, 10, [8.4, 10.4], '#c99a62', 'planks', CLAY, 64],
  ['lounge', 16, 10, [4.4, 6.4], '#b49a7a', 'planks', BLUE, 64],
  ['gym', 26, 18, [20.4, 22.4], '#8c8f93', 'concrete', PLY, 150],
  ['florist', 14, 10, [8.2, 10.2], '#c4b59a', 'stone', CREAM_WALL, 64],
]) {
  sprite(zone+'/floor', w, d, 0, (c) => floor(c, w, d, floorColor, pattern), false);
  sprite(zone+'/wallN', w, 0.3, h, (c) => wall(c, 's', w, h, ramp, zone));
  sprite(zone+'/wallW', 0.3, d, h, (c) => wall(c, 'e', d, h, ramp, zone));
  sprite(zone+'/sillS', w+0.3, 0.3, 10, (c) => sill(c, true, w+0.3, ramp, gap.map((x) => x-1)));
  sprite(zone+'/sillE', 0.3, d, 10, (c) => sill(c, false, d, ramp));
}

function rug(c, w, d, ramp, accent, pattern) {
  plane(c, 0, 0, w, d, 0, ramp[1]);
  plane(c, 0.06, 0.06, w-0.12, d-0.12, 0, ramp[3]);
  if (pattern === 'mat') {
    for (let x = w/4; x < w-0.1; x += w/4) edge3(c, [x, 0.07, 0], [x, d-0.07, 0], ramp[2]);
    for (let y = d/3; y < d-0.1; y += d/3) edge3(c, [0.07, y, 0], [w-0.07, y, 0], ramp[2]);
  } else {
    plane(c, 0.14, 0.14, w-0.28, d-0.28, 0, accent);
    plane(c, 0.23, 0.23, w-0.46, d-0.46, 0, ramp[2]);
    for (let x = 0.48; x < w-0.3; x += 0.45) {
      for (const y of [0.28, d-0.28]) dot(c, [x, y, 0], ramp.at(-1));
    }
    for (let x = 0.7; x < w-0.5; x += 0.65) {
      const y = d/2;
      face(c, [[x-0.15, y, 0], [x, y-0.19, 0], [x+0.15, y, 0], [x, y+0.19, 0]], ramp[3]);
      if (pattern === 'woven') dot(c, [x, y, 0], accent);
    }
  }
  const random = seeded(912);
  for (let i = 0; i < w*d*5; i++) {
    const x = 0.25+random()*(w-0.5), y = 0.25+random()*(d-0.5);
    dot(c, [x, y, 0], mix(ramp[2], (i % 2 ? ramp[1] : ramp.at(-1)), 0.24));
  }
}

for (const [name, w, d, ramp, accent, pattern] of [
  ['libraryRug', 6, 2.4, LEATHER, BRASS[2], 'woven'],
  ['rugGame', 5.2, 2.8, TEAL, GOLD[3], 'woven'],
  ['rugPit', 4.4, 2.2, GOLD, CLAY[2], 'woven'],
  ['rugNap', 4, 3, NAVY, BLUE[3], 'woven'],
  ['belayFloor', 17.6, 1.8, NAVY, NAVY[2], 'mat'],
  ['crashMat', 11, 7.8, NAVY, NAVY[2], 'mat'],
  ['trainMat', 4.6, 5, SLATE, SLATE[2], 'mat'],
  ['loungeRug', 10, 3.6, OAK, BRASS[2], 'woven'],
]) furniture(name, w, d, 0, (c) => rug(c, w, d, ramp, accent, pattern));

export function casework(c, w, d, h, material, turned = false) {
  const length = turned ? d : w, depth = turned ? w : d;
  // The west-wall pieces turn toward the room, so their working fronts face +x.
  const block = (a, p, b, q, z, top, ramp) => turned
    ? box(c, p, length-b, q, length-a, z, top, ramp)
    : box(c, a, p, b, q, z, top, ramp);
  const front = elevation(c, turned ? 'e' : 's', depth);
  const band = (a, b, z, top, color) => turned
    ? front.band(length-b, length-a, z, top, color)
    : front.band(a, b, z, top, color);
  const edge = (a, z, b, top, color) => turned
    ? front.edge(length-a, z, length-b, top, color)
    : front.edge(a, z, b, top, color);
  block(0, 0, length, depth, 0, h-2, material);
  block(0, 0, length, depth, h-2, h, material);
  edge(0, 2, length, 2, material[1]);
  edge(0, h-2, length, h-2, material[1]);
  return { band, edge, length };
}

export function books(c, w, d, h, rows, turned = false, games = false) {
  const { band, edge, length } = casework(c, w, d, h, WALNUT, turned);
  const shade = turned ? 1 : 0;
  const random = seeded(262);
  const bays = Math.round(length/1.4);
  for (let bay = 0; bay < bays; bay++) {
    const a = bay*length/bays+0.09, b = (bay+1)*length/bays-0.09;
    for (let row = 0; row < rows; row++) {
      const z = 3+row*(h-6)/rows, top = 3+(row+1)*(h-6)/rows;
      band(a, b, z, top-1, WALNUT[0]);
      for (let x = a+0.04; x < b-0.12;) {
        const width = Math.min(b-x, games ? 0.28+random()*0.13 : 0.1+random()*0.15);
        const high = z+2+(top-z-4)*(games ? 0.9 : 0.38+random()*0.6);
        const ink = [LEATHER, BRASS, GREEN, BLUE, PLUM, CLAY][Math.floor(random()*6)];
        band(x, x+width, z+1, high, ink[3-shade]);
        edge(x, high, x+width, high, ink.at(-1-shade));
        if (width > 0.17) edge(x+0.04, z+2, x+width-0.03, z+2, CREAM[1-shade]);
        x += width+0.035;
      }
      edge(a, z, b, z, WALNUT[4-shade]);
    }
  }
}

export function panel(c, w, d, h, ramp, turned = false, glass = false) {
  const side = turned ? 'e' : 's', span = turned ? d : w;
  const { band, edge } = elevation(c, side, turned ? w : d);
  if (!glass) box(c, 0, 0, w, d, 0, h, ramp);
  const count = Math.max(1, Math.round(span/1.25));
  for (let i = 0; i < count; i++) {
    const a = i*span/count, b = (i+1)*span/count;
    if (glass) {
      // Translucent panes retain the furniture and floor behind them at runtime.
      band(a, b, 2, h-1, '#a2c9cb50');
      edge(a+0.1, 4, b-0.1, h-4, '#e2f6ef95');
      edge(a+0.19, 4, b-0.04, h-5, '#d0ede880');
    } else {
      band(a+0.07, b-0.07, 4, h-5, ramp[2]);
      edge(a+0.09, h-5, b-0.07, h-5, ramp[4]);
      edge(b-0.07, 4, b-0.07, h-5, ramp[1]);
    }
    band(a, a+0.055, 0, h, ramp[3]);
  }
  band(span-0.055, span, 0, h, ramp[2]);
  band(0, span, 0, 2, ramp[2]);
  band(0, span, h-2, h, ramp[4]);
}

export function table(c, w, d, h, ramp = OAK) {
  legs(c, w, d, h-2, WALNUT);
  box(c, 0.03, 0.02, w-0.03, d-0.02, h-4, h, ramp);
  for (let y = 0.12; y < d-0.12; y += 0.18) {
    edge3(c, [0.11, y, h], [w-0.11, y, h], mix(ramp[4], ramp[2], 0.34));
  }
  edge3(c, [0.04, d-0.04, h], [w-0.04, d-0.04, h], ramp[4]);
}

export function paper(c, x, y, w, d, z, map = false) {
  plane(c, x, y, w, d, z, WALNUT[1]);
  plane(c, x+0.04, y+0.04, w-0.08, d-0.08, z, CREAM[3]);
  if (map) {
    face(c, [[x+0.12,y+0.1,z], [x+w*0.5,y+0.1,z], [x+w*0.59,y+d*0.52,z],
      [x+w*0.34,y+d*0.78,z], [x+0.17,y+d*0.57,z]], GREEN[4]);
    edge3(c, [x+w*0.57,y+0.07,z], [x+w*0.38,y+d-0.08,z], GLASS[3]);
  } else {
    for (let p = y+0.13; p < y+d-0.04; p += 0.1) {
      edge3(c, [x+0.13, p, z], [x+w-0.12, p, z], CREAM[1]);
    }
  }
}

function drawers(c, w, d, h, rows, columns, turned = false) {
  const { band, edge, length } = casework(c, w, d, h, WALNUT, turned);
  for (let col = 0; col < columns; col++) {
    const a = col*length/columns+0.06, b = (col+1)*length/columns-0.06, mid = (a+b)/2;
    for (let row = 0; row < rows; row++) {
      const z = 3+row*(h-6)/rows, top = 3+(row+1)*(h-6)/rows-1;
      band(a, b, z, top, WALNUT[3]);
      edge(a, top, b, top, WALNUT[4]);
      edge(a, z, b, z, WALNUT[1]);
      edge(mid-0.07, (z+top)/2, mid+0.07, (z+top)/2, BRASS[3]);
    }
  }
}

function counter(c, w, d, h, body, top, turned = false) {
  const { band, edge, length } = casework(c, w, d, h-2, body, turned);
  const panels = Math.max(1, Math.round(length/0.66));
  for (let i = 0; i < panels; i++) {
    const a = i*length/panels+0.07, b = (i+1)*length/panels-0.07;
    band(a, b, 3, h-6, body[1]);
    band(a+0.06, b-0.06, 5, h-7, body[2]);
    edge(a+0.05, h-7, b-0.05, h-7, body[3]);
  }
  box(c, 0, 0, w, d, h-2, h, top);
  edge3(c, [0, d, h], [w, d, h], top.at(-1));
}

export function benchSeat(c, w, d, h, fabric, tufted = false) {
  legs(c, w, d, 4, WALNUT, 0.06);
  const z = Math.round(h*0.48);
  box(c, 0.03, 0.02, w-0.03, d-0.02, 3, z, fabric);
  box(c, 0.03, 0.02, w-0.03, d*0.36, z-1, h, fabric);
  const count = Math.round(w/0.75);
  for (let i = 0; i < count; i++) {
    const a = i*w/count+0.06, b = (i+1)*w/count-0.06;
    box(c, a, d*0.36, b, d-0.04, z-1, z+2, fabric);
    if (tufted) {
      const { edge } = elevation(c, 's', d*0.36);
      edge(a, h-3, b, h-3, fabric[2]);
      dot(c, [(a+b)/2, d*0.36, h-4], fabric[0]);
    }
  }
  if (tufted) {
    box(c, 0, d*0.12, 0.17, d-0.04, z-1, h-2, fabric);
    box(c, w-0.17, d*0.12, w, d-0.04, z-1, h-2, fabric);
  }
}

furniture('wallShelf', 3, 0.6, 80, (c, w, d, h) => books(c, w, d, h, 7));
furniture('wallShelf/r', 0.6, 3, 80, (c, w, d, h) => books(c, w, d, h, 7, true));
furniture('stack', 5.6, 0.8, 46, (c, w, d, h) => books(c, w, d, h, 4));
furniture('lowShelf/r', 0.6, 5.2, 24, (c, w, d, h) => books(c, w, d, h, 2, true));
furniture('spiralStair', 0.8, 0.8, 50, (c) => {
  const point = (angle, radius, z) => [0.4+Math.cos(angle)*radius, 0.4+Math.sin(angle)*radius, z];
  const angle = (i) => i*Math.PI/4-0.65;
  box(c, 0.34, 0.34, 0.46, 0.46, 0, 49, IRON);
  for (let i = 0; i < 11; i++) {
    const a = angle(i), b = angle(i+1), z = 2+i*3.8;
    face(c, [point(a, 0.37, z-2), point(b, 0.37, z-2), point(b, 0.37, z), point(a, 0.37, z)], WALNUT[2]);
    face(c, [point(a, 0.06, z), point(a, 0.37, z), point(b, 0.37, z), point(b, 0.06, z)], OAK[3]);
    edge3(c, point(a, 0.37, z), point(b, 0.37, z), OAK[4]);
    edge3(c, point(a, 0.36, z), point(a, 0.36, z+10), IRON[2]);
    if (i < 10) edge3(c, point(a, 0.36, z+10), point(b, 0.36, z+13.8), BRASS[3]);
    else edge3(c, point(a, 0.36, z+10), point(b, 0.36, 50), BRASS[3]);
  }
});
furniture('fireplace', 2, 0.7, 40, (c) => {
  box(c, 0.08, 0.02, 1.92, 0.55, 0, 37, LIMESTONE);
  box(c, 0, 0, 2, 0.66, 37, 40, CREAM_WALL);
  box(c, 0, 0, 2, 0.7, 0, 3, LIMESTONE);
  const Q = (u, z) => [u, 0.55, z];
  face(c, [Q(0.34,3), Q(1.66,3), Q(1.66,21), Q(1.47,27), Q(1,29), Q(0.53,27), Q(0.34,21)], WALNUT[0]);
  const { band, edge } = elevation(c, 's', 0.55);
  for (let z = 7; z < 37; z += 5) {
    edge(0.1, z, z < 29 ? 0.32 : 1.91, z, LIMESTONE[1]);
    if (z < 29) edge(1.68, z, 1.91, z, LIMESTONE[1]);
  }
  band(0.53, 1.49, 5, 8, BRICK[1]);
  for (const [x, z] of [[0.73, 14], [0.97, 21], [1.23, 16], [1.37, 12]]) {
    face(c, [Q(x-0.15,7), Q(x-0.1,z-5), Q(x+0.05,z), Q(x+0.13,z-3), Q(x+0.19,7)], CLAY[3]);
    face(c, [Q(x-0.07,7), Q(x+0.04,z-4), Q(x+0.11,7)], BRASS[4]);
  }
});
furniture('chesterfield', 2.8, 0.9, 16, (c, w, d, h) => benchSeat(c, w, d, h, LEATHER, true));
furniture('studyTable', 3.8, 1.2, 14, (c, w, d, h) => {
  table(c, w, d, h, WALNUT);
  for (const x of [0.42, 1.7, 2.97]) paper(c, x, 0.4, 0.43, 0.4, h);
});
furniture('partition/r', 0.25, 5.8, 46, (c, w, d, h) => panel(c, w, d, h, FOREST, true));
furniture('partition', 2.4, 0.25, 46, (c, w, d, h) => panel(c, w, d, h, FOREST));
furniture('mapCabinet', 1.6, 0.6, 52, (c, w, d, h) => {
  drawers(c, w, d, h, 7, 2);
  const { band, edge } = elevation(c, 's', d);
  band(0.12, 1.48, 30, 49, WALNUT[1]);
  band(0.24, 1.36, 32, 47, CREAM[2]);
  edge(0.31, 34, 1.23, 44, GREEN[3]);
  edge(0.32, 44, 1.27, 36, GLASS[3]);
});
furniture('docTable', 2.8, 1.2, 16, (c, w, d, h) => {
  table(c, w, d, h, WALNUT);
  paper(c, 0.18, 0.15, 1.28, 0.8, h);
  paper(c, 1.64, 0.27, 0.92, 0.69, h);
});
furniture('planChest', 1.2, 2.4, 22, (c, w, d, h) => drawers(c, w, d, h, 6, 1, true));
furniture('alcoveWall', 2.6, 0.3, 26, (c, w, d, h) => panel(c, w, d, h, WALNUT));
for (const [name, w, d, turned] of [['circDesk', 3.8, 1, false], ['circDesk/r', 1, 2, true]]) {
  furniture(name, w, d, 20, (c, w, d, h) => {
    counter(c, w, d, h, WALNUT, OAK, turned);
    if (turned) paper(c, 0.24, 0.85, 0.51, 0.55, h);
    else paper(c, 2.44, 0.22, 0.76, 0.6, h);
  });
}
furniture('bookDrop', 0.9, 0.7, 18, (c, w, d, h) => {
  counter(c, w, d, h, OAK, WALNUT);
  const { band, edge } = elevation(c, 's', d);
  band(0.11, 0.79, 10, 15, WALNUT[0]);
  edge(0.1, 10, 0.8, 10, BRASS[3]);
  band(0.33, 0.57, 5, 8, BRASS[2]);
});
furniture('bookCart', 1.2, 0.6, 20, (c, w, d, h) => {
  for (const x of [0.13, 1.05]) for (const y of [0.13, 0.46]) {
    const [u, v] = c.P(x, y, 2);
    ellipse(c.img, u, v, 2, 2, IRON[0]);
    px(c.img, u, v, CHROME[2]);
    box(c, x-0.03, y-0.03, x+0.04, y+0.04, 3, h, TEAL);
  }
  for (const z of [5, 14]) box(c, 0.03, 0.04, w-0.03, d-0.02, z-2, z, TEAL);
  for (const [x, color] of [[0.15, LEATHER], [0.33, BRASS], [0.51, PLUM], [0.69, GREEN]]) {
    box(c, x, 0.22, x+0.13, 0.52, 14, 19, color);
  }
  edge3(c, [1.05, 0.13, h], [1.05, 0.46, h], CHROME[3]);
});
furniture('readingTent', 1.6, 1.4, 24, (c, w, d, h) => {
  plane(c, 0, 0, w, d, 0, OAK[2]);
  face(c, [[0,0,0], [w/2,0,h], [w/2,d,h], [0,d,0]], CREAM_WALL[2]);
  face(c, [[w/2,0,h], [w,0,0], [w,d,0], [w/2,d,h]], CREAM_WALL[3]);
  face(c, [[0,d,0], [w,d,0], [w/2,d,h]], BRASS[2]);
  face(c, [[0.21,d,0], [w-0.21,d,0], [w/2,d,h-5]], WALNUT[0]);
  face(c, [[0.23,d,0], [0.58,d,0], [w/2,d,h-5]], CREAM_WALL[4]);
  edge3(c, [w/2,0,h], [w/2,d,h], CREAM[3]);
  edge3(c, [w/2,d,h-4], [w-0.04,d,1], CREAM[3]);
});
furniture('beanbag', 0.9, 0.8, 12, (c) => {
  const [x, y] = c.P(0.45, 0.4);
  polygon(c.img, [[x-12,y-3], [x-10,y-8], [x-4,y-12], [x+3,y-12], [x+9,y-9],
    [x+12,y-4], [x+11,y+1], [x+6,y+4], [x-5,y+4], [x-10,y+1]], PLUM[2]);
  ellipse(c.img, x-2, y-7, 8, 4, PLUM[3]);
  line(c.img, x-10, y-3, x-5, y+1, PLUM[4]);
  line(c.img, x-5, y+1, x+5, y+2, PLUM[4]);
  line(c.img, x+1, y-9, x+6, y-7, PLUM[2]);
});
furniture('cardCatalog', 1.2, 0.6, 22, (c, w, d, h) => drawers(c, w, d, h, 3, 3));
furniture('globe', 0.7, 0.6, 24, (c) => {
  vessel(c, 0.35, 0.3, 0, 6, 3, WALNUT, OAK[4], 1);
  vessel(c, 0.35, 0.3, 3, 2, 6, BRASS, BRASS[3], 0);
  const [x, y] = c.P(0.35, 0.3, 16);
  ellipse(c.img, x, y, 8, 8, BRASS[2]);
  ellipse(c.img, x-1, y-1, 6, 6, GLASS[3]);
  polygon(c.img, [[x-6,y-4], [x-1,y-6], [x+1,y-4], [x-1,y-1], [x,y+2], [x-3,y+3], [x-4,y-1]], GREEN[4]);
  line(c.img, x+2, y-5, x+5, y-2, GLASS[4]);
  line(c.img, x+4, y+2, x+7, y-2, BRASS[4]);
});
furniture('mapTable', 2.6, 1.4, 16, (c, w, d, h) => {
  table(c, w, d, h, WALNUT);
  paper(c, 0.17, 0.16, w-0.34, d-0.32, h, true);
});

furniture('gameWall', 5.6, 0.6, 16, (c, w, d, h) => books(c, w, d, h, 2, false, true));
furniture('arcade', 0.9, 0.7, 44, (c, w, d, h) => {
  box(c, 0, 0, w, d, 0, 19, NAVY);
  box(c, 0, 0, w, 0.55, 19, h, NAVY);
  box(c, 0, 0.43, w, d, 19, 22, TEAL);
  const screen = elevation(c, 's', 0.55);
  screen.band(0.07, 0.83, 23, 37, IRON[0]);
  screen.band(0.14, 0.76, 25, 35, TEAL[2]);
  screen.edge(0.22, 27, 0.63, 34, TEAL[4]);
  screen.band(0.08, 0.82, 39, 43, BLUE[3]);
  screen.edge(0.2, 41, 0.69, 41, CREAM[3]);
  box(c, 0.22, 0.59, 0.29, 0.64, 22, 24, RED);
  for (const x of [0.5, 0.63, 0.73]) dot(c, [x, 0.61, 22], GOLD[4]);
  const front = elevation(c, 's', d);
  front.band(0.18, 0.72, 5, 15, NAVY[1]);
  front.band(0.42, 0.54, 10, 13, CHROME[2]);
  front.edge(0.44, 11, 0.52, 11, IRON[0]);
});
furniture('gameBench', 2.8, 0.6, 18, (c, w, d, h) => benchSeat(c, w, d, h, TEAL));
furniture('boothTableLong', 2.4, 1.1, 14, (c, w, d, h) => {
  table(c, w, d, h);
  plane(c, 0.86, 0.3, 0.68, 0.5, h, TEAL[2]);
  paper(c, 1.03, 0.38, 0.34, 0.29, h);
});
furniture('boothDivider', 3.3, 0.15, 30, (c, w, d, h) => {
  panel(c, w, d, h, WALNUT);
  const { band, edge } = elevation(c, 's', d);
  band(0.08, w-0.08, 5, h-3, LEATHER[2]);
  for (let x = 0.13; x < w-0.14; x += 0.16) edge(x, 5, x, h-3, LEATHER[1]);
  edge(0.05, h-3, w-0.05, h-3, BRASS[3]);
});
furniture('longTable', 4.4, 1.2, 14, (c, w, d, h) => {
  table(c, w, d, h);
  plane(c, 0.65, 0.3, 3.1, 0.6, h, WALNUT[2]);
  for (const x of [0.85, 2.7]) {
    plane(c, x, 0.38, 0.8, 0.43, h, CREAM[2]);
    for (let i = 0; i < 5; i++) dot(c, [x+0.1+i*0.14, 0.55+(i % 2)*0.12, h], HOLDS[i][1]);
  }
});
furniture('rentalCounter', 4.6, 0.9, 18, (c, w, d, h) => {
  counter(c, w, d, h, WALNUT, GOLD);
  plane(c, 0.27, 0.12, 0.82, 0.63, h, RED[1]);
  paper(c, 0.38, 0.21, 0.55, 0.39, h);
  plane(c, 3.64, 0.19, 0.55, 0.51, h, TEAL[2]);
});
furniture('drinkFridge', 0.8, 0.9, 40, (c, w, d, h) => {
  box(c, 0, 0, w, d, 0, h, CHROME);
  const { band, edge } = elevation(c, 's', d);
  band(0.04, 0.76, 4, 34, BLUE[0]);
  band(0.1, 0.65, 6, 33, GLASS[2]);
  for (const z of [8, 16, 24]) {
    for (const [i, color] of [RED, TEAL, GOLD, PLUM].entries()) {
      const x = 0.12+i*0.13;
      band(x, x+0.09, z, z+5, color[3]);
      edge(x, z+4, x+0.09, z+4, CHROME[3]);
    }
    edge(0.09, z, 0.65, z, CHROME[2]);
  }
  edge(0.16, 8, 0.63, 29, GLASS[4]);
  edge(0.71, 14, 0.71, 23, CERAMIC[3]);
  band(0.12, 0.68, 35, 38, BLUE[2]);
});

export function monitor(c, x, y, z) {
  box(c, x+0.16, y, x+0.45, y+0.23, z-3, z-2, SLATE);
  box(c, x+0.25, y+0.02, x+0.35, y+0.12, z-2, z, SLATE);
  box(c, x, y, x+0.62, y+0.1, z, z+7, NAVY);
  const { band, edge } = elevation(c, 's', y+0.1);
  band(x+0.05, x+0.57, z+1, z+6, GLASS[2]);
  edge(x+0.13, z+2, x+0.35, z+5, GLASS[3]);
}

furniture('belt', 14.8, 0.5, 10, (c, w, d, h) => {
  for (let x = 0.11; x < w-0.11; x += 1.25) {
    for (const y of [0.055, 0.34]) box(c, x, y, x+0.1, y+0.09, 0, 7, CHROME);
  }
  box(c, 0, 0, w, d, 6, h, CHROME, CHROME[1]);
  for (let x = 0.04; x < w-0.08; x += 0.14) {
    edge3(c, [x, 0.06, h], [x, d-0.06, h], CHROME[3]);
  }
  for (const y of [0, d]) edge3(c, [0, y, h], [w, y, h], CHROME[4]);
  for (let x = 0.32; x < w; x += 1.25) dot(c, [x, d, 8], CHROME[0]);
});
export function studyDesk(c, w, d, h, count) {
  table(c, w, d, h-10);
  for (let i = 0; i < count; i++) {
    const x = (i+0.5)*w/count-0.31;
    monitor(c, x, 0.14, h-7);
    plane(c, x+0.02, 0.39, 0.58, 0.18, h-10, SLATE[2]);
    edge3(c, [x+0.06, 0.43, h-10], [x+0.55, 0.43, h-10], CHROME[2]);
  }
}
furniture('podDesk', 2.8, 0.8, 14, (c, w, d, h) => {
  table(c, w, d, h);
  // The monitor is integrated into the raised rear fascia so the piece tops out at 14 px.
  box(c, 0.91, 0.02, 1.89, 0.25, h-7, h, NAVY);
  const { band, edge } = elevation(c, 's', 0.25);
  band(1, 1.8, h-6, h-1, GLASS[2]);
  edge(1.09, h-5, 1.55, h-2, GLASS[3]);
  plane(c, 1.02, 0.34, 0.77, 0.21, h, SLATE[2]);
  edge3(c, [1.08, 0.42, h], [1.72, 0.42, h], CHROME[2]);
});
furniture('podWall/r', 0.15, 2.4, 44, (c, w, d, h) => {
  panel(c, w, d, h, BLUE, true, true);
  box(c, 0, 0, w, 0.78, 0, h, WALNUT);
  const { edge } = elevation(c, 'e', w);
  edge(0.13, 4, 0.13, h-4, OAK[2]);
  edge(0.66, 4, 0.66, h-4, OAK[2]);
});
furniture('kitchenette/r', 0.8, 3, 40, (c, w, d) => {
  counter(c, w, d, 17, CREAM_WALL, CERAMIC, true);
  box(c, 0, 0, w, 0.79, 17, 40, CLAY);
  const { band, edge } = elevation(c, 'e', w);
  band(0.1, 0.69, 24, 36, IRON[0]);
  band(0.16, 0.63, 26, 34, GLASS[2]);
  edge(0.21, 28, 0.56, 28, RED[3]);
  edge(0.25, 21, 0.58, 21, CHROME[3]);
  vessel(c, 0.43, 1.42, 17, 4, 7, CHROME, CHROME[3], 1);
  vessel(c, 0.43, 2.26, 17, 3, 4, CERAMIC);
});
furniture('sharedDesk', 6.4, 1.2, 14, (c, w, d, h) => {
  studyDesk(c, w, d, h, 4);
});
furniture('lowSofa', 2.4, 0.9, 12, (c, w, d, h) => benchSeat(c, w, d, h, PLUM, true));
furniture('frontDesk', 2.6, 0.9, 18, (c, w, d, h) => {
  counter(c, w, d, h, OAK, WALNUT);
  paper(c, 0.25, 0.17, 0.71, 0.48, h);
  plane(c, 1.75, 0.18, 0.6, 0.5, h, BLUE[2]);
  edge3(c, [1.82, 0.26, h], [2.27, 0.26, h], BLUE[4]);
});

furniture('slabWing', 1.6, 3.2, 40, (c, w, d, h) => {
  face(c, [[0,d,0], [w,d,0], [w,d,h], [1.01,d,h]], PLY[3]);
  face(c, [[w,0,0], [w,d,0], [w,d,h], [w,0,h]], PLY[2]);
  face(c, [[0,0,0], [1.01,0,h], [1.01,d,h], [0,d,0]], PLY[4]);
  plane(c, 1.01, 0, w-1.01, d, h, PLY[4]);
  const random = seeded(717);
  for (let z = 5; z < h-3; z += 6) {
    for (let y = 0.25; y < d-0.1; y += 0.44) {
      if (random() < 0.33) continue;
      const x = z*1.01/h;
      const [u, v] = c.P(x, y, z);
      const color = HOLDS[Math.floor(random()*HOLDS.length)];
      ellipse(c.img, u, v, 2, 1.5, color[1]);
      px(c.img, u-1, v-1, color[4]);
    }
  }
  climbingHolds(c, 'e', w, d, 2, h-1, 173);
});
furniture('boulderBlock', 6.5, 4.9, 64, (c, w, d, h) => {
  box(c, 0, 0, w, d, 0, h, PLY);
  plane(c, 0.52, 0.52, w-1.04, d-1.04, h, CREAM_WALL[3]);
  edge3(c, [0.52, d-0.52, h], [w-0.52, d-0.52, h], PLY[1]);
  edge3(c, [w-0.52, 0.52, h], [w-0.52, d-0.52, h], PLY[2]);
  for (const [side, at, span, seed] of [['s', d, w, 621], ['e', w, d, 824]]) {
    const { edge } = elevation(c, side, at);
    for (let u = 1.6; u < span-0.12; u += 1.6) edge(u, 0, u, h-1, PLY[1]);
    edge(0, 32, span, 32, PLY[2]);
    climbingHolds(c, side, at, span, 4, h-3, seed);
  }
});
furniture('lockers', 6.8, 0.8, 44, (c, w, d, h) => {
  const { band, edge } = casework(c, w, d, h, BLUE);
  for (let i = 0; i < 12; i++) {
    const a = i*w/12+0.04, b = (i+1)*w/12-0.04;
    for (const z of [4, 23]) {
      band(a, b, z, z+17, BLUE[i % 3 ? 2 : 3]);
      edge(a, z+17, b, z+17, BLUE[4]);
      edge(b, z, b, z+17, BLUE[1]);
      for (let j = 0; j < 3; j++) edge(a+0.07, z+12+j, b-0.07, z+12+j, BLUE[1]);
      band(b-0.12, b-0.06, z+6, z+9, CHROME[3]);
    }
  }
});
furniture('chalkStation', 1.2, 0.7, 24, (c) => {
  box(c, 0.06, 0.05, 1.14, 0.65, 0, 16, CHROME);
  vessel(c, 0.36, 0.34, 16, 4, 7, CERAMIC, CREAM[3], 2);
  vessel(c, 0.87, 0.36, 16, 3, 8, BLUE, GLASS[4], 0);
  edge3(c, [0.87, 0.36, 24], [0.98, 0.37, 24], CHROME[3]);
});
furniture('routeTable', 2.6, 1.2, 16, (c, w, d, h) => {
  table(c, w, d, h-4);
  for (const [i, color] of [RED, GOLD, TEAL].entries()) {
    const x = 0.17+i*0.77;
    box(c, x, 0.24, x+0.67, 0.94, h-4, h, color);
    plane(c, x+0.05, 0.3, 0.57, 0.57, h, color[1]);
    for (let j = 0; j < 5; j++) dot(c, [x+0.14+j*0.095, 0.45+j%2*0.19, h], color[4]);
  }
});
furniture('reception', 4, 1, 18, (c, w, d, h) => {
  counter(c, w, d, h, SLATE, CHROME);
  paper(c, 0.3, 0.22, 0.85, 0.57, h);
  plane(c, 2.75, 0.16, 0.76, 0.59, h, GOLD[3]);
  edge3(c, [2.88, 0.34, h], [3.38, 0.34, h], GOLD[1]);
});
furniture('receptionSide', 1, 2.4, 18, (c, w, d, h) => counter(c, w, d, h, SLATE, CHROME, true));
furniture('gymBench', 2.4, 0.7, 10, (c, w, d, h) => table(c, w, d, h, OAK));
furniture('pullBench', 2.6, 0.6, 10, (c, w, d, h) => {
  legs(c, w, d, h-3, IRON);
  box(c, 0, 0, w, d, h-4, h, FOREST);
  edge3(c, [0.08, d-0.08, h], [w-0.08, d-0.08, h], TEAL[3]);
  edge3(c, [0.25, d-0.11, 3], [w-0.25, d-0.11, 3], IRON[2]);
});
furniture('glassRail', 10, 0.15, 16, (c, w, d, h) => panel(c, w, d, h, CHROME, false, true));
furniture('juiceCart', 0.8, 0.6, 18, (c, w, d, h) => {
  for (const x of [0.13, 0.64]) {
    const [u, v] = c.P(x, 0.5, 2);
    ellipse(c.img, u, v, 2, 2, IRON[0]);
    px(c.img, u, v, CHROME[2]);
  }
  box(c, 0, 0, w, d, 3, 12, GOLD);
  for (const [x, color] of [[0.24, CLAY], [0.51, RED]]) vessel(c, x, 0.29, 12, 2, 6, color, CREAM[2], 0);
  const { band } = elevation(c, 's', d);
  band(0.22, 0.59, 5, 10, CREAM[2]);
  dot(c, [0.4, d, 7], CLAY[3]);
});

const FLOWERS = [BLOOM.pink, BLOOM.yellow, BLOOM.white, BLOOM.violet];
export function stems(c, x, y, z, seed, color, height) {
  const random = seeded(seed);
  const [u, v] = c.P(x, y, z);
  for (let i = 0; i < 5; i++) {
    const dx = Math.round(random()*8)-4, dy = Math.round(random()*(height-3))+2;
    line(c.img, u, v, u+dx, v-dy, FOLIAGE[3]);
    if (i % 2) line(c.img, u+dx, v-dy+3, u+dx+2, v-dy+1, FOLIAGE[4]);
    ellipse(c.img, u+dx, v-dy, 2, 1, color[1]);
    px(c.img, u+dx-1, v-dy, color[2]);
  }
}
furniture('growBed', 5.4, 1.3, 10, (c, w, d, h) => {
  box(c, 0, 0, w, d, 0, 5, OAK);
  plane(c, 0.07, 0.08, w-0.14, d-0.16, 5, SOIL[1]);
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 10; i++) stems(c, 0.32+i*0.53, 0.32+row*0.56, 5, 251+row*11+i, FLOWERS[(i+row)%4], h-5);
  }
  edge3(c, [0, d, 5], [w, d, 5], OAK[4]);
});
furniture('pottingBench', 5.4, 0.8, 16, (c, w, d, h) => {
  table(c, w, d, h-5);
  box(c, 0.14, 0.1, w-0.14, d-0.07, 4, 6, WALNUT);
  for (const [i, x] of [0.43, 0.92, 2.1, 3.38, 4.13, 4.81].entries()) {
    vessel(c, x, 0.36, h-5, 3, i%2 ? 5 : 4, i%2 ? BRICK : CERAMIC, SOIL[1], 1);
  }
  edge3(c, [1.18, 0.62, h-5], [1.77, 0.38, h-5], CHROME[3]);
});
furniture('glassWall', 5.8, 0.15, 44, (c, w, d, h) => panel(c, w, d, h, SAGE, false, true));
furniture('bucketTiers/r', 1.8, 5.4, 24, (c, w, d, h) => {
  for (let row = 0; row < 3; row++) {
    const z = h-12-row*4, a = row*d/3;
    const x0 = row*w/3, x = x0+w/6;
    box(c, x0, 0, x0+w/3, d, 0, z, WALNUT);
    for (let i = 0; i < 8; i++) {
      const y = a*0 + 0.34+i*0.67;
      const color = [BRICK, CERAMIC, TEAL, PLUM][(i+row)%4];
      vessel(c, x, y, z, 4, 6, color, FOLIAGE[1], 2);
      stems(c, x, y, z+6, 131+i+row*8, FLOWERS[(i+2*row)%4], 7);
    }
  }
});
furniture('displayTable', 2.2, 2.2, 14, (c, w, d, h) => {
  vessel(c, w/2, d/2, 0, 10, 2, WALNUT, WALNUT[3], 1);
  vessel(c, w/2, d/2, 2, 4, 6, WALNUT, WALNUT[3], 0);
  vessel(c, w/2, d/2, 8, 23, 2, OAK, OAK[4], 0);
  for (const [i, [x, y]] of [[0.65,0.69], [1.46,0.85], [1.15,1.57]].entries()) {
    vessel(c, x, y, 10, 4, 3, i%2 ? BRICK : CERAMIC, SOIL[1], 1);
    dot(c, [x, y, h], FOLIAGE[4]);
    dot(c, [x-0.08, y, h], FLOWERS[i][2]);
  }
});
furniture('bouquetBench', 4, 0.9, 18, (c, w, d, h) => {
  table(c, w, d, h-4);
  paper(c, 0.29, 0.17, 1, 0.61, h-4);
  face(c, [[1.63,0.17,h-4], [2.44,0.55,h-4], [1.54,0.75,h-4]], CREAM[2]);
  stems(c, 1.77, 0.54, h-4, 204, BLOOM.pink, 5);
  for (const [x, color] of [[2.72, PLUM], [3.07, RED], [3.44, GOLD]]) vessel(c, x, 0.42, h-4, 3, 3, color, color[2], 0);
});
furniture('floristCounter', 3, 0.9, 18, (c, w, d, h) => {
  counter(c, w, d, h, GREEN, OAK);
  plane(c, 0.29, 0.16, 0.63, 0.55, h, GOLD[2]);
  edge3(c, [0.38, 0.32, h], [0.83, 0.32, h], GOLD[4]);
  paper(c, 1.9, 0.25, 0.64, 0.46, h);
});
furniture('potShelf/r', 1, 1.8, 36, (c, w, d, h) => {
  const { band, edge } = casework(c, w, d, h, WALNUT, true);
  for (const z of [4, 14, 24]) {
    band(0.08, d-0.08, z, z+8, WALNUT[0]);
    for (let i = 0; i < 4; i++) {
      const y = 0.25+i*0.42, ramp = [BRICK, CERAMIC, TEAL][(i+z)%3];
      vessel(c, w-0.07, y, z+1, 3, 5, ramp, ramp[1], 1);
    }
    edge(0.07, z, d-0.06, z, OAK[3]);
  }
});

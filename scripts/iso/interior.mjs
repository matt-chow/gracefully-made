import { ellipse, line, polygon, px, rect, seeded } from '../pixel.mjs';
import {
  BRASS, BRICK, CERAMIC, CHROME, COFFEE, CREAM, FABRIC_TEAL, FOLIAGE, GLASS, IRON,
  LEATHER, LIMESTONE, MARBLE, OAK, SHOPFRONT_GREEN as GREEN, SOIL, WALNUT, WARM_LIGHT,
} from '../env/palette.mjs';
import { elevation, glazing } from './architecture.mjs';
import { box, canvas, dot, edge3, face, finish, mix } from './lib.mjs';

export const art = [];

function sprite(name, w, d, height, paint, outline = true) {
  art.push(interiorSprite(name, w, d, height, paint, outline));
}

export function interiorSprite(name, w, d, height, paint, outline = true) {
  const c = canvas(Math.ceil((w + d) * 16) + 36, Math.ceil((w + d) * 8) + height + 24,
    Math.ceil(d * 16) + 18, height + 12);
  paint(c);
  return finish('in/' + name, c, outline);
}

export function plane(c, x, y, w, d, z, color) {
  face(c, [[x, y, z], [x+w, y, z], [x+w, y+d, z], [x, y+d, z]], color);
}

// Round objects use a vertical pixel silhouette and an elliptical top in screen space.
export function vessel(c, x, y, z, rx, height, ramp, opening = ramp[1], taper = 2) {
  const [u, v] = c.P(x, y, z);
  const ry = Math.max(1, Math.round(rx / 2));
  const base = Math.max(1, rx - taper);
  const top = v - height;
  ellipse(c.img, u, v - 1, base, Math.max(1, ry - 1), ramp[1]);
  polygon(c.img, [[u-rx, top], [u+rx, top], [u+base, v-1], [u-base, v-1]], ramp[2]);
  polygon(c.img, [[u+1, top], [u+rx, top], [u+base, v-1], [u+1, v]], ramp[1]);
  if (height > 3) line(c.img, u-rx+1, top+1, u-base+1, v-2, ramp[3]);
  ellipse(c.img, u, top, rx, ry, ramp.at(-1));
  if (rx >= 3) ellipse(c.img, u, top, rx-1, Math.max(1, ry-1), opening);
}

sprite('cafe/floor', 22, 14, 0, (c) => {
  const random = seeded(146);
  const boards = [0.24, 0.35, 0.47, 0.56, 0.64].map((t) => mix(OAK[2], OAK[4], t));
  plane(c, 0, 0, 22, 14, 0, boards[2]);
  for (let row = 0; row < 40; row++) {
    const y = row * 0.35;
    for (let start = -(row % 4) * 0.64; start < 22; start += 2.56) {
      const x = Math.max(0, start), end = Math.min(22, start + 2.56);
      const base = boards[Math.floor(random() * boards.length)];
      plane(c, x, y, end-x, 0.35, 0, base);
      const laneStart = Math.max(x, 0.6), laneEnd = Math.min(end, 2.6);
      const wornY = Math.max(y, 4), wornEndY = Math.min(y+0.35, 13);
      if (laneStart < laneEnd && wornY < wornEndY) {
        plane(c, laneStart, wornY, laneEnd-laneStart, wornEndY-wornY, 0, mix(base, OAK[4], 0.08));
      }
      edge3(c, [x, y, 0], [end, y, 0], mix(base, OAK[1], 0.38));
      edge3(c, [x, y, 0], [x, y+0.35, 0], mix(base, OAK[1], 0.48));
      for (let i = 0; i < 4; i++) {
        const u = x + random() * (end-x), v = y + 0.1 + random() * 0.2;
        const tip = Math.min(end, u+0.15+random()*0.41);
        edge3(c, [u, v, 0], [tip, v, 0], mix(base, i % 2 ? OAK[4] : OAK[1], 0.21));
        const wearStart = Math.max(u, 0.6), wearEnd = Math.min(tip, 2.6);
        if (v >= 4 && v < 13 && wearStart < wearEnd) {
          edge3(c, [wearStart, v, 0], [wearEnd, v, 0], mix(base, OAK[4], 0.39));
        }
      }
    }
  }
  for (const [x0, w, d] of [[0, 10.6, 3.9], [12.4, 3.8, 1.4]]) {
    plane(c, x0, 0, w, d, 0, LIMESTONE[1]);
    for (let row = 0; row * 0.43 < d; row++) for (let col = 0; col * 0.43 < w; col++) {
      const x = col * 0.43, y = row * 0.43, dark = (row + col) % 2;
      const color = dark ? IRON[2] : CERAMIC[2];
      plane(c, x0+x+0.02, y+0.02, Math.min(0.39, w-x-0.02), Math.min(0.39, d-y-0.02), 0, color);
      if (col % 3 === row % 3 && w-x > 0.16 && d-y > 0.15) {
        dot(c, [x0+x+0.16, y+0.15, 0], dark ? IRON[3] : CERAMIC[3]);
      }
    }
  }
  plane(c, 1.6, 13, 1.8, 1, 0, WALNUT[1]);
  plane(c, 1.7, 13.12, 1.6, 0.76, 0, OAK[2]);
  for (let i = 0; i < 17; i++) {
    const x = 1.73+i*0.095;
    edge3(c, [x, 13.17, 0], [x, 13.83, 0], i % 3 ? OAK[1] : OAK[3]);
  }
}, false);

export function cafeWall(c, side, span) {
  const lit = side === 's';
  const { band, edge } = elevation(c, side, 0);
  const plaster = CREAM[lit ? 2 : 1];
  const random = seeded(lit ? 82 : 37);
  band(0, span, 0, 64, plaster);
  for (let i = 0; i < span * 7; i++) {
    const u = random() * (span - 0.23), z = 17 + random() * 43;
    edge(u, z, u+0.06+random()*0.14, z, mix(plaster, CREAM[i % 2 ? 3 : 0], 0.18));
  }
  band(0, span, 61, 64, CREAM[lit ? 3 : 2]);
  plane(c, lit ? 0 : -0.3, lit ? -0.3 : 0, lit ? span : 0.3, lit ? 0.3 : span, 64, LIMESTONE[2]);
  band(0, span, 0, 14, GREEN[lit ? 2 : 1]);
  for (let u = 0; u < span - 0.2; u += 0.72) {
    const end = Math.min(u+0.64, span);
    band(u+0.06, end, 3, 11, GREEN[lit ? 1 : 0]);
    band(u+0.13, end-0.06, 4, 10, GREEN[lit ? 3 : 2]);
    edge(u+0.13, 10, end-0.06, 10, GREEN[lit ? 4 : 3]);
  }
  band(0, span, 0, 2, GREEN[0]);
  band(0, span, 13, 15, BRASS[lit ? 2 : 1]);
  edge(0, 15, span, 15, BRASS[lit ? 3 : 2]);
  return { band, edge };
}

export function window(c, side, x, w, z, h) {
  glazing(c, side, 0, x, w, z, h, { frame: GREEN });
  const { band, edge } = elevation(c, side, 0);
  for (const u of [x, x+w/2]) {
    const span = w/2;
    edge(u+0.16, z+7, u+span*0.72, z+h-9, mix(GLASS[3], GLASS[2], 0.5));
    edge(u+span*0.34, z+7, u+span-0.13, z+h-11, GLASS[3]);
    edge(u+0.13, z+4, u+span-0.09, z+4, GLASS[2]);
  }
  band(x-0.05, x+w+0.05, z-1, z+1, GREEN[2]);
  edge(x-0.05, z+1, x+w+0.05, z+1, GREEN[4]);
}

const chalk = {
  a: [2, 5, 7, 5, 5], c: [6, 1, 1, 1, 6], e: [7, 1, 3, 1, 7],
  f: [7, 1, 3, 1, 1], o: [2, 5, 5, 5, 2],
  s: [6, 1, 2, 4, 3], t: [7, 2, 2, 2, 2], w: [5, 5, 7, 7, 5],
};
sprite('cafe/wallN', 22, 0, 64, (c) => {
  const { band, edge } = cafeWall(c, 's', 22);
  for (const [x, w, heading] of [[0.2, 3.3, 'coffee'], [3.62, 3.25, 'sweet'], [7, 3.2, 'tea']]) {
    band(x, x+w, 30, 52, WALNUT[1]);
    band(x+0.09, x+w-0.09, 32, 50, GREEN[0]);
    edge(x, 52, x+w, 52, OAK[4]);
    edge(x+0.09, 31, x+w-0.09, 31, OAK[2]);
    for (const [i, letter] of [...heading].entries()) {
      for (const [row, bits] of (chalk[letter] ?? []).entries()) {
        for (let col = 0; col < 3; col++) if (bits & (1 << col)) {
          dot(c, [x+0.3+(i*4+col)/16, 0, 48-row], CERAMIC[2]);
        }
      }
    }
    edge(x+0.29, 43, x+w-0.32, 43, GREEN[3]);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 8-row; i++) {
        const u = x+0.31+i*0.22, z = 40-row*3;
        edge(u, z, u+0.05+((i+row)%3)*0.045, z+i%2, CERAMIC[1]);
      }
      edge(x+w-0.61, 40-row*3, x+w-0.3, 40-row*3, BRASS[3]);
    }
  }
  window(c, 's', 11.8, 4.2, 22, 28);
  stairOpening({ band, edge }, 18.1, 20.3);
  for (const x of [11, 17.5]) brassSconce({ band, edge }, x);
});

export function stairOpening({ band, edge }, left, right) {
  band(left-0.09, right+0.09, 0, 57, WALNUT[1]);
  band(left, right, 0, 56, COFFEE[0]);
  band(left+0.07, left+0.44, 0, 55, WALNUT[0]);
  band(left+0.48, right-0.08, 39, 55, mix(COFFEE[0], IRON[0], 0.65));
  edge(left-0.09, 57, right+0.09, 57, OAK[3]);
  edge(left-0.09, 0, left-0.09, 57, OAK[2]);
}

export function brassSconce({ band, edge }, x) {
    band(x-0.26, x+0.28, 32, 53, mix(CREAM[2], BRASS[3], 0.44));
    band(x-0.1, x+0.13, 34, 43, BRASS[1]);
    edge(x-0.06, 35, x-0.06, 42, BRASS[3]);
    band(x-0.2, x+0.22, 42, 47, WARM_LIGHT[3]);
    band(x-0.15, x+0.17, 43, 47, WARM_LIGHT[4]);
    band(x-0.24, x+0.25, 47, 49, BRASS[2]);
    edge(x-0.2, 49, x+0.19, 49, BRASS[4]);
}

sprite('cafe/wallW', 0, 14, 64, (c) => {
  const { band, edge } = cafeWall(c, 'e', 14);
  window(c, 'e', 0.8, 2, 26, 26);
  band(8.8, 11.4, 22, 48, WALNUT[1]);
  band(8.89, 11.31, 24, 46, OAK[3]);
  edge(8.8, 48, 11.4, 48, OAK[4]);
  const random = seeded(43);
  for (let i = 0; i < 58; i++) {
    const u = 8.93 + random()*2.3, z = 25 + random()*20;
    dot(c, [0, u, z], OAK[i % 2 ? 2 : 4]);
  }
  for (const [u, z, w, h, color] of [
    [8.99, 32, 0.58, 11, CREAM[3]], [9.65, 30, 0.57, 14, CERAMIC[2]],
    [10.38, 35, 0.69, 9, BRASS[3]], [10.36, 26, 0.76, 7, CREAM[2]], [9.1, 26, 0.41, 5, GREEN[4]],
  ]) {
    band(u-0.05, u+w, z-1, z+h, OAK[2]);
    band(u, u+w, z, z+h, color);
    dot(c, [0, u+w/2, z+h-1], BRICK[2]);
    for (let row = 3; row < h-1; row += 2) edge(u+0.09, z+h-row, u+w-0.11, z+h-row, mix(color, OAK[1], 0.45));
  }
});

export function sill(c, south, ranges, gap, end) {
  const slab = (start, stop, z, top, ramp) => south
    ? box(c, start, 0, stop, 0.3, z, top, ramp)
    : box(c, 0, start, 0.3, stop, z, top, ramp);
  if (gap) slab(...gap, 0, 2, BRASS);
  for (const [start, stop] of ranges) {
    slab(start, stop, 0, 8, GREEN);
    slab(start, stop, 8, 10, LIMESTONE);
    const { band, edge } = elevation(c, south ? 's' : 'e', 0.3);
    edge(start, 1, stop, 1, GREEN[0]);
    for (let u = start+0.32; u < stop-0.4; u += 0.76) band(u, u+0.49, 3, 6, GREEN[south ? 2 : 1]);
  }
  if (south) {
    for (const [i, u] of [1.2, end-1.1].entries()) {
      vessel(c, u, 0.15, 10, 3, 4, BRICK, SOIL[1], 1);
      foliage(c, u, 0.15, 15, i ? [[-1, 3, 3, 2], [2, 2, 2, 2]] : [[1, 4, 3, 3], [-2, 1, 2, 2]]);
    }
  }
}
sprite('cafe/sillS', 22.3, 0.3, 23, (c) => sill(c, true, [[0, 1.6], [3.4, 22.3]], [1.6, 3.4], 22.3));
sprite('cafe/sillE', 0.3, 14, 10, (c) => sill(c, false, [[-0.3, 6.6], [8.2, 14]], [6.6, 8.2], 14));

export function oakStairs(c) {
  for (let i = 0; i < 6; i++) {
    const back = i*1.3/6, front = (i+1)*1.3/6, z = (6-i)*9;
    box(c, 0, back, 2.2, front, 0, z, [OAK[0], OAK[1], OAK[2], OAK[2], OAK[3]]);
    edge3(c, [0, front, z], [2.2, front, z], OAK[4]);
    edge3(c, [0, front, z-2], [2.2, front, z-2], OAK[1]);
    edge3(c, [0.14, front, z-5], [0.75, front, z-5], OAK[3]);
    edge3(c, [1.2, front, z-7], [2.03, front, z-7], mix(OAK[2], OAK[3], 0.4));
    edge3(c, [2.2, back, z-4], [2.2, front, z-4], OAK[0]);
  }
  for (const [y, z] of [[0.1, 54], [0.5, 36], [0.9, 18], [1.24, 9]]) {
    box(c, 2, y-0.05, 2.12, y+0.03, z, z+10, BRASS);
  }
  edge3(c, [2.05, 0.06, 64], [2.05, 1.27, 19], BRASS[1]);
  edge3(c, [2.05, 0.06, 65], [2.05, 1.27, 20], BRASS[3]);
}
sprite('cafe/stairs', 2.2, 1.3, 68, oakStairs);

function cabinet(c, w, wood = GREEN) {
  box(c, 0, 0, w, 0.9, 0, 16, wood);
  const { band, edge } = elevation(c, 's', 0.9);
  band(0, w, 0, 3, wood[0]);
  const bays = Math.round(w / 0.93);
  for (let i = 0; i < bays; i++) {
    const u = i*w/bays, end = (i+1)*w/bays;
    band(u+0.08, end-0.05, 4, 14, wood[1]);
    band(u+0.16, end-0.13, 5, 13, wood[2]);
    edge(u+0.16, 13, end-0.13, 13, wood[4]);
    edge(u+0.18, 5, end-0.17, 5, wood[3]);
    edge(u+0.31, 11, end-0.29, 11, BRASS[2]);
    dot(c, [u+0.31, 0.9, 11], BRASS[4]);
  }
  const end = elevation(c, 'e', w);
  end.band(0.09, 0.83, 4, 14, wood[0]);
  end.band(0.19, 0.72, 5, 12, wood[2]);
  end.edge(0.19, 12, 0.72, 12, wood[3]);
  box(c, 0, 0, w, 0.9, 16, 18, MARBLE);
  edge3(c, [0, 0.9, 18], [w, 0.9, 18], CERAMIC[3]);
  for (let x = 0.34; x < w-0.4; x += 0.71) {
    edge3(c, [x, 0.16, 18], [x+0.17, 0.43, 18], MARBLE[2]);
    edge3(c, [x+0.17, 0.43, 18], [x+0.34, 0.51, 18], MARBLE[2]);
  }
}

function pastryCase(c) {
  const y = 0.9;
  box(c, 7.6, 0, 10.6, y, 2, 15, CHROME, GLASS[2]);
  const { band, edge } = elevation(c, 's', y);
  band(7.63, 10.54, 3, 15, GLASS[1]);
  band(7.66, 10.5, 5, 14, GLASS[3]);
  band(7.66, 10.5, 5, 10, GLASS[2]);
  for (const [row, z] of [5, 10].entries()) {
    edge(7.66, z, 10.51, z, CHROME[3]);
    for (let i = 0; i < 6; i++) {
      const u = 7.79+i*0.43+(row ? 0.07 : 0);
      const [x, y] = c.P(u, 0.9, z+1);
      ellipse(c.img, x, y, 3, 1, BRASS[0]);
      ellipse(c.img, x, y-1, 2, 1, row ? BRASS[2] : OAK[3]);
      px(c.img, x-1, y-1, row ? WARM_LIGHT[3] : CREAM[2]);
      if (i % 2) px(c.img, x+1, y-2, BRICK[2]);
    }
  }
  for (const u of [7.62, 9.12, 10.55]) {
    band(u, u+0.05, 3, 15, CHROME[2]);
    edge(u+0.07, 13, u+0.34, 15, GLASS[4]);
    edge(u+0.12, 10, u+0.4, 12, mix(GLASS[4], GLASS[3], 0.55));
  }
  const side = elevation(c, 'e', 10.6);
  side.band(0.08, 0.81, 4, 15, GLASS[2]);
  side.edge(0.09, 5, 0.81, 5, GLASS[3]);
  side.edge(0.09, 10, 0.81, 10, GLASS[3]);
  side.edge(0.15, 12, 0.58, 15, GLASS[4]);
  edge(7.62, 15, 10.6, 15, CHROME[3]);
}

sprite('cafe/backBar', 10.6, 0.9, 18, (c) => cabinet(c, 10.6));
sprite('cafe/washBar', 3.8, 0.9, 18, (c) => cabinet(c, 3.8));
sprite('cafe/counter', 10.6, 0.9, 31, (c) => {
  cabinet(c, 10.6);
  pastryCase(c);
  box(c, 1.03, 0.13, 2.16, 0.74, 18, 21, IRON);
  box(c, 1.08, 0.15, 1.69, 0.43, 21, 27, IRON, CHROME[1]);
  elevation(c, 's', 0.43).band(1.14, 1.62, 23, 26, GLASS[3]);
  edge3(c, [1.18, 0.43, 25], [1.47, 0.43, 25], GLASS[4]);
  for (const x of [1.22, 1.43, 1.64, 1.85, 2.04]) dot(c, [x, 0.6, 21], x > 1.8 ? GREEN[4] : CERAMIC[1]);
  plane(c, 3.8, 0.41, 3.8, 0.42, 18, GREEN[1]);
  plane(c, 3.91, 0.47, 3.58, 0.3, 18, GREEN[3]);
  for (let i = 0; i < 20; i++) edge3(c, [4+i*0.176, 0.47, 18], [4+i*0.176, 0.73, 18], GREEN[2]);
  plane(c, 7.9, 0.3, 0.9, 0.55, 19, BRICK[1]);
  plane(c, 7.95, 0.32, 0.8, 0.48, 20, CREAM[3]);
  edge3(c, [8.35, 0.32, 20], [8.35, 0.8, 20], OAK[2]);
  for (const y of [0.4, 0.54, 0.66]) for (const x of [8.03, 8.41]) {
    edge3(c, [x, y, 20], [x+0.23, y, 20], CREAM[1]);
  }
  box(c, 9.5, 0.23, 10.02, 0.66, 18, 21, IRON);
  face(c, [[9.3, 0.31, 25], [10.2, 0.31, 25], [10.2, 0.72, 21], [9.3, 0.72, 21]], IRON[0]);
  face(c, [[9.39, 0.36, 25], [10.11, 0.36, 25], [10.11, 0.65, 22], [9.39, 0.65, 22]], GLASS[2]);
  edge3(c, [9.43, 0.41, 24.5], [9.97, 0.41, 24.5], GLASS[4]);
});

function mug(c, x, y, z, rx = 3, height = 4, color = CERAMIC) {
  const [u, v] = c.P(x, y, z);
  rect(c.img, u+rx-1, v-height+1, 3, 3, color[1]);
  px(c.img, u+rx, v-height+2, color[0]);
  vessel(c, x, y, z, rx, height, color, color[0], 1);
}

const station = (name, w, height, draw, d = 0.9) => sprite('cafe/st/'+name, w, d, height, draw);

station('cups', 0.9, 17, (c) => {
  plane(c, 0.02, 0.08, 0.86, 0.74, 0, OAK[2]);
  for (const [x, y, count, color] of [[0.27, 0.26, 4, CERAMIC], [0.67, 0.34, 3, CREAM], [0.39, 0.68, 2, CERAMIC]]) {
    for (let i = 0; i < count; i++) mug(c, x, y, i*3, 3, 4, color);
  }
});

station('grinder', 1, 23, (c) => {
  box(c, 0.14, 0.08, 0.84, 0.81, 0, 3, IRON);
  box(c, 0.21, 0.1, 0.79, 0.59, 3, 13, IRON);
  box(c, 0.3, 0.58, 0.69, 0.74, 8, 11, CHROME);
  vessel(c, 0.5, 0.35, 13, 6, 6, GLASS, COFFEE[1], 3);
  const [x, y] = c.P(0.5, 0.35, 19);
  for (const [dx, dy] of [[-2, 0], [0, -1], [2, 1], [3, -1]]) px(c.img, x+dx, y+dy, COFFEE[3]);
  line(c.img, x-5, y-2, x+2, y-3, GLASS[4]);
  dot(c, [0.45, 0.6, 6], BRASS[3]);
});

station('espresso', 1.6, 23, (c) => {
  box(c, 0.02, 0.02, 1.58, 0.89, 0, 3, CHROME);
  for (let x = 0.1; x < 1.58; x += 0.14) edge3(c, [x, 0.57, 3], [x, 0.87, 3], CHROME[1]);
  box(c, 0.04, 0.02, 1.54, 0.55, 3, 16, CHROME);
  elevation(c, 's', 0.55).band(0.1, 1.49, 4, 12, CHROME[0]);
  box(c, 0.04, 0.02, 1.54, 0.68, 12, 16, CHROME);
  const front = elevation(c, 's', 0.68);
  front.edge(0.06, 16, 1.52, 16, CHROME[4]);
  front.edge(0.1, 13, 1.48, 13, CHROME[1]);
  const side = elevation(c, 'e', 1.54);
  side.band(0.08, 0.47, 4, 11, CHROME[1]);
  side.band(0.09, 0.34, 6, 9, CHROME[2]);
  side.edge(0.06, 15, 0.63, 15, CHROME[3]);
  for (const x of [0.35, 1.03]) {
    vessel(c, x, 0.61, 10, 3, 2, CHROME, CHROME[2], 0);
    edge3(c, [x, 0.63, 10], [x+0.11, 0.87, 9], BRASS[1]);
    dot(c, [x+0.11, 0.87, 9], CHROME[2]);
    for (const dx of [-0.12, 0, 0.12]) dot(c, [x+dx, 0.68, 14], dx ? CHROME[0] : WARM_LIGHT[2]);
  }
  mug(c, 0.35, 0.75, 3);
  mug(c, 0.48, 0.29, 16, 3, 3);
  mug(c, 0.94, 0.29, 16, 3, 3);
  edge3(c, [1.4, 0.62, 12], [1.43, 0.8, 5], CHROME[3]);
  dot(c, [1.43, 0.8, 5], CHROME[0]);
});

station('steamer', 1, 20, (c) => {
  box(c, 0.12, 0.07, 0.88, 0.77, 0, 3, IRON);
  vessel(c, 0.5, 0.39, 3, 6, 12, CHROME, CHROME[2], 1);
  const [x, y] = c.P(0.5, 0.39, 15);
  ellipse(c.img, x, y-1, 3, 1, CHROME[4]);
  rect(c.img, x-3, y+5, 5, 3, CHROME[0]);
  px(c.img, x-2, y+6, WARM_LIGHT[2]);
  edge3(c, [0.71, 0.46, 11], [0.85, 0.71, 9], CHROME[3]);
  edge3(c, [0.85, 0.71, 9], [0.86, 0.71, 4], CHROME[2]);
});

station('kettle', 0.8, 18, (c) => {
  const [x, y] = c.P(0.44, 0.45, 1);
  ellipse(c.img, x+5, y-7, 4, 4, IRON[1]);
  ellipse(c.img, x+5, y-7, 2, 2, IRON[3]);
  ellipse(c.img, x, y, 7, 3, IRON[0]);
  vessel(c, 0.44, 0.45, 2, 6, 8, CHROME, CHROME[3], 0);
  polygon(c.img, [[x-5, y-4], [x-10, y-7], [x-10, y-11], [x-8, y-10], [x-7, y-8], [x-4, y-7]], CHROME[2]);
  line(c.img, x-10, y-11, x-8, y-10, CHROME[4]);
  ellipse(c.img, x, y-11, 2, 1, IRON[1]);
});

station('fridge', 1.1, 17, (c) => {
  box(c, 0.03, 0.04, 1.07, 0.85, 0, 15, CHROME);
  const { band, edge } = elevation(c, 's', 0.85);
  band(0.09, 1.01, 2, 13, CHROME[1]);
  band(0.14, 0.96, 3, 12, CHROME[2]);
  edge(0.14, 12, 0.96, 12, CHROME[4]);
  edge(0.26, 8, 0.56, 8, CHROME[1]);
  edge(0.26, 9, 0.56, 9, CHROME[4]);
  for (const x of [0.67, 0.77, 0.87]) edge(x, 4, x+0.03, 6, CHROME[1]);
  dot(c, [0.87, 0.85, 11], GREEN[3]);
});

station('syrup', 1, 17, (c) => {
  box(c, 0.03, 0.08, 0.96, 0.82, 0, 2, WALNUT);
  for (const [x, y, colors, h] of [[0.23, 0.28, BRASS, 9], [0.56, 0.25, GREEN, 11],
    [0.78, 0.48, BRICK, 9], [0.36, 0.63, OAK, 8]]) {
    vessel(c, x, y, 2, 3, h, colors, colors[1], 0);
    const [u, v] = c.P(x, y, 2);
    rect(c.img, u-2, v-5, 4, 3, CREAM[2]);
    px(c.img, u-1, v-4, colors[1]);
    rect(c.img, u-1, v-h-2, 3, 2, CHROME[2]);
    rect(c.img, u-2, v-h-3, 4, 1, CHROME[4]);
  }
  edge3(c, [0.05, 0.82, 2], [0.95, 0.82, 2], OAK[3]);
});

station('sink', 1.6, 14, (c) => {
  plane(c, 0.06, 0.08, 1.49, 0.76, 1, CHROME[2]);
  plane(c, 0.13, 0.14, 1.34, 0.62, 1, CHROME[4]);
  plane(c, 0.21, 0.22, 1.17, 0.47, 1, CHROME[0]);
  plane(c, 0.31, 0.31, 0.98, 0.32, 1, GLASS[2]);
  edge3(c, [0.32, 0.54, 1], [1.22, 0.54, 1], GLASS[3]);
  dot(c, [0.72, 0.47, 1], IRON[1]);
  const [u, v] = c.P(0.77, 0.16, 1);
  line(c.img, u, v, u, v-9, CHROME[1]);
  line(c.img, u-1, v-1, u-1, v-9, CHROME[4]);
  line(c.img, u-1, v-9, u-5, v-8, CHROME[3]);
  line(c.img, u-5, v-8, u-6, v-6, CHROME[2]);
  vessel(c, 1.42, 0.21, 1, 2, 5, GREEN, GREEN[2], 0);
});

station('dishReturn', 1.4, 16, (c) => {
  box(c, 0.07, 0.08, 1.32, 0.82, 0, 3, CHROME);
  for (const [i, x] of [0.24, 0.43, 0.64, 0.85, 1.05].entries()) {
    face(c, [[x, 0.16, 10+i%2], [x, 0.68, 11+i%2], [x+0.12, 0.74, 3], [x+0.12, 0.14, 3]], i % 2 ? CREAM[2] : CERAMIC[2]);
    edge3(c, [x, 0.19, 10+i%2], [x, 0.65, 11+i%2], CERAMIC[3]);
  }
  for (const x of [0.09, 1.29]) edge3(c, [x, 0.8, 2], [x, 0.8, 7], CHROME[2]);
  edge3(c, [0.09, 0.8, 6], [1.29, 0.8, 6], CHROME[1]);
  edge3(c, [0.09, 0.8, 7], [1.29, 0.8, 7], CHROME[3]);
});

station('trash', 0.7, 21, (c) => {
  vessel(c, 0.35, 0.35, 0, 6, 14, IRON, IRON[0], 1);
  vessel(c, 0.35, 0.35, 13, 6, 3, CHROME, CHROME[2], 0);
  const [x, y] = c.P(0.35, 0.35, 16);
  line(c.img, x-2, y, x+2, y, IRON[1]);
  dot(c, [0.28, 0.65, 1], CHROME[2]);
}, 0.7);

sprite('cafe/crate', 0.6, 0.6, 14, (c) => {
  box(c, 0, 0, 0.6, 0.6, 0, 14, OAK);
  plane(c, 0.08, 0.08, 0.44, 0.44, 14, WALNUT[1]);
  for (const z of [3, 7, 11]) {
    edge3(c, [0, 0.6, z], [0.6, 0.6, z], OAK[1]);
    edge3(c, [0.6, 0, z], [0.6, 0.6, z], OAK[0]);
  }
  for (const x of [0.06, 0.51]) {
    edge3(c, [x, 0.6, 1], [x, 0.6, 13], OAK[4]);
    for (const z of [2, 12]) dot(c, [x, 0.6, z], WALNUT[2]);
  }
  elevation(c, 's', 0.6).band(0.17, 0.4, 6, 10, CREAM[2]);
  edge3(c, [0.23, 0.6, 8], [0.34, 0.6, 8], OAK[1]);
});

const furniture = (name, w, d, height, draw, outline) => sprite('f/'+name, w, d, height, draw, outline);

export function legs(c, w, d, height, ramp = WALNUT, inset = 0.08) {
  for (const x of [inset, w-inset-0.09]) for (const y of [inset, d-inset-0.09]) {
    box(c, x, y, x+0.09, y+0.09, 0, height, ramp);
  }
}

furniture('table', 1, 1, 25, (c) => {
  vessel(c, 0.5, 0.5, 0, 7, 2, IRON, IRON[2], 0);
  vessel(c, 0.5, 0.5, 2, 2, 10, IRON, IRON[2], 0);
  vessel(c, 0.5, 0.5, 12, 11, 2, OAK, OAK[4], 0);
  for (const y of [0.35, 0.54, 0.69]) edge3(c, [0.26, y, 14], [0.74, y, 14], OAK[3]);
  plane(c, 0.29, 0.27, 0.25, 0.22, 14, CREAM[2]);
  vessel(c, 0.64, 0.55, 14, 2, 4, GREEN, GREEN[1], 0);
  edge3(c, [0.64, 0.55, 18], [0.57, 0.52, 21], FOLIAGE[4]);
  dot(c, [0.57, 0.51, 21], WARM_LIGHT[3]);
});

furniture('chair', 0.5, 0.5, 21, (c) => {
  legs(c, 0.5, 0.5, 8, WALNUT, 0.04);
  box(c, 0.01, 0.01, 0.49, 0.49, 7, 9, OAK);
  for (const y of [0.15, 0.29, 0.41]) edge3(c, [0.07, y, 9], [0.43, y, 9], BRASS[1]);
  for (const x of [0.03, 0.4]) box(c, x, 0.02, x+0.07, 0.09, 8, 18, WALNUT);
  box(c, 0.01, 0.01, 0.49, 0.13, 15, 19, OAK);
  edge3(c, [0.05, 0.13, 18], [0.45, 0.13, 18], OAK[4]);
  edge3(c, [0.09, 0.1, 12], [0.41, 0.1, 12], WALNUT[3]);
});

export function foliage(c, x, y, z, leaves, split = false) {
  const [u, v] = c.P(x, y, z);
  for (const [dx, dy] of leaves) line(c.img, u, v+1, u+dx, v-dy, FOLIAGE[2]);
  for (const [i, [dx, dy, rx, ry]] of leaves.entries()) {
    const a = u+dx, b = v-dy, light = dx < 1 ? 4 : 3;
    ellipse(c.img, a, b, rx, ry, FOLIAGE[1]);
    ellipse(c.img, a-1, b-1, rx-1, ry-1, FOLIAGE[light]);
    line(c.img, a-Math.floor(rx/2), b-1, a+Math.floor(rx/2), b, FOLIAGE[light+1]);
    if (split) for (const s of [-1, 1]) {
      line(c.img, a+s*2, b+1, a+s*(rx-1), b+ry-1, FOLIAGE[1]);
    }
    if (i % 2) px(c.img, a-1, b-ry, FOLIAGE[5]);
  }
}

const sprigs = [[5, 8, 4, 3], [-4, 7, 5, 3], [0, 11, 4, 4], [3, 4, 4, 2], [-6, 3, 4, 2], [-1, 5, 4, 3]];
function potted(c, x, y, z, ramp, leaves = sprigs, size = 5, height = 7) {
  vessel(c, x, y, z, size, height, ramp, SOIL[1]);
  foliage(c, x, y, z+height, leaves);
}

furniture('plant', 0.8, 0.8, 26, (c) => potted(c, 0.4, 0.4, 0, BRICK));
furniture('monstera', 0.8, 0.8, 36, (c) => {
  vessel(c, 0.4, 0.4, 0, 6, 9, CREAM, SOIL[1]);
  foliage(c, 0.4, 0.4, 9, [[6, 15, 6, 4], [-5, 18, 7, 5], [1, 21, 6, 5], [-7, 10, 6, 4], [6, 8, 6, 4]], true);
});
furniture('fiddleFig', 1, 0.9, 43, (c) => {
  vessel(c, 0.52, 0.45, 0, 8, 11, OAK, SOIL[1]);
  const [x, y] = c.P(0.52, 0.45, 0);
  for (let i = 0; i < 3; i++) line(c.img, x-5+i*4, y-8, x-4+i*3, y-2, OAK[i % 2 ? 1 : 4]);
  edge3(c, [0.51, 0.45, 11], [0.48, 0.45, 28], OAK[2]);
  foliage(c, 0.48, 0.45, 24, [[6, 5, 5, 5], [-6, 4, 5, 5], [5, 11, 5, 5], [-5, 11, 5, 6], [0, 13, 5, 5]]);
});
furniture('plantStand', 1.2, 0.6, 38, (c) => {
  legs(c, 1.2, 0.6, 14);
  box(c, 0.03, 0.04, 1.17, 0.57, 5, 7, OAK);
  potted(c, 0.94, 0.34, 7, CREAM, [[2, 4, 3, 2], [-2, 3, 3, 2]], 4, 5);
  box(c, 0.02, 0.04, 0.68, 0.56, 14, 16, OAK);
  potted(c, 0.36, 0.29, 16, BRICK, [[3, 5, 3, 3], [-3, 6, 4, 3], [-1, 9, 4, 3]], 4, 5);
});

function lamp(c, height) {
  vessel(c, 0.3, 0.3, 0, 5, 2, BRASS, BRASS[3], 0);
  box(c, 0.25, 0.25, 0.35, 0.35, 2, height-5, BRASS);
  const [x, y] = c.P(0.3, 0.3, height);
  const width = height > 30 ? 9 : 7;
  polygon(c.img, [[x-5, y+1], [x+4, y+1], [x+width, y+9], [x+width-2, y+12],
    [x-width+2, y+12], [x-width, y+10]], WARM_LIGHT[2]);
  polygon(c.img, [[x-5, y+1], [x-1, y+1], [x-2, y+10], [x-width+1, y+10]], WARM_LIGHT[3]);
  polygon(c.img, [[x+2, y+1], [x+5, y+1], [x+width, y+9], [x+3, y+11]], BRASS[2]);
  ellipse(c.img, x, y+10, width-1, 2, BRASS[1]);
  ellipse(c.img, x, y+10, width-3, 1, WARM_LIGHT[4]);
  ellipse(c.img, x, y+1, 5, 2, CREAM[3]);
  line(c.img, x-4, y+3, x-width+2, y+8, WARM_LIGHT[4]);
}
furniture('lamp', 0.6, 0.6, 23, (c) => lamp(c, 22));
furniture('floorLamp', 0.6, 0.6, 45, (c) => lamp(c, 43));

const PLUM = ['#302037', '#533252', '#714563', '#935e80', '#bb81a0'];
for (const rotated of [false, true]) {
  const suffix = rotated ? '/r' : '';
  furniture('sofa'+suffix, rotated ? 0.9 : 2, rotated ? 2 : 0.9, 26, (c) => {
    // A positive quarter turn sends the seat's +y direction to -x.
    const part = (x, y, w, d, z, top, ramp) => rotated
      ? box(c, 0.9-y-d, x, 0.9-y, x+w, z, top, ramp)
      : box(c, x, y, x+w, y+d, z, top, ramp);
    const stitch = (x, y, end, z, color) => rotated
      ? edge3(c, [0.9-y, x, z], [0.9-y, end, z], color)
      : edge3(c, [x, y, z], [end, y, z], color);
    for (const x of [0.11, 1.77]) for (const y of [0.08, 0.69]) part(x, y, 0.12, 0.12, 0, 4, WALNUT);
    part(0, 0.04, 2, 0.83, 3, 8, PLUM);
    part(0.04, 0.03, 1.92, 0.26, 7, 23, PLUM);
    stitch(0.12, 0.04, 1.88, 21, PLUM[2]);
    if (rotated) {
      const back = elevation(c, 'e', 0.87);
      back.band(0.16, 1.84, 10, 20, PLUM[2]);
      back.edge(0.16, 20, 1.84, 20, PLUM[3]);
      back.edge(0.16, 10, 1.84, 10, PLUM[0]);
      back.edge(1, 10, 1, 20, PLUM[1]);
    }
    for (const x of [0.21, 1.01]) {
      part(x, 0.23, 0.78, 0.13, 10, 21, PLUM);
      stitch(x+0.08, 0.35, x+0.63, 20, PLUM[4]);
      part(x, 0.31, 0.78, 0.55, 8, 12, PLUM);
      stitch(x+0.035, 0.82, x+0.73, 12, PLUM[3]);
      stitch(x+0.13, 0.86, x+0.68, 10, PLUM[2]);
    }
    for (const x of [0.02, 1.81]) {
      part(x, 0.15, 0.17, 0.75, 7, 16, PLUM);
      stitch(x+0.02, 0.8, x+0.15, 16, PLUM[3]);
    }
    stitch(0.12, 0.87, 1.88, 5, PLUM[1]);
  });

  const w = rotated ? 0.7 : 1.4, d = rotated ? 1.4 : 0.7;
  furniture('coffeeTable'+suffix, w, d, 16, (c) => {
    legs(c, w, d, 8);
    box(c, 0.08, 0.08, w-0.08, d-0.08, 3, 4, WALNUT);
    box(c, 0, 0, w, d, 7, 10, OAK);
    for (const t of [0.14, 0.29, 0.46, 0.57]) {
      const a = rotated ? [t, 0.12, 10] : [0.12, t, 10];
      const b = rotated ? [t, d-0.12, 10] : [w-0.12, t, 10];
      edge3(c, a, b, OAK[3]);
    }
    box(c, 0.13, 0.16, 0.46, 0.45, 10, 12, BRICK);
    edge3(c, [0.17, 0.45, 11], [0.43, 0.45, 11], CREAM[2]);
    vessel(c, w-0.19, d-0.19, 10, 2, 3, CERAMIC, BRASS[3], 0);
  });

  const depth = rotated ? 1.4 : 0.6;
  furniture('shelf'+suffix, rotated ? 0.6 : 1.4, depth, 43, (c) => {
    const part = (x, y, w, d, z, top, ramp) => rotated
      ? box(c, y, 1.4-x-w, y+d, 1.4-x, z, top, ramp)
      : box(c, x, y, x+w, y+d, z, top, ramp);
    part(0, 0, 1.4, 0.13, 0, 40, WALNUT);
    for (const z of [2, 13, 25]) {
      part(0, 0, 1.4, 0.6, z, z+2, OAK);
      for (const [i, x] of [0.15, 0.28, 0.4, 0.56, 0.76, 0.9, 1.04, 1.15].entries()) {
        if ((i+z)%5 === 0) continue;
        const ramp = [BRICK, GREEN, BRASS, GLASS, PLUM][(i+z)%5];
        const height = 5+(i*3+z)%4;
        part(x, 0.24, 0.08+(i%2)*0.02, 0.34, z+2, z+2+height, ramp);
        part(x, 0.57, 0.08+(i%2)*0.02, 0.02, z+4, z+5, CREAM);
      }
    }
    for (const x of [0, 1.3]) {
      part(x, 0, 0.1, 0.27, 0, 39, WALNUT);
      part(x, 0.5, 0.1, 0.1, 0, 39, OAK);
    }
    part(0, 0, 1.4, 0.6, 38, 40, OAK);
  });
}

const WEAVE = [BRICK[1], BRICK[2], BRICK[3], BRASS[3], CREAM[2]];
sprite('cafe/nook', 5.8, 4.4, 4, (c) => {
  box(c, 0, 0, 5.8, 4.4, 0, 4, OAK);
  for (let row = 1; row < 11; row++) {
    const y = row*0.4;
    edge3(c, [0, y, 4], [5.8, y, 4], OAK[2]);
    for (let x = 0.85+(row%3)*0.57; x < 5.8; x += 2.3) {
      edge3(c, [x, y-0.4, 4], [x, y, 4], OAK[2]);
    }
  }
  edge3(c, [0, 4.4, 2], [5.8, 4.4, 2], WALNUT[2]);
  edge3(c, [5.8, 0, 2], [5.8, 4.4, 2], WALNUT[1]);
  plane(c, 0.4, 0.4, 5, 3.6, 4, WEAVE[0]);
  plane(c, 0.51, 0.51, 4.78, 3.38, 4, WEAVE[3]);
  plane(c, 0.62, 0.62, 4.56, 3.16, 4, WEAVE[1]);
  const random = seeded(571);
  for (let i = 0; i < 360; i++) {
    const x = 0.7+random()*4.36, y = 0.7+random()*3;
    dot(c, [x, y, 4], mix(WEAVE[1], WEAVE[i % 2 ? 2 : 0], 0.44));
  }
});

for (const eastBack of [false, true]) {
  furniture(eastBack ? 'boothR' : 'boothL', 0.6, 1.9, 24, (c) => {
    box(c, 0, 0, 0.6, 1.9, 0, 7, OAK);
    const plinth = elevation(c, 'e', 0.6);
    plinth.edge(0.1, 2, 1.8, 2, WALNUT[1]);
    const cushion = (x, end, y, front, z, top) => box(c,
      eastBack ? 0.6-end : x, y, eastBack ? 0.6-x : end, front, z, top, LEATHER);
    for (const y of [0.04, 0.98]) cushion(0.13, 0.6, y, y+0.88, 7, 11);
    cushion(0, 0.18, 0, 1.9, 7, 24);
    const back = elevation(c, 'e', eastBack ? 0.6 : 0.18);
    back.band(0.1, 1.8, 12, 22, LEATHER[eastBack ? 1 : 2]);
    back.edge(0.1, 22, 1.8, 22, LEATHER[3]);
    for (const y of eastBack ? [0.1, 1.8] : [0.48, 0.95, 1.42]) {
      back.edge(y, 12, y, 22, LEATHER[0]);
    }
  });
}

furniture('boothTable', 0.9, 1.2, 24, (c) => {
  box(c, 0.16, 0.3, 0.74, 0.9, 0, 2, IRON);
  box(c, 0.36, 0.49, 0.54, 0.71, 2, 12, IRON);
  box(c, 0, 0, 0.9, 1.2, 12, 14, OAK);
  edge3(c, [0.13, 1.2, 13], [0.8, 1.2, 13], OAK[4]);
  box(c, 0.49, 0.28, 0.77, 0.58, 14, 17, WALNUT);
  box(c, 0.53, 0.31, 0.71, 0.5, 16, 19, CREAM);
  vessel(c, 0.28, 0.76, 14, 2, 4, GLASS, GLASS[0], 1);
  edge3(c, [0.28, 0.76, 18], [0.2, 0.76, 22], FOLIAGE[3]);
  dot(c, [0.2, 0.76, 22], BRICK[4]);
});

furniture('planter', 0.5, 4, 27, (c) => {
  box(c, 0, 0, 0.5, 4, 0, 14, OAK);
  plane(c, 0.07, 0.08, 0.36, 3.84, 14, SOIL[1]);
  const side = elevation(c, 'e', 0.5);
  for (const z of [3, 7, 11]) side.edge(0, z, 4, z, WALNUT[2]);
  for (const y of [0.38, 0.95, 1.5, 2.05, 2.6, 3.1, 3.65]) {
    foliage(c, 0.25, y, 14, [[-3, 6, 4, 3], [1, 9, 3, 3], [4, 4, 4, 3], [-2, 3, 3, 2]]);
  }
  for (const y of [0.68, 1.68, 2.82, 3.6]) {
    side.edge(y, 14, y+0.13, 5, FOLIAGE[2]);
    for (const [dy, z] of [[0.05, 12], [0.01, 9], [0.13, 6]]) {
      const [u, v] = c.P(0.5, y+dy, z);
      ellipse(c.img, u, v, 2, 2, FOLIAGE[3]);
      px(c.img, u-1, v-1, FOLIAGE[5]);
    }
  }
});

furniture('retailShelf', 0.55, 3, 46, (c) => {
  box(c, 0, 0, 0.1, 3, 0, 44, WALNUT);
  for (const z of [3, 16, 29]) {
    box(c, 0, 0, 0.55, 3, z-2, z, OAK);
    for (const [i, y] of [0.26, 0.7, 1.14, 1.58, 2.02, 2.46].entries()) {
      if (z === 16 && i >= 2) {
        vessel(c, 0.29, y+0.1, z, 2, 3, CERAMIC, CERAMIC[0], 0);
        vessel(c, 0.29, y+0.1, z+3, 2, 3, CERAMIC, CERAMIC[0], 0);
        dot(c, [0.46, y+0.1, z+4], CERAMIC[2]);
      } else {
        const ramp = [OAK, BRICK, GREEN][(i+z)%3], top = z+7+i%2;
        box(c, 0.18, y, 0.43, y+0.29, z, top-1, ramp);
        box(c, 0.22, y+0.03, 0.39, y+0.26, top-1, top, ramp);
        elevation(c, 'e', 0.43).band(y+0.05, y+0.23, z+2, z+5, CREAM[2]);
      }
    }
  }
  box(c, 0, 0, 0.55, 0.11, 0, 44, OAK);
  box(c, 0, 2.89, 0.55, 3, 0, 44, OAK);
  box(c, 0, 0, 0.55, 3, 38, 46, OAK);
  const sign = elevation(c, 'e', 0.55);
  sign.band(0.74, 2.26, 39, 45, WALNUT[1]);
  const beans = [[3,5,3,5,3], chalk.e, chalk.a, [5,7,7,7,5], chalk.s];
  for (const [i, letter] of beans.entries()) {
    for (const [row, bits] of letter.entries()) {
      for (let col = 0; col < 3; col++) if (bits & (1 << col)) {
        dot(c, [0.55, 2.1-(i*4+col)/16, 44-row], CREAM[3]);
      }
    }
  }
});

furniture('coatRack', 0.6, 0.6, 45, (c) => {
  vessel(c, 0.3, 0.3, 0, 6, 2, IRON, IRON[3], 0);
  box(c, 0.25, 0.25, 0.35, 0.35, 2, 42, IRON);
  const [u, v] = c.P(0.3, 0.3, 41);
  line(c.img, u-6, v-1, u+6, v-1, IRON[3]);
  dot(c, [0.3, 0.3, 44], BRASS[3]);
  polygon(c.img, [[u-4,v], [u-9,v+5], [u-8,v+18], [u-6,v+18], [u-6,v+23],
    [u+1,v+24], [u+1,v+6]], WALNUT[2]);
  line(c.img, u-6, v+6, u-6, v+17, WALNUT[3]);
  line(c.img, u-4, v+2, u-2, v+8, OAK[3]);
  line(c.img, u-1, v+7, u-1, v+22, WALNUT[1]);
  for (const y of [10, 14, 18]) px(c.img, u-2, v+y, BRASS[2]);
  polygon(c.img, [[u+2,v], [u+6,v+1], [u+6,v+17], [u+3,v+16]], BRICK[3]);
  for (const y of [4, 8, 12, 15]) line(c.img, u+3, v+y, u+6, v+y+1, CREAM[2]);
  vessel(c, 0.44, 0.29, 0, 3, 8, BRASS, IRON[1], 1);
  edge3(c, [0.44, 0.29, 7], [0.52, 0.29, 18], GREEN[3]);
  edge3(c, [0.52, 0.29, 16], [0.52, 0.29, 21], IRON[2]);
  edge3(c, [0.52, 0.29, 21], [0.59, 0.29, 20], BRASS[3]);
});

furniture('armchair', 0.9, 0.8, 18, (c) => {
  legs(c, 0.9, 0.8, 4);
  box(c, 0, 0.06, 0.9, 0.8, 3, 7, FABRIC_TEAL);
  box(c, 0.04, 0, 0.86, 0.24, 6, 18, FABRIC_TEAL);
  box(c, 0.16, 0.24, 0.74, 0.76, 7, 9, FABRIC_TEAL);
  for (const x of [0, 0.74]) {
    box(c, x, 0, x+0.16, 0.33, 10, 17, FABRIC_TEAL);
    box(c, x, 0.19, x+0.16, 0.77, 7, 12, FABRIC_TEAL);
  }
  edge3(c, [0.18, 0.76, 9], [0.72, 0.76, 9], FABRIC_TEAL[2]);
});

function rug(c, w, d, round, runner) {
  const [x, y] = c.P(w/2, d/2, 0);
  if (round) {
    for (const [i, inset] of [0, 2, 4, 6, 8].entries()) {
      ellipse(c.img, x, y, 23-inset, 12-Math.round(inset*0.53), WEAVE[i]);
    }
    ellipse(c.img, x, y, 11, 5, WEAVE[2]);
    for (const dx of [-7, 0, 7]) polygon(c.img, [[x+dx-3,y], [x+dx,y-2], [x+dx+3,y], [x+dx,y+2]], BRASS[3]);
    return;
  }
  plane(c, 0, 0, w, d, 0, WEAVE[0]);
  plane(c, 0.05, 0.05, w-0.1, d-0.1, 0, WEAVE[3]);
  plane(c, 0.13, 0.13, w-0.26, d-0.26, 0, WEAVE[1]);
  plane(c, 0.2, 0.2, w-0.4, d-0.4, 0, WEAVE[2]);
  const longX = w > d;
  const length = longX ? w : d;
  const breadth = longX ? d : w;
  const point = (u, v) => longX ? [u, v, 0] : [v, u, 0];
  const motifs = runner ? 5 : 3;
  for (let i = 0; i < motifs; i++) {
    const u = length*(i+1)/(motifs+1), v = breadth/2;
    face(c, [point(u-0.19,v), point(u,v-0.21), point(u+0.19,v), point(u,v+0.21)], WEAVE[0]);
    face(c, [point(u-0.11,v), point(u,v-0.13), point(u+0.11,v), point(u,v+0.13)], WEAVE[3]);
    dot(c, point(u,v), WEAVE[1]);
  }
  for (let v = 0.12; v < breadth-0.06; v+=0.095) {
    for (const u of [0.02, length-0.09]) edge3(c, point(u,v), point(u+0.07,v), WEAVE[4]);
  }
}

for (const [name, w, d, runner] of [['rug', 2.2, 1.4, false], ['rugRunner', 3, 0.8, true]]) {
  furniture(name, w, d, 0, (c) => rug(c, w, d, false, runner), false);
  furniture(name+'/r', d, w, 0, (c) => rug(c, d, w, false, runner), false);
}
furniture('rugRound', 2, 1.2, 0, (c) => rug(c, 2, 1.2, true, false), false);

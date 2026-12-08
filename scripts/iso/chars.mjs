import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { HAIRS, PANTS, SHIRTS, SKINS } from '../../shared/state.ts';
import { BLOOM, BRASS, CERAMIC, CREAM, FABRIC_TEAL, IRON, LEATHER, PAINT_YELLOW, SLATE } from '../env/palette.mjs';
import { SHADOW, blit, contactSheet, ellipse, image, mix, png, px, ramp, rect, selSprite } from '../pixel.mjs';

const W = 32, H = 56, FRAMES = 11, DIRS = 4;
const origin = [16, 51];
const WIDTH = W * DIRS * FRAMES;
const garments = ['shirt', 'hoodie', 'jacket', 'sweater'];
const overlays = { apron: CREAM.slice(0, 3), vestTeal: FABRIC_TEAL.slice(1), vestNavy: SLATE.slice(0, 3) };
const boots = IRON.slice(1, 4);
const tie = BLOOM.pink;

function pose(dir, frame) {
  const back = dir % 2 === 1;
  const side = dir < 2 ? -1 : 1;
  const seated = frame === 4 || frame === 10;
  const alt = frame % 2;
  const body = seated ? 9 : frame === 5 ? 1 : frame < 4 && alt ? -1 : 0;
  const stride = [1, 0, -1, 0][frame] ?? 0;
  const slope = back ? -1 : 1;
  const headX = 3;
  const headY = 8 + body;
  const hips = [[1, 31 + body], [-3, 32 + body]];
  const feet = [
    [stride * 3 + Number(frame === 1) * 2, 49 + stride * slope * 2 - Number(frame === 1) * 4],
    [stride * -4 + Number(frame === 3) * 2, 49 - stride * slope * 2 - Number(frame === 3) * 4],
  ];
  if (frame >= 4) {
    feet[0][0] = 2;
    feet[1][0] = -2;
    feet[1][1] = 50;
  }
  if (seated) {
    feet[0] = [9, back ? 46 : 49];
    feet[1] = [6, back ? 48 : 51];
  }
  const shoulders = [[3, 19 + body], [-5, 21 + body]];
  let hands = [[4 - stride * 2, 32 + body - stride * slope], [-5 + stride * 3, 33 + body + stride * slope]];
  if (seated) hands = [[9, back ? 38 : 40], [6, back ? 39 : 42]];
  if (frame === 6 || frame === 7) hands = [[8 + alt, 24 + alt], [6 - alt, 26 - alt]];
  if (frame === 8 || frame === 9) hands = [[7 + alt * 4, 30 - alt], [5 + alt * 4, 33 - alt]];
  if (frame === 10) hands[1] = [headX + 5, headY + 7];
  const elbows = hands.map(([x, y], i) => [
    Math.round((x + shoulders[i][0]) / 2) - (y < 29 + body ? 2 : 0),
    y < 30 + body ? 27 + body + i : Math.round((y + shoulders[i][1]) / 2),
  ]);
  return {
    side, back, seated, body, headX, headY, hips, feet, shoulders, elbows, hands, frame,
    X: (u) => origin[0] + side * u,
  };
}

// Geometry faces positive u. Lighting is applied in screen space after reflection.
function panel(s, p, points, [shade, base, light]) {
  const screen = points.map(([u, y]) => [p.X(u), y]);
  const ys = screen.map(([, y]) => y);
  for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
    const edges = [];
    for (let i = 0; i < screen.length; i++) {
      const [ax, ay] = screen[i];
      const [bx, by] = screen[(i + 1) % screen.length];
      if ((ay > y) !== (by > y)) edges.push(ax + (y - ay) * (bx - ax) / (by - ay));
    }
    edges.sort((a, b) => a - b);
    for (let i = 0; i < edges.length; i += 2) {
      const left = Math.ceil(edges[i]), right = Math.floor(edges[i + 1]);
      for (let x = left; x <= right; x++) {
        px(s, x, y, left === right ? base : x === left ? light : x === right ? shade : base);
      }
    }
  }
}

function mark(s, p, u, y, color) {
  px(s, p.X(u), y, color);
}

function limb(s, p, a, b, c, width, colors) {
  for (const [[ax, ay], [bx, by]] of [[a, b], [b, c]]) {
    const horizontal = Math.abs(bx - ax) > Math.abs(by - ay);
    const dx = horizontal ? 0 : width;
    const dy = horizontal ? width : 0;
    panel(s, p, [[ax - dx, ay - dy], [ax + dx, ay + dy], [bx + dx, by + dy + 1],
      [bx - dx, by - dy + 1]], colors);
  }
  ellipse(s, p.X(b[0]), b[1], width, 1, colors[1]);
}

function legs(s, p, colors) {
  const order = p.feet[0][1] > p.feet[1][1] ? [1, 0] : [0, 1];
  for (const i of order) {
    const [x, y] = p.feet[i];
    const [hx, hy] = p.hips[i];
    const knee = p.seated ? [x + 1, hy + (p.back ? 0 : 3)] : [Math.round((x + hx) / 2) + 1, hy + 9];
    limb(s, p, [hx, hy], knee, [x, y], 2, i === 0 ? [colors[0], colors[0], colors[1]] : colors);
    panel(s, p, p.back
      ? [[x - 2, y - 2], [x + 3, y - 3], [x + 2, y], [x, y + 2], [x - 3, y + 1]]
      : [[x - 2, y - 2], [x + 1, y - 2], [x + 4, y], [x + 3, y + 2], [x - 2, y + 1]], boots);
    mark(s, p, x + (p.back ? -1 : 2), y, boots[2]);
  }
}

function skirt(s, p, colors, long) {
  legs(s, p, boots);
  const y = 29 + p.body;
  if (p.seated) {
    const kneeY = p.back ? 40 : 43;
    panel(s, p, [[-4, y], [2, y - 1], [9, kneeY - 2], [12, kneeY], [10, kneeY + 3],
      [4, kneeY + 4], [-3, y + 5], [-5, y + 3]], colors);
    for (let u = 3; u <= 9; u++) mark(s, p, u, kneeY + Math.floor((9 - u) / 3), colors[0]);
    return;
  }
  const hem = long ? 45 : 41;
  panel(s, p, [[-4, y], [3, y - 1], [6, hem - 2], [3, hem + 1],
    [-6, hem], [-7, hem - 2]], colors);
  for (let j = y + 3; j < hem - 1; j++) {
    mark(s, p, 1, j, colors[0]);
  }
}

function torso(s, p, colors, garment) {
  const [shade, base, light] = colors;
  const y = 17 + p.body;
  const width = garment === 'shirt' ? 0 : 1;
  const arm = (i) => limb(s, p, p.shoulders[i], p.elbows[i], [p.hands[i][0], p.hands[i][1] - 1],
    1 + width, i === 0 ? [shade, shade, base] : colors);
  arm(0);
  panel(s, p, [[-3, y], [2, y - 1], [4 + width, y + 2], [3, y + 8], [3, y + 13],
    [1, y + 15], [-5, y + 15], [-6, y + 12], [-7 - width, y + 5]], colors);
  if (p.back) {
    mark(s, p, -4, y + 4, light);
    mark(s, p, -3, y + 5, light);
    mark(s, p, 1, y + 3, shade);
  }
  if (garment === 'hoodie' && p.back) {
    panel(s, p, [[-5, y + 1], [2, y], [4, y + 3], [1, y + 7], [-3, y + 6]], [shade, shade, base]);
  }
  if (!p.back && garment === 'jacket') {
    for (let j = 2; j < 13; j++) mark(s, p, j < 6 ? 2 : 1, y + j, j < 6 ? CREAM[2] : shade);
    mark(s, p, -2, y + 8, BRASS[2]);
  }
  if (!p.back && garment === 'hoodie') {
    mark(s, p, 2, y + 5, CREAM[2]);
    mark(s, p, 0, y + 6, CREAM[2]);
    rect(s, p.X(-1) - 1, y + 11, 3, 1, shade);
  }
  if (garment === 'sweater') {
    rect(s, p.X(-1) - 2, y + 13, 5, 1, shade);
    for (let u = -3; u <= 3; u += 2) mark(s, p, u, y + 5 + (u % 3 === 0 ? 1 : 0), light);
  }
  arm(1);
  if (garment !== 'shirt') {
    const [u, hy] = p.hands[1];
    rect(s, p.X(u) - 1, hy - 2, 3, 1, shade);
    px(s, p.X(u) - 1, hy - 2, light);
  }
}

function overlay(s, p, colors, name) {
  const [shade, base, light] = colors;
  const y = 19 + p.body;
  if (name === 'apron' && p.back) {
    for (let j = 0; j < 9; j++) {
      mark(s, p, -4 + Math.floor(j / 2), y + j, base);
      mark(s, p, 2 - Math.floor(j / 2), y + j, light);
    }
    rect(s, p.X(-1) - 3, y + 9, 7, 1, shade);
    rect(s, p.X(-1) - 1, y + 10, 3, 1, base);
    return;
  }
  const apron = name === 'apron';
  panel(s, p, apron
    ? [[0, y], [3, y], [3, y + 6], [4, y + 12], [-3, y + 13], [-3, y + 8], [-2, y + 7]]
    : [[-2, y], [2, y - 1], [3, y + 4], [4, y + 11], [-3, y + 12], [-3, y + 5]], colors);
  if (!p.back) {
    if (apron) rect(s, p.X(0) - 2, y + 9, 4, 1, shade);
    else for (let j = 5; j < 11; j += 2) mark(s, p, 1, y + j, light);
  }
}

function head(s, p, colors) {
  const [shade, base, light] = colors;
  const x = p.headX, y = p.headY;
  panel(s, p, [[x - 2, y + 6], [x + 1, y + 6], [x + 1, y + 9], [x - 3, y + 10]], [shade, shade, base]);
  panel(s, p, [[x - 2, y], [x + 2, y], [x + 4, y + 2], [x + 4, y + 4],
    [x + (p.back ? 3 : 5), y + 5], [x + 3, y + 6], [x + 2, y + 8],
    [x, y + 9], [x - 3, y + 7], [x - 4, y + 2]], colors);
  const ear = x + (p.back ? 2 : -2);
  mark(s, p, ear, y + 5, light);
  mark(s, p, ear, y + 6, shade);
  if (!p.back) {
    const eye = mix(shade, LEATHER[0], 0.78);
    mark(s, p, x + 2, y + 3, shade);
    mark(s, p, x - 1, y + 5, light);
    mark(s, p, x, y + 4, eye);
    mark(s, p, x + 3, y + 4, eye);
    mark(s, p, x + 5, y + 5, p.side < 0 ? light : base);
    mark(s, p, x + 1, y + 6, mix(base, BLOOM.pink[1], 0.35));
    mark(s, p, x + 2, y + 7, shade);
  }
  for (const [u, hy] of p.hands) {
    ellipse(s, p.X(u), hy, 1.5, 1.25, shade);
    rect(s, p.X(u) - 1, hy - 1, 2, 2, base);
    px(s, p.X(u) - 1, hy - 1, light);
  }
  if (p.frame === 10) {
    const [u, hy] = p.hands[1];
    panel(s, p, [[u - 1, hy - 3], [u + 2, hy - 3], [u + 1, hy], [u, hy]], CERAMIC.slice(0, 3));
    mark(s, p, u + 2, hy - 2, CERAMIC[2]);
  }
}

function hair(s, p, colors, style) {
  const [shade, base, light] = colors;
  const x = p.headX, y = p.headY;
  const curl = (u, v, rx, ry) => {
    ellipse(s, p.X(x + u), y + v, rx, ry, shade);
    ellipse(s, p.X(x + u) - 1, y + v - 1, rx - 1, ry - 1, base);
    px(s, p.X(x + u) - 1, y + v - 1, light);
  };
  if (style === 1 || style === 9) {
    panel(s, p, [[x - 5, y + 4], [x - 1, y + 3], [x + 1, y + 10],
      [x + (p.back ? 3 : 0), y + 14], [x - 3, y + 16], [x - 6, y + 13]], colors);
  }
  if (style === 2) curl(-3, -1, 3, 3);
  if (style === 7) {
    panel(s, p, [[x - 3, y + 3], [x - 5, y + 4], [x - 7, y + 8], [x - 7, y + 12],
      [x - 4, y + 11], [x - 3, y + 7]], colors);
    mark(s, p, x - 5, y + 5, tie[1]);
  }
  if (style === 8) {
    curl(-5, 8, 3, 4);
    if (p.back) curl(4, 7, 2, 3);
    mark(s, p, x - 5, y + 5, tie[1]);
    if (p.back) mark(s, p, x + 4, y + 5, tie[1]);
  }
  const bottom = p.back ? 8 : 4;
  panel(s, p, [[x - 5, y + 2], [x - 3, y - 1], [x + 1, y - (style === 6 ? 3 : 2)],
    [x + 4, y], [x + 5, y + 1], [x + (p.back ? 4 : 3), y + (p.back ? 5 : 2)],
    [x + 2, y + (p.back ? 7 : 2)], [x - 1, y + (p.back ? bottom : 3)],
    [x - 3, y + bottom], [x - 5, y + (p.back ? 5 : bottom - 1)]], colors);
  px(s, p.X(x) - 1, y, light);
  if (style === 3) {
    curl(-3, 0, 2, 2);
    curl(0, -1, 2, 2);
    curl(3, 0, 2, 2);
  }
  if (style === 4) {
    rect(s, p.X(x) - 4, y + 1, 9, 2, CREAM[1]);
    rect(s, p.X(x) - 4, y + 1, 5, 1, CREAM[3]);
  }
  if (style === 5) panel(s, p, [[x - 3, y + 1], [x + 4, y], [x + (p.back ? 5 : 7), y + 2],
    [x + 3, y + 3], [x - 3, y + 3]], colors);
  if (style === 6) px(s, p.X(x) - 2, y + 1, light);
  if (style === 9) {
    mark(s, p, x - 4, y + 2, tie[1]);
    mark(s, p, x - 3, y + 3, tie[2]);
    mark(s, p, x - 2, y + 2, tie[1]);
  }
}

const WEAR = {
  student(s, p) {
    const y = 20 + p.body;
    if (p.back) {
      panel(s, p, [[-5, y], [0, y - 1], [3, y + 2], [3, y + 10], [-4, y + 11], [-6, y + 9]], LEATHER.slice(0, 3));
      rect(s, p.X(-1) - 2, y + 6, 5, 2, LEATHER[0]);
      mark(s, p, -1, y + 6, BRASS[2]);
    } else {
      panel(s, p, [[-6, y], [-4, y + 1], [-5, y + 10], [-8, y + 8], [-8, y + 2]], LEATHER.slice(0, 3));
      for (let j = 0; j < 7; j++) mark(s, p, -3 - Number(j > 3), y + j, LEATHER[1]);
    }
  },
  office(s, p) {
    const y = 18 + p.body;
    if (p.back) rect(s, p.X(0) - 2, y + 1, 5, 1, LEATHER[2]);
    else panel(s, p, [[1, y], [3, y + 1], [2, y + 3], [3, y + 7], [1, y + 9], [0, y + 7]], LEATHER.slice(0, 3));
  },
  builder(s, p) {
    const y = 25 + p.body;
    rect(s, p.X(0) - 4, y, 8, 1, PAINT_YELLOW[1]);
    rect(s, p.X(0) - 4, y, 4, 1, PAINT_YELLOW[2]);
  },
};

function headband(s, p, colors) {
  const x = p.headX, y = p.headY;
  panel(s, p, [[x - 5, y], [x - 1, y + 1], [x + 4, y], [x + 4, y + 2],
    [x - 1, y + 3], [x - 5, y + 2]], colors);
}

const HATS = {
  builder(s, p) {
    const x = p.headX, y = p.headY;
    panel(s, p, [[x - 5, y - 2], [x - 2, y - 5], [x + 2, y - 5], [x + 5, y - 3],
      [x + 6, y], [x + (p.back ? 6 : 8), y + 1], [x + 3, y + 3], [x - 5, y + 2], [x - 6, y]],
    PAINT_YELLOW);
    px(s, p.X(x) - 1, y - 4, PAINT_YELLOW[2]);
    px(s, p.X(x) - 2, y - 3, PAINT_YELLOW[2]);
  },
  nurse: (s, p) => headband(s, p, FABRIC_TEAL.slice(1)),
  runner: (s, p) => headband(s, p, LEATHER.slice(1)),
};

const indexed = (name, colors) => colors.map((_, i) => name + '/' + i);
export const icharNames = [
  'shadow', ...indexed('legs', PANTS), ...garments.flatMap((name) => indexed(name, SHIRTS)),
  ...Object.keys(overlays), ...indexed('head', SKINS),
  ...indexed('skirt', PANTS), ...indexed('dress', SHIRTS),
  ...Array.from({ length: 10 }, (_, i) => indexed('hair/' + i, HAIRS)).flat(),
  ...Object.keys(WEAR).map((p) => 'wear/' + p), ...Object.keys(HATS).map((p) => 'hat/' + p),
];

const poses = Array.from({ length: DIRS }, (_, dir) => Array.from({ length: FRAMES }, (_, frame) => pose(dir, frame)));
const size = [WIDTH, H * icharNames.length];
export const ichars = {
  art: image(...size),
  metadata: {
    image: 'ichars.png', size, sprites: {},
    cell: [W, H], frames: FRAMES, origin,
    hand: poses.map((strip) => strip.map((p) => {
      const [u, y] = p.hands[1];
      return [p.X(u), y + 1];
    })),
    order: ['shadow', 'legs', 'torso', 'overlay', 'head', 'hair'],
  },
};

function characterStrip(name, draw) {
  const y = icharNames.indexOf(name) * H;
  assert(y >= 0 && !Object.hasOwn(ichars.metadata.sprites, name), name);
  poses.flat().forEach((p, i) => {
    const cell = draw(p);
    assert(cell.data.some((value, offset) => offset % 4 === 3 && value), name + ' cell ' + i);
    blit(ichars.art, cell, i * W, y);
  });
  ichars.metadata.sprites[name] = [0, y, WIDTH, H];
}

function characterLayer(name, colors, draw, variant) {
  characterStrip(name, (p) => selSprite(W, H, (s) => draw(s, p, colors, variant)));
}

characterStrip('shadow', () => {
  const s = image(W, H);
  for (let dy = -4; dy <= 4; dy++) {
    const half = 8 - 2 * Math.abs(dy);
    rect(s, 17 - half, 51 + dy, half * 2 + 1, 1, '#14132232');
  }
  ellipse(s, 16, 51, 5, 2, SHADOW);
  return s;
});
PANTS.forEach((base, i) => characterLayer('legs/' + i, ramp(base), legs));
for (const name of garments) {
  SHIRTS.forEach((base, i) => characterLayer(name + '/' + i, ramp(base), torso, name));
}
for (const [name, colors] of Object.entries(overlays)) characterLayer(name, colors, overlay, name);
SKINS.forEach((base, i) => characterLayer('head/' + i, ramp(base), head));
PANTS.forEach((base, i) => characterLayer('skirt/' + i, ramp(base), skirt, false));
SHIRTS.forEach((base, i) => characterLayer('dress/' + i, ramp(base), skirt, true));
for (let style = 0; style < 10; style++) {
  HAIRS.forEach((base, i) => characterLayer('hair/' + style + '/' + i, ramp(base), hair, style));
}
for (const [name, draw] of Object.entries(WEAR)) characterLayer('wear/' + name, null, draw);
for (const [name, draw] of Object.entries(HATS)) characterLayer('hat/' + name, null, draw);

export function writeIcharContactSheet() {
  const sheets = new URL('../../docs/contact/', import.meta.url);
  mkdirSync(sheets, { recursive: true });
  writeFileSync(new URL('ichars.png', sheets), png(contactSheet(ichars)));
}

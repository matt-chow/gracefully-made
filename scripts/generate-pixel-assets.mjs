import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const NAVY = '#141322';
const GLINT = '#fff8e6';
const SHADOW = '#00000050';
// Each ramp runs from shade to base to light.
const STEEL = ['#526278', '#899fb0', '#c9dde0'];
const CERAMIC = ['#8d9bb0', '#d5dfe3', '#f6f1df'];
const COFFEE = ['#372127', '#66382b', '#aa6842'];
const PAPER = ['#854935', '#bc7951', '#e6aa69'];
const FOAM = ['#9c563a', '#c68858', '#ebbc82'];
const MATCHA = ['#3b5431', '#658142', '#a5b461'];
const LEAVES = ['#243c37', '#396344', '#64874a'];
const WOOD = ['#47303a', '#765042', '#ac7653'];
const CARS = [
  ['#883648', '#c8553d', '#ec8962'],
  ['#284b50', '#3f7f6e', '#79ae91'],
  ['#986033', '#e0a43a', '#f7cf71'],
  ['#3b4579', '#5b6fb5', '#8f9fda'],
  ['#a99d99', '#f2ede1', '#fff9e9'],
];
const PEOPLE = [
  [['#a65d51', '#db9272', '#f6b58c'], ['#422936', '#67383a', '#955346'], CARS[1]],
  [['#643e42', '#995f4d', '#c2815c'], ['#211a2c', '#39263a', '#573b52'], CARS[2]],
  [['#ad6f62', '#e0a181', '#ffca9a'], ['#815143', '#ba8755', '#e8b974'], CARS[3], CARS[0]],
  [['#825044', '#b47456', '#dfa178'], ['#302334', '#523044', '#794857'], CARS[0]],
  [['#b07062', '#e9ac8e', '#ffd3a6'], ['#545568', '#85838e', '#b9afb0'], CARS[1], CARS[3]],
  [['#57333d', '#845043', '#b07558'], ['#37253a', '#593447', '#875069'], CARS[4]],
];

const image = (w, h) => ({ w, h, data: Buffer.alloc(w * h * 4) });
const colors = new Map();

function px(img, x, y, color) {
  if (x < 0 || x >= img.w || y < 0 || y >= img.h) return;
  if (!colors.has(color)) {
    const rgba = color.length === 7 ? color.slice(1) + 'ff' : color.slice(1);
    colors.set(color, Buffer.from(rgba, 'hex'));
  }
  colors.get(color).copy(img.data, (y * img.w + x) * 4);
}

function rect(img, x, y, w, h, color) {
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) px(img, i, j, color);
  }
}

function ellipse(img, cx, cy, rx, ry, color) {
  for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
    for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) px(img, x, y, color);
    }
  }
}

function polygon(img, points, color) {
  for (let y = 0; y < img.h; y++) {
    const edges = [];
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      if ((y1 <= y && y < y2) || (y2 <= y && y < y1)) {
        edges.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1));
      }
    }
    edges.sort((a, b) => a - b);
    for (let i = 0; i < edges.length; i += 2) {
      for (let x = Math.ceil(edges[i]); x <= Math.floor(edges[i + 1]); x++) px(img, x, y, color);
    }
  }
}

function line(img, x, y, endX, endY, color) {
  const steps = Math.max(Math.abs(endX - x), Math.abs(endY - y), 1);
  for (let i = 0; i <= steps; i++) {
    px(img, Math.round(x + (endX - x) * i / steps), Math.round(y + (endY - y) * i / steps), color);
  }
}

function opaque(img, x, y) {
  return x >= 0 && x < img.w && y >= 0 && y < img.h && img.data[(y * img.w + x) * 4 + 3] !== 0;
}

function blit(dst, src, left = 0, top = 0) {
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      if (!opaque(src, x, y)) continue;
      const i = (y * src.w + x) * 4;
      src.data.copy(dst.data, ((top + y) * dst.w + left + x) * 4, i, i + 4);
    }
  }
}

function outlined(dst, src) {
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      if (!opaque(src, x, y)) continue;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (dx * dx + dy * dy <= 5) px(dst, x + dx, y + dy, NAVY);
        }
      }
    }
  }
  blit(dst, src);
}

function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let n = Math.imul(seed ^ (seed >>> 15), seed | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 0x100000000;
  };
}

function dither(img, x, y, w, h, color) {
  for (let j = y; j < y + h; j++) {
    for (let i = x + ((x + j) & 1); i < x + w; i += 2) px(img, i, j, color);
  }
}

function beans(s) {
  polygon(s, [[11, 7], [21, 7], [20, 12], [23, 22], [20, 25], [10, 25], [8, 22], [12, 12]], PAPER[1]);
  rect(s, 11, 7, 11, 2, PAPER[2]);
  line(s, 12, 12, 9, 21, PAPER[2]);
  line(s, 20, 12, 22, 22, PAPER[0]);
  rect(s, 11, 23, 10, 2, PAPER[0]);
  ellipse(s, 16, 18, 4, 3, COFFEE[0]);
  ellipse(s, 16, 17, 3, 2, COFFEE[2]);
  line(s, 15, 18, 17, 16, COFFEE[1]);
  px(s, 12, 7, GLINT);
}

function grounds(s) {
  polygon(s, [[8, 20], [11, 15], [14, 14], [16, 9], [19, 12], [21, 17], [24, 20], [22, 24], [10, 24]], COFFEE[0]);
  polygon(s, [[9, 21], [12, 16], [15, 15], [16, 10], [19, 13], [21, 18], [23, 21], [17, 23]], COFFEE[1]);
  const random = seeded(14);
  for (let y = 12; y < 23; y++) {
    for (let x = 9; x < 24; x++) {
      if (opaque(s, x, y) && random() < 0.26) px(s, x, y, COFFEE[2]);
    }
  }
  px(s, 15, 15, PAPER[2]);
}

function portafilter(s) {
  rect(s, 14, 13, 4, 12, STEEL[0]);
  rect(s, 13, 17, 6, 9, '#343248');
  rect(s, 13, 17, 2, 8, '#59536a');
  ellipse(s, 16, 11, 7, 5, STEEL[0]);
  ellipse(s, 16, 10, 7, 4, STEEL[2]);
  ellipse(s, 16, 10, 5, 3, COFFEE[1]);
  dither(s, 14, 9, 5, 3, COFFEE[2]);
  px(s, 11, 8, GLINT);
}

function milk(s) {
  polygon(s, [[11, 7], [20, 7], [23, 12], [23, 25], [10, 25], [10, 12]], CERAMIC[1]);
  rect(s, 10, 7, 11, 2, CERAMIC[2]);
  polygon(s, [[19, 10], [22, 10], [23, 13], [23, 26], [19, 24]], CERAMIC[0]);
  rect(s, 10, 14, 9, 8, CARS[3][1]);
  rect(s, 10, 14, 9, 2, CARS[3][2]);
  rect(s, 19, 15, 4, 7, CARS[3][0]);
  ellipse(s, 14, 18, 2, 2, CERAMIC[2]);
  px(s, 11, 7, GLINT);
}

function steamedMilk(s) {
  ellipse(s, 22, 18, 4, 5, STEEL[0]);
  ellipse(s, 22, 18, 2, 3, '#00000000');
  polygon(s, [[8, 13], [22, 14], [22, 22], [20, 25], [12, 25], [10, 22]], STEEL[1]);
  rect(s, 19, 15, 3, 8, STEEL[0]);
  rect(s, 12, 16, 2, 6, STEEL[2]);
  ellipse(s, 15, 14, 6, 2, STEEL[2]);
  line(s, 13, 11, 15, 7, CERAMIC[2]);
  line(s, 18, 11, 20, 7, CERAMIC[1]);
  px(s, 12, 16, GLINT);
}

function mug(s, drink, small = false) {
  const top = small ? 12 : 9;
  const bottom = small ? 23 : 25;
  ellipse(s, 22, top + 6, 4, 5, CERAMIC[0]);
  ellipse(s, 22, top + 5, 3, 4, CERAMIC[2]);
  ellipse(s, 23, top + 5, 1, 2, '#00000000');
  polygon(s, [[8, top], [21, top], [21, bottom - 2], [18, bottom], [11, bottom], [8, bottom - 3]], CERAMIC[1]);
  rect(s, 18, top + 3, 3, bottom - top - 5, CERAMIC[0]);
  rect(s, 9, top + 5, 2, bottom - top - 8, CERAMIC[2]);
  ellipse(s, 14, top, 7, 4, CERAMIC[2]);
  ellipse(s, 14, top, 5, 2, drink[0]);
  line(s, 10, top, 16, top + 1, drink[1]);
  px(s, 16, top - 1, drink[2]);
  px(s, 10, top - 2, GLINT);
}

const emptyCup = (s) => mug(s, STEEL);
const espresso = (s) => mug(s, COFFEE, true);
function latte(s) {
  mug(s, FOAM);
  rect(s, 12, 8, 4, 1, CERAMIC[2]);
  rect(s, 13, 9, 2, 1, CERAMIC[2]);
  px(s, 14, 10, CERAMIC[2]);
}
const matcha = (s) => mug(s, MATCHA);

function iced(s) {
  polygon(s, [[9, 11], [23, 11], [21, 23], [19, 26], [13, 26], [11, 23]], STEEL[2]);
  polygon(s, [[10, 14], [22, 14], [20, 24], [13, 24]], COFFEE[0]);
  rect(s, 11, 15, 9, 3, COFFEE[1]);
  rect(s, 12, 15, 3, 3, STEEL[1]);
  rect(s, 17, 17, 3, 3, STEEL[1]);
  rect(s, 12, 15, 2, 1, STEEL[2]);
  rect(s, 17, 17, 2, 1, STEEL[2]);
  rect(s, 8, 10, 16, 3, CERAMIC[1]);
  line(s, 17, 11, 19, 5, CARS[0][1]);
  line(s, 19, 5, 22, 5, CARS[0][2]);
  px(s, 9, 10, GLINT);
}

function dirtyMug(s) {
  mug(s, COFFEE);
  rect(s, 11, 13, 2, 5, FOAM[0]);
  rect(s, 12, 14, 2, 2, FOAM[1]);
  line(s, 17, 13, 17, 20, FOAM[0]);
  px(s, 16, 21, FOAM[1]);
  px(s, 12, 22, FOAM[0]);
}

function sponge(s) {
  polygon(s, [[9, 11], [22, 11], [24, 14], [24, 23], [21, 25], [10, 25], [8, 23], [8, 14]], CARS[2][1]);
  rect(s, 9, 21, 15, 3, MATCHA[1]);
  rect(s, 10, 24, 12, 1, MATCHA[0]);
  rect(s, 10, 12, 11, 2, CARS[2][2]);
  for (const [x, y] of [[11, 16], [13, 19], [16, 15], [19, 17], [21, 19]]) px(s, x, y, CARS[2][0]);
  ellipse(s, 12, 9, 3, 3, STEEL[2]);
  ellipse(s, 20, 7, 2, 2, STEEL[2]);
  px(s, 11, 8, GLINT);
  px(s, 20, 6, GLINT);
}

function icon(draw) {
  const src = image(32, 32);
  const tilted = image(32, 32);
  draw(src);
  const angle = Math.SQRT1_2;
  let left = 32;
  let right = 0;
  let top = 32;
  let bottom = 0;
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const sx = Math.round(15.5 + (x - y) * angle);
      const sy = Math.round(15.5 + (x + y - 31) * angle);
      if (!opaque(src, sx, sy)) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      const i = (sy * 32 + sx) * 4;
      src.data.copy(tilted.data, (y * 32 + x) * 4, i, i + 4);
    }
  }
  const centered = image(32, 32);
  blit(centered, tilted, Math.round((31 - left - right) / 2), Math.round((31 - top - bottom) / 2));
  const result = image(32, 32);
  outlined(result, centered);
  return result;
}

function character([skin, hair, outfit, hat], facing, frame) {
  const result = image(32, 48);
  const s = image(32, 48);
  const side = facing === 1 ? -1 : facing === 2 ? 1 : 0;
  const back = facing === 3;
  const head = 16 + side;
  ellipse(result, 16, 45, 12, 2, SHADOW);

  const stride = frame ? 2 : 0;
  for (const sign of [-1, 1]) {
    const foot = 16 + sign * (side ? 2 + stride : 4);
    const end = (sign === -1) === Boolean(frame) ? 44 : 42;
    rect(s, foot - 2, 35, 5, end - 35, '#384057');
    ellipse(s, foot, end - 1, 2.5, 1, '#2b2538');
    px(s, foot - 1, end - 1, '#686578');
  }
  ellipse(s, 16, 31, 8, 8, outfit[0]);
  ellipse(s, 15, 29, 7, 7, outfit[1]);
  line(s, 11, 27, 10, 32, outfit[2]);
  dither(s, 14, 34, 6, 2, outfit[0]);
  const arm = side ? 16 - side * 4 : 8;
  const armY = frame ? 33 : 31;
  ellipse(s, arm, armY - 2, 3, 4, outfit[0]);
  ellipse(s, arm - 1, armY, 2, 2, skin[1]);
  if (!side) ellipse(s, 23, frame ? 30 : 33, 2, 3, skin[0]);
  ellipse(s, head, 16, 10, 11, hair[0]);
  if (back) {
    ellipse(s, head - 1, 15, 8, 9, hair[1]);
    line(s, head - 6, 11, head - 2, 8, hair[2]);
    line(s, head + 2, 14, head + 3, 22, hair[0]);
    rect(s, head - 2, 25, 5, 2, skin[0]);
  } else {
    ellipse(s, head + side * 2, 18, side ? 8 : 9, 8, skin[0]);
    ellipse(s, head + side * 2 - 1, 17, side ? 7 : 8, 7, skin[1]);
    line(s, head - 4, 19, head - 3, 21, skin[2]);
    ellipse(s, head - side * 2, 11, 8, 5, hair[1]);
    line(s, head - 6, 10, head - 2, 8, hair[2]);
    if (side) {
      rect(s, head + side * 5, 16, 2, 2, NAVY);
    } else {
      rect(s, head - 5, 16, 2, 2, NAVY);
      rect(s, head + 3, 16, 2, 2, NAVY);
    }
    rect(s, head + side * 6 - 1, 22, 2, 1, skin[0]);
  }
  if (hat) {
    ellipse(s, head, 9, 10, 5, hat[0]);
    ellipse(s, head - 1, 8, 8, 4, hat[1]);
    line(s, head - 6, 7, head - 3, 5, hat[2]);
    rect(s, head + (side < 0 ? -11 : -7), 11, back ? 14 : 18, 2, hat[2]);
  }
  outlined(result, s);
  return result;
}

function texture(s, seed, ramp, density) {
  const random = seeded(seed);
  rect(s, 0, 0, 32, 32, ramp[1]);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const noise = random();
      if (noise < density) px(s, x, y, ramp[0]);
      if (noise > 1 - density && ((x + y) & 1) === 0) px(s, x, y, ramp[2]);
    }
  }
}

function wrapPx(s, x, y, color) {
  px(s, (x + 32) % 32, (y + 32) % 32, color);
}

function brick(s) {
  const random = seeded(23);
  rect(s, 0, 0, 32, 32, '#402b35');
  const reds = ['#83473e', '#995446', '#a65b4a'];
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 2; column++) {
      const start = column * 16 - 8 * (row % 2);
      const base = reds[Math.floor(random() * reds.length)];
      for (let y = 1; y < 8; y++) {
        for (let x = 1; x < 16; x++) {
          const worn = random();
          const color = y === 1 || worn < 0.05 ? '#bc745c' : y === 7 || worn > 0.89 ? '#673c3b' : base;
          wrapPx(s, start + x, row * 8 + y, color);
        }
      }
    }
  }
}

function roof(s) {
  texture(s, 105, ['#272b3b', '#3c4054', '#4b4e62'], 0.2);
  for (let row = 0; row < 4; row++) {
    rect(s, 0, row * 8 + 7, 32, 1, '#232538');
    for (let x = (row % 2) * 4; x < 32; x += 8) {
      for (let j = 1; j < 7; j++) {
        wrapPx(s, x + Math.floor(j / 2), row * 8 + j, '#282c40');
        wrapPx(s, x + Math.floor(j / 2) + 1, row * 8 + j, '#52576d');
      }
    }
  }
  rect(s, 0, 0, 32, 1, '#7d8190');
}

function asphalt(s) {
  texture(s, 45, ['#383542', '#45434e', '#605b63'], 0.17);
  line(s, 5, 7, 9, 9, '#312e3b');
  line(s, 9, 9, 10, 13, '#312e3b');
  line(s, 20, 24, 25, 22, '#37333f');
  px(s, 26, 22, '#605b63');
}

function laneLine(s) {
  asphalt(s);
  rect(s, 4, 14, 24, 4, '#9f7039');
  rect(s, 4, 14, 24, 3, '#dca74d');
  rect(s, 5, 14, 21, 1, '#f0c967');
  dither(s, 5, 16, 21, 1, '#b88644');
}

function sidewalk(s) {
  texture(s, 61, ['#a49b98', '#bab2ab', '#d3c9b9'], 0.15);
  rect(s, 0, 0, 32, 1, '#76717a');
  rect(s, 0, 1, 32, 1, '#d3c9b9');
  rect(s, 0, 0, 1, 32, '#827a81');
  rect(s, 1, 2, 1, 30, '#ccc3b7');
  line(s, 24, 0, 25, 4, '#948b89');
}

function curb(s) {
  sidewalk(s);
  rect(s, 0, 26, 32, 6, '#a5743f');
  rect(s, 0, 26, 32, 1, '#f2ca71');
  rect(s, 0, 27, 32, 3, '#d8a74f');
  dither(s, 0, 29, 32, 2, '#bb8b46');
  rect(s, 0, 31, 32, 1, '#835c40');
}

function grass(s) {
  texture(s, 17, ['#405b3d', '#506f43', '#719052'], 0.28);
  const random = seeded(81);
  for (let i = 0; i < 31; i++) {
    const x = Math.floor(random() * 32);
    const y = Math.floor(random() * 32);
    wrapPx(s, x, y, '#36513c');
    wrapPx(s, x + 1, y - 1, '#7e9855');
  }
}

function dirt(s) {
  texture(s, 36, ['#725045', '#906b53', '#ad885e'], 0.27);
  for (const [x, y] of [[4, 9], [30, 5], [20, 14], [14, 26], [2, 29], [26, 24]]) {
    ellipse(s, x, y, 2, 1, '#654b46');
    px(s, x - 1, y, '#baa080');
  }
}

function shrub(s) {
  const bush = image(32, 32);
  ellipse(s, 16, 26, 13, 3, SHADOW);
  ellipse(bush, 16, 18, 12, 8, LEAVES[0]);
  ellipse(bush, 10, 16, 6, 6, LEAVES[1]);
  ellipse(bush, 17, 13, 8, 8, LEAVES[1]);
  ellipse(bush, 22, 17, 6, 6, LEAVES[1]);
  ellipse(bush, 15, 10, 5, 3, LEAVES[2]);
  ellipse(bush, 9, 14, 3, 2, LEAVES[2]);
  dither(bush, 12, 21, 11, 2, LEAVES[0]);
  px(bush, 13, 9, '#91a45e');
  outlined(s, bush);
}

function car(paint) {
  const result = image(96, 48);
  const s = image(96, 48);
  ellipse(result, 48, 41, 44, 5, SHADOW);
  polygon(s, [[6, 23], [19, 20], [30, 9], [59, 9], [74, 20], [87, 23], [90, 28], [90, 35], [85, 39], [9, 39], [6, 35]], paint[1]);
  polygon(s, [[20, 20], [31, 10], [58, 10], [72, 20], [64, 22], [20, 22]], paint[2]);
  polygon(s, [[29, 20], [36, 12], [48, 12], [48, 20]], '#33455b');
  polygon(s, [[50, 12], [58, 12], [66, 20], [50, 21]], '#33455b');
  polygon(s, [[60, 12], [64, 13], [73, 20], [68, 20]], '#7195a3');
  line(s, 31, 19, 37, 13, '#88b1ba');
  line(s, 51, 14, 54, 14, '#b8d6d2');
  px(s, 37, 13, GLINT);
  px(s, 64, 15, GLINT);
  polygon(s, [[6, 31], [65, 31], [89, 28], [89, 36], [84, 39], [10, 39], [6, 36]], paint[0]);
  line(s, 10, 26, 65, 26, paint[2]);
  line(s, 67, 25, 84, 23, paint[2]);
  dither(s, 29, 32, 37, 2, paint[1]);
  line(s, 48, 23, 48, 35, paint[0]);
  line(s, 67, 24, 64, 35, paint[0]);
  rect(s, 38, 28, 5, 1, paint[0]);
  rect(s, 52, 28, 5, 1, paint[0]);
  rect(s, 64, 21, 6, 3, NAVY);
  rect(s, 64, 21, 5, 1, paint[2]);
  rect(s, 7, 27, 6, 3, '#a6303b');
  rect(s, 7, 27, 5, 1, '#f17a68');
  rect(s, 83, 26, 7, 3, '#f4dea4');
  rect(s, 86, 26, 3, 1, GLINT);
  rect(s, 86, 32, 4, 2, STEEL[1]);
  rect(s, 6, 34, 6, 2, STEEL[0]);
  for (const x of [23, 73]) {
    ellipse(s, x, 36, 8, 6, NAVY);
    ellipse(s, x, 37, 5, 5, '#363244');
    ellipse(s, x, 37, 3, 3, '#87858f');
    rect(s, x - 2, 35, 2, 1, '#b9b8bb');
    px(s, x, 37, '#575566');
  }
  outlined(result, s);
  return result;
}

function panel(selected) {
  const s = image(24, 24);
  const light = selected ? '#e0a43a' : '#879bb3';
  const corner = selected ? '#f7cf71' : '#becad6';
  rect(s, 0, 0, 24, 24, NAVY);
  rect(s, 2, 2, 20, 20, '#293449');
  rect(s, 2, 2, 20, 3, light);
  rect(s, 2, 2, 3, 20, light);
  line(s, 3, 3, 20, 3, corner);
  line(s, 3, 3, 3, 20, corner);
  rect(s, 5, 5, 14, 14, '#52617a');
  rect(s, 6, 6, 13, 13, '#3d4a63');
  line(s, 6, 19, 19, 19, NAVY);
  line(s, 19, 6, 19, 19, NAVY);
  return s;
}

function tree() {
  const result = image(64, 96);
  const s = image(64, 96);
  ellipse(result, 32, 91, 24, 4, SHADOW);
  polygon(s, [[29, 49], [36, 49], [36, 78], [38, 86], [43, 92], [32, 92], [29, 90], [21, 92], [26, 85]], WOOD[0]);
  polygon(s, [[30, 52], [34, 54], [33, 78], [35, 87], [37, 91], [31, 88], [25, 90], [29, 82]], WOOD[1]);
  line(s, 30, 68, 29, 85, WOOD[2]);
  line(s, 32, 72, 33, 83, WOOD[0]);
  ellipse(s, 32, 37, 27, 26, LEAVES[0]);
  ellipse(s, 20, 37, 15, 20, LEAVES[1]);
  ellipse(s, 32, 25, 20, 20, LEAVES[1]);
  ellipse(s, 46, 33, 13, 17, LEAVES[1]);
  ellipse(s, 28, 19, 13, 9, LEAVES[2]);
  ellipse(s, 16, 28, 8, 6, LEAVES[2]);
  ellipse(s, 38, 32, 9, 6, '#49764b');
  ellipse(s, 24, 42, 10, 7, '#49764b');
  for (const [x, y] of [[12, 43], [22, 51], [40, 48], [31, 54], [46, 40]]) {
    dither(s, x, y, 6, 3, LEAVES[0]);
  }
  line(s, 23, 16, 27, 14, '#86a35c');
  px(s, 22, 17, '#a1b571');
  px(s, 14, 26, '#a1b571');
  outlined(result, s);
  return result;
}

const crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
  let crc = i;
  for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  return crc;
});
const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function chunk(type, data = Buffer.alloc(0)) {
  const bytes = Buffer.alloc(data.length + 12);
  bytes.writeUInt32BE(data.length);
  bytes.write(type, 4, 4, 'ascii');
  data.copy(bytes, 8);
  let crc = 0xffffffff;
  for (const byte of bytes.subarray(4, -4)) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
  bytes.writeUInt32BE((crc ^ 0xffffffff) >>> 0, bytes.length - 4);
  return bytes;
}

function png(s) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(s.w, 0);
  header.writeUInt32BE(s.h, 4);
  header[8] = 8;
  header[9] = 6;
  const stride = s.w * 4;
  // The leading byte of every row stays zero for PNG filter 0.
  const rows = Buffer.alloc(s.h * (stride + 1));
  for (let y = 0; y < s.h; y++) {
    s.data.copy(rows, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([signature, chunk('IHDR', header), chunk('IDAT', deflateSync(rows)), chunk('IEND')]);
}

const icons = image(384, 32);
const iconDrawers = [beans, grounds, portafilter, milk, steamedMilk, emptyCup, espresso, latte, matcha, iced, dirtyMug, sponge];
iconDrawers.forEach((draw, i) => blit(icons, icon(draw), i * 32));

const chars = image(256, 288);
PEOPLE.forEach((person, row) => {
  for (let facing = 0; facing < 4; facing++) {
    for (let frame = 0; frame < 2; frame++) {
      blit(chars, character(person, facing, frame), (facing * 2 + frame) * 32, row * 48);
    }
  }
});

const tiles = image(288, 32);
const tileDrawers = [brick, roof, asphalt, laneLine, sidewalk, curb, grass, dirt, shrub];
tileDrawers.forEach((draw, i) => {
  const tile = image(32, 32);
  draw(tile);
  blit(tiles, tile, i * 32);
});

const cars = image(480, 48);
CARS.forEach((paint, i) => blit(cars, car(paint), i * 96));


const assets = [
  ['icons.png', icons, 384, 32],
  ['chars.png', chars, 256, 288],
  ['tiles.png', tiles, 288, 32],
  ['cars.png', cars, 480, 48],
  // Separate files so CSS border-image can nine-slice them directly.
  ['panel.png', panel(false), 24, 24],
  ['panel-on.png', panel(true), 24, 24],
  ['tree.png', tree(), 64, 96],
];
const directory = new URL('../public/assets/', import.meta.url);
mkdirSync(directory, { recursive: true });
for (const [name, sprite] of assets) writeFileSync(new URL(name, directory), png(sprite));

for (const [name, , width, height] of assets) {
  const file = readFileSync(new URL(name, directory));
  assert(file.subarray(0, 8).equals(signature), name);
  assert.equal(file.toString('ascii', 12, 16), 'IHDR', name);
  assert.equal(file.readUInt32BE(16), width, name);
  assert.equal(file.readUInt32BE(20), height, name);
}
console.log(`Generated and verified ${assets.length} PNGs in public/assets/`);
for (const [name, , width, height] of assets) console.log(`  ${name}  ${width}x${height}`);

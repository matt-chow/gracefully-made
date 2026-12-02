import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { deflateSync, inflateSync } from 'node:zlib';

const NAVY = '#141322';
const GLINT = '#fff8e6';
const SHADOW = '#14132250';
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
  rect(s, 7, 14, 19, 5, COFFEE[0]);
  ellipse(s, 16, 19, 9, 5, COFFEE[0]);
  ellipse(s, 16, 14, 9, 5, COFFEE[1]);
  const random = seeded(14);
  for (let y = 10; y < 19; y++) {
    for (let x = 8; x < 25; x++) {
      if (((x - 16) / 8) ** 2 + ((y - 14) / 4) ** 2 < 1 && random() < 0.32) {
        px(s, x, y, COFFEE[2]);
      }
    }
  }
  line(s, 9, 13, 12, 11, COFFEE[2]);
  px(s, 12, 11, PAPER[2]);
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
  line(s, 11, 8, 14, 9, CERAMIC[2]);
  line(s, 17, 8, 14, 9, CERAMIC[2]);
  line(s, 12, 9, 14, 10, CERAMIC[2]);
  line(s, 16, 9, 14, 10, CERAMIC[2]);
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

function brick(s, dark = false) {
  const [mortar, shade, light, ...reds] = dark
    ? ['#322632', '#493141', '#876273', '#624552', '#70505e', '#795360']
    : ['#402b35', '#673c3b', '#bc745c', '#83473e', '#995446', '#a65b4a'];
  const random = seeded(23);
  rect(s, 0, 0, 32, 32, mortar);

  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 2; column++) {
      const start = column * 16 - 8 * (row % 2);
      const base = reds[Math.floor(random() * reds.length)];
      for (let y = 1; y < 8; y++) {
        for (let x = 1; x < 16; x++) {
          const worn = random();
          const color = y === 1 || worn < 0.05 ? light : y === 7 || worn > 0.89 ? shade : base;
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

function tree() {
  const result = image(64, 96);
  const s = image(64, 96);
  ellipse(result, 32, 91, 24, 4, SHADOW);
  polygon(s, [[29, 49], [36, 49], [36, 78], [38, 86], [43, 91], [32, 91], [29, 89], [21, 91], [26, 85]], WOOD[0]);
  polygon(s, [[30, 52], [34, 54], [33, 78], [35, 87], [37, 90], [31, 88], [25, 89], [29, 82]], WOOD[1]);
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


const PANTS = ['#2e3b55', '#4a3a2c', '#5e6b45', '#262226', '#8a8f99'];
const SHIRTS = ['#c8553d', '#3f7f6e', '#e0a43a', '#5b6fb5', '#9b5d9a', '#f2ede1', '#2f3a3f'];
const SKINS = ['#f6d3b3', '#e8b48c', '#c98d5e', '#9a6440', '#6b4226'];
const HAIRS = ['#2b1d16', '#5a3420', '#a0612f', '#e3b25a', '#c94f3b', '#6f6a7a', '#3f6fb3'];
const GARMENTS = ['shirt', 'hoodie', 'jacket', 'sweater'];
const OVERLAYS = { apron: '#efe4cc', vestTeal: '#2f8f86', vestNavy: '#2e3b6b' };
const DIRS = 4;
const FRAMES = 5;

function mix(a, b, weight) {
  const from = Buffer.from(a.slice(1), 'hex');
  const to = Buffer.from(b.slice(1), 'hex');
  return '#' + Buffer.from(Array.from(from, (value, i) =>
    Math.round(value + (to[i] - value) * weight))).toString('hex');
}

function ramp(base) {
  return [mix(base, '#362137', 0.33), base, mix(base, '#fff0c9', 0.26)];
}

function sprite(w, h, draw, shadow) {
  const result = image(w, h);
  const art = image(w, h);
  if (shadow) ellipse(result, ...shadow, SHADOW);
  draw(art);
  outlined(result, art);
  return result;
}

function pose(dir, frame) {
  const side = [0, -1, 1, 0][dir];
  const seated = frame === 4;
  const stride = [0, 1, 0, -1, 0][frame];
  const body = seated ? 5 : 0;
  const hands = [
    [side ? 16 - side * 5 : 8, 29 + body - stride],
    [side ? 16 + side * 6 : 24, 29 + body + stride],
  ];
  return {
    side, seated, stride, body, hands, passing: frame === 2,
    back: dir === 3,
    headX: 16 + side * 2,
    headY: body - Math.abs(stride),
  };
}

function legs(s, { side, seated, stride, passing }, [shade, base, light]) {
  for (const sign of [-1, 1]) {
    const step = stride * sign;
    const x = 16 + sign * (seated ? 5 : 2) + side * step * 3;
    const bottom = seated ? 37 : 35 + step - Number(passing && sign === -1);
    rect(s, x - 2, bottom - (seated ? 4 : 7), 5, seated ? 4 : 7, shade);
    rect(s, x - 2, bottom - (seated ? 4 : 7), 3, seated ? 3 : 6, base);
    px(s, x - 2, bottom - 3, light);
    rect(s, x - 2 + Math.min(side, 0), bottom - 1, 5 + Math.abs(side), 2, '#282538');
    px(s, x - 2, bottom - 1, '#615565');
  }
}

function torso(s, { side, back, body }, [shade, base, light], garment) {
  const y = 21 + body;
  if (garment === 'hoodie') ellipse(s, 16 - side * 3, y, 7, 3, shade);
  polygon(s, [[10, y], [22, y], [25, y + 4], [24, y + 8], [21, y + 11],
    [11, y + 11], [8, y + 8], [7, y + 4]], shade);
  polygon(s, [[10, y], [21, y], [23, y + 4], [21, y + 8], [11, y + 9],
    [9, y + 7], [8, y + 4]], base);
  line(s, 10, y + 2, 9, y + 5, light);
  line(s, 11, y + 7, 11, y + 9, shade);
  const front = 16 + side * 4;
  if (garment === 'jacket' && !back) {
    rect(s, front - 2, y + 3, 4, 7, shade);
    rect(s, front - 1, y + 3, 2, 7, '#dfceb5');
    line(s, front - 4, y + 2, front - 2, y + 5, light);
    line(s, front + 3, y + 3, front + 2, y + 5, light);
  }
  if (garment === 'hoodie' && !back) {
    rect(s, front - 3, y + 7, 6, 2, shade);
    rect(s, front - 2, y + 7, 4, 1, light);
    px(s, front - 2, y + 5, '#f2ede1');
    px(s, front + 1, y + 6, '#f2ede1');
  }
  if (garment === 'sweater') {
    dither(s, 12, y + 4, 8, 4, light);
    dither(s, 11, y + 9, 10, 2, base);
    px(s, 9, y + 6, light);
    px(s, 22, y + 6, light);
  }
}

function overlay(s, { side, back, body }, [shade, base, light], name) {
  const x = 16 + side * 3;
  const y = 23 + body;
  if (name === 'apron') {
    if (back) {
      line(s, 12, y, 20, y + 6, base);
      line(s, 20, y, 12, y + 6, light);
      rect(s, 10, y + 7, 12, 1, base);
      rect(s, 15, y + 7, 3, 2, light);
      return;
    }
    line(s, x - 3, y + 3, x - 2, y - 1, light);
    line(s, x + 2, y - 1, x + 3, y + 3, base);
    polygon(s, [[x - 3, y + 2], [x + 3, y + 2], [x + 5, y + 9], [x - 5, y + 9]], base);
    rect(s, x - 1, y + 6, 5, 2, shade);
    rect(s, x - 1, y + 6, 5, 1, light);
  } else {
    polygon(s, [[x - 5, y], [x + 4, y], [x + 6, y + 8], [x - 6, y + 8]], shade);
    rect(s, x - 4, y + 1, 8, 6, base);
    line(s, x - 4, y + 1, x - 5, y + 6, light);
    if (!back) {
      line(s, x, y + 3, x, y + 7, shade);
      px(s, x + 2, y + 5, light);
    }
  }
}

function head(s, { side, back, headX: x, headY: y, hands }, [shade, base, light]) {
  polygon(s, [[x - 5, y + 4], [x + 5, y + 4], [x + 9, y + 8], [x + 10, y + 16],
    [x + 8, y + 21], [x + 4, y + 23], [x - 5, y + 23], [x - 9, y + 20],
    [x - 10, y + 16], [x - 9, y + 8]], shade);
  polygon(s, [[x - 5, y + 5], [x + 4, y + 5], [x + 8, y + 9], [x + 9, y + 16],
    [x + 6, y + 21], [x - 5, y + 21], [x - 8, y + 18], [x - 9, y + 12],
    [x - 8, y + 8]], base);
  line(s, x - 7, y + 10, x - 8, y + 15, light);
  if (!back) {
    for (const eye of side ? [x + side * 4 - 1] : [x - 5, x + 3]) {
      rect(s, eye, y + 16, 2, 3, NAVY);
    }
    px(s, x - 6, y + 19, mix(base, '#d77865', 0.32));
    px(s, x + 6, y + 19, mix(base, '#d77865', 0.32));
    line(s, x + side * 4 - 1, y + 20, x + side * 4, y + 20, shade);
  }
  for (const [hx, hy] of hands) {
    rect(s, hx - 1, hy - 1, 3, 3, shade);
    rect(s, hx - 1, hy - 1, 2, 2, base);
    px(s, hx - 1, hy - 1, light);
  }
}

function hair(s, { side, back, headX: x, headY: y }, [shade, base, light], style) {
  if (style === 1) {
    for (const sign of [-1, 1]) {
      const edge = x + (side === sign ? 10 : 9) * sign;
      ellipse(s, edge, y + 18, 3, 9, shade);
      line(s, edge - 1, y + 13, edge - 1, y + 24, base);
    }
  }
  if (style === 2) {
    ellipse(s, x + 2, y + 4, 4, 2, shade);
    line(s, x, y + 3, x + 3, y + 3, light);
  }
  if (back && (style < 4 || style === 6)) {
    ellipse(s, x, y + 13, 9, 9, shade);
    ellipse(s, x - 1, y + 12, 8, 8, base);
    line(s, x + 4, y + 14, x + 4, y + 19, shade);
  }
  if (back && (style === 4 || style === 5)) {
    ellipse(s, x, y + 10, 9, 6, shade);
    rect(s, x - 6, y + 12, 12, 2, base);
  }
  const top = style === 4 ? 7 : 8;
  ellipse(s, x, y + top, 10, 4, shade);
  ellipse(s, x - 1, y + top - 1, 8, 3, base);
  line(s, x - 6, y + top - 2, x - 2, y + top - 3, light);
  px(s, x - 5, y + top - 2, mix(light, GLINT, 0.22));
  if (style === 0 || style === 1 || style === 2) {
    const temple = side ? x - side * 8 : x - 8;
    line(s, temple, y + 11, temple, y + 16, shade);
  }
  if (style === 3) {
    polygon(s, [[x - 9, y + 9], [x - 7, y + 3], [x - 4, y + 5], [x - 1, y + 2],
      [x + 2, y + 5], [x + 6, y + 4], [x + 9, y + 9]], base);
    line(s, x - 7, y + 5, x - 5, y + 7, light);
    px(s, x - 1, y + 3, light);
  }
  if (style === 4) {
    dither(s, x - 5, y + 6, 10, 4, light);
    rect(s, x - 9, y + 11, 19, 2, '#efe4cc');
    rect(s, x - 8, y + 13, 17, 1, '#b7a791');
  }
  if (style === 5) {
    const brim = x + (side < 0 ? -12 : -5);
    rect(s, brim, y + 12, back ? 11 : 12, 2, base);
    if (!back) line(s, brim, y + 12, brim + 7, y + 12, light);
    if (back) rect(s, x - 3, y + 12, 7, 2, shade);
    px(s, x - 1, y + 4, light);
  }
  if (style === 6) {
    line(s, x - 7, y + 10, x + 1, y + 6, light);
    line(s, x - 4, y + 11, x + 5, y + 7, light);
    line(s, x - 5, y + 9, x - 2, y + 8, mix(light, GLINT, 0.48));
  }
}


function espressoTin(s) {
  const [shade, base, light] = CARS[2];
  rect(s, 9, 10, 14, 11, base);
  ellipse(s, 16, 21, 7, 4, shade);
  ellipse(s, 16, 19, 7, 3, base);
  rect(s, 19, 11, 4, 10, shade);
  rect(s, 10, 12, 2, 8, light);
  ellipse(s, 16, 10, 8, 4, light);
  ellipse(s, 16, 10, 5, 2, base);
  rect(s, 13, 14, 6, 5, '#f2e2b7');
  ellipse(s, 16, 16, 2, 1, COFFEE[0]);
  px(s, 10, 9, GLINT);
}

function dirtyDishes(s) {
  ellipse(s, 16, 22, 10, 4, CERAMIC[0]);
  ellipse(s, 16, 20, 10, 4, CERAMIC[2]);
  ellipse(s, 16, 20, 7, 2, CERAMIC[1]);
  ellipse(s, 16, 17, 9, 4, CERAMIC[0]);
  ellipse(s, 16, 15, 9, 4, CERAMIC[2]);
  ellipse(s, 15, 15, 6, 2, FOAM[1]);
  rect(s, 12, 8, 9, 6, CERAMIC[1]);
  ellipse(s, 16, 8, 5, 3, CERAMIC[2]);
  ellipse(s, 16, 8, 3, 1, COFFEE[1]);
  rect(s, 18, 10, 2, 3, FOAM[0]);
  px(s, 12, 7, GLINT);
}

function chocolate(s) {
  rect(s, 9, 6, 14, 20, COFFEE[0]);
  for (const x of [10, 16]) {
    for (const y of [7, 12, 17, 22]) {
      rect(s, x, y, 5, 3, COFFEE[1]);
      line(s, x, y, x + 3, y, COFFEE[2]);
    }
  }
  polygon(s, [[9, 17], [13, 19], [17, 18], [23, 21], [23, 26], [9, 26]], CARS[0][0]);
  line(s, 10, 21, 19, 24, CARS[0][2]);
  px(s, 10, 7, GLINT);
}

function pastry(s) {
  polygon(s, [[5, 21], [7, 14], [11, 10], [19, 9], [24, 12], [27, 20],
    [24, 23], [20, 20], [15, 18], [10, 21], [7, 24]], PAPER[0]);
  for (const [x, y, rx, ry] of [[10, 16, 4, 5], [15, 14, 5, 5], [21, 15, 4, 5], [24, 18, 2, 3]]) {
    ellipse(s, x, y, rx, ry, PAPER[1]);
    line(s, x - 2, y - 1, x, y - 3, PAPER[2]);
  }
  dither(s, 12, 16, 7, 2, PAPER[2]);
  px(s, 14, 11, GLINT);
}

function syrup(s) {
  polygon(s, [[13, 9], [19, 9], [19, 12], [22, 15], [22, 24], [20, 26],
    [12, 26], [10, 24], [10, 15], [13, 12]], PAPER[0]);
  rect(s, 12, 15, 8, 9, PAPER[1]);
  rect(s, 12, 15, 2, 8, PAPER[2]);
  rect(s, 13, 17, 7, 5, '#e6d9a9');
  px(s, 15, 19, COFFEE[1]);
  rect(s, 14, 5, 4, 5, STEEL[0]);
  rect(s, 14, 5, 8, 2, STEEL[1]);
  px(s, 14, 5, GLINT);
}

function cups(s) {
  polygon(s, [[9, 8], [23, 8], [20, 25], [12, 25]], CERAMIC[1]);
  polygon(s, [[19, 9], [23, 8], [20, 25], [17, 25]], CERAMIC[0]);
  for (const y of [8, 12, 16, 20]) line(s, 9 + (y - 8) / 4, y, 23 - (y - 8) / 4, y, CERAMIC[2]);
  ellipse(s, 16, 8, 7, 3, CERAMIC[2]);
  ellipse(s, 16, 8, 5, 1, PAPER[1]);
  px(s, 11, 7, GLINT);
}

function mop(s) {
  rect(s, 15, 4, 3, 17, WOOD[0]);
  rect(s, 15, 4, 1, 16, WOOD[2]);
  rect(s, 13, 17, 7, 4, STEEL[1]);
  polygon(s, [[13, 20], [20, 20], [24, 26], [21, 28], [11, 28], [8, 26]], CERAMIC[0]);
  for (const x of [10, 13, 16, 19, 22]) line(s, Math.round((x + 16) / 2), 21, x, 26, CERAMIC[2]);
  px(s, 13, 18, GLINT);
}

function siding(s) {
  for (let y = 0; y < 32; y += 8) {
    rect(s, 0, y, 32, 1, '#14132252');
    rect(s, 0, y + 1, 32, 1, '#fff0cf43');
    rect(s, 0, y + 7, 32, 1, '#14132220');
  }
}

function parkingBay(s) {
  asphalt(s);
  rect(s, 0, 0, 3, 32, '#9d9997');
  rect(s, 0, 0, 2, 32, '#e8dfcb');
  dither(s, 1, 0, 1, 32, '#c8bfb0');
}

function dirtEdge(s) {
  const soil = image(32, 32);
  dirt(soil);
  grass(s);
  for (let x = 0; x < 32; x++) {
    const edge = Math.round(16 + 2 * Math.sin(x * Math.PI / 8) + Math.cos(x * Math.PI / 4));
    for (let y = edge + (x % 2); y < 32; y++) {
      const offset = (y * 32 + x) * 4;
      soil.data.copy(s.data, offset, offset, offset + 4);
    }
    px(s, x, edge - 1, '#405b3d');
  }
}

function planks(s) {
  const random = seeded(53);
  for (let y = 0; y < 32; y += 8) {
    const start = (y / 8 % 2) * 8;
    for (let board = 0; board < 2; board++) {
      const x = start + board * 16;
      const base = ['#a56c49', '#b87b53', '#ad714e'][Math.floor(random() * 3)];
      for (let dx = 0; dx < 16; dx++) {
        for (let dy = 0; dy < 8; dy++) {
          const color = dy === 0 || dx === 0 ? '#67443b' : dy === 1 ? '#d09a6a' : base;
          wrapPx(s, x + dx, y + dy, color);
        }
      }
      for (let i = 0; i < 3; i++) {
        const grainX = x + 2 + Math.floor(random() * 9);
        const grainY = y + 2 + Math.floor(random() * 5);
        for (let j = 0; j < 4; j++) wrapPx(s, grainX + j, grainY, mix(base, WOOD[0], 0.25));
      }
    }
  }
}

function checker(s) {
  for (const y of [0, 16]) {
    for (const x of [0, 16]) {
      const [shade, base, light] = x === y
        ? ['#b5a48d', '#ede0c5', '#fbefd6'] : ['#23212d', '#36323d', '#4d4651'];
      rect(s, x, y, 16, 16, shade);
      rect(s, x, y, 15, 15, light);
      rect(s, x + 1, y + 1, 14, 14, base);
      dither(s, x + 11, y + 13, 3, 2, shade);
    }
  }
}

function wallpaper(s) {
  texture(s, 54, ['#e3cfad', '#efdfc1', '#f9ead0'], 0.065);
  for (let x = 3; x < 32; x += 8) {
    rect(s, x, 0, 1, 32, '#e6d3b3');
    rect(s, x + 1, 0, 1, 32, '#f7e8cb');
  }
}

function windowSprite(lit) {
  const glass = lit ? ['#a46c4c', '#e7ad61', '#f5cf87'] : ['#2b354e', '#425974', '#638095'];
  return sprite(32, 32, (s) => {
    rect(s, 5, 4, 22, 22, WOOD[0]);
    rect(s, 6, 5, 20, 19, WOOD[2]);
    for (const x of [8, 17]) {
      rect(s, x, 7, 7, 16, glass[0]);
      rect(s, x, 7, 6, 14, glass[1]);
      line(s, x, 13, x + 5, 8, glass[2]);
      line(s, x, 16, x + 5, 11, glass[2]);
    }
    rect(s, 3, 25, 26, 4, WOOD[1]);
    rect(s, 3, 25, 25, 1, WOOD[2]);
    px(s, 9, 9, lit ? GLINT : STEEL[2]);
  });
}

function door() {
  return sprite(32, 48, (s) => {
    rect(s, 5, 4, 22, 41, WOOD[0]);
    rect(s, 6, 5, 20, 39, WOOD[2]);
    rect(s, 8, 7, 16, 36, WOOD[1]);
    rect(s, 10, 9, 12, 18, WOOD[0]);
    rect(s, 11, 10, 10, 16, '#af865e');
    line(s, 11, 18, 19, 10, '#e7c58e');
    line(s, 13, 21, 20, 14, '#d0a574');
    rect(s, 10, 32, 12, 9, WOOD[0]);
    rect(s, 11, 32, 10, 7, WOOD[2]);
    rect(s, 12, 33, 8, 5, WOOD[1]);
    rect(s, 20, 28, 3, 2, '#e0a43a');
    px(s, 20, 28, GLINT);
    rect(s, 5, 43, 22, 2, STEEL[0]);
  });
}

function lamp() {
  return sprite(16, 96, (s) => {
    rect(s, 6, 19, 4, 70, STEEL[0]);
    rect(s, 6, 19, 1, 69, STEEL[1]);
    rect(s, 5, 84, 6, 6, STEEL[0]);
    rect(s, 3, 89, 10, 3, STEEL[0]);
    rect(s, 3, 89, 8, 1, STEEL[1]);
    polygon(s, [[2, 11], [13, 11], [11, 23], [5, 23]], '#a8754c');
    polygon(s, [[3, 12], [12, 12], [10, 21], [5, 21]], '#f7cf71');
    rect(s, 5, 13, 2, 6, '#fff2b6');
    line(s, 10, 12, 9, 21, '#c48950');
    polygon(s, [[2, 11], [5, 7], [7, 6], [10, 7], [13, 11], [13, 13], [2, 13]], STEEL[0]);
    line(s, 4, 10, 7, 7, STEEL[2]);
    px(s, 5, 14, GLINT);
  }, [8, 92, 7, 2]);
}

function crate() {
  return sprite(32, 32, (s) => {
    polygon(s, [[4, 11], [12, 5], [28, 7], [28, 23], [20, 28], [4, 26]], WOOD[0]);
    polygon(s, [[4, 11], [12, 5], [28, 7], [20, 13]], WOOD[2]);
    polygon(s, [[4, 12], [20, 14], [20, 27], [4, 25]], WOOD[1]);
    polygon(s, [[21, 14], [27, 9], [27, 23], [21, 27]], '#895a43');
    line(s, 5, 12, 12, 6, '#d49868');
    line(s, 9, 11, 16, 6, WOOD[1]);
    line(s, 15, 12, 22, 7, WOOD[1]);
    for (const y of [16, 20, 24]) line(s, 5, y, 19, y + 2, WOOD[0]);
    line(s, 7, 14, 17, 25, WOOD[2]);
    px(s, 7, 14, GLINT);
    px(s, 17, 25, NAVY);
  }, [16, 27, 14, 3]);
}

function obliqueBox(s, x, y, w, h, depth, [shade, base, light]) {
  polygon(s, [[x, y + depth], [x + depth, y], [x + w - 1, y],
    [x + w - 1, y + h - depth], [x + w - depth - 1, y + h - 1], [x, y + h - 1]], shade);
  rect(s, x, y + depth, w - depth, h - depth, base);
  polygon(s, [[x, y + depth], [x + depth, y], [x + w - 1, y],
    [x + w - depth - 1, y + depth + 1], [x, y + depth + 1]], light);
  line(s, x + 1, y + depth, x + w - depth - 2, y + depth, light);
}

function espressoMachine(s) {
  obliqueBox(s, 3, 3, 42, 32, 5, STEEL);
  for (const y of [4, 6]) rect(s, 12, y, 26, 1, STEEL[0]);
  rect(s, 7, 17, 31, 13, NAVY);
  rect(s, 8, 18, 28, 9, STEEL[0]);
  ellipse(s, 22, 13, 4, 4, STEEL[0]);
  ellipse(s, 22, 13, 3, 3, GLINT);
  line(s, 22, 13, 23, 11, NAVY);
  for (const x of [13, 29]) {
    rect(s, x - 4, 18, 8, 3, STEEL[2]);
    ellipse(s, x, 22, 4, 2, STEEL[1]);
    line(s, x, 23, x + 6, 26, NAVY);
    line(s, x + 3, 24, x + 6, 25, STEEL[1]);
    px(s, x - 2, 21, GLINT);
  }
  obliqueBox(s, 3, 29, 42, 9, 3, STEEL);
  dither(s, 7, 31, 29, 2, STEEL[0]);
  rect(s, 6, 9, 9, 1, GLINT);
  rect(s, 4, 10, 1, 19, STEEL[2]);
}

function coffeeGrinder(s) {
  obliqueBox(s, 4, 15, 17, 23, 3, CARS[0]);
  polygon(s, [[4, 5], [20, 5], [18, 13], [15, 17], [8, 17], [5, 12]], STEEL[1]);
  ellipse(s, 12, 5, 8, 3, STEEL[0]);
  ellipse(s, 12, 5, 6, 2, COFFEE[1]);
  polygon(s, [[6, 7], [18, 7], [16, 13], [14, 15], [9, 15], [7, 12]], COFFEE[0]);
  dither(s, 8, 8, 8, 5, COFFEE[2]);
  line(s, 5, 6, 7, 12, STEEL[2]);
  px(s, 5, 6, GLINT);
  rect(s, 7, 23, 9, 9, NAVY);
  rect(s, 9, 23, 5, 2, STEEL[2]);
  ellipse(s, 16, 20, 2, 2, STEEL[0]);
  rect(s, 6, 34, 11, 2, CARS[0][2]);
}

function milkSteamer(s) {
  obliqueBox(s, 3, 3, 15, 29, 3, STEEL);
  rect(s, 5, 10, 8, 15, STEEL[0]);
  ellipse(s, 9, 10, 3, 2, STEEL[2]);
  line(s, 9, 11, 9, 19, GLINT);
  line(s, 9, 19, 12, 23, STEEL[2]);
  ellipse(s, 18, 26, 3, 4, STEEL[0]);
  ellipse(s, 18, 26, 1, 2, STEEL[2]);
  polygon(s, [[6, 23], [18, 23], [17, 31], [15, 34], [8, 34]], STEEL[0]);
  rect(s, 8, 24, 7, 8, STEEL[1]);
  ellipse(s, 12, 23, 6, 3, STEEL[2]);
  ellipse(s, 12, 23, 4, 1, STEEL[0]);
  line(s, 8, 25, 9, 30, GLINT);
}

function paperCups(s) {
  for (const [x, y, h] of [[14, 6, 12], [7, 4, 17], [16, 16, 6]]) {
    polygon(s, [[x - 5, y], [x + 5, y], [x + 4, y + h], [x - 4, y + h]], PAPER[1]);
    rect(s, x - 4, y + 1, 2, h - 2, PAPER[2]);
    for (let row = y + 2; row < y + h; row += 3) rect(s, x - 4, row, 8, 1, PAPER[0]);
    ellipse(s, x, y, 5, 2, CERAMIC[2]);
    ellipse(s, x, y, 3, 1, y === 16 ? CERAMIC[0] : PAPER[0]);
    px(s, x - 3, y - 1, GLINT);
  }
}

function steelSink(s) {
  obliqueBox(s, 2, 10, 44, 12, 5, STEEL);
  polygon(s, [[6, 15], [11, 11], [42, 11], [37, 18], [8, 18]], STEEL[0]);
  line(s, 9, 17, 36, 17, STEEL[1]);
  ellipse(s, 25, 15, 3, 1, NAVY);
  const faucet = [[12, 13], [12, 6], [15, 3], [20, 3], [23, 6], [23, 8]];
  for (let i = 1; i < faucet.length; i++) {
    const [x, y] = faucet[i - 1];
    const [endX, endY] = faucet[i];
    line(s, x, y, endX, endY, STEEL[2]);
    line(s, x + 1, y, endX + 1, endY, STEEL[0]);
  }
  px(s, 16, 3, GLINT);
  for (const [x, y, r] of [[29, 15, 2], [32, 14, 2], [35, 15, 1], [27, 13, 1]]) {
    ellipse(s, x, y, r, r, CERAMIC[1]);
    px(s, x, y - 1, GLINT);
  }
}

function dishReturn(s) {
  obliqueBox(s, 3, 5, 34, 17, 5, WOOD);
  polygon(s, [[6, 13], [12, 7], [34, 7], [29, 15], [6, 15]], WOOD[0]);
  for (const x of [8, 13, 18, 23, 28]) {
    line(s, x, 15, x + 5, 8, WOOD[2]);
    line(s, x, 16, x + 5, 9, WOOD[1]);
  }
  rect(s, 4, 16, 27, 3, WOOD[2]);
  dither(s, 6, 19, 23, 2, WOOD[0]);
  px(s, 5, 16, GLINT);
}

function assemblyStation(s) {
  obliqueBox(s, 2, 16, 52, 6, 2, WOOD);
  for (const [x, paint] of [[6, PAPER], [14, CARS[0]]]) {
    obliqueBox(s, x - 3, 9, 8, 11, 2, paint);
    rect(s, x - 2, 13, 4, 3, CERAMIC[2]);
    rect(s, x, 5, 2, 5, STEEL[0]);
    rect(s, x - 2, 4, 6, 2, STEEL[2]);
    px(s, x - 2, 4, GLINT);
  }
  rect(s, 20, 11, 10, 9, MATCHA[0]);
  rect(s, 21, 12, 7, 6, MATCHA[1]);
  ellipse(s, 24, 11, 5, 2, MATCHA[2]);
  px(s, 22, 10, GLINT);
  obliqueBox(s, 31, 12, 14, 9, 3, STEEL);
  for (const [x, y] of [[34, 14], [38, 13], [40, 14]]) rect(s, x, y, 2, 2, GLINT);
  rect(s, 46, 9, 7, 10, CERAMIC[0]);
  rect(s, 47, 10, 4, 8, CERAMIC[2]);
  rect(s, 46, 13, 7, 3, CARS[0][1]);
  ellipse(s, 49, 9, 3, 2, CERAMIC[1]);
  rect(s, 48, 5, 2, 4, GLINT);
  px(s, 50, 5, GLINT);
}

function cashRegister(s) {
  obliqueBox(s, 3, 19, 26, 11, 4, CERAMIC);
  polygon(s, [[5, 21], [10, 9], [25, 9], [27, 19], [23, 23], [5, 23]], STEEL[0]);
  polygon(s, [[6, 20], [11, 10], [24, 10], [22, 20], [6, 22]], CERAMIC[1]);
  obliqueBox(s, 9, 3, 17, 10, 2, STEEL);
  rect(s, 11, 6, 11, 5, MATCHA[0]);
  for (const x of [15, 18, 21]) rect(s, x, 7, 1, 3, MATCHA[2]);
  for (const y of [15, 18, 21]) dither(s, 9, y, 12, 1, STEEL[0]);
  rect(s, 5, 25, 18, 3, STEEL[0]);
  rect(s, 12, 25, 4, 1, GLINT);
  px(s, 12, 4, GLINT);
}

function posTablet(s) {
  obliqueBox(s, 6, 10, 13, 4, 2, STEEL);
  rect(s, 11, 7, 4, 5, STEEL[1]);
  polygon(s, [[3, 9], [6, 2], [21, 2], [18, 10], [3, 10]], STEEL[0]);
  polygon(s, [[5, 8], [7, 3], [19, 3], [17, 8]], '#467e88');
  line(s, 7, 4, 13, 4, STEEL[2]);
  rect(s, 14, 6, 3, 2, MATCHA[2]);
  px(s, 7, 4, GLINT);
}

function openRecipeBook(s) {
  polygon(s, [[2, 11], [5, 4], [11, 5], [15, 3], [22, 4], [20, 12], [12, 15], [2, 13]], CARS[0][0]);
  polygon(s, [[3, 11], [6, 4], [12, 6], [15, 3], [21, 4], [19, 11], [12, 13]], CERAMIC[2]);
  polygon(s, [[12, 6], [15, 4], [21, 4], [19, 11], [12, 13]], CERAMIC[1]);
  line(s, 12, 6, 11, 12, CERAMIC[0]);
  line(s, 6, 7, 9, 8, PAPER[1]);
  line(s, 5, 9, 9, 10, PAPER[1]);
  line(s, 14, 8, 18, 6, PAPER[1]);
  line(s, 14, 10, 18, 8, PAPER[1]);
  px(s, 6, 5, GLINT);
}

function swingBin(s) {
  obliqueBox(s, 3, 9, 18, 21, 3, ['#272735', '#41404d', '#62616e']);
  polygon(s, [[3, 13], [5, 7], [9, 3], [17, 3], [20, 7], [21, 12], [17, 16], [3, 16]], '#62616e');
  rect(s, 5, 10, 12, 4, NAVY);
  rect(s, 6, 10, 10, 2, '#525364');
  rect(s, 6, 17, 2, 9, '#555563');
  dither(s, 10, 26, 7, 2, '#272735');
  line(s, 7, 6, 12, 4, STEEL[2]);
}

function cafeTable(s) {
  ellipse(s, 20, 34, 11, 4, STEEL[0]);
  ellipse(s, 20, 33, 10, 3, '#383343');
  rect(s, 17, 14, 6, 20, '#383343');
  rect(s, 17, 16, 2, 17, STEEL[0]);
  ellipse(s, 20, 13, 17, 9, WOOD[0]);
  ellipse(s, 20, 10, 17, 7, WOOD[1]);
  ellipse(s, 19, 9, 15, 6, WOOD[2]);
  for (const [x, y, w] of [[10, 6, 11], [6, 9, 22], [11, 12, 20]]) rect(s, x, y, w, 1, WOOD[1]);
  dither(s, 17, 13, 12, 2, WOOD[1]);
  line(s, 7, 8, 12, 5, PAPER[2]);
  px(s, 12, 5, GLINT);
}

function cafeChair(s) {
  for (const [x, y, h] of [[9, 16, 9], [17, 17, 10], [5, 15, 14], [12, 19, 11]]) {
    rect(s, x, y, 3, h, WOOD[0]);
    rect(s, x, y, 1, h - 1, WOOD[1]);
  }
  obliqueBox(s, 5, 14, 16, 8, 5, WOOD);
  line(s, 7, 18, 13, 15, PAPER[2]);
  polygon(s, [[3, 5], [10, 2], [12, 4], [12, 9], [6, 13], [6, 19], [4, 20]], WOOD[0]);
  polygon(s, [[3, 5], [10, 2], [10, 8], [4, 12]], WOOD[1]);
  line(s, 4, 5, 10, 2, WOOD[2]);
  px(s, 4, 5, GLINT);
}

function mirrorSprite(s) {
  const result = image(s.w, s.h);
  for (let y = 0; y < s.h; y++) {
    for (let x = 0; x < s.w; x++) {
      const offset = (y * s.w + x) * 4;
      s.data.copy(result.data, (y * s.w + s.w - x - 1) * 4, offset, offset + 4);
    }
  }
  return result;
}

function floorProp(w, h, draw, radius) {
  const result = image(w, h);
  const center = (w - 1) / 2;
  ellipse(result, center, h - 3.25, radius, 2.75, '#14132228');
  blit(result, sprite(w, h, draw, [center, h - 3, radius - 2, 1.5]));
  return result;
}

const LEATHER = ['#62283d', '#a13d4d', '#ce6267'];
const VELVET = ['#482944', '#704367', '#9d668c'];

function boothBench(s) {
  obliqueBox(s, 4, 24, 32, 14, 5, WOOD);
  obliqueBox(s, 4, 5, 32, 21, 5, LEATHER);
  for (const x of [12, 20, 28]) {
    line(s, x, 11, x, 23, LEATHER[0]);
    px(s, x - 1, 14, LEATHER[2]);
  }
  obliqueBox(s, 4, 22, 33, 12, 6, LEATHER);
  line(s, 5, 29, 29, 29, LEATHER[2]);
  dither(s, 7, 31, 22, 1, LEATHER[0]);
  rect(s, 10, 7, 11, 1, '#e78b82');
}

function pottedFern(s) {
  for (const [endX, endY, bendX, bendY] of [
    [3, 17, 6, 13], [4, 8, 9, 9], [12, 3, 14, 9], [20, 3, 18, 9],
    [28, 8, 23, 10], [29, 17, 24, 14], [25, 23, 21, 18], [6, 23, 11, 18],
  ]) {
    polygon(s, [[16, 25], [bendX - 3, bendY + 2], [endX, endY], [bendX + 2, bendY - 2]], LEAVES[0]);
    line(s, 16, 25, bendX, bendY, LEAVES[1]);
    line(s, bendX, bendY, endX, endY, LEAVES[2]);
    line(s, bendX, bendY + 3, bendX - 2, bendY + 1, MATCHA[1]);
    px(s, bendX, bendY, MATCHA[2]);
  }
  polygon(s, [[6, 26], [26, 26], [23, 36], [20, 38], [12, 38], [9, 36]], PAPER[0]);
  polygon(s, [[7, 27], [22, 27], [20, 36], [10, 36]], PAPER[1]);
  ellipse(s, 16, 26, 10, 4, PAPER[2]);
  ellipse(s, 16, 25, 8, 2, COFFEE[0]);
  line(s, 16, 25, 16, 19, LEAVES[2]);
  line(s, 9, 30, 10, 34, PAPER[2]);
  px(s, 8, 26, GLINT);
}

function standingLamp(s) {
  ellipse(s, 12, 58, 9, 4, WOOD[0]);
  ellipse(s, 12, 57, 8, 3, STEEL[0]);
  line(s, 6, 56, 11, 55, STEEL[2]);
  rect(s, 10, 17, 4, 40, WOOD[0]);
  rect(s, 10, 18, 1, 38, PAPER[2]);
  polygon(s, [[3, 19], [6, 6], [9, 3], [15, 3], [18, 6], [21, 19], [18, 23], [6, 23]], '#b47550');
  polygon(s, [[4, 18], [7, 6], [15, 6], [17, 18]], '#f7cf71');
  polygon(s, [[6, 18], [8, 7], [11, 7], [11, 18]], '#fff2b6');
  ellipse(s, 12, 5, 6, 3, '#e7ad61');
  ellipse(s, 12, 19, 9, 3, '#f7cf71');
  ellipse(s, 11, 19, 6, 2, GLINT);
  px(s, 9, 4, GLINT);
}

function bookcase(s) {
  obliqueBox(s, 3, 3, 42, 67, 5, WOOD);
  const bookColors = [CARS[0], CARS[3], MATCHA, PAPER, CARS[1], CARS[2]];
  for (const [row, y] of [10, 29, 48].entries()) {
    rect(s, 6, y, 31, 17, WOOD[0]);
    for (let i = 0; i < 6; i++) {
      const x = 8 + i * 4;
      const h = 9 + (i * 3 + row * 2) % 6;
      const [shade, base, light] = bookColors[(i + row * 2) % bookColors.length];
      rect(s, x, y + 16 - h, 4, h, shade);
      rect(s, x, y + 16 - h, 3, h - 1, base);
      rect(s, x, y + 17 - h, 3, 1, light);
      px(s, x, y + 14, light);
    }
    polygon(s, [[31, y + 15], [33, y + 4], [36, y + 5], [34, y + 16]], VELVET[2]);
    rect(s, 5, y + 16, 32, 2, WOOD[2]);
    rect(s, 5, y + 18, 32, 1, WOOD[0]);
  }
  line(s, 5, 8, 9, 4, PAPER[2]);
  px(s, 9, 4, GLINT);
  dither(s, 7, 68, 28, 2, WOOD[0]);
}

function velvetSofa(s) {
  obliqueBox(s, 5, 31, 55, 23, 6, VELVET);
  obliqueBox(s, 7, 6, 51, 33, 6, VELVET);
  for (const x of [11, 30]) {
    rect(s, x, 14, 18, 17, VELVET[1]);
    line(s, x + 1, 14, x + 15, 14, VELVET[2]);
    px(s, x + 8, 21, VELVET[0]);
    px(s, x + 8, 22, VELVET[2]);
  }
  for (const x of [11, 30]) {
    obliqueBox(s, x, 31, 23, 14, 4, VELVET);
    dither(s, x + 3, 40, 12, 2, VELVET[2]);
  }
  obliqueBox(s, 3, 24, 16, 24, 5, VELVET);
  obliqueBox(s, 49, 24, 13, 24, 5, VELVET);
  rect(s, 5, 29, 6, 1, '#bd8ba7');
  rect(s, 51, 29, 4, 1, '#bd8ba7');
  rect(s, 11, 12, 12, 1, '#bd8ba7');
  dither(s, 13, 49, 39, 2, VELVET[0]);
}

function wovenRug() {
  const s = image(72, 48);
  polygon(s, [[15, 2], [71, 2], [57, 48], [1, 48]], '#3a2a3a');
  polygon(s, [[16, 3], [70, 3], [56, 47], [2, 47]], '#805466');
  polygon(s, [[19, 7], [65, 7], [54, 42], [8, 42]], '#c08b76');
  polygon(s, [[22, 10], [61, 10], [51, 39], [12, 39]], '#69495b');
  for (const x of [25, 36, 47]) {
    polygon(s, [[x + 4, 14], [x + 10, 24], [x, 36], [x - 6, 24]], '#a87172');
    polygon(s, [[x + 3, 19], [x + 6, 24], [x + 1, 30], [x - 2, 24]], '#d4a482');
  }
  for (let y = 5; y < 45; y += 2) {
    const left = Math.ceil(16 - (y - 3) * 14 / 44) + 1;
    dither(s, left + (y % 4 === 1 ? 1 : 0), y, 4, 1, '#98677a');
  }
  for (let x = 4; x < 56; x += 3) line(s, x + 1, 44, x, 47, '#d4a482');
  return s;
}

function counterPanel() {
  const s = image(32, 28);
  rect(s, 0, 0, 32, 28, WOOD[0]);
  rect(s, 0, 6, 32, 16, WOOD[1]);
  rect(s, 0, 0, 32, 3, PAPER[2]);
  rect(s, 0, 3, 32, 2, WOOD[2]);
  rect(s, 0, 23, 32, 1, WOOD[2]);
  rect(s, 0, 26, 32, 1, '#352631');
  for (const x of [2, 18]) {
    rect(s, x, 7, 12, 14, WOOD[0]);
    rect(s, x + 1, 8, 10, 12, WOOD[2]);
    rect(s, x + 2, 9, 9, 10, '#956349');
    line(s, x + 3, 11, x + 8, 11, WOOD[2]);
    dither(s, x + 3, 16, 7, 2, WOOD[1]);
  }
  return s;
}

function carEnd([shade, base, light], rear) {
  return sprite(48, 48, (s) => {
    for (const x of [8, 34]) rect(s, x, 31, 6, 12, '#312b3c');
    for (const x of [3, 39]) {
      rect(s, x, 20, 6, 3, shade);
      rect(s, x, 20, 5, 1, light);
    }
    polygon(s, [[6, 25], [11, 20], [14, 10], [19, 7], [31, 7], [35, 10],
      [38, 20], [42, 25], [42, 38], [38, 41], [10, 41], [6, 38]], base);
    polygon(s, [[11, 21], [15, 10], [33, 10], [37, 21], [33, 23], [15, 23]], light);
    polygon(s, [[13, 20], [16, 12], [32, 12], [35, 20], [32, 21], [16, 21]], '#33455b');
    line(s, 15, 19, 18, 13, '#7195a3');
    line(s, 19, 13, 24, 13, '#7195a3');
    if (rear) line(s, 16, 18, 33, 18, '#52697a');
    line(s, 18, 9, 28, 9, light);
    px(s, 18, 9, GLINT);
    line(s, 10, 25, 36, 25, light);
    rect(s, 7, 31, 35, 7, shade);
    rect(s, 10, 38, 29, 2, STEEL[0]);
    for (const x of [9, 32]) {
      rect(s, x, 31, 8, 4, rear ? '#a6303b' : '#e6bb77');
      rect(s, x, 31, 7, 1, rear ? '#f17a68' : GLINT);
    }
    rect(s, 18, 32, 12, 5, '#302c3a');
    rect(s, 21, 34, 6, 3, '#f2ede1');
    px(s, 23, 35, STEEL[1]);
  }, [24, 42, 22, 4]);
}

function panel(selected) {
  const s = image(24, 24);
  rect(s, 0, 0, 24, 24, NAVY);
  rect(s, 2, 2, 20, 20, selected ? '#9b6836' : '#33475c');
  rect(s, 2, 2, 19, 19, selected ? '#e0a43a' : '#b9d0e6');
  rect(s, 3, 3, 18, 18, selected ? '#876544' : '#4a6580');
  rect(s, 3, 3, 18, 13, selected ? '#ab8152' : '#63839f');
  rect(s, 3, 3, 18, 5, selected ? '#c99c60' : '#7ea2c4');
  return s;
}


function atlas(name, width, height, extra = {}) {
  return {
    art: image(width, height),
    metadata: { image: name + '.png', size: [width, height], sprites: {}, ...extra },
  };
}

function place({ art, metadata }, name, cell, x, y) {
  assert(!Object.hasOwn(metadata.sprites, name), 'Duplicate sprite: ' + name);
  assert(x >= 0 && y >= 0 && x + cell.w <= art.w && y + cell.h <= art.h, name);
  metadata.sprites[name] = [x, y, cell.w, cell.h];
  blit(art, cell, x, y);
}

function indexed(prefix, count) {
  return Array.from({ length: count }, (_, i) => prefix + '/' + i);
}

const characterNames = [
  'shadow', ...indexed('legs', 5), ...GARMENTS.flatMap((name) => indexed(name, 7)),
  'apron', 'vestTeal', 'vestNavy', ...indexed('head', 5),
  ...Array.from({ length: 7 }, (_, i) => indexed('hair/' + i, 7)).flat(),
];
const chars = atlas('chars', 640, 40 * characterNames.length, {
  cell: [32, 40],
  frames: FRAMES,
  origin: [16, 37],
  hand: Array.from({ length: DIRS }, (_, dir) => Array.from({ length: FRAMES }, (_, frame) => {
    const { hands } = pose(dir, frame);
    const [x, y] = hands[1];
    return [dir === 0 || dir === 3 ? x - 3 : x, y + 1];
  })),
  order: ['shadow', 'legs', 'torso', 'overlay', 'head', 'hair'],
});

function characterStrip(name, draw) {
  const strip = image(640, 40);
  for (let dir = 0; dir < DIRS; dir++) {
    for (let frame = 0; frame < FRAMES; frame++) {
      const cell = draw(pose(dir, frame));
      blit(strip, cell, (dir * FRAMES + frame) * 32);
    }
  }
  place(chars, name, strip, 0, Object.keys(chars.metadata.sprites).length * 40);
}

function characterLayer(name, base, draw, variant) {
  const colors = ramp(base);
  characterStrip(name, (state) => sprite(32, 40, (s) => draw(s, state, colors, variant)));
}

characterStrip('shadow', () => {
  const cell = image(32, 40);
  ellipse(cell, 16, 37, 12, 2, '#14132232');
  ellipse(cell, 16, 37, 9, 1, SHADOW);
  return cell;
});
PANTS.forEach((base, i) => characterLayer('legs/' + i, base, legs));
for (const name of GARMENTS) {
  SHIRTS.forEach((base, i) => characterLayer(name + '/' + i, base, torso, name));
}
for (const [name, base] of Object.entries(OVERLAYS)) characterLayer(name, base, overlay, name);
SKINS.forEach((base, i) => characterLayer('head/' + i, base, head));
for (let style = 0; style < 7; style++) {
  HAIRS.forEach((base, i) => characterLayer('hair/' + style + '/' + i, base, hair, style));
}

const iconNames = [
  'beans', 'grounds', 'portafilter', 'milk', 'steamedMilk', 'emptyCup', 'espresso', 'latte',
  'matcha', 'iced', 'espressoTin', 'mug', 'dirtyMug', 'dirtyDishes', 'chocolate', 'pastry',
  'syrup', 'cups', 'sponge', 'mop',
];
const iconDrawers = {
  beans, grounds, portafilter, milk, steamedMilk, emptyCup, espresso, latte, matcha, iced,
  espressoTin, mug: (s) => mug(s, CERAMIC), dirtyMug, dirtyDishes, chocolate, pastry, syrup,
  cups, sponge, mop,
};
const icons = atlas('icons', 160, 128);
Object.entries(iconDrawers).forEach(([name, draw], i) => {
  place(icons, name, icon(draw), (i % 5) * 32, Math.floor(i / 5) * 32);
});

const tileNames = [
  'brick', 'brickDark', 'siding', 'roof', 'asphalt', 'laneLine', 'parkingBay', 'sidewalk',
  'curb', 'grass', 'dirt', 'dirtEdge', 'planks', 'checker', 'wallpaper',
];
const tileDrawers = {
  brick, brickDark: (s) => brick(s, true), siding, roof, asphalt, laneLine, parkingBay,
  sidewalk, curb, grass, dirt, dirtEdge, planks, checker, wallpaper,
};
const tiles = atlas('tiles', 160, 96);
Object.entries(tileDrawers).forEach(([name, draw], i) => {
  const tile = image(32, 32);
  draw(tile);
  place(tiles, name, tile, (i % 5) * 32, Math.floor(i / 5) * 32);
});

const propNames = [
  'tree', 'bush', 'window', 'windowDark', 'door', 'lamp', 'crate',
  ...indexed('carSide', 5), ...indexed('carFront', 5), ...indexed('carRear', 5),
  'espresso', 'grinder', 'steamer', 'cupStack', 'sink', 'dishRack', 'assemblyBar',
  'register', 'tablet', 'recipeBook', 'trash', 'table', 'chairR', 'chairL',
  'booth', 'plant', 'floorLamp', 'shelf', 'sofa', 'rug', 'counterFront',
];
const props = atlas('props', 192, 568);
const bush = image(32, 32);
shrub(bush);
place(props, 'tree', tree(), 0, 0);
place(props, 'bush', bush, 64, 0);
place(props, 'window', windowSprite(true), 96, 0);
place(props, 'windowDark', windowSprite(false), 128, 0);
place(props, 'door', door(), 64, 32);
place(props, 'crate', crate(), 96, 32);
place(props, 'lamp', lamp(), 176, 0);
CARS.forEach((paint, i) => {
  const y = 96 + i * 48;
  place(props, 'carSide/' + i, car(paint), 0, y);
  place(props, 'carFront/' + i, carEnd(paint, false), 96, y);
  place(props, 'carRear/' + i, carEnd(paint, true), 144, y);
});

place(props, 'espresso', sprite(48, 40, espressoMachine), 0, 336);
place(props, 'grinder', sprite(24, 40, coffeeGrinder), 48, 336);
place(props, 'steamer', sprite(24, 36, milkSteamer), 72, 336);
place(props, 'cupStack', sprite(24, 24, paperCups), 96, 336);
place(props, 'sink', sprite(48, 24, steelSink), 120, 336);
place(props, 'dishRack', sprite(40, 24, dishReturn), 0, 376);
place(props, 'assemblyBar', sprite(56, 24, assemblyStation), 40, 376);
place(props, 'register', sprite(32, 32, cashRegister), 96, 376);
place(props, 'tablet', sprite(24, 16, posTablet), 128, 376);
place(props, 'recipeBook', sprite(24, 16, openRecipeBook), 152, 376);
place(props, 'trash', floorProp(24, 32, swingBin, 11), 0, 408);
place(props, 'table', floorProp(40, 40, cafeTable, 15), 24, 408);
const chairR = floorProp(24, 32, cafeChair, 11);
place(props, 'chairR', chairR, 64, 408);
place(props, 'chairL', mirrorSprite(chairR), 88, 408);
place(props, 'booth', floorProp(40, 40, boothBench, 19), 112, 408);
place(props, 'plant', floorProp(32, 40, pottedFern, 13), 152, 408);
place(props, 'floorLamp', floorProp(24, 64, standingLamp, 11), 0, 448);
place(props, 'shelf', floorProp(48, 72, bookcase, 23), 24, 448);
place(props, 'sofa', floorProp(64, 56, velvetSofa, 31), 72, 448);
place(props, 'counterFront', counterPanel(), 136, 448);
place(props, 'rug', wovenRug(), 0, 520);

function panelAtlas(name, selected) {
  const entry = atlas(name, 24, 24, { slice: 8 });
  place(entry, name, panel(selected), 0, 0);
  return entry;
}

const normalPanel = panelAtlas('panel', false);
const selectedPanel = panelAtlas('panel-on', true);
const ui = {
  ...normalPanel.metadata,
  sprites: { ...normalPanel.metadata.sprites, ...selectedPanel.metadata.sprites },
  images: { panel: 'panel.png', 'panel-on': 'panel-on.png' },
};
const assets = [
  [chars, characterNames], [icons, iconNames], [tiles, tileNames], [props, propNames],
  [normalPanel, ['panel']], [selectedPanel, ['panel-on']],
];
const directory = new URL('../public/assets/', import.meta.url);
mkdirSync(directory, { recursive: true });

function writeJson(name, metadata) {
  writeFileSync(new URL(name, directory), JSON.stringify(metadata, null, 2) + '\n');
}

for (const { art, metadata } of assets.map(([asset]) => asset)) {
  writeFileSync(new URL(metadata.image, directory), png(art));
  writeJson(metadata.image.replace(/\.png$/, '.json'), metadata);
}
writeJson('ui.json', ui);

function verifyPng(metadata, names) {
  const { image: filename, size: [width, height], sprites } = metadata;
  const file = readFileSync(new URL(filename, directory));
  assert(file.subarray(0, 8).equals(signature), filename);
  assert.equal(file.toString('ascii', 12, 16), 'IHDR', filename);
  assert.equal(file.readUInt32BE(16), width, filename);
  assert.equal(file.readUInt32BE(20), height, filename);
  assert.equal(file.toString('ascii', 37, 41), 'IDAT', filename);
  const rows = inflateSync(file.subarray(41, 41 + file.readUInt32BE(33)));
  const stride = 1 + width * 4;
  assert.equal(rows.length, height * stride, filename);
  for (let y = 0; y < height; y++) assert.equal(rows[y * stride], 0, filename);
  assert.deepEqual(Object.keys(sprites).sort(), [...names].sort(), filename);
  for (const [name, [x, y, w, h]] of Object.entries(sprites)) {
    const label = filename + ' ' + name;
    assert([x, y, w, h].every(Number.isInteger), label);
    assert(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= width && y + h <= height, label);
    if (filename === 'chars.png') assert.deepEqual([w, h], [640, 40], label);
    const cellWidth = filename === 'chars.png' ? 32 : w;
    for (let cell = x; cell < x + w; cell += cellWidth) {
      let visible = false;
      for (let row = y; row < y + h && !visible; row++) {
        for (let col = cell; col < cell + cellWidth && !visible; col++) {
          visible = rows[row * stride + col * 4 + 4] !== 0;
        }
      }
      assert(visible, label + ' is transparent at x=' + cell);
    }
  }
  if (metadata.slice === 8) {
    const center = rows.subarray(8 * stride + 33, 8 * stride + 37);
    for (let y = 8; y < 16; y++) {
      for (let x = 8; x < 16; x++) {
        const offset = y * stride + 1 + x * 4;
        assert(rows.subarray(offset, offset + 4).equals(center), filename + ' center must be flat');
      }
    }
  }
  return file.length;
}

const summary = [];
for (const [{ metadata }, names] of assets) {
  const jsonName = metadata.image.replace(/\.png$/, '.json');
  const saved = JSON.parse(readFileSync(new URL(jsonName, directory), 'utf8'));
  assert.deepEqual(saved, metadata);
  const bytes = verifyPng(saved, names);
  summary.push('  ' + saved.image + ' ' + saved.size.join('x') + ' (' + bytes + ' bytes), ' + names.length + ' sprites');
}
assert.deepEqual(JSON.parse(readFileSync(new URL('ui.json', directory), 'utf8')), ui);
// The current character atlas overwrites the legacy chars.png at the same path.
for (const legacy of ['tree.png', 'cars.png']) rmSync(new URL(legacy, directory), { force: true });

console.log('Generated and verified ' + assets.length + ' PNGs and ' + (assets.length + 1) + ' JSON files in public/assets/');
console.log(summary.join('\n'));

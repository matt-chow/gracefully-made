import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { deflateSync, inflateSync } from 'node:zlib';
import { ENV } from './env/index.mjs';
import { ISO } from './iso/index.mjs';
import { buildCharacters, characterNames } from './character-art.mjs';
import { ichars, icharNames, writeIcharContactSheet } from './iso/chars.mjs';
import { NAVY, GLINT, SHADOW, image, px, rect, ellipse, polygon, line, opaque, blit, outlined, seeded, dither, signature, png, mix, ramp, sprite, contactSheet } from './pixel.mjs';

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
function latteArt(s) {
  line(s, 11, 8, 14, 9, CERAMIC[2]);
  line(s, 17, 8, 14, 9, CERAMIC[2]);
  line(s, 12, 9, 14, 10, CERAMIC[2]);
  line(s, 16, 9, 14, 10, CERAMIC[2]);
  px(s, 14, 10, CERAMIC[2]);
}
function latte(s) {
  mug(s, FOAM);
  latteArt(s);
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

// one icon per drink on the menu, so orders, hands and the hotbar all read at a glance
const TEA = ['#4a2418', '#8a4a22', '#c27a3a'];
const FOG = ['#7d6f78', '#b3a6a4', '#e0d6c8'];
const CHAI = ['#7a4426', '#b27448', '#dca474'];
const CHOC = ['#2a1418', '#4e2a24', '#7a4630'];
const CARAMEL = ['#7a4a1e', '#c4823a', '#ecb86a'];
/** A paper-sleeve band in the drink's colour, so similar mugs tell apart at 16px. */
function sleeve(s, r, y = 15) {
  rect(s, 8, y, 13, 5, r[1]);
  rect(s, 8, y, 13, 1, r[2]);
  rect(s, 18, y + 1, 3, 4, r[0]);
}
const JADE = ['#4c8668', '#78aa83', '#b8d6a7'];
function matchaLatte(s) {
  mug(s, [JADE[0], JADE[1], JADE[2]]);
  ellipse(s, 14, 9, 6, 3, '#8eb991');
  line(s, 9, 9, 11, 10, JADE[0]);
  sleeve(s, JADE);
  latteArt(s);
}
const americano = (s) => { mug(s, COFFEE); sleeve(s, COFFEE); };
function cappuccino(s) {
  mug(s, FOAM);
  sleeve(s, FOAM);
  ellipse(s, 14, 8, 6, 3, CERAMIC[2]);
  ellipse(s, 14, 7, 4, 2, '#fffaf0');
  for (const [x, y] of [[12, 7], [15, 6], [16, 8], [13, 9]]) px(s, x, y, COFFEE[1]);
}
function mocha(s) {
  mug(s, CHOC);
  sleeve(s, CHOC);
  ellipse(s, 14, 7, 6, 3, CERAMIC[2]);
  ellipse(s, 14, 5, 4, 2, '#fffaf0');
  px(s, 14, 3, '#fffaf0');
  line(s, 11, 7, 17, 5, CHOC[2]);
}
function earlGrey(s) {
  mug(s, TEA, true);
  sleeve(s, TEA, 17);
  line(s, 18, 11, 23, 7, STEEL[2]);
  rect(s, 22, 4, 4, 4, PAPER[2]);
  rect(s, 23, 5, 2, 2, PAPER[1]);
}
function londonFog(s) {
  mug(s, FOG);
  sleeve(s, ['#3d2a5c', '#6a4a96', '#9c82c8']);
  line(s, 11, 8, 17, 9, CERAMIC[2]);
  line(s, 13, 10, 16, 10, CERAMIC[2]);
  rect(s, 20, 3, 3, 4, '#5a4a6e');
  px(s, 21, 2, '#9c82c8');
}
function chaiLatte(s) {
  mug(s, CHAI);
  sleeve(s, CHAI);
  line(s, 9, 4, 18, 9, WOOD[1]);
  line(s, 9, 5, 18, 10, WOOD[0]);
  px(s, 12, 8, '#7a4426');
  px(s, 15, 9, '#7a4426');
}
function tallGlass(s, fill, top) {
  polygon(s, [[9, 11], [23, 11], [21, 23], [19, 26], [13, 26], [11, 23]], STEEL[2]);
  polygon(s, [[10, 14], [22, 14], [20, 24], [13, 24]], fill[0]);
  rect(s, 11, 15, 9, 3, fill[1]);
  rect(s, 12, 15, 3, 3, STEEL[1]);
  rect(s, 17, 18, 3, 3, STEEL[1]);
  rect(s, 12, 15, 2, 1, STEEL[2]);
  rect(s, 8, 10, 16, 3, top);
  px(s, 9, 10, GLINT);
}
function icedCaramel(s) {
  tallGlass(s, CARAMEL, CERAMIC[1]);
  line(s, 10, 19, 21, 16, CARAMEL[2]);
  line(s, 11, 22, 20, 20, CARAMEL[2]);
  line(s, 17, 11, 19, 5, CARS[0][1]);
  line(s, 19, 5, 22, 5, CARS[0][2]);
}

function icedGlass(s, shade, light, level = 14, finish = () => {}) {
  polygon(s, [[9, 11], [23, 11], [21, 23], [19, 27], [13, 27], [11, 23]], '#b4cdd5');
  rect(s, 11, 13, 10, 8, '#dae8e8');
  const inset = Math.floor((level - 14) / 4);
  polygon(s, [[10 + inset, level], [22 - inset, level], [20, 24], [18, 25], [14, 25], [12, 23]], shade);
  line(s, 11 + inset, level, 21 - inset, level, light);
  finish(s);
  for (const [x, y] of [[12, 15], [17, 18]]) {
    rect(s, x, y, 4, 3, '#94b4c0');
    rect(s, x, y, 3, 1, '#dcecec');
    px(s, x, y + 1, '#c0d7de');
  }
  line(s, 10, 13, 12, 22, '#e8f4f3');
  line(s, 14, 26, 18, 26, '#e8f4f3');
  rect(s, 8, 10, 16, 3, STEEL[2]);
  line(s, 9, 10, 15, 10, GLINT);
  line(s, 17, 12, 19, 5, CARS[0][1]);
  line(s, 19, 5, 23, 5, CARS[0][2]);
}

function milkSwirl(s, cream) {
  polygon(s, [[12, 20], [15, 21], [20, 18], [20, 21], [17, 23], [19, 24], [14, 24]], cream);
  line(s, 15, 19, 19, 16, cream);
}

const icedEspresso = (s) => icedGlass(s, '#412925', '#9f6240', 22);
const icedLatte = (s) => icedGlass(s, '#c7a184', '#e4c4a2', 14, () => milkSwirl(s, '#f4e2c3'));
const icedAmericano = (s) => icedGlass(s, '#553129', '#a97654');
function icedCappuccino(s) {
  icedGlass(s, '#b88367', '#d6aa84');
  rect(s, 10, 12, 12, 4, '#fff9eb');
  line(s, 12, 16, 20, 16, '#eee1cc');
  px(s, 17, 12, CARS[0][1]);
}
function icedMocha(s) {
  icedGlass(s, '#754537', '#ac765a', 14, () => {
    line(s, 13, 20, 19, 17, CHOC[0]);
    line(s, 14, 23, 19, 21, CHOC[0]);
  });
  ellipse(s, 13, 10, 5, 2, '#f0dfc9');
  ellipse(s, 13, 8, 3, 2, '#fff9eb');
  line(s, 10, 10, 15, 8, CHOC[2]);
}
const icedMatcha = (s) => icedGlass(s, JADE[0], JADE[1], 14, () => milkSwirl(s, '#c8e3af'));
function icedTea(s) {
  icedGlass(s, '#af662d', '#e9a448');
  polygon(s, [[7, 7], [12, 6], [15, 9], [14, 12], [8, 11]], '#f8d662');
  line(s, 7, 8, 14, 11, '#bc8634');
  line(s, 9, 8, 12, 9, '#fff1af');
}
function icedChai(s) {
  icedGlass(s, '#b77c4c', '#e0b487');
  line(s, 8, 4, 14, 13, '#75402b');
  line(s, 9, 4, 15, 13, '#a75b39');
  px(s, 9, 5, '#d2905f');
}
function icedFog(s) {
  icedGlass(s, '#92839f', '#c4b6cc');
  line(s, 7, 3, 14, 13, '#55695f');
  for (const [x, y] of [[7, 3], [10, 4], [8, 6], [12, 7]]) {
    rect(s, x, y, 2, 2, '#8e62bb');
    px(s, x, y, '#c09be3');
  }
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

function floorProp(w, h, draw, radius, faint = false, outlineWidth) {
  const result = image(w, h);
  const center = (w - 1) / 2;
  ellipse(result, center, h - 3.25, radius, 2.75, faint ? '#14132218' : '#14132228');
  blit(result, sprite(w, h, draw, faint ? undefined : [center, h - 3, radius - 2, 1.5], outlineWidth));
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

const WALNUT = ['#36232a', '#624034', '#9c6747'];
const OXBLOOD = ['#502033', '#863447', '#bd5460'];
const BRASS = ['#8f593b', '#c99550', '#f5d687'];
const CYAN = '#55e0d0';
const BOOKS = [OXBLOOD, LEAVES, WALNUT, CARS[3], BRASS];
const HOLDS = [CARS[0], CARS[1], CARS[2], CARS[3], VELVET, LEAVES];

function furnitureLeg(s, x, y, w, h, palette = WALNUT) {
  rect(s, x, y, w, h, palette[0]);
  rect(s, x, y, w - 2, h - 2, palette[1]);
  line(s, x, y, x, y + h - 3, palette[2]);
}

function tabletop(s, y, depth, palette) {
  for (const x of [5, s.w - depth - 1]) {
    furnitureLeg(s, x + 3, y + 3, 4, s.h - y - 14, palette);
  }
  for (const x of [4, s.w - depth - 4]) {
    furnitureLeg(s, x, y + depth, 5, s.h - y - depth - 2, palette);
  }
  obliqueBox(s, 2, y, s.w - 4, depth + 7, depth, palette);
  for (let i = 3; i < depth; i += 4) {
    line(s, depth - i + 5, y + i, s.w - i - 6, y + i, palette[1]);
  }
  dither(s, 7, y + depth + 4, s.w - depth - 12, 2, palette[0]);
  px(s, depth + 3, y + 1, GLINT);
}

function leatherSeat(s) {
  const chair = s.w === 32;
  const w = s.w;
  const bottom = s.h - 2;
  const seat = bottom - 15;
  for (const x of [6, w - 11]) furnitureLeg(s, x, bottom - 7, 5, 7);
  polygon(s, [[5, seat], [9, 6], [13, 3], [w - 13, 3], [w - 8, 6],
    [w - 5, seat], [w - 7, bottom - 4], [6, bottom - 4]], OXBLOOD[0]);
  polygon(s, [[8, seat], [10, 8], [14, 5], [w - 13, 5], [w - 10, 8],
    [w - 8, seat]], OXBLOOD[1]);
  line(s, 13, 5, w - 14, 5, OXBLOOD[2]);
  for (let y = 9; y < seat - 3; y += 5) {
    for (let x = 12 + (y % 2) * 2; x < w - 10; x += 8) {
      line(s, x - 2, y - 1, x, y + 1, OXBLOOD[0]);
      line(s, x, y + 1, x + 2, y - 1, OXBLOOD[0]);
      px(s, x, y + 2, OXBLOOD[2]);
    }
  }
  if (chair) {
    for (const x of [7, 24]) {
      ellipse(s, x, 13, 4, 8, OXBLOOD[0]);
      ellipse(s, x - 1, 12, 2, 6, OXBLOOD[1]);
      px(s, x - 1, 7, OXBLOOD[2]);
    }
  }
  obliqueBox(s, 6, seat - 4, w - 12, 13, 5, OXBLOOD);
  for (let x = 11; x < w - 13; x += 24) {
    line(s, x, seat + 2, Math.min(x + 16, w - 14), seat + 2, OXBLOOD[2]);
  }
  for (const x of [chair ? 6 : 9, w - (chair ? 7 : 11)]) {
    const radius = chair ? 4 : 7;
    rect(s, x - radius, seat - 6, radius * 2, 13, OXBLOOD[0]);
    ellipse(s, x, seat - 5, radius, 5, OXBLOOD[1]);
    ellipse(s, x, seat + 2, radius, 6, OXBLOOD[1]);
    ellipse(s, x - 1, seat + 1, radius - 2, 3, OXBLOOD[2]);
    px(s, x - 2, seat - 1, GLINT);
    for (let y = seat + 4; y <= seat + 8; y += 2) px(s, x, y, BRASS[2]);
  }
  dither(s, 11, bottom - 7, w - 23, 2, OXBLOOD[1]);
}

function smallBook(s, x, y, w, palette) {
  obliqueBox(s, x, y, w, 6, 2, palette);
  rect(s, x + 2, y + 3, w - 6, 1, '#e5c590');
}

function readingDesk(s) {
  tabletop(s, 17, 15, WALNUT);
  smallBook(s, 58, 19, 16, OXBLOOD);
  smallBook(s, 59, 16, 13, LEAVES);
  polygon(s, [[15, 22], [24, 21], [28, 23], [35, 22], [34, 28], [14, 28]], BRASS[0]);
  polygon(s, [[17, 22], [24, 21], [27, 23], [34, 22], [33, 27], [15, 27]], '#f3dfb3');
  line(s, 26, 23, 25, 27, BRASS[1]);
  line(s, 18, 24, 23, 24, BRASS[1]);
  line(s, 28, 25, 32, 24, BRASS[1]);
  ellipse(s, 42, 24, 7, 2, BRASS[0]);
  ellipse(s, 41, 23, 5, 1, BRASS[2]);
  rect(s, 41, 8, 2, 15, BRASS[1]);
  polygon(s, [[31, 11], [34, 5], [49, 5], [52, 11], [49, 14], [31, 14]], LEAVES[0]);
  polygon(s, [[32, 10], [35, 6], [48, 6], [50, 11], [32, 11]], LEAVES[2]);
  rect(s, 33, 12, 16, 1, '#a9ba77');
  line(s, 47, 14, 47, 18, BRASS[2]);
}

function globe(s) {
  for (const [x, y] of [[4, 36], [12, 38], [19, 36]]) {
    line(s, 12, 25, x, y, WALNUT[0]);
    line(s, 11, 25, x - 1, y - 1, WALNUT[2]);
  }
  rect(s, 10, 20, 4, 11, WALNUT[1]);
  ellipse(s, 12, 13, 9, 11, BRASS[0]);
  ellipse(s, 11, 12, 8, 10, BRASS[2]);
  ellipse(s, 11, 12, 7, 8, CARS[1][0]);
  ellipse(s, 10, 11, 6, 7, CARS[1][1]);
  polygon(s, [[5, 8], [8, 5], [12, 7], [11, 10], [8, 11], [9, 15], [7, 14]], '#d8bb79');
  polygon(s, [[11, 12], [16, 10], [17, 13], [14, 17], [12, 18]], '#b18c55');
  line(s, 13, 4, 17, 18, BRASS[1]);
  px(s, 7, 6, GLINT);
}

function cardCatalog(s) {
  for (const x of [5, 30]) furnitureLeg(s, x, 38, 5, 8);
  obliqueBox(s, 2, 3, 36, 39, 5, WALNUT);
  for (let y = 10; y < 39; y += 6) {
    for (let x = 4; x < 32; x += 7) {
      rect(s, x, y, 7, 6, WALNUT[0]);
      rect(s, x, y, 6, 5, WALNUT[2]);
      rect(s, x + 1, y + 1, 5, 4, WALNUT[1]);
      rect(s, x + 2, y + 1, 3, 2, BRASS[0]);
      px(s, x + 3, y + 1, BRASS[2]);
      px(s, x + 3, y + 3, BRASS[1]);
    }
  }
  line(s, 7, 4, 24, 4, BRASS[1]);
}

function bookSpine(s, x, baseY, w, h, [shade, base, light]) {
  rect(s, x, baseY - h, w, h, shade);
  rect(s, x, baseY - h, w - 1, h - 1, base);
  line(s, x, baseY - h, x + w - 2, baseY - h, light);
  px(s, x, baseY - 3, BRASS[1]);
  if (h >= 9) rect(s, x, baseY - h + 2, w - 1, 1, BRASS[0]);
}

function wheel(s, x, y) {
  ellipse(s, x, y, 3, 3, '#303043');
  ellipse(s, x - 1, y - 1, 1.5, 1.5, STEEL[1]);
}

function bookCart(s) {
  wheel(s, 8, 31);
  wheel(s, 30, 31);
  obliqueBox(s, 3, 23, 34, 8, 4, WALNUT);
  for (const x of [4, 31]) furnitureLeg(s, x, 8, 4, 22);
  rect(s, 30, 4, 7, 3, BRASS[1]);
  for (let i = 0; i < 6; i++) bookSpine(s, 7 + i * 4, 18, 4, 7 + i % 3 * 2, BOOKS[i % 5]);
  obliqueBox(s, 3, 15, 34, 9, 3, WALNUT);
  smallBook(s, 10, 23, 13, OXBLOOD);
  smallBook(s, 20, 24, 10, LEAVES);
  line(s, 5, 20, 28, 20, WALNUT[2]);
}

function wallBookcase(s) {
  rect(s, 3, 3, 78, 65, WALNUT[1]);
  rect(s, 5, 5, 74, 2, WALNUT[2]);
  for (let row = 0; row < 4; row++) {
    const y = 19 + row * 15;
    rect(s, 7, y - 12, 70, 13, WALNUT[0]);
    for (let i = 0; i < 13; i++) {
      const x = 8 + i * 5;
      const color = BOOKS[(i * 3 + row) % BOOKS.length];
      if ((i + 3 * row) % 11 === 8) {
        polygon(s, [[x, y], [x + 2, y - 11], [x + 5, y - 10], [x + 3, y + 1]], color[1]);
        px(s, x + 2, y - 10, color[2]);
      } else {
        bookSpine(s, x, y + 1, 4 + i % 2, 7 + (i * 3 + row * 2) % 6, color);
      }
    }
    rect(s, 5, y + 1, 74, 2, WALNUT[2]);
    rect(s, 5, y + 3, 74, 1, WALNUT[0]);
  }
  rect(s, 36, 64, 12, 3, BRASS[1]);
  rect(s, 39, 65, 6, 1, BRASS[0]);
  px(s, 36, 64, GLINT);
}

function archWindow(s) {
  ellipse(s, 32, 26, 25, 24, WALNUT[0]);
  rect(s, 7, 24, 51, 22, WALNUT[0]);
  ellipse(s, 31, 25, 22, 21, WALNUT[2]);
  rect(s, 9, 24, 45, 20, WALNUT[2]);
  ellipse(s, 32, 26, 19, 20, '#1b2440');
  rect(s, 13, 24, 39, 20, '#1b2440');
  ellipse(s, 29, 22, 13, 13, '#232d4e');
  rect(s, 30, 7, 3, 37, WALNUT[0]);
  rect(s, 13, 26, 39, 2, WALNUT[0]);
  for (const x of [15, 34]) {
    for (const y of [21, 32]) {
      line(s, x, y, x + 7, y + 7, '#495169');
      line(s, x + 7, y + 7, x + 14, y, '#495169');
    }
  }
  obliqueBox(s, 3, 42, 58, 8, 3, ['#514350', '#81727a', '#baaa9e']);
  line(s, 8, 44, 34, 44, '#d9c9b7');
}

function diamond(s, x, y, rx, ry, color) {
  polygon(s, [[x, y - ry], [x + rx, y], [x, y + ry], [x - rx, y]], color);
}

function libraryRug(s) {
  rect(s, 8, 1, 176, 63, '#3a2a3a');
  rect(s, 10, 3, 172, 59, BRASS[1]);
  rect(s, 12, 5, 168, 55, OXBLOOD[1]);
  rect(s, 18, 11, 156, 43, BRASS[2]);
  rect(s, 19, 12, 154, 41, '#752d45');
  for (let x = 16; x < 180; x += 8) {
    for (const y of [8, 57]) diamond(s, x, y, 3, 3, BRASS[2]);
  }
  for (const x of [15, 176]) {
    for (let y = 15; y < 52; y += 7) diamond(s, x, y, 3, 3, BRASS[1]);
  }
  for (let y = 4; y < 62; y += 3) {
    line(s, 2 + y % 2, y, 9, y, '#e7c28d');
    line(s, 182, y, 189 - y % 2, y, '#e7c28d');
  }
  diamond(s, 96, 32, 31, 19, BRASS[2]);
  diamond(s, 96, 32, 28, 17, '#343451');
  diamond(s, 96, 32, 18, 12, '#a7515e');
  diamond(s, 96, 32, 9, 7, BRASS[1]);
  for (const x of [30, 51, 141, 162]) {
    for (const y of [21, 43]) {
      diamond(s, x, y, 6, 5, '#4a3a55');
      diamond(s, x, y, 3, 3, BRASS[1]);
    }
  }
  for (const x of [46, 146]) {
    line(s, x - 16, 32, x + 16, 32, BRASS[1]);
    diamond(s, x, 32, 8, 5, OXBLOOD[2]);
    px(s, x, 31, BRASS[2]);
  }
}

function gameTable(s, back = false) {
  tabletop(s, 15, 17, WOOD);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      const x = 16 - 2 * row + 4 * col;
      const y = 17 + 3 * row;
      polygon(s, [[x, y], [x + 4, y], [x + 2, y + 3], [x - 2, y + 3]],
        (row + col + Number(back)) % 2 ? '#4b9786' : '#f5dfae');
    }
  }
  for (const [x, y, palette] of (back
    ? [[21, 28, CARS[0]], [27, 22, BRASS], [37, 27, CARS[0]]]
    : [[17, 21, CARS[0]], [27, 26, BRASS], [33, 20, CARS[0]]])) {
    ellipse(s, x, y, 2, 1.5, palette[0]);
    rect(s, x - 1, y - 3, 2, 3, palette[2]);
  }
  if (back) {
    polygon(s, [[17, 20], [12, 20], [9, 26], [15, 25]], '#f5dfae');
    px(s, 13, 23, CARS[0][1]);
    line(s, 45, 22, 49, 17, '#f5dfae');
  } else {
    polygon(s, [[37, 23], [43, 22], [40, 28], [35, 28]], '#f5dfae');
    px(s, 39, 25, CARS[0][1]);
    line(s, 5, 30, 9, 25, '#f5dfae');
  }
}

function gameBox(s, x, y, w, h, palette) {
  rect(s, x, y, w, h, palette[0]);
  rect(s, x, y, w - 1, h - 1, palette[1]);
  line(s, x, y, x + w - 2, y, palette[2]);
  rect(s, x + 1, y + 2, Math.max(1, w - 4), 1, '#f2dca9');
  if (h > 6) diamond(s, x + Math.floor(w / 2), y + h - 4, 2, 2, palette[2]);
}

function gameShelf(s) {
  obliqueBox(s, 2, 3, 44, 67, 5, WOOD);
  for (let row = 0; row < 4; row++) {
    const y = 21 + 15 * row;
    rect(s, 5, y - 12, 33, 13, WOOD[0]);
    gameBox(s, 6, y - 3, 16, 4, CARS[row % 4]);
    gameBox(s, 7, y - 7, 15, 4, CARS[(row + 2) % 4]);
    gameBox(s, 9, y - 11, 12, 4, CARS[(row + 1) % 4]);
    gameBox(s, 23, y - 10, 6, 11, CARS[(row + 3) % 4]);
    gameBox(s, 30, y - 12, 7, 13, CARS[(row + 2) % 4]);
    rect(s, 4, y + 1, 35, 2, WOOD[2]);
  }
}

function beanbag(s) {
  polygon(s, [[2, 19], [5, 13], [9, 11], [11, 5], [17, 3], [23, 6],
    [25, 12], [29, 16], [30, 22], [25, 26], [8, 26], [3, 23]], CARS[2][0]);
  polygon(s, [[3, 19], [7, 15], [12, 13], [13, 6], [18, 5], [22, 8],
    [24, 14], [28, 17], [28, 21], [23, 23], [8, 24]], CARS[2][1]);
  polygon(s, [[6, 17], [13, 13], [14, 7], [18, 6], [20, 8], [18, 14], [11, 19]], CARS[2][2]);
  line(s, 16, 22, 26, 19, CARS[2][0]);
  dither(s, 7, 20, 8, 2, CARS[2][2]);
  px(s, 15, 7, GLINT);
}

function arcade(s) {
  polygon(s, [[6, 4], [23, 3], [28, 7], [27, 28], [30, 39], [29, 60],
    [24, 62], [4, 62], [4, 35], [7, 28], [4, 9]], '#332940');
  polygon(s, [[22, 5], [27, 7], [26, 29], [29, 40], [28, 59], [23, 61]], '#594158');
  rect(s, 6, 6, 17, 8, CARS[0][1]);
  rect(s, 7, 7, 15, 2, CARS[2][2]);
  rect(s, 8, 16, 14, 16, '#22273e');
  rect(s, 9, 17, 11, 12, '#3e8d87');
  line(s, 9, 17, 19, 17, CYAN);
  diamond(s, 15, 23, 4, 3, CYAN);
  px(s, 12, 19, GLINT);
  polygon(s, [[8, 32], [22, 32], [26, 39], [4, 39]], '#ac624d');
  rect(s, 9, 31, 1, 6, STEEL[2]);
  ellipse(s, 9, 31, 2, 2, CARS[0][2]);
  for (const x of [15, 19]) ellipse(s, x, 36, 1.5, 1, BRASS[2]);
  rect(s, 6, 41, 15, 17, '#494058');
  for (let i = 0; i < 3; i++) line(s, 23 + i, 51 + i * 2, 28, 43 + i * 3, CARS[i][2]);
  rect(s, 11, 45, 5, 3, STEEL[0]);
  px(s, 13, 45, BRASS[2]);
}

function gameWall(s) {
  rect(s, 0, 3, s.w, 55, WALNUT[0]);
  for (let row = 0; row < 3; row++) {
    const y = 18 + row * 18;
    gameBox(s, 3, y - 4, 12, 4, CARS[row]);
    gameBox(s, 4, y - 8, 12, 4, CARS[row + 1]);
    gameBox(s, 6, y - 12, 9, 4, CARS[(row + 2) % 4]);
    gameBox(s, 17, y - 13, 6, 13, CARS[(row + 3) % 4]);
    gameBox(s, 24, y - 10, 6, 10, CARS[row]);
    rect(s, 0, y, s.w, 5, WOOD[1]);
    rect(s, 0, y, s.w, 2, WOOD[2]);
    rect(s, 0, y + 4, s.w, 1, NAVY);
    line(s, 6, y + 2, 15, y + 2, '#bb8860');
  }
}

function monitor(s, x, y, w) {
  rect(s, x + 1, y + 1, w, 15, STEEL[0]);
  rect(s, x, y, w, 14, '#303a55');
  rect(s, x + 1, y + 1, w - 3, 11, '#235b67');
  line(s, x + 2, y + 2, x + w - 4, y + 2, CYAN);
  for (let i = 0; i < 3; i++) rect(s, x + 3, y + 5 + i * 2, w - 7 - i * 2, 1, CYAN);
  px(s, x + 2, y + 2, GLINT);
  rect(s, x + w / 2 - 1, y + 14, 3, 4, STEEL[0]);
  rect(s, x + w / 2 - 3, y + 17, 7, 1, STEEL[1]);
}

function deskMug(s, x, y, palette = CERAMIC) {
  ellipse(s, x + 3, y + 2, 2, 2, palette[0]);
  px(s, x + 4, y + 1, palette[2]);
  rect(s, x - 2, y, 5, 5, palette[1]);
  ellipse(s, x, y, 2.5, 1.5, palette[2]);
  rect(s, x - 1, y, 3, 1, COFFEE[0]);
  px(s, x - 2, y, GLINT);
}

function keyboard(s, x, y) {
  polygon(s, [[x + 2, y], [x + 15, y], [x + 13, y + 4], [x, y + 4]], STEEL[0]);
  dither(s, x + 3, y + 1, 10, 2, CERAMIC[2]);
}

function studyDesk(s) {
  tabletop(s, 18, 13, CERAMIC);
  monitor(s, 14, 7, 16);
  keyboard(s, 12, 26);
  deskMug(s, 33, 24, CARS[1]);
  line(s, 39, 21, 40, 11, STEEL[0]);
  ellipse(s, 39, 21, 3, 1, STEEL[0]);
  polygon(s, [[36, 9], [42, 8], [45, 12], [36, 13]], CERAMIC[0]);
  line(s, 36, 12, 43, 11, GLINT);
}

function studyPod(s) {
  tabletop(s, 23, 14, CERAMIC);
  polygon(s, [[6, 15], [9, 7], [17, 3], [45, 3], [53, 7], [52, 33], [8, 33]], STEEL[0]);
  polygon(s, [[8, 15], [12, 8], [19, 5], [45, 5], [50, 8], [49, 30], [10, 30]], '#a6b8c6');
  monitor(s, 20, 12, 18);
  obliqueBox(s, 8, 30, 43, 14, 6, CERAMIC);
  keyboard(s, 19, 33);
  for (const x of [3, 45]) {
    polygon(s, [[x, 19], [x + 3, 11], [x + 9, 7], [x + 10, 31],
      [x + 7, 44], [x, 47]], CERAMIC[0]);
    polygon(s, [[x + 1, 19], [x + 4, 12], [x + 8, 9], [x + 8, 31],
      [x + 5, 42], [x + 1, 44]], CERAMIC[2]);
    line(s, x + 2, 25, x + 2, 41, CERAMIC[1]);
  }
  line(s, 13, 42, 43, 42, '#448f92');
  line(s, 14, 43, 42, 43, CYAN);
}

function whiteboard(s) {
  for (const x of [7, 44]) {
    furnitureLeg(s, x - 2, 28, 5, 22, STEEL);
    ellipse(s, x, 48, 4, 2, STEEL[0]);
    wheel(s, x, 51);
  }
  obliqueBox(s, 3, 4, 46, 34, 4, STEEL);
  rect(s, 5, 9, 37, 24, CERAMIC[2]);
  rect(s, 5, 9, 37, 1, '#ffffff');
  const blue = CARS[3][1];
  const red = CARS[0][1];
  line(s, 9, 28, 9, 15, blue);
  line(s, 9, 28, 23, 28, blue);
  for (const [x, y, xx, yy] of [[10, 26, 14, 22], [14, 22, 17, 24], [17, 24, 22, 17]]) {
    line(s, x, y, xx, yy, red);
  }
  diamond(s, 32, 18, 5, 4, blue);
  for (const y of [24, 27, 29]) line(s, 27, y, 37 - y % 3, y, red);
  rect(s, 9, 35, 23, 2, STEEL[0]);
  rect(s, 17, 34, 5, 1, red);
}

function vending(s) {
  obliqueBox(s, 2, 3, 36, 67, 5, ['#283047', '#455571', '#7796a9']);
  rect(s, 4, 9, 23, 45, '#28384e');
  rect(s, 5, 10, 20, 2, CYAN);
  rect(s, 5, 12, 1, 40, CYAN);
  for (let row = 0; row < 4; row++) {
    const y = 20 + row * 9;
    for (let col = 0; col < 3; col++) {
      const x = 7 + col * 6;
      const h = 4 + (row + col) % 3;
      gameBox(s, x, y - h, 5, h, CARS[(row + col) % CARS.length]);
    }
    rect(s, 6, y, 19, 1, STEEL[1]);
  }
  line(s, 7, 21, 15, 12, '#a2e9df88');
  line(s, 7, 25, 19, 12, '#a2e9df66');
  rect(s, 28, 26, 4, 5, '#263044');
  line(s, 29, 27, 30, 27, CYAN);
  for (const y of [33, 35, 37]) px(s, 29, y, CERAMIC[2]);
  rect(s, 8, 59, 20, 7, '#24283d');
  rect(s, 10, 60, 16, 1, STEEL[0]);
  px(s, 6, 10, GLINT);
}

function coffeeTable(s) {
  tabletop(s, 8, 10, WOOD);
  smallBook(s, 11, 10, 14, CARS[1]);
  smallBook(s, 15, 7, 12, OXBLOOD);
  rect(s, 18, 8, 6, 1, BRASS[2]);
  deskMug(s, 33, 10);
}

function conveyor(s) {
  rect(s, 0, 7, s.w, 31, NAVY);
  rect(s, 0, 9, s.w, 14, '#3d4b5d');
  for (let x = 3; x < s.w - 3; x += 5) {
    line(s, x + 1, 11, x, 20, '#262f43');
    line(s, x + 2, 11, x + 1, 20, STEEL[0]);
  }
  rect(s, 0, 9, s.w, 2, STEEL[1]);
  rect(s, 0, 21, s.w, 3, STEEL[2]);
  rect(s, 0, 24, s.w, 3, '#295461');
  rect(s, 0, 24, s.w, 1, CYAN);
  rect(s, 0, 27, s.w, 8, STEEL[0]);
  rect(s, 0, 27, s.w, 2, STEEL[1]);
  dither(s, 4, 32, 24, 2, '#3d4b5d');
  rect(s, 0, 38, s.w, 1, SHADOW);
  rect(s, 0, 39, s.w, 1, '#14132228');
}

function crashMat(s) {
  const red = ['#733447', '#b1444d', '#d75c5a'];
  polygon(s, [[19, 3], [112, 3], [112, 19], [99, 56], [3, 56], [3, 46]], '#464052');
  polygon(s, [[20, 5], [110, 5], [99, 46], [5, 46]], red[2]);
  polygon(s, [[22, 7], [108, 7], [97, 44], [8, 44]], red[1]);
  line(s, 22, 7, 107, 7, '#f18a76');
  line(s, 22, 7, 8, 44, '#ee7665');
  for (const x of [49, 81]) {
    line(s, x, 7, x - 13, 44, red[0]);
    line(s, x + 1, 7, x - 12, 44, red[2]);
  }
  rect(s, 4, 49, 94, 5, red[0]);
  for (const x of [33, 65]) {
    rect(s, x, 44, 7, 9, '#514553');
    line(s, x + 1, 45, x + 5, 45, '#847181');
  }
  dither(s, 8, 51, 9, 2, red[1]);
}

function climbingHold(s, x, y, rx, ry, palette) {
  polygon(s, [[x - rx, y], [x - rx + 1, y - ry], [x + rx - 1, y - ry],
    [x + rx, y + 1], [x, y + ry + 1], [x - rx + 1, y + ry]], palette[0]);
  ellipse(s, x - 0.5, y - 0.5, rx - 0.5, ry - 0.25, palette[1]);
  line(s, x - rx + 1, y - 1, x, y - ry + 1, palette[2]);
  px(s, x + 1, y, '#514553');
}

function boulder(s) {
  const plywood = ['#92818a', '#bcaa9a', '#dfcdb6'];
  polygon(s, [[3, 60], [7, 31], [22, 8], [45, 3], [59, 16],
    [62, 54], [51, 67], [32, 70], [13, 68]], plywood[0]);
  polygon(s, [[3, 60], [7, 31], [22, 8], [35, 24], [32, 70], [13, 68]], plywood[1]);
  polygon(s, [[7, 31], [22, 8], [45, 3], [59, 16], [35, 24]], plywood[2]);
  polygon(s, [[35, 24], [59, 16], [55, 42], [32, 70]], '#aa9690');
  line(s, 8, 31, 34, 24, '#f4e1c7');
  line(s, 35, 25, 32, 68, '#7e6b76');
  line(s, 34, 45, 56, 38, '#887682');
  line(s, 6, 47, 33, 42, '#9a8586');
  const random = seeded(82);
  for (let i = 0; i < 130; i++) {
    const x = 4 + Math.floor(random() * 57);
    const y = 6 + Math.floor(random() * 62);
    if (opaque(s, x - 1, y) && opaque(s, x + 1, y) && opaque(s, x, y + 1) && opaque(s, x, y - 1)) {
      px(s, x, y, i % 3 === 0 ? '#f1e2cd' : '#c8b2a4');
    }
  }
  const holds = [[24, 14], [35, 11], [46, 12], [17, 25], [28, 24], [40, 21],
    [52, 22], [10, 37], [22, 34], [29, 42], [40, 32], [51, 33], [57, 42],
    [15, 46], [24, 50], [39, 44], [48, 47], [9, 55], [18, 60], [29, 60],
    [39, 55], [52, 56], [42, 63]];
  for (const [i, [x, y]] of holds.entries()) {
    dither(s, x - 2, y + 1, 4, 3, '#e4d4c5');
    climbingHold(s, x, y, 2 + i % 3, 2 + i % 2, HOLDS[i % HOLDS.length]);
  }
}

function holdBin(s) {
  const plastic = ['#293e53', '#426276', '#7492a0'];
  obliqueBox(s, 3, 10, 26, 20, 6, plastic);
  polygon(s, [[10, 12], [27, 12], [22, 16], [5, 16]], plastic[0]);
  for (const [i, [x, y]] of [[10, 13], [15, 9], [21, 11], [19, 15], [24, 8], [10, 7]].entries()) {
    climbingHold(s, x, y, 3, 2, HOLDS[i]);
  }
  rect(s, 3, 17, 21, 2, plastic[2]);
  for (let x = 6; x < 23; x += 4) rect(s, x, 21, 2, 5, plastic[0]);
  line(s, 25, 17, 27, 14, plastic[2]);
  px(s, 5, 17, GLINT);
}

function gymBench(s) {
  tabletop(s, 14, 12, WOOD);
  rect(s, 22, 8, 6, 12, CARS[3][0]);
  rect(s, 22, 8, 4, 11, CARS[3][1]);
  rect(s, 23, 5, 4, 3, CARS[3][2]);
  line(s, 23, 9, 23, 16, CARS[3][2]);
  ellipse(s, 52, 18, 7, 4, BRASS[0]);
  rect(s, 47, 12, 10, 6, BRASS[1]);
  ellipse(s, 52, 12, 5, 2, BRASS[2]);
  rect(s, 50, 12, 5, 1, WALNUT[0]);
  line(s, 56, 13, 61, 16, BRASS[2]);
}

function climbingShoe(s, x, y, palette) {
  polygon(s, [[x, y + 2], [x + 4, y + 1], [x + 6, y - 3], [x + 9, y - 3],
    [x + 10, y + 2], [x + 8, y + 4], [x, y + 4]], '#433846');
  polygon(s, [[x, y + 2], [x + 5, y], [x + 6, y - 3], [x + 8, y - 3],
    [x + 9, y + 2], [x, y + 3]], palette[1]);
  line(s, x + 4, y + 1, x + 7, y, palette[2]);
  px(s, x + 8, y - 2, '#efd6ae');
}

function shoeRack(s) {
  for (const x of [5, 36]) furnitureLeg(s, x, 25, 4, 13);
  for (const [row, y] of [24, 10].entries()) {
    obliqueBox(s, 3, y, 42, 10, 5, WOOD);
    for (let i = 0; i < 2; i++) {
      const x = 6 + i * 17;
      const palette = HOLDS[(row * 2 + i) % HOLDS.length];
      climbingShoe(s, x + 5, y, palette);
      climbingShoe(s, x, y + 2, palette);
    }
  }
}

function waterCooler(s) {
  obliqueBox(s, 3, 19, 18, 27, 3, CERAMIC);
  rect(s, 6, 26, 10, 11, STEEL[0]);
  rect(s, 7, 27, 8, 8, '#354b63');
  rect(s, 8, 27, 2, 3, CARS[3][2]);
  rect(s, 12, 27, 2, 3, CARS[0][2]);
  line(s, 6, 36, 15, 36, STEEL[2]);
  polygon(s, [[5, 5], [8, 2], [15, 2], [19, 6], [19, 16], [16, 19],
    [16, 22], [8, 22], [8, 19], [5, 16]], '#345b84');
  rect(s, 6, 6, 11, 10, '#518cba');
  rect(s, 7, 5, 2, 10, '#a8dbef');
  line(s, 7, 10, 16, 10, '#83c6db');
  rect(s, 9, 19, 6, 2, '#83c6db');
  px(s, 8, 5, GLINT);
}

function rugRound(s) {
  const rings = [[31, 20, '#3a2a3a'], [30, 19, '#a85450'], [26, 16, '#df8a6e'],
    [22, 13, '#f4cca2'], [18, 10, '#99504d'], [14, 8, '#df8a6e'],
    [10, 6, '#eeb48a'], [6, 3, '#a85450']];
  for (const [rx, ry, color] of rings) ellipse(s, 31.5, 19, rx, ry, color);
  rect(s, 30, 39, 4, 1, '#3a2a3a');
  for (const [rx, ry] of [[28, 18], [24, 14.5], [20, 11.5], [12, 7]]) {
    for (let a = 0; a < 360; a += 11) {
      const angle = a * Math.PI / 180;
      px(s, Math.round(31.5 + rx * Math.cos(angle)), Math.round(19 + ry * Math.sin(angle)), '#b96b5c');
    }
  }
}

function rugRunner(s) {
  rect(s, 7, 0, 82, 28, '#3a2a3a');
  rect(s, 9, 2, 78, 24, '#3c7974');
  rect(s, 11, 4, 74, 20, '#edcfa3');
  rect(s, 12, 5, 72, 18, '#345f61');
  for (const x of [20, 34, 48, 62, 76]) {
    diamond(s, x, 14, 7, 7, '#edcfa3');
    diamond(s, x, 14, 5, 5, '#63948a');
    diamond(s, x, 14, 2, 3, '#3c7974');
  }
  for (let y = 2; y < 27; y += 2) {
    line(s, 2 + y % 3, y, 8, y, '#edcfa3');
    line(s, 87, y, 93 - y % 3, y, '#edcfa3');
  }
}

function stairPost(s, x, y, h) {
  rect(s, x - 2, y + 3, 5, h - 3, WALNUT[0]);
  rect(s, x - 1, y + 3, 2, h - 3, WALNUT[2]);
  rect(s, x - 3, y + 5, 7, 2, WALNUT[1]);
  rect(s, x - 3, y + h - 3, 7, 3, WALNUT[1]);
  ellipse(s, x, y + 2, 3, 2, WALNUT[1]);
  px(s, x - 1, y + 1, BRASS[1]);
}

function stairsUp(s) {
  const rise = Math.floor((s.h - 34) / 7);
  const first = s.h - 2 - 7 * rise;
  const left = 6;
  const right = s.w - 7;
  const tread = Math.round(rise * 0.58);
  obliqueBox(s, left, first - 11, right - left + 1, 12, 3, WOOD);
  for (let i = 0; i < 7; i++) {
    const y = first + i * rise;
    const riser = mix(WALNUT[1], WALNUT[0], i / 7);
    rect(s, left, y, right - left + 1, rise, riser);
    polygon(s, [[left + 2, y], [right - 2, y], [right, y + tread],
      [left, y + tread]], '#b98154');
    line(s, left + 3, y + 2, right - 4, y + 2, '#a76c49');
    line(s, left, y + tread, right, y + tread, '#dfab73');
    rect(s, left, y + tread + 1, right - left + 1, 2, WALNUT[2]);
    dither(s, left + 2, y + rise - 2, right - left - 3, 2, WALNUT[0]);
  }
  for (const x of [left, right]) {
    const outside = x === left ? -1 : 1;
    const rail = x + outside * 2;
    for (let i = 0; i <= 7; i++) {
      const y = first + i * rise;
      stairPost(s, x, y - 29, 27);
    }
    rect(s, rail - 1, first - 27, 3, 7 * rise + 1, WALNUT[0]);
    line(s, rail - 1, first - 27, rail - 1, first - 27 + 7 * rise, WALNUT[2]);
    for (let i = 0; i <= 7; i++) {
      const y = first + i * rise;
      ellipse(s, x, y - 27, 3, 2, WALNUT[1]);
      px(s, x - 1, y - 28, BRASS[1]);
    }
  }
}

function stairRope(s) {
  for (const x of [5, 42]) {
    ellipse(s, x, 24, 4, 2, BRASS[0]);
    ellipse(s, x - 1, 23, 3, 1, BRASS[2]);
    rect(s, x - 1, 6, 3, 17, BRASS[1]);
    line(s, x - 1, 8, x - 1, 22, BRASS[2]);
    ellipse(s, x, 5, 3, 3, BRASS[1]);
    px(s, x - 1, 4, GLINT);
  }
  let previous = 8;
  for (let x = 6; x <= 41; x++) {
    const y = Math.round(8 + 8 * (1 - ((x - 23.5) / 18.5) ** 2));
    line(s, x - 1, previous + 1, x, y + 1, OXBLOOD[0]);
    px(s, x, y, OXBLOOD[2]);
    previous = y;
  }
  ellipse(s, 23, 18, 2, 2, BRASS[2]);
  rect(s, 21, 19, 6, 5, BRASS[0]);
  rect(s, 21, 19, 5, 4, BRASS[1]);
  px(s, 23, 21, WALNUT[0]);
}

function stairsDown(s) {
  polygon(s, [[3, 13], [14, 5], [60, 5], [62, 13], [51, 30], [3, 30]], WALNUT[0]);
  polygon(s, [[14, 7], [53, 7], [49, 26], [10, 26]], '#272233');
  for (let i = 0; i < 4; i++) {
    const x = 14 - i * 2;
    const y = 10 + i * 5;
    const color = mix(WALNUT[0], WALNUT[2], i / 3);
    polygon(s, [[x + 2, y], [x + 37, y], [x + 35, y + 4], [x, y + 4]], color);
    line(s, x, y + 4, x + 35, y + 4, i === 3 ? BRASS[2] : WALNUT[0]);
  }
  for (const x of [5, 49]) {
    stairPost(s, x + 7, 3, 12);
    stairPost(s, x, 15, 13);
    line(s, x, 17, x + 7, 5, WALNUT[0]);
    line(s, x - 1, 16, x + 6, 4, WALNUT[2]);
    line(s, x, 16, x + 7, 4, WALNUT[1]);
  }
  px(s, 16, 29, GLINT);
}

function climbWall(s) {
  rect(s, 0, 0, 32, 32, '#b9a99c');
  rect(s, 1, 1, 30, 30, '#ded1bd');
  rect(s, 1, 1, 30, 1, '#ede0cb');
  rect(s, 1, 2, 1, 29, '#e9dbc5');
  const random = seeded(114);
  for (let i = 0; i < 115; i++) {
    const x = 2 + Math.floor(random() * 28);
    const y = 2 + Math.floor(random() * 28);
    px(s, x, y, i % 2 ? '#d3c3b2' : '#eaddc7');
  }
  for (const y of [5, 13, 21, 29]) {
    for (const x of [5, 13, 21, 29]) {
      px(s, x, y, '#625761');
      px(s, x, y + 1, '#f0e2cb');
    }
  }
  climbingHold(s, 13, 5, 3, 2, CARS[0]);
  climbingHold(s, 21, 21, 3, 2, CARS[1]);
  climbingHold(s, 5, 29, 2, 1, CARS[2]);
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

const chars = buildCharacters('chars');

const iconNames = [
  'beans', 'grounds', 'portafilter', 'milk', 'steamedMilk', 'emptyCup', 'espresso', 'latte',
  'matcha', 'iced', 'espressoTin', 'mug', 'dirtyMug', 'dirtyDishes', 'chocolate', 'pastry',
  'syrup', 'cups', 'sponge', 'mop', 'americano', 'cappuccino', 'mocha', 'earlGrey', 'londonFog',
  'chaiLatte', 'icedCaramel',
  'matchaLatte', 'icedEspresso', 'icedLatte', 'icedAmericano', 'icedCappuccino',
  'icedMocha', 'icedMatcha', 'icedTea', 'icedChai', 'icedFog',
];
const iconDrawers = {
  beans, grounds, portafilter, milk, steamedMilk, emptyCup, espresso, latte, matcha, iced,
  espressoTin, mug: (s) => mug(s, CERAMIC), dirtyMug, dirtyDishes, chocolate, pastry, syrup,
  cups, sponge, mop, americano, cappuccino, mocha, earlGrey, londonFog, chaiLatte, icedCaramel,
  matchaLatte, icedEspresso, icedLatte, icedAmericano, icedCappuccino,
  icedMocha, icedMatcha, icedTea, icedChai, icedFog,
};
const icons = atlas('icons', 160, Math.ceil(iconNames.length / 5) * 32);
iconNames.forEach((name, i) => {
  place(icons, name, icon(iconDrawers[name]), (i % 5) * 32, Math.floor(i / 5) * 32);
});

function groundFlecks(s, seed, ramp, count) {
  const random = seeded(seed);
  for (let i = 0; i < count; i++) {
    const x = Math.floor(random() * 32);
    const y = Math.floor(random() * 32);
    wrapPx(s, x, y, ramp[0]);
    wrapPx(s, x + 1, y, ramp[0]);
    wrapPx(s, x, y - 1, ramp[1]);
    wrapPx(s, x - 1, y, ramp[1]);
  }
}

function campusGrass(s) {
  texture(s, 81, ['#547e53', '#6f9a5a', '#91ad69'], 0.17);
  groundFlecks(s, 82, ['#507f57', '#9eb875'], 12);
}

function forestFloor(s) {
  texture(s, 83, ['#39543c', '#4f7046', '#66864d'], 0.22);
  groundFlecks(s, 84, ['#39543c', '#78924e'], 10);
  const needles = [[2, 11], [11, 28], [14, 5], [27, 17], [30, 1], [31, 23]];
  for (const [x, y] of needles) {
    for (let i = 0; i < 4; i++) wrapPx(s, x + i, y + Math.floor(i / 2), '#8b7750');
  }
  line(s, 15, 22, 21, 18, '#534637');
  line(s, 17, 20, 21, 17, '#a0845b');
  line(s, 19, 19, 19, 16, '#8b7750');
}

function campusSlabs(s, seed, height, stagger, ramp) {
  const [shade, base, light] = ramp;
  const random = seeded(seed);
  rect(s, 0, 0, 32, 32, shade);
  for (let y = 0; y < 32; y += height) {
    for (let x = 0; x < 32; x += 16) {
      const start = x - (y / height % 2) * stagger;
      for (let dy = 1; dy < height; dy++) {
        for (let dx = 1; dx < 16; dx++) {
          const glint = random() < 0.04;
          wrapPx(s, start + dx, y + dy, dy === 1 || dx === 1 || glint ? light : base);
        }
      }
    }
  }
}

function dirtPath(s) {
  texture(s, 86, ['#795e43', '#96764e', '#b29366'], 0.17);
  groundFlecks(s, 87, ['#755e4e', '#b9a189'], 8);
  groundFlecks(s, 89, ['#5e7344', '#819353'], 4);
}

const BOARD_CONCRETE = ['#908c83', '#a9a49a', '#bcb6a9'];
const BOARD_CONCRETE_LIGHT = ['#a6a094', '#c4beb2', '#d8d2c5'];

function concreteBoards(s, ramp) {
  const [shade, , light] = ramp;
  const random = seeded(92);
  texture(s, 91, ramp, 0.075);
  for (let y = 0; y < 32; y += 8) {
    rect(s, 0, y, 32, 1, shade);
    rect(s, 0, y + 1, 32, 1, light);
    for (let i = 0; i < 4; i++) {
      const x = Math.floor(random() * 32);
      const grainY = y + 2 + Math.floor(random() * 6);
      for (let dx = 0; dx < 5; dx++) wrapPx(s, x + dx, grainY, i % 2 ? light : shade);
    }
    const tieX = y % 16 === 0 ? 8 : 24;
    rect(s, tieX, y + 4, 2, 2, shade);
    rect(s, tieX, y + 6, 2, 1, light);
  }
}

function mossCap(s) {
  texture(s, 93, BOARD_CONCRETE_LIGHT, 0.1);
  for (let x = 0; x < 32; x++) {
    const depth = 4 + Math.round(3 * Math.sin(x * Math.PI / 8) + Math.cos(x * Math.PI / 4));
    for (let y = -2; y < depth; y++) {
      wrapPx(s, x, y, y === depth - 1 ? '#506a42' : '#708953');
    }
    if (x % 3 === 0) wrapPx(s, x, depth - 2, '#9eaa66');
  }
  groundFlecks(s, 94, ['#708953', '#9eaa66'], 6);
}

function stairTread(s) {
  texture(s, 95, BOARD_CONCRETE, 0.09);
  for (let y = 0; y < 32; y += 8) {
    rect(s, 0, y, 32, 1, BOARD_CONCRETE[2]);
    rect(s, 0, y + 1, 32, 2, BOARD_CONCRETE[0]);
  }
}

function greenRoof(s) {
  texture(s, 96, ['#4b6845', '#66834c', '#899d59'], 0.23);
  groundFlecks(s, 97, ['#547447', '#9fae60'], 29);
  groundFlecks(s, 98, ['#ac7d47', '#d9b663'], 9);
}

function timberSoffit(s) {
  const ramp = ['#a17547', '#c4935a', '#dbac70'];
  texture(s, 99, ramp, 0.085);
  const random = seeded(100);
  for (let x = 0; x < 32; x += 8) {
    rect(s, x, 0, 1, 32, ramp[0]);
    rect(s, x + 1, 0, 1, 32, ramp[2]);
    for (let i = 0; i < 5; i++) {
      const grainX = x + 2 + Math.floor(random() * 6);
      const grainY = Math.floor(random() * 32);
      for (let dy = 0; dy < 7; dy++) wrapPx(s, grainX, grainY + dy, ramp[i % 2 ? 0 : 2]);
    }
  }
}

function glassDay(s) {
  const [shade, base, light] = ['#81aeb2', '#a5ced0', '#c7e3e1'];
  rect(s, 0, 0, 32, 32, base);
  for (let x = 0; x < 32; x++) {
    for (let dy = 0; dy < 5; dy++) wrapPx(s, x, 31 - x + dy, light);
    wrapPx(s, x, 23 - x, shade);
  }
}

function glassNight(s) {
  texture(s, 101, ['#cb985d', '#e5ad68', '#f5c782'], 0.055);
  for (const x of [8, 24]) {
    ellipse(s, x, 15, 6, 6, '#f5c782');
    rect(s, x, 3, 1, 8, '#c59661');
    polygon(s, [[x - 2, 10], [x + 2, 10], [x + 4, 14], [x - 4, 14]], '#c59661');
    rect(s, x - 4, 14, 9, 1, '#c59661');
    rect(s, x - 2, 15, 5, 1, '#ffdc9a');
  }
}

function roofMembrane(s) {
  const ramp = ['#353e3c', '#454f4a', '#59645a'];
  texture(s, 102, ramp, 0.13);
  rect(s, 7, 0, 1, 32, ramp[0]);
  rect(s, 8, 0, 1, 32, ramp[2]);
  rect(s, 0, 20, 32, 1, ramp[0]);
  ellipse(s, 23, 9, 3, 2, ramp[2]);
  rect(s, 22, 9, 3, 1, ramp[0]);
}

function skylight(s) {
  glassDay(s);
  for (let n = 0; n < 32; n += 16) {
    rect(s, n, 0, 1, 32, '#788b8c');
    rect(s, 0, n, 32, 1, '#788b8c');
  }
  for (let n = 0; n < 32; n += 16) {
    rect(s, n + 1, 1, 1, 15, '#aababc');
    rect(s, n + 1, 17, 1, 15, '#aababc');
    rect(s, 1, n + 1, 15, 1, '#aababc');
    rect(s, 17, n + 1, 15, 1, '#aababc');
  }
}

const tileNames = [
  'brick', 'brickDark', 'siding', 'roof', 'asphalt', 'laneLine', 'parkingBay', 'sidewalk',
  'curb', 'grass', 'dirt', 'dirtEdge', 'planks', 'checker', 'wallpaper', 'climbWall',
  'campusGrass', 'forestFloor', 'campusPaving', 'plazaPaving', 'dirtPath',
  'boardConcrete', 'boardConcreteLight', 'mossCap', 'stairTread', 'greenRoof',
  'timberSoffit', 'glassDay', 'glassNight', 'roofMembrane', 'skylight',
];
const tileDrawers = {
  brick, brickDark: (s) => brick(s, true), siding, roof, asphalt, laneLine, parkingBay,
  sidewalk, curb, grass, dirt, dirtEdge, planks, checker, wallpaper, climbWall,
  campusGrass, forestFloor,
  campusPaving: (s) => campusSlabs(s, 85, 8, 8, ['#a9a092', '#c9c2b4', '#ddd6c8']),
  plazaPaving: (s) => campusSlabs(s, 88, 16, 0, ['#827e75', '#a9a294', '#bbb4a6']),
  dirtPath,
  boardConcrete: (s) => concreteBoards(s, BOARD_CONCRETE),
  boardConcreteLight: (s) => concreteBoards(s, BOARD_CONCRETE_LIGHT),
  mossCap, stairTread, greenRoof, timberSoffit, glassDay, glassNight, roofMembrane, skylight,
};
const tiles = atlas('tiles', 160, 224);
Object.entries(tileDrawers).forEach(([name, draw], i) => {
  const tile = image(32, 32);
  draw(tile);
  place(tiles, name, tile, (i % 5) * 32, Math.floor(i / 5) * 32);
});

function stairwellUp(s) {
  rect(s, 0, 0, s.w, s.h, mix(PAPER[0], PAPER[1], 0.4));
  rect(s, 0, 67, s.w, 21, WALNUT[1]);
  rect(s, 0, 66, s.w, 2, WOOD[2]);
  ellipse(s, 35.5, 26, 34.5, 25, NAVY);
  rect(s, 1, 26, 70, 62, NAVY);
  ellipse(s, 35.5, 26, 33.5, 24, WALNUT[1]);
  rect(s, 2, 26, 68, 61, WALNUT[1]);
  ellipse(s, 35.5, 26, 31.5, 22, WALNUT[2]);
  rect(s, 4, 26, 64, 61, WALNUT[2]);
  ellipse(s, 35.5, 26, 29.5, 20, WALNUT[0]);
  rect(s, 6, 26, 60, 61, WALNUT[0]);
  ellipse(s, 35.5, 26, 27.5, 18, NAVY);
  rect(s, 8, 26, 56, 61, NAVY);
  polygon(s, [[8, 30], [25, 40], [24, 52], [8, 83]], '#211824');
  polygon(s, [[63, 30], [46, 40], [47, 52], [63, 83]], '#211824');

  const treads = [[47, 24], [51, 22], [56, 20], [62, 17], [69, 14], [76, 11], [82, 8]];
  for (const [i, [y, inset]] of treads.entries()) {
    const width = s.w - inset * 2;
    const endY = treads[i + 1]?.[0] ?? 87;
    const light = (i + 1) / treads.length;
    rect(s, inset, y, width, endY - y - 1, mix(NAVY, WALNUT[1], light));
    rect(s, inset + 1, y, width - 2, i < 4 ? 1 : 2, mix(NAVY, WOOD[2], light));
    line(s, inset + 3, y + 2, inset + 8, y + 2, mix(NAVY, WOOD[1], light));
  }

  for (const side of [1, -1]) {
    const edge = side === 1 ? 0 : s.w - 1;
    const nearX = edge + side * 9;
    const farX = edge + side * 24;
    for (const [x, y, h] of [[farX, 38, 9], [edge + side * 17, 50, 14], [nearX, 65, 17]]) {
      rect(s, x, y, 2, h, WALNUT[0]);
      px(s, x, y + h - 2, WOOD[1]);
    }
    line(s, farX, 37, nearX, 66, NAVY);
    line(s, farX, 36, nearX, 65, WALNUT[1]);
    line(s, farX, 35, nearX, 64, WALNUT[2]);
    px(s, nearX, 64, BRASS[1]);
  }
  rect(s, 1, 87, 70, 1, WOOD[2]);
}

// Side doorways fill the game's 36x74 door box; the opening is x 6..30, y 6..70 (a lock panel covers it there).
function doorFrame(s, frame, opening) {
  rect(s, 0, 0, s.w, s.h, NAVY);
  rect(s, 1, 1, s.w - 2, s.h - 2, frame[0]);
  rect(s, 2, 2, s.w - 4, s.h - 4, frame[1]);
  line(s, 2, 2, s.w - 3, 2, frame[2]);
  line(s, 2, 2, 2, s.h - 3, frame[2]);
  rect(s, 5, 5, 26, 66, NAVY);
  rect(s, 6, 6, 24, 64, opening[0]);
  rect(s, 6, 52, 24, 18, opening[1]); // the floor beyond, catching a little light
  line(s, 6, 52, 29, 52, opening[2]);
  rect(s, 3, 70, 30, 3, frame[0]); // threshold
  line(s, 3, 70, 32, 70, frame[2]);
}

function gymDoor(s) {
  const steel = ['#4a4f59', '#8a8f99', '#c3c8cf'];
  doorFrame(s, steel, ['#20242c', '#2c4d7d', '#3f6fb3']);
  for (const [x, y] of [[9, 14], [20, 11], [14, 24], [24, 30], [10, 38], [19, 44]]) px(s, x, y, '#4b5260'); // holds on the far wall
  for (const [i, [x, y]] of [[3, 12], [3, 30], [3, 50], [32, 20], [32, 40], [32, 60]].entries()) {
    climbingHold(s, x, y, 2, 2, HOLDS[i % HOLDS.length]);
  }
  rect(s, 11, 0, 14, 5, NAVY); // lintel plaque: a chalky peak
  rect(s, 12, 1, 12, 3, steel[0]);
  polygon(s, [[13, 4], [17, 1], [19, 3], [20, 2], [23, 4]], CERAMIC[2]);
}

function loungeDoor(s) {
  const night = ['#151a33', '#2a3160', '#3d4683'];
  doorFrame(s, night, ['#0c0e1e', '#1d2340', '#2c3560']);
  rect(s, 4, 4, 28, 1, CYAN); // neon strip round the opening
  rect(s, 4, 5, 1, 66, CYAN);
  rect(s, 31, 5, 1, 66, CYAN);
  ellipse(s, 21, 15, 4, 4, BRASS[2]); // a crescent moon through the doorway
  ellipse(s, 23, 13, 3.5, 3.5, '#0c0e1e');
  for (const [x, y] of [[10, 11], [14, 22], [26, 26], [9, 33]]) px(s, x, y, GLINT);
  for (const [x, y] of [[12, 44], [22, 40]]) px(s, x, y, '#55e0d088'); // study screens glowing in the dark
}

function hearthFire(s, frame) {
  const flames = [
    [[5, 18], [4, 13], [7, 8], [8, 12], [11, 8], [12, 3], [15, 7], [14, 12], [18, 9], [20, 14], [18, 19]],
    [[5, 18], [4, 14], [8, 10], [7, 5], [11, 8], [12, 13], [16, 10], [18, 5], [19, 11], [20, 16], [17, 19]],
    [[5, 18], [4, 11], [7, 14], [10, 9], [13, 10], [16, 6], [16, 3], [19, 8], [17, 13], [20, 12], [19, 18]],
    [[5, 18], [4, 15], [6, 10], [10, 7], [9, 3], [13, 6], [15, 11], [14, 14], [18, 12], [20, 8], [20, 15], [18, 19]],
  ];
  const tip = [[12, 8], [9, 10], [16, 8], [11, 8]][frame];
  const embers = [[[5, 5], [19, 6]], [[4, 8], [14, 4]], [[7, 7], [21, 7]], [[4, 6], [17, 4]]][frame];
  polygon(s, flames[frame], CARS[0][1]);
  polygon(s, [[6, 17], [7, 13], [9, 15], tip, [tip[0] + 1, 14], [17, 13], [18, 17], [16, 19], [8, 19]], CARS[2][1]);
  polygon(s, [[8, 18], [10, 14], [11, 16], [13, 12 + frame % 2], [16, 17], [15, 19], [9, 19]], BRASS[2]);
  for (const [x, y] of embers) px(s, x, y, CARS[2][1]);
  line(s, 5, 18, 18, 21, WALNUT[0]);
  line(s, 5, 17, 18, 20, WALNUT[1]);
  line(s, 5, 21, 18, 18, WALNUT[1]);
  line(s, 5, 20, 17, 17, WALNUT[2]);
  ellipse(s, 18, 19, 2, 1, WOOD[2]);
  px(s, 18, 19, WALNUT[1]);
  px(s, 10, 19, CARS[0][2]);
  px(s, 14, 18, CARS[2][1]);
}

const CAMPUS_Y = 1670;
const CONCRETE = ['#53616b', '#7e8b8c', '#aeb9b3'];
const FIR = ['#1c383b', '#305653', '#497368'];
const CHARCOAL = ['#303843', '#46535a', '#687880'];
const YELLOW = CARS[2];

function campusTrunk(s, top, width, [shade, base, light]) {
  const x = s.w / 2;
  const foot = s.h - 2;
  polygon(s, [[x - 2, top], [x + 3, top], [x + width - 2, foot - 4],
    [x + width, foot], [x - width, foot], [x - width + 2, foot - 4]], shade);
  line(s, x - width + 1, foot, x + width - 1, foot, shade);
  line(s, x - 2, top + 4, x - width + 3, foot - 1, base);
  line(s, x - 3, foot - 13, x - width + 2, foot - 3, light);
  line(s, x + 1, foot - 13, x + 2, foot - 2, base);
}

function fir(s) {
  campusTrunk(s, 102, 7, WOOD);
  for (const [top, width, height, base] of [
    [79, 30, 54, mix(FIR[0], FIR[1], 0.25)], [55, 26, 55, mix(FIR[0], FIR[1], 0.6)],
    [28, 20, 55, FIR[1]], [1, 13, 51, FIR[1]],
  ]) {
    const x = 32;
    const y = top + height;
    const left = x - width;
    const right = x + width - 1;
    polygon(s, [[x, top], [x + 5, y - 30], [right - 5, y - 12], [right - 6, y - 8],
      [right, y - 2], [right - 8, y - 4], [right - 7, y], [x + 6, y - 5],
      [x + 3, y], [x - 5, y - 3], [x - 11, y], [left + 6, y - 4], [left, y - 2],
      [left + 6, y - 11], [left + 4, y - 13], [x - 5, y - 31]], FIR[0]);
    polygon(s, [[x, top + 4], [x + 3, y - 27], [right - 4, y - 8], [x + 5, y - 12],
      [x, y - 6], [x - 8, y - 11], [left + 4, y - 8], [x - 4, y - 31]], base);
    line(s, x - 2, y - 24, left + 7, y - 12, FIR[2]);
    line(s, x - 3, y - 17, x - 9, y - 11, FIR[1]);
    dither(s, x - 5, y - 26, 5, 3, FIR[2]);
  }
}

function cedar(s) {
  campusTrunk(s, 83, 8, ['#503239', '#8a5142', WOOD[2]]);
  for (const [top, width, height] of [[53, 33, 54], [26, 27, 57], [1, 19, 52]]) {
    const x = 36;
    const y = top + height;
    polygon(s, [[x, top], [x + 8, y - 33], [x + width - 4, y - 16],
      [x + width, y - 7], [x + width - 5, y - 3], [x + 14, y - 8], [x + 7, y],
      [x, y - 5], [x - 11, y - 2], [x - 15, y - 6], [x - width + 5, y - 3],
      [x - width, y - 7], [x - width + 5, y - 17], [x - 9, y - 35]], LEAVES[0]);
    for (const [tip, drop] of [[-width + 4, 8], [-12, 10], [9, 7], [width - 5, 8]]) {
      const bend = Math.round(tip * 0.7);
      polygon(s, [[x, top + 6], [x + bend, y - 23], [x + tip, y - drop],
        [x + bend - 5, y - 13], [x - 4, y - 30]], MATCHA[0]);
      line(s, x - 2, y - 31, x + bend - 2, y - 22, MATCHA[1]);
      line(s, x + bend - 2, y - 22, x + tip, y - drop - 4, LEAVES[2]);
    }
    dither(s, x - 5, y - 32, 7, 4, MATCHA[1]);
  }
}

function maple(s) {
  campusTrunk(s, 48, 9, WOOD);
  line(s, 30, 77, 18, 49, WOOD[1]);
  line(s, 34, 73, 49, 47, WOOD[0]);
  dither(s, 27, 88, 5, 7, MATCHA[1]);
  for (const [x, y, rx, ry] of [[44, 38, 18, 23], [19, 36, 18, 23], [30, 23, 21, 22]]) {
    ellipse(s, x, y, rx, ry, LEAVES[0]);
    ellipse(s, x - 1, y - 3, rx - 1, ry - 4, LEAVES[1]);
    ellipse(s, x - 7, y - 8, 8, 8, LEAVES[2]);
    ellipse(s, x + 4, y - 10, 7, 6, LEAVES[2]);
    ellipse(s, x - 8, y + 7, 6, 5, LEAVES[1]);
    dither(s, x - 6, y - 2, 11, 4, MATCHA[1]);
    dither(s, x + 2, y + 9, 8, 3, LEAVES[0]);
  }
}

function fern(s, x = 14, y = 14) {
  for (const [tipX, tipY, bendX, bendY] of [
    [-12, -6, -9, -8], [12, -5, 9, -8], [-9, -11, -5, -10],
    [9, -11, 5, -10], [0, -13, 2, -9],
  ]) {
    polygon(s, [[x, y], [x + bendX - 2, y + bendY], [x + tipX, y + tipY],
      [x + bendX + 2, y + bendY - 1]], LEAVES[1]);
    line(s, x, y, x + bendX, y + bendY, LEAVES[2]);
    line(s, x + bendX, y + bendY, x + tipX, y + tipY, MATCHA[1]);
    px(s, x + bendX, y + bendY + 2, LEAVES[0]);
    px(s, x + bendX, y + bendY, MATCHA[2]);
  }
}

function campusBench(s, slope) {
  const left = 2;
  const right = 72;
  const y = s.h - 2;
  const seat = y - 17;
  polygon(s, [[left, seat], [right, seat - slope], [right, y - slope], [left, y]], CONCRETE[1]);
  polygon(s, [[right, seat - slope], [78, seat - slope - 7],
    [78, y - slope - 7], [right, y - slope]], CONCRETE[0]);
  line(s, left, y, right, y - slope, CONCRETE[0]);
  for (const offset of [4, 9, 14]) {
    line(s, left + 1, seat + offset, right - 1, seat + offset - slope, CONCRETE[0]);
    line(s, left + 1, seat + offset + 1, right - 1, seat + offset + 1 - slope,
      mix(CONCRETE[1], CONCRETE[2], 0.45));
  }
  for (const offset of [6, 4, 2]) {
    const front = seat - offset;
    polygon(s, [[left + offset - 2, front], [right + offset - 2, front - slope],
      [right + offset, front - slope - 2], [left + offset, front - 2]], WOOD[2]);
    line(s, left + offset - 2, front, right + offset - 2, front - slope, WOOD[0]);
    line(s, left + offset + 5, front - 1, left + offset + 22,
      front - 1 - Math.round(slope / 4), WOOD[1]);
  }
  line(s, left, seat - 1, right, seat - 1 - slope, WOOD[1]);
}

function campusPlanter(s) {
  rect(s, 3, 24, 107, 14, CONCRETE[1]);
  ellipse(s, 56, 37, 53, 14, CONCRETE[1]);
  ellipse(s, 56, 46, 38, 5, CONCRETE[0]);
  ellipse(s, 56, 24, 53, 14, CONCRETE[2]);
  ellipse(s, 56, 24, 49, 11, CONCRETE[0]);
  ellipse(s, 55, 25, 47, 9, LEAVES[0]);
  for (const x of [16, 31, 47, 63, 79, 94]) {
    ellipse(s, x, 27, 6, 3, MATCHA[0]);
    dither(s, x - 3, 26, 6, 2, LEAVES[1]);
  }
  for (const [x, y] of [[23, 25], [56, 28], [89, 25]]) fern(s, x, y);
  for (const [x, y, width] of [[12, 35, 13], [32, 41, 15], [52, 44, 17], [79, 40, 15]]) {
    dither(s, x, y, width, 2, CONCRETE[0]);
  }
}

function streetLamp(s, lit) {
  obliqueBox(s, 6, 78, 7, 7, 2, CHARCOAL);
  rect(s, 8, 16, 4, 64, CHARCOAL[0]);
  line(s, 8, 20, 8, 77, CHARCOAL[2]);
  obliqueBox(s, 3, 5, 12, 15, 2, CHARCOAL);
  rect(s, 5, 7, 9, 10, lit ? '#ffe2a0' : CERAMIC[1]);
  line(s, 5, 16, 13, 16, lit ? YELLOW[1] : STEEL[1]);
  line(s, 13, 7, 13, 15, lit ? YELLOW[2] : CERAMIC[0]);
  if (lit) px(s, 6, 8, GLINT);
  obliqueBox(s, 2, 3, 14, 4, 2, CHARCOAL);
}

function campusKiosk(s) {
  for (const x of [7, 34]) {
    obliqueBox(s, x, 16, 5, 55, 2, CHARCOAL);
    line(s, x + 1, 51, x + 1, 67, CHARCOAL[2]);
  }
  const green = ['#293c3a', '#42534c', '#657565'];
  obliqueBox(s, 4, 10, 37, 41, 3, green);
  rect(s, 8, 14, 29, 32, PAPER[0]);
  rect(s, 9, 15, 27, 30, PAPER[1]);
  dither(s, 10, 16, 24, 2, PAPER[2]);
  const random = seeded(36);
  for (let i = 0; i < 32; i++) {
    px(s, 10 + Math.floor(random() * 25), 19 + Math.floor(random() * 24),
      i % 3 === 0 ? PAPER[0] : mix(PAPER[1], PAPER[2], 0.4));
  }
  obliqueBox(s, 2, 6, 41, 5, 3, green);
}

function flyer(s, [shade, base, light], motif) {
  rect(s, 1, 1, 8, 12, base);
  line(s, 1, 1, 8, 1, light);
  line(s, 2, 10, 6, 10, light);
  line(s, 2, 12, 7, 12, shade);
  motif(s, shade, light);
}

function flyerTorn(s) {
  polygon(s, [[1, 1], [8, 1], [8, 8], [6, 10], [6, 11], [4, 11], [3, 13], [1, 13]], CERAMIC[2]);
  line(s, 2, 4, 6, 4, CERAMIC[0]);
  line(s, 2, 7, 5, 7, CERAMIC[1]);
  px(s, 6, 9, PAPER[2]);
}

function clocktower(s) {
  obliqueBox(s, 11, 7, 42, 176, 8, CONCRETE);
  for (let y = 12; y < 180; y += 8) {
    line(s, 12, y, 44, y, CONCRETE[0]);
    line(s, 45, y, 52, y - 7, CHARCOAL[2]);
    dither(s, 13 + y % 13, y + 1, 11, 1, CONCRETE[2]);
  }
  ellipse(s, 28, 26, 15, 15, NAVY);
  ellipse(s, 28, 26, 14, 14, CONCRETE[2]);
  for (let dy = -13; dy <= 13; dy++) {
    const halfWidth = Math.floor(Math.sqrt(13 ** 2 - dy ** 2));
    line(s, 28 - halfWidth, 26 + dy, 28 + halfWidth, 26 + dy, CERAMIC[2]);
  }
  rect(s, 19, 48, 18, 19, NAVY);
  for (const y of [50, 54, 58, 62]) {
    rect(s, 21, y, 14, 2, CHARCOAL[1]);
    line(s, 21, y, 34, y, CONCRETE[0]);
  }
  line(s, 12, 179, 42, 179, CONCRETE[2]);
}

function hangboard(s) {
  for (const x of [8, 68]) {
    obliqueBox(s, x, 9, 8, 82, 4, WOOD);
    line(s, x + 1, 14, x + 1, 84, WOOD[2]);
    line(s, x + 5, 47, x + 5, 80, WOOD[0]);
    dither(s, x + 2, 56, 3, 12, WOOD[2]);
    rect(s, x, 85, 5, 6, CONCRETE[0]);
  }
  rect(s, 13, 15, 63, 5, STEEL[0]);
  line(s, 13, 15, 75, 15, STEEL[2]);
  rect(s, 24, 19, 2, 12, CHARCOAL[0]);
  rect(s, 62, 19, 2, 12, CHARCOAL[0]);
  obliqueBox(s, 20, 30, 47, 17, 2, PAPER);
  for (const x of [26, 56]) {
    ellipse(s, x + 2, 34, 4, 2, PAPER[0]);
    line(s, x, 35, x + 4, 35, WOOD[0]);
    line(s, x, 36, x + 4, 36, PAPER[2]);
  }
  rect(s, 39, 34, 9, 3, WOOD[0]);
  for (const x of [25, 36, 47, 58]) {
    rect(s, x, 40, 6, 3, PAPER[0]);
    line(s, x, 43, x + 5, 43, PAPER[2]);
  }
}

function patioTable(s) {
  for (const [x, direction] of [[2, 1], [49, -1]]) {
    const inner = x + direction * 8;
    line(s, x, 13, x, 32, WOOD[0]);
    line(s, inner, 24, inner, 31, WOOD[0]);
    for (const y of [14, 17, 20]) line(s, x, y, x + direction * 4, y + 2, WOOD[2]);
    polygon(s, [[x, 23], [x + direction * 5, 22], [inner, 25],
      [x + direction * 3, 27]], WOOD[1]);
    line(s, x + direction * 3, 26, inner, 25, WOOD[2]);
  }
  ellipse(s, 26, 30, 7, 2, CHARCOAL[0]);
  rect(s, 24, 11, 4, 19, CHARCOAL[0]);
  line(s, 24, 15, 24, 29, CHARCOAL[2]);
  ellipse(s, 26, 11, 17, 7, WOOD[0]);
  ellipse(s, 26, 8, 17, 7, WOOD[2]);
  line(s, 13, 5, 39, 5, WOOD[1]);
  line(s, 10, 9, 42, 9, WOOD[1]);
  line(s, 15, 12, 36, 12, WOOD[1]);
  dither(s, 15, 6, 11, 1, PAPER[2]);
}

function campusTotem(s) {
  obliqueBox(s, 4, 5, 12, 54, 3, ['#253044', '#35445a', STEEL[0]]);
  obliqueBox(s, 4, 5, 12, 6, 3, YELLOW);
  line(s, 5, 15, 5, 54, STEEL[0]);
  line(s, 5, 55, 14, 55, CHARCOAL[0]);
}

function campusBollard(s) {
  obliqueBox(s, 2, 4, 5, 13, 2, CONCRETE);
  rect(s, 2, 7, 5, 3, YELLOW[2]);
  polygon(s, [[7, 7], [8, 6], [8, 8], [7, 9]], YELLOW[1]);
  px(s, 3, 12, CONCRETE[2]);
}

function bike(s, [shade, base, light]) {
  for (const x of [5, 20]) {
    ellipse(s, x, 12, 4, 4, CHARCOAL[0]);
    ellipse(s, x, 12, 3, 3, '#00000000');
  }
  line(s, 5, 12, 9, 6, light);
  line(s, 9, 6, 17, 6, light);
  line(s, 17, 6, 12, 12, base);
  line(s, 12, 12, 5, 12, shade);
  line(s, 12, 12, 9, 5, base);
  line(s, 20, 12, 16, 3, base);
  line(s, 16, 3, 19, 2, STEEL[2]);
  line(s, 7, 5, 11, 5, CHARCOAL[1]);
  px(s, 5, 12, STEEL[2]);
  px(s, 20, 12, STEEL[2]);
  px(s, 12, 12, STEEL[2]);
}

function strayMug(s) {
  ellipse(s, 8, 5, 2, 2, CERAMIC[0]);
  px(s, 9, 5, CERAMIC[2]);
  polygon(s, [[1, 3], [7, 3], [7, 7], [6, 8], [2, 8], [1, 7]], CERAMIC[1]);
  line(s, 2, 8, 6, 8, CERAMIC[0]);
  line(s, 2, 4, 2, 7, CERAMIC[2]);
  ellipse(s, 4, 3, 3, 2, CERAMIC[2]);
  line(s, 3, 3, 6, 3, COFFEE[1]);
}

function fountain(s, frame) {
  ellipse(s, 74, 77, 73, 44, NAVY);
  ellipse(s, 74, 77, 72, 43, BOARD_CONCRETE[0]);
  ellipse(s, 74, 76, 70, 42, BOARD_CONCRETE[1]);

  const random = seeded(131);
  for (let y = 75; y < 116; y += 8) {
    for (let x = 4; x < 145; x++) {
      // Keep the board seams inside the curved face.
      if (((x - 74) / 69) ** 2 + ((y - 74) / 42) ** 2 > 1) continue;
      px(s, x, y, BOARD_CONCRETE[0]);
      if (random() < 0.32) px(s, x, y + 1, BOARD_CONCRETE[2]);
      if ((x + 8 * (y % 3)) % 27 === 0) rect(s, x, y + 3, 2, 2, '#79796e');
    }
  }
  ellipse(s, 74, 68, 68, 33, BOARD_CONCRETE_LIGHT[0]);
  ellipse(s, 73, 67, 65, 31, BOARD_CONCRETE_LIGHT[2]);
  ellipse(s, 74, 67, 63, 27, BOARD_CONCRETE[0]);
  ellipse(s, 74, 68, 62, 24, '#37696b');
  ellipse(s, 74, 70, 59, 21, '#528b8c');
  for (let i = 0; i < 56; i++) {
    const x = 16 + Math.floor(random() * 116);
    const y = 50 + Math.floor(random() * 40);
    if (((x - 74) / 57) ** 2 + ((y - 70) / 19) ** 2 < 1) {
      rect(s, x, y, 2 + i % 3, 1, i % 2 ? '#679c97' : '#467a7b');
    }
  }

  for (const start of [12, 31]) {
    const rx = start + frame * 5;
    const ry = Math.round(rx / 3);
    // A parametric ellipse preserves the water and texture inside each ripple.
    for (let i = 0; i < rx * 8; i++) {
      const angle = i * Math.PI / (rx * 4);
      const x = Math.round(74 + rx * Math.cos(angle));
      const y = Math.round(70 + ry * Math.sin(angle));
      px(s, x, y, Math.sin(angle) > 0 ? '#a0c6b8' : '#689f9b');
    }
  }
  ellipse(s, 74, 70, 8, 3, '#75b0ae');
  const jetX = [74, 76, 75, 72][frame];
  const jetY = [12, 8, 11, 15][frame];
  polygon(s, [[71, 70], [72, 29], [jetX, jetY], [jetX + 2, 27], [77, 70]], '#75b0ae');
  line(s, 73, 67, jetX, jetY + 7, '#b9deda');
  for (let i = 0; i < 15; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const age = (i + frame * 3) % 15;
    const x = jetX + side * (3 + Math.floor(age * 1.55));
    const y = 4 + Math.floor(age * age / 4) + i % 3;
    rect(s, x, y, 1 + i % 2, age < 7 ? 2 : 1, i % 3 ? '#b9deda' : '#75b0ae');
  }
}

function hubFront(s, lit) {
  const random = seeded(132);
  rect(s, 0, 0, 192, 84, NAVY);
  rect(s, 1, 1, 190, 82, '#7d3f2c');
  for (let y = 1; y < 83; y++) {
    const course = y % 7;
    const offset = Math.floor(y / 7) % 2 * 8;
    for (let x = 1; x < 191; x++) {
      if (course === 0 || (x + offset) % 16 === 0) continue;
      const wear = random();
      px(s, x, y, course === 1 || wear < 0.045 ? '#b77354' : '#a65a3f');
    }
  }
  rect(s, 32, 18, 128, 11, NAVY);
  rect(s, 33, 19, 126, 1, '#55505a');
  rect(s, 33, 20, 126, 8, '#302c36');

  const [shade, glass, light] = lit
    ? ['#d39354', '#ffd08a', '#ffe3a9']
    : ['#759da7', '#a9ced1', '#d1e6e3'];
  rect(s, 70, 38, 52, 45, NAVY);
  rect(s, 72, 40, 48, 42, glass);
  for (let x = 73; x < 120; x++) {
    const y = 78 - Math.floor((x - 73) * 0.65);
    rect(s, x, y, 1, 3, light);
  }
  rect(s, 72, 80, 48, 2, shade);
  rect(s, 95, 40, 2, 42, NAVY);
  rect(s, 91, 62, 2, 6, NAVY);
  rect(s, 99, 62, 2, 6, NAVY);

  polygon(s, [[15, 32], [177, 32], [183, 43], [9, 43]], NAVY);
  for (let i = 0; i < 16; i++) {
    const x = 16 + i * 10;
    const edge = 10 + i * 10 + Math.floor(i * 12 / 16);
    const [shade, base, light] = i % 2
      ? ['#bfad91', '#eadaba', '#fff0ce']
      : ['#8f3d3a', '#bd5650', '#d16d60'];
    polygon(s, [[x, 33], [x + 10, 33], [edge + 10, 41], [edge, 41]], base);
    rect(s, x, 33, 10, 1, light);
    rect(s, edge, 41, 10, 3, shade);
  }
  rect(s, 9, 44, 174, 1, NAVY);
}

function accessSign(s) {
  rect(s, 0, 0, 12, 12, NAVY);
  rect(s, 1, 1, 10, 10, '#28669f');
  rect(s, 1, 1, 10, 1, '#4685bb');
  rect(s, 5, 2, 2, 2, GLINT);
  line(s, 5, 5, 6, 7, GLINT);
  line(s, 6, 5, 8, 5, GLINT);
  line(s, 6, 7, 8, 7, GLINT);
  line(s, 8, 7, 9, 9, GLINT);
  line(s, 4, 6, 3, 7, GLINT);
  line(s, 3, 7, 3, 8, GLINT);
  line(s, 3, 8, 4, 9, GLINT);
  line(s, 4, 9, 6, 9, GLINT);
  px(s, 7, 8, GLINT);
}

function sideView(s, depth, shear = 0.3) {
  // u runs across the end, v runs north and z is height above the floor.
  // A small rightward offset into the distance reveals the east-facing face.
  const width = s.w - 6 - Math.round(depth * shear);
  const point = ([u, v, z]) => [3 + u + Math.round(v * shear), s.h - 5 - Math.round(v * 0.8) - z];
  const face = (vertices, color) => polygon(s, vertices.map(point), color);
  const edge = (a, b, color) => line(s, ...point(a), ...point(b), color);
  const top = (l, r, n, f, z, color) => face([[l, n, z], [r, n, z], [r, f, z], [l, f, z]], color);
  const east = (u, n, f, b, t, color) => face([[u, n, b], [u, f, b], [u, f, t], [u, n, t]], color);
  const box = (l, r, n, f, b, t, [shade, base, light]) => {
    face([[l, n, b], [r, n, b], [r, n, t], [l, n, t]], base);
    east(r, n, f, b, t, shade);
    top(l, r, n, f, t, light);
    edge([l, n, t - 1], [r, n, t - 1], light);
  };
  return { width, point, face, edge, top, east, box };
}

function tableSide(s) {
  // The round pedestal and grain are the only cues to rotation.
  cafeTable(s);
  ellipse(s, 19, 9, 15, 6, WOOD[2]);
  line(s, 13, 6, 13, 11, WOOD[1]);
  line(s, 20, 5, 20, 13, WOOD[1]);
  line(s, 24, 6, 24, 13, WOOD[1]);
  line(s, 28, 7, 28, 11, WOOD[1]);
  line(s, 7, 8, 12, 5, PAPER[2]);
  px(s, 12, 5, GLINT);
}

function sideShelves(s, levels, books, depth = 25) {
  const view = sideView(s, depth);
  const { width, box, east, edge } = view;
  const top = levels.at(-1) + (books ? 19 : 14);
  box(0, width, 0, depth, 1, top, WOOD);
  east(width, 1, depth - 1, 3, top - 1, '#372532');
  for (const [row, z] of levels.entries()) {
    for (let v = depth - 3; v >= 5; v -= 4) {
      const palette = books ? BOOKS[(v + row) % BOOKS.length] : CARS[(v + row) % 4];
      if (books) {
        const h = 6 + (v + row * 3) % 5;
        east(width, v - 3, v, z + 2, z + h, palette[1]);
        edge([width, v - 3, z + h], [width, v, z + h], palette[2]);
      } else {
        const h = 7 + (v + row) % 4;
        east(width, v - 3, v, z + 2, z + h, palette[1]);
        edge([width, v - 3, z + h], [width, v, z + h], palette[2]);
        edge([width, v - 3, z + 4], [width, v - 1, z + 4], PAPER[2]);
      }
    }
    east(width, 0, depth, z, z + 2, WOOD[1]);
    edge([width, 0, z + 2], [width, depth, z + 2], WOOD[2]);
  }
  box(0, width, 0, depth, top, top + 2, WOOD);
  edge([2, 0, 5], [2, 0, top - 4], WOOD[2]);
  edge([width - 2, 0, 5], [width - 2, 0, top - 4], WOOD[0]);
}

function shelfSide(s) {
  sideShelves(s, [3, 21, 39], true);
}

function gameShelfSide(s) {
  sideShelves(s, [4, 19, 34, 49], false, 27);
}

function sideSeat(s, depth, palette, rolled, cushions) {
  const { width, point, box, edge, east, face } = sideView(s, depth);
  const arm = (v) => {
    const [x, y] = point([width / 2, v, 21]);
    if (rolled) {
      box(2, width - 1, v, v + 5, 5, 21, palette);
      ellipse(s, x, y, width / 2 - 1, 5, palette[0]);
      ellipse(s, x - 1, y, width / 2 - 2, 4, palette[1]);
      line(s, x - 4, y - 2, x + 3, y - 2, palette[2]);
      for (let i = -3; i <= 3; i += 2) px(s, x + i, y + 5, BRASS[2]);
    } else {
      box(1, width, v, v + 6, 6, 22, palette);
      edge([3, v, 21], [width - 3, v, 21], '#bd8ba7');
    }
  };
  if (rolled) {
    for (const v of [depth - 4, 1]) {
      for (const u of [2, width - 5]) box(u, u + 3, v, v + 2, 0, 6, WALNUT);
    }
  }
  box(1, width - 1, 1, depth, rolled ? 5 : 0, 13, palette);
  arm(depth - 6);
  face([[1, 1, 9], [1, depth, 9], [1, depth, 38], [3, depth - 2, 40],
    [3, 3, 40], [1, 1, 37]], palette[1]);
  box(1, 5, 1, depth, 11, 38, palette);
  east(5, 6, depth - 5, 15, 35, palette[1]);
  edge([5, 5, 36], [5, depth - 4, 36], palette[2]);
  const span = (depth - 11) / cushions;
  for (let i = cushions - 1; i >= 0; i--) {
    const v = 6 + Math.round(i * span);
    const far = 5 + Math.round((i + 1) * span);
    box(5, width - 2, v, far, 12, 17, palette);
    edge([7, v + 2, 17], [width - 4, v + 2, 17], palette[1]);
    edge([5, v, 18], [5, v, 34], palette[0]);
    for (const z of rolled ? [23, 29, 33] : [27]) {
      const [x, y] = point([5, (v + far) / 2, z]);
      px(s, x, y, palette[0]);
      px(s, x, y + 1, palette[2]);
    }
  }
  arm(0);
}

function sofaSide(s) {
  sideSeat(s, 35, VELVET, false, 2);
}

function armchairSide(s) {
  sideSeat(s, 16, OXBLOOD, true, 1);
  const { box } = sideView(s, 16);
  box(1, 6, 0, 3, 23, 36, OXBLOOD);
}

function chesterfieldSide(s) {
  sideSeat(s, 47, OXBLOOD, true, 3);
}

function sideTable(s, depth, height, palette) {
  const view = sideView(s, depth);
  const { width, box, edge } = view;
  for (const v of [depth - 4, 1]) {
    for (const u of [1, width - 4]) box(u, u + 2, v, v + 3, 0, height - 1, palette);
  }
  box(0, width, 0, depth, height - 6, height, palette);
  for (const u of [3, width - 4]) edge([u, 3, height], [u, depth - 3, height], palette[1]);
  return view;
}

function coffeeTableSide(s) {
  const { width, point } = sideTable(s, 24, 16, WOOD);
  smallBook(s, ...point([2, 14, 18]), 12, CARS[1]);
  smallBook(s, ...point([3, 15, 21]), 10, OXBLOOD);
  deskMug(s, ...point([width - 4, 5, 20]));
}

function readingDeskSide(s) {
  const { point, top, edge } = sideTable(s, 45, 27, WALNUT);
  smallBook(s, ...point([5, 38, 30]), 13, OXBLOOD);
  smallBook(s, ...point([5, 37, 33]), 11, LEAVES);
  top(7, 22, 8, 19, 28, BRASS[0]);
  top(8, 21, 9, 18, 28, '#f3dfb3');
  edge([14, 9, 28], [14, 18, 28], BRASS[1]);
  const [x, y] = point([7, 26, 28]);
  ellipse(s, x, y, 5, 2, BRASS[0]);
  rect(s, x - 1, y - 13, 2, 13, BRASS[1]);
  polygon(s, [[x - 6, y - 13], [x - 2, y - 18], [x + 5, y - 18],
    [x + 7, y - 12], [x + 3, y - 10], [x - 6, y - 10]], LEAVES[0]);
  line(s, x - 4, y - 13, x + 5, y - 13, LEAVES[2]);
}

function cardCatalogSide(s) {
  const depth = 22;
  const { width, box, east, edge } = sideView(s, depth);
  for (const v of [1, depth - 3]) {
    for (const u of [1, width - 5]) box(u, u + 3, v, v + 2, 0, 8, WALNUT);
  }
  box(0, width, 0, depth, 5, 39, WALNUT);
  for (let z = 8; z < 36; z += 6) {
    for (let v = 2; v <= 17; v += 5) {
      east(width, v, v + 4, z, z + 5, WALNUT[1]);
      edge([width, v, z + 5], [width, v + 4, z + 5], WALNUT[2]);
      edge([width, v + 1, z + 3], [width, v + 3, z + 3], BRASS[2]);
    }
  }
  edge([2, 0, 8], [2, 0, 36], WALNUT[2]);
  edge([2, 1, 39], [2, depth - 1, 39], BRASS[1]);
}

function bookCartSide(s) {
  const depth = 21;
  const { width, box, point, edge } = sideView(s, depth);
  for (const v of [depth - 2, 1]) {
    for (const u of [2, width - 3]) wheel(s, ...point([u, v, 1]));
  }
  box(0, width, 0, depth, 5, 8, WALNUT);
  smallBook(s, ...point([2, 3, 11]), 11, LEAVES);
  for (const v of [0, depth - 2]) {
    for (const u of [1, width - 3]) box(u, u + 2, v, v + 2, 6, 23, WALNUT);
  }
  box(0, width, 0, depth, 17, 20, WALNUT);
  for (let v = 17; v >= 3; v -= 3) {
    const u = 5 + v % 2 * 4;
    const h = 6 + v % 4;
    box(u, u + 6, v, v + 2, 20, 20 + h, BOOKS[v % BOOKS.length]);
  }
  edge([2, 0, 24], [width - 2, 0, 24], BRASS[1]);
}

function arcadeSide(s) {
  const { width, face, east, top, edge, point } = sideView(s, 16, 0.45);
  const profile = [[0, 0], [width - 1, 0], [width, 25], [width - 6, 31],
    [width - 8, 48], [width - 3, 54], [width - 5, 59], [3, 59], [0, 54]];
  face(profile.map(([u, z]) => [u, 16, z]), '#332940');
  east(width - 1, 0, 16, 0, 25, '#494058');
  face([[width - 8, 0, 31], [width - 8, 16, 31], [width - 9, 16, 49],
    [width - 9, 0, 49]], '#22273e');
  east(width - 8, 2, 14, 34, 46, '#3e8d87');
  edge([width - 8, 3, 45], [width - 8, 12, 45], CYAN);
  east(width - 4, 0, 16, 49, 56, CARS[0][1]);
  edge([width - 4, 1, 54], [width - 4, 15, 54], BRASS[2]);
  face([[width - 6, 0, 31], [width, 0, 25], [width, 16, 25], [width - 6, 16, 31]], '#ac624d');
  const [x, y] = point([width - 3, 9, 30]);
  rect(s, x, y - 4, 1, 5, STEEL[2]);
  ellipse(s, x, y - 4, 2, 2, CARS[0][2]);
  for (const v of [3, 6]) px(s, ...point([width - 2, v, 27]), BRASS[2]);
  face(profile.map(([u, z]) => [u, 0, z]), '#594158');
  top(3, width - 5, 0, 16, 59, '#756079');
  for (let i = 0; i < 3; i++) {
    edge([3 + i * 2, 0, 15], [width - 5, 0, 33 - i * 4], CARS[i][2]);
  }
  edge([2, 0, 4], [2, 0, 53], '#756079');
}

function sideMonitor(view, u, v, z, depth) {
  const { box, east, edge } = view;
  box(u - 2, u + 4, v + 2, v + depth - 2, z, z + 1, STEEL);
  box(u, u + 1, v + 4, v + depth - 4, z + 1, z + 5, STEEL);
  box(u - 2, u + 1, v, v + depth, z + 4, z + 18, STEEL);
  east(u + 1, v + 1, v + depth - 1, z + 6, z + 16, '#235b67');
  edge([u + 1, v + 2, z + 15], [u + 1, v + depth - 2, z + 15], CYAN);
  edge([u + 1, v + 3, z + 10], [u + 1, v + depth - 3, z + 10], CYAN);
}

function studyDeskSide(s) {
  const view = sideTable(s, 25, 26, CERAMIC);
  const { width, point, box, edge } = view;
  sideMonitor(view, 6, 6, 26, 13);
  box(width - 9, width - 4, 7, 20, 26, 27, STEEL);
  deskMug(s, ...point([width - 6, 4, 30]), CARS[1]);
  edge([5, 22, 26], [5, 22, 37], STEEL[0]);
  box(3, 11, 20, 24, 36, 39, CERAMIC);
}

function studyPodSide(s) {
  const view = sideTable(s, 31, 25, CERAMIC);
  const { width, box, face, edge } = view;
  box(1, 4, 0, 31, 25, 50, ['#526278', '#a6b8c6', CERAMIC[2]]);
  const partition = [[1, 25], [width, 25], [width, 33], [width - 5, 38], [5, 50], [1, 50]];
  face(partition.map(([u, z]) => [u, 31, z]), CERAMIC[1]);
  sideMonitor(view, 8, 8, 25, 16);
  box(width - 9, width - 4, 9, 22, 25, 26, STEEL);
  face(partition.map(([u, z]) => [u, 0, z]), CERAMIC[2]);
  edge([3, 0, 49], [width - 1, 0, 33], CERAMIC[1]);
  edge([4, 0, 28], [width - 2, 0, 28], '#448f92');
}

function whiteboardSide(s) {
  const depth = 28;
  const { width, box, east, edge, point } = sideView(s, depth, 0.4);
  const u = Math.floor(width / 2);
  for (const v of [depth - 2, 1]) {
    wheel(s, ...point([1, v, 0]));
    wheel(s, ...point([width - 1, v, 0]));
    box(0, width, v, v + 2, 2, 5, STEEL);
    box(u - 1, u + 1, v, v + 2, 4, 20, STEEL);
  }
  box(u - 2, u + 1, 0, depth, 17, 49, STEEL);
  east(u + 1, 2, depth - 2, 20, 46, CERAMIC[2]);
  edge([u + 1, 2, 46], [u + 1, depth - 2, 46], '#ffffff');
  edge([u + 1, 4, 24], [u + 1, 13, 24], CARS[3][1]);
  edge([u + 1, 4, 24], [u + 1, 4, 39], CARS[3][1]);
  edge([u + 1, 5, 27], [u + 1, 12, 37], CARS[0][1]);
  for (const z of [26, 29, 33]) edge([u + 1, 16, z], [u + 1, 24, z], CARS[0][1]);
  box(u, u + 3, 3, depth - 4, 17, 19, STEEL);
}

function vendingSide(s) {
  const depth = 21;
  const { width, box, east, edge, point } = sideView(s, depth, 0.45);
  box(0, width, 0, depth, 0, 65, ['#283047', '#455571', '#7796a9']);
  east(width, 2, 19, 16, 58, '#28384e');
  edge([width, 2, 57], [width, 18, 57], CYAN);
  edge([width, 2, 17], [width, 2, 57], CYAN);
  for (let row = 0; row < 4; row++) {
    const z = 20 + row * 9;
    for (let v = 5; v < 18; v += 4) {
      const palette = CARS[(row + v) % CARS.length];
      east(width, v, v + 2, z, z + 4, palette[1]);
      px(s, ...point([width, v, z + 4]), palette[2]);
    }
    edge([width, 4, z - 1], [width, 18, z - 1], STEEL[1]);
  }
  east(width, 5, 17, 5, 11, '#24283d');
  rect(s, 5, s.h - 34, width - 5, 11, '#35445e');
  for (let y = s.h - 32; y < s.h - 24; y += 2) rect(s, 6, y, width - 7, 1, STEEL[0]);
  edge([2, 0, 3], [2, 0, 62], '#7796a9');
}

function gameTableSide(s) {
  const { point, top } = sideTable(s, 28, 27, WOOD);
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 4; col++) {
      top(6 + col * 4, 9 + col * 4, 5 + row * 3, 8 + row * 3, 28,
        (row + col) % 2 ? '#4b9786' : '#f5dfae');
    }
  }
  for (const [u, v, palette] of [[8, 17, CARS[0]], [15, 11, BRASS], [20, 7, CARS[0]]]) {
    const [x, y] = point([u, v, 28]);
    ellipse(s, x, y, 2, 1.5, palette[0]);
    rect(s, x - 1, y - 3, 2, 3, palette[2]);
  }
  top(22, 27, 17, 23, 28, '#f5dfae');
  px(s, ...point([24, 20, 28]), CARS[0][1]);
}

function chessTableSide(s) {
  const { point, top } = sideTable(s, 28, 27, WALNUT);
  top(3, 29, 4, 24, 28, WALNUT[0]);
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      top(4 + 3 * col, 7 + 3 * col, 6 + 2 * row, 8 + 2 * row, 28,
        (row + col) % 2 ? WOOD[1] : '#f5dfae');
    }
  }
  for (const [u, v, dark, height] of [[7, 19, true, 5], [9, 13, true, 3], [14, 17, true, 4],
    [22, 14, false, 4], [25, 10, false, 5], [21, 7, false, 3]]) {
    const [x, y] = point([u, v, 28]);
    const palette = dark ? STEEL : CERAMIC;
    ellipse(s, x, y, 2, 1, dark ? NAVY : palette[0]);
    rect(s, x - 1, y - height, 2, height, palette[0]);
    line(s, x - 2, y - height, x + 1, y - height, dark ? palette[1] : GLINT);
  }
}

function cardTableSide(s) {
  const { top, edge, point } = sideTable(s, 28, 27, WOOD);
  top(3, 29, 3, 25, 28, LEAVES[0]);
  top(4, 28, 4, 24, 28, LEAVES[1]);
  edge([4, 4, 28], [4, 24, 28], LEAVES[2]);
  for (const [u, v, ink] of [[8, 7, OXBLOOD[1]], [12, 10, NAVY], [16, 14, OXBLOOD[1]]]) {
    top(u, u + 5, v, v + 7, 28, CERAMIC[0]);
    top(u, u + 4, v + 1, v + 7, 29, GLINT);
    diamond(s, ...point([u + 2, v + 3, 29]), 1, 1, ink);
  }
  top(20, 26, 17, 23, 29, CERAMIC[2]);
  edge([21, 19, 29], [25, 19, 29], OXBLOOD[1]);
  for (const [u, v] of [[22, 10], [25, 13]]) {
    const [x, y] = point([u, v, 28]);
    ellipse(s, x, y, 2, 1, BRASS[0]);
    line(s, x - 1, y - 1, x + 1, y - 1, BRASS[2]);
  }
}

function jengaTableSide(s) {
  const { box, edge } = sideTable(s, 28, 27, WOOD);
  for (let tier = 0; tier < 6; tier++) {
    const z = 27 + tier * 4;
    const palette = tier % 2 ? FOAM : PAPER;
    box(10, 19 + tier % 2, 10, 21, z, z + 4, palette);
    if (tier % 2) {
      for (const v of [13, 17]) edge([20, v, z], [20, v, z + 3], palette[1]);
    } else {
      for (const u of [13, 16]) edge([u, 10, z], [u, 10, z + 3], palette[0]);
    }
  }
  box(22, 30, 8, 11, 27, 30, FOAM);
  box(7, 10, 3, 11, 27, 30, PAPER);
}

function puzzleTableSide(s) {
  const { box, top, face, edge, point } = sideTable(s, 28, 27, WOOD);
  top(4, 24, 4, 23, 28, WALNUT[0]);
  top(5, 23, 5, 22, 28, CARS[1][0]);
  top(7, 22, 8, 21, 28, STEEL[1]);
  face([[7, 8, 28], [13, 9, 28], [15, 13, 28], [21, 12, 28], [19, 17, 28],
    [14, 16, 28], [12, 19, 28], [7, 17, 28]], LEAVES[1]);
  for (const [u, v] of [[9, 11], [16, 13], [17, 19]]) {
    edge([u, v, 28], [u + 1, v + 4, 28], STEEL[0]);
    px(s, ...point([u + 2, v + 1, 28]), STEEL[0]);
  }
  box(24, 30, 15, 23, 27, 31, CARS[1]);
  for (const [u, v, palette] of [[25, 7, LEAVES], [28, 11, STEEL], [12, 3, BRASS]]) {
    top(u, u + 2, v, v + 2, 28, palette[2]);
  }
}

function goTableSide(s) {
  const { box, edge, point } = sideTable(s, 28, 27, WOOD);
  box(5, 27, 6, 22, 27, 29, [WALNUT[0], PAPER[1], FOAM[2]]);
  for (let u = 7; u <= 25; u += 3) edge([u, 7, 29], [u, 21, 29], PAPER[0]);
  for (let v = 7; v <= 21; v += 2) edge([7, v, 29], [25, v, 29], PAPER[0]);
  for (const [u, v, dark] of [[10, 9, true], [13, 11, false], [16, 13, true], [19, 17, false],
    [25, 19, true], [19, 11, true], [10, 15, false]]) {
    const [x, y] = point([u, v, 29]);
    ellipse(s, x, y, 1.6, 1, dark ? NAVY : CERAMIC[0]);
    px(s, x - 1, y - 1, dark ? STEEL[0] : GLINT);
  }
  for (const [u, v, dark] of [[5, 25, false], [27, 3, true]]) {
    const [x, y] = point([u, v, 29]);
    ellipse(s, x, y + 1, 4, 3, WALNUT[0]);
    ellipse(s, x, y, 4, 2, BRASS[1]);
    px(s, x - 1, y, dark ? NAVY : GLINT);
    px(s, x + 1, y, dark ? STEEL[0] : CERAMIC[1]);
  }
}

function boulderSide(s) {
  const { width, face, edge, point } = sideView(s, 35);
  face([[0, 2, 1], [2, 0, 40], [10, 3, 57], [width - 8, 26, 58],
    [width - 4, 35, 48], [width, 26, 4], [width - 2, 5, 0]], '#92818a');
  face([[2, 0, 40], [10, 3, 57], [width - 8, 26, 58], [width - 12, 23, 44],
    [width - 7, 2, 33]], '#dfcdb6');
  face([[0, 2, 1], [2, 0, 40], [width - 7, 2, 33], [width - 2, 5, 0]], '#bcaa9a');
  face([[width - 7, 2, 33], [width - 12, 23, 44], [width - 8, 26, 58],
    [width - 4, 35, 48], [width, 26, 4], [width - 2, 5, 0]], '#aa9690');
  edge([width - 7, 2, 33], [width - 12, 23, 44], '#f4e1c7');
  edge([width - 7, 2, 33], [width - 2, 5, 0], '#7e6b76');
  edge([width - 4, 4, 15], [width - 2, 28, 20], '#887682');
  const random = seeded(82);
  for (let i = 0; i < 150; i++) {
    const x = Math.floor(random() * s.w);
    const y = Math.floor(random() * s.h);
    if (opaque(s, x - 1, y) && opaque(s, x + 1, y) && opaque(s, x, y - 1) && opaque(s, x, y + 1)) {
      px(s, x, y, i % 3 === 0 ? '#f1e2cd' : '#c8b2a4');
    }
  }
  for (const [i, [u, v, z]] of [[8, 6, 42], [13, 11, 48], [16, 23, 52], [20, 26, 44],
    [23, 30, 37], [19, 21, 36], [21, 13, 32], [18, 8, 25], [23, 24, 25],
    [24, 18, 17], [23, 9, 12], [24, 22, 10], [5, 1, 30], [10, 1, 21], [7, 1, 10],
    [15, 3, 7], [14, 1, 29]].entries()) {
    climbingHold(s, ...point([u, v, z]), 2 + i % 3, 2 + i % 2, HOLDS[i % HOLDS.length]);
  }
}

function holdBinSide(s) {
  const depth = 16;
  const { width, box, top, edge, point } = sideView(s, depth);
  const plastic = ['#293e53', '#426276', '#7492a0'];
  box(0, width, 0, depth, 0, 16, plastic);
  top(2, width - 2, 2, depth - 2, 16, plastic[0]);
  for (const [i, [u, v, z]] of [[5, 12, 17], [10, 13, 19], [7, 8, 19],
    [12, 7, 17], [4, 4, 17], [10, 4, 20]].entries()) {
    climbingHold(s, ...point([u, v, z]), 3, 2, HOLDS[i]);
  }
  for (let u = 3; u < width - 1; u += 4) edge([u, 0, 3], [u, 0, 11], plastic[0]);
  edge([0, 0, 15], [width, 0, 15], plastic[2]);
}

function gymBenchSide(s) {
  const { point, box, edge } = sideTable(s, 42, 16, WOOD);
  const [x, y] = point([8, 27, 16]);
  rect(s, x - 3, y - 12, 6, 12, CARS[3][0]);
  rect(s, x - 3, y - 12, 4, 11, CARS[3][1]);
  rect(s, x - 2, y - 15, 4, 3, CARS[3][2]);
  line(s, x - 2, y - 11, x - 2, y - 4, CARS[3][2]);
  box(6, 14, 7, 12, 16, 21, BRASS);
  edge([8, 8, 21], [12, 8, 21], WALNUT[0]);
  edge([12, 9, 20], [16, 6, 17], BRASS[2]);
}

function shoeRackSide(s) {
  const depth = 24;
  const { width, box, point } = sideView(s, depth);
  for (const v of [depth - 3, 1]) {
    for (const u of [0, width - 2]) box(u, u + 2, v, v + 2, 0, 23, WALNUT);
  }
  for (const [row, z] of [8, 23].entries()) {
    box(0, width, 0, depth, z - 3, z, WOOD);
    for (const v of [18, 15, 7, 4]) {
      climbingShoe(s, ...point([2, v, z + 4]), HOLDS[row * 2 + Number(v < 10)]);
    }
  }
}

function plantStandSide(s) {
  const depth = 22;
  const { width, box, point } = sideView(s, depth);
  for (const v of [depth - 3, 1]) {
    for (const u of [1, width - 3]) box(u, u + 2, v, v + 2, 0, 24, WALNUT);
  }
  for (const [z, palette, plants] of [[9, WALNUT, [[5, STEEL]]],
    [23, WOOD, [[16, PAPER], [6, CERAMIC]]]]) {
    box(0, width, 0, depth, z - 3, z, palette);
    for (const [v, potPalette] of plants) {
      const [x, y] = point([width / 2, v, z + 6]);
      pot(s, x, y, 10, 7, potPalette);
      for (const [dx, dy] of [[-5, -4], [0, -7], [5, -4]]) {
        line(s, x, y, x + dx, y + dy, LEAVES[0]);
        ellipse(s, x + dx, y + dy, 3, 2, LEAVES[1]);
        line(s, x + dx - 1, y + dy - 1, x + dx + 1, y + dy - 1, LEAVES[2]);
      }
    }
  }
  for (const [v, z] of [[13, 28], [12, 24], [11, 20], [9, 16], [8, 12]]) {
    const [x, y] = point([width, v, z]);
    ellipse(s, x, y, 2, 2, LEAVES[0]);
    px(s, x - 1, y - 1, LEAVES[2]);
  }
}

function planterBoxSide(s) {
  const depth = 36;
  const { width, box, top, edge, point } = sideView(s, depth);
  box(0, width, 0, depth, 0, 13, WOOD);
  top(2, width - 2, 2, depth - 2, 13, COFFEE[0]);
  for (const z of [3, 7, 11]) {
    edge([0, 0, z], [width, 0, z], z === 11 ? PAPER[2] : WOOD[0]);
    edge([width, 0, z], [width, depth, z], WOOD[0]);
  }
  for (const u of [2, width - 3]) {
    edge([u, 0, 2], [u, 0, 9], WALNUT[0]);
    px(s, ...point([u, 0, 8]), BRASS[2]);
  }
  const colors = [LEATHER, BRASS, CERAMIC, OXBLOOD];
  for (let i = 7; i >= 0; i--) {
    const [x, y] = point([5 + i % 2 * 4, 3 + i * 4, 13]);
    const palette = colors[i % colors.length];
    const h = 7 + i % 3 * 2;
    line(s, x, y, x + 1, y - h, LEAVES[0]);
    ellipse(s, x - 3, y - 4, 3, 2, LEAVES[1]);
    ellipse(s, x + 3, y - 5, 3, 2, LEAVES[2]);
    ellipse(s, x + 1, y - h, 3, 3, palette[0]);
    ellipse(s, x, y - h - 1, 2, 2, palette[1]);
    px(s, x, y - h - 2, palette[2]);
  }
}

function fireplaceSide(s) {
  const depth = 34;
  const { width, box, edge, point, face } = sideView(s, depth, 0.38);
  const stone = ['#57434a', '#86675e', '#bc9980'];
  const front = width - 2;
  box(2, front, 1, depth - 1, 4, 48, stone);
  for (let z = 8; z <= 44; z += 6) {
    edge([2, 1, z], [front, 1, z], stone[0]);
    edge([front, 1, z], [front, depth - 1, z], stone[0]);
    const u = z % 4 === 0 ? 5 : 8;
    edge([u, 1, z], [u, 1, z + 5], stone[0]);
    edge([u + 1, 1, z + 1], [front - 2, 1, z + 1], stone[2]);
  }
  const arch = [[8, 5], [8, 25], [11, 33], [17, 37], [24, 33], [27, 25], [27, 5]];
  face(arch.map(([v, z]) => [front, v, z]), stone[2]);
  face([[10, 5], [10, 24], [13, 31], [17, 34], [22, 31], [25, 24], [25, 5]]
    .map(([v, z]) => [front, v, z]), NAVY);
  const [x, y] = point([front, 17, 10]);
  polygon(s, [[x - 2, y], [x - 3, y - 7], [x, y - 5], [x + 1, y - 13],
    [x + 3, y - 6], [x + 3, y - 2], [x + 1, y]], CARS[0][1]);
  line(s, x, y - 1, x + 1, y - 6, CARS[2][2]);
  box(0, front, 0, depth, 0, 5, stone);
  box(front - 1, width, 0, depth, 0, 4, [stone[0], stone[1], '#a48170']);
  box(0, width, 0, depth, 46, 52, WALNUT);
  edge([2, 0, 49], [width - 2, 0, 49], WOOD[2]);
  for (const [v, h] of [[5, 4], [9, 3], [29, 5]]) {
    box(5, 7, v, v + 2, 52, 52 + h, CERAMIC);
    px(s, ...point([6, v, 53 + h]), BRASS[2]);
  }
}

function pianoSide(s) {
  const depth = 31;
  const { width, box, edge, top } = sideView(s, depth);
  const body = width - 8;
  for (const v of [depth - 4, 1]) box(width - 5, width - 2, v, v + 3, 0, 23, WALNUT);
  box(1, body, 1, depth - 1, 0, 51, WALNUT);
  box(0, body + 1, 0, depth, 49, 54, WALNUT);
  edge([1, 0, 52], [body, 0, 52], PAPER[2]);
  box(4, width, 0, depth, 20, 27, WALNUT);
  top(body, width - 1, 2, depth - 2, 27, CERAMIC[2]);
  for (let v = 3; v < depth - 2; v += 2) {
    edge([body, v, 27], [width - 1, v, 27], CERAMIC[0]);
    if ([0, 1, 3, 4, 5].includes(((v - 3) / 2) % 7)) {
      edge([body, v, 28], [width - 4, v, 28], NAVY);
    }
  }
  box(body - 2, body + 1, 9, 22, 33, 35, WALNUT);
  box(body - 2, body, 10, 21, 35, 43, CERAMIC);
  for (const z of [37, 39, 41]) edge([body, 12, z], [body, 19, z], STEEL[0]);
  for (const v of [13, 16, 19]) edge([body, v, 2], [body + 4, v, 2], BRASS[1]);
}

function catBedSide(s) {
  ellipse(s, 14, 22, 11, 10, VELVET[0]);
  ellipse(s, 14, 21, 10, 10, VELVET[1]);
  ellipse(s, 13, 19, 9, 9, VELVET[2]);
  ellipse(s, 14, 19, 8, 7, VELVET[0]);
  ellipse(s, 14, 20, 7, 6, CERAMIC[0]);
  ellipse(s, 13, 19, 6, 5, CERAMIC[2]);
  ellipse(s, 12, 17, 5, 6, CARS[2][0]);
  ellipse(s, 12, 16, 4, 5, CARS[2][1]);
  line(s, 9, 16, 10, 13, CARS[2][2]);
  polygon(s, [[12, 18], [13, 15], [16, 17], [19, 16], [20, 20],
    [22, 22], [20, 24], [15, 23], [12, 21]], CARS[2][0]);
  polygon(s, [[13, 18], [14, 17], [16, 18], [18, 17], [19, 20],
    [21, 22], [19, 23], [15, 22], [13, 21]], CARS[2][1]);
  px(s, 14, 17, LEATHER[2]);
  line(s, 17, 20, 18, 21, COFFEE[0]);
  px(s, 21, 22, CERAMIC[2]);
  line(s, 10, 19, 11, 22, CARS[2][0]);
  line(s, 11, 22, 15, 24, CARS[2][0]);
  line(s, 10, 21, 14, 23, CARS[2][2]);
  for (const [x, y] of [[6, 21], [7, 26], [11, 29], [16, 29], [21, 26]]) px(s, x, y, VELVET[2]);
}

function cabinetBack(s, x, y, w, h, palette, planks) {
  obliqueBox(s, x, y, w, h, 5, palette);
  rect(s, x + 2, y + 8, w - 10, h - 12, palette[0]);
  rect(s, x + 3, y + 9, w - 12, h - 14, palette[1]);
  line(s, x + 2, y + 6, x + w - 7, y + 6, palette[2]);
  for (let i = 1; i < planks; i++) {
    const seam = x + 3 + Math.floor((w - 12) * i / planks);
    line(s, seam, y + 9, seam, y + h - 6, palette[0]);
    line(s, seam + 2, y + 13 + i % 3, seam + 2, y + 24 + i % 5, palette[2]);
  }
  for (const screwX of [x + 4, x + w - 10]) {
    for (const screwY of [y + 10, y + h - 7]) px(s, screwX, screwY, palette[2]);
  }
}

function seatBack(s, palette, rolled) {
  const w = s.w;
  const bottom = s.h - 2;
  const narrow = w === 32;
  const top = rolled ? 4 : 7;
  const inset = narrow ? 6 : 7;
  const arm = narrow ? 4 : 7;
  for (const x of [inset, w - inset - 5]) furnitureLeg(s, x, bottom - 8, 5, 8);
  if (rolled) {
    for (const x of [arm + 3, w - arm - 4]) {
      const y = Math.floor(s.h * 0.48);
      ellipse(s, x, y, arm, 9, palette[0]);
      ellipse(s, x - 1, y - 2, arm - 1, 6, palette[1]);
      line(s, x - 2, y - 5, x, y - 7, palette[2]);
    }
  } else {
    for (const x of [3, w - 18]) {
      obliqueBox(s, x, 22, 15, 21, 5, palette);
      line(s, x + 4, 25, x + 9, 25, '#bd8ba7');
    }
  }
  polygon(s, [[inset - 1, bottom - 5], [inset, top + 7], [inset + 4, top + 2],
    [inset + 8, top], [w - inset - 8, top], [w - inset - 3, top + 2],
    [w - inset - 1, top + 7], [w - inset, bottom - 5],
    [w - inset - 4, bottom - 3], [inset + 3, bottom - 3]], palette[0]);
  polygon(s, [[inset + 1, bottom - 8], [inset + 2, top + 9], [inset + 6, top + 5],
    [w - inset - 6, top + 5], [w - inset - 3, top + 8],
    [w - inset - 2, bottom - 8], [w - inset - 6, bottom - 5],
    [inset + 4, bottom - 5]], palette[1]);
  polygon(s, [[inset + 3, top + 4], [inset + 8, top + 1], [w - inset - 9, top + 1],
    [w - inset - 5, top + 4], [w - inset - 8, top + 6], [inset + 4, top + 6]], palette[2]);
  line(s, inset + 3, top + 10, w - inset - 4, top + 10, palette[0]);
  line(s, inset + 4, bottom - 8, w - inset - 5, bottom - 8, palette[0]);
  dither(s, inset + 5, bottom - 7, w - 2 * inset - 10, 2, palette[2]);
  if (rolled) {
    for (let x = inset + 5; x < w - inset - 4; x += 3) px(s, x, bottom - 6, BRASS[1]);
  }
}

function readingDeskBack(s) {
  tabletop(s, 17, 15, WALNUT);
  polygon(s, [[55, 20], [64, 21], [73, 19], [69, 25], [61, 26], [60, 25], [51, 26]], BRASS[0]);
  polygon(s, [[56, 20], [64, 21], [72, 19], [68, 24], [61, 25], [60, 24], [52, 25]], '#f3dfb3');
  line(s, 64, 21, 60, 24, BRASS[1]);
  line(s, 58, 22, 61, 22, BRASS[1]);
  line(s, 65, 23, 68, 22, BRASS[1]);
  smallBook(s, 10, 26, 16, OXBLOOD);
  smallBook(s, 12, 23, 13, LEAVES);
  ellipse(s, 41, 26, 7, 2, BRASS[0]);
  ellipse(s, 40, 25, 5, 1, BRASS[2]);
  rect(s, 40, 12, 2, 13, BRASS[1]);
  polygon(s, [[31, 13], [34, 7], [49, 7], [52, 13], [49, 16], [31, 16]], LEAVES[0]);
  polygon(s, [[32, 13], [35, 8], [48, 8], [50, 13]], LEAVES[1]);
  line(s, 35, 8, 48, 8, LEAVES[2]);
  line(s, 32, 14, 49, 14, MATCHA[1]);
}

function coffeeTableBack(s) {
  tabletop(s, 8, 10, WOOD);
  smallBook(s, 24, 10, 14, CARS[1]);
  smallBook(s, 26, 7, 12, OXBLOOD);
  line(s, 30, 8, 35, 8, BRASS[2]);
  deskMug(s, 13, 12);
}

function cardCatalogBack(s) {
  for (const x of [5, 30]) furnitureLeg(s, x, 38, 5, 8);
  cabinetBack(s, 2, 3, 36, 39, WALNUT, 3);
  line(s, 7, 4, 24, 4, BRASS[1]);
}

function bookCartBack(s) {
  wheel(s, 8, 31);
  wheel(s, 30, 31);
  obliqueBox(s, 3, 23, 34, 8, 4, WALNUT);
  for (const x of [4, 31]) furnitureLeg(s, x, 8, 4, 22);
  rect(s, 4, 4, 7, 3, BRASS[1]);
  for (let i = 0; i < 6; i++) {
    const x = 7 + i * 4;
    const y = 11 - (5 - i) % 3 * 2;
    rect(s, x, y, 4, 18 - y, BOOKS[(5 - i) % 5][0]);
    rect(s, x + 1, y + 1, 2, 17 - y, CERAMIC[1]);
  }
  obliqueBox(s, 3, 15, 34, 9, 3, WALNUT);
  smallBook(s, 13, 23, 10, LEAVES);
  smallBook(s, 19, 24, 13, OXBLOOD);
  line(s, 5, 20, 28, 20, WALNUT[2]);
}

function grille(s, x, y, w, slots, palette) {
  rect(s, x, y, w, slots * 2 + 2, palette[0]);
  for (let slot = 0; slot < slots; slot++) {
    line(s, x + 2, y + 2 + slot * 2, x + w - 3, y + 2 + slot * 2, palette[1]);
  }
}

function arcadeBack(s) {
  const cabinet = ['#332940', '#594158', '#78586a'];
  polygon(s, [[4, 8], [8, 3], [24, 4], [28, 9], [27, 29], [30, 39],
    [29, 60], [24, 62], [4, 62]], cabinet[0]);
  polygon(s, [[6, 10], [23, 10], [24, 59], [6, 59]], cabinet[1]);
  polygon(s, [[5, 8], [9, 4], [24, 5], [26, 9], [6, 11]], cabinet[2]);
  grille(s, 8, 14, 14, 5, cabinet);
  rect(s, 8, 33, 14, 23, cabinet[0]);
  rect(s, 9, 34, 12, 21, cabinet[1]);
  for (const x of [10, 19]) {
    px(s, x, 35, STEEL[1]);
    px(s, x, 53, STEEL[1]);
  }
  rect(s, 13, 45, 4, 3, STEEL[0]);
  line(s, 15, 48, 14, 56, cabinet[0]);
}

function studyDeskBack(s) {
  tabletop(s, 18, 13, CERAMIC);
  keyboard(s, 26, 19);
  deskMug(s, 14, 22, CARS[1]);
  line(s, 8, 26, 9, 16, STEEL[0]);
  ellipse(s, 9, 26, 3, 1, STEEL[0]);
  polygon(s, [[5, 15], [6, 12], [12, 13], [14, 16]], CERAMIC[0]);
  line(s, 6, 13, 11, 14, CERAMIC[2]);
  rect(s, 23, 22, 3, 7, STEEL[0]);
  rect(s, 21, 28, 7, 1, STEEL[1]);
  obliqueBox(s, 16, 11, 17, 15, 2, STEEL);
  grille(s, 19, 15, 10, 2, STEEL);
  rect(s, 23, 21, 3, 3, STEEL[0]);
  line(s, 26, 24, 27, 27, NAVY);
}

function studyPodBack(s) {
  tabletop(s, 23, 14, CERAMIC);
  for (const x of [3, 45]) {
    polygon(s, [[x, 19], [x + 3, 11], [x + 10, 7], [x + 10, 36],
      [x + 7, 44], [x, 47]], CERAMIC[0]);
    line(s, x + 1, 19, x + 6, 12, CERAMIC[2]);
  }
  polygon(s, [[5, 15], [8, 7], [16, 3], [45, 3], [53, 7],
    [54, 38], [49, 43], [10, 43], [5, 39]], STEEL[0]);
  polygon(s, [[7, 15], [11, 8], [18, 5], [45, 5], [51, 9],
    [52, 37], [48, 41], [11, 41], [7, 38]], '#a6b8c6');
  line(s, 12, 10, 48, 10, CERAMIC[2]);
  rect(s, 13, 15, 34, 21, STEEL[1]);
  grille(s, 22, 19, 17, 4, STEEL);
  line(s, 14, 35, 45, 35, STEEL[0]);
  for (const x of [14, 45]) px(s, x, 16, CERAMIC[2]);
}

function whiteboardBack(s) {
  for (const x of [7, 44]) {
    furnitureLeg(s, x - 2, 28, 5, 22, STEEL);
    ellipse(s, x, 48, 4, 2, STEEL[0]);
    wheel(s, x, 51);
  }
  obliqueBox(s, 3, 4, 46, 34, 4, STEEL);
  rect(s, 5, 10, 37, 23, '#a6b8c6');
  line(s, 6, 10, 40, 10, CERAMIC[2]);
  rect(s, 8, 13, 2, 19, STEEL[1]);
  rect(s, 37, 13, 2, 19, STEEL[1]);
  rect(s, 8, 25, 31, 3, STEEL[1]);
  for (const x of [9, 37]) {
    px(s, x, 14, STEEL[0]);
    px(s, x, 26, STEEL[0]);
  }
}

function vendingBack(s) {
  const steel = ['#283047', '#455571', '#7796a9'];
  cabinetBack(s, 2, 3, 36, 67, steel, 1);
  grille(s, 8, 14, 19, 5, steel);
  grille(s, 7, 48, 21, 7, steel);
  rect(s, 10, 30, 8, 6, STEEL[1]);
  line(s, 11, 32, 16, 32, steel[1]);
  line(s, 11, 34, 14, 34, steel[1]);
  rect(s, 23, 39, 5, 4, steel[0]);
  line(s, 25, 41, 25, 46, NAVY);
}

function boulderBack(s) {
  const plywood = ['#92818a', '#bcaa9a', '#dfcdb6'];
  polygon(s, [[3, 55], [5, 17], [19, 3], [42, 8], [57, 31], [61, 60],
    [51, 68], [32, 70], [13, 67]], plywood[0]);
  polygon(s, [[5, 17], [27, 25], [32, 70], [13, 67], [3, 55]], '#aa9690');
  polygon(s, [[27, 25], [57, 31], [61, 60], [51, 68], [32, 70]], plywood[1]);
  polygon(s, [[5, 17], [19, 3], [42, 8], [57, 31], [27, 25]], plywood[2]);
  line(s, 6, 17, 27, 25, '#f4e1c7');
  line(s, 27, 25, 32, 68, '#7e6b76');
  line(s, 30, 45, 58, 49, '#9a8586');
  const random = seeded(83);
  for (let i = 0; i < 130; i++) {
    const x = 4 + Math.floor(random() * 57);
    const y = 6 + Math.floor(random() * 62);
    if (opaque(s, x - 1, y) && opaque(s, x + 1, y) && opaque(s, x, y + 1) && opaque(s, x, y - 1)) {
      px(s, x, y, i % 3 === 0 ? '#f1e2cd' : '#c8b2a4');
    }
  }
  for (const [i, [x, y]] of [[16, 13], [25, 9], [34, 16], [45, 20], [28, 20],
    [11, 25], [18, 32], [9, 38], [31, 31], [43, 34], [53, 37], [20, 43],
    [12, 49], [25, 54], [35, 41], [47, 45], [38, 52], [54, 54], [15, 59],
    [23, 62], [37, 62], [47, 60], [55, 62]].entries()) {
    dither(s, x - 2, y + 1, 4, 3, '#e4d4c5');
    climbingHold(s, x, y, 2 + i % 3, 2 + i % 2, HOLDS[(i + 3) % HOLDS.length]);
  }
}

function holdBinBack(s) {
  const plastic = ['#293e53', '#426276', '#7492a0'];
  obliqueBox(s, 3, 10, 26, 20, 6, plastic);
  polygon(s, [[10, 12], [27, 12], [22, 16], [5, 16]], plastic[0]);
  for (const [i, [x, y]] of [[22, 14], [17, 15], [11, 13], [13, 10], [8, 11], [22, 10]].entries()) {
    climbingHold(s, x, y, 3, 2, HOLDS[i]);
  }
  rect(s, 3, 17, 21, 2, plastic[2]);
  for (const x of [6, 9, 17, 20]) rect(s, x, 21, 2, 5, plastic[0]);
  rect(s, 11, 21, 6, 2, plastic[0]);
  line(s, 25, 17, 27, 14, plastic[2]);
}

function gymBenchBack(s) {
  tabletop(s, 14, 12, WOOD);
  ellipse(s, 23, 20, 7, 4, BRASS[0]);
  rect(s, 18, 14, 10, 6, BRASS[1]);
  ellipse(s, 23, 14, 5, 2, BRASS[2]);
  rect(s, 20, 14, 5, 1, WALNUT[0]);
  line(s, 18, 15, 14, 19, BRASS[2]);
  rect(s, 48, 10, 6, 12, CARS[3][0]);
  rect(s, 48, 10, 4, 11, CARS[3][1]);
  rect(s, 49, 7, 4, 3, CARS[3][2]);
  line(s, 49, 11, 49, 18, CARS[3][2]);
}

function shoeRackBack(s) {
  for (const x of [5, 36]) furnitureLeg(s, x, 25, 4, 13);
  for (const [row, y] of [24, 10].entries()) {
    obliqueBox(s, 3, y, 42, 10, 5, WOOD);
    for (let i = 0; i < 2; i++) {
      const x = 7 + i * 17;
      const palette = HOLDS[row * 2 + 1 - i];
      for (const [dx, dy] of [[5, 0], [0, 2]]) {
        polygon(s, [[x + dx, y + dy], [x + dx + 2, y + dy - 3],
          [x + dx + 5, y + dy - 3], [x + dx + 10, y + dy + 2],
          [x + dx + 9, y + dy + 4], [x + dx, y + dy + 4]], '#433846');
        line(s, x + dx + 2, y + dy - 1, x + dx + 8, y + dy + 2, palette[1]);
        px(s, x + dx + 3, y + dy - 2, palette[2]);
      }
    }
    line(s, 4, y + 8, 39, y + 8, WOOD[2]);
  }
}

function fireplaceBack(s) {
  const stone = ['#57434a', '#86675e', '#bc9980'];
  obliqueBox(s, 4, 9, 60, 48, 5, stone);
  for (let y = 16; y < 55; y += 6) {
    line(s, 5, y, 57, y, stone[0]);
    for (let x = y % 12 === 4 ? 10 : 5; x < 57; x += 10) {
      line(s, x, y + 1, x, y + 5, stone[0]);
      line(s, x + 1, y + 1, Math.min(x + 7, 57), y + 1, stone[2]);
      px(s, x + 3, y + 3, stone[2]);
    }
  }
  obliqueBox(s, 2, 53, 64, 9, 4, stone);
  line(s, 5, 58, 59, 58, stone[2]);
  obliqueBox(s, 2, 6, 64, 10, 4, WALNUT);
  line(s, 5, 11, 59, 11, WOOD[2]);
  for (const [x, y, h] of [[14, 7, 5], [50, 6, 3], [55, 8, 4]]) {
    rect(s, x, y - h, 3, h, CERAMIC[0]);
    rect(s, x, y - h, 2, h, CERAMIC[2]);
    px(s, x + 1, y - h - 1, BRASS[2]);
  }
}

function pianoBack(s) {
  for (const x of [7, 44]) furnitureLeg(s, x, 45, 6, 13);
  obliqueBox(s, 4, 8, 52, 46, 5, WALNUT);
  rect(s, 8, 15, 40, 34, WOOD[0]);
  rect(s, 10, 17, 36, 30, WOOD[1]);
  for (const x of [11, 21, 32, 43]) {
    rect(s, x, 16, 3, 31, WALNUT[0]);
    line(s, x, 17, x, 45, WALNUT[2]);
  }
  line(s, 10, 48, 46, 48, WALNUT[2]);
  obliqueBox(s, 3, 5, 54, 9, 5, WALNUT);
  line(s, 9, 6, 51, 6, PAPER[2]);
}

function catBedBack(s) {
  ellipse(s, 16, 17, 14, 8, VELVET[0]);
  ellipse(s, 16, 16, 13, 7, VELVET[1]);
  ellipse(s, 15, 14, 12, 6, VELVET[2]);
  ellipse(s, 16, 15, 10, 5, VELVET[0]);
  ellipse(s, 16, 16, 9, 4, CERAMIC[0]);
  ellipse(s, 15, 15, 8, 3, CERAMIC[2]);
  polygon(s, [[9, 12], [10, 7], [13, 9], [16, 7], [18, 12],
    [17, 15], [12, 16], [9, 14]], CARS[2][0]);
  polygon(s, [[10, 12], [11, 9], [13, 10], [16, 9], [17, 13],
    [15, 14], [12, 14]], CARS[2][1]);
  ellipse(s, 18, 15, 6, 4, CARS[2][0]);
  ellipse(s, 17, 14, 5, 3, CARS[2][1]);
  line(s, 14, 13, 17, 12, CARS[2][2]);
  line(s, 22, 15, 20, 17, CARS[2][0]);
  line(s, 20, 17, 16, 17, CARS[2][0]);
  line(s, 20, 16, 17, 16, CARS[2][2]);
  for (const [x, y] of [[5, 17], [8, 20], [13, 21], [18, 21], [23, 20], [26, 17]]) {
    line(s, x, y, x + 1, y, VELVET[2]);
  }
}

const furnitureSides = [
  ['table', 40, 40, tableSide],
  ['shelf', 29, 108, shelfSide],
  ['sofa', 38, 84, sofaSide],
  ['coffeeTable', 32, 53, coffeeTableSide],
  ['armchair', 33, 64, armchairSide],
  ['readingDesk', 43, 92, readingDeskSide],
  ['chesterfield', 40, 99, chesterfieldSide],
  ['cardCatalog', 29, 71, cardCatalogSide],
  ['bookCart', 29, 59, bookCartSide],
  ['gameTable', 48, 65, gameTableSide],
  ['gameShelf', 29, 110, gameShelfSide],
  ['arcade', 35, 84, arcadeSide],
  ['studyDesk', 35, 68, studyDeskSide],
  ['studyPod', 45, 90, studyPodSide],
  ['whiteboard', 22, 87, whiteboardSide],
  ['vending', 35, 95, vendingSide],
  ['boulder', 49, 105, boulderSide],
  ['holdBin', 28, 45, holdBinSide],
  ['gymBench', 34, 68, gymBenchSide],
  ['shoeRack', 27, 59, shoeRackSide],
  ['chessTable', 48, 65, chessTableSide],
  ['cardTable', 48, 65, cardTableSide],
  ['jengaTable', 48, 65, jengaTableSide],
  ['puzzleTable', 48, 65, puzzleTableSide],
  ['goTable', 48, 65, goTableSide],
  ['plantStand', 29, 65, plantStandSide],
  ['planterBox', 31, 67, planterBoxSide],
  ['fireplace', 34, 99, fireplaceSide],
  ['piano', 36, 96, pianoSide],
  ['catBed', 29, 37, catBedSide],
];

// Back cells retain the front view's dimensions and floor shadow.
const furnitureBacks = [
  ['shelf', 48, 72, 23, (s) => cabinetBack(s, 3, 3, 42, 67, WOOD, 4)],
  ['sofa', 64, 56, 31, (s) => seatBack(s, VELVET, false)],
  ['coffeeTable', 48, 28, 22, coffeeTableBack],
  ['armchair', 32, 40, 14, (s) => seatBack(s, OXBLOOD, true)],
  ['readingDesk', 84, 48, 39, readingDeskBack],
  ['chesterfield', 88, 48, 41, (s) => seatBack(s, OXBLOOD, true)],
  ['cardCatalog', 40, 48, 18, cardCatalogBack],
  ['bookCart', 40, 36, 18, bookCartBack],
  ['gameTable', 52, 48, 24, (s) => gameTable(s, true)],
  ['gameShelf', 48, 72, 22, (s) => cabinetBack(s, 2, 3, 44, 67, WOOD, 3)],
  ['arcade', 32, 64, 14, arcadeBack],
  ['studyDesk', 48, 48, 22, studyDeskBack],
  ['studyPod', 58, 56, 26, studyPodBack],
  ['whiteboard', 52, 56, 24, whiteboardBack],
  ['vending', 40, 72, 18, vendingBack],
  ['boulder', 64, 72, 29, boulderBack],
  ['holdBin', 32, 32, 14, holdBinBack],
  ['gymBench', 76, 36, 34, gymBenchBack],
  ['shoeRack', 48, 40, 22, shoeRackBack],
  ['chessTable', 52, 48, 24, (s) => chessTable(s, true)],
  ['cardTable', 52, 48, 24, (s) => cardTable(s, true)],
  ['jengaTable', 52, 48, 24, (s) => jengaTable(s, true)],
  ['puzzleTable', 52, 48, 24, (s) => puzzleTable(s, true)],
  ['goTable', 52, 48, 24, (s) => goTable(s, true)],
  ['plantStand', 44, 44, 20, (s) => plantStand(s, true)],
  ['planterBox', 68, 32, 32, (s) => planterBox(s, true)],
  ['fireplace', 68, 64, 32, fireplaceBack],
  ['piano', 60, 60, 28, pianoBack],
  ['catBed', 32, 28, 14, catBedBack],
];


const propNames = [
  'tree', 'bush', 'window', 'windowDark', 'door', 'lamp', 'crate',
  ...indexed('carSide', 5), ...indexed('carFront', 5), ...indexed('carRear', 5),
  'espresso', 'grinder', 'steamer', 'cupStack', 'sink', 'dishRack', 'assemblyBar',
  'register', 'tablet', 'recipeBook', 'trash', 'table', 'chairR', 'chairL',
  'booth', 'plant', 'floorLamp', 'shelf', 'sofa', 'rug', 'counterFront',
  'armchair', 'readingDesk', 'globe', 'cardCatalog', 'bookCart', 'chesterfield',
  'libraryRug', 'wallBookcase', 'archWindow',
  'gameTable', 'gameShelf', 'beanbag', 'arcade', 'gameWall',
  'studyDesk', 'studyPod', 'whiteboard', 'vending', 'coffeeTable', 'conveyor',
  'crashMat', 'boulder', 'holdBin', 'gymBench', 'shoeRack', 'waterCooler',
  'rugRound', 'rugRunner', 'stairsLong', 'stairsShort', 'stairRope', 'stairsDown',
  'chessTable', 'cardTable', 'jengaTable', 'puzzleTable', 'goTable', 'monstera', 'cactus', 'floorCushion',
  'fiddleFig', 'plantStand', 'planterBox', 'catBed', 'fireplace', 'piano',
  'stairwellUp', ...indexed('fire', 4), 'gymDoor', 'loungeDoor',
  'fir', 'cedar', 'maple', 'fern', 'bench', 'benchAngled', 'planter',
  ...indexed('streetLamp', 2), 'kiosk', 'flyer/bouldering_comp', 'flyer/boardgame_night',
  'flyer/exam_fuel', 'flyerTorn', 'clocktower', 'hangboard', 'patioTable',
  'totem', 'bollard', ...indexed('bike', 5), 'strayMug',
  ...indexed('fountain', 4), ...indexed('hubFront', 2), 'accessSign',
  ...furnitureSides.map(([name]) => name + 'Side'),
  ...furnitureBacks.map(([name]) => name + 'Back'),
];
const propsWidth = 192;
const furnitureSidePlacements = [];
let sideX = 0;
let sideY = 2794;
let sideRowHeight = 0;
for (const [name, width, height, draw] of furnitureSides) {
  if (sideX + width > propsWidth) {
    sideX = 0;
    sideY += sideRowHeight;
    sideRowHeight = 0;
  }
  furnitureSidePlacements.push([name + 'Side', sideX, sideY, width, height, draw]);
  sideX += width;
  sideRowHeight = Math.max(sideRowHeight, height);
}
const furnitureBackPlacements = [];
let backX = 0;
let backY = sideY + sideRowHeight;
let backRowHeight = 0;
for (const [name, width, height, radius, draw] of furnitureBacks) {
  if (backX + width > propsWidth) {
    backX = 0;
    backY += backRowHeight;
    backRowHeight = 0;
  }
  furnitureBackPlacements.push([name + 'Back', backX, backY, width, height, radius, draw]);
  backX += width;
  backRowHeight = Math.max(backRowHeight, height);
}
const props = atlas('props', propsWidth, backY + backRowHeight);
for (const [name, x, y, width, height, draw] of furnitureSidePlacements) {
  place(props, name, floorProp(width, height, draw, Math.floor(width / 2) - 2), x, y);
}
for (const [name, x, y, width, height, radius, draw] of furnitureBackPlacements) {
  place(props, name, floorProp(width, height, draw, radius, false, 2), x, y);
}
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

for (const [name, x, y, w, h, draw, shadowRadius] of [
  ['libraryRug', 0, 568, 192, 64, libraryRug],
  ['armchair', 0, 632, 32, 40, leatherSeat, 14],
  ['readingDesk', 32, 632, 84, 48, readingDesk, 39],
  ['globe', 116, 632, 24, 40, globe, 10],
  ['cardCatalog', 140, 632, 40, 48, cardCatalog, 18],
  ['bookCart', 0, 680, 40, 36, bookCart, 18],
  ['chesterfield', 40, 680, 88, 48, leatherSeat, 41],
  ['archWindow', 128, 680, 64, 52, archWindow, 0],
  ['wallBookcase', 0, 732, 84, 70, wallBookcase, 0],
  ['gameShelf', 84, 732, 48, 72, gameShelf, 22],
  ['gameTable', 132, 732, 52, 48, gameTable, 24],
  ['gameWall', 0, 804, 32, 60, gameWall],
  ['arcade', 32, 804, 32, 64, arcade, 14],
  ['beanbag', 64, 804, 32, 28, beanbag, 14],
  ['studyDesk', 96, 804, 48, 48, studyDesk, 22],
  ['coffeeTable', 144, 804, 48, 28, coffeeTable, 22],
  ['studyPod', 0, 868, 58, 56, studyPod, 26],
  ['whiteboard', 58, 868, 52, 56, whiteboard, 24],
  ['vending', 110, 868, 40, 72, vending, 18],
  ['conveyor', 150, 868, 32, 40, conveyor],
  ['crashMat', 0, 940, 116, 58, crashMat, 54],
  ['boulder', 116, 940, 64, 72, boulder, 29],
  ['holdBin', 0, 1012, 32, 32, holdBin, 14],
  ['gymBench', 32, 1012, 76, 36, gymBench, 34],
  ['shoeRack', 108, 1012, 48, 40, shoeRack, 22],
  ['waterCooler', 156, 1012, 24, 48, waterCooler, 10],
  ['rugRound', 0, 1060, 64, 40, rugRound],
  ['rugRunner', 64, 1060, 96, 28, rugRunner],
  ['stairsLong', 0, 1100, 44, 184, stairsUp, 20],
  ['stairsShort', 44, 1100, 36, 144, stairsUp, 16],
  ['stairRope', 80, 1100, 48, 28, stairRope, 22],
  ['stairsDown', 128, 1100, 64, 32, stairsDown, 0],
  ['chessTable', 0, 1284, 52, 48, chessTable, 24],
  ['cardTable', 52, 1284, 52, 48, cardTable, 24],
  ['jengaTable', 104, 1284, 52, 48, jengaTable, 24],
  ['puzzleTable', 0, 1332, 52, 48, puzzleTable, 24],
  ['goTable', 52, 1332, 52, 48, goTable, 24],
  ['monstera', 104, 1332, 32, 48, monstera, 12],
  ['cactus', 136, 1332, 24, 32, cactus, 9],
  ['floorCushion', 160, 1332, 28, 24, floorCushion, 12],
  ['fiddleFig', 0, 1380, 36, 60, fiddleFig, 12],
  ['plantStand', 36, 1380, 44, 44, plantStand, 20],
  ['planterBox', 80, 1380, 68, 32, planterBox, 32],
  ['catBed', 148, 1380, 32, 28, catBed, 14],
  ['fireplace', 0, 1444, 68, 64, fireplace, 32],
  ['piano', 68, 1444, 60, 60, piano, 28],
  ['stairwellUp', 0, 1508, 72, 88, stairwellUp],
  ['fire/0', 72, 1544, 24, 24, (s) => hearthFire(s, 0), 0],
  ['fire/1', 96, 1544, 24, 24, (s) => hearthFire(s, 1), 0],
  ['fire/2', 120, 1544, 24, 24, (s) => hearthFire(s, 2), 0],
  ['fire/3', 144, 1544, 24, 24, (s) => hearthFire(s, 3), 0],
  ['gymDoor', 0, 1596, 36, 74, gymDoor],
  ['loungeDoor', 36, 1596, 36, 74, loungeDoor],
  ['fir', 0, CAMPUS_Y, 64, 150, fir, 19],
  ['cedar', 64, CAMPUS_Y, 72, 124, cedar, 21],
  ['maple', 0, 1854, 64, 100, maple, 22],
  ['fern', 64, 1794, 28, 16, (s) => fern(s), 0],
  ['bench', 112, 1954, 80, 30, (s) => campusBench(s, 0), 0],
  ['benchAngled', 0, 2006, 80, 40, (s) => campusBench(s, 20), 0],
  ['planter', 0, 1954, 112, 52, campusPlanter, 0],
  ['streetLamp/0', 152, 1854, 20, 86, (s) => streetLamp(s, false), 8],
  ['streetLamp/1', 172, 1854, 20, 86, (s) => streetLamp(s, true), 8],
  ['kiosk', 80, 2006, 48, 72, campusKiosk, 21],
  ['flyer/bouldering_comp', 64, 1810, 10, 14, (s) => flyer(s, ramp('#e68645'), (s, shade, light) => {
    polygon(s, [[2, 7], [3, 5], [5, 4], [7, 5], [7, 7], [5, 9], [3, 8]], shade);
    line(s, 3, 6, 5, 5, light);
    px(s, 5, 7, WOOD[0]);
  }), 0],
  ['flyer/boardgame_night', 74, 1810, 10, 14, (s) => flyer(s, CARS[3], (s, shade, light) => {
    rect(s, 2, 4, 6, 5, shade);
    rect(s, 3, 4, 4, 4, light);
    px(s, 3, 4, shade);
    px(s, 5, 6, shade);
    px(s, 6, 7, shade);
  }), 0],
  ['flyer/exam_fuel', 84, 1810, 10, 14, (s) => flyer(s, YELLOW, (s, shade, light) => {
    rect(s, 3, 5, 4, 4, light);
    line(s, 3, 5, 6, 5, COFFEE[1]);
    line(s, 7, 6, 7, 7, shade);
    px(s, 5, 3, light);
  }), 0],
  ['flyerTorn', 94, 1810, 10, 14, flyerTorn, 0],
  ['clocktower', 136, CAMPUS_Y, 56, 184, clocktower, 21],
  ['hangboard', 64, 1854, 88, 92, hangboard, 36],
  ['patioTable', 128, 2006, 52, 34, patioTable, 24],
  ['totem', 0, 2078, 20, 60, campusTotem, 9],
  ['bollard', 20, 2078, 10, 18, campusBollard, 0],
  ['bike/0', 30, 2078, 26, 18, (s) => bike(s, CARS[0]), 0],
  ['bike/1', 56, 2078, 26, 18, (s) => bike(s, CARS[3]), 0],
  ['bike/2', 82, 2078, 26, 18, (s) => bike(s, CARS[1]), 0],
  ['bike/3', 108, 2078, 26, 18, (s) => bike(s, YELLOW), 0],
  ['bike/4', 134, 2078, 26, 18, (s) => bike(s, ramp('#925fac')), 0],
  ['strayMug', 160, 2078, 12, 10, strayMug, 0],
  ['fountain/0', 0, 2138, 148, 122, (s) => fountain(s, 0), -1],
  ['fountain/1', 0, 2260, 148, 122, (s) => fountain(s, 1), -1],
  ['fountain/2', 0, 2382, 148, 122, (s) => fountain(s, 2), -1],
  ['fountain/3', 0, 2504, 148, 122, (s) => fountain(s, 3), -1],
  ['hubFront/0', 0, 2626, 192, 84, (s) => hubFront(s, false), -1],
  ['hubFront/1', 0, 2710, 192, 84, (s) => hubFront(s, true), -1],
  ['accessSign', 148, 2138, 12, 12, accessSign, -1],
]) {
  let cell;
  const outlineWidth = y >= CAMPUS_Y ? 1 : 2;
  if (shadowRadius > 0) {
    cell = floorProp(w, h, draw, shadowRadius, name === 'crashMat', outlineWidth);
    if (name === 'studyPod') {
      const glow = image(w, h);
      ellipse(glow, (w - 1) / 2, h - 5, 22, 3, '#55e0d044');
      blit(glow, cell);
      cell = glow;
    }
  } else if (shadowRadius === 0) {
    cell = sprite(w, h, draw, undefined, outlineWidth);
  } else {
    cell = image(w, h);
    draw(cell);
  }
  place(props, name, cell, x, y);
}


// ───────── more board games, plants and cozy extras ─────────
function chessTable(s, back = false) {
  tabletop(s, 15, 17, WALNUT);
  polygon(s, [[22, 16], [48, 16], [34, 31], [8, 31]], WALNUT[0]);
  for (let row = 0; row < 8; row++) {
    for (let dy = 0; dy < 2; dy++) {
      const y = 16 + row * 2 + dy;
      for (let col = 0; col < 8; col++) {
        rect(s, 23 - (y - 16) + col * 3, y, 3, 1, (row + col) % 2 ? WOOD[1] : '#f5dfae');
      }
    }
  }
  line(s, 8, 32, 32, 32, BRASS[1]);
  for (const [pieceX, pieceY, palette, tall] of [
    [28, 19, CERAMIC, true], [37, 19, CERAMIC, false], [24, 23, CERAMIC, false],
    [15, 29, STEEL, false], [23, 29, STEEL, true], [30, 27, STEEL, false],
  ]) {
    const x = back ? 55 - pieceX : pieceX;
    const y = back ? 48 - pieceY : pieceY;
    const dark = palette === STEEL;
    ellipse(s, x + 1, y, 2, 1, WALNUT[0]);
    rect(s, x - 1, y - 1, 3, 2, dark ? NAVY : palette[0]);
    rect(s, x, y - (tall ? 5 : 3), 2, tall ? 5 : 3, dark ? STEEL[0] : palette[1]);
    px(s, x, y - (tall ? 6 : 4), dark ? STEEL[1] : GLINT);
    if (tall) line(s, x - 1, y - 5, x + 2, y - 5, dark ? STEEL[0] : palette[2]);
  }
}

function cardTable(s, back = false) {
  tabletop(s, 15, 17, WOOD);
  polygon(s, [[21, 16], [47, 16], [49, 18], [36, 31], [32, 33], [5, 33], [6, 30]], LEAVES[0]);
  polygon(s, [[22, 17], [46, 17], [47, 18], [35, 30], [31, 32], [7, 32], [8, 30]], LEAVES[1]);
  line(s, 10, 30, 22, 18, LEAVES[2]);
  line(s, 9, 31, 30, 31, LEAVES[2]);
  dither(s, 18, 27, 10, 3, LEAVES[0]);
  for (const [x, y, ink] of (back
    ? [[26, 22, OXBLOOD[1]], [31, 21, NAVY], [37, 19, OXBLOOD[1]]]
    : [[13, 26, OXBLOOD[1]], [19, 24, NAVY], [24, 23, OXBLOOD[1]]])) {
    polygon(s, [[x, y], [x + 4, y - 1], [x + 6, y + 3], [x + 1, y + 4]], CERAMIC[0]);
    polygon(s, [[x, y - 1], [x + 4, y - 2], [x + 5, y + 2], [x + 1, y + 3]], GLINT);
    diamond(s, x + 2, y, 1, 1, ink);
  }
  const deckX = back ? -15 : 0;
  const deckY = back ? 7 : 0;
  polygon(s, [[34, 18], [41, 18], [38, 24], [31, 24]].map(([x, y]) => [x + deckX, y + deckY]), CERAMIC[0]);
  polygon(s, [[34, 17], [41, 17], [38, 22], [31, 22]].map(([x, y]) => [x + deckX, y + deckY]), CERAMIC[2]);
  line(s, 34 + deckX, 19 + deckY, 38 + deckX, 19 + deckY, OXBLOOD[1]);
  for (const [x, y] of (back ? [[25, 21], [21, 23]] : [[30, 27], [34, 25]])) {
    ellipse(s, x, y, 2, 1, BRASS[0]);
    line(s, x - 1, y - 1, x + 1, y - 1, BRASS[2]);
  }
}

function jengaTable(s, back = false) {
  tabletop(s, 15, 17, WOOD);
  ellipse(s, 25, 27, 10, 2, WOOD[1]);
  for (let tier = 0; tier < 6; tier++) {
    const y = 23 - tier * 4;
    const x = 18 + (tier % 2);
    const palette = tier % 2 ? FOAM : PAPER;
    obliqueBox(s, x, y, 16, 8, 3, palette);
    line(s, x + 1, y + 4, x + 10, y + 4, palette[2]);
    if (tier % 2) {
      line(s, x + 4, y + 4, x + 4, y + 7, palette[0]);
      line(s, x + 8, y + 4, x + 8, y + 7, palette[0]);
    } else {
      line(s, x + 13, y + 3, x + 13, y + 5, palette[1]);
      line(s, x + 15, y + 1, x + 15, y + 3, palette[1]);
    }
  }
  rect(s, back ? 27 : 23, 15, 3, 3, WALNUT[0]);
  for (const x of [25, 29]) line(s, x, 3, x - 3, 6, FOAM[1]);
  px(s, 22, 3, BRASS[2]);
  obliqueBox(s, back ? 10 : 32, 24, 10, 5, 2, FOAM);
  obliqueBox(s, back ? 33 : 9, back ? 19 : 27, 9, 5, 2, PAPER);
}

function puzzleTable(s, back = false) {
  tabletop(s, 15, 17, WOOD);
  if (back) {
    const shape = (points, color) => polygon(s, points.map(([x, y]) => [55 - x, 49 - y]), color);
    shape([[20, 17], [40, 17], [27, 32], [6, 32]], WALNUT[0]);
    shape([[20, 18], [38, 18], [27, 30], [9, 30]], CARS[1][0]);
    shape([[21, 18], [37, 18], [30, 26], [24, 26], [23, 28], [13, 28]], STEEL[1]);
    shape([[16, 24], [22, 21], [26, 24], [30, 21], [33, 22], [29, 26],
      [24, 26], [23, 28], [13, 28]], LEAVES[1]);
    line(s, 33, 26, 39, 23, LEAVES[2]);
    line(s, 27, 29, 31, 29, CERAMIC[2]);
    px(s, 22, 30, BRASS[2]);
    for (const [x, y] of [[34, 28], [28, 28], [36, 24], [30, 25]]) {
      line(s, x, y, x + 2, y - 2, STEEL[0]);
      px(s, x - 1, y - 1, STEEL[0]);
    }
    obliqueBox(s, 5, 26, 11, 6, 2, CARS[1]);
    line(s, 9, 27, 13, 27, CARS[1][2]);
    for (const [x, y, palette] of [[21, 23, LEAVES], [17, 25, STEEL], [25, 19, BRASS]]) {
      rect(s, x, y, 3, 2, palette[0]);
      rect(s, x, y - 1, 3, 2, palette[1]);
      px(s, x + 1, y - 2, palette[2]);
    }
    return;
  }
  polygon(s, [[20, 17], [40, 17], [27, 32], [6, 32]], WALNUT[0]);
  polygon(s, [[20, 18], [38, 18], [27, 30], [9, 30]], CARS[1][0]);
  polygon(s, [[21, 18], [37, 18], [30, 26], [24, 26], [23, 28], [13, 28]], STEEL[1]);
  polygon(s, [[16, 24], [22, 21], [26, 24], [30, 21], [33, 22], [29, 26], [24, 26], [23, 28], [13, 28]], LEAVES[1]);
  line(s, 16, 26, 22, 23, LEAVES[2]);
  line(s, 24, 20, 28, 20, CERAMIC[2]);
  px(s, 33, 19, BRASS[2]);
  for (const [x, y] of [[21, 21], [27, 21], [19, 25], [25, 24]]) {
    line(s, x, y, x - 2, y + 2, STEEL[0]);
    px(s, x + 1, y + 1, STEEL[0]);
  }
  gameBox(s, 38, 17, 9, 5, CARS[1]);
  for (const [x, y, palette] of [[32, 27, LEAVES], [36, 25, STEEL], [28, 31, BRASS]]) {
    rect(s, x, y, 3, 2, palette[0]);
    rect(s, x, y - 1, 3, 2, palette[1]);
    px(s, x + 1, y - 2, palette[2]);
  }
}

function goTable(s, back = false) {
  tabletop(s, 15, 17, WOOD);
  obliqueBox(s, 7, 16, 33, 18, 13, [WALNUT[0], PAPER[1], FOAM[2]]);
  for (let row = 0; row <= 5; row++) {
    line(s, 22 - row * 2, 17 + row * 2, 36 - row * 2, 17 + row * 2, PAPER[0]);
  }
  for (let col = 0; col <= 7; col++) {
    line(s, 22 + col * 2, 17, 12 + col * 2, 27, PAPER[0]);
  }
  for (const [stoneX, stoneY, dark] of [[26, 17, true], [32, 19, false], [22, 21, false],
    [27, 22, true], [16, 25, false], [20, 25, true], [24, 27, true]]) {
    const x = back ? 48 - stoneX : stoneX;
    const y = back ? 44 - stoneY : stoneY;
    ellipse(s, x, y, 1.6, 1, dark ? NAVY : CERAMIC[0]);
    px(s, x - 1, y - 1, dark ? STEEL[0] : GLINT);
  }
  line(s, 10, 30, 25, 30, BRASS[2]);
  for (const [x, y, dark] of (back ? [[9, 26, false], [42, 21, true]] : [[9, 26, true], [42, 21, false]])) {
    ellipse(s, x, y + 2, 4, 3, WALNUT[0]);
    ellipse(s, x, y + 1, 4, 2, BRASS[1]);
    ellipse(s, x, y, 4, 2, WALNUT[1]);
    px(s, x - 1, y, dark ? NAVY : GLINT);
    px(s, x + 1, y, dark ? STEEL[0] : CERAMIC[1]);
    px(s, x - 3, y + 1, BRASS[2]);
  }
}

function pot(s, cx, top, w, h, palette = PAPER) {
  const left = cx - w / 2;
  const right = cx + w / 2 - 1;
  const bottom = top + h - 1;
  polygon(s, [[left, top], [right, top], [right - 1, bottom - 1],
    [right - 3, bottom], [left + 3, bottom], [left + 1, bottom - 1]], palette[0]);
  polygon(s, [[left + 1, top + 2], [right - 2, top + 2],
    [right - 3, bottom - 1], [left + 3, bottom - 1]], palette[1]);
  line(s, left + 2, top + 3, left + 3, bottom - 2, palette[2]);
  line(s, left + 1, top + 3, right - 1, top + 3, palette[0]);
  ellipse(s, cx - 0.5, top + 1, (w - 1) / 2, 2, palette[2]);
  ellipse(s, cx - 0.5, top, (w - 3) / 2, 1, COFFEE[0]);
  px(s, left + 2, top + 1, GLINT);
}

function monstera(s) {
  pot(s, 16, 34, 18, 12, STEEL);
  const leaves = [[8, 13, -1], [23, 10, 1], [15, 6, -1], [8, 24, -1], [23, 22, 1]];
  for (const [x, y, side] of leaves) {
    line(s, 16, 34, x - side * 2, y + 2, LEAVES[0]);
    line(s, 16, 33, x - side * 2, y + 2, LEAVES[2]);
  }
  for (const [x, y, d] of leaves) {
    const shape = [[-4, 3], [-4, -1], [-1, -5], [3, -6], [6, -4], [7, -2],
      [4, -1], [7, 0], [6, 2], [2, 2], [5, 4], [3, 5], [0, 4], [-2, 6]];
    polygon(s, shape.map(([a, b]) => [x + d * a, y + b]), LEAVES[0]);
    polygon(s, [[x - 3 * d, y + 2], [x, y - 4], [x + 3 * d, y - 5],
      [x + 5 * d, y - 3], [x + 2 * d, y], [x + 5 * d, y + 1],
      [x + d, y + 2], [x + 2 * d, y + 4]], LEAVES[1]);
    line(s, x - 2 * d, y + 3, x + 3 * d, y - 4, LEAVES[2]);
    px(s, x + d, y - 3, MATCHA[2]);
  }
  dither(s, 12, 42, 8, 2, STEEL[0]);
}

function cactus(s) {
  pot(s, 12, 23, 14, 7, PAPER);
  polygon(s, [[9, 24], [9, 17], [5, 16], [3, 14], [3, 9], [5, 7],
    [7, 9], [7, 12], [9, 13], [9, 6], [11, 4], [14, 4], [16, 7],
    [16, 14], [18, 13], [18, 10], [20, 9], [21, 11], [21, 15],
    [19, 17], [16, 18], [16, 24]], LEAVES[0]);
  polygon(s, [[10, 23], [10, 16], [5, 15], [4, 13], [4, 9], [6, 9],
    [6, 13], [10, 14], [10, 7], [12, 5], [14, 6], [15, 9], [15, 15],
    [19, 14], [19, 11], [20, 11], [20, 15], [15, 17], [15, 23]], MATCHA[1]);
  line(s, 11, 8, 11, 22, MATCHA[2]);
  line(s, 5, 10, 5, 13, MATCHA[2]);
  for (const [x, y] of [[13, 9], [13, 13], [13, 19], [8, 15], [19, 13]]) px(s, x, y, LEAVES[0]);
  ellipse(s, 12, 4, 3, 2, LEATHER[1]);
  line(s, 10, 3, 14, 3, LEATHER[2]);
  px(s, 12, 4, BRASS[2]);
}

function fiddleFig(s) {
  pot(s, 18, 46, 18, 12, CERAMIC);
  line(s, 17, 46, 19, 9, WOOD[0]);
  line(s, 18, 46, 20, 9, WOOD[2]);
  for (const [x, y, d] of [[14, 6, -1], [22, 11, 1], [13, 16, -1],
    [22, 23, 1], [12, 27, -1], [22, 34, 1], [14, 38, -1]]) {
    line(s, 18, y + 5, x, y, LEAVES[1]);
    const shape = [[-3, 4], [-4, 1], [-3, -2], [0, -3], [3, -5],
      [7, -5], [9, -2], [8, 2], [5, 4], [2, 3], [-1, 5]];
    polygon(s, shape.map(([a, b]) => [x + a * d, y + b]), LEAVES[0]);
    polygon(s, [[x - 2 * d, y + 2], [x, y - 2], [x + 4 * d, y - 4],
      [x + 7 * d, y - 4], [x + 8 * d, y - 1], [x + 5 * d, y + 2],
      [x + 2 * d, y + 1]], LEAVES[1]);
    line(s, x - 2 * d, y + 3, x + 6 * d, y - 3, LEAVES[2]);
    line(s, x + d, y + 1, x + 2 * d, y - 2, LEAVES[2]);
    px(s, x + 5 * d, y - 3, MATCHA[2]);
  }
  line(s, 12, 52, 22, 52, CERAMIC[2]);
  dither(s, 14, 54, 9, 2, CERAMIC[0]);
}

function plantStand(s, back = false) {
  furnitureLeg(s, 9, 18, 4, 20);
  furnitureLeg(s, 36, 18, 4, 20);
  obliqueBox(s, 4, 27, 37, 9, 5, WALNUT);
  furnitureLeg(s, 5, 18, 4, 24);
  furnitureLeg(s, 32, 18, 4, 24);
  obliqueBox(s, 3, 15, 38, 9, 5, WOOD);
  line(s, 5, 21, 29, 21, WOOD[2]);
  for (const [frontX, top, width, height, palette] of [
    [13, 11, 11, 8, CERAMIC], [28, 13, 12, 7, PAPER], [24, 25, 10, 7, STEEL],
  ]) {
    const cx = back ? 42 - frontX : frontX;
    pot(s, cx, top, width, height, palette);
    for (const [dx, dy] of [[-5, -4], [0, -7], [5, -4]]) {
      line(s, cx, top, cx + dx, top + dy, LEAVES[0]);
      ellipse(s, cx + dx, top + dy, 3, 2, LEAVES[1]);
      line(s, cx + dx - 1, top + dy - 1, cx + dx + 1, top + dy - 1, LEAVES[2]);
    }
  }
  for (const [frontX, y] of [[33, 13], [36, 17], [38, 21], [37, 25], [39, 29], [38, 33]]) {
    const x = back ? 43 - frontX : frontX;
    ellipse(s, x, y, 2, 2, LEAVES[0]);
    px(s, x - 1, y - 1, LEAVES[2]);
  }
}

function planterBox(s, back = false) {
  obliqueBox(s, 2, 15, 64, 15, 5, WOOD);
  polygon(s, [[9, 16], [62, 16], [59, 19], [6, 19]], COFFEE[0]);
  line(s, 4, 21, 59, 21, PAPER[2]);
  for (const y of [24, 27]) {
    line(s, 4, y, 59, y, WOOD[0]);
    dither(s, 6, y - 2, 51, 1, WOOD[2]);
  }
  for (const x of [6, 54]) {
    rect(s, x, 22, 3, 7, WALNUT[0]);
    px(s, x + 1, 23, BRASS[2]);
    px(s, x + 1, 27, BRASS[1]);
  }
  for (const [frontX, y, palette] of [[9, 10, LEATHER], [16, 6, BRASS], [23, 11, CERAMIC],
    [30, 7, OXBLOOD], [37, 10, LEATHER], [44, 5, BRASS], [51, 9, CERAMIC], [58, 7, LEATHER]]) {
    const x = back ? 67 - frontX : frontX;
    line(s, x - 1, 19, x, y, LEAVES[0]);
    polygon(s, [[x - 1, 17], [x - 5, 15], [x - 6, 12], [x - 2, 13]], LEAVES[1]);
    polygon(s, [[x - 1, 16], [x + 2, 12], [x + 5, 11], [x + 3, 15]], LEAVES[2]);
    ellipse(s, x, y, 3, 3, palette[0]);
    ellipse(s, x - 1, y - 1, 2, 2, palette[1]);
    px(s, x - 1, y - 2, palette[2]);
    px(s, x + 1, y, BRASS[2]);
  }
}

function fireplace(s) {
  const stone = ['#57434a', '#86675e', '#bc9980'];
  obliqueBox(s, 4, 9, 60, 48, 5, stone);
  for (let y = 16; y < 55; y += 6) {
    line(s, 5, y, 57, y, stone[0]);
    const offset = (y % 12 === 4) ? 0 : 5;
    for (let x = 8 + offset; x < 57; x += 10) {
      line(s, x, y + 1, Math.min(x + 6, 57), y + 1, stone[2]);
      line(s, x - 1, y + 1, x - 1, y + 5, stone[0]);
      px(s, x + 2, y + 3, stone[2]);
    }
  }
  ellipse(s, 31, 36, 17, 15, stone[2]);
  rect(s, 14, 35, 35, 22, stone[2]);
  ellipse(s, 31, 37, 14, 13, COFFEE[0]);
  rect(s, 17, 37, 29, 19, NAVY);
  ellipse(s, 31, 37, 12, 10, NAVY);
  for (const [x, y] of [[17, 34], [21, 27], [30, 23], [39, 27], [45, 34]]) {
    line(s, x, y, x + 2, y + 2, stone[0]);
  }
  ellipse(s, 31, 49, 13, 5, COFFEE[0]);
  line(s, 22, 51, 38, 47, PAPER[1]);
  line(s, 24, 47, 40, 51, WOOD[2]);
  polygon(s, [[24, 49], [21, 44], [25, 46], [28, 40], [28, 35],
    [33, 42], [37, 38], [40, 45], [37, 49], [31, 51]], CARS[0][1]);
  polygon(s, [[27, 48], [26, 44], [30, 45], [31, 40], [34, 45],
    [37, 43], [36, 48], [32, 50]], CARS[2][2]);
  px(s, 32, 47, GLINT);
  px(s, 35, 35, BRASS[1]);
  px(s, 26, 38, PAPER[2]);
  obliqueBox(s, 2, 53, 64, 9, 4, stone);
  line(s, 4, 58, 59, 58, BRASS[1]);
  obliqueBox(s, 2, 6, 64, 10, 4, WALNUT);
  line(s, 5, 11, 59, 11, WOOD[2]);
  line(s, 9, 7, 48, 7, PAPER[2]);
  for (const [x, y, h] of [[12, 6, 4], [17, 8, 3], [53, 7, 5]]) {
    rect(s, x, y - h, 3, h, CERAMIC[0]);
    rect(s, x, y - h, 2, h, CERAMIC[2]);
    px(s, x + 1, y - h - 1, BRASS[2]);
  }
}

function piano(s) {
  for (const x of [7, 44]) furnitureLeg(s, x, 39, 6, 19);
  obliqueBox(s, 6, 39, 47, 13, 5, WALNUT);
  rect(s, 13, 45, 28, 5, WALNUT[0]);
  line(s, 14, 45, 39, 45, WOOD[2]);
  for (const x of [25, 29, 33]) line(s, x, 53, x - 1, 55, BRASS[1]);
  obliqueBox(s, 5, 7, 50, 30, 5, WALNUT);
  obliqueBox(s, 3, 5, 54, 9, 5, WALNUT);
  line(s, 9, 6, 51, 6, PAPER[2]);
  rect(s, 9, 15, 39, 12, WALNUT[0]);
  rect(s, 10, 16, 37, 9, WALNUT[1]);
  line(s, 11, 16, 45, 16, WOOD[2]);
  for (const x of [13, 43]) diamond(s, x, 20, 2, 1, BRASS[1]);
  polygon(s, [[19, 15], [25, 14], [28, 16], [36, 14], [39, 24],
    [28, 25], [18, 24]], PAPER[0]);
  polygon(s, [[19, 15], [25, 15], [28, 17], [35, 15], [37, 23],
    [28, 24], [19, 23]], CERAMIC[2]);
  line(s, 28, 17, 28, 23, PAPER[2]);
  for (const y of [18, 20, 22]) {
    line(s, 21, y, 26, y + 1, STEEL[0]);
    line(s, 30, y + 1, 35, y, STEEL[0]);
  }
  obliqueBox(s, 3, 28, 54, 16, 6, WALNUT);
  polygon(s, [[9, 30], [53, 30], [46, 37], [5, 37]], CERAMIC[2]);
  line(s, 6, 38, 45, 38, CERAMIC[0]);
  for (let key = 0; key < 14; key++) {
    const x = 10 + key * 3;
    line(s, x, 30, x - 4, 37, CERAMIC[0]);
    if ([0, 1, 3, 4, 5].includes(key % 7)) {
      line(s, x, 30, x - 2, 33, NAVY);
      px(s, x, 31, STEEL[0]);
    }
  }
  line(s, 5, 40, 44, 40, WOOD[2]);
  px(s, 6, 34, GLINT);
}

function floorCushion(s) {
  ellipse(s, 14, 15, 12, 7, OXBLOOD[0]);
  ellipse(s, 14, 14, 11, 6, OXBLOOD[1]);
  ellipse(s, 13, 12, 10, 4, OXBLOOD[2]);
  ellipse(s, 14, 12, 4, 2, OXBLOOD[1]);
  px(s, 14, 12, OXBLOOD[0]);
  px(s, 13, 11, LEATHER[2]);
  for (const [x, y] of [[6, 12], [10, 10], [18, 10], [22, 13], [17, 15], [10, 15]]) {
    line(s, 14, 12, x, y, OXBLOOD[1]);
  }
  for (const [x, y] of [[4, 15], [7, 17], [11, 18], [15, 18], [19, 18], [23, 16]]) {
    line(s, x, y, x + 1, y, PAPER[2]);
  }
  dither(s, 8, 19, 12, 1, OXBLOOD[1]);
}

function catBed(s) {
  ellipse(s, 16, 17, 14, 8, VELVET[0]);
  ellipse(s, 16, 16, 13, 7, VELVET[1]);
  ellipse(s, 15, 14, 12, 6, VELVET[2]);
  ellipse(s, 16, 15, 10, 5, VELVET[0]);
  ellipse(s, 16, 16, 9, 4, CERAMIC[0]);
  ellipse(s, 15, 15, 8, 3, CERAMIC[2]);
  ellipse(s, 14, 14, 6, 4, CARS[2][0]);
  ellipse(s, 14, 13, 5, 3, CARS[2][1]);
  line(s, 10, 12, 14, 11, CARS[2][2]);
  polygon(s, [[15, 11], [16, 7], [19, 9], [22, 7], [23, 12],
    [22, 14], [18, 15], [15, 13]], CARS[2][0]);
  polygon(s, [[16, 11], [17, 9], [19, 10], [21, 9], [22, 11],
    [21, 13], [18, 14], [16, 13]], CARS[2][1]);
  px(s, 17, 10, LEATHER[2]);
  px(s, 21, 10, LEATHER[2]);
  line(s, 17, 12, 18, 12, COFFEE[0]);
  line(s, 20, 12, 21, 12, COFFEE[0]);
  px(s, 19, 13, CERAMIC[2]);
  line(s, 9, 14, 11, 17, CARS[2][0]);
  line(s, 11, 17, 16, 17, CARS[2][0]);
  line(s, 11, 16, 15, 16, CARS[2][2]);
  for (const [x, y] of [[5, 17], [8, 20], [13, 21], [18, 21], [23, 20], [26, 17]]) {
    line(s, x, y, x + 1, y, VELVET[2]);
  }
}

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

/** Shelf-packs the v2 environment art (tallest first, 1 px gutters) into one atlas with ground anchors. */
function envAtlas(list, width = 1024, name = 'env') {
  const sorted = [...list].sort((a, b) => b.img.h - a.img.h || a.name.localeCompare(b.name));
  let x = 0, y = 0, row = 0;
  const spots = sorted.map(({ img }) => {
    assert(img.w <= width, 'env sprite wider than atlas');
    if (x + img.w > width) { x = 0; y += row + 1; row = 0; }
    const spot = [x, y];
    x += img.w + 1;
    row = Math.max(row, img.h);
    return spot;
  });
  const entry = atlas(name, width, y + row, { anchors: {} });
  // a glow without its own anchor shares its base sprite's (`carE@glow` → `carE/0`)
  const base = (name) => list.find((e) => e.name === name.slice(0, -5) || e.name === name.slice(0, -5) + '/0');
  sorted.forEach(({ name, img, anchor }, i) => {
    place(entry, name, img, ...spots[i]);
    entry.metadata.anchors[name] = anchor ?? (name.endsWith('@glow') ? base(name)?.anchor : null) ?? [img.w >> 1, img.h];
  });
  return entry;
}
const env = ENV.length ? envAtlas(ENV) : null;
const iso = ISO.length ? envAtlas(ISO, 1024, 'iso') : null;

const assets = [
  [ichars, icharNames],
  [chars, characterNames], [icons, iconNames], [tiles, tileNames], [props, propNames],
  [normalPanel, ['panel']], [selectedPanel, ['panel-on']],
  ...(env ? [[env, ENV.map((e) => e.name)]] : []),
  ...(iso ? [[iso, ISO.map((e) => e.name)]] : []),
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
writeIcharContactSheet(chars, iso);
if (env) {
  const sheets = new URL('../docs/contact/', import.meta.url);
  mkdirSync(sheets, { recursive: true });
  writeFileSync(new URL('env.png', sheets), png(contactSheet(env)));
  if (iso) writeFileSync(new URL('iso.png', sheets), png(contactSheet(iso)));
}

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
    if (metadata.cell) assert.deepEqual([w, h], [4 * metadata.frames * metadata.cell[0], metadata.cell[1]], label);
    const cellWidth = metadata.cell?.[0] ?? w;
    for (let cell = x; cell < x + w; cell += cellWidth) {
      let visible = false;
      for (let row = y; row < y + h && !visible; row++) {
        for (let col = cell; col < cell + cellWidth && !visible; col++) {
          visible = rows[row * stride + col * 4 + 4] !== 0;
        }
      }
      assert(visible, label + ' is transparent at x=' + cell);
    if (['gameWall', 'conveyor', 'climbWall'].includes(name)) {
      for (let row = y; row < y + h; row++) {
        const start = row * stride + 1 + x * 4;
        const end = start + (w - 1) * 4;
        assert(rows.subarray(start, start + 4).equals(rows.subarray(end, end + 4)), label);
      }
    }
    if (name === 'climbWall') {
      const top = y * stride + 1 + x * 4;
      const bottom = top + (h - 1) * stride;
      assert(rows.subarray(top, top + w * 4).equals(rows.subarray(bottom, bottom + w * 4)), label);
    }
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

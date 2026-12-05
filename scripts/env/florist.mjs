import { image, px, rect, ellipse, polygon, line, seeded, selSprite, opaque, at, mix } from '../pixel.mjs';
import {
  BRICK, LIMESTONE, SLATE, GLASS, CREAM, WARM_LIGHT as WARM, FOLIAGE as LEAF,
  BLOOM, OAK, BRASS, CHROME, IRON, SOIL, GLINT, INK,
} from './palette.mjs';

// Aubergine oil paint and rose limewash, from cool shadow to warm light.
const PLUM = ['#281928', '#432638', '#613a4e', '#875665', '#ad7780'];
const RENDER = ['#886771', '#ac8286', '#c89d9b', '#deb5aa', '#ecd1ba'];
const WIDTH = 160;
const HEIGHT = 256;
const ANCHOR = [80, 256];

const ramps = [BRICK, LIMESTONE, SLATE, GLASS, CREAM, WARM, LEAF, OAK, BRASS,
  CHROME, IRON, SOIL, PLUM, RENDER, ...Object.values(BLOOM)];
const edgeColors = new Map(ramps.flatMap(ramp =>
  ramp.map(color => [mix(color, INK, 0.55), ramp[0]])));

function standing(w, h, draw, shadow) {
  const sprite = selSprite(w, h, draw, shadow);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!opaque(sprite, x, y)) continue;
      const edge = edgeColors.get(at(sprite, x, y));
      if (edge) px(sprite, x, y, edge);
    }
  }
  return sprite;
}

const font = {
  F: [31, 16, 16, 30, 16, 16, 16], L: [16, 16, 16, 16, 16, 16, 31],
  O: [14, 17, 17, 17, 17, 17, 14], R: [30, 17, 17, 30, 20, 18, 17],
  I: [14, 4, 4, 4, 4, 4, 14], S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4], C: [14, 17, 16, 16, 16, 17, 14],
  M: [17, 27, 21, 17, 17, 17, 17], N: [17, 25, 25, 21, 19, 19, 17],
  G: [14, 17, 16, 23, 17, 17, 14],
};

function letters(s, label, center, y, color, scale = 1, spacing = 1) {
  const stride = 5 * scale + spacing;
  const start = center - Math.floor((label.length * stride - spacing) / 2);
  for (const [i, char] of [...label].entries()) {
    font[char].forEach((bits, row) => {
      for (let col = 0; col < 5; col++) {
        if (bits & (16 >> col)) rect(s, start + i * stride + col * scale, y + row * scale, scale, scale, color);
      }
    });
  }
}

function lip(s, x, y, w, ramp) {
  rect(s, x, y, w, 5, ramp[0]);
  rect(s, x, y, w - 1, 3, ramp[2]);
  rect(s, x, y, w - 2, 1, ramp[4]);
  px(s, x, y + 1, ramp[3]);
}

function panel(s, x, y, w, h) {
  rect(s, x, y, w, h, PLUM[0]);
  rect(s, x + 1, y + 1, w - 2, h - 2, PLUM[1]);
  rect(s, x + 3, y + 3, w - 6, h - 6, PLUM[2]);
  line(s, x + 3, y + 3, x + w - 5, y + 3, PLUM[3]);
  line(s, x + 3, y + 4, x + 3, y + h - 5, PLUM[3]);
  line(s, x + 2, y + h - 2, x + w - 3, y + h - 2, PLUM[3]);
}

function leaf(s, x, y, lit = true) {
  rect(s, x, y + 2, 5, 2, LEAF[1]);
  rect(s, x + 1, y + 1, 5, 2, LEAF[2]);
  rect(s, x, y + 1, 3, 2, LEAF[3]);
  if (lit) line(s, x + 1, y, x + 2, y, LEAF[4]);
}

function blossom(s, x, y, ramp, style = 'rose') {
  if (style === 'sunflower') {
    ellipse(s, x, y, 4, 4, ramp[0]);
    ellipse(s, x - 1, y - 1, 3, 3, ramp[1]);
    line(s, x - 3, y - 2, x - 1, y - 3, ramp[2]);
    rect(s, x - 1, y - 1, 3, 3, OAK[0]);
    px(s, x - 1, y - 1, OAK[2]);
    px(s, x + 2, y + 2, ramp[1]);
  } else if (style === 'tulip') {
    polygon(s, [[x - 3, y - 3], [x - 1, y - 1], [x, y - 3], [x + 1, y - 1],
      [x + 3, y - 3], [x + 2, y + 2], [x, y + 3], [x - 2, y + 2]], ramp[0]);
    rect(s, x - 2, y - 1, 4, 2, ramp[1]);
    line(s, x - 2, y - 2, x - 1, y, ramp[2]);
    px(s, x, y - 2, ramp[1]);
  } else {
    ellipse(s, x, y, 3, 2, ramp[0]);
    rect(s, x - 2, y - 2, 4, 3, ramp[1]);
    line(s, x - 2, y - 2, x, y - 2, ramp[2]);
    px(s, x + 1, y, ramp[2]);
    px(s, x, y - 1, ramp[0]);
  }
}

function bouquet(s, x, y, height, ramp, style) {
  for (const [dx, dy] of [[-5, 4], [5, 3], [0, 0]]) {
    line(s, x + Math.sign(dx) * 2, y + 1, x + dx, y - height + dy, LEAF[2]);
    leaf(s, x + dx - 3, y - height + dy + 4, dx <= 0);
    blossom(s, x + dx, y - height + dy, ramp, style);
  }
}

function pot(s, x, y, w, h, ramp) {
  polygon(s, [[x, y], [x + w, y], [x + w - 2, y + h - 1],
    [x + 2, y + h - 1]], ramp[1]);
  polygon(s, [[x + 1, y + 1], [x + w - 3, y + 1], [x + w - 5, y + h - 2],
    [x + 3, y + h - 2]], ramp[2]);
  line(s, x + 3, y + 2, x + 4, y + h - 2, ramp[3]);
  line(s, x + 3, y + h - 1, x + w - 3, y + h - 1, ramp[0]);
  rect(s, x, y - 1, w + 1, 2, ramp[2]);
  rect(s, x + 1, y - 1, w - 2, 1, ramp[4]);
}

function roof(s) {
  polygon(s, [[14, 48], [70, 24], [91, 5], [31, 28]], SLATE[3]);
  polygon(s, [[70, 24], [91, 5], [151, 29], [135, 48]], SLATE[2]);
  for (let i = 1; i <= 4; i++) {
    const offset = i * 11;
    line(s, 70 - offset, 24 + Math.floor(offset * 0.43), 91 - offset, 5 + Math.floor(offset * 0.4), SLATE[1]);
    line(s, 71 - offset, 24 + Math.floor(offset * 0.43), 92 - offset, 5 + Math.floor(offset * 0.4), SLATE[3]);
    line(s, 70 + offset, 24 + Math.floor(offset * 0.37), 91 + offset, 5 + Math.floor(offset * 0.4), SLATE[1]);
    line(s, 71 + offset, 24 + Math.floor(offset * 0.37), 92 + offset, 5 + Math.floor(offset * 0.4), SLATE[3]);
  }
  line(s, 20, 41, 77, 17, SLATE[2]);
  line(s, 77, 17, 141, 41, SLATE[1]);
  for (const [x, y, dx] of [[29, 35, 12], [49, 36, 9], [55, 26, 14],
    [96, 24, 12], [123, 32, 10], [103, 37, 11]]) {
    const drop = x < 70 ? -5 : 4;
    line(s, x, y, x + dx, y + drop, SLATE[1]);
    line(s, x + 1, y + 1, x + dx, y + drop + 1, SLATE[3]);
  }
  line(s, 70, 24, 91, 5, SLATE[4]);
  polygon(s, [[20, 48], [70, 25], [130, 48]], RENDER[2]);
  polygon(s, [[25, 47], [70, 29], [116, 47]], RENDER[3]);
  line(s, 14, 48, 70, 24, LIMESTONE[4]);
  line(s, 70, 24, 135, 48, LIMESTONE[2]);
  line(s, 15, 49, 70, 26, LIMESTONE[1]);
  line(s, 71, 26, 135, 50, LIMESTONE[0]);
  ellipse(s, 71, 41, 8, 6, LIMESTONE[0]);
  ellipse(s, 70, 40, 7, 5, LIMESTONE[3]);
  ellipse(s, 70, 40, 5, 3, SLATE[1]);
  line(s, 67, 39, 72, 39, SLATE[3]);
  polygon(s, [[108, 25], [125, 25], [133, 31], [117, 31]], SLATE[1]);
  rect(s, 107, 8, 16, 18, BRICK[2]);
  rect(s, 120, 8, 5, 18, BRICK[1]);
  for (const [y, seam] of [[13, 113], [18, 117], [23, 112]]) {
    line(s, 107, y, 124, y, BRICK[1]);
    line(s, 108, y + 1, 113, y + 1, BRICK[3]);
    rect(s, seam, y - 3, 1, 3, BRICK[1]);
  }
  lip(s, 105, 6, 23, LIMESTONE);
  rect(s, 112, 3, 10, 4, BRICK[2]);
  rect(s, 110, 2, 13, 2, BRICK[3]);
  rect(s, 113, 2, 8, 1, BRICK[0]);
}

function wall(s) {
  rect(s, 15, 48, 130, 88, RENDER[1]);
  rect(s, 15, 48, 122, 88, RENDER[3]);
  rect(s, 16, 53, 3, 78, RENDER[4]);
  rect(s, 137, 52, 3, 83, RENDER[2]);
  for (const [x, y, w] of [[22, 60, 14], [72, 73, 11], [119, 88, 12],
    [22, 113, 8], [71, 119, 15], [119, 126, 14], [22, 82, 9]]) {
    line(s, x, y, x + w, y, RENDER[2]);
    line(s, x + 2, y + 1, x + w - 2, y + 1, RENDER[4]);
    rect(s, x + 2, y - 2, 5, 2, RENDER[2]);
    rect(s, x + 5, y + 2, 4, 1, RENDER[2]);
  }
  for (const y of [49, 93, 134]) lip(s, 12, y, 137, LIMESTONE);
  for (const x of [15, 135]) {
    for (const y of [57, 68, 79, 101, 112, 123]) {
      rect(s, x, y, 9, 4, RENDER[2]);
      rect(s, x, y, 8, 1, RENDER[4]);
    }
  }
}

function sash(s, x, y, shutters) {
  const w = 32;
  rect(s, x - 2, y, w + 4, 32, RENDER[1]);
  rect(s, x, y, w, 31, LIMESTONE[1]);
  rect(s, x + 1, y + 1, w - 3, 28, LIMESTONE[4]);
  for (const left of [x + 3, x + 17]) {
    rect(s, left, y + 4, 12, 23, GLASS[0]);
    rect(s, left + 1, y + 5, 10, 21, GLASS[1]);
    polygon(s, [[left + 1, y + 7], [left + 11, y + 5], [left + 5, y + 13], [left + 1, y + 15]], GLASS[2]);
    line(s, left + 2, y + 8, left + 6, y + 6, GLASS[3]);
    line(s, left + 1, y + 16, left + 11, y + 16, LIMESTONE[2]);
  }
  lip(s, x - 4, y - 3, w + 8, LIMESTONE);
  rect(s, x + 13, y - 5, 6, 5, LIMESTONE[3]);
  rect(s, x + 13, y - 5, 5, 1, LIMESTONE[4]);
  lip(s, x - 4, y + 28, w + 8, LIMESTONE);
  rect(s, x + 1, y + 27, w - 2, 5, OAK[1]);
  rect(s, x + 2, y + 28, w - 4, 2, OAK[3]);
  const random = seeded(x * 41 + y);
  for (let i = 1; i < w - 3; i += 4) {
    const top = y + 22 + Math.floor(random() * 3);
    leaf(s, x + i, top);
    if (i % 8 === 1) blossom(s, x + i + 2, top, y < 70 ? BLOOM.pink : BLOOM.white);
  }
  for (const left of [x - 1, x + 16]) {
    rect(shutters, left, y + 2, 17, 30, PLUM[0]);
    rect(shutters, left + 1, y + 3, 15, 28, PLUM[2]);
    for (let row = y + 6; row <= y + 27; row += 3) {
      line(shutters, left + 2, row, left + 14, row, PLUM[1]);
      line(shutters, left + 2, row - 1, left + 13, row - 1, PLUM[3]);
    }
    rect(shutters, left + 1, y + 3, 15, 2, PLUM[3]);
    rect(shutters, left + 1, y + 29, 15, 2, PLUM[3]);
    px(shutters, left + (left < x ? 14 : 3), y + 18, BRASS[3]);
  }
}

function vine(s, points, seed, purple) {
  const random = seeded(seed);
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1];
    const [endX, endY] = points[i];
    line(s, x, y, endX, endY, OAK[1]);
    line(s, x - 1, y, endX - 1, endY, LEAF[1]);
  }
  for (const [i, [x, y]] of points.entries()) {
    if (i % 3 === 0) {
      rect(s, x - 6, y - 2, 10, 4, LEAF[0]);
      leaf(s, x - 7, y - 3);
      leaf(s, x + 2, y - 5, false);
    }
    for (let n = 0; n < 3; n++) {
      const left = x - 5 + n * 3;
      const top = y - 4 + Math.floor(random() * 5);
      leaf(s, left, top, n < 2);
    }
    if (purple && i % 3 !== 1) {
      const ramp = BLOOM.violet;
      rect(s, x - 2, y + 1, 5, 4, ramp[0]);
      rect(s, x - 2, y + 1, 4, 2, ramp[1]);
      rect(s, x, y + 4, 3, 3, ramp[1]);
      line(s, x - 1, y + 2, x, y + 2, ramp[2]);
      px(s, x, y + 5, ramp[2]);
      px(s, x + 1, y + 7, ramp[0]);
    }
  }
}

function basket(s, x, y, ramp, side) {
  const mount = x + side * 9;
  const hook = x - side * 2;
  rect(s, mount - 1, y - 5, 3, 17, IRON[1]);
  line(s, mount, y - 3, hook, y - 3, IRON[3]);
  line(s, mount, y + 7, x + side, y - 2, IRON[2]);
  px(s, mount - 1, y + 5, IRON[4]);
  line(s, hook, y - 2, x - 8, y + 14, IRON[1]);
  line(s, hook, y - 2, x + 6, y + 14, IRON[2]);
  pot(s, x - 10, y + 14, 19, 9, OAK);
  for (let i = -9; i <= 7; i += 4) {
    leaf(s, x + i, y + 9 - Math.abs(i % 3));
    line(s, x + i + 2, y + 12, x + i + 3, y + 24 - Math.abs(i % 4), LEAF[2]);
    leaf(s, x + i, y + 18 + Math.abs(i % 3), i < 4);
    if (i % 3 !== 1) blossom(s, x + i + 1, y + 14 + Math.abs(i % 4), ramp);
  }
  line(s, x - 5, y + 20, x - 7, y + 28, LEAF[2]);
  leaf(s, x - 9, y + 23);
  blossom(s, x - 7, y + 26, ramp);
  line(s, x + 5, y + 19, x + 3, y + 27, LEAF[1]);
  leaf(s, x + 1, y + 24, false);
}

function awning(s) {
  for (let i = 0; i < 7; i++) {
    const ramp = i % 2 ? CREAM : PLUM;
    const left = 13 + i * 6;
    const top = 17 + i * 5;
    polygon(s, [[top, 164], [top + 5, 164], [left + 6, 176], [left, 176]], ramp[2]);
    line(s, top, 164, top + 4, 164, ramp[3]);
    line(s, top, 165, left + 1, 174, ramp[3]);
    rect(s, left, 176, 6, 3, ramp[1]);
    rect(s, left + 1, 179, 4, 2, ramp[0]);
    rect(s, left + 1, 176, 4, 1, ramp[2]);
  }
}

function display(s, glow, closed) {
  rect(s, 14, 169, 41, 62, PLUM[0]);
  rect(s, 17, 175, 35, 54, GLASS[1]);
  rect(s, 17, 175, 35, 9, GLASS[0]);
  rect(s, 19, 189, 32, 27, GLASS[2]);
  polygon(s, [[19, 191], [34, 183], [42, 183], [20, 195]], GLASS[3]);
  line(s, 22, 190, 23, 189, GLINT);
  for (const y of [205, 224]) {
    rect(s, 18, y, 33, 2, OAK[1]);
    rect(s, 18, y, 32, 1, OAK[3]);
  }
  const flowers = image(WIDTH, HEIGHT);
  for (const [x, y, h, color, style, material] of [
    [27, 199, 9, BLOOM.pink, 'tulip', BRICK], [42, 199, 7, BLOOM.white, 'rose', CHROME],
    [27, 218, 11, BLOOM.yellow, 'sunflower', CHROME], [42, 218, 9, BLOOM.violet, 'rose', BRICK],
  ]) {
    bouquet(flowers, x, y, h, color, style);
    pot(flowers, x - 4, y, 9, 6, material);
  }
  for (let y = 182; y < 228; y++) {
    for (let x = 17; x < 52; x++) {
      if (opaque(flowers, x, y)) px(s, x, y, at(flowers, x, y));
      else if (![205, 206, 224, 225].includes(y)) {
        px(glow, x, y, x <= 36 && y >= 184 && y <= 202 ? WARM[3] : WARM[2]);
      }
    }
  }
  rect(s, 16, 181, 1, 47, PLUM[3]);
  lip(s, 13, 228, 43, PLUM);
  panel(s, 15, 235, 39, 15);
  awning(s);

  rect(closed, 17, 181, 35, 47, OAK[2]);
  rect(closed, 18, 183, 33, 43, OAK[3]);
  line(closed, 20, 186, 48, 186, OAK[4]);
  line(closed, 34, 186, 34, 225, OAK[2]);
  line(closed, 35, 186, 35, 225, OAK[4]);
}

function doorway(s, glow) {
  rect(s, 56, 196, 48, 60, PLUM[0]);
  polygon(s, [[56, 196], [61, 201], [61, 247], [56, 252]], PLUM[2]);
  line(s, 56, 198, 56, 249, PLUM[3]);
  rect(s, 61, 200, 37, 47, PLUM[2]);
  rect(s, 63, 201, 33, 29, PLUM[0]);
  for (const x of [64, 81]) {
    rect(s, x, 202, 14, 26, GLASS[1]);
    polygon(s, [[x + 1, 205], [x + 12, 202], [x + 4, 210], [x + 1, 211]], GLASS[2]);
    line(s, x + 2, 205, x + 7, 202, GLASS[3]);
    panel(s, x - 1, 232, 16, 13);
  }
  rect(s, 90, 221, 4, 7, BRASS[0]);
  rect(s, 90, 222, 3, 4, BRASS[3]);
  polygon(s, [[61, 247], [98, 247], [104, 252], [56, 252]], LIMESTONE[2]);
  line(s, 59, 250, 100, 250, LIMESTONE[3]);
  rect(s, 56, 252, 48, 4, LIMESTONE[0]);
  rect(s, 56, 252, 47, 1, LIMESTONE[3]);
  panel(s, 57, 178, 46, 17);
  rect(s, 65, 183, 30, 7, GLASS[1]);
  line(s, 66, 184, 92, 184, GLASS[2]);
  rect(s, 79, 170, 3, 4, BRASS[1]);
  polygon(s, [[77, 173], [83, 173], [86, 177], [74, 177]], BRASS[2]);
  rect(s, 76, 177, 8, 2, WARM[2]);
  rect(glow, 76, 177, 8, 1, WARM[3]);
  rect(glow, 78, 178, 4, 1, WARM[4]);
}

const glow = image(WIDTH, HEIGHT);
const closed = image(WIDTH, HEIGHT);
rect(closed, 61, 207, 39, 27, PLUM[0]);
rect(closed, 60, 206, 39, 26, CREAM[3]);
rect(closed, 61, 207, 37, 24, CREAM[2]);
rect(closed, 77, 204, 6, 4, OAK[4]);
letters(closed, 'COMING', 79, 210, PLUM[0]);
letters(closed, 'SOON', 79, 220, PLUM[0]);
const front = standing(WIDTH, HEIGHT, s => {
  wall(s);
  roof(s);
  lip(s, 12, 49, 137, LIMESTONE);
  for (const y of [59, 102]) for (const x of [32, 91]) sash(s, x, y, closed);
  vine(s, [[17, 136], [21, 127], [23, 118], [19, 108], [22, 99], [19, 91],
    [25, 83], [20, 74], [24, 67], [29, 62]], 64, true);
  vine(s, [[141, 134], [135, 125], [138, 117], [131, 108], [135, 98], [129, 90],
    [134, 81], [131, 73], [137, 64], [132, 56]], 172, true);
  vine(s, [[21, 96], [29, 94], [38, 95], [46, 93]], 74, false);

  rect(s, 10, 142, 140, 111, PLUM[1]);
  rect(s, 144, 162, 6, 90, PLUM[0]);
  lip(s, 8, 137, 144, PLUM);
  rect(s, 12, 143, 136, 18, PLUM[0]);
  rect(s, 14, 144, 132, 15, PLUM[2]);
  rect(s, 17, 145, 126, 13, PLUM[1]);
  letters(s, 'FLORIST', 80, 148, BRASS[0], 1, 3);
  letters(s, 'FLORIST', 80, 147, BRASS[3], 1, 3);
  for (const x of [37, 123]) {
    line(s, x - 10, 151, x + 10, 151, BRASS[1]);
    polygon(s, [[x, 148], [x + 4, 151], [x, 154], [x - 4, 151]], BRASS[2]);
    px(s, x - 1, 150, BRASS[4]);
  }
  lip(s, 9, 160, 142, PLUM);
  panel(s, 106, 168, 39, 82);
  for (const y of [172, 204, 232]) panel(s, 110, y, 31, 15);
  rect(s, 12, 249, 135, 4, LIMESTONE[0]);
  rect(s, 12, 249, 133, 1, LIMESTONE[2]);
  display(s, glow, closed);
  doorway(s, glow);
  basket(s, 14, 179, BLOOM.pink, 1);
  basket(s, 136, 174, BLOOM.violet, -1);
  vine(s, [[143, 231], [137, 223], [142, 216], [137, 208], [140, 200]], 81, false);
  lip(s, 109, 239, 34, PLUM);
  bouquet(s, 119, 226, 15, BLOOM.white, 'rose');
  pot(s, 112, 226, 14, 13, BRICK);
  bouquet(s, 133, 230, 11, BLOOM.pink, 'tulip');
  pot(s, 128, 230, 11, 9, CHROME);
}, [80, 253, 77, 2]);

// The paper layer must sit behind the hanging basket where their silhouettes meet.
const basketMask = image(WIDTH, HEIGHT);
basket(basketMask, 14, 179, BLOOM.pink, 1);
for (let y = 175; y <= 228; y++) {
  for (let x = 12; x <= 53; x++) {
    if (!opaque(basketMask, x, y)) continue;
    const offset = (y * WIDTH + x) * 4;
    closed.data.fill(0, offset, offset + 4);
    glow.data.fill(0, offset, offset + 4);
  }
}

function buckets() {
  return standing(64, 40, s => {
    for (const x of [7, 52]) {
      rect(s, x, 15, 5, 22, OAK[0]);
      rect(s, x, 17, 2, 18, OAK[2]);
    }
    lip(s, 5, 19, 53, OAK);
    for (const [x, h, ramp, style] of [[16, 12, BLOOM.pink, 'tulip'],
      [32, 13, BLOOM.yellow, 'sunflower'], [48, 11, BLOOM.pink, 'rose']]) {
      bouquet(s, x, 18, h, ramp, style);
      pot(s, x - 6, 16, 12, 9, CHROME);
    }
    polygon(s, [[8, 26], [57, 26], [61, 32], [3, 32]], OAK[3]);
    line(s, 8, 27, 57, 27, OAK[4]);
    lip(s, 3, 32, 58, OAK);
    for (const [x, ramp, style] of [[14, BLOOM.violet, 'tulip'], [32, BLOOM.white, 'rose'], [50, BLOOM.yellow, 'tulip']]) {
      bouquet(s, x, 28, 7, ramp, style);
      pot(s, x - 6, 27, 12, 9, CHROME);
    }
  }, [32, 37, 30, 2]);
}

function wheel(s, x, y, r) {
  ellipse(s, x, y, r, r, IRON[0]);
  ellipse(s, x, y, r - 1, r - 1, OAK[1]);
  ellipse(s, x, y, r - 3, r - 3, OAK[0]);
  for (const [dx, dy] of [[0, -r + 2], [-r + 2, 0], [r - 2, 0], [0, r - 2]]) {
    line(s, x, y, x + dx, y + dy, OAK[3]);
  }
  ellipse(s, x, y, 2, 2, IRON[2]);
  px(s, x - 1, y - 1, CHROME[2]);
  line(s, x - 3, y - r + 2, x, y - r + 1, OAK[4]);
}

function cart() {
  return standing(60, 48, s => {
    wheel(s, 40, 36, 7);
    line(s, 42, 31, 55, 24, OAK[0]);
    line(s, 42, 30, 55, 23, OAK[3]);
    rect(s, 53, 22, 5, 3, IRON[2]);
    polygon(s, [[14, 22], [46, 22], [40, 30], [7, 30]], OAK[0]);
    for (const [x, h, ramp, style] of [[17, 13, BLOOM.white, 'rose'],
      [28, 21, BLOOM.yellow, 'sunflower'], [39, 16, BLOOM.pink, 'tulip']]) {
      bouquet(s, x, 25, h - 2, ramp, style);
    }
    rect(s, 8, 27, 33, 10, OAK[2]);
    rect(s, 8, 27, 33, 2, OAK[4]);
    rect(s, 8, 32, 33, 1, OAK[1]);
    rect(s, 8, 33, 32, 1, OAK[3]);
    polygon(s, [[41, 27], [47, 22], [47, 32], [41, 37]], OAK[1]);
    line(s, 41, 27, 47, 22, OAK[3]);
    line(s, 11, 34, 11, 43, OAK[0]);
    line(s, 12, 35, 12, 42, OAK[2]);
    px(s, 11, 30, BRASS[3]);
    px(s, 38, 30, BRASS[2]);
    wheel(s, 29, 36, 9);
  }, [32, 45, 26, 2]);
}

function topiary() {
  return standing(20, 40, s => {
    rect(s, 9, 19, 3, 10, OAK[1]);
    rect(s, 9, 20, 1, 8, OAK[3]);
    ellipse(s, 10, 14, 7, 10, LEAF[0]);
    ellipse(s, 9, 13, 6, 9, LEAF[2]);
    ellipse(s, 8, 10, 4, 6, LEAF[3]);
    for (const [x, y] of [[7, 4], [4, 8], [8, 9], [5, 12], [9, 14], [6, 17], [10, 19]]) {
      leaf(s, x, y, x < 9);
    }
    line(s, 6, 8, 7, 7, LEAF[5]);
    ellipse(s, 10, 28, 7, 2, SOIL[0]);
    pot(s, 3, 28, 14, 10, BRICK);
    line(s, 6, 33, 12, 33, BRICK[1]);
    line(s, 6, 34, 10, 34, BRICK[3]);
  }, [10, 37, 9, 2]);
}

export const art = [
  { name: 'floristFront', img: front, anchor: ANCHOR },
  { name: 'floristFront@glow', img: glow, anchor: ANCHOR },
  { name: 'floristFront/closed', img: closed, anchor: ANCHOR },
  { name: 'flowerBuckets', img: buckets(), anchor: [32, 38] },
  { name: 'flowerCart', img: cart(), anchor: [30, 46] },
  { name: 'pottedTopiary', img: topiary(), anchor: [10, 38] },
];

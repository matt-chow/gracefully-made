import { at, blit, ellipse, image, line, mix, opaque, polygon, px, rect, seeded, selSprite } from '../pixel.mjs';
import {
  AWNING_RED, BRASS, BRICK_BROWN as SHINGLE, CAR_PAINT, CREAM, FABRIC_TEAL as TEAL,
  GLASS, GLINT, GRANITE, INK, IRON, LIMESTONE, OAK, SANDSTONE, WARM_LIGHT as WARM,
} from './palette.mjs';

const MUSTARD = CAR_PAINT[2];
const PINE = CAR_PAINT[1];
const WIDTH = 288;
const HEIGHT = 256;
const anchor = [144, 256];
const glow = image(WIDTH, HEIGHT);

const font = {
  A: [14, 17, 17, 31, 17, 17, 17], C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [7, 2, 2, 2, 2, 2, 7], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 17, 17, 17, 17], N: [17, 25, 25, 21, 19, 19, 17],
  O: [14, 17, 17, 17, 17, 17, 14], S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
};

function lettering(s, text, center, y, scale, color, lower = color) {
  const width = [...text].reduce((sum, letter) => sum + (letter === 'I' || letter === ' ' ? 4 : 6), 0) - 1;
  let x = center - Math.floor(width * scale / 2);
  for (const letter of text) {
    const columns = letter === 'I' ? 3 : 5;
    font[letter]?.forEach((bits, row) => {
      for (let col = 0; col < columns; col++) {
        if (bits & (1 << (columns - col - 1))) {
          rect(s, x + col * scale, y + row * scale, scale, scale, row < 4 ? color : lower);
        }
      }
    });
    x += (letter === ' ' ? 4 : columns + 1) * scale;
  }
}

function moulding(s, x, y, w, ramp) {
  rect(s, x, y, w, 5, ramp[0]);
  rect(s, x, y, w - 1, 3, ramp[2]);
  rect(s, x, y, w - 3, 1, ramp.at(-1));
  px(s, x, y + 1, ramp[3]);
}

function panel(s, x, y, w, h, ramp) {
  rect(s, x, y, w, h, ramp[0]);
  rect(s, x + 1, y + 1, w - 2, h - 2, ramp[2]);
  rect(s, x + 2, y + 2, w - 5, 1, ramp[1]);
  rect(s, x + 2, y + 3, 1, h - 6, ramp[1]);
  rect(s, x + 3, y + h - 3, w - 5, 1, ramp[3]);
}

function clapboard(s, x, y, w, h) {
  const random = seeded(214);
  rect(s, x, y, w, h, TEAL[0]);
  for (let row = 0; row * 6 < h; row++) {
    const top = y + row * 6;
    const depth = Math.min(6, y + h - top);
    rect(s, x, top, w - 1, depth - 1, TEAL[1]);
    rect(s, x, top, w - 9, Math.min(depth, 3), TEAL[2]);
    const joint = x + 12 + Math.floor(random() * (w - 24));
    rect(s, joint, top + 1, 1, Math.min(3, depth - 1), TEAL[0]);
    rect(s, joint + 1, top + 2, 5, 1, TEAL[3]);
    const grain = x + 5 + Math.floor(random() * (w - 24));
    rect(s, grain, top + 2, 9 + (row % 3) * 3, 1, TEAL[1]);
    rect(s, x + 1, top, 5, 1, TEAL[3]);
  }
}

function roof(s) {
  const random = seeded(72);
  // The wide front pitch recedes to a ridge, with a cross gable in front.
  for (let y = 9; y < 55; y++) {
    const left = 7 + Math.ceil((55 - y) * 0.55);
    const right = 280 - Math.ceil((55 - y) * 0.39);
    rect(s, left, y, right - left + 1, SHINGLE[2]);
  }
  for (let row = 0; row < 7; row++) {
    const y = 10 + row * 6;
    const left = 8 + Math.ceil((55 - y) * 0.55);
    const right = 279 - Math.ceil((55 - y) * 0.39);
    for (let x = left - (row % 2) * 6; x < right; x += 12) {
      const start = Math.max(left, x);
      const width = Math.min(x + 11, right) - start;
      const tone = random();
      rect(s, start, y, width, 4, SHINGLE[tone < 0.22 || x > 224 ? 2 : 3]);
      rect(s, start + 1, y + 3, width - 1, 1, SHINGLE[2]);
      rect(s, start, y + 4, width, 1, SHINGLE[1]);
      if (tone > 0.75) rect(s, start, y, Math.min(width, 5), 1, SHINGLE[4]);
    }
  }
  line(s, 32, 9, 262, 9, SHINGLE[4]);
  line(s, 32, 10, 261, 10, SHINGLE[3]);
  polygon(s, [[262, 10], [281, 54], [273, 54], [254, 14]], SHINGLE[1]);
  line(s, 31, 12, 8, 53, SHINGLE[4]);
  polygon(s, [[52, 26], [70, 25], [92, 34], [68, 35]], SHINGLE[1]);
  rect(s, 51, 10, 18, 17, SHINGLE[3]);
  rect(s, 65, 10, 5, 17, SHINGLE[1]);
  for (const [y, joint] of [[15, 59], [19, 55], [23, 61]]) {
    line(s, 51, y, 69, y, SHINGLE[1]);
    rect(s, joint, y + 1, 1, 3, SHINGLE[1]);
    rect(s, 52, y + 1, 3, 1, SHINGLE[4]);
  }
  moulding(s, 49, 7, 23, LIMESTONE);
  rect(s, 55, 3, 10, 5, SHINGLE[2]);
  rect(s, 54, 3, 12, 2, SHINGLE[4]);
  rect(s, 56, 3, 7, 1, SHINGLE[0]);
  moulding(s, 4, 53, 280, LIMESTONE);
  rect(s, 9, 58, 270, 7, LIMESTONE[1]);
  for (let x = 14; x < 277; x += 13) {
    rect(s, x, 58, 6, 5, LIMESTONE[0]);
    rect(s, x, 58, 4, 3, LIMESTONE[3]);
  }

  // Each course is clipped to the triangular clapboard face.
  polygon(s, [[86, 61], [143, 11], [202, 61]], TEAL[0]);
  for (let y = 17; y < 61; y++) {
    const left = 143 - Math.floor((y - 11) * 57 / 50);
    const right = 143 + Math.floor((y - 11) * 59 / 50);
    const course = (y - 17) % 5;
    rect(s, left + 2, y, right - left - 3, 1, TEAL[[2, 2, 1, 1, 0][course]]);
  }
  polygon(s, [[78, 59], [143, 3], [210, 59], [204, 62], [143, 11], [84, 63]], SHINGLE[0]);
  line(s, 79, 58, 143, 4, SHINGLE[4]);
  line(s, 143, 4, 209, 59, SHINGLE[3]);
  line(s, 82, 60, 143, 8, LIMESTONE[4]);
  line(s, 143, 8, 206, 61, LIMESTONE[2]);
  roundWindow(s, 143, 43, 13, true);
  moulding(s, 85, 61, 118, LIMESTONE);
}

function roundWindow(s, x, y, radius, attic) {
  ellipse(s, x + 1, y + 1, radius, radius, attic ? TEAL[0] : PINE[0]);
  ellipse(s, x, y, radius, radius, LIMESTONE[1]);
  ellipse(s, x - 1, y - 1, radius - 1, radius - 1, LIMESTONE[4]);
  ellipse(s, x, y, radius - 3, radius - 3, GLASS[1]);
  line(s, x - radius + 5, y - 2, x - 2, y - radius + 5, GLASS[3]);
  if (attic) {
    ellipse(glow, x, y, radius - 3, radius - 3, WARM[1]);
    ellipse(glow, x - 1, y + 1, radius - 6, radius - 6, WARM[2]);
    rect(glow, x - radius + 3, y, 2 * radius - 5, 1, '#00000000');
    rect(glow, x, y - radius + 3, 1, 2 * radius - 5, '#00000000');
    line(s, x - radius + 3, y, x + radius - 3, y, LIMESTONE[2]);
    line(s, x, y - radius + 3, x, y + radius - 3, LIMESTONE[3]);
  }
}

function sash(s, x, lit) {
  for (const sx of [x - 16, x + 43]) {
    rect(s, sx + 2, 77, 14, 46, TEAL[0]);
    rect(s, sx, 75, 14, 45, MUSTARD[1]);
    rect(s, sx + 1, 76, 11, 42, MUSTARD[2]);
    rect(s, sx + 1, 76, 1, 42, MUSTARD[4]);
    for (const top of [79, 99]) {
      for (let y = top; y < top + 15; y += 3) {
        rect(s, sx + 3, y, 8, 1, MUSTARD[3]);
        rect(s, sx + 3, y + 1, 8, 1, MUSTARD[1]);
      }
    }
    for (const y of [80, 113]) rect(s, sx + (sx < x ? 9 : 0), y, 5, 2, BRASS[0]);
  }
  rect(s, x - 2, 73, 46, 50, TEAL[0]);
  rect(s, x, 73, 42, 47, LIMESTONE[2]);
  rect(s, x + 1, 74, 39, 44, LIMESTONE[4]);
  for (const [left, width] of [[x + 4, 16], [x + 22, 15]]) {
    for (const [top, height] of [[77, 17], [97, 18]]) {
      rect(s, left, top, width, height, GLASS[1]);
      const edge = left === x + 4 ? left : left + width - 1;
      const facing = left === x + 4 ? 1 : -1;
      const curtain = [[edge, top], [edge + facing * 7, top],
        [edge + facing * 4, top + height - 3], [edge, top + height]];
      polygon(s, curtain, lit ? CREAM[2] : LIMESTONE[1]);
      line(s, edge + facing * 3, top + 1, edge + facing, top + height - 3, LIMESTONE[3]);
      line(s, left + 5, top + 8, left + 11, top + 2, GLASS[2]);
      if (lit) {
        rect(glow, left, top, width, height, WARM[2]);
        polygon(glow, curtain, WARM[3]);
        rect(glow, left + width - 1, top, 1, height, WARM[1]);
      }
    }
  }
  moulding(s, x - 4, 70, 50, LIMESTONE);
  moulding(s, x - 4, 116, 50, LIMESTONE);
  rect(s, x + 3, 94, 35, 1, LIMESTONE[1]);
}

function balcony(front) {
  const s = image(WIDTH, HEIGHT);
  for (const x of [171, 239]) {
    polygon(s, [[x, 125], [x + 7, 125], [x + 6, 136], [x + 2, 139]], TEAL[0]);
    line(s, x + 1, 126, x + 3, 135, LIMESTONE[1]);
  }
  rect(s, 166, 124, 85, 8, TEAL[0]);
  moulding(s, 165, 123, 86, LIMESTONE);
  for (let x = 169; x < 249; x += 8) {
    rect(s, x, 110, 2, 14, IRON[1]);
    px(s, x, 112, IRON[3]);
    px(s, x - 1, 117, IRON[2]);
  }
  rect(s, 165, 109, 86, 3, IRON[1]);
  rect(s, 165, 109, 85, 1, IRON[3]);
  for (const x of [166, 248]) {
    rect(s, x, 106, 3, 18, IRON[1]);
    rect(s, x, 106, 2, 3, IRON[3]);
  }
  const cord = [[168, 111], [184, 117], [201, 120], [216, 119], [233, 116], [249, 110]];
  for (let i = 1; i < cord.length; i++) line(s, ...cord[i - 1], ...cord[i], CREAM[1]);
  for (const [x, y, tilt, ramp] of [
    [174, 113, 0, AWNING_RED], [187, 117, 1, MUSTARD], [200, 119, 2, CREAM],
    [214, 118, 3, PINE], [228, 116, 4, AWNING_RED], [239, 113, 5, MUSTARD],
  ]) {
    polygon(s, [[x, y], [x + 9, y + 1 - Math.floor(tilt / 2)],
      [x + 3 + tilt, y + 9], [x + 2, y + 4]], ramp[2]);
    line(s, x + 1, y + 1, x + 3 + tilt, y + 7, ramp[3]);
  }
  for (let y = 106; y < 139; y++) {
    for (let x = 165; x < 251; x++) {
      if (!opaque(s, x, y)) continue;
      const offset = (y * WIDTH + x) * 4;
      glow.data.fill(0, offset, offset + 4);
    }
  }
  blit(front, s);
}

const meepleShape = [[7, 0], [12, 0], [15, 3], [15, 7], [13, 9], [19, 12],
  [22, 15], [20, 18], [15, 17], [17, 23], [16, 25], [11, 25], [9, 21],
  [7, 25], [2, 25], [1, 23], [3, 17], [-2, 18], [-4, 15], [-1, 12],
  [6, 9], [4, 7], [4, 3]];

function meeple(s, x, y, scale, color) {
  polygon(s, meepleShape.map(([dx, dy]) => [
    x + Math.round(dx * scale), y + Math.round(dy * scale),
  ]), color);
}

function die(s, x, y, size, cutout = false) {
  const depth = Math.floor(size / 4);
  const face = cutout ? TEAL[0] : CREAM[3];
  const side = cutout ? MUSTARD[2] : CREAM[1];
  polygon(s, [[x, y + depth], [x + depth, y], [x + size + depth, y],
    [x + size, y + depth]], cutout ? MUSTARD[1] : GLINT);
  polygon(s, [[x + size, y + depth], [x + size + depth, y], [x + size + depth, y + size],
    [x + size, y + size + depth]], side);
  rect(s, x, y + depth, size, size, face);
  const pip = cutout ? MUSTARD[3] : WALNUT_COLOR;
  const inset = Math.max(1, Math.floor(size / 4));
  const near = inset;
  const far = size - 1 - inset;
  const mid = Math.floor(size / 2);
  const dot = size > 12 ? 2 : 1;
  for (const [dx, dy] of [[near, near], [far, near], [mid, mid], [near, far], [far, far]]) {
    rect(s, x + dx, y + depth + dy, dot, dot, pip);
  }
  px(s, x + mid + depth, y + 1, cutout ? TEAL[0] : CREAM[0]);
  px(s, x + size + 1, y + depth + mid, cutout ? MUSTARD[1] : CREAM[0]);
}

const WALNUT_COLOR = OAK[0];

function fascia(s) {
  moulding(s, 7, 138, 274, LIMESTONE);
  rect(s, 7, 143, 274, 29, TEAL[0]);
  rect(s, 12, 144, 264, 25, MUSTARD[1]);
  rect(s, 13, 144, 261, 1, MUSTARD[3]);
  rect(s, 16, 146, 256, 20, TEAL[1]);
  rect(s, 17, 147, 254, 1, TEAL[2]);
  moulding(s, 8, 170, 272, LIMESTONE);
  for (let x = 20; x <= 268; x += 8) {
    for (const y of [145, 168]) {
      if (x >= 44 && x <= 60) continue;
      rect(s, x, y, 2, 2, BRASS[1]);
      px(s, x, y, CREAM[3]);
      px(glow, x, y, WARM[4]);
      px(glow, x + 1, y, WARM[3]);
    }
  }
  lettering(s, 'GAME NIGHT', 145, 151, 2, TEAL[0]);
  lettering(s, 'GAME NIGHT', 144, 150, 2, CREAM[3], MUSTARD[4]);
  meeple(s, 45, 144, 1, TEAL[0]);
  meeple(s, 43, 142, 1, OAK[1]);
  meeple(s, 42, 141, 0.94, OAK[3]);
  line(s, 49, 143, 53, 143, OAK[4]);
  line(s, 46, 153, 42, 155, OAK[4]);
  line(s, 46, 157, 55, 157, OAK[2]);
  line(s, 47, 160, 54, 160, OAK[2]);
  die(s, 230, 146, 15, true);
  for (const x of [80, 207]) {
    line(s, x - 5, 157, x + 5, 157, BRASS[2]);
    polygon(s, [[x, 154], [x + 3, 157], [x, 160], [x - 3, 157]], MUSTARD[3]);
  }
}

function door(s) {
  rect(s, 120, 196, 48, 60, TEAL[0]);
  polygon(s, [[121, 197], [127, 201], [127, 248], [121, 254]], PINE[1]);
  rect(s, 127, 200, 35, 50, PINE[2]);
  rect(s, 128, 201, 33, 1, PINE[4]);
  rect(s, 128, 202, 1, 44, PINE[3]);
  rect(s, 160, 202, 2, 47, PINE[1]);
  for (const x of [135, 143, 151, 157]) {
    rect(s, x, 202, 1, 45, PINE[1]);
    rect(s, x + 1, 224, 1, 6, PINE[3]);
  }
  roundWindow(s, 144, 215, 10, false);
  panel(s, 131, 232, 25, 14, PINE);
  rect(s, 156, 226, 4, 6, BRASS[0]);
  rect(s, 156, 226, 3, 2, BRASS[3]);
  px(s, 156, 226, GLINT);
  for (const y of [207, 243]) rect(s, 128, y, 2, 3, BRASS[1]);
  polygon(s, [[127, 249], [162, 249], [168, 254], [120, 254]], LIMESTONE[1]);
  rect(s, 120, 254, 48, 1, LIMESTONE[3]);
  rect(s, 120, 255, 48, 1, LIMESTONE[0]);
}

function glass(s, x, y, w, h) {
  rect(s, x, y, w, h, GLASS[1]);
  rect(s, x, y, w, 3, GLASS[0]);
  polygon(s, [[x + 1, y + 19], [x + 21, y + 8], [x + w - 1, y + 8],
    [x + w - 1, y + h - 5], [x + 1, y + h - 5]], GLASS[2]);
  line(s, x + 3, y + 16, x + 15, y + 9, GLASS[3]);
  line(s, x + 4, y + 15, x + 5, y + 14, GLINT);
}

const bayLeft = [[26, 181], [40, 186], [40, 224], [26, 220]];
const bayRight = [[100, 186], [112, 181], [112, 220], [100, 224]];

function gameBox(s, x, y, w, h, ramp) {
  rect(s, x, y, w, h, ramp[1]);
  rect(s, x + 1, y, w - 2, 1, ramp[3]);
  rect(s, x + 1, y + 1, w - 4, h - 2, ramp[2]);
  rect(s, x + 3, y + 2, 6, 1, CREAM[3]);
  rect(s, x + w - 5, y + 2, 2, 2, ramp[3]);
}

function bay(s) {
  polygon(s, [[20, 177], [42, 172], [97, 172], [118, 177], [101, 185], [39, 185]], TEAL[2]);
  line(s, 23, 177, 42, 173, TEAL[3]);
  for (const x of [44, 58, 73, 88]) line(s, x, 173, x - 2, 182, TEAL[1]);
  polygon(s, [[20, 177], [39, 183], [101, 183], [118, 177], [118, 229],
    [101, 247], [39, 247], [20, 229]], LIMESTONE[0]);
  polygon(s, [[21, 178], [41, 184], [41, 244], [21, 229]], LIMESTONE[3]);
  polygon(s, [[98, 183], [117, 178], [117, 229], [98, 244]], LIMESTONE[1]);
  rect(s, 39, 183, 63, 64, LIMESTONE[3]);
  rect(s, 39, 184, 62, 1, LIMESTONE[4]);
  polygon(s, bayLeft, GLASS[2]);
  polygon(s, bayRight, GLASS[0]);
  line(s, 28, 197, 37, 191, GLASS[3]);
  line(s, 101, 201, 110, 195, GLASS[2]);
  glass(s, 42, 187, 56, 37);
  rect(s, 42, 222, 56, 2, OAK[3]);
  gameBox(s, 43, 216, 24, 6, AWNING_RED);
  gameBox(s, 45, 210, 22, 6, PINE);
  gameBox(s, 47, 204, 18, 6, MUSTARD);
  meeple(s, 72, 207, 0.6, AWNING_RED[1]);
  meeple(s, 71, 206, 0.6, AWNING_RED[3]);
  die(s, 87, 213, 8);
  die(s, 84, 205, 6);
  rect(s, 69, 187, 2, 16, LIMESTONE[2]);
  line(s, 69, 188, 69, 202, LIMESTONE[4]);
  moulding(s, 37, 224, 67, LIMESTONE);
  line(s, 20, 220, 37, 224, LIMESTONE[4]);
  line(s, 104, 224, 118, 219, LIMESTONE[2]);
  panel(s, 42, 231, 26, 13, TEAL);
  panel(s, 72, 231, 26, 13, TEAL);
  line(s, 24, 226, 36, 230, LIMESTONE[2]);
  line(s, 24, 227, 36, 231, LIMESTONE[4]);
  line(s, 105, 231, 114, 226, LIMESTONE[0]);
  moulding(s, 37, 245, 67, LIMESTONE);
  for (const x of [51, 86]) {
    rect(s, x, 188, 3, 4, BRASS[1]);
    polygon(s, [[x, 191], [x + 3, 191], [x + 6, 195], [x - 3, 195]], BRASS[2]);
    rect(s, x - 3, 195, 9, 1, WARM[2]);
    rect(glow, x - 3, 195, 9, 1, WARM[4]);
  }
  // The display glass transmits the warm interior light. The games, shelf
  // and mullion retain their own colors through the additive night pass.
  for (let y = 196; y < 222; y++) {
    for (let x = 42; x < 98; x++) {
      const color = at(s, x, y);
      if (!GLASS.includes(color)) continue;
      const nearLamp = y < 207 && Math.min(Math.abs(x - 52), Math.abs(x - 87)) < 7;
      px(glow, x, y, nearLamp ? WARM[2] : WARM[1]);
    }
  }
}

function rightDisplay(s) {
  rect(s, 178, 180, 85, 71, TEAL[0]);
  rect(s, 181, 181, 79, 47, LIMESTONE[4]);
  for (const x of [184, 222]) {
    glass(s, x, 184, 35, 40);
    rect(s, x, 193, 35, 2, LIMESTONE[2]);
    panel(s, x, 231, 35, 15, TEAL);
  }
  rect(s, 185, 216, 71, 2, OAK[1]);
  gameBox(s, 192, 210, 21, 6, PINE);
  gameBox(s, 227, 210, 21, 6, AWNING_RED);
  gameBox(s, 230, 204, 18, 6, MUSTARD);
  moulding(s, 178, 224, 85, LIMESTONE);
}

const outlineRamps = [TEAL, LIMESTONE, GRANITE, OAK, SHINGLE, MUSTARD, IRON, GLASS];
const outlineColors = new Map(outlineRamps.flatMap(ramp =>
  ramp.map(color => [mix(color, INK, 0.55), ramp[0]])));

function standingSprite(w, h, draw, shadow) {
  const sprite = selSprite(w, h, draw, shadow);
  // Match the reference's material-colored top and left outlines.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!opaque(sprite, x, y)) continue;
      const color = outlineColors.get(at(sprite, x, y));
      if (color) px(sprite, x, y, color);
    }
  }
  return sprite;
}

const front = standingSprite(WIDTH, HEIGHT, s => {
  clapboard(s, 9, 55, 270, 92);
  for (const x of [9, 272]) {
    rect(s, x, 63, 7, 76, LIMESTONE[1]);
    rect(s, x, 63, 4, 75, LIMESTONE[3]);
    rect(s, x, 64, 1, 73, LIMESTONE[4]);
  }
  rect(s, 16, 65, 256, 4, TEAL[0]);
  roof(s);
  sash(s, 56, false);
  sash(s, 187, true);
  balcony(s);
  rect(s, 9, 172, 270, 82, TEAL[1]);
  rect(s, 9, 249, 270, 5, LIMESTONE[0]);
  rect(s, 11, 250, 266, 2, LIMESTONE[2]);
  for (const x of [11, 116, 166, 267]) {
    rect(s, x, 174, 10, 75, LIMESTONE[1]);
    rect(s, x, 175, 7, 72, LIMESTONE[3]);
    rect(s, x + 1, 176, 1, 69, LIMESTONE[4]);
    rect(s, x + 4, 180, 1, 60, LIMESTONE[2]);
    moulding(s, x - 1, 245, 12, LIMESTONE);
  }
  rect(s, 120, 175, 48, 21, TEAL[0]);
  rect(s, 122, 179, 44, 12, GLASS[1]);
  line(s, 124, 179, 163, 179, GLASS[2]);
  for (const x of [135, 152]) rect(s, x, 179, 1, 12, LIMESTONE[2]);
  moulding(s, 119, 192, 50, LIMESTONE);
  rightDisplay(s);
  bay(s);
  door(s);
  fascia(s);
}, [148, 254, 137, 1]);

function paper(s, x, y, w, h) {
  rect(s, x, y, w, h, SANDSTONE[2]);
  rect(s, x, y, w, 2, SANDSTONE[1]);
  polygon(s, [[x + 2, y + 2], [x + w - 4, y + 2], [x + w - 12, y + 10],
    [x + 6, y + h - 1], [x + 2, y + h - 1]], SANDSTONE[3]);
  line(s, x + 4, y + h - 4, x + w - 2, y + h - 5, SANDSTONE[1]);
  if (h > 12) {
    line(s, x + 6, y + 5, x + 8, y + 9, SANDSTONE[1]);
    line(s, x + 8, y + 9, x + 8, y + 13, CREAM[1]);
    line(s, x + w - 11, y + h - 7, x + w - 5, y + h - 9, SANDSTONE[3]);
  }
  for (const [tx, ty] of [[x + 2, y + 2], [x + w - 7, y + h - 4]]) {
    line(s, tx, ty + 2, tx + 4, ty, CREAM[2]);
  }
}

const closed = image(WIDTH, HEIGHT);
polygon(closed, bayLeft, SANDSTONE[2]);
polygon(closed, bayRight, SANDSTONE[1]);
line(closed, 28, 184, 37, 188, SANDSTONE[3]);
line(closed, 101, 190, 110, 186, SANDSTONE[2]);
paper(closed, 42, 187, 56, 37);
rect(closed, 49, 189, 43, 34, OAK[1]);
rect(closed, 48, 188, 43, 34, CREAM[3]);
rect(closed, 48, 188, 43, 2, MUSTARD[3]);
lettering(closed, 'COMING', 69, 192, 1, TEAL[0]);
lettering(closed, 'SOON', 69, 201, 1, TEAL[0]);
die(closed, 65, 211, 8);
px(closed, 49, 190, MUSTARD[1]);
px(closed, 89, 190, MUSTARD[1]);
for (const x of [184, 222]) {
  paper(closed, x, 184, 35, 9);
  paper(closed, x, 195, 35, 29);
}
ellipse(closed, 144, 215, 7, 7, GLASS[0]);
line(closed, 140, 213, 143, 210, GLASS[2]);
line(closed, 132, 226, 144, 219, BRASS[2]);
line(closed, 144, 219, 156, 226, BRASS[1]);
rect(closed, 125, 226, 39, 12, OAK[0]);
rect(closed, 125, 225, 38, 11, AWNING_RED[1]);
rect(closed, 126, 225, 36, 1, AWNING_RED[3]);
lettering(closed, 'CLOSED', 144, 227, 1, CREAM[3]);

function gameSign() {
  return standingSprite(30, 40, s => {
    polygon(s, [[17, 5], [23, 7], [27, 35], [24, 36], [18, 25]], OAK[0]);
    line(s, 22, 12, 25, 33, OAK[2]);
    rect(s, 7, 29, 16, 3, OAK[0]);
    polygon(s, [[7, 4], [22, 4], [24, 36], [20, 36], [19, 32], [8, 32],
      [7, 37], [3, 37]], OAK[1]);
    polygon(s, [[8, 5], [21, 5], [22, 30], [5, 30]], OAK[3]);
    polygon(s, [[9, 7], [19, 7], [21, 28], [7, 28]], IRON[1]);
    line(s, 7, 5, 4, 35, OAK[4]);
    line(s, 8, 4, 21, 4, OAK[4]);
    meeple(s, 9, 10, 0.45, CREAM[2]);
    line(s, 11, 11, 14, 11, CREAM[3]);
    rect(s, 10, 23, 8, 1, CREAM[1]);
    rect(s, 12, 25, 4, 1, MUSTARD[3]);
    px(s, 6, 30, BRASS[2]);
    px(s, 21, 30, BRASS[2]);
  }, [15, 37, 13, 2]);
}

function stoneBase(s, x, y, width, height) {
  polygon(s, [[x - 3, y], [x + width + 3, y], [x + width, y + 5],
    [x + width, y + height - 2], [x + width + 2, y + height],
    [x - 2, y + height], [x, y + height - 2], [x, y + 5]], GRANITE[0]);
  rect(s, x + 1, y + 3, width - 3, height - 4, GRANITE[2]);
  rect(s, x + 1, y + 4, 2, height - 6, GRANITE[3]);
  rect(s, x - 1, y + height - 2, width + 1, 1, GRANITE[3]);
}

function stool(s, x, y) {
  stoneBase(s, x - 3, y + 1, 7, 11);
  ellipse(s, x, y + 2, 8, 4, GRANITE[1]);
  ellipse(s, x, y, 8, 4, GRANITE[3]);
  ellipse(s, x - 1, y - 1, 6, 2, GRANITE[4]);
  line(s, x - 5, y + 2, x - 2, y + 2, GRANITE[2]);
}

function chessPiece(s, x, y, tall, dark) {
  const ramp = dark ? IRON : LIMESTONE;
  rect(s, x - 1, y, 3, 1, ramp[0]);
  rect(s, x, y - 2, 1, 2, ramp[2]);
  px(s, x, y - 3, ramp[3]);
  if (tall) {
    rect(s, x - 1, y - 3, 3, 1, ramp[2]);
    px(s, x, y - 4, ramp[3]);
    px(s, x, y - 5, ramp[3]);
  }
}

function outdoorChess() {
  return standingSprite(64, 44, s => {
    stool(s, 51, 23);
    stoneBase(s, 26, 16, 12, 24);
    polygon(s, [[10, 12], [50, 12], [50, 17], [44, 23], [8, 23], [6, 20], [6, 16]], GRANITE[0]);
    polygon(s, [[14, 7], [50, 7], [52, 10], [44, 20], [6, 20], [6, 16]], GRANITE[3]);
    line(s, 14, 7, 49, 7, GRANITE[4]);
    line(s, 7, 20, 43, 20, GRANITE[4]);
    line(s, 7, 21, 43, 21, GRANITE[2]);
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        rect(s, 19 - row + col * 3, 8 + row + Math.floor(row / 2), 3, row % 2 ? 2 : 1,
          (row + col) % 2 ? IRON[2] : CREAM[3]);
      }
    }
    for (const [x, y, tall, dark] of [
      [23, 10, false, true], [29, 10, true, true], [37, 11, true, true],
      [20, 17, true, false], [26, 17, false, false], [32, 18, true, false],
    ]) chessPiece(s, x, y, tall, dark);
    line(s, 16, 22, 22, 22, GRANITE[1]);
    px(s, 28, 31, GRANITE[4]);
    line(s, 33, 35, 36, 35, GRANITE[1]);
    stool(s, 11, 29);
  }, [34, 40, 29, 3]);
}

export const art = [
  { name: 'boardgameFront', img: front, anchor },
  { name: 'boardgameFront@glow', img: glow, anchor },
  { name: 'boardgameFront/closed', img: closed, anchor },
  { name: 'gameSign', img: gameSign(), anchor: [14, 37] },
  { name: 'outdoorChess', img: outdoorChess(), anchor: [31, 40] },
];

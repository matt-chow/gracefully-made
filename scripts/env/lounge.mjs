import { at, blit, ellipse, image, line, opaque, polygon, px, rect, selSprite } from '../pixel.mjs';
import {
  CAR_PAINT, CERAMIC, CHROME, CONCRETE, COOL_LIGHT as COOL, CREAM,
  FOLIAGE, GLASS, GLINT, GRANITE, GRASS, IRON, SLATE, SOIL, VERDIGRIS,
} from './palette.mjs';

const WIDTH = 320;
const HEIGHT = 256;
const FRONT_ANCHOR = [160, 256];
const CLEAR = '#00000000';
const PANES = [[13, 37], [53, 39], [95, 39], [186, 39], [228, 39], [270, 37]];

// White oak. Violet recesses give way to honeyed end grain and pale sapwood.
const WHITE_OAK = ['#45404d', '#786566', '#a28c7c', '#cbb79c', '#e9dbc0'];

const FONT = {
  D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31],
  G: [14, 17, 16, 23, 17, 17, 15], I: [31, 4, 4, 4, 4, 4, 31],
  L: [16, 16, 16, 16, 16, 16, 31], N: [17, 25, 25, 21, 19, 19, 17],
  O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], Y: [17, 17, 10, 4, 4, 4, 4],
};

function lettering(s, text, top, scale, light, shade) {
  const stride = 6 * scale;
  const left = Math.floor((WIDTH - text.length * stride + scale) / 2);
  for (const [i, letter] of [...text].entries()) {
    FONT[letter]?.forEach((bits, y) => {
      for (let x = 0; x < 5; x++) {
        if (bits & (16 >> x)) {
          rect(s, left + i * stride + x * scale, top + y * scale,
            scale, scale, y < 4 ? light : shade);
        }
      }
    });
  }
}

function solarPanel(s, x, y, w) {
  polygon(s, [[x + 7, y + 2], [x + w + 7, y + 2], [x + w + 3, y + 17],
    [x - 1, y + 17]], SLATE[0]);
  polygon(s, [[x + 6, y], [x + w, y], [x + w - 6, y + 13], [x, y + 13]], CHROME[2]);
  polygon(s, [[x + 7, y + 1], [x + w - 2, y + 1],
    [x + w - 7, y + 12], [x + 2, y + 12]], GLASS[2]);
  for (let i = 12; i < w - 4; i += 9) {
    polygon(s, [[x + i, y + 2], [x + i + 6, y + 2],
      [x + i + 1, y + 11], [x + i - 4, y + 11]], GLASS[1]);
    line(s, x + i, y + 2, x + i + 4, y + 2, GLASS[3]);
  }
  line(s, x + 4, y + 7, x + w - 4, y + 7, SLATE[2]);
  line(s, x, y + 13, x + w - 6, y + 13, CHROME[0]);
  line(s, x + 6, y, x + 20, y, CHROME[3]);
}

function roof(s) {
  polygon(s, [[16, 8], [307, 8], [315, 40], [5, 40]], SLATE[3]);
  polygon(s, [[19, 12], [302, 12], [308, 35], [11, 35]], SLATE[2]);
  for (const x of [55, 119, 183, 247]) line(s, x + 4, 13, x, 35, SLATE[1]);
  polygon(s, [[303, 12], [307, 9], [315, 39], [310, 39]], SLATE[1]);
  line(s, 16, 8, 306, 8, CHROME[2]);
  line(s, 16, 9, 7, 36, CHROME[1]);
  for (const [x, w] of [[20, 38], [83, 42], [148, 31], [213, 24], [279, 20]]) {
    rect(s, x, 33, w, 1, SLATE[3]);
  }
  solarPanel(s, 29, 17, 70);
  solarPanel(s, 106, 16, 70);
  solarPanel(s, 183, 15, 46);

  polygon(s, [[240, 11], [296, 11], [302, 29], [234, 29]], GRANITE[0]);
  polygon(s, [[239, 9], [295, 9], [298, 25], [233, 25]], GRANITE[3]);
  polygon(s, [[242, 11], [292, 11], [294, 22], [238, 22]], SOIL[0]);
  rect(s, 235, 25, 63, 3, GRANITE[1]);
  line(s, 236, 24, 293, 24, GRANITE[4]);
  for (const [x, y, radius] of [[244, 16, 5], [251, 18, 5], [256, 14, 5],
    [266, 16, 7], [276, 14, 6], [283, 18, 5], [290, 15, 4]]) {
    ellipse(s, x, y + 2, radius, 3, FOLIAGE[1]);
    ellipse(s, x - 1, y, radius - 1, 3, FOLIAGE[3]);
    rect(s, x - 2, y - 2, 3, 2, FOLIAGE[4]);
    px(s, x - 2, y - 2, FOLIAGE[5]);
  }

  rect(s, 4, 37, 312, 17, SLATE[0]);
  rect(s, 5, 37, 309, 12, SLATE[2]);
  rect(s, 5, 37, 309, 2, CHROME[1]);
  rect(s, 6, 39, 306, 2, SLATE[4]);
  rect(s, 6, 47, 306, 1, CHROME[1]);
  for (const x of [58, 119, 180, 241, 302]) rect(s, x, 41, 1, 6, SLATE[1]);
}

function upperFloor(s, glow) {
  rect(s, 8, 49, 304, 99, SLATE[0]);
  rect(s, 13, 55, 294, 84, SLATE[2]);
  rect(s, 14, 55, 291, 2, SLATE[4]);
  rect(s, 18, 63, 284, 66, CHROME[0]);
  for (const left of [21, 67, 113, 159, 205, 251]) {
    rect(s, left, 65, 43, 62, SLATE[2]);
    rect(s, left, 65, 43, 1, SLATE[3]);
    for (let y = 69; y < 126; y += 5) {
      for (let x = left + 2 + (y % 2) * 2; x < left + 41; x += 5) {
        rect(s, x, y, 2, 1, SLATE[1]);
        px(s, x, y + 1, CHROME[1]);
      }
    }
  }

  rect(s, 38, 80, 244, 29, SLATE[0]);
  rect(s, 40, 82, 239, 23, GLASS[1]);
  rect(s, 40, 88, 239, 13, GLASS[2]);
  rect(s, 40, 89, 239, 2, COOL[1]);
  rect(s, 40, 100, 239, 1, GLASS[3]);
  rect(glow, 40, 85, 239, 16, COOL[2]);
  rect(glow, 40, 89, 239, 2, COOL[3]);
  rect(s, 39, 107, 242, 1, CHROME[1]);

  for (let x = 31; x < 290; x += 11) {
    rect(s, x + 2, 59, 6, 77, SLATE[1]);
    rect(s, x, 59, 5, 75, WHITE_OAK[1]);
    rect(s, x, 60, 3, 71, WHITE_OAK[3]);
    rect(s, x, 60, 1, 69, WHITE_OAK[4]);
    rect(s, x + 1, 64 + x % 7, 1, 12, WHITE_OAK[2]);
    rect(s, x + 1, 116, 1, 9, WHITE_OAK[2]);
    rect(s, x, 59, 4, 1, WHITE_OAK[4]);
    rect(s, x, 132, 4, 2, WHITE_OAK[0]);
    rect(glow, x, 85, 8, 16, CLEAR);
  }
  rect(s, 7, 139, 306, 13, SLATE[1]);
  rect(s, 6, 140, 307, 2, CHROME[1]);
  rect(s, 7, 143, 305, 1, SLATE[3]);
}

function pod(s, x, y, w, seat) {
  ellipse(s, x + w / 2 + 2, y + 35, w / 2, 4, GLASS[0]);
  rect(s, x, y, w, 33, WHITE_OAK[0]);
  rect(s, x + 2, y + 2, w - 4, 29, WHITE_OAK[2]);
  rect(s, x + 4, y + 4, w - 8, 21, GLASS[1]);
  rect(s, x + 5, y + 4, w - 10, 4, GLASS[2]);
  rect(s, x + 4, y + 4, w - 8, 1, COOL[1]);
  rect(s, x + 1, y, w - 2, 2, WHITE_OAK[4]);
  rect(s, x + 1, y + 2, 2, 31, WHITE_OAK[3]);
  rect(s, x + w - 4, y + 3, 3, 29, WHITE_OAK[1]);

  const cx = x + Math.floor(w / 2);
  rect(s, cx - 5, y + 11, 10, 7, GLASS[0]);
  rect(s, cx - 4, y + 12, 8, 4, COOL[1]);
  rect(s, cx - 4, y + 12, 5, 1, COOL[2]);
  rect(s, cx, y + 18, 1, 2, SLATE[4]);
  rect(s, x + 4, y + 20, w - 8, 3, WHITE_OAK[3]);
  rect(s, x + 4, y + 22, w - 8, 1, WHITE_OAK[1]);
  rect(s, cx - 4, y + 24, 8, 8, seat[0]);
  rect(s, cx - 3, y + 24, 6, 5, seat[2]);
  rect(s, cx - 3, y + 24, 5, 1, seat[3]);
  rect(s, x + 5, y + 19, 5, 1, CERAMIC[2]);
  rect(s, x + w - 10, y + 14, 3, 5, WHITE_OAK[1]);
  rect(s, x + w - 10, y + 14, 2, 1, WHITE_OAK[3]);
  line(s, cx, y + 31, cx, y + 35, CHROME[1]);
  line(s, cx - 3, y + 35, cx + 3, y + 35, SLATE[1]);
}

function carrier(s, x, y, kind) {
  ellipse(s, x, y, 7, 2, CHROME[0]);
  ellipse(s, x - 1, y - 1, 6, 2, CHROME[2]);
  if (kind === 'books') {
    rect(s, x - 4, y - 5, 9, 4, VERDIGRIS[1]);
    rect(s, x - 4, y - 5, 8, 1, VERDIGRIS[3]);
    rect(s, x - 3, y - 4, 7, 1, CERAMIC[2]);
    rect(s, x - 5, y - 8, 8, 3, WHITE_OAK[1]);
    rect(s, x - 5, y - 8, 8, 1, CREAM[2]);
  } else if (kind === 'lamp') {
    rect(s, x - 3, y - 2, 7, 2, SLATE[2]);
    line(s, x, y - 3, x, y - 10, CHROME[2]);
    polygon(s, [[x - 3, y - 13], [x + 2, y - 13],
      [x + 5, y - 8], [x - 6, y - 8]], COOL[1]);
    rect(s, x - 5, y - 9, 9, 1, COOL[2]);
    rect(s, x - 2, y - 9, 5, 1, COOL[3]);
  } else {
    rect(s, x + 2, y - 6, 3, 4, CERAMIC[0]);
    px(s, x + 3, y - 5, GLASS[1]);
    rect(s, x - 4, y - 7, 7, 6, CERAMIC[1]);
    rect(s, x - 4, y - 7, 6, 1, CERAMIC[3]);
    rect(s, x - 4, y - 6, 2, 4, CERAMIC[2]);
  }
}

function capsule(s, left, right, y, radiusX, radiusY, color) {
  rect(s, left, y - radiusY, right - left + 1, 2 * radiusY + 1, color);
  ellipse(s, left, y, radiusX, radiusY, color);
  ellipse(s, right, y, radiusX, radiusY, color);
}

function conveyor(s) {
  ellipse(s, 76, 240, 52, 7, GLASS[0]);
  for (const x of [39, 102]) {
    rect(s, x, 221, 6, 18, SLATE[1]);
    rect(s, x, 222, 2, 16, CHROME[2]);
    rect(s, x - 3, 237, 12, 2, SLATE[2]);
  }
  capsule(s, 41, 107, 220, 21, 12, SLATE[1]);
  capsule(s, 41, 107, 216, 22, 13, CHROME[2]);
  capsule(s, 41, 107, 216, 19, 11, CHROME[0]);
  capsule(s, 41, 107, 215, 13, 5, GLASS[1]);
  line(s, 42, 211, 104, 211, GLASS[0]);
  line(s, 38, 228, 108, 228, CHROME[3]);
  line(s, 38, 230, 107, 230, SLATE[3]);
  for (let x = 39; x < 112; x += 7) {
    line(s, x, 221, x - 1, 225, SLATE[3]);
    px(s, x + 1, 225, CHROME[1]);
  }
  for (const item of [[35, 208, 'books'], [64, 207, 'cup'], [110, 208, 'lamp'],
    [119, 220, 'books'], [81, 225, 'lamp'], [59, 225, 'books'], [31, 222, 'cup']]) {
    carrier(s, ...item);
  }
}

function interior(s) {
  rect(s, 11, 152, 298, 99, GLASS[1]);
  rect(s, 11, 153, 298, 11, GLASS[0]);
  rect(s, 11, 164, 298, 6, GLASS[2]);
  rect(s, 11, 226, 298, 25, SLATE[3]);
  rect(s, 11, 245, 298, 6, GLASS[2]);
  for (const x of [42, 77, 112, 148, 190, 222, 255, 286]) {
    line(s, x, 226, x + (x - 160) / 10, 251, SLATE[2]);
  }
  for (const [x, w] of [[21, 26], [62, 23], [101, 24], [143, 33],
    [192, 25], [236, 23], [278, 21]]) {
    rect(s, x, 166, w, 3, COOL[1]);
    rect(s, x + 1, 166, w - 3, 1, COOL[3]);
    rect(s, x + 1, 169, w - 4, 2, GLASS[3]);
    polygon(s, [[x + 2, 170], [x + w - 4, 170],
      [x + w - 6, 175], [x + 4, 175]], COOL[0]);
    rect(s, x + 5, 175, w - 12, 1, GLASS[2]);
  }
  pod(s, 26, 179, 27, VERDIGRIS);
  pod(s, 65, 181, 27, CAR_PAINT[2]);
  pod(s, 100, 178, 26, VERDIGRIS);
  pod(s, 192, 188, 29, VERDIGRIS);
  pod(s, 234, 183, 29, CAR_PAINT[2]);
  pod(s, 268, 189, 31, VERDIGRIS);
  conveyor(s);
  rect(s, 199, 235, 95, 5, GLASS[2]);
  polygon(s, [[203, 235], [286, 235], [298, 245], [193, 245]], GLASS[2]);
  line(s, 203, 235, 286, 235, GLASS[3]);
  line(s, 195, 244, 294, 244, SLATE[2]);
  for (const [x, y, w] of [[202, 239, 8], [214, 241, 10], [240, 238, 11], [260, 241, 15], [275, 239, 9]]) {
    rect(s, x, y, w, 1, SLATE[3]);
  }
}

function glassGlint(s, x, y, length) {
  polygon(s, [[x, y], [x + length, y - length / 2],
    [x + length + 4, y - length / 2], [x, y + 2]], GLASS[3]);
  line(s, x + 2, y - 1, x + 3, y - 2, GLINT);
  line(s, x + 5, y + 2, x + 12, y - 2, GLASS[2]);
}

function steelPost(s, x, y, h, w = 3) {
  rect(s, x, y, w, h, SLATE[0]);
  rect(s, x, y + 1, 1, h - 2, CHROME[1]);
  rect(s, x + 1, y + 2, 1, h - 4, SLATE[2]);
}

function vestibule(s, frosted = false) {
  rect(s, 136, 188, 48, 68, SLATE[0]);
  polygon(s, [[137, 189], [142, 193], [142, 248], [137, 253]], SLATE[3]);
  polygon(s, [[183, 189], [178, 193], [178, 248], [183, 253]], SLATE[1]);
  rect(s, 142, 193, 36, 56, SLATE[2]);
  for (const x of [143, 161]) {
    rect(s, x, 195, 16, 51, frosted ? CERAMIC[1] : GLASS[1]);
    rect(s, x, 195, 16, 2, frosted ? CERAMIC[2] : GLASS[2]);
    if (!frosted) {
      rect(s, x + 2, 198, 12, 1, COOL[1]);
      rect(s, x + 2, 198, 10, 1, COOL[3]);
      polygon(s, [[x, 232], [x + 16, 222], [x + 16, 245], [x, 245]], GLASS[2]);
      glassGlint(s, x + 2, 214, 10);
    }
    rect(s, x, 225, 16, 1, frosted ? CERAMIC[3] : GLASS[3]);
    rect(s, x, 244, 16, 2, SLATE[3]);
    const handle = x === 143 ? x + 12 : x + 2;
    rect(s, handle, 218, 2, 11, CHROME[0]);
    rect(s, handle, 218, 1, 9, CHROME[3]);
  }
  polygon(s, [[142, 249], [177, 249], [183, 254], [136, 254]], GRANITE[2]);
  rect(s, 136, 254, 48, 2, GRANITE[0]);
  rect(s, 138, 254, 44, 1, GRANITE[4]);
}

function drawCanopy(s) {
  polygon(s, [[111, 166], [208, 166], [219, 175], [101, 175]], SLATE[3]);
  line(s, 111, 166, 208, 166, CHROME[2]);
  line(s, 106, 171, 213, 171, CHROME[1]);
  rect(s, 101, 175, 118, 8, SLATE[1]);
  rect(s, 101, 175, 117, 1, SLATE[4]);
  rect(s, 103, 180, 114, 1, COOL[1]);
  rect(s, 104, 181, 112, 1, COOL[2]);
  rect(s, 105, 182, 110, 1, SLATE[0]);
  rect(s, 102, 176, 115, 1, SLATE[3]);
  for (const x of [105, 212]) px(s, x, 178, CHROME[1]);
}

const canopy = image(WIDTH, HEIGHT);
drawCanopy(canopy);

function storefront(s) {
  rect(s, 7, 150, 306, 104, SLATE[0]);
  interior(s);
  for (const [i, [x, w]] of PANES.entries()) {
    rect(s, x, 151, w, 3, GLASS[0]);
    polygon(s, [[x + 1, 155], [x + w - 2, 155], [x + w - 2, 158],
      [x + 1, 164 - i % 3]], GLASS[1]);
    line(s, x + 2, 156, x + 9 + i % 3, 156, GLASS[2]);
    glassGlint(s, x + 3 + (i % 3) * 3, 182 + (i % 3) * 3, 16);
    if (i === 1 || i === 4) {
      line(s, x + w - 11, 196, x + w - 4, 192, GLASS[2]);
      line(s, x + w - 9, 197, x + w - 4, 194, GLASS[3]);
    }
    rect(s, x + 1, 248, w - 2, 1, GLASS[3]);
    steelPost(s, x + w, 151, 101);
  }
  for (const [x, w] of [[8, 5], [134, 3], [183, 3], [307, 5]]) {
    steelPost(s, x, 150, 104, w);
  }
  rect(s, 11, 185, 298, 3, SLATE[0]);
  rect(s, 12, 185, 296, 1, CHROME[1]);
  rect(s, 8, 250, 304, 4, SLATE[1]);
  rect(s, 9, 250, 302, 1, CHROME[1]);
  vestibule(s);

  blit(s, canopy);
  rect(s, 116, 145, 88, 13, SLATE[0]);
  rect(s, 117, 145, 86, 1, SLATE[3]);
  rect(s, 117, 146, 86, 11, SLATE[2]);
  lettering(s, 'STUDY LOUNGE', 148, 1, CERAMIC[3], CHROME[2]);
  for (const x of [120, 197]) {
    rect(s, x, 151, 3, 1, COOL[1]);
    px(s, x + 1, 150, COOL[2]);
  }
}

function storefrontGlow(s, glow) {
  // Sample the finished facade so mullions, reflected highlights and the canopy
  // occlude the interior lights exactly where they do in the day sprite.
  const emission = new Map([[COOL[0], COOL[2]], [COOL[1], COOL[2]], [COOL[2], COOL[3]], [COOL[3], COOL[3]]]);
  for (let y = 151; y < 249; y++) {
    for (let x = 13; x < 307; x++) {
      const color = emission.get(at(s, x, y));
      if (color) px(glow, x, y, color);
    }
  }
}

function closedFront(base) {
  const s = image(WIDTH, HEIGHT);
  for (const [i, [x, w]] of PANES.entries()) {
    for (const [top, h] of [[154, 31], [188, 62]]) {
      rect(s, x, top, w, h, CERAMIC[1]);
      rect(s, x, top + 1, w - 2, h - 4, CERAMIC[2]);
      const reflection = top + 3 + (i % 3) * 2;
      polygon(s, [[x + 1, reflection + 10], [x + 23, reflection],
        [x + w - 3, reflection], [x + w - 3, reflection + 4],
        [x + 1, reflection + 19]], CERAMIC[3]);
      if (h > 31) {
        rect(s, x + 2, top + h - 10, w - 6, 5, CERAMIC[1]);
        rect(s, x + 3, top + h - 11, w - 8, 1, CHROME[3]);
      }
      rect(s, x + w - 2, top, 2, h, CERAMIC[0]);
      rect(s, x + 1, top + h - 2, w - 3, 1, CHROME[2]);
    }
  }
  rect(s, 137, 158, 46, 27, CERAMIC[2]);
  for (let y = 154; y < 185; y++) {
    for (let x = 101; x < 219; x++) {
      if (opaque(canopy, x, y) || (x >= 116 && x < 204 && y < 158)) px(s, x, y, CLEAR);
    }
  }
  vestibule(s, true);

  rect(s, 74, 202, 172, 26, GLASS[1]);
  rect(s, 74, 202, 171, 23, VERDIGRIS[1]);
  rect(s, 75, 202, 170, 1, VERDIGRIS[3]);
  rect(s, 77, 204, 166, 1, VERDIGRIS[2]);
  rect(s, 77, 223, 166, 1, VERDIGRIS[2]);
  lettering(s, 'OPENING SOON', 207, 2, CERAMIC[3], CREAM[2]);
  for (const x of [81, 238]) {
    polygon(s, [[x, 210], [x + 3, 214], [x, 218], [x - 3, 214]], VERDIGRIS[3]);
    px(s, x, 212, COOL[3]);
  }
  for (let y = 154; y < HEIGHT; y++) {
    for (let x = 13; x < 307; x++) {
      if (opaque(s, x, y) && at(s, x, y) === at(base, x, y)) px(s, x, y, CLEAR);
    }
  }
  return s;
}

function bicycle(s, x, y, paint) {
  const rear = x + 6;
  const front = x + 25;
  for (const cx of [rear, front]) {
    ellipse(s, cx, y, 6, 7, IRON[1]);
    ellipse(s, cx, y, 4, 5, CHROME[2]);
    ellipse(s, cx, y, 3, 4, IRON[2]);
    line(s, cx, y - 4, cx, y + 4, CHROME[1]);
    line(s, cx - 3, y + 1, cx + 3, y - 1, CHROME[1]);
    px(s, cx, y, CHROME[3]);
    line(s, cx - 4, y - 4, cx - 2, y - 6, IRON[4]);
  }
  const crank = x + 15;
  const seat = x + 11;
  const stem = x + 21;
  for (const [ax, ay, bx, by] of [[rear, y, seat, y - 9], [rear, y, crank, y],
    [seat, y - 9, crank, y], [seat, y - 9, stem, y - 10],
    [crank, y, stem, y - 10], [front, y, stem, y - 10]]) {
    line(s, ax, ay + 1, bx, by + 1, paint[1]);
    line(s, ax, ay, bx, by, paint[3]);
  }
  line(s, seat, y - 9, seat - 1, y - 13, CHROME[2]);
  rect(s, seat - 4, y - 14, 7, 2, IRON[1]);
  rect(s, seat - 4, y - 14, 5, 1, IRON[4]);
  line(s, stem, y - 10, stem - 1, y - 16, CHROME[2]);
  rect(s, stem - 3, y - 17, 7, 2, CHROME[1]);
  rect(s, stem - 3, y - 17, 3, 1, CHROME[3]);
  ellipse(s, crank, y, 2, 2, CHROME[0]);
  px(s, crank, y, CHROME[3]);
  line(s, crank, y, crank + 2, y + 2, CHROME[1]);
  rect(s, crank + 1, y + 2, 4, 1, IRON[1]);
}

function bikeDock() {
  return selSprite(72, 34, s => {
    rect(s, 5, 28, 62, 3, CHROME[0]);
    rect(s, 6, 27, 62, 2, CHROME[2]);
    rect(s, 7, 27, 60, 1, CHROME[3]);
    for (const x of [8, 35, 63]) {
      rect(s, x, 17, 4, 12, CHROME[1]);
      rect(s, x, 17, 2, 10, CHROME[3]);
      px(s, x + 1, 18, COOL[2]);
    }
    bicycle(s, 4, 22, CAR_PAINT[1]);
    bicycle(s, 35, 23, CAR_PAINT[4]);
    rect(s, 64, 8, 5, 21, CHROME[0]);
    rect(s, 64, 8, 3, 18, CHROME[2]);
    rect(s, 63, 6, 7, 5, CHROME[1]);
    rect(s, 63, 6, 6, 1, CHROME[3]);
    rect(s, 64, 8, 3, 1, COOL[2]);
  }, [37, 31, 34, 2]);
}

function planterCube() {
  return selSprite(36, 40, s => {
    rect(s, 4, 20, 26, 16, CONCRETE[2]);
    rect(s, 26, 20, 5, 16, CONCRETE[0]);
    rect(s, 4, 22, 2, 12, CONCRETE[3]);
    rect(s, 5, 34, 21, 2, CONCRETE[1]);
    polygon(s, [[8, 15], [31, 15], [31, 20], [26, 23], [3, 23], [3, 19]], CONCRETE[4]);
    polygon(s, [[9, 16], [29, 16], [28, 19], [7, 20]], SOIL[1]);
    line(s, 6, 21, 25, 21, CONCRETE[3]);
    line(s, 27, 21, 30, 19, CONCRETE[1]);

    for (const [x, tipX, tipY, bend] of [[12, 5, 8, 8], [14, 9, 4, 12],
      [17, 16, 2, 16], [18, 21, 6, 19], [20, 26, 4, 24], [23, 31, 10, 29],
      [24, 29, 7, 27], [11, 4, 12, 8], [17, 12, 8, 14], [21, 23, 3, 22]]) {
      line(s, x, 19, bend, 12, GRASS[1]);
      line(s, bend, 12, tipX, tipY, GRASS[3]);
      line(s, bend + 1, 13, x + 1, 18, GRASS[2]);
      px(s, tipX, tipY, GRASS[4]);
    }
    for (const [x, y] of [[8, 4], [15, 2], [25, 4]]) {
      rect(s, x, y, 2, 3, GRASS[3]);
      px(s, x, y, CREAM[2]);
      px(s, x, y + 1, GRASS[4]);
    }
    rect(s, 13, 17, 9, 3, GRASS[1]);
    rect(s, 13, 16, 4, 2, GRASS[3]);
    rect(s, 18, 16, 4, 2, GRASS[2]);
    rect(s, 8, 26, 7, 1, CONCRETE[3]);
    rect(s, 18, 30, 6, 1, CONCRETE[1]);
    px(s, 9, 27, CONCRETE[3]);
  }, [18, 36, 16, 2]);
}

const glow = image(WIDTH, HEIGHT);
const front = selSprite(WIDTH, HEIGHT, s => {
  roof(s);
  upperFloor(s, glow);
  storefront(s);
  storefrontGlow(s, glow);
}, [161, 254, 157, 1]);

export const art = [
  { name: 'loungeFront', img: front, anchor: FRONT_ANCHOR },
  { name: 'loungeFront@glow', img: glow, anchor: FRONT_ANCHOR },
  { name: 'loungeFront/closed', img: closedFront(front), anchor: FRONT_ANCHOR },
  { name: 'bikeDock', img: bikeDock(), anchor: [36, 31] },
  { name: 'planterCube', img: planterCube(), anchor: [17, 36] },
];

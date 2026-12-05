import { image, px, rect, ellipse, polygon, line, at, mix, selSprite } from '../pixel.mjs';
import {
  SLATE, IRON, CONCRETE, GRANITE, GLASS, OAK, SANDSTONE, BRICK, CHROME, BRASS,
  PAINT_YELLOW as YELLOW, WARM_LIGHT as WARM, COOL_LIGHT as COOL,
  CREAM, LEATHER, FABRIC_TEAL, POST_RED, BLOOM, INK, GLINT,
} from './palette.mjs';

// Galvanized zinc, from violet recesses to sun-warmed ridge caps.
const ZINC = ['#303345', '#4c566a', '#6d7b8b', '#929da4', '#c3c6bf'];
const W = 320;
const H = 256;
const foot = [160, 256];
const glow = image(W, H);

const outlineColors = new Map(
  [ZINC, SLATE, IRON, GLASS, CONCRETE, GRANITE, CREAM, FABRIC_TEAL, LEATHER, YELLOW, OAK, CHROME]
    .flatMap(ramp => ramp.map(color => [mix(color, INK, 0.55), ramp[0]])),
);

function outlined(w, h, draw, shadow) {
  const s = selSprite(w, h, draw, shadow);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const color = outlineColors.get(at(s, x, y));
      if (color) px(s, x, y, color);
    }
  }
  return s;
}

const caps = {
  A: [14, 27, 27, 31, 27, 27, 27], B: [30, 27, 27, 30, 27, 27, 30],
  D: [30, 27, 27, 27, 27, 27, 30], E: [31, 24, 24, 30, 24, 24, 31],
  F: [31, 24, 24, 30, 24, 24, 24], L: [24, 24, 24, 24, 24, 24, 31],
  N: [25, 29, 29, 27, 23, 23, 19], O: [14, 27, 27, 27, 27, 27, 14],
  R: [30, 27, 27, 30, 30, 27, 27], S: [15, 24, 24, 14, 3, 3, 30],
  U: [27, 27, 27, 27, 27, 27, 14],
};

function lettering(s, words, center, y, scale, light, dark, stencil = false) {
  const start = Math.floor(center - (words.length * 6 - 1) * scale / 2);
  for (const [i, ch] of [...words].entries()) {
    if (ch === ' ') continue;
    caps[ch].forEach((bits, row) => {
      for (let col = 0; col < 5; col++) {
        if (bits & (16 >> col)) {
          const cut = stencil && row === 3 && 'ABDORU'.includes(ch) && col === 1;
          rect(s, start + (i * 6 + col) * scale, y + row * scale,
            scale, cut ? scale - 1 : scale, row < 4 ? light : dark);
        }
      }
    });
  }
}

function flashing(s, x, y, width, ramp = ZINC) {
  rect(s, x, y, width, 5, ramp[0]);
  rect(s, x, y, width - 1, 3, ramp[2]);
  rect(s, x, y, width - 2, 1, ramp[4]);
}

function roof(s) {
  polygon(s, [[17, 35], [314, 35], [309, 71], [5, 71]], ZINC[1]);
  for (const [left, right] of [[11, 109], [111, 208], [210, 308]]) {
    polygon(s, [[left + 4, 53], [right, 53], [right - 3, 67], [left, 67]], ZINC[2]);
    for (let x = left + 12; x < right - 4; x += 15) {
      line(s, x + 3, 54, x, 67, ZINC[1]);
      line(s, x + 4, 54, x + 1, 65, ZINC[3]);
    }
    line(s, left + 3, 61, right - 2, 61, ZINC[1]);
    line(s, left + 3, 62, right - 2, 62, ZINC[3]);
  }
  for (const x of [13, 112, 211]) {
    // Each bay rises to a ridge, then drops to the roof valley at the glazing.
    polygon(s, [[x + 6, 35], [x + 73, 8], [x + 92, 22], [x + 94, 52], [x - 4, 52]], ZINC[0]);
    polygon(s, [[x + 6, 35], [x + 73, 8], [x + 66, 32], [x - 3, 51]], ZINC[2]);
    polygon(s, [[x + 6, 35], [x + 72, 10], [x + 70, 16], [x + 3, 42]], ZINC[3]);
    polygon(s, [[x - 3, 51], [x + 66, 32], [x + 94, 51]], ZINC[1]);
    for (let i = 0; i < 4; i++) {
      const left = x + 12 + i * 13;
      line(s, left, 33 - i * 5, left - 7, 48 - i * 4, ZINC[1]);
      line(s, left + 1, 33 - i * 5, left - 6, 48 - i * 4, ZINC[4]);
    }
    polygon(s, [[x + 73, 9], [x + 92, 22], [x + 94, 50], [x + 66, 32]], GLASS[0]);
    polygon(s, [[x + 74, 12], [x + 90, 23], [x + 92, 46], [x + 69, 31]], GLASS[2]);
    polygon(s, [[x + 74, 13], [x + 89, 23], [x + 90, 32], [x + 72, 21]], GLASS[3]);
    polygon(glow, [[x + 74, 12], [x + 80, 16], [x + 79, 37], [x + 69, 31]], COOL[1]);
    polygon(glow, [[x + 82, 18], [x + 90, 23], [x + 92, 46], [x + 81, 39]], COOL[1]);
    line(s, x + 81, 17, x + 80, 38, ZINC[0]);
    line(s, x + 72, 22, x + 79, 26, GLASS[4]);
    line(glow, x + 72, 22, x + 79, 26, COOL[2]);
    line(s, x + 6, 35, x + 73, 8, ZINC[4]);
    line(s, x + 73, 8, x + 92, 21, ZINC[3]);
  }
  flashing(s, 4, 68, 312);
  rect(s, 6, 73, 307, 8, SLATE[0]);
  rect(s, 6, 74, 306, 3, ZINC[1]);
  line(s, 7, 77, 308, 77, ZINC[2]);
}

function shell(s) {
  rect(s, 8, 75, 304, 179, ZINC[1]);
  rect(s, 9, 82, 294, 153, ZINC[2]);
  rect(s, 8, 81, 296, 7, ZINC[1]);
  for (let x = 11; x < 299; x += 6) {
    rect(s, x, 89, 2, 144, ZINC[3]);
    rect(s, x + 2, 89, 1, 144, ZINC[1]);
    rect(s, x, 82, 1, 6, ZINC[2]);
    if (x % 24 === 11) {
      rect(s, x, 90, 2, 1, ZINC[0]);
      rect(s, x, 220, 2, 1, ZINC[1]);
    }
  }
  for (const x of [59, 119, 197, 263]) {
    rect(s, x, 88, 1, 146, ZINC[1]);
    for (const y of [95, 158, 199, 226]) px(s, x - 1, y, ZINC[4]);
  }
  for (const [x, y, h] of [[77, 195, 13], [83, 200, 7], [89, 196, 17], [113, 214, 13],
    [119, 217, 10], [191, 214, 12], [293, 119, 8]]) {
    rect(s, x, y, 2, h, ZINC[2]);
  }
  for (const [x, width, height] of [[24, 8, 5], [44, 18, 4], [117, 9, 5], [192, 7, 4], [290, 11, 6]]) {
    rect(s, x, 232, width, 2, BRICK[1]);
    rect(s, x + 2, 234 - height, 2, height, BRICK[2]);
    rect(s, x + width - 4, 231, 3, 2, BRICK[3]);
  }
  rect(s, 8, 235, 296, 19, CONCRETE[1]);
  rect(s, 9, 235, 294, 2, CONCRETE[3]);
  rect(s, 9, 237, 294, 13, CONCRETE[2]);
  for (const x of [52, 124, 193, 289]) {
    line(s, x, 238, x, 250, CONCRETE[0]);
    line(s, x + 1, 239, x + 1, 248, CONCRETE[3]);
  }
  for (const [x, y, w] of [[21, 244, 12], [37, 248, 7], [62, 239, 11], [111, 245, 9], [188, 247, 6]]) {
    rect(s, x, y, w, 2, CONCRETE[1]);
    rect(s, x, y - 1, w - 3, 1, CONCRETE[3]);
  }
  rect(s, 8, 252, 304, 3, CONCRETE[0]);
  rect(s, 304, 81, 8, 172, ZINC[0]);
  rect(s, 304, 82, 3, 151, ZINC[2]);
}

function windows(s, x, y, panes) {
  const width = panes * 19 + 4;
  rect(s, x, y + 3, width + 3, 23, ZINC[1]);
  rect(s, x, y, width, 23, ZINC[0]);
  rect(s, x + 1, y + 1, width - 2, 1, ZINC[3]);
  for (let i = 0; i < panes; i++) {
    const left = x + 3 + i * 19;
    rect(s, left, y + 3, 17, 16, GLASS[1]);
    rect(s, left, y + 11, 17, 8, GLASS[2]);
    const shift = [0, 4, 2, 0][(i + x) % 4];
    polygon(s, [[left + 1 + shift, y + 13], [left + 10 + shift, y + 4],
      [left + 12 + shift, y + 4], [left + 1 + shift, y + 16]], GLASS[3]);
    if (i % 2 === 0) line(s, left + 7 + shift, y + 7, left + 8 + shift, y + 6, GLINT);
    rect(s, left, y + 10, 17, 1, ZINC[0]);
    if (i % 3 !== 0) {
      rect(glow, left, y + 4, 17, 6, WARM[2]);
      rect(glow, left, y + 11, 17, 8, WARM[3]);
      rect(glow, left + 2, y + 12, 11, 1, WARM[4]);
    }
  }
  flashing(s, x - 2, y + 20, width + 4);
}

function column(s, x, y, h) {
  rect(s, x, y, 12, h, ZINC[0]);
  rect(s, x + 3, y, 5, h, ZINC[1]);
  rect(s, x + 2, y, 1, h, ZINC[4]);
  rect(s, x + 9, y, 2, h, ZINC[2]);
  for (const top of [y + 3, y + h - 9]) {
    rect(s, x - 1, top, 14, 5, ZINC[0]);
    rect(s, x - 1, top, 13, 2, ZINC[2]);
    px(s, x + 1, top + 2, CHROME[2]);
    px(s, x + 9, top + 2, CHROME[2]);
  }
}

function lamp(s, x, y) {
  rect(s, x - 11, y - 7, 5, 7, SLATE[0]);
  line(s, x - 9, y - 5, x - 7, y - 12, ZINC[0]);
  line(s, x - 7, y - 12, x - 1, y - 12, ZINC[3]);
  line(s, x - 1, y - 12, x + 2, y - 6, ZINC[0]);
  polygon(s, [[x - 3, y - 7], [x + 4, y - 7], [x + 10, y], [x - 9, y]], SLATE[0]);
  polygon(s, [[x - 3, y - 7], [x + 3, y - 7], [x + 7, y - 1], [x - 7, y - 1]], ZINC[2]);
  line(s, x - 3, y - 6, x - 6, y - 2, ZINC[4]);
  rect(s, x - 9, y, 20, 2, SLATE[0]);
  rect(s, x - 6, y + 1, 14, 1, WARM[3]);
  rect(glow, x - 6, y + 1, 14, 1, WARM[3]);
  rect(glow, x - 3, y + 1, 8, 1, WARM[4]);
}

function fascia(s) {
  rect(s, 21, 122, 280, 32, ZINC[0]);
  rect(s, 20, 119, 280, 32, SLATE[0]);
  rect(s, 22, 121, 276, 1, ZINC[3]);
  rect(s, 22, 147, 276, 2, SLATE[2]);
  lettering(s, 'BOULDER BARN', 160, 127, 2, YELLOW[2], YELLOW[1], true);
  for (const x of [34, 263]) {
    for (let i = 0; i < 3; i++) {
      const left = x + i * 7;
      polygon(s, [[left + 3, 129], [left + 7, 129], [left + 3, 139], [left - 1, 139]], YELLOW[0]);
    }
  }
  for (const x of [24, 294]) for (const y of [124, 145]) px(s, x, y, ZINC[4]);
}

function personnelDoor(s, closed) {
  rect(s, 136, 194, 48, 61, SLATE[0]);
  rect(s, 137, 194, 45, 2, ZINC[3]);
  rect(s, 137, 196, 3, 57, ZINC[2]);
  rect(s, 181, 196, 2, 57, ZINC[1]);
  rect(s, 141, 197, 38, 54, ZINC[closed ? 2 : 0]);
  if (closed) {
    rect(s, 142, 198, 35, 2, ZINC[3]);
    rect(s, 143, 200, 1, 48, ZINC[3]);
    rect(s, 145, 208, 30, 17, ZINC[0]);
    rect(s, 146, 209, 28, 14, GLASS[1]);
    line(s, 148, 219, 158, 210, GLASS[2]);
    rect(s, 145, 244, 32, 5, ZINC[1]);
    line(s, 146, 244, 175, 244, ZINC[3]);
    rect(s, 172, 231, 4, 5, ZINC[0]);
    rect(s, 169, 231, 6, 2, CHROME[2]);
  } else {
    rect(s, 158, 199, 20, 51, SLATE[1]);
    rect(s, 165, 205, 13, 37, OAK[0]);
    rect(s, 168, 206, 10, 35, OAK[1]);
    line(s, 168, 206, 168, 240, OAK[2]);
    polygon(s, [[141, 198], [157, 203], [157, 245], [141, 251]], ZINC[2]);
    line(s, 141, 198, 156, 203, ZINC[3]);
    line(s, 156, 205, 156, 244, ZINC[1]);
    polygon(s, [[143, 204], [154, 207], [154, 221], [143, 220]], GLASS[0]);
    line(s, 144, 216, 151, 208, GLASS[3]);
    rect(s, 150, 230, 5, 2, CHROME[2]);
    rect(s, 164, 200, 13, 3, WARM[1]);
    polygon(s, [[164, 244], [176, 244], [179, 251], [157, 251]], CONCRETE[1]);
    line(s, 158, 250, 178, 250, CONCRETE[2]);
  }
  rect(s, 138, 252, 44, 2, CONCRETE[3]);
  rect(s, 136, 254, 48, 2, CONCRETE[0]);
}

function canopy(s) {
  rect(s, 136, 189, 49, 5, ZINC[0]);
  polygon(s, [[137, 180], [183, 180], [190, 188], [129, 188]], ZINC[2]);
  line(s, 137, 180, 182, 180, ZINC[4]);
  for (const x of [144, 157, 170, 181]) line(s, x, 181, x - 1, 187, ZINC[1]);
  rect(s, 131, 192, 58, 2, ZINC[0]);
  for (const x of [131, 184]) {
    polygon(s, [[x, 192], [x + 4, 192], [x + 4, 198]], ZINC[0]);
    px(s, x + 3, 194, ZINC[3]);
  }
  flashing(s, 129, 188, 62);
}

function shutter(s, top, bottom) {
  rect(s, 210, top, 82, bottom - top, ZINC[0]);
  for (let y = top; y < bottom - 3; y += 4) {
    rect(s, 210, y, 82, 3, ZINC[2]);
    rect(s, 210, y, 80, 1, ZINC[3]);
    rect(s, 286, y + 1, 6, 2, ZINC[1]);
  }
  rect(s, 210, bottom - 3, 82, 2, ZINC[3]);
}

function climbingWall(s) {
  rect(s, 208, 209, 85, 41, OAK[0]);
  polygon(s, [[214, 209], [287, 209], [280, 228], [217, 233]], OAK[3]);
  polygon(s, [[217, 233], [280, 228], [286, 241], [216, 242]], OAK[2]);
  polygon(s, [[254, 209], [287, 209], [280, 228], [256, 230]], OAK[4]);
  line(s, 236, 209, 237, 231, OAK[2]);
  line(s, 254, 209, 256, 230, OAK[2]);
  line(s, 217, 233, 280, 228, OAK[1]);
  line(s, 239, 211, 240, 220, OAK[4]);
  line(s, 217, 211, 217, 224, OAK[2]);
  line(s, 258, 231, 260, 240, OAK[1]);
  for (const [x, y, y2] of [[221, 213, 217], [235, 224, 228], [252, 212, 218], [276, 219, 224]]) {
    line(s, x, y, x + 1, y2, OAK[3]);
  }
  for (const [x, y, w, colors] of [
    [226, 216, 4, POST_RED], [230, 226, 5, POST_RED], [223, 234, 3, POST_RED],
    [245, 215, 5, FABRIC_TEAL], [248, 224, 4, FABRIC_TEAL], [241, 235, 4, FABRIC_TEAL],
    [269, 215, 4, BLOOM.violet], [273, 222, 5, BLOOM.violet], [266, 232, 4, BLOOM.violet],
    [237, 219, 3, YELLOW], [259, 218, 4, YELLOW], [254, 236, 5, YELLOW],
  ]) {
    rect(s, x + 1, y + 1, w - 1, 2, OAK[1]);
    rect(s, x, y, w, 2, colors[1]);
    rect(s, x + 1, y - (w > 3 ? 1 : 0), w - 2, 2, colors[2]);
    px(s, x + w - 2, y + 1, colors[0]);
  }
  for (const [x, y] of [[220, 214], [233, 221], [221, 228], [244, 221], [263, 225], [278, 214], [277, 234]]) {
    px(s, x, y, OAK[2]);
  }
  polygon(s, [[216, 241], [285, 241], [292, 250], [209, 250]], SLATE[3]);
  line(s, 216, 242, 283, 242, SLATE[4]);
  line(s, 222, 243, 220, 249, SLATE[2]);
  line(s, 269, 243, 271, 249, SLATE[2]);
  line(s, 223, 244, 222, 248, SLATE[4]);
  line(s, 224, 248, 268, 248, SLATE[2]);
}

function loadingBay(s) {
  rect(s, 201, 169, 98, 86, SLATE[0]);
  climbingWall(s);
  shutter(s, 176, 210);
  rect(s, 216, 210, 68, 2, WARM[1]);
  rect(s, 222, 210, 50, 1, WARM[2]);
  rect(glow, 216, 210, 68, 1, WARM[3]);
  rect(glow, 222, 210, 50, 1, WARM[4]);
  column(s, 198, 173, 81);
  column(s, 292, 173, 81);
  flashing(s, 197, 169, 108);
  rect(s, 208, 251, 84, 2, CONCRETE[3]);
  rect(s, 208, 253, 84, 3, CONCRETE[0]);
  for (const [left, right] of [[200, 207], [295, 301]]) {
    for (let y = 231; y < 249; y += 6) {
      polygon(s, [[left + 3, y], [right, y], [right, y + 2], [left, y + 5], [left, y + 3]], YELLOW[1]);
    }
  }
}

function utilities(s) {
  column(s, 10, 80, 154);
  rect(s, 27, 159, 3, 70, ZINC[0]);
  line(s, 27, 161, 27, 226, ZINC[4]);
  rect(s, 25, 225, 7, 7, ZINC[1]);
  rect(s, 26, 223, 3, 9, ZINC[3]);
  for (const y of [174, 216]) rect(s, 26, y, 5, 2, SLATE[2]);
  rect(s, 37, 203, 18, 17, ZINC[0]);
  rect(s, 37, 203, 16, 14, ZINC[3]);
  rect(s, 38, 204, 14, 2, ZINC[4]);
  rect(s, 41, 209, 8, 4, YELLOW[0]);
  rect(s, 42, 209, 5, 2, YELLOW[2]);
  line(s, 29, 212, 36, 212, ZINC[0]);
  rect(s, 91, 210, 26, 15, ZINC[0]);
  rect(s, 92, 210, 23, 1, ZINC[4]);
  rect(s, 92, 212, 1, 11, ZINC[3]);
  for (const y of [213, 216, 219]) {
    rect(s, 95, y, 18, 1, ZINC[2]);
    rect(s, 95, y + 1, 16, 1, ZINC[1]);
  }
  px(s, 114, 222, ZINC[2]);

  rect(s, 307, 80, 7, 156, ZINC[0]);
  rect(s, 307, 80, 4, 152, ZINC[2]);
  line(s, 307, 80, 307, 231, ZINC[4]);
  for (const y of [102, 158, 214]) {
    rect(s, 306, y, 9, 3, ZINC[0]);
    rect(s, 306, y, 7, 1, ZINC[4]);
  }
  polygon(s, [[307, 230], [313, 230], [314, 239], [318, 243], [318, 247], [312, 247], [307, 241]], ZINC[1]);
  line(s, 307, 232, 308, 240, ZINC[3]);
  line(s, 312, 246, 318, 246, ZINC[0]);
}

const front = outlined(W, H, s => {
  shell(s);
  roof(s);
  utilities(s);
  windows(s, 36, 92, 4);
  windows(s, 128, 92, 3);
  windows(s, 202, 92, 4);
  fascia(s);
  windows(s, 43, 171, 4);
  personnelDoor(s, false);
  canopy(s);
  loadingBay(s);
  lamp(s, 160, 178);
  lamp(s, 249, 166);
}, [171, 254, 148, 2]);

const closed = image(W, H);
shutter(closed, 176, 251);
personnelDoor(closed, true);
rect(closed, 246, 237, 11, 3, ZINC[0]);
line(closed, 249, 241, 249, 237, CHROME[2]);
line(closed, 249, 237, 253, 237, CHROME[3]);
line(closed, 253, 237, 253, 241, CHROME[2]);
rect(closed, 247, 240, 9, 8, BRASS[0]);
rect(closed, 248, 240, 7, 6, BRASS[2]);
line(closed, 248, 240, 254, 240, BRASS[4]);
rect(closed, 251, 243, 1, 2, BRASS[0]);

line(closed, 22, 160, 45, 167, OAK[0]);
line(closed, 112, 168, 132, 161, OAK[0]);
line(closed, 23, 160, 44, 166, CREAM[1]);
line(closed, 113, 167, 131, 161, CREAM[1]);
polygon(closed, [[32, 163], [58, 165], [107, 165], [125, 163], [123, 183], [96, 187],
  [51, 187], [33, 183]], CREAM[0]);
polygon(closed, [[33, 163], [58, 165], [107, 165], [124, 163], [121, 181], [96, 184],
  [52, 184], [34, 181]], CREAM[2]);
line(closed, 35, 165, 57, 167, CREAM[3]);
line(closed, 107, 167, 121, 165, CREAM[3]);
px(closed, 36, 167, BRASS[1]);
px(closed, 120, 167, BRASS[1]);
line(closed, 35, 176, 36, 181, CREAM[1]);
line(closed, 121, 173, 120, 180, CREAM[1]);
px(closed, 22, 159, ZINC[4]);
px(closed, 132, 160, ZINC[4]);
lettering(closed, 'FOR LEASE', 79, 171, 1, POST_RED[1], POST_RED[2]);

// Keep only differences so the overlay can sit directly on the open facade.
for (let offset = 0; offset < closed.data.length; offset += 4) {
  if (closed.data.readUInt32LE(offset) === front.data.readUInt32LE(offset)) {
    closed.data.fill(0, offset, offset + 4);
  }
}

const chalkBucket = outlined(18, 22, s => {
  polygon(s, [[2, 8], [15, 8], [13, 18], [11, 19], [6, 19], [4, 17]], ZINC[1]);
  polygon(s, [[3, 9], [12, 9], [11, 17], [5, 17]], ZINC[3]);
  polygon(s, [[4, 10], [7, 11], [7, 17], [5, 16]], ZINC[4]);
  ellipse(s, 8, 8, 7, 3, CHROME[1]);
  ellipse(s, 8, 7, 6, 2, CREAM[3]);
  rect(s, 5, 7, 6, 1, CREAM[2]);
  rect(s, 4, 6, 3, 1, GLINT);
  line(s, 10, 8, 13, 2, OAK[2]);
  line(s, 12, 3, 14, 1, OAK[4]);
  rect(s, 8, 7, 3, 2, OAK[1]);
  line(s, 2, 10, 5, 13, ZINC[0]);
  line(s, 5, 13, 10, 13, ZINC[0]);
  line(s, 10, 13, 14, 10, ZINC[0]);
  px(s, 6, 13, CHROME[2]);
}, [9, 19, 8, 2]);

function pad(s, x, y, w, ramp) {
  polygon(s, [[x + 5, y], [x + w - 5, y], [x + w, y + 4], [x + w, y + 11],
    [x + w - 4, y + 14], [x + 2, y + 14], [x, y + 11], [x, y + 5]], ramp[0]);
  polygon(s, [[x + 5, y + 1], [x + w - 6, y + 1], [x + w - 3, y + 4], [x + w - 7, y + 7],
    [x + 2, y + 7]], ramp[2]);
  rect(s, x + 2, y + 8, w - 6, 4, ramp[1]);
  line(s, x + 6, y + 2, x + w - 8, y + 2, ramp[3]);
  line(s, x + 3, y + 6, x + w - 8, y + 6, ramp[3]);
  line(s, x + 2, y + 11, x + w - 6, y + 11, ramp[2]);
  for (const offset of [10, w - 14]) {
    line(s, x + offset + 3, y + 1, x + offset, y + 7, SLATE[1]);
    rect(s, x + offset, y + 7, 3, 5, SLATE[0]);
    rect(s, x + offset, y + 9, 3, 1, CHROME[1]);
  }
  rect(s, x + w / 2 - 4, y + 8, 8, 3, SLATE[0]);
  rect(s, x + w / 2 - 3, y + 9, 6, 1, ZINC[2]);
  line(s, x + w - 2, y + 6, x + w - 4, y + 10, ramp[1]);
}

const crashPadStack = outlined(60, 36, s => {
  pad(s, 3, 19, 52, FABRIC_TEAL);
  pad(s, 7, 10, 48, LEATHER);
  pad(s, 5, 2, 44, FABRIC_TEAL);
  rect(s, 28, 5, 7, 3, YELLOW[1]);
  rect(s, 28, 5, 5, 1, YELLOW[2]);
}, [31, 33, 28, 2]);

const gymBlade = outlined(28, 40, s => {
  rect(s, 23, 3, 3, 34, ZINC[0]);
  rect(s, 23, 4, 1, 31, ZINC[3]);
  rect(s, 10, 5, 14, 3, ZINC[1]);
  line(s, 11, 5, 23, 5, ZINC[4]);
  line(s, 23, 34, 15, 29, ZINC[1]);
  px(s, 24, 5, CHROME[2]);
  px(s, 24, 33, CHROME[2]);
  polygon(s, [[5, 7], [19, 7], [23, 11], [23, 28], [19, 33], [5, 33], [1, 29], [1, 12]], ZINC[0]);
  polygon(s, [[5, 8], [18, 8], [21, 11], [21, 28], [17, 31], [5, 31], [2, 28], [2, 12]], YELLOW[1]);
  line(s, 6, 9, 17, 9, YELLOW[2]);
  line(s, 3, 13, 3, 27, YELLOW[2]);
  polygon(s, [[13, 12], [18, 14], [19, 18], [15, 25], [11, 28], [6, 26], [5, 22], [8, 15]], SLATE[0]);
  polygon(s, [[13, 15], [16, 16], [16, 18], [13, 23], [10, 25], [8, 23], [11, 17]], YELLOW[2]);
  line(s, 16, 18, 14, 22, ZINC[4]);
  line(s, 11, 16, 8, 21, SLATE[3]);
  px(s, 17, 17, GLINT);
}, [24, 37, 3, 1]);

export const art = [
  { name: 'gymFront', img: front, anchor: foot },
  { name: 'gymFront@glow', img: glow, anchor: foot },
  { name: 'gymFront/closed', img: closed, anchor: foot },
  { name: 'chalkBucket', img: chalkBucket, anchor: [9, 20] },
  { name: 'crashPadStack', img: crashPadStack, anchor: [29, 34] },
  { name: 'gymBlade', img: gymBlade, anchor: [24, 37] },
];

import { image, px, rect, polygon, line, seeded, selSprite, at, mix, opaque } from '../pixel.mjs';
import {
  BRICK, MORTAR, LIMESTONE, SLATE, VERDIGRIS, GLASS, SHOPFRONT_GREEN as GREEN,
  CREAM, AWNING_RED, WARM_LIGHT as WARM, FOLIAGE, BLOOM, OAK, BRASS, GLINT, INK,
} from './palette.mjs';

// Replace the helper's blended lit-side outline with the adjacent material's dark shade.
function outlinedSprite(w, h, draw, shadow) {
  const sprite = selSprite(w, h, draw, shadow);
  const ramps = [BRICK, MORTAR, SLATE, LIMESTONE, VERDIGRIS, GLASS, GREEN, CREAM,
    AWNING_RED, WARM, FOLIAGE, OAK, BRASS,
    ...Object.values(BLOOM)];
  const outlineColors = new Map(ramps.flatMap(ramp =>
    ramp.map(color => [mix(color, INK, 0.55), ramp[0]])));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!opaque(sprite, x, y)) continue;
      const color = outlineColors.get(at(sprite, x, y));
      if (color) px(sprite, x, y, color);
    }
  }
  return sprite;
}

const font = {
  A: [14, 17, 17, 31, 17, 17, 17], C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15],
  L: [16, 16, 16, 16, 16, 16, 31], M: [17, 27, 21, 21, 17, 17, 17],
  R: [30, 17, 17, 30, 20, 18, 17], U: [17, 17, 17, 17, 17, 17, 14],
  Y: [17, 17, 10, 4, 4, 4, 4],
};

function moulding(s, x, y, w, ramp) {
  rect(s, x, y, w, 5, ramp[0]);
  rect(s, x, y, w - 1, 3, ramp[2]);
  rect(s, x, y, w - 2, 1, ramp[4]);
  px(s, x, y + 1, ramp[3]);
}

function masonry(s, x, y, w, h, seed) {
  const random = seeded(seed);
  rect(s, x, y, w, h, MORTAR[0]);
  for (let row = 0; row * 4 < h; row++) {
    const top = y + row * 4;
    for (let col = -(row % 2) * 4; col < w; col += 8) {
      const left = x + Math.max(0, col);
      const width = Math.min(w, col + 7) - (left - x);
      const tone = random();
      const patch = (row >= 9 && col > 100 && col < 177)
        || (row < 5 && col > 263 && col < 312);
      const shade = tone < (patch ? 0.48 : 0.14) ? 2 : 3;
      rect(s, left, top, width, Math.min(3, y + h - top), BRICK[shade]);
      if (top + 2 < y + h) rect(s, left, top + 2, width, 1, BRICK[shade - 1]);
      if (tone > 0.84) rect(s, left, top, Math.min(width, 3), 1, BRICK[4]);
    }
  }
}

function roof(s) {
  polygon(s, [[18, 12], [378, 12], [376, 40], [6, 40]], SLATE[1]);
  for (const y of [21, 29, 36]) {
    line(s, 19, y, 373, y, SLATE[0]);
    line(s, 19, y + 1, 373, y + 1, SLATE[2]);
  }
  for (const x of [58, 137, 218, 296, 359]) {
    line(s, x, 15, x - 8, 35, SLATE[0]);
    line(s, x + 1, 15, x - 7, 35, SLATE[2]);
  }
  polygon(s, [[17, 11], [378, 11], [378, 15], [21, 15], [12, 37], [5, 37]], LIMESTONE[2]);
  line(s, 18, 11, 377, 11, LIMESTONE[4]);
  polygon(s, [[373, 15], [378, 12], [378, 38], [366, 38]], SLATE[3]);
  line(s, 373, 16, 368, 35, LIMESTONE[1]);

  polygon(s, [[62, 25], [93, 25], [113, 34], [74, 34]], SLATE[0]);
  masonry(s, 58, 13, 28, 17, 121);
  rect(s, 86, 13, 6, 17, BRICK[1]);
  line(s, 59, 15, 59, 28, BRICK[4]);
  moulding(s, 56, 11, 38, LIMESTONE);
  for (const x of [61, 77]) {
    rect(s, x + 1, 4, 9, 7, BRICK[2]);
    rect(s, x + 7, 5, 3, 6, BRICK[1]);
    rect(s, x, 3, 11, 3, BRICK[3]);
    rect(s, x + 1, 2, 9, 2, BRICK[1]);
    rect(s, x + 3, 3, 5, 1, BRICK[0]);
    px(s, x + 1, 5, BRICK[4]);
  }

  polygon(s, [[170, 30], [179, 19], [218, 19], [214, 33], [167, 33]], SLATE[0]);
  polygon(s, [[170, 29], [178, 18], [217, 18], [211, 29]], VERDIGRIS[3]);
  polygon(s, [[174, 27], [180, 20], [213, 20], [209, 27]], GLASS[2]);
  line(s, 197, 20, 192, 27, VERDIGRIS[1]);
  line(s, 181, 21, 191, 21, GLASS[3]);
  line(s, 170, 30, 210, 30, VERDIGRIS[1]);

  rect(s, 299, 25, 18, 6, SLATE[0]);
  rect(s, 299, 22, 12, 6, VERDIGRIS[1]);
  polygon(s, [[296, 23], [301, 18], [310, 18], [314, 23]], VERDIGRIS[3]);
  rect(s, 296, 23, 18, 2, VERDIGRIS[0]);
  rect(s, 301, 18, 8, 1, VERDIGRIS[4]);
}

function cornice(s) {
  rect(s, 8, 42, 368, 20, LIMESTONE[0]);
  rect(s, 9, 42, 364, 15, LIMESTONE[1]);
  moulding(s, 3, 37, 378, LIMESTONE);
  moulding(s, 5, 42, 374, LIMESTONE);
  for (let x = 15; x < 370; x += 16) {
    rect(s, x, 48, 9, 8, LIMESTONE[0]);
    rect(s, x, 48, 7, 5, LIMESTONE[2]);
    rect(s, x, 48, 2, 7, LIMESTONE[3]);
    rect(s, x + 2, 54, 4, 2, LIMESTONE[1]);
  }
  rect(s, 11, 57, 362, 2, LIMESTONE[2]);
  rect(s, 11, 59, 362, 3, BRICK[0]);
}

function leaves(s, x, y, width, seed, bloom) {
  const random = seeded(seed);
  for (let i = 0; i < width; i += 4) {
    const top = y + Math.floor(random() * 4);
    const drop = 2 + Math.floor(random() * 7);
    rect(s, x + i, top + 2, 5, 4, FOLIAGE[1]);
    line(s, x + i + 2, top + 3, x + i + 4, top + drop, FOLIAGE[2]);
    rect(s, x + i, top, 3, 3, FOLIAGE[3]);
    px(s, x + i, top, FOLIAGE[4]);
    if (i % 8 === 0) {
      rect(s, x + i + 1, top + 2, 3, 2, bloom[0]);
      rect(s, x + i + 1, top + 1, 2, 2, bloom[1]);
      px(s, x + i + 1, top + 1, bloom[2]);
    }
  }
}

function upperWindow(s, glow, x, lit, bloom) {
  rect(s, x - 3, 74, 54, 45, BRICK[1]);
  rect(s, x, 72, 48, 45, LIMESTONE[0]);
  rect(s, x + 2, 74, 43, 41, LIMESTONE[3]);
  rect(s, x + 3, 75, 41, 39, LIMESTONE[4]);
  for (const [left, width] of [[x + 5, 18], [x + 25, 17]]) {
    for (const [top, height] of [[77, 16], [96, 16]]) {
      const facing = left === x + 5 ? 1 : -1;
      const edge = facing === 1 ? left : left + width - 1;
      rect(s, left, top, width, height, lit ? WARM[1] : GLASS[1]);
      const curtain = [[edge, top], [edge + facing * 8, top],
        [edge + facing * 4, top + height - 3], [edge, top + height]];
      polygon(s, curtain, lit ? CREAM[2] : LIMESTONE[1]);
      line(s, edge + facing * 3, top + 1, edge + facing, top + height - 3,
        lit ? CREAM[3] : LIMESTONE[2]);
      rect(s, left + width - 2, top, 2, height, lit ? WARM[0] : GLASS[0]);
      if (lit) {
        rect(glow, left, top, width, height, WARM[1]);
        polygon(glow, [[edge + facing * 9, top + 1], [edge + facing * 14, top + 1],
          [edge + facing * 14, top + height - 2], [edge + facing * 5, top + height - 2]], WARM[2]);
      } else {
        line(s, left + width - 7, top + 2, left + width - 12, top + 7, GLASS[2]);
      }
    }
  }
  rect(s, x + 3, 95, 41, 1, LIMESTONE[1]);
  rect(s, x - 5, 68, 58, 5, LIMESTONE[1]);
  rect(s, x - 4, 68, 56, 2, LIMESTONE[3]);
  rect(s, x + 20, 66, 8, 7, LIMESTONE[2]);
  rect(s, x + 20, 66, 7, 1, LIMESTONE[4]);
  moulding(s, x - 5, 114, 58, LIMESTONE);
  rect(s, x - 3, 119, 55, 2, BRICK[1]);
  if (bloom) {
    rect(s, x - 1, 115, 50, 6, OAK[0]);
    rect(s, x, 115, 48, 4, OAK[2]);
    leaves(s, x + 1, 109, 45, x, bloom);
  }
}

function panel(s, x, y, w, h) {
  rect(s, x, y, w, h, GREEN[0]);
  rect(s, x + 1, y + 1, w - 2, h - 2, GREEN[1]);
  rect(s, x + 3, y + 3, w - 6, h - 6, GREEN[2]);
  rect(s, x + 3, y + 3, w - 7, 1, GREEN[3]);
  rect(s, x + 3, y + 4, 1, h - 8, GREEN[3]);
  rect(s, x + 5, y + h - 3, w - 6, 1, GREEN[4]);
}

function pendant(s, glow, x, y) {
  line(s, x, y - 8, x, y, BRASS[1]);
  polygon(s, [[x - 3, y], [x + 3, y], [x + 8, y + 6], [x - 8, y + 6]], BRASS[2]);
  rect(s, x - 7, y + 5, 15, 2, WARM[2]);
  rect(s, x - 4, y + 6, 9, 1, WARM[3]);
  rect(glow, x - 7, y + 5, 15, 2, WARM[3]);
  rect(glow, x - 3, y + 6, 7, 1, WARM[4]);
}

function display(s, glow, x, right) {
  rect(s, x - 3, 157, 142, 75, GREEN[0]);
  for (let i = 0; i < 3; i++) {
    const left = x + 46 * i;
    rect(s, left, 159, 43, 13, GLASS[2]);
    rect(s, left, 159, 43, 2, GLASS[0]);
    rect(s, left, 170, 43, 1, GLASS[3]);
    rect(glow, left, 159, 43, 13, WARM[1]);
    rect(glow, left + 1, 167, 41, 4, WARM[2]);

    rect(s, left, 176, 43, 51, GLASS[1]);
    rect(s, left, 176, 43, 4, GLASS[0]);
    const shelf = right ? 212 : 215;
    polygon(s, [[left + 2, 203], [left + 15, 196], [left + 41, 196],
      [left + 41, shelf], [left + 2, shelf]], GLASS[2]);
    rect(s, left + 2, 215, 39, 2, OAK[1]);
    rect(s, left + 1, 218, 41, 9, GLASS[1]);
    rect(glow, left, 176, 43, 51, WARM[1]);
    polygon(glow, [[left + 2, 203], [left + 15, 196], [left + 41, 196],
      [left + 41, shelf], [left + 2, shelf]], WARM[2]);

    if (i === 1) {
      pendant(s, glow, left + 23, 186);
      rect(s, left + 10, 209, 7, 6, CREAM[2]);
      rect(s, left + 17, 210, 3, 3, CREAM[1]);
      rect(s, left + 9, 208, 9, 1, CREAM[3]);
      rect(s, left + 7, 215, 13, 1, CREAM[1]);
    }
    if (i === (right ? 2 : 0)) {
      for (const [dx, height] of (right ? [[12, 11], [23, 8], [30, 13]] : [[7, 7], [19, 10], [28, 8]])) {
        rect(s, left + dx, 215 - height, 5, height, OAK[0]);
        rect(s, left + dx, 216 - height, 3, height - 2, OAK[2]);
        rect(s, left + dx, 214 - height, 5, 2, BRASS[1]);
        rect(s, left + dx, 219 - height, 3, 2, CREAM[1]);
        rect(glow, left + dx, 215 - height, 5, height, WARM[1]);
      }
    }
    if (i === (right ? 0 : 2)) {
      polygon(s, [[left + 25, 207], [left + 37, 207], [left + 35, 215], [left + 28, 215]], BRICK[2]);
      leaves(s, left + 23, 199, 14, left, BLOOM.yellow);
      line(s, left + 31, 205, left + 32, 194, FOLIAGE[2]);
      rect(s, left + 28, 194, 5, 2, FOLIAGE[3]);
    }

    const reflection = left + [4, 6, 15][right ? 2 - i : i];
    const start = [184, 183, 191][i];
    polygon(s, [[reflection, start], [reflection + 16, start - 8],
      [reflection + 20, start - 8], [reflection, start + 2]], GLASS[3]);
    line(s, reflection, start + 4, reflection + 9, start - 1, GLASS[2]);
    line(s, reflection + 3, start - 1, reflection + 4, start - 2, GLINT);
    line(s, left + 5, 165, left + 6, 164, GLINT);
    rect(s, left - 1, 159, 1, 68, GREEN[3]);
    rect(s, left, 173, 43, 1, GREEN[4]);
    panel(s, left + 2, 234, 39, 14);
  }
  moulding(s, x - 4, 227, 144, GREEN);
}

function doorway(s) {
  const x = 168;
  panel(s, x + 1, 157, 46, 15);
  line(s, x + 12, 164, x + 36, 164, GREEN[3]);
  polygon(s, [[x + 24, 160], [x + 29, 164], [x + 24, 168], [x + 19, 164]], GREEN[4]);
  rect(s, x + 23, 163, 3, 2, GREEN[2]);
  rect(s, x - 2, 173, 52, 78, GREEN[0]);
  rect(s, x, 175, 48, 13, GLASS[1]);
  rect(s, x + 3, 178, 42, 3, GLASS[2]);
  rect(s, x + 2, 188, 44, 2, GREEN[3]);
  polygon(s, [[x, 191], [x + 5, 194], [x + 5, 241], [x, 248]], GREEN[1]);
  rect(s, x + 6, 191, 36, 51, GREEN[2]);
  for (const left of [x + 8, x + 25]) {
    rect(s, left, 195, 14, 31, GREEN[0]);
    rect(s, left + 1, 196, 11, 28, GLASS[1]);
    line(s, left + 2, 202, left + 8, 196, GLASS[3]);
    panel(s, left, 229, 14, 10);
  }
  rect(s, x + 23, 192, 2, 49, GREEN[0]);
  rect(s, x + 42, 192, 5, 54, GREEN[0]);
  for (const left of [x + 19, x + 26]) {
    rect(s, left, 220, 3, 6, BRASS[0]);
    rect(s, left, 220, 2, 4, BRASS[3]);
  }
  polygon(s, [[x + 6, 241], [x + 42, 241], [x + 49, 249], [x - 2, 249]], LIMESTONE[0]);
  line(s, x + 5, 244, x + 43, 244, LIMESTONE[1]);
  moulding(s, x - 3, 249, 54, LIMESTONE);
}

function pilaster(s, x, w) {
  rect(s, x, 153, w, 99, GREEN[0]);
  rect(s, x + 1, 154, w - 4, 96, GREEN[2]);
  rect(s, x + 1, 156, 2, 93, GREEN[3]);
  panel(s, x + 4, 164, w - 8, 75);
  moulding(s, x - 2, 155, w + 4, GREEN);
  moulding(s, x - 1, 241, w + 2, GREEN);
  moulding(s, x - 2, 247, w + 4, GREEN);
}

function fascia(s, glow) {
  moulding(s, 8, 127, 368, LIMESTONE);
  rect(s, 7, 132, 370, 21, GREEN[0]);
  rect(s, 13, 134, 358, 16, GREEN[2]);
  rect(s, 15, 135, 354, 14, GREEN[1]);
  rect(s, 12, 151, 360, 1, GREEN[3]);
  const name = 'GRACEFULLY MADE';
  const scale = 2;
  const stride = 7 * scale;
  const titleWidth = name.length * stride - 2 * scale;
  const left = (s.w - titleWidth) / 2;
  const lamps = [132, 251];
  for (const x of lamps) {
    rect(s, x - 5, 121, 4, 5, BRASS[0]);
    line(s, x - 4, 123, x - 4, 118, BRASS[1]);
    line(s, x - 4, 118, x - 1, 116, BRASS[2]);
    line(s, x - 1, 116, x + 3, 116, BRASS[2]);
    line(s, x + 3, 116, x + 6, 121, BRASS[1]);
    polygon(s, [[x + 3, 121], [x + 8, 121], [x + 13, 128], [x - 2, 128]], GREEN[0]);
    polygon(s, [[x + 3, 121], [x + 7, 121], [x + 10, 126], [x, 126]], GREEN[3]);
    line(s, x + 3, 122, x + 1, 125, GREEN[4]);
    rect(s, x - 1, 128, 14, 2, BRASS[0]);
    rect(s, x + 1, 128, 10, 1, BRASS[3]);
    rect(glow, x + 1, 128, 10, 1, WARM[4]);
  }
  for (const x of [67, 310]) {
    line(s, x - 11, 142, x + 11, 142, BRASS[1]);
    polygon(s, [[x, 138], [x + 4, 142], [x, 146], [x - 4, 142]], BRASS[2]);
    px(s, x, 140, BRASS[4]);
  }
  for (const [i, letter] of [...name].entries()) {
    if (letter === ' ') continue;
    font[letter].forEach((bits, row) => {
      for (let col = 0; col < 5; col++) {
        if (!(bits & (16 >> col))) continue;
        const x = left + i * stride + col * scale;
        const y = 135 + row * scale;
        rect(s, x, y, scale, scale, row < 4 ? CREAM[3] : CREAM[2]);
        const near = lamps.some(lamp => Math.abs(x + 1 - (lamp + 4)) < 12 + row);
        rect(glow, x, y, scale, scale, near ? (row < 3 ? WARM[4] : WARM[3]) : row < 3 ? WARM[3] : WARM[2]);
      }
    });
  }
}

const glow = image(384, 256);
const front = outlinedSprite(384, 256, s => {
  roof(s);
  masonry(s, 12, 57, 360, 74, 718);
  rect(s, 12, 62, 360, 3, BRICK[1]);
  for (const x of [13, 362]) {
    for (let y = 67; y < 124; y += 8) {
      rect(s, x, y, 9, 3, LIMESTONE[1]);
      rect(s, x, y, 8, 1, LIMESTONE[2]);
    }
  }
  upperWindow(s, glow, 39, false, BLOOM.pink);
  upperWindow(s, glow, 125, true);
  upperWindow(s, glow, 211, false);
  upperWindow(s, glow, 297, true, BLOOM.white);
  cornice(s);

  rect(s, 9, 149, 366, 103, GREEN[1]);
  rect(s, 11, 152, 362, 4, GREEN[0]);
  rect(s, 10, 249, 364, 3, LIMESTONE[0]);
  display(s, glow, 24, false);
  display(s, glow, 224, true);
  for (const [x, w] of [[9, 14], [157, 12], [215, 12], [361, 14]]) pilaster(s, x, w);
  doorway(s);
  fascia(s, glow);
}, [195, 253, 187, 2]);

function awning(ramp) {
  return outlinedSprite(148, 34, s => {
    const count = 10;
    for (let i = 0; i < count; i++) {
      const fabric = i % 2 ? CREAM : ramp;
      const top = 8 + Math.round(i * 13.2);
      const topRight = 8 + Math.round((i + 1) * 13.2);
      const left = 2 + Math.round(i * 14.4);
      const right = 2 + Math.round((i + 1) * 14.4);
      polygon(s, [[top, 3], [topRight, 3], [right, 24], [left, 24]], fabric[2]);
      polygon(s, [[top, 3], [topRight, 3], [topRight + 1, 8], [top - 1, 8]], fabric[3]);
      polygon(s, [[topRight - 2, 8], [topRight, 8], [right, 24], [right - 2, 24]], fabric[1]);
      line(s, top, 5, left + 1, 20, fabric[3]);
      rect(s, left, 22, right - left, 2, fabric[1]);
      polygon(s, [[left, 24], [right - 1, 24], [right - 1, 27], [right - 3, 30],
        [right - 5, 32], [left + 4, 32], [left + 2, 30], [left, 27]], fabric[1]);
      rect(s, left + 1, 24, right - left - 2, 2, fabric[2]);
      rect(s, left + 4, 31, right - left - 9, 1, fabric[0]);
    }
  });
}

function benchPlanter() {
  return outlinedSprite(72, 40, s => {
    for (const x of [9, 43]) {
      rect(s, x, 23, 5, 12, OAK[0]);
      rect(s, x, 24, 2, 10, OAK[2]);
    }
    rect(s, 8, 14, 43, 9, OAK[1]);
    rect(s, 8, 14, 43, 2, OAK[4]);
    rect(s, 8, 18, 43, 1, OAK[0]);
    rect(s, 9, 19, 41, 2, OAK[3]);
    polygon(s, [[10, 22], [51, 22], [48, 28], [4, 28]], OAK[3]);
    line(s, 9, 24, 48, 24, OAK[2]);
    line(s, 7, 26, 46, 26, OAK[4]);
    rect(s, 4, 28, 45, 4, OAK[1]);
    rect(s, 4, 28, 44, 1, OAK[3]);
    for (const x of [12, 41]) px(s, x, 29, BRASS[2]);
    polygon(s, [[49, 20], [68, 20], [65, 35], [51, 35]], BRICK[1]);
    polygon(s, [[49, 20], [64, 20], [62, 34], [51, 34]], BRICK[3]);
    rect(s, 48, 18, 21, 4, BRICK[2]);
    rect(s, 48, 18, 19, 1, BRICK[4]);
    line(s, 51, 23, 53, 32, BRICK[4]);
    line(s, 57, 19, 56, 5, FOLIAGE[2]);
    line(s, 59, 19, 64, 8, FOLIAGE[3]);
    leaves(s, 47, 11, 20, 402, BLOOM.violet);
    leaves(s, 51, 5, 12, 47, BLOOM.white);
  }, [37, 36, 34, 2]);
}

export const art = [
  { name: 'cafeFront', img: front, anchor: [192, 256] },
  { name: 'cafeFront@glow', img: glow, anchor: [192, 256] },
  { name: 'awning/red', img: awning(AWNING_RED), anchor: [74, 34] },
  { name: 'awning/green', img: awning(GREEN), anchor: [74, 34] },
  { name: 'benchPlanter', img: benchPlanter() },
];

import { image, px, rect, ellipse, polygon, line, seeded, mix, at, selSprite } from '../pixel.mjs';
import {
  INK, GLINT, SHADOW, BARK, FOLIAGE, BRICK, BRICK_BROWN, AWNING_RED, BRASS,
  PAINT_YELLOW, PAINT_WHITE, IRON, CHROME, GLASS, LIMESTONE, OAK, WALNUT,
  MARBLE, CERAMIC, CREAM, SHOPFRONT_GREEN, POST_RED, CAR_PAINT, SOIL, BLOOM,
  WARM_LIGHT, MORTAR,
} from './palette.mjs';

const green = SHOPFRONT_GREEN;
const autumn = [BRICK[0], AWNING_RED[1], BRICK[2], AWNING_RED[3], BRASS[2], PAINT_YELLOW[2]];
const artRamps = [
  BARK, FOLIAGE, BRICK, BRICK_BROWN, AWNING_RED, BRASS, PAINT_YELLOW, PAINT_WHITE,
  IRON, CHROME, GLASS, LIMESTONE, OAK, WALNUT, MARBLE, CERAMIC, CREAM, green,
  POST_RED, ...CAR_PAINT, SOIL, ...Object.values(BLOOM), MORTAR, [GLINT],
];
// selSprite supplies the outline geometry. Resolve its lit edge to the material ramp.
const edgeColors = new Map(artRamps.flatMap(ramp =>
  ramp.map(color => [mix(color, INK, 0.55), ramp[0]])));

function prop(name, w, h, draw, shadow, anchor) {
  const img = selSprite(w, h, draw, shadow);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (img.data[(y * w + x) * 4 + 3] !== 255) continue;
      const edge = edgeColors.get(at(img, x, y));
      if (edge) px(img, x, y, edge);
    }
  }
  return { name, img, anchor };
}

function glow(name, w, h, draw, anchor) {
  const img = image(w, h);
  draw(img);
  return { name: name + '@glow', img, anchor };
}

function post(s, x, y, w, h, ramp = IRON) {
  rect(s, x, y, w, h, ramp[1]);
  rect(s, x + 1, y, Math.max(1, w - 3), h, ramp[2]);
  rect(s, x + 1, y, 1, h, ramp[3]);
  rect(s, x + w - 1, y, 1, h, ramp[0]);
}

function box(s, x, y, w, h, depth, ramp) {
  polygon(s, [[x, y], [x + depth, y - depth], [x + w + depth, y - depth], [x + w, y]], ramp[3]);
  polygon(s, [[x + w, y], [x + w + depth, y - depth], [x + w + depth, y + h - depth], [x + w, y + h]], ramp[0]);
  rect(s, x, y, w, h, ramp[2]);
  rect(s, x, y, w, 1, ramp.at(-1));
  rect(s, x, y + h - 1, w, 1, ramp[1]);
}

function treeTrunk(s) {
  polygon(s, [[15, 2], [26, 1], [25, 18], [23, 30], [24, 42], [29, 48],
    [35, 51], [28, 53], [22, 51], [17, 54], [14, 51], [4, 52], [11, 46],
    [15, 39], [16, 25], [13, 15], [7, 12], [7, 6], [14, 10]], BARK[1]);
  polygon(s, [[21, 27], [25, 17], [31, 12], [34, 14], [32, 19], [26, 24], [23, 34]], BARK[0]);
  line(s, 24, 24, 32, 14, BARK[2]);
  ellipse(s, 32, 14, 2, 2, OAK[2]);
  px(s, 31, 13, OAK[4]);
  polygon(s, [[16, 3], [22, 2], [19, 16], [21, 25], [18, 40], [17, 46],
    [8, 50], [14, 44], [17, 32], [17, 22], [14, 14], [8, 10], [8, 7], [16, 12]], BARK[2]);
  line(s, 17, 5, 16, 12, BARK[3]);
  line(s, 18, 30, 16, 42, BARK[3]);
  line(s, 21, 35, 20, 44, BARK[0]);
  line(s, 20, 44, 25, 49, BARK[0]);
  line(s, 23, 46, 30, 50, BARK[2]);
  ellipse(s, 19, 19, 2, 4, BARK[3]);
  ellipse(s, 19, 20, 1, 2, BARK[0]);
  line(s, 22, 6, 21, 11, BARK[0]);
}

function leafCluster(s, x, y, rx, ry, ramp, level, random) {
  polygon(s, [[x - rx, y], [x - rx + 2, y - Math.ceil(ry / 2)],
    [x - Math.ceil(rx / 2), y - ry], [x + 1, y - ry - 1],
    [x + Math.ceil(rx / 2), y - ry + 1], [x + rx, y - 1],
    [x + rx - 1, y + Math.ceil(ry / 2)], [x + 2, y + ry + 1],
    [x - Math.ceil(rx / 2), y + ry], [x - rx + 1, y + 2]], ramp[level - 1]);
  ellipse(s, x - 1, y - 1, rx - 1, ry - 1, ramp[level]);
  for (let i = 0; i < Math.ceil(rx / 3); i++) {
    const a = x - rx + 2 + Math.floor(random() * (rx + 1));
    const b = y - Math.floor(ry / 2) + Math.floor(random() * Math.max(2, ry - 1));
    rect(s, a, b, 2, 1, ramp[level + 1]);
    px(s, a, b + 1, ramp[level + 1]);
  }
}

const crownLobes = [
  [18, 66, 12, 12], [33, 79, 19, 14], [54, 86, 16, 13], [76, 80, 17, 15],
  [96, 83, 15, 13], [111, 69, 14, 15], [112, 49, 13, 16],
  [16, 49, 13, 16], [30, 33, 20, 18], [49, 21, 17, 17], [66, 20, 19, 17],
  [87, 26, 17, 15], [103, 36, 16, 15], [48, 48, 25, 23], [76, 47, 23, 21],
  [94, 58, 19, 18], [38, 63, 19, 17], [65, 66, 24, 15],
];

function canopy(s, ramp) {
  const random = seeded(2381);
  crownLobes.forEach(([x, y, rx, ry], i) => {
    ellipse(s, x, y, rx, ry, ramp[i < 7 ? 0 : 1]);
    ellipse(s, x - 1, y - 2, rx - 2, ry - 3, ramp[i < 7 ? 1 : 2]);
    const upper = i >= 7 && x + y < 120;
    if (upper) {
      leafCluster(s, x - 4, y - 4, rx - 4, ry - 4, ramp, 3, random);
    }
    for (let j = 0; j < 15; j++) {
      const dx = random() * 1.5 - 0.79;
      const dy = random() * 1.55 - 0.84;
      if (dx * dx + dy * dy > 0.86) continue;
      const cx = x + Math.round(dx * rx);
      const cy = Math.max(9, y + Math.round(dy * ry));
      const light = i < 7 ? 1 : cx + cy < 79 ? 4 : cx + cy < 136 ? 3 : 2;
      leafCluster(s, cx, cy, 3 + Math.floor(random() * 5), 3 + Math.floor(random() * 4), ramp, light, random);
    }
  });
  const gaps = [
    [[24, 68], [29, 66], [33, 68], [30, 72], [25, 71]],
    [[62, 76], [68, 72], [75, 74], [77, 77], [71, 81], [64, 81]],
    [[91, 55], [95, 54], [99, 56], [96, 60], [92, 59]],
  ];
  // Rasterize the cutouts separately so transparent pixels never enter the palette.
  const cutout = image(s.w, s.h);
  gaps.forEach(points => polygon(cutout, points, INK));
  for (let i = 3; i < cutout.data.length; i += 4) {
    if (cutout.data[i]) s.data.fill(0, i - 3, i + 1);
  }
  line(s, 66, 80, 74, 74, BARK[1]);
  line(s, 66, 79, 72, 74, BARK[3]);
}

function lampGlass(s, a, b, c) {
  polygon(s, [[6, 19], [13, 19], [13, 36], [9, 36]], a);
  polygon(s, [[15, 19], [22, 19], [19, 36], [15, 36]], b);
  line(s, 8, 22, 10, 31, c);
  line(s, 16, 21, 16, 32, a);
}

function lampPost(s) {
  post(s, 11, 38, 6, 72);
  rect(s, 14, 53, 1, 48, IRON[1]);
  for (const [y, w, h] of [[42, 12, 3], [48, 8, 3], [87, 9, 3], [97, 10, 4],
    [103, 12, 11], [113, 16, 4]]) {
    post(s, 14 - Math.floor(w / 2), y, w, h);
    rect(s, 15 - Math.floor(w / 2), y, w - 3, 1, IRON[4]);
  }
  for (const x of [11, 14, 17]) line(s, x, 105, x - 1, 112, IRON[1]);
  polygon(s, [[4, 17], [24, 17], [21, 34], [17, 41], [11, 41], [7, 35]], IRON[1]);
  lampGlass(s, CREAM[3], LIMESTONE[2], GLINT);
  line(s, 6, 26, 22, 26, IRON[2]);
  polygon(s, [[3, 18], [5, 15], [9, 13], [11, 9], [17, 9], [19, 13],
    [23, 15], [25, 18]], IRON[2]);
  line(s, 6, 15, 11, 13, IRON[4]);
  rect(s, 4, 17, 20, 2, IRON[1]);
  rect(s, 6, 17, 13, 1, IRON[3]);
  ellipse(s, 14, 7, 2, 3, IRON[2]);
  px(s, 13, 5, IRON[4]);
  rect(s, 11, 37, 6, 1, IRON[4]);
}

function bench(s) {
  for (const x of [10, 55]) {
    post(s, x, 5, 4, 25);
    polygon(s, [[x, 23], [x + 5, 23], [x + 2, 29], [x + 1, 34], [x + 4, 36],
      [x - 5, 36], [x - 3, 34], [x - 3, 29]], IRON[1]);
    line(s, x - 1, 28, x - 2, 34, IRON[3]);
  }
  for (const y of [6, 11, 16]) {
    rect(s, 10, y, 49, 4, OAK[2]);
    rect(s, 10, y, 47, 1, OAK[4]);
    rect(s, 10, y + 3, 49, 1, OAK[1]);
    line(s, 22, y + 2, 39, y + 2, OAK[3]);
    for (const x of [12, 56]) px(s, x, y + 2, IRON[1]);
  }
  box(s, 7, 27, 50, 3, 5, OAK);
  line(s, 10, 25, 60, 25, OAK[1]);
  line(s, 10, 26, 60, 26, OAK[3]);
  for (const x of [9, 57]) {
    ellipse(s, x - 1, 22, 4, 2, IRON[2]);
    line(s, x - 4, 22, x, 21, IRON[4]);
    line(s, x - 3, 23, x - 3, 27, IRON[2]);
    line(s, x - 2, 29, x - 3, 32, IRON[4]);
    px(s, x - 2, 30, IRON[1]);
  }
}

function chair(s, x, y, facing) {
  const rear = x + 5 * facing;
  line(s, x - 5, y + 1, x - 6, y + 10, WALNUT[1]);
  line(s, x + 5, y + 1, x + 6, y + 10, WALNUT[1]);
  line(s, x - 4, y + 6, x + 4, y + 6, WALNUT[2]);
  ellipse(s, rear, y - 7, 6, 10, WALNUT[0]);
  ellipse(s, rear, y - 7, 5, 9, OAK[3]);
  ellipse(s, rear, y - 7, 3, 6, WALNUT[1]);
  // Remove the inner backrest where it sits against the transparent background.
  for (let dy = -5; dy <= 4; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if ((dx / 2.5) ** 2 + (dy / 6) ** 2 >= 1) continue;
      const i = ((y - 7 + dy) * s.w + rear + dx) * 4;
      s.data.fill(0, i, i + 4);
    }
  }
  line(s, rear - 1, y - 12, rear + 1, y - 4, OAK[2]);
  ellipse(s, x, y, 8, 4, WALNUT[1]);
  ellipse(s, x - 1, y - 1, 7, 3, OAK[3]);
  line(s, x - 5, y - 2, x + 2, y - 2, OAK[4]);
}

function cafeTable(s, x, y, rx, foot) {
  ellipse(s, x, foot, 11, 3, IRON[1]);
  for (const dx of [-9, 8]) line(s, x, foot - 6, x + dx, foot, IRON[3]);
  post(s, x - 2, y + 4, 5, foot - y - 3);
  ellipse(s, x, y + 3, rx, 7, MARBLE[0]);
  ellipse(s, x, y + 1, rx, 7, MARBLE[2]);
  ellipse(s, x - 1, y - 1, rx - 1, 6, MARBLE[3]);
  line(s, x - 11, y - 3, x - 7, y - 1, MARBLE[2]);
  line(s, x - 7, y - 1, x - 4, y - 1, MARBLE[1]);
  line(s, x - 4, y - 1, x + 2, y + 2, MARBLE[2]);
  line(s, x - 7, y, x - 9, y + 2, MARBLE[2]);
  line(s, x + 3, y + 5, x + 9, y + 4, MARBLE[1]);
  line(s, x + 5, y - 4, x + 9, y - 2, MARBLE[2]);
}

function bistroSet(s) {
  chair(s, 16, 35, -1);
  chair(s, 57, 33, 1);
  cafeTable(s, 36, 23, 15, 46);
  ellipse(s, 34, 22, 4, 2, MARBLE[1]);
  ellipse(s, 34, 21, 3, 2, CERAMIC[3]);
  px(s, 35, 21, OAK[2]);
}

function umbrellaTable(s) {
  chair(s, 23, 86, -1);
  chair(s, 66, 84, 1);
  cafeTable(s, 44, 72, 20, 99);
  post(s, 42, 28, 4, 44, OAK);
  polygon(s, [[44, 5], [66, 19], [84, 39], [84, 45], [72, 48], [14, 48],
    [3, 43], [4, 37], [22, 17]], green[1]);
  polygon(s, [[4, 37], [22, 17], [44, 5], [30, 36], [14, 44]], CREAM[2]);
  polygon(s, [[44, 5], [66, 19], [83, 39], [72, 44], [58, 35]], green[3]);
  polygon(s, [[44, 5], [58, 35], [72, 44], [14, 44], [30, 36]], CREAM[3]);
  polygon(s, [[44, 5], [40, 26], [34, 44], [15, 44], [30, 36]], green[4]);
  polygon(s, [[44, 5], [54, 27], [62, 44], [72, 44], [58, 35]], CREAM[1]);
  line(s, 44, 6, 57, 24, green[3]);
  line(s, 57, 24, 71, 43, green[2]);
  line(s, 43, 7, 15, 43, CREAM[3]);
  line(s, 5, 38, 14, 44, CREAM[1]);
  line(s, 74, 43, 83, 39, green[4]);
  for (let x = 15; x < 72; x += 8) {
    rect(s, x, 44, 8, 3, green[2]);
    rect(s, x + 1, 47, 6, 2, green[1]);
    rect(s, x + 1, 44, 6, 1, green[4]);
  }
  line(s, 73, 44, 82, 41, green[3]);
  ellipse(s, 44, 5, 2, 2, BRASS[2]);
  px(s, 43, 4, BRASS[4]);
}

function flower(s, x, y, ramp) {
  line(s, x, y + 1, x + 1, y + 5, FOLIAGE[1]);
  line(s, x + 1, y + 4, x + 3, y + 2, FOLIAGE[4]);
  ellipse(s, x, y, 2, 2, ramp[0]);
  rect(s, x - 1, y - 1, 3, 2, ramp[1]);
  px(s, x - 1, y - 1, ramp[2]);
  px(s, x, y, PAINT_YELLOW[2]);
}

function bushes(s, lobes, seed) {
  const random = seeded(seed);
  for (const [x, y, rx, ry] of lobes) {
    ellipse(s, x, y, rx, ry, FOLIAGE[0]);
    leafCluster(s, x - 1, y - 1, rx - 1, ry - 1, FOLIAGE, 2, random);
    leafCluster(s, x - 2, y - 3, Math.max(3, rx - 3), Math.max(3, ry - 3), FOLIAGE, 3, random);
    if (rx > 7) leafCluster(s, x - 4, y - 5, 4, 3, FOLIAGE, 4, random);
  }
}

function planterBox(s) {
  box(s, 3, 24, 51, 15, 6, OAK);
  rect(s, 9, 20, 45, 4, SOIL[0]);
  bushes(s, [[12, 20, 7, 8], [22, 17, 10, 10], [34, 16, 10, 11],
    [45, 19, 10, 9], [53, 17, 6, 7]], 149);
  rect(s, 3, 25, 51, 3, OAK[3]);
  rect(s, 3, 25, 51, 1, OAK[4]);
  for (const x of [5, 16, 27, 38, 49]) {
    rect(s, x, 28, 1, 10, OAK[1]);
    rect(s, x + 1, 29, 1, 7, OAK[3]);
    px(s, x + 3, 36, IRON[2]);
  }
  for (const [x, y, w] of [[8, 31, 5], [20, 33, 4], [31, 30, 5], [41, 34, 6]]) {
    rect(s, x, y, w, 1, OAK[3]);
    px(s, x + w - 1, y + 1, OAK[1]);
  }
  flower(s, 17, 20, BLOOM.pink);
  flower(s, 32, 17, BLOOM.white);
  flower(s, 47, 19, BLOOM.pink);
}

function aFrameSign(s) {
  polygon(s, [[12, 5], [17, 5], [24, 30], [21, 33], [17, 29]], WALNUT[1]);
  line(s, 17, 8, 23, 29, OAK[2]);
  polygon(s, [[7, 4], [20, 4], [18, 33], [15, 33], [15, 30],
    [5, 30], [4, 34], [1, 34]], OAK[2]);
  polygon(s, [[8, 7], [17, 7], [16, 27], [5, 27]], IRON[1]);
  line(s, 7, 5, 2, 32, OAK[4]);
  line(s, 8, 5, 18, 5, OAK[4]);
  line(s, 18, 7, 17, 29, OAK[1]);
  rect(s, 8, 14, 6, 3, PAINT_WHITE[2]);
  rect(s, 9, 17, 4, 1, PAINT_WHITE[1]);
  line(s, 14, 14, 15, 15, PAINT_WHITE[0]);
  px(s, 14, 16, PAINT_WHITE[1]);
  px(s, 11, 12, PAINT_WHITE[0]);
  px(s, 12, 10, PAINT_WHITE[1]);
  for (const [x, y, w] of [[7, 19, 7], [7, 22, 8], [8, 24, 5]]) rect(s, x, y, w, 1, PAINT_WHITE[1]);
}

function hydrant(s) {
  ellipse(s, 8, 24, 6, 2, POST_RED[0]);
  post(s, 4, 8, 9, 16, POST_RED);
  ellipse(s, 8, 10, 6, 2, POST_RED[1]);
  ellipse(s, 8, 8, 5, 4, POST_RED[2]);
  line(s, 5, 7, 8, 5, POST_RED[3]);
  rect(s, 7, 3, 3, 3, CHROME[2]);
  px(s, 7, 3, CHROME[4]);
  for (const [x, y] of [[4, 15], [12, 17]]) {
    ellipse(s, x, y, 3, 3, CHROME[0]);
    ellipse(s, x - 1, y - 1, 2, 2, CHROME[2]);
    px(s, x - 2, y - 2, GLINT);
    px(s, x, y, CHROME[1]);
  }
  rect(s, 6, 20, 2, 3, POST_RED[3]);
}

function postBox(s) {
  for (const x of [5, 16]) post(s, x, 34, 4, 7);
  polygon(s, [[3, 36], [3, 14], [4, 8], [8, 4], [16, 3], [20, 5],
    [22, 9], [22, 31], [19, 37]], POST_RED[1]);
  polygon(s, [[4, 35], [4, 12], [6, 7], [10, 4], [15, 4], [18, 8],
    [18, 35]], POST_RED[2]);
  line(s, 5, 11, 8, 6, POST_RED[3]);
  line(s, 5, 14, 5, 32, POST_RED[3]);
  rect(s, 6, 14, 11, 4, POST_RED[0]);
  rect(s, 6, 13, 11, 1, POST_RED[3]);
  rect(s, 8, 17, 8, 1, IRON[1]);
  rect(s, 6, 22, 11, 11, POST_RED[1]);
  rect(s, 7, 23, 9, 9, POST_RED[2]);
  rect(s, 13, 25, 2, 2, CHROME[2]);
  line(s, 19, 11, 21, 9, POST_RED[3]);
  line(s, 19, 12, 19, 29, POST_RED[0]);
  line(s, 8, 6, 13, 5, POST_RED[3]);
  rect(s, 6, 34, 11, 1, POST_RED[3]);
  line(s, 19, 36, 22, 32, POST_RED[0]);
}

function bin(s) {
  polygon(s, [[2, 12], [18, 12], [17, 29], [14, 31], [6, 31], [3, 28]], green[1]);
  for (const [x, h, shade] of [[4, 15, 2], [6, 17, 3], [9, 18, 3], [12, 18, 2], [15, 16, 2]]) {
    rect(s, x, 13, 2, h, green[shade]);
  }
  ellipse(s, 10, 11, 9, 5, IRON[1]);
  ellipse(s, 9, 9, 7, 6, green[2]);
  line(s, 5, 7, 8, 5, green[4]);
  rect(s, 5, 10, 10, 3, IRON[0]);
  rect(s, 6, 12, 8, 1, green[4]);
  line(s, 4, 28, 14, 30, green[0]);
}

function bikeRack(s) {
  ellipse(s, 35, 11, 9, 8, CHROME[0]);
  ellipse(s, 34, 10, 7, 6, CHROME[3]);
  ellipse(s, 35, 11, 6, 5, CHROME[1]);
  for (let y = 5; y < 17; y++) {
    for (let x = 29; x <= 41; x++) {
      if (((x - 35) / 6) ** 2 + ((y - 11) / 5) ** 2 <= 1) {
        const i = (y * s.w + x) * 4;
        s.data.fill(0, i, i + 4);
      }
    }
  }
  post(s, 26, 11, 3, 13, CHROME);
  post(s, 42, 11, 3, 15, CHROME);
  const teal = CAR_PAINT[1];
  for (const x of [11, 42]) {
    ellipse(s, x, 19, 8, 8, IRON[1]);
    ellipse(s, x, 19, 6, 6, CHROME[2]);
    for (let y = 14; y <= 24; y++) {
      for (let a = x - 5; a <= x + 5; a++) {
        if ((a - x) ** 2 + (y - 19) ** 2 <= 25) {
          const i = (y * s.w + a) * 4;
          s.data.fill(0, i, i + 4);
        }
      }
    }
    line(s, x, 14, x, 24, CHROME[1]);
    line(s, x - 5, 20, x + 5, 17, CHROME[1]);
  }
  const frame = [[11, 19, 18, 10], [18, 10, 24, 20], [24, 20, 35, 10],
    [35, 10, 18, 10], [24, 20, 11, 19], [35, 8, 42, 19]];
  for (const [x, y, a, b] of frame) {
    line(s, x, y, a, b, teal[1]);
    line(s, x, y - 1, a, b - 1, teal[3]);
  }
  line(s, 18, 10, 17, 6, CHROME[2]);
  rect(s, 13, 5, 8, 2, WALNUT[1]);
  line(s, 35, 9, 33, 4, CHROME[3]);
  line(s, 33, 4, 38, 4, IRON[2]);
  ellipse(s, 24, 20, 2, 2, CHROME[0]);
  px(s, 24, 19, CHROME[3]);
  rect(s, 23, 22, 4, 1, IRON[2]);
}

function bollard(s) {
  post(s, 2, 6, 5, 12);
  ellipse(s, 4, 5, 3, 4, IRON[2]);
  line(s, 2, 5, 3, 2, IRON[4]);
  rect(s, 1, 7, 7, 2, IRON[3]);
  rect(s, 1, 17, 7, 3, IRON[1]);
  rect(s, 2, 17, 4, 1, IRON[3]);
}

function streetSign(s) {
  post(s, 10, 9, 4, 84, CHROME);
  ellipse(s, 11, 92, 4, 2, IRON[2]);
  const blue = CAR_PAINT[3];
  polygon(s, [[3, 4], [20, 8], [20, 14], [3, 10]], PAINT_WHITE[1]);
  polygon(s, [[4, 5], [19, 9], [19, 13], [4, 9]], blue[1]);
  line(s, 4, 5, 19, 9, blue[3]);
  polygon(s, [[2, 12], [21, 8], [21, 15], [2, 19]], PAINT_WHITE[2]);
  polygon(s, [[3, 13], [20, 9], [20, 14], [3, 18]], blue[2]);
  line(s, 4, 13, 19, 10, blue[3]);
  px(s, 11, 13, CHROME[3]);
  rect(s, 7, 24, 10, 13, CHROME[0]);
  rect(s, 7, 24, 9, 12, PAINT_WHITE[2]);
  ellipse(s, 11, 29, 3, 3, POST_RED[2]);
  ellipse(s, 11, 29, 2, 2, PAINT_WHITE[2]);
  line(s, 9, 31, 13, 27, POST_RED[2]);
  rect(s, 9, 33, 5, 1, CHROME[2]);
}

function shrub(s, variation) {
  const lobes = variation ? [[10, 19, 8, 7], [25, 20, 8, 7], [21, 12, 10, 10],
    [12, 15, 8, 8], [27, 17, 6, 6]] : [[10, 19, 8, 7], [24, 19, 9, 8],
    [15, 13, 11, 10], [24, 13, 7, 8], [11, 17, 8, 6]];
  bushes(s, lobes, 29 + variation);
}

function hedge() {
  const sprite = prop('hedge', 64, 36, s => {
    rect(s, 0, 11, 64, 20, FOLIAGE[1]);
    rect(s, 0, 11, 64, 4, FOLIAGE[3]);
    rect(s, 0, 27, 64, 4, FOLIAGE[0]);
    const random = seeded(73);
    for (const [x, y, rx, ry, shade] of [[8, 24, 7, 5, 2], [20, 26, 8, 4, 2],
      [32, 22, 9, 6, 2], [47, 25, 8, 4, 2], [57, 22, 7, 5, 2],
      [5, 13, 7, 5, 3], [16, 12, 9, 5, 4], [30, 12, 8, 6, 3],
      [44, 13, 10, 6, 3], [57, 13, 7, 5, 4], [0, 16, 6, 5, 3]]) {
      const clump = image(18, 16);
      leafCluster(clump, 9, 8, rx - 1, ry, FOLIAGE, shade, random);
      for (let j = 0; j < clump.h; j++) {
        for (let i = 0; i < clump.w; i++) {
          if (clump.data[(j * clump.w + i) * 4 + 3]) {
            px(s, (x + i - 9 + s.w) % s.w, y + j - 8, at(clump, i, j));
          }
        }
      }
    }
  });
  rect(sprite.img, 0, 32, 64, 2, SHADOW);
  return sprite;
}

function flowerBed(s) {
  box(s, 2, 19, 54, 6, 6, LIMESTONE);
  polygon(s, [[8, 18], [12, 14], [58, 14], [54, 18]], SOIL[1]);
  const random = seeded(17);
  for (const [x, y, color] of [[10, 15, 'violet'], [16, 11, 'yellow'], [22, 15, 'pink'],
    [28, 10, 'white'], [33, 14, 'violet'], [39, 10, 'pink'], [44, 15, 'yellow'],
    [50, 11, 'violet'], [55, 14, 'white']]) {
    leafCluster(s, x, y + 3, 4, 3, FOLIAGE, 2, random);
    flower(s, x, y, BLOOM[color]);
  }
  for (const x of [11, 24, 38, 50]) line(s, x, 21, x - 1, 24, LIMESTONE[1]);
}

function dumpster(s) {
  for (const x of [12, 48]) {
    rect(s, x - 2, 39, 8, 3, IRON[2]);
    ellipse(s, x, 43, 3, 3, IRON[1]);
    px(s, x - 1, 42, IRON[4]);
  }
  polygon(s, [[6, 18], [57, 18], [62, 12], [61, 35], [54, 42], [11, 42]], green[1]);
  polygon(s, [[7, 20], [54, 20], [51, 39], [12, 39]], green[2]);
  for (const x of [15, 25, 35, 45]) {
    line(s, x, 22, x + 1, 36, green[3]);
    line(s, x + 2, 22, x + 3, 36, green[1]);
  }
  polygon(s, [[4, 17], [13, 7], [57, 7], [63, 13], [57, 20], [5, 20]], IRON[1]);
  polygon(s, [[6, 16], [15, 8], [34, 8], [31, 16]], green[3]);
  polygon(s, [[33, 16], [36, 8], [56, 8], [61, 12], [56, 16]], green[2]);
  for (const x of [16, 23, 30, 41, 48, 55]) {
    line(s, x, 10, x - 3, 14, x < 35 ? green[2] : green[1]);
    line(s, x + 1, 10, x - 2, 14, x < 35 ? green[4] : green[3]);
  }
  line(s, 8, 16, 29, 16, green[4]);
  line(s, 35, 16, 55, 16, green[3]);
  for (const x of [17, 43]) rect(s, x, 18, 6, 2, IRON[3]);
  rect(s, 12, 33, 37, 2, green[1]);
  rect(s, 20, 27, 5, 2, PAINT_WHITE[0]);
  line(s, 56, 26, 60, 22, green[3]);
  line(s, 19, 38, 24, 38, BRICK_BROWN[2]);
}

function crates(s) {
  box(s, 3, 20, 23, 11, 5, OAK);
  box(s, 4, 10, 17, 11, 5, OAK);
  for (const [x, y, w] of [[4, 20, 21], [5, 10, 15]]) {
    for (const dy of [3, 7]) rect(s, x, y + dy, w, 1, OAK[0]);
    rect(s, x, y + 1, 2, 9, OAK[3]);
    rect(s, x + w - 2, y + 1, 2, 9, OAK[3]);
    px(s, x, y + 2, IRON[2]);
    px(s, x + w - 1, y + 8, IRON[2]);
  }
  box(s, 21, 23, 8, 9, 3, CAR_PAINT[3]);
  rect(s, 22, 22, 7, 2, CAR_PAINT[3][0]);
  for (const x of [22, 25, 28]) rect(s, x, 26, 1, 4, CAR_PAINT[3][0]);
  rect(s, 21, 28, 8, 1, CAR_PAINT[3][3]);
}

function masonry(s, top, bottom, seed) {
  rect(s, 0, top, s.w, bottom - top, BRICK_BROWN[1]);
  const random = seeded(seed);
  for (let y = top; y < bottom - 2; y += 5) {
    const offset = ((y - top) / 5 % 2) * 4;
    for (let x = offset; x < s.w; x += 8) {
      const shade = random() < 0.23 ? 3 : 2;
      const chipped = random() < 0.24;
      for (let i = 0; i < 7; i++) {
        const column = (x + i) % s.w;
        rect(s, column, y, 1, Math.min(4, bottom - y), BRICK_BROWN[shade]);
        if (i < (chipped ? 2 : 4)) px(s, column, y, BRICK_BROWN[shade + 1]);
        if (chipped && i >= 5) px(s, column, y + 3, BRICK_BROWN[1]);
      }
    }
  }
}

function cageBulb(s, glass, highlight) {
  ellipse(s, 53, 50, 3, 4, glass);
  rect(s, 52, 48, 2, 3, highlight);
}

function alleyWall(s) {
  masonry(s, 10, 125, 907);
  rect(s, 0, 5, 96, 5, BRICK_BROWN[3]);
  rect(s, 0, 5, 96, 1, BRICK_BROWN[4]);
  rect(s, 0, 10, 96, 2, BRICK_BROWN[0]);
  for (const [x, y, h] of [[7, 11, 15], [22, 17, 22], [63, 11, 13], [89, 16, 28],
    [26, 111, 13], [78, 96, 23]]) {
    line(s, x, y, x, y + h, BRICK_BROWN[1]);
    line(s, x + 1, y + 2, x + 1, y + h - 4, BRICK_BROWN[3]);
  }
  for (const [x, y, w] of [[4, 119, 6], [17, 122, 9], [68, 119, 8], [84, 121, 10],
    [73, 60, 5], [8, 56, 9], [4, 57, 7]]) {
    rect(s, x, y, w, 1, BRICK_BROWN[1]);
  }
  rect(s, 30, 64, 41, 60, BRICK_BROWN[0]);
  rect(s, 32, 65, 35, 58, IRON[1]);
  rect(s, 34, 67, 30, 54, IRON[2]);
  rect(s, 34, 67, 30, 1, IRON[4]);
  rect(s, 34, 68, 1, 52, IRON[3]);
  rect(s, 39, 73, 21, 13, IRON[1]);
  rect(s, 40, 74, 19, 11, IRON[3]);
  for (let y = 76; y < 85; y += 3) rect(s, 41, y, 17, 1, IRON[1]);
  rect(s, 55, 97, 6, 5, IRON[1]);
  rect(s, 56, 98, 4, 1, CHROME[3]);
  rect(s, 38, 115, 23, 4, IRON[3]);
  line(s, 39, 116, 50, 116, IRON[4]);
  line(s, 40, 108, 43, 110, IRON[3]);
  line(s, 43, 110, 47, 110, IRON[3]);
  rect(s, 32, 121, 35, 3, LIMESTONE[1]);
  rect(s, 33, 121, 32, 1, LIMESTONE[2]);
  rect(s, 8, 41, 17, 14, BRICK_BROWN[0]);
  rect(s, 8, 41, 16, 1, CHROME[2]);
  for (let y = 44; y < 54; y += 2) rect(s, 10, y, 12, 1, CHROME[1]);
  post(s, 78, 19, 7, 97, CHROME);
  rect(s, 74, 16, 10, 5, CHROME[1]);
  rect(s, 74, 16, 9, 1, CHROME[3]);
  for (const y of [34, 58, 98]) {
    rect(s, 76, y, 10, 3, CHROME[0]);
    rect(s, 77, y, 8, 1, CHROME[2]);
  }
  post(s, 12, 72, 4, 49, IRON);
  rect(s, 12, 72, 14, 4, IRON[2]);
  rect(s, 13, 72, 12, 1, IRON[4]);
  ellipse(s, 53, 50, 5, 6, IRON[1]);
  cageBulb(s, CREAM[1], CREAM[3]);
  rect(s, 48, 46, 11, 2, IRON[2]);
  rect(s, 50, 52, 7, 1, IRON[2]);
  rect(s, 53, 47, 1, 8, IRON[1]);
  rect(s, 50, 55, 7, 1, IRON[3]);
}

function alleyGlow(s) {
  cageBulb(s, WARM_LIGHT[2], WARM_LIGHT[4]);
  for (const [x, y, w] of [[51, 46, 5], [48, 50, 2], [56, 50, 3], [50, 55, 7]]) {
    rect(s, x, y, w, 1, WARM_LIGHT[2]);
  }
  for (const y of [47, 48, 49, 50, 52, 53]) {
    s.data.fill(0, (y * s.w + 53) * 4, (y * s.w + 54) * 4);
  }
  s.data.fill(0, (52 * s.w + 50) * 4, (52 * s.w + 57) * 4);
}

function lampGlow(s) {
  lampGlass(s, WARM_LIGHT[4], WARM_LIGHT[3], WARM_LIGHT[4]);
  s.data.fill(0, (26 * s.w + 6) * 4, (26 * s.w + 23) * 4);
}

function parkWall(s, overgrown) {
  masonry(s, 10, 118, 14);
  rect(s, 0, 4, 64, 7, BRICK_BROWN[2]);
  rect(s, 0, 4, 64, 2, BRICK_BROWN[4]);
  rect(s, 0, 8, 64, 2, BRICK_BROWN[3]);
  rect(s, 0, 11, 64, 2, BRICK_BROWN[0]);
  rect(s, 0, 115, 64, 3, BRICK_BROWN[1]);
  const trails = [[7, 21, 24], [16, 11, 32], [27, 14, 17], [43, 23, 29], [54, 15, 21]];
  if (overgrown) trails.push([8, 52, 51], [18, 31, 68], [28, 49, 49], [38, 35, 64], [53, 45, 69]);
  const random = seeded(513);
  for (const [x, start, length] of trails) {
    let lastX = x;
    let lastY = Math.max(5, start - 10);
    for (let y = Math.max(6, start - 8); y < start + length; y += 4) {
      const weave = Math.round(Math.sin(y * 0.27 + x) * 3);
      line(s, lastX, lastY, x + weave, y, FOLIAGE[0]);
      const rx = y < start + length - 8 ? 4 + Math.floor(random() * 3) : 3;
      leafCluster(s, x + weave, y, rx, 3, FOLIAGE, y < 24 ? 3 : 2, random);
      if ((y - Math.max(6, start - 8)) % 12 === 0) {
        const branch = x + weave + (x < 32 ? 5 : -5);
        line(s, x + weave, y, branch, y + 3, FOLIAGE[1]);
        leafCluster(s, branch, y + 3, 3, 3, FOLIAGE, y < 22 ? 3 : 2, random);
      }
      lastX = x + weave;
      lastY = y;
    }
  }
}

function parkModule(name, overgrown) {
  const sprite = prop(name, 64, 120, s => parkWall(s, overgrown), undefined, [32, 120]);
  rect(sprite.img, 0, 119, 64, 1, SHADOW);
  return sprite;
}

const trunkAnchor = [20, 54];
const canopyAnchor = [64, 140];
const lampAnchor = [14, 118];
const alleyAnchor = [48, 128];

export const art = [
  prop('treeTrunk', 40, 56, treeTrunk, [23, 53, 15, 2], trunkAnchor),
  prop('treeCanopy', 128, 104, s => canopy(s, FOLIAGE), undefined, canopyAnchor),
  prop('treeCanopy/autumn', 128, 104, s => canopy(s, autumn), undefined, canopyAnchor),
  prop('lampPost', 28, 120, lampPost, [18, 117, 10, 2], lampAnchor),
  glow('lampPost', 28, 120, lampGlow, lampAnchor),
  prop('bench', 68, 40, bench, [36, 36, 28, 3]),
  prop('bistroSet', 72, 52, bistroSet, [39, 47, 30, 4]),
  prop('umbrellaTable', 88, 104, umbrellaTable, [49, 99, 36, 4], [44, 102]),
  prop('planterBox', 64, 44, planterBox, [34, 39, 28, 4]),
  prop('aFrameSign', 26, 36, aFrameSign, [15, 33, 11, 2]),
  prop('hydrant', 18, 28, hydrant, [10, 25, 7, 2]),
  prop('postBox', 26, 44, postBox, [15, 40, 10, 3]),
  prop('bin', 22, 34, bin, [12, 31, 9, 2]),
  prop('bikeRack', 56, 30, bikeRack, [30, 26, 24, 3]),
  prop('bollard', 10, 22, bollard, [6, 20, 4, 1]),
  prop('streetSign', 24, 96, streetSign, [16, 93, 8, 2], [12, 94]),
  prop('shrub/0', 36, 30, s => shrub(s, 0), [20, 26, 15, 3]),
  prop('shrub/1', 36, 30, s => shrub(s, 1), [20, 26, 15, 3]),
  hedge(),
  prop('flowerBed', 64, 28, flowerBed, [33, 25, 29, 2]),
  prop('dumpster', 68, 50, dumpster, [37, 45, 29, 4]),
  prop('crates', 34, 34, crates, [18, 31, 15, 2]),
  prop('alleyWall', 96, 128, alleyWall, [50, 125, 47, 2], alleyAnchor),
  glow('alleyWall', 96, 128, alleyGlow, alleyAnchor),
  parkModule('parkWall', false),
  parkModule('parkWall/ivy', true),
];

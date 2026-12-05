import { at, ellipse, image, line, opaque, polygon, px, rect, selSprite } from '../pixel.mjs';
import {
  BLOOM, CAR_PAINT, CHROME, CREAM, FOLIAGE, GLASS, GLINT, IRON,
  POST_RED, SHOPFRONT_GREEN, WARM_LIGHT,
} from './palette.mjs';

function wheel(s, x, y, radius) {
  ellipse(s, x, y, radius, radius + 1, IRON[1]);
  ellipse(s, x - 1, y - 1, radius - 2, radius - 1, IRON[2]);
  ellipse(s, x, y, radius - 3, radius - 3, IRON[0]);
  ellipse(s, x, y, radius - 4, radius - 4, CHROME[1]);
  line(s, x - 2, y + 1, x + 1, y - 2, CHROME[3]);
  px(s, x + 2, y + 1, CHROME[2]);
  px(s, x, y, CHROME[0]);
}

// Lens coordinates double as the mask for the additive light layer.
const sideLamps = [
  { shape: [[87, 27], [93, 28], [95, 31], [94, 34], [89, 33], [85, 31]], bars: [[88, 29, 4], [89, 30, 5]] },
  { rear: true, shape: [[6, 25], [12, 25], [14, 27], [12, 30], [5, 32], [5, 27]], bars: [[6, 27, 5], [6, 28, 3]] },
];

const vanLamps = [
  { shape: [[106, 35], [113, 36], [116, 39], [115, 43], [109, 42], [104, 39]], bars: [[108, 37, 5], [109, 38, 5]] },
  { rear: true, shape: [[6, 36], [10, 35], [12, 37], [12, 44], [6, 46]], bars: [[7, 38, 3], [7, 39, 3], [7, 40, 2]] },
];

const frontLamps = [
  { shape: [[7, 60], [12, 59], [20, 62], [20, 66], [9, 66], [7, 64]], bars: [[9, 61, 5], [9, 62, 8], [11, 63, 7]] },
  { shape: [[35, 62], [43, 59], [48, 60], [49, 64], [46, 66], [35, 66]], bars: [[42, 61, 5], [39, 62, 8], [37, 63, 8]] },
];

const rearLamps = [
  { rear: true, shape: [[6, 59], [17, 61], [18, 66], [8, 67], [6, 65]], bars: [[7, 61, 6], [7, 62, 9], [8, 63, 8]] },
  { rear: true, shape: [[38, 61], [49, 59], [49, 65], [47, 67], [37, 66]], bars: [[43, 61, 5], [39, 62, 9], [39, 63, 8]] },
];

function lights(s, lamps, glow = false) {
  for (const { rear, shape, bars } of lamps) {
    if (!glow) polygon(s, shape, rear ? POST_RED[1] : CHROME[0]);
    for (const [x, y, width] of bars) {
      const color = rear
        ? (glow ? POST_RED[3] : POST_RED[2])
        : (glow ? WARM_LIGHT[4] : CHROME[3]);
      rect(s, x, y, width, 1, color);
    }
    if (!glow) px(s, bars[0][0], bars[0][1], rear ? POST_RED[3] : GLINT);
  }
}

function sideCar(s, paint) {
  const [dark, shade, mid, lit, shine] = paint;
  polygon(s, [[5, 26], [9, 21], [16, 18], [25, 8], [34, 5], [55, 5],
    [64, 8], [75, 19], [88, 22], [94, 26], [96, 33], [95, 43], [90, 47],
    [11, 47], [5, 43], [4, 34]], shade);
  polygon(s, [[5, 26], [14, 23], [33, 24], [69, 25], [86, 27], [94, 31],
    [94, 39], [85, 43], [12, 43], [6, 40]], mid);
  polygon(s, [[7, 24], [16, 18], [25, 9], [34, 6], [55, 6], [64, 9],
    [75, 20], [88, 23], [94, 28], [88, 29], [75, 27], [38, 26], [15, 28]], lit);
  polygon(s, [[24, 13], [29, 8], [36, 6], [54, 6], [60, 8], [62, 11],
    [57, 13], [33, 13]], shine);
  polygon(s, [[29, 11], [36, 10], [57, 10], [60, 11], [55, 12],
    [33, 12]], lit);
  polygon(s, [[61, 9], [66, 11], [76, 21], [70, 23], [57, 15]], GLASS[0]);
  polygon(s, [[62, 11], [66, 13], [73, 20], [69, 21], [60, 14]], GLASS[2]);
  line(s, 64, 12, 68, 16, GLASS[3]);
  polygon(s, [[22, 15], [31, 12], [56, 13], [67, 20], [69, 24], [16, 25], [18, 20]], GLASS[0]);
  polygon(s, [[23, 16], [32, 14], [38, 14], [37, 22], [20, 23], [20, 20]], GLASS[2]);
  polygon(s, [[42, 14], [55, 15], [62, 19], [65, 22], [41, 22]], GLASS[2]);
  polygon(s, [[23, 16], [32, 14], [37, 14], [29, 18], [21, 21]], GLASS[3]);
  polygon(s, [[43, 15], [53, 15], [47, 18], [42, 19]], GLASS[3]);
  rect(s, 29, 15, 2, 1, GLINT);
  rect(s, 44, 15, 2, 1, GLINT);
  line(s, 15, 25, 66, 24, CHROME[2]);
  polygon(s, [[72, 23], [79, 22], [87, 24], [92, 27], [80, 26]], shine);
  line(s, 65, 26, 68, 31, dark);
  line(s, 68, 31, 66, 37, shade);
  line(s, 39, 26, 38, 40, shade);
  polygon(s, [[29, 37], [42, 38], [65, 37], [69, 40], [61, 42], [29, 42]], shade);
  polygon(s, [[31, 33], [50, 33], [64, 32], [64, 34], [49, 35], [33, 34]], lit);
  rect(s, 30, 28, 5, 2, shade);
  rect(s, 47, 28, 5, 2, shade);
  rect(s, 30, 28, 3, 1, CHROME[2]);
  rect(s, 47, 28, 3, 1, CHROME[2]);
  polygon(s, [[63, 23], [68, 22], [71, 23], [71, 26], [65, 26]], dark);
  rect(s, 65, 23, 5, 1, lit);
  rect(s, 6, 38, 7, 3, CHROME[1]);
  polygon(s, [[88, 36], [95, 35], [94, 41], [89, 42]], CHROME[0]);
  line(s, 89, 36, 94, 35, CHROME[2]);
  for (const x of [21, 77]) {
    ellipse(s, x, 42, 11, 10, dark);
    wheel(s, x, 44, 8);
    line(s, x - 6, 34, x - 2, 32, lit);
    rect(s, x - 2, 32, 5, 1, lit);
  }
  lights(s, sideLamps);
}

function endCar(s, paint, rear = false) {
  const [dark, shade, mid, lit, shine] = paint;
  for (const x of [6, 42]) {
    polygon(s, [[x, 57], [x + 8, 57], [x + 8, 75], [x + 6, 78],
      [x + 1, 78], [x - 1, 75]], IRON[1]);
    rect(s, x + 1, 70, 2, 6, IRON[2]);
  }
  polygon(s, [[14, 9], [20, 5], [35, 5], [42, 8], [46, 15], [50, 34],
    [51, 55], [51, 68], [48, 74], [41, 76], [14, 76], [7, 74],
    [4, 69], [4, 50], [5, 35], [10, 16]], shade);
  polygon(s, [[14, 9], [20, 5], [35, 5], [42, 8], [45, 15], [47, 36],
    [46, 53], [41, 60], [12, 59], [6, 54], [7, 35], [11, 16]], lit);
  polygon(s, [[37, 7], [42, 9], [46, 17], [50, 35], [51, 57], [47, 62],
    [44, 49], [44, 28]], mid);
  polygon(s, [[11, 28], [14, 15], [18, 9], [23, 7], [34, 7], [39, 10],
    [40, 19], [36, 24], [23, 24]], shine);
  polygon(s, [[16, 21], [18, 13], [22, 9], [26, 8], [22, 12],
    [20, 17]], lit);
  polygon(s, [[9, 28], [13, 17], [13, 23], [10, 33], [8, 37]], GLASS[1]);
  polygon(s, [[43, 17], [47, 30], [48, 38], [46, 34], [43, 24]], GLASS[1]);
  line(s, 10, 29, 12, 23, GLASS[2]);
  if (rear) {
    polygon(s, [[10, 32], [16, 27], [38, 27], [44, 32], [46, 46],
      [42, 50], [13, 50], [8, 46]], GLASS[0]);
    polygon(s, [[12, 33], [17, 29], [37, 29], [42, 33], [43, 45],
      [40, 47], [15, 47], [11, 45]], GLASS[2]);
    polygon(s, [[12, 34], [17, 29], [30, 29], [23, 32], [17, 38],
      [11, 42]], GLASS[3]);
    line(s, 14, 39, 40, 39, GLASS[1]);
    line(s, 14, 43, 41, 43, GLASS[1]);
    line(s, 28, 47, 20, 44, GLASS[0]);
    rect(s, 18, 30, 2, 1, GLINT);
  } else {
    polygon(s, [[14, 27], [20, 24], [35, 24], [41, 27], [48, 44],
      [42, 48], [14, 48], [7, 44]], GLASS[0]);
    polygon(s, [[16, 28], [21, 26], [34, 26], [39, 28], [44, 43],
      [40, 45], [15, 45], [11, 43]], GLASS[2]);
    polygon(s, [[16, 29], [21, 26], [32, 26], [25, 30], [20, 36],
      [12, 42]], GLASS[3]);
    polygon(s, [[37, 28], [40, 31], [44, 43], [39, 44], [36, 42]], GLASS[1]);
    rect(s, 21, 27, 2, 1, GLINT);
    line(s, 16, 44, 26, 45, GLASS[0]);
    line(s, 30, 45, 39, 43, GLASS[0]);
    polygon(s, [[6, 35], [10, 35], [11, 39], [9, 41], [3, 40], [2, 38]], CHROME[0]);
    polygon(s, [[46, 35], [50, 35], [53, 38], [52, 40], [46, 41], [45, 39]], CHROME[0]);
    rect(s, 4, 36, 4, 1, lit);
    rect(s, 47, 36, 3, 1, mid);
  }
  polygon(s, [[8, 49], [15, 52], [39, 52], [46, 49], [49, 57], [47, 62],
    [40, 65], [16, 65], [7, 61], [5, 57]], lit);
  polygon(s, [[11, 51], [17, 53], [36, 53], [33, 55], [16, 56], [8, 55]], shine);
  polygon(s, [[45, 51], [49, 57], [47, 62], [40, 65], [16, 65],
    [10, 62], [37, 61], [43, 58]], mid);
  polygon(s, [[5, 65], [12, 68], [44, 68], [50, 65], [49, 71],
    [45, 74], [11, 74], [6, 71]], mid);
  line(s, 8, 70, 13, 72, CHROME[1]);
  line(s, 42, 72, 48, 70, CHROME[1]);
  if (rear) {
    line(s, 11, 53, 9, 58, mid);
    line(s, 43, 52, 46, 58, shade);
    rect(s, 22, 27, 11, 1, shade);
    line(s, 18, 67, 37, 67, dark);
    rect(s, 21, 63, 14, 6, dark);
    rect(s, 23, 64, 10, 3, CREAM[3]);
    rect(s, 26, 60, 4, 1, CHROME[2]);
    rect(s, 15, 72, 26, 1, CHROME[1]);
    rect(s, 16, 72, 7, 1, CHROME[2]);
  } else {
    polygon(s, [[9, 49], [15, 49], [22, 51], [38, 50], [46, 47],
      [45, 53], [40, 56], [15, 56], [8, 54]], lit);
    line(s, 13, 50, 18, 52, shine);
    rect(s, 18, 52, 10, 1, shine);
    polygon(s, [[19, 62], [36, 62], [34, 68], [21, 68]], CHROME[0]);
    rect(s, 22, 63, 12, 1, IRON[3]);
    rect(s, 23, 65, 10, 1, IRON[2]);
    rect(s, 27, 60, 2, 2, CHROME[3]);
    rect(s, 20, 69, 16, 2, dark);
    rect(s, 10, 69, 4, 2, CHROME[0]);
    rect(s, 42, 69, 4, 2, CHROME[0]);
    px(s, 11, 69, CHROME[2]);
    px(s, 43, 69, CHROME[1]);
  }
  lights(s, rear ? rearLamps : frontLamps);
}

function flowerBadge(s) {
  line(s, 42, 44, 37, 33, FOLIAGE[2]);
  line(s, 42, 44, 45, 31, FOLIAGE[3]);
  polygon(s, [[42, 42], [35, 41], [33, 37], [38, 38]], FOLIAGE[3]);
  polygon(s, [[43, 42], [46, 37], [51, 36], [49, 40]], FOLIAGE[4]);
  for (const [x, y, petals] of [[36, 32, BLOOM.pink], [46, 30, BLOOM.white]]) {
    ellipse(s, x, y, 4, 3, petals[0]);
    ellipse(s, x - 1, y - 1, 3, 2, petals[1]);
    rect(s, x - 2, y - 2, 2, 1, petals[2]);
    px(s, x, y, BLOOM.yellow[2]);
  }
}

function van(s, paint) {
  const [dark, shade, mid, lit, shine = lit] = paint;
  polygon(s, [[5, 16], [9, 10], [17, 6], [68, 6], [80, 9], [88, 15],
    [99, 29], [109, 32], [115, 37], [117, 47], [115, 54], [110, 57],
    [11, 57], [6, 54], [4, 48]], shade);
  polygon(s, [[5, 18], [10, 13], [71, 13], [83, 18], [93, 31], [108, 34],
    [115, 40], [115, 48], [110, 52], [9, 52], [5, 47]], mid);
  polygon(s, [[6, 16], [10, 11], [18, 7], [68, 7], [79, 10], [85, 15],
    [74, 19], [15, 19]], lit);
  polygon(s, [[5, 17], [16, 17], [71, 17], [81, 14], [79, 17],
    [73, 19], [12, 19]], mid);
  line(s, 13, 11, 19, 8, lit);
  rect(s, 20, 8, 33, 1, shine);
  rect(s, 24, 8, 2, 1, GLINT);
  polygon(s, [[12, 23], [17, 21], [63, 21], [67, 24], [67, 41],
    [63, 46], [16, 46], [12, 43]], shade);
  polygon(s, [[13, 24], [18, 22], [62, 22], [66, 25], [66, 40],
    [62, 44], [17, 44], [13, 41]], lit);
  polygon(s, [[15, 40], [20, 42], [60, 42], [65, 38], [65, 42],
    [62, 44], [17, 44]], mid);
  line(s, 15, 26, 18, 23, shine);
  rect(s, 18, 23, 21, 1, shine);
  rect(s, 59, 38, 5, 2, shade);
  rect(s, 60, 38, 3, 1, CHROME[2]);
  flowerBadge(s);
  polygon(s, [[83, 15], [88, 17], [98, 30], [91, 32], [80, 20]], GLASS[0]);
  polygon(s, [[84, 17], [88, 19], [95, 29], [92, 30], [82, 20]], GLASS[2]);
  line(s, 85, 18, 89, 22, GLASS[3]);
  polygon(s, [[72, 21], [79, 21], [90, 32], [90, 35], [71, 35]], GLASS[0]);
  polygon(s, [[73, 23], [78, 23], [87, 32], [73, 33]], GLASS[2]);
  polygon(s, [[73, 23], [78, 23], [81, 26], [73, 29]], GLASS[3]);
  rect(s, 74, 23, 2, 1, GLINT);
  line(s, 70, 36, 70, 51, shade);
  line(s, 73, 35, 86, 35, CHROME[2]);
  rect(s, 74, 39, 6, 2, dark);
  rect(s, 74, 39, 4, 1, CHROME[2]);
  polygon(s, [[88, 33], [93, 32], [95, 34], [94, 37], [89, 37]], CHROME[0]);
  rect(s, 89, 33, 4, 1, CHROME[2]);
  polygon(s, [[97, 31], [108, 34], [112, 37], [104, 37], [96, 35]], lit);
  line(s, 9, 47, 107, 47, shade);
  line(s, 31, 48, 82, 48, lit);
  rect(s, 6, 49, 8, 4, CHROME[0]);
  rect(s, 107, 47, 9, 4, CHROME[0]);
  rect(s, 109, 47, 7, 1, CHROME[2]);
  for (const x of [22, 96]) {
    ellipse(s, x, 51, 12, 11, dark);
    wheel(s, x, 53, 9);
    line(s, x - 7, 42, x - 3, 40, lit);
    rect(s, x - 3, 40, 6, 1, lit);
  }
  lights(s, vanLamps);
}

function vehicleSprite(w, h, paint, draw, shadow) {
  let body;
  const sprite = selSprite(w, h, (s) => {
    body = s;
    draw(s, paint);
  }, shadow);
  // Match the lit contour to the material ramps instead of keeping selout's mixed colours.
  const ramps = [paint, GLASS, CHROME, IRON, POST_RED];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (opaque(body, x, y) || opaque(body, x - 1, y) || opaque(body, x, y - 1)) continue;
      const neighbour = opaque(body, x, y + 1) ? [x, y + 1]
        : opaque(body, x + 1, y) ? [x + 1, y] : null;
      if (!neighbour) continue;
      const colour = at(body, ...neighbour);
      const ramp = ramps.find((material) => material.includes(colour));
      px(sprite, x, y, ramp?.[0] ?? paint[0]);
    }
  }
  return sprite;
}

function variants(name, w, h, anchor, shadow, paints, draw, lamps) {
  const glow = image(w, h);
  lights(glow, lamps, true);
  return [
    ...paints.map((paint, i) => ({
      name: name + '/' + i,
      img: vehicleSprite(w, h, paint, draw, shadow),
      anchor,
    })),
    { name: name + '@glow', img: glow, anchor },
  ];
}

export const art = [
  ...variants('carE', 100, 58, [50, 54], [52, 49, 46, 7], CAR_PAINT, sideCar, sideLamps),
  ...variants('carS', 56, 84, [28, 80], [30, 73, 24, 9], CAR_PAINT, endCar, frontLamps),
  ...variants('carN', 56, 84, [28, 80], [30, 73, 24, 9], CAR_PAINT,
    (s, paint) => endCar(s, paint, true), rearLamps),
  ...variants('vanE', 120, 68, [60, 64], [63, 58, 54, 8],
    [CREAM, SHOPFRONT_GREEN], van, vanLamps),
];

import { ellipse, image, line, polygon, px, rect, seeded } from '../pixel.mjs';
import {
  ASPHALT, BLOOM, COBBLE, CONCRETE, GLASS, GLINT, GRANITE, GRASS, IRON,
  PAINT_WHITE, PAINT_YELLOW, PAVER, SHADOW, SOIL,
} from './palette.mjs';

function sprite(name, w, h, paint) {
  const img = image(w, h);
  paint(img);
  return { name, img };
}

function variants(name, count, w, h, paint) {
  return Array.from({ length: count }, (_, i) =>
    sprite(`${name}/${i}`, w, h, (img) => paint(img, i)));
}

function tile(name, count, paint) {
  return variants(name, count, 32, 32, paint);
}

function path(img, points, color) {
  for (let i = 1; i < points.length; i++) line(img, ...points[i - 1], ...points[i], color);
}

function asphalt(img, variant) {
  rect(img, 0, 0, 32, 32, ASPHALT[2]);
  const patches = [
    [[3, 10], [9, 5], [18, 4], [25, 8], [23, 13], [15, 16], [7, 15]],
    [[5, 19], [10, 13], [19, 14], [28, 20], [27, 25], [21, 28], [9, 26]],
    [[4, 8], [11, 4], [19, 6], [25, 11], [23, 19], [17, 22], [8, 18]],
    [[3, 21], [9, 17], [17, 18], [25, 22], [28, 27], [18, 29], [8, 27]],
  ];
  polygon(img, patches[variant], ASPHALT[variant === 1 ? 1 : 3]);
  const fragments = [
    [[6, 13, 4], [9, 15, 5], [21, 6, 4], [24, 9, 3], [15, 23, 7]],
    [[7, 23, 6], [11, 25, 4], [24, 19, 5], [21, 26, 4], [6, 8, 8]],
    [[4, 11, 4], [20, 8, 5], [23, 10, 5], [11, 19, 3], [20, 23, 6]],
    [[5, 21, 5], [7, 25, 5], [20, 27, 5], [23, 25, 4], [3, 12, 3]],
  ];
  fragments[variant].forEach(([x, y, w], i) => {
    const shade = i === 4 ? (variant === 1 ? 3 : 1) : 2;
    rect(img, x, y, w, 1, ASPHALT[shade]);
    rect(img, x + 1, y + 1, w - 2, 1, ASPHALT[shade]);
  });
  const random = seeded(183 + variant);
  for (let i = 0; i < 14; i++) {
    const x = 3 + Math.floor(random() * 25);
    const y = 3 + Math.floor(random() * 26);
    px(img, x, y, ASPHALT[1]);
    if (i % 3 !== 0) px(img, x - 1, y - 1, ASPHALT[i % 4 === 0 ? 4 : 3]);
  }
  if (variant === 2) {
    path(img, [[7, 24], [11, 21], [15, 21], [19, 17], [25, 15]], ASPHALT[1]);
    path(img, [[7, 23], [11, 20], [15, 20]], ASPHALT[3]);
    path(img, [[15, 21], [16, 24], [19, 26]], ASPHALT[1]);
  }
  if (variant === 3) {
    polygon(img, [[7, 7], [22, 6], [25, 9], [25, 15], [8, 16], [6, 14]], ASPHALT[1]);
    path(img, [[7, 7], [22, 6], [25, 9], [25, 15]], ASPHALT[0]);
    line(img, 10, 8, 19, 8, ASPHALT[2]);
  }
}

function sidewalk(img, variant) {
  const right = variant !== 0;
  rect(img, 0, 0, 32, 32, CONCRETE[3]);
  rect(img, 0, 0, 32, 1, CONCRETE[4]);
  rect(img, 0, 30, 32, 1, CONCRETE[2]);
  rect(img, 0, 31, 32, 1, CONCRETE[0]);
  if (right) {
    rect(img, 30, 0, 1, 31, CONCRETE[2]);
    rect(img, 31, 0, 1, 32, CONCRETE[0]);
  } else {
    rect(img, 0, 1, 1, 29, CONCRETE[4]);
  }
  const random = seeded(right ? 232 : 94);
  for (let i = 0; i < 22; i++) {
    const x = 3 + Math.floor(random() * 23);
    const y = 3 + Math.floor(random() * 25);
    rect(img, x, y, 2 + (i % 3), 1, CONCRETE[i % 4 === 0 ? 2 : 4]);
  }
  if (variant === 2) {
    path(img, [[18, 30], [21, 25], [26, 23], [30, 19]], CONCRETE[1]);
    path(img, [[18, 28], [20, 24], [24, 23]], CONCRETE[4]);
    path(img, [[21, 25], [24, 27], [28, 27]], CONCRETE[2]);
  }
}

// Build full courses even where bricks straddle the tile. The boundary bricks
// use shared profiles, so different variants can sit next to each other.
function pavers(img, variant) {
  rect(img, 0, 0, 32, 32, PAVER[0]);
  for (let row = 0; row < 4; row++) {
    const y = row * 8;
    for (let x = row % 2 ? -8 : 0; x < 32; x += 16) {
      const interior = x === 8;
      const shade = 2 + ((row + (interior ? variant : Number(x === 16))) % 3 === 0 ? 1 : 0);
      rect(img, x + 1, y + 1, 15, 6, PAVER[1]);
      rect(img, x + 1, y + 1, 14, 5, PAVER[shade]);
      rect(img, x + 2, y + 1, 11, 1, PAVER[shade + 1]);
      rect(img, x + 1, y + 2, 1, 3, PAVER[3]);
      rect(img, x + 5, y + 4, 4, 1, PAVER[2]);
      px(img, x + 1, y + 6, PAVER[0]);
      px(img, x + 15, y + 1, PAVER[0]);
    }
  }
  const wear = variant ? [[5, 4], [19, 12], [24, 21], [10, 27]] : [[10, 4], [14, 12], [5, 20], [13, 28]];
  for (const [x, y] of wear) rect(img, x, y, 2, 1, PAVER[1]);
}

function sett(img, x, y, width, tone, chipped) {
  polygon(img, [[x + 1, y], [x + width - 3, y], [x + width - 1, y + 2],
    [x + width - 1, y + 5], [x + width - 3, y + 7], [x + 1, y + 7],
    [x, y + 5], [x, y + 2]], COBBLE[1]);
  polygon(img, [[x + 2, y], [x + width - 3, y], [x + width - 2, y + 2],
    [x + width - 2, y + 4], [x + width - 4, y + 6], [x + 1, y + 6],
    [x, y + 4], [x, y + 2]], COBBLE[tone]);
  path(img, [[x, y + 3], [x + 1, y + 1], [x + width - 4, y + 1]], COBBLE[tone + 1]);
  if (chipped) {
    rect(img, x + 2, y + 4, 2, 1, COBBLE[tone - 1]);
    px(img, x + width - 3, y + 5, COBBLE[1]);
  }
}

function cobble(img, variant) {
  rect(img, 0, 0, 32, 32, COBBLE[0]);
  const courses = [[8, 9, 7, 8], [9, 8, 8, 7], [7, 9, 8, 8], [8, 7, 9, 8]];
  for (let row = 0; row < courses.length; row++) {
    let x = row % 2 ? -4 : 0;
    courses[row].forEach((pitch, col) => {
      const y = row * 8;
      const inner = row > 0 && row < 3 && x >= 4 && x + pitch < 31;
      if (variant === 2 && row === 2 && col === 1) {
        ellipse(img, x + 3, y + 3, 3, 3, SOIL[0]);
        rect(img, x + 2, y + 3, 4, 2, SOIL[1]);
        rect(img, x + 2, y + 2, 2, 1, SOIL[2]);
        px(img, x + 5, y + 5, COBBLE[1]);
      } else {
        const tone = 2 + Number((row + col + (inner ? variant : 0)) % 3 === 1);
        const inset = inner && (row + col + variant) % 3 === 0 ? 1 : 0;
        sett(img, x, y + inset, pitch - 1, tone, inner && (row + col + variant) % 2 === 0);
        if (x < 0) sett(img, x + 32, y, pitch - 1, tone, false);
      }
      x += pitch;
    });
  }
}

function blades(dot, x, y, tall) {
  dot(x - 1, y, GRASS[1]);
  dot(x, y, GRASS[0]);
  dot(x + 1, y, GRASS[1]);
  dot(x - 1, y - 1, GRASS[3]);
  dot(x - 2, y - 2, GRASS[3]);
  dot(x, y - 1, GRASS[2]);
  dot(x + 1, y - 1, GRASS[3]);
  if (tall) dot(x + 1, y - 2, GRASS[4]);
}

function grass(img, variant) {
  rect(img, 0, 0, 32, 32, GRASS[2]);
  const clumps = [
    [[3, 17], [7, 15], [13, 16], [15, 19], [12, 21], [7, 21], [4, 20]],
    [[16, 22], [20, 19], [26, 20], [28, 23], [24, 26], [19, 25]],
    [[9, 7], [13, 4], [18, 5], [21, 8], [17, 11], [12, 11]],
  ];
  clumps.forEach((points, i) => polygon(img,
    points.map(([x, y]) => [x + (i === variant ? 1 : 0), y + (i === variant ? 2 : 0)]), GRASS[1]));
  const positions = [[6, 8], [13, 11], [22, 6], [26, 15], [7, 19], [15, 20], [23, 24], [10, 27]];
  const dot = (x, y, color) => px(img, x, y, color);
  positions.forEach(([x, y], i) => {
    blades(dot, x + ((i + variant) % 3) - 1, y + ((i + 2 * variant) % 3) - 1, i % 3 === 0);
  });
  if (variant === 2) {
    line(img, 20, 16, 21, 11, GRASS[1]);
    rect(img, 18, 14, 2, 1, GRASS[4]);
    px(img, 21, 13, GRASS[3]);
    px(img, 22, 12, GRASS[4]);
    rect(img, 19, 10, 3, 1, BLOOM.white[1]);
    px(img, 20, 9, BLOOM.white[2]);
    px(img, 20, 10, BLOOM.yellow[1]);
    px(img, 20, 11, BLOOM.white[0]);
  }
}

function soil(img) {
  rect(img, 0, 0, 32, 32, SOIL[1]);
  const clods = [[3, 6, 5], [12, 5, 5], [22, 7, 6], [8, 12, 5], [16, 13, 7],
    [25, 15, 4], [3, 20, 6], [12, 22, 6], [22, 23, 7], [7, 27, 3], [18, 28, 5]];
  clods.forEach(([x, y, w], i) => {
    polygon(img, [[x, y], [x + 2, y - 2], [x + w - 2, y - 2], [x + w, y],
      [x + w - 1, y + 2], [x + 1, y + 3]], SOIL[0]);
    rect(img, x + 1, y - 1, w - 2, 1, SOIL[2]);
    rect(img, x, y, w - 2, 1, SOIL[2]);
    if (i % 2 === 0) rect(img, x + 2, y + 1, w - 3, 1, SOIL[1]);
  });
  for (const [x, y] of [[3, 11], [20, 4], [17, 9], [26, 11], [13, 17], [20, 19], [28, 27], [5, 24]]) {
    px(img, x, y, SOIL[2]);
    px(img, x + 1, y + 1, SOIL[0]);
  }
}

function curbS(img) {
  rect(img, 0, 9, 32, 3, SHADOW);
  for (const [x, w] of [[3, 7], [17, 4], [25, 5]]) {
    img.data.fill(0, (11 * 32 + x) * 4, (11 * 32 + x + w) * 4);
  }
  rect(img, 0, 0, 32, 1, GRANITE[4]);
  rect(img, 0, 1, 32, 1, GRANITE[3]);
  rect(img, 0, 2, 32, 7, GRANITE[2]);
  rect(img, 0, 7, 32, 1, GRANITE[1]);
  rect(img, 0, 8, 32, 1, GRANITE[0]);
  for (const [x, y, w] of [[3, 4, 5], [11, 6, 3], [19, 3, 5], [26, 5, 4]]) {
    rect(img, x, y, w, 1, GRANITE[1]);
    rect(img, x, y - 1, w - 2, 1, GRANITE[3]);
  }
  for (const x of [9, 23]) {
    rect(img, x, 1, 1, 8, GRANITE[0]);
    rect(img, x + 1, 2, 1, 5, GRANITE[3]);
  }
}

function curbN(img) {
  rect(img, 0, 0, 32, 4, GRANITE[2]);
  rect(img, 0, 0, 32, 1, GRANITE[4]);
  rect(img, 0, 1, 32, 1, GRANITE[3]);
  for (const x of [9, 23]) {
    rect(img, x, 1, 1, 3, GRANITE[1]);
    rect(img, x + 1, 1, 1, 2, GRANITE[4]);
  }
}

function sideCurb(img, east) {
  rect(img, 0, 0, 6, 32, GRANITE[2]);
  rect(img, 0, 0, 1, 32, GRANITE[east ? 4 : 2]);
  rect(img, east ? 1 : 2, 0, 1, 32, GRANITE[3]);
  rect(img, east ? 4 : 0, 0, 2, 32, GRANITE[east ? 1 : 3]);
  rect(img, east ? 5 : 0, 0, 1, 32, GRANITE[east ? 0 : 4]);
  for (const y of [8, 21]) {
    rect(img, 0, y, 6, 1, GRANITE[1]);
    rect(img, 1, y + 1, 3, 1, GRANITE[3]);
  }
  for (const y of [4, 15, 26]) rect(img, 2, y, 1, 2, GRANITE[1]);
}

function grassEdge(direction) {
  const vertical = direction === 'e' || direction === 'w';
  return sprite(`grassEdge/${direction}`, vertical ? 6 : 32, vertical ? 32 : 6, (img) => {
    function dot(u, v, color) {
      const positions = { n: [u, v], s: [u, 5 - v], e: [5 - v, u], w: [v, u] };
      px(img, ...positions[direction], color);
    }

    for (const [x, w, depth] of [[1, 5, 3], [8, 8, 5], [17, 4, 3], [23, 8, 4]]) {
      for (let u = 0; u < w; u++) dot(x + u, 5, GRASS[2]);
      for (let u = 1; u < w - 1; u++) dot(x + u, 4, GRASS[1]);
      blades(dot, x + 2, 4, depth > 3);
      if (w > 5) {
        blades(dot, x + 5, depth === 5 ? 2 : 3, false);
        dot(x + 5, 3, GRASS[2]);
      }
    }
  });
}

function roadPaint(img, colors, horizontal, seed) {
  const length = horizontal ? img.w : img.h;
  const width = horizontal ? img.h : img.w;
  const dot = (along, across, color) => {
    if (horizontal) px(img, along, across, color);
    else px(img, across, along, color);
  };
  const random = seeded(seed);
  for (let u = 0; u < length; u++) {
    for (let v = 0; v < width; v++) {
      const edge = v === 0 || v === width - 1;
      const end = u < 3 || u >= length - 3;
      const wear = random();
      if ((edge || end) && wear < (end ? 0.32 : 0.06)) continue;
      dot(u, v, colors[edge && v !== 0 ? 1 : 2]);
    }
  }
  for (let u = 5; u < length - 3; u += 5 + Math.floor(random() * 9)) {
    const across = Math.floor(random() * width);
    dot(u, across, colors[0]);
    dot(u + 1, across, colors[1]);
    if (width > 3) dot(u + 1, Math.min(across + 1, width - 1), colors[1]);
  }
}

function manhole(img) {
  ellipse(img, 12.5, 8, 12.5, 7, IRON[0]);
  ellipse(img, 12, 7, 11, 6, IRON[3]);
  ellipse(img, 13, 8, 10, 5, IRON[1]);
  ellipse(img, 13, 7, 9, 4, IRON[2]);
  rect(img, 8, 2, 8, 1, IRON[4]);
  rect(img, 5, 3, 3, 1, IRON[3]);
  for (let y = 4; y <= 10; y += 2) {
    for (let x = y === 6 || y === 8 ? 5 : 8; x < (y === 6 || y === 8 ? 21 : 18); x += 4) {
      rect(img, x, y, 2, 1, IRON[y < 8 ? 3 : 2]);
      px(img, x - 1, y, IRON[2]);
      px(img, x + 1, y + 1, IRON[0]);
    }
  }
  rect(img, 11, 7, 5, 2, IRON[1]);
  rect(img, 12, 7, 3, 1, IRON[3]);
  px(img, 4, 7, IRON[0]);
  px(img, 21, 8, IRON[0]);
}

function stormDrain(img) {
  polygon(img, [[2, 0], [22, 0], [23, 2], [23, 8], [21, 10], [1, 10], [0, 8], [0, 2]], IRON[1]);
  rect(img, 2, 1, 20, 1, IRON[4]);
  rect(img, 1, 2, 22, 6, IRON[3]);
  rect(img, 3, 3, 18, 4, IRON[0]);
  for (let x = 4; x < 21; x += 3) {
    rect(img, x, 3, 1, 4, IRON[3]);
    px(img, x, 3, IRON[4]);
    px(img, x, 6, IRON[2]);
    px(img, x + 1, 6, IRON[2]);
  }
  rect(img, 2, 8, 20, 1, IRON[2]);
}

function oil(img, variant) {
  const shapes = [
    [[0, 7], [3, 4], [7, 4], [9, 1], [16, 0], [21, 3], [23, 6], [20, 9], [12, 11], [6, 10]],
    [[0, 5], [3, 2], [8, 1], [13, 3], [18, 2], [22, 4], [23, 8], [18, 11], [11, 10], [7, 8], [2, 8]],
  ];
  polygon(img, shapes[variant], ASPHALT[1]);
  if (variant === 0) {
    polygon(img, [[4, 6], [9, 5], [12, 3], [18, 3], [21, 6], [16, 9], [8, 9]], ASPHALT[0]);
    path(img, [[4, 6], [8, 5], [10, 4]], IRON[2]);
    path(img, [[12, 2], [16, 2], [18, 3]], GLASS[1]);
    rect(img, 15, 8, 4, 1, IRON[1]);
  } else {
    polygon(img, [[3, 4], [8, 3], [13, 5], [17, 4], [21, 6], [20, 9], [15, 9], [8, 6], [4, 7]], ASPHALT[0]);
    path(img, [[3, 4], [7, 2], [9, 3]], GLASS[1]);
    path(img, [[13, 7], [16, 8], [19, 8]], IRON[2]);
  }
}

function patch(img) {
  const rim = [[1, 3], [11, 2], [25, 2], [35, 0], [42, 2], [42, 9], [43, 13],
    [41, 17], [42, 23], [32, 24], [14, 24], [6, 25], [1, 23], [2, 17], [0, 12]];
  polygon(img, rim, ASPHALT[0]);
  polygon(img, [[3, 4], [24, 4], [35, 2], [40, 3], [41, 13], [39, 18],
    [40, 22], [31, 23], [13, 22], [6, 24], [3, 22], [4, 17], [2, 11]], ASPHALT[1]);
  path(img, [[3, 5], [11, 4], [23, 4], [31, 3]], ASPHALT[2]);
  path(img, [[7, 23], [11, 22], [18, 22], [20, 21]], ASPHALT[2]);
  polygon(img, [[7, 9], [14, 6], [23, 8], [27, 12], [20, 15], [10, 14]], ASPHALT[2]);
  path(img, [[29, 3], [28, 8], [31, 13], [28, 17], [30, 23]], ASPHALT[0]);
  path(img, [[31, 13], [36, 12], [41, 13]], ASPHALT[0]);
  for (const [x, y] of [[7, 19], [13, 11], [19, 9], [23, 17], [33, 7], [35, 19]]) {
    rect(img, x, y, 2, 1, ASPHALT[3]);
    px(img, x + 1, y + 1, ASPHALT[0]);
  }
}

function crack(img, spine, branch, lips) {
  path(img, spine, ASPHALT[1]);
  path(img, branch, ASPHALT[1]);
  for (const [x, y] of lips) rect(img, x, y, 2, 1, ASPHALT[3]);
  const [x, y] = spine[2];
  px(img, x, y, ASPHALT[0]);
}

function puddle(img, wide) {
  const edge = wide
    ? [[0, 9], [4, 6], [10, 5], [14, 2], [22, 1], [28, 3], [34, 4], [39, 7],
      [38, 10], [34, 12], [24, 12], [18, 15], [10, 14], [7, 12], [2, 12]]
    : [[0, 7], [3, 5], [8, 5], [12, 2], [18, 1], [23, 3], [27, 5], [26, 8],
      [22, 10], [16, 9], [12, 11], [6, 10]];
  polygon(img, edge, GLASS[2]);
  const water = wide
    ? [[2, 9], [7, 7], [12, 6], [16, 3], [22, 2], [30, 5], [35, 5], [38, 7],
      [35, 10], [25, 10], [17, 13], [11, 13], [7, 11]]
    : [[2, 7], [8, 6], [13, 3], [18, 2], [23, 4], [26, 5], [23, 8], [15, 8], [11, 10], [7, 9]];
  polygon(img, water, GLASS[3]);
  if (wide) {
    rect(img, 13, 5, 11, 1, GLASS[4]);
    rect(img, 25, 5, 3, 1, GLASS[4]);
    rect(img, 17, 5, 2, 1, GLINT);
    rect(img, 20, 9, 8, 1, GLASS[4]);
    rect(img, 12, 12, 5, 1, GLASS[2]);
    rect(img, 7, 10, 5, 1, GLASS[4]);
    rect(img, 30, 7, 5, 1, GLASS[2]);
  } else {
    rect(img, 11, 4, 10, 1, GLASS[4]);
    px(img, 15, 4, GLINT);
    rect(img, 6, 8, 6, 1, GLASS[4]);
    rect(img, 16, 7, 5, 1, GLASS[2]);
  }
}

function treeGrate(img) {
  ellipse(img, 21.5, 14, 21.5, 13, IRON[0]);
  ellipse(img, 21, 13, 21, 12, IRON[3]);
  ellipse(img, 22, 14, 20, 11, IRON[2]);
  ellipse(img, 22, 14, 11, 7, IRON[0]);
  ellipse(img, 22, 14, 9, 5, SOIL[1]);
  for (const [x, y, w] of [[15, 13, 3], [19, 10, 5], [20, 15, 4], [25, 13, 4], [25, 17, 3]]) {
    rect(img, x, y, w, 1, SOIL[2]);
    rect(img, x + 1, y + 1, w - 1, 1, SOIL[0]);
  }
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12;
    const x = Math.cos(a);
    const y = Math.sin(a);
    const outer = [Math.round(22 + x * 18), Math.round(14 + y * 10)];
    const inner = [Math.round(22 + x * 13), Math.round(14 + y * 8)];
    line(img, ...inner, ...outer, IRON[0]);
    px(img, outer[0] - 1, outer[1] - 1, IRON[i >= 12 ? 3 : 2]);
  }
  rect(img, 16, 2, 9, 1, IRON[4]);
  rect(img, 19, 8, 5, 1, IRON[3]);
  for (const [x, y] of [[4, 14], [21, 4], [39, 14], [22, 24]]) px(img, x, y, IRON[4]);
}

function leaves(img) {
  const leaves = [
    [4, 5, 1, PAINT_YELLOW], [12, 3, -1, PAVER], [23, 6, 1, PAVER],
    [16, 11, 1, PAINT_YELLOW], [5, 15, -1, PAVER], [27, 15, -1, PAINT_YELLOW],
    [12, 17, 1, PAVER],
  ];
  for (const [x, y, lean, colors] of leaves) {
    const shade = colors.length - 3;
    polygon(img, [[x - lean * 2, y - 1], [x, y - 1], [x, y - 2], [x + lean * 2, y],
      [x + lean, y + 2], [x - lean, y + 1]], colors[shade]);
    line(img, x - lean, y, x + lean, y, colors[shade + 1]);
    px(img, x, y - 1, colors[shade + 2]);
    px(img, x + lean * 2, y + 2, SOIL[2]);
  }
}

export const art = [
  ...tile('asphalt', 4, asphalt),
  ...tile('sidewalk', 3, sidewalk),
  ...tile('pavers', 2, pavers),
  ...tile('cobble', 3, cobble),
  ...tile('grass', 3, grass),
  sprite('soil', 32, 32, soil),
  sprite('curbS', 32, 12, curbS),
  sprite('curbN', 32, 4, curbN),
  sprite('curbE', 6, 32, (img) => sideCurb(img, true)),
  sprite('curbW', 6, 32, (img) => sideCurb(img, false)),
  ...['n', 's', 'e', 'w'].map(grassEdge),
  sprite('laneDash', 28, 3, (img) => roadPaint(img, PAINT_YELLOW, true, 53)),
  sprite('bayLine', 3, 40, (img) => roadPaint(img, PAINT_WHITE, false, 158)),
  sprite('stopLine', 6, 64, (img) => roadPaint(img, PAINT_WHITE, false, 119)),
  sprite('zebra', 10, 56, (img) => roadPaint(img, PAINT_WHITE, false, 99)),
  sprite('manhole', 26, 16, manhole),
  sprite('stormDrain', 24, 10, stormDrain),
  ...variants('oil', 2, 24, 12, oil),
  sprite('patch', 44, 26, patch),
  sprite('crack/0', 24, 10, (img) => crack(img,
    [[1, 8], [5, 6], [9, 6], [15, 3], [22, 2]], [[9, 6], [12, 8], [16, 8]], [[6, 5], [12, 4]])),
  sprite('crack/1', 34, 15, (img) => crack(img,
    [[1, 2], [7, 3], [14, 7], [20, 6], [25, 10], [32, 12]], [[14, 7], [15, 10], [19, 13]], [[8, 3], [21, 6], [27, 10]])),
  sprite('crack/2', 40, 17, (img) => crack(img,
    [[1, 15], [7, 12], [14, 12], [19, 7], [24, 7], [30, 3], [38, 1]],
    [[19, 7], [21, 10], [27, 12], [30, 15]], [[4, 12], [20, 6], [32, 2]])),
  sprite('puddle/0', 40, 16, (img) => puddle(img, true)),
  sprite('puddle/1', 28, 12, (img) => puddle(img, false)),
  sprite('treeGrate', 44, 28, treeGrate),
  sprite('leaves', 32, 20, leaves),
];

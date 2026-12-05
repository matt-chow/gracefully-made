import { image, px, rect, ellipse, polygon, line, seeded, selSprite, opaque, at } from '../pixel.mjs';
import {
  BRASS, BRICK, CHROME, CONCRETE, COOL_LIGHT, CREAM, GLASS, GLINT, IRON,
  LEATHER, OAK, PAINT_YELLOW, SHOPFRONT_GREEN as GREEN, SLATE, VERDIGRIS,
  WALNUT, WARM_LIGHT, CAR_PAINT,
} from './palette.mjs';

export const art = [];

function tile(name, w, h, draw, anchor) {
  const img = image(w, h);
  draw(img);
  art.push({ name, img, anchor });
}

// Keep the primitive's selective edge placement, using palette shades for its lit edge.
const edgeShades = new Map();
for (const ramp of [BRASS, BRICK, CHROME, CONCRETE, COOL_LIGHT, CREAM, GLASS, IRON,
  LEATHER, OAK, PAINT_YELLOW, GREEN, SLATE, VERDIGRIS, WALNUT, WARM_LIGHT, ...CAR_PAINT]) {
  for (const shade of ramp) edgeShades.set(shade, ramp[0]);
}
edgeShades.set(GLINT, CREAM[0]);

function prop(name, w, h, draw, shadow, emit) {
  const anchor = [w / 2, h];
  let clean;
  const img = selSprite(w, h, canvas => {
    clean = canvas;
    draw(canvas);
    if (emit) emit(canvas, false);
  }, shadow);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (opaque(clean, x, y) || opaque(clean, x - 1, y) || opaque(clean, x, y - 1)) continue;
    if (opaque(clean, x, y + 1)) px(img, x, y, edgeShades.get(at(clean, x, y + 1)));
    else if (opaque(clean, x + 1, y)) px(img, x, y, edgeShades.get(at(clean, x + 1, y)));
  }
  art.push({ name, img, anchor });
  if (emit) tile(name + '@glow', w, h, canvas => emit(canvas, true), anchor);
}

function bands(img, y, shades, x = 0, w = img.w) {
  shades.forEach((shade, row) => rect(img, x, y + row, w, 1, shade));
}

function panel(img, x, y, w, h, ramp) {
  rect(img, x, y, w, h, ramp[0]);
  rect(img, x + 1, y + 1, w - 2, h - 2, ramp[1]);
  rect(img, x + 2, y + 2, w - 4, h - 4, ramp[3]);
  rect(img, x + 3, y + 3, w - 5, h - 5, ramp[2]);
  line(img, x + 3, y + h - 3, x + w - 3, y + h - 3, ramp[1]);
  line(img, x + w - 3, y + 3, x + w - 3, y + h - 3, ramp[1]);
}

function grain(img, x, y, w, color) {
  rect(img, x, y, w, 1, color);
  rect(img, x + 2, y + 1, w - 4, 1, color);
}

tile('floor/library', 32, 32, img => {
  for (let row = 0; row < 2; row++) for (let col = 0; col < 2; col++) {
    const horizontal = row === col;
    for (let stave = 0; stave < 4; stave++) {
      for (let u = 0; u < 16; u++) for (let v = 0; v < 4; v++) {
        const start = 2 + (stave * 7 + row * 3) % 9;
        let shade = stave === 2 ? 2 : 3;
        if (u === 15 || v === 3) shade--;
        if (v === 0 && u >= start && u < start + 5) shade++;
        if (v === 2 && u > start && u < start + 4) shade--;
        const across = stave * 4 + v;
        px(img, col * 16 + (horizontal ? u : across), row * 16 + (horizontal ? across : u), WALNUT[shade]);
      }
    }
  }
});

tile('floor/boardgame', 32, 32, img => {
  rect(img, 0, 0, 32, 32, OAK[3]);
  for (const [y, joint, offset] of [[0, 6, 0], [8, 21, 2], [16, 13, 5], [24, 27, 8]]) {
    rect(img, 0, y, 32, 1, OAK[4]);
    rect(img, 0, y + 7, 32, 1, OAK[2]);
    rect(img, joint, y, 1, 7, OAK[2]);
    rect(img, joint + 1, y + 1, 1, 5, OAK[4]);
    grain(img, offset, y + 3, 8, OAK[4]);
    line(img, 16 + offset, y + 5, 22 + offset, y + 5, OAK[2]);
  }
});

function flecks(img, seed, count, colors) {
  const random = seeded(seed);
  for (let i = 0; i < count; i++) {
    const cell = i * 13 % 49;
    const x = 1 + cell % 7 * 4 + Math.floor(random() * 3);
    const y = 1 + Math.floor(cell / 7) * 4 + Math.floor(random() * 3);
    const shade = colors[i % colors.length];
    px(img, x, y, shade);
    if (i % 3 === 0) {
      px(img, x + 1, y, shade);
      px(img, x, y + 1, colors[0]);
    }
  }
}

tile('floor/lounge', 32, 32, img => {
  rect(img, 0, 0, 32, 32, SLATE[1]);
  for (let y = 0; y < 32; y += 16) for (let x = 0; x < 32; x += 16) {
    const vertical = (x === y);
    rect(img, x, y, 15, 15, SLATE[2]);
    for (const [a, b, length] of [[3, 2, 7], [8, 5, 5], [3, 10, 9], [6, 13, 6]]) {
      const startX = x + (vertical ? b : a);
      const startY = y + (vertical ? a : b);
      line(img, startX, startY, startX + (vertical ? 0 : length),
        startY + (vertical ? length : 0), SLATE[1]);
    }
    px(img, x + 14, y + 14, SLATE[0]);
  }
  flecks(img, 218, 8, [SLATE[3], COOL_LIGHT[0], COOL_LIGHT[1]]);
});

tile('floor/gym', 32, 32, img => {
  rect(img, 0, 0, 32, 32, GLASS[2]);
  flecks(img, 418, 33, [GLASS[1], SLATE[3], GLASS[3], SLATE[2], CONCRETE[2]]);
});

function wainscot(img, y, ramp) {
  rect(img, 0, y, 128, 112 - y, ramp[2]);
  for (let x = 0; x < 128; x += 32) {
    panel(img, x + 3, y + 8, 26, 98 - y, ramp);
    line(img, x + 7, y + 12, x + 7, 99, ramp[3]);
    line(img, x + 31, y + 6, x + 31, 105, ramp[1]);
  }
  bands(img, y, [ramp[4], ramp[3], ramp[3], ramp[2], ramp[1], ramp[0]]);
  bands(img, 106, [ramp[3], ramp[2], ramp[1], ramp[1], ramp[1], ramp[0]]);
}

tile('backWall/library', 128, 112, img => {
  rect(img, 0, 0, 128, 112, GREEN[1]);
  for (let y = 18; y < 70; y += 16) for (let x = 8; x < 128; x += 16) {
    const cy = y + (x % 32 === 8 ? 0 : 5);
    polygon(img, [[x, cy - 6], [x + 2, cy - 2], [x + 6, cy], [x + 2, cy + 2],
      [x, cy + 6], [x - 2, cy + 2], [x - 6, cy], [x - 2, cy - 2]], GREEN[2]);
    line(img, x, cy - 3, x, cy + 3, GREEN[0]);
    line(img, x - 3, cy, x + 3, cy, GREEN[0]);
    px(img, x, cy - 1, GREEN[3]);
    px(img, x - 2, cy - 1, GREEN[3]);
    px(img, x + 2, cy + 1, GREEN[0]);
  }
  bands(img, 0, [WALNUT[3], WALNUT[4], WALNUT[3], WALNUT[2], WALNUT[3], WALNUT[1], WALNUT[0], GREEN[0]]);
  wainscot(img, 71, WALNUT);
}, [64, 112]);

tile('backWall/boardgame', 128, 112, img => {
  rect(img, 0, 0, 128, 112, BRICK[3]);
  for (const [x, y, w] of [[6, 21, 11], [26, 44, 19], [58, 24, 17], [84, 54, 15], [109, 34, 10]]) {
    grain(img, x, y, w, BRICK[4]);
    line(img, x + 3, y + 3, x + w - 1, y + 3, BRICK[2]);
  }
  polygon(img, [[44, 55], [55, 51], [67, 53], [73, 57], [65, 62], [51, 61]], BRICK[4]);
  bands(img, 54, [BRICK[3], BRICK[2], BRICK[2]], 55, 10);
  bands(img, 58, [BRICK[3], BRICK[2]], 49, 10);
  bands(img, 0, [CREAM[1], CREAM[3], CREAM[3], CREAM[2], CREAM[1], BRICK[2]]);
  wainscot(img, 72, OAK);
}, [64, 112]);

tile('backWall/lounge', 128, 112, img => {
  rect(img, 0, 0, 128, 112, SLATE[1]);
  for (let x = 0; x < 128; x += 32) {
    panel(img, x + 2, 9, 28, 73, SLATE);
    line(img, x + 6, 22, x + 6, 70, SLATE[3]);
    line(img, x + 25, 40, x + 25, 76, SLATE[1]);
    rect(img, x + 3, 92, 24, 9, SLATE[2]);
    line(img, x + 3, 92, x + 26, 92, SLATE[3]);
  }
  bands(img, 0, [SLATE[3], SLATE[4], SLATE[3], SLATE[2], SLATE[1], SLATE[0]]);
  bands(img, 83, [SLATE[0], COOL_LIGHT[0], COOL_LIGHT[1], COOL_LIGHT[2], COOL_LIGHT[0], SLATE[0]]);
  bands(img, 105, [OAK[4], OAK[3], OAK[3], OAK[2], OAK[2], OAK[1], OAK[0]]);
}, [64, 112]);

tile('backWall/lounge@glow', 128, 112, img => {
  bands(img, 85, [COOL_LIGHT[1], COOL_LIGHT[2]]);
}, [64, 112]);

const holdRamps = [PAINT_YELLOW, VERDIGRIS, CAR_PAINT[0], CAR_PAINT[3], CAR_PAINT[9]];
const holdShapes = [
  [[-4, 1], [-3, -2], [2, -3], [5, 0], [3, 3], [-2, 3]],
  [[-3, 3], [-3, 0], [-1, -1], [0, -5], [3, -4], [4, -1], [0, 4]],
  [[-5, 0], [-2, -3], [3, -2], [5, 1], [1, 3], [-3, 2]],
  [[-3, 0], [-1, -2], [2, -2], [3, 0], [2, 2], [-2, 2]],
];

tile('backWall/gym', 128, 112, img => {
  rect(img, 0, 0, 128, 112, CONCRETE[2]);
  for (let col = 0; col < 4; col++) {
    const x = col * 32;
    const top = col % 2 ? 48 : 56;
    rect(img, x, top, 32, 48, CONCRETE[1]);
    rect(img, x, 0, 1, 102, CONCRETE[0]);
    rect(img, x + 1, 0, 1, 102, CONCRETE[3]);
    rect(img, x + 2, top, 30, 1, CONCRETE[0]);
    rect(img, x + 2, top + 1, 30, 1, CONCRETE[3]);
    for (const [dx, y, w] of [[5, 12, 15], [9, 39, 18], [4, 65, 11], [11, 88, 17]]) {
      grain(img, x + dx, y + col % 2 * 3, w, CONCRETE[y < top ? 3 : 2]);
    }
    for (const y of [8, 29, 44, 62, 78, 96]) {
      px(img, x + 5, y, CONCRETE[0]);
      px(img, x + 26, y + 3, CONCRETE[0]);
    }
  }
  const random = seeded(749);
  for (let row = 0; row < 7; row++) for (let col = 0; col < 8; col++) {
    const x = 6 + col * 16 + Math.floor(random() * 5);
    const y = 12 + row * 13 + Math.floor(random() * 8);
    const kind = Math.floor(random() * holdShapes.length);
    const shape = holdShapes[kind];
    const ramp = holdRamps[(col * 3 + row) % holdRamps.length];
    polygon(img, shape.map(([dx, dy]) => [x + dx + 1, y + dy + 2]), CONCRETE[0]);
    polygon(img, shape.map(([dx, dy]) => [x + dx, y + dy]), ramp[1]);
    if (kind === 1) line(img, x + 1, y - 4, x, y - 1, ramp[2]);
    else line(img, x - 1, y - 1, x + 1, y - 2, ramp[2]);
    if (kind !== 3) line(img, x + 1, y + 1, x + 2, y, ramp[0]);
    px(img, x, y, ramp[0]);
  }
  bands(img, 0, [CONCRETE[3], CONCRETE[4], CONCRETE[3], CONCRETE[1], CONCRETE[0]]);
  bands(img, 101, [SLATE[1], SLATE[3], SLATE[4], SLATE[3], SLATE[2], SLATE[2],
    SLATE[2], SLATE[2], SLATE[1], SLATE[1], SLATE[0]]);
  for (const x of [31, 63, 95, 127]) rect(img, x, 104, 1, 6, SLATE[1]);
}, [64, 112]);

for (const [room, cap, face] of [
  ['library', WALNUT, WALNUT], ['boardgame', OAK, BRICK],
  ['lounge', OAK, SLATE], ['gym', CONCRETE, SLATE],
]) {
  tile('wallTop/' + room, 32, 16, img => {
    bands(img, 0, [cap[2], cap[3], cap[3], cap[2], cap[2], cap[2], cap[2], cap[2],
      cap[2], cap[2], cap[3], cap[4], cap[3], cap[1], cap[0], cap[2]]);
    grain(img, 4, 4, 11, cap[3]);
    line(img, 18, 8, 26, 8, cap[3]);
  });
  tile('frontSill/' + room, 32, 26, img => {
    rect(img, 0, 0, 32, 26, face[2]);
    bands(img, 0, [cap[4], cap[4], cap[3], cap[3], cap[2], cap[1], cap[0]]);
    if (room === 'gym') {
      bands(img, 9, [SLATE[1], SLATE[3], SLATE[3], SLATE[2], SLATE[2], SLATE[2],
        SLATE[2], SLATE[2], SLATE[2], SLATE[2], SLATE[1], SLATE[0]]);
      for (const x of [7, 23]) {
        line(img, x, 12, x, 18, SLATE[1]);
        line(img, x + 1, 12, x + 1, 17, SLATE[3]);
      }
    } else {
      for (const x of [2, 18]) panel(img, x, 9, 12, 13, face);
    }
    bands(img, 23, [face[3], face[1], face[0]]);
    grain(img, 6, 2, 9, cap[2]);
  });
}

function shelf(img, x, y, w, ramp = OAK) {
  bands(img, y, [ramp[4], ramp[3], ramp[2], ramp[1], ramp[0]], x, w);
  line(img, x + 4, y + 2, x + w - 8, y + 2, ramp[3]);
}

const spineRamps = [LEATHER, GREEN, GLASS, BRASS, CREAM, CAR_PAINT[9], BRICK];

prop('bookcase', 64, 96, img => {
  rect(img, 3, 90, 4, 4, OAK[1]);
  rect(img, 53, 90, 5, 4, OAK[0]);
  rect(img, 4, 7, 54, 84, OAK[1]);
  rect(img, 8, 10, 45, 68, WALNUT[0]);
  const random = seeded(77);
  for (const y of [26, 43, 60, 77]) {
    for (let x = 9; x < 50;) {
      const w = Math.min(51 - x, 3 + Math.floor(random() * 5));
      const h = 8 + Math.floor(random() * 8);
      const ramp = spineRamps[Math.floor(random() * spineRamps.length)];
      rect(img, x, y - h, w, h, ramp[2]);
      rect(img, x, y - h, 1, h, ramp[3]);
      rect(img, x + w - 1, y - h, 1, h, ramp[1]);
      if (w >= 4) rect(img, x + 1, y - h + 2, w - 2, 1, ramp[3]);
      if (w >= 5) rect(img, x + 1, y - 4, w - 2, 1, ramp[0]);
      x += w;
    }
    shelf(img, 6, y, 50);
  }
  rect(img, 5, 9, 2, 72, OAK[3]);
  rect(img, 54, 9, 2, 72, OAK[2]);
  panel(img, 8, 82, 21, 9, OAK);
  panel(img, 30, 82, 22, 9, OAK);
  shelf(img, 2, 3, 58);
  shelf(img, 3, 89, 56);
  bands(img, 30, [BRASS[0], BRASS[3], BRASS[1]], 6, 52);
  for (let y = 40; y <= 88; y += 8) {
    const x = 38 + Math.floor((y - 40) / 5);
    rect(img, x, y, 8, 2, BRASS[0]);
    rect(img, x, y, 8, 1, BRASS[3]);
  }
  for (const x of [36, 44]) {
    line(img, x, 32, x + 12, 94, BRASS[0]);
    line(img, x + 1, 32, x + 13, 94, BRASS[2]);
    px(img, x, 31, BRASS[4]);
  }
}, [33, 94, 29, 1]);

function arch(img, left, right, top, bottom, color) {
  polygon(img, [[left, bottom], [left, top + 15], [left + 2, top + 9],
    [left + 6, top + 4], [left + 12, top], [right - 12, top],
    [right - 6, top + 4], [right - 2, top + 9], [right, top + 15], [right, bottom]], color);
}

prop('archWindow', 40, 64, img => {
  arch(img, 3, 36, 2, 59, WALNUT[1]);
  arch(img, 4, 34, 3, 58, OAK[3]);
  arch(img, 7, 32, 7, 56, OAK[1]);
  arch(img, 8, 31, 9, 55, GLASS[1]);
  polygon(img, [[8, 29], [14, 22], [18, 21], [18, 25], [8, 36]], GLASS[2]);
  polygon(img, [[21, 24], [29, 15], [31, 18], [21, 30]], GLASS[2]);
  polygon(img, [[8, 52], [15, 46], [21, 49], [26, 44], [31, 47], [31, 55], [8, 55]], GLASS[0]);
  rect(img, 18, 9, 3, 46, OAK[1]);
  rect(img, 18, 10, 1, 45, OAK[3]);
  bands(img, 29, [OAK[3], OAK[2], OAK[0]], 7, 26);
  line(img, 5, 18, 5, 54, OAK[4]);
  line(img, 9, 10, 15, 5, OAK[4]);
  bands(img, 56, [OAK[4], OAK[3], OAK[3], OAK[2], OAK[1]], 2, 36);
  px(img, 12, 14, GLINT);
}, undefined, (img, glow) => {
  const moon = glow ? COOL_LIGHT[1] : GLASS[3];
  line(img, 13, 24, 16, 21, moon);
  line(img, 23, 22, 27, 18, moon);
  line(img, 23, 25, 25, 23, moon);
});

prop('greenLamp', 14, 16, img => {
  ellipse(img, 7, 13, 4, 1, BRASS[0]);
  ellipse(img, 6, 12, 4, 1, BRASS[2]);
  rect(img, 6, 6, 2, 6, BRASS[1]);
  rect(img, 6, 7, 1, 5, BRASS[3]);
  polygon(img, [[1, 6], [3, 2], [5, 1], [9, 1], [11, 3], [12, 7], [1, 7]], GREEN[2]);
  line(img, 3, 4, 5, 2, GREEN[4]);
  line(img, 5, 2, 8, 2, GREEN[3]);
  rect(img, 2, 6, 10, 2, GREEN[0]);
  px(img, 10, 9, BRASS[2]);
}, [8, 14, 5, 1], (img, glow) => {
  rect(img, 3, 7, 7, 1, WARM_LIGHT[glow ? 3 : 2]);
  px(img, 5, 7, WARM_LIGHT[4]);
});

function gameBox(img, x, y, w, h, ramp, motif) {
  rect(img, x, y, w, h, ramp[0]);
  rect(img, x + 1, y + 1, w - 3, h - 2, ramp[2]);
  line(img, x + 1, y, x + w - 3, y, ramp[3]);
  rect(img, x + w - 2, y + 1, 1, h - 2, ramp[1]);
  if (motif === 0) {
    rect(img, x + 3, y + 2, w - 7, 1, CREAM[2]);
    if (h > 5) rect(img, x + 5, y + 4, w - 10, 1, ramp[3]);
  } else if (motif === 1) {
    px(img, x + 4, y + 2, CREAM[3]);
    px(img, x + 5, y + 3, CREAM[2]);
    px(img, x + 4, y + 4, CREAM[3]);
  } else {
    rect(img, x + 3, y + 2, w - 7, h - 4, ramp[1]);
    line(img, x + 4, y + h - 3, x + Math.min(w - 4, 8), y + 2, ramp[3]);
  }
}

prop('gameWall', 96, 64, img => {
  for (const y of [21, 39, 56]) {
    for (const x of [12, 77]) {
      polygon(img, [[x, y + 3], [x + 7, y + 3], [x + 3, y + 8], [x, y + 8]], OAK[1]);
      line(img, x + 1, y + 4, x + 1, y + 7, OAK[3]);
    }
    shelf(img, 3, y, 90);
  }
  const games = [
    [7, 15, 25, 6, GREEN, 0], [10, 9, 21, 6, BRICK, 1], [13, 4, 17, 5, BRASS, 0],
    [35, 3, 14, 18, GLASS, 2], [49, 8, 11, 13, LEATHER, 1],
    [63, 14, 25, 7, CREAM, 0], [68, 8, 21, 6, GREEN, 0], [66, 3, 20, 5, LEATHER, 1],
    [7, 27, 13, 12, BRICK, 2], [20, 30, 10, 9, BRASS, 1],
    [32, 32, 30, 7, LEATHER, 0], [37, 26, 23, 6, GLASS, 0],
    [65, 29, 12, 10, CREAM, 2], [78, 26, 11, 13, VERDIGRIS, 1],
    [7, 50, 28, 6, CREAM, 1], [10, 44, 22, 6, VERDIGRIS, 0],
    [37, 45, 13, 11, BRICK, 2], [50, 46, 10, 10, GLASS, 1],
    [63, 50, 27, 6, BRASS, 0], [67, 44, 20, 6, LEATHER, 1],
  ];
  for (const box of games) gameBox(img, ...box);
});

function die(img, x, y, ramp, pips) {
  polygon(img, [[x, y + 2], [x + 3, y], [x + 9, y + 2], [x + 10, y + 9],
    [x + 7, y + 12], [x, y + 10]], ramp[1]);
  polygon(img, [[x, y + 2], [x + 3, y], [x + 9, y + 2], [x + 7, y + 4], [x, y + 3]], ramp[3]);
  polygon(img, [[x, y + 3], [x + 7, y + 4], [x + 7, y + 11], [x, y + 10]], ramp[2]);
  for (const [u, v] of pips) px(img, x + u, y + v, ramp[0]);
}

prop('posterDice', 28, 36, img => {
  panel(img, 2, 2, 24, 32, OAK);
  rect(img, 6, 6, 16, 24, CREAM[3]);
  rect(img, 8, 8, 12, 20, BRICK[4]);
  die(img, 8, 15, GREEN, [[2, 5], [3, 7], [5, 9]]);
  die(img, 11, 8, CREAM, [[2, 5], [5, 6], [2, 8], [5, 9]]);
  px(img, 9, 13, CREAM[3]);
  px(img, 19, 23, CREAM[3]);
  line(img, 6, 30, 21, 30, CREAM[1]);
});

prop('pennants', 96, 16, img => {
  const cord = [[1, 2], [16, 5], [32, 7], [48, 8], [64, 7], [80, 5], [94, 2]];
  cord.slice(1).forEach(([x, y], i) => line(img, ...cord[i], x, y, OAK[2]));
  for (const [x, y, ramp, tip] of [[7, 3, BRICK, 4], [19, 5, BRASS, 5],
    [32, 7, VERDIGRIS, 4], [45, 7, LEATHER, 6], [58, 7, GLASS, 5],
    [71, 6, BRICK, 6], [83, 4, BRASS, 6]]) {
    polygon(img, [[x, y], [x + 9, y + 1], [x + tip, y + 8]], ramp[2]);
    line(img, x + 1, y + 1, x + 7, y + 2, ramp[3]);
    line(img, x + 7, y + 3, x + tip, y + 7, ramp[1]);
  }
  px(img, 1, 2, BRASS[3]);
  px(img, 94, 2, BRASS[3]);
});

const neonBook = [
  [[7, 8], [13, 6], [21, 6], [28, 8], [34, 12], [40, 8], [47, 6], [51, 6], [55, 8]],
  [[7, 8], [7, 17], [14, 15], [22, 15], [29, 17], [34, 20], [40, 17], [47, 15], [51, 15], [55, 17], [55, 8]],
  [[34, 12], [34, 20]],
];
const neonMoon = [[[64, 2], [64, 5], [66, 8], [70, 9], [68, 11], [64, 11],
  [61, 9], [60, 6], [61, 4], [64, 2]]];

function trace(img, paths, color, dx = 0, dy = 0) {
  for (const path of paths) {
    path.slice(1).forEach(([x, y], i) =>
      line(img, path[i][0] + dx, path[i][1] + dy, x + dx, y + dy, color));
  }
}

prop('neonStudy', 72, 24, img => {
  polygon(img, [[3, 6], [12, 3], [25, 3], [34, 7], [45, 3], [64, 2],
    [68, 5], [68, 20], [44, 20], [35, 23], [26, 21], [4, 21]], SLATE[0]);
  line(img, 4, 6, 11, 4, SLATE[2]);
  rect(img, 8, 18, 2, 1, CHROME[1]);
  rect(img, 64, 16, 2, 1, CHROME[1]);
  for (const paths of [neonBook, neonMoon]) {
    trace(img, paths, COOL_LIGHT[0], -1, 0);
    trace(img, paths, COOL_LIGHT[1], 0, 1);
  }
}, undefined, (img, glow) => {
  trace(img, neonBook, COOL_LIGHT[glow ? 3 : 2]);
  trace(img, neonMoon, COOL_LIGHT[glow ? 3 : 2]);
  for (const [x, y] of [[14, 6], [19, 6], [48, 6], [34, 15], [61, 9], [65, 11]]) {
    px(img, x, y, COOL_LIGHT[3]);
  }
});

const skyline = [
  [6, 35, 11], [16, 27, 9], [26, 34, 12], [38, 23, 11],
  [48, 31, 14], [61, 19, 9], [70, 28, 10], [80, 36, 10],
];
const cityLights = [];
for (const [x, y, w] of skyline) {
  for (let row = y + 4; row < 50; row += 5) for (let col = x + 2; col < x + w - 1; col += 3) {
    if ((col * 3 + row) % 7 < 3 && (col < 30 || col > 33) && (col < 61 || col > 64)) {
      cityLights.push([col, row]);
    }
  }
}

prop('cityWindow', 96, 64, img => {
  rect(img, 3, 3, 90, 56, SLATE[1]);
  rect(img, 5, 5, 86, 51, SLATE[3]);
  rect(img, 7, 7, 82, 47, GLASS[1]);
  polygon(img, [[7, 41], [19, 35], [34, 36], [47, 32], [61, 34], [79, 31],
    [89, 33], [89, 54], [7, 54]], GLASS[2]);
  for (const [x, y, w] of skyline) {
    rect(img, x + 1, y, w - 1, 54 - y, SLATE[0]);
    rect(img, x + 1, y, 1, 54 - y, SLATE[2]);
    rect(img, x + 2, y - 1, w - 4, 2, SLATE[1]);
  }
  for (const [x, y, w] of [[10, 39, 5], [40, 29, 7], [71, 33, 6], [81, 41, 6]]) {
    line(img, x, y, x + w, y, SLATE[1]);
  }
  rect(img, 64, 15, 3, 4, SLATE[1]);
  line(img, 65, 10, 65, 15, SLATE[3]);
  px(img, 65, 10, LEATHER[3]);
  for (const [x, y] of [[12, 15], [25, 11], [36, 17], [52, 16], [75, 12], [82, 20]]) px(img, x, y, GLASS[3]);
  for (const x of [31, 62]) {
    rect(img, x, 6, 3, 49, SLATE[0]);
    rect(img, x, 7, 1, 46, SLATE[3]);
  }
  line(img, 7, 7, 88, 7, GLASS[3]);
  line(img, 7, 8, 7, 34, GLASS[3]);
  bands(img, 54, [SLATE[4], SLATE[3], SLATE[3], SLATE[2], SLATE[1], SLATE[0]], 2, 92);
  line(img, 5, 4, 29, 4, SLATE[4]);
}, undefined, (img, glow) => {
  cityLights.forEach(([x, y], i) => rect(img, x, y, 1, i % 5 === 0 ? 2 : 1,
    glow ? WARM_LIGHT[2 + i % 2] : BRASS[2 + i % 2]));
});

prop('clock', 18, 18, img => {
  ellipse(img, 8, 8, 7, 7, SLATE[1]);
  ellipse(img, 8, 8, 6, 6, SLATE[3]);
  ellipse(img, 8, 8, 5, 5, CREAM[3]);
  line(img, 4, 4, 7, 2, SLATE[4]);
  for (const [x, y] of [[8, 4], [12, 8], [8, 12], [4, 8]]) px(img, x, y, CREAM[0]);
  line(img, 8, 8, 6, 6, SLATE[1]);
  line(img, 8, 8, 11, 6, SLATE[1]);
  px(img, 8, 8, BRASS[2]);
});

prop('pullUpBar', 64, 28, img => {
  for (const x of [9, 48]) {
    panel(img, x, 8, 7, 18, CHROME);
    px(img, x + 2, 11, GLINT);
    px(img, x + 2, 22, CHROME[2]);
    polygon(img, [[x + 2, 22], [x - 3, 11], [x - 2, 5], [x + 1, 5], [x + 5, 22]], CHROME[0]);
    line(img, x - 2, 8, x + 3, 20, CHROME[2]);
    line(img, x - 1, 8, x + 4, 18, CHROME[1]);
  }
  line(img, 3, 7, 60, 7, IRON[0]);
  bands(img, 4, [CHROME[1], CHROME[3], CHROME[2], CHROME[0]], 4, 56);
  for (const x of [7, 46]) {
    bands(img, 4, [IRON[2], IRON[3], IRON[2], IRON[1]], x, 11);
    for (let i = 1; i < 11; i += 2) px(img, x + i, 5, IRON[2]);
  }
  px(img, 25, 5, GLINT);
});

prop('chalkTub', 14, 14, img => {
  line(img, 2, 4, 1, 7, IRON[1]);
  line(img, 1, 7, 3, 9, CHROME[2]);
  polygon(img, [[2, 4], [11, 4], [10, 11], [9, 12], [4, 12], [3, 11]], VERDIGRIS[1]);
  rect(img, 4, 6, 4, 5, VERDIGRIS[2]);
  line(img, 4, 6, 4, 10, VERDIGRIS[3]);
  rect(img, 5, 7, 3, 2, CREAM[2]);
  ellipse(img, 6, 4, 5, 2, VERDIGRIS[3]);
  ellipse(img, 6, 4, 4, 1, CREAM[3]);
  px(img, 4, 3, GLINT);
  px(img, 8, 4, CREAM[1]);
}, [8, 12, 5, 1]);

prop('gymSign', 64, 20, img => {
  polygon(img, [[3, 4], [60, 4], [59, 15], [55, 17], [46, 16], [34, 17],
    [20, 16], [8, 17], [4, 15]], SLATE[2]);
  bands(img, 2, [CHROME[3], CHROME[1], CHROME[0]], 2, 60);
  line(img, 5, 5, 57, 5, SLATE[3]);
  line(img, 6, 6, 6, 14, SLATE[3]);
  polygon(img, [[17, 14], [28, 6], [34, 10], [39, 7], [48, 14]], PAINT_YELLOW[0]);
  polygon(img, [[17, 13], [28, 6], [34, 9], [39, 7], [47, 13]], PAINT_YELLOW[1]);
  line(img, 23, 10, 28, 6, PAINT_YELLOW[2]);
  line(img, 28, 6, 31, 8, CREAM[3]);
  line(img, 37, 8, 39, 7, PAINT_YELLOW[2]);
  for (const x of [11, 52]) rect(img, x, 10, 3, 1, SLATE[4]);
  line(img, 8, 16, 19, 15, SLATE[1]);
  line(img, 46, 15, 55, 16, SLATE[1]);
});

function stairFrame(img) {
  const surround = [[3, 110], [3, 20], [6, 12], [13, 6], [23, 2], [48, 2],
    [58, 6], [65, 12], [68, 20], [68, 110]];
  polygon(img, surround, OAK[1]);
  polygon(img, [[5, 108], [5, 20], [8, 13], [15, 7], [24, 4], [47, 4],
    [57, 8], [63, 13], [65, 20], [65, 108]], OAK[3]);
  polygon(img, [[10, 108], [10, 22], [13, 16], [19, 11], [26, 8], [44, 8],
    [53, 11], [59, 16], [61, 22], [61, 108]], OAK[0]);
  line(img, 5, 20, 5, 103, OAK[4]);
  line(img, 8, 13, 15, 7, OAK[4]);
  line(img, 24, 4, 46, 4, OAK[4]);
  line(img, 66, 23, 66, 103, OAK[0]);
  line(img, 7, 61, 7, 89, OAK[2]);
  line(img, 63, 38, 63, 67, OAK[2]);
  panel(img, 2, 102, 9, 8, OAK);
  panel(img, 61, 102, 9, 8, OAK);
  polygon(img, [[32, 2], [39, 2], [38, 8], [33, 8]], OAK[4]);
}

function stairs(img, up) {
  stairFrame(img);
  polygon(img, [[12, 104], [12, 23], [16, 17], [26, 11], [44, 11],
    [55, 16], [59, 23], [59, 104]], up ? WALNUT[0] : SLATE[0]);
  polygon(img, [[12, 24], [17, 19], [30, 39], [31, 78], [12, 104]], WALNUT[1]);
  polygon(img, [[53, 18], [59, 24], [59, 104], [43, 77], [43, 40]], WALNUT[1]);
  if (!up) {
    polygon(img, [[17, 20], [26, 11], [45, 11], [55, 20], [57, 42], [15, 42]], SLATE[1]);
    line(img, 21, 25, 49, 25, SLATE[2]);
    line(img, 23, 26, 50, 26, SLATE[0]);
    polygon(img, [[17, 33], [54, 33], [58, 39], [13, 39]], WALNUT[2]);
    line(img, 20, 34, 43, 34, WALNUT[3]);
    polygon(img, [[12, 39], [20, 44], [36, 104], [12, 104]], WALNUT[1]);
    polygon(img, [[59, 39], [52, 44], [36, 104], [59, 104]], WALNUT[0]);
  }
  line(img, 13, 32, 13, 96, OAK[2]);
  line(img, 58, 30, 58, 96, OAK[0]);

  const rows = up ? [39, 44, 50, 57, 65, 74, 84, 95, 104] : [37, 49, 60, 70, 79, 87, 94, 100, 104];
  rows.slice(0, -1).forEach((y, i) => {
    const x = up ? 26 - i * 2 : 13 + i * 2;
    const w = 72 - x * 2;
    const h = rows[i + 1] - y;
    const shade = up ? Math.floor(i / 2) : Math.floor((7 - i) / 2);
    const ramp = up ? OAK : WALNUT;
    rect(img, x, y, w, h, ramp[shade]);
    rect(img, x, y, w, 1, ramp[shade + 1]);
    rect(img, x + 1, y + 1, w - 5, 2, ramp[shade + 1]);
    rect(img, x + w - 4, y + 1, 4, h - 1, ramp[Math.max(0, shade - 1)]);
    rect(img, x + 1, y + h - 1, w - 4, 1, ramp[Math.max(0, shade - 1)]);
    if (shade >= 2) {
      line(img, x + 4, y + 4, x + 11 + i, y + 4, ramp[shade + 1]);
      line(img, x + w - 14, y + h - 3, x + w - 7, y + h - 3, ramp[shade - 1]);
    }
  });

  if (up) {
    for (const [x, y, foot] of [[17, 70, 100], [22, 56, 81], [26, 45, 67], [29, 36, 55]]) {
      rect(img, x, y, 2, foot - y, OAK[1]);
      line(img, x, y, x, foot, OAK[3]);
    }
    line(img, 16, 73, 30, 32, OAK[0]);
    line(img, 16, 71, 30, 31, OAK[4]);
    ellipse(img, 16, 71, 2, 2, OAK[3]);
    px(img, 15, 70, OAK[4]);
  } else {
    for (const [x, y] of [[55, 38], [51, 49], [47, 60], [44, 69]]) {
      line(img, x, y, x + 3, y + 2, BRASS[0]);
      px(img, x + 2, y + 1, BRASS[2]);
    }
    line(img, 56, 34, 43, 71, BRASS[0]);
    line(img, 55, 34, 42, 71, BRASS[2]);
    line(img, 55, 34, 50, 48, BRASS[3]);
    px(img, 55, 34, BRASS[4]);
  }
  bands(img, 104, up ? [OAK[4], OAK[3], OAK[2], OAK[1], OAK[0]]
    : [OAK[4], OAK[3], WALNUT[2], WALNUT[1], WALNUT[0]], 11, 50);
}

prop('stairsUp', 72, 112, img => stairs(img, true), [39, 110, 31, 1]);
prop('stairsDown', 72, 112, img => stairs(img, false), [39, 110, 31, 1]);

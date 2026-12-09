import { image, px, rect, ellipse, polygon, line, seeded, selSprite } from '../pixel.mjs';
import {
  BRASS, BRICK, CERAMIC, CHROME, COFFEE, COOL_LIGHT, CREAM, FOLIAGE, GLASS, GLINT, IRON,
  LEATHER, LIMESTONE, MARBLE, OAK, POST_RED, SHOPFRONT_GREEN as GREEN, SLATE, VERDIGRIS, WALNUT, WARM_LIGHT,
} from './palette.mjs';

export const art = [];

function tile(name, w, h, draw, anchor) {
  const img = image(w, h);
  draw(img);
  art.push({ name, img, anchor });
}

function prop(name, w, h, draw, shadow, anchor) {
  art.push({ name, img: selSprite(w, h, draw, shadow), anchor });
}

function litProp(name, w, h, draw, emit, shadow, anchor) {
  prop(name, w, h, img => {
    draw(img);
    emit(img);
  }, shadow, anchor);
  tile(name + '@glow', w, h, emit, anchor);
}

// A raised panel with a bevel catching light on its top and left.
function panel(img, x, y, w, h, wood) {
  rect(img, x, y, w, h, wood[0]);
  rect(img, x + 1, y + 1, w - 2, h - 2, wood[1]);
  rect(img, x + 2, y + 2, w - 4, h - 4, wood[3]);
  rect(img, x + 3, y + 3, w - 6, h - 6, wood[2]);
  line(img, x + 2, y + h - 3, x + w - 3, y + h - 3, wood[1]);
  line(img, x + w - 3, y + 3, x + w - 3, y + h - 4, wood[1]);
}

const herringbone = (name, WOOD, seed) => tile(name, 32, 32, img => {
  const random = seeded(seed);
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const phase = (row + col) % 8;
      if (phase !== 0 && phase !== 4) continue;
      const horizontal = phase === 0;
      const base = random() < 0.22 ? 2 : 3;
      const grain = random() < 0.35 ? 3 + Math.floor(random() * 5) : 99; // only the odd board shows a grain streak
      for (let across = 0; across < 4; across++) {
        for (let along = 0; along < 16; along++) {
          let shade = base;
          if (across === (horizontal ? 0 : 1) && along > 2 && along < 7) shade++;
          if (along === 15 || across === 3) shade = base - 1;
          if (across === 2 && along >= grain && along < grain + 4 && base === 3) shade = 2;
          const x = (col * 4 + (horizontal ? along : across)) % 32;
          const y = (row * 4 + (horizontal ? across : along)) % 32;
          px(img, x, y, WOOD[shade]);
        }
      }
    }
  }
});
herringbone('floorOak', OAK, 921);
herringbone('floor/walnut', WALNUT, 377);

/** Wide boards in long staggered runs: few seams and a narrow tonal range, so the room reads calm under furniture. */
const planks = (name, WOOD, seed) => tile(name, 64, 32, img => {
  const random = seeded(seed);
  for (let row = 0; row < 4; row++) {
    const y = row * 8, seam = (row * 37 + 11) % 64;
    for (let x = 0; x < 64; x++) for (let dy = 0; dy < 8; dy++) px(img, x, y + dy, WOOD[dy === 7 ? 2 : 3]);
    line(img, seam, y, seam, y + 6, WOOD[2]);
    // a faint long grain line on some boards
    if (random() < 0.6) { const gx = (seam + 8 + Math.floor(random() * 20)) % 64; line(img, gx, y + 3, Math.min(63, gx + 10), y + 3, WOOD[2]); }
  }
});
planks('floor/oakPlank', OAK, 140);
planks('floor/ash', ['#6b5a4e', '#9a8470', '#c2aa8c', '#d6c09f', '#e6d6b8'], 141);

// Honed slate flags in a running bond, cool and quiet.
tile('floor/slate', 32, 32, img => {
  const random = seeded(77);
  rect(img, 0, 0, 32, 32, SLATE[1]);
  for (let y = 0; y < 32; y += 16) for (let x = (y / 16) * 8; x < 40; x += 16) {
    const s = random() < 0.35 ? 2 : 3;
    for (let dy = 0; dy < 15; dy++) for (let dx = 0; dx < 15; dx++) px(img, (x + dx) % 32, y + dy, dy === 0 ? SLATE[4] : SLATE[s]);
  }
});

// Square quarry tiles in fired-clay reds, each lit top-left with a dark grout line.
tile('floor/terracotta', 32, 32, img => {
  const random = seeded(55);
  rect(img, 0, 0, 32, 32, BRICK[1]);
  for (let y = 0; y < 32; y += 16) for (let x = 0; x < 32; x += 16) {
    const s = random() < 0.3 ? 2 : 3;
    rect(img, x, y, 15, 15, BRICK[s]);
    line(img, x, y, x + 14, y, BRICK[s + 1]);
    line(img, x, y + 1, x, y + 13, BRICK[s + 1]);
    line(img, x + 1, y + 14, x + 14, y + 14, BRICK[s - 1]);
    line(img, x + 14, y + 1, x + 14, y + 13, BRICK[s - 1]);
    for (let i = 0; i < 3; i++) px(img, x + 3 + Math.floor(random() * 9), y + 3 + Math.floor(random() * 9), BRICK[s - 1]);
  }
});

// Pale marble set on the diagonal with small slate keystones.
tile('floor/marble', 32, 32, img => {
  rect(img, 0, 0, 32, 32, MARBLE[3]);
  for (let y = 0; y < 32; y += 16) for (let x = 0; x < 32; x += 16) {
    line(img, x, y + 15, x + 15, y + 15, MARBLE[1]);
    line(img, x + 15, y, x + 15, y + 14, MARBLE[1]);
    line(img, x + 2, y + 9, x + 8, y + 3, MARBLE[2]); // vein
    line(img, x + 8, y + 3, x + 11, y + 5, MARBLE[2]);
    rect(img, x + 14, y + 14, 2, 2, LIMESTONE[0]);
    px(img, x + 14, y + 14, LIMESTONE[1]);
  }
});

tile('floorChecker', 32, 32, img => {
  rect(img, 0, 0, 32, 32, CREAM[0]);
  for (let y = 0; y < 32; y += 8) {
    for (let x = 0; x < 32; x += 8) {
      const green = (x + y) % 16 !== 0;
      const ramp = green ? GREEN : CREAM;
      rect(img, x, y, 7, 7, ramp[2]);
      line(img, x, y, x + 6, y, ramp[3]);
      line(img, x, y + 1, x, y + 5, ramp[3]);
      line(img, x + 6, y + 1, x + 6, y + 6, ramp[1]);
      px(img, x + 2, y + 2, ramp[3]);
    }
  }
});

function brick(img, x, y, w, h, shade) {
  rect(img, x, y, w, h, BRICK[shade]);
  line(img, x, y, x + w - 2, y, BRICK[shade + 1]);
  line(img, x + 1, y + h - 1, x + w - 1, y + h - 1, BRICK[shade - 1]);
  px(img, x + 2, y + 1, BRICK[shade + 1]);
}

tile('backWall', 128, 112, img => {
  rect(img, 0, 0, 128, 112, CREAM[3]);
  for (const [x, y, length] of [[15, 23, 13], [43, 51, 19], [83, 17, 10], [97, 58, 14]]) {
    line(img, x, y, x + length, y, CREAM[2]);
    line(img, x + 4, y + 2, x + length - 3, y + 2, CREAM[2]);
  }
  for (const [x, y, wide] of [[20, 44, true], [100, 29, false]]) {
    polygon(img, [[x - 3, y + 3], [x + 5, y - 2], [x + 17, y - 2],
      [x + 22, y + 5], [x + 12, y + 12], [x - 2, y + 8]], CREAM[2]);
    brick(img, x + 3, y - 1, 10, 4, 3);
    brick(img, x - 1, y + 4, 9, 4, 2);
    if (wide) {
      brick(img, x + 9, y + 4, 10, 4, 3);
      line(img, x + 4, y + 9, x + 12, y + 9, BRICK[4]);
    } else {
      line(img, x + 9, y + 5, x + 15, y + 5, BRICK[4]);
    }
  }
  [CREAM[1], CREAM[3], CREAM[3], CREAM[2], CREAM[1], CREAM[2]].forEach((shade, y) =>
    rect(img, 0, y, 128, 1, shade));
  rect(img, 0, 72, 128, 40, OAK[2]);
  for (let x = 0; x < 128; x += 32) {
    panel(img, x + 3, 80, 26, 25, OAK);
    line(img, x + 7, 88, x + 7, 98, OAK[3]);
    line(img, x + 24, 92, x + 24, 99, OAK[1]);
    line(img, x + 31, 78, x + 31, 105, OAK[1]);
  }
  [OAK[4], OAK[3], OAK[3], OAK[2], OAK[1], OAK[0]].forEach((shade, y) =>
    rect(img, 0, 72 + y, 128, 1, shade));
  rect(img, 0, 106, 128, 6, OAK[1]);
  rect(img, 0, 106, 128, 1, OAK[3]);
  rect(img, 0, 111, 128, 1, OAK[0]);
}, [64, 112]);

tile('wallTop', 32, 16, img => {
  rect(img, 0, 0, 32, 16, WALNUT[1]);
  rect(img, 0, 2, 32, 9, WALNUT[2]);
  for (const [x, y, w] of [[2, 4, 8], [15, 6, 12], [24, 9, 8], [0, 9, 4]]) {
    rect(img, x, y, w, 1, WALNUT[3]);
  }
  rect(img, 0, 11, 32, 1, WALNUT[4]);
  rect(img, 0, 12, 32, 2, WALNUT[3]);
  rect(img, 0, 14, 32, 1, WALNUT[0]);
});

tile('frontSill', 32, 26, img => {
  rect(img, 0, 0, 32, 26, BRICK[1]);
  for (let row = 0; row < 3; row++) {
    for (let col = -1; col < 2; col++) {
      brick(img, col * 16 + (row % 2) * 8, 8 + row * 6, 15, 5, 2 + ((col + 3 + row) % 2));
    }
  }
  [4, 4, 3, 3, 3, 2, 1, 0].forEach((shade, y) => rect(img, 0, y, 32, 1, LIMESTONE[shade]));
  line(img, 8, 2, 9, 4, LIMESTONE[2]);
  line(img, 9, 4, 13, 4, LIMESTONE[2]);
});

tile('doorMat', 64, 28, img => {
  const random = seeded(645);
  polygon(img, [[6, 2], [58, 2], [62, 6], [62, 23], [58, 26],
    [5, 26], [1, 23], [1, 7]], OAK[0]);
  rect(img, 5, 5, 54, 18, OAK[2]);
  rect(img, 7, 7, 50, 14, OAK[3]);
  for (let y = 7; y < 21; y += 2) {
    for (let x = 8 + y % 4; x < 54; x += 4) {
      rect(img, x, y, 2 + Math.floor(random() * 2), 1, OAK[random() < 0.75 ? 2 : 4]);
    }
  }
  line(img, 7, 4, 56, 4, OAK[4]);
  line(img, 6, 5, 6, 22, OAK[3]);
  line(img, 8, 23, 56, 23, OAK[1]);
});

function marble(img, x, y, w, h) {
  rect(img, x, y, w, h, MARBLE[3]);
  polygon(img, [[x, y + h - 5], [x + 8, y + h - 8], [x + 14, y + h - 16],
    [x + 21, y + h - 18], [x + 25, y + h - 13], [x + w, y + h - 5],
    [x + w, y + h - 3], [x + 23, y + h - 10], [x + 20, y + h - 15],
    [x + 16, y + h - 14], [x + 11, y + h - 7], [x, y + h - 3]], MARBLE[2]);
  line(img, x + 8, y + h - 8, x + 14, y + h - 16, MARBLE[1]);
  line(img, x + 14, y + h - 16, x + 19, y + h - 17, MARBLE[1]);
  line(img, x + 19, y + h - 17, x + 24, y + h - 21, MARBLE[2]);
}

function counterFace(img, x, y, w, h = 44) {
  rect(img, x, y + 6, w, h - 6, GREEN[2]);
  rect(img, x, y + 6, w, 3, GREEN[0]);
  panel(img, x + 2, y + 11, w - 4, 23, GREEN);
  rect(img, x, y + 34, w, h - 34, GREEN[1]);
  rect(img, x, y + h - 1, w, 1, GREEN[0]);
  rect(img, x + 4, y + 35, 3, 6, BRASS[0]);
  rect(img, x, y + 37, w, 3, BRASS[1]);
  rect(img, x, y + 37, w, 1, BRASS[3]);
  px(img, x + 5, y + 37, BRASS[4]);
  [3, 3, 2, 2, 1, 0].forEach((shade, row) => rect(img, x, y + row, w, 1, MARBLE[shade]));
}

tile('counterFront', 32, 44, img => counterFace(img, 0, 0, 32));
tile('counterTop', 32, 24, img => marble(img, 0, 0, 32, 24));
for (const [side, left] of [['L', true], ['R', false]]) {
  prop('counterEnd' + side, 12, 68, img => {
    const edge = left ? 1 : 0;
    const w = 11;
    counterFace(img, edge, 24, w, 42);
    rect(img, edge, 1, w, 23, MARBLE[3]);
    line(img, edge + 1, 4, edge + 7, 11, MARBLE[2]);
    line(img, edge + 7, 11, edge + 6, 16, MARBLE[1]);
    line(img, edge + 6, 16, edge + 10, 20, MARBLE[2]);
    const rim = left ? 1 : 10;
    rect(img, rim, 2, 1, 23, MARBLE[left ? 2 : 1]);
    rect(img, rim, 30, 1, 35, GREEN[left ? 3 : 0]);
  }, [6, 67, 5, 1]);
}

function cup(img, x, y, w, h, ceramic = CERAMIC) {
  ellipse(img, x + w, y + 3, 2, 2, ceramic[0]);
  px(img, x + w + 1, y + 2, ceramic[2]);
  px(img, x + w, y + 3, ceramic[3]);
  polygon(img, [[x, y], [x + w - 1, y], [x + w - 2, y + h - 2],
    [x + w - 3, y + h], [x + 2, y + h], [x + 1, y + h - 2]], ceramic[1]);
  rect(img, x + 1, y + 2, 2, h - 3, ceramic[2]);
  rect(img, x + 2, y + h - 2, w - 4, 1, ceramic[0]);
  ellipse(img, x + (w - 1) / 2, y, w / 2, 1.5, ceramic[3]);
  line(img, x + 1, y, x + w - 2, y, ceramic[0]);
}

litProp('espressoMachine', 72, 60, img => {
  rect(img, 10, 51, 8, 5, CHROME[0]);
  rect(img, 53, 50, 8, 6, CHROME[0]);
  rect(img, 11, 52, 5, 2, CHROME[2]);
  rect(img, 54, 52, 5, 2, CHROME[1]);
  polygon(img, [[4, 22], [6, 16], [13, 12], [52, 12], [62, 15], [68, 22],
    [67, 43], [60, 50], [5, 50]], CHROME[0]);
  polygon(img, [[5, 23], [8, 17], [14, 13], [51, 13], [60, 16], [63, 22],
    [59, 27], [8, 27]], CHROME[3]);
  polygon(img, [[58, 18], [64, 19], [67, 23], [66, 42], [61, 47], [57, 45],
    [60, 36], [60, 24]], CHROME[1]);
  line(img, 64, 24, 64, 39, CHROME[2]);
  line(img, 62, 24, 62, 30, CHROME[3]);
  line(img, 63, 39, 61, 42, CHROME[0]);
  rect(img, 8, 24, 50, 23, CHROME[1]);
  rect(img, 13, 29, 41, 16, CHROME[0]);
  rect(img, 16, 39, 35, 5, CHROME[1]);
  line(img, 15, 43, 51, 43, CHROME[2]);
  rect(img, 5, 23, 5, 23, CHROME[2]);
  line(img, 6, 25, 6, 42, CHROME[3]);
  rect(img, 55, 27, 5, 19, CHROME[2]);
  polygon(img, [[7, 20], [11, 17], [52, 17], [59, 20], [60, 26],
    [56, 30], [9, 30], [6, 27]], CHROME[2]);
  rect(img, 9, 20, 47, 3, CHROME[3]);
  rect(img, 11, 20, 12, 1, CHROME[4]);
  rect(img, 10, 28, 46, 2, CHROME[0]);
  for (const x of [22, 43]) {
    rect(img, x - 5, 29, 10, 4, CHROME[1]);
    ellipse(img, x, 33, 5, 2, CHROME[0]);
    line(img, x - 4, 32, x + 2, 32, CHROME[3]);
    px(img, x - 3, 32, GLINT);
    rect(img, x - 3, 34, 6, 2, BRASS[1]);
    rect(img, x - 3, 34, 3, 1, BRASS[3]);
    line(img, x + 2, 34, x + 9, 37, CHROME[0]);
    line(img, x + 5, 36, x + 11, 38, COFFEE[0]);
    line(img, x + 7, 37, x + 11, 38, COFFEE[1]);
    line(img, x + 7, 36, x + 9, 36, WALNUT[3]);
    rect(img, x - 1, 36, 2, 2, CHROME[2]);
    ellipse(img, x, 23, 4, 3, CHROME[0]);
    line(img, x - 2, 21, x + 1, 21, BRASS[3]);
    rect(img, x - 4, 14, 8, 1, CHROME[1]);
  }
  ellipse(img, 57, 32, 3, 3, BRASS[0]);
  line(img, 56, 31, 58, 31, BRASS[3]);
  line(img, 57, 34, 59, 40, CHROME[0]);
  line(img, 59, 40, 55, 44, CHROME[0]);
  line(img, 56, 35, 58, 40, CHROME[3]);
  line(img, 58, 40, 54, 44, CHROME[2]);
  px(img, 54, 44, BRASS[3]);
  polygon(img, [[9, 44], [57, 44], [62, 47], [61, 52], [6, 52], [4, 49]], CHROME[1]);
  polygon(img, [[10, 45], [55, 45], [59, 48], [7, 48]], CHROME[3]);
  for (let x = 12; x < 55; x += 4) line(img, x, 46, x - 1, 47, CHROME[0]);
  rect(img, 6, 49, 54, 1, CHROME[4]);
  rect(img, 7, 51, 54, 1, CHROME[0]);
  rect(img, 29, 50, 9, 2, BRASS[1]);
  rect(img, 30, 50, 6, 1, BRASS[3]);
  cup(img, 15, 8, 8, 7);
  cup(img, 27, 6, 8, 8, CREAM);
  cup(img, 39, 8, 9, 7);
  px(img, 9, 20, GLINT);
}, img => {
  for (const x of [22, 43]) {
    rect(img, x - 2, 22, 3, 2, WARM_LIGHT[3]);
    px(img, x + 2, 22, WARM_LIGHT[3]);
    px(img, x + 2, 23, WARM_LIGHT[2]);
    rect(img, x - 1, 22, 2, 1, WARM_LIGHT[4]);
    px(img, x + 1, 22, WARM_LIGHT[3]);
    px(img, x, 24, WARM_LIGHT[2]);
  }
  px(img, 13, 24, WARM_LIGHT[3]);
  px(img, 52, 24, WARM_LIGHT[2]);
}, [40, 56, 29, 2], [36, 58]);

prop('grinder', 24, 44, img => {
  polygon(img, [[5, 19], [17, 18], [21, 22], [20, 38], [5, 40],
    [3, 36], [4, 23]], GREEN[1]);
  rect(img, 5, 23, 13, 14, GREEN[2]);
  line(img, 5, 23, 5, 35, GREEN[4]);
  rect(img, 8, 26, 8, 9, GREEN[0]);
  rect(img, 9, 26, 6, 2, CHROME[2]);
  rect(img, 9, 32, 7, 2, CHROME[0]);
  ellipse(img, 17, 24, 2, 2, CHROME[0]);
  px(img, 16, 23, GLINT);
  rect(img, 4, 37, 16, 3, CHROME[1]);
  rect(img, 5, 37, 13, 1, CHROME[3]);
  rect(img, 8, 16, 8, 5, BRASS[1]);
  rect(img, 8, 17, 8, 1, BRASS[3]);
  polygon(img, [[4, 7], [20, 7], [19, 13], [15, 17], [9, 17], [6, 14]], GLASS[2]);
  polygon(img, [[6, 10], [18, 9], [17, 13], [14, 16], [10, 16], [8, 14]], COFFEE[0]);
  for (const [x,y] of [[6,10], [11,10], [15,10], [8,12], [13,12], [11,14], [15,14]]) {
    rect(img, x, y, 2, 1, COFFEE[2]);
    px(img, x, y, COFFEE[3]);
  }
  line(img, 6, 8, 7, 12, GLASS[4]);
  ellipse(img, 12, 6, 8, 2, CHROME[0]);
  ellipse(img, 12, 5, 7, 1, CHROME[2]);
  px(img, 8, 5, GLINT);
}, [13, 41, 10, 2]);

prop('register', 32, 30, img => {
  polygon(img, [[3, 20], [6, 17], [26, 17], [29, 20], [29, 26], [3, 26]], BRASS[0]);
  rect(img, 4, 21, 23, 4, BRASS[2]);
  rect(img, 5, 22, 21, 2, BRASS[1]);
  rect(img, 13, 22, 5, 1, BRASS[4]);
  polygon(img, [[5, 19], [8, 10], [10, 6], [22, 6], [25, 10], [27, 19]], BRASS[2]);
  polygon(img, [[7, 18], [9, 12], [22, 12], [24, 18]], BRASS[0]);
  ellipse(img, 16, 7, 7, 4, BRASS[1]);
  ellipse(img, 15, 6, 6, 3, BRASS[3]);
  rect(img, 11, 6, 9, 3, GREEN[0]);
  for (const x of [12, 15, 18]) rect(img, x, 6, 1, 2, GREEN[4]);
  for (let row = 0; row < 2; row++) {
    for (let x = 10; x <= 20; x += 3) ellipse(img, x + row, 13 + row * 3, 1, 1, BRASS[3 - row]);
  }
  line(img, 5, 19, 25, 19, BRASS[4]);
  px(img, 10, 5, GLINT);
  px(img, 28, 15, BRASS[3]);
  line(img, 27, 16, 26, 20, BRASS[1]);
}, [17, 27, 13, 2]);

function croissant(img, x, y) {
  polygon(img, [[x, y - 1], [x + 2, y - 4], [x + 5, y - 6], [x + 8, y - 5], [x + 10, y - 3],
    [x + 12, y], [x + 10, y + 1], [x + 7, y - 1], [x + 5, y - 1], [x + 2, y + 1]], BRASS[1]);
  line(img, x + 2, y - 2, x + 5, y - 4, BRASS[3]);
  line(img, x + 6, y - 4, x + 9, y - 2, BRASS[2]);
  line(img, x + 4, y - 4, x + 5, y - 2, BRASS[4]);
  px(img, x + 1, y - 1, BRASS[2]);
  px(img, x + 10, y, BRASS[2]);
  px(img, x + 8, y - 1, BRASS[3]);
}

function cake(img, x, y, icing) {
  polygon(img, [[x, y - 3], [x + 4, y - 7], [x + 11, y - 5],
    [x + 11, y], [x, y + 1]], COFFEE[2]);
  line(img, x, y - 1, x + 10, y - 2, CREAM[2]);
  polygon(img, [[x, y - 3], [x + 4, y - 7], [x + 11, y - 5], [x + 10, y - 3]], icing);
  px(img, x + 5, y - 6, LEATHER[3]);
}

litProp('pastryCase', 72, 48, img => {
  polygon(img, [[4, 36], [4, 20], [9, 11], [18, 6], [55, 6], [65, 10],
    [68, 17], [68, 38]], GLASS[0]);
  polygon(img, [[7, 35], [7, 20], [12, 12], [19, 8], [55, 8], [62, 11],
    [64, 20], [63, 36]], GLASS[2]);
  polygon(img, [[10, 33], [10, 20], [16, 13], [57, 13], [61, 20], [60, 35]], GLASS[1]);
  rect(img, 9, 35, 54, 2, BRASS[2]);
  rect(img, 10, 24, 50, 2, CHROME[2]);
  line(img, 12, 25, 59, 25, CHROME[0]);
  for (const x of [13, 29, 46]) {
    ellipse(img, x + 5, 35, 7, 1, CERAMIC[1]);
    croissant(img, x, 34);
  }
  cake(img, 16, 23, CREAM[3]);
  cake(img, 31, 23, LEATHER[3]);
  for (const [x, y] of [[47,22], [53,22], [50,19]]) {
    ellipse(img, x, y, 3, 2, BRASS[2]);
    px(img, x - 1, y - 1, BRASS[4]);
    px(img, x + 1, y, COFFEE[1]);
  }
  line(img, 8, 20, 13, 13, GLASS[4]);
  line(img, 13, 13, 19, 9, GLASS[4]);
  line(img, 9, 21, 9, 33, GLASS[3]);
  line(img, 57, 16, 55, 19, GLASS[3]);
  px(img, 54, 20, GLASS[3]);
  line(img, 55, 9, 63, 13, GLASS[3]);
  line(img, 64, 15, 64, 34, CHROME[2]);
  line(img, 11, 19, 14, 16, GLASS[3]);
  px(img, 12, 14, GLINT);
  polygon(img, [[5, 36], [65, 36], [68, 39], [67, 44], [4, 44], [3, 39]], GREEN[1]);
  rect(img, 5, 39, 61, 3, GREEN[2]);
  line(img, 5, 38, 65, 38, BRASS[3]);
  line(img, 6, 43, 65, 43, BRASS[1]);
  rect(img, 32, 40, 8, 2, BRASS[2]);
  rect(img, 33, 40, 6, 1, BRASS[4]);
}, img => {
  rect(img, 20, 11, 34, 1, WARM_LIGHT[2]);
  rect(img, 22, 11, 29, 1, WARM_LIGHT[3]);
  rect(img, 24, 11, 7, 1, WARM_LIGHT[4]);
}, [38, 45, 31, 2]);

prop('menuBoard', 112, 60, img => {
  polygon(img, [[3, 8], [7, 4], [104, 4], [108, 8], [108, 54],
    [104, 57], [6, 57], [3, 54]], WALNUT[1]);
  rect(img, 6, 7, 99, 46, WALNUT[3]);
  rect(img, 9, 10, 94, 41, WALNUT[0]);
  rect(img, 11, 12, 90, 37, GREEN[0]);
  line(img, 7, 6, 102, 6, WALNUT[4]);
  line(img, 5, 9, 5, 52, WALNUT[4]);
  line(img, 8, 53, 104, 53, WALNUT[2]);
  for (const x of [15, 45, 75]) {
    line(img, x, 20, x + 20, 20, GREEN[2]);
    for (const [dy, w] of [[0, 11], [6, 15], [12, 9], [18, 13]]) {
      rect(img, x + 1, 25 + dy, w, 1, CREAM[1]);
      px(img, x + 3, 24 + dy, CREAM[2]);
      rect(img, x + 18, 25 + dy, 3, 1, CREAM[2]);
    }
  }
  line(img, 41, 23, 41, 45, GREEN[1]);
  line(img, 71, 23, 71, 45, GREEN[1]);
  for (const [x, y] of [[24, 15], [83, 15]]) {
    line(img, x - 3, y, x + 3, y, CREAM[2]);
    line(img, x - 2, y + 1, x - 1, y + 3, CREAM[2]);
    line(img, x - 1, y + 3, x + 2, y + 3, CREAM[2]);
    line(img, x + 2, y + 3, x + 3, y + 1, CREAM[2]);
    px(img, x + 4, y + 1, CREAM[1]);
    px(img, x, y - 2, CREAM[1]);
  }
  line(img, 50, 17, 61, 17, CREAM[3]);
  px(img, 48, 17, BRASS[3]);
  px(img, 63, 17, BRASS[3]);
  rect(img, 84, 52, 7, 1, CREAM[3]);
}, undefined, [56, 60]);

function jar(img, x, y, w, h, contents) {
  polygon(img, [[x + 2, y], [x + w - 3, y], [x + w - 1, y + 4],
    [x + w - 1, y + h - 1], [x, y + h - 1], [x, y + 4]], GLASS[2]);
  rect(img, x + 1, y + 6, w - 2, h - 8, contents[1]);
  for (const [dx, dy] of [[2, 7], [5, 8], [3, 10], [6, 12], [2, 13]]) {
    if (dx < w - 1 && dy < h - 2) rect(img, x + dx, y + dy, 2, 1, contents[2]);
  }
  line(img, x + 1, y + 4, x + 1, y + h - 4, GLASS[4]);
  px(img, x + 1, y + 4, GLINT);
  rect(img, x + 1, y, w - 2, 3, BRASS[1]);
  rect(img, x + 1, y, w - 2, 1, BRASS[3]);
  rect(img, x + 2, y + h - 2, w - 4, 1, GLASS[3]);
}

function leaf(img, x, y, dx, dy, size, shade) {
  const tipX = x + dx * size;
  const tipY = y + dy * size;
  polygon(img, [[x, y], [x + dx * 2 - dy * 3, y + dy * 2 + dx * 3],
    [tipX - dx - dy * 2, tipY - dy + dx * 2], [tipX, tipY],
    [tipX - dx + dy * 2, tipY - dy - dx * 2],
    [x + dx * 2 + dy * 3, y + dy * 2 - dx * 3]], FOLIAGE[shade]);
  line(img, x, y, tipX - dx, tipY - dy, FOLIAGE[shade + 1]);
  line(img, x + dx * 2 + dy, y + dy * 2 - dx,
    tipX - dx * 2 + dy, tipY - dy * 2 - dx, FOLIAGE[shade + 2]);
  px(img, tipX, tipY, FOLIAGE[shade + 1]);
}

prop('shelfJars', 104, 52, img => {
  for (const y of [18, 39]) {
    rect(img, 8, y, 88, 5, OAK[1]);
    rect(img, 6, y, 91, 2, OAK[4]);
    rect(img, 7, y + 2, 90, 2, OAK[3]);
    for (const x of [15, 80]) {
      polygon(img, [[x, y + 5], [x + 6, y + 5], [x, y + 10]], OAK[1]);
    }
  }
  jar(img, 13, 4, 12, 14, COFFEE);
  jar(img, 29, 2, 11, 16, COFFEE);
  jar(img, 44, 6, 10, 12, BRASS);
  for (const [x, y, tin] of [[60, 7, GREEN], [71, 5, LEATHER], [65, 28, BRASS]]) {
    rect(img, x, y, 8, y < 18 ? 18 - y : 11, tin[1]);
    rect(img, x, y, 8, 2, tin[3]);
    rect(img, x + 1, y + 4, 5, 3, CREAM[2]);
    px(img, x + 2, y + 5, tin[2]);
    rect(img, x + 7, y + 2, 1, 8, tin[0]);
  }
  for (const [x, y, ramp] of [[16, 33, CERAMIC], [29, 32, CREAM], [44, 33, CERAMIC]]) {
    cup(img, x, y, 8, 39 - y, ramp);
  }
  rect(img, 84, 12, 8, 6, BRICK[2]);
  rect(img, 83, 11, 10, 2, BRICK[4]);
  leaf(img, 89, 11, -1, -1, 4, 3);
  leaf(img, 90, 10, 1, -1, 4, 2);
  line(img, 92, 12, 97, 23, FOLIAGE[3]);
  line(img, 97, 23, 96, 39, FOLIAGE[2]);
  line(img, 96, 39, 93, 49, FOLIAGE[3]);
  for (const [x, y, dx, size] of [[95,17,1,5], [97,23,-1,5], [97,29,1,4],
    [96,35,-1,5], [95,42,1,4], [94,45,-1,5]]) leaf(img, x, y, dx, 1, size, 2);
}, undefined, [52, 52]);

litProp('pendantLamp', 20, 44, img => {
  rect(img, 7, 1, 6, 2, BRASS[1]);
  rect(img, 9, 3, 2, 25, WALNUT[0]);
  rect(img, 9, 3, 1, 23, WALNUT[3]);
  rect(img, 7, 26, 6, 4, BRASS[1]);
  rect(img, 8, 26, 2, 3, BRASS[3]);
  polygon(img, [[7, 29], [12, 29], [15, 32], [17, 37], [18, 39], [1, 39],
    [3, 36], [4, 33]], BRASS[1]);
  polygon(img, [[7, 29], [11, 30], [13, 33], [13, 36], [15, 38], [3, 38],
    [5, 33]], BRASS[2]);
  line(img, 5, 34, 8, 30, BRASS[4]);
  line(img, 4, 36, 5, 34, BRASS[3]);
  ellipse(img, 9, 39, 8, 2, BRASS[0]);
}, img => {
  ellipse(img, 9, 39, 7, 1, WARM_LIGHT[3]);
  ellipse(img, 9, 40, 3, 1, WARM_LIGHT[4]);
}, undefined, [10, 44]);

prop('bistroTable', 36, 40, img => {
  ellipse(img, 18, 34, 11, 3, IRON[1]);
  ellipse(img, 17, 32, 9, 2, IRON[2]);
  line(img, 10, 32, 14, 30, IRON[3]);
  rect(img, 15, 13, 6, 20, IRON[2]);
  rect(img, 16, 15, 2, 16, IRON[3]);
  rect(img, 20, 17, 1, 15, IRON[1]);
  ellipse(img, 18, 24, 4, 2, IRON[1]);
  line(img, 15, 23, 19, 23, IRON[3]);
  ellipse(img, 17, 13, 16, 8, OAK[1]);
  ellipse(img, 17, 10, 16, 8, OAK[3]);
  ellipse(img, 16, 9, 13, 6, OAK[4]);
  for (const [x, y, w] of [[12, 6, 11], [6, 9, 8], [16, 9, 12], [9, 13, 15]]) {
    line(img, x, y, x + w, y, OAK[3]);
  }
  line(img, 9, 17, 25, 17, OAK[2]);
  line(img, 7, 5, 11, 4, BRASS[4]);
}, [21, 36, 13, 2]);

function bentwood(img, away) {
  const seat = away ? 17 : 20;
  for (const [start, end, bottom] of [[6,4,29], [15,17,29], [8,7,26], [13,15,26]]) {
    line(img, start, seat, end, bottom, OAK[0]);
    line(img, start + 1, seat, end + 1, bottom, OAK[2]);
  }
  line(img, 5, 25, 16, 25, OAK[1]);
  const back = () => {
    const y = away ? 4 : 2;
    for (const [x, end] of [[5, 6], [16, 15]]) {
      line(img, x, y + 3, end, seat - (away ? 0 : 3), OAK[1]);
      line(img, x + 1, y + 3, end + 1, seat - (away ? 0 : 3), OAK[3]);
    }
    line(img, 5, y + 3, 8, y, OAK[2]);
    line(img, 8, y, 13, y, OAK[4]);
    line(img, 13, y, 16, y + 3, OAK[2]);
    line(img, 7, y + 3, 14, y + 3, OAK[1]);
    if (away) {
      line(img, 7, y + 2, 14, y + 2, OAK[3]);
      line(img, 7, y + 3, 14, y + 3, OAK[2]);
    }
    line(img, 9, y + 4, 9, seat - 3, OAK[2]);
    line(img, 12, y + 4, 12, seat - 3, OAK[1]);
  };
  if (!away) back();
  ellipse(img, 11, seat, 8, 4, OAK[1]);
  ellipse(img, 10, seat - 1, 7, 3, OAK[away ? 2 : 3]);
  line(img, 6, seat - 2, 12, seat - 2, OAK[away ? 3 : 4]);
  if (away) back();
}

prop('chair/s', 22, 32, img => bentwood(img, false), [12, 30, 9, 1]);
prop('chair/n', 22, 32, img => bentwood(img, true), [12, 30, 9, 1]);

function upholstery(img, w, h, seats) {
  const foot = h - 4;
  for (const x of [9, w - 14]) {
    rect(img, x, foot - 6, 5, 6, OAK[0]);
    rect(img, x, foot - 4, 2, 3, OAK[3]);
  }
  polygon(img, [[7, 26], [7, 13], [11, 7], [17, 4], [w - 17, 4],
    [w - 10, 8], [w - 7, 14], [w - 7, foot - 4], [7, foot - 4]], GREEN[1]);
  const cushionWidth = (w - 24) / seats;
  for (let seat = 0; seat < seats; seat++) {
    const x = 12 + seat * cushionWidth;
    const right = x + cushionWidth - 1;
    polygon(img, [[x, 23], [x, 12], [x + 4, 7], [right - 4, 7],
      [right, 11], [right, 24]], GREEN[2]);
    line(img, x + 1, 12, x + 4, 8, GREEN[4]);
    line(img, x + 4, 8, right - 4, 8, GREEN[3]);
    line(img, x + 4, 15, x + 8, 17, GREEN[3]);
    px(img, x + Math.floor(cushionWidth / 2), 16, GREEN[1]);
    polygon(img, [[x, 25], [x + 3, 21], [right - 2, 21], [right, 25],
      [right, 31], [x, 31]], GREEN[3]);
    line(img, x + 2, 27, right - 2, 27, GREEN[4]);
    rect(img, x + 1, 30, cushionWidth - 2, 2, GREEN[2]);
  }
  for (const x of [4, w - 13]) {
    polygon(img, [[x, 34], [x, 23], [x + 3, 19], [x + 8, 20],
      [x + 9, 24], [x + 9, foot - 4], [x + 2, foot - 4]], GREEN[2]);
    ellipse(img, x + 4, 23, 4, 4, GREEN[3]);
    line(img, x + 1, 22, x + 4, 20, GREEN[4]);
    line(img, x + 8, 25, x + 8, foot - 6, GREEN[1]);
  }
  line(img, 10, foot - 5, w - 12, foot - 5, GREEN[0]);
}

prop('sofa', 76, 44, img => {
  upholstery(img, 76, 44, 2);
  polygon(img, [[14, 17], [24, 14], [27, 23], [25, 26], [16, 27], [13, 23]], GREEN[1]);
  polygon(img, [[15, 17], [23, 15], [26, 23], [24, 25], [16, 25]], GREEN[3]);
  line(img, 15, 17, 22, 16, GREEN[4]);
  line(img, 16, 18, 17, 23, GREEN[4]);
  polygon(img, [[54, 16], [62, 16], [65, 24], [62, 27], [53, 25], [51, 22]], GREEN[1]);
  polygon(img, [[54, 17], [61, 17], [63, 23], [61, 25], [53, 23]], GREEN[3]);
  line(img, 54, 17, 59, 17, GREEN[4]);
}, [40, 41, 34, 2]);
prop('armchair', 40, 42, img => upholstery(img, 40, 42, 1), [22, 39, 17, 2]);

function flowerpot(img, x, y, w, h) {
  polygon(img, [[x, y + 1], [x + w, y + 1], [x + w - 2, y + h - 2],
    [x + w - 4, y + h], [x + 3, y + h], [x + 1, y + h - 2]], BRICK[2]);
  line(img, x + 2, y + 4, x + 3, y + h - 2, BRICK[4]);
  line(img, x + w - 2, y + 4, x + w - 3, y + h - 2, BRICK[1]);
  line(img, x + 4, y + h - 1, x + w - 4, y + h - 1, BRICK[1]);
  ellipse(img, x + w / 2, y + 1, w / 2, 2, BRICK[3]);
  ellipse(img, x + w / 2, y, w / 2 - 1, 1.5, COFFEE[0]);
  line(img, x + 1, y + 2, x + w - 2, y + 2, BRICK[4]);
}

prop('plantPot', 26, 46, img => {
  flowerpot(img, 6, 31, 14, 11);
  line(img, 13, 32, 12, 6, OAK[1]);
  line(img, 12, 31, 11, 10, OAK[3]);
  for (const [x, y, dx, dy, size, shade] of [[12, 28, 1, -1, 8, 2],
    [12, 24, -1, -1, 8, 2], [12, 19, 1, -1, 9, 3], [11, 15, -1, -1, 8, 3],
    [12, 12, 0, -1, 9, 3]]) leaf(img, x, y, dx, dy, size, shade);
}, [15, 43, 10, 2]);

prop('plantSmall', 18, 22, img => {
  flowerpot(img, 4, 12, 9, 7);
  line(img, 9, 13, 8, 5, FOLIAGE[2]);
  for (const [x, y, dx, dy, size, shade] of [[9, 12, 1, -1, 6, 2],
    [8, 11, -1, -1, 6, 2], [8, 9, 0, -1, 6, 3]]) leaf(img, x, y, dx, dy, size, shade);
}, [10, 20, 6, 1]);

for (const variant of [0, 1]) {
  prop('frame/' + variant, 30, 26, img => {
    rect(img, 3, 3, 24, 20, WALNUT[1]);
    rect(img, 4, 4, 22, 18, OAK[3]);
    rect(img, 6, 6, 18, 14, CREAM[3]);
    rect(img, 8, 8, 14, 10, variant ? CREAM[2] : GLASS[4]);
    if (variant === 0) {
      px(img, 11, 10, BRASS[3]);
      polygon(img, [[8, 17], [13, 11], [17, 15], [20, 12], [21, 16], [21, 18], [8, 18]], GLASS[2]);
      line(img, 8, 16, 21, 16, GREEN[3]);
      line(img, 11, 17, 17, 17, GREEN[2]);
    } else {
      line(img, 14, 17, 17, 9, FOLIAGE[2]);
      line(img, 16, 13, 12, 10, FOLIAGE[3]);
      line(img, 16, 13, 19, 11, FOLIAGE[3]);
      line(img, 15, 15, 11, 13, FOLIAGE[2]);
      px(img, 17, 9, LEATHER[3]);
      px(img, 12, 10, LEATHER[2]);
    }
    line(img, 4, 4, 25, 4, OAK[4]);
    line(img, 4, 5, 4, 21, OAK[4]);
    line(img, 6, 21, 25, 21, OAK[1]);
  });
}

litProp('sconce', 12, 18, img => {
  ellipse(img, 6, 11, 3, 5, BRASS[0]);
  ellipse(img, 5, 10, 2, 4, BRASS[2]);
  line(img, 5, 13, 4, 10, BRASS[3]);
  line(img, 5, 13, 8, 11, BRASS[1]);
  rect(img, 7, 6, 2, 5, BRASS[2]);
  polygon(img, [[3, 3], [8, 3], [10, 8], [2, 8]], CREAM[1]);
  rect(img, 4, 4, 4, 3, CREAM[3]);
  rect(img, 2, 7, 9, 2, BRASS[2]);
}, img => {
  rect(img, 4, 5, 4, 2, WARM_LIGHT[3]);
  rect(img, 5, 5, 2, 1, WARM_LIGHT[4]);
});

prop('cupStack', 14, 18, img => {
  cup(img, 2, 10, 8, 5);
  cup(img, 2, 6, 8, 6, CREAM);
  cup(img, 2, 2, 8, 6);
}, [7, 16, 6, 1]);

prop('teaKettle', 32, 26, img => {
  polygon(img, [[2, 19], [28, 19], [31, 21], [29, 24], [2, 24], [1, 22]], CHROME[1]);
  polygon(img, [[2, 19], [28, 19], [31, 21], [3, 21], [1, 22]], CHROME[2]);
  rect(img, 3, 23, 26, 1, CHROME[0]);
  const kettles = [
    [CHROME[1], CHROME[2], CHROME[3]],
    ['#7e4939', '#b16e4b', '#e4a373'],
    ['#612f35', '#9a443e', '#c66350'],
  ];
  kettles.forEach(([shade, base, light], i) => {
    const x = 5 + i * 10;
    ellipse(img, x, 20, 4, 1, IRON[2]);
    line(img, x - 3, 16, x - 4, 12, IRON[2]);
    line(img, x - 4, 12, x - 2, 10, IRON[3]);
    line(img, x + 2, 16, x + 4, 11, shade);
    px(img, x + 5, 10, light);
    ellipse(img, x, 15, 3, 4, shade);
    ellipse(img, x, 14, 3, 3, base);
    line(img, x - 2, 13, x - 2, 15, light);
    rect(img, x - 2, 10, 5, 1, light);
    px(img, x, 9, IRON[3]);
  });
  line(img, 16, 11, 17, 14, CREAM[2]);
  rect(img, 16, 14, 3, 3, CREAM[3]);
  px(img, 17, 15, VERDIGRIS[2]);
  rect(img, 24, 14, 3, 3, CREAM[2]);
  line(img, 24, 16, 26, 14, '#7a3e2f');
}, [16, 23, 14, 2]);

// three pump bottles on a little oak tray: chocolate, vanilla, caramel (left to right, as the hotkeys run)
prop('syrupRack', 30, 30, img => {
  rect(img, 1, 24, 28, 4, OAK[2]);
  rect(img, 1, 24, 28, 1, OAK[4]);
  rect(img, 1, 27, 28, 1, OAK[1]);
  [[COFFEE[1], COFFEE[3]], [CREAM[2], CREAM[3]], [BRASS[1], BRASS[3]]].forEach(([body, hi], i) => {
    const x = 3 + i * 9;
    rect(img, x, 11, 7, 13, body);
    rect(img, x + 1, 12, 1, 10, hi);
    rect(img, x, 16, 7, 4, CERAMIC[3]); // label
    rect(img, x + 2, 17, 3, 2, body);
    rect(img, x + 2, 8, 3, 3, body);
    rect(img, x + 3, 3, 1, 5, CHROME[2]); // pump stem
    rect(img, x + 1, 2, 5, 2, IRON[3]); // pump head
    rect(img, x + 5, 3, 2, 1, IRON[2]); // nozzle
    px(img, x + 1, 12, GLINT);
  });
}, [15, 27, 14, 2]);

// Open countertop mini fridge with ice, cold brew concentrate, and matcha (left to right).
prop('miniFridge', 36, 32, img => {
  // Enameled cabinet and recessed, cool-lit liner.
  polygon(img, [[1, 4], [5, 6], [5, 28], [1, 25]], CHROME[1]);
  rect(img, 5, 6, 23, 23, CERAMIC[1]);
  polygon(img, [[1, 4], [5, 1], [24, 1], [27, 6], [5, 6]], CERAMIC[2]);
  rect(img, 5, 2, 19, 1, CERAMIC[3]);
  px(img, 6, 2, GLINT);
  rect(img, 5, 6, 22, 1, CHROME[3]);
  rect(img, 5, 28, 22, 1, CHROME[1]);
  rect(img, 6, 7, 21, 20, CHROME[0]);
  rect(img, 8, 9, 18, 15, GLASS[3]);
  rect(img, 8, 9, 18, 3, GLASS[4]);
  rect(img, 11, 8, 11, 1, COOL_LIGHT[3]);
  rect(img, 7, 24, 19, 2, CHROME[2]);
  rect(img, 7, 26, 19, 1, CHROME[3]);

  // Clear ice tray with beveled cubes.
  rect(img, 7, 20, 7, 5, GLASS[2]);
  rect(img, 8, 21, 5, 3, GLASS[4]);
  for (const [x, y] of [[8, 18], [11, 17], [10, 20]]) {
    rect(img, x, y, 3, 3, COOL_LIGHT[2]);
    rect(img, x, y, 2, 2, COOL_LIGHT[3]);
  }
  px(img, 11, 17, GLINT);
  px(img, 7, 21, GLASS[4]);
  rect(img, 8, 24, 5, 1, CHROME[3]);

  // Cold brew bottle and cream paper label.
  rect(img, 16, 11, 3, 4, COFFEE[1]);
  rect(img, 16, 11, 3, 1, CREAM[1]);
  rect(img, 15, 14, 5, 11, COFFEE[0]);
  rect(img, 15, 15, 4, 9, COFFEE[1]);
  rect(img, 15, 16, 1, 2, COFFEE[3]);
  rect(img, 15, 18, 5, 4, CREAM[1]);
  rect(img, 15, 18, 4, 3, CREAM[3]);
  rect(img, 16, 19, 2, 1, COFFEE[2]);

  // Matcha tin with a bright rolled lid.
  rect(img, 21, 18, 5, 7, FOLIAGE[2]);
  rect(img, 21, 19, 4, 5, FOLIAGE[3]);
  rect(img, 21, 17, 5, 2, FOLIAGE[4]);
  rect(img, 22, 16, 3, 1, FOLIAGE[5]);
  rect(img, 22, 21, 2, 2, FOLIAGE[5]);

  // Right-hinged door angled toward the viewer.
  polygon(img, [[26, 6], [33, 8], [34, 9], [34, 30], [32, 31], [26, 28]], CHROME[1]);
  polygon(img, [[27, 7], [32, 9], [32, 29], [27, 27]], CERAMIC[2]);
  line(img, 27, 7, 32, 9, CERAMIC[3]);
  line(img, 32, 9, 32, 29, CHROME[3]);
  polygon(img, [[28, 10], [31, 11], [31, 26], [28, 25]], CERAMIC[1]);
  line(img, 28, 21, 31, 22, CHROME[1]);
  line(img, 28, 20, 31, 21, CERAMIC[3]);
  rect(img, 26, 9, 1, 3, CHROME[2]);
  rect(img, 26, 24, 1, 3, CHROME[2]);
  px(img, 32, 10, GLINT);
}, [16, 30, 15, 2]);

// December only, standing in for the fiddle-leaf fig in the back corner
prop('christmasTree', 40, 68, img => {
  rect(img, 13, 56, 14, 9, POST_RED[1]); // wrapped tub
  rect(img, 13, 56, 14, 2, POST_RED[2]);
  rect(img, 19, 56, 2, 9, BRASS[3]);
  rect(img, 18, 50, 4, 6, OAK[1]);
  const tiers = [[52, 18, 10], [42, 15, 9], [32, 12, 9], [22, 8, 8], [13, 5, 7]];
  for (const [y, half, h] of tiers) {
    polygon(img, [[20, y - h], [20 + half, y], [20 - half, y]], FOLIAGE[2]);
    polygon(img, [[20, y - h], [20 - half, y], [20 - half + 3, y], [20, y - h + 3]], FOLIAGE[3]);
    line(img, 20 - half, y, 20 + half, y, FOLIAGE[1]);
  }
  const random = seeded(1224);
  const baubles = [POST_RED[2], BRASS[3], GLASS[3], CREAM[3], POST_RED[3]];
  for (const [y, half] of tiers) for (let k = 0; k < Math.max(2, half / 4); k++) {
    const x = Math.round(20 + (random() * 2 - 1) * (half - 3));
    px(img, x, y - 2, baubles[Math.floor(random() * baubles.length)]);
    px(img, x, y - 3, GLINT);
  }
  for (const [y, half] of tiers.slice(0, 4)) line(img, 20 - half + 3, y - 5, 20 + half - 4, y - 3, BRASS[4]); // tinsel
  polygon(img, [[20, 1], [22, 5], [26, 5], [23, 8], [24, 12], [20, 10], [16, 12], [17, 8], [14, 5], [18, 5]], BRASS[3]);
  rect(img, 19, 5, 3, 3, WARM_LIGHT[4]);
}, [20, 64, 13, 3]);

prop('crtTv', 88, 66, img => {
  polygon(img, [[5, 3], [82, 3], [85, 6], [85, 54], [82, 57],
    [5, 57], [2, 54], [2, 6]], WALNUT[1]);
  polygon(img, [[5, 3], [82, 3], [85, 6], [2, 6]], WALNUT[3]);
  line(img, 5, 3, 81, 3, WALNUT[4]);
  line(img, 5, 5, 34, 5, OAK[2]);
  line(img, 42, 5, 76, 5, OAK[2]);
  rect(img, 4, 7, 79, 48, WALNUT[2]);
  line(img, 3, 7, 3, 53, WALNUT[3]);
  line(img, 84, 8, 84, 54, WALNUT[0]);
  line(img, 6, 56, 81, 56, WALNUT[0]);
  line(img, 7, 54, 32, 54, WALNUT[3]);
  line(img, 38, 54, 78, 54, WALNUT[3]);

  rect(img, 6, 7, 56, 46, IRON[0]);
  rect(img, 7, 8, 54, 44, GREEN[0]);
  line(img, 12, 9, 18, 9, GREEN[1]);
  line(img, 12, 9, 9, 12, GREEN[1]);
  px(img, 9, 13, GREEN[1]);

  rect(img, 64, 8, 19, 44, WALNUT[0]);
  rect(img, 65, 9, 17, 42, IRON[1]);
  line(img, 65, 9, 81, 9, IRON[2]);
  for (const y of [17, 29]) {
    ellipse(img, 73, y + 1, 5, 5, IRON[0]);
    ellipse(img, 73, y, 4, 4, BRASS[1]);
    ellipse(img, 72, y - 1, 3, 3, BRASS[2]);
    line(img, 72, y - 2, 73, y - 1, CREAM[3]);
    px(img, 70, y - 2, GLINT);
  }
  for (let y = 37; y <= 49; y += 3) {
    line(img, 68, y, 79, y, IRON[0]);
    if (y < 49) line(img, 68, y + 1, 79, y + 1, IRON[2]);
  }

  rect(img, 0, 58, 88, 4, WALNUT[2]);
  line(img, 0, 58, 87, 58, WALNUT[4]);
  line(img, 0, 61, 87, 61, WALNUT[0]);
  for (const x of [12, 74]) {
    rect(img, x, 62, 5, 2, IRON[1]);
    rect(img, x, 62, 2, 4, IRON[2]);
    px(img, x, 63, IRON[3]);
  }
}, undefined, [44, 66]);

prop('tipJar', 12, 16, img => {
  jar(img, 1, 2, 10, 12, GLASS);
  rect(img, 4, 2, 4, 1, BRASS[0]);
  line(img, 3, 11, 6, 10, BRASS[3]);
  line(img, 6, 12, 8, 11, BRASS[2]);
  rect(img, 4, 6, 5, 3, CREAM[2]);
  px(img, 2, 6, GLINT);
  line(img, 5, 7, 7, 7, COFFEE[3]);
}, [6, 14, 5, 1]);

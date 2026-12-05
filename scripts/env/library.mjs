import { at, ellipse, image, line, mix, opaque, polygon, px, rect, seeded, selSprite } from '../pixel.mjs';
import {
  BRASS, CREAM, GLASS, GLINT, INK, IRON, LEATHER, OAK, SANDSTONE as STONE,
  SLATE, VERDIGRIS as COPPER, WALNUT, WARM_LIGHT as WARM,
} from './palette.mjs';

const WIDTH = 352;
const HEIGHT = 288;
const ANCHOR = [176, 288];
const ramps = [BRASS, CREAM, GLASS, IRON, LEATHER, OAK, STONE, SLATE, COPPER, WALNUT];
const litEdges = new Map(ramps.flatMap(ramp =>
  ramp.map(color => [mix(color, INK, 0.55), ramp[0]])));

function outlined(w, h, draw, shadow) {
  const s = selSprite(w, h, draw, shadow);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (opaque(s, x, y) && litEdges.has(at(s, x, y))) px(s, x, y, litEdges.get(at(s, x, y)));
    }
  }
  return s;
}

const font = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14], G: [14, 17, 16, 23, 17, 17, 15],
  I: [14, 4, 4, 4, 4, 4, 14], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30],
  U: [17, 17, 17, 17, 17, 17, 14], Y: [17, 17, 10, 4, 4, 4, 4],
};

function lettering(s, words, center, y, scale, color) {
  const left = center - Math.floor((words.length * 6 - 1) * scale / 2);
  for (const [i, letter] of [...words].entries()) {
    if (letter === ' ') continue;
    font[letter].forEach((bits, row) => {
      for (let col = 0; col < 5; col++) {
        if (bits & (16 >> col)) rect(s, left + (i * 6 + col) * scale, y + row * scale, scale, scale, color);
      }
    });
  }
}

function moulding(s, x, y, w, ramp = STONE) {
  rect(s, x, y, w, 5, ramp[0]);
  rect(s, x, y, w - 2, 4, ramp[2]);
  rect(s, x, y, w - 3, 1, ramp.at(-1));
  rect(s, x + 1, y + 1, w - 4, 1, ramp.at(-2));
}

function ashlar(s) {
  const random = seeded(1912);
  for (let row = 0; row < 20; row++) {
    const y = 61 + 11 * row;
    for (let start = row % 2 ? 2 : 15; start < 331; start += 26) {
      const x = Math.max(13, start);
      const w = Math.min(331, start + 25) - x;
      const worn = (row > 16 && start < 75) || (row > 9 && start > 275) || (row < 3 && start > 205);
      const tone = worn && random() < 0.6 ? 2 : 3;
      rect(s, x, y, w, 10, STONE[tone]);
      rect(s, x, y + 9, w, 1, STONE[tone - 1]);
      rect(s, x, y, Math.max(1, w - 3), 1, STONE[worn ? tone : tone + 1]);
      if (random() < 0.32 && w > 6) {
        const mark = x + 2 + Math.floor(random() * (w - 6));
        rect(s, mark, y + 7, 4, 2, STONE[tone - 1]);
        px(s, mark + 4, y + 8, STONE[tone - 1]);
      }
    }
  }
}

// Each row of a round-headed opening is bounded by the same arch profile.
function opening(s, cx, top, radius, rise, bottom, paint) {
  for (let y = top; y < bottom; y++) {
    const ratio = Math.max(0, top + rise - y) / rise;
    const span = Math.round(radius * Math.sqrt(1 - ratio * ratio));
    for (let x = cx - span; x <= cx + span; x++) {
      const color = typeof paint === 'function' ? paint(x, y) : paint;
      if (color) px(s, x, y, color);
    }
  }
}

function voussoirs(s, cx, top, radius, rise) {
  for (let i = 1; i < 8; i++) {
    const angle = i * Math.PI / 8;
    const x = Math.round(Math.cos(angle) * radius);
    const y = Math.round(Math.sin(angle) * rise);
    line(s, cx + x, top + rise - y,
      cx + Math.round(x * 0.83), top + rise - Math.round(y * 0.75), STONE[2]);
  }
  polygon(s, [[cx - 4, top - 2], [cx + 5, top - 2], [cx + 3, top + 7], [cx - 2, top + 7]], STONE[2]);
  rect(s, cx - 4, top - 2, 8, 2, STONE[4]);
  line(s, cx - 3, top, cx - 2, top + 5, STONE[3]);
}

function archFrame(s, cx, top, radius, rise, bottom) {
  opening(s, cx + 2, top + 2, radius + 1, rise, bottom + 2, STONE[1]);
  opening(s, cx, top, radius, rise, bottom, (x, y) =>
    x < cx || y < top + 2 ? STONE[4] : STONE[3]);
  voussoirs(s, cx, top, radius, rise);
  opening(s, cx, top + 6, radius - 5, rise - 4, bottom, STONE[1]);
}

function window(s, cx, top, radius, rise, bottom, glow, closed) {
  archFrame(s, cx, top, radius, rise, bottom);
  const left = cx - radius + 7;
  const glassTop = top + 8;
  const transom = top + rise + (glow ? 9 : 6);
  const lampY = bottom - (radius < 30 ? 12 : cx > 176 ? 23 : 19);
  const pane = (x, y) => {
    if (x === cx || y === transom) return true;
    const diamond = (x - cx + y - glassTop) % 12 === 0 || (x - cx - y + glassTop) % 12 === 0;
    return glow && y < Math.min(transom, bottom - 12) && diamond;
  };
  opening(s, cx, glassTop, radius - 7, rise - 5, bottom, (x, y) => {
    if (pane(x, y)) return GLASS[0];
    if (y >= bottom - 9) return glow && x < cx + 3 ? WALNUT[1] : GLASS[1];
    if (y > bottom - 18 && glow) {
      const book = (x - left + (cx > 176 ? 2 : 0)) % 5;
      if (x < cx - 3 && y >= bottom - 14 - ((book + Math.floor((x - left) / 5)) % 4)) return book < 2 ? LEATHER[1] : book === 2 ? COPPER[1] : OAK[2];
    }
    const reflection = x - left + y - glassTop - (cx > 176 ? 7 : 0);
    if (reflection === 13 || reflection === 14) return GLASS[4];
    if (reflection >= 16 && reflection <= 22) return GLASS[3];
    const highReflection = x - left + Math.floor((y - glassTop) * 1.7);
    if (glow && highReflection >= 61 && highReflection <= 66 && y < bottom - 21) return GLASS[2];
    return x < cx + 3 && y < bottom - 13 ? GLASS[2] : GLASS[1];
  });
  if (glow) {
    const lampX = cx + Math.floor(radius / 3);
    for (const layer of [s, glow]) {
      opening(layer, cx, glassTop, radius - 7, rise - 5, bottom, (x, y) => {
        if (pane(x, y)) return;
        const dx = x - lampX;
        const dy = y - lampY;
        if (dy >= 0 && dy <= 3 && Math.abs(dx) <= dy + 1) return layer === glow ? WARM[3] : BRASS[3];
        if (layer === s) {
          if (dx === 0 && dy >= 4 && dy <= 9) return BRASS[2];
          if (Math.abs(dx) <= 2 && dy === 9) return BRASS[1];
          return;
        }
        if (dy >= 1 && dy < 10 && Math.abs(dx) <= dy + 1) return dy < 6 ? WARM[2] : WARM[1];
        if (dy > -6 && dy < 3 && Math.abs(dx) < 7 + dy) return WARM[1];
        if (dy >= 3 && dy < 11 && Math.abs(dx) < Math.min(13, dy * 2 + 1)) return WARM[1];
      });
    }
  }
  if (closed) {
    opening(closed, cx, glassTop, radius - 7, rise - 5, bottom, (x, y) => {
      if (pane(x, y)) return GLASS[0];
      if (y >= bottom - 2) return LEATHER[0];
      const fold = (Math.abs(x - cx) + Math.floor((y - glassTop) / 15)) % 7;
      return LEATHER[fold < 2 ? 0 : fold === 3 ? 2 : 1];
    });
  }
  moulding(s, cx - radius - 4, bottom, 2 * radius + 10);
}

function roof(s) {
  polygon(s, [[36, 12], [308, 12], [324, 28], [23, 28]], SLATE[2]);
  line(s, 36, 12, 308, 12, SLATE[3]);
  for (const x of [59, 111, 163, 215, 267]) {
    line(s, x, 14, x - 8, 25, SLATE[1]);
    line(s, x + 1, 14, x - 7, 25, SLATE[3]);
  }
  polygon(s, [[23, 26], [324, 26], [346, 68], [5, 68]], SLATE[1]);
  const random = seeded(1905);
  for (let y = 28; y < 66; y += 5) {
    const left = Math.ceil(23 - (y - 26) * 18 / 42);
    const right = Math.floor(324 + (y - 26) * 22 / 42);
    for (let x = left + ((y - 28) % 2) * 4 - 4; x + 7 <= right; x += 8) {
      if (x < left) continue;
      const shade = random() < 0.18 ? 1 : 2;
      rect(s, x, y, 7, 1, SLATE[shade]);
      rect(s, x + 1, y + 1, 6, 1, SLATE[shade]);
      rect(s, x + 1, y + 2, 5, 1, SLATE[shade]);
      rect(s, x + 2, y + 3, 3, 1, SLATE[shade]);
      px(s, x + 3, y + 4, SLATE[0]);
      if (shade === 2) rect(s, x + 1, y, 3, 1, SLATE[y < 44 ? 3 : 2]);
    }
  }
  polygon(s, [[310, 27], [324, 26], [346, 68], [332, 68]], SLATE[0]);
  line(s, 324, 28, 343, 64, SLATE[2]);
  line(s, 24, 27, 7, 65, SLATE[3]);
  rect(s, 24, 24, 302, 3, COPPER[0]);
  rect(s, 25, 24, 299, 1, COPPER[3]);
  for (let x = 32; x < 320; x += 12) {
    line(s, x, 18, x, 23, COPPER[2]);
    line(s, x, 18, x + 3, 21, COPPER[2]);
    line(s, x + 3, 21, x + 6, 21, COPPER[1]);
    line(s, x + 6, 21, x + 8, 19, COPPER[2]);
    px(s, x + 8, 18, COPPER[3]);
    px(s, x + 4, 23, COPPER[2]);
    px(s, x, 17, COPPER[3]);
    if ((x - 32) % 48 === 0) {
      rect(s, x - 1, 14, 3, 8, COPPER[1]);
      px(s, x, 13, COPPER[3]);
      rect(s, x - 1, 16, 2, 1, COPPER[4]);
    }
  }
  for (const cx of [89, 263]) dormer(s, cx);
}

function dormer(s, cx) {
  polygon(s, [[cx - 16, 50], [cx + 14, 37], [cx + 32, 59], [cx - 12, 63]], SLATE[0]);
  polygon(s, [[cx, 28], [cx + 8, 29], [cx + 23, 44], [cx + 23, 59],
    [cx + 14, 58], [cx + 14, 43]], COPPER[0]);
  rect(s, cx - 14, 41, 29, 17, STONE[2]);
  polygon(s, [[cx - 18, 43], [cx, 26], [cx + 18, 43]], COPPER[1]);
  line(s, cx - 17, 42, cx, 26, COPPER[4]);
  line(s, cx, 28, cx + 16, 42, COPPER[3]);
  opening(s, cx, 35, 9, 8, 56, STONE[4]);
  opening(s, cx, 37, 7, 7, 55, (x, y) =>
    x === cx || y === 47 ? GLASS[0] : x < cx && y < 46 ? GLASS[3] : GLASS[1]);
  moulding(s, cx - 17, 56, 35);
}

function cornice(s) {
  rect(s, 9, 66, 334, 17, STONE[1]);
  moulding(s, 4, 64, 344);
  moulding(s, 7, 69, 338);
  for (let x = 15; x < 338; x += 12) {
    rect(s, x, 74, 7, 5, STONE[0]);
    rect(s, x, 74, 5, 4, STONE[2]);
    rect(s, x, 74, 2, 3, STONE[3]);
  }
  moulding(s, 10, 80, 331);
}

function frieze(s) {
  rect(s, 10, 138, 332, 25, STONE[1]);
  rect(s, 14, 142, 322, 16, STONE[3]);
  moulding(s, 7, 135, 339);
  moulding(s, 9, 158, 335);
  lettering(s, 'PUBLIC LIBRARY', 176, 144, 2, STONE[4]);
  lettering(s, 'PUBLIC LIBRARY', 176, 143, 2, STONE[0]);
  for (const cx of [64, 288]) {
    line(s, cx - 21, 150, cx + 21, 150, STONE[2]);
    ellipse(s, cx, 150, 8, 5, STONE[2]);
    ellipse(s, cx - 1, 149, 6, 3, STONE[4]);
    polygon(s, [[cx, 146], [cx + 4, 149], [cx, 153], [cx - 4, 149]], STONE[1]);
    px(s, cx - 1, 148, STONE[4]);
  }
}

function panel(s, x, y, w, h) {
  rect(s, x, y, w, h, OAK[0]);
  rect(s, x + 1, y + 1, w - 2, h - 2, OAK[1]);
  rect(s, x + 2, y + 2, w - 5, h - 4, OAK[2]);
  line(s, x + 2, y + 2, x + w - 4, y + 2, OAK[3]);
  line(s, x + 2, y + 3, x + 2, y + h - 5, OAK[3]);
  rect(s, x + 3, y + h - 2, w - 5, 1, OAK[4]);
}

function doorLeaves(s) {
  rect(s, 152, 233, 48, 54, WALNUT[0]);
  for (const x of [155, 177]) {
    rect(s, x, 234, 20, 45, OAK[2]);
    rect(s, x, 234, 2, 44, OAK[3]);
    panel(s, x + 2, 236, 16, 23);
    panel(s, x + 2, 264, 16, 12);
  }
  for (const x of [171, 180]) {
    rect(s, x, 254, 3, 8, BRASS[0]);
    rect(s, x, 255, 2, 5, BRASS[2]);
    px(s, x, 255, BRASS[4]);
  }

}

function lanternHead(s, glow, cx, y) {
  px(s, cx, y, IRON[3]);
  polygon(s, [[cx - 1, y + 1], [cx + 2, y + 1], [cx + 7, y + 7], [cx - 7, y + 7]], IRON[1]);
  line(s, cx - 1, y + 2, cx - 5, y + 6, IRON[3]);
  for (let row = 0; row < 11; row++) {
    const span = 5 - Math.floor(row / 4);
    for (let dx = -span; dx <= span; dx++) {
      if (dx === -span || dx === span || dx === 1) px(s, cx + dx, y + 8 + row, IRON[0]);
      else {
        px(s, cx + dx, y + 8 + row, dx < 1 ? CREAM[2] : BRASS[2]);
        px(glow, cx + dx, y + 8 + row, dx < 1 && row < 7 ? WARM[4] : WARM[2]);
      }
    }
  }
  rect(s, cx - 7, y + 7, 15, 1, IRON[0]);
  rect(s, cx - 4, y + 19, 9, 2, IRON[1]);
  rect(s, cx - 3, y + 19, 5, 1, IRON[3]);
}

function entrance(s, glow, closed) {
  opening(s, 176, 206, 42, 21, 278, STONE[1]);
  opening(s, 176, 203, 41, 21, 277, STONE[4]);
  opening(s, 176, 207, 35, 19, 277, STONE[2]);
  opening(s, 176, 210, 31, 17, 277, STONE[1]);
  voussoirs(s, 176, 203, 41, 21);
  opening(s, 176, 215, 23, 13, 230, GLASS[0]);
  const fanPane = (x, y) => {
    if (y === 229 || x === 176) return false;
    const spoke = Math.abs(x - 176);
    return spoke !== (229 - y) && Math.abs(spoke - 2 * (229 - y)) >= 1.5;
  };
  opening(s, 176, 217, 21, 12, 230, (x, y) =>
    fanPane(x, y) ? (x < 176 ? GLASS[3] : GLASS[2]) : GLASS[0]);
  opening(glow, 176, 217, 21, 12, 230, (x, y) =>
    fanPane(x, y) ? (y > 222 && Math.abs(x - 176) < 12 ? WARM[3] : WARM[2]) : undefined);
  doorLeaves(s);
  moulding(s, 149, 229, 54);

  for (const x of [137, 204]) {
    rect(s, x, 227, 11, 48, STONE[1]);
    rect(s, x + 1, 227, 7, 47, STONE[3]);
    for (const dx of [1, 4, 7]) line(s, x + dx, 230, x + dx, 268, dx === 1 ? STONE[4] : STONE[2]);
    moulding(s, x - 3, 222, 17);
    for (const dx of [-1, 8]) {
      ellipse(s, x + dx, 227, 3, 2, STONE[2]);
      px(s, x + dx - 1, 226, STONE[4]);
    }
    moulding(s, x - 2, 268, 15);
    moulding(s, x - 4, 273, 19);
  }

  for (const x of [124, 228]) {
    rect(s, x - 3, 237, 7, 15, STONE[1]);
    line(s, x, 248, x + 3, 252, IRON[1]);
    px(s, x, 253, IRON[2]);
    lanternHead(s, glow, x, 228);
  }

  // The stair noses overlap the threshold and meet the street on the last row.
  for (let i = 0; i < 3; i++) {
    const x = 145 - i * 5;
    const y = 278 + i * 3;
    const w = 62 + i * 10;
    rect(s, x, y, w, 4, STONE[1]);
    rect(s, x, y, w - 2, 2, STONE[3]);
    rect(s, x + 1, y, w - 4, 1, STONE[4]);
    px(s, x + 17 + i * 12, y + 1, STONE[2]);
  }

  line(closed, 195, 241, 208, 283, WALNUT[0]);
  line(closed, 194, 240, 206, 282, OAK[2]);
  for (const x of [155, 197]) {
    rect(closed, x, 238, 3, 46, WALNUT[0]);
    rect(closed, x, 239, 1, 44, OAK[3]);
  }
  rect(closed, 152, 242, 49, 30, WALNUT[0]);
  rect(closed, 153, 242, 46, 28, OAK[3]);
  rect(closed, 155, 244, 42, 24, WALNUT[2]);
  rect(closed, 156, 245, 39, 21, WALNUT[1]);
  lettering(closed, 'COMING', 176, 247, 1, CREAM[3]);
  lettering(closed, 'SOON', 176, 257, 1, CREAM[2]);
  for (const x of [154, 198]) px(closed, x, 243, BRASS[3]);
  opening(closed, 176, 217, 21, 12, 230, (x, y) => {
    if (!fanPane(x, y)) return GLASS[0];
    return y < 221 ? LEATHER[1] : LEATHER[(x + 24) % 5 === 0 ? 2 : 0];
  });
}

const glow = image(WIDTH, HEIGHT);
const closed = image(WIDTH, HEIGHT);
const front = outlined(WIDTH, HEIGHT, s => {
  rect(s, 13, 61, 327, 224, STONE[2]);
  rect(s, 331, 73, 9, 211, STONE[1]);
  rect(s, 338, 75, 2, 209, STONE[0]);
  ashlar(s);
  for (let y = 85; y < 258; y += 11) {
    for (const x of [13, 321]) {
      const w = y % 2 ? 13 : 17;
      rect(s, x, y, w, 9, STONE[2]);
      rect(s, x, y, w - 2, 1, STONE[4]);
      rect(s, x, y + 1, w - 3, 2, STONE[3]);
    }
  }
  roof(s);
  cornice(s);
  for (const center of [65, 139, 213, 287]) {
    for (const dx of [-13, 13]) window(s, center + dx, 92, 11, 12, 127);
    moulding(s, center - 28, 128, 56);
  }
  frieze(s);
  rect(s, 13, 262, 327, 22, STONE[1]);
  rect(s, 13, 263, 324, 18, STONE[2]);
  moulding(s, 11, 259, 331);
  moulding(s, 10, 280, 332);
  for (const x of [23, 87, 250, 306]) {
    rect(s, x, 275, 10, 2, STONE[1]);
    rect(s, x + 2, 277, 12, 1, STONE[1]);
    px(s, x + 12, 276, STONE[1]);
  }
  for (const x of [39, 77, 115, 237, 275, 313]) {
    line(s, x, 265, x, 279, STONE[1]);
    line(s, x + 1, 266, x + 1, 278, STONE[3]);
  }
  window(s, 75, 175, 35, 31, 251, glow, closed);
  window(s, 277, 175, 35, 31, 251, glow, closed);
  window(s, 176, 166, 23, 22, 198, glow, closed);
  entrance(s, glow, closed);
}, [181, 286, 168, 1]);

function bookReturn() {
  return outlined(26, 40, s => {
    for (const x of [4, 18]) {
      rect(s, x, 33, 4, 4, IRON[1]);
      px(s, x, 36, IRON[3]);
    }
    polygon(s, [[3, 10], [5, 5], [9, 2], [19, 2], [24, 7], [24, 33], [21, 35], [3, 35]], LEATHER[0]);
    polygon(s, [[3, 10], [6, 6], [16, 6], [20, 10], [20, 34], [3, 34]], LEATHER[2]);
    polygon(s, [[6, 6], [9, 3], [18, 3], [21, 6], [16, 7]], LEATHER[3]);
    line(s, 4, 11, 4, 32, LEATHER[3]);
    rect(s, 19, 11, 2, 22, LEATHER[1]);
    rect(s, 5, 12, 13, 6, LEATHER[0]);
    rect(s, 6, 12, 11, 1, LEATHER[3]);
    rect(s, 7, 15, 9, 1, IRON[0]);
    rect(s, 6, 21, 12, 10, LEATHER[1]);
    rect(s, 7, 22, 10, 8, LEATHER[2]);
    rect(s, 8, 24, 8, 4, BRASS[1]);
    rect(s, 8, 24, 7, 1, BRASS[3]);
    line(s, 11, 25, 11, 27, BRASS[0]);
    line(s, 9, 27, 10, 26, BRASS[4]);
    line(s, 12, 26, 14, 26, BRASS[4]);
    px(s, 16, 29, BRASS[3]);
    moulding(s, 2, 32, 22, LEATHER);
  }, [14, 37, 11, 2]);
}

const postGlow = image(16, 56);

function libraryLantern() {
  return outlined(16, 56, s => {
    rect(s, 6, 22, 4, 28, IRON[1]);
    line(s, 6, 23, 6, 48, IRON[3]);
    rect(s, 5, 37, 6, 3, IRON[2]);
    rect(s, 5, 38, 3, 1, IRON[4]);
    polygon(s, [[5, 44], [11, 44], [12, 51], [4, 51]], IRON[2]);
    line(s, 5, 45, 4, 50, IRON[3]);
    moulding(s, 2, 49, 12, IRON);
    rect(s, 4, 22, 8, 3, IRON[2]);
    px(s, 5, 23, IRON[4]);
    lanternHead(s, postGlow, 7, 2);
  }, [9, 54, 6, 1]);
}

function noticeBoard() {
  return outlined(44, 52, s => {
    for (const x of [5, 33]) {
      rect(s, x, 31, 5, 18, WALNUT[0]);
      rect(s, x, 32, 2, 16, OAK[3]);
      moulding(s, x - 1, 46, 7, WALNUT);
    }
    polygon(s, [[3, 6], [9, 2], [38, 2], [42, 6], [42, 36], [37, 38], [3, 38]], WALNUT[0]);
    polygon(s, [[3, 6], [9, 2], [38, 2], [36, 6]], OAK[4]);
    rect(s, 4, 6, 33, 30, OAK[2]);
    rect(s, 5, 7, 31, 28, WALNUT[1]);
    rect(s, 7, 9, 27, 24, GLASS[1]);
    for (const [x, y, w, h, paper] of [
      [9, 12, 10, 12, CREAM], [21, 10, 10, 10, CREAM], [20, 22, 11, 8, STONE],
    ]) {
      rect(s, x + 1, y + 1, w, h, GLASS[0]);
      rect(s, x, y, w, h, paper[2]);
      rect(s, x + 1, y, w - 2, 2, paper[3]);
      px(s, x + Math.floor(w / 2), y + 1, LEATHER[2]);
      for (let row = 4; row < h - 1; row += 2) rect(s, x + 2, y + row, w - 4 - row % 3, paper[0]);
    }
    line(s, 7, 21, 19, 9, GLASS[3]);
    line(s, 8, 20, 9, 19, GLINT);
    line(s, 30, 30, 33, 27, GLASS[2]);
    rect(s, 34, 20, 2, 3, BRASS[3]);
    moulding(s, 2, 34, 39, OAK);
  }, [23, 50, 19, 1]);
}

// Omit curtain mullions and other pixels that already match the facade.
for (let i = 0; i < closed.data.length; i += 4) {
  if (closed.data.readUInt32LE(i) === front.data.readUInt32LE(i)) closed.data.fill(0, i, i + 4);
}

export const art = [
  { name: 'libraryFront', img: front, anchor: ANCHOR },
  { name: 'libraryFront@glow', img: glow, anchor: ANCHOR },
  { name: 'libraryFront/closed', img: closed, anchor: ANCHOR },
  { name: 'bookReturn', img: bookReturn(), anchor: [13, 38] },
  { name: 'libraryLantern', img: libraryLantern(), anchor: [8, 55] },
  { name: 'libraryLantern@glow', img: postGlow, anchor: [8, 55] },
  { name: 'noticeBoard', img: noticeBoard(), anchor: [22, 51] },
];

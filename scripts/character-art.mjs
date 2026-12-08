import assert from 'node:assert/strict';
import { NAVY, GLINT, SHADOW, image, px, rect, ellipse, polygon, line, blit, dither, mix, ramp, sprite } from './pixel.mjs';

const PANTS = ['#2e3b55', '#4a3a2c', '#5e6b45', '#262226', '#8a8f99'];
const SHIRTS = ['#c8553d', '#3f7f6e', '#e0a43a', '#5b6fb5', '#9b5d9a', '#f2ede1', '#2f3a3f'];
const SKINS = ['#f6d3b3', '#e8b48c', '#c98d5e', '#9a6440', '#6b4226'];
const HAIRS = ['#2b1d16', '#5a3420', '#a0612f', '#e3b25a', '#c94f3b', '#6f6a7a', '#3f6fb3'];
const GARMENTS = ['shirt', 'hoodie', 'jacket', 'sweater'];
const OVERLAYS = { apron: '#efe4cc', vestTeal: '#2f8f86', vestNavy: '#2e3b6b' };
const DIRS = 4;
// 0–3 walk, 4 sit, 5 idle breath, 6–7 craft (hands working at chest height), 8–9 clean (scrubbing sweep), 10 sit & sip
const FRAMES = 11;


export function pose(dir, frame) {
  const side = [0, -1, 1, 0][dir];
  const seated = frame === 4 || frame === 10;
  const stride = [0, 1, 0, -1][frame] ?? 0;
  const body = seated ? 5 : frame === 5 ? 1 : 0;
  const alt = frame % 2;
  let hands = [
    [side ? 16 - side * 5 : 8, 29 + body - stride],
    [side ? 16 + side * 6 : 24, 29 + body + stride],
  ];
  if (frame === 6 || frame === 7) hands = side ? [[16 + side * 7, 26 + alt], [16 + side * 10, 27 - alt]] : [[12, 26 + alt], [20, 27 - alt]];
  if (frame === 8 || frame === 9) {
    const d = alt ? 3 : -3;
    hands = side ? [[16 + side * 6 + d, 31], [16 + side * 9 + d, 30]] : [[11 + d, 31], [21 + d, 30]];
  }
  if (frame === 10) hands[1] = side ? [16 + side * 5, 26] : [20, 26]; // cup up to the mouth
  return {
    side, seated, stride, body, hands, passing: frame === 2,
    back: dir === 3,
    headX: 16 + side * 2,
    headY: body - Math.abs(stride),
  };
}

function legs(s, { side, seated, stride, passing, diagonal, back }, [shade, base, light]) {
  for (const sign of [-1, 1]) {
    const step = stride * sign;
    const travel = diagonal && back ? -step : step;
    const x = diagonal
      ? 16 + sign * 3 - (seated ? 2 : 0) - step * 4
      : 16 + sign * (seated ? 5 : 2) + side * step * 3;
    const bottom = diagonal
      ? 37 - Math.abs(stride) * 2 + travel * 2 - Number(!stride && sign === -1) - Number(passing && sign === -1)
      : seated ? 37 : 35 + step - Number(passing && sign === -1);
    if (diagonal && !seated) {
      const hip = 16 + sign * 3;
      polygon(s, [[hip - 2, 29], [hip + 3, 29], [x + 3, bottom], [x - 2, bottom]], shade);
      polygon(s, [[hip - 2, 29], [hip + 1, 29], [x + 1, bottom], [x - 2, bottom]], base);
    } else {
      rect(s, x - 2, bottom - (seated ? 4 : 7), 5, seated ? 4 : 7, shade);
      rect(s, x - 2, bottom - (seated ? 4 : 7), 3, seated ? 3 : 6, base);
    }
    px(s, x - 2, bottom - 3, light);
    rect(s, x - 2 + Math.min(side, 0), bottom - 1, 5 + Math.abs(side), 2, '#282538');
    px(s, x - 2, bottom - 1, '#615565');
  }
}

const TIGHTS = ramp('#3a3046');
const BOW = '#e0708f';

/** Skirt (or a dress's long skirt) over dark tights. */
function skirt(s, state, [shade, base, light], long) {
  legs(s, state, TIGHTS);
  const { side, back, body, seated } = state;
  // Drawn over the shirt (see rig() in src/sprites.ts), so it starts at the waist.
  const top = 28 + body, hem = seated ? 36 : long ? 36 : 35;
  polygon(s, [[9, top], [23, top], [27, hem], [5, hem]], shade);
  polygon(s, [[10, top], [22, top], [25, hem - 1], [7, hem - 1]], base);
  line(s, 9, top, 22, top, shade);
  line(s, 10, top + 1, 9, hem - 2, light);
  if (!back) for (const x of [13, 16, 19]) line(s, x, top + 2, x + side, hem - 1, shade);
}

function torso(s, { side, back, body, diagonal, hands }, [shade, base, light], garment) {
  const y = 21 + body;
  if (diagonal) {
    const [hx, hy] = hands[1];
    polygon(s, [[12, y + 2], [15, y + 4], [hx + 2, hy + 1], [hx - 2, hy + 1]], shade);
    line(s, 12, y + 4, hx, hy, base);
  }
  if (garment === 'hoodie') ellipse(s, 16 - side * 3, y, 7, 3, shade);
  const shoulder = diagonal ? 2 : 0;
  polygon(s, [[10 + shoulder, y], [22, y + shoulder], [25, y + 4], [24, y + 8], [21, y + 11],
    [11, y + 11], [8 + shoulder, y + 8], [7 + shoulder, y + 4]], shade);
  polygon(s, [[10 + shoulder, y], [21, y + shoulder], [23, y + 4], [21, y + 8], [11, y + 9],
    [9 + shoulder, y + 7], [8 + shoulder, y + 4]], base);
  line(s, 10 + shoulder, y + 2, 9 + shoulder, y + 5, light);
  line(s, 11, y + 7, 11, y + 9, shade);
  const front = 16 + side * (diagonal ? 2 : 4);
  if (garment === 'jacket' && !back) {
    rect(s, front - 2, y + 3, 4, 7, shade);
    rect(s, front - 1, y + 3, 2, 7, '#dfceb5');
    line(s, front - 4, y + 2, front - 2, y + 5, light);
    line(s, front + 3, y + 3, front + 2, y + 5, light);
  }
  if (garment === 'hoodie' && !back) {
    rect(s, front - 3, y + 7, 6, 2, shade);
    rect(s, front - 2, y + 7, 4, 1, light);
    px(s, front - 2, y + 5, '#f2ede1');
    px(s, front + 1, y + 6, '#f2ede1');
  }
  if (garment === 'sweater') {
    dither(s, 12, y + 4, 8, 4, light);
    dither(s, 11, y + 9, 10, 2, base);
    px(s, 9, y + 6, light);
    px(s, 22, y + 6, light);
  }
  if (diagonal) {
    // Connect the visible shoulder to the posed hand, including the bent working poses.
    const [hx, hy] = hands[0];
    polygon(s, [[19, y + 2], [23, y + 2], [26, y + 5], [hx + 2, hy + 1],
      [hx - 2, hy + 1], [20, y + 6]], shade);
    line(s, 22, y + 4, hx, hy - 1, base);
    px(s, 23, y + 4, light);
  }
}

function overlay(s, { side, back, body, diagonal }, [shade, base, light], name) {
  const x = 16 + side * (diagonal && back ? -2 : 3);
  const y = 23 + body;
  if (name === 'apron') {
    if (back) {
      const offset = diagonal ? 2 : 0;
      line(s, 12 + offset, y, 20 + offset, y + 6, base);
      line(s, 20 + offset, y, 12 + offset, y + 6, light);
      rect(s, 10 + offset, y + 7, 12, 1, base);
      rect(s, 15 + offset, y + 7, 3, 2, light);
      return;
    }
    line(s, x - 3, y + 3, x - 2, y - 1, light);
    line(s, x + 2, y - 1, x + 3, y + 3, base);
    polygon(s, [[x - 3, y + 2], [x + 3, y + 2], [x + 5, y + 9], [x - 5, y + 9]], base);
    rect(s, x - 1, y + 6, 5, 2, shade);
    rect(s, x - 1, y + 6, 5, 1, light);
  } else {
    polygon(s, [[x - 5, y], [x + 4, y], [x + 6, y + 8], [x - 6, y + 8]], shade);
    rect(s, x - 4, y + 1, 8, 6, base);
    line(s, x - 4, y + 1, x - 5, y + 6, light);
    if (!back) {
      line(s, x, y + 3, x, y + 7, shade);
      px(s, x + 2, y + 5, light);
    }
  }
}

function head(s, { side, back, diagonal, headX: x, headY: y, hands }, [shade, base, light]) {
  polygon(s, [[x - 5, y + 4], [x + 5, y + 4], [x + 9, y + 8], [x + 10, y + 16],
    [x + 8, y + 21], [x + 4, y + 23], [x - 5, y + 23], [x - 9, y + 20],
    [x - 10, y + 16], [x - 9, y + 8]], shade);
  polygon(s, [[x - 5, y + 5], [x + 4, y + 5], [x + 8, y + 9], [x + 9, y + 16],
    [x + 6, y + 21], [x - 5, y + 21], [x - 8, y + 18], [x - 9, y + 12],
    [x - 8, y + 8]], diagonal && back ? shade : base);
  line(s, x - 7, y + 10, x - 8, y + 15, light);
  if (!back) {
    const eyes = diagonal ? [[x - 7, 1], [x - 1, 2]]
      : (side ? [x + side * 4 - 1] : [x - 5, x + 3]).map((eye) => [eye, 2]);
    for (const [eye, width] of eyes) {
      rect(s, eye, y + 16, width, 3, NAVY);
    }
    px(s, x - (diagonal ? 8 : 6), y + 19, mix(base, '#d77865', 0.32));
    px(s, x + (diagonal ? 2 : 6), y + 19, mix(base, '#d77865', 0.32));
    line(s, x + side * 4 - 1, y + 20, x + side * 4, y + 20, shade);
  }
  if (diagonal && back) {
    rect(s, x - 10, y + 14, 3, 4, shade);
    line(s, x - 10, y + 15, x - 9, y + 17, base);
    px(s, x - 10, y + 15, light);
  }
  for (const [hx, hy] of hands) {
    rect(s, hx - 1, hy - 1, 3, 3, shade);
    rect(s, hx - 1, hy - 1, 2, 2, base);
    px(s, hx - 1, hy - 1, light);
  }
}

function hair(s, { side, back, diagonal, headX: x, headY: y }, [shade, base, light], style) {
  if (style === 1 || style === 9) {
    for (const sign of [-1, 1]) {
      if (diagonal && sign === -1) {
        // The far lock disappears behind the cheek below the temple.
        ellipse(s, x - 8, y + 11, 3, 3, shade);
        line(s, x - 9, y + 9, x - 9, y + 12, base);
        continue;
      }
      const edge = x + (side === sign ? 10 : 9) * sign;
      ellipse(s, edge, y + 18, 3, 9, shade);
      line(s, edge - 1, y + 13, edge - 1, y + 24, base);
    }
  }
  if (back && (diagonal || (style !== 4 && style !== 5))) {
    ellipse(s, x + (diagonal ? 2 : 0), y + (diagonal ? 14 : 13), diagonal ? 8 : 9, diagonal ? 10 : 9, shade);
    ellipse(s, x - (diagonal ? 0 : 1), y + 12, 8, diagonal ? 9 : 8, base);
    line(s, x + 4, y + 14, x + 4, y + 19, shade);
  }
  if (back && (style === 4 || style === 5)) {
    ellipse(s, x, y + 10, 9, 6, shade);
    rect(s, x - 6, y + 12, 12, 2, base);
  }
  const top = style === 4 ? 7 : 8;
  ellipse(s, x, y + top, 10, 4, shade);
  ellipse(s, x - 1, y + top - 1, 8, 3, base);
  line(s, x - 6, y + top - 2, x - 2, y + top - 3, light);
  px(s, x - 5, y + top - 2, mix(light, GLINT, 0.22));
  if (style <= 2 || style >= 7) {
    const temple = side ? x - side * 8 : x - 8;
    line(s, temple, y + 11, temple, y + 16, shade);
  }
  if (style === 3) {
    polygon(s, [[x - 9, y + 9], [x - 7, y + 3], [x - 4, y + 5], [x - 1, y + 2],
      [x + 2, y + 5], [x + 6, y + 4], [x + 9, y + 9]], base);
    line(s, x - 7, y + 5, x - 5, y + 7, light);
    px(s, x - 1, y + 3, light);
  }
  if (style === 4) {
    dither(s, x - 5, y + 6, 10, 4, light);
    rect(s, x - 9, y + 11, 19, 2, '#efe4cc');
    rect(s, x - 8, y + 13, 17, 1, '#b7a791');
  }
  if (style === 5) {
    const brim = x + (diagonal && back ? -11 : side < 0 ? -12 : -5);
    rect(s, brim, y + 12, back ? 11 : 12, 2, base);
    if (!back) line(s, brim, y + 12, brim + 7, y + 12, light);
    if (back) rect(s, x - 3, y + 12, 7, 2, shade);
    px(s, x - 1, y + 4, light);
  }
  if (style === 7 && (side || back)) { // ponytail swinging behind the head
    const tx = back ? x + (diagonal ? 6 : 0) : x - side * 10;
    ellipse(s, tx, y + 16, 3, 7, shade);
    line(s, tx - 1, y + 11, tx - 1, y + 21, base);
    rect(s, tx - 2, y + 9, 4, 2, BOW);
  }
  if (style === 8) for (const sign of [-1, 1]) { // pigtails
    const far = diagonal && sign === -1;
    const px0 = x + sign * (far ? 9 : diagonal ? 10 : 11);
    const bottom = far ? y + 12 : y + 17;
    ellipse(s, px0, bottom, far ? 2 : 3, far ? 3 : 5, shade);
    ellipse(s, px0, bottom - 1, far ? 1 : 2, far ? 2 : 4, base);
    rect(s, px0 - 2, far ? y + 8 : y + 11, 4, 2, BOW);
  }
  if (style === 9) { // long hair with a bow
    const bx = x + 4, by = y + 5;
    polygon(s, [[bx - 4, by - 2], [bx, by], [bx - 4, by + 2]], BOW);
    polygon(s, [[bx + 4, by - 2], [bx, by], [bx + 4, by + 2]], BOW);
    px(s, bx, by, mix(BOW, '#fff0c9', 0.4));
  }
  if (style === 2) { // round topknot, nudged toward the back of the head in profile
    const bx = x - side * 4, by = y + (diagonal && y < 0 ? 5 : 4);
    ellipse(s, bx, by, 4, 3, mix(shade, NAVY, 0.55)); // dark rim separates the ball from the cap
    ellipse(s, bx, by, 3, 2, base);
    px(s, bx - 1, by - 1, light);
    px(s, bx - 2, by, light);
    px(s, bx + 1, by + 1, shade); // swirl of the twist
    rect(s, bx - 2, by + 3, 5, 1, mix(shade, NAVY, 0.55)); // hair tie
  }
  if (style === 6) {
    line(s, x - 7, y + 10, x + 1, y + 6, light);
    line(s, x - 4, y + 11, x + 5, y + 7, light);
    line(s, x - 5, y + 9, x - 2, y + 8, mix(light, GLINT, 0.48));
  }
}

function atlas(name, width, height, extra = {}) {
  return {
    art: image(width, height),
    metadata: { image: name + '.png', size: [width, height], sprites: {}, ...extra },
  };
}

function place({ art, metadata }, name, cell, x, y) {
  assert(!Object.hasOwn(metadata.sprites, name), 'Duplicate sprite: ' + name);
  assert(x >= 0 && y >= 0 && x + cell.w <= art.w && y + cell.h <= art.h, name);
  metadata.sprites[name] = [x, y, cell.w, cell.h];
  blit(art, cell, x, y);
}

function straightHandAnchor({ hands }, dir) {
  const [x, y] = hands[1];
  return [dir === 0 || dir === 3 ? x - 3 : x, y + 1];
}

function mirrorCell(cell, originX) {
  // Reflect about the ground anchor at the cell center.
  const source = Buffer.from(cell.data);
  cell.data.fill(0);
  for (let y = 0; y < cell.h; y++) {
    for (let x = 1; x < cell.w; x++) {
      const offset = (y * cell.w + x) * 4;
      source.copy(cell.data, (y * cell.w + 2 * originX - x) * 4, offset, offset + 4);
    }
  }
}

function indexed(prefix, count) {
  return Array.from({ length: count }, (_, i) => prefix + '/' + i);
}

// Guest persona accessories (persona() in shared/cafe.ts). `wear/` goes over the shirt, under the head; `hat/` over the hair.
const WEAR = {
  student(s, { side, back, body, diagonal }) {
    const y = 22 + body, [shade, base, light] = ramp('#c8553d');
    if (back) {
      const x = diagonal ? 12 : 10;
      rect(s, x, y, 12, 10, shade);
      rect(s, x + 1, y + 1, 10, 8, base);
      line(s, x + 1, y + 1, x + 10, y + 1, light);
      rect(s, x + 2, y + 5, 8, 3, shade); // front pocket
      line(s, x + 3, y + 5, x + 8, y + 5, light);
    } else if (!side) {
      for (const x of [10, 20]) { rect(s, x, y, 2, 8, shade); line(s, x, y, x, y + 6, base); }
    } else {
      const bx = side < 0 ? (diagonal ? 23 : 22) : 5; // the pack sticks out behind
      rect(s, bx, y, 5, 9, shade);
      rect(s, bx + 1, y + 1, 3, 7, base);
      line(s, bx + 1, y + 1, bx + 3, y + 1, light);
      line(s, 16 + side * 3, y, 16 + side * 3, y + 7, shade);
    }
  },
  office(s, { side, back, body }) {
    const x = 16 + side * 4, y = 21 + body, [shade, base, light] = ramp('#a8323a');
    if (back) { line(s, 11, y + 1, 20, y + 1, shade); line(s, 12, y + 1, 19, y + 1, base); return; } // tie's cord round the collar
    rect(s, x - 1, y, 3, 2, shade);
    polygon(s, [[x - 1, y + 2], [x + 1, y + 2], [x + 2, y + 7], [x, y + 9], [x - 2, y + 7]], base);
    px(s, x, y + 3, light);
  },
  builder(s, { body }) {
    const y = 26 + body;
    rect(s, 8, y, 16, 2, '#f2c230');
    line(s, 8, y, 23, y, '#fff2b6');
  },
};
const HATS = {
  builder(s, { headX: x, headY: y, diagonal }) {
    const [shade, base, light] = ramp('#f2c230');
    for (let dy = 0; dy <= 9; dy++) { // dome, row by row
      const half = Math.round(Math.sqrt(1 - (dy / 9.5) ** 2) * 10);
      rect(s, x - half, y + 11 - dy, half * 2 + 1, 1, dy < 2 ? shade : base);
    }
    const brim = diagonal ? x - 13 : x - 12;
    rect(s, brim, y + 11, diagonal ? 24 : 25, 2, shade);
    line(s, brim, y + 11, diagonal ? x + 10 : x + 12, y + 11, base);
    const ridge = diagonal ? x - 2 : x;
    line(s, ridge, y + 3, ridge, y + 10, light);
    line(s, x - 6, y + 5, x - 8, y + 8, light);
  },
  nurse: (s, { headX: x, headY: y }) => headband(s, x, y, '#7ec4c0'),
  runner: (s, { headX: x, headY: y }) => headband(s, x, y, '#e0503a'),
};
function headband(s, x, y, color) {
  const [shade, base, light] = ramp(color);
  rect(s, x - 10, y + 9, 21, 3, shade);
  line(s, x - 9, y + 9, x + 9, y + 9, light);
  line(s, x - 9, y + 10, x + 9, y + 10, base);
}

const HAIR_STYLE_COUNT = 10;
export const characterNames = [
  'shadow', ...indexed('legs', 5), ...GARMENTS.flatMap((name) => indexed(name, 7)),
  'apron', 'vestTeal', 'vestNavy', ...indexed('head', 5),
  ...Array.from({ length: HAIR_STYLE_COUNT }, (_, i) => indexed('hair/' + i, 7)).flat(),
  ...indexed('skirt', 5), ...indexed('dress', 7),
  ...Object.keys(WEAR).map((p) => 'wear/' + p), ...Object.keys(HATS).map((p) => 'hat/' + p),
];
export function buildCharacters(name, makePose = pose, handAnchor = straightHandAnchor, {
  cell = [32, 40], origin = [16, 37], outlineWidth = 2,
  painters = { legs, torso, overlay, head, skirt, hair, wear: WEAR, hats: HATS },
} = {}) {
  const [width, height] = cell;
  const [groundX, groundY] = origin;
  const stripWidth = DIRS * FRAMES * width;
  const chars = atlas(name, stripWidth, height * characterNames.length, {
    cell,
    frames: FRAMES,
    origin,
    hand: Array.from({ length: DIRS }, (_, dir) => Array.from({ length: FRAMES }, (_, frame) => {
      return handAnchor(makePose(dir, frame), dir);
    })),
    order: ['shadow', 'legs', 'torso', 'overlay', 'head', 'hair'],
  });

  function characterStrip(name, draw) {
    const strip = image(stripWidth, height);
    for (let dir = 0; dir < DIRS; dir++) {
      for (let frame = 0; frame < FRAMES; frame++) {
        const state = makePose(dir, frame);
        const cell = draw(state);
        if (state.mirror && name !== 'shadow') mirrorCell(cell, groundX);
        blit(strip, cell, (dir * FRAMES + frame) * width);
      }
    }
    place(chars, name, strip, 0, Object.keys(chars.metadata.sprites).length * height);
  }

  function characterLayer(name, base, draw, variant) {
    const colors = ramp(base);
    characterStrip(name, (state) => sprite(width, height, (s) => draw(s, state, colors, variant), undefined, outlineWidth));
  }

  characterStrip('shadow', () => {
    const cell = image(width, height);
    ellipse(cell, groundX, groundY, width / 2 - 4, 2, '#14132232');
    ellipse(cell, groundX, groundY, width / 2 - 7, 1, SHADOW);
    return cell;
  });
  PANTS.forEach((base, i) => characterLayer('legs/' + i, base, painters.legs));
  for (const name of GARMENTS) {
    SHIRTS.forEach((base, i) => characterLayer(name + '/' + i, base, painters.torso, name));
  }
  for (const [name, base] of Object.entries(OVERLAYS)) characterLayer(name, base, painters.overlay, name);
  SKINS.forEach((base, i) => characterLayer('head/' + i, base, painters.head));
  PANTS.forEach((base, i) => characterLayer('skirt/' + i, base, painters.skirt, false));
  SHIRTS.forEach((base, i) => characterLayer('dress/' + i, base, painters.skirt, true));
  for (let style = 0; style < HAIR_STYLE_COUNT; style++) {
    HAIRS.forEach((base, i) => characterLayer('hair/' + style + '/' + i, base, painters.hair, style));
  }
  for (const [p, draw] of Object.entries(painters.wear)) characterStrip('wear/' + p, (state) => sprite(width, height, (s) => draw(s, state), undefined, outlineWidth));
  for (const [p, draw] of Object.entries(painters.hats)) characterStrip('hat/' + p, (state) => sprite(width, height, (s) => draw(s, state), undefined, outlineWidth));
  return chars;
}

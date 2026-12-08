import { GLINT, NAVY, dither, ellipse, line, mix, polygon, px, ramp, rect } from './pixel.mjs';

const BOW = '#e0708f';
const TIGHTS = ramp('#3a3046');
export const origin = [12, 28];

export function streetPose(dir, frame) {
  const back = dir % 2 === 1;
  const seated = frame === 4 || frame === 10;
  const stride = [0, 1, 0, -1][frame] ?? 0;
  const body = seated ? 4 : Number(frame === 5);
  const swing = back ? -stride : stride;
  const hands = [[17 + stride, 21 + body + swing], [7 - stride, 21 + body - swing]];
  if (frame === 7 || frame === 6) {
    const beat = frame % 2;
    hands.splice(0, 2, [12 - beat, 19 + beat], [7 + beat, 18 + beat]);
  }
  if (frame === 8 || frame === 9) {
    const sweep = frame === 8 ? 0 : 3;
    hands.splice(0, 2, [10 + sweep, 23], [5 + sweep, 22]);
  }
  if (frame === 10) hands[1] = [7, back ? 16 : 18];
  return { back, seated, stride, passing: frame === 2, body, hands,
    headY: 5 + body - Math.abs(stride), mirror: dir >= 2 };
}

export function streetHand({ hands, mirror }) {
  const [x, y] = hands[1];
  return [mirror ? 24 - x : x, y];
}

function legs(s, { seated, stride, passing, back }, [shade, base, light]) {
  for (const side of [-1, 1]) {
    const hip = 12 + side * 2;
    const x = hip - (seated ? 3 : stride * side * 3) + Number(passing && side === -1);
    const raised = stride ? stride * side * (back ? -1 : 1) < 0 : side === -1;
    const sole = origin[1] - (raised ? (passing ? 3 : 2) : 0);
    const y = seated ? 22 : 20;
    const knee = seated ? 24 : sole - 2;
    polygon(s, [[hip - 1, y], [hip + 2, y], [x + 2, knee], [x + 2, sole],
      [x - 1, sole], [x - 1, knee]], shade);
    line(s, hip, y + 1, x, knee, base);
    line(s, x, knee, x, sole - 2, base);
    px(s, x, knee, light);
    rect(s, x - 2, sole - 1, 4, 1, '#282538');
    px(s, x - 2, sole - 1, '#615565');
  }
}

function skirt(s, state, [shade, base, light], long) {
  legs(s, state, TIGHTS);
  const y = 20 + state.body;
  const hem = state.seated ? 26 : long ? 26 : 25;
  const front = state.seated ? 5 : 7;
  polygon(s, [[9, y], [15, y], [18, hem], [front, hem]], shade);
  polygon(s, [[10, y + 1], [14, y + 1], [16, hem - 1], [front + 1, hem - 1]], base);
  px(s, front + 2, hem - 2, light);
  if (!state.back) line(s, 12, y + 1, 11, hem - 2, shade);
}

function sleeve(s, x, y, [hx, hy], shade, base) {
  line(s, x - 1, y, hx - 1, hy, shade);
  line(s, x + 1, y, hx + 1, hy, shade);
  line(s, x, y, hx, hy, base);
}

function torso(s, { back, body, hands }, [shade, base, light], garment) {
  const y = 15 + body;
  sleeve(s, 9, y + 2, hands[1], shade, base);
  if (garment === 'hoodie') ellipse(s, 12, y, 5, 2, shade);
  polygon(s, [[9, y], [15, y], [18, y + 3], [16, y + 7], [8, y + 7], [7, y + 3]], shade);
  polygon(s, [[9, y + 1], [14, y + 1], [16, y + 3], [14, y + 6], [9, y + 6], [8, y + 3]], base);
  px(s, 9, y + 2, light);
  if (garment === 'jacket' && !back) {
    line(s, 10, y + 2, 10, y + 6, '#dfceb5');
    line(s, 12, y + 2, 11, y + 4, light);
  }
  if (garment === 'hoodie' && !back) {
    px(s, 10, y + 3, '#f2ede1');
    px(s, 12, y + 3, '#f2ede1');
    rect(s, 9, y + 5, 4, 1, light);
  }
  if (garment === 'sweater') dither(s, 9, y + 3, 6, 3, light);
  sleeve(s, 16, y + 2, hands[0], shade, base);
  px(s, 16, y + 2, light);
}

function overlay(s, { back, body, seated }, [shade, base, light], name) {
  const y = 16 + body;
  const x = back ? 13 : 11;
  if (name === 'apron') {
    if (back) {
      line(s, 10, y, 15, y + 4, light);
      line(s, 16, y, 11, y + 4, base);
      rect(s, 10, y + 4, 7, 1, base);
      px(s, 13, y + 5, light);
      return;
    }
    line(s, 9, y, 9, y + 3, light);
    line(s, 13, y, 13, y + 3, base);
    polygon(s, [[9, y + 2], [13, y + 2], [15, y + (seated ? 6 : 8)], [7, y + (seated ? 6 : 8)]], base);
    rect(s, 10, y + 4, 3, 1, shade);
    return;
  }
  polygon(s, [[x - 3, y], [x + 3, y], [x + 4, y + 6], [x - 4, y + 6]], shade);
  rect(s, x - 2, y + 1, 5, 4, base);
  line(s, x - 2, y + 1, x - 3, y + 4, light);
  if (!back) line(s, x, y + 2, x, y + 5, shade);
}

function head(s, { back, headY: y, hands }, [shade, base, light]) {
  polygon(s, [[9, y + 1], [15, y + 1], [17, y + 4], [17, y + 8],
    [15, y + 11], [9, y + 11], [7, y + 9], [6, y + 6], [7, y + 3]], shade);
  polygon(s, [[9, y + 2], [14, y + 2], [16, y + 5], [16, y + 8],
    [14, y + 10], [9, y + 10], [7, y + 8], [7, y + 5]], base);
  if (back) {
    rect(s, 7, y + 6, 2, 2, base);
    px(s, 7, y + 6, light);
  } else {
    rect(s, 8, y + 6, 1, 2, NAVY);
    rect(s, 12, y + 6, 1, 2, NAVY);
    px(s, 13, y + 8, mix(base, '#d77865', 0.32));
    px(s, 9, y + 9, shade);
    px(s, 10, y + 5, light);
  }
  for (const [x, hy] of hands) {
    rect(s, x, hy - 1, 2, 2, shade);
    px(s, x, hy - 1, light);
    px(s, x, hy, base);
  }
}

function hair(s, { back, headY: y }, [shade, base, light], style) {
  if (style === 1 || style === 9) {
    line(s, 16, y + 4, 16, y + 12, shade);
    line(s, 15, y + 5, 15, y + 11, base);
    line(s, 7, y + 3, 7, y + 5, shade);
  }
  if (back) {
    const cropped = style === 4 || style === 5;
    ellipse(s, 13, y + 5, 5, cropped ? 3 : 5, shade);
    ellipse(s, 13, y + 4, 4, cropped ? 2 : 4, base);
    px(s, 14, y + (cropped ? 6 : 8), light);
  }
  const crown = style === 4 ? 2 : 3;
  ellipse(s, 12, y + crown, 6, 3, shade);
  ellipse(s, 11, y + crown - 1, 4, 2, base);
  line(s, 9, y + crown - 1, 12, y + crown - 2, light);
  if (style <= 2 || style >= 7) line(s, 16, y + 3, 16, y + 7, shade);
  if (style === 3) {
    polygon(s, [[7, y + 3], [8, y - 1], [10, y + 1], [12, y - 1], [14, y + 1],
      [16, y], [17, y + 4]], base);
    px(s, 8, y, light);
    px(s, 12, y, light);
  }
  if (style === 4) {
    dither(s, 9, y + 1, 6, 2, light);
    rect(s, 6, y + 4, 12, 1, '#efe4cc');
    rect(s, 7, y + 5, 10, 1, '#b7a791');
  }
  if (style === 5) {
    rect(s, 4, y + 4, back ? 6 : 9, 1, shade);
    if (!back) line(s, 4, y + 4, 10, y + 4, light);
    px(s, 12, y + 1, light);
  }
  if (style === 6) {
    line(s, 7, y + 4, 12, y + 1, light);
    line(s, 11, y + 4, 15, y + 2, light);
    px(s, 9, y + 3, mix(light, GLINT, 0.48));
  }
  if (style === 7) {
    ellipse(s, 18, y + 7, 2, 4, shade);
    line(s, 18, y + 5, 19, y + 9, base);
    rect(s, 16, y + 4, 3, 1, BOW);
  }
  if (style === 8) {
    ellipse(s, 5, y + 5, 1, 2, shade);
    ellipse(s, 18, y + 8, 2, 3, shade);
    line(s, 18, y + 7, 18, y + 9, base);
    rect(s, 5, y + 3, 2, 1, BOW);
    rect(s, 17, y + 5, 3, 1, BOW);
  }
  if (style === 9) {
    rect(s, 12, y, 2, 3, BOW);
    rect(s, 15, y, 2, 3, BOW);
    px(s, 14, y + 1, mix(BOW, '#fff0c9', 0.4));
  }
  if (style === 2) {
    ellipse(s, 14, y, 3, 2, mix(shade, NAVY, 0.55));
    ellipse(s, 14, y, 2, 1, base);
    px(s, 13, y - 1, light);
  }
}

const wear = {
  student(s, { back, body }) {
    const y = 16 + body;
    const [shade, base, light] = ramp('#c8553d');
    if (back) {
      rect(s, 11, y, 7, 6, shade);
      rect(s, 12, y + 1, 5, 4, base);
      line(s, 13, y + 3, 16, y + 3, light);
    } else {
      rect(s, 17, y + 1, 3, 5, shade);
      line(s, 18, y + 2, 18, y + 4, base);
      line(s, 13, y, 13, y + 4, shade);
    }
  },
  office(s, { back, body }) {
    const y = 16 + body;
    if (back) rect(s, 10, y, 6, 1, '#a8323a');
    else {
      line(s, 10, y, 10, y + 4, '#a8323a');
      px(s, 11, y + 3, '#a8323a');
    }
  },
  builder(s, { body }) {
    rect(s, 8, 19 + body, 9, 2, '#f2c230');
    line(s, 8, 19 + body, 16, 19 + body, '#fff2b6');
  },
};

function headband(s, y, color) {
  const [shade, base, light] = ramp(color);
  rect(s, 7, y + 3, 11, 2, shade);
  line(s, 8, y + 3, 16, y + 3, light);
  line(s, 8, y + 4, 16, y + 4, base);
}

const hats = {
  builder(s, { headY: y, back }) {
    const [shade, base, light] = ramp('#f2c230');
    ellipse(s, 12, y + 2, 6, 4, base);
    rect(s, back ? 6 : 4, y + 4, 14, 2, shade);
    line(s, back ? 6 : 4, y + 4, back ? 19 : 17, y + 4, base);
    line(s, 11, y - 1, 10, y + 3, light);
  },
  nurse: (s, { headY }) => headband(s, headY, '#7ec4c0'),
  runner: (s, { headY }) => headband(s, headY, '#e0503a'),
};

export const streetPainters = { legs, torso, overlay, head, skirt, hair, wear, hats };

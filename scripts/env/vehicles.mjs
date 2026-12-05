import { ellipse, image, line, opaque, polygon, px, rect, selSprite } from '../pixel.mjs';
import {
  BLOOM, CAR_PAINT, CHROME, CREAM, FOLIAGE, GLASS, GLINT, INK, IRON,
  POST_RED, SHOPFRONT_GREEN, WARM_LIGHT,
} from './palette.mjs';

const hatch = {
  side: [9, 88, 13, 17, 53, 65, 12, 27],
  end: [20, 15, 36, 52, 39, 59, 65],
  doors: 1, grille: 'mesh',
};
const saloon = {
  side: [5, 94, 21, 29, 59, 72, 12, 28],
  end: [22, 7, 30, 45, 30, 48, 66],
  doors: 2, grille: 'split',
};
const estate = {
  side: [4, 95, 9, 13, 62, 73, 10, 27],
  end: [22, 5, 37, 51, 42, 62, 68],
  doors: 2, grille: 'slats', rails: true,
};
const suv = {
  side: [8, 91, 12, 15, 56, 66, 7, 25],
  end: [24, 5, 39, 51, 43, 57, 62],
  doors: 2, grille: 'slots', rails: true, utility: true,
};
const pickup = {
  side: [4, 95, 43, 46, 62, 73, 12, 28],
  end: [23, 6, 29, 45, 26, 42, 68],
  doors: 1, grille: 'slots', utility: true, bed: true,
};
const taxi = { ...saloon, taxi: true };
const coupe = {
  side: [6, 94, 19, 37, 56, 66, 17, 30],
  end: [21, 13, 28, 44, 28, 46, 67],
  doors: 1, grille: 'round', chrome: true,
};
const van = {
  side: [5, 115, 7, 12, 77, 92, 7, 34],
  doors: 1, cargo: true, utility: true,
};

const fleet = [
  [hatch, 0], [hatch, 1], [saloon, 3], [saloon, 4], [estate, 2],
  [estate, 5], [suv, 6], [pickup, 7], [taxi, 8], [coupe, 9],
];

function glass(s, corners, highlights) {
  polygon(s, corners, GLASS[0]);
  const [[lx, ty], [rx], [br, by], [bl]] = corners;
  const height = by - ty;
  polygon(s, [[Math.ceil(lx + (bl - lx) * 2 / height) + 1, ty + 2],
    [Math.floor(rx + (br - rx) * 2 / height) - 1, ty + 2],
    [Math.floor(br - (br - rx) / height) - 1, by - 1],
    [Math.ceil(bl - (bl - lx) / height) + 1, by - 1]], GLASS[2]);
  polygon(s, highlights, GLASS[3]);
  rect(s, highlights[0][0], highlights[0][1], 2, 1, GLINT);
}

function wheel(s, x, y, radius, utility) {
  ellipse(s, x, y, radius, radius + 1, IRON[1]);
  ellipse(s, x - 1, y - 1, radius - 2, radius - 1, IRON[2]);
  ellipse(s, x, y, radius - 3, radius - 3, IRON[0]);
  ellipse(s, x, y, radius - 4, radius - 4, utility ? IRON[3] : CHROME[1]);
  line(s, x - 2, y + 1, x + 1, y - 2, CHROME[3]);
  px(s, x + 2, y + 1, CHROME[2]);
  px(s, x, y, CHROME[0]);
}

function lens(s, glow, x, y, width, rear, round = false) {
  const ramp = rear ? POST_RED : CHROME;
  rect(s, x, y, width, 5, ramp[0]);
  if (round) ellipse(s, x + 2, y + 2, 3, 3, ramp[0]);
  const inset = round ? 2 : 1;
  rect(s, x + inset, y + 1, width - inset * 2, 2, rear ? ramp[2] : ramp[3]);
  rect(glow, x + inset, y + 1, width - inset * 2, 2, rear ? POST_RED[3] : WARM_LIGHT[4]);
  px(s, x + inset, y + 1, rear ? POST_RED[3] : GLINT);
}

function taxiSign(s, x, y) {
  polygon(s, [[x, y + 6], [x + 2, y], [x + 14, y], [x + 16, y + 6]], WARM_LIGHT[0]);
  rect(s, x + 2, y + 1, 12, 4, WARM_LIGHT[3]);
  for (const offset of [4, 7, 10]) rect(s, x + offset, y + 2, 2, 2, WARM_LIGHT[1]);
  rect(s, x - 1, y + 5, 18, 2, CHROME[0]);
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
function sideCabin(s, spec, paint) {
  const [, shade, mid, lit, shine = lit] = paint;
  const [, , post, roofLeft, roofRight, hood, top, belt] = spec.side;
  const eave = top + 4;
  polygon(s, [[post, belt], [roofLeft, top], [roofRight, top], [hood, belt]], mid);
  polygon(s, [[roofLeft, top], [roofRight, top], [roofRight + 4, eave], [roofLeft - 2, eave]], lit);
  rect(s, roofLeft + 2, top + 1, roofRight - roofLeft - 5, 1, shine);
  line(s, roofLeft - 2, eave, roofRight + 4, eave, shade);
  if (spec.rails) {
    rect(s, roofLeft + 2, top - 2, roofRight - roofLeft - 5, 2, IRON[2]);
    rect(s, roofLeft + 3, top - 2, roofRight - roofLeft - 8, 1, CHROME[2]);
  }

  const windowTop = eave + 1;
  const windowBottom = belt - 1;
  const front = hood - 8;
  const frontTop = roofRight - 4;
  polygon(s, [[roofRight - 2, windowTop], [roofRight + 2, windowTop],
    [hood, windowBottom], [hood - 5, windowBottom]], GLASS[0]);
  line(s, roofRight + 1, windowTop + 1, hood - 2, windowBottom - 1, GLASS[2]);

  const left = spec.cargo ? 70 : post + 4;
  const leftTop = spec.cargo ? 71 : roofLeft + 1;
  glass(s, [[leftTop, windowTop], [frontTop, windowTop], [front, windowBottom], [left, windowBottom]],
    [[leftTop + 1, windowTop + 2], [Math.min(leftTop + 12, frontTop + 1), windowTop + 2],
      [left + 3, windowBottom - 2]]);
  if (!spec.cargo && !spec.bed) {
    const pillar = Math.floor((roofLeft + roofRight) / 2);
    rect(s, pillar, windowTop, 3, windowBottom - windowTop, GLASS[0]);
    rect(s, pillar, windowTop + 1, 1, windowBottom - windowTop - 1, GLASS[1]);
    if (spec.rails) rect(s, pillar - 12, windowTop, 2, windowBottom - windowTop, GLASS[0]);
  }
  line(s, left, windowBottom, front - 1, windowBottom, CHROME[1]);
  rect(s, front - 3, belt - 2, 6, 3, CHROME[0]);
  rect(s, front - 2, belt - 2, 4, 1, lit);
  if (spec.taxi) taxiSign(s, roofLeft + 6, top - 6);
}

function sideBody(s, glow, spec, paint) {
  const [dark, shade, mid, lit, shine = lit] = paint;
  const [back, nose, post, , , hood, , belt] = spec.side;
  const sill = spec.cargo ? 56 : 46;
  const wheelY = spec.cargo ? 54 : 44;
  const trim = spec.utility ? IRON[2] : spec.chrome ? CHROME[2] : shade;
  const deck = spec.bed ? belt - 3 : belt - 1;

  polygon(s, [[back, deck], [post, deck], [post + 3, belt], [hood, belt],
    [nose - 6, belt + 1], [nose, belt + 5], [nose, sill - 3],
    [nose - 4, sill], [back + 3, sill], [back, sill - 3]], mid);
  sideCabin(s, spec, paint);
  polygon(s, [[back, deck], [post, deck], [post + 3, belt], [hood, belt],
    [nose - 6, belt + 1], [nose - 1, belt + 4], [hood - 2, belt + 3],
    [back, belt + 3]], lit);
  line(s, back + 1, belt + 3, nose - 1, belt + 4, dark);
  line(s, hood + 1, belt + 1, nose - 7, belt + 2, shine);
  if (spec.bed) {
    rect(s, back + 2, deck, post - back - 1, 2, dark);
    rect(s, back + 2, deck, post - back - 4, 1, shine);
    rect(s, post + 1, belt + 4, 2, sill - belt - 9, dark);
    rect(s, back + 9, belt + 6, post - back - 12, 1, shade);
  }

  rect(s, back + 2, sill - 6, nose - back - 3, 2, trim);
  rect(s, back + 4, sill - 4, nose - back - 8, 4, dark);
  rect(s, back + 7, sill - 4, nose - back - 14, 1, shade);

  if (spec.cargo) {
    polygon(s, [[13, 19], [63, 19], [67, 23], [67, 43], [63, 46], [13, 46]], shade);
    rect(s, 14, 20, 49, 25, lit);
    rect(s, 14, 20, 31, 1, shine);
    rect(s, 14, 44, 49, 1, mid);
    flowerBadge(s);
    rect(s, 57, 37, 5, 2, shade);
    rect(s, 57, 37, 3, 1, CHROME[2]);
  }

  const doorLeft = spec.cargo ? 69 : spec.bed ? post + 4 : Math.max(post + 5, back + 23);
  const doorRight = hood - 3;
  const doors = spec.doors === 2 ? [doorLeft, Math.floor((doorLeft + doorRight) / 2)] : [doorLeft];
  for (const x of doors) {
    line(s, x, belt + 4, x, sill - 7, shade);
    rect(s, x + 2, belt + 6, 5, 2, shade);
    rect(s, x + 2, belt + 6, 3, 1, CHROME[2]);
  }
  line(s, doorRight, belt + 4, doorRight - 2, sill - 7, shade);
  if (spec === hatch || spec === saloon || spec === coupe) {
    line(s, doorLeft + 2, sill - 9, doorRight - 4, sill - 9, lit);
  }
  if (spec.taxi) {
    for (let x = doorLeft + 4; x < doorRight - 4; x += 4) {
      rect(s, x, belt + 9, 2, 1, dark);
      rect(s, x + 2, belt + 10, 2, 1, dark);
    }
  }

  for (const [x, width] of [[back, 8], [nose - 7, 8]]) {
    rect(s, x, sill - 7, width, 4, CHROME[0]);
    rect(s, x, sill - 7, width - 1, 1, spec.chrome ? CHROME[3] : CHROME[2]);
  }
  const radius = spec.utility ? 8 : 7;
  for (const x of [back + 15, nose - 16]) {
    const crown = wheelY - radius - 3;
    polygon(s, [[x - radius - 3, sill], [x - radius - 3, crown + 5],
      [x - radius + 1, crown], [x + radius - 1, crown],
      [x + radius + 3, crown + 4], [x + radius + 3, sill + 1]], dark);
    line(s, x - radius - 2, crown + 4, x - radius + 1, crown, lit);
    rect(s, x - radius + 1, crown, radius * 2 - 2, 1, spec.utility ? IRON[3] : lit);
    wheel(s, x, wheelY, radius, spec.utility);
  }
  lens(s, glow, back + 1, belt + 1, spec.cargo ? 5 : 6, true);
  lens(s, glow, nose - 8, belt + 4, 7, false);
}

function endCabin(s, spec, paint, rear) {
  const [half, start, frontRoof, frontGlass, backRoof, backGlass] = spec.end;
  const [dark, shade, mid, lit, shine] = paint;
  const roof = rear ? backRoof : frontRoof;
  const glassBottom = rear ? backGlass : frontGlass;
  const left = 28 - half;
  const right = 27 + half;
  const inset = spec.utility ? 6 : 8;
  const glassInset = spec.rails ? 4 : 3;
  polygon(s, [[left + inset, start], [right - inset, start], [right - 3, roof],
    [right - 1, glassBottom], [left + 1, glassBottom], [left + 3, roof]], lit);
  polygon(s, [[right - inset - 3, start + 2], [right - inset, start],
    [right - 3, roof], [right - 1, glassBottom], [right - 5, glassBottom]], mid);
  rect(s, left + inset + 1, start + 2, half * 2 - inset * 2 - 5, 1, shine);
  line(s, left + inset, start + 3, left + 4, roof - 2, shine);
  rect(s, left + 4, roof - 1, half * 2 - 8, 1, shade);
  glass(s, [[left + 4, roof], [right - 5, roof], [right - glassInset, glassBottom],
    [left + glassInset, glassBottom]], [[left + 6, roof + 2], [28, roof + 2],
    [left + glassInset + 2, glassBottom - 3]]);
  if (rear) {
    line(s, left + 7, glassBottom - 5, right - 7, glassBottom - 5, GLASS[1]);
    line(s, 21, glassBottom - 3, 32, glassBottom - 2, GLASS[0]);
  } else {
    line(s, left + 8, glassBottom - 3, 25, glassBottom - 2, GLASS[0]);
    line(s, 29, glassBottom - 2, right - 8, glassBottom - 4, GLASS[0]);
  }
  if (spec.rails) {
    for (const x of [left + inset + 3, right - inset - 4]) {
      rect(s, x, start + 4, 2, roof - start - 8, IRON[2]);
      rect(s, x, start + 4, 1, roof - start - 9, CHROME[2]);
    }
  }
  if (spec.taxi) taxiSign(s, 20, roof - 12);
  if (!rear) {
    rect(s, left - 2, glassBottom - 7, 6, 3, dark);
    rect(s, right - 3, glassBottom - 7, 6, 3, dark);
    rect(s, left - 2, glassBottom - 7, 4, 1, lit);
    rect(s, right - 1, glassBottom - 7, 4, 1, mid);
  }
}

function truckBed(s, left, right, top, bottom, paint) {
  const [dark, shade, mid, lit, shine] = paint;
  rect(s, left + 1, top, right - left - 1, bottom - top, dark);
  rect(s, left + 5, top + 5, right - left - 11, bottom - top - 7, IRON[2]);
  for (let x = left + 8; x < right - 6; x += 4) {
    rect(s, x, top + 6, 1, bottom - top - 9, IRON[3]);
  }
  rect(s, left + 1, top, 3, bottom - top, lit);
  rect(s, left + 1, top + 2, 1, bottom - top - 4, shine);
  rect(s, right - 3, top, 3, bottom - top, mid);
  rect(s, left + 4, bottom - 10, 4, 6, shade);
  rect(s, right - 7, bottom - 10, 4, 6, shade);
  rect(s, left + 4, bottom - 10, 4, 1, mid);
  rect(s, left + 3, bottom - 2, right - left - 5, 2, shade);
}

function endBody(s, glow, spec, paint, rear) {
  const [half, start, , frontGlass, , backGlass, face] = spec.end;
  const [dark, shade, mid, lit, shine] = paint;
  const left = 28 - half;
  const right = 27 + half;
  const glassBottom = rear ? backGlass : frontGlass;
  const bumper = spec.utility ? 73 : 74;

  for (const x of [left + 1, right - 8]) {
    rect(s, x, face - 3, 8, 80 - face, IRON[1]);
    rect(s, x + 1, bumper, 2, 78 - bumper, IRON[3]);
  }
  polygon(s, [[left + 7, start + 1], [right - 7, start + 1], [right - 4, glassBottom - 6],
    [right, face - 3], [right, bumper], [right - 4, bumper + 3],
    [left + 4, bumper + 3], [left, bumper], [left, face - 3], [left + 4, glassBottom - 6]], shade);
  endCabin(s, spec, paint, rear);
  polygon(s, [[left + 3, glassBottom], [right - 3, glassBottom], [right - 1, face - 1],
    [left + 1, face - 1]], lit);
  if (rear && spec.bed) {
    truckBed(s, left, right, glassBottom + 1, face, paint);
  } else {
    rect(s, left + 5, glassBottom + 1, half * 2 - 13, 1, shine);
    line(s, left + 4, glassBottom + 2, left + 2, face - 3, shine);
    polygon(s, [[right - 6, glassBottom + 1], [right - 3, glassBottom + 1],
      [right - 1, face - 1], [right - 5, face - 1]], mid);
    if (!rear && face - glassBottom > 14) {
      line(s, left + 10, glassBottom + 4, left + 8, face - 5, mid);
      line(s, right - 10, glassBottom + 4, right - 8, face - 5, mid);
      rect(s, 26, face - 4, 4, 1, CHROME[2]);
    }
    if (rear && spec === hatch) {
      rect(s, left + 4, face - 4, half * 2 - 8, 2, shade);
      rect(s, 25, face - 4, 6, 1, CHROME[2]);
    }
    if (rear && spec.chrome) {
      rect(s, left + 4, face - 4, half * 2 - 8, 1, shade);
      rect(s, 25, face - 8, 6, 2, CHROME[2]);
    }
  }

  rect(s, left + 1, face, half * 2 - 2, bumper - face, mid);
  rect(s, left + 1, face, half * 2 - 2, 1, dark);
  const wide = rear ? (spec.utility ? 5 : spec.chrome ? 12 : 10) : (spec.chrome ? 7 : 8);
  const lampY = face + 1 - (spec.bed && rear ? 2 : 0);
  if (rear) {
    const plateX = spec === suv ? left + 8 : 22;
    const plateWidth = spec === suv ? 8 : 12;
    rect(s, plateX, face + 1, plateWidth, 5, dark);
    rect(s, plateX + 1, face + 2, plateWidth - 2, 3, CREAM[3]);
    if (spec.utility) rect(s, 25, face - 3, 6, 2, CHROME[1]);
    if (spec === suv) wheel(s, 29, face - 1, 8, true);
  } else {
    const grilleWidth = half * 2 - wide * 2 - 8;
    const x = 28 - Math.floor(grilleWidth / 2);
    rect(s, x, face + 1, grilleWidth, 5, IRON[1]);
    if (spec.grille === 'slots') {
      for (let i = x + 2; i < x + grilleWidth - 1; i += 3) rect(s, i, face + 2, 1, 3, CHROME[2]);
    } else if (spec.grille === 'mesh') {
      for (let i = x + 2; i < x + grilleWidth - 1; i += 3) {
        rect(s, i, face + 2, 2, 1, CHROME[1]);
        rect(s, i - 1, face + 4, 2, 1, IRON[3]);
      }
    } else {
      rect(s, x + 1, face + 2, grilleWidth - 2, 1, CHROME[1]);
      rect(s, x + 1, face + 4, grilleWidth - 2, 1, CHROME[1]);
      if (spec.grille === 'split') rect(s, 27, face + 1, 2, 5, CHROME[2]);
    }
  }
  lens(s, glow, left + 2, lampY, wide, rear, !rear && spec.chrome);
  lens(s, glow, right - wide - 1, lampY, wide, rear, !rear && spec.chrome);
  if (spec.chrome && !rear) {
    lens(s, glow, left + 9, lampY + 1, 6, false, true);
    lens(s, glow, right - 14, lampY + 1, 6, false, true);
  }
  rect(s, left, bumper - 1, half * 2, 3, CHROME[0]);
  rect(s, left + 2, bumper - 1, half * 2 - 4, 1, spec.chrome ? CHROME[3] : CHROME[2]);
  if (spec.utility) {
    rect(s, left + 3, bumper + 2, 5, 2, IRON[2]);
    rect(s, right - 7, bumper + 2, 5, 2, IRON[2]);
  }
}

function vehicle(w, h, draw, shadow) {
  const glow = image(w, h);
  let body;
  const img = selSprite(w, h, (s) => {
    body = s;
    draw(s, glow);
  }, shadow);
  // Keep the one-pixel contour from selSprite, with ink on the lit edge too.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!opaque(body, x, y) && (opaque(body, x + 1, y) || opaque(body, x, y + 1))) {
        px(img, x, y, INK);
      }
    }
  }
  return { img, glow };
}

function cars(direction, w, h, anchor, draw) {
  const bases = [];
  const glows = [];
  fleet.forEach(([spec, color], i) => {
    const shadow = direction === 'E'
      ? [52, 49, Math.floor((spec.side[1] - spec.side[0]) / 2), 7]
      : [30, 74, spec.end[0] + 1, 8];
    const { img, glow } = vehicle(w, h, (s, mask) => draw(s, mask, spec, CAR_PAINT[color]), shadow);
    const name = 'car' + direction + '/' + i;
    bases.push({ name, img, anchor });
    glows.push({ name: name + '@glow', img: glow, anchor });
  });
  return { bases, glows };
}

const east = cars('E', 100, 58, [50, 54], sideBody);
const south = cars('S', 56, 84, [28, 80], endBody);
const north = cars('N', 56, 84, [28, 80], (s, mask, spec, paint) => endBody(s, mask, spec, paint, true));
const vans = [CREAM, SHOPFRONT_GREEN].map((paint) =>
  vehicle(120, 68, (s, mask) => sideBody(s, mask, van, paint), [63, 58, 54, 8]));
const vanAnchor = [60, 64];

export const art = [
  ...east.bases, ...south.bases, ...north.bases,
  ...vans.map(({ img }, i) => ({ name: 'vanE/' + i, img, anchor: vanAnchor })),
  ...east.glows, ...south.glows, ...north.glows,
  { name: 'vanE@glow', img: vans[0].glow, anchor: vanAnchor },
];

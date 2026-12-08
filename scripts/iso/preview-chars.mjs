import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { image, line, px, rect } from '../pixel.mjs';
import { art as cafeSprites } from './cafe.mjs';
import { art as propSprites, streetDetails } from './props.mjs';
import { decals } from './decals.mjs';
import { ASPHALT, CREAM, PAVER } from '../env/palette.mjs';

// Garment, colour, fit, bottom colour, skin, hairstyle, hair colour, role overlay, persona.
const looks = [
  ['hoodie', 1, 0, 2, 4, 3, 0, '', 'student'],
  ['jacket', 5, 1, 3, 1, 2, 4, '', 'office'],
  ['sweater', 2, 0, 0, 2, 0, 1, '', 'builder'],
  ['shirt', 0, 2, 1, 3, 9, 1, 'apron', 'nurse'],
  ['shirt', 4, 0, 4, 0, 7, 3, 'vestTeal', 'runner'],
  ['shirt', 3, 1, 2, 2, 6, 5, 'vestNavy', ''],
  ['hoodie', 4, 0, 3, 4, 1, 0, '', ''],
  ['jacket', 1, 0, 1, 3, 4, 6, '', ''],
  ['sweater', 0, 0, 0, 1, 5, 2, '', ''],
  ['shirt', 2, 2, 4, 0, 8, 4, '', ''],
];
function compose(sheet, { art, metadata }, look, dir, frame, left, top) {
  const [w, h] = metadata.cell;
  const [garment, color, fit, pants, skin, style, hair, overlay, persona] = look;
  const topLayer = garment + '/' + color;
  const bottom = ['legs/' + pants, 'skirt/' + pants, 'dress/' + color][fit];
  const layers = ['shadow', ...(fit ? [topLayer, bottom] : [bottom, topLayer]), overlay,
    'wear/' + persona, 'head/' + skin, 'hair/' + style + '/' + hair, 'hat/' + persona];
  for (const name of layers) {
    const sprite = metadata.sprites[name];
    if (!sprite) continue;
    const sx = sprite[0] + (metadata.frames * dir + frame) * w;
    composite(sheet, art, [sx, sprite[1], w, h], left, top);
  }
}

export function characterPreview(atlas, scale = 4) {
  const { metadata } = atlas;
  const [w, h] = metadata.cell;
  // Each look occupies four rows, with one row per direction and one column per frame.
  // Show the short cut and bow without the persona accessories that cover them.
  const samples = metadata.image === 'ichars.png' ? [...looks,
    ['shirt', 2, 0, 0, 2, 0, 1, '', ''],
    ['shirt', 0, 2, 1, 3, 9, 1, '', ''],
  ] : looks;
  const rows = samples.flatMap((look) => Array.from({ length: 4 }, (_, dir) =>
    Array.from({ length: metadata.frames }, (_, frame) => [look, dir, frame])));
  const spacing = w + 5;
  const sheet = image(Math.max(...rows.map((row) => row.length)) * spacing + 8, rows.length * h + 8);
  rect(sheet, 0, 0, sheet.w, sheet.h, PAVER[3]);
  for (let y = 0; y < sheet.h; y += 18) {
    line(sheet, 0, y, sheet.w - 1, y, PAVER[2]);
    for (let x = y % 36 ? 14 : 0; x < sheet.w; x += 28) line(sheet, x, y, x, y + 17, PAVER[2]);
  }

  rows.forEach((row, j) => row.forEach(([look, dir, frame], i) => compose(sheet, atlas, look, dir, frame, 4 + i * spacing, 4 + j * h)));

  return scale === 1 ? sheet : enlarge(sheet, scale);
}

function enlarge(sheet, scale) {
  const preview = image(sheet.w * scale, sheet.h * scale);
  for (let y = 0; y < preview.h; y++) for (let x = 0; x < preview.w; x++) {
    const src = (Math.floor(y / scale) * sheet.w + Math.floor(x / scale)) * 4;
    sheet.data.copy(preview.data, (y * preview.w + x) * 4, src, src + 4);
  }
  return preview;
}

// Preserve the standalone preview command.
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  import('./chars.mjs').then(({ writeIcharContactSheet }) => writeIcharContactSheet());
}

function paintIso(sheet, atlas, name, left, top) {
  if (atlas) {
    composite(sheet, atlas.art, atlas.metadata.sprites[name], left, top);
  } else {
    const { img } = (name === 'bld/cafe' ? cafeSprites : propSprites).find((sprite) => sprite.name === name);
    composite(sheet, img, [0, 0, img.w, img.h], left, top);
  }
}

function composite(sheet, art, [sx, sy, w, h], left, top) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const src = ((sy + y) * art.w + sx + x) * 4;
    const alpha = art.data[src + 3] / 255;
    if (!alpha) continue;
    const dst = ((top + y) * sheet.w + left + x) * 4;
    for (let c = 0; c < 3; c++) sheet.data[dst + c] = Math.round(sheet.data[dst + c] * (1 - alpha) + art.data[src + c] * alpha);
  }
}

export function scalePreview(atlas, iso) {
  const sheet = image(303, 310);
  rect(sheet, 0, 0, sheet.w, sheet.h, PAVER[3]);
  for (let y = -160; y < sheet.h; y += 14) {
    line(sheet, 0, y, sheet.w - 1, y + 151, PAVER[2]);
    line(sheet, 0, y + 151, sheet.w - 1, y, PAVER[2]);
  }
  paintIso(sheet, iso, 'bld/cafe', 30, 9);

  const [ox, oy] = atlas.metadata.origin;
  const guests = [
    [0, 0, 0, 57, 228], [1, 2, 5, 89, 249], [2, 1, 1, 121, 264],
    [4, 2, 3, 156, 277], [5, 3, 0, 197, 257], [6, 0, 2, 244, 232],
    [8, 0, 4, 57, 279], [9, 2, 10, 246, 276],
  ];
  paintIso(sheet, iso, 'bench', 38, 250);
  paintIso(sheet, iso, 'benchY', 226, 248);
  for (const [look, dir, frame, x, y] of guests) {
    compose(sheet, atlas, looks[look], dir, frame, x - ox, y - oy);
  }
  return enlarge(sheet, 3);
}

// Three-pixel-wide lettering keeps the captions at the same scale as the art.
const glyphs = {
  a: '25755', b: '65656', c: '31113', d: '65556', e: '71617', f: '71611',
  g: '31553', h: '55755', i: '72227', j: '44453', k: '55355', l: '11117',
  m: '57755', n: '57775', o: '25552', p: '35311', q: '25536', r: '35355',
  s: '31643', t: '72222', u: '55557', v: '55552', w: '55775', x: '55255',
  y: '55222', z: '74217', 0: '25752', 1: '23227', 2: '34417', '/': '44211',
};

function caption(sheet, label, center, top) {
  const left = center - Math.floor((label.length * 4 - 1) / 2);
  for (const [i, letter] of [...label.toLowerCase()].entries()) {
    const rows = glyphs[letter] ?? '';
    for (const [y, bits] of [...rows].entries()) {
      for (let x = 0; x < 3; x++) {
        if (Number(bits) & (1 << x)) px(sheet, left + i * 4 + x, top + y, CREAM[3]);
      }
    }
  }
}

export function detailsPreview(atlas, scale = 3) {
  const props = streetDetails.filter(({ name }) => !name.endsWith('@snow'));
  const entries = [...props, ...decals, { name: 'street character' }];
  const columns = 5, w = 91, h = 71;
  const sheet = image(columns * w, Math.ceil(entries.length / columns) * h);
  rect(sheet, 0, 0, sheet.w, sheet.h, PAVER[0]);
  const draw = (sprite, x, y) => {
    const { img, anchor } = sprite;
    composite(sheet, img, [0, 0, img.w, img.h], x - anchor[0], y - anchor[1]);
  };
  for (const [i, sprite] of entries.entries()) {
    const x = (i % columns) * w, y = Math.floor(i / columns) * h;
    const bikeLane = sprite.name.startsWith('decal/bikeLane');
    rect(sheet, x + 1, y + 1, w - 2, h - 10, bikeLane ? ASPHALT[3] : PAVER[3]);
    if (!bikeLane) {
      for (let row = 7; row < 60; row += 9) {
        line(sheet, x + 1, y + row, x + w - 2, y + row, PAVER[2]);
        for (let dx = row % 2 ? 10 : 22; dx < w - 6; dx += 23) {
          line(sheet, x + dx, y + row - 6, x + dx + 4, y + row, PAVER[2]);
        }
      }
    }
    const foot = y + 48;
    if (i < props.length) {
      draw(sprite, x + 22, foot);
      draw(sprite, x + 66, foot);
      draw(streetDetails.find(({ name }) => name === sprite.name + '@snow'), x + 66, foot);
    } else if (sprite.img) {
      draw(sprite, x + 45, foot);
    } else {
      const [ox, oy] = atlas.metadata.origin;
      compose(sheet, atlas, looks[0], 0, 0, x + 45 - ox, foot - oy);
    }
    caption(sheet, sprite.name, x + 45, y + 63);
  }
  return scale === 1 ? sheet : enlarge(sheet, scale);
}

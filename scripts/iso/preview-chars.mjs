import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { image, line, rect } from '../pixel.mjs';
import { PAVER } from '../env/palette.mjs';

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
export function characterPreview({ art, metadata }) {
  const [w, h] = metadata.cell;
  // Each look occupies four rows, with one row per direction and one column per frame.
  const rows = looks.flatMap((look) => Array.from({ length: 4 }, (_, dir) =>
    Array.from({ length: metadata.frames }, (_, frame) => [look, dir, frame])));
  const spacing = w + 5;
  const sheet = image(Math.max(...rows.map((row) => row.length)) * spacing + 8, rows.length * h + 8);
  rect(sheet, 0, 0, sheet.w, sheet.h, PAVER[3]);
  for (let y = 0; y < sheet.h; y += 18) {
    line(sheet, 0, y, sheet.w - 1, y, PAVER[2]);
    for (let x = y % 36 ? 14 : 0; x < sheet.w; x += 28) line(sheet, x, y, x, y + 17, PAVER[2]);
  }

  function compose(look, dir, frame, left, top) {
    const [garment, color, fit, pants, skin, style, hair, overlay, persona] = look;
    const topLayer = garment + '/' + color;
    const bottom = ['legs/' + pants, 'skirt/' + pants, 'dress/' + color][fit];
    const layers = ['shadow', ...(fit ? [topLayer, bottom] : [bottom, topLayer]), overlay,
      'wear/' + persona, 'head/' + skin, 'hair/' + style + '/' + hair, 'hat/' + persona];
    for (const name of layers) {
      const sprite = metadata.sprites[name];
      if (!sprite) continue;
      const sx = sprite[0] + (metadata.frames * dir + frame) * w;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const src = ((sprite[1] + y) * art.w + sx + x) * 4;
        const alpha = art.data[src + 3] / 255;
        if (!alpha) continue;
        const dst = ((top + y) * sheet.w + left + x) * 4;
        for (let c = 0; c < 3; c++) sheet.data[dst + c] = Math.round(sheet.data[dst + c] * (1 - alpha) + art.data[src + c] * alpha);
      }
    }
  }
  rows.forEach((row, j) => row.forEach(([look, dir, frame], i) => compose(look, dir, frame, 4 + i * spacing, 4 + j * h)));

  const scale = 4;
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

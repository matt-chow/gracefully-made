import { mkdirSync, writeFileSync } from 'node:fs';
import { art as rooms } from '../iso/rooms.mjs';
import { art as upstairs } from '../iso/upstairs.mjs';
import { art as shop } from '../iso/shop.mjs';
import { image, mix, png, rect } from '../pixel.mjs';

const glyphs = {
  a: '25755', b: '65656', c: '31113', d: '65556', e: '71617', f: '71611',
  g: '31553', h: '55755', i: '72227', j: '44453', k: '55355', l: '11117',
  m: '57755', n: '57775', o: '25552', p: '35311', q: '25536', r: '35355',
  s: '31643', t: '72222', u: '55557', v: '55552', w: '55775', x: '55255',
  y: '55222', z: '74217', '/': '44211',
};

function caption(sheet, text, left, top) {
  for (const [i, letter] of [...text.toLowerCase()].entries()) {
    for (const [y, bits] of [...(glyphs[letter] ?? '')].entries()) {
      for (let x = 0; x < 3; x++) {
        if (Number(bits) & (1 << x)) rect(sheet, left+i*8+x*2, top+y*2, 2, 2, '#e3cfac');
      }
    }
  }
}


const width = 1344;
const gutter = 8;
const background = '#38353e';
const cells = [...rooms, ...upstairs, ...shop].map(({ name, img }) => {
  const label = name.replace(/^in\//, '');
  const scale = /^in\/f\//.test(name) ? 2 : 1;
  return { img, label, scale, w: Math.max(img.w*scale+20, label.length*8+18, 128) };
});

const rows = [];
let row = [], occupied = 0;
for (const cell of cells) {
  if (occupied+cell.w > width-24 || cell.label.endsWith('/floor') && row.length) {
    rows.push(row);
    row = [];
    occupied = 0;
  }
  row.push(cell);
  occupied += cell.w+gutter;
}
if (row.length) rows.push(row);

const rowHeight = (entries) => Math.max(...entries.map(({ img, scale }) => img.h*scale))+30;
const sheet = image(width, 52+rows.reduce((sum, entries) => sum+rowHeight(entries)+gutter, 0));
rect(sheet, 0, 0, sheet.w, sheet.h, '#23232a');
caption(sheet, 'rooms / sprite atlas', 16, 16);

let top = 40;
for (const entries of rows) {
  const h = rowHeight(entries);
  let left = 12;
  for (const { img, label, scale, w } of entries) {
    rect(sheet, left, top, w, h, background);
    const x0 = left+Math.floor((w-img.w*scale)/2);
    const y0 = top+7+Math.floor((h-30-img.h*scale)/2);
    for (let y = 0; y < img.h; y++) {
      for (let x = 0; x < img.w; x++) {
        const offset = (y*img.w+x)*4;
        const alpha = img.data[offset+3];
        if (!alpha) continue;
        const rgb = '#'+img.data.toString('hex', offset, offset+3);
        rect(sheet, x0+x*scale, y0+y*scale, scale, scale, alpha === 255 ? rgb : mix(background, rgb, alpha/255));
      }
    }
    caption(sheet, label, left+8, top+h-16);
    left += w+gutter;
  }
  top += h+gutter;
}

const destination = new URL('../../docs/v3/pilot/', import.meta.url);
mkdirSync(destination, { recursive: true });
writeFileSync(new URL('rooms-sprites.png', destination), png(sheet));

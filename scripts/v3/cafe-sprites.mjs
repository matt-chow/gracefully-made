import { mkdirSync, writeFileSync } from 'node:fs';
import { art } from '../iso/interior.mjs';
import { blit, image, png, rect } from '../pixel.mjs';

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

const names = new Map(art.map((entry) => [entry.name, entry.img]));
const shell = [
  [['in/cafe/floor', 680], ['in/cafe/wallW', 280]],
  [['in/cafe/wallN', 480], ['in/cafe/sillE', 300], ['in/cafe/stairs', 170]],
  [['in/cafe/sillS', 400], ['in/cafe/backBar', 216], ['in/cafe/counter', 216], ['in/cafe/washBar', 126]],
  [['in/cafe/nook', 344, 2], ['in/f/boothL', 156, 2], ['in/f/boothR', 156, 2], ['in/f/boothTable', 156, 2], ['in/f/armchair', 132, 2]],
];
const small = [...names.keys()].filter((name) => !shell.flat().some(([large]) => large === name));
const rows = [...shell];
for (let i = 0; i < small.length; i += 6) rows.push(small.slice(i, i+6).map((name) => [name, 156, 2]));

const height = ([name, , scale = 1]) => names.get(name).h * scale;
const width = 988;
const sheet = image(width, 54 + rows.reduce((sum, row) => sum + Math.max(...row.map(height)) + 38, 0));
rect(sheet, 0, 0, sheet.w, sheet.h, '#23232a');
caption(sheet, 'cafe interior / sprite atlas', 16, 16);

let top = 40;
for (const row of rows) {
  const h = Math.max(...row.map(height)) + 30;
  let left = 12;
  for (const [name, w, scale = 1] of row) {
    const source = names.get(name);
    rect(sheet, left, top, w, h, '#38353e');
    const x0 = left + Math.floor((w - source.w*scale) / 2);
    const y0 = top + 7 + Math.floor((h - 30 - source.h*scale) / 2);
    if (scale === 1) {
      blit(sheet, source, x0, y0);
    } else {
      for (let y = 0; y < source.h; y++) for (let x = 0; x < source.w; x++) {
        const offset = (y*source.w+x)*4;
        if (!source.data[offset+3]) continue;
        const rgba = source.data.toString('hex', offset, offset+4);
        rect(sheet, x0+x*scale, y0+y*scale, scale, scale, '#'+rgba);
      }
    }
    caption(sheet, name.replace(/^in\/cafe\//, '').replace(/^in\/f\//, 'f/'), left+8, top+h-16);
    left += w+8;
  }
  top += h+8;
}

const destination = new URL('../../docs/v3/pilot/', import.meta.url);
mkdirSync(destination, { recursive: true });
writeFileSync(new URL('cafe-sprites.png', destination), png(sheet));

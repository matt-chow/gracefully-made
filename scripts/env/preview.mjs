// Renders one env module to docs/contact/<module>.png (3×, checkerboard) and checks its contract:
//   node scripts/env/preview.mjs street
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { blit, contactSheet, image, opaque, png } from '../pixel.mjs';

const mod = process.argv[2];
const { art } = await import(`./${mod}.mjs`);
const names = new Set();
for (const { name, img, anchor } of art) {
  assert(!names.has(name), `duplicate ${name}`);
  names.add(name);
  assert(img?.w > 0 && img.h > 0 && img.w <= 1024, `${name}: bad size`);
  let seen = false;
  for (let y = 0; y < img.h && !seen; y++) for (let x = 0; x < img.w && !seen; x++) seen = opaque(img, x, y);
  assert(seen, `${name}: fully transparent`);
  if (anchor) assert(anchor.every(Number.isInteger), `${name}: anchor must be integers`);
  if (name.endsWith('@glow')) {
    const base = art.find((e) => e.name === name.slice(0, -5) || e.name.startsWith(name.slice(0, -5) + '/'));
    assert(base && base.img.w === img.w && base.img.h === img.h, `${name}: needs a same-size base sprite`);
  }
}
// rows of sprites with 6 px gaps, 512 px wide
let x = 0, y = 0, row = 0;
const spots = art.map(({ img }) => {
  if (x + img.w > 512) { x = 0; y += row + 6; row = 0; }
  const s = [x, y]; x += img.w + 6; row = Math.max(row, img.h); return s;
});
const sheet = image(512, Math.max(1, y + row));
art.forEach(({ img }, i) => blit(sheet, img, ...spots[i]));
mkdirSync(new URL('../../docs/contact/', import.meta.url), { recursive: true });
writeFileSync(new URL(`../../docs/contact/${mod}.png`, import.meta.url), png(contactSheet({ art: sheet }, 3)));
console.log(`${mod}: ${art.length} sprites ok → docs/contact/${mod}.png`);

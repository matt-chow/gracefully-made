import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BUILDINGS, ROADS, STREET_GRID, STREET_PROPS, footOf } from '../../shared/townMap.ts';
import { image, png, rect } from '../pixel.mjs';
import { CONCRETE, PAINT_WHITE, PAINT_YELLOW } from '../env/palette.mjs';
import { blocks } from './backdrop.mjs';
import { ISO } from './index.mjs';
import { edge3, face, isoX, isoY } from './lib.mjs';

const sprites = new Map(ISO.map((entry) => [entry.name, entry]));
const sheet = image(1640, 770);
const origin = [505, -42];
const ground = { img: sheet, P: (x, y, z = 0) => [Math.round(origin[0] + isoX(x, y)), Math.round(origin[1] + isoY(x, y, z))] };
const mode = process.argv[2];
rect(sheet, 0, 0, sheet.w, sheet.h, CONCRETE[3]);

function draw(name, x, y) {
  const sprite = sprites.get(name);
  if (!sprite) return;
  const { img, anchor } = sprite;
  const [screenX, screenY] = ground.P(x, y);
  const left = screenX - anchor[0], top = screenY - anchor[1];
  for (let sy = Math.max(0, -top); sy < Math.min(img.h, sheet.h - top); sy++) {
    for (let sx = Math.max(0, -left); sx < Math.min(img.w, sheet.w - left); sx++) {
      const src = (sy * img.w + sx) * 4;
      const coverage = img.data[src + 3] / 255;
      if (!coverage) continue;
      const dst = ((top + sy) * sheet.w + left + sx) * 4;
      for (let k = 0; k < 3; k++) {
        sheet.data[dst + k] = Math.round(img.data[src + k] * coverage + sheet.data[dst + k] * (1 - coverage));
      }
    }
  }
}

for (let y = -7; y < 64; y++) for (let x = -7; x < 77; x++) {
  const tile = STREET_GRID[y]?.[x];
  const kind = tile === 'B' || tile === undefined ? 's' : tile;
  draw(`tile/${kind}/${((x * 23) ^ (y * 37) ^ (x * y)) & 3}`, x, y);
}

for (const { x, y, w, h } of ROADS) {
  const horizontal = w > h;
  for (let u = 0.5; u < (horizontal ? w : h) - 1; u += 2) {
    const xx = x + (horizontal ? u : w / 2), yy = y + (horizontal ? h / 2 : u);
    if (ROADS.some((r) => r.x !== x && r.y !== y && xx >= r.x - 1 && xx <= r.x + r.w + 1 && yy >= r.y - 1 && yy <= r.y + r.h + 1)) continue;
    edge3(ground, [xx, yy, 0], [xx + (horizontal ? 0.7 : 0), yy + (horizontal ? 0 : 0.7), 0], PAINT_YELLOW[2]);
  }
}
for (const [x, y, alongX] of [[12.5, 4, true], [23, 36, true], [43.5, 36, true], [6, 34.4, false], [49, 30.7, false]]) {
  for (let i = 0; i < 8; i++) {
    const u = 0.2 + i * 0.72;
    const p = (a, b) => alongX ? [x + a, y + b, 0] : [x + b, y + a, 0];
    face(ground, [p(0, u), p(1.45, u), p(1.45, u + 0.39), p(0, u + 0.39)], PAINT_WHITE[2]);
  }
}

const backdrop = [];
let north = -2, west = 11;
for (const [i, b] of blocks.entries()) {
  if (i % 3 !== 2) {
    if ([6, 49].some((road) => north < road + 6 && north + b.w > road)) north = north < 12 ? 12 : 55;
    backdrop.push({ ...b, x: north, y: 1 - b.d });
    north += b.w + 0.2;
  } else {
    if (west < 42 && west + b.d > 36) west = 42;
    backdrop.push({ ...b, x: 2 - b.w, y: west });
    west += b.d + 0.25;
  }
}

const buildings = [...backdrop, ...BUILDINGS.map((b) => ({ ...b, name: `bld/${b.id}` }))];
const drawList = buildings.map((b) => ({ ...b, depth: b.x + b.y + b.w + b.d }));
for (const prop of STREET_PROPS) {
  const [kind, skin] = prop.k.split('/');
  const name = kind === 'tree' ? `tree/${mode === 'snow' ? 'winter' : 'spring'}`
    : kind === 'carX' ? `car/E/${skin}` : kind === 'carY' ? `car/S/${skin}` : kind;
  const [w, d] = kind === 'lanterns' ? [0.1, 2] : kind === 'spout' ? [4, 4] : footOf(prop) ?? [0, 0];
  drawList.push({ ...prop, name, depth: prop.x + prop.y + (w + d) / 2 });
}
drawList.sort((a, b) => a.depth - b.depth);
for (const { name, x, y } of drawList) {
  draw(name, x, y);
  if (mode) draw(`${name}@${mode}`, x, y);
}

const filename = mode ? `gate3-${mode}.png` : 'gate3-sheet.png';
writeFileSync(process.argv[3] ?? fileURLToPath(new URL(`../../docs/iso/${filename}`, import.meta.url)), png(sheet));

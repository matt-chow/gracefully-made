import { canvas, finish, mix } from './lib.mjs';
import { px, seeded } from '../pixel.mjs';
import { ASPHALT, BLOOM, COBBLE, CONCRETE, COOL_LIGHT, GLASS, GRASS, PAVER, SOIL } from '../env/palette.mjs';

function tile(code, variant) {
  const c = canvas(32, 16, 16, 0);
  const random = seeded(807 + variant * 79 + code.charCodeAt(0));
  const asphalt = code === 'r' ? ASPHALT[2] : ASPHALT[3];
  const base = {
    r: asphalt, k: asphalt, s: CONCRETE[3], p: PAVER[3], t: PAVER[2],
    a: COBBLE[3], g: GRASS[2], f: SOIL[1], w: GLASS[2],
  }[code];
  const flecks = Array.from({ length: 10 }, () => [5 + Math.floor(random() * 22), 2 + Math.floor(random() * 12)]);
  const patch = mix(base, code === 'k' ? ASPHALT[4] : ASPHALT[1], 0.35);
  const joint = mix(base, code === 's' ? CONCRETE[1] : PAVER[1], 0.35);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 32; x++) {
    const u = (y + 0.5) / 16 + (x + 0.5 - 16) / 32;
    const v = (y + 0.5) / 16 - (x + 0.5 - 16) / 32;
    if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
    let color = base;
    const interior = Math.min(u, v, 1 - u, 1 - v) > 0.055;
    if (code === 's') {
      if (u < 0.04 || v < 0.04) color = joint;
      else if (u < 0.075 || v < 0.075) color = mix(base, CONCRETE[4], 0.45);
      else if (interior && variant === 2 && x === 11 + Math.floor(y / 2) && y > 6 && y < 11) color = joint;
    }
    if (code === 'p' || code === 't' || code === 'a') {
      const rows = code === 'a' ? 4 : 2;
      const row = Math.floor(v * rows);
      const across = (u * (code === 'a' ? 4 : 2) + (code === 't' ? 0 : (row % 2) / 2)) % 1;
      const along = v * rows - row;
      color = mix(base, code === 'a' ? COBBLE[4] : PAVER[4], 0.09 * ((Math.floor(u * 5) + row * 2 + (interior ? variant : 0)) % 4));
      if (across < 0.10 || along < 0.12) color = code === 'a' ? mix(base, COBBLE[2], 0.6) : joint;
      else if (along < 0.28) color = mix(base, code === 'a' ? COBBLE[4] : PAVER[4], 0.32);
    }
    if (interior) {
      if (code === 'r' || code === 'k') {
        if (Math.abs(u - 0.35 - variant * 0.06) < 0.17 && Math.abs(v - 0.59) < 0.14) color = patch;
        if (flecks.some(([fx, fy]) => Math.abs(x - fx) <= 1 && y === fy)) color = mix(base, ASPHALT[4], 0.4);
      }
      if (code === 'g' || code === 'f') {
        for (const [i, [fx, fy]] of flecks.entries()) {
          if (y === fy && x >= fx - 1 && x <= fx + 2) color = code === 'g' ? GRASS[1] : SOIL[2];
          if (y === fy - 1 && (x === fx || x === fx + 2)) color = GRASS[3];
          if (code === 'f' && i % 3 === 0 && y === fy - 2 && x === fx + 2) color = BLOOM[i % 2 ? 'pink' : 'yellow'][1];
        }
      }
      if (code === 'w') {
        const offset = variant * 2;
        if ((y === 6 && x >= 8 + offset && x <= 15 + offset) || (y === 10 && x >= 15 - offset && x <= 22 - offset)) {
          color = mix(base, COOL_LIGHT[2], 0.55);
        }
        if (y === 7 && x >= 11 + offset && x <= 16 + offset) color = GLASS[1];
      }
    }
    px(c.img, x, y, color);
  }
  return finish(`tile/${code}/${variant}`, c, false, false);
}

export const art = [...'rsptagfkw'].flatMap((code) => Array.from({ length: 4 }, (_, i) => tile(code, i)));


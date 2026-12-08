import { ellipse, line, polygon, px, seeded } from '../pixel.mjs';
import { box, edge3, face } from './lib.mjs';
import { BARK, BLOOM, BRICK, BRASS, CERAMIC, FOLIAGE, IRON, SOIL } from '../env/palette.mjs';
import { states } from './states.mjs';

const autumn = [BARK[0], BRICK[1], BRICK[2], BRICK[3], BRASS[2], BRASS[3]];
const limbs = [
  [0, -18, -6, -36, 4], [-6, -36, -15, -49, 3], [-15, -49, -20, -60, 1],
  [-15, -49, -24, -53, 1], [-6, -36, -5, -55, 2], [-5, -55, -10, -65, 1],
  [-5, -55, -2, -70, 1], [0, -26, 8, -40, 4], [8, -40, 16, -49, 2],
  [16, -49, 22, -58, 1], [16, -49, 24, -49, 1], [8, -40, 7, -55, 2],
  [7, -55, 13, -66, 1], [7, -55, 4, -64, 1], [1, -13, 11, -29, 2],
  [11, -29, 22, -37, 1], [11, -29, 14, -41, 1], [-4, -28, -18, -37, 2],
  [-18, -37, -24, -44, 1],
];

function tree(c, season, { snow }) {
  const { img, ox, oy } = c;
  box(c, -0.35, -0.35, 0.35, 0.35, 0, 1, IRON);
  face(c, [[-0.14, -0.14, 1], [0.14, -0.14, 1], [0.14, 0.14, 1], [-0.14, 0.14, 1]], SOIL[0]);
  for (const t of [-0.25, -0.10, 0.10, 0.25]) {
    for (const side of [-1, 1]) edge3(c, [t, side * 0.17, 1], [t, side * 0.31, 1], snow ? CERAMIC[2] : IRON[2]);
  }
  polygon(img, [[-6, 0], [-3, -5], [-2, -23], [-5, -39], [0, -42], [4, -22], [3, -6], [6, 0]]
    .map(([x, y]) => [ox + x, oy + y]), BARK[2]);
  line(img, ox + 1, oy - 1, ox + 1, oy - 32, BARK[1]);
  line(img, ox - 2, oy - 6, ox - 1, oy - 21, BARK[3]);
  for (const [x, y, tx, ty, width] of limbs) {
    const a = [ox + x, oy + y], b = [ox + tx, oy + ty];
    for (let i = 0; i < width; i++) line(img, a[0] + i, a[1], b[0], b[1], BARK[i === 0 ? 2 : 1]);
    if (snow && width > 1) line(img, a[0] + Math.round((tx - x) * 0.35), a[1] + Math.round((ty - y) * 0.35),
      b[0], b[1] - 1, CERAMIC[2]);
  }
  if (season === 'winter') return;

  const random = seeded(412);
  const leaves = season === 'autumn' ? autumn : FOLIAGE;
  for (const [x, y, rx, ry, value] of [
    [3, -43, 19, 11, 2], [15, -48, 12, 11, 2], [-13, -46, 12, 10, 3],
    [7, -60, 14, 11, 3], [-8, -59, 13, 11, 4], [-16, -51, 10, 8, 4], [1, -48, 13, 10, 3],
  ]) {
    ellipse(img, ox + x, oy + y, rx, ry, leaves[value - 1]);
    for (let i = 0; i < 12; i++) {
      const dx = Math.round((random() - 0.56) * rx * 1.5);
      const dy = Math.round((random() - 0.62) * ry * 1.5);
      if ((dx / rx) ** 2 + (dy / ry) ** 2 > 0.56) continue;
      ellipse(img, ox + x + dx, oy + y + dy, 3 + i % 2, 2 + i % 2, leaves[value + (dy < -3 ? 1 : 0)]);
      if (i % 4 === 0 && dy < 0) {
        const color = season === 'spring' ? BLOOM.pink[1] : leaves[Math.min(5, value + 1)];
        ellipse(img, ox + x + dx - 1, oy + y + dy - 1, 2, 1, color);
        px(img, ox + x + dx - 1, oy + y + dy - 2, season === 'spring' ? BLOOM.pink[2] : color);
      }
    }
  }
  if (season === 'spring') {
    for (const [x, y] of [[-16, -57], [-12, -51], [-7, -63], [-2, -56], [5, -62], [9, -53], [14, -58]]) {
      ellipse(img, ox + x, oy + y, 2, 2, BLOOM.pink[1]);
      line(img, ox + x - 1, oy + y - 1, ox + x + 1, oy + y - 1, BLOOM.pink[2]);
      px(img, ox + x, oy + y, BLOOM.yellow[2]);
    }
  }
}

export const art = ['spring', 'summer', 'autumn', 'winter'].flatMap((season) =>
  states(`tree/${season}`, (c, options) => tree(c, season, options),
    season === 'winter' ? { '@snow': { snow: true } } : {}, [15, 7]));

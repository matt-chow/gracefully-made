import { box, face, edge3 } from './lib.mjs';
import { ellipse, line } from '../pixel.mjs';
import { BRASS, CAR_PAINT, CHROME, GLASS, IRON, POST_RED, WARM_LIGHT } from '../env/palette.mjs';
import { states } from './states.mjs';

function vehicle(c, heading, skin) {
  const alongX = heading === 'E' || heading === 'W';
  const front = heading === 'E' || heading === 'S' ? 1 : -1;
  const paint = CAR_PAINT[skin];
  const P = (u, v, z) => alongX ? [u * front, v, z] : [v, u * front, z];
  function block(u0, v0, u1, v1, z0, z1, ramp, top) {
    const [x0, y0] = P(u0, v0, z0);
    const [x1, y1] = P(u1, v1, z0);
    box(c, Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1), z0, z1, ramp, top);
  }
  const van = skin === 4 || skin === 7;
  const hatch = skin === 1 || skin === 3 || skin === 5;
  const rearCab = van ? -1.07 : hatch ? -0.95 : -0.73;
  const roofHeight = van ? 23 : 20;
  for (const u of [-0.84, 0.83]) {
    const [x, y] = c.P(...P(u, 0.60, 3));
    ellipse(c.img, x, y, 4, 4, IRON[1]);
    ellipse(c.img, x, y, 2, 2, CHROME[2]);
  }
  block(-1.27, -0.63, 1.27, 0.63, 5, 12, paint, paint[3]);
  block(-1.26, -0.64, 1.26, 0.64, 4, 6, paint, paint[2]);
  block(rearCab, -0.53, 0.53, 0.53, 12, roofHeight, paint, paint[4]);
  const side = (u0, u1, z0, z1, color) => face(c, [
    P(u0, 0.53, z0), P(u1, 0.53, z0), P(u1, 0.53, z1), P(u0, 0.53, z1),
  ], color);
  side(rearCab + 0.10, -0.22, 13, roofHeight - 2, van ? paint[2] : GLASS[2]);
  side(-0.13, 0.43, 13, roofHeight - 2, alongX ? GLASS[3] : GLASS[2]);
  side(0.08, 0.24, roofHeight - 4, roofHeight - 3, GLASS[4]);
  function end(u, v0, v1, z0, z1, color) {
    face(c, [P(u, v0, z0), P(u, v1, z0), P(u, v1, z1), P(u, v0, z1)], color);
  }
  const visibleFront = front === 1;
  end(visibleFront ? 0.53 : rearCab, -0.44, 0.44, 13, roofHeight - 1, alongX ? GLASS[2] : GLASS[3]);
  end(visibleFront ? 0.53 : rearCab, -0.41, 0.39, roofHeight - 4, roofHeight - 3, GLASS[4]);
  const nose = visibleFront ? 1.27 : -1.27;
  end(nose, -0.58, 0.58, 5, 7, CHROME[2]);
  end(nose, -0.26, 0.26, 8, 11, visibleFront ? IRON[2] : paint[1]);
  for (const [a, b] of [[-0.56, -0.32], [0.32, 0.56]]) {
    end(nose, a, b, 8, 11, visibleFront ? WARM_LIGHT[3] : POST_RED[3]);
  }
  edge3(c, P(-1.15, 0.63, 10), P(1.13, 0.63, 10), paint[3]);
  const [x, y] = c.P(...P(0.08, 0.63, 9));
  line(c.img, x - 1, y, x + 1, y, CHROME[2]);
  if (skin === 8) block(-0.26, -0.20, 0.14, 0.20, roofHeight, roofHeight + 4, BRASS);
}

export const art = [...'EWSN'].flatMap((heading) => CAR_PAINT.flatMap((_, skin) =>
  states(`car/${heading}/${skin}`, (c) => vehicle(c, heading, skin), {}, [25, 10])));

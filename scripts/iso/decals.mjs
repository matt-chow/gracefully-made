import { canvas, dot, edge3, face, finish } from './lib.mjs';
import { px } from '../pixel.mjs';
import { BLOOM, COBBLE, FOLIAGE, GRANITE, IRON, PAINT_WHITE, POST_RED, WARM_LIGHT } from '../env/palette.mjs';

function disc(c, point, radius, color) {
  const ring = Array.from({ length: 16 }, (_, i) => {
    const angle = i * Math.PI / 8;
    return point(radius * Math.cos(angle), radius * Math.sin(angle));
  });
  face(c, ring, color);
  return ring;
}

function manhole(c) {
  const point = (x, y) => [x, y, 0];
  disc(c, point, 0.35, IRON[1]);
  disc(c, point, 0.27, GRANITE[1]);
  for (const offset of [-0.14, 0, 0.14]) {
    const end = Math.sqrt(0.23 ** 2 - offset ** 2);
    edge3(c, point(-end, offset), point(end, offset), IRON[2]);
    edge3(c, point(offset, -end), point(offset, end), IRON[2]);
  }
  dot(c, [-0.21, 0.08, 0], GRANITE[2]);
}

function drain(c, turned) {
  const point = (u, v) => turned ? [v, u, 0] : [u, v, 0];
  face(c, [point(-0.3, -0.125), point(0.3, -0.125), point(0.3, 0.125), point(-0.3, 0.125)], IRON[1]);
  edge3(c, point(-0.27, 0.11), point(0.27, 0.11), GRANITE[2]);
  for (const u of [-0.22, -0.11, 0, 0.11, 0.22]) edge3(c, point(u, -0.08), point(u, 0.06), GRANITE[1]);
}

function treeGrate(c) {
  const corners = (r) => [[-r, -r, 0], [r, -r, 0], [r, r, 0], [-r, r, 0]];
  face(c, corners(0.5), IRON[1]);
  face(c, corners(0.43), GRANITE[1]);
  face(c, corners(0.36), IRON[2]);
  for (const [x, y] of corners(0.42)) {
    edge3(c, [0, 0, 0], [x, y, 0], GRANITE[2]);
    edge3(c, [0, 0, 0], [x, 0, 0], GRANITE[1]);
    edge3(c, [0, 0, 0], [0, y, 0], GRANITE[1]);
  }
  disc(c, (x, y) => [x, y, 0], 0.25, GRANITE[1]);
  disc(c, (x, y) => [x, y, 0], 0.16, IRON[0]);
}

function leaves(c, petals) {
  const scatter = [[-0.45, -0.11], [-0.27, 0.26], [-0.22, -0.34], [0.04, -0.43], [0.11, 0.13],
    [0.32, -0.23], [0.39, 0.24], [0.24, 0.01], [-0.21, 0.03], [0.04, 0.46]];
  const colors = petals ? [BLOOM.pink[2], BLOOM.white[2]] : [WARM_LIGHT[1], POST_RED[2], BLOOM.yellow[1]];
  for (const [i, point] of (petals ? scatter.slice(0, 6) : scatter).entries()) {
    const [x, y] = c.P(...point);
    px(c.img, x, y, colors[i % colors.length]);
    if (!petals && i % 2 === 0) px(c.img, x + 1, y, i % 3 === 2 ? BLOOM.yellow[2] : WARM_LIGHT[2]);
  }
}

function bikeLane(c, turned) {
  const point = (u, v) => turned ? [v, u, 0] : [u, v, 0];
  const stroke = (a, b, color = PAINT_WHITE[2]) => edge3(c, point(...a), point(...b), color);
  for (const u of [-0.38, 0.38]) {
    const ring = Array.from({ length: 12 }, (_, i) => {
      const angle = i * Math.PI / 6;
      return [u + 0.20 * Math.cos(angle), 0.20 * Math.sin(angle)];
    });
    ring.forEach((a, i) => stroke(a, ring[(i + 1) % ring.length], PAINT_WHITE[i === 2 || i === 8 ? 0 : 1]));
  }
  const rear = [-0.38, 0], front = [0.38, 0], crank = [0, 0], seat = [-0.16, -0.25], head = [0.26, -0.26];
  for (const [a, b] of [[rear, seat], [rear, crank], [crank, seat], [seat, head], [crank, head], [head, front]]) stroke(a, b);
  stroke([-0.25, -0.28], [-0.10, -0.28], PAINT_WHITE[1]);
  stroke(head, [0.21, -0.38]);
  stroke([0.21, -0.38], [0.34, -0.38], PAINT_WHITE[1]);
}

function crack(c) {
  const path = [[-0.40, -0.28, 0], [-0.21, -0.09, 0], [-0.25, 0.06, 0], [0.06, 0.11, 0], [0.19, 0.30, 0], [0.42, 0.35, 0]];
  for (let i = 1; i < path.length; i++) edge3(c, path[i - 1], path[i], COBBLE[i % 2 ? 1 : 2]);
  edge3(c, path[3], [0.28, -0.02, 0], COBBLE[2]);
  for (const tip of [[-0.35, -0.02, 0], [-0.32, 0.19, 0], [-0.09, 0.11, 0]]) {
    edge3(c, path[2], tip, FOLIAGE[3]);
  }
  dot(c, path[2], FOLIAGE[1]);
}

export const decals = Object.entries({
  manhole, drain: (c) => drain(c, false), drainY: (c) => drain(c, true), treeGrate,
  leaves: (c) => leaves(c, false), leavesGreen: (c) => leaves(c, true),
  bikeLane: (c) => bikeLane(c, false), bikeLaneY: (c) => bikeLane(c, true), crack,
}).map(([name, paint]) => {
  const c = canvas(64, 32, 32, 16);
  paint(c);
  return finish('decal/' + name, c, false);
});

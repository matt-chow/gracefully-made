import { CERAMIC, GLASS, IRON, LIMESTONE, SLATE } from '../env/palette.mjs';
import { dormer, elevation, glazing, roofCourses } from './architecture.mjs';
import { box, edge3, face, mix } from './lib.mjs';

export function roof(c, b, { lit, snow }, { tile = SLATE, trim = LIMESTONE, wall = trim, rise, dormers = false } = {}) {
  const { w, d, h } = b;
  const e = 0.18;
  const peak = h + (rise ?? Math.min(w, d) * 5.2);
  const x0 = -e, y0 = -e, x1 = w + e, y1 = d + e;
  const xm = w / 2, ym = d / 2;
  box(c, x0, y0, x1, y1, h - 3, h, trim);
  const back = snow ? CERAMIC[2] : mix(tile[2], tile[3], 0.35);
  const slope = (side, low, high, bottom, top, a, b, a1, b1) => {
    const litSide = side === 's';
    const interpolate = (x, y, t) => x + (y - x) * t;
    const p = (u, t) => {
      const at = interpolate(low, high, t), z = interpolate(bottom, top, t);
      return litSide ? [u, at, z] : [at, u, z];
    };
    const left = (t) => interpolate(a, a1, t), right = (t) => interpolate(b, b1, t);
    face(c, [p(a, 0), p(b, 0), p(b1, 1), p(a1, 1)], snow ? CERAMIC[litSide ? 3 : 2] : tile[litSide ? 3 : 2]);
    roofCourses(c, p, left, right, Math.max(3, Math.round((top - bottom) / 4)), tile, litSide, snow);
    edge3(c, p(a, 0), p(b, 0), snow ? CERAMIC[1] : tile[litSide ? 2 : 1]);
    edge3(c, p(a1, 1), p(b1, 1), snow ? CERAMIC[3] : tile[litSide ? 4 : 3]);
  };

  if (b.roof === 'gable-x' || b.roof === 'gable-y') {
    const alongX = b.roof === 'gable-x';
    const side = alongX ? 'e' : 's';
    const at = alongX ? w : d;
    const span = alongX ? d : w;
    const point = (u, z) => alongX ? [at, u, z] : [u, at, z];
    face(c, alongX
      ? [[x0, y0, h], [x1, y0, h], [x1, ym, peak], [x0, ym, peak]]
      : [[x0, y0, h], [xm, y0, peak], [xm, y1, peak], [x0, y1, h]], back);
    face(c, [point(0, h), point(span / 2, peak - 1), point(span, h)], wall[alongX ? 2 : 3]);
    glazing(c, side, at, span / 2 - 0.38, 0.76, h + 5, 13, { lit, frame: trim });
    if (alongX) {
      slope('s', y1, ym, h, peak, x0, x1, x0, x1);
      edge3(c, [x1, y0, h], [x1, ym, peak], snow ? CERAMIC[2] : tile[2]);
      edge3(c, [x1, ym, peak], [x1, y1, h], snow ? CERAMIC[2] : tile[1]);
    } else {
      slope('e', x1, xm, h, peak, y0, y1, y0, y1);
      edge3(c, [x0, y1, h], [xm, y1, peak], snow ? CERAMIC[3] : tile[3]);
      edge3(c, [xm, y1, peak], [x1, y1, h], snow ? CERAMIC[2] : tile[2]);
    }
    return;
  }

  if (b.roof === 'hip' || b.roof === 'mansard') {
    const inset = b.roof === 'hip' ? Math.min(w, d) / 2 : 0.82;
    const xa = inset, xb = w - inset, ya = inset, yb = d - inset;
    face(c, [[x0, y0, h], [x1, y0, h], [xb, ya, peak], [xa, ya, peak]], back);
    face(c, [[x0, y0, h], [xa, ya, peak], [xa, yb, peak], [x0, y1, h]], back);
    if (b.roof === 'mansard') {
      box(c, xa, ya, xb, yb, peak - 2, peak, tile, snow ? CERAMIC[3] : tile[4]);
    }
    slope('s', y1, yb, h, peak, x0, x1, xa, xb);
    slope('e', x1, xb, h, peak, y0, y1, ya, yb);
    edge3(c, [xb, yb, peak], [x1, y1, h], snow ? CERAMIC[2] : tile[2]);
    if (dormers) {
      const count = Math.max(2, Math.floor(w / 2.6));
      for (let i = 1; i <= count; i++) {
        const u = w * i / (count + 1) - 0.43;
        dormer(c, 's', d - 0.15, u, h + 5, 0.86, { lit: lit && i % 3 !== 0, snow });
      }
    }
    return;
  }

  if (b.roof === 'sawtooth') {
    const pitch = d / 4;
    const crest = h + 23;
    for (let n = 0; n < 4; n++) {
      const north = n * pitch, ridge = north + 1.36, south = north + pitch;
      const sill = crest - 6;
      const glass = lit ? GLASS[4] : GLASS[3];
      // The raised north-light tilts back slightly, exposing its upper glazing in 2:1.
      face(c, [[x0, north, sill], [x1, north, sill], [x1, ridge, crest], [x0, ridge, crest]], glass);
      for (let x = x0 + 0.23; x < w; x += 0.67) {
        edge3(c, [x, north, sill], [x, ridge, crest], IRON[3]);
      }
      edge3(c, [x0, north, sill], [x1, north, sill], IRON[3]);
      slope('s', south, ridge, h, crest, x0, x1, x0, x1);
      face(c, [[w, north, h], [w, north, sill], [w, ridge, crest], [w, south, h]], wall[2]);
      face(c, [[w + 0.015, north + 0.16, h + 3], [w + 0.015, north + 0.16, sill - 2],
        [w + 0.015, ridge, crest - 4], [w + 0.015, ridge + 1.78, h + 3]], lit ? GLASS[3] : GLASS[2]);
      const { edge } = elevation(c, 'e', w + 0.025);
      for (const [u, height] of [[north + 0.62, 16], [ridge, 18], [ridge + 0.46, 14], [ridge + 0.9, 10], [ridge + 1.33, 6]]) {
        edge(u, h + 3, u, h + height, IRON[2]);
      }
      edge3(c, [x0, ridge, crest], [x1, ridge, crest], snow ? CERAMIC[3] : tile[4]);
    }
    return;
  }

  const deck = snow ? CERAMIC[2] : mix(tile[3], tile[4], 0.34);
  box(c, 0, 0, w, d, h, h + 2, trim, deck);
  for (let x = 1; x < w; x++) edge3(c, [x, 0.2, h + 2], [x, d - 0.2, h + 2], snow ? CERAMIC[1] : tile[2]);
  for (const [a, b, x, y] of [[0, 0, w, 0.16], [0, 0.16, 0.16, d], [0.16, d - 0.16, w, d], [w - 0.16, 0.16, w, d - 0.16]]) {
    box(c, a, b, x, y, h + 2, h + 7, trim, snow ? CERAMIC[3] : trim[4]);
  }
}

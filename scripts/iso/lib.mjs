// Iso projection helpers for the v2.1 outdoor art (packed into public/assets/iso.png|json).
// Same projection as src/town/iso.ts: one logical tile is a 32×16 diamond; +x runs to the lower right, +y to the lower
// left, z (px) straight up. Light comes from the upper left: south (+y) faces lit, east (+x) faces in cool shade, tops brightest.
import { image, polygon, line, px, mix, selout, opaque, NAVY } from '../pixel.mjs';

export const HW = 16, HH = 8;
export const isoX = (x, y) => (x - y) * HW;
export const isoY = (x, y, z = 0) => (x + y) * HH - z;

/** A drawing surface whose origin (0,0,0 in logical space) sits at pixel (ox, oy). `P` projects to pixels; `zs` stretches heights. */
export function canvas(w, h, ox, oy, zs = 1) {
  const img = image(w, h);
  const P = (x, y, z = 0) => [Math.round(ox + isoX(x, y)), Math.round(oy + isoY(x, y, z * zs))];
  return { img, ox, oy, P };
}

/** Fills a 3D polygon (logical x, y and z px) flat in `color`. */
export const face = (c, pts, color) => polygon(c.img, pts.map((p) => c.P(...p)), color);
/** A 3D line. */
export const edge3 = (c, a, b, color) => line(c.img, ...c.P(...a), ...c.P(...b), color);
export const dot = (c, p, color) => px(c.img, ...c.P(...p), color);

/** An axis-aligned box showing its south, east and top faces. `ramp` is dark→light; picks shade per face. */
export function box(c, x0, y0, x1, y1, z0, z1, ramp, top) {
  const r = ramp, n = r.length;
  face(c, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], r[Math.max(0, n - 2)]); // south: lit
  face(c, [[x1, y1, z0], [x1, y0, z0], [x1, y0, z1], [x1, y1, z1]], r[Math.max(0, n - 4)] ?? r[0]); // east: shade
  face(c, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], top ?? r[n - 1]); // top
}
/** A quad lying on a south (`s`, at y) or east (`e`, at x) wall plane: u along the wall, z up. */
export function onWall(c, f, at, u0, u1, z0, z1, color) {
  const Q = (u, z) => (f === 's' ? [u, at, z] : [at, u, z]);
  face(c, [Q(u0, z0), Q(u1, z0), Q(u1, z1), Q(u0, z1)], color);
}

/** Crops to the drawn pixels, adds the selective outline and returns an atlas entry anchored at the logical origin. */
export function finish(name, c, outline = true, crop = true) {
  const { img } = c;
  if (!crop && !outline) return { name, img, anchor: [c.ox, c.oy] };
  let x0 = img.w, y0 = img.h, x1 = -1, y1 = -1;
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) if (opaque(img, x, y)) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (x1 < 0) throw new Error('empty iso sprite: ' + name);
  const pad = outline ? 1 : 0, w = x1 - x0 + 1 + 2 * pad, h = y1 - y0 + 1 + 2 * pad;
  const src = image(w, h);
  for (let y = y0; y <= y1; y++) img.data.copy(src.data, ((y - y0 + pad) * w + pad) * 4, (y * img.w + x0) * 4, (y * img.w + x1 + 1) * 4);
  let out = src;
  if (outline) { out = image(w, h); selout(out, src); }
  return { name, img: out, anchor: [c.ox - x0 + pad, c.oy - y0 + pad] };
}

/** Keeps only pixels of `over` that differ from `base` (same size and anchor): an overlay layer such as lit windows. */
export function diff(name, base, over) {
  if (base.img.w !== over.img.w || base.img.h !== over.img.h) throw new Error('overlay size mismatch: ' + name);
  const out = image(over.img.w, over.img.h);
  for (let i = 0; i < out.data.length; i += 4) {
    if (over.img.data.readUInt32BE(i) !== base.img.data.readUInt32BE(i)) over.img.data.copy(out.data, i, i, i + 4);
  }
  return { name, img: out, anchor: over.anchor };
}

export { mix, NAVY };

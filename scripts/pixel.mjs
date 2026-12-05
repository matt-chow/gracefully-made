// Pixel primitives shared by the asset generator and the environment art modules (scripts/env/*.mjs).
import { deflateSync } from 'node:zlib';

export const NAVY = '#141322';
export const GLINT = '#fff8e6';
export const SHADOW = '#14132250';

export const image = (w, h) => ({ w, h, data: Buffer.alloc(w * h * 4) });
const colors = new Map();

export function px(img, x, y, color) {
  if (x < 0 || x >= img.w || y < 0 || y >= img.h) return;
  if (!colors.has(color)) {
    const rgba = color.length === 7 ? color.slice(1) + 'ff' : color.slice(1);
    colors.set(color, Buffer.from(rgba, 'hex'));
  }
  colors.get(color).copy(img.data, (y * img.w + x) * 4);
}

export function rect(img, x, y, w, h, color) {
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) px(img, i, j, color);
  }
}

export function ellipse(img, cx, cy, rx, ry, color) {
  for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
    for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) px(img, x, y, color);
    }
  }
}

export function polygon(img, points, color) {
  for (let y = 0; y < img.h; y++) {
    const edges = [];
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      if ((y1 <= y && y < y2) || (y2 <= y && y < y1)) {
        edges.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1));
      }
    }
    edges.sort((a, b) => a - b);
    for (let i = 0; i < edges.length; i += 2) {
      for (let x = Math.ceil(edges[i]); x <= Math.floor(edges[i + 1]); x++) px(img, x, y, color);
    }
  }
}

export function line(img, x, y, endX, endY, color) {
  const steps = Math.max(Math.abs(endX - x), Math.abs(endY - y), 1);
  for (let i = 0; i <= steps; i++) {
    px(img, Math.round(x + (endX - x) * i / steps), Math.round(y + (endY - y) * i / steps), color);
  }
}

export function opaque(img, x, y) {
  return x >= 0 && x < img.w && y >= 0 && y < img.h && img.data[(y * img.w + x) * 4 + 3] !== 0;
}

export function blit(dst, src, left = 0, top = 0) {
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      if (!opaque(src, x, y)) continue;
      const i = (y * src.w + x) * 4;
      src.data.copy(dst.data, ((top + y) * dst.w + left + x) * 4, i, i + 4);
    }
  }
}

export function outlined(dst, src, width = 2) {
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      if (!opaque(src, x, y)) continue;
      for (let dy = -width; dy <= width; dy++) {
        for (let dx = -width; dx <= width; dx++) {
          if (dx * dx + dy * dy <= width * width + (width - 1)) px(dst, x + dx, y + dy, NAVY);
        }
      }
    }
  }
  blit(dst, src);
}

export function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let n = Math.imul(seed ^ (seed >>> 15), seed | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 0x100000000;
  };
}

export function dither(img, x, y, w, h, color) {
  for (let j = y; j < y + h; j++) {
    for (let i = x + ((x + j) & 1); i < x + w; i += 2) px(img, i, j, color);
  }
}

const crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
  let crc = i;
  for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  return crc;
});
export const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function chunk(type, data = Buffer.alloc(0)) {
  const bytes = Buffer.alloc(data.length + 12);
  bytes.writeUInt32BE(data.length);
  bytes.write(type, 4, 4, 'ascii');
  data.copy(bytes, 8);
  let crc = 0xffffffff;
  for (const byte of bytes.subarray(4, -4)) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
  bytes.writeUInt32BE((crc ^ 0xffffffff) >>> 0, bytes.length - 4);
  return bytes;
}

export function png(s) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(s.w, 0);
  header.writeUInt32BE(s.h, 4);
  header[8] = 8;
  header[9] = 6;
  const stride = s.w * 4;
  // The leading byte of every row stays zero for PNG filter 0.
  const rows = Buffer.alloc(s.h * (stride + 1));
  for (let y = 0; y < s.h; y++) {
    s.data.copy(rows, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([signature, chunk('IHDR', header), chunk('IDAT', deflateSync(rows)), chunk('IEND')]);
}


export function mix(a, b, weight) {
  const from = Buffer.from(a.slice(1), 'hex');
  const to = Buffer.from(b.slice(1), 'hex');
  return '#' + Buffer.from(Array.from(from, (value, i) =>
    Math.round(value + (to[i] - value) * weight))).toString('hex');
}

export function ramp(base) {
  return [mix(base, '#362137', 0.33), base, mix(base, '#fff0c9', 0.26)];
}

export function sprite(w, h, draw, shadow, outlineWidth) {
  const result = image(w, h);
  const art = image(w, h);
  if (shadow) ellipse(result, ...shadow, SHADOW);
  draw(art);
  outlined(result, art, outlineWidth);
  return result;
}

/** Hex colour of an opaque pixel (alpha dropped). */
export function at(img, x, y) {
  const i = (y * img.w + x) * 4;
  return '#' + img.data.subarray(i, i + 3).toString('hex');
}

/** Selective 1 px outline (see docs/ART_BIBLE.md): ink on the shadow side (below/right of the art), the darkened
 *  neighbouring colour on the lit side (above/left). Then the art itself on top. */
export function selout(dst, src) {
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      if (opaque(src, x, y)) continue;
      // art above or to the left of this empty pixel → we're on its shadow side
      const shade = opaque(src, x, y - 1) || opaque(src, x - 1, y);
      const lit = [[x, y + 1], [x + 1, y]].find(([i, j]) => opaque(src, i, j));
      if (shade) px(dst, x, y, NAVY);
      else if (lit) px(dst, x, y, mix(at(src, ...lit), NAVY, 0.55));
    }
  }
  blit(dst, src);
}

/** Draws `draw(art)` on a clean w×h canvas and returns it sel-outlined, with an optional ground shadow ellipse under it. */
export function selSprite(w, h, draw, shadow) {
  const result = image(w, h);
  const art = image(w, h);
  if (shadow) ellipse(result, ...shadow, SHADOW);
  draw(art);
  selout(result, art);
  return result;
}

/** 2× review sheet over a checkerboard so transparency and outlines read. */
export function contactSheet({ art }, k = 2) {
  const sheet = image(art.w * k, art.h * k);
  for (let y = 0; y < sheet.h; y++) for (let x = 0; x < sheet.w; x++) {
    const i = (Math.floor(y / k) * art.w + Math.floor(x / k)) * 4;
    const a = art.data[i + 3] / 255, bg = ((x >> 4) + (y >> 4)) & 1 ? 0x6a : 0x5a;
    const o = (y * sheet.w + x) * 4;
    for (let c = 0; c < 3; c++) sheet.data[o + c] = Math.round(art.data[i + c] * a + bg * (1 - a));
    sheet.data[o + 3] = 255;
  }
  return sheet;
}

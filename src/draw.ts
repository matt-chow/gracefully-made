// Canvas primitives in world pixels (1 tile = T px). Everything gets a bold ink outline.
import type { Dir, Look } from '../shared/state.ts';

export const T = 32;
export const INK = '#1f1720';

export type Ctx = CanvasRenderingContext2D;

export function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasPattern, stroke = true) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  if (stroke) c.stroke();
}

/** Oblique 2.5D box: footprint (x, y, w, d) on the ground, extruded `h` px upward. Top face drawn above the front face. */
export function box(c: Ctx, x: number, y: number, w: number, d: number, h: number, top: string | CanvasPattern, front: string | CanvasPattern) {
  c.beginPath();
  c.rect(x, y + d - h, w, h);
  c.fillStyle = front;
  c.fill();
  c.stroke();
  c.beginPath();
  c.rect(x, y - h, w, d);
  c.fillStyle = top;
  c.fill();
  c.stroke();
}

const patterns = new Map<string, CanvasPattern>();
/** Cached repeating texture; `paint` draws one tile of size w×h. */
export function pattern(c: Ctx, key: string, w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) {
  let p = patterns.get(key);
  if (!p) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    paint(cv.getContext('2d')!);
    p = c.createPattern(cv, 'repeat')!;
    patterns.set(key, p);
  }
  return p;
}

export function brick(c: Ctx, base: string, mortar: string) {
  return pattern(c, `brick${base}`, 32, 16, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 32, 16);
    g.fillStyle = 'rgba(0,0,0,.08)';
    g.fillRect(2, 2, 12, 5);
    g.fillRect(18, 10, 12, 5);
    g.fillStyle = mortar;
    g.fillRect(0, 7, 32, 1);
    g.fillRect(0, 15, 32, 1);
    g.fillRect(15, 0, 1, 7);
    g.fillRect(31, 0, 1, 7);
    g.fillRect(7, 8, 1, 7);
    g.fillRect(23, 8, 1, 7);
  });
}

export function planks(c: Ctx, a: string, b: string) {
  return pattern(c, `planks${a}`, 64, 32, (g) => {
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i % 2 ? a : b;
      g.fillRect(0, i * 8, 64, 8);
      g.fillStyle = 'rgba(40,20,10,.35)';
      g.fillRect(0, i * 8 + 7, 64, 1);
      g.fillRect(((i * 23) % 56) + 4, i * 8, 1, 7);
    }
  });
}

export function shadow(c: Ctx, x: number, y: number, rx: number, ry: number) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = 'rgba(20,10,20,.28)';
  c.fill();
}

export function ink(c: Ctx, w = 2) {
  c.lineWidth = w;
  c.strokeStyle = INK;
  c.lineJoin = 'round';
  c.lineCap = 'round';
}

export function label(c: Ctx, text: string, x: number, y: number, color = '#f4ead5') {
  c.font = '600 9px Fredoka, system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'bottom';
  c.lineWidth = 3;
  c.strokeStyle = INK;
  c.strokeText(text, x, y);
  c.fillStyle = color;
  c.fillText(text, x, y);
}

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

/** Chunky character standing with feet at (x, y). `t` drives the walk cycle; `moving` toggles it. */
export function drawChar(c: Ctx, x: number, y: number, look: Look, dir: Dir, t: number, moving: boolean, apron = false) {
  ink(c);
  const sw = moving ? Math.sin(t * 13) : 0;
  const b = moving ? Math.abs(sw) * 1.5 : Math.sin(t * 2) * 0.4; // bob / idle breathe
  shadow(c, x, y, 11, 4);

  // legs
  rr(c, x - 7, y - 11 - Math.max(0, sw) * 2, 6, 10, 2, look.pants);
  rr(c, x + 1, y - 11 - Math.max(0, -sw) * 2, 6, 10, 2, look.pants);

  const by = y - 25 - b;
  // arms behind body when side-on so the silhouette stays readable
  const armL = () => rr(c, x - 13, by + 2 + sw * 2, 5, 11, 2, look.shirt);
  const armR = () => rr(c, x + 8, by + 2 - sw * 2, 5, 11, 2, look.shirt);
  if (dir === 1) armR(); else if (dir === 2) armL();
  rr(c, x - 10, by, 20, 16, 5, look.shirt);
  if (apron && dir !== 3) rr(c, x - 7, by + 4, 14, 12, 3, '#efe4cc');
  if (dir !== 2) armL();
  if (dir !== 1) armR();

  // head
  const hy = by - 19;
  if (look.style === 1) rr(c, x - 12, hy + 4, 24, 20, 5, look.hair); // long hair falls behind
  rr(c, x - 11, hy, 22, 19, 7, look.skin);
  hair(c, x, hy, look, dir);
  if (dir !== 3) {
    const ox = dir === 1 ? -4 : dir === 2 ? 4 : 0;
    c.fillStyle = INK;
    c.fillRect(x - 5 + ox, hy + 9, 3, 4);
    c.fillRect(x + 2 + ox, hy + 9, 3, 4);
    c.fillStyle = 'rgba(220,90,90,.35)';
    c.fillRect(x - 8 + ox, hy + 13, 3, 2);
    c.fillRect(x + 5 + ox, hy + 13, 3, 2);
  }
}

function hair(c: Ctx, x: number, hy: number, look: Look, dir: Dir) {
  const h = look.hair;
  if (dir === 3 && look.style !== 4) rr(c, x - 11, hy, 22, 15, 7, h); // back of head
  switch (look.style) {
    case 0: rr(c, x - 12, hy - 2, 24, 8, 5, h); break;
    case 1: rr(c, x - 12, hy - 2, 24, 9, 6, h); break;
    case 2: rr(c, x - 12, hy - 1, 24, 7, 5, h); rr(c, x - 5, hy - 9, 10, 9, 5, h); break;
    case 3:
      c.beginPath();
      c.moveTo(x - 12, hy + 5);
      for (let i = 0; i < 5; i++) { c.lineTo(x - 12 + i * 6 + 3, hy - 7 + (i % 2) * 3); c.lineTo(x - 12 + i * 6 + 6, hy + 1); }
      c.lineTo(x + 12, hy + 5);
      c.closePath(); c.fillStyle = h; c.fill(); c.stroke();
      break;
    case 4: rr(c, x - 12, hy - 4, 24, 11, 6, h); rr(c, x - 3, hy - 9, 6, 6, 3, '#f4ead5'); rr(c, x - 12, hy + 4, 24, 4, 2, '#f4ead5'); break;
  }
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

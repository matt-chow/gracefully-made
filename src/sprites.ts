// Pixel-art atlases baked by scripts/generate-pixel-assets.mjs into public/assets/ (<name>.png + <name>.json).
// Every helper returns false until its atlas has loaded so callers can fall back to procedural drawing.
import { drinkFor } from '../shared/cafe.ts';
import { HAIRS, PANTS, SHIRTS, SKINS, type Dir, type Held, type Look } from '../shared/state.ts';
import type { Ctx } from './draw.ts';

type Rect4 = [number, number, number, number];
interface Atlas { img: HTMLImageElement; map: { sprites: Record<string, Rect4>; anchors?: Record<string, [number, number]>; origin?: [number, number]; hand?: [number, number][][]; cell?: [number, number]; frames?: number } | null }

// Node tests import the client modules too; there the atlases simply never become ready.
function load(name: string): Atlas {
  const a: Atlas = { img: {} as HTMLImageElement, map: null };
  if (typeof Image === 'undefined') return a;
  a.img = Object.assign(new Image(), { src: `/assets/${name}.png` });
  fetch(`/assets/${name}.json`).then((r) => r.json()).then((m) => (a.map = m), () => {});
  return a;
}
const A = { icons: load('icons'), chars: load('chars'), tiles: load('tiles'), props: load('props'), env: load('env'), iso: load('iso'), ichars: load('ichars') };
const ready = (a: Atlas) => !!a.map && a.img.complete && a.img.naturalWidth > 0;
export const iconsReady = () => ready(A.icons);
export const envReady = () => ready(A.env);
export const isoReady = () => ready(A.iso);
/** v2.1 iso sprite `name`: atlas image, source rect and anchor, or null until loaded / if the art doesn't exist yet. */
export function isoSprite(name: string) {
  const r = ready(A.iso) ? A.iso.map!.sprites[name] : undefined;
  return r ? { img: A.iso.img, r, a: A.iso.map!.anchors?.[name] ?? [r[2] >> 1, r[3]] } : null;
}

/** v2 environment sprite `name` with its ground anchor at (x, y); `flip` mirrors it about the anchor. */
export function env(c: Ctx, name: string, x: number, y: number, flip = false) {
  const r = A.env.map?.sprites[name];
  if (!r || !ready(A.env)) return false;
  const [ax, ay] = A.env.map!.anchors?.[name] ?? [r[2] >> 1, r[3]];
  if (!flip) return spr(c, A.env, name, x - ax, y - ay);
  c.save();
  c.translate(Math.round(x), 0);
  c.scale(-1, 1);
  spr(c, A.env, name, -ax, y - ay);
  c.restore();
  return true;
}
const tints = new Map<string, HTMLCanvasElement>();
/** env sprite `name` (anchored like env()) with its pixels within ±28° of hue `from` moved to hue `to`, or greyed when
 *  `to` < 0. Saturation and lightness are kept, so the shading ramp survives. Built once per combination. */
export function envTint(c: Ctx, name: string, x: number, y: number, from: number, to: number) {
  const r = A.env.map?.sprites[name];
  if (to === from || !r || !ready(A.env)) return env(c, name, x, y);
  const key = `${name}/${from}/${to}`;
  let cv = tints.get(key);
  if (!cv) {
    cv = document.createElement('canvas');
    Object.assign(cv, { width: r[2], height: r[3] });
    const g = cv.getContext('2d')!;
    g.drawImage(A.env.img, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
    const img = g.getImageData(0, 0, r[2], r[3]), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const [h, s, l] = hsl(d[i], d[i + 1], d[i + 2]), off = ((h - from + 540) % 360) - 180;
      if (!d[i + 3] || s < 0.12 || Math.abs(off) > 28) continue;
      [d[i], d[i + 1], d[i + 2]] = rgb(to < 0 ? h : (to + off + 360) % 360, to < 0 ? s * 0.1 : s, l);
    }
    g.putImageData(img, 0, 0);
    tints.set(key, cv);
  }
  const [ax, ay] = A.env.map!.anchors?.[name] ?? [r[2] >> 1, r[3]];
  c.drawImage(cv, Math.round(x - ax), Math.round(y - ay));
  return true;
}
function hsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function rgb(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n: number) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  return [f(0), f(8), f(4)];
}
/** Size of env sprite `name` (0×0 until loaded or if missing). */
export const envSize = (name: string) => { const r = A.env.map?.sprites[name]; return r ? { w: r[2], h: r[3] } : { w: 0, h: 0 }; };
/** env sprite `name` with its top-left at (x, y) (ground tiles and decals). */
export const envTL = (c: Ctx, name: string, x: number, y: number) => spr(c, A.env, name, x, y);

/** Draws atlas sprite `name` with its top-left at (x, y), optionally scaled to w×h. */
function spr(c: Ctx, a: Atlas, name: string, x: number, y: number, w?: number, h?: number) {
  const r = a.map?.sprites[name];
  if (!r || !ready(a)) return false;
  c.drawImage(a.img, r[0], r[1], r[2], r[3], Math.round(x), Math.round(y), w ?? r[2], h ?? r[3]);
  return true;
}

/** Prop sprite `name` stretched over the box x,y,w,h (stairwell openings vary per room). */
export const propIn = (c: Ctx, name: string, x: number, y: number, w: number, h: number) => spr(c, A.props, name, x, y, w, h);

/** Prop sprite standing with its bottom-centre at (x, y); `mid` centres it on (x, y) instead (flat floor pieces). */
export const prop = (c: Ctx, name: string, x: number, y: number, mid = false) => {
  const r = A.props.map?.sprites[name];
  return !!r && spr(c, A.props, name, x - r[2] / 2, y - (mid ? r[3] / 2 : r[3]));
};

/** Repeats prop `name` left→right across w (e.g. a counter front), bottom on y, stretched to height h. */
export function band(c: Ctx, name: string, x: number, y: number, w: number, h: number) {
  const r = A.props.map?.sprites[name];
  if (!r || !ready(A.props)) return false;
  for (let px = 0; px < w; px += r[2]) {
    const pw = Math.min(r[2], w - px), x0 = Math.round(x + px);
    c.drawImage(A.props.img, r[0], r[1], pw, r[3], x0, Math.round(y - h), Math.round(x + px + pw) - x0, Math.round(h));
  }
  return true;
}

const DRINK_ICON: Record<string, string> = {
  espresso: 'espresso', latte: 'latte', americano: 'americano', cappuccino: 'cappuccino', mocha: 'mocha', matcha: 'matchaLatte', coldbrew: 'iced',
  tea: 'earlGrey', chai: 'chaiLatte', londonFog: 'londonFog', icedCaramel: 'icedCaramel',
  ...Object.fromEntries(['icedEspresso', 'icedLatte', 'icedAmericano', 'icedTea', 'icedCappuccino', 'icedChai', 'icedMocha', 'icedMatcha', 'icedFog'].map((k) => [k, k])),
};
export function iconFor(h: Held) {
  if (h.k === 'mugs') return 'dirtyMug';
  if (h.k === 'grounds') return 'grounds';
  const p = h.parts, d = drinkFor(p);
  const own = d && DRINK_ICON[d];
  if (own) return own;
  if (p.includes('tea')) return 'earlGrey';
  if (p.includes('ice')) return 'iced';
  if (p.includes('matcha')) return 'matcha';
  if (d === 'espresso' || d === 'americano' || (p.includes('espresso') && !p.includes('milk'))) return 'espresso';
  if (p.includes('espresso')) return 'latte';
  return p.includes('milk') ? 'steamedMilk' : 'emptyCup';
}

/** Draws an inventory icon with its top-left at (x, y). */
export const icon = (c: Ctx, name: string, x: number, y: number, size = 32) => spr(c, A.icons, name, x, y, size, size);

const patterns = new Map<string, CanvasPattern>();

/** Tile `name` as a world-anchored repeating pattern (for paths, walls and roofs of any shape), or null until loaded. */
export function tile(c: Ctx, name: string) {
  const r = A.tiles.map?.sprites[name];
  if (!r || !ready(A.tiles)) return null;
  let p = patterns.get(name);
  if (!p) {
    const cv = document.createElement('canvas');
    cv.width = r[2];
    cv.height = r[3];
    cv.getContext('2d')!.drawImage(A.tiles.img, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
    patterns.set(name, (p = c.createPattern(cv, 'repeat')!));
  }
  return p;
}

/** Fills a world-px rect with a repeating tile, anchored at the rect's corner so rows line up. */
export function fillTile(c: Ctx, name: string, x: number, y: number, w: number, h: number) {
  const p = tile(c, name);
  if (!p) return false;
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.fillStyle = p;
  c.fillRect(0, 0, Math.round(w), Math.round(h));
  c.restore();
  return true;
}

/** Side-on car `i` (0–4) centred on x with its wheels on y; `left` mirrors it. */
export function car(c: Ctx, i: number, x: number, y: number, left: boolean) {
  if (!ready(A.props)) return false;
  c.save();
  c.translate(Math.round(x), Math.round(y));
  if (left) c.scale(-1, 1);
  spr(c, A.props, `carSide/${i % 5}`, -48, -44);
  c.restore();
  return true;
}

// ───────── CharacterSpriteRenderer: players, staff and visitors share one layered rig ─────────

export type Role = 'player' | 'barista' | 'cleaner' | 'visitor';
const frames = (a: Atlas) => a.map?.frames ?? 5;
const cellOf = (a: Atlas) => a.map?.cell ?? [32, 40];
const GARMENTS = ['hoodie', 'jacket', 'sweater'];
// Off-palette colours (old saves, hand-edited looks) fall back to the first swatch.
const idx = (a: readonly string[], v: string) => Math.max(0, a.indexOf(v));
const rigs = new Map<string, HTMLCanvasElement>();

/** Composites the layer strips for one look + role into a single 20-cell strip, cached. */
function rig(at: Atlas, look: Look, role: Role, seed: number, persona = '') {
  const s = idx(SHIRTS, look.shirt);
  const bottom = [`legs/${idx(PANTS, look.pants)}`, `skirt/${idx(PANTS, look.pants)}`, `dress/${s}`][look.fit ?? 0];
  const top = role === 'visitor' ? `${GARMENTS[seed % 3]}/${s}` : `shirt/${s}`;
  const layers = [
    'shadow',
    ...(look.fit ? [top, bottom] : [bottom, top]), // skirts sit over the shirt's hem
    { player: 'apron', barista: 'vestTeal', cleaner: 'vestNavy', visitor: '' }[role],
    persona && `wear/${persona}`, // personas without one are simply missing from the atlas
    `head/${idx(SKINS, look.skin)}`,
    `hair/${look.style}/${idx(HAIRS, look.hair)}`,
    persona && `hat/${persona}`,
  ];
  const key = (at === A.ichars ? 'i:' : '') + layers.join();
  let cv = rigs.get(key);
  if (!cv) {
    cv = document.createElement('canvas');
    const [cw, ch] = cellOf(at);
    cv.width = cw * frames(at) * 4;
    cv.height = ch;
    const g = cv.getContext('2d')!;
    for (const l of layers) if (l) spr(g, at, l, 0, 0);
    rigs.set(key, cv);
  }
  return cv;
}

/** craft: hands busy at a station · clean: scrubbing · drink: sips now and then (seated). */
export type Act = 'craft' | 'clean' | 'drink';
/** `iso`: the outdoor street, drawn with the diagonal-facing ichars atlas once it has loaded. */
export interface CharOpts { role: Role; seed?: number; held?: Held | null; sit?: boolean; persona?: string; act?: Act | null; iso?: boolean }

export const CharacterSpriteRenderer = {
  /** Character standing (or sitting) with feet at (x, y), plus its held item in hand. */
  draw(c: Ctx, x: number, y: number, look: Look, dir: Dir, t: number, moving: boolean, o: CharOpts) {
    const at = o.iso && ready(A.ichars) ? A.ichars : A.chars;
    if (!ready(at)) return false;
    const F = frames(at), rich = F > 5, [CW, CH] = cellOf(at), ph = t + (o.seed ?? 0) * 0.37; // phase-shift so a crowd doesn't move in lockstep
    const frame = !rich ? (o.sit ? 4 : moving ? Math.floor(t * 8) % 4 : 0)
      : o.sit ? (o.act === 'drink' && ph % 5 < 1.2 ? 10 : 4)
      : moving ? Math.floor(t * 8) % 4
      : o.act === 'craft' ? 6 + (Math.floor(ph * 4) % 2)
      : o.act === 'clean' ? 8 + (Math.floor(ph * 5) % 2)
      : ph % 3 < 1.5 ? 0 : 5; // breathing
    const [ox, oy] = at.map!.origin ?? [16, 37];
    const left = Math.round(x) - ox, top = Math.round(y) - oy;
    const [hx, hy] = at.map!.hand?.[dir][frame] ?? [16, 28], away = at === A.ichars ? dir === 1 || dir === 3 : dir === 3;
    const item = () => o.held && icon(c, iconFor(o.held), left + hx - 8, top + hy - 14, 16);
    if (away) item(); // facing away: the item is tucked behind the body
    c.drawImage(rig(at, look, o.role, o.seed ?? 0, o.persona), (dir * F + frame) * CW, 0, CW, CH, left, top, CW, CH);
    if (!away) item();
    return true;
  },
};

/** Fills a world-px rect with env sprite `name` repeated (rows sy..sy+sh of it only, if given), anchored at the rect's
 *  top-left so walls and floors line up. False until the env atlas has loaded. */
export function envFill(c: Ctx, name: string, x: number, y: number, w: number, h: number, sy = 0, sh?: number) {
  const r = A.env.map?.sprites[name];
  if (!r || !ready(A.env)) return false;
  const rows = sh ?? r[3] - sy, key = `env:${name}:${sy}:${rows}`;
  let p = patterns.get(key);
  if (!p) {
    const cv = document.createElement('canvas');
    cv.width = r[2];
    cv.height = rows;
    cv.getContext('2d')!.drawImage(A.env.img, r[0], r[1] + sy, r[2], rows, 0, 0, r[2], rows);
    patterns.set(key, (p = c.createPattern(cv, 'repeat')!));
  }
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.fillStyle = p;
  c.fillRect(0, 0, Math.round(w), Math.round(h));
  c.restore();
  return true;
}

/** A counter slab: v2 counter top (depth d) over a counter front squashed to height h (its lip and foot rail kept). */
export function slab(c: Ctx, x: number, y: number, w: number, d: number, h: number) {
  if (!envFill(c, 'counterTop', x, y - h, w, d)) return false;
  const rail = 6, front = envSize('counterFront').h;
  envFill(c, 'counterFront', x, y + d - h, w, h - rail, 0, h - rail);
  envFill(c, 'counterFront', x, y + d - rail, w, rail, front - rail, rail);
  return true;
}

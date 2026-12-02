// Pixel-art sheets baked by scripts/generate-pixel-assets.mjs into public/assets/ (cell layout is defined there).
// Every helper returns false / null until its sheet has loaded so callers can fall back to procedural drawing.
import { drinkFor } from '../shared/cafe.ts';
import type { Dir, Held } from '../shared/state.ts';
import type { Ctx } from './draw.ts';

// Node tests import the client modules too; there the sheets simply never become ready.
const sheet = (name: string) => (typeof Image === 'undefined' ? ({} as HTMLImageElement) : Object.assign(new Image(), { src: `/assets/${name}.png` }));
const SHEETS = { icons: sheet('icons'), chars: sheet('chars'), tiles: sheet('tiles'), cars: sheet('cars'), tree: sheet('tree') };
const ready = (i: HTMLImageElement) => i.complete && i.naturalWidth > 0;
export const iconsReady = () => ready(SHEETS.icons);

const ICONS = ['beans', 'grounds', 'portafilter', 'milk', 'steamedMilk', 'emptyCup', 'espresso', 'latte', 'matcha', 'iced', 'dirtyMug', 'sponge'] as const;
type Icon = (typeof ICONS)[number];

export function iconFor(h: Held): Icon {
  if (h.k === 'mugs') return 'dirtyMug';
  if (h.k === 'grounds') return 'grounds';
  const p = h.parts, d = drinkFor(p);
  if (p.includes('ice')) return 'iced';
  if (p.includes('matcha')) return 'matcha';
  if (d === 'espresso' || d === 'americano' || (p.includes('espresso') && !p.includes('milk'))) return 'espresso';
  if (p.includes('espresso')) return 'latte';
  return p.includes('milk') ? 'steamedMilk' : 'emptyCup';
}

/** Draws an inventory icon with its top-left at (x, y). */
export function icon(c: Ctx, name: Icon, x: number, y: number, size = 32) {
  if (!ready(SHEETS.icons)) return false;
  c.drawImage(SHEETS.icons, ICONS.indexOf(name) * 32, 0, 32, 32, x, y, size, size);
  return true;
}

const TILES = ['brick', 'roof', 'asphalt', 'laneLine', 'sidewalk', 'curb', 'grass', 'dirt', 'shrub'] as const;
const patterns = new Map<string, CanvasPattern>();

/** Fills a world-px rect with a repeating tile, anchored at the rect's corner so rows line up. */
export function fillTile(c: Ctx, name: (typeof TILES)[number], x: number, y: number, w: number, h: number) {
  if (!ready(SHEETS.tiles)) return false;
  let p = patterns.get(name);
  if (!p) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 32;
    cv.getContext('2d')!.drawImage(SHEETS.tiles, TILES.indexOf(name) * 32, 0, 32, 32, 0, 0, 32, 32);
    patterns.set(name, (p = c.createPattern(cv, 'repeat')!));
  }
  c.save();
  c.translate(x, y);
  c.fillStyle = p;
  c.fillRect(0, 0, w, h);
  c.restore();
  return true;
}

/** Car `i` (0–4) centred on x with its wheels on y; `left` mirrors it. */
export function car(c: Ctx, i: number, x: number, y: number, left: boolean) {
  if (!ready(SHEETS.cars)) return false;
  c.save();
  c.translate(Math.round(x), Math.round(y));
  if (left) c.scale(-1, 1);
  c.drawImage(SHEETS.cars, (i % 5) * 96, 0, 96, 48, -48, -44, 96, 48);
  c.restore();
  return true;
}

/** NPC variant (0–5) standing with feet at (x, y). */
export function npc(c: Ctx, variant: number, dir: Dir, t: number, moving: boolean, x: number, y: number) {
  if (!ready(SHEETS.chars)) return false;
  const frame = moving ? Math.floor(t * 6) % 2 : 0;
  c.drawImage(SHEETS.chars, (dir * 2 + frame) * 32, (variant % 6) * 48, 32, 48, Math.round(x) - 16, Math.round(y) - 46, 32, 48);
  return true;
}

export function tree(c: Ctx, x: number, y: number) {
  if (!ready(SHEETS.tree)) return false;
  c.drawImage(SHEETS.tree, Math.round(x) - 32, Math.round(y) - 96);
  return true;
}

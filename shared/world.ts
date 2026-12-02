// Zone layouts in tile units. Shared so client collision and server range checks agree.
import type { Dir, ZoneId } from './state.ts';

export interface Rect { x: number; y: number; w: number; h: number }
export interface Exit { r: Rect; to: ZoneId; spawn: { x: number; y: number }; dir: Dir }
export interface Zone { w: number; h: number; walk: Rect; solids: Rect[]; exits: Exit[] }

export const STREET_DOOR = { x: 25, y: 6.4 };

export const ZONES: Record<ZoneId, Zone> = {
  street: {
    w: 60, h: 16,
    walk: { x: 0.5, y: 6.7, w: 59, h: 2.2 },
    solids: [],
    exits: [{ r: { x: 24.3, y: 6.3, w: 1.4, h: 0.6 }, to: 'cafe', spawn: { x: 10, y: 11.9 }, dir: 3 }],
  },
  cafe: {
    w: 20, h: 14,
    walk: { x: 1.3, y: 1.4, w: 17.4, h: 11.4 },
    solids: [],
    exits: [{ r: { x: 9, y: 12.65, w: 2, h: 0.6 }, to: 'street', spawn: { x: STREET_DOOR.x, y: 7.3 }, dir: 0 }],
  },
};

export const R = 0.3; // character collision radius

export const inRect = (r: Rect, x: number, y: number, pad = 0) =>
  x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad;

export function blocked(zone: Zone, solids: Rect[], x: number, y: number) {
  const w = zone.walk;
  if (x < w.x || x > w.x + w.w || y < w.y || y > w.y + w.h) return true;
  return solids.some((s) => inRect(s, x, y, R));
}

// Axis-separated so players slide along walls instead of sticking.
export function move(zone: Zone, solids: Rect[], x: number, y: number, dx: number, dy: number) {
  if (!blocked(zone, solids, x + dx, y)) x += dx;
  if (!blocked(zone, solids, x, y + dy)) y += dy;
  return { x, y };
}

/** Distance from a point to the nearest edge of a rect (0 inside). */
export function distToRect(r: Rect, x: number, y: number) {
  const dx = Math.max(r.x - x, 0, x - (r.x + r.w));
  const dy = Math.max(r.y - y, 0, y - (r.y + r.h));
  return Math.hypot(dx, dy);
}

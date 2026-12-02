// Zone layouts in tile units. Shared so client collision and server range checks agree.
import type { Dir, ZoneId } from './state.ts';

export interface Rect { x: number; y: number; w: number; h: number }
export interface Exit { r: Rect; to: ZoneId; spawn: { x: number; y: number }; dir: Dir }
export interface Zone { w: number; h: number; walk: Rect; solids: Rect[]; exits: Exit[] }

export const STREET_DOOR = { x: 25, y: 6.4 };

export type Themed = 'library' | 'boardgame' | 'lounge' | 'gym';

/** Upstairs rooms, stacked: café → library (1st floor) → boardgame café (2nd). Each flight is solid; walk into its foot to climb. */
// shortcut: guests path in straight lines, so a guest heading for the dish return can brush past the stairs; add pathing if it bothers players.
export const STAIRS: Partial<Record<Themed, { from: ZoneId; r: Rect }>> = {
  library: { from: 'cafe', r: { x: 17.2, y: 4.4, w: 1.4, h: 4 } },
  boardgame: { from: 'library', r: { x: 11.65, y: 5, w: 1.1, h: 2.8 } },
};
/** The room a themed room is entered from. */
export const below = (z: Themed): ZoneId => STAIRS[z]?.from ?? 'cafe';

/** Unlockable rooms. `door` is where you stand to enter (in the room below): a side-wall doorway, or the foot of the stairs. */
export const THEMED: Record<Themed, { name: string; price: number; attr: number; door: { x: number; y: number } }> = {
  library: { name: 'Dark Academia Library', price: 400, attr: 8, door: { x: 17.9, y: 8.9 } },
  boardgame: { name: 'Boardgame Café', price: 700, attr: 10, door: { x: 12.2, y: 8.2 } },
  lounge: { name: 'Overnight Study Lounge', price: 1200, attr: 12, door: { x: 19, y: 10.8 } },
  gym: { name: 'Rock Climbing Gym', price: 1800, attr: 15, door: { x: 1, y: 11.4 } },
};

const room = (solids: Rect[]): Zone => ({
  w: 14, h: 10,
  walk: { x: 1.3, y: 1.4, w: 11.4, h: 7.4 },
  solids,
  exits: [],
});

export const ZONES: Record<ZoneId, Zone> = {
  street: {
    w: 62, h: 16,
    walk: { x: 0.5, y: 6.7, w: 61, h: 2.2 },
    solids: [],
    exits: [{ r: { x: 24.3, y: 6.3, w: 1.4, h: 0.6 }, to: 'cafe', spawn: { x: 10, y: 11.9 }, dir: 3 }],
  },
  cafe: {
    w: 20, h: 14,
    walk: { x: 1.3, y: 1.4, w: 17.4, h: 11.4 },
    solids: [],
    exits: [{ r: { x: 9, y: 12.65, w: 2, h: 0.6 }, to: 'street', spawn: { x: STREET_DOOR.x, y: 7.3 }, dir: 0 }],
  },
  library: room([{ x: 2.4, y: 4, w: 2.6, h: 1 }, { x: 9, y: 4, w: 2.6, h: 1 }, { x: 5.6, y: 1, w: 2.8, h: 0.9 }]),
  boardgame: room([{ x: 2.4, y: 3.4, w: 1.6, h: 1.2 }, { x: 6.2, y: 5.4, w: 1.6, h: 1.2 }, { x: 10, y: 3.4, w: 1.6, h: 1.2 }]),
  lounge: room([{ x: 1, y: 3, w: 8.6, h: 0.8 }, { x: 10.4, y: 5.2, w: 1.8, h: 1.1 }, { x: 2.6, y: 6, w: 1.8, h: 1.1 }]),
  gym: room([{ x: 9.4, y: 6.6, w: 2.4, h: 0.7 }]),
};

// Themed rooms all enter from their bottom doorway and lead back to their door (or stair foot) in the room below.
for (const [id, z] of Object.entries(THEMED) as [Themed, (typeof THEMED)[Themed]][]) {
  const left = z.door.x < 10, st = STAIRS[id]?.r, from = below(id);
  const r = st ? { x: st.x + 0.1, y: st.y + st.h, w: st.w - 0.2, h: 0.4 } : { x: left ? 0.7 : 18.5, y: z.door.y - 0.45, w: 0.8, h: 0.9 };
  if (st) ZONES[from].solids.push(st);
  ZONES[from].exits.push({ r, to: id, spawn: { x: 7, y: 8.2 }, dir: 3 });
  ZONES[id].exits.push({
    r: { x: 6, y: 8.65, w: 2, h: 0.6 }, to: from,
    spawn: st ? { x: st.x + st.w / 2, y: st.y + st.h + 0.7 } : { x: left ? 2 : 18, y: z.door.y },
    dir: st ? 0 : left ? 2 : 1,
  });
}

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

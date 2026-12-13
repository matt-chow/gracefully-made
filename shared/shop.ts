// Everything bought from the tablet: supply deliveries, furniture, staff and upgrades.
import { BACK, DOOR, FURNITURE, furnRect, seatSpots, solids, STATIONS, surface, unlocked, WALL_BAND } from './cafe.ts';
import type { State, Supply, ZoneId } from './state.ts';
import { inRect, NOOK, ZONES, type Rect } from './world.ts';

export const SUPPLIES: Record<Supply, { name: string; qty: number; price: number; low: number }> = {
  beans: { name: 'Coffee beans', qty: 10, price: 8, low: 5 },
  milk: { name: 'Milk', qty: 10, price: 6, low: 5 },
  choc: { name: 'Chocolate syrup', qty: 6, price: 4, low: 2 },
  vanilla: { name: 'Vanilla syrup', qty: 6, price: 4, low: 2 },
  caramel: { name: 'Caramel syrup', qty: 6, price: 4, low: 2 },
  matcha: { name: 'Matcha powder', qty: 6, price: 8, low: 2 },
  cups: { name: 'Cups', qty: 20, price: 5, low: 6 },
  tea: { name: 'Earl Grey tea', qty: 10, price: 6, low: 3 },
  chai: { name: 'Chai concentrate', qty: 6, price: 7, low: 2 },
};
export const DELIVERY_SECS = 25;

export const STAFF: Record<string, { name: string; price: number; max: number; blurb: string }> = {
  barista: { name: 'Barista', price: 350, max: 5, blurb: 'Takes orders and makes drinks, unhurried.' },
  cleaner: { name: 'Cleaner', price: 150, max: 2, blurb: 'One on dishes, one mopping and wiping tables.' },
};

export const UPGRADES: Record<string, { name: string; price: number; blurb: string }> = {
  dishReturn: { name: 'Dish-return station', price: 120, blurb: 'Guests bring their own mugs back to the sink.' },
};

/** Places nobody may build on in the café: the queue lane, the doorway, the walk to the counter and the staff route. */
const KEEP_CLEAR: Rect[] = [
  { x: 1.5, y: 4.9, w: 2.4, h: 7 },
  { x: DOOR.x - 1.4, y: 12.6, w: 2.8, h: 3 },
  { x: 1, y: 4.9, w: 11, h: 1.2 },
  { x: 11.6, y: 1.4, w: 1.4, h: 4.8 }, // staff walk round the end of the counter
];
/** A café piece and its chairs sit either all up on the nook or all down on the floor, never across the step. */
function straddlesNook(f: { kind: string; x: number; y: number; zone: ZoneId; rot?: number }) {
  if (f.zone !== 'cafe') return false;
  const r = furnRect(f), pts = [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h], ...seatSpots(f).map((p) => [p.x, p.y])];
  const up = pts.map(([x, y]) => inRect(NOOK, x, y));
  return up.some(Boolean) && !up.every(Boolean);
}
/** Room in front of any doorway or stairwell. */
const doorway = (e: Rect): Rect => ({ x: e.x - 1, y: e.y - 1, w: e.w + 2, h: e.h + 2 });

export function canPlace(s: State, kind: string, x: number, y: number, zone: ZoneId = 'cafe', rot = 0) {
  const d = FURNITURE[kind];
  if (!d || zone === 'street' || !unlocked(s, zone)) return false;
  const r = furnRect({ kind, x, y, rot });
  const walk = ZONES[zone].walk;
  if (d.anchor) {
    const within = (o: Rect) => r.x >= o.x - 1e-6 && r.y >= o.y - 1e-6 && r.x + r.w <= o.x + o.w + 1e-6 && r.y + r.h <= o.y + o.h + 1e-6;
    const mine = s.furniture.filter((f) => f.zone === zone && FURNITURE[f.kind].anchor === d.anchor).map(furnRect);
    if (mine.some((a) => a.x < r.x + r.w && r.x < a.x + a.w && a.y < r.y + r.h && r.y < a.y + a.h)) return false;
    if (d.anchor === 'table') return s.furniture.some((f) => f.zone === zone && surface(f.kind) && within(furnRect(f)));
    // shortcut: wall pieces may overlap the room's painted-on wall dressing; add those rects here if it looks wrong.
    return within({ x: walk.x, y: WALL_BAND.top, w: walk.w, h: WALL_BAND.bottom - WALL_BAND.top })
      && !ZONES[zone].exits.some((e) => e.r.y < 2.5 && e.r.x < r.x + r.w && r.x < e.r.x + e.r.w);
  }
  const inside = (px: number, py: number) => inRect(walk, px, py);
  if (!inside(r.x, r.y) || !inside(r.x + r.w, r.y + r.h)) return false;
  if (zone === 'cafe' && r.y < 5.4 && r.x < 17.4) return false; // behind the bar
  if (straddlesNook({ kind, x, y, zone, rot })) return false;
  const overlap = (a: Rect, m = 0) => a.x < r.x + r.w + m && r.x < a.x + a.w + m && a.y < r.y + r.h + m && r.y < a.y + a.h + m;
  const clear = [...(zone === 'cafe' ? KEEP_CLEAR : []), ...ZONES[zone].exits.map((e) => doorway(e.r))];
  if (!d.floor && clear.some((k) => overlap(k))) return false;
  // Rugs only collide with other rugs; everything else needs a little walking room.
  const others = d.floor ? s.furniture.filter((f) => f.zone === zone && FURNITURE[f.kind].floor).map(furnRect) : solids(s, zone);
  if (others.some((o) => overlap(o, d.floor ? 0 : 0.35))) return false;
  return seatSpots({ kind, x, y, rot }).every((p) => inside(p.x, p.y) && !solids(s, zone).some((o) => inRect(o, p.x, p.y, 0.2)));
}

export function order(s: State, item: Supply, auto = false) {
  const sup = SUPPLIES[item];
  if (!sup || s.money < sup.price) return false;
  s.money -= sup.price;
  s.deliveries.push({ id: s.nextId++, item, qty: sup.qty, eta: DELIVERY_SECS, auto });
  return true;
}

/** Called every tick: counts down deliveries and (if on) re-orders anything running low. */
export function deliveries(s: State, dt: number, toasts: string[]) {
  for (const d of s.deliveries) {
    if ((d.eta -= dt) > 0) continue;
    // Auto-restock is the hands-off option, so it stocks the shelves directly.
    if (d.auto) s.inv[d.item] += d.qty;
    else {
      const n = s.boxes.length;
      s.boxes.push({ id: d.id, item: d.item, qty: d.qty, x: DOOR.x + 2 + (n % 4) * 0.7, y: 12.1 - Math.floor(n / 4) * 0.7 }); // in the aisle in front of the booths
      toasts.push(`📦 ${SUPPLIES[d.item].name} delivered at the door!`);
    }
  }
  s.deliveries = s.deliveries.filter((d) => d.eta > 0);
  if (!s.autoRestock) return;
  for (const k of Object.keys(SUPPLIES) as Supply[])
    if (s.inv[k] <= SUPPLIES[k].low && !s.deliveries.some((d) => d.item === k) && !s.boxes.some((b) => b.item === k)) order(s, k, true);
}

/** Older saves can have furniture where a room's layout has since changed (stairs, the v3 café's booths, planter and door):
 *  it goes into storage, to be placed again for free. Nothing is deleted. */
export function tidyFurniture(s: State) {
  for (const f of [...s.furniture]) {
    if (FURNITURE[f.kind].floor || FURNITURE[f.kind].anchor) continue;
    const fixed = f.zone === 'cafe' ? [...ZONES.cafe.solids, ...BACK, ...STATIONS.map((st) => st.r), ...KEEP_CLEAR] : ZONES[f.zone].solids;
    const r = furnRect(f), chairs = seatSpots(f);
    const w = ZONES[f.zone].walk, inside = r.x >= w.x - 0.3 && r.y >= w.y - 0.6 && r.x + r.w <= w.x + w.w + 0.3 && r.y + r.h <= w.y + w.h + 0.3; // a room that shrank
    if (inside && !straddlesNook(f) && !fixed.some((o) => rectsOverlap(o, r) || chairs.some((p) => inRect(o, p.x, p.y)))) continue;
    s.furniture = s.furniture.filter((x) => x !== f);
    s.stored.push(f.kind);
  }
}

const rectsOverlap = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

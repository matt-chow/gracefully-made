// Café rules + layout. `target()` is the single source of truth for "what does E do here":
// the client shows its label, the server runs it.
import type { Dir, Held, Player, State, StationKind, Supply, ZoneId } from './state.ts';
import { BOOTHS, CAFE_FRONT, distToRect, THEMED, walkPath, ZONES, type Rect, type Themed } from './world.ts';
import { HANGBOARD, STRAY_SPOTS, STREET_SEATS, strayRect } from './townMap.ts';
import { advanceJob, jobRects, jobStep } from './rooms.ts';

export interface Drink { name: string; parts: string[]; price: number; unlock: number; color: string }

// Recipes are ingredient sets, so new ones (or food) only need a row here.
export const DRINKS: Record<string, Drink> = {
  espresso: { name: 'Espresso', parts: ['espresso'], price: 3, unlock: 0, color: '#4a2a18' },
  latte: { name: 'Latte', parts: ['espresso', 'milk'], price: 5, unlock: 0, color: '#c79a6b' },
  americano: { name: 'Americano', parts: ['espresso', 'water'], price: 4, unlock: 40, color: '#5c3520' },
  cappuccino: { name: 'Cappuccino', parts: ['espresso', 'milk', 'foam'], price: 6, unlock: 120, color: '#e6d3b5' },
  mocha: { name: 'Mocha', parts: ['espresso', 'milk', 'choc'], price: 7, unlock: 250, color: '#7a4a32' },
  matcha: { name: 'Matcha Latte', parts: ['matcha', 'milk'], price: 7, unlock: 400, color: '#8db36a' },
  coldbrew: { name: 'Cold Brew', parts: ['coldbrew', 'ice'], price: 6, unlock: 600, color: '#3a2418' },
  tea: { name: 'Earl Grey', parts: ['tea'], price: 4, unlock: 80, color: '#9a5a2a' },
  chai: { name: 'Chai Latte', parts: ['chai', 'milk'], price: 6, unlock: 180, color: '#c98f5a' },
  londonFog: { name: 'London Fog', parts: ['tea', 'milk', 'vanilla'], price: 7, unlock: 320, color: '#cbb59a' },
  icedCaramel: { name: 'Iced Caramel Latte', parts: ['espresso', 'milk', 'caramel', 'ice'], price: 8, unlock: 800, color: '#c48a4a' },
  // iced takes on the hot menu: same build plus ice from the mini fridge (new keys append so VS practice codes keep their meaning)
  icedEspresso: { name: 'Iced Espresso', parts: ['espresso', 'ice'], price: 4, unlock: 650, color: '#4a2a18' },
  icedLatte: { name: 'Iced Latte', parts: ['espresso', 'milk', 'ice'], price: 6, unlock: 650, color: '#c79a6b' },
  icedAmericano: { name: 'Iced Americano', parts: ['espresso', 'water', 'ice'], price: 5, unlock: 700, color: '#5c3520' },
  icedTea: { name: 'Iced Earl Grey', parts: ['tea', 'ice'], price: 5, unlock: 700, color: '#9a5a2a' },
  icedCappuccino: { name: 'Iced Cappuccino', parts: ['espresso', 'milk', 'foam', 'ice'], price: 7, unlock: 750, color: '#e6d3b5' },
  icedChai: { name: 'Iced Chai Latte', parts: ['chai', 'milk', 'ice'], price: 7, unlock: 750, color: '#c98f5a' },
  icedMocha: { name: 'Iced Mocha', parts: ['espresso', 'milk', 'choc', 'ice'], price: 8, unlock: 850, color: '#7a4a32' },
  icedMatcha: { name: 'Iced Matcha Latte', parts: ['matcha', 'milk', 'ice'], price: 8, unlock: 900, color: '#8db36a' },
  icedFog: { name: 'Iced London Fog', parts: ['tea', 'milk', 'vanilla', 'ice'], price: 8, unlock: 950, color: '#cbb59a' },
};

/** Finishing touches; `use` is the supply it costs. Where each goes in is set by HOTKEYS. */
export const ADDONS: Record<string, { name: string; use?: Supply }> = {
  water: { name: 'Hot water' },
  choc: { name: 'Chocolate', use: 'choc' },
  matcha: { name: 'Matcha', use: 'matcha' },
  coldbrew: { name: 'Cold brew concentrate', use: 'beans' },
  ice: { name: 'Ice' },
  chai: { name: 'Chai', use: 'chai' },
  vanilla: { name: 'Vanilla', use: 'vanilla' },
  caramel: { name: 'Caramel', use: 'caramel' },
};
/** Shift+N at each station, left to right as things sit on it, so a key always means the same thing there.
 *  'tea' is the kettle's Earl Grey brew (E works too), not an add-on. */
export const HOTKEYS: Partial<Record<StationKind, string[]>> = {
  kettle: ['water', 'tea', 'chai'],
  fridge: ['ice', 'coldbrew', 'matcha'],
  syrup: ['choc', 'vanilla', 'caramel'],
};

export const PART_NAMES: Record<string, string> = { espresso: 'Espresso', milk: 'Steamed milk', foam: 'Foam', tea: 'Earl Grey', ...Object.fromEntries(Object.entries(ADDONS).map(([k, a]) => [k, a.name])) };

const S = (x: number, w: number): Rect => ({ x, y: 1, w, h: 0.9 });
export const STATIONS: { kind: StationKind; r: Rect; name: string }[] = [
  { kind: 'cups', r: S(1.3, 0.9), name: 'Cups' },
  { kind: 'grinder', r: S(2.6, 1), name: 'Grinder' },
  { kind: 'espresso', r: S(4, 1.6), name: 'Espresso machine' },
  { kind: 'steamer', r: S(6, 1), name: 'Milk steamer' },
  { kind: 'kettle', r: S(7.4, 0.8), name: 'Tea kettle' },
  { kind: 'fridge', r: S(8.4, 1.1), name: 'Mini fridge' },
  { kind: 'syrup', r: S(9.7, 1), name: 'Syrup rack' }, // with the drink-making run, not over by the dishes
  { kind: 'trash', r: { x: 4.6, y: 14, w: 0.6, h: 0.6 }, name: 'Bin' }, // out front by the door, so anyone can reach it
  { kind: 'trash', r: { x: 11.7, y: 1.1, w: 0.7, h: 0.7 }, name: 'Bin' }, // and one at the end of the back counter for the baristas
  { kind: 'sink', r: S(13.6, 1.6), name: 'Sink' },
  { kind: 'dishReturn', r: S(15.6, 1.4), name: 'Dish return' },
];
export const COUNTER: Rect = { x: 1, y: 4, w: 10.6, h: 0.9 };
/** The back counter runs the machines sit on; solid end to end, gaps included. */
export const BACK: Rect[] = [{ x: 1, y: 1, w: 10.6, h: 0.9 }, { x: 13.4, y: 1, w: 3.8, h: 0.9 }];
export const REGISTER: Rect = { x: 2, y: 4, w: 1.2, h: 0.9 };
export const TABLET: Rect = { x: 10.3, y: 4, w: 0.9, h: 0.9 };
export const TABLET_LABEL = 'Use tablet (shop & staff)';
export const BOOK: Rect = { x: 8.9, y: 4, w: 0.9, h: 0.9 };
export const BOOK_LABEL = 'Read the recipe book';
export const DOOR = { x: CAFE_FRONT.x + CAFE_FRONT.w / 2, y: 14.5 };
/** Just past the front door on the pavement: guests and new hires appear here and walk in, and leave back out to it. */
export const OUTSIDE = { x: DOOR.x, y: 15.7 };
/** A guest's walk across the café round its built-in furniture (booths, planter, nook): through each stop in turn. */
export function route(from: { x: number; y: number }, ...stops: { x: number; y: number }[]) {
  const out: { x: number; y: number }[] = [];
  for (const b of stops) { out.push(...walkPath('cafe', out.at(-1) ?? from, b).slice(1)); }
  return out;
}
export const QUEUE = (i: number) => ({ x: 2.6, y: 5.5 + i * 0.85 });
/** Where finished drinks are handed over; guests who've ordered wait in front of it. */
export const PICKUP: Rect = { x: 4.8, y: 4, w: 3.8, h: 0.9 };
export const PICKUP_SPOT = (i: number) => ({ x: 5.2 + (i % 5) * 0.75, y: 5.6 + Math.floor(i / 5) * 0.7 });
/** Cups set down on the counter sit between the register and the recipe book. */
const SHELF = { x0: 3.6, x1: 8.4, max: 8 };
/** A VS bar has no queue at the register, so its whole front counter takes cups (bar the recipe book). */
const VS_SHELF = { x0: 1.4, x1: 11.2, max: 20 };
/** …and a couple more on the free stretch of back counter past the syrup rack. */
export const BACK_SPOTS = [10.95, 11.4];
export const DISH_RETURN_SPOT = { x: 16.3, y: 2.4 };

/** `anchor` pieces hang on the back wall or stand on a table top (drawn from the env atlas `sprite`); they never block walking. */
export interface FurnitureDef { name: string; price: number; attr: number; w: number; h: number; seats?: [number, number][]; floor?: boolean; anchor?: 'wall' | 'table'; sprite?: string }
export const FURNITURE: Record<string, FurnitureDef> = {
  table: { name: 'Café table', price: 40, attr: 2, w: 1, h: 1, seats: [[-0.65, 0.5], [1.65, 0.5]] },
  plant: { name: 'Potted fern', price: 15, attr: 2, w: 0.8, h: 0.8 },
  lamp: { name: 'Floor lamp', price: 25, attr: 2, w: 0.6, h: 0.6 },
  rug: { name: 'Woven rug', price: 30, attr: 3, w: 2.2, h: 1.4, floor: true },
  shelf: { name: 'Bookshelf', price: 70, attr: 4, w: 1.4, h: 0.6 },
  sofa: { name: 'Velvet sofa', price: 90, attr: 5, w: 2, h: 0.9 },
  rugRound: { name: 'Braided round rug', price: 30, attr: 3, w: 2, h: 1.2, floor: true },
  rugRunner: { name: 'Runner rug', price: 25, attr: 2, w: 3, h: 0.8, floor: true },
  coffeeTable: { name: 'Coffee table', price: 30, attr: 2, w: 1.4, h: 0.7 },
  // library
  armchair: { name: 'Wingback armchair', price: 45, attr: 3, w: 0.9, h: 0.8 },
  readingDesk: { name: 'Reading desk', price: 80, attr: 4, w: 2.6, h: 1, seats: [[-0.65, 0.5], [3.25, 0.5]] },
  chesterfield: { name: 'Chesterfield sofa', price: 110, attr: 5, w: 2.8, h: 0.9 },
  globe: { name: 'Antique globe', price: 35, attr: 2, w: 0.7, h: 0.6 },
  cardCatalog: { name: 'Card catalog', price: 55, attr: 3, w: 1.2, h: 0.6 },
  bookCart: { name: 'Book cart', price: 30, attr: 2, w: 1.2, h: 0.6 },
  libraryRug: { name: 'Persian rug', price: 60, attr: 4, w: 6, h: 2, floor: true },
  // boardgame café
  gameTable: { name: 'Game table', price: 55, attr: 3, w: 1.6, h: 1.2, seats: [[-0.65, 0.6], [2.25, 0.6]] },
  gameShelf: { name: 'Board game shelf', price: 70, attr: 4, w: 1.5, h: 0.6 },
  beanbag: { name: 'Beanbag', price: 20, attr: 2, w: 0.9, h: 0.8 },
  arcade: { name: 'Arcade cabinet', price: 120, attr: 6, w: 0.9, h: 0.7 },
  // study lounge
  studyDesk: { name: 'Study desk', price: 65, attr: 3, w: 1.4, h: 0.8, seats: [[-0.65, 0.4], [2.05, 0.4]] },
  studyPod: { name: 'Study pod', price: 110, attr: 5, w: 1.8, h: 1.1 },
  whiteboard: { name: 'Whiteboard', price: 40, attr: 2, w: 1.6, h: 0.4 },
  vending: { name: 'Vending machine', price: 100, attr: 4, w: 1.2, h: 0.7 },
  // climbing gym
  crashMat: { name: 'Crash mat', price: 35, attr: 2, w: 3.6, h: 1.8, floor: true },
  boulder: { name: 'Bouldering block', price: 150, attr: 6, w: 2, h: 1.2 },
  holdBin: { name: 'Bin of climbing holds', price: 25, attr: 2, w: 0.9, h: 0.7 },
  gymBench: { name: 'Gym bench', price: 30, attr: 2, w: 2.4, h: 0.7 },
  shoeRack: { name: 'Climbing shoe rack', price: 25, attr: 2, w: 1.4, h: 0.5 },
  waterCooler: { name: 'Water cooler', price: 30, attr: 2, w: 0.7, h: 0.6 },
  // more board games
  chessTable: { name: 'Chess table', price: 60, attr: 3, w: 1.6, h: 1.2, seats: [[-0.65, 0.6], [2.25, 0.6]] },
  cardTable: { name: 'Card game table', price: 50, attr: 3, w: 1.6, h: 1.2, seats: [[-0.65, 0.6], [2.25, 0.6]] },
  jengaTable: { name: 'Block tower table', price: 50, attr: 3, w: 1.6, h: 1.2, seats: [[-0.65, 0.6], [2.25, 0.6]] },
  puzzleTable: { name: 'Jigsaw puzzle table', price: 55, attr: 3, w: 1.6, h: 1.2, seats: [[-0.65, 0.6], [2.25, 0.6]] },
  goTable: { name: 'Go board table', price: 60, attr: 3, w: 1.6, h: 1.2, seats: [[-0.65, 0.6], [2.25, 0.6]] },
  // plants
  monstera: { name: 'Monstera', price: 25, attr: 3, w: 0.9, h: 0.8 },
  cactus: { name: 'Cactus pot', price: 12, attr: 1, w: 0.6, h: 0.6 },
  fiddleFig: { name: 'Fiddle-leaf fig', price: 40, attr: 3, w: 1, h: 0.9 },
  plantStand: { name: 'Plant stand', price: 35, attr: 3, w: 1.2, h: 0.6 },
  planterBox: { name: 'Flower planter', price: 30, attr: 3, w: 2, h: 0.6 },
  // cozy extras
  fireplace: { name: 'Fireplace', price: 140, attr: 6, w: 2, h: 0.7 },
  piano: { name: 'Upright piano', price: 160, attr: 6, w: 1.8, h: 0.8 },
  floorCushion: { name: 'Floor cushion', price: 15, attr: 1, w: 0.8, h: 0.8 },
  catBed: { name: 'Café cat (with bed)', price: 80, attr: 5, w: 0.9, h: 0.7 },
  // on the wall
  framePrint: { name: 'Framed print', price: 20, attr: 2, w: 1, h: 0.3, anchor: 'wall', sprite: 'frame/0' },
  frameLandscape: { name: 'Landscape painting', price: 25, attr: 2, w: 1, h: 0.3, anchor: 'wall', sprite: 'frame/1' },
  wallClock: { name: 'Wall clock', price: 20, attr: 1, w: 0.6, h: 0.3, anchor: 'wall', sprite: 'clock' },
  sconce: { name: 'Wall sconce', price: 18, attr: 1, w: 0.4, h: 0.3, anchor: 'wall', sprite: 'sconce' },
  jarShelf: { name: 'Shelf of jars', price: 40, attr: 3, w: 3.2, h: 0.3, anchor: 'wall', sprite: 'shelfJars' },
  // on a table
  tablePlant: { name: 'Little table plant', price: 8, attr: 1, w: 0.5, h: 0.4, anchor: 'table', sprite: 'plantSmall' },
  deskLamp: { name: "Banker's lamp", price: 15, attr: 1, w: 0.5, h: 0.4, anchor: 'table', sprite: 'greenLamp' },
};
/** Pieces with a top you can stand a table-anchored piece on. */
export const surface = (kind: string) => !!FURNITURE[kind]?.seats || kind === 'coffeeTable';
/** Wall pieces sit with their bottom edge between these rows (the back wall's face runs from -2.5 to 1). */
export const WALL_BAND = { top: -1, bottom: 0.9 };

/** Who a guest is: drawn from their seed so server and clients agree with nothing extra on the wire. */
export const PERSONAS = ['student', 'office', 'builder', 'nurse', 'local', 'runner'] as const;
export type Persona = (typeof PERSONAS)[number];
export const persona = (seed: number): Persona => PERSONAS[Math.floor(seed / 7) % PERSONAS.length];
const TOGO: Record<Persona, number> = { student: 15, office: 55, builder: 65, nurse: 50, local: 10, runner: 75 };
/** Grabbing a coffee and heading straight back out. */
export const togo = (seed: number) => Math.floor(seed / 131) % 100 < TOGO[persona(seed)];

export const hasStation = (s: State, k: StationKind) => (k !== 'dishReturn' || s.upgrades.includes('dishReturn')) && !(s.vs && k === 'sink'); // VS bars do no dishes
type Placed = { kind: string; x: number; y: number; rot?: number };
export const furnRect = (f: Placed): Rect => {
  const d = FURNITURE[f.kind], odd = !d.anchor && (f.rot ?? 0) % 2 === 1;
  return { x: f.x, y: f.y, w: odd ? d.h : d.w, h: odd ? d.w : d.h };
};
/** A piece's chairs, turned with it: each seat's spot, and the way someone sitting there faces (towards the table). */
export function seatSpots(f: Placed): { x: number; y: number; dir: Dir }[] {
  const d = FURNITURE[f.kind], r = furnRect(f), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  return (d.seats ?? []).map(([dx, dy]) => {
    let u = dx - d.w / 2, v = dy - d.h / 2;
    for (let i = 0; i < (f.rot ?? 0) % 4; i++) [u, v] = [-v, u];
    const dir: Dir = Math.abs(u) > Math.abs(v) ? (u > 0 ? 1 : 2) : v > 0 ? 3 : 0;
    return { x: cx + u, y: cy + v, dir };
  });
}

export function solids(s: State, zone: ZoneId): Rect[] {
  const out = s.furniture.filter((f) => f.zone === zone && !FURNITURE[f.kind].floor && !FURNITURE[f.kind].anchor).map(furnRect);
  if (zone === 'cafe') {
    out.push(COUNTER, ...BACK);
    for (const st of STATIONS) if (hasStation(s, st.kind)) out.push(st.r);
  }
  return out.concat(ZONES[zone].solids);
}

/** The nook's built-in sofas: two seats each, facing their coffee table. */
const NOOK_SEATS = ZONES.cafe.solids.slice(0, 2).flatMap((sofa, i) => [0.55, 1.45].map((dx, j) => {
  const table = ZONES.cafe.solids[i + 2];
  return { key: `nook:${i * 2 + j}`, x: sofa.x + dx, y: sofa.y + sofa.h + 0.05, mug: { x: table.x + 0.4 + j * 0.6, y: table.y + 0.3 }, dir: 0 as Dir };
}));
/** The window booths: one seat on each bench, facing across the table; `via` is the aisle spot you slide in from. */
const BOOTH_SEATS = BOOTHS.flatMap((x, i) => [
  { key: `booth:${i * 2}`, x: x + 0.7, y: 13.75, mug: { x: x + 1.05, y: 13.6 }, dir: 2 as Dir, via: { x: x + 0.7, y: 12.3 } },
  { key: `booth:${i * 2 + 1}`, x: x + 1.8, y: 13.75, mug: { x: x + 1.45, y: 13.6 }, dir: 1 as Dir, via: { x: x + 1.8, y: 12.3 } },
]);
/** Seats that come with the room (no chair drawn for them). */
export const builtInSeat = (key: string) => key.startsWith('nook:') || key.startsWith('booth:');

/** Seats you can take in a zone: the café's furniture, or the street's bistro chairs and benches. */
export const zoneSeats = (s: State, zone: ZoneId) => zone === 'cafe' ? seats(s) : zone === 'street' ? STREET_SEATS : [];

/** Is this seat held by a guest or by a player other than `by`? */
export const seatTaken = (s: State, key: string, by?: string) =>
  s.guests.some((g) => g.seat === key) || Object.entries(s.players).some(([id, p]) => id !== by && p.online && p.seat === key);

export function seats(s: State) {
  const out: { key: string; x: number; y: number; mug: { x: number; y: number }; dir?: Dir; via?: { x: number; y: number } }[] = [...NOOK_SEATS, ...BOOTH_SEATS];
  for (const f of s.furniture) {
    const d = FURNITURE[f.kind];
    if (f.zone !== 'cafe' || !d.seats) continue;
    const r = furnRect(f), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    seatSpots(f).forEach((p, i) => out.push({
      key: `${f.id}:${i}`, x: p.x, y: p.y, dir: p.dir,
      mug: { x: cx + (p.x - cx) * 0.25, y: cy + (p.y - cy) * 0.25 - 0.15 },
    }));
  }
  return out;
}

export function cleanliness(s: State) {
  return Math.max(0.5, 1 - 0.04 * s.stains.length - 0.03 * s.mugs.length - 0.02 * s.st.sink.n);
}

export const unlocked = (s: State, z: ZoneId) => !(z in THEMED) || s.upgrades.includes(`zone:${z}`);

export function attraction(s: State) {
  const decor = s.furniture.reduce((a, f) => a + FURNITURE[f.kind].attr, 0);
  const rooms = (Object.keys(THEMED) as Themed[]).reduce((a, z) => a + (unlocked(s, z) ? THEMED[z].attr : 0), 0);
  return Math.round((8 + decor + rooms) * cleanliness(s));
}

export const drinkFor = (parts: string[]) =>
  Object.keys(DRINKS).find((k) => DRINKS[k].parts.length === parts.length && DRINKS[k].parts.every((p) => parts.includes(p))) ?? null;

/** The station an add-on (or 'tea') goes in at; undefined for anything else. */
export const addonAt = (a: string) => (Object.keys(HOTKEYS) as StationKind[]).find((k) => HOTKEYS[k]!.includes(a));
/** What Shift+N means standing at `p`: the Nth thing on the nearest station that has hotkeys. */
export function hotkey(p: { x: number; y: number }, n: number) {
  const d = (r: Rect) => distToRect(r, p.x, p.y);
  const near = STATIONS.filter((x) => HOTKEYS[x.kind] && d(x.r) <= REACH).sort((a, b) => d(a.r) - d(b.r))[0];
  return near && HOTKEYS[near.kind]![n - 1];
}
/** Earl Grey: the kettle brews it into an empty cup. */
export function brew(s: State, p: Player) {
  const st = s.st.kettle, cup = p.held?.k === 'cup' ? p.held.parts : null;
  if (st.t > 0 || st.cup || !cup || cup.length || s.inv.tea <= 0 || !s.drinks.some((d) => DRINKS[d].parts.includes('tea'))) return;
  s.inv.tea--; st.cup = cup; p.held = null; start(st, 4);
}
/** Add-ons that some unlocked drink actually uses. */
export const addonsFor = (s: State) => Object.keys(ADDONS).filter((a) => s.drinks.some((d) => DRINKS[d].parts.includes(a)));

export const heldName = (h: Held | null) =>
  !h ? '' : h.k === 'grounds' ? 'Ground coffee' : h.k === 'mugs' ? `${h.n} dirty mug${h.n > 1 ? 's' : ''}` : cupName(h.parts);

export const cupName = (parts: string[]) => (parts.length ? DRINKS[drinkFor(parts) ?? '']?.name ?? parts.map((p) => PART_NAMES[p]).join(' + ') : 'Empty cup');

export interface Target { label: string; x: number; y: number; run: () => string | void }

const REACH = 0.85;

/** Everything the player could do right now, nearest first. Labels starting with "…" are status-only. */
export function targets(s: State, pid: string): Target[] {
  const p = s.players[pid];
  if (!p) return [];
  const h = p.held;
  const out: (Target & { d: number })[] = [];
  const add = (r: Rect, label: string | null, run: () => string | void = () => {}) => {
    const d = distToRect(r, p.x, p.y);
    if (label && d <= REACH) out.push({ label, x: r.x + r.w / 2, y: r.y, run, d });
  };
  for (const e of ZONES[p.zone].exits) {
    const z = e.to as Themed, room = THEMED[z];
    if (!room || unlocked(s, z)) continue;
    add(e.r, s.money >= room.price ? `Unlock ${room.name} ($${room.price})` : `…${room.name}: $${room.price} to unlock`, () => {
      if (s.money < room.price) return;
      s.money -= room.price;
      s.upgrades.push(`zone:${z}`);
      return `🔑 The ${room.name} is open!`;
    });
  }
  if (p.zone === 'street') {
    for (const m of s.strays) if (m.i < STRAY_SPOTS.length && (!h || (h.k === 'mugs' && h.n < 6))) add(strayRect(m.i), 'Pick up stray mug', () => { s.strays = s.strays.filter((x) => x !== m); p.held = { k: 'mugs', n: (h?.k === 'mugs' ? h.n : 0) + 1 }; });
    add({ x: HANGBOARD.x - HANGBOARD.w / 2, y: HANGBOARD.y, w: HANGBOARD.w, h: 0.3 }, 'Do a pull-up', () => '💪 One more rep before the next shift');
  }
  const job = p.zone in THEMED ? jobStep(s, p.zone as Themed) : null;
  if (job) for (const r of jobRects(p.zone as Themed, job)) add(r, job.label, () => advanceJob(s, p.zone as Themed));
  if (p.zone !== 'cafe') return out;
  const cup = h?.k === 'cup' ? h.parts : null;

  for (const { kind, r } of STATIONS) {
    if (!hasStation(s, kind) || (s.vs && r.y > 5)) continue; // a VS bar ends at its counter: no front bin
    const st = s.st[kind];
    const busy = st.t > 0;
    switch (kind) {
      case 'cups':
        if (!h) add(r, s.inv.cups > 0 ? 'Grab a cup' : '…Out of cups — wash mugs or order more', () => { if (s.inv.cups > 0) { s.inv.cups--; p.held = { k: 'cup', parts: [] }; } });
        break;
      case 'grinder':
        if (busy) add(r, '…Grinding');
        else if (st.ready) add(r, h ? null : 'Take ground coffee', () => { st.ready = false; p.held = { k: 'grounds' }; });
        else if (!h) add(r, s.inv.beans > 0 ? 'Grind beans' : '…Out of beans', () => { if (s.inv.beans > 0) { s.inv.beans--; start(st, 3); } });
        break;
      case 'espresso':
        if (busy) add(r, st.cup ? '…Pulling shot' : '…Tamping');
        else if (st.cup) add(r, h ? null : 'Take cup', () => { p.held = { k: 'cup', parts: st.cup! }; st.cup = null; });
        else if (st.n === 0) add(r, h?.k === 'grounds' ? 'Load portafilter' : '…Needs ground coffee', () => { if (h?.k === 'grounds') { st.n = 1; p.held = null; } });
        else if (st.n === 1) add(r, h ? null : 'Tamp the grounds', () => start(st, TAMP_SECS));
        else if (cup && !cup.includes('espresso')) add(r, 'Pull shot into cup', () => { st.cup = cup; p.held = null; start(st, 4); });
        else add(r, '…Tamped — bring an empty cup');
        break;
      case 'steamer': {
        if (busy) add(r, '…Steaming');
        else if (st.cup) add(r, h ? null : 'Take cup', () => { p.held = { k: 'cup', parts: st.cup! }; st.cup = null; });
        else if (cup && !cup.includes('milk')) add(r, s.inv.milk > 0 ? 'Steam milk into cup' : '…Out of milk', () => { if (s.inv.milk > 0) { s.inv.milk--; st.cup = cup; p.held = null; start(st, 3); } });
        else if (cup && !cup.includes('foam') && s.drinks.some((d) => DRINKS[d].parts.includes('foam'))) add(r, 'Froth foam on top', () => { st.cup = cup; p.held = null; start(st, 2.5); });
        break;
      }
      case 'kettle':
      case 'fridge':
      case 'syrup': {
        if (busy) { add(r, '…Brewing'); break; }
        if (st.cup) { add(r, h ? null : 'Take cup', () => { p.held = { k: 'cup', parts: st.cup! }; st.cup = null; }); break; }
        const keys = HOTKEYS[kind]!, on = addonsFor(s), teaOn = s.drinks.some((d) => DRINKS[d].parts.includes('tea'));
        const tea = (a: string) => a === 'tea';
        const here = keys.filter((a) => (tea(a) ? teaOn && cup?.length === 0 : on.includes(a) && !cup?.includes(a)));
        const out = (a: string) => { const u = tea(a) ? 'tea' : ADDONS[a].use; return u && s.inv[u] <= 0 ? ' (out)' : ''; };
        const label = here.map((a) => `[${keys.indexOf(a) + 1}] ${tea(a) ? 'Earl Grey' : ADDONS[a].name}${out(a)}`).join('  ');
        if (cup) add(r, label || (kind !== 'kettle' ? null : teaOn ? '…Needs an empty cup' : '…Not on the menu yet'), () => brew(s, p)); // E brews tea when it's offered
        else if (kind === 'syrup' && here.length) add(r, '…' + here.map((a) => `${ADDONS[a].name} ${s.inv[ADDONS[a].use!]}`).join(' · '));
        break;
      }
      case 'trash':
        if (h) add(r, `Toss ${heldName(h).toLowerCase()}`, () => { if (s.vs && h.k === 'cup') s.vs.discards++; p.held = null; });
        break;
      case 'sink':
        if (h?.k === 'mugs') add(r, 'Drop mugs in sink', () => { st.n += h.n; p.held = null; });
        else if (busy) add(r, '…Washing');
        else if (!h && st.n > 0) add(r, `Wash ${st.n} mug${st.n > 1 ? 's' : ''}`, () => start(st, 1 + st.n * 0.8));
        break;
    }
  }

  const front = s.guests.find((g) => g.st === 'queue' && g.path.length === 0 && sameSpot(g, QUEUE(0)));
  if (front) add(REGISTER, 'Take order', () => takeOrder(s, front));
  if (cup) {
    const d = drinkFor(cup);
    let match: unknown;
    if (s.vs) {
      const v = s.vs, tk = d && v.tickets.find((x) => x.drink === d); // oldest matching ticket
      match = tk;
      add(PICKUP, tk ? `Serve ${DRINKS[d!].name}` : `…No ticket wants ${cupName(cup).toLowerCase()}: set it down or bin it`, () => {
        if (!tk) return;
        v.tickets = v.tickets.filter((x) => x !== tk);
        v.done.push({ id: tk.id, drink: d!, t: s.time });
        p.held = null;
      });
    } else {
      const g = d && s.guests.filter((g) => g.st === 'wait' && g.drink === d).sort((a, b) => a.id - b.id)[0];
      match = g;
      add(PICKUP, g ? `Hand over ${DRINKS[d!].name}` : '…Nobody ordered this', () => { if (g) { p.held = null; return serve(s, g); } });
    }
    // Park the cup on the counter to free your hands; a matching hand-over takes priority.
    const sh = s.vs ? VS_SHELF : SHELF, x = Math.min(sh.x1, Math.max(sh.x0, Math.round(p.x * 2) / 2));
    const handing = match && distToRect(PICKUP, p.x, p.y) <= REACH;
    const onBook = s.vs && x > BOOK.x - 0.3 && x < BOOK.x + BOOK.w + 0.3;
    const front = s.counter.filter((c) => c.y === undefined);
    if (!handing && !onBook && front.length < sh.max &&!front.some((c) => Math.abs(c.x - x) < 0.3))
      add({ x: x - 0.2, y: COUNTER.y, w: 0.4, h: COUNTER.h }, 'Set down cup', () => { s.counter.push({ id: s.nextId++, x, parts: cup }); p.held = null; });
  }
  if (cup) for (const x of BACK_SPOTS) if (!s.counter.some((c) => c.y === BACK[0].y && c.x === x))
    add({ x: x - 0.2, y: BACK[0].y, w: 0.4, h: BACK[0].h }, 'Set down cup', () => { s.counter.push({ id: s.nextId++, x, y: BACK[0].y, parts: cup }); p.held = null; });
  for (const c of s.counter) if (!h) add({ x: c.x - 0.2, y: c.y ?? COUNTER.y, w: 0.4, h: COUNTER.h }, `Pick up ${cupName(c.parts).toLowerCase()}`, () => {
    s.counter = s.counter.filter((x) => x !== c);
    p.held = { k: 'cup', parts: c.parts };
  });
  for (const m of s.mugs) if (!h || (h.k === 'mugs' && h.n < 6)) add({ x: m.x, y: m.y, w: 0, h: 0 }, 'Pick up mug', () => {
    s.mugs = s.mugs.filter((x) => x !== m);
    p.held = { k: 'mugs', n: (h?.k === 'mugs' ? h.n : 0) + 1 };
  });
  for (const b of s.boxes) if (!h) add({ x: b.x - 0.3, y: b.y - 0.3, w: 0.6, h: 0.6 }, `Unpack ${b.qty} ${b.item}`, () => {
    s.inv[b.item] += b.qty;
    s.boxes = s.boxes.filter((x) => x !== b);
  });
  if (!s.vs) add(TABLET, TABLET_LABEL); // client opens the tablet panel; nothing to do server-side
  add(BOOK, BOOK_LABEL); // likewise the recipe book
  for (const st of s.stains) if (!h) add({ x: st.x, y: st.y, w: 0, h: 0 }, 'Scrub stain', () => { s.stains = s.stains.filter((x) => x !== st); });

  return out.sort((a, b) => a.d - b.d);
}

/** The action E would perform (the nearest actionable target). */
export const SLOTS = 4;

export function target(s: State, pid: string): Target | null {
  const all = targets(s, pid);
  return all.find((t) => !t.label.startsWith('…')) ?? stashAndPick(s, pid) ?? all[0] ?? null;
}

const PICKUPS = /^(Grab a cup|Take (cup|ground coffee)|Pick up )/;
/** Hands full but there's something to pick up: tuck what you hold into the next free hotbar slot, then take it. */
function stashAndPick(s: State, pid: string): Target | null {
  const p = s.players[pid], held = p?.held;
  if (!held) return null;
  const bag = p.bag ?? [];
  const free = [...Array(SLOTS).keys()].find((i) => i !== (p.slot ?? 0) && !bag[i]);
  if (free === undefined) return null;
  p.held = null; // look around as if empty-handed; the closures below capture that
  const t = targets(s, pid).find((x) => PICKUPS.test(x.label));
  p.held = held;
  return t ? { ...t, label: `${t.label} (stash in slot ${free + 1})`, run: () => { (p.bag ??= Array(SLOTS).fill(null))[free] = p.held; p.held = null; return t.run(); } } : null;
}

const sameSpot = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y) < 0.15;

export const TAMP_SECS = 1.5;

function start(st: { t: number; dur: number }, secs: number) {
  st.t = st.dur = secs;
}

export function takeOrder(s: State, g: State['guests'][number]) {
  g.drink = s.drinks[Math.floor(Math.random() * s.drinks.length)];
  g.st = 'wait';
  g.t = 0;
  g.seat = null;
  return `Order: ${DRINKS[g.drink].name}`;
}

export function serve(s: State, g: State['guests'][number]) {
  const d = DRINKS[g.drink!];
  const tip = Math.round(d.price * Math.min(0.5, attraction(s) / 200) * 100) / 100;
  s.money += d.price + tip;
  s.revenue += d.price;
  // Find a seat to enjoy it at; with none free they take it to go (no mug left behind).
  const taken = new Set([...s.guests.map((x) => x.seat), ...Object.values(s.players).map((p) => p.seat)]);
  const seat = togo(g.seed) ? undefined : seats(s).find((x) => x.key === g.seat || !taken.has(x.key));
  g.togo = !seat;
  g.seat = seat?.key ?? null;
  g.st = seat ? 'drink' : 'leave';
  g.path = seat ? [...route(g, seat.via ?? seat), ...(seat.via ? [{ x: seat.x, y: seat.y }] : [])] : [...route(g, DOOR), OUTSIDE];
  g.t = 18 + Math.random() * 10;
  return `+$${(d.price + tip).toFixed(2)}${tip ? ' (incl. tip)' : ''}`;
}

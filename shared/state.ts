// Game state shared by the CafeRoom Durable Object (authoritative) and the client (renders it).
import { DRINKS } from './cafe.ts';

export type Dir = 0 | 1 | 2 | 3; // down, left, right, up
export type ZoneId = 'street' | 'cafe' | 'library' | 'boardgame' | 'lounge' | 'gym' | 'florist' | 'staff' | 'storage';

export interface Look { skin: string; hair: string; style: number; shirt: string; pants: string; fit: number }

export interface Player {
  name: string;
  look: Look;
  x: number;
  y: number;
  zone: ZoneId;
  dir: Dir;
  online: boolean;
  held: Held | null;
  /** Hotbar: `held` is always the active slot; `bag` holds the other slots (bag[slot] stays null). */
  bag?: (Held | null)[];
  slot?: number;
  /** Seat key (see seats()) while sitting; guests and other players won't take it. */
  seat?: string | null;
}

/** A cup's `parts` are the ingredients added so far, in any order (see DRINKS). */
export type Held = { k: 'cup'; parts: string[] } | { k: 'grounds' } | { k: 'mugs'; n: number };

export type Supply = 'beans' | 'milk' | 'choc' | 'vanilla' | 'caramel' | 'matcha' | 'cups' | 'tea' | 'chai';
export type StationKind = 'cups' | 'grinder' | 'espresso' | 'steamer' | 'fridge' | 'trash' | 'sink' | 'dishReturn' | 'kettle' | 'syrup';

/** One shape for every station: a timer, an optional cup sitting in it, and a counter. */
export interface Station { t: number; dur: number; cup: string[] | null; n: number; ready: boolean }

export interface Guest {
  id: number;
  seed: number; // appearance
  x: number;
  y: number;
  path: { x: number; y: number }[];
  st: 'queue' | 'wait' | 'drink' | 'leave';
  drink: string | null;
  seat: string | null;
  t: number; // patience / drinking timer
  /** Took their drink with them instead of sitting down. */
  togo?: boolean;
}

/** `rot` is quarter turns clockwise (0–3); odd turns swap the footprint's width and depth. */
export interface Furniture { id: number; kind: string; x: number; y: number; zone: ZoneId; rot?: number }

export type Job =
  | { k: 'order' | 'wash' | 'sink' | 'idle' | 'wipe'; x: number; y: number; secs: number }
  | { k: 'serve'; x: number; y: number; secs: number; drink: string }
  | { k: 'mug' | 'stain'; x: number; y: number; secs: number; id: number }
  | { k: 'carry'; x: number; y: number; secs: number; part?: string };

/** Hired help: walks a list of jobs, one at a time, at a gentle pace. */
export interface Worker { id: number; kind: 'barista' | 'cleaner'; seed: number; x: number; y: number; path: { x: number; y: number }[]; todo: Job[]; t: number; held: Held | null }

export interface State {
  v: 1;
  time: number; // seconds of café time played
  money: number;
  revenue: number;
  players: Record<string, Player>;
  inv: Record<Supply, number>;
  drinks: string[];
  upgrades: string[];
  st: Record<StationKind, Station>;
  guests: Guest[];
  mugs: { id: number; x: number; y: number }[];
  /** Mugs to-go customers left out on campus benches and ledges (index into STRAY_SPOTS). */
  strays: { id: number; i: number }[];
  /** Cups players set down on the front counter to free their hands. */
  counter: { id: number; x: number; y?: number; parts: string[] }[];
  stains: { id: number; x: number; y: number }[];
  furniture: Furniture[];
  /** Furniture kinds picked up into storage, ready to be placed again for free. */
  stored: string[];
  deliveries: { id: number; item: Supply; qty: number; eta: number; auto: boolean }[];
  boxes: { id: number; item: Supply; qty: number; x: number; y: number }[];
  autoRestock: boolean;
  /** Storefront look, shared by everyone: indexes into FACADE's option lists. */
  facade: { paint: number; awning: number; patio: number };
  /** Floor picked per indoor room: index into FLOORS (missing = the room's own floor). */
  floors: Partial<Record<ZoneId, number>>;
  workers: Worker[];
  /** Staff kinds sent on a break so players do that work themselves; they stand at their usual spot. */
  resting: Worker['kind'][];
  spawnT: number;
  nextId: number;
  /** v3 room jobs (shared/rooms.ts): per room, the step it's waiting on (-1 = quiet until `due`). Missing in older saves. */
  jobs?: Partial<Record<Exclude<ZoneId, 'street' | 'cafe' | 'staff' | 'storage'>, { step: number; due: number }>>;
  /** Baristas this room seats, set by whoever opened it (see capOf in sim.ts). */
  cap?: number;
  /** The café's name, set by whoever opened it; shown in the café select. */
  title?: string;
  /** The `TEST` room: endless money and stock for trying things out. */
  test?: boolean;
  /** Barista VS: this State is one racer's bar (see shared/vs.ts). Tickets stand in for guests. */
  vs?: Bench;
}

/** A VS bar's order rail: open tickets (oldest first), what was served off them, and cups binned. */
export interface Bench { tickets: { id: number; drink: string; at: number }[]; done: { id: number; drink: string; t: number }[]; discards: number }

const station = (): Station => ({ t: 0, dur: 0, cup: null, n: 0, ready: false });
const KINDS: StationKind[] = ['cups', 'grinder', 'espresso', 'steamer', 'fridge', 'trash', 'sink', 'dishReturn', 'kettle', 'syrup'];

export const newState = (): State => ({
  v: 1, time: 0, money: 30, revenue: 0, players: {},
  inv: { beans: 20, milk: 15, choc: 4, vanilla: 4, caramel: 4, matcha: 6, cups: 20, tea: 8, chai: 6 },
  drinks: ['espresso', 'latte'],
  upgrades: [],
  st: Object.fromEntries(KINDS.map((k) => [k, station()])) as Record<StationKind, Station>,
  guests: [], mugs: [], strays: [], counter: [], stains: [],
  furniture: [
    // v3 café starter sets (sell them, or swap in upgrades): the bistro between the planter and the booths…
    { id: 1, kind: 'table', x: 6.3, y: 7.3, zone: 'cafe' },
    { id: 2, kind: 'table', x: 10.1, y: 7.3, zone: 'cafe' },
    { id: 3, kind: 'table', x: 6.3, y: 9.8, zone: 'cafe' },
    { id: 4, kind: 'table', x: 10.1, y: 9.8, zone: 'cafe' },
    { id: 5, kind: 'plant', x: 21.8, y: 6.2, zone: 'cafe' },
    // …and the window lounge by the wash-up, with room left to buy into
    { id: 6, kind: 'armchair', x: 14.2, y: 6.4, zone: 'cafe' },
    { id: 7, kind: 'armchair', x: 16.4, y: 6.4, zone: 'cafe' },
    { id: 8, kind: 'lamp', x: 15.55, y: 6.5, zone: 'cafe' },
  ],
  stored: [], deliveries: [], boxes: [], autoRestock: false, workers: [], resting: [], facade: { paint: 0, awning: 0, patio: 0 }, floors: {},
  spawnT: 5, nextId: 10,
});

/** Saved rooms predate newer fields; top-level defaults fill them in. */
export const loadState = (raw: Partial<State> | null): State => {
  const d = newState();
  // supplies and stations added since the save was made start fresh; everything else keeps its saved value
  // and recipes since taken off the menu are dropped
  // one shared "syrup" stock became a bottle per flavour: each starts with what the shared stock had, in transit included
  const old = raw as (Partial<State> & { inv?: { syrup?: number } }) | null;
  const legacy = (xs?: { item: string; qty: number }[]) => (xs ?? []).filter((x) => x.item === 'syrup').reduce((a, x) => a + x.qty, 0);
  const syrup = old?.inv?.syrup === undefined ? null : old.inv.syrup + legacy(old.deliveries) + legacy(old.boxes);
  const inv = { ...d.inv, ...raw?.inv, ...(syrup === null ? {} : { choc: syrup, vanilla: syrup, caramel: syrup }) };
  delete (inv as Record<string, number>).syrup;
  const isSupply = (x: { item: string }) => Object.hasOwn(d.inv, x.item);
  return { ...d, ...raw, inv, deliveries: (raw?.deliveries ?? d.deliveries).filter(isSupply), boxes: (raw?.boxes ?? d.boxes).filter(isSupply), st: { ...d.st, ...raw?.st }, drinks: (raw?.drinks ?? d.drinks).filter((k) => Object.hasOwn(DRINKS, k)) };
};

/** Storefront options (the street renderer recolours the café front, awnings and patio to match). */
export const FACADE = {
  paint: ['Forest green', 'Navy', 'Oxblood', 'Mustard', 'Charcoal'],
  awning: ['Red stripe', 'Green stripe', 'Navy stripe', 'Mustard stripe'],
  patio: ['Bistro sets', 'Benches & flowers'],
};
/** Flooring anyone can lay in any indoor room; 0 keeps the room's own. The client maps each to a floor tile. */
export const FLOORS = ['Room default', 'Oak herringbone', 'Walnut herringbone', 'Green & cream tile', 'Terracotta tile', 'Marble', 'Library boards', 'Lounge carpet', 'Wide oak planks', 'Pale ash planks', 'Slate flags'];
/** Emotes anyone can pop over their head (Z X C F); relayed, never saved. */
export const EMOTES = ['👋', '❤️', '😄', '☕'];
export const SKINS = ['#f6d3b3', '#e8b48c', '#c98d5e', '#9a6440', '#6b4226'];
export const HAIRS = ['#2b1d16', '#5a3420', '#a0612f', '#e3b25a', '#c94f3b', '#6f6a7a', '#3f6fb3'];
export const SHIRTS = ['#c8553d', '#3f7f6e', '#e0a43a', '#5b6fb5', '#9b5d9a', '#f2ede1', '#2f3a3f'];
export const PANTS = ['#2e3b55', '#4a3a2c', '#5e6b45', '#262226', '#8a8f99'];
export const HAIR_STYLES = ['Short', 'Long', 'Bun', 'Spiky', 'Beanie', 'Cap', 'Slick', 'Ponytail', 'Pigtails', 'Bow'];
/** Bottoms: a skirt takes the pants colour, a dress takes the shirt colour. */
export const FITS = ['Pants', 'Skirt', 'Dress'];

export const randomLook = (r = Math.random): Look => ({
  skin: pick(SKINS, r), hair: pick(HAIRS, r), style: Math.floor(r() * HAIR_STYLES.length),
  shirt: pick(SHIRTS, r), pants: pick(PANTS, r), fit: Math.floor(r() * FITS.length),
});

export const pick = <T>(a: readonly T[], r = Math.random): T => a[Math.floor(r() * a.length)];

export const ROOM_RE = /^[A-Z0-9]{4,6}$/;
/** A room code from whatever was pasted: a bare code or a whole invite link (?room= / ?vs=). '' when there is none. */
export function parseCode(v: string): string {
  const tidy = (c: string) => c.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 6);
  try { const u = new URL(v.trim()); return tidy(u.searchParams.get('room') ?? u.searchParams.get('vs') ?? ''); } catch { return tidy(v); }
}

const COLOR_RE = /^#[0-9a-f]{6}$/i;

// Trust boundary: everything a client sends about itself goes through here.
export function cleanLook(l: any): Look {
  const c = (v: unknown, d: string) => (typeof v === 'string' && COLOR_RE.test(v) ? v : d);
  const style = Number(l?.style), fit = Number(l?.fit);
  return {
    skin: c(l?.skin, SKINS[0]), hair: c(l?.hair, HAIRS[0]), shirt: c(l?.shirt, SHIRTS[0]), pants: c(l?.pants, PANTS[0]),
    style: Number.isInteger(style) && style >= 0 && style < HAIR_STYLES.length ? style : 0,
    fit: Number.isInteger(fit) && fit >= 0 && fit < FITS.length ? fit : 0,
  };
}

export const cleanTitle = (n: unknown) => (typeof n === 'string' ? n.replace(/[^p{L}p{N} _'’&.!-]/gu, '').trim().slice(0, 24) : '');
export const cleanName = (n: unknown) => (typeof n === 'string' ? n.replace(/[^\p{L}\p{N} _'-]/gu, '').trim().slice(0, 16) : '') || 'Barista';

export const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

// Wire protocol
export type ClientMsg =
  | { t: 'hello'; id: string; name: string; look: Look; cap?: number; title?: string } // cap, title: only honoured when opening a brand-new room
  | { t: 'pos'; x: number; y: number; zone: ZoneId; dir: Dir; moving: boolean }
  | { t: 'use' }
  | { t: 'addon'; k: string }
  | { t: 'order'; item: string }
  | { t: 'auto'; on: boolean }
  | { t: 'place'; kind: string; x: number; y: number; zone: ZoneId; stored?: boolean; rot?: number }
  | { t: 'sell'; id: number }
  | { t: 'store'; id: number }
  | { t: 'hire'; kind: string }
  | { t: 'rest'; kind: string; on: boolean }
  | { t: 'upgrade'; k: string }
  | { t: 'reset' }
  | { t: 'slot'; i: number }
  | { t: 'sit'; key: string | null }
  | { t: 'facade'; k: keyof typeof FACADE; v: number }
  | { t: 'floor'; zone: ZoneId; v: number }
  | { t: 'emote'; k: string };

export type ServerMsg =
  | { t: 'welcome'; id: string; s: State }
  | { t: 's'; s: State }
  | { t: 'p'; id: string; x: number; y: number; zone: ZoneId; dir: Dir; moving: boolean }
  | { t: 'toast'; msg: string }
  | { t: 'emote'; id: string; k: string }
  | { t: 'full'; cap?: number };

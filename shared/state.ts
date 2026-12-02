// Game state shared by the CafeRoom Durable Object (authoritative) and the client (renders it).

export type Dir = 0 | 1 | 2 | 3; // down, left, right, up
export type ZoneId = 'street' | 'cafe';

export interface Look { skin: string; hair: string; style: number; shirt: string; pants: string }

export interface Player {
  name: string;
  look: Look;
  x: number;
  y: number;
  zone: ZoneId;
  dir: Dir;
  online: boolean;
}

export interface State {
  v: 1;
  time: number; // seconds of café time played
  money: number;
  players: Record<string, Player>;
}

export const newState = (): State => ({ v: 1, time: 0, money: 30, players: {} });

/** Saved rooms predate newer fields; top-level defaults fill them in. */
export const loadState = (raw: Partial<State> | null): State => ({ ...newState(), ...raw });

export const SKINS = ['#f6d3b3', '#e8b48c', '#c98d5e', '#9a6440', '#6b4226'];
export const HAIRS = ['#2b1d16', '#5a3420', '#a0612f', '#e3b25a', '#c94f3b', '#6f6a7a', '#3f6fb3'];
export const SHIRTS = ['#c8553d', '#3f7f6e', '#e0a43a', '#5b6fb5', '#9b5d9a', '#f2ede1', '#2f3a3f'];
export const PANTS = ['#2e3b55', '#4a3a2c', '#5e6b45', '#262226', '#8a8f99'];
export const HAIR_STYLES = ['Short', 'Long', 'Bun', 'Spiky', 'Beanie'];

export const randomLook = (r = Math.random): Look => ({
  skin: pick(SKINS, r), hair: pick(HAIRS, r), style: Math.floor(r() * HAIR_STYLES.length),
  shirt: pick(SHIRTS, r), pants: pick(PANTS, r),
});

export const pick = <T>(a: readonly T[], r = Math.random): T => a[Math.floor(r() * a.length)];

export const ROOM_RE = /^[A-Z0-9]{4,6}$/;

const COLOR_RE = /^#[0-9a-f]{6}$/i;

// Trust boundary: everything a client sends about itself goes through here.
export function cleanLook(l: any): Look {
  const c = (v: unknown, d: string) => (typeof v === 'string' && COLOR_RE.test(v) ? v : d);
  const style = Number(l?.style);
  return {
    skin: c(l?.skin, SKINS[0]), hair: c(l?.hair, HAIRS[0]), shirt: c(l?.shirt, SHIRTS[0]), pants: c(l?.pants, PANTS[0]),
    style: Number.isInteger(style) && style >= 0 && style < HAIR_STYLES.length ? style : 0,
  };
}

export const cleanName = (n: unknown) => (typeof n === 'string' ? n.replace(/[^\p{L}\p{N} _'-]/gu, '').trim().slice(0, 16) : '') || 'Barista';

export const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

// Wire protocol
export type ClientMsg =
  | { t: 'hello'; id: string; name: string; look: Look }
  | { t: 'pos'; x: number; y: number; zone: ZoneId; dir: Dir; moving: boolean };

export type ServerMsg =
  | { t: 'welcome'; id: string; s: State }
  | { t: 's'; s: State }
  | { t: 'p'; id: string; x: number; y: number; zone: ZoneId; dir: Dir; moving: boolean }
  | { t: 'toast'; msg: string }
  | { t: 'full' };

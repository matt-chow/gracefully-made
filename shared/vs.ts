// Barista VS: a timed free-for-all. Each racer gets an identical bar, which is an ordinary café State with a `vs` bench,
// so every station, recipe and timer is the co-op engine's. This module holds the match around those bars: phases
// and the authoritative clock, seeded order streams, scoring, best-of series and the disconnect pause.
// Pure functions: the VsRoom Durable Object and local practice both drive it.
import { ADDONS, addonAt, DRINKS, PICKUP, STATIONS, targets } from './cafe.ts';
import { act as cafeAct, stepStations, SLOTS, type Fx } from './sim.ts';
import { cleanLook, cleanName, newState, type Dir, type Look, type State } from './state.ts';
import type { Rect, Zone } from './world.ts';

/** Bump when anything that changes a score changes: challenge codes and records are kept per rules version. */
export const RULES = 1;

// ───────── one bar ─────────
/** A bar is the café's working strip: back counter to front counter, cups shelf to the end bin. */
export const BAR_W = 13;
const WALK: Rect = { x: 1, y: 1.4, w: 11.4, h: 3 };
export const BAR_ZONE: Zone = { w: BAR_W, h: 5, walk: WALK, solids: [{ x: 1, y: 1, w: 10.6, h: 0.9 }, { x: 11.6, y: 1, w: 1, h: 0.9 }, { x: 1, y: 4, w: 10.6, h: 0.9 }, { x: 11.6, y: 4, w: 1, h: 0.9 }], exits: [] };
export const BAR_SPAWN = { x: 6.5, y: 3 };
export const PLAYER_SPEED = 4.2; // tiles/s; the client walks at this, the workload bot assumes it
export const MAX_RACERS = 4;
export const TICKETS = 3;

function newBar(pid: string, name: string, look: Look): State {
  const s = newState();
  s.furniture = [];
  s.drinks = Object.keys(DRINKS); // every machine and add-on works; the pool only limits what's ordered
  s.inv = Object.fromEntries(Object.keys(s.inv).map((k) => [k, 99])) as State['inv'];
  s.vs = { tickets: [], done: [], discards: 0 };
  s.players[pid] = { name, look, ...BAR_SPAWN, zone: 'cafe', dir: 3, online: true, held: null, bag: Array(SLOTS).fill(null), slot: 0 };
  return s;
}

// ───────── workload, measured on the real sim ─────────
/** One key press: a beat to read the prompt and act. */
const TAP = 0.3;
const STEP = 0.05;
const spot = (kind: string) => {
  const r = kind === 'pickup' ? PICKUP : STATIONS.find((x) => x.kind === kind && x.r.y < 5)!.r;
  return { x: r.x + r.w / 2, y: kind === 'pickup' ? 3.4 : 2.4 };
};

/** Seconds a steady barista takes to make one `drink` from an empty bar and serve it: walking, every press and
 *  every machine wait, as the sim runs them. The run is sequential (it waits on each machine rather than doing
 *  something else meanwhile), which prices drinks by their critical path. */
export function measure(drink: string): number {
  const s = newBar('bot', 'Bot', cleanLook({}));
  s.vs!.tickets.push({ id: 1, drink, at: 0 });
  const p = s.players.bot;
  let t = 0;
  const wait = (secs: number) => { for (let u = 0; u < secs - 1e-9; u += STEP) { stepStations(s, STEP); s.time += STEP; t += STEP; } };
  const go = (kind: string) => { const q = spot(kind); wait(Math.hypot(q.x - p.x, q.y - p.y) / PLAYER_SPEED); Object.assign(p, q); };
  const use = (kind: string, label: string) => {
    go(kind);
    for (let n = 0; ; n++) {
      const x = targets(s, 'bot').find((x) => x.label === label);
      if (x) { x.run(); wait(TAP); return; }
      if (n > 400) throw new Error(`bot stuck on "${label}" for ${drink}`);
      wait(STEP);
    }
  };
  const parts = DRINKS[drink].parts;
  if (parts.includes('espresso')) {
    use('grinder', 'Grind beans'); use('grinder', 'Take ground coffee');
    use('espresso', 'Load portafilter'); use('espresso', 'Tamp the grounds');
    use('cups', 'Grab a cup'); use('espresso', 'Pull shot into cup'); use('espresso', 'Take cup');
  } else use('cups', 'Grab a cup');
  if (parts.includes('tea')) { go('kettle'); cafeAct(s, 'bot', { t: 'addon', k: 'tea' }, { toasts: [] }); wait(TAP); use('kettle', 'Take cup'); }
  for (const a of parts.filter((x) => x in ADDONS)) {
    go(addonAt(a)!);
    cafeAct(s, 'bot', { t: 'addon', k: a }, { toasts: [] });
    wait(TAP);
  }
  if (parts.includes('milk')) { use('steamer', 'Steam milk into cup'); use('steamer', 'Take cup'); }
  if (parts.includes('foam')) { use('steamer', 'Froth foam on top'); use('steamer', 'Take cup'); }
  use('pickup', `Serve ${DRINKS[drink].name}`);
  if (s.vs!.done.length !== 1) throw new Error(`bot failed to serve ${drink}`);
  return Math.round(t * 100) / 100;
}

let work: Record<string, number> | null = null;
/** Measured seconds per drink (memoised: the sim is deterministic). */
export const WORK = () => (work ??= Object.fromEntries(Object.keys(DRINKS).map((k) => [k, measure(k)])));

/** Easy / medium / hard by measured workload: the full menu's thirds. Worth 1 / 2 / 3 points. */
export function tier(drink: string): 1 | 2 | 3 {
  const w = WORK(), xs = Object.values(w).sort((a, b) => a - b);
  const a = xs[Math.floor(xs.length / 3)], b = xs[Math.floor((2 * xs.length) / 3)];
  return w[drink] < a ? 1 : w[drink] < b ? 2 : 3;
}
export const TIER_NAME = ['', 'Easy', 'Medium', 'Hard'];

// ───────── rules and validation ─────────
export const DURATIONS = [1, 2, 3, 5] as const;
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export const BEST_OF = [1, 3, 5] as const;
export const PRESETS: Record<'beginner' | 'standard' | 'full', string[]> = {
  beginner: ['espresso', 'latte', 'americano', 'tea'],
  standard: ['espresso', 'latte', 'americano', 'tea', 'cappuccino', 'mocha', 'chai', 'matcha'],
  full: Object.keys(DRINKS),
};
export interface Cfg {
  mins: (typeof DURATIONS)[number];
  season: (typeof SEASONS)[number];
  preset: keyof typeof PRESETS | 'custom';
  pool: string[];
  bestOf: (typeof BEST_OF)[number];
  cap: number;
}
export const DEFAULT_CFG: Cfg = { mins: 2, season: 'autumn', preset: 'standard', pool: PRESETS.standard, bestOf: 1, cap: 4 };

/** Trust boundary for match settings: anything unknown falls back to the current value. Returns the fixed-up cfg. */
export function cleanCfg(c: any, cur: Cfg = DEFAULT_CFG, minCap = 1): Cfg {
  const one = <T>(xs: readonly T[], v: unknown, d: T): T => (xs.includes(v as T) ? (v as T) : d);
  const preset = one(['beginner', 'standard', 'full', 'custom'] as const, c?.preset, cur.preset);
  const pool = preset !== 'custom' ? PRESETS[preset]
    : Array.isArray(c?.pool) ? [...new Set(c.pool.filter((k: unknown) => typeof k === 'string' && Object.hasOwn(DRINKS, k)) as string[])] : cur.pool;
  return {
    mins: one(DURATIONS, c?.mins, cur.mins), season: one(SEASONS, c?.season, cur.season), preset,
    pool: pool.length ? pool : cur.pool, bestOf: one(BEST_OF, c?.bestOf, cur.bestOf),
    cap: Math.max(minCap, one([1, 2, 3, 4], c?.cap, cur.cap)),
  };
}

// ───────── seeded order streams ─────────
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Share of easy / medium / hard slots by match length: short rounds lean easy so a whole hard ticket isn't a coin flip. */
const MIX: Record<number, [number, number, number]> = { 1: [0.5, 0.35, 0.15], 2: [0.4, 0.35, 0.25], 3: [0.34, 0.33, 0.33], 5: [0.3, 0.35, 0.35] };
/** Swap a drink for another within this share of its workload (calibrated in test/vs.test.ts). */
export const SWAP_TOL = 0.15;
/** Seconds of work a racer may run ahead of or behind the shared pace before the next pick pulls them back. */
export const DRIFT = 3;

/** One stream per racer. Every racer's stream is built from the same blocks of three tier slots; within a slot each
 *  racer gets a drink of near-equal measured workload (different ones where the pool allows), and a running total
 *  keeps any racer from drifting off the shared pace. Each block is then shuffled per racer, so the opening queue,
 *  every later trio, and the whole stream carry the same work, in different drinks and order. Fixed at round start:
 *  nothing reacts to the score. */
export function streams(seed: number, pool: string[], ids: string[], mins: number): Record<string, string[]> {
  const r = rng(seed), w = WORK();
  pool = Object.keys(DRINKS).filter((d) => pool.includes(d)); // menu order, so a pool's order never changes the tickets
  const tiers = ([1, 2, 3] as const).map((t) => pool.filter((d) => tier(d) === t));
  const mix = MIX[mins] ?? MIX[3];
  const fastest = Math.min(...pool.map((d) => w[d]));
  const blocks = Math.min(60, Math.ceil((mins * 60) / fastest / 3) + 1);
  const out: Record<string, string[]> = Object.fromEntries(ids.map((id) => [id, []]));
  const cum: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
  let pace = 0;
  for (let b = 0; b < blocks; b++) {
    const block: Record<string, string[]> = Object.fromEntries(ids.map((id) => [id, []]));
    for (let k = 0; k < 3; k++) {
      let x = r() * mix.reduce((a, m, i) => a + (tiers[i].length ? m : 0), 0), ti = 0;
      while (!tiers[ti].length || (x -= mix[ti]) > 0) ti++;
      const anchor = tiers[ti][Math.floor(r() * tiers[ti].length)];
      const cands = tiers[ti].filter((d) => Math.abs(w[d] - w[anchor]) <= SWAP_TOL * w[anchor]);
      pace += w[anchor];
      const off = Math.floor(r() * cands.length);
      ids.forEach((id, i) => {
        const drift = (d: string) => Math.abs(cum[id] + w[d] - pace);
        let d = cands[(off + i) % cands.length];
        if (drift(d) > DRIFT) d = cands.reduce((a, c) => (drift(c) < drift(a) ? c : a), anchor);
        cum[id] += w[d];
        block[id].push(d);
      });
    }
    for (const id of ids) {
      const xs = block[id];
      for (let i = xs.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [xs[i], xs[j]] = [xs[j], xs[i]]; }
      out[id].push(...xs);
    }
  }
  return out;
}

// ───────── the match ─────────
export type Phase = 'lobby' | 'prep' | 'countdown' | 'brew' | 'paused' | 'resume' | 'done';
export const PREP_SECS = 10, COUNTDOWN_SECS = 3, RECOVER_SECS = 15, RESUME_SECS = 3, PAUSE_BUDGET = 30;
export const POINTS = [0, 1, 2, 3];

export interface Racer {
  name: string; look: Look; online: boolean; ready: boolean;
  /** Which bar (left to right) this racer works this round. */
  bar: number;
  /** Their bar: an ordinary café State holding just them (positions are bar-local). */
  cafe: State;
  /** Index of their next ticket in this round's stream. */
  next: number;
  /** Ran out of pause budget while away: play carries on without waiting for them. */
  gone?: boolean;
}
export interface Line { id: string; name: string; served: number; points: number; discards: number; hard: number; first: number | null; place: number }
export interface Round { n: number; lines: Line[]; winners: string[] }

export interface VsState {
  v: 1; rules: number; mode: 'vs';
  /** Local practice: one racer, no ready checks, no pause. */
  practice?: boolean;
  /** Recipe training: practice with no clock; the racer ends it. */
  untimed?: boolean;
  phase: Phase;
  /** Seconds left in the current phase (brew: of the round). */
  left: number;
  /** Seconds of the brew phase played, which is every bar's clock. */
  clock: number;
  cfg: Cfg;
  host: string;
  seed: number;
  /** Round of the current series, from 1; 0 before the first. */
  round: number;
  racers: Record<string, Racer>;
  /** Series roster, locked when a series starts; bar order rotates one step each round. */
  roster: string[];
  pts: Record<string, number>;
  rounds: Round[];
  streams: Record<string, string[]>;
  /** Disconnect pause: what's left of the round's budget, of this wait, and the phase (and its seconds) to go back to. */
  pause: { budget: number; left: number; back: Phase; rest: number } | null;
  nextId: number;
  /** Rounds ever started in this room: bars rotate one step per round, rematches included. */
  turn: number;
}

export function newVs(host: string, seed: number, practice = false): VsState {
  return { v: 1, rules: RULES, mode: 'vs', practice, phase: 'lobby', left: 0, clock: 0, cfg: { ...DEFAULT_CFG, ...(practice ? { cap: 1 } : {}) },
    host, seed: seed >>> 0, round: 0, racers: {}, roster: [], pts: {}, rounds: [], streams: {}, pause: null, nextId: 1, turn: 0 };
}

const live = (s: VsState) => s.phase !== 'lobby' && s.phase !== 'done';
export const seriesOver = (s: VsState) => {
  const n = s.rounds.length, top = Math.max(0, ...Object.values(s.pts));
  return n >= s.cfg.bestOf || (s.roster.length === 2 && top > s.cfg.bestOf / 2);
};
/** The series is running: settings and roster are locked until it ends. */
export const locked = (s: VsState) => s.round > 0 && !(s.phase === 'done' && seriesOver(s));

/** Returns an error to show, or null if they're in. Rejoining keeps your racer; newcomers wait for the series to end. */
export function vsJoin(s: VsState, id: string, name: unknown, look: unknown): string | null {
  const r = s.racers[id];
  if (r) {
    Object.assign(r, { online: true, name: cleanName(name), look: cleanLook(look) });
    r.cafe.players[id].name = r.name;
    r.cafe.players[id].look = r.look;
    if (r.gone) r.gone = false;
    return null;
  }
  if (locked(s)) return 'A match is under way here. Try again when it ends.';
  if (Object.keys(s.racers).length >= s.cfg.cap) return 'This room is full.';
  const nm = cleanName(name), lk = cleanLook(look);
  s.racers[id] = { name: nm, look: lk, online: true, ready: false, bar: Object.keys(s.racers).length, cafe: newBar(id, nm, lk), next: 0 };
  if (!s.racers[s.host]?.online) s.host = id;
  return null;
}

export function vsLeave(s: VsState, id: string) {
  const r = s.racers[id];
  if (!r) return;
  r.online = false;
  r.ready = false;
  if (!locked(s)) delete s.racers[id]; // between series a seat is free again
  if (s.host === id) s.host = Object.keys(s.racers).find((k) => s.racers[k].online) ?? s.host;
}

const shuffle = <T>(xs: T[], r: () => number) => { for (let i = xs.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [xs[i], xs[j]] = [xs[j], xs[i]]; } return xs; };

/** Next round: fresh identical bars, rotated stations, new streams, opening tickets dealt. */
function startRound(s: VsState) {
  if (s.round === 0 || seriesOver(s)) { // a new series: lock the roster, deal random bars
    const on = Object.keys(s.racers).filter((id) => s.racers[id].online);
    // same faces again: keep the order so the rotation carries on; anyone new means a fresh random draw
    if (on.length !== s.roster.length || on.some((id) => !s.roster.includes(id))) s.roster = shuffle(on, rng(s.seed ^ 0x5eed));
    s.pts = Object.fromEntries(s.roster.map((id) => [id, 0]));
    s.rounds = [];
    s.round = 0;
    for (const id of Object.keys(s.racers)) if (!s.roster.includes(id)) delete s.racers[id];
  }
  s.round++;
  s.turn++;
  s.seed = (Math.imul(s.seed ^ s.round, 2654435761) + s.round) >>> 0;
  s.streams = streams(s.seed, s.cfg.pool, s.roster, s.cfg.mins);
  const n = s.roster.length;
  s.roster.forEach((id, i) => {
    const r = s.racers[id];
    Object.assign(r, { bar: (i + s.turn) % n, cafe: newBar(id, r.name, r.look), next: 0, ready: false, gone: false });
    r.cafe.players[id].online = r.online;
    deal(s, id);
  });
  Object.assign(s, { phase: 'prep', left: PREP_SECS, clock: 0, pause: s.practice ? null : { budget: PAUSE_BUDGET, left: 0, back: 'prep', rest: 0 } });
}

/** Top a racer's rail back up to three open tickets, straight from their stream. */
function deal(s: VsState, id: string) {
  const r = s.racers[id], v = r.cafe.vs!, st = s.streams[id];
  while (v.tickets.length < TICKETS && r.next < st.length) v.tickets.push({ id: s.nextId++, drink: st[r.next++], at: s.clock });
}

/** Ranked by orders served, then difficulty points; anyone level on both shares the place. */
export function standings(s: VsState): Line[] {
  const lines = s.roster.map((id): Line => {
    const r = s.racers[id], done = r.cafe.vs!.done;
    return { id, name: r.name, served: done.length, points: done.reduce((a, d) => a + POINTS[tier(d.drink)], 0), discards: r.cafe.vs!.discards,
      hard: done.filter((d) => tier(d.drink) === 3).length, first: done[0]?.t ?? null, place: 0 };
  });
  const better = (a: Line, b: Line) => a.served > b.served || (a.served === b.served && a.points > b.points);
  for (const l of lines) l.place = 1 + lines.filter((o) => better(o, l)).length;
  return lines.sort((a, b) => a.place - b.place || a.name.localeCompare(b.name));
}

function finish(s: VsState) {
  s.phase = 'done';
  s.left = 0;
  s.pause = null;
  for (const id of s.roster) s.racers[id].ready = false;
  const lines = standings(s), winners = lines.filter((l) => l.place === 1).map((l) => l.id);
  for (const w of winners) s.pts[w] += 1 / winners.length;
  s.rounds.push({ n: s.round, lines, winners });
}

/** Series leaders so far (shared if tied). */
export const seriesWinners = (s: VsState) => { const top = Math.max(...s.roster.map((id) => s.pts[id])); return s.roster.filter((id) => s.pts[id] === top); };

/** Advance the match by `dt` real seconds. The bars' machines only run during the brew phase. */
export function vsStep(s: VsState, dt: number) {
  if (!live(s)) return;
  const away = s.roster.filter((id) => !s.racers[id].online && !s.racers[id].gone);
  if (s.pause && s.phase !== 'paused' && s.phase !== 'resume' && away.length && s.pause.budget > 0) {
    Object.assign(s.pause, { left: Math.min(RECOVER_SECS, s.pause.budget), back: s.phase, rest: s.left });
    s.phase = 'paused';
  }
  if (s.phase === 'paused') {
    const p = s.pause!;
    p.budget = Math.max(0, p.budget - dt);
    p.left -= dt;
    if (!away.length || p.left <= 0 || p.budget <= 0) {
      for (const id of away) s.racers[id].gone = true; // late reconnects still welcome; we just stop waiting
      s.phase = 'resume';
      s.left = RESUME_SECS;
    }
    return;
  }
  if (s.phase === 'resume') {
    if ((s.left -= dt) <= 1e-9) { s.phase = s.pause!.back; s.left = s.pause!.rest; }
    return;
  }
  if (s.phase === 'brew') {
    const t = s.untimed ? dt : Math.min(dt, s.left); // the round ends exactly at the deadline: no machine runs past it
    s.clock += t;
    for (const id of s.roster) { const c = s.racers[id].cafe; stepStations(c, t); c.time = s.clock; }
    if (!s.untimed && (s.left -= t) <= 1e-9) finish(s);
    return;
  }
  if ((s.left -= dt) > 1e-9) return;
  if (s.phase === 'prep') { s.phase = 'countdown'; s.left = COUNTDOWN_SECS; }
  else if (s.phase === 'countdown') { s.phase = 'brew'; s.left = s.cfg.mins * 60; s.clock = 0; }
}

/** What a VS room tells the quick-match scan (GET /ws/vs/CODE?info). */
export interface VsInfo { phase: Phase; online: number; open: boolean }
export const vsInfo = (s: VsState, online: number): VsInfo => ({ phase: s.phase, online, open: !locked(s) && Object.keys(s.racers).length < s.cfg.cap });
/** Public quick-match rooms. shortcut: a fixed pool scanned by the client, upgrade to a matchmaker object if they fill up. */
export const QUICK_ROOMS = Array.from({ length: 12 }, (_, i) => `QM${String(i + 1).padStart(2, '0')}`);
/** Quick match: the fullest open lobby someone is waiting in, else the first empty room. null if all are busy. */
export function pickQuick(rooms: { code: string; info: VsInfo | null }[]): string | null {
  const open = rooms.filter((r) => r.info?.open && r.info.phase === 'lobby');
  const waiting = open.filter((r) => r.info!.online > 0).sort((a, b) => b.info!.online - a.info!.online)[0];
  return (waiting ?? open.find((r) => r.info!.online === 0))?.code ?? null;
}

// ───────── messages ─────────
export const QUICK_CHAT = ['Good luck!', 'Nice one!', 'So close!', 'GG', 'Rematch?'];
export const VS_EMOTES = ['👋', '😄', '😱', '🔥', '☕'];

export type VsMsg =
  | { t: 'hello'; id: string; name: string; look: Look }
  | { t: 'cfg'; cfg: Partial<Cfg> }
  | { t: 'ready'; on: boolean }
  | { t: 'start' }
  | { t: 'next' }
  | { t: 'pos'; x: number; y: number; dir: Dir; moving: boolean }
  | { t: 'use'; r: number; q: number }
  | { t: 'addon'; k: string; r: number; q: number }
  | { t: 'slot'; i: number }
  | { t: 'emote'; k: string }
  | { t: 'end' }
  | { t: 'cancel' };

export type VsServerMsg =
  | { t: 'welcome'; id: string; s: VsState }
  | { t: 's'; s: VsState }
  | { t: 'p'; id: string; x: number; y: number; dir: Dir; moving: boolean }
  | { t: 'emote'; id: string; k: string }
  | { t: 'err'; msg: string }
  | { t: 'full'; msg: string };

const num = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

/** Apply one racer's message. Returns false if it was refused (wrong phase, not host, stale, out of reach…).
 *  `seen` is the room's per-racer last action number, so replays and duplicates can't act twice. */
export function vsAct(s: VsState, id: string, m: VsMsg, seen: Map<string, number>): boolean {
  const r = s.racers[id];
  if (!r || !m || typeof m !== 'object') return false;
  const host = id === s.host;
  switch (m.t) {
    case 'cfg':
      if (!host || s.phase !== 'lobby' && !(s.phase === 'done' && seriesOver(s))) return false;
      s.cfg = cleanCfg(m.cfg, s.cfg, Object.keys(s.racers).length);
      for (const x of Object.values(s.racers)) x.ready = false; // changed rules need a fresh ready check
      return true;
    case 'ready':
      if (s.phase !== 'lobby' && s.phase !== 'done') return false;
      r.ready = m.on === true;
      return true;
    case 'start': case 'next': {
      if (!host || (s.phase !== 'lobby' && s.phase !== 'done')) return false;
      const on = Object.keys(s.racers).filter((k) => s.racers[k].online);
      const midSeries = s.phase === 'done' && !seriesOver(s);
      if (!s.practice && !midSeries && (on.length < 2 || on.some((k) => k !== s.host && !s.racers[k].ready))) return false;
      startRound(s);
      return true;
    }
    case 'pos': {
      if (!['prep', 'countdown', 'brew'].includes(s.phase) || !num(m.x) || !num(m.y) || ![0, 1, 2, 3].includes(m.dir)) return false;
      const p = r.cafe.players[id];
      p.x = Math.min(Math.max(m.x, WALK.x), WALK.x + WALK.w);
      p.y = Math.min(Math.max(m.y, WALK.y), WALK.y + WALK.h);
      p.dir = m.dir;
      return true;
    }
    case 'slot':
      if (s.phase !== 'brew' || !Number.isInteger(m.i) || m.i < 0 || m.i >= SLOTS) return false;
      cafeAct(r.cafe, id, { t: 'slot', i: m.i }, { toasts: [] });
      return true;
    case 'use': case 'addon': {
      // brewing only, this round only, each action once
      if (s.phase !== 'brew' || s.left <= 0 || m.r !== s.round || !Number.isInteger(m.q) || m.q <= (seen.get(id) ?? -1)) return false;
      seen.set(id, m.q);
      const fx: Fx = { toasts: [] }, before = r.cafe.vs!.done.length;
      cafeAct(r.cafe, id, m.t === 'use' ? { t: 'use' } : { t: 'addon', k: m.k }, fx);
      if (r.cafe.vs!.done.length !== before) deal(s, id);
      return true;
    }
    case 'cancel': { // host backs out of a starting round: before anyone can brew, nothing is lost
      if (!host || (s.phase !== 'prep' && s.phase !== 'countdown')) return false;
      for (const x of Object.values(s.racers)) x.ready = false;
      Object.assign(s, { round: s.round - 1, pause: null, left: 0, phase: s.round > 1 ? 'done' : 'lobby' });
      if (s.round === 0) s.rounds = [];
      return true;
    }
    case 'end': // training has no clock: the racer calls time
      if (!s.practice || s.phase !== 'brew') return false;
      finish(s);
      return true;
    default:
      return false;
  }
}

// Barista VS client: one screen for the lobby, the race and the podium. Online it renders what the VsRoom sends;
// practice runs the very same shared/vs.ts rules locally. Everything drawn here is cosmetic: the server decides.
import { DRINKS, hotkey, heldName, PICKUP, PICKUP_SPOT, target } from '../shared/cafe.ts';
import { SLOTS } from '../shared/sim.ts';
import type { Dir, Held, Look, State } from '../shared/state.ts';
import { move } from '../shared/world.ts';
import {
  BAR_SPAWN, BAR_W, BAR_ZONE, BEST_OF, DURATIONS, newVs, PLAYER_SPEED, POINTS, PRESETS, QUICK_CHAT, SEASONS, seriesOver, seriesWinners,
  standings, tier, TIER_NAME, VS_EMOTES, vsAct, vsJoin, vsStep, type Cfg, type Line, type VsMsg, type VsServerMsg, type VsState,
} from '../shared/vs.ts';
import { addRun, challengeCode, emptyRecords, parseChallenge, poolKey, recordKey, runFrom, type Records, type RunMode } from '../shared/vsPractice.ts';
import { bookOpen, closeBook, initBook, openBook, renderBook, steps, turn } from './book.ts';
import { initPause, pauseOpen, togglePause } from './pause.ts';
import { a11y, announce, held, isUse, setPref } from './a11y.ts';
import { actAt, cafeProps, drawCup, drawIcon, lookFor } from './cafeView.ts';
import { label, T } from './draw.ts';
import { connect } from './net.ts';
import { drawGround } from './scene.ts';
import { settings } from './settings.ts';
import { CharacterSpriteRenderer, env, envFill, iconsReady } from './sprites.ts';

const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const html = (id: string, v: string) => { const e = $(id); if (e.innerHTML !== v) e.innerHTML = v; return e; };
const canvas = $<HTMLCanvasElement>('game'), ctx = canvas.getContext('2d')!;
const TOP = 4; // tiles of back wall above y=0
const FLOOR_H = 8.6; // the shared customer floor runs from the counters down to the front door
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const ord = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : Math.min(n % 10, 4) % 4] ?? 'th'}`;

// ───────── prefs and records (this device only) ─────────
const PREFS = 'gm.vs.prefs', RECORDS = 'gm.vs.records';
const prefs: { sfx: boolean; calm: boolean; hints: boolean } = { sfx: true, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, hints: true, ...JSON.parse(localStorage.getItem(PREFS) ?? '{}') };
// reduced motion is one setting for the whole game (src/a11y.ts); the VS checkbox is another way to flip it
Object.defineProperty(prefs, 'calm', { get: () => a11y.calm, set: (v: boolean) => setPref('calm', v), enumerable: true });
const savePrefs = () => localStorage.setItem(PREFS, JSON.stringify(prefs));
const loadRecords = (): Records => { try { const r = JSON.parse(localStorage.getItem(RECORDS) ?? 'null'); return r?.v === 1 ? r : emptyRecords(); } catch { return emptyRecords(); } };

// ───────── sound: tiny WebAudio blips, no files ─────────
let ac: AudioContext | null = null;
function beep(freq: number, dur = 0.12, type: OscillatorType = 'square', vol = 0.06, at = 0) {
  if (!prefs.sfx) return;
  ac ??= new AudioContext();
  const t0 = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ac.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}
const sfx = {
  tick: () => beep(660, 0.09),
  go: () => { beep(990, 0.25); beep(1320, 0.3, 'square', 0.05, 0.08); },
  serve: () => { beep(1046, 0.1, 'triangle', 0.08); beep(1568, 0.18, 'triangle', 0.08, 0.08); },
  bin: () => beep(180, 0.16, 'sawtooth', 0.04),
  start: (kind: string) => beep(kind === 'grinder' ? 140 : kind === 'steamer' ? 520 : kind === 'kettle' ? 380 : 260, 0.18, kind === 'steamer' ? 'sawtooth' : 'triangle', 0.025),
  ready: () => beep(1760, 0.08, 'sine', 0.05),
  finish: () => [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.22, 'triangle', 0.07, i * 0.11)),
  pause: () => beep(220, 0.3, 'triangle', 0.05),
  chime: () => beep(1318, 0.12, 'sine', 0.035),
};

// ───────── state ─────────
let S: VsState | null = null;
let myId = '';
let send: (m: VsMsg) => void = () => {};
let practice = false;
let training = false; // practice without a clock
let runCode: string | null = null; // practice: the challenge code of the run on screen
let showSettings = false; // look at the lobby card again between series
let gotAt = performance.now(); // when S arrived, so the timer can count down smoothly between updates
let q = 0; // action sequence: the server ignores anything it has already seen
const me = { x: BAR_SPAWN.x, y: BAR_SPAWN.y, dir: 3 as Dir, moving: false };
const remotes = new Map<string, { x: number; y: number; tx: number; ty: number; dir: Dir; moving: boolean }>();
const bubbles = new Map<string, { k: string; at: number }>();
const keys = new Set<string>();
let fullView = false;
let roundKey = '';

const myRacer = () => S?.racers[myId];
/** My bar with my live position swapped in, so prompts match what I see. */
function myBar(): State | null {
  const r = myRacer();
  if (!r) return null;
  const p = r.cafe.players[myId];
  return { ...r.cafe, players: { ...r.cafe.players, [myId]: { ...p, x: me.x, y: me.y } } };
}
const canMove = () => !!S && ['prep', 'countdown', 'brew'].includes(S.phase);
/** Seconds left in the current phase, counted down locally between server updates. */
const leftNow = () => !S ? 0 : ['prep', 'countdown', 'brew', 'resume'].includes(S.phase) && !S.untimed ? Math.max(0, S.left - (performance.now() - gotAt) / 1000) : S.left;

// ───────── transport ─────────
export function startVs(o: { code: string; name: string; look: Look; solo: boolean }) {
  myId = localStorage.getItem('gm.id') ?? crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  localStorage.setItem('gm.id', myId);
  practice = o.solo;
  $('vs').classList.remove('hidden');
  $('vs').toggleAttribute('data-practice', practice);
  initUi(o);
  if (practice) {
    const cfg: Partial<Cfg> = JSON.parse(localStorage.getItem('gm.vs.practiceCfg') ?? '{}');
    local = { name: o.name, look: o.look, cfg };
    freshPractice();
    let last = performance.now();
    setInterval(() => { // the room's 200 ms tick, run here
      const now = performance.now(), dt = Math.min(1, (now - last) / 1000);
      last = now;
      if (S && S.phase !== 'lobby' && S.phase !== 'done') { vsStep(S, dt); onState(S); }
    }, 100);
  } else {
    const hello = (): VsMsg => ({ t: 'hello', id: myId, name: o.name, look: o.look });
    send = connect<VsMsg, VsServerMsg>(`vs/${o.code}`, hello, onMsg, (s) => (html('vs-status', s), html('vs-err', s)));
    takeSeat = () => { html('vs-err', ''); send(hello()); }; // a spectator asks again: the room seats them if there's room now
  }
  requestAnimationFrame(frame);
}

// practice: the "room" lives here. Each run is a fresh VsState, so its seed is the run's challenge code.
let local = { name: '', look: null as unknown as Look, cfg: {} as Partial<Cfg> };
let seen = new Map<string, number>();
function freshPractice(seed = crypto.getRandomValues(new Uint32Array(1))[0]) {
  const s = newVs(myId, seed, true);
  s.cfg = { ...s.cfg, ...local.cfg, bestOf: 1, cap: 1 };
  vsJoin(s, myId, local.name, local.look);
  seen = new Map();
  send = (m) => {
    if (!S) return;
    if (m.t === 'cfg') { local.cfg = { ...local.cfg, ...m.cfg }; localStorage.setItem('gm.vs.practiceCfg', JSON.stringify(local.cfg)); }
    if (vsAct(S, myId, m, seen)) onState(S);
  };
  onState(s);
}
function startPractice(seed?: number) {
  freshPractice(seed);
  S!.untimed = training;
  runCode = training ? null : challengeCode(S!.cfg.mins, S!.cfg.pool, S!.seed);
  send({ t: 'start' });
}

function onMsg(m: VsServerMsg) {
  if (m.t === 'welcome' || m.t === 's') onState(m.s);
  else if (m.t === 'p') { const r = remotes.get(m.id); remotes.set(m.id, { x: r?.x ?? m.x, y: r?.y ?? m.y, tx: m.x, ty: m.y, dir: m.dir, moving: m.moving }); }
  else if (m.t === 'emote') { if (m.id !== myId) bubbles.set(m.id, { k: m.k, at: performance.now() }); }
  else if (m.t === 'full') { html('vs-err', `${esc(m.msg)} You're watching for now.`); toast('Room full: watching for now'); }
  else if (m.t === 'err') toast(m.msg);
}

/** Everything that reacts to a new state: sounds, records, resets between rounds. */
let prev: VsState | null = null;
function onState(s: VsState) {
  const was = prev;
  S = s;
  gotAt = performance.now();
  const key = `${s.round}/${s.turn}`;
  if (key !== roundKey) { // a new round: back to my spot, a clean floor
    roundKey = key;
    Object.assign(me, { ...BAR_SPAWN, dir: 3, moving: false });
    remotes.clear();
    custs.clear();
    tv.clear();
    showSettings = false;
  }
  if (was && was.round === s.round) {
    if (s.phase !== was.phase) {
      if (s.phase === 'brew') sfx.go();
      if (s.phase === 'paused') sfx.pause();
      if (s.phase === 'done') { sfx.finish(); recordRun(s); }
      banner(s);
    }
    const a = was.racers[myId]?.cafe, b = s.racers[myId]?.cafe;
    if (a?.vs && b?.vs) {
      if (b.vs.done.length > a.vs.done.length) sfx.serve();
      const had = new Set(a.vs.tickets.map((t) => t.id)), fresh = b.vs.tickets.filter((t) => !had.has(t.id));
      if (fresh.length) announce(`New ticket: ${fresh.map((t) => DRINKS[t.drink].name).join(', ')}`);
      if (b.vs.discards > a.vs.discards) sfx.bin();
      for (const k of Object.keys(b.st) as (keyof State['st'])[]) {
        const x = a.st[k], y = b.st[k];
        if (y.t > 0 && !(x.t > 0) && !y.ready) sfx.start(k);
        if (y.ready && !x.ready) sfx.ready();
      }
    }
  } else if (s.phase !== 'lobby') banner(s);
  prev = structuredClone(s);
}

function recordRun(s: VsState) {
  const line = standings(s).find((l) => l.id === myId);
  if (!line || (s.practice && !s.untimed && s.left > 0.05)) return; // a timed run ended early isn't comparable: no record
  const mode: RunMode = !s.practice ? 'vs' : s.untimed ? 'training' : 'practice';
  const secs = s.untimed ? s.clock : s.cfg.mins * 60;
  const { rec, beat } = addRun(loadRecords(), runFrom(line, mode, s.cfg, secs, s.roster.length, s.practice && !s.untimed ? runCode ?? undefined : undefined));
  localStorage.setItem(RECORDS, JSON.stringify(rec));
  lastBeat = beat;
}
let lastBeat: string[] = [];

// ───────── input ─────────
function act(m: VsMsg) {
  if (!S) return;
  if (m.t === 'use' || m.t === 'addon') { syncPos(true); m = { ...m, r: S.round, q: ++q }; }
  send(m);
}
let lastSent = '', sendT = 0;
function syncPos(force = false) {
  const key = `${me.x.toFixed(2)},${me.y.toFixed(2)},${me.dir},${me.moving}`;
  if (!canMove() || (!force && (key === lastSent || sendT > 0))) return;
  lastSent = key;
  sendT = 0.1;
  send({ t: 'pos', x: me.x, y: me.y, dir: me.dir, moving: me.moving });
}

let chatLog: number[] = [];
function emote(k: string) {
  const now = performance.now();
  chatLog = chatLog.filter((t) => now - t < 8000);
  if (chatLog.length >= 4) return toast('Easy there: a few seconds between messages.');
  chatLog.push(now);
  bubbles.set(myId, { k, at: now });
  send({ t: 'emote', k });
}

function onKey(e: KeyboardEvent) {
  if (e.target instanceof HTMLInputElement && e.target.type !== 'checkbox') return;
  const k = e.key.toLowerCase();
  if (pauseOpen()) { if (k === 'escape') togglePause(false); return; }
  if (k === 'escape') {
    if (S && S.phase !== 'lobby' && !bookOpen() && $('vs-chat').classList.contains('hidden')) { keys.clear(); return togglePause(true); }
    closeBook(); $('vs-chat').classList.add('hidden');
  }
  if (!S || S.phase === 'lobby' || S.phase === 'done') return;
  if (k === 'tab') { e.preventDefault(); fullView = !fullView; }
  if (k === 'b') bookOpen() ? closeBook() : openBook(myRacer()?.cafe.vs?.tickets[0]?.drink);
  if (k === 'h') togglePref('hints');
  if (k === 'q') $('vs-chat').classList.toggle('hidden');
  const em = VS_EMOTES['zxcvf'.indexOf(k)];
  if (em && !keys.has(k) && k.length === 1) emote(em);
  if (bookOpen() && (k === 'arrowleft' || k === 'arrowright')) { e.preventDefault(); turn(k === 'arrowleft' ? -1 : 1); return; }
  if (!keys.has(k) && isUse(k)) { e.preventDefault(); act({ t: 'use', r: 0, q: 0 }); }
  const n = +(/^Digit([1-9])$/.exec(e.code)?.[1] ?? 0);
  const bar = myRacer()?.cafe;
  const addon = bar && n && e.shiftKey ? hotkey(me, n) : undefined;
  if (addon) act({ t: 'addon', k: addon, r: 0, q: 0 });
  else if (n && !e.shiftKey && n <= SLOTS) act({ t: 'slot', i: n - 1 });
  keys.add(k);
}

function update(dt: number) {
  sendT = Math.max(0, sendT - dt);
  if (!canMove()) { me.moving = false; goal = null; return; }
  let dx = 0, dy = 0;
  if (held(keys, 'left')) dx--;
  if (held(keys, 'right')) dx++;
  if (held(keys, 'up')) dy--;
  if (held(keys, 'down')) dy++;
  if (dx || dy || pauseOpen() || (goal && Math.hypot(goal.x - me.x, goal.y - me.y) < 0.15)) goal = null;
  else if (goal) { dx = goal.x - me.x; dy = goal.y - me.y; }
  me.moving = !!(dx || dy);
  if (me.moving) {
    const l = Math.hypot(dx, dy), step = Math.min(PLAYER_SPEED * dt, goal ? l : Infinity) / l, from = { x: me.x, y: me.y };
    Object.assign(me, move(BAR_ZONE, BAR_ZONE.solids, me.x, me.y, dx * step, dy * step));
    if (goal && Math.hypot(me.x - from.x, me.y - from.y) < PLAYER_SPEED * dt * 0.2) goal = null; // blocked: stop
    me.dir = dx < 0 ? 1 : dx > 0 ? 2 : dy < 0 ? 3 : 0;
  }
  syncPos();
  for (const r of remotes.values()) { const a = Math.min(1, dt * 12); r.x += (r.tx - r.x) * a; r.y += (r.ty - r.y) * a; }
}

// ───────── arena ─────────
/** Cosmetic customers: one walks in from the front door for each ticket and leaves with the drink. */
type Cust = { seed: number; x: number; y: number; tx: number; ty: number; leaving: boolean; parts: string[] | null };
const custs = new Map<number, Cust>();
/** CRT read-outs roll toward the real numbers and glow when they change. */
const tv = new Map<string, { served: number; pts: number; glow: number; seen: number }>();

const order = (s: VsState) => [...s.roster.length ? s.roster : Object.keys(s.racers)].filter((id) => s.racers[id]).sort((a, b) => s.racers[a].bar - s.racers[b].bar);
const arenaW = (s: VsState) => Math.max(1, order(s).length) * BAR_W;
const door = (s: VsState) => ({ x: arenaW(s) / 2, y: FLOOR_H + 0.6 });

function stepCustomers(s: VsState, dt: number) {
  const live = new Set<number>();
  for (const id of order(s)) {
    const r = s.racers[id], v = r.cafe.vs!, ox = r.bar * BAR_W;
    v.tickets.forEach((tk, i) => {
      live.add(tk.id);
      const spot = PICKUP_SPOT(i);
      let c = custs.get(tk.id);
      if (!c) custs.set(tk.id, c = { seed: tk.id * 7919 + s.seed, ...door(s), tx: 0, ty: 0, leaving: false, parts: null });
      Object.assign(c, { tx: ox + spot.x, ty: spot.y });
    });
    for (const d of v.done) { const c = custs.get(d.id); if (c && !c.leaving) Object.assign(c, { leaving: true, parts: DRINKS[d.drink].parts, tx: door(s).x, ty: door(s).y }); }
  }
  for (const [id, c] of custs) {
    if (!live.has(id) && !c.leaving) Object.assign(c, { leaving: true, tx: door(s).x, ty: door(s).y });
    const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy), step = Math.min(d, 2.6 * dt);
    if (d > 0.01) { c.x += (dx / d) * step; c.y += (dy / d) * step; }
    if (c.leaving && d < 0.05) custs.delete(id);
  }
}

const SEASON_DECOR: Record<string, string[]> = { spring: ['flowerBed', 'flowerBuckets'], summer: ['plantPot', 'pottedTopiary'], autumn: ['leaves', 'planterBox'], winter: ['christmasTree', 'plantSmall'] };

function drawArena(c: CanvasRenderingContext2D, s: VsState, t: number) {
  const W = arenaW(s) * T, ids = order(s), season = s.cfg.season;
  // shared floor and front wall with the door everyone's customers use
  if (!envFill(c, season === 'winter' ? 'floor/slate' : 'floor/oakPlank', 0, 4.5 * T, W, (FLOOR_H - 4.5) * T)) { c.fillStyle = '#9a6a42'; c.fillRect(0, 4.5 * T, W, (FLOOR_H - 4.5) * T); }
  c.fillStyle = '#3a2a24';
  c.fillRect(0, FLOOR_H * T, W, 1.2 * T);
  envFill(c, 'wallTop', 0, FLOOR_H * T - 6, W, 12);
  c.fillStyle = '#c9b08a';
  c.fillRect(W / 2 - 1.1 * T, FLOOR_H * T, 2.2 * T, 1.2 * T);
  env(c, 'doorMat', W / 2, FLOOR_H * T);
  // each bar is the café's working strip, drawn by the café renderer and clipped to its own width
  for (const id of ids) {
    const r = s.racers[id], bar = r.cafe, ox = r.bar * BAR_W * T;
    c.save();
    c.translate(ox, 0);
    c.beginPath();
    c.rect(0, -TOP * T, BAR_W * T, (TOP + 5.25) * T);
    c.clip();
    drawGround(c, bar, 'cafe', t);
    drawTv(c, s, id, t);
    const list = cafeProps(c, bar, t);
    const p = bar.players[id], mine = id === myId, rem = remotes.get(id);
    const x = mine ? me.x : rem?.x ?? p.x, y = mine ? me.y : rem?.y ?? p.y, dir = mine ? me.dir : rem?.dir ?? p.dir, moving = mine ? me.moving : !!rem?.moving;
    list.push({ y, draw: () => {
      c.globalAlpha = r.online ? 1 : 0.45;
      CharacterSpriteRenderer.draw(c, x * T, y * T, r.look, dir, t, moving, { role: 'player', held: p.held, act: !moving && s.phase === 'brew' ? actAt(bar, x, y) : null });
      c.globalAlpha = 1;
      label(c, r.online ? r.name : `${r.name} (away)`, x * T, y * T - 50, mine ? '#ffd98a' : undefined);
      bubble(c, id, x * T, y * T - 62);
    } });
    list.sort((a, b) => a.y - b.y);
    for (const d of list) d.draw();
    c.restore();
  }
  // posts between the bars
  for (let i = 1; i < ids.length; i++) {
    const x = i * BAR_W * T;
    c.fillStyle = '#2a1f1a';
    c.fillRect(x - 3, -TOP * T, 6, (TOP + 5.2) * T);
    c.fillStyle = '#5a4036';
    c.fillRect(x - 1, -TOP * T, 2, (TOP + 5.2) * T);
  }
  // seasonal dressing along the front wall: same spots every season, so every layout stays identical
  const [big, small] = SEASON_DECOR[season];
  for (let i = 0; i < ids.length; i++) {
    env(c, big, (i * BAR_W + 1.6) * T, (FLOOR_H - 0.1) * T);
    env(c, small, (i * BAR_W + BAR_W - 1.6) * T, (FLOOR_H - 0.1) * T);
  }
  // customers on the shared floor
  const people = [...custs.values()].sort((a, b) => a.y - b.y);
  for (const p of people) {
    const dx = p.tx - p.x, dy = p.ty - p.y, moving = Math.hypot(dx, dy) > 0.05;
    const dir: Dir = !moving ? 3 : Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
    CharacterSpriteRenderer.draw(c, p.x * T, p.y * T, lookFor(p.seed), dir, t, moving, { role: 'visitor', seed: p.seed, held: p.parts ? { k: 'cup', parts: p.parts } : null });
  }
  if (season === 'winter') snow(c, W, t);
}

function snow(c: CanvasRenderingContext2D, W: number, t: number) {
  if (prefs.calm) return;
  c.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < W / 14; i++) {
    const x = (i * 97.3 + Math.sin(t * 0.7 + i) * 12) % W, y = ((i * 53.1 + t * 18) % (1.4 * T)) + FLOOR_H * T;
    c.fillRect(Math.round(x), Math.round(y), 2, 2);
  }
}

function bubble(c: CanvasRenderingContext2D, id: string, x: number, y: number) {
  const e = bubbles.get(id), age = e ? (performance.now() - e.at) / 3000 : 1;
  if (!e || age >= 1) return void bubbles.delete(id);
  c.save();
  c.globalAlpha = Math.min(1, (1 - age) * 3);
  c.textAlign = 'center';
  if (e.k.length > 2) { // a preset message: a little speech bubble
    c.font = 'bold 9px system-ui, sans-serif';
    const w = c.measureText(e.k).width + 10, yy = y - (prefs.calm ? 0 : age * 8);
    c.fillStyle = '#fffaf0';
    c.strokeStyle = '#1f1720';
    c.lineWidth = 1.5;
    c.beginPath();
    c.roundRect(x - w / 2, yy - 13, w, 15, 4);
    c.fill();
    c.stroke();
    c.fillStyle = '#1f1720';
    c.fillText(e.k, x, yy - 2.5);
  } else {
    c.font = '14px system-ui, sans-serif';
    c.fillText(e.k, x, y - (prefs.calm ? 0 : age * 10));
  }
  c.restore();
}

/** A chunky CRT on the back wall over each bar: served, weighted score, rank and lead. */
function drawTvBody(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  c.fillStyle = '#3b2c26';
  c.fillRect(x + 10, y + h, w - 20, 5);
  c.fillStyle = '#1f1720';
  c.beginPath(); c.roundRect(x - 2, y - 2, w + 4, h + 4, 7); c.fill();
  c.fillStyle = '#7a6a5c';
  c.beginPath(); c.roundRect(x, y, w, h, 6); c.fill();
  c.fillStyle = '#62544a';
  c.fillRect(x + w - 15, y + 6, 10, h - 12); // dial panel
  c.fillStyle = '#d9c7a8';
  c.beginPath(); c.arc(x + w - 10, y + 14, 3, 0, 7); c.arc(x + w - 10, y + 26, 3, 0, 7); c.fill();
}

function drawTv(c: CanvasRenderingContext2D, s: VsState, id: string, t: number) {
  const lines = standings(s), me_ = lines.find((l) => l.id === id);
  const x = 9.15 * T, y = -2.55 * T, w = 2.7 * T, h = 1.95 * T;
  // the baked crtTv sprite (screen glass at 7,8 54×44); the procedural cabinet below is only the fallback before the atlas loads
  const X0 = Math.round(x) - 1, Y0 = Math.round(y) - 3;
  const baked = env(c, 'crtTv', X0 + 44, Y0 + 66);
  const sx = baked ? X0 + 7 : x + 6, sy = baked ? Y0 + 8 : y + 6, sw = baked ? 54 : w - 26, sh = baked ? 44 : h - 12;
  if (!baked) drawTvBody(c, x, y, w, h);
  let k = tv.get(id);
  if (!k) tv.set(id, k = { served: me_?.served ?? 0, pts: me_?.points ?? 0, glow: 0, seen: me_?.served ?? 0 });
  const served = me_?.served ?? 0, pts = me_?.points ?? 0;
  if (served !== k.seen) { k.seen = served; k.glow = 1; if (id !== myId) sfx.chime(); }
  const roll = (a: number, b: number) => (prefs.calm || Math.abs(b - a) < 0.02 ? b : a + (b - a) * 0.12);
  k.served = roll(k.served, served);
  k.pts = roll(k.pts, pts);
  k.glow = Math.max(0, k.glow - 0.02);
  const live = s.phase === 'brew' || s.phase === 'done';
  c.fillStyle = live ? `rgb(${24 + k.glow * 40},${46 + k.glow * 70},${34 + k.glow * 30})` : '#1c2a22';
  c.beginPath(); c.roundRect(sx, sy, sw, sh, 8); c.fill();
  if (k.glow > 0 && !prefs.calm) { c.save(); c.shadowColor = '#9fffb0'; c.shadowBlur = 14 * k.glow; c.strokeStyle = `rgba(160,255,176,${k.glow})`; c.lineWidth = 2; c.stroke(); c.restore(); }
  c.save();
  c.beginPath(); c.roundRect(sx, sy, sw, sh, 8); c.clip();
  c.fillStyle = '#9fffb0';
  c.textAlign = 'center';
  const cx = sx + sw / 2;
  const say = (txt: string, yy: number, size: number) => { c.font = `bold ${size}px ui-monospace, monospace`; c.fillText(txt, cx, yy); };
  if (s.phase === 'lobby' || s.phase === 'prep') { say('STANDBY', sy + sh / 2 + 3, 9); if (s.phase === 'prep') say(`${Math.ceil(leftNow())}`, sy + sh / 2 + 14, 8); }
  else if (s.phase === 'countdown' || s.phase === 'resume') say(`${Math.max(1, Math.ceil(leftNow()))}`, sy + sh / 2 + 8, 24);
  else if (s.phase === 'paused') say((Math.floor(t * 2) % 2 ? '' : 'PAUSE'), sy + sh / 2 + 4, 11);
  else if (me_) {
    say(String(Math.round(k.served)), sy + 22, 20);
    c.font = 'bold 7px ui-monospace, monospace';
    c.textAlign = 'left';
    c.fillText(s.phase === 'done' ? (me_.place === 1 ? 'WIN!' : ord(me_.place).toUpperCase()) : `#${me_.place}`, sx + 4, sy + 9);
    c.textAlign = 'right';
    c.fillText(`${Math.round(k.pts)}PT`, sx + sw - 4, sy + 9);
    c.textAlign = 'center';
    const others = lines.filter((l) => l.id !== id), best = others.length ? Math.max(...others.map((l) => l.served)) : 0;
    const lead = served - best;
    if (others.length) say(lead > 0 ? `+${lead} LEAD` : lead === 0 ? 'LEVEL' : `${lead}`, sy + sh - 5, 7);
  }
  // scanlines and curvature sheen
  c.fillStyle = 'rgba(0,0,0,.18)';
  for (let yy = sy; yy < sy + sh; yy += 2) c.fillRect(sx, yy, sw, 1);
  c.fillStyle = 'rgba(255,255,255,.06)';
  c.beginPath(); c.ellipse(sx + sw * 0.35, sy + sh * 0.25, sw * 0.4, sh * 0.2, -0.3, 0, 7); c.fill();
  c.restore();
}

// ───────── frame ─────────
let last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (S) { update(dt); stepCustomers(S, dt); }
  render(now / 1000);
  ui();
  const bar = myBar();
  if (bar) renderBook(bar);
  requestAnimationFrame(frame);
}

/** The close-up camera, for click-to-move (none in the whole-arena view). */
let cam: { zoom: number; cx: number; cy: number; ox: number } | null = null;
let goal: { x: number; y: number } | null = null;
let takeSeat = () => {};
function render(t: number) {
  const dpr = devicePixelRatio || 1, cw = innerWidth, ch = innerHeight;
  if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) { canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#2a1f1a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (!S) return;
  const W = arenaW(S), H = TOP + FLOOR_H + 1.2;
  const whole = fullView || S.phase === 'lobby' || S.phase === 'done' || !myRacer();
  let zoom: number, cx: number, cy: number;
  if (whole) {
    zoom = Math.min(cw / (W * T), ch / (H * T)) * 0.96;
    if (zoom * dpr >= 1) zoom = Math.floor(zoom * dpr * 4) / 4 / dpr; // quarter device pixels stay close to crisp
    cx = (W * T - cw / zoom) / 2;
    cy = (H * T - ch / zoom) / 2 - TOP * T;
  } else {
    // a little wider than the café's camera: the TV on the back wall and the customers at the pickup both stay in shot
    zoom = Math.max(1, Math.round(Math.max(1.5, Math.min(cw / (15 * T), ch / (11 * T))) * dpr) + settings.zoom) / dpr;
    const vw = cw / zoom, vh = ch / zoom, ox = myRacer()!.bar * BAR_W;
    const cam = (p: number, view: number, lo: number, hi: number) => (hi - lo < view ? (lo + hi - view) / 2 : Math.min(Math.max(p - view / 2, lo), hi - view));
    cx = cam((ox + me.x) * T, vw, 0, W * T);
    cy = cam(2 * T, vh, -TOP * T, (FLOOR_H + 1.2) * T); // the bar is shallow: frame all of it, follow only sideways
  }
  ctx.setTransform(zoom * dpr, 0, 0, zoom * dpr, -Math.round(cx * zoom * dpr), -Math.round(cy * zoom * dpr));
  ctx.imageSmoothingEnabled = false;
  cam = whole ? null : { zoom, cx, cy, ox: myRacer()!.bar * BAR_W };
  drawArena(ctx, S, t);
}

// ───────── HUD ─────────
function toast(msg: string) {
  const d = document.createElement('div');
  d.className = 'toast';
  d.textContent = msg;
  $('toasts').append(d);
  setTimeout(() => d.remove(), 3500);
}

let bannerT = 0;
function banner(s: VsState) {
  const el = $('vs-banner');
  const text = s.phase === 'prep' ? `Round ${s.round}${s.cfg.bestOf > 1 ? ` of ${s.cfg.bestOf}` : ''}<small>Look around: crafting opens in ${Math.round(s.left)} s</small>`
    : s.phase === 'brew' ? 'BREW!' : s.phase === 'paused' ? 'Paused<small>Waiting for a barista to reconnect</small>' : s.phase === 'done' ? 'Time!' : '';
  if (!text) return;
  el.innerHTML = text;
  el.classList.remove('hidden', 'pop');
  void el.offsetWidth; // restart the pop animation
  el.classList.add('pop');
  bannerT = performance.now() + (s.phase === 'prep' ? 2600 : s.phase === 'paused' ? 1e9 : 1300);
}

const ticketIcons = new Map<string, string>();
/** A data URL of the drink's cup, drawn once per drink. */
function cupIcon(drink: string) {
  if (!ticketIcons.has(drink) && iconsReady()) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 40;
    const g = cv.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    g.scale(2, 2);
    drawCup(g, 5, 14, DRINKS[drink].parts);
    ticketIcons.set(drink, cv.toDataURL());
  }
  return ticketIcons.get(drink) ?? '';
}

let lastCount = -1, lastTick = -1;
function ui() {
  const s = S;
  $('vs').dataset.phase = s?.phase ?? 'lobby';
  $('vs').classList.toggle('calm', prefs.calm);
  if (!s) return;
  $('vs-cancel-btn').classList.toggle('hidden', s.practice || s.host !== myId || (s.phase !== 'prep' && s.phase !== 'countdown'));
  const r = myRacer();
  const view = s.phase === 'lobby' || (s.phase === 'done' && showSettings) ? 'lobby' : s.phase === 'done' ? 'podium' : 'play';
  $('vs-lobby').classList.toggle('hidden', view !== 'lobby');
  $('vs-podium').classList.toggle('hidden', view !== 'podium');
  if (view === 'lobby') lobbyUi(s);
  if (view === 'podium') podiumUi(s);
  if (performance.now() > bannerT || view !== 'play') $('vs-banner').classList.add('hidden');

  // timer
  const left = leftNow();
  const inCount = s.phase === 'countdown' || s.phase === 'resume';
  const t = s.untimed ? mmss(s.clock) : s.phase === 'paused' ? `${Math.ceil(s.pause?.left ?? 0)}` : inCount ? `${Math.ceil(left)}` : mmss(s.phase === 'brew' ? Math.ceil(left) : s.phase === 'prep' ? s.cfg.mins * 60 : 0);
  const sub = s.untimed ? 'Training' : { lobby: '', prep: `Prep ${Math.ceil(left)}`, countdown: 'Get set', brew: s.cfg.bestOf > 1 ? `Round ${s.round}/${s.cfg.bestOf}` : 'Brew', paused: 'Paused', resume: 'Resuming', done: 'Time' }[s.phase];
  html('vs-timer', `<b>${t}</b><small>${sub}</small>`).classList.toggle('hurry', s.phase === 'brew' && !s.untimed && left <= 10);
  if (inCount) {
    const n = Math.ceil(left);
    if (n !== lastCount && n > 0) { lastCount = n; sfx.tick(); const el = $('vs-banner'); el.innerHTML = `${n}${s.phase === 'resume' ? '<small>Resuming</small>' : ''}`; el.classList.remove('hidden', 'pop'); void el.offsetWidth; el.classList.add('pop'); bannerT = performance.now() + 900; }
  } else lastCount = -1;
  if (s.phase === 'brew' && !s.untimed && left <= 5 && Math.ceil(left) !== lastTick) { lastTick = Math.ceil(left); if (lastTick > 0) sfx.tick(); }
  if (s.phase === 'paused') {
    const away = s.roster.filter((id) => !s.racers[id].online && !s.racers[id].gone).map((id) => esc(s.racers[id].name));
    html('vs-banner', `Paused<small>Waiting for ${away.join(', ') || 'a barista'} · ${Math.ceil(s.pause?.left ?? 0)} s</small>`);
    $('vs-banner').classList.remove('hidden');
  }

  // my tickets, with optional hints for the oldest
  if (r) {
    const v = r.cafe.vs!;
    const tk = v.tickets.map((x, i) => `<div class="vs-ticket${x.at === s.clock && s.phase === 'brew' ? ' new' : ''}" data-id="${x.id}"><img src="${cupIcon(x.drink)}" alt="" width="40" height="40"><div><b>${DRINKS[x.drink].name}</b><small>${i === 0 ? 'Oldest · ' : ''}${TIER_NAME[tier(x.drink)]}</small></div><span class="pts">+${POINTS[tier(x.drink)]}</span></div>`).join('');
    const hint = prefs.hints && v.tickets[0] && s.phase !== 'done' ? `<div class="vs-hint"><b>${DRINKS[v.tickets[0].drink].name}</b><ol>${steps(r.cafe, v.tickets[0].drink).slice(0, -1).map((x) => `<li>${x}</li>`).join('')}</ol></div>` : '';
    html('vs-tickets', `<h4>Your tickets</h4>${tk || '<small>No tickets yet</small>'}${hint}`);
  }

  // standings
  const lines = standings(s), series = s.cfg.bestOf > 1 && !s.practice;
  html('vs-standings', `<h4>${s.practice ? (s.untimed ? 'Training' : 'Practice') : 'Standings'}</h4>` + lines.map((l) => `<div class="vs-row${l.id === myId ? ' me' : ''}"><span class="pl">${ord(l.place)}</span><span class="nm">${esc(l.name)}${s.racers[l.id].online ? '' : ' <span class="away">away</span>'}</span><span title="Served">☕${l.served}</span><span title="Points${series ? ' · series points' : ''}">${l.points}${series ? ` · ${+s.pts[l.id].toFixed(2)}` : ''}</span></div>`).join(''));

  // prompt and hotbar
  const bar = myBar();
  if (bar && r) {
    const tg = canMove() ? target(bar, myId) : null, held = r.cafe.players[myId].held;
    let text = tg ? (tg.label.startsWith('…') ? tg.label.slice(1) : tg.label.startsWith('[') ? tg.label : `<kbd>E</kbd> ${tg.label}`) : '';
    if (tg && (s.phase === 'prep' || s.phase === 'countdown')) text = `${tg.label.replace(/^…/, '').replace(/\[\d\]\s*/g, '')} <small>(after the countdown)</small>`;
    const pr = html('vs-prompt', (held ? `<span class="held">Holding: ${heldName(held)}</span>` : '') + text.replace(/\[(\d)\]/g, '<kbd>⇧$1</kbd>'));
    pr.classList.toggle('hidden', !pr.innerHTML);
    hotbar(r.cafe.players[myId]);
  }
  $('vs-end-btn').classList.toggle('hidden', !s.untimed);
}

const slotKeys: string[] = [];
function hotbar(p: { held: Held | null; bag?: (Held | null)[]; slot?: number }) {
  const bar = $('vs-hotbar');
  if (!bar.children.length) for (let i = 0; i < SLOTS; i++) {
    const b = document.createElement('button');
    b.className = 'slot';
    b.innerHTML = `<canvas width="32" height="32"></canvas><kbd>${i + 1}</kbd><b></b>`;
    b.onclick = () => act({ t: 'slot', i });
    bar.append(b);
  }
  for (let i = 0; i < SLOTS; i++) {
    const on = i === (p.slot ?? 0), h = on ? p.held : p.bag?.[i] ?? null, key = `${on}${iconsReady()}${JSON.stringify(h)}`;
    if (slotKeys[i] === key) continue;
    slotKeys[i] = key;
    const b = bar.children[i] as HTMLElement;
    b.classList.toggle('on', on);
    b.title = h ? heldName(h) : 'Empty slot';
    b.setAttribute('aria-label', `Slot ${i + 1}: ${b.title}`);
    drawIcon(b.querySelector('canvas')!.getContext('2d')!, h);
  }
}

// ───────── lobby card ─────────
type Opt = { v: unknown; label: string; title?: string };
function chips(name: string, opts: Opt[], on: (v: unknown) => boolean, enabled: boolean, pick: (v: unknown) => void) {
  const el = document.querySelector<HTMLElement>(`[data-cfg="${name}"]`)!;
  const key = JSON.stringify([opts.map((o) => o.label), opts.map((o) => on(o.v)), enabled]);
  if (el.dataset.key === key) return;
  el.dataset.key = key;
  el.innerHTML = '';
  for (const o of opts) {
    const b = document.createElement('button');
    b.textContent = o.label;
    if (o.title) b.title = o.title;
    b.classList.toggle('on', on(o.v));
    b.setAttribute('aria-pressed', String(on(o.v)));
    b.disabled = !enabled;
    b.onclick = () => pick(o.v);
    el.append(b);
  }
}

function lobbyUi(s: VsState) {
  const host = s.host === myId, open = s.phase === 'lobby' || (s.phase === 'done' && seriesOver(s)), can = host && open;
  const cfg = s.cfg, set = (c: Partial<Cfg>) => send({ t: 'cfg', cfg: { ...cfg, ...c } });
  const ids = Object.keys(s.racers);
  html('vs-room-code', practice ? 'Solo' : esc(new URLSearchParams(location.search).get('vs') ?? ''));
  $('vs-copy').classList.toggle('hidden', practice);
  html('vs-count', practice ? '' : `${ids.length}/${cfg.cap}`);
  html('vs-racers', ids.map((id) => {
    const r = s.racers[id], tag = !r.online ? '<span class="tag off">away</span>' : id === s.host ? '<span class="tag">host</span>' : r.ready ? '<span class="tag ok">✓ ready</span>' : '<span class="tag">⏳ not ready</span>';
    return `<li>${esc(r.name)}${id === myId ? ' <small>(you)</small>' : ''}${practice ? '' : tag}</li>`;
  }).join('') + (practice ? '' : Array.from({ length: Math.max(0, cfg.cap - ids.length) }, () => '<li class="empty">Open seat</li>').join('')));
  chips('mode', [{ v: false, label: 'Timed' }, { v: true, label: 'Recipe training' }], (v) => v === training, true, (v) => { training = v as boolean; });
  chips('mins', DURATIONS.map((m) => ({ v: m, label: `${m} min` })), (v) => v === cfg.mins, can && !training, (v) => set({ mins: v as Cfg['mins'] }));
  chips('preset', ['beginner', 'standard', 'full', 'custom'].map((p) => ({ v: p, label: p[0].toUpperCase() + p.slice(1), title: p === 'custom' ? 'Pick the drinks yourself' : PRESETS[p as 'full'].map((d) => DRINKS[d].name).join(', ') })), (v) => v === cfg.preset, can, (v) => set({ preset: v as Cfg['preset'], pool: v === 'custom' ? cfg.pool : undefined }));
  $('vs-settings').querySelector('.vs-pool')!.classList.toggle('hidden', cfg.preset !== 'custom');
  chips('pool', Object.keys(DRINKS).map((d) => ({ v: d, label: `${DRINKS[d].name} ${'•'.repeat(tier(d))}`, title: `${TIER_NAME[tier(d)]}: ${POINTS[tier(d)]} pt` })), (v) => cfg.pool.includes(v as string), can, (v) => {
    const pool = cfg.pool.includes(v as string) ? cfg.pool.filter((d) => d !== v) : [...cfg.pool, v as string];
    if (pool.length) set({ preset: 'custom', pool }); else toast('Keep at least one drink on the menu.');
  });
  chips('bestOf', BEST_OF.map((b) => ({ v: b, label: b === 1 ? 'Single' : `Best of ${b}` })), (v) => v === cfg.bestOf, can, (v) => set({ bestOf: v as Cfg['bestOf'] }));
  chips('season', SEASONS.map((x) => ({ v: x, label: x[0].toUpperCase() + x.slice(1) })), (v) => v === cfg.season, can, (v) => set({ season: v as Cfg['season'] }));
  chips('cap', [2, 3, 4].map((n) => ({ v: n, label: String(n) })), (v) => v === cfg.cap, can, (v) => set({ cap: v as number }));
  const others = ids.filter((id) => id !== s.host && s.racers[id].online);
  const allReady = others.length > 0 && others.every((id) => s.racers[id].ready);
  const start = $<HTMLButtonElement>('vs-start');
  start.textContent = practice ? 'Start' : host ? 'Start match' : 'Waiting for the host';
  start.disabled = !practice && (!host || !allReady);
  start.title = practice || allReady ? '' : others.length ? 'Everyone else needs to be ready' : 'Waiting for at least one more barista';
  const ready = $<HTMLButtonElement>('vs-ready'), watching = !practice && !myRacer(), seat = open && ids.length < cfg.cap;
  ready.classList.toggle('hidden', (host || practice) && !watching);
  ready.textContent = watching ? (seat ? 'Take a seat' : 'Watching (no seat free)') : myRacer()?.ready ? 'Not ready' : "I'm ready";
  ready.disabled = watching && !seat;
  const waiting = others.filter((id) => !s.racers[id].ready).map((id) => esc(s.racers[id].name)).join(', ');
  if (!practice) html('vs-sub', watching ? 'You’re watching. Take a seat when one opens.'
    : host ? (others.length ? (allReady ? 'Everyone is ready. Start when you like.' : `Waiting for ${waiting} to ready up.`) : 'Share the code or link. 2–4 baristas can play.')
    : myRacer()?.ready ? (waiting ? `Waiting for ${waiting}, then the host starts.` : 'Waiting for the host to start.') : 'The host picks the rules. Ready up when you’re set.');
  if (practice) {
    const rec = loadRecords(), b = rec.best[recordKey({ mode: training ? 'training' : 'practice', mins: cfg.mins, pool: poolKey(cfg.pool), rules: s.rules })];
    html('vs-records', b ? `Best here: ☕ ${b.served} served · ${b.points} pts · ${Math.round(b.accuracy * 100)}% accuracy${b.pace ? ` · ${b.pace.toFixed(1)} s a drink` : ''} · ${b.runs} run${b.runs > 1 ? 's' : ''}` : 'No runs with these settings yet.');
  }
}

// ───────── podium ─────────
let podiumKey = '';
function podiumUi(s: VsState) {
  const round = s.rounds.at(-1);
  if (!round) return;
  const over = seriesOver(s), host = s.host === myId;
  const key = `${s.turn}/${over}/${host}/${Object.values(s.racers).map((r) => `${r.online}${r.ready}`).join()}`;
  drawPodium(round.lines, performance.now() / 1000);
  if (key === podiumKey) return;
  podiumKey = key;
  const lines = round.lines, names = (ids: string[]) => ids.map((id) => esc(s.racers[id]?.name ?? '?')).join(' & ');
  const win = round.winners;
  html('vs-podium-title', s.practice ? (s.untimed ? 'Training done' : 'Time!') : win.length > 1 ? 'A shared win!' : win.includes(myId) ? 'You win!' : `${names(win)} wins!`);
  const sw = seriesWinners(s);
  html('vs-podium-sub', s.practice ? `${lines[0].served} served in ${s.untimed ? mmss(s.clock) : s.left > 0.05 ? `${mmss(s.cfg.mins * 60 - s.left)} (ended early, not recorded)` : `${s.cfg.mins} min`}`
    : s.cfg.bestOf === 1 ? '' : over ? `Series over: ${names(sw)} ${sw.length > 1 ? 'share it' : 'takes it'} (${s.roster.map((id) => `${esc(s.racers[id].name)} ${+s.pts[id].toFixed(2)}`).join(' · ')})`
    : `Round ${s.round} of ${s.cfg.bestOf} · ${s.roster.map((id) => `${esc(s.racers[id].name)} ${+s.pts[id].toFixed(2)}`).join(' · ')}`);
  // awards: informational only, they never change the result
  const aw: string[] = [];
  const most = (f: (l: Line) => number, lo = false) => { const vals = lines.map(f).filter((v) => Number.isFinite(v)); if (!vals.length) return []; const b = lo ? Math.min(...vals) : Math.max(...vals); return lines.filter((l) => f(l) === b); };
  if (lines.length > 1) {
    const hard = most((l) => l.hard); if (hard[0]?.hard) aw.push(`🔥 Hardest menu: ${hard.map((l) => esc(l.name)).join(' & ')}`);
    const first = most((l) => l.first ?? Infinity, true); if (first[0]?.first !== null && first.length) aw.push(`⚡ First serve: ${first.map((l) => esc(l.name)).join(' & ')}`);
    const clean = most((l) => (l.served ? l.discards : Infinity), true); if (clean.length && clean[0].served) aw.push(`✨ Cleanest bar: ${clean.map((l) => esc(l.name)).join(' & ')}`);
  }
  if (lastBeat.length) aw.push(`🏅 New personal best: ${lastBeat.join(', ')}`);
  html('vs-awards', aw.map((a) => `<span>${a}</span>`).join(''));
  const secs = s.untimed ? s.clock : s.cfg.mins * 60;
  html('vs-stats', `<tr><th>Place</th><th>Barista</th><th>Served</th><th>Points</th><th>Accuracy</th><th>Pace</th></tr>` + lines.map((l) => {
    const acc = l.served + l.discards ? `${Math.round((l.served / (l.served + l.discards)) * 100)}%` : '—';
    return `<tr class="${l.id === myId ? 'me' : ''}"><td>${ord(l.place)}</td><td>${esc(l.name)}</td><td>${l.served}</td><td>${l.points}</td><td>${acc}</td><td>${l.served ? `${(secs / l.served).toFixed(1)} s` : '—'}</td></tr>`;
  }).join(''));
  html('vs-podium-note', runCode && s.practice && !s.untimed ? `Challenge code <b>${runCode}</b> <button class="mini" id="vs-code-copy">Copy</button> replays these exact tickets.` : '');
  const copy = document.getElementById('vs-code-copy');
  if (copy) copy.onclick = () => navigator.clipboard.writeText(runCode!).then(() => toast('Challenge code copied'));
  const next = $<HTMLButtonElement>('vs-podium-next'), ready = $<HTMLButtonElement>('vs-podium-ready');
  const others = s.roster.filter((id) => id !== s.host && s.racers[id].online);
  next.textContent = s.practice ? 'Go again' : over ? 'Rematch' : `Next round (${s.round + 1}/${s.cfg.bestOf})`;
  next.disabled = !s.practice && (!host || (over && !others.every((id) => s.racers[id].ready)));
  next.title = !host && !s.practice ? 'The host starts the next one' : '';
  ready.classList.toggle('hidden', host || !over || s.practice);
  ready.textContent = myRacer()?.ready ? 'Not ready' : 'Ready for a rematch';
  $('vs-podium-lobby').classList.toggle('hidden', !over);
  html('vs-rematch', !over || s.practice ? '' : s.roster.filter((id) => s.racers[id] && !s.racers[id].gone).map((id) => {
    const x = s.racers[id];
    return `${id === s.host ? '👑' : x.ready ? '✓' : '⏳'} ${esc(x.name)}`;
  }).join(' · ') + (host ? '' : ' (👑 starts the rematch)'));
}

/** Podium blocks: tied places stand at the same height. Characters hop unless motion is reduced. */
function drawPodium(lines: Line[], t: number) {
  const cv = $<HTMLCanvasElement>('vs-podium-art'), c = cv.getContext('2d')!;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.imageSmoothingEnabled = false;
  c.fillStyle = '#2a1f1a';
  c.fillRect(0, 0, cv.width, cv.height);
  const n = lines.length, w = Math.min(110, (cv.width - 40) / n), x0 = (cv.width - w * n) / 2;
  const slots = [...lines].sort((a, b) => a.place - b.place);
  // winners in the middle, then alternate outwards
  const pos: number[] = [];
  slots.forEach((_, i) => pos.push(Math.floor((n - 1) / 2) + (i % 2 ? Math.ceil(i / 2) : -i / 2)));
  slots.forEach((l, i) => {
    const h = [0, 70, 50, 34, 22][Math.min(l.place, 4)], x = x0 + pos[i] * w, y = cv.height - h;
    c.fillStyle = l.place === 1 ? '#e0a43a' : l.place === 2 ? '#c9c2b8' : l.place === 3 ? '#b87a4b' : '#6b5a50';
    c.fillRect(x + 6, y, w - 12, h);
    c.fillStyle = 'rgba(0,0,0,.25)';
    c.fillRect(x + 6, y + h - 6, w - 12, 6);
    c.fillStyle = '#1f1720';
    c.font = 'bold 18px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText(String(l.place), x + w / 2, y + 22);
    const r = S?.racers[l.id];
    if (r) {
      const hop = prefs.calm || l.place !== 1 ? 0 : Math.abs(Math.sin(t * 4 + i)) * 6;
      c.save();
      c.translate(x + w / 2, y - hop);
      c.scale(1.5, 1.5);
      CharacterSpriteRenderer.draw(c, 0, 0, r.look, 0, t, false, { role: 'player', held: null });
      c.restore();
      c.fillStyle = '#f4ead5';
      c.font = 'bold 12px system-ui, sans-serif';
      c.fillText(r.name, x + w / 2, y - 76);
      c.font = '11px system-ui, sans-serif';
      c.fillText(`☕ ${l.served} · ${l.points} pt`, x + w / 2, y - 62);
    }
  });
}

// ───────── wiring ─────────
function togglePref(k: 'sfx' | 'calm' | 'hints') {
  prefs[k] = !prefs[k];
  savePrefs();
  syncPrefs();
}
function syncPrefs() {
  $<HTMLInputElement>('vs-sfx').checked = prefs.sfx;
  $<HTMLInputElement>('vs-motion').checked = prefs.calm;
  $<HTMLInputElement>('vs-hints').checked = prefs.hints;
  $('vs-hint-btn').classList.toggle('on', prefs.hints);
}

function initUi(o: { code: string }) {
  addEventListener('keydown', onKey);
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());
  initBook();
  syncPrefs();
  for (const [id, k] of [['vs-sfx', 'sfx'], ['vs-motion', 'calm'], ['vs-hints', 'hints']] as const) $(id).onchange = () => togglePref(k);
  $('vs-copy').onclick = () => navigator.clipboard.writeText(`${location.origin}${location.pathname}?vs=${o.code}`).then(() => toast('Invite link copied!'));
  const home = () => location.assign(location.pathname);
  $('vs-leave').onclick = $('vs-podium-leave').onclick = home;
  initPause(practice ? 'Practice is still running: the clock keeps ticking.' : 'The race keeps going without you, so be quick.',
    { help: () => openBook(myRacer()?.cafe.vs?.tickets[0]?.drink), invite: practice ? undefined : `${location.origin}${location.pathname}?vs=${o.code}` });
  $('vs-pause-btn').onclick = () => { keys.clear(); togglePause(true); };
  $('vs-cancel-btn').onclick = () => send({ t: 'cancel' });
  canvas.addEventListener('pointerdown', (e) => { // click to walk there, in the close-up view
    if (!cam || !canMove() || e.button !== 0) return;
    goal = { x: (e.clientX / cam.zoom + cam.cx) / T - cam.ox, y: (e.clientY / cam.zoom + cam.cy) / T };
  });
  $('vs-ready').onclick = () => (myRacer() ? send({ t: 'ready', on: !myRacer()!.ready }) : takeSeat());
  $('vs-podium-ready').onclick = () => send({ t: 'ready', on: !myRacer()?.ready });
  $('vs-start').onclick = () => { if (practice) startPractice(); else send({ t: 'start' }); };
  $('vs-podium-next').onclick = () => {
    if (practice) return startPractice();
    send({ t: S && seriesOver(S) ? 'start' : 'next' });
  };
  $('vs-podium-lobby').onclick = () => { if (practice) freshPractice(); else showSettings = true; };
  $('vs-challenge-go').onclick = () => {
    const c = parseChallenge($<HTMLInputElement>('vs-challenge').value);
    if (typeof c === 'string') return void html('vs-err', esc(c));
    html('vs-err', '');
    const preset = poolKey(c.pool);
    local.cfg = { ...local.cfg, mins: c.mins, pool: c.pool, preset: preset.startsWith('custom') ? 'custom' : preset as Cfg['preset'] };
    training = false;
    startPractice(c.seed);
  };
  $('vs-book-btn').onclick = () => (bookOpen() ? closeBook() : openBook(myRacer()?.cafe.vs?.tickets[0]?.drink));
  $('vs-hint-btn').onclick = () => togglePref('hints');
  $('vs-view-btn').onclick = () => (fullView = !fullView);
  $('vs-chat-btn').onclick = () => $('vs-chat').classList.toggle('hidden');
  $('vs-end-btn').onclick = () => send({ t: 'end' });
  const chat = $('vs-chat');
  chat.innerHTML = `<div class="row2">${VS_EMOTES.map((e, i) => `<button class="mini emo" data-k="${e}" title="${'ZXCVF'[i]}">${e}</button>`).join('')}</div><div class="row2">${QUICK_CHAT.map((m) => `<button class="mini" data-k="${m}">${m}</button>`).join('')}</div>`;
  chat.onclick = (e) => { const k = (e.target as HTMLElement).closest<HTMLElement>('[data-k]')?.dataset.k; if (k) { emote(k); chat.classList.add('hidden'); } };
}

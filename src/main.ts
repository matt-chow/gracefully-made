/// <reference types="vite/client" />
import { attraction, DRINKS, hotkey, BOOK, BOOK_LABEL, unlocked, cleanliness, FURNITURE, furnRect, hasStation, heldName, PICKUP, REGISTER, seatTaken, zoneSeats, solids, STATIONS, TABLET, TABLET_LABEL, target, WALL_BAND } from '../shared/cafe.ts';
import { canPlace } from '../shared/shop.ts';
import { SLOTS, WAIT_PATIENCE } from '../shared/sim.ts';
import { CharacterSpriteRenderer, iconsReady, prop } from './sprites.ts';
import { EMOTES, type Dir, type ClientMsg, type Held, type ServerMsg, type State, type ZoneId } from '../shared/state.ts';
import { inRect, move, towards, ZONES } from '../shared/world.ts';
import { actAt, cafeIso, cafeProps, cupIcon, drawIcon, drawPlaced, drawStains, furnitureProps, isoPiece } from './cafeView.ts';
import { drawRoom, roomBounds } from './town/room.ts';
import { roomIso } from './zones.ts';
import { label, T } from './draw.ts';
import { musicOn, setMood, setPlace, startAudio, toggleMusic } from './audio.ts';
import { bookOpen, closeBook, initBook, openBook, renderBook, turn } from './book.ts';
import { initPause, pauseOpen, togglePause } from './pause.ts';
import { a11y, announce, held, initA11y, isUse } from './a11y.ts';
import { initTouch } from './touch.ts';
import { lobby } from './lobby.ts';
import { connect } from './net.ts';
import { connectSolo } from './solo.ts';
import { drawGround, props, type Drawable } from './scene.ts';
import { sitterActors, stepTraffic, walkerActors } from './campusTraffic.ts';
import { DOORS, doorOut, isoFacing, STRAY_SPOTS } from '../shared/townMap.ts';
import { stepSky, type Actor } from './town/render.ts';
import { BOUNDS, drawIso, isoX, isoY, signs, unIso } from './town/iso.ts';
import { hourNow, phaseAt, save, seasonNow, settings, weatherNow } from './settings.ts';
import { initSettings } from './settingsPanel.ts';
import { carActors, stepCars } from './town/traffic.ts';
import { closeTablet, initTablet, openTablet, renderTablet, showTab, TABS, tabletOpen } from './tablet.ts';
import { closeFurnish, furnishOpen, initFurnish, renderFurnish, toggleFurnish } from './furnish.ts';

const $ = (id: string) => document.getElementById(id)!;
/** Only touch the DOM when the HUD text actually changes (called every frame). */
const html = (id: string, v: string) => { const e = $(id); if (e.innerHTML !== v) e.innerHTML = v; return e; };
const canvas = $('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

// Persistent per browser so a reload/reconnect resumes the same barista. Test 2 players with a private window.
const myId = localStorage.getItem('gm.id') ?? crypto.randomUUID().replace(/-/g, '').slice(0, 16);
localStorage.setItem('gm.id', myId);
initA11y();

let S: State | null = null;
const me = { x: 0, y: 0, zone: 'street' as ZoneId, dir: 0 as Dir, moving: false };
if (import.meta.env.DEV) Object.assign(window, { me, state: () => S }); // poke the player from devtools while testing
/** Facing after the last doorway, until the movement keys are let go. */
let cameFrom: Dir | null = null;
type Remote = { x: number; y: number; tx: number; ty: number; zone: ZoneId; dir: Dir; moving: boolean };
const remotes = new Map<string, Remote>();
/** Emote bubbles by player id; they float up and fade over 3 s. */
const emotes = new Map<string, { k: string; at: number }>();
function emoteBubble(c: CanvasRenderingContext2D, id: string, x: number, y: number) {
  const e = emotes.get(id), age = e ? (performance.now() - e.at) / 3000 : 1;
  if (!e || age >= 1) return void emotes.delete(id);
  c.save();
  c.globalAlpha = Math.min(1, (1 - age) * 3);
  c.font = '14px system-ui, sans-serif';
  c.textAlign = 'center';
  c.fillText(e.k, x, y - age * 10);
  c.restore();
}
/** Sitting draws seated (and sipping, with a drink in hand); the server says who's in which seat. */
const sitOpts = (pl: { seat?: string | null; held: Held | null }, moving: boolean) =>
  pl.seat && !moving ? { sit: true, act: pl.held?.k === 'cup' ? 'drink' as const : null } : null;
const keys = new Set<string>();
let send: (m: ClientMsg) => void = () => {};

export function toast(msg: string) {
  const d = document.createElement('div');
  d.className = 'toast';
  d.textContent = msg;
  $('toasts').append(d);
  setTimeout(() => d.remove(), 3300);
}

// dev screenshots only: ?zone=library[&x=..&y=..] starts you in that room (read now; the lobby rewrites the URL)
const DEV_Q = new URLSearchParams(location.search);
const DEV_ZONE = import.meta.env.DEV ? DEV_Q.get('zone') as ZoneId | null : null;
// dev screenshots: &hour=..&season=..&weather=..&zoom=.. pin the clock and sky
if (import.meta.env.DEV && DEV_Q.has('hour')) save({ paused: true, hour: +DEV_Q.get('hour')!, since: Date.now(), season: (DEV_Q.get('season') ?? 'auto') as never, weather: (DEV_Q.get('weather') ?? 'auto') as never, zoom: +(DEV_Q.get('zoom') ?? 0) });
function onMsg(m: ServerMsg) {
  if (m.t === 'welcome') {
    S = m.s;
    const p = S.players[myId];
    Object.assign(me, { x: p.x, y: p.y, zone: p.zone, dir: p.dir });
    if (DEV_ZONE && ZONES[DEV_ZONE]) Object.assign(me, { zone: DEV_ZONE, x: +(DEV_Q.get('x') ?? 12), y: +(DEV_Q.get('y') ?? 2.7), dir: 3 });
    $('hud').classList.remove('hidden');
    if (!localStorage.getItem('gm.help')) { toggleHelp(true); localStorage.setItem('gm.help', '1'); }
  } else if (m.t === 's') {
    const was = new Set(S?.guests.filter((g) => g.st === 'wait').map((g) => g.id));
    S = m.s;
    const fresh = S.guests.filter((g) => g.st === 'wait' && g.drink && !was.has(g.id));
    if (fresh.length) announce(`New order: ${fresh.map((g) => g.drink).join(', ')}`);
    for (const [id, p] of Object.entries(S.players)) if (id !== myId) remote(id, p.x, p.y, p.zone, p.dir);
  } else if (m.t === 'p') {
    remote(m.id, m.x, m.y, m.zone, m.dir).moving = m.moving;
  } else if (m.t === 'toast') toast(m.msg);
  else if (m.t === 'emote') emotes.set(m.id, { k: m.k, at: performance.now() });
  else if (m.t === 'full') {
    $('lobby').classList.remove('hidden');
    $('lobby-err').textContent = 'That café is full (' + (m.cap ?? 2) + ' baristas). Try another code.';
  }
}

function remote(id: string, x: number, y: number, zone: ZoneId, dir: Dir) {
  let r = remotes.get(id);
  if (!r || r.zone !== zone) remotes.set(id, (r = { x, y, tx: x, ty: y, zone, dir, moving: false }));
  Object.assign(r, { tx: x, ty: y, dir });
  return r;
}

// Ambience mode: after 30s without input (or on demand) the HUD fades and the music softens.
// Nothing in the sim penalises idling, so it's safe to leave the café running as a cozy backdrop.
const IDLE_MS = 30_000;
let lastInput = performance.now();
let ambientNow = false, ambientOn = false;
const wake = () => { lastInput = performance.now(); ambientOn = false; };
const helpOpen = () => !$('help').classList.contains('hidden');
const toggleHelp = (on = !helpOpen()) => $('help').classList.toggle('hidden', !on);
const settingsOpen = () => !$('settings').classList.contains('hidden');
const toggleSettings = (on = !settingsOpen()) => $('settings').classList.toggle('hidden', !on);
const showMusic = () => $('music').classList.toggle('off', !musicOn());
addEventListener('pointerdown', wake);

let vsMode = false; // Barista VS has its own screen and keys (src/vsGame.ts)
addEventListener('keydown', (e) => {
  if (vsMode || !S) return;
  if (pauseOpen()) { if (e.key === 'Escape') togglePause(false); return; } // paused: only Esc (or the buttons) gets you out
  // Only text fields eat keys: a focused checkbox (the phone's Auto-restock) used to swallow every hotkey.
  if (e.target instanceof HTMLInputElement && e.target.type !== 'checkbox') return;
  const k = e.key.toLowerCase();
  const wasAmbient = ambientNow;
  wake();
  startAudio();
  if (k === 'i' && !wasAmbient) ambientOn = true;
  if (k === 'escape') {
    if (!tabletOpen() && !furnishOpen() && !bookOpen() && !helpOpen() && !settingsOpen() && !build) { keys.clear(); return togglePause(true); }
    closeTablet(); closeFurnish(); closeBook(); toggleHelp(false); toggleSettings(false); build = null;
  }
  if ((k === 't' || k === 'p') && S) tabletOpen() ? closeTablet() : openTablet();
  if (k === 'b' && S) bookOpen() ? closeBook() : openBook(S.drinks.at(-1));
  if (k === 'h' || k === '?') toggleHelp();
  const emote = EMOTES['zxcf'.indexOf(k)];
  if (emote && S && !keys.has(k)) { send({ t: 'emote', k: emote }); emotes.set(myId, { k: emote, at: performance.now() }); }
  if (k === 'v' && me.zone === 'street') viewpoint = (viewpoint + 2) % (DOORS.length + 1) - 1;
  if (k === 'o') toggleSettings();
  if (k === 'm') { toggleMusic(); showMusic(); }
  if (k === 'g' && S) toggleFurnish();
  if (k === 'r' && build && !PICK.includes(build) && !FURNITURE[kindOf(build)].anchor) rot = (rot + 1) % 4;
  if (k === 'alt') e.preventDefault(); // held for fine placement; don't let it focus the browser menu
  if (bookOpen() && (k === 'arrowleft' || k === 'arrowright')) { e.preventDefault(); turn(k === 'arrowleft' ? -1 : 1); return; }
  if (!keys.has(k) && S && isUse(k)) {
    e.preventDefault();
    const label = target(local(), myId)?.label;
    if (label === TABLET_LABEL) openTablet();
    else if (label === BOOK_LABEL) openBook();
    else if ((me.zone === 'cafe' || me.zone === 'street') && !label && trySit()) { /* sat down */ }
    else { syncPos(); send({ t: 'use' }); }
  }
  // Digits pick a hotbar slot; Shift+digit picks from the station you're at (kettle, mini fridge, syrup rack).
  const n = +(/^Digit([1-9])$/.exec(e.code)?.[1] ?? 0);
  // with the phone open, 1–3 switch its apps instead of the hotbar
  if (n && !e.shiftKey && tabletOpen()) { if (TABS[n - 1]) showTab(TABS[n - 1]); return; }
  const addon = S && n && e.shiftKey && me.zone === 'cafe' ? hotkey(me, n) : undefined;
  if (addon) { syncPos(); send({ t: 'addon', k: addon }); }
  else if (S && n && !e.shiftKey && n <= SLOTS) send({ t: 'slot', i: n - 1 });
  keys.add(k);
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());

const SPEED = 4.2;
let lastSent = '';
let sendTimer = 0;
let fade = 0; // black fade after walking through a door
/** Which build cells take the piece's top-left corner; recomputed when the state or piece changes. */
let fit: { s: unknown; key: string; cells: [number, number, boolean][] } = { s: null, key: '', cells: [] };
let fit_: typeof fit = { s: null, key: '', cells: [] }; // the iso room's build grid (its cells are diamonds)
/** v3: rooms drawn in iso (src/town/room.ts); the rest are still top-down until their pilots. */
const ISO_ROOMS = new Set<ZoneId>(['cafe', 'library', 'boardgame', 'lounge', 'gym', 'florist', 'staff', 'storage']);
const isoIn = (z: ZoneId) => z === 'street' || ISO_ROOMS.has(z);
/** Quarter turns for the piece being placed; R turns it. */
let rot = 0;
let build: string | null = null; // furniture kind being bought, 'stored:<kind>' placed from storage, or 'sell' | 'store' | 'move'
const PICK = ['sell', 'store', 'move'];
const kindOf = (b: string) => b.replace('stored:', '');
const mouse = { sx: -1, sy: -1, x: 0, y: 0 }; // screen px → world tiles (see toWorld)
const view = { cx: 0, cy: 0, zoom: 1, iso: false };
let inset = 0; // screen px the Orders panel takes on the left; eased so the room glides over instead of jumping
const lens = { x: 0, y: 0, t: 0, on: false }; // street camera (art px), eased

canvas.addEventListener('pointermove', (e) => { mouse.sx = e.clientX; mouse.sy = e.clientY; });
// outdoors the wheel steps the zoom (whole pixels only, so the art stays crisp); not saved, the Settings slider is
canvas.addEventListener('wheel', (e) => { if (isoIn(me.zone) && e.deltaY) settings.zoom = Math.max(-3, Math.min(2, settings.zoom - Math.sign(e.deltaY))); }, { passive: true });
canvas.addEventListener('pointerdown', (e) => {
  mouse.sx = e.clientX; mouse.sy = e.clientY;
  toWorld();
  if (S && !build && e.button === 0) return void (goal = { x: mouse.x, y: mouse.y, zone: me.zone }); // click to walk there
  if (!S || !build || me.zone === 'street') return;
  if (PICK.includes(build)) {
    // Small anchored pieces win over the table or wall under them; wall pieces are hit by their picture, not their footprint.
    const hit = (f: State['furniture'][number]) => { const r = furnRect(f); return inRect(FURNITURE[f.kind].anchor === 'wall' ? { ...r, y: r.y - 1.2, h: r.h + 1.2 } : r, mouse.x, mouse.y); };
    const f = S.furniture.filter((f) => f.zone === me.zone && hit(f)).sort((a, b) => +!FURNITURE[a.kind].anchor - +!FURNITURE[b.kind].anchor)[0];
    if (!f) return;
    send({ t: build === 'sell' ? 'sell' : 'store', id: f.id });
    // Moving = store it, then carry it on the cursor; Esc leaves it in storage.
    if (build === 'move') return void ((build = `stored:${f.kind}`), (rot = f.rot ?? 0));
  } else {
    const kind = kindOf(build), g = ghost(kind);
    if (!canPlace(S, kind, g.x, g.y, me.zone, rot)) return toast("Can't place that there");
    send({ t: 'place', kind, ...g, zone: me.zone, stored: build !== kind, rot });
  }
  if (!e.shiftKey || build.startsWith('stored:')) build = null;
});

function toWorld() {
  if (view.iso) return void Object.assign(mouse, unIso(mouse.sx / view.zoom + view.cx, mouse.sy / view.zoom + view.cy));
  mouse.x = (mouse.sx / view.zoom + view.cx) / T;
  mouse.y = (mouse.sy / view.zoom + view.cy) / T;
}

/** Furniture snaps to the half-tile build grid (quarter tiles while Alt is held), centred on the mouse. */
function ghost(kind: string) {
  const d = furnRect({ kind, x: 0, y: 0, rot }), n = keys.has('alt') ? 4 : 2;
  return { x: Math.round((mouse.x - d.w / 2) * n) / n, y: Math.round((mouse.y - d.h / 2) * n) / n };
}
const TOP = 4; // tiles of wall/sky visible above y=0
/** Click-to-move target; keys take over, arriving or getting stuck clears it. */
let goal: { x: number; y: number; zone: ZoneId } | null = null;

function update(dt: number) {
  const k = (b: Parameters<typeof held>[1]) => held(keys, b);
  let dx = (k('right') ? 1 : 0) - (k('left') ? 1 : 0);
  let dy = (k('down') ? 1 : 0) - (k('up') ? 1 : 0);
  if (isoIn(me.zone)) [dx, dy] = [dx + dy, dy - dx]; // outdoors the keys move along the screen; the grid runs diagonally under it
  if (dx || dy || goal?.zone !== me.zone || pauseOpen()) goal = null;
  else if (Math.hypot(goal.x - me.x, goal.y - me.y) < 0.15) goal = null;
  else { dx = goal.x - me.x; dy = goal.y - me.y; }
  // Just came through a door or stairwell: the key that carried you in shouldn't turn you round and walk you back out.
  if (!dx && !dy) cameFrom = null;
  if (cameFrom === 0 && dy < 0) dy = 0;
  if (cameFrom === 3 && dy > 0) dy = 0;
  if (cameFrom === 1 && dx > 0) dx = 0;
  if (cameFrom === 2 && dx < 0) dx = 0;
  me.moving = !!(dx || dy);
  if (me.moving) {
    const n = Math.hypot(dx, dy);
    const step = Math.min(SPEED * dt, goal ? n : Infinity); // don't overshoot a clicked spot
    dx = (dx / n) * step;
    dy = (dy / n) * step;
    me.dir = isoIn(me.zone) ? isoFacing(dx, dy, me.dir) : Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
    const zone = ZONES[me.zone];
    const from = { x: me.x, y: me.y };
    Object.assign(me, move(zone, solids(S!, me.zone), me.x, me.y, dx, dy));
    if (goal && Math.hypot(me.x - from.x, me.y - from.y) < SPEED * dt * 0.2) goal = null; // walked into something: stop
    const exit = zone.exits.find((e) => inRect(e.r, me.x, me.y) && unlocked(S!, e.to));
    if (exit) {
      Object.assign(me, { zone: exit.to, x: exit.spawn.x, y: exit.spawn.y, dir: exit.dir });
      cameFrom = exit.dir;
      fade = 1;
    }
  }

  for (const r of remotes.values()) {
    const a = Math.min(1, dt * 10);
    r.x += (r.tx - r.x) * a;
    r.y += (r.ty - r.y) * a;
  }

  sendTimer -= dt;
  if (sendTimer <= 0) syncPos();
}

/** E with nothing to use: sit on the nearest free seat within reach. */
function trySit() {
  const free = zoneSeats(S!, me.zone).filter((st) => !seatTaken(S!, st.key, myId) && Math.hypot(st.x - me.x, st.y - me.y) < 1.4)
    .sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
  if (!free) return false;
  syncPos();
  send({ t: 'sit', key: free.key });
  Object.assign(me, { x: free.x, y: free.y, dir: free.dir ?? me.dir });
  return true;
}

/** Sends our position if it changed; also called right before "use" so the server sees where we're standing. */
function syncPos() {
  const msg = { t: 'pos' as const, x: +me.x.toFixed(2), y: +me.y.toFixed(2), zone: me.zone, dir: me.dir, moving: me.moving };
  const key = JSON.stringify(msg);
  if (key === lastSent) return;
  send(msg);
  lastSent = key;
  sendTimer = 0.1;
}

/** Server state with my own position swapped in, so prompts match what I see. */
function local(): State {
  return { ...S!, players: { ...S!.players, [myId]: { ...S!.players[myId], x: me.x, y: me.y, zone: me.zone } } };
}

/** Orders waiting at the pickup, oldest first, numbered like the bubbles over their heads (cafeView bubble()). */
const ORDERS_SHOWN = 6;
function orders(s: State) {
  const wait = s.guests.filter((g) => g.st === 'wait' && g.drink), line = s.guests.filter((g) => g.st === 'queue').length;
  const el = html('orders', !wait.length && !line ? '' : `<h4>Orders</h4>${wait.slice(0, ORDERS_SHOWN).map((g, i) => {
    const left = Math.max(0, 1 - g.t / WAIT_PATIENCE), pct = Math.round(left * 20) * 5; // 5% steps: the DOM only changes now and then
    return `<div class="order${left < 0.25 ? ' late' : ''}"><span class="num">${i + 1}</span><img src="${cupIcon(g.drink!)}" alt="" width="28" height="28"><b>${DRINKS[g.drink!].name}</b><span class="wait" title="Patience left"><i style="width:${pct}%"></i></span></div>`;
  }).join('')}${wait.length > ORDERS_SHOWN ? `<small>+${wait.length - ORDERS_SHOWN} more</small>` : ''}${line ? `<small>${line} waiting to order</small>` : ''}`);
  el.classList.toggle('hidden', !el.innerHTML);
}
const LOW = 3;
const SUPPLY_ICON = { beans: '☕', milk: '🥛', choc: '🍫', vanilla: '🍦', caramel: '🍮', matcha: '🍵', tea: '🍃', chai: '🍂', cups: '🥤' };
function hud() {
  if (!S) return;
  html('money', `$${Math.floor(S.money)}`);
  orders(S);
  const inv = S.inv;
  const clean = Math.round(cleanliness(S) * 100);
  html('extra-stats', `${S.test ? '<span class="stat" title="Test room: endless money and stock">🧪 Test</span>' : ''}<span class="stat" title="Rating (attraction)">✨ ${attraction(S)}</span>${clean < 80 ? `<span class="stat warn" title="Cleanliness: wash mugs and scrub spills">🧽 ${clean}%</span>` : ''}`);
  const h = hourNow(), clock = `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
  const low = Object.entries(SUPPLY_ICON).filter(([k]) => inv[k as keyof typeof inv] < LOW).map(([k, i]) => `${i} ${inv[k as keyof typeof inv]}`);
  html('hud-right', `<span class="stat" title="Local time (O for settings)">${settings.paused ? '⏸' : '🕒'} ${clock}</span>`
    + (low.length ? `<span class="stat warn" title="Running low: restock on the phone (P)">low: ${low.join(' ')}</span>` : ''));
  const s = local();
  const t = target(s, myId);
  const held = S.players[myId]?.held;
  const text = t ? (t.label.startsWith('…') ? t.label.slice(1) : t.label.startsWith('[') ? t.label : `<kbd>E</kbd> ${t.label}`) : '';
  if (build) {
    const what = PICK.includes(build) ? `Click furniture to ${build} it`
      : build.startsWith('stored:') ? `Click to place ${FURNITURE[kindOf(build)].name} (from storage)`
      : `Click to place ${FURNITURE[build].name} (${FURNITURE[build].price})`;
    html('prompt', me.zone !== 'street' ? `${what}${PICK.includes(build) ? '' : FURNITURE[kindOf(build)].anchor ? ` · goes on ${FURNITURE[kindOf(build)].anchor === 'wall' ? 'the back wall' : 'a table'} · <kbd>Alt</kbd> fine` : ' · <kbd>R</kbd> rotate · <kbd>Alt</kbd> fine'} · <kbd>Shift</kbd> keep going · <kbd>Esc</kbd> done` : 'Head inside to arrange furniture').classList.remove('hidden');
    return;
  }
  const pr = html('prompt', (held ? `<span class="held">Holding: ${heldName(held)}</span>` : '') + text.replace(/\[(\d)\]/g, '<kbd>⇧$1</kbd>'));
  pr.classList.toggle('hidden', !pr.innerHTML);
}

/** Bottom-centre hotbar; a slot's DOM is only touched when its contents change. */
const slotKeys: string[] = [];
function hotbar() {
  const p = S?.players[myId];
  if (!p) return;
  const bar = $('hotbar');
  if (!bar.children.length) for (let i = 0; i < SLOTS; i++) {
    const b = document.createElement('button');
    b.className = 'slot';
    b.innerHTML = `<canvas width="32" height="32"></canvas><kbd>${i + 1}</kbd><b></b>`;
    b.onclick = () => send({ t: 'slot', i });
    bar.append(b);
  }
  for (let i = 0; i < SLOTS; i++) {
    const on = i === (p.slot ?? 0);
    const h: Held | null = on ? p.held : p.bag?.[i] ?? null;
    const key = `${on}${iconsReady()}${JSON.stringify(h)}`;
    if (slotKeys[i] === key) continue;
    slotKeys[i] = key;
    const b = bar.children[i] as HTMLElement;
    b.classList.toggle('on', on);
    b.title = h ? heldName(h) : 'Empty slot';
    b.setAttribute('aria-label', `Slot ${i + 1}: ${b.title}`);
    b.querySelector('b')!.textContent = h?.k === 'mugs' && h.n > 1 ? String(h.n) : '';
    drawIcon(b.querySelector('canvas')!.getContext('2d')!, h);
  }
}

// ───────── main street: the v2 renderer at whole-pixel zoom into an offscreen buffer ─────────
const sbuf = document.createElement('canvas'), sb = sbuf.getContext('2d')!;
/** V cycles the camera between shopfronts without moving anyone; walking hands it back to you. */
let viewpoint = -1;

function street(t: number, dpr: number) {
  const s = S!, z = Math.max(1, Math.round(canvas.width / 480) + settings.zoom); // device px per art px: about 15 tiles across, close to the street
  const vw = Math.ceil(canvas.width / z), vh = Math.ceil(canvas.height / z);
  if (sbuf.width !== vw || sbuf.height !== vh) Object.assign(sbuf, { width: vw, height: vh });
  const clamp = (v: number, lo: number, hi: number) => (hi < lo ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));
  if (me.moving) viewpoint = -1;
  const f = viewpoint < 0 ? me : doorOut(DOORS[viewpoint]);
  const gx = clamp(isoX(f.x, f.y) - vw / 2, BOUNDS.l, BOUNDS.r - vw), gy = clamp(isoY(f.x, f.y, 24) - vh / 2, BOUNDS.t, BOUNDS.b - vh);
  const dt = Math.min(0.1, t - lens.t), k = a11y.calm ? 1 : 1 - Math.exp(-dt * 6);
  if (!lens.on) Object.assign(lens, { x: gx, y: gy, on: true });
  else lens.x += (gx - lens.x) * k, lens.y += (gy - lens.y) * k;
  lens.t = t;
  stepSky(phaseAt(hourNow()), weatherNow(), dt, seasonNow());
  stepTraffic(s, t);

  const actors: Actor[] = [...walkerActors(t, t), ...sitterActors(t, t)];
  const tags: [string, number, number, string][] = [];
  const people = [{ id: myId, x: me.x, y: me.y, dir: me.dir, moving: me.moving }];
  for (const [id, r] of remotes) if (r.zone === 'street' && s.players[id]?.online) people.push({ id, ...r });
  for (const p of people) {
    const pl = s.players[p.id];
    if (!pl) continue;
    actors.push({ x: p.x, y: p.y, me: p.id === myId, player: true, draw: (c, sx, sy) => CharacterSpriteRenderer.draw(c, sx, sy, pl.look, p.dir, t, p.moving, { role: 'player', held: pl.held, iso: true, ...sitOpts(pl, p.moving) }) });
    tags.push([pl.name, isoX(p.x, p.y), isoY(p.x, p.y, 34), p.id]);
  }
  for (const m of s.strays) {
    const sp = STRAY_SPOTS[m.i];
    if (sp) actors.push({ x: sp.x, y: sp.y, hw: 0.1, hd: 0.1, h: 20, draw: (c, sx, sy) => { prop(c, 'strayMug', sx, sy - sp.z); } });
  }
  stepCars(dt, actors.filter((a) => a.h === undefined));
  actors.push(...carActors());
  const cam = { x: Math.round(lens.x), y: Math.round(lens.y) };
  drawIso(sb, { cam, w: vw, h: vh, t, actors, open: (zz) => unlocked(s, zz), look: s.facade });

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sbuf, 0, 0, vw * z, vh * z);
  // name tags and shop signs at screen resolution so the text stays sharp
  ctx.setTransform(z, 0, 0, z, -cam.x * z, -cam.y * z);
  for (const [name, x, y] of signs) if (Math.abs(x - isoX(me.x, me.y)) < 340 && Math.abs(y - isoY(me.x, me.y)) < 220) label(ctx, name, x, y, '#ffd98a');
  for (const [name, x, y, id] of tags) { label(ctx, name, x, y); emoteBubble(ctx, id, x, y - 12); }
  Object.assign(view, { cx: cam.x, cy: cam.y, zoom: z / dpr, iso: true });
  toWorld();
}

// ───────── v3 interiors: rooms in iso, same buffer and whole-pixel zoom as the street ─────────
function room(t: number, dpr: number) {
  const s = S!, z = Math.max(1, Math.round(canvas.width / 480) + settings.zoom);
  const vw = Math.ceil(canvas.width / z), vh = Math.ceil(canvas.height / z);
  if (sbuf.width !== vw || sbuf.height !== vh) Object.assign(sbuf, { width: vw, height: vh });
  // keep the room clear of the Orders panel: centre it in the space to its right
  const ord = $('orders'), want = ord.offsetParent ? ord.getBoundingClientRect().right + 6 : 0;
  inset = a11y.calm || Math.abs(want - inset) < 1 ? want : inset + (want - inset) * 0.15;
  const ix = (inset * dpr) / z, B = roomBounds(me.zone);
  const fit = (v: number, lo: number, hi: number) => (hi < lo ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));
  const gx = fit(isoX(me.x, me.y) - (vw + ix) / 2, B.l - ix, B.r - vw), gy = fit(isoY(me.x, me.y, 24) - vh / 2, B.t, B.b - vh);
  const dt = Math.min(0.1, t - lens.t), k = a11y.calm ? 1 : 1 - Math.exp(-dt * 6);
  if (!lens.on) Object.assign(lens, { x: gx, y: gy, on: true });
  else lens.x += (gx - lens.x) * k, lens.y += (gy - lens.y) * k;
  lens.t = t;
  const scene = me.zone === 'cafe' ? cafeIso(s, t) : roomIso(s, me.zone as Exclude<ZoneId, 'street' | 'cafe'>, t), tags: [string, number, number, string][] = [];
  const people = [{ id: myId, x: me.x, y: me.y, dir: me.dir, moving: me.moving }];
  for (const [id, r] of remotes) if (r.zone === me.zone && s.players[id]?.online) people.push({ id, ...r });
  for (const p of people) {
    const pl = s.players[p.id];
    if (!pl) continue;
    scene.actors.push({ x: p.x, y: p.y, me: p.id === myId, player: true, draw: (c, sx, sy) => CharacterSpriteRenderer.draw(c, sx, sy, pl.look, p.dir, t, p.moving, { role: 'player', held: pl.held, iso: true, act: !p.moving ? actAt(s, p.x, p.y) : null, ...sitOpts(pl, p.moving) }) });
    tags.push([pl.name, isoX(p.x, p.y), isoY(p.x, p.y, 44), p.id]);
  }
  const cam = { x: Math.round(lens.x), y: Math.round(lens.y) };
  const ghostIt = build && !PICK.includes(build) && mouse.sx >= 0 && !FURNITURE[kindOf(build)].anchor ? isoPiece({ kind: kindOf(build), ...ghost(kindOf(build)), rot }) : null;
  drawRoom(sb, { cam, w: vw, h: vh, ...scene });
  if (ghostIt) { sb.globalAlpha = 0.6; ghostIt.draw(sb); sb.globalAlpha = 1; }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sbuf, 0, 0, vw * z, vh * z);
  ctx.setTransform(z, 0, 0, z, -cam.x * z, -cam.y * z);
  const diamond = (x: number, y: number, w: number, h: number) => {
    ctx.beginPath(); ctx.moveTo(isoX(x, y), isoY(x, y)); ctx.lineTo(isoX(x + w, y), isoY(x + w, y)); ctx.lineTo(isoX(x + w, y + h), isoY(x + w, y + h)); ctx.lineTo(isoX(x, y + h), isoY(x, y + h)); ctx.closePath();
  };
  if (build && !PICK.includes(build) && !FURNITURE[kindOf(build)].anchor) { // build grid on the floor, each cell tinted by whether the piece fits there
    const kind = kindOf(build), key = `${kind}/${me.zone}/${rot}`, r = ZONES[me.zone].walk;
    if (fit_.s !== s || fit_.key !== key) {
      fit_ = { s, key, cells: [] };
      for (let y = Math.ceil(r.y * 2) / 2; y < r.y + r.h; y += 0.5) for (let x = Math.ceil(r.x * 2) / 2; x < r.x + r.w; x += 0.5) fit_.cells.push([x, y, canPlace(s, kind, x, y, me.zone, rot)]);
    }
    for (const [x, y, ok] of fit_.cells) { ctx.fillStyle = ok ? 'rgba(110,190,120,.22)' : 'rgba(200,85,61,.2)'; diamond(x, y, 0.5, 0.5); ctx.fill(); }
    const g = ghost(kind), d = furnRect({ kind, ...g, rot });
    ctx.fillStyle = canPlace(s, kind, g.x, g.y, me.zone, rot) ? 'rgba(79,122,90,.45)' : 'rgba(200,85,61,.5)';
    diamond(g.x, g.y, d.w, d.h); ctx.fill();
  }
  scene.over(ctx);
  for (const [name, x, y, id] of tags) { label(ctx, name, x, y); emoteBubble(ctx, id, x, y - 12); }
  if (helpOpen() && me.zone === 'cafe') {
    const spots = [...STATIONS.filter((st) => hasStation(s, st.kind)), { r: REGISTER, name: 'Register' }, { r: PICKUP, name: 'Pickup' }, { r: TABLET, name: 'Tablet' }, { r: BOOK, name: 'Recipe book' }];
    spots.forEach(({ r, name }, i) => label(ctx, name, isoX(r.x + r.w / 2, r.y + r.h / 2), isoY(r.x + r.w / 2, r.y + r.h / 2, 40 + (i % 2) * 11), '#ffd98a'));
  }
  Object.assign(view, { cx: cam.x, cy: cam.y, zoom: z / dpr, iso: true });
  toWorld();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const night = Math.max(0, Math.cos((hourNow() / 24) * Math.PI * 2)) * 0.14;
  if (night > 0.01) { ctx.fillStyle = `rgba(24,28,70,${night})`; ctx.fillRect(0, 0, canvas.width, canvas.height); }
}

function render(t: number) {
  if (!S) return;
  const dpr = devicePixelRatio || 1;
  const cw = innerWidth, ch = innerHeight;
  if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
  }
  if (me.zone === 'street') { street(t, dpr); return overlays(); }
  if (ISO_ROOMS.has(me.zone)) { room(t, dpr); return overlays(); }
  lens.on = false;
  view.iso = false;
  const zone = ZONES[me.zone];
  // whole device pixels per world pixel keep the pixel art crisp
  const zoom = Math.max(1, Math.round(Math.max(1.8, Math.min(cw / (15 * T), ch / (9 * T))) * dpr) + settings.zoom) / dpr;
  // frame the room in the space right of the Orders panel so it never covers the counter (zoom stays put: it only steps in whole pixels)
  const ord = $('orders'), want = ord.offsetParent ? ord.getBoundingClientRect().right + 6 : 0;
  inset = a11y.calm || Math.abs(want - inset) < 1 ? want : inset + (want - inset) * 0.15;
  const vw = (cw - inset) / zoom, vh = ch / zoom;
  const cam = (p: number, view: number, size: number) => (size * T < view ? (size * T - view) / 2 : Math.min(Math.max(p * T - view / 2, 0), size * T - view));
  const cx = cam(me.x, vw, zone.w) - inset / zoom, cy = cam(me.y - 0.6 + TOP, vh, zone.h + TOP) - TOP * T;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#2a1f1a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(zoom * dpr, 0, 0, zoom * dpr, -Math.round(cx * zoom * dpr), -Math.round(cy * zoom * dpr));
  Object.assign(view, { cx, cy, zoom });
  toWorld();

  ctx.imageSmoothingEnabled = false;
  drawGround(ctx, S, me.zone, t);
  if (me.zone === 'cafe') drawStains(ctx, S);
  const list: Drawable[] = props(ctx, S, me.zone, t);
  if (me.zone === 'cafe') list.push(...cafeProps(ctx, S, t));
  else list.push(...furnitureProps(ctx, S, me.zone, t));
  const people = [{ id: myId, x: me.x, y: me.y, dir: me.dir, moving: me.moving }];
  for (const [id, r] of remotes) if (r.zone === me.zone && S.players[id]?.online) people.push({ id, ...r });
  for (const p of people) {
    const pl = S.players[p.id];
    if (pl) list.push({ y: p.y, draw: () => { CharacterSpriteRenderer.draw(ctx, p.x * T, p.y * T, pl.look, p.dir, t, p.moving, { role: 'player', held: pl.held, act: me.zone === 'cafe' && !p.moving ? actAt(S!, p.x, p.y) : null, ...sitOpts(pl, p.moving) }); label(ctx, pl.name, p.x * T, p.y * T - 50); emoteBubble(ctx, p.id, p.x * T, p.y * T - 62); } });
  }
  list.sort((a, b) => a.y - b.y);
  for (const d of list) d.draw();
  if (helpOpen() && me.zone === 'cafe') { // quick info: name everything you can use
    const spots = [...STATIONS.filter((st) => hasStation(S!, st.kind)), { r: REGISTER, name: 'Register' }, { r: PICKUP, name: 'Pickup' }, { r: TABLET, name: 'Tablet' }, { r: BOOK, name: 'Recipe book' }];
    spots.forEach(({ r, name }, i) => label(ctx, name, (r.x + r.w / 2) * T, r.y * T - (r.y < 2 ? 30 : 40) - (i % 2) * 11, '#ffd98a'));
  }

  if (build) { // build grid over the walkable floor, each cell tinted by whether the piece fits there
    const walk = ZONES[me.zone].walk, onWall = !PICK.includes(build) && FURNITURE[kindOf(build)].anchor === 'wall';
    const r = onWall ? { x: walk.x, y: WALL_BAND.top, w: walk.w, h: WALL_BAND.bottom - WALL_BAND.top } : walk;
    if (!PICK.includes(build)) {
      const kind = kindOf(build), key = `${kind}/${me.zone}/${rot}`;
      if (fit.s !== S || fit.key !== key) {
        fit = { s: S, key, cells: [] };
        for (let y = Math.ceil(r.y * 2) / 2; y < r.y + r.h; y += 0.5) for (let x = Math.ceil(r.x * 2) / 2; x < r.x + r.w; x += 0.5) fit.cells.push([x, y, canPlace(S, kind, x, y, me.zone, rot)]);
      }
      for (const [x, y, ok] of fit.cells) { ctx.fillStyle = ok ? 'rgba(110,190,120,.22)' : 'rgba(200,85,61,.2)'; ctx.fillRect(x * T, y * T, T / 2, T / 2); }
    }
    ctx.strokeStyle = 'rgba(255,240,200,.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = Math.ceil(r.x * 2) / 2; x <= r.x + r.w; x += 0.5) { ctx.moveTo(x * T + 0.5, r.y * T); ctx.lineTo(x * T + 0.5, (r.y + r.h) * T); }
    for (let y = Math.ceil(r.y * 2) / 2; y <= r.y + r.h; y += 0.5) { ctx.moveTo(r.x * T, y * T + 0.5); ctx.lineTo((r.x + r.w) * T, y * T + 0.5); }
    ctx.stroke();
  }
  if (build && !PICK.includes(build) && mouse.sx >= 0) {
    const kind = kindOf(build), g = ghost(kind), d = furnRect({ kind, ...g, rot });
    ctx.globalAlpha = 0.65;
    drawPlaced(ctx, { kind, ...g, rot }, t);
    ctx.globalAlpha = 1;
    ctx.fillStyle = canPlace(S, kind, g.x, g.y, me.zone, rot) ? 'rgba(79,122,90,.35)' : 'rgba(200,85,61,.4)';
    ctx.fillRect(g.x * T, g.y * T, d.w * T, d.h * T);
  }

  // the local clock tints indoors a little at night (the street lights itself in street())
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const night = Math.max(0, Math.cos((hourNow() / 24) * Math.PI * 2)) * 0.14;
  if (night > 0.01) {
    ctx.fillStyle = `rgba(24,28,70,${night})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  overlays();
}

/** Ambience vignette and the door fade, over either renderer. */
const ROOM_NAME: Record<ZoneId, string> = { street: 'Street', cafe: 'Café', library: 'Library', boardgame: 'Boardgame', lounge: 'Lounge', gym: 'Gym', florist: 'Florist', staff: 'Staff room', storage: 'Storage' };
/** A pin at the screen edge for every teammate out of sight: it points at them, or at the door that leads to their room. */
function teammatePins() {
  const dpr = devicePixelRatio || 1, W = canvas.width, H = canvas.height;
  // keep clear of the HUD: money/clock up top, dock along the bottom
  const box = { l: 28 * dpr, r: W - 28 * dpr, t: 84 * dpr, b: H - 104 * dpr };
  const mx = W / 2, my = H / 2;
  for (const [id, r] of remotes) {
    const pl = S!.players[id];
    if (!pl?.online) continue;
    const p = towards(me.zone, r.zone, r.x, r.y);
    const sx = ((view.iso ? isoX(p.x, p.y) : p.x * T) - view.cx) * view.zoom * dpr, sy = ((view.iso ? isoY(p.x, p.y, r.zone === me.zone ? 26 : 0) : (p.y - (r.zone === me.zone ? 0.8 : 0)) * T) - view.cy) * view.zoom * dpr;
    const inside = sx >= box.l && sx <= box.r && sy >= box.t && sy <= box.b;
    if (inside && r.zone === me.zone) continue; // in view: their name tag is enough
    // slide the pin from the centre toward them until it meets the box
    const dx = sx - mx, dy = sy - my;
    const k = inside ? 1 : Math.min(dx > 0 ? (box.r - mx) / dx : dx < 0 ? (box.l - mx) / dx : Infinity, dy > 0 ? (box.b - my) / dy : dy < 0 ? (box.t - my) / dy : Infinity);
    const x = Math.round(mx + dx * k), y = Math.round(my + dy * k), a = inside ? Math.PI / 2 : Math.atan2(dy, dx);
    const u = 2 * dpr, rad = 9 * u;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#1f1d2e';
    ctx.beginPath(); ctx.arc(0, 0, rad + u, 0, 7); ctx.fill();
    ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(rad + 7 * u, 0); ctx.lineTo(rad - u, -5 * u); ctx.lineTo(rad - u, 5 * u); ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.fillStyle = pl.look.shirt;
    ctx.beginPath(); ctx.arc(0, 0, rad - u, 0, 7); ctx.fill();
    ctx.fillStyle = '#f5ead2';
    ctx.font = `700 ${7 * u}px Fredoka, system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText((pl.name.trim()[0] ?? '?').toUpperCase(), 0, u / 2);
    const tag = r.zone === me.zone ? pl.name : `${pl.name} · ${ROOM_NAME[r.zone]}`;
    ctx.font = `600 ${6 * u}px Fredoka, system-ui, sans-serif`;
    const tw = ctx.measureText(tag).width + 8 * u, ty = (y > H / 2 ? -1 : 1) * (rad + 9 * u);
    const tx = Math.min(W - 6 * u - x - tw / 2, Math.max(6 * u - x + tw / 2, 0)); // slide the tag back on screen near an edge
    ctx.fillStyle = 'rgba(31, 29, 46, .88)';
    ctx.beginPath(); ctx.roundRect(tx - tw / 2, ty - 5 * u, tw, 10 * u, 3 * u); ctx.fill();
    ctx.fillStyle = '#f5ead2';
    ctx.fillText(tag, tx, ty + u / 2);
    ctx.restore();
  }
}

function overlays() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!ambientNow) teammatePins();
  if (ambientNow) {
    const g = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, canvas.height * 0.3, canvas.width / 2, canvas.height / 2, canvas.height * 0.9);
    g.addColorStop(0, 'rgba(20,12,16,0)');
    g.addColorStop(1, 'rgba(20,12,16,.45)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  if (fade > 0) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = `rgba(20,12,16,${fade})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}

let last = performance.now();
let moodZone: ZoneId | null = null;
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (S) update(dt);
  fade = Math.max(0, fade - dt * 2.5);
  render(now / 1000);
  hud();
  hotbar();
  if (S) { renderTablet(S); renderFurnish(S); renderBook(S); }
  // Don't fade the HUD out from under someone who's reading.
  const amb = ambientOn || (settings.hudFade && now - lastInput > IDLE_MS && !bookOpen() && !helpOpen() && !tabletOpen() && !furnishOpen() && !settingsOpen());
  setPlace(me.zone, me.x, me.y, weatherNow(), hourNow());
  if (amb !== ambientNow || me.zone !== moodZone) {
    ambientNow = amb;
    moodZone = me.zone;
    $('hud').classList.toggle('ambient', amb);
    setMood(amb, me.zone);
  }
  requestAnimationFrame(frame);
}

lobby().then(({ code, name, look, solo, vs, cap, title }) => {
  initTouch();
  if (vs) { vsMode = true; return void import('./vsGame.ts').then((m) => m.startVs({ code, name, look, solo })); }
  $('room-code').textContent = code;
  document.querySelector('.stat.room')!.classList.toggle('hidden', solo);
  $('copy-link').onclick = () => navigator.clipboard.writeText(location.href).then(() => toast('Invite link copied!'));
  initTablet((m) => send(m));
  initFurnish((m) => send(m), (kind) => (build = kind));
  startAudio();
  showMusic();
  $('music').onclick = () => { toggleMusic(); showMusic(); };
  $('build-btn').onclick = toggleFurnish;
  $('ambient-btn').onclick = (e) => { e.stopPropagation(); ambientOn = true; };
  $('shop-btn').onclick = () => (tabletOpen() ? closeTablet() : openTablet());
  initBook();
  $('book-btn').onclick = () => (bookOpen() ? closeBook() : openBook(S?.drinks.at(-1)));
  $('help-btn').onclick = () => toggleHelp();
  $('help-close').onclick = () => toggleHelp(false);
  $('settings-btn').onclick = () => toggleSettings();
  initSettings(() => toggleSettings(false));
  // a fresh page load is the menu; solo saves on pagehide, and dropping ?room= keeps the invite from re-picking multiplayer
  $('main-menu').onclick = () => location.assign(location.pathname);
  initPause(solo ? 'Your café is on hold until you resume.' : 'Your teammates keep the café running while you’re away.',
    { settings: () => toggleSettings(true), help: () => toggleHelp(true), invite: solo ? undefined : location.href });
  $('pause-btn').onclick = () => { keys.clear(); togglePause(true); };
  $('reset-btn').onclick = () => {
    if (confirm(`Reset this café${solo ? '' : ' for everyone'}? Money, recipes, furniture, staff and unlocked rooms will be wiped. This cannot be undone.`)) send({ t: 'reset' });
  };
  const hello = (): ClientMsg => ({ t: 'hello', id: myId, name, look, cap, title });
  send = solo ? connectSolo(hello, onMsg) : connect(code, hello, onMsg, (s) => ($('status').textContent = s));
  requestAnimationFrame(frame);
});

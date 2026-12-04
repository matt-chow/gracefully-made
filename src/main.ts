/// <reference types="vite/client" />
import { addonsFor, attraction, BOOK, BOOK_LABEL, unlocked, cleanliness, DRINKS, FURNITURE, furnRect, hasStation, heldName, PICKUP, REGISTER, solids, STATIONS, TABLET, TABLET_LABEL, target } from '../shared/cafe.ts';
import { canPlace } from '../shared/shop.ts';
import { SLOTS } from '../shared/sim.ts';
import { CharacterSpriteRenderer, iconsReady } from './sprites.ts';
import type { Dir, Held, ServerMsg, State, ZoneId } from '../shared/state.ts';
import { inRect, move, ZONES } from '../shared/world.ts';
import { cafeProps, drawIcon, drawPlaced, drawStains, furnitureProps } from './cafeView.ts';
import { label, T } from './draw.ts';
import { musicOn, setMood, startAudio, toggleMusic } from './audio.ts';
import { bookOpen, closeBook, initBook, openBook, renderBook, turn } from './book.ts';
import { lobby } from './lobby.ts';
import { connect } from './net.ts';
import { drawGround, props, type Drawable } from './scene.ts';
import { sky, sortY, viewer } from './campusView.ts';
import { stepTraffic, trafficProps } from './campusTraffic.ts';
import { HUB } from '../shared/campusMap.ts';
import { closeTablet, initTablet, openTablet, renderTablet, tabletOpen } from './tablet.ts';

const $ = (id: string) => document.getElementById(id)!;
/** Only touch the DOM when the HUD text actually changes (called every frame). */
const html = (id: string, v: string) => { const e = $(id); if (e.innerHTML !== v) e.innerHTML = v; return e; };
const canvas = $('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

// Persistent per browser so a reload/reconnect resumes the same barista. Test 2 players with a private window.
const myId = localStorage.getItem('gm.id') ?? crypto.randomUUID().replace(/-/g, '').slice(0, 16);
localStorage.setItem('gm.id', myId);

let S: State | null = null;
const me = { x: 0, y: 0, zone: 'street' as ZoneId, dir: 0 as Dir, moving: false };
if (import.meta.env.DEV) Object.assign(window, { me, state: () => S }); // poke the player from devtools while testing
/** Facing after the last doorway, until the movement keys are let go. */
let cameFrom: Dir | null = null;
type Remote = { x: number; y: number; tx: number; ty: number; zone: ZoneId; dir: Dir; moving: boolean };
const remotes = new Map<string, Remote>();
const keys = new Set<string>();
let send: ReturnType<typeof connect> = () => {};

export function toast(msg: string) {
  const d = document.createElement('div');
  d.className = 'toast';
  d.textContent = msg;
  $('toasts').append(d);
  setTimeout(() => d.remove(), 3300);
}

function onMsg(m: ServerMsg) {
  if (m.t === 'welcome') {
    S = m.s;
    const p = S.players[myId];
    Object.assign(me, { x: p.x, y: p.y, zone: p.zone, dir: p.dir });
    $('hud').classList.remove('hidden');
    if (!localStorage.getItem('gm.help')) { toggleHelp(true); localStorage.setItem('gm.help', '1'); }
  } else if (m.t === 's') {
    S = m.s;
    for (const [id, p] of Object.entries(S.players)) if (id !== myId) remote(id, p.x, p.y, p.zone, p.dir);
  } else if (m.t === 'p') {
    remote(m.id, m.x, m.y, m.zone, m.dir).moving = m.moving;
  } else if (m.t === 'toast') toast(m.msg);
  else if (m.t === 'full') {
    $('lobby').classList.remove('hidden');
    $('lobby-err').textContent = 'That café already has two baristas. Try another code.';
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
addEventListener('pointerdown', wake);

addEventListener('keydown', (e) => {
  // Only text fields eat keys: a focused checkbox (the phone's Auto-restock) used to swallow every hotkey.
  if (e.target instanceof HTMLInputElement && e.target.type !== 'checkbox') return;
  const k = e.key.toLowerCase();
  const wasAmbient = ambientNow;
  wake();
  startAudio();
  if (k === 'i' && !wasAmbient) ambientOn = true;
  if (k === 'escape') { closeTablet(); closeBook(); toggleHelp(false); build = null; }
  if ((k === 't' || k === 'p') && S) tabletOpen() ? closeTablet() : openTablet();
  if (k === 'b' && S) bookOpen() ? closeBook() : openBook(S.drinks.at(-1));
  if (k === 'h' || k === '?') toggleHelp();
  if (k === 'r' && build && !PICK.includes(build)) rot = (rot + 1) % 4;
  if (bookOpen() && (k === 'arrowleft' || k === 'arrowright')) { e.preventDefault(); turn(k === 'arrowleft' ? -1 : 1); return; }
  if (!keys.has(k) && S && (k === 'e' || k === ' ')) {
    e.preventDefault();
    const label = target(local(), myId)?.label;
    if (label === TABLET_LABEL) openTablet();
    else if (label === BOOK_LABEL) openBook();
    else { syncPos(); send({ t: 'use' }); }
  }
  // Digits pick a hotbar slot; Shift+digit adds an add-on at the assembly bar.
  const n = +(/^Digit([1-9])$/.exec(e.code)?.[1] ?? 0);
  const addon = S && n && e.shiftKey ? addonsFor(S)[n - 1] : undefined;
  if (addon) send({ t: 'addon', k: addon });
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
/** Quarter turns for the piece being placed; R turns it. */
let rot = 0;
let build: string | null = null; // furniture kind being bought, 'stored:<kind>' placed from storage, or 'sell' | 'store' | 'move'
const PICK = ['sell', 'store', 'move'];
const kindOf = (b: string) => b.replace('stored:', '');
const mouse = { sx: -1, sy: -1, x: 0, y: 0 }; // screen px → world tiles (see toWorld)
const view = { cx: 0, cy: 0, zoom: 1 };
const lens = { x: 0, y: 0, zoom: 1, t: 0, zone: '' as ZoneId | '', open: false }; // camera centre (campus px when open), eased

canvas.addEventListener('pointermove', (e) => { mouse.sx = e.clientX; mouse.sy = e.clientY; });
canvas.addEventListener('pointerdown', (e) => {
  mouse.sx = e.clientX; mouse.sy = e.clientY;
  toWorld();
  if (!S || !build || me.zone === 'street') return;
  if (PICK.includes(build)) {
    const f = S.furniture.find((f) => f.zone === me.zone && inRect(furnRect(f), mouse.x, mouse.y));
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
  mouse.x = (mouse.sx / view.zoom + view.cx) / T;
  mouse.y = (mouse.sy / view.zoom + view.cy) / T;
}

/** Furniture snaps to the half-tile build grid, centred on the mouse. */
function ghost(kind: string) {
  const d = furnRect({ kind, x: 0, y: 0, rot });
  return { x: Math.round((mouse.x - d.w / 2) * 2) / 2, y: Math.round((mouse.y - d.h / 2) * 2) / 2 };
}
const TOP = 3; // tiles of wall/sky visible above y=0

function update(dt: number) {
  const k = (...ks: string[]) => ks.some((x) => keys.has(x));
  let dx = (k('d', 'arrowright') ? 1 : 0) - (k('a', 'arrowleft') ? 1 : 0);
  let dy = (k('s', 'arrowdown') ? 1 : 0) - (k('w', 'arrowup') ? 1 : 0);
  // Just came through a door or stairwell: the key that carried you in shouldn't turn you round and walk you back out.
  if (!dx && !dy) cameFrom = null;
  if (cameFrom === 0 && dy < 0) dy = 0;
  if (cameFrom === 3 && dy > 0) dy = 0;
  if (cameFrom === 1 && dx > 0) dx = 0;
  if (cameFrom === 2 && dx < 0) dx = 0;
  me.moving = !!(dx || dy);
  if (me.moving) {
    const n = Math.hypot(dx, dy);
    dx = (dx / n) * SPEED * dt;
    dy = (dy / n) * SPEED * dt;
    me.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
    const zone = ZONES[me.zone];
    Object.assign(me, move(zone, solids(S!, me.zone), me.x, me.y, dx, dy));
    const exit = zone.exits.find((e) => inRect(e.r, me.x, me.y) && unlocked(S!, e.to));
    if (exit) {
      Object.assign(me, { zone: exit.to, x: exit.spawn.x, y: exit.spawn.y, dir: exit.dir });
      cameFrom = exit.dir;
      fade = (zone === ZONES.cafe || zone === ZONES.street) && (exit.to === 'cafe' || exit.to === 'street') ? 0 : 1; // the hub doors are seamless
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

function hud() {
  if (!S) return;
  html('money', `$${Math.floor(S.money)}`);
  const inv = S.inv;
  html('extra-stats', `${S.test ? '<span class="stat" title="Test room: endless money and stock">🧪 Test</span>' : ''}<span class="stat" title="Attraction">✨ ${attraction(S)}</span><span class="stat" title="Cleanliness">🧽 ${Math.round(cleanliness(S) * 100)}%</span>`);
  html('hud-right', `<span class="stat">☕ ${inv.beans} 🥛 ${inv.milk} 🍫 ${inv.syrup} 🍵 ${inv.matcha} 🥤 ${inv.cups}</span>`
    + `<span class="stat menu" title="Unlocked recipes">${S.drinks.map((d) => `${DRINKS[d].name} $${DRINKS[d].price}`).join(' · ')}</span>`);
  const s = local();
  const t = target(s, myId);
  const held = S.players[myId]?.held;
  const text = t ? (t.label.startsWith('…') ? t.label.slice(1) : t.label.startsWith('[') ? t.label : `<kbd>E</kbd> ${t.label}`) : '';
  if (build) {
    const what = PICK.includes(build) ? `Click furniture to ${build} it`
      : build.startsWith('stored:') ? `Click to place ${FURNITURE[kindOf(build)].name} (from storage)`
      : `Click to place ${FURNITURE[build].name} (${FURNITURE[build].price})`;
    html('prompt', me.zone !== 'street' ? `${what}${PICK.includes(build) ? '' : ' · <kbd>R</kbd> rotate'} · <kbd>Shift</kbd> keep going · <kbd>Esc</kbd> done` : 'Head inside to arrange furniture').classList.remove('hidden');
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

function render(t: number) {
  if (!S) return;
  const dpr = devicePixelRatio || 1;
  const cw = innerWidth, ch = innerHeight;
  if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
  }
  const zone = ZONES[me.zone];
  // The café and the campus are one world (the café sits inside the hub at HUB), so crossing the hub doors only
  // tweens the camera: Interior Work Zoom ↔ Campus Stroll Zoom, with the hub's roof and glass fading over you.
  const open = me.zone === 'cafe' || me.zone === 'street';
  const off = me.zone === 'cafe' ? HUB : { x: 0, y: 0 };
  // whole device pixels per world pixel keep the pixel art crisp (once the tween settles)
  const zoomFor = (tw: number, th: number, min: number) => Math.max(1, Math.round(Math.max(min, Math.min(cw / (tw * T), ch / (th * T))) * dpr)) / dpr;
  const work = zoomFor(20, 13, 1.4);
  // shortcut: the stroll zoom is fractional (whole-pixel steps are too coarse to pull back on most screens), so sprites can shimmer a little outdoors; snap it to device pixels if that bothers anyone.
  const goal = me.zone === 'street' ? Math.max(0.8, Math.min(cw / (30 * T), ch / (19 * T), work * 0.8)) : work;
  const cam = (p: number, view: number, size: number) => (size * T < view ? (size * T - view) / 2 : Math.min(Math.max(p * T - view / 2, 0), size * T - view));
  const gw = cw / goal, gh = ch / goal; // where the camera is heading, as a centre in campus px
  const gx = cam(me.x, gw, zone.w) + gw / 2 + off.x * T, gy = cam(me.y - 0.6 + TOP, gh, zone.h + TOP) - TOP * T + gh / 2 + off.y * T;
  const dt = Math.min(0.1, t - lens.t), k = 1 - Math.exp(-dt * 5);
  if (!open || lens.zone !== me.zone && !lens.open) Object.assign(lens, { x: gx, y: gy, zoom: goal });
  else { lens.x += (gx - lens.x) * k; lens.y += (gy - lens.y) * k; lens.zoom = Math.abs(goal - lens.zoom) < 0.01 ? goal : lens.zoom + (goal - lens.zoom) * k; }
  Object.assign(lens, { t, zone: me.zone, open });
  const inside = me.zone === 'street' ? 1 : 0;
  viewer.roof += (inside - viewer.roof) * k; viewer.glass += (inside - viewer.glass) * k;
  const zoom = lens.zoom, vw = cw / zoom, vh = ch / zoom;
  const cx = lens.x - vw / 2 - off.x * T, cy = lens.y - vh / 2 - off.y * T;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#2a1f1a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(zoom * dpr, 0, 0, zoom * dpr, -Math.round(cx * zoom * dpr), -Math.round(cy * zoom * dpr));
  Object.assign(view, { cx, cy, zoom });
  toWorld();

  ctx.imageSmoothingEnabled = false;
  Object.assign(viewer, { x: me.x + off.x, y: me.y + off.y });
  if (open) stepTraffic(S, t);
  if (me.zone === 'cafe') { // the campus carries on outside the café walls
    ctx.save();
    ctx.translate(-HUB.x * T, -HUB.y * T);
    drawGround(ctx, S, 'street', t);
    for (const d of [...props(ctx, S, 'street', t), ...trafficProps(ctx, t, t)].sort((a, b) => a.y - b.y)) d.draw();
    ctx.restore();
    // Unlocked side wings sit wall-to-wall with the café, so their doorways open onto the room, not the lawn.
    // shortcut: the campus exterior still shows only the café's footprint for the hub, give HUB_POLY wing pads if someone notices from outside.
    for (const [z, dx] of [['gym', -ZONES.cafe.w], ['lounge', ZONES.cafe.w]] as const) {
      if (!unlocked(S, z)) continue;
      ctx.save();
      ctx.translate(dx * T, 0);
      drawGround(ctx, S, z, t, 'cafe');
      for (const d of [...props(ctx, S, z, t), ...furnitureProps(ctx, S, z, t)].sort((a, b) => a.y - b.y)) d.draw();
      ctx.restore();
    }
  }
  drawGround(ctx, S, me.zone, t);
  if (me.zone === 'cafe') drawStains(ctx, S);
  const list: Drawable[] = props(ctx, S, me.zone, t);
  if (me.zone === 'cafe') list.push(...cafeProps(ctx, S, t));
  else if (me.zone !== 'street') list.push(...furnitureProps(ctx, S, me.zone, t));
  else list.push(...trafficProps(ctx, t, t));
  const people = [{ id: myId, x: me.x, y: me.y, dir: me.dir, moving: me.moving }];
  for (const [id, r] of remotes) if (r.zone === me.zone && S.players[id]?.online) people.push({ id, ...r });
  for (const p of people) {
    const pl = S.players[p.id];
    if (pl) list.push({ y: me.zone === 'street' ? sortY(p.x, p.y) : p.y, draw: () => { CharacterSpriteRenderer.draw(ctx, p.x * T, p.y * T, pl.look, p.dir, t, p.moving, { role: 'player', held: pl.held }); label(ctx, pl.name, p.x * T, p.y * T - 50); } });
  }
  list.sort((a, b) => a.y - b.y);
  for (const d of list) d.draw();
  if (helpOpen() && me.zone === 'cafe') { // quick info: name everything you can use
    const spots = [...STATIONS.filter((st) => hasStation(S!, st.kind)), { r: REGISTER, name: 'Register' }, { r: PICKUP, name: 'Pickup' }, { r: TABLET, name: 'Tablet' }, { r: BOOK, name: 'Recipe book' }];
    spots.forEach(({ r, name }, i) => label(ctx, name, (r.x + r.w / 2) * T, r.y * T - (r.y < 2 ? 30 : 40) - (i % 2) * 11, '#ffd98a'));
  }

  if (build && me.zone !== 'street') { // build grid over the walkable floor, each cell tinted by whether the piece fits there
    const r = ZONES[me.zone].walk;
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
  if (build && !PICK.includes(build) && me.zone !== 'street' && mouse.sx >= 0) {
    const kind = kindOf(build), g = ghost(kind), d = furnRect({ kind, ...g, rot });
    ctx.globalAlpha = 0.65;
    drawPlaced(ctx, { kind, ...g, rot }, t);
    ctx.globalAlpha = 1;
    ctx.fillStyle = canPlace(S, kind, g.x, g.y, me.zone, rot) ? 'rgba(79,122,90,.35)' : 'rgba(200,85,61,.4)';
    ctx.fillRect(g.x * T, g.y * T, d.w * T, d.h * T);
  }

  // 8-minute day/night cycle (felt more outdoors), plus a soft vignette while in ambience mode.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const night = Math.max(0, -Math.cos((S.time / 480) * Math.PI * 2)) * (me.zone === 'street' ? 0.32 : 0.14);
  if (night > 0.01) {
    ctx.fillStyle = `rgba(24,28,70,${night})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  if (me.zone === 'street') sky(ctx, S, canvas.width, canvas.height, t);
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
  if (S) { renderTablet(S); renderBook(S); }
  // Don't fade the HUD out from under someone who's reading.
  const amb = ambientOn || (now - lastInput > IDLE_MS && !bookOpen() && !helpOpen() && !tabletOpen());
  if (amb !== ambientNow || me.zone !== moodZone) {
    ambientNow = amb;
    moodZone = me.zone;
    $('hud').classList.toggle('ambient', amb);
    setMood(amb, me.zone);
  }
  requestAnimationFrame(frame);
}

lobby().then(({ code, name, look }) => {
  $('room-code').textContent = code;
  $('copy-link').onclick = () => navigator.clipboard.writeText(location.href).then(() => toast('Invite link copied!'));
  initTablet((m) => send(m), (kind) => (build = kind));
  startAudio();
  const music = $('music');
  const showMusic = () => music.classList.toggle('off', !musicOn());
  showMusic();
  music.onclick = () => { toggleMusic(); showMusic(); };
  $('ambient-btn').onclick = (e) => { e.stopPropagation(); ambientOn = true; };
  $('shop-btn').onclick = () => (tabletOpen() ? closeTablet() : openTablet());
  initBook();
  $('book-btn').onclick = () => (bookOpen() ? closeBook() : openBook(S?.drinks.at(-1)));
  $('help-btn').onclick = () => toggleHelp();
  $('help-close').onclick = () => toggleHelp(false);
  $('reset-btn').onclick = () => {
    if (confirm('Reset this café for everyone? Money, recipes, furniture, staff and unlocked rooms will be wiped. This cannot be undone.')) send({ t: 'reset' });
  };
  send = connect(code, () => ({ t: 'hello', id: myId, name, look }), onMsg, (s) => ($('status').textContent = s));
  requestAnimationFrame(frame);
});

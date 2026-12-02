import { addonsFor, attraction, cleanliness, DRINKS, heldName, solids, target } from '../shared/cafe.ts';
import type { Dir, ServerMsg, State, ZoneId } from '../shared/state.ts';
import { inRect, move, ZONES } from '../shared/world.ts';
import { cafeProps, drawHeld, drawStains } from './cafeView.ts';
import { drawChar, label, T } from './draw.ts';
import { lobby } from './lobby.ts';
import { connect } from './net.ts';
import { drawGround, props, type Drawable } from './scene.ts';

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

addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement) return;
  const k = e.key.toLowerCase();
  if (!keys.has(k) && S && (k === 'e' || k === ' ')) { syncPos(); send({ t: 'use' }); e.preventDefault(); }
  const addon = S && /^[1-9]$/.test(k) ? addonsFor(S)[+k - 1] : undefined;
  if (addon) send({ t: 'addon', k: addon });
  keys.add(k);
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());

const SPEED = 4.2;
let lastSent = '';
let sendTimer = 0;
let fade = 0; // black fade after walking through a door
const TOP = 3; // tiles of wall/sky visible above y=0

function update(dt: number) {
  const k = (...ks: string[]) => ks.some((x) => keys.has(x));
  let dx = (k('d', 'arrowright') ? 1 : 0) - (k('a', 'arrowleft') ? 1 : 0);
  let dy = (k('s', 'arrowdown') ? 1 : 0) - (k('w', 'arrowup') ? 1 : 0);
  me.moving = !!(dx || dy);
  if (me.moving) {
    const n = Math.hypot(dx, dy);
    dx = (dx / n) * SPEED * dt;
    dy = (dy / n) * SPEED * dt;
    me.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
    const zone = ZONES[me.zone];
    Object.assign(me, move(zone, solids(S!, me.zone), me.x, me.y, dx, dy));
    const exit = zone.exits.find((e) => inRect(e.r, me.x, me.y));
    if (exit) {
      Object.assign(me, { zone: exit.to, x: exit.spawn.x, y: exit.spawn.y, dir: exit.dir });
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
  html('extra-stats', `<span class="stat" title="Attraction">✨ ${attraction(S)}</span><span class="stat" title="Cleanliness">🧽 ${Math.round(cleanliness(S) * 100)}%</span>`);
  html('hud-right', `<span class="stat">☕ ${inv.beans} 🥛 ${inv.milk} 🍫 ${inv.syrup} 🍵 ${inv.matcha} 🥤 ${inv.cups}</span>`
    + `<span class="stat menu" title="Unlocked recipes">${S.drinks.map((d) => `${DRINKS[d].name} $${DRINKS[d].price}`).join(' · ')}</span>`);
  const s = local();
  const t = target(s, myId);
  const held = S.players[myId]?.held;
  const text = t ? (t.label.startsWith('…') ? t.label.slice(1) : t.label.startsWith('[') ? t.label : `<kbd>E</kbd> ${t.label}`) : '';
  const pr = html('prompt', (held ? `<span class="held">Holding: ${heldName(held)}</span>` : '') + text.replace(/\[(\d)\]/g, '<kbd>$1</kbd>'));
  pr.classList.toggle('hidden', !pr.innerHTML);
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
  const zoom = Math.max(1.4, Math.min(cw / (20 * T), ch / (13 * T)));
  const vw = cw / zoom, vh = ch / zoom;
  const cam = (p: number, view: number, size: number) => (size * T < view ? (size * T - view) / 2 : Math.min(Math.max(p * T - view / 2, 0), size * T - view));
  const cx = cam(me.x, vw, zone.w), cy = cam(me.y - 0.6 + TOP, vh, zone.h + TOP) - TOP * T;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#2a1f1a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(zoom * dpr, 0, 0, zoom * dpr, -Math.round(cx * zoom * dpr), -Math.round(cy * zoom * dpr));

  ctx.imageSmoothingEnabled = false;
  drawGround(ctx, S, me.zone, t);
  if (me.zone === 'cafe') drawStains(ctx, S);
  const list: Drawable[] = props(ctx, S, me.zone, t);
  if (me.zone === 'cafe') list.push(...cafeProps(ctx, S, t));
  const people = [{ id: myId, x: me.x, y: me.y, dir: me.dir, moving: me.moving }];
  for (const [id, r] of remotes) if (r.zone === me.zone && S.players[id]?.online) people.push({ id, ...r });
  for (const p of people) {
    const pl = S.players[p.id];
    if (pl) list.push({ y: p.y, draw: () => { drawChar(ctx, p.x * T, p.y * T, pl.look, p.dir, t, p.moving, true); drawHeld(ctx, p.x * T, p.y * T, pl.held, p.dir); label(ctx, pl.name, p.x * T, p.y * T - 50); } });
  }
  list.sort((a, b) => a.y - b.y);
  for (const d of list) d.draw();

  if (fade > 0) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = `rgba(20,12,16,${fade})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}

let last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (S) update(dt);
  fade = Math.max(0, fade - dt * 2.5);
  render(now / 1000);
  hud();
  requestAnimationFrame(frame);
}

lobby().then(({ code, name, look }) => {
  $('room-code').textContent = code;
  $('copy-link').onclick = () => navigator.clipboard.writeText(location.href).then(() => toast('Invite link copied!'));
  send = connect(code, () => ({ t: 'hello', id: myId, name, look }), onMsg, (s) => ($('status').textContent = s));
  requestAnimationFrame(frame);
});

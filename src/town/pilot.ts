// v2 visual pilot: a playable slice (street block + café interior) to approve the art direction before mass production.
// Standalone on purpose: it reuses the v1 character rig but touches no gameplay, networking or saves.
import { randomLook, type Dir, type Look } from '../../shared/state.ts';
import { CharacterSpriteRenderer, env } from '../sprites.ts';
import { CAFE_DOOR, CAFE_EXIT, CAFE_GRID, CAFE_PROPS, SPAWN, STREET_GRID, STREET_PROPS, T, type SceneId } from './map.ts';
import { drawScene, pool, SIZE, sky, stepSky, type Actor, type TimeId, type WeatherId } from './render.ts';

const cv = document.getElementById('c') as HTMLCanvasElement;
const ctx = cv.getContext('2d')!;
const hud = document.getElementById('hud')!;
const buf = document.createElement('canvas');
const b = buf.getContext('2d')!;

const q = new URLSearchParams(location.search);
const TIMES: TimeId[] = ['day', 'golden', 'night'];
let time = (TIMES.includes(q.get('time') as TimeId) ? q.get('time') : 'day') as TimeId;
let weather = (q.get('weather') === 'rain' ? 'rain' : 'clear') as WeatherId;
stepSky(time, weather, 99); // start settled

// ───────── player ─────────
const rng = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const me = { scene: (q.get('scene') === 'cafe' ? 'cafe' : 'street') as SceneId, x: 0, y: 0, dir: 0 as Dir, moving: false, look: randomLook(rng(7)) };
Object.assign(me, SPAWN[me.scene]);
if (q.get('x')) me.x = +q.get('x')! * T, me.y = +q.get('y')! * T;

const keys = new Set<string>();
addEventListener('keydown', (e) => {
  keys.add(e.key.toLowerCase());
  if (e.key === 't') time = TIMES[(TIMES.indexOf(time) + 1) % 3];
  if (e.key === 'r') weather = weather === 'rain' ? 'clear' : 'rain';
  idle = 0;
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

// ───────── collision: blocked ground cells + prop footprints ─────────
const BLOCK: Record<SceneId, string> = { street: 'B.', cafe: 'WCF' };
function solid(scene: SceneId, x: number, y: number) {
  const g = scene === 'street' ? STREET_GRID : CAFE_GRID;
  const c = g[Math.floor(y / T)]?.[Math.floor(x / T)];
  if (c === undefined || BLOCK[scene].includes(c)) return true;
  for (const p of scene === 'street' ? STREET_PROPS : CAFE_PROPS) if (p.foot) {
    const [fx, fy, fw, fh] = p.foot;
    if (x >= p.x + fx && x < p.x + fx + fw && y >= p.y + fy && y < p.y + fy + fh) return true;
  }
  return cars.some((c) => scene === 'street' && Math.abs(x - c.x) < 46 && y > c.y - 22 && y < c.y + 2);
}
// feet are a small box, so check its corners
const free = (s: SceneId, x: number, y: number) => [-5, 5].every((dx) => [-3, 0].every((dy) => !solid(s, x + dx, y + dy)));
const inside = (r: { x: number; y: number; w: number; h: number }, x: number, y: number) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

// ───────── traffic & pedestrians (cosmetic, local) ─────────
interface Car { x: number; y: number; v: number; dir: 1 | -1; skin: number; brake: number }
const LANES = [{ y: T * 13 + 22, dir: -1 as const }, { y: T * 15 + 24, dir: 1 as const }];
const cars: Car[] = [
  { x: 200, ...pickLane(1), v: 70, skin: 1, brake: 0 },
  { x: 760, ...pickLane(0), v: 60, skin: 8, brake: 0 },
  { x: 500, ...pickLane(1), v: 80, skin: 5, brake: 0 },
  { x: 40, ...pickLane(0), v: 70, skin: 7, brake: 0 },
];
function pickLane(i: number) { return { y: LANES[i].y, dir: LANES[i].dir }; }
const CROSS = { x0: T * 16, x1: T * 19 };
const CAR_VARIANTS = 10;

interface Walker { x: number; y: number; vx: number; look: Look; dir: Dir; seed: number }
const walkers: Walker[] = [
  { x: 340, y: T * 10 + 18, vx: 26, look: randomLook(rng(11)), dir: 2, seed: 1 },
  { x: 840, y: T * 9 + 20, vx: -22, look: randomLook(rng(23)), dir: 1, seed: 2 },
  { x: 600, y: T * 19 + 4, vx: 30, look: randomLook(rng(5)), dir: 2, seed: 3 },
];

function step(dt: number) {
  // player
  const ax = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  const ay = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
  me.moving = !!(ax || ay) && !fade;
  if (me.moving) {
    const sp = 96 * dt / Math.hypot(ax, ay);
    if (free(me.scene, me.x + ax * sp, me.y)) me.x += ax * sp;
    if (free(me.scene, me.x, me.y + ay * sp)) me.y += ay * sp;
    me.dir = ay > 0 ? 0 : ay < 0 ? 3 : ax < 0 ? 1 : 2;
    if (me.scene === 'street' && ay < 0 && inside(CAFE_DOOR, me.x, me.y)) go('cafe', 'up');
    if (me.scene === 'cafe' && ay > 0 && inside(CAFE_EXIT, me.x, me.y)) go('street', 'down');
  }
  // cars brake for anyone on the crossing ahead of them, and for the car in front
  const W = SIZE.street.w;
  for (const c of cars) {
    const ahead = (x: number) => (x - c.x) * c.dir;
    const people = [me.scene === 'street' ? me : null, ...walkers].filter(Boolean) as { x: number; y: number }[];
    const blocked = people.some((p) => p.x > CROSS.x0 - 8 && p.x < CROSS.x1 + 8 && p.y > T * 11 && p.y < T * 17)
      && ahead(CROSS.x0 + (c.dir > 0 ? -10 : T * 3 + 10)) > 40 && ahead(CROSS.x0 + (c.dir > 0 ? -10 : T * 3 + 10)) < 110;
    const queue = cars.some((o) => o !== c && o.y === c.y && ahead(o.x) > 0 && ahead(o.x) < 120);
    const want = blocked || queue ? 0 : 75;
    c.brake = want < c.v ? 1 : 0;
    c.v += Math.max(-220 * dt, Math.min(60 * dt, want - c.v));
    c.x += c.v * c.dir * dt;
    // a different car comes round each time one leaves the block
    if (c.x > W + 80 || c.x < -80) c.x = c.dir > 0 ? -80 : W + 80, c.skin = (c.skin + 3) % CAR_VARIANTS;
  }
  for (const w of walkers) {
    w.x += w.vx * dt;
    if (w.x < 40 || w.x > W - 40) w.vx = -w.vx;
    w.dir = w.vx > 0 ? 2 : 1;
  }
}

// ───────── scene transitions: a directional wipe, never a teleport mid-frame ─────────
let fade = 0, fadeDir = 'up', pending: SceneId | null = null;
function go(scene: SceneId, dir: string) { if (!fade) fade = 0.0001, fadeDir = dir, pending = scene; }

// ───────── camera: smooth follow, clamped to the scene ─────────
const cam = { x: 0, y: 0 };
let zoom = 2, idle = 0;
function camTarget(vw: number, vh: number) {
  const { w, h } = SIZE[me.scene];
  const clamp = (v: number, lo: number, hi: number) => (hi < lo ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));
  return { x: clamp(me.x - vw / 2, 0, w - vw), y: clamp(me.y - 20 - vh / 2, -T, h - vh) };
}

// ───────── steam from the espresso machine ─────────
const steam: { x: number; y: number; t: number }[] = [];
const machine = CAFE_PROPS.find((p) => p.k === 'espressoMachine')!;

let last = performance.now(), clock = 0;
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += dt;
  idle += dt;
  step(dt);
  stepSky(time, weather, dt);

  zoom = Math.max(2, Math.round(innerWidth / 640));
  const vw = Math.ceil(innerWidth / zoom), vh = Math.ceil(innerHeight / zoom);
  if (buf.width !== vw || buf.height !== vh) Object.assign(buf, { width: vw, height: vh });
  if (cv.width !== vw * zoom || cv.height !== vh * zoom) Object.assign(cv, { width: vw * zoom, height: vh * zoom });
  const tgt = camTarget(vw, vh), k = 1 - Math.exp(-dt * 6);
  cam.x += (tgt.x - cam.x) * k;
  cam.y += (tgt.y - cam.y) * k;

  if (fade) {
    fade += dt / 0.45;
    if (fade >= 1 && pending) {
      me.scene = pending;
      Object.assign(me, SPAWN[pending]);
      Object.assign(cam, camTarget(vw, vh));
      pending = null;
    }
    if (fade >= 2) fade = 0;
  }

  if (me.scene === 'cafe' && Math.random() < dt * 9) steam.push({ x: machine.x - 18 + Math.random() * 6, y: machine.y - 34, t: 0 });
  for (const s of steam) s.t += dt;
  while (steam.length && steam[0].t > 1.6) steam.shift();

  const actors: Actor[] = [{
    x: me.x, y: me.y,
    draw: (c) => CharacterSpriteRenderer.draw(c, me.x, me.y, me.look, me.dir, clock, me.moving, { role: 'player' }),
  }];
  if (me.scene === 'street') {
    for (const w of walkers) actors.push({ x: w.x, y: w.y, draw: (c) => CharacterSpriteRenderer.draw(c, w.x, w.y, w.look, w.dir, clock, true, { role: 'visitor', seed: w.seed }) });
    for (const car of cars) actors.push({
      x: car.x, y: car.y,
      draw: (c) => {
        env(c, `carE/${car.skin}`, Math.round(car.x), car.y, car.dir < 0);
        // headlights & brake lights only light up once it's dark enough to need them
        if (sky.dark > 0.2 || car.brake) {
          c.save();
          c.globalAlpha = car.brake ? 1 : Math.min(1, sky.dark * 1.3);
          env(c, `carE/${car.skin}@glow`, Math.round(car.x), car.y, car.dir < 0);
          c.restore();
        }
      },
      lights: (l, dark) => {
        if (dark < 0.2) return;
        pool(l, car.x + car.dir * 70, car.y - 8, 60, '#ffe3a0', dark);
        if (car.brake) pool(l, car.x - car.dir * 52, car.y - 10, 26, '#ff5040', 0.8);
      },
    });
  } else {
    actors.push({
      x: machine.x, y: machine.y + 40,
      draw: (c) => {
        for (const s of steam) {
          c.fillStyle = `rgba(242,238,232,${0.55 * (1 - s.t / 1.6)})`;
          const r = 1 + Math.floor(s.t * 2.5);
          c.fillRect(Math.round(s.x + Math.sin(s.t * 4 + s.y) * 3 * s.t), Math.round(s.y - s.t * 26), r, r);
        }
      },
    });
  }

  drawScene(b, { scene: me.scene, cam: { x: Math.round(cam.x), y: Math.round(cam.y) }, w: vw, h: vh, t: clock, actors });

  if (fade) { // wipe: a band sweeps in the direction of travel, covers the cut, then reveals
    const p = fade < 1 ? fade : 2 - fade, hgt = Math.ceil(vh * easeInOut(p));
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.fillStyle = '#141322';
    const fromBottom = (fadeDir === 'up') === (fade < 1);
    b.fillRect(0, fromBottom ? vh - hgt : 0, vw, hgt);
  }

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(buf, 0, 0, vw * zoom, vh * zoom);
  hud.innerHTML = `<b>${me.scene === 'street' ? 'Main Street' : 'Gracefully Made café'}</b> · ${time}${weather === 'rain' ? ' · rain' : ''}<br>WASD move · T time · R rain · walk into the café door`;
  hud.style.opacity = idle > 30 ? '0' : '1';
  requestAnimationFrame(frame);
}
const easeInOut = (p: number) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);
requestAnimationFrame(frame);

// for headless screenshots: window.pilot.set({ time, weather, scene, x, y })
Object.assign(window, {
  pilot: {
    set(o: { time?: TimeId; weather?: WeatherId; scene?: SceneId; x?: number; y?: number; dir?: Dir }) {
      if (o.time) time = o.time;
      if (o.weather) weather = o.weather;
      if (o.scene) me.scene = o.scene;
      if (o.x !== undefined) me.x = o.x * T, me.y = (o.y ?? 0) * T;
      if (o.dir !== undefined) me.dir = o.dir;
      stepSky(time, weather, 99);
    },
  },
});

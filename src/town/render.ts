// v2 renderer: draws a scene at native art resolution into an offscreen buffer (lighting, weather, particles all at
// 1 art px), then the caller scales the buffer up by a whole number for crisp pixels.
import type { ZoneId } from '../../shared/state.ts';
import { env, envReady, envSize, envTint, envTL } from '../sprites.ts';
import { CAFE_DOOR_X } from '../../shared/townMap.ts';
import { a11y } from '../a11y.ts';
import { CAFE_DECALS, CAFE_GRID, CAFE_LIGHTS, CAFE_PROPS, COUNTER, STREET_DECALS, STREET_GRID, STREET_LIGHTS, STREET_PROPS, T, type Decal, type Light, type Prop, type SceneId } from './map.ts';

type C2 = CanvasRenderingContext2D;
const VOID = '#141322';

/** Anything y-sorted with the props: characters, cars. `x, y` is the foot point; `r` the radius used for canopy fades. */
export interface Actor { x: number; y: number; draw: (c: C2) => void; lights?: (c: C2, k: number) => void }

// ───────── time of day & weather (cosmetic, local) ─────────
export type TimeId = 'day' | 'golden' | 'night';
export type WeatherId = 'clear' | 'overcast' | 'rain' | 'snow';
export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';
type RGB = [number, number, number];
const TIMES: Record<TimeId, { ambient: RGB; dark: number; warm: number }> = {
  day: { ambient: [255, 255, 255], dark: 0, warm: 0 },
  golden: { ambient: [255, 206, 160], dark: 0.25, warm: 1 },
  night: { ambient: [70, 82, 138], dark: 1, warm: 0 },
};
const WEATHER: Record<WeatherId, { mul: RGB; wet: number; rain: number; snow?: number; dim?: number }> = {
  clear: { mul: [1, 1, 1], wet: 0, rain: 0 },
  overcast: { mul: [0.8, 0.83, 0.9], wet: 0, rain: 0, dim: 0.15 },
  rain: { mul: [0.74, 0.78, 0.86], wet: 1, rain: 1 },
  snow: { mul: [0.86, 0.9, 0.98], wet: 0, rain: 0, snow: 1, dim: 0.2 },
};
/** Seasonal grade over the outdoors (soft-light) and what drifts down in it. */
const SEASON: Record<SeasonId, { grade: string; fall?: string }> = {
  spring: { grade: 'rgba(255,190,215,.10)', fall: '#f6c6d6' },
  summer: { grade: 'rgba(255,220,140,.10)' },
  autumn: { grade: 'rgba(230,120,40,.22)', fall: '#d9772f' },
  winter: { grade: 'rgba(170,200,240,.22)' },
};
/** Eased towards the chosen time/weather so switching cross-fades instead of popping. */
export const sky = { ambient: [255, 255, 255] as RGB, dark: 0, warm: 0, wet: 0, rain: 0, snow: 0, cover: 0, season: 'summer' as SeasonId };
export function stepSky(time: TimeId, weather: WeatherId, dt: number, season: SeasonId = 'summer') {
  const t = TIMES[time], w = WEATHER[weather], k = 1 - Math.exp(-dt * 2.5);
  for (let i = 0; i < 3; i++) sky.ambient[i] += (t.ambient[i] * w.mul[i] - sky.ambient[i]) * k;
  sky.dark += (Math.max(t.dark, w.rain * 0.3, w.dim ?? 0) - sky.dark) * k;
  sky.warm += (t.warm * (1 - w.rain) - sky.warm) * k;
  sky.wet += (w.wet - sky.wet) * k * 0.5;
  sky.rain += (w.rain - sky.rain) * k;
  sky.snow += ((w.snow ?? 0) - sky.snow) * k;
  // snow settles slowly and lingers through a dry winter day; it melts in other seasons
  sky.cover += ((w.snow ? 1 : season === 'winter' ? 0.55 : 0) - sky.cover) * k * 0.12;
  sky.season = season;
}

// ───────── ground: baked once per scene into a canvas (tiles + autotiled edges + decals) ─────────
const hash = (x: number, y: number) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 997;
const caches = new Map<string, HTMLCanvasElement>();

const PAVED = 'sp';
function bakeStreet(g: C2) {
  const G = STREET_GRID, at = (x: number, y: number) => G[y]?.[x] ?? '.';
  for (let y = 0; y < G.length; y++) for (let x = 0; x < G[y].length; x++) {
    const c = at(x, y), h = hash(x, y), px = x * T, py = y * T;
    const name = c === 'r' ? `asphalt/${h % 7 < 4 ? 0 : h % 7 < 5 ? 1 : h % 7 < 6 ? 2 : 3}`
      : c === 's' ? `sidewalk/${x % 2 ? (h % 9 === 0 ? 2 : 1) : 0}`
      : c === 'p' ? `pavers/${h % 2}` : c === 'a' ? `cobble/${h % 5 === 0 ? 2 : h % 2}`
      : c === 'g' || c === 'B' ? `grass/${h % 6 === 0 ? 2 : h % 2}` : c === 'f' ? 'soil' : '';
    if (name) envTL(g, name, px, py);
    else { g.fillStyle = VOID; g.fillRect(px, py, T, T); }
  }
  for (const d of STREET_DECALS) if (!d.wet) decal(g, d);
  // edges last so curbs sit over paint and grass tufts overhang the pavement
  for (let y = 0; y < G.length; y++) for (let x = 0; x < G[y].length; x++) {
    const c = at(x, y), px = x * T, py = y * T;
    if (PAVED.includes(c) || c === 'p') {
      if (at(x, y + 1) === 'r') envTL(g, 'curbS', px, py + T - 9);
      if (at(x, y - 1) === 'r') envTL(g, 'curbN', px, py);
      if (at(x - 1, y) === 'r') envTL(g, 'curbW', px, py);
      if (at(x + 1, y) === 'r') envTL(g, 'curbE', px + T - 6, py);
    }
    if (c === 'g') {
      const paved = (cc: string) => 'spa'.includes(cc);
      if (paved(at(x, y - 1))) envTL(g, 'grassEdge/n', px, py - 3);
      if (paved(at(x, y + 1))) envTL(g, 'grassEdge/s', px, py + T - 3);
      if (paved(at(x - 1, y))) envTL(g, 'grassEdge/w', px - 3, py);
      if (paved(at(x + 1, y))) envTL(g, 'grassEdge/e', px + T - 3, py);
    }
  }
}

function bakeCafe(g: C2) {
  const G = CAFE_GRID;
  for (let y = 0; y < G.length; y++) for (let x = 0; x < G[y].length; x++) {
    const c = G[y][x];
    envTL(g, c === 'k' ? 'floorChecker' : 'floorOak', x * T, y * T);
  }
  for (const d of CAFE_DECALS) decal(g, d);
}

function decal(g: C2, d: Decal) {
  if (!d.rot) return void envTL(g, d.k, d.x, d.y);
  const { h } = envSize(d.k);
  g.save(); // a quarter turn about the decal's top-left, so (x, y) stays the top-left of the turned decal
  g.translate(d.x + h, d.y);
  g.rotate(Math.PI / 2);
  envTL(g, d.k, 0, 0);
  g.restore();
}

export const SIZE: Record<SceneId, { w: number; h: number }> = {
  street: { w: STREET_GRID[0].length * T, h: STREET_GRID.length * T },
  cafe: { w: CAFE_GRID[0].length * T, h: CAFE_GRID.length * T },
};

function ground(scene: SceneId) {
  let cv = caches.get(scene);
  if (!cv && envReady()) {
    cv = document.createElement('canvas');
    Object.assign(cv, { width: SIZE[scene].w, height: SIZE[scene].h });
    const g = cv.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    (scene === 'street' ? bakeStreet : bakeCafe)(g);
    caches.set(scene, cv);
  }
  return cv;
}

// ───────── café walls (cut-away) ─────────
function cafeShell(c: C2) {
  const W = CAFE_GRID[0].length, H = CAFE_GRID.length;
  for (let y = -1; y < H; y++) for (const x of [0, W - 1]) envTL(c, 'wallTop', x * T, y * T), envTL(c, 'wallTop', x * T, y * T + 16);
  for (let x = 0; x < W; x++) envTL(c, 'wallTop', x * T, -T), envTL(c, 'wallTop', x * T, -T + 16);
}
function counter(c: C2) {
  const { x, y, w, top } = COUNTER;
  for (let px = x; px < x + w; px += T) envTL(c, 'counterTop', px, y), envTL(c, 'counterFront', px, y + top);
  envTL(c, 'counterEndR', x + w, y);
}

// ───────── scene drawing ─────────
// a variant's own glow (`carE/3@glow`) wins over the shared one (`pastryCase@glow`)
const glowName = (k: string) => (envSize(k + '@glow').w ? k + '@glow' : k.replace(/\/\d+$/, '') + '@glow');
const hasGlow = (k: string) => envSize(glowName(k)).w > 0;

/** `open`: which rooms are unlocked (locked fronts get their shutters and stay dark); all open when omitted. */
export interface Frame { scene: SceneId; cam: { x: number; y: number }; w: number; h: number; t: number; actors: Actor[]; open?: (z: ZoneId) => boolean; look?: Look }
/** The café storefront options (indexes into FACADE): paint and awning are hue targets, patio swaps the patio pieces. */
export interface Look { paint: number; awning: number; patio: number }
const PAINT = [150, 212, 355, 44, -1], AWNING = [4, 140, 212, 44], UMBRELLA = [150, 140, 212, 44];
const GARDEN: Record<string, string> = { bistroSet: 'benchPlanter', planterBox: 'flowerBuckets' };
/** Café-frontage props drawn to the chosen look; everything else as is. */
function styled(b: C2, p: Prop, look?: Look) {
  if (!look || Math.abs(p.x - CAFE_DOOR_X * T) > 7 * T) return env(b, p.k, p.x, p.y, p.flip);
  if (p.k === 'cafeFront') return envTint(b, p.k, p.x, p.y, 150, PAINT[look.paint] ?? 150);
  if (p.k === 'awning/red') return envTint(b, p.k, p.x, p.y, 4, AWNING[look.awning] ?? 4);
  if (p.k === 'umbrellaTable') return envTint(b, p.k, p.x, p.y, 150, UMBRELLA[look.awning] ?? 150);
  return env(b, (look.patio === 1 && GARDEN[p.k]) || p.k, p.x, p.y, p.flip);
}
const shut = (f: Frame, z?: ZoneId) => !!z && f.open?.(z) === false;
// the street is wide: skip what's well off screen (fronts are up to 384 px wide)
const near = (f: Frame, x: number) => x > f.cam.x - 260 && x < f.cam.x + f.w + 260;

/** Renders the frame into `b` (sized w×h, 1 px per art px). */
export function drawScene(b: C2, f: Frame) {
  const { scene, cam, w, h, t, actors } = f;
  b.setTransform(1, 0, 0, 1, 0, 0);
  b.globalCompositeOperation = 'source-over';
  b.globalAlpha = 1;
  b.fillStyle = VOID;
  b.fillRect(0, 0, w, h);
  if (!envReady()) return;
  b.setTransform(1, 0, 0, 1, -cam.x, -cam.y);
  const outdoor = scene === 'street';
  b.drawImage(ground(scene)!, 0, 0);
  if (outdoor && sky.wet > 0.02) wetGround(b, f);
  if (outdoor && sky.cover > 0.02) { b.globalAlpha = sky.cover; b.drawImage(snowCover()!, 0, 0); b.globalAlpha = 1; }
  const props = (outdoor ? STREET_PROPS : CAFE_PROPS).filter((p) => near(f, p.x));
  if (!outdoor) cafeShell(b);

  type D = { y: number; draw: () => void };
  const list: D[] = [];
  for (const p of props) if (!p.over) list.push({ y: p.sortY ?? p.y, draw: () => { styled(b, p, f.look); if (shut(f, p.zone)) env(b, p.k + '/closed', p.x, p.y, p.flip); } });
  if (!outdoor) list.push({ y: COUNTER.y + COUNTER.top + COUNTER.front - 1, draw: () => counter(b) });
  if (!outdoor) for (let x = 0; x < CAFE_GRID[0].length; x++) if (CAFE_GRID.at(-1)![x] === 'F') {
    const px = x * T, py = CAFE_GRID.length * T;
    list.push({ y: py, draw: () => envTL(b, 'frontSill', px, py - 26) });
  }
  for (const a of actors) list.push({ y: a.y, draw: () => a.draw(b) });
  list.sort((a, b) => a.y - b.y);
  for (const d of list) d.draw();

  // canopies and hanging lamps above everyone; see-through when someone is underneath
  for (const p of props) if (p.over) {
    const { w: sw, h: sh } = envSize(p.k);
    const under = actors.some((a) => Math.abs(a.x - p.x) < sw / 2 && a.y < p.y && a.y > p.y - sh - 40);
    b.globalAlpha = under ? 0.45 : 1;
    if (p.k === 'treeCanopy') canopyShadow(b, p, sw);
    env(b, p.k, p.x, p.y);
    b.globalAlpha = 1;
  }

  light(b, f, props.filter((p) => !p.off && !shut(f, p.zone) && hasGlow(p.k)), (outdoor ? STREET_LIGHTS : CAFE_LIGHTS).filter((s) => near(f, s.x) && !shut(f, s.zone)));
  if (outdoor) {
    grade(b, f);
    if (sky.rain > 0.02) rain(b, f);
    if (sky.snow > 0.02) drift(b, f, Math.round(220 * sky.snow), '#f4f7ff', 28, 2);
    const fall = SEASON[sky.season].fall;
    if (fall && sky.rain + sky.snow < 0.5 && !a11y.calm) drift(b, f, 14, fall, 22, 1); // falling leaves are decoration; rain and snow stay, they're the weather
  }
}

function grade(b: C2, f: Frame) {
  b.save();
  b.setTransform(1, 0, 0, 1, 0, 0);
  b.globalCompositeOperation = 'soft-light';
  b.fillStyle = SEASON[sky.season].grade;
  b.fillRect(0, 0, f.w, f.h);
  b.restore();
}

/** Snow on everything but the road (traffic keeps it clear), baked once. */
let snowCv: HTMLCanvasElement | null = null;
function snowCover() {
  if (snowCv) return snowCv;
  const G = STREET_GRID;
  snowCv = document.createElement('canvas');
  Object.assign(snowCv, { width: SIZE.street.w, height: SIZE.street.h });
  const g = snowCv.getContext('2d')!;
  for (let y = 0; y < G.length; y++) for (let x = 0; x < G[y].length; x++) {
    const c = G[y][x];
    if (c === 'r' || c === '.') continue;
    g.fillStyle = 'rgba(240,244,252,.78)';
    g.fillRect(x * T, y * T, T, T);
    g.fillStyle = 'rgba(200,212,235,.9)'; // footprints and blue shade
    for (let i = 0; i < 5; i++) { const h = hash(x * 5 + i, y * 3 + i); g.fillRect(x * T + (h % 29), y * T + ((h >> 3) % 29), 3, 2); }
  }
  // slush along the curbs
  for (let y = 0; y < G.length; y++) for (let x = 0; x < G[y].length; x++) if (G[y][x] === 'r' && G[y - 1]?.[x] !== 'r') {
    g.fillStyle = 'rgba(220,226,238,.55)'; g.fillRect(x * T, y * T, T, 4);
  }
  return snowCv;
}

/** Snowflakes (size 2) or leaves/petals (size 1, tumbling): drift down and sideways, wrapping round the view. */
function drift(b: C2, f: Frame, n: number, color: string, speed: number, size: number) {
  const { cam, w, h, t } = f;
  b.save();
  b.setTransform(1, 0, 0, 1, 0, 0);
  b.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const v = speed * (0.6 + (i % 5) * 0.15);
    const y = ((i * 71.3 + t * v - cam.y * 0.2) % (h + 20) + h + 20) % (h + 20) - 10;
    const x = ((i * 113.7 - cam.x * 0.3 + Math.sin(t * 0.9 + i) * 10 + t * 6) % (w + 20) + w + 20) % (w + 20) - 10;
    const sz = size === 2 && i % 3 ? 1 : size === 2 ? 2 : 1 + (Math.sin(t * 4 + i) > 0 ? 1 : 0);
    b.fillRect(Math.round(x), Math.round(y), sz + (size === 1 ? 1 : 0), sz);
  }
  b.restore();
}

function canopyShadow(b: C2, p: Prop, sw: number) {
  b.save();
  b.globalAlpha *= 0.22;
  b.fillStyle = VOID;
  b.beginPath();
  b.ellipse(p.x + 18, p.y + 2, sw * 0.42, 14, 0, 0, Math.PI * 2);
  b.fill();
  b.restore();
}

/** Rain-darkened pavement with puddles that mirror the sky. */
function wetGround(b: C2, f: Frame) {
  b.save();
  b.globalCompositeOperation = 'multiply';
  b.fillStyle = `rgba(150,160,185,${0.45 * sky.wet})`;
  b.fillRect(f.cam.x, f.cam.y, f.w, f.h);
  b.globalCompositeOperation = 'source-over';
  b.globalAlpha = sky.wet;
  for (const d of STREET_DECALS) if (d.wet) envTL(b, d.k, d.x, d.y);
  b.restore();
}

// ───────── lighting ─────────
let lm: HTMLCanvasElement | null = null;

function light(b: C2, f: Frame, props: Prop[], lights: Light[]) {
  const { w, h, cam, t } = f;
  const outdoor = f.scene === 'street';
  // indoors the lamps win: the outside light only leaks in a little
  const amb = outdoor ? sky.ambient : sky.ambient.map((v) => 255 - (255 - v) * 0.45);
  const dark = outdoor ? sky.dark : 0.35 + sky.dark * 0.4;
  lm ??= document.createElement('canvas');
  if (lm.width !== w || lm.height !== h) Object.assign(lm, { width: w, height: h });
  const l = lm.getContext('2d')!;
  l.setTransform(1, 0, 0, 1, 0, 0);
  l.globalCompositeOperation = 'source-over';
  l.fillStyle = `rgb(${amb.map(Math.round).join()})`;
  l.fillRect(0, 0, w, h);
  l.setTransform(1, 0, 0, 1, -cam.x, -cam.y);
  l.globalCompositeOperation = 'lighter';
  for (const s of lights) {
    const k = (s.night ? dark : Math.max(dark, 0.6)) * (s.flicker ? 0.85 + 0.15 * Math.sin(t * 23) * Math.sin(t * 7.3) : 1);
    if (k < 0.02) continue;
    pool(l, s.x, s.y, s.r, s.color, k);
  }
  for (const a of f.actors) a.lights?.(l, dark);
  const glow = outdoor ? Math.min(1, dark * 1.2) : Math.max(0.55, dark);
  if (glow > 0.03) {
    l.globalCompositeOperation = 'lighter';
    l.globalAlpha = glow;
    for (const p of props) env(l, glowName(p.k), p.x, p.y, p.flip);
    l.globalAlpha = 1;
  }
  b.save();
  b.setTransform(1, 0, 0, 1, 0, 0);
  b.globalCompositeOperation = 'multiply';
  b.drawImage(lm, 0, 0);
  b.restore();

  // golden hour: a low warm sun raking in from the upper left
  if (outdoor && sky.warm > 0.02) {
    b.save();
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalCompositeOperation = 'soft-light';
    const g = b.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, `rgba(255,190,110,${0.55 * sky.warm})`);
    g.addColorStop(1, `rgba(120,70,120,${0.35 * sky.warm})`);
    b.fillStyle = g;
    b.fillRect(0, 0, w, h);
    b.restore();
  }

  // bloom: emissive sprites added softly over the lit scene, plus their reflections on wet ground
  if (glow < 0.03) return;
  b.save();
  b.globalCompositeOperation = 'lighter';
  for (const p of props) {
    b.globalAlpha = glow * 0.35;
    env(b, glowName(p.k), p.x, p.y, p.flip);
    if (outdoor && sky.wet > 0.05) reflect(b, glowName(p.k), p, glow * sky.wet * 0.35);
  }
  b.restore();
}

export function pool(l: C2, x: number, y: number, r: number, color: string, k: number) {
  const g = l.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  l.globalAlpha = Math.min(1, k);
  l.fillStyle = g;
  l.beginPath();
  l.ellipse(x, y, r, r * 0.7, 0, 0, Math.PI * 2);
  l.fill();
  l.globalAlpha = 1;
}

/** Light sprite mirrored about its ground line onto wet pavement, broken into ripples. */
function reflect(b: C2, name: string, p: Prop, a: number) {
  const { h } = envSize(name);
  b.save();
  b.globalAlpha = a;
  b.translate(0, p.y * 2 + 2);
  b.scale(1, -1);
  b.beginPath();
  for (let y = p.y; y < p.y + h * 0.8; y += 3) b.rect(p.x - 200, y, 400, 2); // every third row: a rippled reflection
  b.clip();
  env(b, name, p.x, p.y, p.flip);
  b.restore();
}

// ───────── rain ─────────
function rain(b: C2, f: Frame) {
  const { cam, w, h, t } = f, n = Math.round(260 * sky.rain);
  b.save();
  b.setTransform(1, 0, 0, 1, 0, 0);
  b.strokeStyle = `rgba(190,210,235,${0.45 * sky.rain})`;
  b.lineWidth = 1;
  b.beginPath();
  for (let i = 0; i < n; i++) {
    const sx = (i * 97.13 + cam.x * 0.1) % (w + 40), speed = 380 + (i % 7) * 30;
    const y = ((i * 53.7 + t * speed) % (h + 40)) - 20, x = (sx - (t * speed * 0.25) % (w + 40) + (w + 40) * 2) % (w + 40) - 20;
    b.moveTo(Math.round(x), Math.round(y));
    b.lineTo(Math.round(x - 2), Math.round(y + 6));
  }
  b.stroke();
  // splashes: tiny crowns on the ground that live for a few frames
  b.fillStyle = `rgba(210,225,245,${0.55 * sky.rain})`;
  for (let i = 0; i < n / 4; i++) {
    const s = Math.floor(t * 12) + i * 31, x = (s * 127.1) % w, y = (s * 311.7) % h;
    b.fillRect(Math.round(x) - 1, Math.round(y), 1, 1);
    b.fillRect(Math.round(x) + 1, Math.round(y), 1, 1);
    b.fillRect(Math.round(x), Math.round(y) - 1, 1, 1);
  }
  b.restore();
}

// The four unlockable rooms: shared shell (floor, walls, doorway) plus a themed set and ambient regulars.
import { unlocked } from '../shared/cafe.ts';
import { randomLook, type Dir, type Look, type State, type ZoneId } from '../shared/state.ts';
import { below, STAIRS, THEMED, ZONES, type Themed } from '../shared/world.ts';
import { box, ink, label, planks, rr, shadow, T, type Ctx } from './draw.ts';
import { rng, type Drawable } from './scene.ts';
import { band, CharacterSpriteRenderer, fillTile, prop } from './sprites.ts';

const W = 14 * T, H = 10 * T;

interface Theme { floor: (c: Ctx) => string | CanvasPattern; wall: string; top: string; trim: string; wallH: number }
const THEMES: Record<Themed, Theme> = {
  library: { floor: (c) => planks(c, '#5a3a26', '#4e3220'), wall: '#2f4a3a', top: '#1e2a22', trim: '#4a2f20', wallH: 2.8 },
  boardgame: { floor: (c) => planks(c, '#c99a62', '#bd8e57'), wall: '#d9824f', top: '#5a3420', trim: '#8a5a3c', wallH: 2.4 },
  lounge: { floor: () => '#1d2340', wall: '#2a3160', top: '#151a33', trim: '#55e0d0', wallH: 2.6 },
  gym: { floor: () => '#3f6fb3', wall: '#8a8f99', top: '#3b3f47', trim: '#2f3a3f', wallH: 3 },
};

export function zoneGround(c: Ctx, zone: Themed, t: number) {
  const th = THEMES[zone];
  ink(c);
  c.fillStyle = th.floor(c);
  c.fillRect(T, T, W - 2 * T, H - 2 * T);
  if (STAIRS[zone]) {
    // Upstairs rooms: the doorway is a stairwell dropping back down a floor.
    if (!prop(c, 'stairsDown', 7 * T, 9.2 * T)) for (let i = 0; i < 4; i++) rr(c, 6 * T, (8.3 + i * 0.22) * T, 2 * T, 0.3 * T, 0, ['#8a6a4a', '#6b4a33', '#4e3424', '#2f2019'][i]);
  } else rr(c, 6 * T, 8.7 * T, 2 * T, 0.6 * T, 4, th.trim);
  box(c, 0, 0, W, T, th.wallH * T, th.top, th.wall);
  rr(c, 0, 0.5 * T, W, 0.5 * T, 0, th.trim);
  DECOR[zone].wall(c, t);
  box(c, 0, -th.wallH * T + T, T, H - T, 0, th.top, th.top);
  box(c, W - T, -th.wallH * T + T, T, H - T, 0, th.top, th.top);
  DECOR[zone].floor?.(c, t);
}

export function zoneProps(c: Ctx, s: State, zone: Themed, t: number): Drawable[] {
  const th = THEMES[zone];
  const front = { y: 9.2, draw: () => {
    ink(c);
    box(c, 0, 9 * T, 6 * T, T, 0.6 * T, th.top, th.wall);
    box(c, 8 * T, 9 * T, 6 * T, T, 0.6 * T, th.top, th.wall);
    const down = below(zone);
    if (STAIRS[zone]) label(c, `▼ Downstairs to the ${down === 'cafe' ? 'café' : THEMED[down as Themed].name}`, 7 * T, 8.2 * T);
  } };
  const stairs = Object.values(STAIRS).map((st) => st!.r);
  const decor = ZONES[zone].solids.filter((r) => !stairs.includes(r));
  return [front, ...decor.map((r, i) => ({ y: r.y + r.h, draw: () => DECOR[zone].solid(c, r.x * T, r.y * T, r.w * T, r.h * T, i, t) })), ...stairsUp(c, s, zone, t), ...regulars(c, zone, t)];
}

/** The flight of stairs up out of `zone`, if any. Locked flights are roped off with a price tag. */
export function stairsUp(c: Ctx, s: State, zone: ZoneId, t: number): Drawable[] {
  return (Object.entries(STAIRS) as [Themed, NonNullable<(typeof STAIRS)[Themed]>][]).filter(([, st]) => st.from === zone).map(([z, { r }]) => ({ y: r.y + r.h, draw: () => {
    const x = r.x * T, w = r.w * T, N = 7, sh = (r.h * T) / N, rise = 0.24 * T;
    const open = unlocked(s, z), room = THEMED[z];
    ink(c);
    shadow(c, x + w / 2, (r.y + r.h) * T, w / 2 + 4, 5);
    const sprite = prop(c, r.w > 1.2 ? 'stairsLong' : 'stairsShort', x + w / 2, (r.y + r.h) * T);
    if (!sprite) for (let i = 0; i < N; i++) { // back (tallest) to front so each riser overlaps the one behind it
      const k = i / (N - 1);
      box(c, x, r.y * T + i * sh, w, sh, (N - i) * rise, i % 2 ? '#a9784e' : '#b98657', `rgb(${110 - k * 25},${74 - k * 18},${50 - k * 12})`);
    }
    const top = r.y * T - N * rise;
    const tread = (i: number) => r.y * T + i * sh - (N - i) * rise; // y of step i's top surface
    c.strokeStyle = '#3b2418'; c.lineWidth = 2;
    if (!sprite) for (const rx of [x + 3, x + w - 3]) { // banisters: posts on every other step, rail across their tops
      c.beginPath(); c.moveTo(rx, tread(0) - 14); c.lineTo(rx, tread(N - 1) - 14);
      for (let i = 0; i < N; i += 2) { c.moveTo(rx, tread(i)); c.lineTo(rx, tread(i) - 14); }
      c.stroke();
    }
    ink(c);
    if (open) {
      c.fillStyle = `rgba(255,217,138,${0.3 + 0.12 * Math.sin(t * 2)})`;
      c.fillRect(x + 4, top + 2, w - 8, sh * 2);
    } else if (!prop(c, 'stairRope', x + w / 2, (r.y + r.h) * T - 2)) {
      const fy = (r.y + r.h) * T - rise - 6;
      for (const px of [x + 3, x + w - 3]) rr(c, px - 3, fy - 16, 6, 18, 2, '#e0a43a');
      c.strokeStyle = '#a8323a'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(x + 3, fy - 12); c.quadraticCurveTo(x + w / 2, fy, x + w - 3, fy - 12); c.stroke();
      ink(c);
      rr(c, x + w / 2 - 5, fy - 8, 10, 9, 2, '#e0a43a');
    }
    const ly = top - 8;
    label(c, `▲ ${room.name}`, x + w / 2, ly, '#f4ead5');
    if (!open) label(c, `$${room.price} to unlock`, x + w / 2, ly + 14, '#e9dcc0');
  } }));
}

/** Doorways on the café's side walls; locked ones get a padlock and a price tag. */
export function cafeDoors(c: Ctx, s: State, t: number) {
  for (const [z, room] of Object.entries(THEMED) as [Themed, (typeof THEMED)[Themed]][]) {
    if (STAIRS[z]) continue;
    const x = (room.door.x < 10 ? 0 : 19) * T, y = (room.door.y - 0.5) * T;
    const open = unlocked(s, z);
    ink(c);
    rr(c, x + 4, y, T - 8, T, 3, open ? '#1f1720' : '#6b4a33');
    if (open) {
      c.fillStyle = `rgba(255,217,138,${0.25 + 0.1 * Math.sin(t * 2)})`;
      c.fillRect(x + 6, y + 2, T - 12, T - 4);
    } else {
      rr(c, x + T / 2 - 5, y + T / 2 - 2, 10, 9, 2, '#e0a43a');
      c.beginPath(); c.arc(x + T / 2, y + T / 2 - 2, 4, Math.PI, 0); c.stroke();
    }
    label(c, open ? room.name : `${room.name} · $${room.price}`, x + T / 2, y - 4, open ? '#f4ead5' : '#e9dcc0');
  }
}

// ───────── regulars: deterministic NPCs so both players see the same scene with zero sync ─────────

const REGULARS: Record<Themed, { x: number; y: number; dir: Dir; act: 'read' | 'play' | 'study' | 'climb' | 'rest' }[]> = {
  library: [{ x: 3.2, y: 5.4, dir: 3, act: 'read' }, { x: 10.6, y: 5.4, dir: 3, act: 'read' }, { x: 7, y: 2.4, dir: 3, act: 'read' }],
  boardgame: [{ x: 1.9, y: 4.2, dir: 2, act: 'play' }, { x: 4.5, y: 4.2, dir: 1, act: 'play' }, { x: 7, y: 7, dir: 3, act: 'play' }, { x: 10.8, y: 5, dir: 3, act: 'play' }],
  lounge: [{ x: 11.3, y: 6.7, dir: 3, act: 'study' }, { x: 3.5, y: 7.5, dir: 3, act: 'study' }, { x: 6, y: 2.4, dir: 2, act: 'rest' }],
  gym: [{ x: 2.5, y: 0.8, dir: 3, act: 'climb' }, { x: 5.6, y: 0.8, dir: 3, act: 'climb' }, { x: 9, y: 0.8, dir: 3, act: 'climb' }, { x: 10.6, y: 6.4, dir: 0, act: 'rest' }],
};
const looks = new Map<string, Look>();

function regulars(c: Ctx, zone: Themed, t: number): Drawable[] {
  return REGULARS[zone].map((r, i) => {
    const key = `${zone}${i}`;
    if (!looks.has(key)) looks.set(key, randomLook(rng(zone.length * 97 + i * 13)));
    // Climbers inch up the wall and abseil back down on a slow loop.
    const k = (t / 14 + i * 0.37) % 1;
    const lift = r.act === 'climb' ? (k < 0.8 ? k / 0.8 : 1 - (k - 0.8) / 0.2) * 1.9 : 0;
    const y = r.y - lift;
    return { y: r.act === 'climb' ? 1.05 : r.y, draw: () => {
      if (r.act === 'climb') { c.strokeStyle = '#e9dcc0'; c.lineWidth = 1; c.beginPath(); c.moveTo(r.x * T, -2.9 * T); c.lineTo(r.x * T, y * T - 30); c.stroke(); }
      CharacterSpriteRenderer.draw(c, r.x * T, y * T, looks.get(key)!, r.dir, t + i, r.act === 'climb' && k < 0.8, { role: 'visitor', seed: i });
      if (r.act === 'read' && Math.sin(t * 0.7 + i * 2) > 0.95) label(c, '📖', r.x * T, y * T - 46);
      if (r.act === 'play' && Math.sin(t * 0.9 + i * 3) > 0.9) label(c, '🎲', r.x * T, y * T - 46);
      if (r.act === 'study') { c.fillStyle = `rgba(85,224,208,${0.25 + 0.1 * Math.sin(t * 3 + i)})`; c.beginPath(); c.arc(r.x * T, y * T - 26, 10, 0, 7); c.fill(); }
      if (r.act === 'rest' && Math.sin(t * 0.5 + i) > 0.6) label(c, 'z', r.x * T + 10, y * T - 46 - ((t * 8) % 8));
    } };
  });
}

// ───────── per-theme set dressing ─────────

type Decor = { wall: (c: Ctx, t: number) => void; floor?: (c: Ctx, t: number) => void; solid: (c: Ctx, x: number, y: number, w: number, h: number, i: number, t: number) => void };

const BOOKS = ['#7a2e2e', '#2f4a3a', '#6b4a33', '#3a3550', '#8a6a2e'];

const DECOR: Record<Themed, Decor> = {
  library: {
    wall(c, t) {
      for (let s = 0; s < 4; s++) {
        const x = (0.6 + s * 3.3) * T;
        if (s === 2) continue; // the reading nook's window sits here
        if (prop(c, 'wallBookcase', x + 1.3 * T, 0.5 * T)) continue;
        rr(c, x, -1.7 * T, 2.6 * T, 2.2 * T, 2, '#4a2f20');
        for (let r = 0; r < 4; r++) for (let b = 0; b < 9; b++) {
          c.fillStyle = BOOKS[(b * 3 + r + s) % BOOKS.length];
          c.fillRect(x + 4 + b * 8.6, -1.6 * T + r * 17, 7, 14 - ((b + r) % 3) * 2);
        }
      }
      if (!prop(c, 'archWindow', 8.4 * T, 0)) rr(c, 7.4 * T, -1.6 * T, 2 * T, 1.6 * T, 3, '#1b2440'); // arched night window
      c.fillStyle = '#f4ead5';
      for (let i = 0; i < 5; i++) c.fillRect(7.6 * T + ((i * 37) % 56), -1.5 * T + ((i * 23) % 40), 2, 2);
      c.beginPath(); c.arc(8.8 * T, -1.1 * T, 6, 0, 7); c.fill();
      ink(c);
      for (const x of [2.2, 11.6]) { // flickering candles
        rr(c, x * T, -0.1 * T, 4, 10, 1, '#f4ead5');
        c.fillStyle = '#ffd98a';
        c.beginPath(); c.ellipse(x * T + 2, -0.1 * T - 4, 2.5, 4 + Math.sin(t * 9 + x) * 1.2, 0, 0, 7); c.fill();
      }
    },
    floor(c) { if (prop(c, 'libraryRug', 7 * T, 7.2 * T, true)) return; rr(c, 4 * T, 6.2 * T, 6 * T, 2 * T, 8, '#6b2e2e'); c.strokeStyle = '#c9a25a'; c.strokeRect(4.3 * T, 6.5 * T, 5.4 * T, 1.4 * T); ink(c); },
    solid(c, x, y, w, h, i) {
      if (prop(c, i === 2 ? 'chesterfield' : 'readingDesk', x + w / 2, y + h)) return;
      shadow(c, x + w / 2, y + h, w / 2, 5);
      if (i === 2) { box(c, x, y, w, h, 0.5 * T, '#6b2e2e', '#4e2020'); box(c, x, y, w, h * 0.35, T, '#7a3535', '#5a2626'); return; } // chesterfield
      box(c, x, y, w, h, 0.6 * T, '#5a3a26', '#3f281a');
      const ty = y + h - 0.6 * T;
      rr(c, x + w / 2 - 3, ty - 14, 6, 12, 1, '#2f4a3a');
      c.fillStyle = 'rgba(141,211,106,.35)'; c.beginPath(); c.ellipse(x + w / 2, ty - 2, 18, 6, 0, 0, 7); c.fill();
      rr(c, x + w / 2 - 9, ty - 18, 18, 6, 3, '#4f7a5a');
      rr(c, x + 8, ty - 4, 14, 9, 1, '#f4ead5');
    },
  },
  boardgame: {
    wall(c) {
      if (!band(c, 'gameWall', 0.8 * T, 0.4 * T, 12.4 * T, 1.9 * T)) {
      rr(c, 0.8 * T, -1.5 * T, 12.4 * T, 1.9 * T, 2, '#8a5a3c');
      const cols = ['#c8553d', '#3f7f6e', '#e0a43a', '#5b6fb5', '#9b5d9a', '#f2ede1'];
      for (let r = 0; r < 3; r++) for (let b = 0; b < 26; b++) {
        if ((b * 7 + r * 3) % 11 === 0) continue;
        c.fillStyle = cols[(b + r * 2) % cols.length];
        c.fillRect(0.9 * T + b * 15, -1.4 * T + r * 19, 13, 15);
      }
      }
      c.fillStyle = '#f4ead5';
      c.font = '700 10px Fredoka, system-ui, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('ROLL FOR COFFEE', 7 * T, -2 * T);
    },
    solid(c, x, y, w, h, i, t) {
      const ty = y + h - 0.55 * T - h * 0.85;
      const bob = Math.abs(Math.sin(t * 2 + i)) * 3;
      if (prop(c, 'gameTable', x + w / 2, y + h)) { rr(c, x + w - 18, y + h - 36 - bob, 8, 8, 2, '#fffaf0'); return; }
      shadow(c, x + w / 2, y + h, w / 2, 5);
      box(c, x, y, w, h, 0.55 * T, '#a46f44', '#7a4f33');
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { c.fillStyle = (a + b) % 2 ? '#f4ead5' : '#3f7f6e'; c.fillRect(x + 8 + a * 9, ty + 6 + b * 6, 9, 6); }
      rr(c, x + w - 14, ty + 6 - bob, 8, 8, 2, '#fffaf0');
    },
  },
  lounge: {
    wall(c, t) {
      rr(c, 1 * T, -1.8 * T, 12 * T, 1.6 * T, 3, '#0d1026'); // panoramic night window
      for (let i = 0; i < 30; i++) {
        c.fillStyle = `rgba(244,234,213,${0.4 + 0.5 * Math.abs(Math.sin(t * 0.8 + i))})`;
        c.fillRect(1.1 * T + ((i * 53) % (11.8 * T)), -1.7 * T + ((i * 29) % (1.3 * T)), 2, 2);
      }
      for (let i = 0; i < 9; i++) { c.fillStyle = '#232a52'; c.fillRect((1 + i * 1.35) * T, -0.2 * T - (i % 3 + 1) * 8, 0.9 * T, (i % 3 + 1) * 8); }
      c.strokeStyle = '#55e0d0'; c.lineWidth = 2;
      c.strokeRect(1 * T, -1.8 * T, 12 * T, 1.6 * T);
      ink(c);
    },
    floor(c, t) {
      c.strokeStyle = 'rgba(85,224,208,.12)'; c.lineWidth = 1;
      for (let x = 1; x < 13; x++) { c.beginPath(); c.moveTo(x * T, T); c.lineTo(x * T, 9 * T); c.stroke(); }
      for (let y = 1; y < 9; y++) { c.beginPath(); c.moveTo(T, y * T); c.lineTo(13 * T, y * T); c.stroke(); }
      c.fillStyle = `rgba(85,224,208,${0.1 + 0.05 * Math.sin(t)})`;
      c.fillRect(T, 8.4 * T, 12 * T, 0.6 * T);
      ink(c);
    },
    solid(c, x, y, w, h, i, t) {
      shadow(c, x + w / 2, y + h, w / 2, 4);
      if (i === 0) { // conveyor belt of late-night snacks and books
        if (!band(c, 'conveyor', x, y + h, w, 40)) {
          box(c, x, y, w, h, 0.5 * T, '#2f3a3f', '#3b4650');
          c.fillStyle = '#55e0d0'; c.fillRect(x, y + h - 4, w, 2);
        }
        const ty = y + h - 0.5 * T - h + 4;
        const items = ['#e0a43a', '#f4ead5', '#c8553d', '#5b6fb5', '#8db36a'];
        for (let k = 0; k < 9; k++) {
          const px = x + (((t * 22 + k * (w / 9)) % w) + w) % w;
          rr(c, px, ty + 4, 12, 10, 2, items[k % items.length]);
        }
        return;
      }
      if (prop(c, 'studyPod', x + w / 2, y + h)) return;
      box(c, x, y, w, h, 0.6 * T, '#e9eef5', '#b9c2cc'); // study pod
      const ty = y + h - 0.6 * T;
      rr(c, x + 8, ty - 22, w - 16, 18, 2, '#151a33');
      c.fillStyle = `rgba(85,224,208,${0.6 + 0.3 * Math.sin(t * 2 + i)})`;
      c.fillRect(x + 11, ty - 19, w - 22, 12);
    },
  },
  gym: {
    wall(c) {
      const tiled = fillTile(c, 'climbWall', 1 * T, -2.9 * T, 12 * T, 3.3 * T); // the climbing wall itself
      if (!tiled) rr(c, 1 * T, -2.9 * T, 12 * T, 3.3 * T, 3, '#d9d2c3');
      const r = rng(4242);
      const holds = ['#c8553d', '#3f7f6e', '#e0a43a', '#5b6fb5', '#9b5d9a', '#7bd36a'];
      for (let i = 0; i < (tiled ? 22 : 70); i++) { // a few big holds break up the tile's repeat
        c.fillStyle = holds[i % holds.length];
        c.beginPath(); c.ellipse(1.2 * T + r() * 11.6 * T, -2.8 * T + r() * 3 * T, 3 + r() * 3, 2 + r() * 2, r() * 3, 0, 7); c.fill(); c.stroke();
      }
      c.fillStyle = '#2f3a3f';
      c.fillRect(1 * T, -2.95 * T, 12 * T, 4);
    },
    floor(c) {
      for (let i = 0; i < 3; i++) prop(c, 'crashMat', (3.1 + i * 3.8) * T, 2.1 * T, true) || rr(c, (1.3 + i * 3.8) * T, 1.2 * T, 3.6 * T, 1.8 * T, 6, i % 2 ? '#c8553d' : '#2f3a3f');
      ink(c);
    },
    solid(c, x, y, w, h) {
      if (prop(c, 'gymBench', x + w / 2, y + h)) return;
      shadow(c, x + w / 2, y + h, w / 2, 4);
      box(c, x, y, w, h, 0.45 * T, '#3b3f47', '#2a2d33');
      rr(c, x + 6, y + h - 0.45 * T - 18, 8, 8, 2, '#5b6fb5'); // water bottle
      rr(c, x + w - 30, y + h - 0.45 * T - 12, 22, 6, 2, '#e0a43a'); // chalk bag
    },
  },
};

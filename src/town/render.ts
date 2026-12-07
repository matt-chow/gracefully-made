// Outdoor weather & light, shared by the isometric street renderer (iso.ts): the eased sky (time of day, weather,
// season, settled snow), light pools, the seasonal grade, rain and drifting flakes/leaves. All cosmetic and local.
type C2 = CanvasRenderingContext2D;

/** Anything depth-sorted with the props: characters, cars, mugs. Logical tiles; `hw/hd` half-footprint (default 0.3).
 *  `draw` gets the projected foot point in art px. */
export interface Actor {
  x: number; y: number; hw?: number; hd?: number; h?: number; me?: boolean; player?: boolean;
  draw: (c: C2, sx: number, sy: number) => void; lights?: (l: C2, dark: number, sx: number, sy: number) => void;
}
/** What the screen-space effects need: camera (art px), buffer size, time. */
export interface Frame { cam: { x: number; y: number }; w: number; h: number; t: number }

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
export const SEASON: Record<SeasonId, { grade: string; fall?: string }> = {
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


export function grade(b: C2, f: Frame) {
  b.save();
  b.setTransform(1, 0, 0, 1, 0, 0);
  b.globalCompositeOperation = 'soft-light';
  b.fillStyle = SEASON[sky.season].grade;
  b.fillRect(0, 0, f.w, f.h);
  b.restore();
}


/** Snowflakes (size 2) or leaves/petals (size 1, tumbling): drift down and sideways, wrapping round the view. */
export function drift(b: C2, f: Frame, n: number, color: string, speed: number, size: number) {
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


// ───────── rain ─────────
export function rain(b: C2, f: Frame) {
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

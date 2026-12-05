// Local, per-device settings: the cosmetic clock, season, weather, camera and HUD. Nothing here touches the shared
// sim, so two players can sit in the same café at different times of day.
import type { TimeId, WeatherId } from './town/render.ts';

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export interface Settings {
  paused: boolean;
  /** Clock anchor: the hour shown at `since` (epoch ms); it runs on from there unless paused. */
  hour: number; since: number;
  season: 'auto' | Season;
  weather: 'auto' | WeatherId;
  hudFade: boolean;
  /** Whole-step zoom offset from the fitted zoom, -1..2. */
  zoom: number;
}

const KEY = 'gm.settings.v1';
export const DAY_MS = 60 * 60_000; // one in-game day per real hour
const DEFAULTS: Settings = { paused: false, hour: 10, since: Date.now(), season: 'auto', weather: 'auto', hudFade: true, zoom: 0 };

function load(): Settings {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { ...DEFAULTS }; }
}
export const settings = load();
export function save(patch: Partial<Settings>) {
  Object.assign(settings, patch);
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* private mode: keep it for this tab */ }
}

/** In-game hour 0..24. */
export const hourNow = (now = Date.now()) => settings.paused ? settings.hour : (settings.hour + ((now - settings.since) / DAY_MS) * 24) % 24;
/** Jump to an hour (the clock keeps its running/paused state). */
export const setHour = (hour: number) => save({ hour, since: Date.now() });
export const setPaused = (paused: boolean) => save({ paused, hour: hourNow(), since: Date.now() });

export const phaseAt = (h: number): TimeId => (h >= 20.5 || h < 5.5 ? 'night' : h < 7.5 || h >= 17.5 ? 'golden' : 'day');

const SEASONS: Season[] = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];
export const seasonNow = (): Season => (settings.season === 'auto' ? SEASONS[new Date().getMonth()] : settings.season);

/** December is Christmas: snow all month (auto weather) and a tree in the café. Follows the device's calendar. */
export const christmas = () => new Date().getMonth() === 11;

/** Auto weather changes every in-game quarter day, picked by a hash so every device agrees on a given hour. */
export function weatherNow(now = Date.now()): WeatherId {
  if (settings.weather !== 'auto') return settings.weather;
  if (christmas()) return 'snow';
  const q = Math.floor(now / (DAY_MS / 4)), r = ((q * 2654435761) >>> 0) % 10, winter = seasonNow() === 'winter';
  return r < 5 ? 'clear' : r < 7 ? 'overcast' : winter ? 'snow' : 'rain';
}

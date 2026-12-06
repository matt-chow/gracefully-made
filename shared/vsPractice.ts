// Barista VS practice: replayable challenge codes and the personal records kept on this device. Pure: the client
// passes the stored object in and saves what comes back.
import { DRINKS } from './cafe.ts';
import { DURATIONS, PRESETS, RULES, type Cfg, type Line } from './vs.ts';

const KEYS = Object.keys(DRINKS); // stable order: new drinks append, so old codes keep meaning the same pool

/** `R1-2-1F3-K9X2AB`: rules version, minutes, drink pool as a bitmask, seed. Everything a run's tickets depend on. */
export function challengeCode(mins: number, pool: string[], seed: number) {
  const mask = pool.reduce((m, d) => m | (1 << KEYS.indexOf(d)), 0);
  return `R${RULES}-${mins}-${mask.toString(36).toUpperCase()}-${(seed >>> 0).toString(36).toUpperCase()}`;
}

/** The run a code describes, or an error to show. Codes from another rules version are refused (their scores differ). */
export function parseChallenge(code: string): { mins: Cfg['mins']; pool: string[]; seed: number } | string {
  const m = /^R(\d+)-(\d+)-([0-9A-Z]{1,4})-([0-9A-Z]{1,7})$/i.exec(code.trim());
  if (!m) return 'That isn’t a challenge code (they look like R1-2-1F3-K9X2AB).';
  if (+m[1] !== RULES) return `That code is for rules v${m[1]}; this version plays v${RULES}.`;
  const mins = +m[2] as Cfg['mins'], mask = parseInt(m[3], 36), seed = parseInt(m[4], 36);
  const pool = KEYS.filter((_, i) => mask & (1 << i));
  if (!DURATIONS.includes(mins) || !pool.length || !(seed >= 0 && seed < 2 ** 32)) return 'That code doesn’t describe a valid run.';
  return { mins, pool, seed };
}

/** Name of a pool for records: its preset, or "custom:<mask>" so two different custom pools never share a record. */
export function poolKey(pool: string[]) {
  const same = (a: string[]) => a.length === pool.length && a.every((d) => pool.includes(d));
  const preset = (Object.keys(PRESETS) as (keyof typeof PRESETS)[]).find((k) => same(PRESETS[k]));
  return preset ?? `custom:${pool.reduce((m, d) => m | (1 << KEYS.indexOf(d)), 0).toString(36)}`;
}

export type RunMode = 'practice' | 'training' | 'vs';
export interface Run { at: number; mode: RunMode; mins: number; pool: string; rules: number; served: number; points: number; discards: number; secs: number; place: number; racers: number; code?: string }
export interface Best { runs: number; wins: number; streak: number; bestStreak: number; served: number; points: number; accuracy: number; pace: number | null; fewestDiscards: number | null }
export interface Records { v: 1; history: Run[]; best: Record<string, Best> }
export const HISTORY = 50;

export const emptyRecords = (): Records => ({ v: 1, history: [], best: {} });
export const recordKey = (r: Pick<Run, 'mode' | 'mins' | 'pool' | 'rules'>) => `${r.mode}|${r.mode === 'training' ? '∞' : r.mins}|${r.pool}|r${r.rules}`;
export const accuracy = (r: Pick<Run, 'served' | 'discards'>) => (r.served + r.discards ? r.served / (r.served + r.discards) : 0);

/** A finished run for `me` from a round's standings. Practice counts as a win when anything was served. */
export function runFrom(line: Line, mode: RunMode, cfg: Cfg, secs: number, racers: number, code?: string): Run {
  return { at: Date.now(), mode, mins: cfg.mins, pool: poolKey(cfg.pool), rules: RULES, served: line.served, points: line.points, discards: line.discards, secs, place: racers > 1 ? line.place : line.served ? 1 : 2, racers, code };
}

/** Adds a run: bounded history, and the bests for its mode / duration / pool / rules version. Returns what it beat. */
export function addRun(rec: Records, run: Run): { rec: Records; beat: string[] } {
  const key = recordKey(run), b: Best = rec.best[key] ?? { runs: 0, wins: 0, streak: 0, bestStreak: 0, served: 0, points: 0, accuracy: 0, pace: null, fewestDiscards: null };
  const beat: string[] = [], win = run.place === 1, acc = accuracy(run), pace = run.served ? run.secs / run.served : null;
  const nb: Best = { ...b, runs: b.runs + 1, wins: b.wins + +win, streak: win ? b.streak + 1 : 0 };
  nb.bestStreak = Math.max(b.bestStreak, nb.streak);
  if (b.runs && nb.bestStreak > b.bestStreak && nb.streak > 1) beat.push('win streak');
  if (run.served > b.served) { nb.served = run.served; if (b.runs) beat.push('most served'); }
  if (run.points > b.points) { nb.points = run.points; if (b.runs) beat.push('top score'); }
  if (run.served && acc > b.accuracy) { nb.accuracy = acc; if (b.runs && b.accuracy) beat.push('accuracy'); }
  if (pace !== null && (b.pace === null || pace < b.pace)) { nb.pace = pace; if (b.pace !== null) beat.push('pace'); }
  if (run.served && (b.fewestDiscards === null || run.discards < b.fewestDiscards)) { nb.fewestDiscards = run.discards; if (b.fewestDiscards !== null) beat.push('fewest discards'); }
  return { rec: { v: 1, history: [run, ...rec.history].slice(0, HISTORY), best: { ...rec.best, [key]: nb } }, beat };
}

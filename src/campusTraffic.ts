// Campus foot traffic: a client-local copy of the headless campus sim (campus/) paced to the café clock, drawn as
// students walking the curved paths. Class-change waves come straight from the sim's own arrival model.
// shortcut: cosmetic and per-client (two players see different crowds), move the sim into the room DO if traffic ever matters to gameplay.
import { absMinute, advanceMinutes, isExamWeek, newCampus, postFlyer, weekday } from '../campus/simulation.ts';
import type { CampusState, NodeId, WingId } from '../campus/types.ts';
import { unlocked } from '../shared/cafe.ts';
import { EDGE_PATHS, type Pt } from '../shared/campusMap.ts';
import type { State, ZoneId } from '../shared/state.ts';
import { lookFor } from './cafeView.ts';
import { campusLive } from './campusProps.ts';
import { sortY } from './campusView.ts';
import { T, type Ctx } from './draw.ts';
import type { Drawable } from './scene.ts';
import { CharacterSpriteRenderer } from './sprites.ts';

const SPEED = 2.2; // tiles/s: an unhurried stroll, so a leg outlasts the few sim minutes it takes
const MAX_WALKERS = 40;
const WINGS: [ZoneId, WingId][] = [['boardgame', 'boardgame_wing'], ['library', 'library_annex'], ['gym', 'climbing_gym'], ['lounge', 'study_wing']];

/** Café clock → campus minutes: the 8-minute café day is 1440 campus minutes, and café time 0 is noon. */
export const campusMinute = (s: State) => Math.floor(720 + s.time * 3);

let sim: CampusState | null = null;
const legs = new Map<number, string>();
const walkers: { pts: Pt[]; len: number; start: number; seed: number }[] = [];

function leg(a: NodeId, b: NodeId): Pt[] | undefined {
  return EDGE_PATHS[`${a}|${b}`] ?? EDGE_PATHS[`${b}|${a}`]?.slice().reverse();
}

function along(p: Pt[], d: number) {
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], len = Math.hypot(b.x - a.x, b.y - a.y);
    if (d <= len || i === p.length - 1) {
      const k = len ? Math.min(1, d / len) : 1;
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dir: Math.abs(b.x - a.x) > Math.abs(b.y - a.y) ? (b.x < a.x ? 1 : 2) : b.y < a.y ? 3 : 0 };
    }
    d -= len;
  }
  return { ...p[0], dir: 0 };
}

/** Steps the campus sim up to the café clock and turns every new outdoor leg into a walker. */
export function stepTraffic(s: State, now: number) {
  const target = campusMinute(s);
  if (!sim || target < absMinute(sim)) { // fresh join (or a reset café): drop in an hour early and let the crowd settle
    sim = newCampus(7);
    const m = target - 60;
    sim.clock = { day: 1 + Math.floor(m / 1440), hour: Math.floor((m % 1440) / 60), minute: m % 60 };
    walkers.length = 0; legs.clear();
  }
  for (const [z, w] of WINGS) sim.leases[w] = unlocked(s, z);
  const quiet = target - absMinute(sim) > 5; // catching up: don't spawn a burst of walkers
  for (let n = Math.min(30, target - absMinute(sim)); n > 0; n--) {
    if (sim.clock.hour === 8 && sim.clock.minute === 0) { // the morning's flyers go up on the kiosks
      sim.cash = Math.max(sim.cash, 1000);
      if (weekday(sim) === 3) postFlyer(sim, 'bouldering_comp');
      if (weekday(sim) === 1) postFlyer(sim, 'boardgame_night');
      if (isExamWeek(sim)) postFlyer(sim, 'exam_fuel');
    }
    advanceMinutes(sim, 1);
    for (const p of sim.patrons) {
      const key = p.path.length ? `${p.at}|${p.path[0]}` : '';
      if (legs.get(p.id) === key) continue;
      legs.set(p.id, key);
      const pts = key && !quiet && walkers.length < MAX_WALKERS ? leg(p.at, p.path[0]) : undefined;
      if (pts) walkers.push({ pts, len: pts.slice(1).reduce((d, q, i) => d + Math.hypot(q.x - pts[i].x, q.y - pts[i].y), 0), start: now, seed: p.id * 7919 + sim.seed });
    }
    if (legs.size > 600) for (const id of legs.keys()) if (!sim.patrons.some((p) => p.id === id)) legs.delete(id);
  }
  campusLive.flyers = sim.flyers;
  campusLive.now = absMinute(sim);
}

export function trafficProps(c: Ctx, now: number, t: number): Drawable[] {
  for (let i = walkers.length - 1; i >= 0; i--) if ((now - walkers[i].start) * SPEED > walkers[i].len) walkers.splice(i, 1);
  return walkers.map((w) => {
    const p = along(w.pts, (now - w.start) * SPEED);
    return { y: sortY(p.x, p.y), draw: () => CharacterSpriteRenderer.draw(c, p.x * T, p.y * T, lookFor(w.seed), p.dir as 0, t + w.seed, true, { role: 'visitor', seed: w.seed }) };
  });
}

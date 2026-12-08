// Main-street foot traffic: a client-local copy of the headless campus sim (campus/) paced to the café clock, drawn as
// passers-by walking the sidewalks and crossings (townMap EDGE_PATHS). Class-change waves come straight from the sim's own arrival model.
// shortcut: cosmetic and per-client (two players see different crowds), move the sim into the room DO if traffic ever matters to gameplay.
import { absMinute, advanceMinutes, isExamWeek, newCampus, postFlyer, weekday } from '../campus/simulation.ts';
import type { CampusState, NodeId, WingId } from '../campus/types.ts';
import { seatTaken, unlocked } from '../shared/cafe.ts';
import { CAFE_OUT, EDGE_PATHS, isoFacing, STREET_SEATS, type Pt } from '../shared/townMap.ts';
import type { State, ZoneId } from '../shared/state.ts';
import { lookFor } from './cafeView.ts';
import { CharacterSpriteRenderer } from './sprites.ts';
import type { Actor } from './town/render.ts';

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
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dir: isoFacing(b.x - a.x, b.y - a.y) };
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
    walkers.length = 0; legs.clear(); sitters.clear();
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
  stepSitters(s, now, quiet);
}

// Café customers drinking up: every other one carries the cup out to a free patio chair instead of staying inside.
const PATIO = STREET_SEATS.filter((st) => st.patio);
const sitters = new Map<number, { seat: number; at: number }>(); // patron id → patio seat, and when they reach it
const pathLen = (p: Pt[]) => p.slice(1).reduce((d, q, i) => d + Math.hypot(q.x - p[i].x, q.y - p[i].y), 0);

/** Seats and unseats patio drinkers; the walk out from the door is an ordinary walker (skipped when catching up). */
function stepSitters(s: State, now: number, instant: boolean) {
  const drinking = new Set(sim!.patrons.filter((p) => p.goal === 'cafe' && p.state === 'consuming' && !p.path.length && p.id % 2 === 0).map((p) => p.id));
  for (const id of sitters.keys()) if (!drinking.has(id)) sitters.delete(id);
  for (const id of drinking) {
    if (sitters.has(id)) continue;
    const used = new Set([...sitters.values()].map((v) => v.seat));
    const free = PATIO.findIndex((st, i) => !used.has(i) && !seatTaken(s, st.key));
    if (free < 0) break;
    const st = PATIO[free], lane = st.y > 30 ? [pt(st.x, 30.2)] : [pt(22.4, 30.2), pt(22.4, st.y)]; // along the patio, round the tables
    const pts = [CAFE_OUT, pt(CAFE_OUT.x, 30.2), ...lane, st];
    sitters.set(id, { seat: free, at: instant ? now : now + pathLen(pts) / SPEED });
    if (!instant) walkers.push({ pts, len: pathLen(pts), start: now, seed: id * 7919 + sim!.seed });
  }
}
const pt = (x: number, y: number): Pt => ({ x, y });

/** Patio drinkers who've reached their chair, sitting and sipping (tiles). */
export function sitterActors(t: number, now: number): Actor[] {
  return [...sitters].filter(([, v]) => now >= v.at).map(([id, v]) => {
    const st = PATIO[v.seat], seed = id * 7919 + sim!.seed;
    return { x: st.x, y: st.y, draw: (c, sx, sy) => CharacterSpriteRenderer.draw(c, sx, sy, lookFor(seed), st.dir, t + seed, false, { role: 'visitor', seed, iso: true, sit: true, act: 'drink' }) };
  });
}

/** Passers-by as depth-sorted actors (tiles). */
export function walkerActors(now: number, t: number): Actor[] {
  for (let i = walkers.length - 1; i >= 0; i--) if ((now - walkers[i].start) * SPEED > walkers[i].len) walkers.splice(i, 1);
  return walkers.map((w) => {
    const p = along(w.pts, (now - w.start) * SPEED);
    return { x: p.x, y: p.y, draw: (c, sx, sy) => CharacterSpriteRenderer.draw(c, sx, sy, lookFor(w.seed), p.dir as 0, t + w.seed, true, { role: 'visitor', seed: w.seed, iso: true }) };
  });
}

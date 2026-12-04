// Deterministic minute-by-minute campus simulation. Same seed + same actions => identical state.
import { BROWSE_MINUTES, fail, goalOpen, lease, leasedFn, ok, onConveyor, orderPrice, STAY_MINUTES, type Result } from './contractor.ts';
import { edgeMetres, legMinutes, shortestPath } from './graph.ts';
import { brushGym, checkIn, checkOut, gymAppeal, hireRouteSetters, joinClimbNode, leaveClimbNode, newGym, restockRentals, wearFromClimb } from './gym.ts';
import { FLYER_TYPES, WING_IDS, type CampusState, type FlyerType, type Goal, type NodeId, type Patron, type WingId } from './types.ts';

export const MUG_TOTAL = 40;
export const FLYER_COST = 40, FLYER_MINUTES = 1440;
export const MAX_PATRONS = 150;
export const MAX_AGE = 360; // nobody stays longer than this: the guaranteed way out of any state
const PATIENCE = 25, CONVEYOR_MINUTES = 3, STRAY_CHANCE = 0.2;
const ENTRANCES: NodeId[] = ['brutalist_hall_shell', 'glass_pavilion_shell', 'quad_kiosk', 'sunken_plaza'];
const EXTERIOR: NodeId[] = ['outdoor_patio', 'sunken_plaza', 'quad_kiosk'];
const COUNTERS: NodeId[] = ['cafe_core', 'climbing_gym_mezzanine'];
const GOAL_NODE: Record<Goal, NodeId> = { cafe: 'cafe_core', boardgame: 'boardgame_wing', study: 'study_wing', library: 'library_annex', climb: 'climbing_gym_ground' };

export function newCampus(seed = 1): CampusState {
  return {
    seed, rng: seed >>> 0, clock: { day: 1, hour: 7, minute: 0 }, cash: 600, reputation: 15,
    leases: Object.fromEntries(WING_IDS.map((w) => [w, false])) as Record<WingId, boolean>,
    gym: newGym(), patrons: [], queue: [], mugStock: MUG_TOTAL, strayMugs: [], flyers: [], nextId: 1,
    stats: { arrivals: 0, departures: 0, served: 0, balked: 0, revenue: 0, climbs: 0, mugsCollected: 0 },
  };
}

/** mulberry32 over the state's own seed word. */
function rand(s: CampusState) {
  let t = (s.rng = (s.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T>(s: CampusState, xs: readonly T[]) => xs[Math.floor(rand(s) * xs.length)];
const clampRep = (s: CampusState, d: number) => { s.reputation = Math.min(100, Math.max(0, s.reputation + d)); };

// ---- academic clock -------------------------------------------------------------------------------------------
export const absMinute = (s: CampusState) => (s.clock.day - 1) * 1440 + s.clock.hour * 60 + s.clock.minute;
export const weekday = (s: CampusState) => (s.clock.day - 1) % 7; // 0 = Monday
export const isExamWeek = (s: CampusState) => Math.floor((s.clock.day - 1) / 7) % 4 === 3 && weekday(s) < 5;
/** Lectures end at :50 on weekdays 8–17; the corridors flood for ten minutes. */
export const isClassChange = (s: CampusState) => weekday(s) < 5 && s.clock.hour >= 8 && s.clock.hour <= 17 && s.clock.minute >= 50;
export const isBoardgameClubNight = (s: CampusState) => weekday(s) === 1 && s.clock.hour >= 19 && s.clock.hour < 23;
export const isCompNight = (s: CampusState) => weekday(s) === 3 && s.clock.hour >= 18 && s.clock.hour < 22;
export const flyerActive = (s: CampusState, t: FlyerType) => s.flyers.some((f) => f.type === t && f.until > absMinute(s));
export const clockLabel = (s: CampusState) => `Day ${s.clock.day} (${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][weekday(s)]}) ${String(s.clock.hour).padStart(2, '0')}:${String(s.clock.minute).padStart(2, '0')}`;

const BASE_RATE = [0.03, 0.02, 0.02, 0.01, 0.01, 0.02, 0.08, 0.2, 0.3, 0.32, 0.32, 0.35, 0.4, 0.35, 0.3, 0.3, 0.32, 0.3, 0.3, 0.28, 0.25, 0.2, 0.12, 0.06];
export function arrivalRate(s: CampusState) {
  let r = BASE_RATE[s.clock.hour] * (0.5 + s.reputation / 100);
  if (isClassChange(s)) r *= 2.5;
  if (isExamWeek(s)) r *= 1.4;
  if (isBoardgameClubNight(s) || (isCompNight(s) && s.gym.isUnlocked)) r *= 1.5;
  for (const t of FLYER_TYPES) if (flyerActive(s, t)) r *= 1.15;
  return r;
}
export function goalWeights(s: CampusState): Record<Goal, number> {
  const exam = (isExamWeek(s) ? 3 : 1) * (flyerActive(s, 'exam_fuel') ? 2 : 1);
  const w: Record<Goal, number> = {
    cafe: 3,
    boardgame: 2 * (isBoardgameClubNight(s) ? 3 : 1) * (flyerActive(s, 'boardgame_night') ? 2.5 : 1),
    study: 2 * exam,
    library: 1.5 * exam,
    climb: 2 * gymAppeal(s.gym, absMinute(s)) * (isCompNight(s) ? 3 : 1) * (flyerActive(s, 'bouldering_comp') ? 2.5 : 1),
  };
  for (const g of Object.keys(w) as Goal[]) if (!goalOpen(s, g)) w[g] = 0;
  return w;
}

// ---- movement -------------------------------------------------------------------------------------------------
function walkTo(s: CampusState, p: Patron, to: NodeId): boolean {
  const path = shortestPath(p.at, to, leasedFn(s));
  if (!path) return false;
  p.path = path;
  p.legLeft = path.length ? legMinutes(edgeMetres(p.at, path[0])!) : 0;
  return true;
}
/** One minute of walking. True while still en route. */
function walk(p: Patron): boolean {
  if (!p.path.length) return false;
  if (--p.legLeft > 0) return true;
  p.at = p.path.shift()!;
  if (p.path.length) p.legLeft = legMinutes(edgeMetres(p.at, p.path[0])!);
  return p.path.length > 0;
}

// ---- patrons --------------------------------------------------------------------------------------------------
function spawn(s: CampusState) {
  const w = goalWeights(s), goals = Object.keys(w) as Goal[];
  let roll = rand(s) * goals.reduce((a, g) => a + w[g], 0), goal: Goal = 'cafe';
  for (const g of goals) if ((roll -= w[g]) < 0) { goal = g; break; }
  const from = pick(s, ENTRANCES);
  const p: Patron = {
    id: s.nextId++, state: 'arriving', goal, at: from, path: [], legLeft: 0, timer: 0, patience: PATIENCE, age: 0, exitTo: from,
    hasPass: false, rented: false, climbsLeft: goal === 'climb' ? 2 + Math.floor(rand(s) * 4) : 0, climbNode: null, orderAt: null, mug: false,
  };
  if (!walkTo(s, p, GOAL_NODE[goal])) return;
  s.patrons.push(p);
  s.stats.arrivals++;
}

function startLeaving(s: CampusState, p: Patron) {
  s.queue = s.queue.filter((id) => id !== p.id);
  checkOut(s, p);
  if (p.mug) {
    p.mug = false;
    if (rand(s) < STRAY_CHANCE) s.strayMugs.push({ id: s.nextId++, at: pick(s, EXTERIOR), since: absMinute(s) });
    else s.mugStock++;
  }
  p.state = 'leaving';
  if (!walkTo(s, p, p.exitTo)) p.path = []; // unreachable exit: despawn where they stand
}

function goOrder(s: CampusState, p: Patron) {
  p.state = 'ordering';
  p.patience = PATIENCE;
  p.orderAt = p.goal === 'climb' ? (rand(s) < 0.5 ? 'climbing_gym_mezzanine' : 'cafe_core') : onConveyor(p.goal) ? GOAL_NODE[p.goal] : 'cafe_core';
  walkTo(s, p, p.orderAt);
}

function serve(s: CampusState, p: Patron) {
  const price = orderPrice(p.goal);
  s.cash += price;
  s.stats.revenue += price;
  s.stats.served++;
  clampRep(s, 0.05);
  if (s.mugStock > 0) { s.mugStock--; p.mug = true; } // otherwise a paper cup
  p.state = 'consuming';
  p.timer = STAY_MINUTES[p.goal];
  walkTo(s, p, p.goal === 'climb' ? p.at : GOAL_NODE[p.goal]); // boardgamers carry it back to their table
}

function climbStep(s: CampusState, p: Patron) {
  if (!p.climbNode) {
    p.climbNode = joinClimbNode(s.gym, p.id, rand(s) < 0.8 ? 'boulder' : 'toprope');
    if (p.climbNode) p.timer = p.climbNode.startsWith('toprope') ? 10 : 6;
    else if (--p.patience <= 0) { checkOut(s, p); goOrder(s, p); } // every wall full for too long: go get a drink
    return;
  }
  if (--p.timer > 0) return;
  wearFromClimb(s.gym);
  s.stats.climbs++;
  leaveClimbNode(s.gym, p.id);
  p.climbNode = null; // next minute they pick the emptiest wall again, so climbers cycle through the nodes
  if (--p.climbsLeft <= 0) { checkOut(s, p); goOrder(s, p); }
}

function stepPatron(s: CampusState, p: Patron) {
  p.age++;
  if (p.age > MAX_AGE && p.state !== 'leaving') return startLeaving(s, p);
  const moving = walk(p);
  switch (p.state) {
    case 'arriving':
      if (moving) return;
      if (p.goal === 'climb' && !checkIn(s, p)) return startLeaving(s, p);
      p.state = 'browsing_or_climbing';
      p.timer = BROWSE_MINUTES[p.goal];
      return;
    case 'browsing_or_climbing':
      if (p.goal === 'climb') return climbStep(s, p);
      if (--p.timer <= 0) goOrder(s, p);
      return;
    case 'ordering':
      if (moving) return;
      p.state = 'waiting';
      if (onConveyor(p.goal)) p.timer = CONVEYOR_MINUTES;
      else s.queue.push(p.id);
      return;
    case 'waiting':
      if (onConveyor(p.goal)) { if (--p.timer <= 0) serve(s, p); return; }
      if (--p.patience <= 0) { s.stats.balked++; clampRep(s, -0.5); startLeaving(s, p); }
      return;
    case 'consuming':
      if (!moving && --p.timer <= 0) startLeaving(s, p);
      return;
    case 'leaving':
      return;
  }
}

/** Each counter hands over one order every two minutes, first in line first. */
function serveCounters(s: CampusState) {
  if (s.clock.minute % 2) return;
  for (const c of COUNTERS) {
    if (c === 'climbing_gym_mezzanine' && !s.gym.isUnlocked) continue;
    const id = s.queue.find((id) => s.patrons.find((p) => p.id === id)?.orderAt === c);
    if (id === undefined) continue;
    s.queue.splice(s.queue.indexOf(id), 1);
    serve(s, s.patrons.find((p) => p.id === id)!);
  }
}

function step(s: CampusState) {
  const now = absMinute(s);
  s.flyers = s.flyers.filter((f) => f.until > now);
  const rate = arrivalRate(s);
  let n = Math.floor(rate) + (rand(s) < rate % 1 ? 1 : 0);
  while (n-- > 0 && s.patrons.length < MAX_PATRONS) spawn(s);
  for (const p of [...s.patrons]) stepPatron(s, p);
  serveCounters(s);
  const before = s.patrons.length;
  s.patrons = s.patrons.filter((p) => !(p.state === 'leaving' && !p.path.length));
  s.stats.departures += before - s.patrons.length;
  s.gym.setFreshness = Math.max(0, s.gym.setFreshness - 0.005); // chalk and polish even on quiet days
  if (s.clock.minute === 0 && s.strayMugs.length > 5) clampRep(s, -0.1 * Math.min(10, s.strayMugs.length - 5)); // litter on the quad
  if (++s.clock.minute === 60) { s.clock.minute = 0; if (++s.clock.hour === 24) { s.clock.hour = 0; s.clock.day++; } }
}

export function advanceMinutes(s: CampusState, n: number) {
  for (let i = 0; i < n; i++) step(s);
  return s;
}

// ---- player actions (all return Result; none touch the clock) --------------------------------------------------
export const leaseWing = (s: CampusState, wing: string): Result => ((WING_IDS as readonly string[]).includes(wing) ? lease(s, wing as WingId) : fail(`unknown wing "${wing}" (try ${WING_IDS.join(', ')})`));
export const resetRoutes = (s: CampusState) => hireRouteSetters(s, absMinute(s));
export const cleanGym = (s: CampusState) => brushGym(s);
export const restockGymRentals = (s: CampusState) => restockRentals(s);
export function postFlyer(s: CampusState, type: string): Result {
  if (!(FLYER_TYPES as readonly string[]).includes(type)) return fail(`unknown flyer "${type}" (try ${FLYER_TYPES.join(', ')})`);
  if (s.cash < FLYER_COST) return fail(`flyers cost $${FLYER_COST} (you have $${s.cash.toFixed(2)})`);
  s.cash -= FLYER_COST;
  const until = absMinute(s) + FLYER_MINUTES, f = s.flyers.find((f) => f.type === type);
  if (f) f.until = until; else s.flyers.push({ type: type as FlyerType, until });
  return ok(`Pinned a ${type} flyer on the quad kiosk for 24h`);
}
export function collectMugs(s: CampusState): Result {
  const n = s.strayMugs.length;
  s.mugStock += n;
  s.stats.mugsCollected += n;
  s.strayMugs = [];
  return ok(n ? `Collected ${n} stray mug${n > 1 ? 's' : ''} from around campus` : 'No stray mugs out there');
}

/** Bookkeeping that must hold after every minute; returns the broken ones. */
export function invariants(s: CampusState): string[] {
  const bad: string[] = [], ids = new Set(s.patrons.map((p) => p.id));
  for (const n of s.gym.nodes) {
    if (n.occupants.length > n.capacity) bad.push(`${n.id} over capacity`);
    for (const id of n.occupants) if (s.patrons.find((p) => p.id === id)?.climbNode !== n.id) bad.push(`${n.id} holds stale patron ${id}`);
  }
  if (s.gym.activePassCount !== s.patrons.filter((p) => p.hasPass).length) bad.push('activePassCount drifted');
  for (const id of s.queue) if (!ids.has(id) || s.patrons.find((p) => p.id === id)!.state !== 'waiting') bad.push(`queue holds ${id} who is not waiting`);
  const mugs = s.mugStock + s.strayMugs.length + s.patrons.filter((p) => p.mug).length;
  if (mugs !== MUG_TOTAL) bad.push(`mugs not conserved: ${mugs}/${MUG_TOTAL}`);
  for (const p of s.patrons) if (p.age > MAX_AGE + 60) bad.push(`patron ${p.id} stuck in ${p.state}`);
  for (const k of ['cleanliness', 'setFreshness'] as const) if (s.gym[k] < 0 || s.gym[k] > 100) bad.push(`${k} out of range`);
  return bad;
}

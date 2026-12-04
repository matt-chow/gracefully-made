// Streamlined climbing gym: 80% bouldering islands, 20% auto-belay top-rope lanes, a rental bin and two chores.
import { fail, ok, type Result } from './contractor.ts';
import type { CampusState, ClimbingWing, ClimbNode, ClimbType, Patron } from './types.ts';

export const HOLD_THEMES = ['crimson', 'teal', 'sunflower', 'violet', 'lime', 'tangerine'] as const;
export const BOULDER_COUNT = 8, TOPROPE_COUNT = 2; // 80 / 20
export const BOULDER_CAPACITY = 4, TOPROPE_CAPACITY = 2;
export const RENTAL_MAX = { shoes: 24, chalk: 24 };
export const PASS_FEE = 18, GEAR_FEE = 5;
export const SETTER_COST = 150, SETTER_BOOST_MINUTES = 240, SETTER_BOOST = 1.6;
export const BRUSH_GAIN = 35;
export const RESTOCK_UNIT_COST = 2;

export function newGym(): ClimbingWing {
  const nodes: ClimbNode[] = [];
  for (let i = 0; i < BOULDER_COUNT + TOPROPE_COUNT; i++) {
    const type: ClimbType = i < BOULDER_COUNT ? 'boulder' : 'toprope';
    nodes.push({
      id: type === 'boulder' ? `boulder_${i + 1}` : `toprope_${i - BOULDER_COUNT + 1}`,
      type, capacity: type === 'boulder' ? BOULDER_CAPACITY : TOPROPE_CAPACITY, occupants: [],
      holdColorTheme: HOLD_THEMES[i % HOLD_THEMES.length],
    });
  }
  return { isUnlocked: false, cleanliness: 100, setFreshness: 100, activePassCount: 0, nodes, rentals: { shoesAvailable: RENTAL_MAX.shoes, chalkBagsAvailable: RENTAL_MAX.chalk }, boostUntil: 0 };
}

const clamp = (v: number) => Math.min(100, Math.max(0, v));

/** How much the gym draws climbers right now: a clean, freshly set gym pulls hardest; setters add a boost. */
export const gymAppeal = (g: ClimbingWing, now: number) => ((g.cleanliness + g.setFreshness) / 200) * (now < g.boostUntil ? SETTER_BOOST : 1);

/** Day pass (+ shoes and a chalk bag if the bin has both). False if the gym isn't open. */
export function checkIn(s: CampusState, p: Patron): boolean {
  const g = s.gym;
  if (!g.isUnlocked) return false;
  if (p.hasPass) return true;
  p.hasPass = true;
  g.activePassCount++;
  let fee = PASS_FEE;
  if (g.rentals.shoesAvailable > 0 && g.rentals.chalkBagsAvailable > 0) {
    g.rentals.shoesAvailable--;
    g.rentals.chalkBagsAvailable--;
    p.rented = true;
    fee += GEAR_FEE;
  }
  if (g.cleanliness < 30) s.reputation = clamp(s.reputation - 0.5); // chalky pads get noticed
  s.cash += fee;
  s.stats.revenue += fee;
  return true;
}

/** Hands the pass back: shoes return to the bin, chalk is used up. */
export function checkOut(s: CampusState, p: Patron) {
  if (!p.hasPass) return;
  leaveClimbNode(s.gym, p.id);
  p.climbNode = null;
  p.hasPass = false;
  s.gym.activePassCount--;
  if (p.rented) s.gym.rentals.shoesAvailable = Math.min(RENTAL_MAX.shoes, s.gym.rentals.shoesAvailable + 1);
  p.rented = false;
}

/** Puts the climber on the emptiest node of the preferred type (falling back to the other). Null if all are full. */
export function joinClimbNode(g: ClimbingWing, patronId: number, prefer: ClimbType): string | null {
  leaveClimbNode(g, patronId);
  for (const type of [prefer, prefer === 'boulder' ? 'toprope' : 'boulder'] as ClimbType[]) {
    let pick: ClimbNode | null = null;
    for (const n of g.nodes) {
      if (n.type !== type || n.occupants.length >= n.capacity) continue;
      if (!pick || n.capacity - n.occupants.length > pick.capacity - pick.occupants.length) pick = n;
    }
    if (pick) { pick.occupants.push(patronId); return pick.id; }
  }
  return null;
}

export function leaveClimbNode(g: ClimbingWing, patronId: number) {
  for (const n of g.nodes) {
    const i = n.occupants.indexOf(patronId);
    if (i >= 0) n.occupants.splice(i, 1);
  }
}

/** Each finished problem or lap scuffs the pads and wears the set a little. */
export function wearFromClimb(g: ClimbingWing) {
  g.cleanliness = clamp(g.cleanliness - 0.3);
  g.setFreshness = clamp(g.setFreshness - 0.4);
}

export function brushGym(s: CampusState): Result {
  if (!s.gym.isUnlocked) return fail('the climbing gym is not leased');
  const before = s.gym.cleanliness;
  s.gym.cleanliness = clamp(before + BRUSH_GAIN);
  return ok(`Brushed pads and holds: cleanliness ${before.toFixed(0)} → ${s.gym.cleanliness.toFixed(0)}`);
}

export function hireRouteSetters(s: CampusState, now: number): Result {
  const g = s.gym;
  if (!g.isUnlocked) return fail('the climbing gym is not leased');
  if (s.cash < SETTER_COST) return fail(`route setters cost $${SETTER_COST} (you have $${s.cash.toFixed(2)})`);
  s.cash -= SETTER_COST;
  g.setFreshness = 100;
  for (const n of g.nodes) n.holdColorTheme = HOLD_THEMES[(HOLD_THEMES.indexOf(n.holdColorTheme as (typeof HOLD_THEMES)[number]) + 1) % HOLD_THEMES.length];
  g.boostUntil = now + SETTER_BOOST_MINUTES;
  return ok(`Route setters reset every wall (freshness 100, new hold colours); climber traffic boosted for ${SETTER_BOOST_MINUTES / 60}h`);
}

export function restockRentals(s: CampusState): Result {
  const r = s.gym.rentals;
  if (!s.gym.isUnlocked) return fail('the climbing gym is not leased');
  const missing = RENTAL_MAX.shoes - r.shoesAvailable + RENTAL_MAX.chalk - r.chalkBagsAvailable;
  if (missing === 0) return ok('Rental bin is already full');
  const cost = missing * RESTOCK_UNIT_COST;
  if (s.cash < cost) return fail(`restocking costs $${cost} (you have $${s.cash.toFixed(2)})`);
  s.cash -= cost;
  r.shoesAvailable = RENTAL_MAX.shoes;
  r.chalkBagsAvailable = RENTAL_MAX.chalk;
  return ok(`Restocked ${missing} items for $${cost}`);
}

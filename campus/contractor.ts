// Contractor leases: which wings you've taken on, what they cost, and what each one changes.
import type { CampusState, Goal, WingId } from './types.ts';

export type Result = { ok: true; msg: string } | { ok: false; msg: string };
export const ok = (msg: string): Result => ({ ok: true, msg });
export const fail = (msg: string): Result => ({ ok: false, msg });

export interface LeaseTerms { label: string; cash: number; reputation: number; requires?: WingId; perk: string }
export const LEASES: Record<WingId, LeaseTerms> = {
  boardgame_wing: { label: 'Boardgame Wing', cash: 400, reputation: 10, perk: 'table rentals + combo lift on orders' },
  study_wing: { label: 'Study Wing', cash: 700, reputation: 20, perk: 'booths with conveyor delivery (no counter queue)' },
  library_annex: { label: 'Library Annex', cash: 1200, reputation: 35, requires: 'study_wing', perk: 'long-stay patrons, on the conveyor line' },
  climbing_gym: { label: 'Climbing Gym', cash: 1800, reputation: 50, perk: 'day passes, gear rental, mezzanine café counter' },
};

/** What each wing's patron does and spends. Café-only patrons are the baseline. */
export const DRINK_PRICE = 5.5;
export const TABLE_RENTAL = 4;
export const COMBO_LIFT = 1.15; // boardgame patrons add a snack
export const LONG_STAY_SNACK = 3;
export const CLIMBER_SNACK = 3;
export const STAY_MINUTES: Record<Goal, number> = { cafe: 20, boardgame: 60, study: 90, library: 180, climb: 15 };
/** Minutes in the wing before ordering (browsing a shelf, settling into a booth); climbers instead climb. */
export const BROWSE_MINUTES: Record<Goal, number> = { cafe: 0, boardgame: 10, study: 5, library: 15, climb: 0 };
export const GOAL_WING: Record<Exclude<Goal, 'cafe'>, WingId> = { boardgame: 'boardgame_wing', study: 'study_wing', library: 'library_annex', climb: 'climbing_gym' };

export const leasedFn = (s: CampusState) => (w: WingId) => s.leases[w];
export const goalOpen = (s: CampusState, g: Goal) => g === 'cafe' || s.leases[GOAL_WING[g]];
/** Study and library patrons order from their booth and the conveyor brings it: no counter, no staff. */
export const onConveyor = (g: Goal) => g === 'study' || g === 'library';

export function orderPrice(g: Goal) {
  if (g === 'boardgame') return Math.round(DRINK_PRICE * COMBO_LIFT * 100) / 100 + TABLE_RENTAL;
  if (g === 'library') return DRINK_PRICE + LONG_STAY_SNACK;
  if (g === 'climb') return DRINK_PRICE + CLIMBER_SNACK;
  return DRINK_PRICE;
}

export function canLease(s: CampusState, wing: WingId): Result {
  const t = LEASES[wing];
  if (!t) return fail(`unknown wing "${wing}"`);
  if (s.leases[wing]) return fail(`${t.label} is already leased`);
  if (t.requires && !s.leases[t.requires]) return fail(`${t.label} needs the ${LEASES[t.requires].label} first`);
  if (s.reputation < t.reputation) return fail(`${t.label} needs reputation ${t.reputation} (you have ${s.reputation.toFixed(1)})`);
  if (s.cash < t.cash) return fail(`${t.label} costs $${t.cash} (you have $${s.cash.toFixed(2)})`);
  return ok(`${t.label} can be leased`);
}

export function lease(s: CampusState, wing: WingId): Result {
  const r = canLease(s, wing);
  if (!r.ok) return r;
  s.cash -= LEASES[wing].cash;
  s.leases[wing] = true;
  if (wing === 'climbing_gym') s.gym.isUnlocked = true;
  return ok(`Leased ${LEASES[wing].label}: ${LEASES[wing].perk}`);
}

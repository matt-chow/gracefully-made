// v3 room jobs: each unlocked room asks for one short chain of errands at a time (docs/v3/concepts/*: "Loop: …").
// A job lives on the State, so in co-op anyone in the room can do the next step; finishing it pays the room's fee.
import type { State } from './state.ts';
import { FIXTURES, THEMED, type Fixture, type Themed } from './world.ts';

export interface JobStep { at: RegExp; label: string }
export const JOBS: Record<Themed, { ask: string; done: string; pay: number; steps: JobStep[] }> = {
  library: { ask: 'A visitor wants a book', done: 'Book checked out', pay: 14, steps: [
    { at: /^circDesk/, label: 'Take the book request' }, { at: /^(stack|wallShelf)/, label: 'Find the book in the stacks' }, { at: /^circDesk/, label: 'Check the book out' }] },
  boardgame: { ask: 'A group is in for game night', done: 'Game on', pay: 18, steps: [
    { at: /^rentalCounter/, label: 'Greet the group' }, { at: /^gameWall/, label: 'Pick them a game off the wall' }, { at: /^(longTable|boothTableLong)/, label: 'Set the game up at a table' }] },
  lounge: { ask: 'A student wants a pod', done: 'Pod booked, snack delivered', pay: 16, steps: [
    { at: /^frontDesk/, label: 'Rent out a study pod' }, { at: /^kitchenette/, label: 'Make the pod’s snack' }, { at: /^belt/, label: 'Send the snack down the conveyor' }] },
  gym: { ask: 'A climber is at reception', done: 'Climber on the wall', pay: 20, steps: [
    { at: /^reception/, label: 'Check the climber in' }, { at: /^lockers/, label: 'Fetch rental shoes' }, { at: /^chalkStation/, label: 'Fill a chalk bag' }, { at: /^reception/, label: 'Hand over shoes and chalk' }] },
  florist: { ask: 'A bouquet order came in', done: 'Bouquet sold', pay: 22, steps: [
    { at: /^floristCounter/, label: 'Read the request card' }, { at: /^bucketTiers/, label: 'Pick the stems' }, { at: /^bouquetBench/, label: 'Wrap the bouquet' }, { at: /^floristCounter/, label: 'Sell the bouquet' }] },
};
/** Seconds between a job finishing and the next one asking. */
export const JOB_GAP = 40;

/** The step the room is waiting on, or null while it's quiet. */
export function jobStep(s: State, zone: Themed): JobStep | null {
  const j = s.jobs?.[zone];
  return j && j.step >= 0 ? JOBS[zone].steps[j.step] : null;
}
/** Where that step can be done: every fixture of the right kind. */
export const jobRects = (zone: Themed, st: JobStep): Fixture[] => FIXTURES[zone].filter((f) => st.at.test(f.k));

/** Unlocked rooms post a job once the last one is a while gone. */
export function stepJobs(s: State, unlocked: (z: Themed) => boolean, toasts: string[]) {
  if (s.vs) return;
  const jobs = (s.jobs ??= {});
  for (const z of Object.keys(THEMED) as Themed[]) {
    if (!unlocked(z)) continue;
    const j = (jobs[z] ??= { step: -1, due: s.time + JOB_GAP / 2 });
    if (j.step < 0 && s.time >= j.due) { j.step = 0; toasts.push(`${THEMED[z].name}: ${JOBS[z].ask}`); }
  }
}

/** Do the current step. Returns the toast, if any. */
export function advanceJob(s: State, zone: Themed): string | void {
  const j = s.jobs?.[zone], job = JOBS[zone];
  if (!j || j.step < 0) return;
  if (++j.step < job.steps.length) return;
  j.step = -1;
  j.due = s.time + JOB_GAP;
  s.money += job.pay;
  s.revenue += job.pay;
  return `✓ ${job.done} (+$${job.pay})`;
}

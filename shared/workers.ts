// Hired help. Each worker walks a todo list of jobs; when it's empty they look for something to do.
// They never compete with players for station timers: a barista's drink is "made" by visiting the stations.
import { ADDONS, addonAt, DRINKS, FURNITURE, furnRect, QUEUE, serve, STATIONS, takeOrder } from './cafe.ts';
import type { Guest, Job, State, Supply, Worker } from './state.ts';
import { STAIRS } from './world.ts';

const SPEED = 1.6;
const at = (kind: string) => { const r = STATIONS.find((s) => s.kind === kind)!.r; return { x: r.x + r.w / 2, y: 2.35 }; };
const BEHIND_REGISTER = { x: 2.6, y: 3.4 };
const BEHIND_PICKUP = { x: 6.7, y: 3.4 };
/** Each hire gets their own spot to hang about in, so a crew doesn't stand in one heap. */
const HOMES = {
  barista: [{ x: 8.3, y: 2.6 }, { x: 10.6, y: 2.6 }, { x: 6.2, y: 2.6 }, { x: 3.6, y: 2.6 }, { x: 13, y: 2.8 }],
  cleaner: [{ x: 14.5, y: 6 }, { x: 19, y: 7 }],
};
const crewIndex = (s: State, w: Worker) => s.workers.filter((o) => o.kind === w.kind).indexOf(w);
const home = (s: State, w: Worker) => { const h = HOMES[w.kind]; return h[Math.max(0, crewIndex(s, w)) % h.length]; };

/** With two or more cleaners they split up: even hires do the dishes, odd hires mop and wipe tables. */
export function cleanerRole(s: State, w: Worker): 'dishes' | 'floors' | 'both' {
  if (s.workers.filter((o) => o.kind === 'cleaner').length < 2) return 'both';
  return crewIndex(s, w) % 2 ? 'floors' : 'dishes';
}

/** Straight lines, except staff go round the end of the counter instead of through it. */
function route(from: { x: number; y: number }, to: { x: number; y: number }) {
  const side = (p: { y: number }) => p.y < 4.5;
  return side(from) === side(to) ? [to] : [{ x: 12.2, y: side(from) ? 3.4 : 5.6 }, { x: 12.2, y: side(to) ? 3.4 : 5.6 }, to];
}

const claimed = (s: State) => new Set(s.workers.flatMap((w) => w.todo.flatMap((j) => ('id' in j ? [j.id] : []))));

export function stepWorkers(s: State, dt: number) {
  for (const w of s.workers) {
    const to = w.path[0];
    if (to) {
      const dx = to.x - w.x, dy = to.y - w.y, d = Math.hypot(dx, dy), m = SPEED * dt;
      if (d <= m) { w.x = to.x; w.y = to.y; w.path.shift(); } else { w.x += (dx / d) * m; w.y += (dy / d) * m; }
      continue;
    }
    const job = w.todo[0];
    if (!job) { plan(s, w); continue; }
    if (Math.hypot(job.x - w.x, job.y - w.y) > 0.05) { w.path = route(w, job); continue; }
    if ((w.t += dt) < job.secs) continue;
    w.t = 0;
    w.todo.shift();
    finish(s, w, job);
  }
}

/** The foot of the café's stairs. Staff on a break walk here and go up to the staff room. */
const UPSTAIRS = { x: STAIRS[0].x, y: 2.4 };
/** On a break and gone up the stairs: drawn in the staff room instead of the café. */
export const offDuty = (s: State, w: Worker) => s.resting.includes(w.kind) && !w.path.length && Math.hypot(UPSTAIRS.x - w.x, UPSTAIRS.y - w.y) < 0.1;

function plan(s: State, w: Worker) {
  const spot = s.resting.includes(w.kind) ? UPSTAIRS : home(s, w); // a job already started is finished first
  const idle = (): Job[] => (Math.hypot(spot.x - w.x, spot.y - w.y) > 0.1 ? [{ k: 'idle', ...spot, secs: 0 }] : []);
  if (s.resting.includes(w.kind)) return void (w.todo = idle());
  if (w.kind === 'barista') {
    const front = s.guests.find((g) => g.st === 'queue' && !g.path.length && Math.hypot(g.x - QUEUE(0).x, g.y - QUEUE(0).y) < 0.15);
    const busy = s.workers.some((o) => o !== w && o.todo.some((j) => j.k === 'order'));
    if (front && !busy) return void (w.todo = [{ k: 'order', ...BEHIND_REGISTER, secs: 2 }]);
    const g = unclaimedOrder(s);
    w.todo = g ? recipe(s, g.drink!) ?? idle() : idle();
  } else {
    const c = claimed(s), role = cleanerRole(s, w);
    const mug = role !== 'floors' && s.mugs.find((m) => !c.has(m.id));
    const stain = role !== 'dishes' && s.stains.find((x) => !c.has(x.id));
    const sinkBusy = s.st.sink.t > 0 || s.workers.some((o) => o !== w && o.todo.some((j) => j.k === 'wash'));
    const table = role === 'floors' && freeTable(s, w);
    if (mug) w.todo = [{ k: 'mug', x: mug.x, y: mug.y + 0.6, secs: 1.5, id: mug.id }, { k: 'sink', ...at('sink'), secs: 1 }];
    else if (stain) w.todo = [{ k: 'stain', x: stain.x, y: stain.y + 0.3, secs: 2.5, id: stain.id }];
    else if (role !== 'floors' && s.st.sink.n > 0 && !sinkBusy) w.todo = [{ k: 'wash', ...at('sink'), secs: 1 }];
    else if (table) w.todo = [{ k: 'wipe', ...table, secs: 2 }, { k: 'idle', ...spot, secs: 8 }];
    else w.todo = idle();
  }
}

/** A table nobody is sitting at, taking turns round the room (just for show: tables don't get dirty). */
function freeTable(s: State, w: Worker) {
  const used = new Set(s.guests.flatMap((g) => (g.seat ? [g.seat.split(':')[0]] : [])));
  const tables = s.furniture.filter((f) => f.zone === 'cafe' && FURNITURE[f.kind].seats && !used.has(String(f.id)));
  const f = tables[Math.floor(s.time / 10 + w.id) % tables.length];
  const r = f && furnRect(f);
  return r && { x: r.x + r.w / 2, y: r.y + r.h + 0.4 };
}

/** Waiting orders minus the drinks staff are already making for them. */
function unclaimedOrder(s: State): Guest | undefined {
  const making = s.workers.flatMap((w) => w.todo.flatMap((j) => (j.k === 'serve' ? [j.drink] : [])));
  return s.guests.filter((g) => g.st === 'wait').sort((a, b) => a.id - b.id).find((g) => {
    const i = making.indexOf(g.drink!);
    if (i < 0) return true;
    making.splice(i, 1);
    return false;
  });
}

/** Spends the ingredients up front and returns the station walk, or null if anything is missing. */
function recipe(s: State, drink: string): Job[] | null {
  const parts = DRINKS[drink].parts;
  const need: Partial<Record<Supply, number>> = { cups: 1 };
  for (const p of parts) {
    const use = ({ espresso: 'beans', milk: 'milk', tea: 'tea' } as Record<string, Supply>)[p] ?? ADDONS[p]?.use;
    if (use) need[use] = (need[use] ?? 0) + 1;
  }
  if (Object.entries(need).some(([k, n]) => s.inv[k as Supply] < n!)) return null;
  for (const [k, n] of Object.entries(need)) s.inv[k as Supply] -= n!;
  const jobs: Job[] = [{ k: 'carry', ...at('cups'), secs: 1 }];
  if (parts.includes('tea')) jobs.push({ k: 'carry', ...at('kettle'), secs: 4, part: 'tea' });
  if (parts.includes('espresso')) jobs.push({ k: 'carry', ...at('grinder'), secs: 3 }, { k: 'carry', ...at('espresso'), secs: 5, part: 'espresso' });
  if (parts.includes('milk')) jobs.push({ k: 'carry', ...at('steamer'), secs: 3, part: 'milk' });
  if (parts.includes('foam')) jobs.push({ k: 'carry', ...at('steamer'), secs: 2.5, part: 'foam' });
  const extras = parts.filter((p) => !['espresso', 'milk', 'foam', 'tea'].includes(p));
  for (const where of ['kettle', 'fridge', 'syrup'] as const) {
    const here = extras.filter((p) => addonAt(p) === where);
    if (here.length) jobs.push({ k: 'carry', ...at(where), secs: 2 + here.length, part: here.join(',') });
  }
  jobs.push({ k: 'serve', ...BEHIND_PICKUP, secs: 0.5, drink });
  return jobs;
}

function finish(s: State, w: Worker, j: Job) {
  if (j.k === 'order') {
    const front = s.guests.find((g) => g.st === 'queue' && !g.path.length && Math.hypot(g.x - QUEUE(0).x, g.y - QUEUE(0).y) < 0.15);
    if (front) takeOrder(s, front);
  } else if (j.k === 'carry') {
    if (!w.held) w.held = { k: 'cup', parts: [] };
    if (j.part && w.held.k === 'cup') w.held.parts.push(...j.part.split(','));
  } else if (j.k === 'serve') {
    w.held = null;
    const g = s.guests.filter((g) => g.st === 'wait' && g.drink === j.drink).sort((a, b) => a.id - b.id)[0];
    if (g) serve(s, g); // shortcut: if a player beat them to it the drink is simply poured away
  } else if (j.k === 'mug') {
    const n = s.mugs.length;
    s.mugs = s.mugs.filter((m) => m.id !== j.id);
    if (s.mugs.length < n) w.held = { k: 'mugs', n: 1 };
  } else if (j.k === 'sink') {
    if (w.held?.k === 'mugs') s.st.sink.n += w.held.n;
    w.held = null;
  } else if (j.k === 'stain') s.stains = s.stains.filter((x) => x.id !== j.id);
  else if (j.k === 'wash' && s.st.sink.t <= 0 && s.st.sink.n > 0) s.st.sink.t = s.st.sink.dur = 1 + s.st.sink.n * 0.8;
}


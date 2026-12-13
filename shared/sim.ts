// Authoritative simulation. Pure functions over State so the DO stays thin and tests can run in Node.
import { ADDONS, addonAt, addonsFor, attraction, unlocked, brew, DISH_RETURN_SPOT, DOOR, DRINKS, OUTSIDE, FURNITURE, furnRect, PICKUP_SPOT, QUEUE, route, seats, seatTaken, solids, STATIONS, surface, target, zoneSeats } from './cafe.ts';
import { canPlace, deliveries, order, STAFF, SUPPLIES, UPGRADES } from './shop.ts';
import { cleanLook, cleanName, FACADE, FLOORS, isNum, newState, type ClientMsg, type Guest, type State, type StationKind, type Supply, type Worker } from './state.ts';
import { stepWorkers } from './workers.ts';
import { stepJobs } from './rooms.ts';
import { CAFE_OUT, STRAY_SPOTS } from './townMap.ts';
import { blocked, distToRect, inRect, ZONES } from './world.ts';

/** How many baristas a café room seats: the host picks when opening it; rooms from before the choice keep 2.
 *  shortcut: capped at 5 until seating and guest pacing are tuned for bigger crews; raise CAP_MAX then. */
export const CAP_MIN = 2, CAP_MAX = 5, CAP_DEFAULT = 2;
/** Seconds a guest waits in line to order, then at the pickup for their drink, before giving up. */
export const QUEUE_PATIENCE = 120, WAIT_PATIENCE = 200;
export const capOf = (s: Pick<State, 'cap'>) => Math.min(CAP_MAX, Math.max(CAP_MIN, Math.round(Number.isFinite(s.cap) ? s.cap! : CAP_DEFAULT)));
import { SLOTS } from './cafe.ts';
export { SLOTS };
const GUEST_SPEED = 1.8;

/** Side effects the room should broadcast after a tick or action. */
export interface Fx { toasts: string[] }

export function join(s: State, id: string, name: unknown, look: unknown) {
  const p = s.players[id];
  const spawn = { x: CAFE_OUT.x - 0.6 + Math.random() * 1.2, y: CAFE_OUT.y + 0.6, zone: 'street' as const };
  if (p) Object.assign(p, { name: cleanName(name), look: cleanLook(look), online: true, seat: null });
  else s.players[id] = { name: cleanName(name), look: cleanLook(look), ...spawn, dir: 0, online: true, held: null };
  // Saves from older street layouts (the campus); anyone now inside a wall or off the map comes back out by the café door.
  s.strays = s.strays.filter((m) => m.i < STRAY_SPOTS.length); // mugs left at spots of an older street layout
  // and anyone a room's v3 relayout left inside a fixture or past its new walls
  if (p && blocked(ZONES[p.zone], ZONES[p.zone].solids, p.x, p.y)) Object.assign(p, spawn);
}

/** Wipes the café back to a fresh starter shop; everyone who was here rejoins out on the street. */
export function reset(old: State): State {
  const s = newState();
  s.test = old.test;
  s.cap = old.cap;
  s.title = old.title;
  for (const [id, p] of Object.entries(old.players)) {
    join(s, id, p.name, p.look);
    s.players[id].online = p.online;
  }
  return s;
}

export function step(s: State, dt: number, fx: Fx) {
  s.time += dt;
  if (s.test) {
    s.money = 999_999;
    for (const k of Object.keys(s.inv) as Supply[]) s.inv[k] = Math.max(s.inv[k], 99);
  }
  stepStations(s, dt);

  for (const [k, d] of Object.entries(DRINKS))
    if (s.revenue >= d.unlock && !s.drinks.includes(k)) {
      s.drinks.push(k);
      fx.toasts.push(`New recipe unlocked: ${d.name}!`);
    }

  guests(s, dt);
  stepWorkers(s, dt);
  deliveries(s, dt, fx.toasts);
  stepJobs(s, (z) => unlocked(s, z), fx.toasts);

  if ((s.spawnT -= dt) <= 0) {
    s.spawnT = Math.max(6, 45 / (1 + attraction(s) / 15));
    if (s.guests.length < seats(s).length + 3 && s.guests.filter((g) => g.st === 'queue').length < 6)
      s.guests.push({ id: s.nextId++, seed: Math.floor(Math.random() * 1e6), x: OUTSIDE.x, y: OUTSIDE.y, path: [DOOR], st: 'queue', drink: null, seat: null, t: 0 });
  }
}

/** Machine timers: grinding, shots, steaming, brewing and washing each finish on their own. */
export function stepStations(s: State, dt: number) {
  for (const k of Object.keys(s.st) as StationKind[]) {
    const st = s.st[k];
    if (st.t <= 0 || (st.t -= dt) > 0) continue;
    st.t = 0;
    if (k === 'grinder') st.ready = true;
    if (k === 'espresso') { if (st.cup) { st.cup.push('espresso'); st.n = 0; } else st.n = 2; } // a shot, or tamping done
    if (k === 'steamer') st.cup?.push(st.cup.includes('milk') ? 'foam' : 'milk');
    if (k === 'sink') { s.inv.cups += st.n; st.n = 0; }
    if (k === 'kettle') st.cup?.push('tea');
  }
}

function guests(s: State, dt: number) {
  const queue = s.guests.filter((g) => g.st === 'queue').sort((a, b) => a.id - b.id);
  const waiting = s.guests.filter((g) => g.st === 'wait').sort((a, b) => a.id - b.id);
  for (const g of s.guests) {
    const to = g.path[0];
    if (to) {
      const dx = to.x - g.x, dy = to.y - g.y, d = Math.hypot(dx, dy), m = GUEST_SPEED * dt;
      if (d <= m) { g.x = to.x; g.y = to.y; g.path.shift(); } else { g.x += (dx / d) * m; g.y += (dy / d) * m; }
    }
    // Patience is generous and leaving costs nothing but the sale — idling is never punished.
    if (g.st === 'queue' || g.st === 'wait') {
      const spot = g.st === 'queue' ? QUEUE(queue.indexOf(g)) : PICKUP_SPOT(waiting.indexOf(g));
      const goal = g.path.at(-1) ?? g;
      if (Math.hypot(goal.x - spot.x, goal.y - spot.y) > 0.01) g.path = g.y > DOOR.y ? [DOOR, spot] : [spot]; // still outside: in through the door first
      if ((g.t += dt) > (g.st === 'queue' ? QUEUE_PATIENCE : WAIT_PATIENCE)) leave(s, g, false);
    } else if (g.st === 'drink' && !g.path.length && (g.t -= dt) <= 0) leave(s, g, true);
  }
  for (const g of s.guests) if (g.st === 'leave' && !g.path.length && g.togo && Math.random() < 0.35) stray(s);
  s.guests = s.guests.filter((g) => !(g.st === 'leave' && !g.path.length));
}

function leave(s: State, g: Guest, drank: boolean) {
  const seat = seats(s).find((x) => x.key === g.seat);
  g.st = 'leave';
  g.seat = null;
  const dishes = drank && s.upgrades.includes('dishReturn');
  g.path = [...(seat?.via ? [seat.via] : []), ...route(seat?.via ?? g, ...(dishes ? [DISH_RETURN_SPOT] : []), DOOR), OUTSIDE];
  if (drank) {
    if (dishes) s.st.sink.n++;
    else if (seat) s.mugs.push({ id: s.nextId++, ...seat.mug });
    if (Math.random() < 0.3 && s.stains.length < 10) stain(s);
  }
}

function stain(s: State) {
  const blocked = solids(s, 'cafe');
  for (let i = 0; i < 20; i++) {
    const x = 2 + Math.random() * 20, y = 6 + Math.random() * 8;
    if (!blocked.some((r) => inRect(r, x, y, 0.4))) return void s.stains.push({ id: s.nextId++, x, y });
  }
}

export function act(s: State, id: string, m: ClientMsg, fx: Fx) {
  const p = s.players[id];
  if (!p) return;
  if (m.t === 'pos') {
    if (!isNum(m.x) || !isNum(m.y) || !(m.zone in ZONES) || ![0, 1, 2, 3].includes(m.dir)) return;
    const z = ZONES[m.zone];
    p.x = Math.min(Math.max(m.x, 0), z.w);
    p.y = Math.min(Math.max(m.y, 0), z.h);
    p.zone = m.zone;
    p.dir = m.dir;
    if (m.moving) p.seat = null;
  } else if (m.t === 'sit') {
    if (m.key === null) return void (p.seat = null);
    const st = typeof m.key === 'string' ? zoneSeats(s, p.zone).find((x) => x.key === m.key) : undefined;
    if (!st || Math.hypot(st.x - p.x, st.y - p.y) > 1.6 || seatTaken(s, st.key, id)) return;
    Object.assign(p, { seat: st.key, x: st.x, y: st.y, dir: st.dir ?? p.dir });
  } else if (m.t === 'use') {
    const t = target(s, id);
    const msg = t && !t.label.startsWith('…') ? t.run() : null;
    if (msg) fx.toasts.push(msg);
  } else if (m.t === 'slot') {
    if (!Number.isInteger(m.i) || m.i < 0 || m.i >= SLOTS) return;
    const bag = (p.bag ??= Array(SLOTS).fill(null));
    bag[p.slot ?? 0] = p.held;
    p.held = bag[m.i];
    bag[m.i] = null;
    p.slot = m.i;
  } else if (m.t === 'addon') {
    const where = typeof m.k === 'string' ? addonAt(m.k) : undefined, bar = where && STATIONS.find((x) => x.kind === where)!.r;
    if (!bar || p.held?.k !== 'cup' || p.zone !== 'cafe' || distToRect(bar, p.x, p.y) > 0.85) return;
    if (m.k === 'tea') return brew(s, p);
    const cost = ADDONS[m.k].use;
    if (!addonsFor(s).includes(m.k) || p.held.parts.includes(m.k) || (cost && s.inv[cost] <= 0)) return;
    if (cost) s.inv[cost]--;
    p.held.parts.push(m.k);
  } else {
    const msg = shop(s, m);
    if (msg) fx.toasts.push(msg);
  }
}

/** Tablet purchases. Returns a toast for anything that happened (or didn't). */
function shop(s: State, m: ClientMsg): string | undefined {
  const broke = (price: number) => (s.money < price ? `Need $${price} for that` : null);
  if (m.t === 'order') {
    const sup = SUPPLIES[m.item as Supply];
    if (!sup) return;
    return order(s, m.item as Supply) ? `Ordered ${sup.name} — arriving in a moment` : broke(sup.price)!;
  }
  if (m.t === 'facade') {
    const opts = Object.hasOwn(FACADE, m.k) ? FACADE[m.k] : null;
    if (!opts || !Number.isInteger(m.v) || m.v < 0 || m.v >= opts.length) return;
    s.facade = { ...s.facade, [m.k]: m.v };
    return `Storefront: ${opts[m.v]}`;
  }
  if (m.t === 'floor') {
    if (m.zone === 'street' || !Object.hasOwn(ZONES, m.zone) || !Number.isInteger(m.v) || m.v < 0 || m.v >= FLOORS.length) return;
    s.floors = { ...s.floors, [m.zone]: m.v };
    return `Floor: ${FLOORS[m.v]}`;
  }
  if (m.t === 'auto') {
    s.autoRestock = m.on === true;
    return `Auto-restock ${s.autoRestock ? 'on' : 'off'}`;
  }
  if (m.t === 'place') {
    const d = FURNITURE[m.kind];
    if (!d || !isNum(m.x) || !isNum(m.y) || !(m.zone in ZONES)) return;
    const fromStore = m.stored === true;
    if (fromStore && !s.stored.includes(m.kind)) return;
    if (!fromStore && broke(d.price)) return broke(d.price)!;
    const rot = !d.anchor && Number.isInteger(m.rot) && m.rot! >= 0 && m.rot! < 4 ? m.rot! : 0;
    if (!canPlace(s, m.kind, m.x, m.y, m.zone, rot)) return "That spot's taken";
    if (fromStore) s.stored.splice(s.stored.indexOf(m.kind), 1);
    else s.money -= d.price;
    s.furniture.push({ id: s.nextId++, kind: m.kind, x: m.x, y: m.y, zone: m.zone, ...(rot ? { rot } : {}) });
    return `Placed ${d.name} (+${d.attr} attraction)`;
  }
  if (m.t === 'sell' || m.t === 'store') {
    const f = s.furniture.find((f) => f.id === m.id);
    if (!f) return;
    if (s.guests.some((g) => g.seat?.startsWith(`${f.id}:`))) return 'Someone is using that';
    // Whatever stood on a table goes into storage with it rather than floating in the air.
    const top = surface(f.kind) ? s.furniture.filter((x) => x.zone === f.zone && FURNITURE[x.kind].anchor === 'table' && inRect(furnRect(f), x.x + 0.01, x.y + 0.01)) : [];
    s.stored.push(...top.map((x) => x.kind));
    s.furniture = s.furniture.filter((x) => x !== f && !top.includes(x));
    if (m.t === 'store') {
      s.stored.push(f.kind);
      return `${FURNITURE[f.kind].name} put in storage`;
    }
    s.money += Math.floor(FURNITURE[f.kind].price / 2);
    return `Sold ${FURNITURE[f.kind].name}`;
  }
  if (m.t === 'hire') {
    const st = STAFF[m.kind];
    if (!st) return;
    if (s.workers.filter((w) => w.kind === m.kind).length >= st.max) return `You already have ${st.max} ${st.name.toLowerCase()}s`;
    if (broke(st.price)) return broke(st.price)!;
    s.money -= st.price;
    s.workers.push({ id: s.nextId++, kind: m.kind as 'barista' | 'cleaner', seed: Math.floor(Math.random() * 1e6), x: OUTSIDE.x, y: OUTSIDE.y, path: [DOOR], todo: [], t: 0, held: null });
    return `A new ${st.name.toLowerCase()} joined the team!`;
  }
  if (m.t === 'rest') {
    const st = STAFF[m.kind];
    if (!st) return;
    const k = m.kind as Worker['kind'];
    s.resting = s.resting.filter((x) => x !== k).concat(m.on === true ? [k] : []);
    return `${st.name}s ${m.on === true ? 'are on a break: the work is yours' : 'are back at work'}`;
  }
  if (m.t === 'upgrade') {
    const u = UPGRADES[m.k];
    if (!u || s.upgrades.includes(m.k)) return;
    if (broke(u.price)) return broke(u.price)!;
    s.money -= u.price;
    s.upgrades.push(m.k);
    return `Installed ${u.name}!`;
  }
}

/** A to-go customer abandons their mug on a free bench, patio table or planter ledge. */
function stray(s: State) {
  const free = [...STRAY_SPOTS.keys()].filter((i) => !s.strays.some((m) => m.i === i));
  if (s.strays.length < 6 && free.length) s.strays.push({ id: s.nextId++, i: free[Math.floor(Math.random() * free.length)] });
}

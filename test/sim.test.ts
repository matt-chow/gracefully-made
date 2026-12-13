import assert from 'node:assert/strict';
import { COUNTER, drinkFor, furnRect, solids, PICKUP, PICKUP_SPOT, QUEUE, REGISTER, seats, seatSpots, seatTaken, STATIONS, target, targets, togo } from '../shared/cafe.ts';
import { act, join, reset, step, type Fx } from '../shared/sim.ts';
import { canPlace, tidyFurniture } from '../shared/shop.ts';
import { ADDONS, attraction, BACK_SPOTS, BOOK_LABEL, DOOR, DRINKS, hotkey, route } from '../shared/cafe.ts';
import { blocked, inRect, R, SIDE_DOOR, THEMED, walkPath, ZONES } from '../shared/world.ts';
import { offDuty } from '../shared/workers.ts';
import { steps } from '../src/book.ts';
import { cleanLook, cleanName, loadState, newState, type State } from '../shared/state.ts';
import { doorOut, DOORS, isoFacing, STRAY_SPOTS } from '../shared/townMap.ts';
// street facing: dominant axis wins; a straight screen move keeps a matching diagonal, else faces the camera
assert.deepEqual([isoFacing(1, 0.1), isoFacing(-1, 0), isoFacing(0, 1), isoFacing(0.1, -1)], [2, 1, 0, 3]);
assert.deepEqual([isoFacing(1, -1, 3), isoFacing(1, -1, 0), isoFacing(-1, 1, 1), isoFacing(-1, 1), isoFacing(-1, -1)], [3, 2, 1, 0, 3]);

const fx = (): Fx => ({ toasts: [] });
const run = (s: State, secs: number) => { for (let t = 0; t < secs; t += 0.2) step(s, 0.2, fx()); };

// join + rejoin keeps position; bad input is sanitised
const s = newState();
join(s, 'abc123', '<b>Mo</b>', { skin: 'red', style: 99 });
assert.equal(s.players.abc123.name, 'bMob');
assert.equal(s.players.abc123.look.skin, cleanLook({}).skin);
act(s, 'abc123', { t: 'pos', x: 10, y: 5, zone: 'cafe', dir: 3, moving: true }, fx());
act(s, 'abc123', { t: 'pos', x: NaN, y: 5, zone: 'cafe', dir: 3, moving: true }, fx());
act(s, 'abc123', { t: 'pos', x: 1, y: 1, zone: 'moon' as any, dir: 0, moving: false }, fx());
s.players.abc123.online = false;
join(s, 'abc123', 'Mo', {});
assert.deepEqual([s.players.abc123.x, s.players.abc123.zone, s.players.abc123.online], [10, 'cafe', true]);
assert.equal(cleanName(42), 'Barista');

// persistence round-trip
const back = loadState(JSON.parse(JSON.stringify(s)));
assert.deepEqual(back, s);

// ── full latte, start to finish ──
const c = newState();
join(c, 'p1', 'Ana', {});
const p = c.players.p1;
p.zone = 'cafe';
const at = (kind: string) => { const r = STATIONS.find((x) => x.kind === kind)!.r; p.x = r.x + r.w / 2; p.y = 2.4; };
const use = (expect?: string) => { const t = target(c, 'p1'); if (expect) assert.equal(t?.label, expect); act(c, 'p1', { t: 'use' }, fx()); };

c.spawnT = 0;
run(c, 8); // a guest walks in and queues
assert.equal(c.guests.length, 1);
run(c, 8);
const g = c.guests[0];
g.seed = [...Array(999).keys()].find((n) => !togo(n))!; // one who stays
assert.ok(Math.hypot(g.x - QUEUE(0).x, g.y - QUEUE(0).y) < 0.15, 'guest reached the register');
p.x = REGISTER.x + 0.6; p.y = 3.5;
p.held = { k: 'cup', parts: ['espresso'] }; // full hands don't stop you taking an order
use('Take order');
assert.deepEqual(p.held, { k: 'cup', parts: ['espresso'] }, 'still holding the cup');
p.held = null;
g.drink = 'latte';
run(c, 3);
assert.ok(Math.hypot(g.x - PICKUP_SPOT(0).x, g.y - PICKUP_SPOT(0).y) < 0.15, 'guest waits at the pickup counter');

at('grinder'); use('Grind beans');
assert.equal(target(c, 'p1')?.label, '…Grinding');
run(c, 3.2); use('Take ground coffee');
at('espresso'); use('Load portafilter'); use('Tamp the grounds');
assert.equal(target(c, 'p1')?.label, '…Tamping'); run(c, 1.6);
at('cups'); use('Grab a cup');
at('espresso'); use('Pull shot into cup'); run(c, 4.2); use('Take cup');
at('steamer'); use('Steam milk into cup'); run(c, 3.2); use('Take cup');
assert.deepEqual(p.held, { k: 'cup', parts: ['espresso', 'milk'] });
assert.equal(c.inv.beans, 19); assert.equal(c.inv.milk, 14); assert.equal(c.inv.cups, 19);
// park it on the counter, juggle an empty cup, then pick the latte back up
p.x = 4; p.y = 5.3;
use('Set down cup');
assert.equal(c.counter.length, 1); assert.equal(p.held, null);
at('cups'); use('Grab a cup'); p.x = 5; p.y = 5.3;
use('Set down cup');
assert.equal(target(c, 'p1')?.label, 'Pick up empty cup');
p.x = 4; use('Pick up latte');
assert.deepEqual(p.held, { k: 'cup', parts: ['espresso', 'milk'] });
assert.equal(target(c, 'p1')?.label, 'Set down cup', 'the freed spot takes a cup again');
p.x = PICKUP.x + PICKUP.w / 2; p.y = 5.3;
const before = c.money;
use('Hand over Latte');
assert.ok(c.money >= before + 5 && p.held === null);
assert.equal(g.st, 'drink');
assert.ok(g.seat, 'served guests go find a seat');
run(c, 14); // round the planter and booths to the seat
c.counter = []; c.inv.cups++; // put the spare empty cup back

// the back counter is solid end to end, with spots to park cups past the syrup rack
assert.ok(blocked(ZONES.cafe, solids(c, 'cafe'), 10.5, 1.5) && blocked(ZONES.cafe, solids(c, 'cafe'), 12.9, 1.4) === false, 'gaps between machines are counter, not floor');
p.held = { k: 'cup', parts: ['espresso'] }; p.x = 10.9; p.y = 2.3;
use('Set down cup');
assert.deepEqual([c.counter[0].y, p.held], [1, null]);
use('Pick up espresso');
assert.equal(c.counter.length, 0);
p.held = null;
const bin = STATIONS.find((x) => x.kind === 'trash')!.r;
assert.ok(bin.y > 4.9, 'one bin is out front, by the door');
const bins = STATIONS.filter((x) => x.kind === 'trash');
assert.ok(bins.length === 2 && bins[1].r.y < COUNTER.y, 'and a second one behind the counter for the baristas');
p.held = { k: 'grounds' }; p.x = 11.2; p.y = 2.4;
use('Toss ground coffee');
assert.equal(p.held, null);
assert.ok(!blocked(ZONES.cafe, solids(c, 'cafe'), 12, 2.5), 'the barista lane past the bin stays open');
// the drink run reads left to right in the order you make things, with no machine overlapping the next
const run_ = ['cups', 'grinder', 'espresso', 'steamer', 'kettle', 'fridge', 'syrup'].map((k) => STATIONS.find((x) => x.kind === k)!.r);
assert.ok(run_.every((r, i) => !i || r.x >= run_[i - 1].x + run_[i - 1].w), 'cups → grinder → espresso → steamer → kettle → fridge → syrup');
assert.ok(BACK_SPOTS.every((x) => x - 0.2 >= run_[6].x + run_[6].w), 'cup spots sit past the syrup rack');
// Shift+N is per station, by position on it
const near = (k: string) => { const r = STATIONS.find((x) => x.kind === k)!.r; return { x: r.x + r.w / 2, y: 2.3 }; };
assert.deepEqual([1, 2, 3].map((n) => hotkey(near('kettle'), n)), ['water', 'tea', 'chai']);
assert.deepEqual([1, 2, 3].map((n) => hotkey(near('fridge'), n)), ['ice', 'coldbrew', 'matcha']);
assert.deepEqual([1, 2, 3].map((n) => hotkey(near('syrup'), n)), ['choc', 'vanilla', 'caramel']);
assert.equal(hotkey(near('grinder'), 1), undefined);
assert.equal(ADDONS.coldbrew.name, 'Cold brew concentrate');

// addon validation: wrong station / locked addon is ignored
p.held = { k: 'cup', parts: ['espresso'] };
act(c, 'p1', { t: 'addon', k: 'water' }, fx()); // not at the kettle
at('kettle');
act(c, 'p1', { t: 'addon', k: 'water' }, fx()); // americano still locked
assert.deepEqual(p.held.parts, ['espresso']);
c.revenue = 40; run(c, 0.2);
assert.ok(c.drinks.includes('americano'));
act(c, 'p1', { t: 'addon', k: 'water' }, fx());
assert.deepEqual(p.held.parts, ['espresso', 'water']);
p.held = null;

// guest finishes, leaves a mug; it can be bussed and washed back into a cup
g.t = 0; run(c, 0.4);
assert.equal(c.mugs.length, 1);
p.x = c.mugs[0].x; p.y = c.mugs[0].y + 0.8;
use('Pick up mug');
at('sink'); use('Drop mugs in sink'); use('Wash 1 mug'); run(c, 2);
assert.equal(c.inv.cups, 20);

// ── phase 4: deliveries, furniture, staff ──
const d = newState();
join(d, 'p1', 'Ana', {});
d.money = 1000;
act(d, 'p1', { t: 'order', item: 'milk' }, fx());
act(d, 'p1', { t: 'order', item: 'gold' }, fx()); // ignored
assert.equal(d.deliveries.length, 1);
run(d, 26);
assert.equal(d.boxes.length, 1);
Object.assign(d.players.p1, { zone: 'cafe', x: d.boxes[0].x, y: d.boxes[0].y + 0.6 });
assert.equal(target(d, 'p1')?.label, 'Unpack 10 milk');
act(d, 'p1', { t: 'use' }, fx());
assert.equal(d.inv.milk, 25);
d.inv.beans = 1;
act(d, 'p1', { t: 'auto', on: true }, fx());
run(d, 26);
assert.equal(d.inv.beans, 11, 'auto-restock goes straight to the shelf');

assert.ok(!canPlace(d, 'table', 6.3, 7.3), 'occupied');
assert.ok(!canPlace(d, 'plant', 2.3, 7), 'queue lane stays clear');
assert.ok(!canPlace(d, 'plant', 5, 2), 'not behind the counter');
assert.ok(canPlace(d, 'plant', 13, 8.8));
assert.ok(canPlace(d, 'rug', 4, 7.6), 'rugs go under tables');
const money = d.money;
act(d, 'p1', { t: 'place', kind: 'plant', x: 13, y: 8.8, zone: 'cafe' }, fx());
assert.equal(d.money, money - 15);
act(d, 'p1', { t: 'place', kind: 'plant', x: 13, y: 8.8, zone: 'cafe' }, fx());
assert.equal(d.money, money - 15, 'second plant on same spot refused');

act(d, 'p1', { t: 'hire', kind: 'barista' }, fx());
act(d, 'p1', { t: 'hire', kind: 'cleaner' }, fx());
assert.equal(d.workers.length, 2);
d.players.p1.zone = 'street';
d.mugs.push({ id: 999, x: 5, y: 8.35 });
d.spawnT = 0;
const rev = d.revenue;
run(d, 90);
assert.ok(d.revenue > rev, 'barista served someone on their own');
assert.ok(!d.mugs.some((x) => x.id === 999), 'cleaner bussed the mug');
// staff on a break leave the work to players: no drinks made, no mugs bussed
act(d, 'p1', { t: 'rest', kind: 'barista', on: true }, fx());
act(d, 'p1', { t: 'rest', kind: 'cleaner', on: true }, fx());
act(d, 'p1', { t: 'rest', kind: 'manager', on: true }, fx());
assert.deepEqual(d.resting, ['barista', 'cleaner']);
run(d, 20); // let any job already under way finish
d.mugs.push({ id: 998, x: 5, y: 8.35 });
const paused = d.revenue;
run(d, 60);
assert.equal(d.revenue, paused, 'resting barista served nobody');
assert.ok(d.mugs.some((x) => x.id === 998), 'resting cleaner left the mug');
assert.ok(d.workers.every((w) => offDuty(d, w)), 'staff on a break went up to the staff room');
act(d, 'p1', { t: 'rest', kind: 'cleaner', on: false }, fx());
run(d, 60);
assert.ok(!d.mugs.some((x) => x.id === 998), 'cleaner back at work');
assert.deepEqual(d.resting, ['barista']);
// every recipe, iced takes included, is its own set of parts
for (const k of Object.keys(DRINKS)) assert.equal(drinkFor(DRINKS[k].parts), k, k);

// ── the newer menu: the kettle brews Earl Grey into an empty cup ──
{
  const s = newState();
  join(s, 'q', 'Q', {});
  const q = s.players.q;
  Object.assign(q, { zone: 'cafe' });
  const go = (kind: string) => { const r = STATIONS.find((x) => x.kind === kind)!.r; q.x = r.x + r.w / 2; q.y = 2.4; };
  const press = (expect: string) => { assert.equal(target(s, 'q')?.label, expect); act(s, 'q', { t: 'use' }, fx()); };
  go('cups'); press('Grab a cup');
  go('kettle');
  assert.ok(targets(s, 'q').some((t) => t.label === '…Not on the menu yet'));
  s.drinks.push('tea', 'londonFog', 'icedCaramel', 'chai');
  press('[2] Earl Grey  [3] Chai'); run(s, 4.2); press('Take cup'); // E brews; ⇧2 does too
  assert.equal(drinkFor((q.held as any).parts), 'tea');
  q.held = { k: 'cup', parts: [] }; s.inv.tea++;
  act(s, 'q', { t: 'addon', k: 'tea' }, fx()); run(s, 4.2); press('Take cup');
  assert.equal(drinkFor((q.held as any).parts), 'tea');
  go('steamer'); press('Steam milk into cup'); run(s, 3.2); press('Take cup');
  go('fridge');
  act(s, 'q', { t: 'addon', k: 'vanilla' }, fx());
  assert.equal(drinkFor((q.held as any).parts), null, 'syrups only go in at the syrup rack');
  go('syrup');
  act(s, 'q', { t: 'addon', k: 'vanilla' }, fx());
  assert.equal(drinkFor((q.held as any).parts), 'londonFog');
  assert.deepEqual([s.inv.tea, s.inv.vanilla, s.inv.choc], [7, 3, 4]);
  // saves from before per-flavour syrups: each bottle starts with the old shared stock, deliveries included
  const legacy = loadState({ inv: { syrup: 2 }, deliveries: [{ id: 1, item: 'syrup', qty: 6, eta: 9, auto: false }] } as any);
  assert.deepEqual([legacy.inv.choc, legacy.inv.vanilla, legacy.inv.caramel, 'syrup' in legacy.inv, legacy.deliveries.length], [8, 8, 8, false, 0]);
  // a barista can make every recipe, new machines included
  for (const k of Object.keys(DRINKS)) {
    const b = newState();
    b.drinks = [k];
    b.money = 1000;
    join(b, 'b', 'B', {});
    b.players.b.zone = 'street';
    act(b, 'b', { t: 'hire', kind: 'barista' }, fx());
    b.spawnT = 0;
    // every order is this drink, so revenue only comes from making it
    for (let t = 0; t < 120; t += 0.2) { for (const g of b.guests) if (g.st === 'wait') g.drink = k; step(b, 0.2, fx()); }
    assert.ok(b.revenue > 0, 'barista made ' + k);
  }
  // old saves gain the new supplies and machines
  const old = JSON.parse(JSON.stringify(newState()));
  delete old.inv.tea; delete old.st.kettle;
  const up = loadState(old);
  assert.equal(up.inv.tea, 8); assert.ok(up.st.kettle);
  assert.deepEqual(loadState({ drinks: ['espresso', 'smoothie'] }).drinks, ['espresso'], 'retired recipes drop out of old saves');
}
console.log('menu ok');

// ── picking something up with full hands stashes what you hold in the next free hotbar slot ──
{
  const s = newState();
  join(s, 'q', 'Q', {});
  const q = s.players.q;
  q.zone = 'cafe';
  const r = STATIONS.find((x) => x.kind === 'cups')!.r;
  q.x = r.x + r.w / 2; q.y = 2.4;
  q.held = { k: 'grounds' };
  assert.equal(target(s, 'q')?.label, 'Grab a cup (stash in slot 2)');
  act(s, 'q', { t: 'use' }, fx());
  assert.deepEqual(q.held, { k: 'cup', parts: [] });
  assert.deepEqual(q.bag?.[1], { k: 'grounds' });
  act(s, 'q', { t: 'use' }, fx()); // next free slot is 3
  assert.deepEqual(q.bag?.[2], { k: 'cup', parts: [] });
  act(s, 'q', { t: 'use' }, fx());
  assert.equal(target(s, 'q'), null, 'hotbar full: nothing to offer');
}
console.log('stash ok');

// ── phase 5: themed rooms ──
const z = newState();
join(z, 'p1', 'Ana', {});
const zp = z.players.p1;
// bought at its own street door
Object.assign(zp, { zone: 'street', ...doorOut(DOORS.find((d) => d.zone === 'library')!), dir: 0 });
assert.equal(target(z, 'p1')?.label, '…Dark Academia Library: $400 to unlock');
assert.ok(!canPlace(z, 'plant', 5, 5, 'library'), 'cannot furnish a locked room');
z.money = 500;
const a0 = attraction(z);
act(z, 'p1', { t: 'use' }, fx());
assert.ok(z.upgrades.includes('zone:library') && z.money === 100);
assert.equal(attraction(z), a0 + THEMED.library.attr);
assert.ok(canPlace(z, 'plant', 16, 12.5, 'library'));
act(z, 'p1', { t: 'place', kind: 'plant', x: 16, y: 12.5, zone: 'library' }, fx());
assert.equal(z.furniture.at(-1)?.zone, 'library');
// themed rooms don't connect indoors: each one's only door is its street door (the café alone has stairs up)
for (const id of Object.keys(THEMED) as (keyof typeof THEMED)[]) assert.deepEqual(ZONES[id].exits.map((e) => e.to), ['street'], `${id} only opens onto the street`);
for (const id of Object.keys(THEMED) as (keyof typeof THEMED)[]) assert.ok(ZONES[id].exits.some((e) => e.to === 'street') && ZONES.street.exits.some((e) => e.to === id), `${id} street door`);
// a to-go guest heads straight back out with their drink
const tg = newState();
tg.furniture = [];
tg.guests.push({ id: 1, seed: 1, x: 6, y: 5.6, path: [], st: 'wait', drink: 'latte', seat: null, t: 0 });
join(tg, 'p1', 'Ana', {});
Object.assign(tg.players.p1, { zone: 'cafe', x: 6.5, y: 5.3, held: { k: 'cup', parts: ['espresso', 'milk'] } });
act(tg, 'p1', { t: 'use' }, fx());
assert.equal(tg.guests[0].st, 'leave');
run(tg, 15);
assert.equal(tg.mugs.length, 0);
// idling for an hour costs nothing
const idle = newState();
const idleMoney = idle.money;
for (let t = 0; t < 3600; t += 1) step(idle, 1, fx());
assert.ok(idle.money >= idleMoney && idle.guests.length < 20, "no penalties, no runaway crowd");

// every room opens straight onto the street, both ways, with a clear walk to the door
for (const id of Object.keys(THEMED) as (keyof typeof THEMED)[]) {
  const out = ZONES[id].exits.find((e) => e.to === 'street')!, inn = ZONES.street.exits.find((e) => e.to === id)!;
  assert.ok(out && inn, id + ' has a street door');
  assert.ok(!blocked(ZONES[id], ZONES[id].solids, out.r.x + out.r.w / 2, out.r.y + 0.1) && !blocked(ZONES[id], ZONES[id].solids, inn.spawn.x, inn.spawn.y), id + ' doorway is clear');
  assert.ok(!inRect(out.r, inn.spawn.x, inn.spawn.y) && !inRect(inn.r, out.spawn.x, out.spawn.y), 'arriving never re-triggers the door');
}
// old saves: furniture where the layout has changed goes into storage (nothing deleted); the starter set stays put
const old = newState();
old.furniture.push({ id: 99, kind: 'plant', x: 18, y: 4.6, zone: 'cafe' }); // on the plant stand
old.furniture.push({ id: 98, kind: 'table', x: 4.5, y: 8, zone: 'cafe' }); // v2 starter table, now under the planter
old.furniture.push({ id: 97, kind: 'table', x: 8, y: 13.2, zone: 'cafe' }); // where a booth now stands
const nOld = old.furniture.length, oldMoney = old.money;
tidyFurniture(old);
assert.deepEqual(old.furniture.filter((f) => f.id > 90), [], 'displaced pieces lifted');
assert.deepEqual(old.stored.sort(), ['plant', 'table', 'table'], 'and kept in storage');
assert.equal(old.furniture.length, nOld - 3, 'starter set untouched');
assert.equal(old.money, oldMoney, 'no refund needed');

// ── recipe book ──
const bk = newState();
join(bk, 'p1', 'Ana', {});
Object.assign(bk.players.p1, { zone: 'cafe', x: 9.35, y: 5.3 });
assert.equal(target(bk, 'p1')?.label, BOOK_LABEL);
assert.match(steps(bk, 'latte').join(' '), /Grinder.*Espresso machine.*Milk steamer.*Pickup/);
assert.ok(!steps(bk, 'coldbrew').join(' ').includes('Grinder'), 'cold brew has no espresso step');
bk.drinks = Object.keys(DRINKS);
assert.ok(steps(bk, 'mocha').join(' ').includes('At the <b>Syrup rack</b>, press <kbd>⇧1</kbd> to add chocolate'), 'hotkeys match the syrup rack');
// ── hotbar: stash what you hold, swap back later ──
const hb = newState();
join(hb, 'p1', 'Ana', {});
hb.players.p1.held = { k: 'grounds' };
act(hb, 'p1', { t: 'slot', i: 2 }, fx());
assert.deepEqual([hb.players.p1.held, hb.players.p1.slot, hb.players.p1.bag], [null, 2, [{ k: 'grounds' }, null, null, null]]);
act(hb, 'p1', { t: 'slot', i: 7 }, fx());
act(hb, 'p1', { t: 'slot', i: 0 }, fx());
assert.deepEqual([hb.players.p1.held, hb.players.p1.bag], [{ k: 'grounds' }, [null, null, null, null]]);

// ── test room + reset ──
const tr = newState();
tr.test = true;
join(tr, 'p1', 'Ana', {});
Object.assign(tr.players.p1, { zone: 'cafe', x: 5, y: 5, held: { k: 'grounds' } });
tr.money = 0; tr.inv.milk = 0; tr.upgrades.push('zone:gym');
run(tr, 0.2);
assert.deepEqual([tr.money, tr.inv.milk], [999_999, 99]);
const fresh = reset(tr);
assert.deepEqual([fresh.test, fresh.upgrades, fresh.players.p1.zone, fresh.players.p1.held, fresh.players.p1.name], [true, [], 'street', null, 'Ana']);
// ── furniture storage: pick a piece up, put it back down elsewhere for free ──
const st = newState();
join(st, 'p1', 'Ana', {});
const plant = st.furniture.find((f) => f.kind === 'plant')!;
act(st, 'p1', { t: 'store', id: plant.id }, fx());
assert.deepEqual([st.furniture.includes(plant), st.stored], [false, ['plant']]);
const cash = st.money;
act(st, 'p1', { t: 'place', kind: 'plant', x: 12, y: 11, zone: 'cafe', stored: true }, fx());
assert.deepEqual([st.stored, st.money, st.furniture.at(-1)?.kind], [[], cash, 'plant']);
act(st, 'p1', { t: 'place', kind: 'plant', x: 14, y: 11, zone: 'cafe', stored: true }, fx()); // nothing left in storage
assert.equal(st.furniture.filter((f) => f.kind === 'plant').length, 1);
assert.equal(cleanLook({ fit: 2 }).fit, 2); assert.equal(cleanLook({ fit: 7 }).fit, 0);
// Background visitors route round built-in furniture: from the library's back corner past the stacks, every
// sampled point along the way is clear of solids.
{
  const z = ZONES.library, p = walkPath('library', { x: 19.6, y: 2 }, { x: 5, y: 12 });
  assert.ok(p.length > 2, 'path has corners');
  for (let i = 1; i < p.length - 1; i++) for (let k = 0; k <= 10; k++) {
    const x = p[i].x + (p[i + 1].x - p[i].x) * k / 10, y = p[i].y + (p[i + 1].y - p[i].y) * k / 10;
    if (i < p.length - 2) assert.ok(!z.solids.some((r) => inRect(r, x, y, 0.1)), `walk crosses furniture at ${x},${y}`);
  }
}

// Nothing sits half on the nook: a table across its edge is refused and an old save's one is moved off it.
{
  const s = newState();
  assert.equal(canPlace(s, 'table', 16.5, 10), false, 'table across the nook step');
  s.furniture.push({ id: 999, kind: 'table', x: 16.5, y: 10, zone: 'cafe' });
  tidyFurniture(s);
  const f = s.furniture.find((x) => x.id === 999);
  assert.ok(!f || !(f.x === 16.5 && f.y === 10), 'straddling table moved');
}

// Turned furniture: a quarter turn swaps the footprint and swings the chairs to the top and bottom, facing the table;
// the turn survives placing.
{
  const s = newState();
  const r = furnRect({ kind: 'readingDesk', x: 8, y: 8, rot: 1 }), seats = seatSpots({ kind: 'readingDesk', x: 8, y: 8, rot: 1 });
  assert.deepEqual([r.w, r.h], [1, 2.6]);
  assert.ok(seats[0].y < r.y && seats[0].dir === 0 && seats[1].y > r.y + r.h && seats[1].dir === 3, 'chairs above and below');
  s.money = 1000;
  join(s, 'me', 'A', {});
  Object.assign(s.players.me, { zone: 'cafe', x: 9, y: 9 });
  act(s, 'me', { t: 'place', kind: 'table', x: 17.5, y: 3, zone: 'cafe', rot: 1 }, fx());
  assert.equal(s.furniture.at(-1)!.rot, 1);
}

console.log('sim ok');

{ // a mug left on a street bench can be carried back in
  const k = newState();
  join(k, 'p1', 'Mo', {});
  k.strays.push({ id: 900, i: 0 });
  const sp = STRAY_SPOTS[0];
  act(k, 'p1', { t: 'pos', x: sp.x, y: sp.y + 0.8, zone: 'street', dir: 0, moving: false }, fx());
  assert.equal(target(k, 'p1')?.label, 'Pick up stray mug');
  act(k, 'p1', { t: 'use' }, fx());
  assert.equal(k.strays.length, 0);
  assert.deepEqual(k.players.p1.held, { k: 'mugs', n: 1 });
  k.strays.push({ id: 901, i: 99 }); // a spot from the old campus layout is dropped, not crashed on
  // a barista saved standing somewhere on the old campus that's now inside a building comes back out by the café door
  Object.assign(k.players.p1, { zone: 'street', x: 50, y: 3 });
  join(k, 'p1', 'Mo', {});
  assert.ok(k.strays.every((m) => m.i < STRAY_SPOTS.length));
  assert.ok(!blocked(ZONES.street, ZONES.street.solids, k.players.p1.x, k.players.p1.y), 'respawned clear of buildings');
  const { strays: _, ...old } = newState();
  assert.equal(loadState(old as any).strays.length, 0, 'old saves get no strays');
}

// shared seating: a player can take a free seat nearby, nobody else (player or guest) can take it, moving frees it
{
  const s = newState();
  join(s, 'p1', 'A', {}); join(s, 'p2', 'B', {});
  const seat = seats(s)[0];
  for (const id of ['p1', 'p2']) act(s, id, { t: 'pos', x: seat.x + 0.5, y: seat.y, zone: 'cafe', dir: 0, moving: false }, fx());
  act(s, 'p1', { t: 'sit', key: seat.key }, fx());
  assert.equal(s.players.p1.seat, seat.key);
  assert.deepEqual([s.players.p1.x, s.players.p1.y], [seat.x, seat.y]);
  act(s, 'p2', { t: 'sit', key: seat.key }, fx());
  assert.equal(s.players.p2.seat, undefined);
  assert(seatTaken(s, seat.key));
  act(s, 'p1', { t: 'pos', x: seat.x, y: seat.y + 1, zone: 'cafe', dir: 0, moving: true }, fx());
  assert.equal(s.players.p1.seat, null);
  act(s, 'p2', { t: 'sit', key: 'nope' }, fx());
  act(s, 'p2', { t: 'sit', key: seat.key }, fx());
  assert.equal(s.players.p2.seat, seat.key);
}
console.log('seating ok');

// anchored decor: wall pieces only on the back wall, table pieces only on a table, and they go to storage with it
{
  const s = newState();
  s.money = 1000;
  join(s, 'p', 'A', {});
  assert(!canPlace(s, 'framePrint', 8, 6, 'cafe'));
  assert(canPlace(s, 'framePrint', 8, 0));
  act(s, 'p', { t: 'place', kind: 'framePrint', x: 8, y: 0, zone: 'cafe', rot: 1 }, fx());
  assert.equal(s.furniture.at(-1)!.rot, undefined);
  assert(!canPlace(s, 'wallClock', 8.5, 0));
  const tbl = s.furniture.find((f) => f.kind === 'table')!;
  assert(!canPlace(s, 'tablePlant', tbl.x + 3, tbl.y + 3));
  assert(canPlace(s, 'tablePlant', tbl.x + 0.25, tbl.y + 0.25));
  act(s, 'p', { t: 'place', kind: 'tablePlant', x: tbl.x + 0.25, y: tbl.y + 0.25, zone: tbl.zone }, fx());
  assert(s.furniture.some((f) => f.kind === 'tablePlant'));
  s.guests = [];
  act(s, 'p', { t: 'store', id: tbl.id }, fx());
  assert(!s.furniture.some((f) => f.kind === 'tablePlant'));
  assert(s.stored.includes('tablePlant') && s.stored.includes('table'));
}
console.log('decor ok');

// storefront look: valid picks stick, junk is ignored, old saves get the default look
{
  const s = newState();
  join(s, 'p', 'A', {});
  act(s, 'p', { t: 'facade', k: 'paint', v: 2 }, fx());
  act(s, 'p', { t: 'facade', k: 'paint', v: 99 }, fx());
  act(s, 'p', { t: 'facade', k: '__proto__' as any, v: 0 }, fx());
  act(s, 'p', { t: 'facade', k: 'awning', v: 1.5 }, fx());
  assert.deepEqual(s.facade, { paint: 2, awning: 0, patio: 0 });
  const old = JSON.parse(JSON.stringify(s));
  delete old.facade;
  assert.deepEqual(loadState(old).facade, { paint: 0, awning: 0, patio: 0 });
  // flooring: any indoor room, never the street, only listed options
  act(s, 'p', { t: 'floor', zone: 'cafe', v: 4 }, fx());
  act(s, 'p', { t: 'floor', zone: 'gym', v: 2 }, fx());
  act(s, 'p', { t: 'floor', zone: 'street', v: 1 }, fx());
  act(s, 'p', { t: 'floor', zone: 'constructor' as any, v: 1 }, fx());
  act(s, 'p', { t: 'floor', zone: 'cafe', v: 99 }, fx());
  assert.deepEqual(s.floors, { cafe: 4, gym: 2 });
  delete old.floors;
  assert.deepEqual(loadState(old).floors, {});
}
console.log('facade ok');

{ // teammate pointer: straight at them in the same room, else at the door that leads their way
  const { towards } = await import('../shared/world.ts');
  assert.deepEqual(towards('cafe', 'cafe', 3, 4), { x: 3, y: 4 });
  assert.ok(towards('cafe', 'gym', 0, 0).y > 14, 'another room: out the front door first');
  assert.ok(towards('library', 'street', 0, 0).y > 14, 'the street is out the front door');
  assert.ok(Math.abs(towards('street', 'gym', 0, 0).x - DOORS.find((d) => d.zone === 'gym')!.x) < 1.5, 'from the street, the room’s own door');
  const up = ZONES.cafe.exits.find((e) => e.to === 'staff')!.r;
  assert.deepEqual(towards('cafe', 'storage', 0, 0), { x: up.x + up.w / 2, y: up.y + up.h / 2 }, 'upstairs rooms: by the café stairs');
  assert.ok(towards('storage', 'gym', 0, 0).x < 6, 'from storage, down the stairs first');
  for (const z of Object.keys(ZONES) as (keyof typeof ZONES)[]) for (const w of Object.keys(ZONES) as (keyof typeof ZONES)[]) assert.ok(Number.isFinite(towards(z, w, 1, 1).x));
}
console.log('pointer ok');

{ // the café's side door opens onto its east wall (and back out to the east door); stairs climb café → staff room → storage
  const side = DOORS.findIndex((d) => d.zone === 'cafe' && d.face === 'e');
  const inn = ZONES.street.exits[side], out = ZONES.cafe.exits.find((e) => e.r === SIDE_DOOR)!;
  assert.equal(inn.to, 'cafe');
  assert.ok(inn.spawn.x > 20 && !blocked(ZONES.cafe, ZONES.cafe.solids, inn.spawn.x, inn.spawn.y), 'side door lands you by the east wall');
  assert.ok(!inRect(SIDE_DOOR, inn.spawn.x, inn.spawn.y), 'not straight back out');
  assert.deepEqual(out.spawn, doorOut(DOORS[side]));
  for (const [a, b] of [['cafe', 'staff'], ['staff', 'storage']] as const) {
    const e = ZONES[a].exits.find((x) => x.to === b)!, back = ZONES[b].exits.find((x) => x.to === a)!;
    for (const [z, x] of [[b, e], [a, back]] as const) {
      assert.ok(!blocked(ZONES[z], ZONES[z].solids, x.spawn.x, x.spawn.y) && !ZONES[z].exits.some((o) => inRect(o.r, x.spawn.x, x.spawn.y)), `${a}⇄${b} lands clear in ${z}`);
      assert.ok(ZONES[z].exits.every((o) => !ZONES[z].solids.some((r) => inRect(r, o.r.x + o.r.w / 2, o.r.y + o.r.h / 2, R))), `${z}: nothing in front of a way out`);
    }
  }
}
console.log('side door + stairs ok');

{ // room size: the host's pick is clamped to the allowed range; old rooms (no cap) seat 2; a reset keeps it
  const { capOf, CAP_MIN, CAP_MAX } = await import('../shared/sim.ts');
  assert.equal(capOf({}), 2);
  assert.equal(capOf({ cap: 4 }), 4);
  assert.equal(capOf({ cap: 99 }), CAP_MAX);
  assert.equal(capOf({ cap: -3 }), CAP_MIN);
  assert.equal(capOf({ cap: NaN }), 2);
  assert.equal(capOf(loadState(JSON.parse(JSON.stringify({ ...newState(), cap: 5 })))), 5, 'cap survives a save/load');
  const s = newState(); s.cap = 4;
  assert.equal(reset(s).cap, 4, 'a reset keeps the room size');
}
console.log('cap ok');

{ // standing up: every seat lets you walk off it, including the window nook's sofas
  const { move } = await import('../shared/world.ts');
  const s = newState();
  s.furniture.push({ id: 90, kind: 'sofa', x: 6, y: 9, zone: 'cafe' } as never, { id: 91, kind: 'armchair', x: 10, y: 9, zone: 'cafe' } as never);
  const sol = solids(s, 'cafe');
  for (const st of seats(s)) {
    const moved = [[0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]].some(([dx, dy]) => { const m = move(ZONES.cafe, sol, st.x, st.y, dx, dy); return m.x !== st.x || m.y !== st.y; });
    assert.ok(moved, `stuck on seat ${st.key}`);
  }
  // still solid from outside: walking into the sofa from the floor stops at its edge
  const r = sol.find((x) => x.k === 'sofa')!;
  assert.equal(move(ZONES.cafe, sol, r.x + r.w / 2, r.y + r.h + 0.6, 0, -0.5).y, r.y + r.h + 0.6);
}
console.log('stand up ok');

// v3 café: guests walk round the booths, planter and nook to every built-in seat, and back out the door by the queue lane
{
  const s = newState();
  for (const seat of seats(s).filter((x) => /^(booth|nook):/.test(x.key))) {
    const end = seat.via ?? seat, p = [...route(PICKUP_SPOT(0), end), ...route(end, DOOR).slice(1)]; // via → seat is a straight slide in
    for (let i = 0; i < p.length - 1; i++) for (let k = 0; k <= 10; k++) {
      const x = p[i].x + (p[i + 1].x - p[i].x) * k / 10, y = p[i].y + (p[i + 1].y - p[i].y) * k / 10;
      const near = (q: { x: number; y: number }) => Math.hypot(x - q.x, y - q.y) < 0.6; // a sofa seat tucks in at the last step
      if (!near(seat)) assert.ok(!ZONES.cafe.solids.some((r) => inRect(r, x, y)), `${seat.key}: walk crosses a fixture at ${x.toFixed(1)},${y.toFixed(1)}`);
    }
  }
  assert.ok(Math.abs(DOOR.x - 3.5) < 0.01, 'front door opens onto the queue lane');
}

// v3 room jobs: every unlocked room posts one, and each step can be done from a spot reachable from its front door
{
  const { JOBS, jobRects, jobStep } = await import('../shared/rooms.ts');
  for (const zone of Object.keys(THEMED) as (keyof typeof THEMED)[]) {
    const j = newState(), z = ZONES[zone];
    join(j, 'p', 'P', {});
    run(j, 60);
    assert.equal(jobStep(j, zone), null, `${zone}: locked rooms post no jobs`);
    j.upgrades.push(`zone:${zone}`);
    run(j, 30);
    assert.ok(jobStep(j, zone), `${zone}: posts a job once unlocked`);
    // flood the floor from the front door
    const start = z.exits.find((e) => e.to === 'street')!.r, key = (x: number, y: number) => `${Math.round(x * 4)},${Math.round(y * 4)}`;
    const q = [{ x: start.x + start.w / 2, y: start.y - 0.3 }], seen = new Set([key(q[0].x, q[0].y)]);
    for (let i = 0; i < q.length; i++) for (const [dx, dy] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) {
      const n = { x: q[i].x + dx, y: q[i].y + dy };
      if (!seen.has(key(n.x, n.y)) && !blocked(z, z.solids, n.x, n.y)) { seen.add(key(n.x, n.y)); q.push(n); }
    }
    const money = j.money, p = j.players.p;
    for (const st of JOBS[zone].steps) {
      assert.equal(jobStep(j, zone), st, `${zone}: waiting on "${st.label}"`);
      const spot = q.find((pt) => jobRects(zone, st).some((r) => Math.max(r.x - pt.x, 0, pt.x - r.x - r.w) ** 2 + Math.max(r.y - pt.y, 0, pt.y - r.y - r.h) ** 2 < 0.8 ** 2));
      assert.ok(spot, `${zone}: "${st.label}" can be reached`);
      Object.assign(p, { zone, x: spot.x, y: spot.y, held: null });
      assert.equal(target(j, 'p')?.label, st.label);
      act(j, 'p', { t: 'use' }, fx());
    }
    assert.equal(jobStep(j, zone), null, `${zone}: job done`);
    assert.equal(j.money, money + JOBS[zone].pay, `${zone}: job pays`);
  }
}

import assert from 'node:assert/strict';
import { QUEUE, REGISTER, STATIONS, target } from '../shared/cafe.ts';
import { act, join, step, type Fx } from '../shared/sim.ts';
import { canPlace } from '../shared/shop.ts';
import { cleanLook, cleanName, loadState, newState, type State } from '../shared/state.ts';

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
assert.ok(Math.hypot(g.x - QUEUE(0).x, g.y - QUEUE(0).y) < 0.15, 'guest reached the register');
p.x = REGISTER.x + 0.6; p.y = 3.5;
use('Take order');
g.drink = 'latte';

at('grinder'); use('Grind beans');
assert.equal(target(c, 'p1')?.label, '…Grinding');
run(c, 3.2); use('Take ground coffee');
at('espresso'); use('Load portafilter'); use('Tamp the grounds');
at('cups'); use('Grab a cup');
at('espresso'); use('Pull shot into cup'); run(c, 4.2); use('Take cup');
at('steamer'); use('Steam milk into cup'); run(c, 3.2); use('Take cup');
assert.deepEqual(p.held, { k: 'cup', parts: ['espresso', 'milk'] });
assert.equal(c.inv.beans, 19); assert.equal(c.inv.milk, 14); assert.equal(c.inv.cups, 19);
p.x = REGISTER.x + 0.6; p.y = 3.5;
const before = c.money;
use('Serve Latte');
assert.ok(c.money >= before + 5 && p.held === null);
assert.equal(g.st, 'drink');

// addon validation: wrong station / locked addon is ignored
p.held = { k: 'cup', parts: ['espresso'] };
act(c, 'p1', { t: 'addon', k: 'water' }, fx()); // not at the bar
at('assembly');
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

assert.ok(!canPlace(d, 'table', 4.5, 8), 'occupied');
assert.ok(!canPlace(d, 'plant', 2.3, 7), 'queue lane stays clear');
assert.ok(!canPlace(d, 'plant', 5, 2), 'not behind the counter');
assert.ok(canPlace(d, 'plant', 11, 7.5));
assert.ok(canPlace(d, 'rug', 4, 7.6), 'rugs go under tables');
const money = d.money;
act(d, 'p1', { t: 'place', kind: 'plant', x: 11, y: 7.5 }, fx());
assert.equal(d.money, money - 15);
act(d, 'p1', { t: 'place', kind: 'plant', x: 11, y: 7.5 }, fx());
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
console.log('sim ok');

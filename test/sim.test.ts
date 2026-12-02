import assert from 'node:assert/strict';
import { act, join, step, type Fx } from '../shared/sim.ts';
import { cleanLook, cleanName, loadState, newState } from '../shared/state.ts';

const fx = (): Fx => ({ toasts: [] });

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
step(back, 0.2, fx());
assert.ok(back.time > 0);

console.log('sim ok');

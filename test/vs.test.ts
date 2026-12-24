import assert from 'node:assert/strict';
import { DRINKS, PICKUP, target, targets } from '../shared/cafe.ts';
import { cleanCfg, DEFAULT_CFG, pickQuick, vsInfo, measure, newVs, PRESETS, RESUME_SECS, seriesOver, seriesWinners, standings, streams, SWAP_TOL, tier, vsAct, vsJoin, vsLeave, vsStep, WORK, type VsMsg, type VsState } from '../shared/vs.ts';
import { newState, parseCode } from '../shared/state.ts';

const quiet = process.argv.includes('--quiet');
const log = (...a: unknown[]) => { if (!quiet) console.log(...a); };

// ── workload: measured on the real sim, deterministic, and ordered as the recipes suggest ──
const w = WORK();
assert.equal(measure('latte'), w.latte, 'measurement is deterministic');
assert.ok(w.espresso < w.latte && w.latte < w.cappuccino, 'each extra step costs time');
assert.ok(Object.values(w).every((x) => x > 2 && x < 40));
log('workload (s):', Object.entries(w).sort((a, b) => a[1] - b[1]).map(([k, v]) => `${k} ${v} T${tier(k)}`).join(', '));
log('measure ok');

// ── settings are validated ──
const c = cleanCfg({ mins: 4, season: 'monsoon', preset: 'custom', pool: ['latte', 'latte', 'nope', 3], bestOf: 2, cap: 9 });
assert.deepEqual([c.mins, c.season, c.pool, c.bestOf, c.cap], [DEFAULT_CFG.mins, DEFAULT_CFG.season, ['latte'], 1, DEFAULT_CFG.cap]);
assert.deepEqual(cleanCfg({ preset: 'custom', pool: [] }).pool, DEFAULT_CFG.pool, 'an empty custom pool keeps the old one');
assert.deepEqual(cleanCfg({ preset: 'beginner' }).pool, PRESETS.beginner);
assert.equal(cleanCfg({ cap: 2 }, DEFAULT_CFG, 3).cap, 3, 'cap never drops below who is already here');
log('cfg ok');

// ── fairness: many seeds, every duration, players and pool ──
const pools: Record<string, string[]> = { ...PRESETS, mixed: ['espresso', 'cappuccino', 'coldbrew'], one: ['latte'], teas: ['tea', 'chai', 'londonFog'] };
const avg = Object.values(w).reduce((a, b) => a + b, 0) / Object.values(w).length;
let worst = { trio: 0, total: 0, at: '' }, distinct = 0, slots = 0;
for (const [pn, pool] of Object.entries(pools)) for (const mins of [1, 2, 3, 5]) for (const n of [2, 3, 4]) for (let seed = 1; seed <= 150; seed++) {
  const ids = ['a', 'b', 'c', 'd'].slice(0, n), st = streams(seed, pool, ids, mins);
  assert.deepEqual(st, streams(seed, pool, ids, mins), 'same seed, same streams');
  const len = st.a.length;
  assert.ok(len * Math.min(...pool.map((d) => w[d])) >= mins * 60, 'enough tickets to outlast the round');
  assert.ok(ids.every((id) => st[id].length === len && st[id].every((d) => pool.includes(d))));
  const cum = Object.fromEntries(ids.map((id) => [id, 0]));
  for (let i = 0; i < len; i++) {
    for (const id of ids) cum[id] += w[st[id][i]];
    if (i % 3 === 2) { // every opening queue / trio boundary
      const xs = Object.values(cum), spread = (Math.max(...xs) - Math.min(...xs)) / avg;
      // the window a round actually reaches: a fast player's orders in this many minutes
      const total = i < (mins * 60) / avg * 2;
      if (i === 2 && spread > worst.trio) worst.trio = spread;
      if (total && spread > worst.total) worst = { ...worst, total: spread, at: `${pn} ${mins}m ${n}p seed ${seed} after ${i + 1}` };
    }
    slots++;
    if (new Set(ids.map((id) => st[id][i])).size > 1) distinct++;
  }
}
log(`fairness: opening-queue spread ≤ ${worst.trio.toFixed(2)} avg drinks, in-round spread ≤ ${worst.total.toFixed(2)} (${worst.at}); ${(100 * distinct / slots).toFixed(0)}% of slots differ between racers`);
// tolerances calibrated against measured throughput: a drink averages ~13 s, so half a drink is ~6 s over a round
assert.ok(worst.trio <= 0.5, 'opening queues carry the same work');
assert.ok(worst.total <= 0.6, 'no racer drifts more than ~half an average drink of work behind another');
assert.ok(distinct / slots > 0.4, 'streams differ, not one shared list');
assert.ok(SWAP_TOL < 0.3);
log('fairness ok');

// ── a 2-player match from lobby to podium ──
const seen = new Map<string, number>();
let q = 0;
const send = (s: VsState, id: string, m: VsMsg) => vsAct(s, id, m, seen);
const run = (s: VsState, secs: number) => { for (let t = 0; t < secs - 1e-9; t += 0.2) vsStep(s, 0.2); };
const serve = (s: VsState, id: string, drink: string) => {
  const p = s.racers[id].cafe.players[id];
  Object.assign(p, { x: PICKUP.x + 1, y: 3.4, held: { k: 'cup', parts: [...DRINKS[drink].parts] } });
  return send(s, id, { t: 'use', r: s.round, q: ++q });
};

const m = newVs('host01', 7);
assert.equal(vsJoin(m, 'host01', 'Ana', {}), null);
assert.equal(vsJoin(m, 'guest1', 'Bo', {}), null);
assert.equal(m.host, 'host01');
assert.equal(send(m, 'guest1', { t: 'cfg', cfg: { mins: 1 } }), false, 'only the host sets the rules');
assert.ok(send(m, 'host01', { t: 'cfg', cfg: { mins: 1, preset: 'beginner' } }));
assert.equal(send(m, 'host01', { t: 'start' }), false, 'everyone must be ready');
send(m, 'guest1', { t: 'ready', on: true });
assert.ok(send(m, 'host01', { t: 'start' }));
assert.equal(m.phase, 'prep');
const [a, b] = m.roster;
assert.deepEqual(new Set([m.racers[a].bar, m.racers[b].bar]), new Set([0, 1]));
assert.equal(m.racers[a].cafe.vs!.tickets.length, 3, 'three tickets up during prep');
assert.deepEqual(m.racers[a].cafe.st, m.racers[b].cafe.st, 'identical starting bars');
const first = m.racers[a].cafe.vs!.tickets[0].drink;
assert.equal(serve(m, a, first), false, 'no crafting or serving during prep');
assert.ok(send(m, a, { t: 'pos', x: 99, y: -5, dir: 0, moving: true }), 'moving is fine during prep');
assert.ok(m.racers[a].cafe.players[a].x <= 12.4 && m.racers[a].cafe.players[a].y >= 1.4, 'clamped to the bar');
assert.equal(vsJoin(m, 'late99', 'Cy', {}), 'A match is under way here. Try again when it ends.');
run(m, 10);
assert.equal(m.phase, 'countdown');
run(m, 3);
assert.equal(m.phase, 'brew');
assert.equal(m.left, 60);

// serving: oldest matching ticket goes, a replacement is up at once, wrong drinks don't count
const tk = m.racers[a].cafe.vs!.tickets, oldest = tk[0];
assert.ok(serve(m, a, oldest.drink));
assert.equal(m.racers[a].cafe.vs!.done[0].id, oldest.id);
assert.equal(m.racers[a].cafe.vs!.tickets.length, 3);
const wrong = Object.keys(DRINKS).find((d) => !m.racers[a].cafe.vs!.tickets.some((t) => t.drink === d))!;
const p = m.racers[a].cafe.players[a];
Object.assign(p, { held: { k: 'cup', parts: [...DRINKS[wrong].parts] } });
assert.ok(targets(m.racers[a].cafe, a).some((x) => /^…No ticket wants/.test(x.label)));
assert.equal(target(m.racers[a].cafe, a)!.label, 'Set down cup', 'an unwanted cup can be parked on the front counter');
send(m, a, { t: 'use', r: m.round, q: ++q });
assert.equal(m.racers[a].cafe.vs!.done.length, 1, 'a wrong drink is not served');
assert.equal(p.held, null);
assert.deepEqual(m.racers[a].cafe.counter.map((c) => [c.y, c.parts]), [[undefined, DRINKS[wrong].parts]], 'it sits on the front counter');
{ // the whole front counter takes cups in VS, register end to tablet end
  const bar = m.racers[a].cafe, pl = bar.players[a], keep = { x: pl.x, y: pl.y };
  for (const x of [1.4, 11.2]) {
    Object.assign(pl, { x, y: 4.4, held: { k: 'cup', parts: ['cup'] } });
    assert.equal(target(bar, a)!.label, 'Set down cup', `set down at x ${x}`);
  }
  Object.assign(pl, keep, { held: null });
}
assert.equal(send(m, a, { t: 'use', r: m.round, q }), false, 'a replayed action is refused');
assert.equal(send(m, a, { t: 'use', r: m.round - 1, q: ++q }), false, 'an action from another round is refused');
assert.equal(send(m, b, { t: 'cfg', cfg: {} }), false);
// opponents' machines are theirs: b's bar is untouched by a's play
assert.equal(m.racers[b].cafe.vs!.done.length, 0);
assert.equal(m.racers[b].cafe.players[a], undefined, 'bars are separate states');

// b serves two easy drinks to a's one hard: served count ranks first
const easy = (s: VsState, id: string) => s.racers[id].cafe.vs!.tickets[0].drink;
serve(m, b, easy(m, b)); serve(m, b, easy(m, b));
assert.equal(standings(m)[0].id, b);

// the deadline is exact and final
run(m, 59.8);
assert.equal(m.phase, 'brew');
run(m, 0.2);
assert.equal(m.phase, 'done');
assert.ok(Math.abs(m.clock - 60) < 1e-6, 'the clock stops on the deadline');
assert.equal(serve(m, a, m.racers[a].cafe.vs!.tickets[0].drink), false, 'late actions are refused');
assert.deepEqual(m.rounds[0].winners, [b]);
assert.ok(seriesOver(m));
log('match ok');

// ── ties share the win; rematch rotates bars and resets the round ──
const t2 = newVs('h', 3);
for (const id of ['h', 'x']) vsJoin(t2, id, id, {});
send(t2, 'x', { t: 'ready', on: true });
send(t2, 'h', { t: 'start' });
const bars1 = t2.roster.map((id) => t2.racers[id].bar);
run(t2, 13 + 120);
assert.deepEqual(t2.rounds[0].winners.sort(), ['h', 'x'], 'nobody served: a shared win');
assert.deepEqual(t2.pts, { h: 0.5, x: 0.5 });
assert.equal(send(t2, 'h', { t: 'next' }), false, 'a new series needs everyone ready again');
send(t2, 'x', { t: 'ready', on: true });
assert.ok(send(t2, 'h', { t: 'next' }));
assert.deepEqual(t2.roster.map((id) => t2.racers[id].bar), bars1.map((b) => (b + 1) % 2), 'a rematch rotates bars');
assert.equal(t2.racers.h.cafe.vs!.done.length, 0, 'round state resets');
log('ties ok');

// ── series: Bo3 for two ends early on a majority; 4 players play fixed rounds and split tied wins ──
const bo = newVs('h', 11);
for (const id of ['h', 'x']) vsJoin(bo, id, id, {});
send(bo, 'h', { t: 'cfg', cfg: { bestOf: 3, mins: 1 } });
send(bo, 'x', { t: 'ready', on: true });
send(bo, 'h', { t: 'start' });
for (let r = 0; r < 2; r++) {
  run(bo, 13);
  serve(bo, 'x', easy(bo, 'x'));
  run(bo, 60);
  assert.equal(bo.phase, 'done');
  if (r === 0) { assert.equal(seriesOver(bo), false); assert.equal(send(bo, 'h', { t: 'cfg', cfg: { mins: 5 } }), false, 'settings lock mid-series'); assert.ok(send(bo, 'h', { t: 'next' }), 'next round needs no ready check'); }
}
assert.ok(seriesOver(bo), '2–0 in a Bo3 is over');
assert.deepEqual(seriesWinners(bo), ['x']);
const bars = bo.rounds.length;
assert.equal(bars, 2);

const four = newVs('a', 5);
for (const id of ['a', 'b', 'c', 'd']) vsJoin(four, id, id, {});
assert.equal(vsJoin(four, 'e', 'e', {}), 'This room is full.');
send(four, 'a', { t: 'cfg', cfg: { bestOf: 3, mins: 1 } });
for (const id of ['b', 'c', 'd']) send(four, id, { t: 'ready', on: true });
send(four, 'a', { t: 'start' });
assert.deepEqual(new Set(four.roster.map((id) => four.racers[id].bar)), new Set([0, 1, 2, 3]));
for (let r = 0; r < 3; r++) {
  run(four, 13);
  if (r === 0) serve(four, 'a', easy(four, 'a'));
  run(four, 60);
  if (r < 2) { assert.equal(seriesOver(four), false, 'three-plus play every round'); send(four, 'a', { t: 'next' }); }
}
assert.ok(seriesOver(four));
assert.equal(four.pts.a + four.pts.b + four.pts.c + four.pts.d, 3, 'one point per round, split among tied winners');
assert.equal(four.pts.a, 1 + 0.25 + 0.25, 'a won round 1 outright, then shared two four-way ties');
assert.equal(four.pts.b, 0.5);
log('series ok');

// ── disconnects: freeze, recover, resume; the pause budget runs out ──
const d = newVs('h', 9);
for (const id of ['h', 'x']) vsJoin(d, id, id, {});
send(d, 'x', { t: 'ready', on: true });
send(d, 'h', { t: 'start' });
run(d, 13 + 10);
const bx = d.racers.x.cafe;
bx.st.grinder.t = bx.st.grinder.dur = 3; // a machine mid-run
const left = d.left;
vsLeave(d, 'x');
run(d, 0.2);
assert.equal(d.phase, 'paused');
run(d, 5);
assert.equal(bx.st.grinder.t, 3, 'machines freeze');
assert.equal(send(d, 'h', { t: 'use', r: d.round, q: ++q }), false, 'actions freeze');
assert.equal(vsJoin(d, 'x', 'x', {}), null, 'the racer comes back');
run(d, 0.2);
assert.equal(d.phase, 'resume');
run(d, RESUME_SECS);
assert.equal(d.phase, 'brew');
assert.ok(Math.abs(d.left - left) < 0.21, 'clock picks up where it stopped');
assert.ok(d.pause!.budget < 30 && d.pause!.budget > 24);
vsLeave(d, 'x');
run(d, 15 + 0.2);
assert.equal(d.phase, 'resume', 'after 15 s we stop waiting');
assert.ok(d.racers.x.gone);
run(d, RESUME_SECS + 0.2);
assert.equal(d.phase, 'brew');
run(d, 1);
assert.equal(d.phase, 'brew', 'an inactive racer no longer pauses play');
assert.equal(vsJoin(d, 'x', 'x', {}), null, 'late reconnects are allowed');
assert.equal(d.racers.x.gone, false);
vsLeave(d, 'x');
run(d, 20);
assert.ok(d.pause!.budget <= 1e-9 || d.phase !== 'paused', 'the round never pauses for longer than the budget');
log('pause ok');

// ── practice: one racer, no ready check, no pause ──
const solo = newVs('me', 1, true);
vsJoin(solo, 'me', 'Me', {});
assert.ok(send(solo, 'me', { t: 'start' }));
vsLeave(solo, 'me');
run(solo, 20);
assert.notEqual(solo.phase, 'paused');
log('practice ok');

// ── co-op is untouched: a regular café has no VS bench and keeps its tablet ──
const coop = newState();
assert.equal(coop.vs, undefined);


// ── practice: challenge codes replay the same run; records are bounded and per mode/duration/pool/rules ──
{
  const { addRun, challengeCode, emptyRecords, HISTORY, parseChallenge, poolKey, recordKey } = await import('../shared/vsPractice.ts');
  const code = challengeCode(3, PRESETS.standard, 0xdeadbeef);
  const back = parseChallenge(code);
  assert.ok(typeof back !== 'string');
  assert.deepEqual(back, { mins: 3, pool: Object.keys(DRINKS).filter((d) => PRESETS.standard.includes(d)), seed: 0xdeadbeef });
  assert.deepEqual(streams(back.seed, back.pool, ['me'], back.mins), streams(0xdeadbeef, PRESETS.standard, ['me'], 3), 'a code replays the same tickets');
  assert.equal(typeof parseChallenge('R9-2-1-1'), 'string', 'another rules version is refused');
  assert.equal(typeof parseChallenge('R1-4-1-1'), 'string', 'bad duration');
  assert.equal(typeof parseChallenge('R1-2-0-1'), 'string', 'empty pool');
  assert.equal(typeof parseChallenge('hello'), 'string');
  assert.equal(poolKey(PRESETS.beginner), 'beginner');
  assert.notEqual(poolKey(['latte']), poolKey(['mocha']));

  let rec = emptyRecords();
  const run = (o: object) => ({ at: 0, mode: 'practice' as const, mins: 2, pool: 'standard', rules: 1, served: 5, points: 9, discards: 1, secs: 120, place: 1, racers: 1, ...o });
  rec = addRun(rec, run({})).rec;
  const r2 = addRun(rec, run({ served: 7, points: 12, discards: 0 }));
  assert.deepEqual(r2.beat.sort(), ['accuracy', 'fewest discards', 'most served', 'pace', 'top score', 'win streak'].sort());
  rec = addRun(r2.rec, run({ served: 2, place: 2 })).rec;
  const b = rec.best[recordKey(run({}))];
  assert.deepEqual([b.runs, b.wins, b.streak, b.bestStreak, b.served], [3, 2, 0, 2, 7]);
  rec = addRun(rec, run({ mins: 5 })).rec;
  assert.equal(Object.keys(rec.best).length, 2, 'durations keep separate records');
  for (let i = 0; i < 80; i++) rec = addRun(rec, run({})).rec;
  assert.equal(rec.history.length, HISTORY, 'history is bounded');

  // training: no clock until the racer ends it
  const tr = newVs('me', 4, true);
  tr.untimed = true;
  vsJoin(tr, 'me', 'Me', {});
  send(tr, 'me', { t: 'start' });
  run2(tr, 13 + 600);
  assert.equal(tr.phase, 'brew');
  assert.ok(send(tr, 'me', { t: 'end' }));
  assert.equal(tr.phase, 'done');
  assert.equal(send(m, a, { t: 'end' }), false, 'only practice can call time');
  log('practice records ok');
}
{ // host can call off a starting round; nothing else changes
  const s = newVs('h', 9);
  vsJoin(s, 'h', 'H', {}); vsJoin(s, 'g', 'G', {});
  send(s, 'g', { t: 'ready', on: true });
  assert.ok(send(s, 'h', { t: 'start' }));
  assert.equal(send(s, 'g', { t: 'cancel' }), false, 'only the host cancels');
  vsStep(s, 11);
  assert.equal(s.phase, 'countdown');
  assert.ok(send(s, 'h', { t: 'cancel' }));
  assert.deepEqual([s.phase, s.round, s.racers.g.ready], ['lobby', 0, false]);
  assert.equal(vsInfo(s, 2).open, true, 'the seats are open again');
  send(s, 'g', { t: 'ready', on: true }); send(s, 'h', { t: 'start' }); run2(s, 14);
  assert.equal(send(s, 'h', { t: 'cancel' }), false, 'not once brewing');
  log('cancel ok');
}
{ // quick match: join who's waiting (the fullest lobby), else an empty room; busy and unreachable rooms are skipped
  const i = (phase: VsState['phase'], online: number, open = true) => ({ phase, online, open });
  assert.equal(pickQuick([{ code: 'QM01', info: i('lobby', 0) }, { code: 'QM02', info: i('lobby', 1) }, { code: 'QM03', info: i('lobby', 2) }]), 'QM03');
  assert.equal(pickQuick([{ code: 'QM01', info: null }, { code: 'QM02', info: i('brew', 2, false) }, { code: 'QM03', info: i('lobby', 0) }]), 'QM03');
  assert.equal(pickQuick([{ code: 'QM01', info: i('lobby', 4, false) }]), null);
  // invite links and codes paste the same
  assert.equal(parseCode(' abcd '), 'ABCD');
  assert.equal(parseCode('https://x.dev/?room=k3pq'), 'K3PQ');
  assert.equal(parseCode('https://x.dev/?vs=QM01&y=1'), 'QM01');
  assert.equal(parseCode('https://x.dev/'), '');
  assert.equal(parseCode('ab-cd-ef-gh'), 'ABCDEF');
  log('quick match ok');
}
function run2(s: VsState, secs: number) { for (let t = 0; t < secs - 1e-9; t += 0.2) vsStep(s, 0.2); }
console.log('vs ok');

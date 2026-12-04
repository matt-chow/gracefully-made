import assert from 'node:assert/strict';
import { run } from '../campus/cli.ts';
import { ANCHORS, COLLIDERS, EDGE_PATHS, HANGBOARD, hits, HUB_DOOR, PATHS, PROP_COLLIDERS, STRAY_SPOTS, strayRect, type Pt } from '../shared/campusMap.ts';
import { blocked, distToRect, inRect, ZONES } from '../shared/world.ts';
import { canLease } from '../campus/contractor.ts';
import { shortestPath } from '../campus/graph.ts';
import { BOULDER_CAPACITY, HOLD_THEMES, SETTER_BOOST_MINUTES, TOPROPE_CAPACITY, joinClimbNode, newGym } from '../campus/gym.ts';
import { MUG_TOTAL, absMinute, advanceMinutes, collectMugs, goalWeights, invariants, leaseWing, newCampus, resetRoutes } from '../campus/simulation.ts';

// Lease gating: cash, reputation and prerequisites; locked wings are unreachable on the graph.
{
  const s = newCampus(1);
  assert.equal(shortestPath('cafe_core', 'climbing_gym_ground', (w) => s.leases[w]), null);
  assert.equal(goalWeights(s).climb, 0);
  assert.match(leaseWing(s, 'climbing_gym').msg, /reputation 50/);
  s.reputation = 60;
  assert.match(leaseWing(s, 'climbing_gym').msg, /costs \$1800/);
  assert.match(leaseWing(s, 'library_annex').msg, /Study Wing first/);
  assert.equal(leaseWing(s, 'nope').ok, false);
  s.cash = 2000;
  assert.equal(leaseWing(s, 'climbing_gym').ok, true);
  assert.equal(s.cash, 200);
  assert.equal(s.gym.isUnlocked, true);
  assert.equal(canLease(s, 'climbing_gym').ok, false); // already leased
  assert.deepEqual(shortestPath('cafe_core', 'climbing_gym_ground', (w) => s.leases[w]), ['climbing_gym_ground']);
}

// ClimbNode capacity bounds and the 80/20 boulder / top-rope split.
{
  const g = newGym();
  assert.equal(g.nodes.filter((n) => n.type === 'boulder').length / g.nodes.length, 0.8);
  const total = g.nodes.reduce((a, n) => a + n.capacity, 0);
  for (let id = 0; id < total; id++) assert.ok(joinClimbNode(g, id, id % 5 ? 'boulder' : 'toprope'));
  assert.equal(joinClimbNode(g, 999, 'boulder'), null);
  for (const n of g.nodes) assert.equal(n.occupants.length, n.type === 'boulder' ? BOULDER_CAPACITY : TOPROPE_CAPACITY);
}

// Route setters: freshness reset, every wall rotates colour, temporary traffic boost, and it costs money.
{
  const s = newCampus(2);
  s.cash = 5000; s.reputation = 60;
  assert.equal(resetRoutes(s).ok, false); // gym not leased yet
  leaseWing(s, 'climbing_gym');
  s.gym.setFreshness = 12;
  const before = s.gym.nodes.map((n) => n.holdColorTheme), cash = s.cash;
  const quiet = goalWeights(s).climb;
  assert.equal(resetRoutes(s).ok, true);
  assert.equal(s.gym.setFreshness, 100);
  s.gym.nodes.forEach((n, i) => assert.equal(n.holdColorTheme, HOLD_THEMES[(HOLD_THEMES.indexOf(before[i] as (typeof HOLD_THEMES)[number]) + 1) % HOLD_THEMES.length]));
  assert.ok(s.cash < cash);
  assert.ok(goalWeights(s).climb > quiet);
  s.gym.boostUntil = absMinute(s) + SETTER_BOOST_MINUTES;
  advanceMinutes(s, SETTER_BOOST_MINUTES);
  assert.ok(absMinute(s) >= s.gym.boostUntil); // boost has lapsed
}

// Stray mugs: they appear outside, collection returns them, and mugs are conserved throughout.
{
  const s = newCampus(3);
  s.reputation = 70;
  advanceMinutes(s, 1440 * 2);
  assert.ok(s.stats.served > 0);
  assert.ok(s.strayMugs.length > 0, 'expected some stray mugs after two days');
  for (const m of s.strayMugs) assert.ok(['outdoor_patio', 'sunken_plaza', 'quad_kiosk'].includes(m.at));
  const stray = s.strayMugs.length, stock = s.mugStock;
  assert.equal(collectMugs(s).ok, true);
  assert.equal(s.strayMugs.length, 0);
  assert.equal(s.mugStock, stock + stray);
  assert.equal(s.stats.mugsCollected, stray);
  assert.equal(s.mugStock + s.patrons.filter((p) => p.mug).length, MUG_TOTAL);
}

// Multi-hour idle stability: a week with every wing open and no player input stays consistent and never wedges.
{
  const s = newCampus(4);
  s.cash = 10_000; s.reputation = 80;
  for (const w of ['boardgame_wing', 'study_wing', 'library_annex', 'climbing_gym']) assert.equal(leaseWing(s, w).ok, true);
  for (let h = 0; h < 24 * 7; h++) {
    advanceMinutes(s, 60);
    assert.deepEqual(invariants(s), [], `hour ${h}`);
  }
  assert.ok(s.stats.departures > 1000 && s.stats.climbs > 0);
  assert.ok(s.patrons.every((p) => p.age <= 420), 'nobody stuck on campus');
}

// Determinism: same seed, same actions → identical state.
{
  const play = () => { const s = newCampus(9); s.cash = 3000; s.reputation = 60; leaseWing(s, 'climbing_gym'); advanceMinutes(s, 600); return JSON.stringify(s); };
  assert.equal(play(), play());
}

// CLI dispatch.
{
  assert.match(run('status'), /Day 1 \(Mon\) 07:00/);
  assert.match(run('tick 90'), /08:30/);
  assert.match(run('tick 0'), /usage/);
  assert.match(run('lease climbing_gym'), /reputation/);
  assert.match(run('post-flyer exam_fuel'), /Pinned/);
  assert.match(run('post-flyer confetti'), /unknown flyer/);
  assert.match(run('clean-gym'), /not leased/);
  assert.match(run('collect-mugs'), /mug/);
  assert.match(run('sim-day'), /Day 2/);
  assert.match(run('dance'), /unknown command/);
}

// Campus map: walks never cut through walls, and every outdoor spot is reachable from the hub doors on foot.
{
  const z = ZONES.street;
  const cross = (a: Pt, b: Pt, c: Pt, d: Pt) => {
    const o = (p: Pt, q: Pt, r: Pt) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
    return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
  };
  for (const [k, pts] of Object.entries(EDGE_PATHS)) for (let i = 1; i < pts!.length; i++)
    for (const col of COLLIDERS) for (let j = 0; j < col.pts.length - (col.closed ? 0 : 1); j++)
      assert.ok(!cross(pts![i - 1], pts![i], col.pts[j], col.pts[(j + 1) % col.pts.length]), `${k} leg ${i} crosses a wall`);
  const G = 0.5, key = (x: number, y: number) => `${x},${y}`;
  const start = { x: HUB_DOOR.x, y: HUB_DOOR.y + 1 }, seen = new Set([key(start.x, start.y)]), queue = [start];
  assert.ok(!blocked(z, [], start.x, start.y), 'café exit spawn is clear');
  for (let q = 0; q < queue.length; q++) for (const [dx, dy] of [[G, 0], [-G, 0], [0, G], [0, -G]]) {
    const n = { x: queue[q].x + dx, y: queue[q].y + dy };
    if (!seen.has(key(n.x, n.y)) && !blocked(z, [], n.x, n.y)) { seen.add(key(n.x, n.y)); queue.push(n); }
  }
  const reach = (p: Pt) => queue.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 1.2);
  for (const id of ['outdoor_patio', 'sunken_plaza', 'quad_kiosk', 'brutalist_hall_shell', 'glass_pavilion_shell'] as const) assert.ok(reach(ANCHORS[id]), `${id} reachable`);
  const door = z.exits[0].r;
  assert.ok(queue.some((q) => inRect(door, q.x, q.y, 0.3)), 'hub doors reachable');
  assert.ok(blocked(z, [], 17, 15) && blocked(z, [], 80, 15) && blocked(z, [], 50, 54), 'buildings are solid');
  for (const p of PATHS) for (let i = 1; i < p.pts.length; i++) for (let f = 0; f < 1; f += 0.1) { // props leave the walks clear
    const a = p.pts[i - 1], b = p.pts[i], x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f;
    assert.ok(!PROP_COLLIDERS.some((c) => hits(c, x, y, 0.45)), `prop on the walk at ${x.toFixed(1)},${y.toFixed(1)}`);
  }
  for (const i of STRAY_SPOTS.keys()) assert.ok(queue.some((q) => distToRect(strayRect(i), q.x, q.y) < 0.85), `stray spot ${i} reachable`);
  assert.ok(reach(HANGBOARD), 'hangboard reachable');
}

console.log('campus ok');

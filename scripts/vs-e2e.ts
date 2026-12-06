// End-to-end Barista VS over real sockets against a running worker (`npm run dev:worker`):
//   node scripts/vs-e2e.ts [ws://localhost:8787]
// Three clients race a 1-minute round: prep blocks crafting, duplicate/stale/unauthorised messages are ignored,
// a dropped client pauses everyone and resumes on reconnect, a client that stays away is played past,
// a newcomer is refused mid-series, and the round ends on the server's deadline.
import assert from 'node:assert/strict';
import { STATIONS } from '../shared/cafe.ts';
import type { VsMsg, VsServerMsg, VsState } from '../shared/vs.ts';

const BASE = process.argv[2] ?? 'ws://localhost:8787';
const CODE = 'E2E' + Math.random().toString(36).slice(2, 5).toUpperCase();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now(), log = (m: string) => console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(5)}s  ${m}`);

class Client {
  ws!: WebSocket; s: VsState | null = null; full: string | null = null; q = 0; id: string; name: string;
  constructor(id: string, name: string) { this.id = id; this.name = name; } // node strips types only: no parameter properties
  open() {
    return new Promise<this>((ok, bad) => {
      this.ws = new WebSocket(`${BASE}/ws/vs/${CODE}`);
      this.ws.onopen = () => this.send({ t: 'hello', id: this.id, name: this.name, look: {} as never });
      this.ws.onmessage = (e) => {
        const m = JSON.parse(e.data as string) as VsServerMsg;
        if (m.t === 'welcome' || m.t === 's') { this.s = m.s; ok(this); }
        if (m.t === 'full') { this.full = m.msg; ok(this); }
      };
      this.ws.onerror = () => bad(new Error(`${this.name}: socket error (is the worker running at ${BASE}?)`));
    });
  }
  send(m: VsMsg) { this.ws.send(JSON.stringify(m)); }
  close() { this.ws.close(); }
  get me() { return this.s!.racers[this.id]; }
  async until(what: string, ok: (s: VsState) => boolean, ms = 20000) {
    const end = Date.now() + ms;
    while (!(this.s && ok(this.s))) { if (Date.now() > end) throw new Error(`${this.name}: timed out waiting for ${what} (phase ${this.s?.phase})`); await sleep(50); }
    log(`${this.name} sees ${what}`);
  }
  /** Walk to a station's front edge and press use. */
  use(kind: string, q = ++this.q) {
    const r = STATIONS.find((x) => x.kind === kind && x.r.y < 5)!.r;
    this.send({ t: 'pos', x: r.x + r.w / 2, y: 2.4, dir: 3, moving: false });
    this.send({ t: 'use', r: this.s!.round, q });
  }
}

const a = await new Client('e2ehostaaaa1', 'Ada').open();
const b = await new Client('e2eracerbbb2', 'Bo').open();
const c = await new Client('e2eracerccc3', 'Cy').open();
await a.until('three racers', (s) => Object.keys(s.racers).length === 3);
assert.equal(a.s!.host, a.id);

// only the host sets rules; settings changes clear readiness
b.send({ t: 'cfg', cfg: { mins: 5 } });
a.send({ t: 'cfg', cfg: { mins: 1, preset: 'beginner' } });
await a.until('1-minute beginner rules', (s) => s.cfg.mins === 1 && s.cfg.preset === 'beginner');
a.send({ t: 'start' }); // nobody's ready yet: ignored
await sleep(400);
assert.equal(a.s!.phase, 'lobby', 'start needs everyone ready');
b.send({ t: 'ready', on: true }); c.send({ t: 'ready', on: true });
await a.until('everyone ready', (s) => s.racers[b.id].ready && s.racers[c.id].ready);
b.send({ t: 'start' }); // not the host
await sleep(400);
assert.equal(a.s!.phase, 'lobby', 'only the host starts');
a.send({ t: 'start' });
await a.until('prep', (s) => s.phase === 'prep');
const bars = Object.values(a.s!.racers).map((r) => r.bar).sort();
assert.deepEqual(bars, [0, 1, 2], 'every racer has their own bar');
for (const x of [a, b, c]) assert.equal(x.me.cafe.vs!.tickets.length, 3, 'three opening tickets each');

// a latecomer can't take a seat mid-series
const d = await new Client('e2elateddd4', 'Di').open();
assert.match(d.full ?? '', /under way/);
log(`late joiner refused: "${d.full}"`);

// prep: walking only
a.use('cups');
await sleep(500);
assert.equal(a.me.cafe.players[a.id].held, null, 'no crafting in prep');

await a.until('brew', (s) => s.phase === 'brew', 20000);
a.use('cups', 100);
await a.until('a cup in hand', (s) => s.racers[a.id].cafe.players[a.id].held?.k === 'cup');
a.use('trash', 100); // replayed sequence number: ignored
await sleep(400);
assert.equal(a.me.cafe.players[a.id].held?.k, 'cup', 'duplicate action ignored');
a.send({ t: 'use', r: a.s!.round - 1, q: 200 }); // stale round
await sleep(300);
assert.equal(a.me.cafe.players[a.id].held?.k, 'cup', 'stale round ignored');
a.q = 100;
a.use('trash');
await a.until('the cup binned and counted', (s) => s.racers[a.id].cafe.vs!.discards === 1 && !s.racers[a.id].cafe.players[a.id].held);

// a drop pauses everyone; a reconnect resumes after a short countdown
const left = a.s!.left;
c.close();
await a.until('paused for Cy', (s) => s.phase === 'paused');
await sleep(2000);
assert.ok(Math.abs(a.s!.left - left) < 0.8, 'the round clock froze while paused');
await c.open();
await a.until('resume countdown', (s) => s.phase === 'resume');
await a.until('brewing again', (s) => s.phase === 'brew');
const budget = a.s!.pause!.budget;
log(`pause budget left: ${budget.toFixed(1)} s`);

// gone for good: after the 15 s recovery window the others play on without them
c.close();
await a.until('paused again', (s) => s.phase === 'paused');
await a.until('played past Cy', (s) => s.phase === 'resume' || s.phase === 'brew', 20000);
await a.until('brewing without Cy', (s) => s.phase === 'brew' && !!s.racers[c.id].gone);

// the deadline is the server's: the round ends on its own and records everyone
await a.until('the final whistle', (s) => s.phase === 'done', 70000);
const round = a.s!.rounds.at(-1)!;
assert.equal(round.lines.length, 3);
a.use('cups', 999);
await sleep(400);
assert.equal(a.s!.phase, 'done', 'nothing happens after time');
log(`standings: ${round.lines.map((l) => `${l.place}. ${l.name} ${l.served}/${l.points}`).join(' · ')}  winners: ${round.winners.join(', ')}`);
for (const x of [a, b, d]) x.close();
log('vs e2e ok');
process.exit(0);

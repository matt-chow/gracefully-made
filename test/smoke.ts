// Live check against `wrangler dev` (or a deployed URL): node test/smoke.ts [ws://localhost:8787]
import assert from 'node:assert/strict';

const base = process.argv[2] ?? 'ws://localhost:8787';
const code = 'T' + Math.random().toString(36).slice(2, 5).toUpperCase();

function client(id: string, room = code) {
  const ws = new WebSocket(`${base}/ws/${room}`);
  const msgs: any[] = [];
  const next = (t: string) => new Promise<any>((res, rej) => {
    const hit = msgs.find((m) => m.t === t);
    if (hit) return res(hit);
    const to = setTimeout(() => rej(new Error(`timeout waiting for ${t}`)), 5000);
    ws.addEventListener('message', function on(e) {
      const m = JSON.parse(e.data as string);
      if (m.t === t) { clearTimeout(to); ws.removeEventListener('message', on); res(m); }
    });
  });
  ws.addEventListener('message', (e) => msgs.push(JSON.parse(e.data as string)));
  const ready = new Promise((r, rej) => { ws.addEventListener('open', r); setTimeout(() => rej(new Error('timeout opening socket')), 8000); });
  const send = (m: object) => ws.send(JSON.stringify(m));
  return { ws, msgs, next, ready, send, hello: async () => { await ready; send({ t: 'hello', id, name: id, look: {} }); return next('welcome'); } };
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const a = client('playeraaa');
await a.hello();
const b = client('playerbbb');
await b.hello();
const c = client('playerccc');
await c.ready;
c.send({ t: 'hello', id: 'playerccc', name: 'c', look: {} });
await c.next('full');

a.send({ t: 'pos', x: 7, y: 8, zone: 'cafe', dir: 2, moving: true });
const p = await b.next('p');
assert.equal(p.x, 7);

// emotes relay to the other player (and only known emotes)
a.send({ t: 'emote', k: 'rm -rf' });
a.send({ t: 'emote', k: '👋' });
const em = await b.next('emote');
assert.deepEqual([em.id, em.k], ['playeraaa', '👋']);

// seating is shared: once a sits, b can't take the same seat; the facade and wall decor sync to both
const s0 = (await b.next('s')).s;
const seat = { x: s0.furniture[0].x - 0.65, y: s0.furniture[0].y + 0.5 };
a.send({ t: 'pos', ...seat, zone: 'cafe', dir: 2, moving: false });
await wait(300);
a.send({ t: 'sit', key: '1:0' });
a.send({ t: 'facade', k: 'awning', v: 2 });
a.send({ t: 'place', kind: 'framePrint', x: 8, y: 0, zone: 'cafe' });
await wait(1200);
b.send({ t: 'pos', ...seat, zone: 'cafe', dir: 2, moving: false });
await wait(300);
b.send({ t: 'sit', key: '1:0' });
await wait(1200);
b.msgs.length = 0;
const s1 = (await b.next('s')).s;
assert.equal(s1.players.playeraaa.seat, '1:0');
assert.notEqual(s1.players.playerbbb.seat, '1:0');
assert.equal(s1.facade.awning, 2);
assert.ok(s1.furniture.some((f: any) => f.kind === 'framePrint' && f.y === 0));
a.send({ t: 'pos', x: 7, y: 8, zone: 'cafe', dir: 2, moving: true }); // standing up frees the seat

a.ws.close(); b.ws.close();
await wait(1500);
const a2 = client('playeraaa');
const w = await a2.hello();
assert.equal(w.s.players.playeraaa.zone, 'cafe');
assert.equal(w.s.players.playeraaa.x, 7);
assert.equal(w.s.players.playerbbb.online, false);
a2.ws.close();

// lowercase "test" is the sandbox room; reset wipes it and re-welcomes everyone
const t = client('playertst', 'test');
await t.hello();
const st = await t.next('s');
assert.equal(st.s.money, 999_999);
assert.equal(st.s.test, true);
t.send({ t: 'reset' });
const fresh = (await new Promise<any>((res) => t.ws.addEventListener('message', (e) => { const m = JSON.parse(e.data as string); if (m.t === 'welcome') res(m); })));
assert.deepEqual([fresh.s.test, fresh.s.upgrades, fresh.s.players.playertst.zone], [true, [], 'street']);
t.ws.close();
console.log(`smoke ok (room ${code})`);
process.exit(0);

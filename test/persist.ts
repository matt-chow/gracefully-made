// Persistence across a full server restart: node test/persist.ts write|check CODE [ws://localhost:8787]
import assert from 'node:assert/strict';

const [mode, code, base = 'ws://localhost:8787'] = process.argv.slice(2);

function join(id: string) {
  const ws = new WebSocket(`${base}/ws/${code}`);
  return new Promise<{ ws: WebSocket; s: any; send: (m: object) => void }>((res, rej) => {
    setTimeout(() => rej(new Error('timeout')), 5000);
    ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', id, name: id, look: {} })));
    ws.addEventListener('message', (e) => {
      const m = JSON.parse(e.data as string);
      if (m.t === 'welcome') res({ ws, s: m.s, send: (x) => ws.send(JSON.stringify(x)) });
    });
  });
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const a = await join('persistaaa');
const b = await join('persistbbb');
if (mode === 'write') {
  a.send({ t: 'pos', x: 12, y: 9, zone: 'cafe', dir: 1, moving: false });
  b.send({ t: 'pos', x: 30, y: 7.5, zone: 'street', dir: 0, moving: false });
  a.send({ t: 'order', item: 'milk' });
  a.send({ t: 'place', kind: 'plant', x: 11, y: 7.5, zone: 'cafe' });
  a.send({ t: 'facade', k: 'paint', v: 1 });
  await wait(500);
  a.ws.close(); b.ws.close();
  await wait(1000);
  console.log(`wrote room ${code}`);
} else {
  const s = a.s;
  assert.equal(s.money, 30 - 6 - 15, 'money survived');
  assert.ok(s.furniture.some((f: any) => f.kind === 'plant' && f.x === 11), 'placed furniture survived');
  assert.equal(s.deliveries.length + s.boxes.length, 1, 'pending delivery survived');
  assert.equal(s.facade.paint, 1, 'storefront look survived');
  assert.deepEqual([s.players.persistaaa.x, s.players.persistaaa.zone], [12, 'cafe']);
  assert.deepEqual([s.players.persistbbb.x, s.players.persistbbb.zone], [30, 'street']);
  a.ws.close(); b.ws.close();
  console.log(`persist ok (room ${code})`);
}
process.exit(0);

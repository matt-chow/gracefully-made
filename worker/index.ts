import { DurableObject } from 'cloudflare:workers';
import { act, capOf, join, reset, step, type Fx } from '../shared/sim.ts';
import { cleanTitle, EMOTES, loadState, ROOM_RE, type ClientMsg, type ServerMsg, type State } from '../shared/state.ts';
import { tidyFurniture } from '../shared/shop.ts';
import { VsRoom } from './vsRoom.ts';

export { VsRoom };

interface Env { CAFE_ROOM: DurableObjectNamespace<CafeRoom>; VS_ROOM: DurableObjectNamespace<VsRoom> }

const TICK_MS = 200;
const SAVE_EVERY = 25; // ticks (~5s)
const ID_RE = /^[a-z0-9]{6,24}$/i;

export default {
  async fetch(req: Request, env: Env) {
    // /ws/CODE is a co-op café, /ws/vs/CODE a Barista VS room: separate namespaces, so the same code never collides
    const m = new URL(req.url).pathname.match(/^\/ws\/(vs\/)?([A-Za-z0-9]+)$/);
    const code = m?.[2].toUpperCase();
    if (!code || !ROOM_RE.test(code)) return new Response('Not found', { status: 404 });
    const info = new URL(req.url).searchParams.has('info'); // GET /ws/[vs/]CODE?info: the lobby asks who's in
    if (!info && req.headers.get('Upgrade') !== 'websocket') return new Response('Expected websocket', { status: 426 });
    if (m![1]) return env.VS_ROOM.get(env.VS_ROOM.idFromName(code)).fetch(req);
    return env.CAFE_ROOM.get(env.CAFE_ROOM.idFromName(code)).fetch(req);
  },
} satisfies ExportedHandler<Env>;

const idOf = (ws: WebSocket): string | undefined => (ws.deserializeAttachment() as { id?: string } | null)?.id;
const send = (ws: WebSocket, m: ServerMsg) => { try { ws.send(JSON.stringify(m)); } catch { /* socket already gone */ } };

/** One café per room code. State lives in memory while anyone is connected and is snapshotted to SQLite. */
export class CafeRoom extends DurableObject<Env> {
  s: State;
  timer: ReturnType<typeof setInterval> | null = null;
  ticks = 0;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
    const row = ctx.storage.sql.exec<{ v: string }>('SELECT v FROM kv WHERE k = ?', 'state').toArray()[0];
    this.s = loadState(row ? JSON.parse(row.v) : null);
    tidyFurniture(this.s);
    const live = new Set(ctx.getWebSockets().map(idOf));
    for (const [id, p] of Object.entries(this.s.players)) p.online = live.has(id);
    if (live.size) this.start(); // woke with sockets still attached
  }

  async fetch(req: Request) {
    const q = new URL(req.url).searchParams;
    if (q.has('info')) {
      // open sockets only, never the asker's own: a tab that just went back to the menu would otherwise count itself
      const me = q.get('me'), live = [...new Set(this.ctx.getWebSockets().filter((w) => w.readyState === WebSocket.OPEN).map(idOf))].filter((i): i is string => !!i && i !== me);
      return Response.json({ online: live.length, cap: capOf(this.s), title: this.s.title ?? '', names: live.map((i) => this.s.players[i]?.name ?? 'Barista') },
        { headers: { 'cache-control': 'no-store' } });
    }
    if (new URL(req.url).pathname.toUpperCase() === '/WS/TEST') this.s.test = true;
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
    if (typeof data !== 'string' || data.length > 4000) return;
    let m: ClientMsg;
    try { m = JSON.parse(data); } catch { return; }
    if (m?.t === 'hello') return this.hello(ws, m);
    const id = idOf(ws);
    if (!id) return;
    if (m.t === 'reset') return this.reset();
    if (m.t === 'emote') { if (EMOTES.includes(m.k)) this.broadcast({ t: 'emote', id, k: m.k }, ws); return; } // cosmetic relay, not saved
    const fx: Fx = { toasts: [] };
    act(this.s, id, m, fx);
    if (m.t === 'pos') {
      const p = this.s.players[id];
      this.broadcast({ t: 'p', id, x: p.x, y: p.y, zone: p.zone, dir: p.dir, moving: !!m.moving }, ws);
    } else this.flush(fx);
  }

  hello(ws: WebSocket, m: Extract<ClientMsg, { t: 'hello' }>) {
    if (typeof m.id !== 'string' || !ID_RE.test(m.id)) return ws.close(1008, 'bad id');
    const others = this.ctx.getWebSockets().filter((w) => w !== ws);
    for (const w of others) if (idOf(w) === m.id) w.close(4001, 'replaced by reconnect');
    if (!Object.keys(this.s.players).length) { // whoever opens a new room sizes and names it
      if (typeof m.cap === 'number') this.s.cap = capOf({ cap: m.cap });
      if (cleanTitle(m.title)) this.s.title = cleanTitle(m.title);
    }
    const ids = new Set(others.map(idOf).filter((i) => i && i !== m.id));
    if (ids.size >= capOf(this.s)) {
      send(ws, { t: 'full', cap: capOf(this.s) });
      return ws.close(4000, 'room full');
    }
    ws.serializeAttachment({ id: m.id });
    join(this.s, m.id, m.name, m.look);
    send(ws, { t: 'welcome', id: m.id, s: this.s });
    this.start();
  }

  webSocketClose(ws: WebSocket, code: number, reason: string) {
    try { ws.close(code, reason); } catch { /* already closed */ }
    this.left(ws);
  }

  webSocketError(ws: WebSocket) {
    this.left(ws);
  }

  left(ws: WebSocket) {
    const id = idOf(ws);
    const rest = this.ctx.getWebSockets().filter((w) => w !== ws && w.readyState === WebSocket.OPEN);
    if (id && this.s.players[id] && !rest.some((w) => idOf(w) === id)) this.s.players[id].online = false;
    if (!rest.length) {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
    }
    this.save();
  }

  /** Any player can wipe the room (the client confirms first). Everyone gets a fresh welcome. */
  reset() {
    this.s = reset(this.s);
    this.save();
    for (const w of this.ctx.getWebSockets()) {
      const id = idOf(w);
      if (id) send(w, { t: 'welcome', id, s: this.s });
    }
    this.broadcast({ t: 'toast', msg: 'Café progress was reset. Fresh start!' });
  }

  start() {
    this.timer ??= setInterval(() => this.tick(), TICK_MS);
  }

  tick() {
    const fx: Fx = { toasts: [] };
    step(this.s, TICK_MS / 1000, fx);
    this.flush(fx);
    if (++this.ticks % SAVE_EVERY === 0) this.save();
  }

  flush(fx: Fx) {
    this.broadcast({ t: 's', s: this.s });
    for (const msg of fx.toasts) this.broadcast({ t: 'toast', msg });
  }

  broadcast(m: ServerMsg, except?: WebSocket) {
    const json = JSON.stringify(m);
    for (const w of this.ctx.getWebSockets()) if (w !== except && idOf(w)) try { w.send(json); } catch { /* closing */ }
  }

  save() {
    this.ctx.storage.sql.exec('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', 'state', JSON.stringify(this.s));
  }
}

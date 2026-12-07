import { DurableObject } from 'cloudflare:workers';
import { newVs, QUICK_CHAT, VS_EMOTES, vsAct, vsInfo, vsJoin, vsLeave, vsStep, type VsMsg, type VsServerMsg, type VsState } from '../shared/vs.ts';

const TICK_MS = 200;
const SAVE_EVERY = 25; // ticks (~5s); phase changes save at once
const EXPIRE_MS = 30 * 60_000; // a room nobody is in is wiped after this
const ID_RE = /^[a-z0-9]{6,24}$/i;
const idOf = (ws: WebSocket): string | undefined => (ws.deserializeAttachment() as { id?: string } | null)?.id;
const send = (ws: WebSocket, m: VsServerMsg) => { try { ws.send(JSON.stringify(m)); } catch { /* socket already gone */ } };

/** One Barista VS room per code: its own namespace and storage, so co-op cafés never see it.
 *  The match clock is real elapsed time, advanced on every tick and before every action, so the deadline holds
 *  however messages arrive. */
export class VsRoom extends DurableObject {
  s: VsState;
  timer: ReturnType<typeof setInterval> | null = null;
  ticks = 0;
  last = Date.now();
  /** Last action number per racer: replays and duplicates are refused. Reset on hello (a new page counts from 0). */
  seen = new Map<string, number>();
  chat = new Map<string, number[]>();

  constructor(ctx: DurableObjectState, env: unknown) {
    super(ctx, env as never);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
    const row = ctx.storage.sql.exec<{ v: string }>('SELECT v FROM kv WHERE k = ?', 'vs').toArray()[0];
    this.s = row ? JSON.parse(row.v) : newVs('', (Math.random() * 2 ** 32) >>> 0);
    const live = new Set(ctx.getWebSockets().map(idOf));
    for (const [id, r] of Object.entries(this.s.racers)) r.online = live.has(id);
    if (live.size) this.start();
  }

  async fetch(req: Request) {
    if (new URL(req.url).searchParams.has('info')) {
      const online = new Set(this.ctx.getWebSockets().filter((w) => w.readyState === WebSocket.OPEN).map(idOf).filter((i) => i && this.s.racers[i])).size;
      return Response.json(vsInfo(this.s, online), { headers: { 'cache-control': 'no-store' } });
    }
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  /** Bring the match up to now. A gap with nobody connected (hibernation) is capped: the room was paused anyway. */
  advance() {
    const now = Date.now(), dt = Math.min(1, (now - this.last) / 1000);
    this.last = now;
    const phase = this.s.phase;
    vsStep(this.s, dt);
    if (this.s.phase !== phase) this.save();
  }

  webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
    if (typeof data !== 'string' || data.length > 4000) return;
    let m: VsMsg;
    try { m = JSON.parse(data); } catch { return; }
    if (m?.t === 'hello') return this.hello(ws, m);
    const id = idOf(ws);
    if (!id) return;
    this.advance();
    if (m.t === 'emote') return this.emote(id, m.k);
    const phase = this.s.phase, round = this.s.round;
    if (!vsAct(this.s, id, m, this.seen)) return;
    if (m.t === 'pos') {
      const p = this.s.racers[id].cafe.players[id];
      return this.broadcast({ t: 'p', id, x: p.x, y: p.y, dir: p.dir, moving: !!m.moving }, ws);
    }
    if (this.s.phase !== phase || this.s.round !== round || m.t === 'cfg') this.save();
    this.flush();
  }

  /** Emotes and preset messages are relayed, never saved: at most 4 in 8 s per racer. */
  emote(id: string, k: unknown) {
    if (typeof k !== 'string' || !(VS_EMOTES.includes(k) || QUICK_CHAT.includes(k))) return;
    const now = Date.now(), recent = (this.chat.get(id) ?? []).filter((t) => now - t < 8000);
    if (recent.length >= 4) return;
    this.chat.set(id, [...recent, now]);
    this.broadcast({ t: 'emote', id, k });
  }

  hello(ws: WebSocket, m: Extract<VsMsg, { t: 'hello' }>) {
    if (typeof m.id !== 'string' || !ID_RE.test(m.id)) return ws.close(1008, 'bad id');
    for (const w of this.ctx.getWebSockets()) if (w !== ws && idOf(w) === m.id) w.close(4001, 'replaced by reconnect');
    this.advance();
    if (!this.s.host) this.s.host = m.id;
    const err = vsJoin(this.s, m.id, m.name, m.look);
    if (err) { // full or mid-match: stay and watch; a hello sent again takes a seat once one opens
      ws.serializeAttachment({ id: m.id });
      send(ws, { t: 'full', msg: err });
      send(ws, { t: 'welcome', id: m.id, s: this.s });
      return this.start();
    }
    ws.serializeAttachment({ id: m.id });
    this.seen.delete(m.id);
    this.ctx.storage.deleteAlarm();
    send(ws, { t: 'welcome', id: m.id, s: this.s });
    this.flush();
    this.save();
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
    this.advance();
    if (id && !rest.some((w) => idOf(w) === id)) vsLeave(this.s, id);
    this.flush();
    if (!rest.length) {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
      this.ctx.storage.setAlarm(Date.now() + EXPIRE_MS);
    }
    this.save();
  }

  /** Abandoned: nobody came back. Forget the room so the code starts fresh. */
  async alarm() {
    if (this.ctx.getWebSockets().length) return;
    await this.ctx.storage.deleteAll();
    this.s = newVs('', (Math.random() * 2 ** 32) >>> 0);
  }

  start() {
    this.last = Date.now();
    this.timer ??= setInterval(() => this.tick(), TICK_MS);
  }

  tick() {
    this.advance();
    this.flush();
    if (++this.ticks % SAVE_EVERY === 0) this.save();
  }

  flush() {
    this.broadcast({ t: 's', s: this.s });
  }

  broadcast(m: VsServerMsg, except?: WebSocket) {
    const json = JSON.stringify(m);
    for (const w of this.ctx.getWebSockets()) if (w !== except && idOf(w)) try { w.send(json); } catch { /* closing */ }
  }

  save() {
    this.ctx.storage.sql.exec('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', 'vs', JSON.stringify(this.s));
  }
}

import { act, join, reset, step, type Fx } from '../shared/sim.ts';
import { pauseOpen } from './pause.ts';
import { loadState, type ClientMsg, type ServerMsg } from '../shared/state.ts';
import { tidyFurniture } from '../shared/shop.ts';
import { THEMED, type Themed } from '../shared/world.ts';

// Singleplayer: worker/index.ts's CafeRoom, run in the page and saved to localStorage. Same shape as net.ts's connect().
const KEY = 'gm.solo';
const DEV_UNLOCK = import.meta.env.DEV && new URLSearchParams(location.search).has('unlock'); // read at load: the app strips the query later
const TICK_MS = 200;
const SAVE_EVERY = 25; // ticks (~5s)

export function connectSolo(hello: () => ClientMsg, onMsg: (m: ServerMsg) => void) {
  let s = loadState(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  tidyFurniture(s);
  // dev: ?unlock opens every room, with its job waiting at the first step
  if (DEV_UNLOCK)
    for (const z of Object.keys(THEMED) as Themed[]) { if (!s.upgrades.includes(`zone:${z}`)) s.upgrades.push(`zone:${z}`); (s.jobs ??= {})[z] = { step: 0, due: 0 }; }
  for (const p of Object.values(s.players)) p.online = false;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* quota: keep playing, last save stands */ } };
  // the server hands out fresh JSON every update; cloning keeps the client from aliasing live sim state
  const out = (m: ServerMsg) => onMsg(structuredClone(m));
  const flush = (fx: Fx) => { out({ t: 's', s }); for (const msg of fx.toasts) out({ t: 'toast', msg }); };

  const h = hello();
  if (h.t !== 'hello') throw new Error('solo: first message must be hello');
  const id = h.id;
  setTimeout(() => { join(s, id, h.name, h.look); out({ t: 'welcome', id, s }); }); // async, like a socket

  let ticks = 0;
  setInterval(() => {
    if (pauseOpen()) return; // the pause menu really stops a solo café
    const fx: Fx = { toasts: [] };
    step(s, TICK_MS / 1000, fx);
    flush(fx);
    if (++ticks % SAVE_EVERY === 0) save();
  }, TICK_MS);
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  return (m: ClientMsg) => {
    if (m.t === 'reset') {
      s = reset(s);
      save();
      out({ t: 'welcome', id, s });
      out({ t: 'toast', msg: 'Café progress was reset. Fresh start!' });
      return;
    }
    if (m.t === 'hello' || m.t === 'emote') return; // emotes are only relayed to other players
    const fx: Fx = { toasts: [] };
    act(s, id, m, fx);
    if (m.t !== 'pos') flush(fx);
  };
}

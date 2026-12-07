import type { ClientMsg, ServerMsg } from '../shared/state.ts';

const GIVE_UP_HINT = 4; // failed tries before the banner offers a way out

/** Connection banner (index.html #net): what's wrong, and after a few failed tries a way back to the menu. */
function banner(msg: string, menu: boolean) {
  const el = document.getElementById('net');
  if (!el) return;
  el.classList.toggle('hidden', !msg);
  document.getElementById('net-msg')!.textContent = msg;
  const b = document.getElementById('net-menu')!;
  b.classList.toggle('hidden', !menu);
  b.onclick = () => location.assign(location.pathname);
}

/** Keeps one socket to the room open, re-sending `hello` after every reconnect. `code` may carry a namespace: `vs/ABCD` reaches a Barista VS room. */
export function connect<C = ClientMsg, S = ServerMsg>(code: string, hello: () => C, onMsg: (m: S) => void, onStatus: (s: string) => void) {
  let ws: WebSocket;
  let retry = 500, tries = 0;
  let stopped = false;

  const open = () => {
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${code}`);
    ws.onopen = () => { retry = 500; tries = 0; onStatus(''); banner('', false); ws.send(JSON.stringify(hello())); };
    ws.onmessage = (e) => onMsg(JSON.parse(e.data));
    ws.onclose = (e) => {
      if (e.code === 4000 || e.code === 4001) stopped = true; // room full / replaced by another tab
      if (e.code === 4001) banner('This café is open in another tab.', true);
      if (stopped) return;
      tries++;
      onStatus('Reconnecting…');
      banner(`Connection lost. Reconnecting (try ${tries})…`, tries >= GIVE_UP_HINT);
      setTimeout(open, retry);
      retry = Math.min(retry * 2, 5000);
    };
  };
  open();
  // leave cleanly so the room frees the seat now, not when the socket times out
  addEventListener('pagehide', () => { stopped = true; ws.close(1000, 'left'); });

  const send = (m: C) => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m)); };
  return send;
}

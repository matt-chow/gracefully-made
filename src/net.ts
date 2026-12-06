import type { ClientMsg, ServerMsg } from '../shared/state.ts';

/** Keeps one socket to the room open, re-sending `hello` after every reconnect. `code` may carry a namespace: `vs/ABCD` reaches a Barista VS room. */
export function connect<C = ClientMsg, S = ServerMsg>(code: string, hello: () => C, onMsg: (m: S) => void, onStatus: (s: string) => void) {
  let ws: WebSocket;
  let retry = 500;
  let stopped = false;

  const open = () => {
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${code}`);
    ws.onopen = () => { retry = 500; onStatus(''); ws.send(JSON.stringify(hello())); };
    ws.onmessage = (e) => onMsg(JSON.parse(e.data));
    ws.onclose = (e) => {
      if (e.code === 4000 || e.code === 4001) stopped = true; // room full / replaced by another tab
      if (stopped) return;
      onStatus('Reconnecting…');
      setTimeout(open, retry);
      retry = Math.min(retry * 2, 5000);
    };
  };
  open();

  return (m: C) => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m)); };
}

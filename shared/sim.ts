// Authoritative simulation. Pure functions over State so the DO stays thin and tests can run in Node.
import { cleanLook, cleanName, isNum, type ClientMsg, type State } from './state.ts';
import { ZONES } from './world.ts';

export const MAX_PLAYERS = 2;

/** Side effects the room should broadcast after a tick or action. */
export interface Fx { toasts: string[] }

export function join(s: State, id: string, name: unknown, look: unknown) {
  const p = s.players[id];
  if (p) Object.assign(p, { name: cleanName(name), look: cleanLook(look), online: true });
  else s.players[id] = { name: cleanName(name), look: cleanLook(look), x: 23 + Math.random() * 4, y: 7.6, zone: 'street', dir: 0, online: true };
}

export function step(s: State, dt: number, _fx: Fx) {
  s.time += dt;
}

export function act(s: State, id: string, m: ClientMsg, _fx: Fx) {
  const p = s.players[id];
  if (!p) return;
  if (m.t === 'pos') {
    if (!isNum(m.x) || !isNum(m.y) || !(m.zone in ZONES) || ![0, 1, 2, 3].includes(m.dir)) return;
    const z = ZONES[m.zone];
    p.x = Math.min(Math.max(m.x, 0), z.w);
    p.y = Math.min(Math.max(m.y, 0), z.h);
    p.zone = m.zone;
    p.dir = m.dir;
  }
}

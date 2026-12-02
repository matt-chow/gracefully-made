import type { State, ZoneId } from '../shared/state.ts';
import { ZONES } from '../shared/world.ts';
import { T, type Ctx } from './draw.ts';

/** Ground layer for a zone. Entities are drawn on top by main.ts. */
export function drawGround(c: Ctx, _s: State, zone: ZoneId, _t: number) {
  const z = ZONES[zone];
  c.fillStyle = zone === 'street' ? '#6b6f78' : '#a8784f';
  c.fillRect(0, 0, z.w * T, z.h * T);
  c.fillStyle = '#3b2a22';
  const w = z.walk;
  c.strokeStyle = '#3b2a22';
  c.lineWidth = 4;
  c.strokeRect(w.x * T, w.y * T, w.w * T, w.h * T);
  for (const e of z.exits) c.fillRect(e.r.x * T, e.r.y * T, e.r.w * T, e.r.h * T);
}

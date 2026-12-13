// Prints the per-room art contract tables (docs/v3/ROOMS_ART.md) from the live fixture data, so footprints never drift.
// Usage: node scripts/v3/rooms-contract.ts <block.json>   (block.json: { kind: [heightPx, colour] } from src/cafeView.ts BLOCK)
import fs from 'node:fs';
import { FIXTURES, frontDoor, ZONES } from '../../shared/world.ts';
const BLOCK: Record<string, [number, string]> = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const MATS = new Set(['belayFloor', 'crashMat', 'trainMat', 'loungeRug']);
for (const zone of ['library', 'boardgame', 'lounge', 'gym', 'florist'] as const) {
  const z = ZONES[zone], d = frontDoor(zone);
  console.log(`\n## ${zone}\n\nShell: floor x 1–${z.w - 1}, y 1–${z.h - 1}. Front sill gap (door) at x ${d.x.toFixed(1)}–${(d.x + d.w).toFixed(1)}. No east door.\n`);
  console.log('| Name | Footprint w × h | Height | Placed at (x, y) |\n|---|---|---|---|');
  const seen = new Map<string, { w: number; h: number; flat?: boolean; at: string[] }>();
  for (const f of FIXTURES[zone]) {
    const e = seen.get(f.k) ?? { w: f.w, h: f.h, flat: f.flat, at: [] };
    e.at.push(`${+f.x.toFixed(2)}, ${+f.y.toFixed(2)}`); seen.set(f.k, e);
  }
  for (const [k, e] of seen) {
    const h = e.flat ? 'flat' : `${(BLOCK[k.replace('/r', '')] ?? [16])[0]} px`;
    console.log(`| \`in/f/${k}\` | ${+e.w.toFixed(2)} × ${+e.h.toFixed(2)} | ${h} | ${e.at.join('; ')} |`);
  }
}

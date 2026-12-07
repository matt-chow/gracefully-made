// Overhead zoning plan of the outdoor block, drawn straight from shared/townMap.ts (so it can't drift from the game).
//   node scripts/zoning.mts plan   > docs/iso/zoning.svg     ground, buildings, doors, crossings, props, lamps
//   node scripts/zoning.mts routes > docs/iso/routes.svg     the same, plus walker paths (EDGE_PATHS) and car routes
import { BUILDINGS, CROSSINGS, DOORS, EDGE_PATHS, ROUTES, STREET_GRID, STREET_LIGHTS, STREET_PROPS, STREET_H, STREET_W } from '../shared/townMap.ts';

const S = 16, mode = process.argv[2] ?? 'plan';
const FILL: Record<string, string> = { r: '#3a3d4a', s: '#c9c2b2', p: '#e2c79a', t: '#c9785a', a: '#a39a8a', g: '#8fbf6a', f: '#6b4f35', k: '#55596a', w: '#5aa6d6', B: '#2a2838' };
const LEGEND: [string, string][] = [['r', 'road'], ['s', 'sidewalk'], ['p', 'plaza'], ['t', 'café patio'], ['a', 'alley / courtyard'], ['g', 'grass'], ['f', 'garden bed'], ['k', 'parking'], ['w', 'fountain'], ['B', 'building / background block']];
const out: string[] = [];
const W = STREET_W * S, H = STREET_H * S, LW = 230;
out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W + LW}" height="${H}" font-family="system-ui,sans-serif">`, `<rect width="100%" height="100%" fill="#1f1d2e"/>`);
STREET_GRID.forEach((row, y) => [...row].forEach((c, x) => out.push(`<rect x="${x * S}" y="${y * S}" width="${S}" height="${S}" fill="${FILL[c] ?? '#f0f'}"/>`)));
for (const c of CROSSINGS) out.push(`<rect x="${c.x * S}" y="${c.y * S}" width="${c.w * S}" height="${c.h * S}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 3"/>`);
for (const b of BUILDINGS) {
  out.push(`<rect x="${b.x * S}" y="${b.y * S}" width="${b.w * S}" height="${b.d * S}" fill="${b.wall}" stroke="#141322" stroke-width="2"/>`);
  out.push(`<text x="${(b.x + b.w / 2) * S}" y="${(b.y + b.d / 2) * S}" text-anchor="middle" font-size="12" font-weight="700" fill="#141322">${b.name}</text>`);
  out.push(`<text x="${(b.x + b.w / 2) * S}" y="${(b.y + b.d / 2) * S + 14}" text-anchor="middle" font-size="10" fill="#141322">${b.roof} · ${b.h}px</text>`);
}
for (const d of DOORS) out.push(`<circle cx="${d.x * S}" cy="${d.y * S}" r="5" fill="#ffd34d" stroke="#141322" stroke-width="2"/>`);
for (const p of STREET_PROPS) out.push(`<circle cx="${p.x * S}" cy="${p.y * S}" r="2.5" fill="${p.k.startsWith('tree') ? '#2f6b34' : p.k.startsWith('car') ? '#d0d4e0' : '#141322'}"/>`);
for (const l of STREET_LIGHTS) out.push(`<circle cx="${l.x * S}" cy="${l.y * S}" r="${l.r * S}" fill="${l.color}" opacity="0.12"/>`);
if (mode === 'routes') {
  for (const r of ROUTES) out.push(`<polyline points="${(r.loop ? [...r.pts, r.pts[0]] : r.pts).map((p) => `${p.x * S},${p.y * S}`).join(' ')}" fill="none" stroke="#ff6b5a" stroke-width="1.5" opacity="0.6"/>`);
  for (const [k, pts] of Object.entries(EDGE_PATHS)) {
    out.push(`<polyline points="${pts!.map((p) => `${p.x * S},${p.y * S}`).join(' ')}" fill="none" stroke="#b9a8ff" stroke-width="3" stroke-linejoin="round"/>`);
    const m = pts![Math.floor(pts!.length / 2)];
    out.push(`<text x="${m.x * S + 4}" y="${m.y * S - 4}" font-size="9" fill="#fff" stroke="#141322" stroke-width="2.5" paint-order="stroke">${k.replace('|', ' → ')}</text>`);
  }
}
const lx = W + 16;
out.push(`<text x="${lx}" y="28" font-size="15" font-weight="700" fill="#f4ead5">${mode === 'routes' ? 'Walking + car routes' : 'Zoning plan'}</text><text x="${lx}" y="44" font-size="11" fill="#9a94b0">1 cell = 1 tile</text>`);
LEGEND.forEach(([c, n], i) => out.push(`<rect x="${lx}" y="${56 + i * 20}" width="14" height="14" fill="${FILL[c]}" stroke="#141322"/><text x="${lx + 22}" y="${68 + i * 20}" font-size="12" fill="#f4ead5">${n}</text>`));
const y0 = 56 + LEGEND.length * 20 + 12;
const keys: [string, string][] = [['#ffd34d', 'door (enters a room)'], ['#fff', 'zebra crossing (dashed)'], ['#2f6b34', 'tree'], ['#141322', 'prop'], ...(mode === 'routes' ? [['#b9a8ff', 'walker path (campus edge)'], ['#ff6b5a', 'car route']] as [string, string][] : [])];
keys.forEach(([c, n], i) => out.push(`<circle cx="${lx + 7}" cy="${y0 + i * 20}" r="6" fill="${c}" stroke="#141322"/><text x="${lx + 22}" y="${y0 + 4 + i * 20}" font-size="12" fill="#f4ead5">${n}</text>`));
out.push(`<text x="${lx}" y="${H - 16}" font-size="11" fill="#9a94b0">N ↑ (screen: +x → lower right, +y → lower left)</text>`, '</svg>');
console.log(out.join('\n'));

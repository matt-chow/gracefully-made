// v3 gate 1: interior concept layouts as 2:1 iso blockouts (same projection as the street: one tile = 32×16, z in px).
// Deterministic, no deps: writes docs/v3/concepts/<id>.svg + index.html. Render PNGs with scripts/v3/shoot-concepts.sh.
import { mkdirSync, writeFileSync } from 'node:fs';
import { ROOMS } from './rooms.mjs';

const OUT = 'docs/v3/concepts';
mkdirSync(OUT, { recursive: true });
let S = 2.6; // svg px per art px, fitted per room in sheet()
const ix = (x, y) => (x - y) * 16 * S, iy = (x, y, z = 0) => ((x + y) * 8 - z) * S;
const pt = (x, y, z) => `${ix(x, y).toFixed(1)},${iy(x, y, z).toFixed(1)}`;
const poly = (pts, fill, extra = '') => `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="#141322" stroke-width="1.4" stroke-linejoin="round" ${extra}/>`;
const shade = (hex, k) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** A box on the floor (z0 lifts it, for platforms and shelves). Top lit, south face mid, east face in cool shade. */
function box({ x, y, w, d, h, c, z0 = 0, op = 1, zone }) {
  const t = z0 + h, top = [pt(x, y, t), pt(x + w, y, t), pt(x + w, y + d, t), pt(x, y + d, t)];
  if (h <= 0.5) return poly(top, c, 'stroke-opacity="0.5"') + (zone ? `<polygon points="${top.join(' ')}" fill="none" stroke="#f2c230" stroke-width="3" stroke-dasharray="10 6"/>` : ''); // zone: player furniture zone
  const south = [pt(x, y + d, t), pt(x + w, y + d, t), pt(x + w, y + d, z0), pt(x, y + d, z0)];
  const east = [pt(x + w, y, t), pt(x + w, y + d, t), pt(x + w, y + d, z0), pt(x + w, y, z0)];
  return `<g opacity="${op}">${poly(south, shade(c, 0.82)) + poly(east, shade(c, 0.62)) + poly(top, shade(c, 1.12))}</g>`;
}
/** A person blockout at the original character scale (≈37 px tall). */
function person({ x, y, z = 0, c = '#c46a4a', sit }) {
  const h = sit ? 26 : 37, cx = ix(x, y), cy = iy(x, y, z); // z > 0: up a wall or on top of the block, so no floor shadow
  return (z ? '' : `<ellipse cx="${cx}" cy="${cy}" rx="${7 * S}" ry="${3.4 * S}" fill="#000" opacity=".18"/>`) +
    `<rect x="${cx - 6 * S}" y="${cy - (h - 12) * S}" width="${12 * S}" height="${(h - 14) * S}" rx="${4 * S}" fill="${c}" stroke="#141322" stroke-width="1.4"/>` +
    `<circle cx="${cx}" cy="${cy - (h - 7) * S}" r="${7.5 * S}" fill="#f0c9a0" stroke="#141322" stroke-width="1.4"/>`;
}

function render(room) {
  const { w, d, wallH = 64, floor, wall, items, people = [], windows = [], doors = [] } = room;
  const parts = [];
  // floor + plank/tile hint lines
  parts.push(poly([pt(0, 0, 0), pt(w, 0, 0), pt(w, d, 0), pt(0, d, 0)], floor));
  for (let i = 1; i < w; i++) parts.push(`<line x1="${ix(i, 0)}" y1="${iy(i, 0)}" x2="${ix(i, d)}" y2="${iy(i, d)}" stroke="${shade(floor, 0.9)}" stroke-width="1"/>`);
  // back walls: north (along x, lit face) and west (along y, shaded face), cut to full height; front walls cut away to a sill
  parts.push(poly([pt(0, 0, wallH), pt(w, 0, wallH), pt(w, 0, 0), pt(0, 0, 0)], wall));
  parts.push(poly([pt(0, 0, wallH), pt(0, d, wallH), pt(0, d, 0), pt(0, 0, 0)], shade(wall, 0.72)));
  parts.push(`<polyline points="${pt(0, d, wallH)} ${pt(0, 0, wallH)} ${pt(w, 0, wallH)}" fill="none" stroke="${shade(wall, 0.45)}" stroke-width="${4 * S}"/>`);
  for (const o of windows) { // { wall: 'n'|'w', a, b, z0, z1, c }
    const P = o.wall === 'n' ? (t, z) => pt(t, 0, z) : (t, z) => pt(0, t, z);
    parts.push(poly([P(o.a, o.z1), P(o.b, o.z1), P(o.b, o.z0), P(o.a, o.z0)], o.c ?? '#9fc6d8', 'stroke-opacity=".5"'));
  }
  // items, people: painter's order by the far-to-near sum of the footprint's centre
  const drawables = [
    ...items.map((it) => ({ k: it.x + it.w / 2 + it.y + it.d / 2 + (it.h <= 0.5 && !it.z0 ? -100 : 0) + (it.z0 ? 3 : 0), s: box(it) })),
    ...people.map((p) => ({ k: p.x + p.y + 2, s: person(p) })) // people stand on mats and rugs, so they win near ties,
  ].sort((a, b) => a.k - b.k);
  parts.push(...drawables.map((o) => o.s));
  // front sills (cut-away south and east walls) with door gaps
  const sill = (a, b, alongX) => { const c = shade(wall, 0.9); return alongX ? box({ x: a, y: d - 0.25, w: b - a, d: 0.25, h: 8, c }) : box({ x: w - 0.25, y: a, w: 0.25, d: b - a, h: 8, c }); };
  const gaps = (len, face) => { const gs = doors.filter((g) => g.face === face).sort((a, b) => a.at - b.at); let s = 0; const out = []; for (const g of gs) { out.push([s, g.at - g.w / 2]); s = g.at + g.w / 2; } out.push([s, len]); return out; };
  for (const [a, b] of gaps(d, 'e')) if (b > a) parts.push(sill(a, b, false));
  for (const [a, b] of gaps(w, 's')) if (b > a) parts.push(sill(a, b, true));
  for (const g of doors) {
    const [x, y] = g.face === 's' ? [g.at, d + 0.6] : g.face === 'e' ? [w + 0.6, g.at] : g.face === 'n' ? [g.at, -0.2] : [-0.2, g.at];
    parts.push(`<text x="${ix(x, y)}" y="${iy(x, y) + (g.face === 's' || g.face === 'e' ? 22 : -8)}" class="door">${esc(g.label)}</text>`);
  }
  // numbered pins over labelled items
  const pins = items.filter((it) => it.n);
  for (const it of pins) {
    const x = it.x + it.w / 2, y = it.y + it.d / 2, z = (it.z0 ?? 0) + Math.max(it.h, 2) + 10;
    parts.push(`<circle cx="${ix(x, y)}" cy="${iy(x, y, z)}" r="11" fill="#fff8ea" stroke="#141322" stroke-width="1.6"/><text x="${ix(x, y)}" y="${iy(x, y, z) + 4.5}" class="pin">${it.n}</text>`);
  }
  return parts.join('\n');
}

/** Top-down mini plan: same data, zones tinted, pins numbered. */
function plan(room, k) {
  const { w, d, floor, items, doors = [] } = room;
  const r = (it) => `<rect x="${it.x * k}" y="${it.y * k}" width="${it.w * k}" height="${it.d * k}" fill="${it.c}" stroke="#141322" stroke-width="${it.h <= 0.5 ? 0.4 : 0.9}" opacity="${it.h <= 0.5 ? 0.75 : 1}"/>`;
  const sorted = [...items].sort((a, b) => (a.h <= 0.5 ? 0 : 1) - (b.h <= 0.5 ? 0 : 1));
  const grid = [...Array(w + 1).keys()].map((i) => `<line x1="${i * k}" y1="0" x2="${i * k}" y2="${d * k}" stroke="#000" stroke-opacity=".08"/>`).join('') +
    [...Array(d + 1).keys()].map((i) => `<line x1="0" y1="${i * k}" x2="${w * k}" y2="${i * k}" stroke="#000" stroke-opacity=".08"/>`).join('');
  const dr = doors.map((g) => { const [x, y, ww, hh] = g.face === 's' ? [g.at - g.w / 2, d - 0.15, g.w, 0.3] : g.face === 'e' ? [w - 0.15, g.at - g.w / 2, 0.3, g.w] : g.face === 'n' ? [g.at - g.w / 2, -0.15, g.w, 0.3] : [-0.15, g.at - g.w / 2, 0.3, g.w]; return `<rect x="${x * k}" y="${y * k}" width="${ww * k}" height="${hh * k}" fill="#f2c230" stroke="#141322" stroke-width=".8"/>`; }).join('');
  const pins = items.filter((it) => it.n).map((it) => `<text x="${(it.x + it.w / 2) * k}" y="${(it.y + it.d / 2) * k + 3.5}" class="ppin">${it.n}</text>`).join('');
  return `<rect x="0" y="0" width="${w * k}" height="${d * k}" fill="${floor}" stroke="#141322" stroke-width="2"/>${grid}${sorted.map(r).join('')}${dr}${pins}`;
}

const CSS = `text{font-family:'Segoe UI',system-ui,sans-serif;fill:#2a211c}.door{font-size:15px;font-weight:600;text-anchor:middle;fill:#7a4a14}
.pin{font-size:12px;font-weight:700;text-anchor:middle}.ppin{font-size:9px;font-weight:700;text-anchor:middle;fill:#141322}
h1{font-size:30px;font-weight:700}.sub{font-size:15px;fill:#6b5a4c}.leg{font-size:14px}.legn{font-size:12px;font-weight:700;text-anchor:middle}.note{font-size:14px;fill:#4a3d33}.ttl{font-size:13px;font-weight:700;letter-spacing:.08em;fill:#8a6a50}`;

function sheet(room) {
  const W = 1920, H = 1080, pk = Math.min(300 / room.w, 210 / room.d);
  S = Math.min(2.8, 1180 / ((room.w + room.d) * 16), 820 / ((room.w + room.d) * 8 + (room.wallH ?? 64)));
  const iso = render(room);
  // centre the iso room in the left 1250 px
  const minX = ix(0, room.d), maxX = ix(room.w, 0), minY = iy(0, 0, room.wallH ?? 64), maxY = iy(room.w, room.d);
  const ox = 625 - (minX + maxX) / 2, oy = 130 + (850 - (maxY - minY)) / 2 - minY;
  const legend = room.items.filter((it) => it.n).sort((a, b) => a.n - b.n);
  const legY = 120 + room.d * pk + 70;
  const legendSvg = legend.map((it, i) => `<g transform="translate(1300 ${legY + i * 24})"><circle cx="9" cy="-5" r="9" fill="#fff8ea" stroke="#141322"/><text x="9" y="-1" class="legn">${it.n}</text><text x="26" y="0" class="leg">${esc(it.label)}</text></g>`).join('');
  const zoneKey = room.items.some((it) => it.zone) ? `<g transform="translate(1300 ${legY + legend.length * 24 + 4})"><rect x="0" y="-13" width="18" height="14" fill="none" stroke="#c99a10" stroke-width="2.5" stroke-dasharray="5 3"/><text x="26" y="0" class="leg">Player zone: starts furnished with a starter set; sell or swap any piece for upgrades</text></g>` : '';
  const notesY = legY + (legend.length + (zoneKey ? 1 : 0)) * 24 + 34;
  const notes = room.notes.map((t, i) => `<text x="1300" y="${notesY + 22 + i * 21}" class="note">${esc(t)}</text>`).join('');
  const swatch = room.palette.map((c, i) => `<rect x="${1300 + i * 34}" y="${H - 70}" width="30" height="30" fill="${c}" stroke="#141322"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><style>${CSS}</style>
<rect width="${W}" height="${H}" fill="#f3ead9"/>
<text x="48" y="62" style="font-size:30px;font-weight:700">${esc(room.title)}</text><text x="48" y="92" class="sub">${esc(room.sub)}</text>
<g transform="translate(${ox.toFixed(1)} ${oy.toFixed(1)})">${iso}</g>
<text x="1300" y="104" class="ttl">PLAN · ${room.w}×${room.d} TILES (was ${room.was})</text>
<g transform="translate(1300 120)">${plan(room, pk)}</g>
<text x="1300" y="${legY - 18}" class="ttl">ZONES &amp; PIECES</text>${legendSvg}${zoneKey}
<text x="1300" y="${notesY}" class="ttl">HOW IT PLAYS</text>${notes}
<text x="1300" y="${H - 82}" class="ttl">MATERIAL PALETTE</text>${swatch}
</svg>`;
}

for (const room of ROOMS) writeFileSync(`${OUT}/${room.id}.svg`, sheet(room));
writeFileSync(`${OUT}/index.html`, `<!doctype html><meta charset="utf-8"><title>v3 interior concepts</title><style>body{background:#2a211c;margin:0;padding:24px;display:grid;gap:24px}img{width:100%;max-width:1920px}</style>${ROOMS.map((r) => `<img src="${r.id}.png" alt="${esc(r.title)}">`).join('')}`);
console.log(`wrote ${ROOMS.length} concept sheets to ${OUT}`);

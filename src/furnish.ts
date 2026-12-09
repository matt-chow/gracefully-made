// The furniture menu (G): a side panel with a picture of every piece, storage, floors and the storefront.
// Replaces the phone's old furniture app; picking a piece hands off to placement mode in main.ts.
import { FURNITURE, unlocked, type FurnitureDef } from '../shared/cafe.ts';
import { THEMED } from '../shared/world.ts';
import { FACADE, FLOORS, type ClientMsg, type State, type ZoneId } from '../shared/state.ts';
import { drawFurniture } from './cafeView.ts';
import { T } from './draw.ts';
import { AWNING, PAINT } from './town/iso.ts';

const $ = (id: string) => document.getElementById(id)!;
const SECTIONS = { buy: '🛋️ Furniture', stored: '📦 Storage', floors: '🟫 Floors', front: '🏪 Storefront' } as const;
const KINDS: Record<string, (f: FurnitureDef) => boolean> = {
  All: () => true,
  Seating: (f) => !!f.seats,
  Rugs: (f) => !!f.floor,
  'Wall & tabletop': (f) => !!f.anchor,
  Décor: (f) => !f.seats && !f.floor && !f.anchor,
};
let section: keyof typeof SECTIONS = 'buy', kind = 'All';

export const furnishOpen = () => !$('furnish').classList.contains('hidden');
export const closeFurnish = () => $('furnish').classList.add('hidden');
export const toggleFurnish = () => { $('furnish').classList.toggle('hidden'); $('furnish-body').dataset.html = ''; };

const card = (k: string, act: string, arg: string, sub: string, off = false) =>
  `<button class="furn-card" data-act="${act}" data-arg="${arg}" ${off ? 'disabled' : ''}><canvas data-furn="${k}" width="72" height="64" aria-hidden="true"></canvas><b>${FURNITURE[k].name}</b><small>${sub}</small></button>`;
const swatch = (k: string, i: number, on: boolean, style: string, label: string) =>
  `<button class="swatch ${on ? 'on' : ''}" data-act="facade" data-arg="${k}:${i}" style="${style}" title="${label}" aria-label="${label}" aria-pressed="${on}"></button>`;

function body(s: State) {
  const nav = `<nav class="furn-rail">${Object.entries(SECTIONS).map(([k, l]) => `<button class="mini ${k === section ? 'on' : ''}" data-sec="${k}">${l}</button>`).join('')}</nav>`;
  const tools = `<div class="furn-tools"><button class="btn" data-act="build" data-arg="move">Move…</button><button class="btn" data-act="build" data-arg="store">Store…</button><button class="btn" data-act="build" data-arg="sell">Sell…</button></div>`;
  let main = '';
  if (section === 'buy') {
    const chips = Object.keys(KINDS).map((k) => `<button class="mini ${k === kind ? 'on' : ''}" data-kind="${k}">${k}</button>`).join('');
    const cards = Object.entries(FURNITURE).filter(([, f]) => KINDS[kind](f)).map(([k, f]) =>
      card(k, 'build', k, `$${f.price} · +${f.attr}${f.seats ? ` · ${f.seats.length} seats` : ''}`, s.money < f.price)).join('');
    main = `<div class="tabs">${chips}</div><div class="furn-grid">${cards}</div>${tools}`;
  } else if (section === 'stored') {
    const kept = [...new Set(s.stored)].map((k) => card(k, 'build', `stored:${k}`, `×${s.stored.filter((x) => x === k).length} · free to place`)).join('');
    main = `${kept ? `<div class="furn-grid">${kept}</div>` : '<p class="hint">Nothing in storage. Use Store… to tuck a piece away without selling it.</p>'}${tools}`;
  } else if (section === 'floors') {
    main = (['cafe', ...Object.keys(THEMED)] as ZoneId[]).filter((z) => unlocked(s, z)).map((z) => {
      const cur = s.floors?.[z] ?? 0;
      return `<h3>${z === 'cafe' ? 'Café' : THEMED[z as keyof typeof THEMED].name}</h3><div class="chips">${FLOORS.map((n, i) =>
        `<button class="mini ${i === cur ? 'on' : ''}" data-act="floor" data-arg="${z}:${i}" aria-pressed="${i === cur}">${n}</button>`).join('')}</div>`;
    }).join('');
  } else {
    const f = s.facade, paint = PAINT[f.paint], awn = AWNING[f.awning];
    // a little shopfront that repaints as you pick, so you see the look before walking outside
    const preview = `<div class="shopfront" style="--paint:${paint};--awning:${awn}"><div class="awn"></div><div class="win"></div><div class="door"></div><div class="win"></div>
      <div class="patio">${f.patio ? '🌷 🪑 🌷' : '☕ 🪑 ☕'}</div></div>`;
    main = `${preview}
      <h3>Paint <small>${FACADE.paint[f.paint]}</small></h3><div class="chips">${PAINT.map((c, i) => swatch('paint', i, i === f.paint, `background:${c}`, FACADE.paint[i])).join('')}</div>
      <h3>Awning <small>${FACADE.awning[f.awning]}</small></h3><div class="chips">${AWNING.map((c, i) => swatch('awning', i, i === f.awning, `background:repeating-linear-gradient(90deg,${c} 0 8px,#f4ead8 8px 16px)`, FACADE.awning[i])).join('')}</div>
      <h3>Patio</h3><div class="chips">${FACADE.patio.map((n, i) => `<button class="mini ${i === f.patio ? 'on' : ''}" data-act="facade" data-arg="patio:${i}" aria-pressed="${i === f.patio}">${n}</button>`).join('')}</div>`;
  }
  return `${nav}<div class="furn-main">${main}</div>`;
}

export function renderFurnish(s: State) {
  if (!furnishOpen()) return;
  const el = $('furnish-body'), html = body(s);
  if (el.dataset.html === html) return;
  el.innerHTML = el.dataset.html = html;
  for (const cv of el.querySelectorAll<HTMLCanvasElement>('canvas[data-furn]')) {
    const k = cv.dataset.furn!, d = FURNITURE[k], c = cv.getContext('2d')!;
    const z = Math.min(1.4, 64 / (Math.max(d.w, d.h + 1) * T)); // fit the sprite, which stands taller than its footprint
    c.imageSmoothingEnabled = false;
    c.scale(z, z);
    drawFurniture(c, k, cv.width / 2 / z - (d.w * T) / 2, d.floor ? cv.height / 2 / z - (d.h * T) / 2 : (cv.height - 4) / z - d.h * T, d.w * T, d.h * T, 0);
  }
}

export function initFurnish(send: (m: ClientMsg) => void, build: (kind: string) => void) {
  $('furnish-close').onclick = closeFurnish;
  $('furnish').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-sec],[data-kind],[data-act]');
    if (!b) return;
    $('furnish-body').dataset.html = '';
    if (b.dataset.sec) return void (section = b.dataset.sec as keyof typeof SECTIONS);
    if (b.dataset.kind) return void (kind = b.dataset.kind);
    const [a, v] = b.dataset.arg!.split(':');
    if (b.dataset.act === 'facade') send({ t: 'facade', k: a as keyof typeof FACADE, v: +v });
    else if (b.dataset.act === 'floor') send({ t: 'floor', zone: a as ZoneId, v: +v });
    else if (b.dataset.act === 'build') { closeFurnish(); build(b.dataset.arg!); }
  });
}

// The recipe book on the counter: a two-page spread per turn, one drink per page, steps derived from DRINKS.
import { addonsFor, ADDONS, DRINKS } from '../shared/cafe.ts';
import { SUPPLIES } from '../shared/shop.ts';
import type { State } from '../shared/state.ts';
import { drawCup } from './cafeView.ts';

const $ = (id: string) => document.getElementById(id)!;
const KEYS = Object.keys(DRINKS);
const PAGES = 1 + KEYS.length; // intro page + one per drink
let spread = 0;

export const bookOpen = () => !$('book').classList.contains('hidden');
export const closeBook = () => $('book').classList.add('hidden');
export function openBook(drink?: string) {
  if (drink) spread = Math.floor((KEYS.indexOf(drink) + 1) / 2);
  $('book').classList.remove('hidden');
}
export const turn = (d: number) => { spread = Math.max(0, Math.min(Math.ceil(PAGES / 2) - 1, spread + d)); };

/** Station-by-station steps for a drink; add-on hotkeys match the assembly bar once they're unlocked. */
export function steps(s: State, k: string) {
  const parts = DRINKS[k].parts, keys = addonsFor(s), out: string[] = [];
  if (parts.includes('espresso')) out.push(
    'Grind beans at the <b>Grinder</b>. When it dings, take the ground coffee.',
    'Load the portafilter at the <b>Espresso machine</b>, then tamp the grounds.',
    'Grab an empty cup from the <b>Cups</b> shelf and pull a shot into it. Take the cup back when it’s ready.',
  );
  else out.push('Grab an empty cup from the <b>Cups</b> shelf.');
  if (parts.includes('tea')) out.push('Brew Earl Grey into the empty cup at the <b>Tea kettle</b>, then take it back when it’s steeped.');
  if (parts.includes('fruit')) out.push('Blend berries into the empty cup at the <b>Blender</b>, then take it back when it’s smooth.');
  for (const a of parts.filter((p) => p in ADDONS)) {
    const key = keys.includes(a) ? `press <kbd>⇧${keys.indexOf(a) + 1}</kbd> to add` : 'add';
    const use = ADDONS[a].use;
    out.push(`At the <b>Assembly bar</b>, ${key} ${ADDONS[a].name.toLowerCase()}${use ? ` <small>(uses ${SUPPLIES[use].name.toLowerCase()})</small>` : ''}.`);
  }
  if (parts.includes('milk')) out.push('Steam milk into the cup at the <b>Milk steamer</b>.');
  if (parts.includes('foam')) out.push('Pop it back on the steamer to froth foam on top.');
  out.push('Hand it over at the <b>Pickup</b> counter, where the guest who ordered it is waiting.');
  return out;
}

function page(s: State, i: number) {
  if (i === 0) return `<div class="page intro">
    <p class="kicker">Gracefully Made</p>
    <h2>House Recipes</h2>
    <p>Every drink starts with a cup. Stations work on their own for a few seconds, so start the grinder, then go grab a cup.</p>
    <p>Only the ingredients count, not the order. A latte is a latte however you build it.</p>
    <p>New recipes unlock as the café earns money. Locked pages are here so you can read ahead.</p>
    <p class="sig">Turn the page with <kbd>←</kbd> <kbd>→</kbd></p>
  </div>`;
  const k = KEYS[i - 1];
  if (!k) return '<div class="page blank"></div>';
  const d = DRINKS[k], on = s.drinks.includes(k);
  return `<div class="page ${on ? '' : 'locked'}">
    <div class="head"><canvas data-cup="${k}" width="72" height="72" aria-hidden="true"></canvas>
      <div><h2>${d.name}</h2><p class="price">$${d.price} a cup</p></div></div>
    ${on ? '' : `<p class="lock">🔒 Unlocks after $${d.unlock} earned. You’ve earned $${Math.floor(s.revenue)}.</p>`}
    <ol>${steps(s, k).map((x) => `<li>${x}</li>`).join('')}</ol>
    <p class="num">${i + 1}</p>
  </div>`;
}

export function renderBook(s: State) {
  if (!bookOpen()) return;
  const html = page(s, spread * 2) + page(s, spread * 2 + 1);
  const el = $('book-pages');
  if (el.dataset.html === html) return;
  el.innerHTML = el.dataset.html = html;
  for (const cv of el.querySelectorAll<HTMLCanvasElement>('canvas[data-cup]')) {
    const c = cv.getContext('2d')!;
    c.imageSmoothingEnabled = false;
    c.scale(3.6, 3.6);
    drawCup(c, 10, 17, DRINKS[cv.dataset.cup!].parts);
  }
  ($('book-prev') as HTMLButtonElement).disabled = spread === 0;
  ($('book-next') as HTMLButtonElement).disabled = spread >= Math.ceil(PAGES / 2) - 1;
}

export function initBook() {
  $('book-close').onclick = closeBook;
  $('book-prev').onclick = () => turn(-1);
  $('book-next').onclick = () => turn(1);
}

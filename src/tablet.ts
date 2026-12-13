// The counter tablet: order supplies, hire staff, see recipes (furniture has its own menu, src/furnish.ts). Re-renders from state while open.
import { DRINKS } from '../shared/cafe.ts';
import { STAFF, SUPPLIES, UPGRADES } from '../shared/shop.ts';
import { type ClientMsg, type State, type Supply } from '../shared/state.ts';

const $ = (id: string) => document.getElementById(id)!;
let tab = 'supplies';

export const tabletOpen = () => !$('tablet').classList.contains('hidden');
export const closeTablet = () => $('tablet').classList.add('hidden');
export const openTablet = () => $('tablet').classList.remove('hidden');
export const TABS = ['supplies', 'staff', 'menu'];
export const tabNow = () => tab;
export function showTab(t: string) {
  tab = t;
  for (const x of document.querySelectorAll<HTMLElement>('[data-tab]')) x.classList.toggle('on', x.dataset.tab === t);
  $('tablet-body').dataset.html = '';
}

const fmt = (secs: number) => `${Math.ceil(secs)}s`;

function body(s: State) {
  const buy = (act: string, arg: string, price: number, label = `$${price}`, off = false) =>
    `<button class="btn" data-act="${act}" data-arg="${arg}" ${off || s.money < price ? 'disabled' : ''}>${label}</button>`;
  if (tab === 'supplies') {
    const rows = (Object.keys(SUPPLIES) as Supply[]).map((k) => {
      const sup = SUPPLIES[k];
      const coming = s.deliveries.filter((d) => d.item === k).map((d) => fmt(d.eta)).join(', ');
      return `<div class="row"><span class="grow">${sup.name} ×${sup.qty}<small>In stock: ${s.inv[k]}${coming ? ` · arriving ${coming}` : ''}</small></span>${buy('order', k, sup.price)}</div>`;
    }).join('');
    return `${rows}<label class="row"><input type="checkbox" data-act="auto" ${s.autoRestock ? 'checked' : ''}/> <span class="grow">Auto-restock<small>Re-orders anything running low, straight onto the shelf</small></span></label>`;
  }
  if (tab === 'staff') {
    const staff = Object.entries(STAFF).map(([k, st]) => {
      const n = s.workers.filter((w) => w.kind === k).length;
      const rest = n ? `<label class="row"><input type="checkbox" data-act="rest" data-arg="${k}" ${s.resting.includes(k as 'barista' | 'cleaner') ? 'checked' : ''}/> <span class="grow">Give ${st.name.toLowerCase()}s a break<small>They go up to the staff room and you do the work yourself</small></span></label>` : '';
      return `<div class="row"><span class="grow">${st.name} (${n}/${st.max})<small>${st.blurb} One-time fee.</small></span>${buy('hire', k, st.price, `$${st.price}`, n >= st.max)}</div>${rest}`;
    }).join('');
    const ups = Object.entries(UPGRADES).map(([k, u]) =>
      `<div class="row"><span class="grow">${u.name}<small>${u.blurb}</small></span>${s.upgrades.includes(k) ? '✓' : buy('upgrade', k, u.price)}</div>`).join('');
    return `${staff}<h3>Upgrades</h3>${ups}`;
  }
  return '<p class="hint">📖 Step-by-step instructions are in the recipe book on the counter (<kbd>B</kbd>).</p>' + Object.entries(DRINKS).map(([k, d]) => {
    const on = s.drinks.includes(k);
    return `<div class="row ${on ? '' : 'locked'}"><span class="grow">${d.name} — $${d.price}<small>${on ? d.parts.join(' + ') : `Unlocks at $${d.unlock} revenue (${Math.floor(s.revenue)} so far)`}</small></span></div>`;
  }).join('');
}

export function renderTablet(s: State) {
  if (!tabletOpen()) return;
  const html = body(s);
  const el = $('tablet-body');
  if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
}

export function initTablet(send: (m: ClientMsg) => void) {
  $('tablet-close').onclick = closeTablet;
  $('tablet').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-tab],[data-act]');
    if (!b) return;
    if (b.dataset.tab) {
      showTab(b.dataset.tab);
      return;
    }
    const arg = b.dataset.arg!;
    const act = b.dataset.act;
    if (act === 'order') send({ t: 'order', item: arg });
    else if (act === 'hire') send({ t: 'hire', kind: arg });
    else if (act === 'upgrade') send({ t: 'upgrade', k: arg });
    else if (act === 'auto') send({ t: 'auto', on: (b as HTMLInputElement).checked });
    else if (act === 'rest') send({ t: 'rest', kind: arg, on: (b as HTMLInputElement).checked });
  });
}

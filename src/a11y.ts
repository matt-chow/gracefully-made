// Accessibility and controls, this device only, shared by the lobby, the café and Barista VS:
// display prefs, rebindable keys, a focus trap for modal dialogs, focus restore, and a screen-reader live region.
export type Bind = 'up' | 'down' | 'left' | 'right' | 'use';
const KEY = 'gm.a11y';
const DEFAULT_BINDS: Record<Bind, string> = { up: 'w', down: 's', left: 'a', right: 'd', use: 'e' };
/** Always work as well, whatever is bound. */
const FIXED: Record<Bind, string> = { up: 'arrowup', down: 'arrowdown', left: 'arrowleft', right: 'arrowright', use: ' ' };
const LABEL: Record<Bind, string> = { up: 'Walk up', down: 'Walk down', left: 'Walk left', right: 'Walk right', use: 'Use / interact' };

type Prefs = { calm: boolean; big: boolean; contrast: boolean; binds: Record<Bind, string> };
const saved: Partial<Prefs> = (() => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { return {}; } })();
export const a11y: Prefs = {
  calm: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false, big: false, contrast: false,
  ...saved, binds: { ...DEFAULT_BINDS, ...saved.binds },
};
const save = () => localStorage.setItem(KEY, JSON.stringify(a11y));
const apply = () => { for (const k of ['calm', 'big', 'contrast'] as const) document.body.classList.toggle(k, a11y[k]); };
export function setPref(k: 'calm' | 'big' | 'contrast', on: boolean) { a11y[k] = on; save(); apply(); sync(); }

/** Is this movement / use held? `keys` holds lowercased `KeyboardEvent.key`s. */
export const held = (keys: Set<string>, b: Bind) => keys.has(a11y.binds[b]) || keys.has(FIXED[b]);
export const isUse = (k: string) => k === a11y.binds.use || k === FIXED.use;

/** Polite screen-reader message (index.html #sr). Toasts are already a live region. */
export function announce(msg: string) {
  const el = document.getElementById('sr')!;
  el.textContent = '';
  requestAnimationFrame(() => (el.textContent = msg));
}

const $ = (id: string) => document.getElementById(id)!;
export const prefsOpen = () => !$('prefs').classList.contains('hidden');
export const openPrefs = (on = true) => { $('prefs').classList.toggle('hidden', !on); if (on) sync(); };

let rebinding: Bind | null = null;
function sync() {
  for (const el of document.querySelectorAll<HTMLInputElement>('[data-pref]')) el.checked = a11y[el.dataset.pref as 'calm'];
  $('binds').replaceChildren(...(Object.keys(LABEL) as Bind[]).map((b) => {
    const row = document.createElement('label'), btn = document.createElement('button');
    row.className = 'row';
    row.textContent = LABEL[b];
    btn.className = 'mini';
    btn.textContent = rebinding === b ? 'Press a key…' : a11y.binds[b].toUpperCase();
    btn.setAttribute('aria-label', `${LABEL[b]}: ${a11y.binds[b]}. Change`);
    btn.onclick = () => { rebinding = b; sync(); (row.querySelector('button') as HTMLElement)?.focus(); };
    row.append(btn);
    return row;
  }));
}

const FOCUSABLE = 'button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])';
const visible = (e: Element) => !e.classList.contains('hidden') && e.getClientRects().length > 0;
const focusables = (el: Element) => [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((e) => !(e as HTMLButtonElement).disabled && visible(e));

export function initA11y() {
  apply();
  sync();
  for (const el of document.querySelectorAll<HTMLInputElement>('[data-pref]')) el.onchange = () => setPref(el.dataset.pref as 'calm', el.checked);
  $('prefs-close').onclick = () => openPrefs(false);
  $('binds-reset').onclick = () => { a11y.binds = { ...DEFAULT_BINDS }; save(); sync(); };
  // capture phase: runs before the game's own key handlers, so the dialog and rebinding swallow keys
  addEventListener('keydown', (e) => {
    if (rebinding) {
      e.preventDefault(); e.stopImmediatePropagation();
      const k = e.key.toLowerCase();
      if (/^[a-z0-9]$/.test(k)) { a11y.binds[rebinding] = k; save(); }
      rebinding = null;
      return sync();
    }
    const modal = [...document.querySelectorAll('[aria-modal="true"]')].filter(visible).at(-1);
    if (e.key === 'Tab' && modal) { // focus trap
      const f = focusables(modal), i = f.indexOf(document.activeElement as HTMLElement);
      if (f.length && (e.shiftKey ? i <= 0 : i === -1 || i === f.length - 1)) { e.preventDefault(); (e.shiftKey ? f.at(-1)! : f[0]).focus(); }
    }
    if (prefsOpen()) {
      if (e.key === 'Escape') openPrefs(false);
      if (e.key !== 'Tab') e.stopImmediatePropagation(); // the game ignores it; buttons still click (default actions run)
    }
  }, { capture: true });
  // focus restore: whatever had focus before a dialog opened gets it back when it closes
  const opener = new WeakMap<Element, HTMLElement>();
  const mo = new MutationObserver((ms) => {
    for (const m of ms) {
      const el = m.target as HTMLElement;
      if (visible(el)) {
        if (!opener.has(el) && !el.contains(document.activeElement)) opener.set(el, document.activeElement as HTMLElement);
        if (el.getAttribute('aria-modal') === 'true' && !el.contains(document.activeElement)) focusables(el)[0]?.focus();
      } else {
        const back = opener.get(el);
        opener.delete(el);
        if (back?.isConnected && (el.contains(document.activeElement) || document.activeElement === document.body)) back.focus();
      }
    }
  });
  for (const d of document.querySelectorAll('[role="dialog"]')) mo.observe(d, { attributes: true, attributeFilter: ['class'] });
}

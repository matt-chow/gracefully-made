// Esc pause menu, shared by the café (solo / multiplayer) and Barista VS.
import { openPrefs } from './a11y.ts';

const $ = (id: string) => document.getElementById(id)!;
export const pauseOpen = () => !$('pause').classList.contains('hidden');
export function togglePause(on = !pauseOpen()) {
  $('pause').classList.toggle('hidden', !on);
  if (on) $('pause-resume').focus();
}
/** `note` says whether the world really stops: only a solo café can. Buttons without a handler are hidden. */
export function initPause(note: string, o: { settings?: () => void; help?: () => void; invite?: string } = {}) {
  $('pause-note').textContent = note;
  $('pause-resume').onclick = () => togglePause(false);
  // a fresh page load is the menu; solo saves on pagehide
  $('pause-menu').onclick = () => location.assign(location.pathname);
  const leaveTo = (id: string, f?: () => void) => { $(id).classList.toggle('hidden', !f); $(id).onclick = () => { togglePause(false); f!(); }; };
  leaveTo('pause-settings', o.settings);
  leaveTo('pause-help', o.help);
  const inv = $('pause-invite');
  inv.classList.toggle('hidden', !o.invite);
  inv.onclick = () => navigator.clipboard.writeText(o.invite!).then(() => { inv.textContent = 'Copied!'; setTimeout(() => (inv.textContent = 'Copy invite link'), 1500); });
  $('pause-prefs').onclick = () => openPrefs(); // opens over the pause menu, which stays put underneath
}

// Esc pause menu, shared by the café (solo / multiplayer) and Barista VS.
const $ = (id: string) => document.getElementById(id)!;
export const pauseOpen = () => !$('pause').classList.contains('hidden');
export function togglePause(on = !pauseOpen()) {
  $('pause').classList.toggle('hidden', !on);
  if (on) $('pause-resume').focus();
}
/** `note` says whether the world really stops: only a solo café can. */
export function initPause(note: string) {
  $('pause-note').textContent = note;
  $('pause-resume').onclick = () => togglePause(false);
  // a fresh page load is the menu; solo saves on pagehide
  $('pause-menu').onclick = () => location.assign(location.pathname);
}

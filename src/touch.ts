// Touch controls, on coarse pointers only: a joystick and buttons that press the very keys a keyboard would,
// so the café and Barista VS need no touch code of their own.
const press = (key: string, code: string, down: boolean, shiftKey = false) =>
  dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key, code, shiftKey }));

export function initTouch() {
  if (!matchMedia('(pointer: coarse)').matches) return;
  const pad = document.getElementById('touch')!, stick = pad.querySelector<HTMLElement>('.stick')!, knob = stick.firstElementChild as HTMLElement;
  pad.classList.remove('hidden');
  let held = new Set<string>();
  const hold = (want: Set<string>) => {
    for (const k of held) if (!want.has(k)) press(k, '', false);
    for (const k of want) if (!held.has(k)) press(k, '', true);
    held = want;
  };
  const steer = (e: PointerEvent) => {
    const r = stick.getBoundingClientRect(), R = r.width / 2;
    let dx = e.clientX - r.left - R, dy = e.clientY - r.top - R;
    const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const want = new Set<string>(), dead = R * 0.35; // 8 directions: each axis counts once it's past the dead zone
    if (dx > dead) want.add('ArrowRight'); if (dx < -dead) want.add('ArrowLeft');
    if (dy > dead) want.add('ArrowDown'); if (dy < -dead) want.add('ArrowUp');
    hold(want);
  };
  stick.onpointerdown = (e) => { stick.setPointerCapture(e.pointerId); steer(e); };
  stick.onpointermove = (e) => { if (stick.hasPointerCapture(e.pointerId)) steer(e); };
  stick.onpointerup = stick.onpointercancel = () => { knob.style.transform = ''; hold(new Set()); };
  for (const b of pad.querySelectorAll<HTMLElement>('[data-key]')) {
    const { key = '', code = '' } = b.dataset, shift = 'shift' in b.dataset;
    b.onpointerdown = (e) => { e.preventDefault(); press(key, code, true, shift); };
    b.onpointerup = b.onpointercancel = () => press(key, code, false, shift);
  }
}

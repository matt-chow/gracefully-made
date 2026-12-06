import { FITS, HAIR_STYLES, HAIRS, PANTS, randomLook, ROOM_RE, SHIRTS, SKINS, type Look } from '../shared/state.ts';
import { CharacterSpriteRenderer } from './sprites.ts';
import { CAP_DEFAULT, CAP_MAX, CAP_MIN } from '../shared/sim.ts';

const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

function stored<T>(k: string, d: T): T {
  try { return JSON.parse(localStorage.getItem(k) ?? '') ?? d; } catch { return d; }
}

/** Multiplayer cafés this device has been in, newest first. Local only: no accounts. */
const ROOMS = 'gm.rooms', ROOMS_KEPT = 20;
type Room = { code: string; at: number };
const rooms = (): Room[] => stored<Room[]>(ROOMS, []).filter((r) => ROOM_RE.test(r?.code ?? ''));
export function rememberRoom(code: string) {
  localStorage.setItem(ROOMS, JSON.stringify([{ code, at: Date.now() }, ...rooms().filter((r) => r.code !== code)].slice(0, ROOMS_KEPT)));
}
const ago = (ms: number) => {
  const m = Math.round(ms / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};

/** The server list: one row per remembered café, with who's in right now asked of the room itself. */
function renderServers(join: (code: string) => void) {
  const list = $('servers'), all = rooms();
  $('servers-empty').hidden = all.length > 0;
  list.replaceChildren(...all.map(({ code, at }) => {
    const li = document.createElement('li');
    li.innerHTML = '<b class="server-code"></b><span class="seats" title="baristas in now / seats">…</span><span class="when"></span><button class="btn server-join">Join</button><button class="server-forget" aria-label="Forget this café" title="Forget">✕</button>';
    li.querySelector('b')!.textContent = code;
    li.querySelector('.when')!.textContent = `joined ${ago(Date.now() - at)}`;
    li.querySelector<HTMLButtonElement>('.server-join')!.onclick = () => join(code);
    li.querySelector<HTMLButtonElement>('.server-forget')!.onclick = () => { localStorage.setItem(ROOMS, JSON.stringify(rooms().filter((r) => r.code !== code))); renderServers(join); };
    const seats = li.querySelector<HTMLElement>('.seats')!, btn = li.querySelector<HTMLButtonElement>('.server-join')!;
    fetch(`/ws/${code}?info`).then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((i: { online: number; cap: number }) => {
        const full = i.online >= i.cap;
        seats.textContent = `${i.online}/${i.cap}`;
        seats.setAttribute('aria-label', `${i.online} of ${i.cap} baristas in`);
        li.classList.toggle('on', i.online > 0 && !full);
        li.classList.toggle('full', full);
        btn.disabled = full;
        btn.textContent = full ? 'Full' : 'Join';
      })
      .catch(() => (seats.textContent = '?'));
    return li;
  }));
}

/** Shows the lobby until the player creates or joins a room. `cap` is only set when opening a new café. */
export function lobby(): Promise<{ code: string; name: string; look: Look; solo: boolean; vs: boolean; cap?: number }> {
  const look: Look = { ...randomLook(), fit: 0, ...stored('gm.look', {}) };
  const name = $<HTMLInputElement>('name');
  const code = $<HTMLInputElement>('code');
  name.value = stored('gm.name', '');
  const q = new URLSearchParams(location.search);
  const fromUrl = q.get('room')?.toUpperCase() ?? '', vsUrl = q.get('vs')?.toUpperCase() ?? '';
  const card = $('lobby').querySelector<HTMLElement>('.card')!;
  const pick = (m?: 'solo' | 'multi' | 'vs') => { if (m) card.dataset.mode = m; else delete card.dataset.mode; $('lobby-err').textContent = ''; };
  if (ROOM_RE.test(fromUrl)) { code.value = fromUrl; pick('multi'); } // invite links skip the mode picker
  if (ROOM_RE.test(vsUrl)) { $<HTMLInputElement>('vs-code').value = vsUrl; pick('vs'); }
  $('mode-solo').onclick = () => pick('solo');
  $('mode-multi').onclick = () => pick('multi');
  let cap = Math.min(CAP_MAX, Math.max(CAP_MIN, Number(stored('gm.cap', CAP_DEFAULT)) || CAP_DEFAULT));
  const capChips = () => $('cap').replaceChildren(...Array.from({ length: CAP_MAX - CAP_MIN + 1 }, (_, i) => {
    const b = document.createElement('button'), n = CAP_MIN + i;
    b.textContent = String(n);
    b.classList.toggle('on', n === cap);
    b.setAttribute('aria-pressed', String(n === cap));
    b.onclick = () => { cap = n; localStorage.setItem('gm.cap', String(n)); capChips(); };
    return b;
  }));
  capChips();
  $('mode-vs').onclick = () => pick('vs');
  $('back-menu').onclick = () => { pick(); history.replaceState(null, '', location.pathname); };

  const opts: Record<string, readonly (string | number)[]> = { skin: SKINS, hair: HAIRS, shirt: SHIRTS, pants: PANTS, style: HAIR_STYLES.map((_, i) => i), fit: FITS.map((_, i) => i) };
  const names: Record<string, string[]> = { style: HAIR_STYLES, fit: FITS };
  for (const el of document.querySelectorAll<HTMLElement>('[data-k]')) {
    const k = el.dataset.k as keyof Look;
    for (const v of opts[k]) {
      const b = document.createElement('button');
      b.type = 'button';
      if (typeof v === 'string') { b.style.background = v; b.setAttribute('aria-label', `${k} ${v}`); } else b.textContent = names[k][v];
      b.onclick = () => { (look as any)[k] = v; mark(); };
      b.dataset.v = String(v);
      el.append(b);
    }
  }
  const mark = () => {
    for (const el of document.querySelectorAll<HTMLElement>('[data-k]'))
      for (const b of el.children as HTMLCollectionOf<HTMLElement>) b.classList.toggle('on', b.dataset.v === String(look[el.dataset.k as keyof Look]));
  };
  mark();

  const pc = $<HTMLCanvasElement>('preview').getContext('2d')!;
  let raf = 0, turn = 0;
  pc.canvas.onclick = () => turn++;
  const preview = (now: number) => {
    pc.setTransform(1, 0, 0, 1, 0, 0);
    pc.clearRect(0, 0, 160, 160);
    pc.setTransform(3, 0, 0, 3, 0, 0);
    pc.imageSmoothingEnabled = false;
    const t = now / 1000;
    CharacterSpriteRenderer.draw(pc, 27, 46, look, ([0, 2, 3, 1] as const)[turn % 4], t, true, { role: 'player' });
    raf = requestAnimationFrame(preview);
  };
  raf = requestAnimationFrame(preview);

  return new Promise((done) => {
    const go = (c: string, solo = false, vs = false, fresh = false) => {
      if (!solo && !ROOM_RE.test(c)) { $('lobby-err').textContent = 'Room codes are 4–6 letters or numbers.'; return; }
      localStorage.setItem('gm.look', JSON.stringify(look));
      localStorage.setItem('gm.name', JSON.stringify(name.value));
      cancelAnimationFrame(raf);
      $('lobby').classList.add('hidden');
      history.replaceState(null, '', solo ? location.pathname : `?${vs ? 'vs' : 'room'}=${c}`);
      if (!solo && !vs) rememberRoom(c);
      done({ code: c, name: name.value, look, solo, vs, cap: fresh ? cap : undefined });
    };
    $('play-solo').onclick = () => go('SOLO', true);
    $('create').onclick = () => go(newCode(), false, false, true);
    renderServers((c) => go(c));
    $('join').onclick = () => go(code.value.trim().toUpperCase());
    code.onkeydown = (e) => { if (e.key === 'Enter') go(code.value.trim().toUpperCase()); };
    const vsCode = $<HTMLInputElement>('vs-code');
    $('vs-practice').onclick = () => go('PRACTICE', true, true);
    $('vs-host').onclick = () => go(newCode(), false, true);
    $('vs-join').onclick = () => go(vsCode.value.trim().toUpperCase(), false, true);
    vsCode.onkeydown = (e) => { if (e.key === 'Enter') go(vsCode.value.trim().toUpperCase(), false, true); };
  });
}

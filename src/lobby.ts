import { FITS, HAIR_STYLES, HAIRS, PANTS, randomLook, ROOM_RE, SHIRTS, SKINS, type Look } from '../shared/state.ts';
import { CharacterSpriteRenderer } from './sprites.ts';

const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');

function stored<T>(k: string, d: T): T {
  try { return JSON.parse(localStorage.getItem(k) ?? '') ?? d; } catch { return d; }
}

/** Shows the lobby until the player creates or joins a room. */
export function lobby(): Promise<{ code: string; name: string; look: Look; solo: boolean }> {
  const look: Look = { ...randomLook(), fit: 0, ...stored('gm.look', {}) };
  const name = $<HTMLInputElement>('name');
  const code = $<HTMLInputElement>('code');
  name.value = stored('gm.name', '');
  const fromUrl = new URLSearchParams(location.search).get('room')?.toUpperCase() ?? '';
  const card = $('lobby').querySelector<HTMLElement>('.card')!;
  const pick = (m?: 'solo' | 'multi') => { if (m) card.dataset.mode = m; else delete card.dataset.mode; $('lobby-err').textContent = ''; };
  if (ROOM_RE.test(fromUrl)) { code.value = fromUrl; pick('multi'); } // invite links skip the mode picker
  $('mode-solo').onclick = () => pick('solo');
  $('mode-multi').onclick = () => pick('multi');
  $('back-solo').onclick = $('back-multi').onclick = () => pick();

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
    const go = (c: string, solo = false) => {
      if (!solo && !ROOM_RE.test(c)) { $('lobby-err').textContent = 'Room codes are 4–6 letters or numbers.'; return; }
      localStorage.setItem('gm.look', JSON.stringify(look));
      localStorage.setItem('gm.name', JSON.stringify(name.value));
      cancelAnimationFrame(raf);
      $('lobby').classList.add('hidden');
      history.replaceState(null, '', solo ? location.pathname : `?room=${c}`);
      done({ code: c, name: name.value, look, solo });
    };
    $('play-solo').onclick = () => go('SOLO', true);
    $('create').onclick = () => go(newCode());
    $('join').onclick = () => go(code.value.trim().toUpperCase());
    code.onkeydown = (e) => { if (e.key === 'Enter') go(code.value.trim().toUpperCase()); };
  });
}

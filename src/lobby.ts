import { FITS, HAIR_STYLES, HAIRS, PANTS, parseCode, randomLook, ROOM_RE, SHIRTS, SKINS, type Look } from '../shared/state.ts';
import { pickQuick, QUICK_ROOMS, type VsInfo } from '../shared/vs.ts';
import { CharacterSpriteRenderer } from './sprites.ts';
import { CAP_DEFAULT, CAP_MAX, CAP_MIN } from '../shared/sim.ts';
import { openPrefs } from './a11y.ts';

const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
const REFRESH_MS = 10_000;

function stored<T>(k: string, d: T): T {
  try { return JSON.parse(localStorage.getItem(k) ?? '') ?? d; } catch { return d; }
}

/** Multiplayer cafés this device has been in, newest first. Local only: no accounts. */
const ROOMS = 'gm.rooms', ROOMS_KEPT = 20;
type Room = { code: string; at: number; title?: string };
const rooms = (): Room[] => stored<Room[]>(ROOMS, []).filter((r) => ROOM_RE.test(r?.code ?? ''));
const saveRooms = (rs: Room[]) => localStorage.setItem(ROOMS, JSON.stringify(rs.slice(0, ROOMS_KEPT)));
export function rememberRoom(code: string, title?: string) {
  const old = rooms().find((r) => r.code === code);
  saveRooms([{ code, at: Date.now(), title: title || old?.title }, ...rooms().filter((r) => r.code !== code)]);
}
const ago = (ms: number) => {
  const m = Math.round(ms / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};
const invite = (q: string) => `${location.origin}${location.pathname}?${q}`;

/** Where Continue goes: the last thing played on this device. */
type Last = { mode: 'solo' | 'multi' | 'vs'; code: string };
const LAST = 'gm.last';

type Info = { online: number; cap: number; title?: string; names?: string[] };
/** Ask one café who's in right now (not counting this device: a tab that just left would count itself). */
function fillRow(li: HTMLElement, code: string) {
  const seats = li.querySelector<HTMLElement>('.seats')!, btn = li.querySelector<HTMLButtonElement>('.server-join')!, who = li.querySelector<HTMLElement>('.who')!;
  fetch(`/ws/${code}?info&me=${encodeURIComponent(localStorage.getItem('gm.id') ?? '')}`).then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((i: Info) => {
      const full = i.online >= i.cap, names = i.names ?? [];
      seats.textContent = `${i.online}/${i.cap}`;
      seats.setAttribute('aria-label', `${i.online} of ${i.cap} baristas in`);
      li.classList.toggle('on', i.online > 0 && !full);
      li.classList.toggle('full', full);
      btn.disabled = full;
      btn.textContent = full ? 'Full' : 'Join';
      who.textContent = full ? `All ${i.cap} seats are taken. Ask someone to step out, or open your own café.`
        : names.length ? `In now: ${names.join(', ')}` : 'Nobody in right now';
      who.title = btn.title = who.textContent;
      if (i.title) {
        li.querySelector('.server-name small')!.textContent = code;
        li.querySelector('.server-name b')!.textContent = i.title;
        if (rooms().find((r) => r.code === code)?.title !== i.title) saveRooms(rooms().map((r) => (r.code === code ? { ...r, title: i.title } : r)));
      }
    })
    .catch(() => { seats.textContent = '?'; who.textContent = "Couldn't reach this café"; });
}

/** The server list: one row per remembered café, with who's in right now asked of the room itself. */
function renderServers(join: (code: string) => void) {
  const list = $('servers'), all = rooms();
  $('servers-empty').hidden = all.length > 0;
  list.replaceChildren(...all.map(({ code, at, title }) => {
    const li = document.createElement('li');
    li.dataset.code = code;
    li.innerHTML = '<span class="server-name"><b></b><small></small></span><span class="seats" title="baristas in now / seats">…</span><span class="who"></span>'
      + '<button class="server-copy" aria-label="Copy invite link" title="Copy invite link">🔗</button><button class="btn server-join">Join</button><button class="server-forget" aria-label="Forget this café" title="Forget">✕</button>';
    li.querySelector('.server-name b')!.textContent = title || code;
    li.querySelector('.server-name small')!.textContent = `${title ? `${code} · ` : ''}joined ${ago(Date.now() - at)}`;
    li.querySelector<HTMLButtonElement>('.server-join')!.onclick = () => join(code);
    const copy = li.querySelector<HTMLButtonElement>('.server-copy')!;
    copy.onclick = () => navigator.clipboard.writeText(invite(`room=${code}`)).then(() => { copy.textContent = '✓'; setTimeout(() => (copy.textContent = '🔗'), 1500); });
    li.querySelector<HTMLButtonElement>('.server-forget')!.onclick = () => { saveRooms(rooms().filter((r) => r.code !== code)); renderServers(join); };
    fillRow(li, code);
    return li;
  }));
}
const refreshServers = () => { for (const li of $('servers').querySelectorAll<HTMLElement>('li[data-code]')) fillRow(li, li.dataset.code!); };

/** Shows the lobby until the player creates or joins a room. `cap` and `title` are only set when opening a new café. */
export function lobby(): Promise<{ code: string; name: string; look: Look; solo: boolean; vs: boolean; cap?: number; title?: string }> {
  const look: Look = { ...randomLook(), fit: 0, ...stored('gm.look', {}) };
  const name = $<HTMLInputElement>('name');
  const code = $<HTMLInputElement>('code'), vsCode = $<HTMLInputElement>('vs-code');
  name.value = stored('gm.name', '') || `Barista ${1000 + Math.floor(Math.random() * 9000)}`;
  $<HTMLDetailsElement>('look-edit').open = !localStorage.getItem('gm.look'); // first visit: show the editor; after that it's one click away
  const q = new URLSearchParams(location.search);
  const fromUrl = q.get('room')?.toUpperCase() ?? '', vsUrl = q.get('vs')?.toUpperCase() ?? '';
  const card = $('lobby').querySelector<HTMLElement>('.card')!;
  const FIRST: Record<string, string> = { solo: 'play-solo', multi: 'create', vs: 'vs-quick' };
  const pick = (m?: 'solo' | 'multi' | 'vs') => {
    if (m) card.dataset.mode = m; else delete card.dataset.mode;
    $('lobby-err').textContent = '';
    if (m) $(m === 'multi' ? ($('servers').querySelector<HTMLElement>('.server-join:not(:disabled)')?.id || FIRST.multi) : FIRST[m])?.focus();
    if (m === 'multi') refreshServers();
  };
  // a pasted invite link becomes its code; a VS link pasted into the café box goes to Barista VS
  const codeBox = (inp: HTMLInputElement, btn: string, vs: boolean) => {
    inp.oninput = () => {
      const raw = inp.value, c = parseCode(raw);
      if (!vs && /[?&]vs=/i.test(raw)) { inp.value = ''; vsCode.value = c; pick('vs'); vsCode.dispatchEvent(new Event('input')); return; }
      inp.value = c;
      $<HTMLButtonElement>(btn).disabled = !ROOM_RE.test(c);
    };
  };
  codeBox(code, 'join', false);
  codeBox(vsCode, 'vs-join', true);
  if (ROOM_RE.test(fromUrl)) { code.value = fromUrl; $<HTMLButtonElement>('join').disabled = false; pick('multi'); } // invite links skip the mode picker
  if (ROOM_RE.test(vsUrl)) { vsCode.value = vsUrl; $<HTMLButtonElement>('vs-join').disabled = false; pick('vs'); }
  $('mode-solo').onclick = () => pick('solo');
  $('mode-multi').onclick = () => pick('multi');
  $('mode-vs').onclick = () => pick('vs');
  $('back-menu').onclick = () => { pick(); history.replaceState(null, '', location.pathname); $('mode-solo').focus(); };
  $('lobby-prefs').onclick = () => openPrefs();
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
  name.oninput = () => ($('name-err').textContent = '');

  return new Promise((done) => {
    const timer = setInterval(() => { if (card.dataset.mode === 'multi' && !document.hidden) refreshServers(); }, REFRESH_MS);
    const go = (c: string, solo = false, vs = false, fresh = false) => {
      if (!name.value.trim()) { $('name-err').textContent = 'Give your barista a name first.'; name.focus(); return; }
      if (!solo && !ROOM_RE.test(c)) { $('lobby-err').textContent = 'Room codes are 4–6 letters or numbers.'; return; }
      localStorage.setItem('gm.look', JSON.stringify(look));
      localStorage.setItem('gm.name', JSON.stringify(name.value.trim()));
      localStorage.setItem(LAST, JSON.stringify({ mode: vs ? 'vs' : solo ? 'solo' : 'multi', code: c } satisfies Last));
      cancelAnimationFrame(raf);
      clearInterval(timer);
      removeEventListener('keydown', keys);
      $('lobby').classList.add('hidden');
      history.replaceState(null, '', solo ? location.pathname : `?${vs ? 'vs' : 'room'}=${c}`);
      const title = fresh ? $<HTMLInputElement>('cafe-name').value.trim() || `${name.value.trim()}'s café` : undefined;
      if (!solo && !vs) rememberRoom(c, title);
      done({ code: c, name: name.value.trim(), look, solo, vs, cap: fresh ? cap : undefined, title });
    };
    const resume = (l: Last) => (l.mode === 'solo' ? go('SOLO', true) : l.mode === 'multi' ? go(l.code) : go(l.code, l.code === 'PRACTICE', true));
    $('play-solo').onclick = () => go('SOLO', true);
    $('create').onclick = () => go(newCode(), false, false, true);
    renderServers((c) => go(c));
    $('join').onclick = () => go(code.value);
    code.onkeydown = (e) => { if (e.key === 'Enter') go(code.value); };
    $('vs-practice').onclick = () => go('PRACTICE', true, true);
    $('vs-host').onclick = () => go(newCode(), false, true);
    $('vs-join').onclick = () => go(vsCode.value, false, true);
    vsCode.onkeydown = (e) => { if (e.key === 'Enter') go(vsCode.value, false, true); };
    $<HTMLButtonElement>('vs-quick').onclick = async (e) => {
      const b = e.currentTarget as HTMLButtonElement;
      b.disabled = true;
      b.textContent = 'Finding a match…';
      const found = pickQuick(await Promise.all(QUICK_ROOMS.map((c) => fetch(`/ws/vs/${c}?info`).then((r) => (r.ok ? r.json() : null)).catch(() => null)
        .then((info: VsInfo | null) => ({ code: c, info })))));
      b.disabled = false;
      b.textContent = 'Quick match';
      if (found) go(found, false, true);
      else $('lobby-err').textContent = 'Every quick-match room is busy right now. Host a match and share the code instead?';
    };

    // Continue: straight back into whatever was played last (not when an invite link already chose)
    const last = stored<Last | null>(LAST, null), cont = $<HTMLButtonElement>('continue');
    if (last && !card.dataset.mode) {
      const t = last.mode === 'multi' ? rooms().find((r) => r.code === last.code)?.title : '';
      cont.textContent = last.mode === 'solo' ? 'Continue: your café' : last.mode === 'multi' ? `Continue: ${t || `café ${last.code}`}`
        : last.code === 'PRACTICE' ? 'Continue: VS practice' : `Continue: VS room ${last.code}`;
      cont.classList.remove('hidden');
      cont.onclick = () => resume(last);
      $(`mode-${last.mode}`).classList.add('last');
      cont.focus();
    } else if (!card.dataset.mode) $('mode-solo').focus();

    // keyboard: 1–3 pick a mode, Esc goes back to the picker
    function keys(e: KeyboardEvent) {
      if ($('lobby').classList.contains('hidden')) return;
      const typing = e.target instanceof HTMLInputElement && e.target.type !== 'checkbox';
      if (e.key === 'Escape' && card.dataset.mode) { e.preventDefault(); $('back-menu').click(); return; }
      if (typing || card.dataset.mode) return;
      const m = (['solo', 'multi', 'vs'] as const)[Number(e.key) - 1];
      if (m) { e.preventDefault(); pick(m); }
    }
    addEventListener('keydown', keys);
  });
}

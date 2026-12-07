// Procedural lo-fi: warm jazzy chords, a soft swung beat, vinyl crackle and café murmur, plus street ambience
// (rain, wind, traffic, birds). No audio files. The music plays *in the café*: outside it pans and fades with your
// distance from the door, and everything outdoors is muffled when you're indoors.
import type { ZoneId } from '../shared/state.ts';
import { CAFE_OUT } from '../shared/townMap.ts';
import type { WeatherId } from './town/render.ts';

let ac: AudioContext | null = null;
let master: GainNode, drums: GainNode, murmur: GainNode, noise: AudioBuffer;
/** music → musicLp → musicPan → master; outdoor sources → outdoor → outLp → master. */
let music: GainNode, musicLp: BiquadFilterNode, musicPan: StereoPannerNode;
let outdoor: GainNode, outLp: BiquadFilterNode, rain: GainNode, wind: GainNode, traffic: GainNode;
let birds = 0, lastPlace = 0;
let next = 0, beat = 0;
let on = localStorage.getItem('gm.music') !== 'off';

const BPM = 72, BEAT = 60 / BPM;
// Fmaj7 → Em7 → Dm7 → Cmaj7(add9), two bars each. MIDI note numbers.
const CHORDS = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59, 62]];
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);

export const musicOn = () => on;

/** Must be called from a user gesture (browsers block autoplay). Safe to call repeatedly. */
export function startAudio() {
  if (ac) return void ac.resume();
  ac = new AudioContext();
  const warm = ac.createBiquadFilter();
  warm.type = 'lowpass';
  warm.frequency.value = 2200;
  master = ac.createGain();
  master.gain.value = on ? 0.5 : 0;
  master.connect(warm).connect(ac.destination);
  musicPan = ac.createStereoPanner();
  musicPan.connect(master);
  musicLp = ac.createBiquadFilter();
  musicLp.type = 'lowpass';
  musicLp.frequency.value = 20000;
  musicLp.connect(musicPan);
  music = gain(1, musicLp);
  drums = gain(0.5, music);
  murmur = gain(0, master);
  outLp = ac.createBiquadFilter();
  outLp.type = 'lowpass';
  outLp.frequency.value = 20000;
  outLp.connect(master);
  outdoor = gain(1, outLp);

  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  // Vinyl crackle: sparse clicks over faint hiss, looped.
  const crackle = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
  const cd = crackle.getChannelData(0);
  for (let i = 0; i < cd.length; i++) cd[i] = (Math.random() * 2 - 1) * 0.02 + (Math.random() < 0.0004 ? (Math.random() - 0.5) * 0.8 : 0);
  loop(crackle, gain(0.35, master));

  // Café murmur: band-passed noise, its level set per zone.
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 420;
  bp.Q.value = 0.8;
  loop(noise, bp).connect(murmur);

  // Street: rain hiss, low wind, a distant traffic rumble. Levels follow setPlace().
  rain = gain(0, outdoor);
  loop(noise, filter('highpass', 1400, 0.4)).connect(rain);
  wind = gain(0, outdoor);
  loop(noise, filter('lowpass', 380, 0.6)).connect(wind);
  traffic = gain(0, outdoor);
  loop(noise, filter('lowpass', 140, 0.9)).connect(traffic);

  next = ac.currentTime + 0.1;
  setInterval(schedule, 100);
}

function filter(type: BiquadFilterType, freq: number, q: number) {
  const f = ac!.createBiquadFilter();
  Object.assign(f, { type });
  f.frequency.value = freq;
  f.Q.value = q;
  return f;
}

function gain(v: number, to: AudioNode) {
  const g = ac!.createGain();
  g.gain.value = v;
  g.connect(to);
  return g;
}

function loop(buf: AudioBuffer, to: AudioNode) {
  const src = ac!.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  src.connect(to);
  src.start();
  return to;
}

export function toggleMusic() {
  on = !on;
  localStorage.setItem('gm.music', on ? 'on' : 'off');
  if (ac) master.gain.setTargetAtTime(on ? 0.5 : 0, ac.currentTime, 0.3);
  return on;
}

/** Ambience mode drops the beat out and leaves chords + room tone; murmur follows where you are. */
export function setMood(ambient: boolean, zone: ZoneId) {
  if (!ac) return;
  drums.gain.setTargetAtTime(ambient ? 0.08 : 0.5, ac.currentTime, 1.5);
  const busy = zone === 'cafe' || zone === 'boardgame' ? 0.05 : zone === 'street' ? 0.03 : 0.015;
  murmur.gain.setTargetAtTime(busy, ac.currentTime, 1);
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Where the listener is, for positional music and outdoor sounds; call every frame (throttled here). */
export function setPlace(zone: ZoneId, x: number, y: number, weather: WeatherId, hour: number) {
  if (!ac || performance.now() - lastPlace < 200) return;
  lastPlace = performance.now();
  const t = ac.currentTime, out = zone === 'street', cafe = zone === 'cafe';
  // Café music: full inside, through the walls elsewhere indoors, and from the door when out on the street.
  const d = Math.hypot(x - CAFE_OUT.x, y - CAFE_OUT.y), side = (x - CAFE_OUT.x) - (y - CAFE_OUT.y); // side: screen left/right in iso
  const level = cafe ? 1 : out ? clamp(1 - d / 16, 0.12, 0.75) : 0.3;
  music.gain.setTargetAtTime(level, t, 0.6);
  musicPan.pan.setTargetAtTime(out ? clamp(-side / 10, -0.8, 0.8) : 0, t, 0.6);
  musicLp.frequency.setTargetAtTime(cafe ? 20000 : out ? 1800 - clamp(d * 60, 0, 1100) : 600, t, 0.6);
  // Outdoors: muffled behind walls when inside (the crossfade is the filter + gain easing over ~1 s).
  outLp.frequency.setTargetAtTime(out ? 20000 : 450, t, 0.4);
  outdoor.gain.setTargetAtTime(out ? 1 : 0.35, t, 0.4);
  const wet = weather === 'rain', snow = weather === 'snow', night = hour >= 21 || hour < 6;
  rain.gain.setTargetAtTime(wet ? 0.05 : 0, t, 2);
  wind.gain.setTargetAtTime(snow ? 0.06 : weather === 'overcast' ? 0.03 : 0.012, t, 2);
  traffic.gain.setTargetAtTime(night ? 0.02 : 0.05, t, 2);
  birds = out && !wet && !snow && hour >= 5.5 && hour < 19 ? 1 : 0;
}

/** A two-note sparrow chirp, panned somewhere random. */
function chirp(t: number) {
  const pan = ac!.createStereoPanner();
  pan.pan.value = Math.random() * 1.6 - 0.8;
  pan.connect(outdoor);
  const g = gain(0, pan), o = ac!.createOscillator(), f = 2600 + Math.random() * 1400;
  o.type = 'sine';
  for (let i = 0; i < 2; i++) {
    const s = t + i * 0.13;
    o.frequency.setValueAtTime(f, s);
    o.frequency.exponentialRampToValueAtTime(f * 1.4, s + 0.07);
    g.gain.setValueAtTime(0.012, s);
    g.gain.exponentialRampToValueAtTime(0.0005, s + 0.09);
  }
  o.connect(g);
  o.start(t);
  o.stop(t + 0.3);
}

// Look-ahead scheduler: queue anything due in the next 300ms.
function schedule() {
  if (!ac || ac.state !== 'running') return;
  while (next < ac.currentTime + 0.3) {
    const step = beat % 32; // 8 eighth-notes per bar, 4 bars per pass of the half-progression
    const swing = beat % 2 ? BEAT * 0.08 : 0;
    const t = next + swing;
    if (beat % 16 === 0) chord(CHORDS[(beat / 16) % CHORDS.length], next, BEAT * 8);
    if (step % 8 === 0 || step % 8 === 5) kick(t);
    if (step % 8 === 4) snare(t);
    hat(t, beat % 2 ? 0.04 : 0.07);
    if (birds && Math.random() < 0.06) chirp(t + Math.random() * 0.2);
    if (beat % 4 === 2 && Math.random() < 0.35) pluck(CHORDS[Math.floor(beat / 16) % CHORDS.length], t);
    next += BEAT / 2;
    beat++;
  }
}

function chord(notes: number[], t: number, len: number) {
  for (const n of notes) for (const det of [-6, 5]) {
    const o = ac!.createOscillator();
    o.type = 'triangle';
    o.frequency.value = hz(n);
    o.detune.value = det;
    const g = gain(0, music);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.035, t + 0.4);
    g.gain.setTargetAtTime(0, t + len - 0.6, 0.3);
    o.connect(g);
    o.start(t);
    o.stop(t + len + 1);
  }
}

function pluck(notes: number[], t: number) {
  const o = ac!.createOscillator();
  o.type = 'sine';
  o.frequency.value = hz(notes[Math.floor(Math.random() * notes.length)] + 12);
  const g = gain(0, music);
  g.gain.setValueAtTime(0.05, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
  o.connect(g);
  o.start(t);
  o.stop(t + 0.9);
}

function kick(t: number) {
  const o = ac!.createOscillator();
  o.frequency.setValueAtTime(120, t);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.15);
  const g = gain(0, drums);
  g.gain.setValueAtTime(0.5, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
  o.connect(g);
  o.start(t);
  o.stop(t + 0.32);
}

function burst(t: number, len: number, level: number, type: BiquadFilterType, freq: number) {
  const src = ac!.createBufferSource();
  src.buffer = noise;
  const f = ac!.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  const g = gain(0, drums);
  g.gain.setValueAtTime(level, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  src.connect(f).connect(g);
  src.start(t, Math.random());
  src.stop(t + len);
}

const snare = (t: number) => burst(t, 0.18, 0.18, 'bandpass', 1800);
const hat = (t: number, level: number) => burst(t, 0.05, level, 'highpass', 7000);

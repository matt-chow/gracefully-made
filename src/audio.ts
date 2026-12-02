// Procedural lo-fi: warm jazzy chords, a soft swung beat, vinyl crackle and café murmur. No audio files.
import type { ZoneId } from '../shared/state.ts';

let ac: AudioContext | null = null;
let master: GainNode, drums: GainNode, murmur: GainNode, noise: AudioBuffer;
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
  drums = gain(0.5, master);
  murmur = gain(0, master);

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

  next = ac.currentTime + 0.1;
  setInterval(schedule, 100);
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
    const g = gain(0, master);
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
  const g = gain(0, master);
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

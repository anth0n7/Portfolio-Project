// Room sounds. Tape clicks are synthesized (no files to load). A tape's music plays only if the tape has a
// track, and only after a click, which is also what browsers require before playing audio.
// Mute is remembered in localStorage and announced with a `room:muted` event.

const KEY = 'room-muted';
let ctx: AudioContext | null = null;
let music: HTMLAudioElement | null = null;
let stopped = false; // the visitor pressed "Stop music" (the tape stays in the player)

/** Whether a tape's music is playing. Changes are announced with a `room:music` event. */
export const isMusicOn = () => !!music && !stopped;
const announceMusic = () => document.dispatchEvent(new CustomEvent('room:music', { detail: isMusicOn() }));

export const isMuted = () => localStorage.getItem(KEY) === '1';

export function setMuted(m: boolean) {
  localStorage.setItem(KEY, m ? '1' : '0');
  if (music) music.muted = m;
  document.dispatchEvent(new CustomEvent('room:muted', { detail: m }));
}

function audio() {
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function noise(a: AudioContext, seconds: number) {
  const buf = a.createBuffer(1, Math.ceil(a.sampleRate * seconds), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buf;
  return src;
}

/** A short plastic click: filtered noise with a fast decay. */
function click(a: AudioContext, at: number, freq: number, level: number) {
  const n = noise(a, 0.05);
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = 1.2;
  const g = a.createGain();
  g.gain.setValueAtTime(level, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + 0.045);
  n.connect(f).connect(g).connect(a.destination);
  n.start(at);
}

/** A low body thump, for the cassette door. */
function thump(a: AudioContext, at: number, level: number) {
  const o = a.createOscillator();
  o.frequency.setValueAtTime(140, at);
  o.frequency.exponentialRampToValueAtTime(55, at + 0.09);
  const g = a.createGain();
  g.gain.setValueAtTime(level, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + 0.12);
  o.connect(g).connect(a.destination);
  o.start(at);
  o.stop(at + 0.13);
}

export function sfx(kind: 'load' | 'eject' | 'switch' | 'pick') {
  if (isMuted()) return;
  try {
    const a = audio();
    const t = a.currentTime + 0.01;
    if (kind === 'load') {
      click(a, t, 2400, 0.35);
      thump(a, t + 0.02, 0.35);
      click(a, t + 0.16, 3200, 0.22); // play key
    } else if (kind === 'eject') {
      click(a, t, 3000, 0.25);
      thump(a, t + 0.05, 0.22);
      click(a, t + 0.12, 1800, 0.18);
    } else if (kind === 'switch') {
      click(a, t, 2800, 0.3);
    } else {
      click(a, t, 1500, 0.12);
    }
  } catch {
    // No audio available: the room works silently.
  }
}

/**
 * Starts a tape's music at zero volume. Call it during the click that picks the tape: browsers (Safari above all)
 * only let audio start inside a click, and the tape takes a second to reach the player. `fadeInTrack` brings the
 * music up once it's there. (iPhones ignore volume, so there the music is heard from the click.)
 */
export function cueTrack(src: string | undefined) {
  stopTrack();
  if (!src) return;
  const m = new Audio(src);
  m.loop = true;
  m.volume = 0;
  m.muted = isMuted();
  music = m;
  stopped = false;
  m.play().catch(() => {});
  announceMusic();
}

export function fadeInTrack() {
  if (music) void fade(music, 0.6, 1200);
}

export function stopTrack() {
  const m = music;
  music = null;
  stopped = false;
  if (m) fade(m, 0, 500).then(() => m.pause());
  announceMusic();
}

/** The "Stop music" button: the music stops, the tape stays in. Playing again carries on where it stopped. */
export function stopMusic() {
  const m = music;
  if (!m || stopped) return;
  stopped = true;
  fade(m, 0, 400).then(() => stopped && music === m && m.pause());
  announceMusic();
}

/** Plays `src`: carries on after "Stop music", or starts it (a tape opened from a link starts silent). */
export function playMusic(src: string) {
  const m = music;
  if (!m) {
    cueTrack(src);
    fadeInTrack();
    return;
  }
  if (!stopped) return;
  stopped = false;
  m.play().catch(() => {});
  void fade(m, 0.6, 800);
  announceMusic();
}

function fade(m: HTMLAudioElement, to: number, ms: number) {
  return new Promise<void>((done) => {
    const from = m.volume;
    const start = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      m.volume = from + (to - from) * k;
      if (k < 1) requestAnimationFrame(step);
      else done();
    };
    requestAnimationFrame(step);
  });
}

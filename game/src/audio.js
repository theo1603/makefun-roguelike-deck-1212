// WebAudio synth SFX — no audio files. Lazily created on first user gesture.
let ctx = null, muted = false;
export const toggleMute = () => (muted = !muted);
export const isMuted = () => muted;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, gain = 0.1, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = c.createBufferSource(); src.buffer = buf;
  const g = c.createGain(); g.gain.value = gain;
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
  src.connect(f).connect(g).connect(c.destination); src.start(t);
}
export const sfx = {
  card: () => { noise(0.08, 0.05); tone(520, 0.07, 'triangle', 0.05, 240); },
  hit: () => { noise(0.12, 0.14); tone(140, 0.14, 'square', 0.07, -70); },
  block: () => tone(300, 0.12, 'triangle', 0.09, -60),
  hurt: () => { tone(220, 0.2, 'sawtooth', 0.09, -120); noise(0.1, 0.08); },
  poison: () => tone(700, 0.25, 'sine', 0.07, -450),
  buff: () => { tone(440, 0.12, 'triangle', 0.08); tone(660, 0.16, 'triangle', 0.08, 0, 0.09); },
  gold: () => { tone(1320, 0.09, 'sine', 0.07); tone(1760, 0.14, 'sine', 0.07, 0, 0.07); },
  death: () => tone(320, 0.5, 'sawtooth', 0.08, -260),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.1, 0, i * 0.13)),
  turn: () => tone(392, 0.1, 'triangle', 0.06, 80),
  click: () => tone(800, 0.05, 'sine', 0.05),
};

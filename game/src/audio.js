// audio.js — synthesized match sound with WebAudio only: referee whistle, ball
// thump, post clang, crowd swell on goals and a soft harbour ambience. No audio
// files, no network; sound starts on the first user gesture and M mutes it.
let ctx = null;
function ac() {
  if (!window.__audioUnlocked) return null;
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0) {
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), c.currentTime + dur);
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}
export const sfx = {
  whistle(muted) { if (!muted) { tone(2200, 0.12, 'square', 0.05); setTimeout(() => tone(2200, 0.18, 'square', 0.05), 130); } },
  thump(muted) { if (!muted) tone(120, 0.12, 'sine', 0.2, -60); },
  clang(muted) { if (!muted) { tone(1240, 0.3, 'triangle', 0.1); tone(1860, 0.22, 'triangle', 0.06); } },
  goal(muted) {
    if (muted) return;
    const c = ac(); if (!c) return;
    const len = c.sampleRate * 1.2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900;
    const g = c.createGain(); g.gain.value = 0.25;
    src.connect(f); f.connect(g); g.connect(c.destination); src.start();
    tone(523, 0.4, 'triangle', 0.08); tone(784, 0.5, 'triangle', 0.08);
  },
};

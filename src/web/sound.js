// Every sound is made here from plain waves and noise. There are no audio files.
let ctx = null, out = null, muted = false, hiss = null;
export const isMuted = () => muted;
export function mute(v) { muted = v; if (out) out.gain.value = v ? 0 : 0.9; }
export function wake() {
  if (!ctx && navigator.userActivation && !navigator.userActivation.hasBeenActive) return; // browsers stay silent until the first tap
  if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = muted ? 0 : 0.9; out.connect(ctx.destination); hiss = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ctx.state === "suspended") ctx.resume();
}
function noise(freq, wide, loud, long, to = freq) { const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss; f.type = "bandpass"; f.Q.value = wide; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.0001, t + long); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.2, long); }
function knock(freq, loud, long) { const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.6, t + long); g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(g).connect(out); o.start(t); o.stop(t + long); }
let last = 0;
// One stop of the wheel: a dry click of card on card, a little louder when it goes fast.
export function click(speed) { if (!ctx || muted || ctx.currentTime - last < 0.022) return; last = ctx.currentTime; const k = Math.min(1, 0.45 + speed / 900); noise(2600, 1.4, 0.75 * k, 0.022); knock(210, 0.35 * k, 0.04); }
export function rest() { if (ctx) { noise(900, 1, 0.45, 0.05); knock(130, 0.6, 0.1); } }
export function paper(up) { if (ctx) noise(up ? 700 : 2600, 0.7, 0.35, 0.34, up ? 3000 : 600); }

// The drum roll: many small hits on a snare, softer and then louder. It has its own volume, so that it can stop at once.
let drum = null;
function hit(t, loud, long, freq, to) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss; f.type = "bandpass"; f.Q.value = 0.8; f.frequency.value = freq; g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.0001, t + long); s.connect(f).connect(g).connect(to); s.start(t, Math.random() * 0.2, long); }
export function roll(long) {
  hush(); if (!ctx) return; drum = ctx.createGain(); drum.connect(out);
  for (let t = 0, i = 0; t < long - 0.03; t += 0.043 + Math.random() * 0.006, i++) { const k = 0.1 + 0.34 * (t / long) ** 2; hit(ctx.currentTime + t, k * (i % 2 ? 0.75 : 1), 0.07, i % 2 ? 1500 : 1900, drum); }
}
export function hush() { if (!drum) return; const d = drum; drum = null; d.gain.setTargetAtTime(0, ctx.currentTime, 0.012); setTimeout(() => d.disconnect(), 150); }
// The answer: one big drum, a cymbal and three happy notes.
export function tada() {
  if (!ctx) return; const t = ctx.currentTime; knock(120, 0.8, 0.28); hit(t, 0.4, 0.49, 6500, out);
  for (const [f, at, long] of [[523, 0, 0.13], [659, 0.12, 0.13], [784, 0.24, 0.6]]) for (const [m, loud] of [[1, 0.16], [2, 0.05], [3, 0.025]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "triangle"; o.frequency.value = f * m; g.gain.setValueAtTime(0.0001, t + at); g.gain.linearRampToValueAtTime(loud, t + at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + at + long); o.connect(g).connect(out); o.start(t + at); o.stop(t + at + long); }
}

// Every sound is made here from plain waves and noise. There are no audio files.
let ctx = null, out = null, muted = false, hiss = null;
export const isMuted = () => muted;
export function mute(v) { muted = v; if (out) out.gain.value = v ? 0 : 0.9; }
export function wake() {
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

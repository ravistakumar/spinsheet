// spinsheet's own letters, drawn as single round strokes. Fonts differ between computers. These don't, so the
// sheet that comes out of the printer has exactly the letters that were measured and checked.
import { trace } from "./pen.js";

const BOWL = "O31 35 31 35 0 360";
const G = {
  A: "M0 0L36 100L72 0M13 35L59 35", B: "M34 54L0 54M0 54L0 100L33 100O33 77 23 23 90 -90M0 54L0 0L34 0O35 27 28 27 -90 90", C: "O44 50 44 50 46 314", D: "M0 0L0 100L28 100O28 50 46 50 90 -90L0 0",
  E: "M56 100L0 100L0 0L58 0M0 52L48 52", F: "M56 100L0 100L0 0M0 50L46 50", G: "O44 50 44 50 46 360L88 46L54 46", H: "M0 0L0 100M70 0L70 100M0 52L70 52", I: "M0 0L0 100", J: "M42 100L42 28O20 28 22 28 0 -160",
  K: "M0 0L0 100M60 100L0 38M21 60L64 0", L: "M0 100L0 0L52 0", M: "M0 0L0 100L42 32L84 100L84 0", N: "M0 0L0 100L68 0L68 100", O: "O47 50 47 50 90 450", P: "M0 0L0 100L33 100O33 72 28 28 90 -90L0 44",
  Q: "O47 50 47 50 90 450M58 26L92 -6", R: "M0 0L0 100L33 100O33 72 28 28 90 -90L0 44M32 44L64 0", S: "O33 75 29 25 35 270O33 25 33 25 90 -150", T: "M0 100L68 100M34 100L34 0", U: "M0 100L0 34O34 34 34 34 180 360L68 100",
  V: "M0 100L36 0L72 100", W: "M0 100L27 0L53 80L79 0L106 100", X: "M0 0L64 100M0 100L64 0", Y: "M0 100L35 46L70 100M35 46L35 0", Z: "M2 100L62 100L0 0L64 0",
  a: `${BOWL}M62 70L62 0`, b: `M0 100L0 0U${BOWL}`, c: "O31 35 31 35 48 312", d: `${BOWL}M62 100L62 0`, e: "M1 37L62 37O31 35 31 35 3 316", f: "O35 79 20 21 70 180L15 0M0 68L36 68", g: `${BOWL}M62 70L62 -6O32 -6 30 24 0 -150`,
  h: "M0 100L0 0M0 42O28 42 28 28 180 0L56 0", i: "M0 70L0 0D0 95", j: "M16 70L16 -12O0 -12 16 17 0 -100D16 95", k: "M0 100L0 0M46 70L0 27M18 43L50 0", l: "M0 100L0 15O14 15 14 15 180 280", m: "M0 70L0 0M0 47O22 47 22 23 180 0L44 0M44 47O66 47 22 23 180 0L88 0",
  n: "M0 70L0 0M0 42O28 42 28 28 180 0L56 0", o: "O32 35 32 35 90 450", p: `M0 70L0 -30U${BOWL}`, q: `${BOWL}M62 70L62 -30`, r: "M0 70L0 0M0 42O25 42 25 28 180 65", s: "O24 53 21 17 35 270O24 18 24 18 90 -150",
  t: "M15 95L15 20O33 20 18 20 180 285M0 70L36 70", u: "M0 70L0 28O28 28 28 28 180 360L56 70M56 28L56 0", v: "M0 70L28 0L56 70", w: "M0 70L21 0L42 58L63 0L84 70", x: "M0 0L50 70M0 70L50 0", y: "M0 70L29 0M58 70L18 -30", z: "M2 70L50 70L0 0L52 0",
  0: "O33 50 33 50 90 450", 1: "M0 80L24 100L24 0", 2: "O32 70 30 30 160 -38L0 0L64 0", 3: "O30 77 26 23 150 -90L22 54M30 54O31 27 31 27 90 -150", 4: "M50 0L50 100L0 30L66 30", 5: "M56 100L8 100L4 53O29 32 33 32 140 -150",
  6: "M46 100L5 48U O32 32 32 32 150 510", 7: "M0 100L62 100L20 0", 8: "O32 77 24 23 270 630U O32 27 32 27 90 450", 9: "O32 68 32 32 -30 330M60 52L18 0",
  ".": "D0 2", ",": "M4 5L-4 -16", "!": "M0 100L0 32D0 2", "?": "O26 74 26 26 165 -62L26 32D26 2", "'": "M0 100L0 78", '"': "M0 100L0 78M20 100L20 78", "-": "M0 36L30 36", "–": "M0 36L50 36", "—": "M0 36L80 36", ":": "D0 62D0 6", ";": "D4 62M8 7L0 -14",
  "(": "O44 38 44 70 125 235", ")": "O0 38 44 70 55 -55", "/": "M0 -8L42 108", "&": "M72 0L20 64C4 84 14 100 32 100C52 100 56 78 38 64L22 53C-10 32 2 0 30 0C52 0 66 22 68 44", "+": "M0 40L54 40M27 67L27 13", "=": "M0 52L50 52M0 28L50 28", "%": "O16 82 16 18 0 360U O66 18 16 18 0 360M72 100L10 0",
  "#": "M18 0L30 100M50 0L62 100M4 66L76 66M0 34L72 34", "*": "M22 100L22 56M3 89L41 67M3 67L41 89", "°": "O12 88 12 12 0 360", "×": "M0 14L46 60M0 60L46 14", "→": "M0 40L74 40M48 64L74 40L48 16", "←": "M74 40L0 40M26 64L0 40L26 16", "$": "O30 72 26 20 35 270O30 32 30 20 90 -150M30 112L30 -10", "€": "O46 50 40 50 50 310M0 60L56 60M0 40L52 40",
  "£": "O42 74 24 26 25 180L18 0M0 0L62 0M4 46L46 46", "·": "D0 40", "@": "O46 40 46 58 -60 290M64 40O46 40 18 20 0 360L64 28O76 32 12 12 200 330", ø: "O32 35 32 35 90 450M4 -8L60 78", Ø: "O47 50 47 50 90 450M10 -8L84 108", æ: `${BOWL}M62 70L62 0M62 37L122 37O92 35 30 35 3 316`, Æ: "M0 0L50 100L108 100M16 34L56 34M56 100L56 0L110 0M56 52L98 52", œ: "O32 35 32 35 90 450M64 37L124 37O94 35 30 35 3 316",
  ß: "M0 0L0 76O24 76 24 24 180 0C48 62 30 62 30 52C30 38 58 40 58 20C58 2 38 -4 24 4", ł: "M8 100L8 15O22 15 14 15 180 280M-6 42L24 66", Ł: "M6 100L6 0L58 0M-8 38L34 66", đ: `${BOWL}M62 100L62 0M42 86L78 86`, ð: "O31 32 31 32 0 360M62 32C62 70 40 92 16 100M20 76L52 96", þ: `M0 100L0 -30U${BOWL}`, ı: "M0 70L0 0", "¿": "O26 -2 26 26 -15 -242 L26 40D26 70", "¡": "M0 38L0 -30D0 68",
};
const MARKS = { "\u0300": "M-18 104L4 86", "\u0301": "M-4 86L18 104", "\u0302": "M-18 86L0 103L18 86", "\u0303": "M-22 88C-14 108 -4 100 2 95C8 90 16 86 22 102", "\u0304": "M-19 94L19 94", "\u0306": "O0 104 18 16 200 340", "\u0308": "D-14 95D14 95", "\u030a": "O0 98 10 10 0 360", "\u030b": "M-14 86L-4 104M8 86L18 104", "\u030c": "M-18 103L0 86L18 103", "\u0307": "D0 95", "\u0327": "M0 0C2 -8 16 -12 6 -24L-6 -24", "\u0328": "M0 0C-14 -14 -6 -26 8 -24" };
const SAME = { "’": "'", "‘": "'", "`": "'", "´": "'", "“": '"', "”": '"', "„": '"', "‐": "-", "‑": "-", "−": "–", "…": "...", "½": "1/2", "¼": "1/4", "¾": "3/4", "\u00a0": " ", "\u202f": " ", "•": "·" };

export const clean = (s) => [...s.normalize("NFC")].map((c) => SAME[c] ?? c).join("");
const plain = (ch) => { const d = ch.normalize("NFD"); return d.length > 1 && !G[ch] ? [d[0], [...d.slice(1)]] : [ch, []]; };
export const canDraw = (ch) => { if (ch === " ") return true; const [b, m] = plain(ch); return !!G[b] && m.every((x) => MARKS[x]); };

const made = new Map();
// One letter: its lines, moved so that its ink starts at x = 0, and how wide it is.
export function glyph(ch) {
  if (made.has(ch)) return made.get(ch);
  const [base, marks] = plain(ch), low = base === base.toLowerCase(), b = marks.length && base === "i" ? "ı" : base;
  let lines = trace(G[b] ?? "").map((l) => l.map((p) => [...p]));
  let lo = Math.min(...lines.flat().map((p) => p[0])), hi = Math.max(...lines.flat().map((p) => p[0])); if (!lines.length) lo = hi = 0;
  for (const m of marks) { const under = m === "\u0327" || m === "\u0328", up = under ? 0 : low ? (/[bdfhklt]/.test(base) ? 26 : 0) : 26; for (const l of trace(MARKS[m])) lines.push(l.map(([x, y]) => [x + (lo + hi) / 2, y + up])); }
  lines = lines.map((l) => l.map(([x, y]) => [x - lo, y])); const g = { lines, wide: hi - lo, side: null }; made.set(ch, g); return g;
}
// How far the ink reaches to the left and to the right, in ten slices. Letters that lean away from each other sit closer.
const SLICES = 11;
function sides(g) {
  if (g.side) return g.side; const L = Array(SLICES).fill(Infinity), R = Array(SLICES).fill(-Infinity);
  for (const l of g.lines) for (let i = 0; i < l.length; i++) { const p = l[i], q = l[Math.min(i + 1, l.length - 1)]; for (let t = 0; t <= 1; t += 0.125) { const x = p[0] + (q[0] - p[0]) * t, k = Math.max(0, Math.min(SLICES - 1, Math.round((p[1] + (q[1] - p[1]) * t) / 10))); L[k] = Math.min(L[k], x); R[k] = Math.max(R[k], x); } }
  return (g.side = { L, R });
}
const GAP = 27, SPACE = 66, kerned = new Map();
function step(a, b) {
  const key = a + b; if (kerned.has(key)) return kerned.get(key); const A = sides(glyph(a)), B = sides(glyph(b)); let near = Infinity;
  for (let i = 0; i < SLICES; i++) for (let j = Math.max(0, i - 2); j <= Math.min(SLICES - 1, i + 2); j++) if (A.R[i] > -Infinity && B.L[j] < Infinity) near = Math.min(near, glyph(a).wide - A.R[i] + B.L[j]);
  const v = glyph(a).wide + GAP - Math.min(16, Number.isFinite(near) ? near * 0.7 : 10); kerned.set(key, v); return v;
}
// The letters of one line of text with the place of each, and the width of the whole line.
export function setLine(text) {
  const out = []; let x = 0, last = null;
  for (const ch of text) { if (ch === " ") { if (last) x += glyph(last).wide + SPACE; last = null; continue; } if (last) x += step(last, ch); out.push({ ch, x }); last = ch; }
  return { letters: out, wide: last ? x + glyph(last).wide : Math.max(0, x - SPACE) };
}
export const LINE = 146; // from one line of text to the next

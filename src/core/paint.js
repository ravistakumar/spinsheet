// Turns a layout into the two printed discs, as SVG text in millimetres. The printer, the screen and the check all read this same text.
import { R } from "./layout.js";
import { PATTERNS } from "./recipe.js";

export const INK = "#1d1a16";
export const PAPER = "#ffffff";
const f = (v) => String(Math.round(v * 100) / 100 || 0);
const pt = ([x, y]) => `${f(x)} ${f(y)}`, line = (p) => (p.length === 2 && p[0][0] === p[1][0] && p[0][1] === p[1][1] ? `M${pt(p[0])}h0` : `M${p.map(pt).join("L")}`);
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => `#${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
const light = (c) => { const [r, g, b] = rgb(c).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const x = light(a), y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export const inkOn = (...c) => (Math.min(...c.map((v) => contrast(v, INK))) >= Math.min(...c.map((v) => contrast(v, "#ffffff"))) ? INK : "#ffffff");
const round = (r, a0 = 0, a1 = 2 * Math.PI) => { const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * Math.max(r / 1.6, 4))); return Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [r * Math.sin(a), -r * Math.cos(a)]; }); };
const area = (part, points, fill, more = "") => `<path data-part="${part}"${more} fill="${fill}" d="${line(points)}Z"/>`;

function marks(g, colors) {
  // Neighbouring strokes with the same pen go into one path.
  let out = "", d = "", last = ""; const end = () => { if (d) out += `<path ${last} d="${d}"/>`; d = ""; };
  for (const m of g.marks) { const c = (v) => (v === null ? "none" : colors[v] ?? v), k = `fill="${c(m.fill)}"${m.line ? ` stroke="${c(m.line)}" stroke-width="${f(m.w)}"` : ""}`; if (k !== last || m.fill) { end(); last = k; } d += line(m.p) + (m.fill ? "Z" : ""); }
  end(); return `<g data-part="${g.part}"${g.row !== undefined ? ` data-row="${g.row}"` : ""}${g.col !== undefined ? ` data-col="${g.col}"` : ""}${g.cap ? ` data-cap="${g.cap.toFixed(4)}"` : ""} stroke-linecap="round" stroke-linejoin="round">${out}</g>`;
}
export const corners = (w, r = 1.5) => { const x = w.w / 2, y = w.h / 2, out = []; for (const [sx, sy, a] of [[1, -1, 0], [1, 1, 90], [-1, 1, 180], [-1, -1, 270]]) for (let i = 0; i <= 4; i++) { const t = ((a + i * 22.5) * Math.PI) / 180; out.push([w.x + sx * (x - r) + r * Math.sin(t), w.y + sy * (y - r) - r * Math.cos(t)]); } return out; };

// The hidden disc with all the answers. Its rim stays in sight and carries the choices.
export function backDisc(l, recipe, { save = false } = {}) {
  const { rim } = recipe.colors, tints = save ? [PAPER, PAPER, PAPER] : [rim, mix(rim, light(rim) > 0.3 ? "#ffffff" : "#000000", 0.3), mix(rim, light(rim) > 0.3 ? "#ffffff" : "#000000", 0.15)], a = (2 * Math.PI) / l.n, ink = inkOn(...tints), low = R.front - 3.5;
  let out = area("paper", round(R.back), PAPER);
  for (let i = 0; i < l.n; i++) out += area("slice", [...round(R.back, (i - 0.5) * a, (i + 0.5) * a), ...round(low, (i + 0.5) * a, (i - 0.5) * a)], l.n % 2 && i === l.n - 1 ? tints[2] : tints[i % 2]);
  for (let i = 0; i < l.n; i++) { const [x, y] = [Math.sin((i + 0.5) * a), -Math.cos((i + 0.5) * a)]; out += `<path data-part="tick" fill="none" stroke="${ink}" stroke-width="0.3" d="${line([[x * low, y * low], [x * R.back, y * R.back]])}"/>`; }
  for (const g of l.back) out += marks(g, { ink: g.part === "choice" ? ink : INK, tint: save ? PAPER : recipe.colors.tint });
  return `${out}<path data-part="cut" fill="none" stroke="${INK}" stroke-width="0.25" d="${line(round(R.back))}Z"/>${pin()}`;
}
const pin = () => `<path data-part="hole" fill="${PAPER}" stroke="${INK}" stroke-width="0.25" d="${line(round(R.hole))}Z"/><path data-part="tick" fill="none" stroke="${INK}" stroke-width="0.2" d="M-3 0h1.2M1.8 0h1.200M0 -3v1.200M0 1.800v1.200"/>`.replace(/(\.\d)00/g, "$1");

const WAYS = {
  plain: () => "", rays: (c) => Array.from({ length: 12 }, (_, i) => area("pattern", [[0, 0], ...round(R.front, (i * Math.PI) / 6 - Math.PI / 24, (i * Math.PI) / 6 + Math.PI / 24)], c)).join(""),
  rings: (c) => [72, 52, 32].map((r) => area("pattern", [...round(r), ...round(r - 10).reverse()], c)).join(""),
  dots: (c) => { let o = ""; for (let j = -8; j <= 8; j++) for (let i = -9; i <= 9; i++) { const x = i * 10 + (j % 2 ? 5 : 0), y = j * 8.7; if (Math.hypot(x, y) < R.front - 3) o += area("pattern", round(1.9).map(([a, b]) => [a + x, b + y]), c); } return o; },
  petals: (c) => Array.from({ length: 8 }, (_, i) => { const t = (i * Math.PI) / 4, p = Array.from({ length: 25 }, (_, k) => { const u = (k / 24) * 2 * Math.PI, x = 19 * Math.sin(u), y = -42 - 34 * Math.cos(u); return [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)]; }); return area("pattern", p, c); }).join(""),
  halves: (c) => area("pattern", round(R.front, Math.PI / 2, 1.5 * Math.PI), c),
};
if (PATTERNS.some((p) => !WAYS[p])) throw new Error("a pattern is missing");

// The cover. "screen" really has holes. On paper the windows are hatched, because they still have to be cut out.
export function frontDisc(l, recipe, { save = false, screen = false } = {}) {
  const base = save ? PAPER : recipe.colors.cover, ink0 = inkOn(base), other = mix(base, ink0 === INK ? "#ffffff" : "#000000", 0.16), ink = save ? INK : inkOn(base, other), frame = save ? INK : ink === INK ? "#ffffff" : mix(recipe.colors.rim, "#ffffff", 0.35);
  let out = area("paper", round(R.front), base); if (!save) out += (WAYS[recipe.pattern] ?? WAYS.plain)(other);
  if (l.ring) { const a = (2 * Math.PI) / l.n; out += area("band", [...round(R.front), ...round(l.ring).reverse()], save ? PAPER : mix(base, ink === INK ? "#000000" : "#ffffff", 0.12)); for (let i = 0; i < l.n; i++) { const [x, y] = [Math.sin((i + 0.5) * a), -Math.cos((i + 0.5) * a)]; out += `<path data-part="tick" fill="none" stroke="${ink}" stroke-width="0.25" d="${line([[x * l.ring, y * l.ring], [x * R.front, y * R.front]])}"/>`; } out += `<path data-part="tick" fill="none" stroke="${ink}" stroke-width="0.4" d="${line(round(l.ring))}Z"/>`; }
  for (const w of l.windows) out += area("frame", corners({ ...w, w: w.w + 2.2, h: w.h + 2.2 }, 2.4), frame);
  for (const g of l.front) out += marks(g, { ink: g.part === "inner" ? (save ? INK : inkOn(mix(base, ink === INK ? "#000000" : "#ffffff", 0.12))) : ink, tint: save ? PAPER : recipe.colors.tint });
  if (!l.ring) out += area("pointer", [[0, -R.front + 0.6], [3.4, -R.front + 5.6], [-3.4, -R.front + 5.6]], ink);
  for (const w of l.windows) out += `<path data-part="window" data-col="${w.col}" fill="${screen ? "none" : "url(#cutout)"}" stroke="${screen ? "none" : INK}" stroke-width="0.25" d="${line(corners(w))}Z"/>`;
  return `${out}<path data-part="cut" fill="none" stroke="${INK}" stroke-width="0.25" d="${line(round(R.front))}Z"/>${pin()}`;
}
export const HATCH = '<defs><pattern id="cutout" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2.4" height="2.4" fill="#fff"/><path d="M0 0v2.4" stroke="#8a8a8a" stroke-width="0.5"/></pattern></defs>';

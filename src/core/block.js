// Sets words, symbols and color spots as one block of ink, and knows its exact size.
// A mark is { p: points in mm, w: pen width or 0, line: color or null, fill: color or null }. y goes down here.
import { glyph, setLine, LINE } from "./font.js";
import { symbol } from "./symbols.js";
export const PEN = 13;
export const BOLD = 18;

// The best way to break a text into at most n lines, so that the longest line is as short as possible.
export function wrap(text, n, tidy = true) {
  // "tidy" keeps "a goose" together: a tiny word never ends a line if the next word is short.
  const words = []; for (const w of text.split(" ")) { const last = words.at(-1); if (tidy && last && last.length <= 3 && !last.includes(" ") && last.length + w.length <= 7) words[words.length - 1] = `${last} ${w}`; else words.push(w); }
  const wide = (i, j) => setLine(words.slice(i, j).join(" ")).wide, memo = new Map();
  const best = (i, k) => {
    if (i === words.length) return [0, []]; if (k === 0) return [Infinity, []]; const key = i * 8 + k; if (memo.has(key)) return memo.get(key); let b = [Infinity, []];
    for (let j = i + 1; j <= words.length; j++) { const w = wide(i, j), [rest, lines] = best(j, k - 1), m = Math.max(w, rest); if (m < b[0]) b = [m, [words.slice(i, j).join(" "), ...lines]]; if (w > b[0]) break; }
    memo.set(key, b); return b;
  };
  return best(0, n)[1];
}
export function box(marks) { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const m of marks) for (const [x, y] of m.p) { const h = m.line ? m.w / 2 : 0; if (x - h < a) a = x - h; if (y - h < b) b = y - h; if (x + h > c) c = x + h; if (y + h > d) d = y + h; } return [a, b, c, d]; }
export const shift = (marks, dx, dy, s = 1) => marks.map((m) => ({ ...m, w: m.w * s, p: m.p.map(([x, y]) => [x * s + dx, y * s + dy]) }));
const centre = (marks) => { const [a, b, c, d] = box(marks); return { marks: shift(marks, -(a + c) / 2, -(b + d) / 2), w: c - a, h: d - b }; };

// Words with capitals 1 mm high, around the middle of their ink.
export function letters(lines, { pen = PEN, color = "ink" } = {}) {
  const marks = [];
  lines.forEach((t, i) => { const { letters: l, wide } = setLine(t); for (const { ch, x } of l) for (const p of glyph(ch).lines) marks.push({ p: p.map(([a, b]) => [(a + x - wide / 2) / 100, (i * LINE - b) / 100]), w: pen / 100, line: color, fill: null }); });
  return centre(marks);
}
export function sign(name, size, { ink = "ink", tint = "tint", pen = 7 } = {}) {
  const marks = []; for (const part of symbol(name)) for (const p of part.lines) marks.push({ p: p.map(([x, y]) => [(x / 100) * size, (-y / 100) * size]), w: part.line ? (pen / 100) * size : 0, line: part.line ? ink : null, fill: part.fill === "tint" ? tint : part.fill === "ink" ? ink : null });
  return centre(marks);
}
const SPOT = Array.from({ length: 33 }, (_, i) => { const a = (i * Math.PI) / 16; return [Math.cos(a), Math.sin(a)]; });
const spot = (color, size) => centre([{ p: SPOT.map(([x, y]) => [(x * size) / 2, (y * size) / 2]), w: 0.13, line: "ink", fill: color }]);

// One answer in at most n lines, with its symbol or color spot beside or above the words. Capitals are 1 mm high here and get scaled later.
export function set(answer, n, above, tidy) {
  const t = answer.text ? letters(wrap(answer.text, n, tidy)) : null; if (!answer.symbol && !answer.color) return t;
  const art = (size) => (answer.symbol ? sign(answer.symbol, size) : spot(answer.color, size)); if (!t) return art(answer.symbol ? 4 : 3.2);
  const a = art(Math.max(answer.symbol ? 3 : 2.2, Math.min(3.6, t.h)));
  if (above) { const h = a.h + 0.7 + t.h; return { w: Math.max(a.w, t.w), h, marks: [...shift(a.marks, 0, -h / 2 + a.h / 2), ...shift(t.marks, 0, h / 2 - t.h / 2)] }; }
  const w = a.w + 0.9 + t.w; return { w, h: Math.max(a.h, t.h), marks: [...shift(a.marks, -w / 2 + a.w / 2, 0), ...shift(t.marks, w / 2 - t.w / 2, 0)] };
}

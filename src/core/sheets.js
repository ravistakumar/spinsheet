// The two sheets for the printer, 190 by 257 mm, which fits inside both A4 and Letter. All words are drawn with
// spinsheet's own letters, so nothing on the sheet depends on the fonts of the computer.
import { glyph, setLine } from "./font.js";
import { trace } from "./pen.js";
import { backDisc, frontDisc, HATCH, INK } from "./paint.js";
export const PAGE = { w: 190, h: 257 };

const f = (v) => String(Math.round(v * 100) / 100), path = (p) => (p.length === 2 && p[0][0] === p[1][0] && p[0][1] === p[1][1] ? `M${f(p[0][0])} ${f(p[0][1])}h0` : `M${p.map((q) => `${f(q[0])} ${f(q[1])}`).join("L")}`);
const inkPath = (d, w, more = "") => `<path fill="none" stroke="${INK}" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round"${more} d="${d}"/>`;
// Words that start at x and break before they get wider than "width". Returns the ink and where the next line would go.
export function words(text, x, y, cap, width, bold = 13) {
  const s = cap / 100, rows = [""]; for (const w of text.split(" ")) { const t = `${rows.at(-1)} ${w}`.trim(); if (rows.at(-1) && setLine(t).wide * s > width) rows.push(w); else rows[rows.length - 1] = t; }
  let d = ""; rows.forEach((t, i) => { for (const { ch, x: gx } of setLine(t).letters) for (const l of glyph(ch).lines) d += path(l.map(([a, b]) => [x + (a + gx) * s, y + i * cap * 1.62 - b * s])); });
  return { svg: inkPath(d, cap * (bold / 100)), next: y + rows.length * cap * 1.62, wide: Math.max(...rows.map((t) => setLine(t).wide * s)) };
}
const drawing = (text, x, y, s, w = 0.45) => inkPath(trace(text).map((l) => path(l.map(([a, b]) => [x + a * s, y - b * s])) + (l.closed ? "Z" : "")).join(""), w);
const ruler = (x, y) => `${inkPath(`M${x} ${y - 2.5}v5M${x + 50} ${y - 2.5}v5M${x} ${y}h50${[10, 20, 30, 40].map((v) => `M${x + v} ${y - 1.2}v2.4`).join("")}`, 0.35, ' data-part="ruler"')}${words("This line must be 5 cm long.", x, y + 6.6, 2.3, 60).svg}${words("If it isn't, print again at 100%.", x, y + 10.6, 2.3, 60).svg}`;
const page = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PAGE.w} ${PAGE.h}" width="${PAGE.w}mm" height="${PAGE.h}mm">${HATCH}${body}</svg>`;

// Three ways to hold the discs together, seen from the side. The two long lines are the discs.
const PINS = [
  ["A split pin.", "Open its legs at the back.", "M0 50L34 50M46 50L80 50M0 42L34 42M46 42L80 42M24 56O40 56 16 12 180 0ZM38 56L38 34L14 28M42 56L42 34L66 28"],
  ["Buttons and thread.", "Sew through all of it, and knot.", "M0 50L80 50M0 42L80 42M20 54L20 62L60 62L60 54ZM20 38L20 30L60 30L60 38ZM34 62L34 30M46 62L46 30M34 62C34 72 46 72 46 62M34 30C36 14 48 22 38 24C30 26 36 12 50 14"],
  ["A bit of toothpick.", "A blob of glue on each end, not on the paper.", "M0 50L36 50M44 50L80 50M0 42L36 42M44 42L80 42M38 66L38 26M42 66L42 26", [[40, 68], [40, 24]]],
];

export function sheets(l, recipe, { save = false } = {}) {
  const match = recipe.kind === "match", x = 6, half = 86;
  let a = `<g transform="translate(95 94)">${backDisc(l, recipe, { save })}</g>`, y = 202;
  a += words(recipe.name, x, y, 4.6, 110, 18).svg + words("Sheet 1 of 2: the lower disc", x, y + 7.5, 2.8, 110).svg;
  a += words("Print both sheets on thick paper, or glue them onto an empty cereal box. Then cut out this disc along its thin outer line. The steps are on sheet 2.", x, y + 15, 2.6, 108).svg + ruler(130, y - 1);
  let b = `<g transform="translate(95 82)">${frontDisc(l, recipe, { save })}</g>`; y = 171;
  b += words("Sheet 2 of 2: the cover", x, y, 3.2, 110, 17).svg + ruler(130, y - 1); y += 8;
  const steps = ["Cut out this disc along its thin outer line.", ...(match ? [] : ["Cut out the striped windows. A craft knife on a board works best. That is a job for a grown-up."]), "In the middle of both discs, make a hole no larger than the small circle. Use only the tip of a sharp pencil, with a lump of modelling clay behind the paper.", "Put the cover on the larger disc and pin them together, loosely enough to turn.", match ? "Turn the rim until two entries meet. Now all the others match too." : "Turn the rim until your choice is at the arrow. Read the windows."];
  let left = y; steps.forEach((t, i) => { b += drawing("O50 50 50 50 0 360", x, left + 1.5, 0.056, 0.35); const n = words(String(i + 1), 0, 0, 2.6, 9, 16); b += `<g transform="translate(${f(x + 2.8 - n.wide / 2)} ${f(left)})">${n.svg}</g>`; const w = words(t, x + 8.5, left, 2.6, half + 14); b += w.svg; left = Math.max(w.next + 2.4, left + 7.4); });
  let top = y + 13; b += words("What can be the pin?", 130, top, 2.8, 60, 17).svg; top += 2; for (const [head, more, d, glue = []] of PINS) { b += drawing(d, 130, top + 17.5, 0.2, 0.4) + (glue.length ? inkPath(glue.map(([u, v]) => `M${f(130 + u * 0.2)} ${f(top + 17.5 - v * 0.2)}h0`).join(""), 3) : "") + words(head, 150, top + 6.5, 2.3, 34, 17).svg; b += words(more, 150, top + 6.5 + (setLine(head).wide * 0.023 > 34 ? 7.8 : 4.1), 2.2, 36).svg; top += 18; }
  b += words(match ? "The computer checked that the wheel lines up. It did not check if the facts on it are true." : "The computer checked that every answer lines up with its window. It did not check if the answers are true.", x, 252, 2, 112).svg;
  return [page(a), page(b)];
}

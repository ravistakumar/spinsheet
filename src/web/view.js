// Paints the printed discs onto canvases. It reads the same SVG text that goes to the printer.
import { R } from "../core/layout.js";
import { symbol } from "../core/symbols.js";
import { mix } from "../core/paint.js";
import { glyph, setLine, LINE } from "../core/font.js";
import { wrap } from "../core/block.js";

export function paint(canvas, svg, size, { holes = [], plain = null, shadow = false } = {}) {
  const dpr = Math.min(2.5, devicePixelRatio || 1), px = Math.max(64, Math.round(size * dpr)); const sheet = shadow ? document.createElement("canvas") : canvas; canvas.width = canvas.height = sheet.width = sheet.height = px; const c = sheet.getContext("2d"), k = px / (2 * R.back);
  c.setTransform(k, 0, 0, k, px / 2, px / 2); c.lineCap = c.lineJoin = "round";
  if (plain) { // the bare back of the cover, a little darker towards the hinge
    const g = c.createLinearGradient(-R.front, 0, R.front, 0); g.addColorStop(0, mix(plain, "#ffffff", 0.7)); g.addColorStop(1, mix(plain, "#7a6a50", 0.3)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R.front, 0, 7); c.fill(); c.fillStyle = "#1d1a16"; c.beginPath(); c.arc(0, 0, 1.5, 0, 7); c.fill();
  }
  else for (const [, s] of svg.matchAll(/<path\b([^>]*)>/g)) { const a = (n) => s.match(new RegExp(`(?:^|\\s)${n}="([^"]*)"`))?.[1], p = new Path2D(a("d")), fill = a("fill"), line = a("stroke"); if (a("data-part") === "window" || a("data-part") === "cut") continue; if (fill && fill !== "none") { c.fillStyle = fill; c.fill(p); } if (line && line !== "none") { c.strokeStyle = line; c.lineWidth = Number(a("stroke-width")); c.stroke(p); } }
  for (const w of holes) { const p = new Path2D(); p.roundRect((plain ? -1 : 1) * w.x - w.w / 2, w.y - w.h / 2, w.w, w.h, 1.5); c.globalCompositeOperation = "destination-out"; c.fill(p); c.globalCompositeOperation = "source-over"; }
  // The cover throws its shadow through its own windows. It never turns, so the shadow is painted once and costs nothing later.
  if (shadow) { const o = canvas.getContext("2d"); for (const [blur, down, color] of [[2.6, 1.3, "#1d1a1688"], [0.5, 0.3, "#1d1a1699"]]) { o.shadowBlur = blur * k; o.shadowOffsetY = down * k; o.shadowColor = color; o.drawImage(sheet, 0, 0); } }
}
// A small picture of a wheel for the shelf.
export function mini({ kind, colors, art, rows, outer }) {
  const n = Math.min(12, (rows ?? outer.items).length), slices = Array.from({ length: n }, (_, i) => { const a = (i * 2 * Math.PI) / n, b = ((i + 1) * 2 * Math.PI) / n; return `<path fill="${i % 2 ? mix(colors.rim, "#ffffff", 0.45) : colors.rim}" d="M50 50L${50 + 49 * Math.sin(a)} ${50 - 49 * Math.cos(a)}A49 49 0 0 1 ${50 + 49 * Math.sin(b)} ${50 - 49 * Math.cos(b)}Z"/>`; }).join("");
  const s = 0.4, sign = symbol(art[0] ?? "star").flatMap((p) => p.lines.map((l) => `<path fill="${p.fill === "tint" ? colors.tint : p.fill ? "#1d1a16" : "none"}" stroke="${p.line ? "#1d1a16" : "none"}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" d="M${l.map(([x, y]) => `${(50 + (x - 50) * s).toFixed(1)} ${(50 - (y - 50) * s).toFixed(1)}`).join("L")}"/>`)).join("");
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${slices}<circle cx="50" cy="50" r="39" fill="${colors.cover}"/>${kind === "match" ? '<circle cx="50" cy="50" r="28" fill="#fff"/>' : '<circle cx="50" cy="50" r="27" fill="#fff"/>'}${sign}</svg>`;
}

// Words as large as they can be, in the letters of the wheel. The box is about two and a half times as wide as it is high.
export function big(text) {
  let best = null; for (const n of [1, 2, 3]) { const lines = wrap(text, n).map(setLine), w = Math.max(...lines.map((l) => l.wide)) + 24, h = 160 + (lines.length - 1) * LINE, size = Math.min(250 / w, 100 / h); if (!best || size > best.size * 1.05) best = { lines, w, h, size }; }
  const d = best.lines.flatMap((l, i) => l.letters.flatMap(({ ch, x }) => glyph(ch).lines.map((p) => `M${p.map(([a, b]) => `${(a + x + (best.w - l.wide) / 2).toFixed(1)} ${(112 + i * LINE - b).toFixed(1)}`).join("L")}`))).join("");
  return `<svg viewBox="0 0 ${best.w.toFixed(1)} ${best.h}" fill="none" stroke="currentColor" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
}
// Snippets of the wheel's own paper fly out from behind the answer.
export function party(box, colors) {
  const size = box.clientWidth, all = [colors.cover, colors.rim, colors.tint, "#ffffff"]; box.replaceChildren(...Array.from({ length: 44 }, (_, i) => { const e = document.createElement("i"); e.style.background = all[i % 4]; return e; }));
  for (const e of box.children) { const a = Math.random() * 2 * Math.PI, far = size * (0.3 + Math.random() * 0.32), x = Math.cos(a) * far, y = Math.sin(a) * far, r = Math.random() * 900 - 450; e.animate([{ transform: "translate(0, 0) scale(.4)", opacity: 1 }, { transform: `translate(${x}px, ${y}px) rotate(${r / 2}deg)`, opacity: 1, offset: 0.4, easing: "ease-in" }, { transform: `translate(${x * 1.1}px, ${y + size * 0.3}px) rotate(${r}deg)`, opacity: 0 }], { duration: 1300 + Math.random() * 900, easing: "cubic-bezier(.1, .7, .3, 1)" }).onfinish = () => e.remove(); }
}

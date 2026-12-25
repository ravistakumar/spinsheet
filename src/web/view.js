// Paints the printed discs onto canvases. It reads the same SVG text that goes to the printer.
import { R } from "../core/layout.js";
import { symbol } from "../core/symbols.js";
import { mix } from "../core/paint.js";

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

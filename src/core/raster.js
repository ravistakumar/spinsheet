// Paints the printed discs into plain pixels, so an AI can look at the wheel without a browser.
import { readDisc } from "./check.js";
const rgb = (c) => (c.startsWith("#") ? (c.length === 4 ? [...c.slice(1)].map((h) => parseInt(h + h, 16)) : [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))) : null);
const FINE = 3; // every pixel is the mean of 3 by 3 smaller ones

export function picture(width, height) {
  const W = width * FINE, H = height * FINE, data = new Uint8Array(W * H * 3).fill(255);
  const dot = (i, c) => { data[i * 3] = c[0]; data[i * 3 + 1] = c[1]; data[i * 3 + 2] = c[2]; };
  function area(p, put) {
    let top = Infinity, low = -Infinity; for (const [, y] of p) { top = Math.min(top, y); low = Math.max(low, y); }
    for (let j = Math.max(0, Math.ceil(top - 0.5)); j <= Math.min(H - 1, Math.floor(low - 0.5)); j++) {
      const y = j + 0.5, hits = []; for (let i = 0, k = p.length - 1; i < p.length; k = i++) { const [ax, ay] = p[k], [bx, by] = p[i]; if (ay > y !== by > y) hits.push([ax + ((y - ay) * (bx - ax)) / (by - ay), by > ay ? 1 : -1]); }
      hits.sort((a, b) => a[0] - b[0]); let n = 0; for (let i = 0; i < hits.length - 1; i++) { n += hits[i][1]; if (n) for (let x = Math.max(0, Math.ceil(hits[i][0] - 0.5)), e = Math.min(W - 1, Math.floor(hits[i + 1][0] - 0.5)); x <= e; x++) put(j * W + x); }
    }
  }
  function stroke(p, w, put) {
    for (let i = 0; i < Math.max(1, p.length - 1); i++) {
      const [ax, ay] = p[i], [bx, by] = p[i + 1] ?? p[i], ex = bx - ax, ey = by - ay, l = ex * ex + ey * ey;
      for (let j = Math.max(0, Math.floor(Math.min(ay, by) - w)); j <= Math.min(H - 1, Math.ceil(Math.max(ay, by) + w)); j++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - w)); x <= Math.min(W - 1, Math.ceil(Math.max(ax, bx) + w)); x++) { const t = l ? Math.max(0, Math.min(1, ((x + 0.5 - ax) * ex + (y0(j) - ay) * ey) / l)) : 0; if ((x + 0.5 - ax - t * ex) ** 2 + (y0(j) - ay - t * ey) ** 2 <= w * w) put(j * W + x); }
    }
  }
  const y0 = (j) => j + 0.5;
  // Paints a disc with its middle at x, y. "mm" is how many pixels a millimetre gets. Where "holes" is set, the windows stay open.
  function disc(svg, x, y, mm, { holes = false, angle = 0 } = {}) {
    const k = mm * FINE, c = Math.cos(angle), s = Math.sin(angle), at = (p) => p.map(([a, b]) => [(a * c - b * s) * k + x * FINE, (a * s + b * c) * k + y * FINE]), groups = readDisc(svg), open = new Uint8Array(holes ? W * H : 0);
    if (holes) for (const g of groups) if (g.part === "window") area(at(g.lines[0].p), (i) => { open[i] = 1; });
    for (const g of groups) { if (g.part === "window" && holes) continue; for (const l of g.lines) { const p = at(l.p), fill = l.fill && rgb(l.fill), line = l.stroke && rgb(l.stroke); if (fill) area(p, (i) => { if (!holes || !open[i]) dot(i, fill); }); if (line) stroke(l.p.closed ? [...p, p[0]] : p, Math.max(0.6, (l.w / 2) * k), (i) => { if (!holes || !open[i]) dot(i, line); }); } }
  }
  function pixels() { const out = new Uint8Array(width * height * 3); for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) for (let c = 0; c < 3; c++) { let t = 0; for (let b = 0; b < FINE; b++) for (let a = 0; a < FINE; a++) t += data[((j * FINE + b) * W + i * FINE + a) * 3 + c]; out[(j * width + i) * 3 + c] = Math.round(t / (FINE * FINE)); } return out; }
  return { disc, pixels };
}

// Turns the finished wheel to every position and looks through the windows. It reads the printed discs back from
// their SVG text and never asks the layout where things should be, so a mistake in the layout can't hide here.
import { glyph } from "./font.js";
import { symbol } from "./symbols.js";
import { R, SLOP, SMALL, STRIP } from "./layout.js";
import { contrast } from "./paint.js";

const RAD = Math.PI / 180, same = (a, b, e = 0.05) => Math.abs(a - b) <= e;
function points(d) { const out = []; let p = null; for (const m of d.matchAll(/([MLhvZ])?\s*(-?[\d.]+)?(?:\s+(-?[\d.]+))?/g)) { const [, op, a, b] = m; if (op === "Z") { if (p) p.closed = true; continue; } if (op === "h" || op === "v") { const l = p.at(-1), s = Number(a); p.push(op === "h" ? [l[0] + s, l[1]] : [l[0], l[1] + s]); continue; } if (a === undefined) continue; const q = [Number(a), Number(b)]; if (op === "M") out.push((p = [q])); else p.push(q); } return out; }
// Every piece of ink on a printed disc: [{ part, row, cap, lines: [{ p, w, fill, stroke }] }]
export function readDisc(svg) {
  const groups = []; let g = null; const attrs = (s) => Object.fromEntries([...s.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
  for (const [, end, tag, s] of svg.matchAll(/<(\/?)(g|path)\b([^>]*)>/g)) {
    if (tag === "g") { if (end) g = null; else { const a = attrs(s); groups.push((g = { part: a["data-part"], row: a["data-row"] === undefined ? null : Number(a["data-row"]), cap: Number(a["data-cap"] ?? 0), lines: [] })); } continue; }
    const a = attrs(s), lines = points(a.d).map((p) => ({ p, w: a.stroke && a.stroke !== "none" ? Number(a["stroke-width"]) : 0, fill: a.fill === "none" ? null : a.fill, stroke: a.stroke && a.stroke !== "none" ? a.stroke : null }));
    if (g) g.lines.push(...lines); else groups.push({ part: a["data-part"], row: null, cap: 0, lines });
  }
  return groups;
}
const spin = (p, t) => { const c = Math.cos(t), s = Math.sin(t); return p.map(([x, y]) => [x * c - y * s, x * s + y * c]); };
const dense = (p, closed) => { const out = [], n = p.length; for (let i = 0; i < n - (closed ? 0 : 1); i++) { const a = p[i], b = p[(i + 1) % n], k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5)); for (let j = 0; j < k; j++) out.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]); } out.push(p[n - 1]); return out; };
const bounds = (l) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const { p } of l) for (const [x, y] of p) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; } return [a, b, c, d]; };
// Distance from a point to the outline of a window: negative inside, positive outside.
function outside(poly, x, y) { let d = Infinity, inn = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ax, ay] = poly[j], [bx, by] = poly[i], ex = bx - ax, ey = by - ay, l = ex * ex + ey * ey, t = l ? Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / l)) : 0, q = (x - ax - t * ex) ** 2 + (y - ay - t * ey) ** 2; if (q < d) d = q; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inn = !inn; } return inn ? -Math.sqrt(d) : Math.sqrt(d); }

// Is this ink exactly this answer, upright, letter by letter? Returns null, or what is wrong.
export function reads(lines, answer, cap) {
  let i = 0; const s = cap / 100;
  if (answer.symbol || answer.color) {
    if (answer.color) { const m = lines[i++], [a, b, c, d] = m ? bounds([m]) : []; if (!m || m.fill !== answer.color) return "the color is wrong"; if (!same(c - a, d - b, 0.1) || c - a < 4) return "the color spot is too small"; }
    else {
      const want = symbol(answer.symbol).flatMap((p) => p.lines.map((l) => ({ l, p }))), got = lines.slice(i, i + want.length); i += want.length; if (got.length !== want.length) return "the symbol is not whole";
      const [a, , c] = bounds(want.map(({ l }) => ({ p: l }))), [x0, y0, x1] = bounds(got), k = (x1 - x0) / (c - a), top = Math.max(...want.flatMap(({ l }) => l.map((q) => q[1]))); if (!(k * 100 >= 5)) return "the symbol is too small";
      for (let j = 0; j < want.length; j++) { const { l, p } = want[j], m = got[j]; if (m.p.length !== l.length || (p.fill !== null) !== (m.fill !== null) || p.line !== m.w > 0 || l.some((q, n) => !same(m.p[n][0], x0 + (q[0] - a) * k) || !same(m.p[n][1], y0 + (top - q[1]) * k))) return "it is a different symbol, or not upright"; }
    }
  }
  let px = -Infinity, py = -Infinity;
  for (const ch of (answer.text ?? "").replace(/ /g, "")) {
    const g = glyph(ch).lines, first = lines[i]; if (!first) return "a letter is missing"; const ox = first.p[0][0] - g[0][0][0] * s, oy = first.p[0][1] + g[0][0][1] * s;
    for (const l of g) { const m = lines[i++]; if (!m || m.p.length !== l.length || m.fill || l.some((q, n) => !same(m.p[n][0], ox + q[0] * s) || !same(m.p[n][1], oy - q[1] * s))) return "the letters are different, or not upright"; if (contrast(m.stroke, "#ffffff") < 4.5 && !answer.anyInk) return "the letters are too pale"; }
    if (same(oy, py, 0.1) ? ox <= px : oy < py + cap) return "the letters are in the wrong order"; px = ox; py = oy;
  }
  return i === lines.length ? null : "there is more ink than there should be";
}
const say = (a) => (a.text ? `"${a.text}"` : a.symbol ? `the ${a.symbol}` : `the color ${a.color}`);

export function check(backSvg, frontSvg, recipe) {
  const problems = [], warnings = [], back = readDisc(backSvg), front = readDisc(frontSvg), add = (p) => { if (!problems.includes(p)) problems.push(p); };
  const radius = (gs) => Math.max(...gs.find((g) => g.part === "cut").lines[0].p.map((q) => Math.hypot(...q))), Rb = radius(back), Rf = radius(front);
  const items = recipe.kind === "match" ? recipe.outer.items : recipe.rows.map((r) => r.choice), n = items.length, step = 360 / n, off = SLOP.cut + SLOP.pin; let looks = 0;
  if (Rb - Rf < 8) add(`Only ${(Rb - Rf).toFixed(1)} mm of the lower disc sticks out. Fingers need at least 8 mm to turn it.`);

  // The rim: turn to each choice and read what is at the pointer.
  const rim = back.filter((g) => g.part === "choice"), middle = (g, t = 0) => { const [a, b, c, d] = bounds(g.lines.map((l) => ({ p: spin(l.p, t) }))); return [(a + c) / 2, (b + d) / 2]; };
  // Which way a word faces: turn it until its own middle is exactly at the top.
  const facing = (gs) => gs.map((g) => { let t = 0; for (let k = 0; k < 6; k++) { const [x, y] = middle(g, -t); t += Math.atan2(x, -y); } return t / RAD; });
  const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180, angles = facing(rim);
  const ring = (g, t, low, high, what) => { const lines = g.lines.map((l) => ({ ...l, p: spin(l.p, t) })); for (const l of lines) for (const [x, y] of dense(l.p, l.p.closed)) { const r = Math.hypot(x, y), h = l.w / 2; if (r - h < low || r + h > high) return add(`${what} doesn't stay inside its ring.`); if (Math.abs(Math.atan2(x, -y)) + h / r > (step / 2) * RAD) return add(`${what} runs into the place next to it.`); } return lines; };
  if (rim.length !== n) add(`The rim shows ${rim.length} choices instead of ${n}.`);
  for (let i = 0; i < n; i++) {
    const t = -i * step, k = rim.map((_, j) => j).sort((a, b) => Math.abs(wrap(angles[a] + t)) - Math.abs(wrap(angles[b] + t)))[0], g = rim[k], what = `The choice "${items[i]}"`; if (!g) continue;
    const [mx] = middle(g, t * RAD); if (Math.abs(mx) > 0.3) add(`${what} isn't in line with the pointer.`);
    const lines = ring(g, t * RAD, Rf + off, Rb - SLOP.cut, what); if (lines) { const bad = reads(lines, { text: items[i], anyInk: true }, g.cap); if (bad) add(`${what} can't be read on the rim: ${bad}.`); }
    if (g.cap < SMALL - 1e-6) add(`${what} is printed too small to read.`); looks++;
  }
  if (recipe.kind === "match") {
    // The inner ring is printed on the cover. Turn the rim to each place and see which two entries meet.
    const inn = front.filter((g) => g.part === "inner"), at = facing(inn), want = recipe.inner.items, slot = front.find((g) => g.part === "band"), low = Math.min(...slot.lines[0].p.map((q) => Math.hypot(...q)));
    if (inn.length !== want.filter(Boolean).length) add("Some entries of the inner ring are missing.");
    inn.forEach((g, j) => { const i = Math.round((((at[j] % 360) + 360) % 360) / step) % n, what = `The inner entry "${want[i]}"`, lines = ring(g, -i * step * RAD, low, Rf - SLOP.cut, what); if (lines) { const bad = reads(lines, { text: want[i], anyInk: true }, g.cap); if (bad) add(`${what} can't be read: ${bad}.`); } if (g.cap < SMALL - 1e-6) add(`${what} is printed too small to read.`); });
    for (let turn = 0; turn < n; turn++) inn.forEach((_, j) => { const near = angles.map((v, k) => [Math.abs(wrap(v + turn * step - at[j])), k]).sort((a, b) => a[0] - b[0]), i = Math.round((((at[j] % 360) + 360) % 360) / step) % n; looks++; if (near[0][0] > 1.2 || near[1][0] - near[0][0] < step * 0.6 || rim[near[0][1]].row !== (((i - turn) % n) + n) % n) add(`"${want[i]}" doesn't meet the right entry of the outer ring.`); });
  } else {
    const windows = front.filter((g) => g.part === "window").map((g) => { const p = g.lines[0].p, [a, b, c, d] = bounds(g.lines); return { p, x: (a + c) / 2, y: (b + d) / 2, r: Math.hypot(c - a, d - b) / 2, name: "" }; });
    windows.forEach((w, c) => (w.name = `the window "${recipe.windows[c] || c + 1}"`)); if (windows.length !== recipe.windows.length) add(`The cover has ${windows.length} windows instead of ${recipe.windows.length}.`);
    // Everything on the hidden disc that is not blank paper.
    const ink = back.filter((g) => !["paper", "cut"].includes(g.part)).map((g) => ({ g, lines: g.lines.map((l) => { const q = dense(l.p, l.p.closed || l.fill !== null), [a, b, c, d] = bounds([{ p: q }]); return { ...l, q, h: l.w / 2, x: (a + c) / 2, y: (b + d) / 2, r: Math.hypot(c - a, d - b) / 2 + l.w / 2 }; }) }));
    const wobble = []; for (const t of [0, SLOP.turn, -SLOP.turn]) for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) wobble.push({ c: Math.cos(t * RAD), s: Math.sin(t * RAD), x: x * SLOP.pin, y: y * SLOP.pin });
    for (let i = 0; i < n; i++) {
      const t = -i * step * RAD, C = Math.cos(t), S = Math.sin(t);
      windows.forEach((w, c) => {
        const seen = [], want = recipe.rows[i].answers[c]; looks++;
        for (const { g, lines } of ink) for (const l of lines) {
          const x = l.x * C - l.y * S, y = l.x * S + l.y * C; if (g.part !== "slice" && Math.hypot(x - w.x, y - w.y) > w.r + l.r + 6) continue;
          let near = Infinity, far = -Infinity; const q = l.q.map(([a, b]) => [a * C - b * S, a * S + b * C]).filter(([a, b]) => g.part !== "slice" || Math.hypot(a - w.x, b - w.y) < w.r + 6);
          for (const o of wobble) for (const [a, b] of q) { const d = outside(w.p, a * o.c - b * o.s + o.x, a * o.s + b * o.c + o.y); if (d < near) near = d; if (d > far) far = d; }
          if (near - l.h < SLOP.cut) seen.push({ g, l, whole: far + l.h <= -SLOP.cut });
        }
        const place = `At "${items[i]}", ${w.name}`, mine = seen.filter((s) => s.g.row === i), alien = seen.find((s) => s.g.row !== i);
        if (alien) return add(alien.g.row === null ? `${place} shows an edge of the lower disc.` : `${place} also shows a bit of ${alien.g.part === "answer" ? `the answer for "${items[alien.g.row]}"` : "the rim"}.`);
        if (!mine.length) return add(`${place} is empty.`); if (new Set(mine.map((s) => s.g)).size > 1) return add(`${place} shows two answers at once.`);
        const bad = reads(mine.map((s) => ({ ...s.l, p: spin(s.l.p, t) })), want, mine[0].g.cap); if (bad) return add(`${place} should show ${say(want)}, but ${bad}.`);
        if (mine.some((s) => !s.whole)) add(`${place} cuts off a piece of ${say(want)}.`); if (mine[0].g.cap < SMALL - 1e-6) add(`${place} shows letters that are too small to read.`);
      });
    }
    // The cover has to survive the scissors.
    const gap = (a, b) => Math.min(...dense(a.p, true).map(([x, y]) => outside(b.p, x, y)), ...dense(b.p, true).map(([x, y]) => outside(a.p, x, y)));
    const hole = Math.max(...front.find((g) => g.part === "hole").lines[0].p.map((q) => Math.hypot(...q)));
    windows.forEach((w, c) => {
      const r = dense(w.p, true).map((q) => Math.hypot(...q)); if (Rf - Math.max(...r) < STRIP) add(`The paper between ${w.name} and the edge is only ${Math.max(0, Rf - Math.max(...r)).toFixed(1)} mm wide and would tear.`);
      if (outside(w.p, 0, 0) - hole < STRIP || outside(w.p, 0, 0) < R.head) add(`${w.name[0].toUpperCase()}${w.name.slice(1)} is too close to the pin.`);
      for (let k = 0; k < c; k++) { const d = gap(w, windows[k]); if (d < STRIP) add(d <= 0 ? `${w.name[0].toUpperCase()}${w.name.slice(1)} overlaps ${windows[k].name}.` : `The paper between ${w.name} and ${windows[k].name} is only ${d.toFixed(1)} mm wide and would tear.`); }
      for (const g of front) if (["title", "label", "caption", "art", "pointer"].includes(g.part) && g.lines.some((l) => dense(l.p, l.p.closed).some(([x, y]) => outside(w.p, x, y) - l.w / 2 < SLOP.cut))) add(`${w.name[0].toUpperCase()}${w.name.slice(1)} cuts into the ${g.part === "art" ? "drawing" : g.part} on the cover.`);
    });
    const twins = new Map(); recipe.rows.forEach((r) => { const k = JSON.stringify(r.answers).toLowerCase(); if (twins.has(k)) warnings.push(`"${twins.get(k)}" and "${r.choice}" show exactly the same answers. That is fine if you meant it.`); else twins.set(k, r.choice); });
    if (recipe.rows.some((r) => r.answers.some((a) => a.color && !a.text))) warnings.push("Some answers are only a color. A black and white printer can't show those, so think about adding a word.");
  }
  // Words and drawings on the cover may not run into each other, the pin or the edge.
  const solid = front.filter((g) => ["title", "label", "caption", "art"].includes(g.part)).map((g) => ({ g, q: g.lines.flatMap((l) => dense(l.p, l.p.closed).map(([x, y]) => [x, y, l.w / 2])), b: bounds(g.lines) }));
  solid.forEach((a, i) => { const what = a.g.part === "art" ? "drawing" : a.g.part; if (a.q.some(([x, y, h]) => Math.hypot(x, y) - h < R.head - 1)) add(`The ${what} on the cover is under the pin.`); if (a.q.some(([x, y, h]) => Math.hypot(x, y) + h > Rf - SLOP.cut - 1)) add(`The ${what} on the cover runs over the edge.`);
    for (let k = 0; k < i; k++) { const b = solid[k]; if (a.b[0] > b.b[2] + 1 || b.b[0] > a.b[2] + 1 || a.b[1] > b.b[3] + 1 || b.b[1] > a.b[3] + 1) continue; if (a.q.some(([x, y, h]) => b.q.some(([u, v, m]) => Math.hypot(x - u, y - v) < h + m + 0.4))) add(`The ${what} and the ${b.g.part === "art" ? "drawing" : b.g.part} on the cover run into each other.`); } });
  return { problems, warnings, looks, positions: n };
}

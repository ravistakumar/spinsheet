// Decides where everything goes: the windows, the answers on the hidden disc, the title and the rim.
// All sizes are millimetres. The middle of the wheel is 0,0, x goes right, y goes down, and "up" is the pointer.
import { letters, set, shift, sign, wrap, BOLD, PEN } from "./block.js";

export const R = { back: 93, front: 80, hole: 1.25, head: 7 };   // the two discs, the pin hole, and room for the head of the pin
export const SLOP = { turn: 2, pin: 0.5, cut: 1 };               // degrees off, pin hole off centre, scissors off the line
export const SMALL = 2;                                          // the smallest capital letter, like 8 point print
export const STRIP = 5;                                          // the thinnest paper left between two holes
const AIR = 0.2, TURN = (SLOP.turn * Math.PI) / 180, EDGE = 6.5;
const SIZES = [5.4, 5, 4.6, 4.2, 3.8, 3.5, 3.2, 2.9, 2.6, 2.4, 2.2, SMALL];

const rect = (x, y, w, h) => ({ x, y, w, h, far: Math.hypot(Math.abs(x) + w / 2, Math.abs(y) + h / 2), near: Math.hypot(Math.max(0, Math.abs(x) - w / 2), Math.max(0, Math.abs(y) - h / 2)) });
const apart = (a, b) => Math.max(Math.abs(a.x - b.x) - (a.w + b.w) / 2, Math.abs(a.y - b.y) - (a.h + b.h) / 2);
// The window for an answer of w by h at x, y. It is larger than the answer, so that the answer stays whole when things are a little off.
function windowFor(x, y, w, h) { const m = SLOP.cut + SLOP.pin + AIR; return rect(x, y, w + 2 * (m + TURN * (Math.abs(y) + h / 2)), h + 2 * (m + TURN * (Math.abs(x) + w / 2))); }
// Is the window at least "gap" away from the answer b, once b has been turned by an angle?
function clear(win, b, cos, sin, gap) {
  const X = b.x * cos - b.y * sin, Y = b.x * sin + b.y * cos, c = Math.abs(cos), s = Math.abs(sin), dx = X - win.x, dy = Y - win.y;
  if (Math.abs(dx) - (win.w + b.w * c + b.h * s) / 2 >= gap || Math.abs(dy) - (win.h + b.w * s + b.h * c) / 2 >= gap) return true;
  return Math.abs(dx * cos + dy * sin) - (b.w + win.w * c + win.h * s) / 2 >= gap || Math.abs(-dx * sin + dy * cos) - (b.h + win.w * s + win.h * c) / 2 >= gap;
}

function columns(recipe) {
  return recipe.windows.map((label, c) => {
    const known = new Map(), made = (r, k, above, t) => { const key = `${recipe.rows.indexOf(r)} ${k} ${above} ${t}`; if (!known.has(key)) known.set(key, set(r.answers[c], k, above, t)); return known.get(key); };
    const options = []; for (const tidy of [true, false]) for (const above of [false, true]) for (let n = 1; n <= 4; n++) {
      const all = recipe.rows.map((r) => [1, 2, 3, 4].slice(0, n).flatMap((k) => (tidy ? [true] : [true, false]).map((t) => made(r, k, above, t)))), w = Math.max(...all.map((l) => l.at(-1).w)), h = Math.max(...all.map((l) => l.at(-1).h));
      // A short answer keeps to one line if the longest answer needs that room anyway.
      if (!options.some((o) => o.w <= w + 0.01 && o.h <= h + 0.01)) options.push({ blocks: all.map((l) => l.find((b) => b.w <= w + 0.01 && b.h <= h + 0.01)), w, h });
    }
    const l = label ? letters([label], { pen: 15 }) : null; return { label, options, tag: l };
  });
}

// All ways to put the columns into mirrored pairs and singles.
function groupings(n) { const out = []; const go = (left, acc) => { if (!left.length) { out.push(acc); return; } const [a, ...rest] = left; rest.forEach((b, i) => go(rest.filter((_, j) => j !== i), [...acc, [a, b]])); go(rest, [...acc, [a]]); }; go([...Array(n).keys()], []); return out; }

const LCAP = 2.6, labelRoom = (col) => (col.tag ? col.tag.h * LCAP + 2 : 0); // capitals of the window labels, and the room a label takes above its window
function place(col, o, H, x, y) {
  const b = rect(x, y, o.w * H, o.h * H), w = windowFor(x, y, b.w, b.h), tw = col.tag ? col.tag.w * LCAP : 0, th = labelRoom(col);
  return { b, w, foot: col.tag ? rect(x, y - th / 2, Math.max(w.w, tw) + 1.4, w.h + th) : rect(x, y, w.w + 1.4, w.h + 1.4), o };
}
const fits = (p, spin) => {
  if (p.w.far > R.front - EDGE || p.foot.far > R.front - 4 || p.w.near < R.head + 2.5) return false;
  return spin.every(([c, s], k) => k === 0 || clear(p.w, p.b, c, s, SLOP.cut + SLOP.pin + AIR + TURN * p.b.far));
};
function agree(p, q, spin) {
  if (apart(p.foot, q.foot) < 2.4 || apart(p.w, q.w) < STRIP + 1) return false;
  const gp = SLOP.cut + SLOP.pin + AIR + TURN * p.b.far, gq = SLOP.cut + SLOP.pin + AIR + TURN * q.b.far, a = p.w.near - gq > q.b.far || q.b.near - gq > p.w.far, b = q.w.near - gp > p.b.far || p.b.near - gp > q.w.far;
  if (a && b) return true;
  for (const [c, s] of spin) if ((!a && !clear(p.w, q.b, c, s, gq)) || (!b && !clear(q.w, p.b, c, s, gp))) return false;
  return true;
}

function titles(recipe) { const seen = new Set(), out = []; for (let n = 1; n <= 4; n++) { const l = wrap(recipe.name, n); if (seen.has(l.length)) continue; seen.add(l.length); out.push(letters(l, { pen: BOLD })); } return out; }
function titleSpot(options, feet, top) {
  let best = null;
  for (const t of options) for (const x of [0, -30, 30, -38, 38]) for (let y = -58; y <= 58; y += 4) for (let H = 13; H >= 4.4; H -= 0.7) {
    if (best && H - (x ? 4 : 0) - (y > 0 ? 1.5 : 0) <= best.score) break;
    const r = rect(x, y, t.w * H, t.h * H); if (r.far > R.front - 6 || r.near < R.head + 1.5 || y - r.h / 2 < top || feet.some((f) => apart(f, r) < 2.5)) continue;
    best = { x, y, H, t, r, score: H - (x ? 4 : 0) - (y > 0 ? 1.5 : 0) }; break;
  }
  return best;
}

// Tries one letter size. Returns the nicest arrangement, or null. The work is counted, not timed, so a slow computer finds the same wheel as a fast one.
function arrange(cols, H, spin, title, top, purse, caption) {
  const free = (p) => fits(p, spin) && apart(p.foot, caption) >= 1.5; // a window may not reach into the words above it
  const singles = cols.map((c) => { const l = []; c.options.forEach((o) => { const min = Math.min(o.w, o.h) * H; if (min > 60) return;
    for (let y = -58; y <= 66; y += 2) { const p = place(c, o, H, 0, y); if (free(p)) l.push({ ps: [p], cost: y > 0 ? Math.abs(y - 34) * 0.05 : 5 + Math.abs(y) * 0.05 }); }
    for (let x = 16; x <= 64; x += 2) for (let y = -36; y <= 48; y += 4) for (const s of [1, -1]) { const p = place(c, o, H, s * x, y); if (free(p)) l.push({ ps: [p], cost: 7 + Math.abs(y) * 0.05 }); } }); return l.sort((a, b) => a.cost - b.cost); });
  const pairs = new Map(), pair = (i, j) => { const key = i * 9 + j; if (pairs.has(key)) return pairs.get(key); const l = [], done = [];
    for (const a of cols[i].options) for (const b of cols[j].options) { const w = Math.max(a.w, b.w), h = Math.max(a.h, b.h); if (done.some((d) => d.w <= w + 0.01 && d.h <= h + 0.01)) continue; done.push({ w, h, a, b }); }
    for (const { w, h, a, b } of done) for (let x = 14; x <= 64; x += 2) for (let y = -45; y <= 54; y += 3) { const p = place(cols[i], { ...a, w, h }, H, -x, y); if (!free(p)) continue; const q = place(cols[j], { ...b, w, h }, H, x, y); if (free(q) && agree(p, q, spin)) l.push({ ps: [p, q], cost: Math.abs(y - 8) * 0.04 }); }
    l.sort((p, q) => p.cost - q.cost); pairs.set(key, l); return l; };
  const groups = groupings(cols.length); let best = null;
  for (const g of groups) {
    const lists = g.map((m) => (m.length === 1 ? singles[m[0]] : pair(...m))); if (lists.some((l) => !l.length)) continue;
    const chosen = Array(g.length); let budget = Math.min(purse, (purse * 6) / groups.length), found = 0;
    // Always goes on with the group that has the fewest places left, and drops every place that no longer fits.
    const go = (open, cost) => {
      if (best && cost - 13 >= best.cost) return; if (!open.length) {
        const t = titleSpot(title, chosen.flatMap((c) => c.ps.map((p) => p.foot)), top); budget -= 300; found++; if (!t) return;
        const at = []; g.forEach((m, gi) => m.forEach((col, k) => { at[col] = chosen[gi].ps[k]; }));
        let mixed = 0; for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) if (at[j].b.y < at[i].b.y - 4 || (Math.abs(at[j].b.y - at[i].b.y) <= 4 && at[j].b.x < at[i].b.x)) mixed++;
        const total = cost + mixed * 14 - t.score; if (!best || total < best.cost - 1e-9) best = { cost: total, at, title: t }; return;
      }
      const next = open.reduce((a, b) => (b.list.length < a.list.length ? b : a)), rest = open.filter((o) => o !== next);
      for (const c of next.list) {
        if (budget < 0 || found > 60) return; chosen[next.gi] = c; const left = [];
        for (const o of rest) { budget -= o.list.length; const list = o.list.filter((e) => c.ps.every((p) => e.ps.every((q) => agree(p, q, spin)))); if (!list.length) break; left.push({ gi: o.gi, list }); }
        if (left.length === rest.length) go(left, cost + c.cost);
      }
    };
    go(lists.map((list, gi) => ({ gi, list })), 0);
  }
  return best;
}

const spins = (n) => Array.from({ length: n }, (_, k) => [Math.cos((k * 2 * Math.PI) / n), Math.sin((k * 2 * Math.PI) / n)]);
// The largest letters for words that sit in a ring, each in its own slice, upright when it is at the top.
export function ringText(items, n, inside, outside, most) {
  const half = Math.PI / n, setAll = (k) => items.map((t) => (t ? letters(wrap(t, k)) : null)); let best = null;
  for (const k of [1, 2, 3]) { const all = setAll(k), w = Math.max(...all.map((b) => b?.w ?? 0)), h = Math.max(...all.map((b) => b?.h ?? 0));
    for (let H = most; H >= SMALL - 1e-9; H -= 0.1) { if (best && H <= best.H + 0.05) break; const hw = (w * H) / 2, hh = h * H, top = Math.sqrt(Math.max(0, outside * outside - hw * hw)), low = top - hh; if (low < inside || top <= 0) continue; const need = (hw + 0.9) / Math.tan(half) + hh / 2, r = Math.min(top - hh / 2, Math.max(inside + hh / 2, (outside + inside) / 2, need)); if (need > r + 1e-9) continue; best = { H, r, blocks: all }; break; } }
  return best;
}
const turned = (marks, a) => { const c = Math.cos(a), s = Math.sin(a); return marks.map((m) => ({ ...m, p: m.p.map(([x, y]) => [x * c - y * s, x * s + y * c]) })); };

const CAPTION = (text) => { const l = letters([text], { pen: 15 }), H = Math.min(3.2, 62 / l.w); return { ...l, H }; };
// Free round places on the cover for the drawings, the largest first, in mirrored pairs where possible.
function gaps(names, blocks, rmax) {
  const free = (x, y) => Math.min(rmax - Math.hypot(x, y), Math.hypot(x, y) - R.head - 1.5, ...blocks.map((b) => Math.hypot(Math.max(0, Math.abs(x - b.x) - b.w / 2), Math.max(0, Math.abs(y - b.y) - b.h / 2)))), out = [];
  const taken = (x, y, r) => out.every((o) => Math.hypot(o.x - x, o.y - y) >= o.r + r + 2);
  for (let i = 0; i < names.length * 2 && out.length < Math.max(2, names.length); i++) {
    let b = null; for (let y = -66; y <= 66; y += 2) for (let x = -66; x <= 66; x += 2) { const r = Math.min(15, free(x, y) - 1.8); if (r < 6.5 || !taken(x, y, r)) continue; const twin = x !== 0 && Math.min(15, free(-x, y) - 1.8) >= r - 0.6 ? 4 : x === 0 ? 1 : 0; if (!b || r + twin > b.v) b = { x, y, r, v: r + twin }; }
    if (!b) break; out.push(b); const r = Math.min(b.r, free(-b.x, b.y) - 1.8); if (b.x && r >= b.r - 0.7 && taken(-b.x, b.y, r)) out.push({ x: -b.x, y: b.y, r });
  }
  return out.map((o, i) => ({ ...o, name: names[i % names.length] }));
}

// The whole wheel, or { problem } when it can't be done.
// "plan" is what an earlier search found for the same recipe, and saves the search. The check still looks at the result.
export function layout(recipe, { quick = false, plan = null } = {}) { return recipe.kind === "match" ? matching(recipe) : answering(recipe, quick, plan); }

function answering(recipe, quick, plan) {
  const n = recipe.rows.length, spin = spins(n), rim = ringText(recipe.rows.map((r) => r.choice), n, R.front + SLOP.cut + SLOP.pin + 0.6, R.back - SLOP.cut - 1.2, 5.4);
  if (!rim) return { problem: "rim" };
  const caption = CAPTION(recipe.choose), above = rect(0, -(R.front - 9.2) + (caption.h * caption.H) / 2, caption.w * caption.H, caption.h * caption.H), top = -(R.front - 9 - caption.h * caption.H - 2), cols = columns(recipe), title = titles(recipe);
  // Answers never overlap on the hidden disc, so together they can't cover more than the disc. This rules out hopeless sizes without a search.
  const cover = n * cols.reduce((sum, c) => sum + Math.min(...c.options.map((o) => o.w * o.h)), 0);
  const attempt = (H, purse) => (cover * H * H > Math.PI * (R.front - EDGE) ** 2 ? null : arrange(cols, H, spin, title, top, purse, above));
  if (quick) return attempt(SMALL, 60000) ? { ok: true } : { problem: "windows" };
  let at, sizes, t;
  if (plan && title[plan.title.way] && plan.at.every((p, i) => cols[i]?.options[p.way])) { // an old plan may not suit new words, such as a question of one word
    sizes = plan.at.map((p) => p.size); at = plan.at.map((p, i) => place(cols[i], { ...cols[i].options[p.way], w: p.w, h: p.h }, p.size, p.x, p.y)); t = { ...plan.title, t: title[plan.title.way] }; t.r = rect(t.x, t.y, t.t.w * t.H, t.t.h * t.H);
  } else {
    // The largest letters win, unless slightly smaller ones make the windows much easier to follow.
    let found = null, H = 0, tries = 0; for (const size of SIZES) { if (found && ++tries > 3) break; const f = attempt(size, found ? 60000 : 300000); if (f && (!found || f.cost - 26 * size < found.cost - 26 * H)) { found = f; H = size; } }
    if (!found) return { problem: "windows" };
    at = found.at; sizes = at.map(() => H); t = found.title;
    // Any window with room to spare gets larger letters.
    for (let i = 0; i < at.length; i++) for (let s = H * 1.05; s <= Math.min(6, H * 1.45); s *= 1.05) {
      const p = place(cols[i], at[i].o, s, at[i].b.x, at[i].b.y); if (!fits(p, spin) || at.some((q, j) => j !== i && !agree(p, q, spin)) || apart(p.foot, t.r) < 2 || p.foot.y - p.foot.h / 2 < top) break; at[i] = p; sizes[i] = s;
    }
    plan = { at: at.map((p, i) => ({ way: cols[i].options.findIndex((o) => o.blocks === p.o.blocks), w: p.o.w, h: p.o.h, size: sizes[i], x: p.b.x, y: p.b.y })), title: { way: title.indexOf(t.t), x: t.x, y: t.y, H: t.H } };
  }
  const back = [], front = [];
  recipe.rows.forEach((r, i) => {
    const a = (i * 2 * Math.PI) / n; back.push({ part: "choice", row: i, cap: rim.H, marks: turned(shift(rim.blocks[i].marks, 0, -rim.r, rim.H), a) });
    at.forEach((p, c) => back.push({ part: "answer", row: i, col: c, cap: sizes[c], marks: turned(shift(p.o.blocks[i].marks, p.b.x, p.b.y, sizes[c]), a) }));
  });
  const windows = at.map((p, c) => ({ col: c, x: p.w.x, y: p.w.y, w: p.w.w, h: p.w.h }));
  front.push({ part: "title", marks: shift(t.t.marks, t.x, t.y, t.H) }); at.forEach((p, c) => { if (cols[c].tag) front.push({ part: "label", col: c, marks: shift(cols[c].tag.marks, p.b.x, p.w.y - p.w.h / 2 - 1.75 - (cols[c].tag.h * LCAP) / 2, LCAP) }); });
  const cy = -(R.front - 9.2) + (caption.h * caption.H) / 2; front.push({ part: "caption", marks: shift(caption.marks, 0, cy, caption.H) });
  for (const g of recipe.art.length ? gaps(recipe.art, [...at.map((p) => p.foot), t.r, rect(0, cy - 4, caption.w * caption.H, caption.h * caption.H + 8)], R.front - 5) : []) front.push({ part: "art", marks: shift(sign(g.name, 1).marks, g.x, g.y, g.r * 1.42) });
  return { n, back, front, windows, sizes, rim: rim.H, plan };
}

function matching(recipe) {
  const n = recipe.outer.items.length, out = ringText(recipe.outer.items, n, R.front + SLOP.cut + SLOP.pin + 0.6, R.back - SLOP.cut - 1.2, 7), inside = R.front - 17, inn = ringText(recipe.inner.items, n, inside, R.front - SLOP.cut - 1.6, 7);
  if (!out) return { problem: "outer" }; if (!inn) return { problem: "inner" };
  const back = [], front = []; recipe.outer.items.forEach((_, i) => { const a = (i * 2 * Math.PI) / n; back.push({ part: "choice", row: i, cap: out.H, marks: turned(shift(out.blocks[i].marks, 0, -out.r, out.H), a) }); if (inn.blocks[i]) front.push({ part: "inner", row: i, cap: inn.H, marks: turned(shift(inn.blocks[i].marks, 0, -inn.r, inn.H), a) }); });
  const room = inside - 5, blocks = [], put = (part, options, y0, y1, most, pen) => { let b = null; for (const k of [1, 2, 3, 4]) { const l = letters(wrap(options, k), { pen }); for (let H = most; H >= SMALL; H -= 0.2) { if (b && H <= b.H) break; const h = l.h * H, w = l.w * H; if (h > y1 - y0) continue; const y = part === "title" ? Math.max(y0 + h / 2, (y0 + y1) / 2 - 3) : y0 + h / 2 + 2, r = rect(0, y, w, h); if (r.far > room || y + h / 2 > y1) continue; b = { H, y, l, r }; break; } } if (!b) return false; blocks.push(b.r); front.push({ part, marks: shift(b.l.marks, 0, b.y, b.H) }); return true; };
  if (!put("title", recipe.name, -room, -R.head - 3, 11, BOLD)) return { problem: "title" };
  const how = [recipe.outer.label && recipe.inner.label ? `Outside: ${recipe.outer.label}. Inside: ${recipe.inner.label}.` : "", recipe.line].filter(Boolean); let y = R.head + 3;
  for (const t of how) { if (!put("caption", t, y, room, 3, PEN)) return { problem: "title" }; const r = blocks.at(-1); y = r.y + r.h / 2 + 1; }
  for (const g of recipe.art.length ? gaps(recipe.art, blocks, room + 2) : []) front.push({ part: "art", marks: shift(sign(g.name, 1).marks, g.x, g.y, g.r * 1.42) });
  return { n, back, front, windows: [], sizes: [], rim: Math.min(out.H, inn.H), ring: inside - 1.5 };
}

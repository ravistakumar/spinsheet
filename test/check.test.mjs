import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parseRecipe } from "../src/core/recipe.js";
import { layout } from "../src/core/layout.js";
import { backDisc, frontDisc } from "../src/core/paint.js";
import { sheets } from "../src/core/sheets.js";
import { check } from "../src/core/check.js";
import { make } from "../src/core/report.js";
import { glyph } from "../src/core/font.js";
import { EXAMPLE } from "../src/core/prompt.js";

const dir = new URL("../examples/", import.meta.url), examples = Object.fromEntries(fs.readdirSync(dir).map((f) => [f.slice(0, -5), parseRecipe(fs.readFileSync(new URL(f, dir), "utf8"))]));
const print = (recipe) => { const l = layout(recipe); return { l, back: backDisc(l, recipe), front: frontDisc(l, recipe) }; };

// A second reader, written for these tests only. It shares no code with src/core/check.js. It takes the printed SVG
// text, turns every stroke with plain sines and cosines, keeps what falls inside a window, and spells out the
// letters it sees by trying every letter there is. Nobody tells it what the answer should be.
const TAU = 2 * Math.PI, turnBy = (a) => ([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
function strokes(svg, part) {
  const out = []; for (const [, head, body] of svg.matchAll(/<g ([^>]*)>(.*?)<\/g>/g)) { if (!head.includes(`data-part="${part}"`)) continue; const cap = Number(head.match(/data-cap="([\d.]+)"/)?.[1] ?? 0), lines = [];
    for (const [, a] of body.matchAll(/<path ([^>]*)>/g)) for (const s of a.match(/ d="([^"]*)"/)[1].split("M").filter(Boolean)) { const p = s.replace(/h0|Z/g, "").split("L").map((q) => q.trim().split(/\s+/).map(Number)); if (/h0/.test(s)) p.push([...p[0]]); lines.push({ p, w: Number(a.match(/stroke-width="([\d.]+)"/)?.[1] ?? 0) }); }
    out.push({ cap, lines }); }
  return out;
}
const holes = (svg) => [...svg.matchAll(/<path data-part="window"[^>]* d="([^"]*)"/g)].map(([, d]) => { const n = d.match(/-?[\d.]+/g).map(Number), x = n.filter((_, i) => i % 2 === 0), y = n.filter((_, i) => i % 2); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; });
const ALPHABET = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,!?'&-:/é"].sort((a, b) => glyph(b).lines.length - glyph(a).lines.length);
function spell(lines, cap) {
  let i = 0, out = ""; const s = cap / 100;
  next: while (i < lines.length) { for (const ch of ALPHABET) { const g = glyph(ch).lines; if (g.length > lines.length - i) continue; const dx = lines[i].p[0][0] - g[0][0][0] * s, dy = lines[i].p[0][1] + g[0][0][1] * s; if (g.every((l, k) => l.length === lines[i + k].p.length && l.every(([x, y], j) => Math.hypot(lines[i + k].p[j][0] - dx - x * s, lines[i + k].p[j][1] - dy + y * s) < 0.04))) { out += ch; i += g.length; continue next; } } return null; }
  return out;
}
// Skips a symbol in front of the words, if there is one.
const spellAfterSymbol = (lines, cap) => { for (let k = 0; k <= lines.length; k++) { const t = spell(lines.slice(k), cap); if (t !== null) return t; } return null; };
const seen = (groups, a, [x0, y0, x1, y1]) => groups.map((g) => ({ cap: g.cap, all: g.lines.length, lines: g.lines.map((l) => ({ w: l.w, p: l.p.map(turnBy(a)) })).filter((l) => l.p.some(([x, y]) => x > x0 - l.w / 2 && x < x1 + l.w / 2 && y > y0 - l.w / 2 && y < y1 + l.w / 2)) })).filter((g) => g.lines.length);

for (const [name, recipe] of Object.entries(examples)) test(`example "${name}" works`, () => { const r = make(recipe); assert.deepEqual([r.problems, r.warnings], [[], []]); assert.ok(r.smallest >= 2); });
test("the example in the guide works", () => assert.equal(make(parseRecipe(EXAMPLE)).works, true));

test("a second reader, turning the printed discs on its own, spells the same answers", () => {
  let read = 0;
  for (const recipe of Object.values(examples).filter((r) => r.rows)) {
    const { back, front } = print(recipe), answers = strokes(back, "answer"), choices = strokes(back, "choice"), n = recipe.rows.length;
    recipe.rows.forEach((row, i) => {
      const a = (-i * TAU) / n, top = choices.map((g) => ({ ...g, lines: g.lines.map((l) => ({ p: l.p.map(turnBy(a)) })) })).map((g) => ({ g, t: spell(g.lines, g.cap) })).filter(({ g, t }) => t !== null && g.lines.every((l) => l.p.every(([, y]) => y < 0)));
      assert.ok(top.some(({ t }) => t === row.choice.replaceAll(" ", "")), row.choice);
      holes(front).forEach((w, c) => { const s = seen(answers, a, w); assert.equal(s.length, 1, `${recipe.name}: one answer in window ${c + 1} at ${row.choice}`); assert.equal(s[0].lines.length, s[0].all, "whole"); if (row.answers[c].text) { assert.equal(spellAfterSymbol(s[0].lines, s[0].cap), row.answers[c].text.replaceAll(" ", "")); read++; } });
    });
  }
  assert.ok(read > 100, `${read} answers read`);
});

test("answers stay whole and alone when 300 wheels are cut, pinned and turned a little wrong", () => {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (const recipe of Object.values(examples).filter((r) => r.rows)) {
    const { back, front } = print(recipe), answers = strokes(back, "answer"), n = recipe.rows.length;
    for (let k = 0; k < 50; k++) {
      const i = k % n, a = (-i * TAU) / n + (rnd() * 2 * Math.PI) / 180, d = rnd() * Math.PI, m = Math.abs(rnd()) * 0.5, px = m * Math.cos(d), py = m * Math.sin(d);
      for (const [x0, y0, x1, y1] of holes(front)) {
        const w = [x0 + rnd() - px, y0 + rnd() - py, x1 + rnd() - px, y1 + rnd() - py], s = seen(answers, a, w); assert.equal(s.length, 1); assert.equal(s[0].lines.length, s[0].all);
        for (const l of s[0].lines) for (const [x, y] of l.p) assert.ok(x - l.w / 2 >= w[0] - 0.02 && x + l.w / 2 <= w[2] + 0.02 && y - l.w / 2 >= w[1] - 0.02 && y + l.w / 2 <= w[3] + 0.02, `${recipe.name} cut at ${recipe.rows[i].choice}`);
      }
    }
  }
});

// Which outer entry meets each inner entry when the rim is turned by some places? Read from the printed letters.
function pairs(recipe, turn) {
  const { back, front } = print(recipe), n = recipe.outer.items.length, at = (part, extra) => { const out = new Map(); for (const g of strokes(part === "choice" ? back : front, part)) for (let i = 0; i < n; i++) { const t = spell(g.lines.map((l) => ({ p: l.p.map(turnBy((-i * TAU) / n)) })), g.cap), mx = g.lines.flatMap((l) => l.p.map(turnBy((-i * TAU) / n))); if (t !== null && mx.every(([, y]) => y < 0)) out.set((i + extra + n) % n, t); } return out; };
  const outer = at("choice", turn), inner = at("inner", 0); return new Map([...outer].filter(([k]) => inner.has(k)).map(([k, v]) => [v, inner.get(k)]));
}
test("the code wheel gives the well-known Caesar cipher: KHOOR and HELLO are 3 apart", () => {
  const p = pairs(examples.secret, -3); assert.equal(p.size, 26); assert.equal([..."KHOOR"].map((c) => p.get(c)).join(""), "HELLO");
  assert.equal([..."HELLO"].map((c) => pairs(examples.secret, 13).get(c)).join(""), "URYYB");
});
test("the time wheel agrees with the time zone database of this computer", () => {
  const zones = { London: "Europe/London", Paris: "Europe/Paris", Cairo: "Africa/Cairo", Nairobi: "Africa/Nairobi", Dubai: "Asia/Dubai", Lahore: "Asia/Karachi", Dhaka: "Asia/Dhaka", Hanoi: "Asia/Bangkok", Manila: "Asia/Manila", Tokyo: "Asia/Tokyo", Sydney: "Australia/Sydney", Nouméa: "Pacific/Noumea", Fiji: "Pacific/Fiji", PagoPago: "Pacific/Pago_Pago", Hawaii: "Pacific/Honolulu", Juneau: "America/Juneau", LosAngeles: "America/Los_Angeles", Denver: "America/Denver", Chicago: "America/Chicago", NewYork: "America/New_York", Halifax: "America/Halifax", Rio: "America/Sao_Paulo", Azores: "Atlantic/Azores" };
  const hour = (zone, month) => { const d = new Date(Date.UTC(2025, month, 15, 12)); return (new Date(d.toLocaleString("en-US", { timeZone: zone })) - new Date(d.toLocaleString("en-US", { timeZone: "UTC" }))) / 3600000; };
  const p = pairs(examples.zones, 0), clock = (h) => `${h % 12 || 12}${h < 12 ? "am" : "pm"}`; assert.equal(p.size, 23);
  for (const [city, zone] of Object.entries(zones)) { const winter = Math.min(hour(zone, 0), hour(zone, 6)); assert.equal(p.get(clock(((winter % 24) + 24) % 24)), city); }
});

// Break a good wheel in one place and see if the check notices.
const recipe = examples.late, good = print(recipe);
const bend = (d, fn) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => fn([Number(x), Number(y)]).map((v) => v.toFixed(3)).join(" "));
const group = (svg, head, fn) => { let hits = 0; const out = svg.replace(new RegExp(`(<g data-part="${head}[^>]*>)(.*?)(</g>)`, "g"), (_, a, b, c) => (hits++, a + b.replace(/ d="([^"]*)"/g, (_, d) => ` d="${bend(d, fn)}"`) + c)); assert.ok(hits, head); return out; };
const windowTo = (svg, col, fn) => { let hits = 0; const out = svg.replace(new RegExp(`(<path data-part="window" data-col="${col}"[^>]* d=")([^"]*)`), (_, a, d) => (hits++, a + bend(d, fn))); assert.ok(hits); return out; };
const w0 = good.l.windows[0], w1 = good.l.windows[1], mid = (g) => { const p = g.lines.flatMap((l) => l.p), x = p.map((q) => q[0]), y = p.map((q) => q[1]); return [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2]; };
const word = 'answer" data-row="0" data-col="1"', [ax, ay] = mid(strokes(good.back.match(new RegExp(`<g data-part="${word}.*?</g>`))[0], "answer")[0]);
const broken = {
  "a window that slipped 4 mm": [good.back, windowTo(good.front, 0, ([x, y]) => [x + 4, y]), /cuts off|is empty|also shows/],
  "a window far too large": [good.back, windowTo(good.front, 1, ([x, y]) => [w1.x + (x - w1.x) * 2.4, w1.y + (y - w1.y) * 1.5]), /also shows|shows two answers|edge of the lower disc/],
  "an answer upside down": [group(good.back, word, ([x, y]) => [2 * ax - x, 2 * ay - y]), good.front, /not upright|wrong order/],
  "an answer in mirror writing": [group(good.back, word, ([x, y]) => [2 * ax - x, y]), good.front, /not upright|wrong order/],
  "an answer that leans 8 degrees": [group(good.back, word, ([x, y]) => { const [a, b] = turnBy(0.14)([x - ax, y - ay]); return [a + ax, b + ay]; }), good.front, /not upright/],
  "an answer one place too far": [group(good.back, word, turnBy(TAU / 9)), good.front, /is empty/],
  "a missing answer": [good.back.replace(new RegExp(`<g data-part="${word}.*?</g>`), ""), good.front, /is empty/],
  "tiny letters": [group(good.back, word, ([x, y]) => [ax + (x - ax) * 0.4, ay + (y - ay) * 0.4]).replace(new RegExp(`(<g data-part="${word} data-cap=")([\\d.]+)`), (_, a, c) => a + c * 0.4), good.front, /too small/],
  "tiny letters that claim to be large": [group(good.back, word, ([x, y]) => [ax + (x - ax) * 0.4, ay + (y - ay) * 0.4]), good.front, /not upright|different/],
  "windows on top of each other": [good.back, windowTo(good.front, 0, ([x, y]) => [x - w0.x + w1.x, y - w0.y + w1.y - 5]), /overlaps/],
  "a strip of paper that would tear": [good.back, windowTo(good.front, 1, ([x, y]) => [x, y > w1.y ? 77 : y]), /would tear/],
  "a window at the pin": [good.back, windowTo(good.front, 0, ([x, y]) => [x - w0.x, y - w0.y + 8]), /too close to the pin/],
  "a window through the title": [good.back, windowTo(good.front, 0, ([x, y]) => [x - w0.x, y - w0.y - 32]), /cuts into the title/],
  "a lower disc with nothing to hold": [good.back.replace(/(<path data-part="cut"[^>]* d=")([^"]*)/, (_, a, d) => a + bend(d, ([x, y]) => [x * 0.9, y * 0.9])), good.front, /at least 8 mm/],
  "a choice one place too far": [group(good.back, 'choice" data-row="3"', turnBy(TAU / 9)), good.front, /./],
};
for (const [what, [back, front, message]] of Object.entries(broken)) test(`catches ${what}`, () => { const r = check(back, front, recipe); assert.match(r.problems.join("\n"), message); });
test("catches a table that differs from the print", () => {
  const other = structuredClone(recipe); [other.rows[2].answers, other.rows[5].answers] = [other.rows[5].answers, other.rows[2].answers]; const r = check(good.back, good.front, other); assert.ok(r.problems.length >= 4, r.problems.join("\n"));
  const typo = structuredClone(recipe); typo.rows[0].answers[1].text = "ate my shoelacez"; assert.match(check(good.back, good.front, typo).problems[0], /At "School".*shoelacez/);
});
test("catches a ring entry that sits at the wrong place", () => { const z = examples.zones, p = print(z); assert.match(check(p.back, group(p.front, 'inner" data-row="5"', turnBy((2 * TAU) / 24)), z).problems.join("\n"), /doesn't meet|runs into|"Hanoi" can't be read/); });

test("wheels of many sizes either pass the check or are refused with advice", () => {
  const w = "abcdefghijklmnop".repeat(5), row = (i, c, len) => ({ choice: `Pick ${i}`, answers: Array.from({ length: c }, (_, k) => `${i}${w.slice(k, k + len - 2)}`.slice(0, len)) });
  for (const [n, c, len, fits] of [[4, 1, 12, true], [6, 2, 10, true], [10, 3, 8, true], [24, 1, 6, true], [16, 4, 30, false]]) { const r = make(parseRecipe({ choose: "Pick", windows: Array.from({ length: c }, (_, k) => `W${k}`), rows: Array.from({ length: n }, (_, i) => row(i, c, len)) })); assert.equal(r.works, fits, `${n} x ${c} x ${len}: ${r.problems}`); if (!fits) assert.match(r.problems.join("\n"), /too much for one wheel[^]*(Keep|Or keep|good size)/); }
});
test("the same answer twice is a warning, not a mistake", () => { const r = structuredClone(recipe); r.rows[1].answers = r.rows[0].answers; const m = make(r); assert.equal(m.works, true); assert.match(m.warnings[0], /"School" and "Work" show exactly the same/); });

test("the sheets are true to size and fit on A4 and Letter", () => {
  for (const r of Object.values(examples)) for (const save of [false, true]) {
    const pages = sheets(layout(r), r, { save }); assert.equal(pages.length, 2);
    for (const p of pages) {
      assert.match(p, /viewBox="0 0 190 257" width="190mm" height="257mm"/); const bar = p.match(/<path [^>]*data-part="ruler" d="M([\d.]+) [\d.]+v5M([\d.]+) /); assert.equal(bar[2] - bar[1], 50);
      assert.doesNotMatch(p, /<text|font-family|NaN|undefined|Infinity/);
      const body = p.replace(/<defs>.*?<\/defs>/, ""), re = /<g transform="translate\(([\d.]+) ([\d.]+)\)">|<g |<\/g>|<path [^>]*? d="([^"]*)"/g, at = [[0, 0]]; // follow the groups, and look at every point
      for (const m of body.matchAll(re)) { if (m[1]) at.push([Number(m[1]), Number(m[2])]); else if (m[0] === "<g ") at.push(at.at(-1)); else if (m[0] === "</g>") at.pop(); else for (const [, x, y] of m[3].matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) { const [u, v] = at.at(-1); assert.ok(+x + u > 0 && +x + u < 190 && +y + v > 0 && +y + v < 257, `${r.name}: ${+x + u} ${+y + v}`); } }
    }
  }
});
test("windows stay clear of the words above them, so an everyday wheel works", () => {
  const rows = [["eggs", "Omelette", "Toast"], ["cheese", "Grilled cheese", "Pickles"], ["milk", "Pancakes", "Honey"], ["carrots", "Soup", "Bread"], ["rice", "Fried rice", "Fried egg"], ["pasta", "Pasta bake", "Garlic bread"], ["spinach", "Spinach pie", "Feta"], ["yogurt", "Flatbread", "Mint dip"]].map(([choice, ...answers]) => ({ choice, answers }));
  for (const choose of ["I have", "I only have"]) assert.deepEqual(make(parseRecipe({ name: "What's in the Fridge", choose, windows: ["Cook", "Serve with"], rows, art: ["pot"] })).problems, []);
});

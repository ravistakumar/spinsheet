import test from "node:test";
import assert from "node:assert/strict";
import { parseRecipe, RecipeError } from "../src/core/recipe.js";
import { make } from "../src/core/report.js";
import { sheets } from "../src/core/sheets.js";
import { EXAMPLE, chatPrompt, changePrompt, fixPrompt } from "../src/core/prompt.js";

const base = () => ({ name: "Days", choose: "Day", windows: ["Do"], rows: ["Mon", "Tue", "Wed", "Thu"].map((d, i) => ({ choice: d, answers: [`job ${i}`] })) });
const complains = (input, pattern) => assert.throws(() => parseRecipe(input), (e) => { assert.ok(e instanceof RecipeError, String(e)); assert.match(e.problems.join("\n"), pattern); return true; });

test("finds the recipe in a chatty answer", () => {
  assert.equal(parseRecipe(`Sure! Here it is:\n\`\`\`json\n${JSON.stringify(base())}\n\`\`\`\nHave fun {really}!`).rows.length, 4);
  assert.equal(parseRecipe(JSON.stringify(base()).replace(/"/g, "\u201c").replace(/\]\}$/, "],}")).name, "Days");
  assert.ok(parseRecipe(EXAMPLE).rows.length >= 4);
});
test("explains what is wrong in plain words", () => {
  complains("hello", /no wheel in this text/); complains('{"name": "x", "rows": [', /cut off|typing mistake/); complains("", /no wheel/); complains(null, /no wheel/); complains({}, /"windows" should be a list/);
  const edit = (fn) => { const r = base(); fn(r); return r; };
  complains(edit((r) => r.rows.pop()), /It needs 4 to 24/); complains(edit((r) => (r.rows[1].choice = "mon")), /there twice/); complains(edit((r) => r.rows[2].answers.push("x")), /"Wed" has 2 answers, but there are 1 windows/);
  complains(edit((r) => (r.rows[0].answers[0] = { symbol: "unicorn" })), /no symbol called "unicorn"/); complains(edit((r) => (r.colors = { cover: "red;}" })), /should look like/); complains(edit((r) => (r.rows[0].answers[0] = "日本")), /can't be drawn: 日 本/);
  complains(edit((r) => (r.rows[0].answers[0] = " ")), /is empty/); complains(edit((r) => (r.kind = "sphere")), /"kind" should be/); complains(edit((r) => (r.pattern = { a: 1 })), /"pattern" should be one of/);
  complains({ kind: "match", outer: ["a", "b", "c", "d"], inner: ["a", "b", "c"] }, /Both rings need the same number/);
});
test("strange input gets an explanation, and never a crash or a long wait", () => {
  let deep = "x"; for (let i = 0; i < 5000; i++) deep = [deep]; const loop = base(); loop.rows[0].answers[0] = { text: loop };
  const start = Date.now();
  for (const bad of [42, true, [], "null", "[[[[", "{".repeat(50000), "a".repeat(300000), { ...base(), rows: deep }, loop, { ...base(), rows: Array(100000).fill({ choice: "a", answers: ["b"] }) }, { ...base(), windows: Array(1e5).fill("w") }, { ...base(), rows: [null, 1, "x", []] }, { ...base(), name: { toString: null } }, { ...base(), rows: { length: 1e9 } }, { ...base(), name: "x".repeat(1e6) }, { ...base(), art: Array(1e5).fill("nope") }, { kind: "match", outer: { items: 1e99 }, inner: { items: NaN } }]) complains(bad, /./);
  assert.ok(Date.now() - start < 4000);
  for (const v of [1e300, -0, NaN, Infinity]) { const r = base(); r.rows[0].answers[0] = v; const m = make(parseRecipe(r)); assert.equal(typeof m.works, "boolean"); }
  assert.equal({}.polluted, undefined); parseRecipe(JSON.stringify(base()).replace('"name"', '"__proto__":{"polluted":1},"name"')); assert.equal({}.polluted, undefined);
});
test("the fullest wheel that is allowed gets an answer in reasonable time", () => {
  const start = Date.now(), r = parseRecipe({ choose: "Pick", windows: Array(5).fill("Window name"), rows: Array.from({ length: 24 }, (_, i) => ({ choice: `Choice ${i}`, answers: Array.from({ length: 5 }, (_, j) => `Some long answer number ${i} ${j} that goes on and on`) })) }), m = make(r);
  assert.equal(m.works, false); assert.match(m.problems.join("\n"), /too much for one wheel/); assert.ok(Date.now() - start < 30000);
});
test("words from a recipe are only ever drawn, never written into the page", () => {
  const r = base(); r.name = "onerror=alert(1)"; r.rows[0].answers[0] = 'x" onload="y'; r.rows[1].choice = "&amp;";
  const p = parseRecipe(r), m = make(p); assert.equal(m.works, true, m.problems.join()); assert.doesNotMatch(sheets(m.layout, p).join(""), /onerror|onload|&amp;/);
  complains({ ...base(), name: "<img src=x>" }, /can't be drawn: < >/);
});
test("the prompts carry the format, the wish and the problems", () => {
  assert.match(chatPrompt("whose turn is it"), /whose turn is it/); assert.ok(chatPrompt("").includes('"rows"'));
  const p = parseRecipe(base()); assert.match(changePrompt("make it blue", p), /make it blue/); assert.match(changePrompt("make it blue", p), /"Mon"/); assert.match(fixPrompt(["Too long."], p), /Too long\./); assert.ok(fixPrompt(["x"], "not json at all").length > 20);
});

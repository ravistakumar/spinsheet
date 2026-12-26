import test from "node:test";
import assert from "node:assert/strict";
import { ROOM, STARTERS, COLORS, askRecipe, tryWords, wordsOf } from "../src/core/ask.js";
import { parseRecipe } from "../src/core/recipe.js";
import { planSpin, spinAt } from "../src/core/spin.js";

const words = (answers, question = "Who does the dishes?") => ({ question, answers, color: "blue" });
test("every starter makes a wheel that passes the checks, in every color", () => {
  for (const s of STARTERS) { const r = tryWords(s); assert.equal(r.problem, "", s.label); assert.equal(r.made.positions, s.answers.length); assert.deepEqual(r.made.warnings, []); }
  for (const color of Object.keys(COLORS)) assert.equal(tryWords({ ...STARTERS[0], color }).problem, "", color);
});
test("4 to 10 of your own answers work, and empty ones are left out", () => {
  for (const n of [4, 7, 10]) assert.equal(tryWords(words(Array.from({ length: n }, (_, i) => `Cousin ${i + 1}`))).made?.positions, n);
  const r = tryWords(words(["Zoë", " ", "Łukasz", "", "Mia  Rose", "Åse"])); assert.deepEqual(r.recipe.rows.map((x) => x.choice), ["Zoë", "Łukasz", "Mia Rose", "Åse"]);
});
test("says in a few plain words what to change", () => {
  assert.match(tryWords(words(["a", "b"])).problem, /^2 more answers/); assert.match(tryWords(words(["a", "b", "c"])).problem, /^One more answer/); assert.match(tryWords(words(["a", "b", "c", "d"], " ")).problem, /needs a question/);
  assert.match(tryWords(words(["Leo", "Mum", "leo ", "Dad"])).problem, /“leo” is there twice/); assert.match(tryWords(words(["Leo", "Mum", "🐶", "Dad"])).problem, /can't draw 🐶/);
  assert.match(tryWords(words(Array.from({ length: 10 }, (_, i) => "W".repeat(29) + i))).problem, /too long for the rim/); assert.match(tryWords(words(["a", "b", "c", "d"], "W".repeat(ROOM.question))).problem, /question is too long/);
});
test("an old plan never lets a bad wheel through", () => {
  const { made } = tryWords(STARTERS[0]), next = tryWords(words(["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"], "A completely different and longer question"), made.layout.plan);
  assert.ok(next.problem || next.made.works);
});
test("a wheel remembers its words, and other wheels aren't mistaken for one", () => {
  const { question, answers, color, art } = STARTERS[1]; assert.deepEqual(wordsOf(parseRecipe(askRecipe({ question, answers, color, art }))), { question, answers, color, art });
  assert.equal(wordsOf(parseRecipe({ ...askRecipe(STARTERS[1]), windows: ["Because"] })), null); assert.equal(wordsOf(null), null);
});
test("a spin is fair, ends exactly at a choice, and only ever slows down", () => {
  for (const count of [4, 7, 10, 24]) for (const way of [1, -1]) for (let k = 0; k < count; k++) {
    const turn = -3 * (360 / count) + 720, s = planSpin(turn, count, { random: () => (k + 0.5) / count, way }), at = ((Math.round((-s.to * count) / 360) % count) + count) % count;
    assert.equal(s.row, k); assert.equal(at, k); assert.equal(spinAt(s, s.time), s.to); assert.ok(Math.abs(s.to - turn) >= 1439 && Math.abs(s.to - turn) < 1801);
    let last = Infinity; for (let t = 0; t < s.time - 0.1; t += 0.1) { const d = way * (spinAt(s, t + 0.1) - spinAt(s, t)); assert.ok(d > 0 && d < last); last = d; }
  }
});
test("a one-word question works after a longer one", () => {
  const answers = ["Ana", "Ben", "Cleo", "Dad"], first = tryWords({ question: "Who does the dishes tonight?", answers }); assert.equal(first.problem, "");
  for (const question of ["Dinner?", "Who?", "Holiday"]) { const next = tryWords({ question, answers }, first.made.plan ?? first.made.layout?.plan ?? first.made); assert.equal(next.problem, ""); assert.equal(next.recipe.name, question); }
});

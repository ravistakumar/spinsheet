// Turns a question and a few answers, typed by hand, into a wheel. No AI needed.
// It writes an ordinary recipe, so it goes through the same reading and the same checks as any other wheel.
import { parseRecipe, RecipeError } from "./recipe.js";
import { canDraw, clean } from "./font.js";
import { make } from "./report.js";

export const ROOM = { answers: [4, 10], question: 40, answer: 30 };
const CHOOSE = "The answer is", SAYS = "And that's", VERDICTS = ["final", "fair", "science", "the law", "a shock", "official", "destiny", "on paper", "no joke", "fate"];
export const COLORS = { red: { cover: "#e8412b", rim: "#ffd9a0", tint: "#8fd3c7" }, blue: { cover: "#2f6b9a", rim: "#bfe3f2", tint: "#ffcf56" }, green: { cover: "#2a7f62", rim: "#ffd6c9", tint: "#ff9f80" }, purple: { cover: "#5b4b9a", rim: "#ffe08a", tint: "#ffe08a" }, yellow: { cover: "#ffcb2e", rim: "#ff8fab", tint: "#7bdff2" }, dark: { cover: "#2b2d42", rim: "#9be564", tint: "#9be564" } };
export const STARTERS = [
  { label: "Dishes", question: "Who does the dishes?", answers: ["Mum", "Dad", "Leo", "Ines", "The dog", "Nobody"], color: "blue", art: "cup" },
  { label: "Dinner", question: "What's for dinner?", answers: ["Pizza", "Pasta", "Soup", "Tacos", "Leftovers", "Breakfast"], color: "green", art: "pizza" },
  { label: "Who's first", question: "Who goes first?", answers: ["The youngest", "The oldest", "The loudest", "The hungriest", "The tallest", "Whoever asked"], color: "red", art: "crown" },
  { label: "Should I?", question: "Should I do it?", answers: ["Yes", "No", "Obviously", "Not today", "Ask Mum", "Sleep on it"], color: "purple", art: "dice" },
];
const tidy = (v) => String(v ?? "").replace(/\s+/g, " ").trim();

export function askRecipe({ question, answers, color = "red", art = null }) {
  const q = tidy(question), rows = answers.map(tidy).filter(Boolean).slice(0, ROOM.answers[1]);
  return { name: q, line: "The wheel has spoken. No refunds.", choose: CHOOSE, windows: [SAYS], pattern: "rays", art: [art ?? STARTERS.find((s) => s.question === q)?.art ?? "star"], colors: COLORS[color] ?? COLORS.red, rows: rows.map((choice, i) => ({ choice, answers: [VERDICTS[i]] })) };
}
// The question and answers of a wheel made here, or null for any other wheel.
export function wordsOf(recipe) {
  if (recipe?.kind !== "answers" || recipe.choose !== CHOOSE || recipe.windows.length !== 1 || recipe.windows[0] !== SAYS || recipe.rows.length > ROOM.answers[1]) return null;
  return { question: recipe.name, answers: recipe.rows.map((r) => r.choice), color: Object.keys(COLORS).find((k) => COLORS[k].cover === recipe.colors.cover) ?? "red", art: recipe.art[0] ?? null };
}
// Makes the wheel, or says in a few words what to change. An old plan saves the search for the window.
export function tryWords(words, plan = null) {
  const q = tidy(words.question), list = words.answers.map(tidy).filter(Boolean), missing = ROOM.answers[0] - list.length, no = (problem) => ({ recipe: null, made: null, problem });
  if (!q) return no("Every wheel needs a question."); if (missing > 0) return no(missing === 1 ? "One more answer and it can spin." : `${missing} more answers and it can spin.`);
  const odd = [...new Set([...clean([q, ...list].join(" "))].filter((c) => !canDraw(c) && !/[\ufe0e\ufe0f\u200d]/.test(c)))]; if (odd.length) return no(`The wheel can't draw ${odd.slice(0, 5).join(" ")} yet. Letters, numbers and simple signs work.`);
  const twin = list.find((a, i) => list.findIndex((b) => clean(b).toLowerCase() === clean(a).toLowerCase()) < i); if (twin) return no(`“${twin}” is there twice. Change one of them.`);
  let recipe; try { recipe = parseRecipe(askRecipe(words)); } catch (e) { if (!(e instanceof RecipeError)) throw e; return no(e.problems[0]); }
  let made = plan ? make(recipe, plan) : null; if (!made?.works) made = make(recipe); if (made.works) return { recipe, made, problem: "" };
  const longest = list.reduce((a, b) => (b.length > a.length ? b : a)); return no(/on the rim/.test(made.problems[0]) ? `“${longest}” is too long for the rim. Shorten it, or use fewer answers.` : "That question is too long for the wheel. Shorten it a little.");
}

// Makes a wheel from a recipe, checks the finished sheets, and explains what to change when it doesn't work.
import { layout, SMALL } from "./layout.js";
import { backDisc, frontDisc } from "./paint.js";
import { check } from "./check.js";

export function make(recipe, plan = null) {
  const l = layout(recipe, { plan }); if (l.problem) return { name: recipe.name, works: false, problems: advice(recipe, l.problem), warnings: [], layout: null };
  const back = backDisc(l, recipe), front = frontDisc(l, recipe), c = check(back, front, recipe);
  return { name: recipe.name, works: !c.problems.length, problems: c.problems, warnings: c.warnings, positions: c.positions, looks: c.looks, smallest: Math.round(Math.min(l.rim, ...l.sizes) * 10) / 10, layout: l };
}

const long = (list) => { const t = list.reduce((a, b) => ([...b].length > [...a].length ? b : a), ""); return `"${t}" (${[...t].length} letters)`; };
// Tries the same wheel with shorter answers, to say how short is short enough.
function advice(recipe, problem) {
  const small = `letters would get smaller than ${SMALL} mm`;
  if (problem === "outer" || problem === "inner") return [`The ${problem} ring has ${recipe[problem].items.length} places, and the longest entry doesn't fit in one: ${long(recipe[problem].items)}. The ${small}. Shorten the long entries.`];
  if (problem === "title") return ['The words in the middle don\'t fit. Shorten "name", "line" or the labels of the rings.'];
  const n = recipe.rows.length; if (problem === "rim") return [`With ${n} choices there is little room for each one on the rim, and the longest is ${long(recipe.rows.map((r) => r.choice))}. The ${small}. Shorten the long choices, or use fewer.`];
  const cut = (r, max) => ({ ...r, rows: r.rows.map((o) => ({ ...o, answers: o.answers.map((a) => (a.text ? { ...a, text: [...a.text].slice(0, max).join("").trim() } : a)) })) }), out = [];
  for (const max of [40, 30, 24, 20, 16, 12, 9, 6]) if (recipe.rows.some((r) => r.answers.some((a) => [...(a.text ?? "")].length > max)) && layout(cut(recipe, max), { quick: true }).ok) { out.push(`Keep every answer to ${max} letters or fewer. That fits.`); break; }
  if (recipe.windows.length > 1) for (let w = recipe.windows.length - 1; w >= 1; w--) if (layout({ ...recipe, windows: recipe.windows.slice(0, w), rows: recipe.rows.map((r) => ({ ...r, answers: r.answers.slice(0, w) })) }, { quick: true }).ok) { out.push(`Or keep only the first ${w === 1 ? "window" : `${w} windows`}. That fits too.`); break; }
  for (const k of [20, 16, 12, 10, 8, 6]) if (k < n && layout({ ...recipe, rows: recipe.rows.slice(0, k) }, { quick: true }).ok) { out.push(`Or keep only the first ${k} choices. That fits too.`); break; }
  if (!out.length) out.push("That is far more than fits. About 10 choices, 3 windows and answers of up to 14 letters is a good size.");
  const longest = recipe.windows.map((w, c) => `"${w || `window ${c + 1}`}": ${long(recipe.rows.map((r) => r.answers[c].text ?? ""))}`).join(", ");
  return [`${n} choices with ${recipe.windows.length} ${recipe.windows.length === 1 ? "window" : "windows"} is too much for one wheel. The ${small}. The longest answers are ${longest}.`, ...out.map((t, i) => (i ? t : t.replace(/^Or k/, "K").replace(" too.", ".")))];
}

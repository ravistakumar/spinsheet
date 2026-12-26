// Reads what a chatbot wrote and turns it into a clean table, or a list of things to fix.
import { canDraw, clean } from "./font.js";
import { SYMBOLS } from "./symbols.js";
export class RecipeError extends Error { constructor(problems) { super(problems.join("\n")); this.problems = problems; } }
export const PATTERNS = ["plain", "rays", "rings", "dots", "petals", "halves"];
export const LIMITS = { rows: [4, 24], windows: [1, 5], pairs: [4, 30], answer: 80, choice: 30 };

// Every whole { ... } in the text, newest first: a copied chat starts with the request, and the example in it is not the answer.
// Small ones are left out, because an AI may quote a piece of its recipe afterwards. An object that never ends means the answer was cut off.
function objects(text) {
  const all = []; let start = -1, depth = 0, quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === "\\") i++; else if (c === '"') quoted = false; continue; }
    if (depth && c === '"') quoted = true;
    else if (c === "{") { if (depth || /^\{\s*["\u201c\u201d]/.test(text.slice(i, i + 80))) { if (!depth++) start = i; } }
    else if (c === "}" && depth && !--depth) all.push(text.slice(start, i + 1));
  }
  const keys = (t) => { try { return Object.keys(JSON.parse(t)); } catch { return []; } }, most = all.reduce((a, t) => (t.length > a.length ? t : a), ""), like = keys(most);
  // An answer that was cut off hides the ones after it, so look for a later recipe that is whole.
  if (depth && like.length) for (let at = text.lastIndexOf("{"), tries = 0; at > start && tries < 400; at = text.lastIndexOf("{", at - 1), tries++) {
    for (let end = text.lastIndexOf("}"), k = 0; end > at && k < 6; end = text.lastIndexOf("}", end - 1), k++) { const t = text.slice(at, end + 1); if (keys(t).filter((k) => like.includes(k)).length > 2) return { whole: [t], cut: false }; }
  }
  return { whole: all.filter((t) => t.length > most.length * 0.3 || keys(t).filter((k) => like.includes(k)).length > 2).reverse(), cut: depth > 0 && all.length > 0 && text.length - start > 40 };
}
function readJson(input) {
  if (input && typeof input === "object") return input;
  const text = String(input ?? "");
  if (text.length > 200000) throw new RecipeError(["That is far too long to be a paper wheel."]);
  const { whole, cut } = objects(text), tries = [text, ...(cut ? [] : [...whole, ...[...text.matchAll(/```[a-z]*\s*([\s\S]*?)```/gi)].map((m) => m[1]).reverse(), text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)])];
  for (const t of tries) for (const fix of [(x) => x, (x) => x.replace(/[\u201c\u201d]/g, '"').replace(/,(\s*[}\]])/g, "$1")]) {
    try { const v = JSON.parse(fix(t.trim())); if (v && typeof v === "object") return v; } catch { /* try the next one */ }
  }
  throw new RecipeError([/\{\s*["\u201c\u201d]/.test(text) ? "The answer is cut off or has a typing mistake in it. Ask your AI to send the whole recipe again as one JSON code block." : "There is no wheel in this text. If your AI asked you something, answer it there first. Then copy its whole answer, with the part between { and }."]);
}

export function parseRecipe(input) {
  const raw = readJson(input), problems = [], obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : null);
  const odd = new Set();
  const words = (v, what, max) => {
    if (v === undefined || v === null) return ""; if (typeof v !== "string" && typeof v !== "number") { problems.push(`${what} should be text.`); return ""; }
    const t = clean(String(v).slice(0, 2000)).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufe0e\ufe0f\ufeff]/g, " ").replace(/\s+/g, " ").trim();
    for (const ch of t) if (!canDraw(ch)) odd.add(ch);
    if ([...t].length > max) { problems.push(`${what} is ${[...t].length} characters long. It can have at most ${max}.`); return [...t].slice(0, max).join(""); }
    return t;
  };
  const color = (v, what, usual) => { if (v === undefined || v === null) return usual; if (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase(); problems.push(`${what} should look like "#e8412b".`); return usual; };
  const sign = (v, what) => { const t = typeof v === "string" ? v.toLowerCase().trim() : ""; if (SYMBOLS.includes(t)) return t; problems.push(`${what}: there is no symbol called "${String(typeof v === "object" ? "?" : v).slice(0, 30)}". Choose one from the list in the guide.`); return null; };
  const list = (v, what, [min, max]) => { if (!Array.isArray(v)) { problems.push(`${what} should be a list.`); return []; } if (v.length < min || v.length > max) problems.push(`${what} has ${v.length} entries. It needs ${min} to ${max}.`); return v.slice(0, max); };

  const kind = raw.kind === undefined ? (raw.outer ? "match" : "answers") : raw.kind; if (kind !== "answers" && kind !== "match") problems.push('"kind" should be "answers" or "match".');
  const c = obj(raw.colors) ?? {}, art = raw.art === undefined || raw.art === null ? [] : Array.isArray(raw.art) ? raw.art : [raw.art];
  const recipe = { kind: kind === "match" ? "match" : "answers", name: words(raw.name, '"name"', 40) || "My wheel", line: words(raw.line, '"line"', 90), pattern: raw.pattern ?? "plain", art: art.slice(0, 3).map((a) => sign(a, '"art"')).filter(Boolean), colors: { cover: color(c.cover, 'colors: "cover"', "#e8412b"), rim: color(c.rim, 'colors: "rim"', "#f4d35e"), tint: color(c.tint, 'colors: "tint"', "#f7a072") } };
  if (!PATTERNS.includes(recipe.pattern)) { problems.push(`"pattern" should be one of: ${PATTERNS.join(", ")}.`); recipe.pattern = "plain"; }

  const twins = (names, what) => { const seen = new Map(); names.forEach((n, i) => { const k = n.toLowerCase(); if (!k) return; if (seen.has(k)) problems.push(`${what} "${n}" is there twice. Nobody could tell which one to turn to.`); seen.set(k, i); }); };
  if (recipe.kind === "match") {
    for (const side of ["outer", "inner"]) {
      const o = obj(raw[side]) ?? { items: raw[side] }, items = list(o.items, `"${side}"`, LIMITS.pairs).map((v, i) => words(v, `"${side}" entry ${i + 1}`, LIMITS.choice));
      recipe[side] = { label: words(o.label, `"${side}": "label"`, 24), items };
    }
    if (recipe.outer.items.length !== recipe.inner.items.length) problems.push(`"outer" has ${recipe.outer.items.length} entries and "inner" has ${recipe.inner.items.length}. Both rings need the same number. Use "" for an empty place on the inner ring.`);
    if (recipe.outer.items.some((t) => !t)) problems.push('An entry of "outer" is empty. Only the inner ring may have empty places.');
    if (recipe.inner.items.length && !recipe.inner.items.some(Boolean)) problems.push('Every entry of "inner" is empty.');
    twins(recipe.outer.items, "On the outer ring,"); twins(recipe.inner.items, "On the inner ring,");
  } else {
    recipe.choose = words(raw.choose, '"choose"', 24) || "Turn to your choice";
    recipe.windows = list(raw.windows, '"windows"', LIMITS.windows).map((v, i) => words(obj(v) ? v.label : v, `Window ${i + 1}`, 24));
    recipe.rows = list(raw.rows, '"rows"', LIMITS.rows).map((r, i) => {
      const o = obj(r); if (!o) { problems.push(`Row ${i + 1} should look like { "choice": "Monday", "answers": ["Dishes"] }.`); return { choice: "?", answers: [] }; }
      const choice = words(o.choice, `Row ${i + 1}: "choice"`, LIMITS.choice), w = `"${choice || `row ${i + 1}`}"`; if (!choice) problems.push(`Row ${i + 1} has no "choice".`);
      if (!Array.isArray(o.answers)) { problems.push(`${w}: "answers" should be a list with one answer for each window.`); return { choice, answers: [] }; }
      if (o.answers.length !== recipe.windows.length) problems.push(`${w} has ${o.answers.length} answers, but there are ${recipe.windows.length} windows.`);
      return { choice, answers: o.answers.slice(0, 5).map((v, j) => {
        const at = `${w}, answer ${j + 1}`, p = obj(v), out = {}; if (!p) { out.text = words(v, at, LIMITS.answer); if (!out.text) problems.push(`${at} is empty.`); return out; }
        const t = words(p.text, at, LIMITS.answer); if (t) out.text = t; if (p.symbol !== undefined && p.symbol !== null) { const s = sign(p.symbol, at); if (s) out.symbol = s; } if (p.color !== undefined && p.color !== null) out.color = color(p.color, `${at}: "color"`, "#888888");
        if (out.symbol && out.color) problems.push(`${at} has a symbol and a color. Choose one of them.`); if (!out.text && !out.symbol && !out.color) problems.push(`${at} is empty.`); return out;
      }) };
    });
    twins(recipe.rows.map((r) => r.choice), "The choice");
  }
  if (odd.size) problems.push(`These characters can't be drawn: ${[...odd].slice(0, 12).join(" ")}. Use letters from Latin alphabets, numbers and simple punctuation. For a little picture, use "symbol".`);
  if (problems.length) throw new RecipeError(problems.length > 12 ? [...problems.slice(0, 12), `And ${problems.length - 12} more like these.`] : problems);
  return recipe;
}

// Joins the source modules into one HTML file that works offline, and refreshes the agent skill.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GUIDE, EXAMPLE } from "../src/core/prompt.js";
import { parseRecipe } from "../src/core/recipe.js";
import { layout } from "../src/core/layout.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const ORDER = ["late", "bored", "secret", "chores", "spices", "zones", "dinner", "knots"];
// Each example comes with the places for its windows, so that it opens at once. The page still checks the finished wheel.
const example = (k) => { const recipe = parseRecipe(read(`examples/${k}.json`)), { plan = null } = layout(recipe); return `${JSON.stringify(k)}: ${JSON.stringify({ recipe, plan: plan && JSON.parse(JSON.stringify(plan, (_, v) => (typeof v === "number" ? Number(v.toFixed(9)) : v))) })}`; };
const virtual = { "src/web/examples.js": `export const EXAMPLES = {${ORDER.map(example).join(",\n")}};` };

// Every module becomes a function that returns its exports, so names never clash.
function bundle(entry) {
  const ids = new Map(), out = [];
  const visit = (file) => {
    if (ids.has(file)) return ids.get(file);
    const id = `m${ids.size}`; ids.set(file, id);
    const names = [];
    let code = (virtual[file] ?? read(file)).replace(/^import\s*\{([^}]*)\}\s*from\s*"([^"]+)";?[ \t]*$/gm, (_, list, from) =>
      `const {${list.replace(/\s+as\s+/g, ": ")}} = ${visit(path.posix.join(path.posix.dirname(file), from))};`);
    if (/^import /m.test(code)) throw new Error(`unsupported import in ${file}`);
    code = code.replace(/^export\s+(const|let|class|async function|function\*?)\s+([\w$]+)/gm, (_, kind, name) => { names.push(name); return `${kind} ${name}`; });
    if (/^export\s+let /m.test(virtual[file] ?? read(file))) throw new Error(`"export let" would be frozen at its first value in ${file}`);
    if (/^export /m.test(code) || /^(const|let) [\w$]+ = [^;{(\n]*, [\w$]+ = /m.test(code.split("\n").filter((l) => names.some((n) => l.startsWith(`const ${n} =`))).join("\n"))) throw new Error(`unsupported export in ${file}`);
    out.push(`// ${file}\nconst ${id} = await (async () => {\n${code}\nreturn { ${names.join(", ")} };\n})();`);
    return id;
  };
  visit(entry);
  return out.join("\n");
}

const script = bundle("src/web/app.js").replace(/<\/script/gi, "<\\/script");
const html = read("src/web/index.html").replace("/*STYLE*/", () => read("src/web/style.css")).replace("/*SCRIPT*/", () => script);
const skill = `---
name: spinsheet
description: Design a printable paper wheel (wheel chart, volvelle) that people turn to get an answer, such as a chore picker, a spice guide, an excuse maker or a secret code wheel. Use when someone asks for a paper wheel, a wheel chart, a lookup wheel, a decision wheel to print, a decoder wheel, or a table that should become something to turn by hand.
license: MIT
---

# spinsheet

You write a small table in a JSON recipe. The spinsheet program decides where the windows go, turns every answer the right way up, checks every position of the printed wheel, and makes a page to turn on screen and print. Don't try to work out the angles yourself.

## Steps

1. Write the recipe to a file such as \`wheel.json\`, following the guide below.
2. Run \`node <spinsheet folder>/bin/spinsheet.mjs make wheel.json --picture\`. The spinsheet folder is two levels above this file.
3. If it lists problems, fix the recipe and run it again. Shorter answers help most.
4. With \`--picture\` it also saves a PNG of the finished wheel and the hidden disc. Look at it if you can.
5. Give the user the HTML page. Tell them to print both sheets at 100% on thick paper, cut out the discs and the striped windows, and pin them through the middle.
6. Tell the user that spinsheet checks the wheel and not the facts, and that they should read the table once before they rely on it.

## Recipe guide

${GUIDE}

## Example

\`\`\`json
${EXAMPLE}
\`\`\`
`;
const front = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>spinsheet: paper wheels you turn to get an answer</title>
<meta property="og:title" content="Turn the wheel, get an answer">
<meta property="og:description" content="Ask any AI for a paper wheel, then print it. Free, works with any chatbot.">
<meta property="og:type" content="website">
<meta property="og:image" content="https://ravistakumar.github.io/spinsheet/docs/page.png">
<meta name="twitter:card" content="summary_large_image">
<script>location.replace("spinsheet.html" + location.hash)</script>
<a href="spinsheet.html">Open spinsheet</a>
</html>
`;
const files = { "spinsheet.html": html, "index.html": front, "skills/spinsheet/SKILL.md": skill };
let stale = 0;
for (const [f, body] of Object.entries(files)) {
  const old = fs.existsSync(path.join(root, f)) ? read(f) : null;
  if (process.argv.includes("--check")) { if (old !== body) { console.error(`${f} is out of date. Run: npm run build`); stale = 1; } }
  else { fs.writeFileSync(path.join(root, f), body); console.log(`${f}  ${(body.length / 1024).toFixed(0)} KB`); }
}
process.exitCode = stale;

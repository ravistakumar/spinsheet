import { parseRecipe, RecipeError } from "../core/recipe.js";
import { make } from "../core/report.js";
import { backDisc, frontDisc, INK } from "../core/paint.js";
import { sheets } from "../core/sheets.js";
import { glyph, setLine } from "../core/font.js";
import { chatPrompt, changePrompt, fixPrompt } from "../core/prompt.js";
import { paint, mini } from "./view.js";
import { wake, mute, isMuted, click, rest, paper } from "./sound.js";
import { EXAMPLES } from "./examples.js";

const $ = (id) => document.getElementById(id), wheel = $("wheel"), online = location.protocol.startsWith("http"), quiet = matchMedia("(prefers-reduced-motion: reduce)");
let current = null, made = null, problems = [], failed = null, link = "", isOpen = false;

const say = (text) => { const { letters, wide } = setLine(text); return `<svg viewBox="-10 -112 ${wide + 20} 152" fill="none" stroke="currentColor" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${text}">${letters.map(({ ch, x }) => glyph(ch).lines.map((l) => `<path d="M${l.map(([a, b]) => `${(a + x).toFixed(1)} ${(-b).toFixed(1)}`).join("L")}"/>`).join("")).join("")}</svg>`; };
document.querySelectorAll(".logo").forEach((e) => { e.innerHTML = say("spinsheet"); });
function toast(message) { $("toast").textContent = message; $("toast").classList.add("on"); clearTimeout(toast.timer); toast.timer = setTimeout(() => $("toast").classList.remove("on"), 3200); }
async function copy(value, done) {
  try { await navigator.clipboard.writeText(value); } catch {
    const t = document.createElement("textarea"); t.value = value; t.style.position = "fixed"; t.style.opacity = "0"; document.body.append(t); t.select(); const ok = document.execCommand("copy"); t.remove();
    if (!ok) { toast("Your browser didn't allow copying."); return; }
  }
  toast(done);
}
const items = (list) => list.map((p) => Object.assign(document.createElement("li"), { textContent: p }));
function trouble(title, list, { fixable = true } = {}) { problems = list; $("fix").hidden = !fixable; $("trouble").hidden = !list.length; $("print").textContent = list.length && current ? `Print “${current.name}” instead` : "Print the two sheets"; $("trouble").querySelector("h3").textContent = title; $("trouble").querySelector("ul").replaceChildren(...items(list)); }

// The wheel. "turn" is how far the lower disc has been turned, in degrees. It comes to rest only where a choice is at the arrow.
let turn = 0, speed = 0, target = null, hold = null, count = 1, shown = -1, last = 0, resting = true;
const step = () => 360 / count, index = (t = turn) => ((Math.round(-t / step()) % count) + count) % count;
function words(i) {
  if (current.kind === "match") { const top = current.inner.items.findIndex(Boolean), n = count; return { lead: `${current.inner.items[top]}:`, big: current.outer.items[(((top + i) % n) + n) % n], more: "" }; }
  const r = current.rows[i], said = (a) => a.text ?? a.symbol ?? a.color; return { lead: current.choose, big: r.choice, more: r.answers.map((a, c) => `${current.windows[c]}${current.windows[c] && !/[:?]$/.test(current.windows[c]) && r.answers.length > 2 ? ":" : ""} ${said(a)}`.trim()).join(". ") };
}
function read() {
  const i = index(), w = words(i); if (i === shown || !current) return; shown = i; wheel.setAttribute("aria-valuenow", String(i + 1)); wheel.setAttribute("aria-valuetext", `${w.lead} ${w.big}. ${w.more}`);
  const b = document.createElement("b"); b.textContent = w.big; $("readout").replaceChildren(`${w.lead} `, b, w.more ? `. ${w.more}.` : ""); fit();
}
// On a wide screen the sentence has one line, so a long one gets smaller letters.
function fit() { const e = $("readout"); e.style.fontSize = ""; if (e.scrollWidth > e.clientWidth) e.style.fontSize = `${Math.max(13, (parseFloat(getComputedStyle(e).fontSize) * e.clientWidth) / e.scrollWidth - 0.2)}px`; }
function show() { $("lower").style.transform = `rotate(${turn}deg)`; }
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0), before = index(); last = now;
  if (current && !hold && !resting) {
    if (target === null) { turn += speed * dt; speed *= Math.exp(-1.15 * dt); if (Math.abs(speed) < Math.max(70, step() * 2.2)) target = Math.round((turn + speed * 0.22) / step()) * step(); }
    else { speed += (-190 * (turn - target) - 21 * speed) * dt; turn += speed * dt; if (Math.abs(turn - target) < 0.04 && Math.abs(speed) < 1) { turn = target; target = null; speed = 0; resting = true; rest(); read(); } }
  }
  if (current) { if (index() !== before) click(Math.abs(speed)); show(); if (hold || resting) read(); }
  requestAnimationFrame(tick);
}
function go(to) { target = to; resting = false; if (quiet.matches) { turn = to; speed = 0; target = null; resting = true; click(0); read(); } }
const nudge = (n) => { wake(); go((Math.round((target ?? turn) / step()) - n) * step()); };
function spin() { wake(); if (quiet.matches) { nudge(1 + Math.floor(Math.random() * (count - 1))); return; } target = null; resting = false; speed = 620 + Math.random() * 480; }
$("spin").onclick = spin;
const angle = (e) => { const b = $("under").getBoundingClientRect(); return (Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180) / Math.PI; };
wheel.addEventListener("pointerdown", (e) => { if (e.button) return; wake(); hold = { a: angle(e), t: performance.now(), v: 0 }; speed = 0; target = null; resting = false; wheel.classList.add("held"); wheel.setPointerCapture(e.pointerId); });
wheel.addEventListener("pointermove", (e) => { if (!hold) return; const a = angle(e), t = performance.now(); let d = a - hold.a; d -= Math.round(d / 360) * 360; const before = index(); turn += d; const dt = Math.max(1, t - hold.t) / 1000; hold.v = hold.v * 0.6 + (d / dt) * 0.4; hold.a = a; hold.t = t; if (index() !== before) click(Math.abs(hold.v)); });
for (const type of ["pointerup", "pointercancel"]) wheel.addEventListener(type, () => { if (!hold) return; speed = performance.now() - hold.t > 80 ? 0 : Math.max(-1600, Math.min(1600, hold.v)); hold = null; wheel.classList.remove("held"); if (quiet.matches) go(Math.round(turn / step()) * step()); });
wheel.addEventListener("keydown", (e) => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 3, PageDown: -3 }[e.key]; if (k) nudge(k); else if (e.key === "Home") { wake(); go(Math.round(turn / 360) * 360); } else if (e.key === "End") { wake(); go(Math.round(turn / 360) * 360 + step()); } else if (e.key === " " || e.key === "Enter") spin(); else return; e.preventDefault(); });

function setOpen(v) { isOpen = v; document.body.classList.toggle("open", v); $("open").textContent = v ? "Close it" : "Look inside"; $("open").setAttribute("aria-pressed", String(v)); }
$("open").onclick = () => { wake(); paper(!isOpen); setOpen(!isOpen); };

let painted = "";
function repaint(force = false) {
  if (!made) return; const size = $("table").clientWidth, key = `${size} ${devicePixelRatio}`; if (!force && key === painted) return; painted = key; const l = made.layout;
  paint($("lower"), backDisc(l, current), size); paint($("cover"), frontDisc(l, current, { screen: true }), size, { holes: l.windows, shadow: true }); paint($("inside"), "", size, { holes: l.windows, plain: "#f3ead9", shadow: true });
  $("ghosts").innerHTML = l.windows.map((w) => `<rect x="${w.x - w.w / 2}" y="${w.y - w.h / 2}" width="${w.w}" height="${w.h}" rx="1.5"/>`).join("");
}
addEventListener("resize", () => { repaint(); fit(); });

const pause = () => new Promise((r) => setTimeout(r, 30));
let job = 0;
async function open(input, { key = null, shared = false, plan = null } = {}) {
  const mine = ++job; let recipe, result;
  try { recipe = parseRecipe(input); } catch (e) {
    if (!(e instanceof RecipeError)) console.error(e); failed = shared ? null : input;
    trouble("This recipe needs a fix first", e instanceof RecipeError ? e.problems : ["spinsheet couldn't read this. Ask your AI for a simpler wheel."], { fixable: !shared }); return false;
  }
  if (!plan) { toast("Trying out where the windows fit…"); await pause(); await pause(); if (mine !== job) return true; }
  result = make(recipe, plan);
  if (!result.works) { failed = shared ? null : recipe; trouble("This wheel can't be made yet", result.problems, { fixable: !shared }); return false; }
  current = recipe; made = result; failed = null; link = ""; trouble("", []); for (const b of $("shelf").querySelectorAll("button")) b.setAttribute("aria-current", String(b.dataset.key === key));
  count = made.positions; shown = -1; hold = null; setOpen(false); repaint(true); document.title = `${recipe.name}, a spinsheet wheel`; wheel.setAttribute("aria-label", `Paper wheel: ${recipe.name}. ${recipe.line}`); wheel.setAttribute("aria-valuemax", String(count));
  turn = 0; speed = 0; target = null; resting = true; if (quiet.matches) read(); else { turn = -230; speed = 330; resting = false; }
  $("facts").textContent = `Checked at all ${count} positions: everything lines up, even if you cut or pin it slightly off. We didn't check if the answers are true.`;
  $("notes").replaceChildren(...items(made.warnings)); makeLink(); return true;
}

const mode = () => document.querySelector("[name=mode]:checked").value, hints = { new: "Who feeds Biscuit, for a family of four who all say “not me”", change: "Make the reasons sillier and the cover green" };
document.querySelectorAll("[name=mode]").forEach((r) => (r.onchange = () => { $("wish").placeholder = hints[mode()]; })); $("wish").placeholder = hints.new;
$("copy").onclick = () => copy(mode() === "change" && current ? changePrompt($("wish").value, current) : chatPrompt($("wish").value), "Copied. Now paste it into your AI.");
$("fix").onclick = () => copy(fixPrompt(problems, failed ?? current), "Copied. Paste it into the same chat.");
let typing;
async function readAnswer() {
  if (!$("answer").value.trim()) { trouble("", []); return; }
  if (await open($("answer").value)) { history.replaceState(null, "", location.pathname + location.search); if (innerWidth <= 900) scrollTo({ top: 0, behavior: quiet.matches ? "auto" : "smooth" }); toast("Here it is. Give it a spin."); }
  else { $("toast").classList.remove("on"); $("trouble").scrollIntoView({ block: "nearest" }); }
}
$("answer").addEventListener("paste", () => setTimeout(readAnswer));
$("answer").addEventListener("input", (e) => { clearTimeout(typing); if (e.inputType !== "insertFromPaste") typing = setTimeout(readAnswer, 700); });
const SVG = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="${d}"/></svg>`, ON = SVG("M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"), OFF = SVG("m17 9 5 6m0-6-5 6");
$("sound").innerHTML = ON; $("sound").onclick = () => { const m = !isMuted(); mute(m); $("sound").innerHTML = m ? OFF : ON; $("sound").setAttribute("aria-label", m ? "Turn the sound on" : "Turn the sound off"); };

function fillSheets() { if (made) $("sheets").innerHTML = sheets(made.layout, current, { save: $("save").checked }).map((s, i) => `<div>${s.replaceAll("cutout", `cutout${i}`)}</div>`).join(""); }
$("print").onclick = () => { fillSheets(); print(); }; addEventListener("beforeprint", fillSheets);

// A link holds the whole recipe after the #, which browsers never send to a server.
const squeeze = async (stream, bytes) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
async function pack(data) { const z = await squeeze(new CompressionStream("deflate-raw"), new TextEncoder().encode(JSON.stringify(data))); return btoa(String.fromCharCode(...z)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
async function unpack(s) {
  const bytes = Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), decoder = new TextDecoder(); let out = "";
  for (let part; !(part = await reader.read()).done;) { out += decoder.decode(part.value, { stream: true }); if (out.length > 60000) { reader.cancel(); throw new Error("too long"); } }
  return out + decoder.decode();
}
// The link is made as soon as a wheel opens, because Safari only allows copying right at the click.
function makeLink() { const r = current; if (online) pack(r).then((z) => { if (r === current) link = `${location.origin}${location.pathname}#wheel=${z}`; }, () => {}); }
if (!online) $("share").textContent = "Copy to share";
$("share").onclick = () => { if (link) copy(link, "Link copied. The whole wheel is in it."); else if (current) copy(JSON.stringify(current, null, 2), "Copied. Your friend can paste it into step 2."); };
const brokenLink = () => trouble("This link is broken", ["Part of the link is missing. Ask for it again, or start a new wheel."], { fixable: false });
async function fromLink() {
  if (!location.hash.startsWith("#wheel=")) return false; const m = location.hash.match(/^#wheel=([\w-]+)$/) ?? [];
  try { if (!m[1] || m[1].length > 20000) throw new Error("too long"); return await open(JSON.parse(await unpack(m[1])), { shared: true }); } catch { brokenLink(); return false; }
}
addEventListener("hashchange", fromLink);

const LABELS = { late: "Excuses", bored: "Bored", secret: "Code", chores: "Chores", spices: "Spices", zones: "Time", dinner: "Dinner", knots: "Knots" };
for (const [key, { recipe, plan }] of Object.entries(EXAMPLES)) {
  const b = document.createElement("button"); b.dataset.key = key; b.setAttribute("aria-label", recipe.name); b.title = recipe.name; b.innerHTML = mini(recipe); b.append(Object.assign(document.createElement("span"), { textContent: LABELS[key] }));
  b.onclick = () => { history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; open(recipe, { key, plan }); if (innerWidth <= 900) scrollTo({ top: 0, behavior: quiet.matches ? "auto" : "smooth" }); }; $("shelf").append(b);
}
const given = $("wheel-recipe"); // set when an AI agent saved this page with a wheel inside
if (!(await fromLink())) { const [key, e] = Object.entries(EXAMPLES)[0], broken = !$("trouble").hidden; if (!(given && (await open(given.textContent, { shared: true })))) await open(e.recipe, { key, plan: e.plan }); if (broken || location.hash.startsWith("#wheel=")) brokenLink(); }
requestAnimationFrame(tick);
window.spinsheet = { get turn() { return turn; }, get index() { return index(); }, get resting() { return resting; }, go: (i) => go(-i * step()), get made() { return made; }, INK };

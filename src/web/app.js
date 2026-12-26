import { parseRecipe, RecipeError } from "../core/recipe.js";
import { make } from "../core/report.js";
import { backDisc, frontDisc, INK } from "../core/paint.js";
import { sheets } from "../core/sheets.js";
import { glyph, setLine } from "../core/font.js";
import { chatPrompt, changePrompt, fixPrompt } from "../core/prompt.js";
import { tryWords, wordsOf, COLORS, ROOM, STARTERS } from "../core/ask.js";
import { planSpin, spinAt, speedAt } from "../core/spin.js";
import { paint, mini, big, party } from "./view.js";
import { wake, mute, isMuted, click, rest, paper, roll, hush, tada } from "./sound.js";
import { send, shelfOf, chatTrip } from "./trip.js";
import { EXAMPLES } from "./examples.js";

const $ = (id) => document.getElementById(id), wheel = $("wheel"), online = location.protocol.startsWith("http"), quiet = matchMedia("(prefers-reduced-motion: reduce)");
let current = null, made = null, key = null, problems = [], failed = null, link = "", isOpen = false, making = null;
const mine = shelfOf("spinsheet");

const say = (text) => { const { letters, wide } = setLine(text); return `<svg viewBox="-10 -112 ${wide + 20} 152" fill="none" stroke="currentColor" stroke-width="20" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${text}">${letters.map(({ ch, x }) => glyph(ch).lines.map((l) => `<path d="M${l.map(([a, b]) => `${(a + x).toFixed(1)} ${(-b).toFixed(1)}`).join("L")}"/>`).join("")).join("")}</svg>`; };
document.querySelectorAll(".logo").forEach((e) => { e.innerHTML = say("spinsheet"); });
function toast(message) { $("toast").textContent = message; $("toast").classList.add("on"); clearTimeout(toast.timer); toast.timer = setTimeout(() => $("toast").classList.remove("on"), 3200); }
const items = (list) => list.map((p) => Object.assign(document.createElement("li"), { textContent: p }));
const chatter = () => typeof failed === "string" && !/\{\s*["\u201c\u201d]/.test(failed); // ordinary chat text, not a recipe
function trouble(title, list, { fixable = true } = {}) { problems = list; $("fix").hidden = !fixable; $("fix").textContent = chatter() ? "Copy my request again" : "Copy a fix request for my AI"; $("trouble").hidden = !list.length; $("print").textContent = list.length && current ? `Print “${current.name}” instead` : "Print the two sheets"; $("trouble").querySelector("h3").textContent = title; $("trouble").querySelector("ul").replaceChildren(...items(list)); }

// The wheel. "turn" is how far the lower disc has been turned, in degrees. It comes to rest only where a choice is at the arrow.
let turn = 0, speed = 0, target = null, hold = null, count = 1, shown = -1, last = 0, resting = true, spinning = null;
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
const title = (r) => (/[?!.]$/.test(r.name) ? r.name : `${r.name}…`);
function wait(text) { shown = -1; $("readout").textContent = text; fit(); }
function fit() { const e = $("readout"); e.style.fontSize = ""; if (e.scrollWidth > e.clientWidth) e.style.fontSize = `${Math.max(13, (parseFloat(getComputedStyle(e).fontSize) * e.clientWidth) / e.scrollWidth - 0.2)}px`; }
function show() { $("lower").style.transform = `rotate(${turn}deg)`; }
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0), before = index(); last = now;
  if (current && spinning) {
    const t = (now - (spinning.start ??= now)) / 1000; turn = spinAt(spinning, t); speed = speedAt(spinning, t); if (t >= spinning.time) { spinning = null; speed = 0; resting = true; land(); }
  } else if (current && !hold && !resting) {
    if (target === null) { turn += speed * dt; speed *= Math.exp(-1.15 * dt); if (Math.abs(speed) < Math.max(70, step() * 2.2)) target = Math.round((turn + speed * 0.22) / step()) * step(); }
    else { speed += (-190 * (turn - target) - 21 * speed) * dt; turn += speed * dt; if (Math.abs(turn - target) < 0.04 && Math.abs(speed) < 1) { turn = target; target = null; speed = 0; resting = true; rest(); read(); } }
  }
  if (current) { if (index() !== before) click(Math.abs(speed)); show(); if (hold || resting || making) read(); }
  requestAnimationFrame(tick);
}
function go(to) { target = to; resting = false; if (quiet.matches) { turn = to; speed = 0; target = null; resting = true; click(0); read(); } }
const nudge = (n) => { wake(); stop(); go((Math.round((target ?? turn) / step()) - n) * step()); };
// A real spin gets a drum roll, and a big answer at the end.
function stop() { if (spinning) hush(); spinning = null; $("result").hidden = true; clearTimeout(land.timer); }
function spin(way = 1, v = 0) {
  wake(); stop(); setOpen(false); hold = null; target = null; resting = false; const s = planSpin(turn, count, { way, speed: v }); if (quiet.matches) { turn = s.to; speed = 0; resting = true; shown = -1; land(); return; }
  spinning = s; roll(s.time); wait("Drum roll…");
}
function land() {
  hush(); tada(); shown = -1; read(); const own = wordsOf(current), e = $("readout"); if (!quiet.matches) e.animate([{ transform: "scale(.7)" }, { transform: "scale(1.08)", offset: 0.6 }, { transform: "none" }], { duration: 420, easing: "ease-out" });
  if (!own || making) return; const row = current.rows[index()], card = $("result"); card.innerHTML = big(row.choice); card.prepend(Object.assign(document.createElement("p"), { textContent: own.question })); card.append(Object.assign(document.createElement("p"), { textContent: `${current.windows[0]} ${row.answers[0].text}.` }));
  card.style.background = current.colors.rim; card.hidden = false; land.timer = setTimeout(() => { card.hidden = true; }, 6000); if (!quiet.matches) party($("bits"), current.colors);
}
$("result").onclick = () => { $("result").hidden = true; };
// Something of your own rolls in from the side, and then it spins by itself.
function reveal() {
  stop(); const now = job; if (innerWidth <= 900) scrollTo({ top: 0 }); if (quiet.matches) { spin(); return; } turn = 0; speed = 0; target = null; resting = true; show(); wait(title(current)); shown = index();
  $("table").animate([{ transform: "translateX(-110vw) rotate(-400deg)" }, { transform: "translateX(2%) rotate(5deg)", offset: 0.8 }, { transform: "none" }], { duration: 1000, easing: "cubic-bezier(.3, .7, .4, 1)" }).onfinish = () => { if (now === job && !hold && !making && !spinning) spin(); };
}
$("spin").onclick = () => spin();
const angle = (e) => { const b = $("under").getBoundingClientRect(); return (Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180) / Math.PI; };
wheel.addEventListener("pointerdown", (e) => { if (e.button) return; wake(); stop(); hold = { from: [e.clientX, e.clientY], a: angle(e), t: performance.now(), v: 0 }; speed = 0; target = null; resting = false; wheel.classList.add("held"); wheel.setPointerCapture(e.pointerId); });
wheel.addEventListener("pointermove", (e) => { if (!hold) return; const a = angle(e), t = performance.now(); let d = a - hold.a; d -= Math.round(d / 360) * 360; const before = index(); turn += d; const dt = Math.max(1, t - hold.t) / 1000; hold.v = hold.v * 0.6 + (d / dt) * 0.4; hold.a = a; hold.t = t; if (index() !== before) click(Math.abs(hold.v)); });
let tapped = false;
for (const type of ["pointerup", "pointercancel"]) wheel.addEventListener(type, (e) => {
  if (!hold) return; tapped = Math.hypot(e.clientX - hold.from[0], e.clientY - hold.from[1]) < 6; speed = performance.now() - hold.t > 80 ? 0 : Math.max(-1600, Math.min(1600, hold.v)); hold = null; wheel.classList.remove("held"); if (quiet.matches) go(Math.round(turn / step()) * step()); else if (Math.abs(speed) > 420 && !making) spin(Math.sign(speed), Math.abs(speed));
});
wheel.addEventListener("click", (e) => { if (making && tapped) pick(index(turn - angle(e) - 90)); });
wheel.addEventListener("keydown", (e) => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 3, PageDown: -3 }[e.key]; if (k) nudge(k); else if (e.key === "Home") { wake(); go(Math.round(turn / 360) * 360); } else if (e.key === "End") { wake(); go(Math.round(turn / 360) * 360 + step()); } else if (e.key === " " || e.key === "Enter") spin(); else return; e.preventDefault(); });

function setOpen(v) { isOpen = v; document.body.classList.toggle("open", v); $("open").textContent = v ? "Close it" : "Look inside"; $("open").setAttribute("aria-pressed", String(v)); }
$("open").onclick = () => { wake(); $("result").hidden = true; paper(!isOpen); setOpen(!isOpen); };

let painted = "";
function repaint(force = false) {
  if (!made) return; const size = $("table").clientWidth, key = `${size} ${devicePixelRatio}`; if (!force && key === painted) return; painted = key; const l = made.layout;
  paint($("lower"), backDisc(l, current), size); paint($("cover"), frontDisc(l, current, { screen: true }), size, { holes: l.windows, shadow: true }); paint($("inside"), "", size, { holes: l.windows, plain: "#f3ead9", shadow: true });
  $("ghosts").innerHTML = l.windows.map((w) => `<rect x="${w.x - w.w / 2}" y="${w.y - w.h / 2}" width="${w.w}" height="${w.h}" rx="1.5"/>`).join("");
}
new ResizeObserver(() => { repaint(); fit(); }).observe($("table")); addEventListener("resize", fit);

const pause = () => new Promise((r) => setTimeout(r, 30));
let job = 0;
// Puts a finished wheel on the table.
function put(recipe, result) { current = recipe; made = result; count = made.positions; shown = -1; repaint(true); wheel.setAttribute("aria-label", `Paper wheel: ${recipe.name}. ${recipe.line}`); wheel.setAttribute("aria-valuemax", String(count)); }
function mark() { for (const b of $("shelf").querySelectorAll("button")) b.setAttribute("aria-current", String(b.dataset.key === key)); }
function settle() {
  document.title = `${current.name}, a spinsheet wheel`;
  $("facts").textContent = `Checked at all ${count} positions: everything lines up, even if you cut or pin it slightly off. We didn't check if the answers are true.`;
  $("notes").replaceChildren(...items(made.warnings)); makeLink();
}
async function open(input, { as = null, shared = false, plan = null } = {}) {
  const now = ++job; let recipe, result; if (making) cancel();
  try { recipe = parseRecipe(input); } catch (e) {
    if (!(e instanceof RecipeError)) console.error(e); failed = shared ? null : input;
    trouble(chatter() ? "That isn't a wheel yet" : "This recipe needs a fix first", e instanceof RecipeError ? e.problems : ["spinsheet couldn't read this. Ask your AI for a simpler wheel."], { fixable: !shared }); return false;
  }
  stop(); wait(plan ? title(recipe) : "Trying out where the windows fit…"); if (!plan) { await pause(); await pause(); if (now !== job) return false; }
  result = make(recipe, plan);
  if (!result.works) { if (current) { shown = -1; read(); } failed = shared ? null : recipe; trouble("This wheel can't be made yet", result.problems, { fixable: !shared }); return false; }
  failed = null; link = ""; put(recipe, result); trouble("", []); key = as; mark(); wait(title(recipe)); hold = null; setOpen(false);
  turn = 0; speed = 0; target = null; resting = true; if (quiet.matches) read(); else { turn = -230; speed = 330; resting = false; }
  settle(); return true;
}

const mode = () => document.querySelector("[name=mode]:checked").value, hints = { new: "Who feeds Biscuit, for a family of four who all say “not me”", change: "Make the reasons sillier and the cover green" };
document.querySelectorAll("[name=mode]").forEach((r) => (r.onchange = () => { $("wish").placeholder = hints[mode()]; })); $("wish").placeholder = hints.new;
const request = () => (mode() === "change" && current ? changePrompt($("wish").value, current) : chatPrompt($("wish").value));
const travel = chatTrip({ shelf: mine, say: toast, request, answer: async (t) => { if (making) cancel(); $("answer").value = t; await readAnswer(); if (problems.length) $("trouble").scrollIntoView({ block: "center" }); } });
$("fix").onclick = () => travel.leave(chatter() ? request() : fixPrompt(problems, failed ?? current));
let typing;
async function readAnswer() {
  if (!$("answer").value.trim()) { failed = null; trouble("", []); return; } if (travel.own($("answer").value)) return;
  if (await open($("answer").value)) { history.replaceState(null, "", location.pathname + location.search); travel.home(!problems.length); $("answer").value = ""; keepIt(); reveal(); }
  else if (problems.length) $("trouble").scrollIntoView({ block: "nearest" });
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
$("share").onclick = () => { if (current) send({ title: `${current.name}, a paper wheel`, url: link, text: JSON.stringify(current, null, 2), say: toast, copied: link ? "Link copied. The whole wheel is in it." : "Copied. Your friend can paste it into step 2." }); };
const brokenLink = () => trouble("This link is broken", ["Part of the link is missing. Ask for it again, or start a new wheel."], { fixable: false });
async function fromLink() {
  if (!location.hash.startsWith("#wheel=")) return false; const m = location.hash.match(/^#wheel=([\w-]+)$/) ?? [];
  try { if (!m[1] || m[1].length > 20000) throw new Error("too long"); const ok = await open(JSON.parse(await unpack(m[1])), { shared: true }); if (ok && wordsOf(current)) reveal(); return ok; } catch { brokenLink(); return false; }
}
addEventListener("hashchange", fromLink);

const LABELS = { late: "Excuses", bored: "Bored", secret: "Code", chores: "Chores", spices: "Spices", zones: "Time", dinner: "Dinner", knots: "Knots" };
// What you made comes first, then the examples.
function chip(k, recipe, label, plan = null) {
  const b = document.createElement("button"); b.dataset.key = k; b.setAttribute("aria-label", recipe.name); b.title = recipe.name; b.innerHTML = mini(recipe); b.append(Object.assign(document.createElement("span"), { textContent: label }));
  b.onclick = () => { wake(); history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; open(recipe, { as: k, plan }); if (innerWidth <= 900) scrollTo({ top: 0, behavior: quiet.matches ? "auto" : "smooth" }); }; return b;
}
const examples = Object.entries(EXAMPLES).map(([k, { recipe, plan }]) => chip(k, recipe, LABELS[k], plan));
function chips() {
  const own = mine.list().flatMap((r, i) => { try { const p = parseRecipe(r); return [chip(`mine${i}`, p, p.name)]; } catch { return []; } }), h = $("shelf").querySelector("h2"); h.textContent = own.length ? "Yours" : "Try one"; $("forget").hidden = !own.length && !mine.wish;
  $("shelf").replaceChildren(h, ...own, ...examples); mark();
}
function keepIt() { mine.keep(current); key = "mine0"; chips(); $("shelf").scrollLeft = $("shelf").scrollTop = 0; }
$("wish").addEventListener("change", () => { $("forget").hidden = !mine.list().length && !mine.wish; });
$("forget").onclick = () => { mine.clear(); $("wish").value = ""; travel.home(); if (key?.startsWith("mine")) key = null; chips(); $("answer").value = ""; failed = null; trouble("", []); if (!(key in EXAMPLES)) document.querySelector("#shelf [data-key]").click(); /* yours leaves the screen too */ toast("Forgotten. Nothing of yours is kept here now."); };

// ---- A wheel of your own words, typed right here. The wheel changes while you type. ----
const form = $("make"), fields = () => [...$("words").querySelectorAll("input")]; let color = "red", art = null, soon, touched = false;
for (const [name, c] of Object.entries(COLORS)) { const l = document.createElement("label"), i = Object.assign(document.createElement("input"), { type: "radio", name: "color", value: name }); i.setAttribute("aria-label", name); i.onchange = () => { color = name; touched = true; preview(); }; l.style.setProperty("--cover", c.cover); l.style.setProperty("--rim", c.rim); l.append(i, document.createElement("i")); $("colors").append(l); }
for (const s of STARTERS) $("starters").append(Object.assign(document.createElement("button"), { type: "button", textContent: s.label, onclick: () => { wake(); touched = true; fill(s); preview(); } }));
function field(value = "") {
  const i = Object.assign(document.createElement("input"), { value, maxLength: ROOM.answer, placeholder: "Another answer", autocomplete: "off", enterKeyHint: "next" }); i.setAttribute("aria-label", `Answer ${fields().length + 1}`);
  i.onfocus = () => { i.select(); turnTo(i); }; i.oninput = () => { touched = true; later(i); }; $("words").insertBefore(i, $("more")); $("more").hidden = fields().length >= ROOM.answers[1]; return i;
}
$("more").onclick = () => field().focus(); $("question").onfocus = () => $("question").select(); $("question").oninput = () => { touched = true; art = null; later(); };
function fill(w) { $("question").value = w.question; color = w.color; art = w.art; for (const i of fields()) i.remove(); for (const a of w.answers) field(a); for (const i of $("colors").querySelectorAll("input")) i.checked = i.value === color; }
// Which place on the wheel a field has. Empty fields have none.
const filled = () => fields().filter((i) => i.value.trim()), turnTo = (i) => { const row = filled().indexOf(i); if (row >= 0 && row < count) go(Math.round((turn + row * step()) / 360) * 360 - row * step()); };
function pick(row) { filled()[row]?.focus(); }
function later(i) { clearTimeout(soon); soon = setTimeout(() => preview(i), 180); }
function preview(i = null) {
  clearTimeout(soon); const r = tryWords({ question: $("question").value, answers: fields().map((f) => f.value), color, art }, wordsOf(current) ? made.layout.plan : null); $("status").textContent = r.problem || "Tap a word on the wheel to change it."; $("status").classList.toggle("no", !!r.problem);
  if (r.problem) return false; const row = index(); put(r.recipe, r.made); if (i) turnTo(i); else go(-Math.min(row, count - 1) * step()); return true;
}
function startMaking() {
  wake(); stop(); job++; hold = null; setOpen(false); making = { recipe: current, made, key }; touched = false; form.hidden = false; document.body.classList.add("making"); $("inner").inert = true; const own = wordsOf(current); fill(own ?? STARTERS[0]); preview(); $("inner").scrollTop = 0; if (innerWidth <= 900) scrollTo({ top: 0 });
  if (matchMedia("(pointer: coarse)").matches) form.focus({ preventScroll: true }); else $("question").focus({ preventScroll: true });
}
function leaveMaking() { clearTimeout(soon); making = null; form.hidden = true; document.body.classList.remove("making"); $("inner").inert = false; repaint(); }
function cancel() { const was = making; leaveMaking(); key = was.key; if (was.made) { put(was.recipe, was.made); turn = 0; speed = 0; target = null; resting = true; read(); } mark(); $("mine").focus({ preventScroll: true }); }
form.onsubmit = (e) => { e.preventDefault(); wake(); if (!preview()) { $("status").scrollIntoView({ block: "nearest" }); (fields().find((i) => !i.value.trim()) ?? $("question")).focus(); return; } leaveMaking(); finish(); $("spin").focus({ preventScroll: true }); reveal(); };
function finish() { job++; failed = null; link = ""; trouble("", []); $("answer").value = ""; history.replaceState(null, "", location.pathname + location.search); settle(); keepIt(); }
form.addEventListener("keydown", (e) => { if (e.key === "Escape") { cancel(); return; } if (e.key !== "Enter" || e.target.tagName !== "INPUT" || e.target.type === "radio") return; const all = [$("question"), ...fields()], next = all[all.indexOf(e.target) + 1]; if (next) { e.preventDefault(); next.focus(); } });
$("mine").onclick = startMaking; $("cancel").onclick = cancel;
// Closing the page halfway loses nothing: a wheel you changed is kept.
addEventListener("pagehide", () => { if (making && touched && preview()) mine.keep(current); });
chips();
const given = $("wheel-recipe"); // set when an AI agent saved this page with a wheel inside
if (!(await fromLink())) {
  const [k, e] = Object.entries(EXAMPLES)[0], broken = !$("trouble").hidden, own = mine.list()[0]; let ok = given && (await open(given.textContent, { shared: true }));
  if (!ok && own) { ok = await open(own, { as: "mine0" }); trouble("", []); failed = null; } if (!ok) await open(e.recipe, { as: k, plan: e.plan }); if (broken || location.hash.startsWith("#wheel=")) brokenLink();
}
requestAnimationFrame(tick);
window.spinsheet = { get turn() { return turn; }, get index() { return index(); }, get resting() { return resting; }, go: (i) => go(-i * step()), get made() { return made; }, INK };

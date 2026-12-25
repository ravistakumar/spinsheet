// Shared by the command line and the MCP server: check a wheel and save it as a page and a preview picture.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { parseRecipe } from "./core/recipe.js";
import { make } from "./core/report.js";
import { backDisc, frontDisc } from "./core/paint.js";
import { picture } from "./core/raster.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const version = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).version;
export const fileName = (name) => name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "wheel";

export function wheelPage(recipe) {
  const page = fs.readFileSync(path.join(root, "spinsheet.html"), "utf8");
  const data = `<script type="application/json" id="wheel-recipe">${JSON.stringify(recipe).replace(/</g, "\\u003c")}</script>\n`;
  const at = page.lastIndexOf('<script type="module">');
  return page.slice(0, at) + data + page.slice(at);
}

// The finished wheel at its first choice, and the hidden disc next to it, as a PNG file. This is how an AI can look at its own wheel.
export function snapshot(recipe, layout) {
  const width = 1240, height = 620, im = picture(width, height), back = backDisc(layout, recipe);
  im.disc(back, 310, 310, 3.25); im.disc(frontDisc(layout, recipe, { screen: true }), 310, 310, 3.25, { holes: true }); im.disc(back, 930, 310, 3.25);
  const px = im.pixels(), rows = Buffer.alloc((width * 3 + 1) * height); for (let j = 0; j < height; j++) rows.set(px.subarray(j * width * 3, (j + 1) * width * 3), j * (width * 3 + 1) + 1);
  const chunk = (type, body) => { const b = Buffer.concat([Buffer.from(type), body]), out = Buffer.alloc(b.length + 8); out.writeUInt32BE(body.length); b.copy(out, 4); let crc = 0xffffffff; for (const v of b) { crc ^= v; for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1; } out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, b.length + 4); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(width); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", zlib.deflateSync(rows)), chunk("IEND", Buffer.alloc(0))]);
}

// Writes <name>.html, and <name>.png if a picture is wanted, once the wheel passes its check. Existing files are
// never replaced: the next wheel with the same name gets a number.
export function saveWheel(input, folder, { withPicture = false } = {}) {
  const recipe = parseRecipe(input), { layout, ...report } = make(recipe);
  if (!report.works) return { report, recipe, layout };
  fs.mkdirSync(folder, { recursive: true });
  let base = path.join(folder, fileName(recipe.name));
  for (let i = 2, first = base; fs.existsSync(`${base}.html`) || fs.existsSync(`${base}.png`); i++) base = `${first}-${i}`;
  fs.writeFileSync(`${base}.html`, wheelPage(recipe), { flag: "wx" });
  if (withPicture) fs.writeFileSync(`${base}.png`, snapshot(recipe, layout), { flag: "wx" });
  return { report: { ...report, html: `${base}.html`, ...(withPicture && { picture: `${base}.png` }) }, recipe, layout };
}

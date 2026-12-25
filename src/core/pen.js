// Turns a short drawing text into plain lines of points. Letters and symbols are both written this way.
// Units: 100 is the height of a capital letter, y goes up. M move, L line, C curve, O arc of an ellipse
// (middle x y, radius x y, from and to in degrees), D dot (a tiny ring, so that it is a little thicker than the pen), U lift the pen, Z close.
export function trace(text) {
  const out = [], n = text.match(/[A-Z]|-?\d*\.?\d+/g) ?? []; let i = 0, line = null;
  const num = () => Number(n[i++]), start = (p) => { line = [p]; out.push(line); }, to = (p) => { if (!line) start(p); else { const q = line.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.01) line.push(p); } };
  while (i < n.length) {
    const op = n[i++];
    if (op === "M") start([num(), num()]);
    else if (op === "L") to([num(), num()]);
    else if (op === "D") { const x = num(), y = num(), r = 2.6; out.push([[x + r, y], [x, y + r], [x - r, y], [x, y - r], [x + r, y]]); line = null; }
    else if (op === "U") line = null;
    else if (op === "Z") { to([...line[0]]); line.closed = true; line = null; }
    else if (op === "O") { const [x, y, rx, ry, a, b] = [num(), num(), num(), num(), num(), num()], k = Math.max(2, Math.ceil(Math.abs(b - a) / (Math.max(rx, ry) > 30 ? 12 : 18))); for (let j = 0; j <= k; j++) { const t = (a + ((b - a) * j) / k) * (Math.PI / 180); to([x + rx * Math.cos(t), y + ry * Math.sin(t)]); } }
    else if (op === "C") { const p = line.at(-1), [a, b, c, d, e, f] = [num(), num(), num(), num(), num(), num()]; for (let j = 1; j <= 9; j++) { const t = j / 9, s = 1 - t; to([s * s * s * p[0] + 3 * s * s * t * a + 3 * s * t * t * c + t * t * t * e, s * s * s * p[1] + 3 * s * s * t * b + 3 * s * t * t * d + t * t * t * f]); } }
    else throw new Error(`unknown pen step ${op} in ${text}`);
  }
  return out;
}

// One proper spin: fast at first, then slower and slower, and at the end exactly at one choice.
// The wheel picks its answer first, every choice with the same chance, and then takes the long way there.
const POWER = 3;
export function planSpin(turn, count, { random = Math.random, way = 1, speed = 0 } = {}) {
  const step = 360 / count, row = Math.min(count - 1, Math.floor(random() * count)), rounds = 4, start = turn + way * rounds * 360;
  const gap = (((way * (-row * step - start)) % 360) + 360) % 360, to = Math.round((start + way * gap) / step) * step, far = Math.abs(to - turn);
  return { from: turn, to, row, time: speed ? Math.max(3.6, Math.min(5.4, (POWER * far) / speed)) : 4.8 };
}
export const spinAt = (s, t) => { const u = Math.min(1, Math.max(0, t / s.time)); return u === 1 ? s.to : s.from + (s.to - s.from) * (1 - (1 - u) ** POWER); };
export const speedAt = (s, t) => (Math.abs(s.to - s.from) * POWER * (1 - Math.min(1, t / s.time)) ** (POWER - 1)) / s.time;

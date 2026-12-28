import { MOVES } from './moves.js';
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
/** Where in the movement we are after t seconds: lifting is quick, lowering slow. */
export function moment(key, t) {
  const m = MOVES[key]; if (m.loop) { const n = Math.floor(t / 1.5); return [(t / 1.5) % 1, n]; }
  const [go, hold, back, rest] = m.slow ? [2, 0.2, 2, 0.2] : m.low ? [1.9, 0.25, 1.2, 0.45] : [1.2, 0.35, 1.9, 0.4], all = go + hold + back + rest, n = Math.floor(t / all), s = t % all;
  return [s < go ? ease(s / go) : s < go + hold ? 1 : s < go + hold + back ? 1 - ease((s - go - hold) / back) : 0, n];
}

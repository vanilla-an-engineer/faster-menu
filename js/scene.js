// One moment of an exercise as a 3D surface, and how it is looked at. No screen needed, so it can be tested.
import { solve } from './body.js';
import { HOT, Mesh, S } from './mesh.js';
import { MOVES } from './moves.js';

export const mesh = new Mesh();
const D = Math.PI / 180;
export function view([az, el]) { // rows: right, up, towards the viewer
  const z = [Math.sin(az * D) * Math.cos(el * D), Math.sin(el * D), Math.cos(az * D) * Math.cos(el * D)], x = [Math.cos(az * D), 0, -Math.sin(az * D)];
  return [x, [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], z];
}

/** Fills the mesh with one moment. */
export function build(key, group, k, n = 0, colours = {}) {
  const m = MOVES[key], j = solve(m.pose(k, n)), hot = {};
  for (const x of m.help || []) hot[x] = 0.42; for (const x of m.sub || HOT[group] || []) hot[x] = 1;
  mesh.reset(colours); mesh.body(j, hot); m.eq(mesh, j, k); return j;
}
/** Picture area [left, bottom, right, top] that holds the whole movement, and the middle of its shadow. Kept in fits.js: `node fits.mjs` writes it. */
export function bounds(key) {
  const c = view(MOVES[key].cam), grey = new Proxy({}, { get: () => [1, 1, 1] }); let b = [1e9, 1e9, -1e9, -1e9], lo = [1e9, 1e9], hi = [-1e9, -1e9];
  for (const n of [0, 1]) for (const k of [0, 0.25, 0.5, 0.75, 1]) { build(key, '', k, n, grey); for (const [s, e] of mesh.box) for (let i = s; i < e; i++) {
    const [x, y, z] = [mesh.v[i * S], mesh.v[i * S + 1], mesh.v[i * S + 2]], v = c.map((r) => r[0] * x + r[1] * (y - 60) + r[2] * z), w = 1 - v[2] / 900;
    lo = [Math.min(lo[0], x), Math.min(lo[1], z)]; hi = [Math.max(hi[0], x), Math.max(hi[1], z)]; b = [Math.min(b[0], v[0] / w), Math.min(b[1], v[1] / w), Math.max(b[2], v[0] / w), Math.max(b[3], v[1] / w)];
  } }
  return [...b, (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2].map((v) => Math.round(v) + 0);
}
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
/** Where in the movement we are after t seconds: lifting is quick, lowering slow. */
export function moment(key, t) {
  const m = MOVES[key]; if (m.loop) { const n = Math.floor(t / 1.5); return [(t / 1.5) % 1, n]; }
  const [go, hold, back, rest] = m.slow ? [2, 0.2, 2, 0.2] : m.low ? [1.9, 0.25, 1.2, 0.45] : [1.2, 0.35, 1.9, 0.4], all = go + hold + back + rest, n = Math.floor(t / all), s = t % all;
  return [s < go ? ease(s / go) : s < go + hold ? 1 : s < go + hold + back ? 1 - ease((s - go - hold) / back) : 0, n];
}

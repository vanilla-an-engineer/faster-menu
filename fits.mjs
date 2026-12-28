// Writes js/fits.js, the picture area of every exercise. Run after changing js/moves.js: node fits.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { solve } from './js/body.js';
import { makeRig } from './js/rig.js';
import { Mesh, S } from './js/gear.js';
import { MOVES } from './js/moves.js';

const B = readFileSync(new URL('model/body.bin', import.meta.url)), n = B.readUInt32LE(0), J = JSON.parse(B.toString('utf8', 4, 4 + n)), o = 4 + n, rig = makeRig(J.bones), g = new Mesh();
export const bones = J.bones;
/** Places of the skin (every 11th point) for one moment. */
export function skin(m) { const out = []; for (let i = 0; i < J.nv; i += 11) { const a = o + i * 24, p = [0, 2, 4].map((k) => (B.readInt16LE(a + k) / 32767) * 200), q = [0, 0, 0]; for (let b = 0; b < 4; b++) { const w = B[a + 20 + b] / 255, c = B[a + 16 + b] * 12; if (w) for (let r = 0; r < 3; r++) q[r] += w * (m[c + r * 4] * p[0] + m[c + r * 4 + 1] * p[1] + m[c + r * 4 + 2] * p[2] + m[c + r * 4 + 3]); } out.push(q); } return out; }
export function gear(key, j, k) { g.reset(); MOVES[key].eq(g, j, k); return g; }
export { rig };
/** Picture area [left, bottom, right, top] that holds the whole movement. */
export function bounds(key) {
  const D = Math.PI / 180, [az, el] = MOVES[key].cam, z = [Math.sin(az * D) * Math.cos(el * D), Math.sin(el * D), Math.cos(az * D) * Math.cos(el * D)], x = [Math.cos(az * D), 0, -Math.sin(az * D)], y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], b = [1e9, 1e9, -1e9, -1e9], dot = (a, p) => a[0] * p[0] + a[1] * p[1] + a[2] * p[2];
  const see = (q) => { const p = [q[0], q[1] - 60, q[2]], w = 1 - dot(z, p) / 900, u = dot(x, p) / w, v = dot(y, p) / w; b[0] = Math.min(b[0], u); b[1] = Math.min(b[1], v); b[2] = Math.max(b[2], u); b[3] = Math.max(b[3], v); };
  for (const n of [0, 1]) for (const k of [0, 0.25, 0.5, 0.75, 1]) { const j = solve(MOVES[key].pose(k, n)); for (const p of skin(rig(j))) see(p); gear(key, j, k); for (const [s, e] of g.box) for (let i = s; i < e; i++) see([g.v[i * S], g.v[i * S + 1], g.v[i * S + 2]]); }
  return b.map((v) => Math.round(v) + 0);
}
if (process.argv[1]?.endsWith('fits.mjs')) writeFileSync(new URL('js/fits.js', import.meta.url), '// Made by fits.mjs, do not edit.\nexport const FITS = {\n' + Object.keys(MOVES).map((k) => `  '${k}': [${bounds(k).join(', ')}],\n`).join('') + '};\n');

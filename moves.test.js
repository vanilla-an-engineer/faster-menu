import test from 'node:test';
import assert from 'node:assert/strict';
import { solve, len, sub } from './js/body.js';
import { MOVES } from './js/moves.js';
import { FITS } from './js/fits.js';
import { bounds, build, mesh, moment } from './js/scene.js';
import { S } from './js/mesh.js';
import { EXERCISES } from './js/data-gym.js';

const each = (f) => { for (const key of Object.keys(MOVES)) for (const n of [0, 1]) for (let i = 0; i <= 50; i++) f(key, i / 50, n, solve(MOVES[key].pose(i / 50, n))); };
test('every exercise has a drawing', () => { for (const e of Object.values(EXERCISES)) assert.ok(MOVES[e.fig], e.id); });
test('hands and feet reach what they hold or stand on', () => each((key, k, n, j) => assert.ok(j.miss < 0.6, `${key} at ${k}: ${j.miss.toFixed(1)} cm away`)));
test('bones keep their length and joints bend only as far as real ones', () => each((key, k, n, j) => {
  for (const s of ['R', 'L']) {
    const a = j['arm' + s], l = j['leg' + s], at = `${key} ${s} at ${k}`;
    assert.ok(Math.abs(len(sub(a.m, a.a)) - 30) < 0.1 && Math.abs(len(sub(l.m, l.a)) - 43) < 0.1 && Math.abs(len(sub(l.e, l.m)) - 43) < 0.1, `${at}: bone length`);
    assert.ok(a.flex < 159, `${at}: elbow ${a.flex}`); assert.ok(l.flex < 150, `${at}: knee ${l.flex}`);
    assert.ok(l.e[1] > 5.5 && l.m[1] > 5 && a.hand[1] > 2.4 && a.m[1] > 2.4, `${at}: under the floor`);
  }
}));
test('nothing jumps: joints move smoothly from picture to picture', () => {
  for (const key of Object.keys(MOVES)) for (const n of [0, 1]) { let old; for (let i = 0; i <= 100; i++) {
    const j = solve(MOVES[key].pose(i / 100, n)), p = ['R', 'L'].flatMap((s) => [j['arm' + s].m, j['arm' + s].hand, j['leg' + s].m, j['leg' + s].e]).concat([j.head, j.hip]);
    if (old) p.forEach((v, x) => assert.ok(len(sub(v, old[x])) < 4.5, `${key} joint ${x} jumps ${len(sub(v, old[x])).toFixed(1)} cm at ${i / 100}`)); old = p;
  } }
});
test('surfaces are complete and the saved picture areas are current', () => {
  const grey = new Proxy({}, { get: () => [1, 1, 1] });
  for (const key of Object.keys(MOVES)) { build(key, 'legs', 0.4, 0, grey); assert.ok(mesh.n > 3000 && mesh.n < 39000, key); for (let i = 0; i < mesh.n * S; i++) if (!Number.isFinite(mesh.v[i])) assert.fail(`${key} broken point`); assert.deepEqual(FITS[key], bounds(key), `${key}: run node fits.mjs`); }
});
test('a repetition starts and ends in the same place', () => { for (const key of Object.keys(MOVES)) { assert.equal(moment(key, 0)[0], 0); for (let t = 0; t < 9; t += 0.05) { const [k, n] = moment(key, t); assert.ok(k >= 0 && k <= 1 && Number.isInteger(n)); } } });

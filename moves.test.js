import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { solve, len, sub, dot } from './js/body.js';
import { MOVES } from './js/moves.js';
import { FITS } from './js/fits.js';
import { S } from './js/gear.js';
import { moment } from './js/moment.js';
import { EXERCISES } from './js/data-gym.js';
import { bones, bounds, gear, rig, skin } from './fits.mjs';

const each = (f) => { for (const key of Object.keys(MOVES)) for (const n of [0, 1]) for (let i = 0; i <= 50; i++) f(key, i / 50, solve(MOVES[key].pose(i / 50, n))); };
test('every exercise has a figure', () => { for (const e of Object.values(EXERCISES)) assert.ok(MOVES[e.fig], e.id); });
test('hands and feet reach what they hold or stand on', () => each((key, k, j) => assert.ok(j.miss < 0.6, `${key} at ${k}: ${j.miss.toFixed(1)} cm away`)));
test('joints bend only as far as real ones', () => each((key, k, j) => {
  for (const s of ['R', 'L']) {
    const a = j['arm' + s], l = j['leg' + s], at = `${key} ${s} at ${k}`;
    assert.ok(a.flex < 157, `${at}: elbow ${a.flex}`); assert.ok(l.flex < 150, `${at}: knee ${l.flex}`);
    if (!a.open) assert.ok(Math.acos(Math.min(1, dot(a.W, a.D))) * 57.3 < 56, `${at}: wrist`);
    assert.ok(l.e[1] > 5.4 && l.m[1] > 5 && a.e[1] > 2.4 && a.m[1] > 2.4, `${at}: under the floor`);
  }
}));
test('nothing jumps: joints move smoothly from picture to picture', () => {
  for (const key of Object.keys(MOVES)) for (const n of [0, 1]) { let old; for (let i = 0; i <= 100; i++) {
    const j = solve(MOVES[key].pose(i / 100, n)), p = ['R', 'L'].flatMap((s) => [j['arm' + s].m, j['arm' + s].e, j['arm' + s].ax.map((v) => v * 8), j['leg' + s].m, j['leg' + s].e]).concat([j.head, j.hip]);
    if (old) p.forEach((v, x) => assert.ok(len(sub(v, old[x])) < 4.6, `${key} part ${x} jumps ${len(sub(v, old[x])).toFixed(1)} cm at ${i / 100}`)); old = p;
  } }
});
test('body and equipment are complete, and the saved picture areas are current', () => {
  for (const key of Object.keys(MOVES)) {
    const j = solve(MOVES[key].pose(0.4, 0)), m = rig(j), g = gear(key, j, 0.4); assert.equal(m.length, bones.length * 12); assert.ok(m.every(Number.isFinite), `${key}: broken joint`);
    assert.ok(g.n < 60000, key); for (let i = 0; i < g.n * S; i++) if (!Number.isFinite(g.v[i])) assert.fail(`${key}: broken point`);
    assert.ok(Math.min(...skin(m).map((p) => p[1])) > -3, `${key}: body in the floor`); assert.deepEqual(FITS[key], bounds(key), `${key}: run node fits.mjs`);
  }
});
test('the 3D files are small and in the offline copy', () => {
  const sw = readFileSync('sw.js', 'utf8'); let sum = 0; for (const f of ['body.bin', 'shape.png', 'muscle.png']) { sum += statSync('model/' + f).size; assert.ok(sw.includes(`'model/${f}'`), f); } assert.ok(sum < 3e6, `${sum} bytes`);
});
test('a repetition starts and ends in the same place', () => { for (const key of Object.keys(MOVES)) { assert.equal(moment(key, 0)[0], 0); for (let t = 0; t < 9; t += 0.05) { const [k, n] = moment(key, t); assert.ok(k >= 0 && k <= 1 && Number.isInteger(n)); } } });

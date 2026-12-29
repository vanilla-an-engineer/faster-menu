import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from './js/training.js';
import { PROGRAMS, EXERCISES } from './js/data-gym.js';
import { repsFor } from './js/logic.js';

const item = (n, target = '9–11', ss = false, ex = 'x') => ({ ex, ss, target, sets: Array.from({ length: n }, () => ({ kg: 20, reps: 10, done: false })) });
const plan = (counts, extra = {}) => ({ items: counts.map((n) => item(n)), rest: [60, 90], later: [], ...extra });
const doOne = (a, i) => { a.items[i].sets.find((s) => !s.done).done = true; return T.nextItem(a, i); };

test('normal workout: finish an exercise, then go to the next', () => {
  const a = plan([2, 2]); assert.equal(doOne(a, 0), 0); assert.equal(doOne(a, 0), 1); assert.equal(doOne(a, 1), 1); assert.equal(doOne(a, 1), -1);
});
test('circuit: one set each, then the next round; two in a row catches up', () => {
  const a = plan([2, 2, 2], { circuit: true }), order = [0]; for (let i = 0; i < 6; i++) order.push(doOne(a, order.at(-1)));
  assert.deepEqual(order, [0, 1, 2, 0, 1, 2, -1]);
  const b = plan([2, 2, 2], { circuit: true }); doOne(b, 0); assert.equal(doOne(b, 0), 1); assert.equal(doOne(b, 1), 2); assert.equal(doOne(b, 2), 1);
});
test('superset alternates without rest', () => {
  const a = { items: [item(2, '9–11', true), item(2)], rest: [60, 90], later: [] };
  let n = doOne(a, 0); assert.equal(n, 1); assert.equal(T.restAfter(a, 0, 1), 0); n = doOne(a, 1); assert.equal(n, 0); assert.equal(T.restAfter(a, 1, 0), 60);
});
test('machine taken: comes back at the end, and is never lost', () => {
  const a = plan([1, 1, 1]); assert.equal(T.nextItem(a, 0, true), 1); a.later = [0]; assert.equal(doOne(a, 1), 2); assert.equal(doOne(a, 2), 0);
  assert.equal(T.nextItem(plan([1]), 0, true), 0);
});
test('every program can be finished in any order', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const p of PROGRAMS) for (const w of p.workouts) for (let run = 0; run < 5; run++) {
    const a = { circuit: p.circuit, rest: p.rest, later: [], items: w.items.map((i) => item(i.sets, repsFor(i, 1), i.ss, i.ex)) }; let cur = 0, n = 0;
    while (cur >= 0) { assert.ok(n++ < 200, `${p.id} ends`); assert.ok(T.isOpen(a.items[cur])); const from = cur, x = rnd(); if (x < 0.2) { cur = T.nextItem(a, cur, true); if (cur !== from && !a.later.includes(from)) a.later.push(from); continue; } if (x < 0.35) { const o = a.items.findIndex(T.isOpen); cur = o; } const at = cur; a.later = a.later.filter((i) => i !== at); cur = doOne(a, at); assert.ok(T.restAfter(a, at, cur) >= 0); }
    assert.ok(a.items.every((i) => !T.isOpen(i)));
  }
});
test('heavy sets rest longer', () => { const a = { items: [item(3, '3–5')], rest: [90, 120] }; assert.equal(T.restAfter(a, 0, 0), 180); });
test('plates and warm-up sets', () => {
  assert.deepEqual(T.plates(62.5, 20), { list: [20, 1.25], off: 0 }); assert.equal(T.plates(61, 20).off, 1); assert.deepEqual(T.plates(20, 20).list, []);
  assert.deepEqual(T.warmups(60, 20, 2.5), [{ kg: 20, reps: 10 }, { kg: 30, reps: 8 }, { kg: 40, reps: 5 }, { kg: 50, reps: 2 }]);
  for (const kg of [5, 12, 25, 47.5, 100]) for (const w of T.warmups(kg, 0, 2)) assert.ok(w.kg < kg && w.kg > 0);
});
test('weight suggestions', () => {
  const h = (target, ...s) => [{ target, sets: s.map(([kg, reps, rir]) => ({ kg, reps, done: true, rir })) }];
  assert.equal(T.suggest([], '9–11', false, 2, 2).why, 'new');
  const up = T.suggest(h('9–11', [20, 11], [20, 11]), '9–11', false, 2, 2); assert.equal(up.why, 'up'); assert.ok(up.kgs[0] > 20 && up.kgs[0] % 2 === 0);
  assert.deepEqual(T.suggest(h('9–11', [20, 10], [18, 9]), '9–11', false, 2, 2).kgs, [20, 18]);
  const d = T.suggest(h('9–11', [20, 6], [20, 5]), '9–11', false, 2, 2); assert.equal(d.why, 'down'); assert.ok(d.kgs[0] < 20 && d.kgs[0] > 0);
  const e = T.suggest(h('9–11', [60, 10]), '3–5', false, 2.5, 3); assert.equal(e.why, 'est'); assert.ok(e.kgs[0] > 60 && e.kgs[0] < 80);
  assert.ok(T.suggest(h('9–11', [2, 3]), '9–11', false, 2, 1).kgs[0] > 0);
});
test('pauses do not count as training', () => {
  const a = { t0: 1000, breaks: [[5000, 8000]] };
  assert.deepEqual([4000, 6000, 10000].map((t) => T.trained(a, t)), [3000, 4000, 6000]); assert.equal(T.trained({ ...a, paused: 9000 }, 99000), 5000);
});
test('records need something to beat', () => {
  const old = T.best([{ sets: [{ kg: 50, reps: 10, done: true }] }]); assert.equal(T.record(null, { kg: 90, reps: 5 }), ''); assert.equal(T.record(old, { kg: 52, reps: 5 }), 'Heaviest'); assert.equal(T.record(old, { kg: 50, reps: 11 }), 'Strongest'); assert.equal(T.record(old, { kg: 50, reps: 10 }), '');
  assert.equal(T.record(T.best([{ sets: [{ kg: null, reps: 45, done: true }] }]), { kg: null, reps: 50 }), 'Longest');
});
test('volume, muscle sets, and a step for every exercise', () => {
  const it = [{ ex: 'curl-db', sets: [{ kg: 10, reps: 10, done: true }, { kg: 10, reps: 10, done: false }] }];
  assert.equal(T.volume(it, () => true), 200); assert.equal(T.volume(it, () => false), 100);
  assert.deepEqual(T.muscleSets([{ date: '2027-01-05', items: it }, { date: '2026-01-05', items: it }], '2027-01-01', '2027-01-07', () => 'biceps'), [['biceps', 1]]);
  for (const e of Object.values(EXERCISES)) assert.ok(T.stepFor(e.equip) > 0);
});

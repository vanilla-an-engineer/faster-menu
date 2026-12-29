// Rules of the Today page: what can be ticked on which day.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './js/logic.js';
import { MENU, THAW, THAW_FOR } from './js/data-food.js';
import { PROGRAMS } from './js/data-gym.js';
import * as S from './js/stock.js';

test('a day ends at 4 in the morning', () => {
  const at = (...x) => L.dayOf(new Date(...x).getTime());
  assert.equal(at(2027, 0, 5, 0, 30), '2027-01-04');
  assert.equal(at(2027, 0, 5, 3, 59), '2027-01-04');
  assert.equal(at(2027, 0, 5, 4, 0), '2027-01-05');
  assert.equal(at(2027, 0, 5, 23, 59), '2027-01-05');
  assert.equal(at(2027, 0, 1, 1, 0), '2026-12-31');
});

test('a workout is asked for once: early ones count, a missed one stays for one day', () => {
  const p = { days: 'W-W-W--' }, open = (done, now) => [0, 1, 2, 3, 4, 5, 6].map((i) => L.gymOpen(p, done, now, L.addDays('2027-01-04', i))).join(',');
  assert.equal(open([], '2027-01-04'), 'open,,open,,open,,', 'the plain week');
  assert.equal(open(['2027-01-04'], '2027-01-04'), ',,open,,open,,', 'done today');
  assert.equal(open(['2027-01-04', '2027-01-05'], '2027-01-05'), ',,,,open,,', 'Tuesday covers Wednesday');
  assert.equal(open([], '2027-01-05'), ',late,open,,open,,', 'missed on Monday');
  assert.equal(open([], '2027-01-07'), ',,,late,open,,', 'only yesterday is carried over');
  assert.equal(open(['2027-01-04', '2027-01-05'], '2027-01-07'), ',,,,open,,', 'done early is not missed');
  assert.equal(L.gymOpen(p, ['2027-01-04', '2027-01-05', '2027-01-06'], '2027-01-06', '2027-01-11'), 'open', 'a new week starts fresh');
  for (const x of PROGRAMS) for (let i = 0; i < 7; i++) assert.equal(!!L.gymOpen(x, [], '2027-01-04', L.addDays('2027-01-04', i)), L.isGymDay(x, L.addDays('2027-01-04', i)), `${x.id} day ${i}`);
});

test('what to thaw belongs to a meal of the next day', () => {
  for (const [d, l] of Object.entries(THAW)) {
    assert.equal(THAW_FOR[d].length, l.length);
    for (const [slot, k] of THAW_FOR[d]) assert.ok(S.usesOf(MENU[(+d + 1) % 7][slot].ing)[k] > 0, `${d}: ${k}`);
  }
});

test('nothing can be eaten ahead, and old ticks ahead are taken back', async () => {
  const el = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'createTreeWalker' ? () => ({ nextNode: () => null }) : el), apply: () => el, set: () => true });
  const every = globalThis.setInterval; // the clocks of the page must not keep the test running
  Object.assign(globalThis, { setInterval: (...x) => every(...x).unref(), document: el, window: globalThis, location: { hostname: '127.0.0.1', search: '?date=2027-01-05', hash: '' }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) });
  const { state } = await import('./js/store.js'), M = await import('./js/meals.js');
  state.start = '2027-01-04';
  M.setEaten('2027-01-05', 0, true); M.setEaten('2027-01-04', 0, true); M.setEaten('2027-01-06', 0, true);
  M.addExtra('2027-01-06', { id: 'x', name: 'Banana', ing: ['1 banana'] });
  assert.deepEqual(Object.keys(state.meals).filter((d) => state.meals[d][0]).sort(), ['2027-01-04', '2027-01-05']);
  assert.ok(!state.extra['2027-01-06']);
  // as version 23 could leave it
  state.v = 1; state.meals['2027-01-07'] = { 0: { kcal: 1, protein: 1 } }; state.thaw['2027-01-08'] = { 0: true };
  S.book(state.home, S.mealSrc('2027-01-07', 0), 'Skyr', { skyr: -250 }, '2027-01-07');
  M.tidyFuture();
  assert.equal(state.v, 2);
  assert.ok(!state.meals['2027-01-07'] && !state.thaw['2027-01-08'] && !state.home.log[S.mealSrc('2027-01-07', 0)]);
  assert.ok(state.meals['2027-01-05'][0] && state.meals['2027-01-04'][0]);
});

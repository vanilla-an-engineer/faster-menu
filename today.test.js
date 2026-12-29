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

test('shopping, cooking and training can stand on another day once', async () => {
  const { state } = await import('./js/store.js'), M = await import('./js/shift.js'), { blocked } = await import('./js/adjust.js');
  state.moved = {}; state.start = '2027-01-04';
  M.setMove('shop:wed:2027-01-06', '2027-01-08'); M.setMove('gym:2027-01-06', '2027-01-07');
  assert.equal(M.tripReal('wed', '2027-01-06'), '2027-01-08'); assert.equal(M.tripReal('wed', '2027-01-13'), '2027-01-13', 'the next week is as usual');
  assert.equal(M.tripDay('wed', '2027-01-08'), '2027-01-06'); assert.equal(M.tripDay('wed', '2027-01-10'), '2027-01-06', 'open for two days more'); assert.equal(M.tripDay('wed', '2027-01-11'), '2027-01-13');
  assert.equal(M.nextTrip('2027-01-07'), 'wed'); assert.equal(M.nextTrip('2027-01-09'), 'sun');
  const p = { days: 'WXWXWXX', moved: M.movesOf('gym') };
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].filter((i) => L.isGymDay(p, L.addDays('2027-01-04', i))), [0, 3, 4]); assert.ok(L.isGymDay(p, '2027-01-13'));
  assert.equal(blocked('shop', 'sun', '2027-01-10', '2027-01-08', {}), 'The other shopping is on that day.'); assert.equal(blocked('shop', 'sun', '2027-01-10', '2027-01-11', {}), '');
  assert.equal(blocked('cook', 'wed', '2027-01-06', '2027-01-07', { bought: false }), 'You only shop after that.'); assert.equal(blocked('cook', 'wed', '2027-01-06', '2027-01-08', { bought: false }), '');
  M.setMove('shop:wed:2027-01-06', '2027-01-06'); assert.ok(!state.moved['shop:wed:2027-01-06']); state.moved = {};
  for (let i = 0; i < 60; i++) { const d = L.addDays('2027-01-04', i); assert.equal(M.nextTrip(d), L.defaultTrip(d, state.start), d); }
});

test('a day that went differently gets fitting meals, a planned day does not', async () => {
  const { state } = await import('./js/store.js'), M = await import('./js/meals.js'), A = await import('./js/adjust.js'), day = '2027-01-05';
  Object.assign(state, { meals: {}, extra: {}, swap: {}, fit: '', home: S.blankHome() }); for (const k of ['skyr', 'berries', 'protein', 'soymilk', 'banana', 'cottage', 'tomato']) { state.home.have[k] = k === 'protein' ? 20 : 3000; state.home.at[k] = day; }
  assert.equal(A.fitDay(day), null);
  for (const i of [0, 1, 2]) M.setEaten(day, i, true);
  assert.equal(A.fitDay(day), null, 'eaten as planned');
  M.addExtra(day, { id: 'p', name: 'Pizza', ing: [], kcal: 450, protein: 18 });
  const f = A.fitDay(day); assert.ok(f.over > 400 && f.after < 150); assert.ok(!f.list.some((x) => x.i === 4 && x.change.skip), 'dinner stays');
  A.useFit(day); assert.equal(A.fitDay(day), null, 'asked once'); assert.ok(M.valueOf(M.meal(1, 4, day)).protein > 25);
  M.delExtra(day, 'p'); state.swap = {}; state.fit = ''; M.setSwap(day, 2, { skip: 1 });
  const g = A.fitDay(day); assert.ok(g.over < -500 && g.after > g.over + 150, 'a skipped lunch is made up for');
  A.leaveFit(day); assert.equal(A.fitDay(day), null);
  const x = M.meal(1, 4, day, { less: 0 }), y = M.meal(1, 4, day, { less: 0.5 }), z = M.meal(1, 4, day, {}); // chicken thighs with potatoes
  assert.ok(M.valueOf(x).kcal < M.valueOf(y).kcal && M.valueOf(y).kcal < M.valueOf(z).kcal); assert.ok(!x.use.c_potato && y.use.c_potato === 0.5 && x.use.c_thigh === 1);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './js/logic.js';
import { PROGRAMS } from './js/data-gym.js';
import { readFileSync, readdirSync } from 'node:fs';
import { COOK, MENU, STOCK, THAW, TRIPS } from './js/data-food.js';
import { MEAL_PICS, NAMES, TASK_PICS, picFor, splitFoods } from './js/pics.js';
const prog = (id) => PROGRAMS.find((p) => p.id === id);

test('dates: weekday, Monday, plan week', () => {
  assert.equal(L.dow('2026-12-28'), 0);
  assert.equal(L.dow('2027-01-03'), 6);
  assert.equal(L.nextMonday('2026-12-29'), '2027-01-04');
  assert.equal(L.nextMonday('2027-01-04'), '2027-01-04');
  assert.equal(L.planWeek('2027-01-04', '2027-01-03'), 0);
  assert.equal(L.planWeek('2027-01-04', '2027-01-10'), 1);
  assert.equal(L.planWeek('2027-01-04', '2027-02-28'), 8);
  assert.equal(L.planWeek('2027-01-04', '2027-03-01'), 9);
  assert.equal(L.addDays('2027-03-27', 2), '2027-03-29'); // across the clock change
  assert.equal(L.daysBetween('2027-03-27', '2027-03-29'), 2);
});
test('a shopping list stays open around its own day, then starts fresh', () => {
  for (const d of ['2026-12-31', '2027-01-03', '2027-01-06']) assert.equal(L.tripDate('sun', d), '2027-01-03');
  assert.equal(L.tripDate('sun', '2027-01-07'), '2027-01-10');
  for (const d of ['2027-01-03', '2027-01-06', '2027-01-09']) assert.equal(L.tripDate('wed', d), '2027-01-06');
  assert.equal(L.tripDate('wed', '2027-01-10'), '2027-01-13');
  assert.deepEqual(['2027-01-04', '2027-01-06', '2027-01-07', '2027-01-10'].map((d) => L.defaultTrip(d)), ['wed', 'wed', 'sun', 'sun']);
});
test('before week 1, lists and cooking belong to the first week, not an earlier one', () => {
  const start = '2027-01-04';
  for (const d of ['2026-12-20', '2026-12-28', '2026-12-31', '2027-01-03', '2027-01-06']) {
    assert.equal(L.tripDate('sun', d, start), '2027-01-03');
    assert.equal(L.sessionDate(6, d, start), '2027-01-03');
  }
  for (const d of ['2026-12-28', '2026-12-30', '2027-01-03', '2027-01-09']) assert.equal(L.tripDate('wed', d, start), '2027-01-06');
  assert.equal(L.sessionDate(6, '2026-12-28', start, true), '2027-01-10'); // first Sunday dinner
  assert.equal(L.sessionDate(5, '2027-01-04', start, true), '2027-01-09');
  assert.equal(L.tripDate('sun', '2027-01-07', start), '2027-01-10');
  assert.deepEqual(['2026-12-28', '2026-12-30', '2027-01-03', '2027-01-04'].map((d) => L.defaultTrip(d, start)), ['sun', 'sun', 'sun', 'wed']);
});
test('programs rotate workouts and count weeks', () => {
  assert.equal(L.totalSessions(prog('b1')), 9);
  assert.equal(L.totalSessions(prog('b4')), 15);
  const s = L.programState(prog('b4'), 5); // week 2 starts from C
  assert.deepEqual([s.week, s.workout], [2, 2]);
  assert.equal(L.programState(prog('b1'), 9).finished, true);
  assert.equal(L.repsFor(prog('m2').workouts[0].items[0], 1), '9–11');
  assert.equal(L.repsFor(prog('m2').workouts[0].items[0], 2), '6–8');
  assert.equal(L.repsFor(prog('s1').workouts[0].items[0], 6), '3–5');
  assert.equal(L.repsFor(prog('b1').workouts[0].items[0], 3), '15–18');
});
test('weight goes up only after every set hit the top of the range', () => {
  const ok = [{ kg: 10, reps: 18, done: true }, { kg: 10, reps: 18, done: true }];
  assert.equal(L.progression(ok, '15–18', false), 2.5);
  assert.equal(L.progression(ok, '15–18', true), 5);
  assert.equal(L.progression([ok[0], { kg: 10, reps: 16, done: true }], '15–18', false), null);
  assert.equal(L.progression([ok[0], { kg: 10, reps: 18, done: false }], '15–18', false), null);
  assert.equal(L.progression(ok, '45–60s', false), null);
});
test('eat-more rule needs two fast weeks in a row', () => {
  const w = { '2027-01-05': 85, '2027-01-12': 84.2, '2027-01-19': 83.4 };
  assert.equal(L.losingTooFast(w, '2027-01-25'), true);
  assert.equal(L.losingTooFast(w, '2027-01-20'), false); // running week has 1 weigh-in
  assert.equal(L.losingTooFast({ ...w, '2027-01-19': 83.6 }, '2027-01-25'), false);
  assert.equal(L.losingTooFast({ '2027-01-05': 85, '2027-01-12': 84.2, '2027-01-26': 83 }, '2027-02-02'), false); // gap
  assert.equal(L.losingTooFast({ '2027-01-05': 84.8, '2027-01-12': 84.1, '2027-01-19': 83.2 }, '2027-01-25'), false); // exactly 0.7
});

test('every food and dish has a picture', () => {
  const words = [...Object.values(TRIPS).flatMap((t) => t.items.map((x) => x.name)), ...STOCK.map((x) => x.name), ...Object.values(THAW).flat(),
    ...splitFoods([...MENU.flat().flatMap((m) => m.ing), ...Object.values(COOK).flatMap((c) => c.tasks.flatMap((t) => t.need || []))])];
  assert.deepEqual(words.filter((w) => !picFor(w)), []);
  MENU.forEach((day, d) => day.forEach((m, i) => assert.ok(MEAL_PICS[d][i], m.name)));
  for (const [k, c] of Object.entries(COOK)) for (const t of c.tasks) assert.ok(t.pack || TASK_PICS[`${k}.${t.id}`], t.title);
});
test('words that look alike get the right picture', () => {
  const want = { Pepper: 'pepper', Peppers: 'peppers', Rice: 'rice', 'Rice cakes': 'ricecake', Chilli: 'chilli', '40% of the chilli': 'beefchilli', 'Curry powder': 'curry', 'Bigger curry box': 'currydish', 'Soy sauce': 'soysauce', 'Light coconut milk': 'coconut', 'Turkey mince': 'turkeymince', 'Protein pancakes': 'pancakes', 'Dog food': '' };
  for (const [w, k] of Object.entries(want)) assert.equal(picFor(w), k, w);
});
test('picture files, the list and the offline copy agree', () => {
  for (const s of ['s', 'l']) assert.deepEqual(readdirSync(`pics/${s}`).map((f) => f.replace('.webp', '')).sort(), NAMES);
  assert.deepEqual(/const NAMES = '([^']+)'/.exec(readFileSync('sw.js', 'utf8'))[1].split(' '), NAMES);
});

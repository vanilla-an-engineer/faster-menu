import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './js/logic.js';
import { PROGRAMS } from './js/data-gym.js';
import { readFileSync, readdirSync } from 'node:fs';
import { COOK, MENU, STOCK, THAW, TIMES, TRIPS } from './js/data-food.js';
import { MEAL_PICS, NAMES, TASK_PICS, picFor, splitFoods } from './js/pics.js';
import * as S from './js/stock.js';
import { BOX, GOAL, nutrition } from './js/nutrition.js';
import { SWAPS } from './js/data-swaps.js';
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

/* ---------- home stock ---------- */
const plain = (home, start = '2027-01-04') => ({ home, start, today: start, items: S.planItems, mealUse: (d, i) => S.WHOLE[`${d}-${i}`] || S.usesOf(MENU[d][i].ing), taskUse: (s, t) => S.usesOf(t.need) });
const buys = (ctx, trip, date) => { // the list for a trip as { food: amount }
  const { of } = S.shopping(ctx, trip, date), out = {}, list = Object.fromEntries(S.planItems(trip).map((x) => { const a = S.amount(x.qty); return [x.f, S.toUnits(x.f, a.lo, a.u)]; }));
  for (const [k, r] of Object.entries(of)) if (r.buy) out[k] = S.buyAmount(k, r.need, r.have, list[k] || 0);
  return out;
};
test('amounts are read and written the way people write them', () => {
  const units = (text) => { const k = S.keyOf(text), a = S.amount(text); return [k, S.toUnits(k, a.hi, a.u)]; };
  assert.deepEqual(units('1.5 kg potatoes'), ['potato', 1500]);
  assert.deepEqual(units('1 litre soy milk'), ['soymilk', 1000]);
  assert.deepEqual(units('2 tsp oil'), ['oil', 10]);
  assert.deepEqual(units('Half a cucumber'), ['cucumber', 0.5]);
  assert.deepEqual(units('1–2 raw carrots'), ['carrot', 2]);
  assert.deepEqual(units('Handful of berries'), ['berries', 80]);
  assert.deepEqual(units('200 g salmon'), ['n:salmon:g', 200]);
  assert.deepEqual([S.keyOf('2 avocados'), S.keyOf('Half an avocado'), S.keyOf('Water')], ['avocado', 'avocado', '']);
  assert.deepEqual([S.fmt('rice', 1250), S.fmt('egg', 2.5), S.fmt('rye', 1), S.shopFmt('rye', 24), S.shopFmt('berries', 300)], ['1.25 kg', '2½', '1 slice', '2 loaves', '1 bag']);
});
test('an empty house: the first list has everything the week needs', () => {
  const ctx = plain(S.blankHome()); ctx.today = '2026-12-28';
  const b = buys(ctx, 'sun', '2027-01-03');
  for (const x of S.planItems('sun')) assert.ok(b[x.f], x.name);
  for (const x of STOCK) assert.ok(b[S.keyOf(x.name)], x.name);
  assert.deepEqual([b.breast, b.egg, b.potato, b.carrot], [400, 10, 125, 6]);
  const w = buys(ctx, 'wed', '2027-01-06'); // Sunday's shop is still to come, so its food is not listed twice
  assert.deepEqual([w.rye, w.rice, w.wrap, w.breast], [undefined, undefined, undefined, 800]);
});
test('what is at home shortens the list, unless it has gone off', () => {
  const home = S.blankHome(), ctx = plain(home); ctx.today = '2027-01-03';
  S.count(home, 'egg', 4, '2027-01-03', 1); S.count(home, 'beans', 2, '2027-01-03', 2); S.count(home, 'carrot', 2, '2027-01-03', 3); S.count(home, 'breast', 400, '2026-12-29', 4);
  const b = buys(ctx, 'sun', '2027-01-03');
  assert.deepEqual([b.egg, b.beans, b.carrot, b.breast], [10, undefined, 4, 400]);
});
test('shopping a day late still lists the food for the cooking', () => {
  const home = S.blankHome(), ctx = plain(home); ctx.today = '2027-01-04'; // Monday, nothing bought or cooked on Sunday
  const b = buys(ctx, 'sun', '2027-01-03');
  assert.deepEqual([b.breast, b.beefmince, b.onion, b.rice], [400, 350, 3, 1000]);
  ctx.today = '2027-01-06'; // Wednesday: the chilli can no longer be eaten this week, the pasta can
  const late = buys(ctx, 'sun', '2027-01-03');
  assert.deepEqual([late.breast, late.beefmince], [400, undefined]);
});
test('booking twice, undoing and redoing never drift', () => {
  const home = S.blankHome(), d = '2027-01-03';
  S.book(home, 'shop:a', 'Bought', { egg: 10 }, d); S.book(home, 'shop:a', 'Bought', { egg: 10 }, d);
  S.book(home, 'meal:a', 'Omelette', { egg: -3 }, d);
  assert.equal(S.has(home, 'egg'), 7);
  S.unbook(home, 'shop:a'); assert.equal(S.has(home, 'egg'), 0);
  S.book(home, 'shop:a', 'Bought', { egg: 10 }, d); assert.equal(S.has(home, 'egg'), 7);
  S.unbook(home, 'meal:a'); assert.equal(S.has(home, 'egg'), 10);
  S.book(home, 'meal:b', 'Big omelette', { egg: -12 }, d); assert.equal(S.has(home, 'egg'), 0); // never below zero
  S.unbook(home, 'meal:b'); assert.equal(S.has(home, 'egg'), 10);
});
test('a box is traced back to the session that cooked it', () => {
  const from = (k, d) => { const m = S.makerOf(k, d); return [m.s, m.t, m.date]; };
  assert.deepEqual(from('c_breast', '2027-01-06'), ['sun', 'b', '2027-01-03']);
  assert.deepEqual(from('c_rice', '2027-01-07'), ['wed', 'f', '2027-01-06']);
  assert.deepEqual(from('c_rice', '2027-01-10'), ['sat', 'b', '2027-01-09']);
  assert.deepEqual(from('c_paprika', '2027-01-10'), ['wed', 'e', '2027-01-06']);
});
test('eight weeks of following the lists: nothing runs out and nothing old is eaten', () => {
  const start = '2027-01-04', home = S.blankHome(), ctx = plain(home, start), short = [];
  const use = (src, uses, date, made = {}) => {
    const c = { ...made };
    for (const [k, n] of Object.entries(uses)) { const any = S.food(k).unit === 'has'; if (S.usable(home, k, date) < (any ? 1 : n)) short.push(`${src} ${k}`); if (!any) c[k] = -n; }
    S.book(home, src, '', c, date);
  };
  const cook = (s, date) => COOK[s].tasks.forEach((t) => { if (!t.pack) use(S.cookSrc(s, date, t.id), ctx.taskUse(s, t), date, S.MAKES[`${s}.${t.id}`]); });
  const shop = (t, date) => { for (const [k, n] of Object.entries(buys(ctx, t, date))) S.book(home, `shop:${t}:${date}:${k}`, '', { [k]: n }, date); };
  for (let n = -1; n < 56; n++) {
    const date = L.addDays(start, n), d = L.dow(date), eat = (i) => use(S.mealSrc(date, i), ctx.mealUse(d, i), date); ctx.today = date;
    if (n >= 0) {
      if (d === 3) cook('thu', date); if (d === 5) cook('sat', date); if (d === 6) cook('sunfresh', date);
      for (let i = 0; i < (d === 2 ? 4 : 5); i++) eat(i);
      use(`creatine:${date}`, { creatine: 5 }, date);
    }
    if (d === 6) { shop('sun', date); assert.deepEqual(S.runningShort(ctx), []); cook('sun', date); }
    if (d === 2) { shop('wed', date); assert.deepEqual(S.runningShort(ctx), []); cook('wed', date); eat(4); }
  }
  assert.deepEqual(short, []);
});
test('calories and protein add up to about what the plan says', () => {
  for (const d of MENU) {
    const v = d.map((m) => nutrition(m.ing)), kcal = v.reduce((s, x) => s + x.kcal, 0), protein = v.reduce((s, x) => s + x.protein, 0);
    assert.ok(v.every((x) => x.sure)); assert.ok(Math.abs(kcal - GOAL.kcal) < 150, `${kcal} kcal`); assert.ok(protein >= GOAL.protein, `${protein} g`);
  }
  assert.equal(nutrition(['200 g salmon']).sure, false);
  assert.deepEqual(nutrition(['2 eggs', 'Salt']), { kcal: 150, protein: 13, carbs: 1, fat: 10, sure: true });
});
test('every step has a short text and details that fit the screen', () => {
  const all = [...MENU.flat().flatMap((m) => m.steps), ...Object.values(COOK).flatMap((c) => c.tasks.flatMap((t) => t.steps.map((s) => `${s.text} | ${s.more || ''}`)))];
  for (const s of all) { const [a, b, c] = s.split(' | '); assert.ok(a && b, s); assert.equal(c, undefined, s); assert.ok(a.length <= 65, a); assert.ok(b.length <= 210, `${b.length} ${b}`); }
  for (const m of MENU.flat()) assert.ok(!m.steps.some((s) => /undefined/.test(s)));
});
test('buying the wrong amount is noticed, with what it is short for', () => {
  const home = S.blankHome(), ctx = plain(home), d = '2027-01-03', src = `shop:sun:${d}:s9`; ctx.today = '2027-01-01'; // two days early
  const diff = () => { const p = S.shopping(ctx, 'sun', d).of.breast; return p.have - p.need; };
  S.book(home, src, '', { breast: 300 }, ctx.today); assert.equal(diff(), -100);
  assert.equal(S.firstShort(ctx, 'sun', d, 'breast', 300).task, 'Chicken');
  S.unbook(home, src); S.book(home, src, '', { breast: 450 }, ctx.today); assert.equal(diff(), 50);
  assert.equal(S.firstShort(ctx, 'sun', d, 'breast', 450), undefined);
  assert.deepEqual([S.firstShort(ctx, 'sun', d, 'turkey', 80).date, S.firstShort(ctx, 'sun', d, 'rye', 5).date], ['2027-01-06', '2027-01-08']);
  assert.deepEqual([S.sizesFor('breast', 400, 0), S.sizesFor('breast', 400, 450), S.sizesFor('breast', 800, 450), S.sizesFor('carrot', 6, 0), S.sizesFor('lentils', 60, 0)], [[400, 500, 600, 800], [400, 450, 500, 600], [800, 900, 1000, 1500], [], [250, 500, 1000]]);
});
test('swaps: known food, a picture, and the plan\'s rules', () => {
  assert.equal(new Set(SWAPS.map((x) => x.id)).size, SWAPS.length);
  for (const x of SWAPS) {
    assert.ok(NAMES.includes(x.pic), x.name); assert.ok(nutrition(x.ing).sure, x.name); assert.ok(x.steps.length, x.name);
    for (const k of Object.keys(S.usesOf(x.ing))) assert.ok(S.FOOD_KEYS.includes(k), `${x.name}: ${k}`);
    assert.ok(!/fish|salmon|tuna|mushroom/i.test(x.ing.join()));
  }
  for (const [k, l] of Object.entries(BOX)) { assert.ok(S.food(k).cooked, k); assert.ok(nutrition(l).sure, k); }
});
test('swapped and skipped meals change the list and the cooking', () => {
  const ctx = plain(S.blankHome()), normal = ctx.mealUse, swap = {}; ctx.today = '2027-01-03';
  ctx.mealUse = (d, i, date) => swap[`${date}-${i}`] || normal(d, i);
  const cooks = (d) => [...S.cookingNeeded(ctx, d)].map((s) => s.split(':').filter((_, i) => i !== 2).join('.').slice(5));
  assert.ok(cooks('2027-01-07').includes('thu.a'));
  swap['2027-01-07-4'] = {}; // Thursday's stir-fry skipped
  assert.ok(!cooks('2027-01-07').includes('thu.a')); assert.equal(buys(ctx, 'wed', '2027-01-06').beef, undefined);
  swap['2027-01-04-4'] = { porkten: 150 }; // one chilli meal swapped: still cooked, for the other one
  assert.ok(cooks('2027-01-03').includes('sun.c')); assert.equal(buys(ctx, 'sun', '2027-01-03').porkten, 150);
  swap['2027-01-05-2'] = {}; assert.ok(!cooks('2027-01-03').includes('sun.c')); assert.equal(buys(ctx, 'sun', '2027-01-03').beefmince, undefined);
});
test('use first: what goes off soon, who uses it, and what is left over', () => {
  const home = S.blankHome(), ctx = plain(home); ctx.today = '2027-01-08'; // Friday
  S.count(home, 'salad', 2, '2027-01-04', 1); S.count(home, 'c_chilli', 1, '2027-01-04', 2); S.count(home, 'rice', 500, '2026-12-01', 3); S.count(home, 'turkey', 80, '2027-01-01', 4);
  const l = Object.fromEntries(S.useFirst(ctx).map((x) => [x.k, x]));
  assert.deepEqual(Object.keys(l).sort(), ['c_chilli', 'salad', 'turkey']);
  assert.deepEqual([l.salad.left, l.salad.next.date, l.salad.next.i, l.salad.spare], [1, '2027-01-08', 4, 1.5]);
  assert.deepEqual([l.c_chilli.left, l.c_chilli.next, l.turkey.left], [0, undefined, -2]);
  S.count(home, 'turkey', 0, ctx.today, 5, true); assert.deepEqual(home.log['set:5'].waste, { turkey: 80 });
});
test('the timeline has every step of the big sessions once, in order', () => {
  for (const [k, list] of Object.entries(TIMES)) {
    assert.deepEqual(list.map((x) => x[1]).sort(), COOK[k].tasks.flatMap((t) => t.steps.map((_, i) => t.id + i)).sort());
    const at = Object.fromEntries(list.map(([m, id]) => [id, m]));
    for (const t of COOK[k].tasks) t.steps.forEach((s, i) => { if (i && t.title !== 'Rice, eggs') assert.ok(at[t.id + i] >= at[t.id + (i - 1)] + (t.steps[i - 1].min || 0), t.title); });
  }
});
test('every file the app loads is in the offline copy', () => {
  const sw = readFileSync('sw.js', 'utf8'); assert.equal(/const V = 'faster-menu-(\d+)'/.exec(sw)[1], /VERSION = (\d+)/.exec(readFileSync('js/update.js', 'utf8'))[1], 'raise both version numbers'); for (const f of readdirSync('js')) assert.ok(sw.includes(`'js/${f}'`), f);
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

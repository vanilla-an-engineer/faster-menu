import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DB } from './js/data-db.js';
import { SECTIONS } from './js/data-food.js';
import { ALL } from './js/data-swaps.js';
import { setLang, tr } from './js/lang.js';
import { macros, nutrition } from './js/nutrition.js';
import { CORE, NAMES, foodKey, picFor } from './js/pics.js';
import { entries, find } from './js/search.js';
import * as S from './js/stock.js';
import { W } from './js/words.js';

const each = (f) => { for (const l of ['en', 'de', 'ru']) { setLang(l); try { f(l); } finally { setLang('en'); } } };
const top = (q, n = 1, ok) => find(q, ok).slice(0, n).map((e) => e.id);

test('every food of the database is complete', () => {
  for (const [k, x] of Object.entries(DB)) {
    assert.equal(x.length, 14, k); assert.ok(SECTIONS[x[1]] && x[1] < SECTIONS.length - 1, k); assert.ok(x[3] > 0, k); assert.ok(NAMES.includes(x[12] || k), k);
    assert.ok(!/fish|salmon|tuna|prawn|mushroom/i.test(x[0]), k); assert.ok(!x[0].includes(','), k);
  }
  assert.equal(new Set(S.FOOD_KEYS.map((k) => S.food(k).name)).size, S.FOOD_KEYS.length);
});
test('calories fit protein, carbs and fat', () => { // 4, 4 and 9 kcal per gram; fibre and alcohol explain the exceptions
  const other = /^(rye|chia|flax|psyllium|cocoa|cranberries|broadbeans|chickpeas|chickpeaflour|soybeans|soymince|lentils|(brown|green)lentils|(kidney|pinto|butter|mung)beans|beer|redwine|whitewine|cider|sparklingwine|vodka|whisky|rum|gin)$/;
  for (const k of S.FOOD_KEYS) { const f = S.food(k); if (f.cooked || f.unit === 'has' || other.test(k)) continue; const m = macros(k, f.unit === 'g' || f.unit === 'ml' ? 100 : 100 / f.each), e = 4 * m.protein + 4 * m.carbs + 9 * m.fat; assert.ok(Math.abs(m.kcal - e) <= Math.max(13, m.kcal * 0.1), `${k}: ${m.kcal.toFixed()} and ${e.toFixed()}`); }
});
test('100 g of a food never hold more than 100 g', () => {
  for (const k of S.FOOD_KEYS) { const f = S.food(k); if (f.cooked || f.unit === 'has') continue; const m = macros(k, f.unit === 'g' || f.unit === 'ml' ? 100 : 100 / f.each); assert.ok(m.protein + m.carbs + m.fat <= 101 && m.kcal <= 900, k); }
});
test('a line for a food reads back as the same food and amount, in every language', () => {
  each(() => { for (const k of S.FOOD_KEYS) if (!S.food(k).cooked) for (const n of S.food(k).unit === 'has' ? [1] : [1, 0.5, 3, 150]) {
    const l = S.line(k, n); assert.deepEqual(S.lineUse(l), { [k]: n }, l); assert.equal(picFor(l), S.food(k).pic, l); if (k !== 'peppers') assert.equal(foodKey(tr(S.food(k).name)), k, tr(S.food(k).name)); // Paprika is also the spice
  } });
  setLang('ru'); assert.deepEqual(['Chicken breast, 200 g', 'Kidney beans, 0.5 can', 'Rye bread, 2 slices', 'Avocados, 0.5', '3 slices'].map((x) => tr(x)), ['Куриная грудка, 200 г', 'Красная фасоль, ½ банки', 'Ржаной хлеб, 2 ломтика', 'Авокадо, ½', '3 ломтика']); setLang('en');
  assert.equal(tr('Kidney beans, 0.5 can'), 'Kidney beans, ½ can'); assert.equal(tr('My cake, 2'), 'My cake, 2');
});
test('dishes: known food, a picture, sensible portions, and the rules of the plan', () => {
  assert.equal(new Set(ALL.map((x) => x.id)).size, ALL.length); assert.equal(new Set(ALL.map((x) => x.name)).size, ALL.length);
  const range = { breakfast: [200, 650], shake: [150, 650], snack: [100, 450], lunch: [380, 800], dinner: [250, 700], out: [150, 1000] };
  for (const x of ALL) {
    assert.ok(NAMES.includes(x.pic), x.name); assert.ok(range[x.kind], x.name); assert.ok(!/fish|salmon|tuna|prawn|mushroom/i.test(x.name + x.ing.join()), x.name);
    const v = x.kind === 'out' ? x : nutrition(x.ing); if (x.kind !== 'out') { assert.ok(v.sure && x.steps.length, x.name); for (const k of Object.keys(S.usesOf(x.ing))) assert.ok(S.FOOD_KEYS.includes(k), `${x.name}: ${k}`); }
    assert.ok(v.kcal >= range[x.kind][0] && v.kcal <= range[x.kind][1], `${x.name}: ${v.kcal} kcal`);
    if (x.kind === 'lunch') assert.ok(v.protein >= 38, `${x.name}: ${v.protein} g`);
  }
});
test('typing finds the right thing in three languages, also with small mistakes', () => {
  for (const [q, id] of [['avo', 'f:avocado'], ['chicken br', 'f:breast'], ['protein b', 'f:proteinbar'], ['tomatos', 'f:tomato'], ['bananna', 'f:banana'], ['jalapeno', 'f:jalapenos'], ['zucchini', 'f:courgette'], ['whey', 'f:protein'], ['vitamin d', 'f:vitamind'], ['bolognese', 'd:l6'], ['ICE CREAM', 'f:icecream']]) assert.equal(top(q)[0], id, q);
  setLang('de'); for (const [q, id] of [['Hähnchenbr', 'f:breast'], ['hahnchenbrust', 'f:breast'], ['Quark', 'f:quark'], ['Süßkart', 'f:sweetpotato'], ['Buchweitzen', 'f:buckwheat'], ['Döner', 'd:o6'], ['oat milk', 'f:oatmilk'], ['magnes', 'f:magnesium']]) assert.equal(top(q)[0], id, q);
  setLang('ru'); for (const [q, id] of [['греч', 'f:buckwheat'], ['гречку', 'f:buckwheat'], ['кефир', 'f:kefir'], ['мед', 'f:honey'], ['борщ', 'd:d12'], ['протеиновый бат', 'f:proteinbar'], ['сырники', 'd:b11'], ['свекла', 'f:beetroot'], ['avocado', 'f:avocado']]) assert.equal(top(q)[0], id, q); setLang('en');
  assert.deepEqual([find('qwrtzx'), find('   ')], [[], []]); assert.ok(find('chicken', (e) => e.x).every((e) => e.x)); assert.equal(find('protein', (e) => e.cat === 'Drinks').length, 0);
  assert.ok(!entries().some((e) => e.k && S.food(e.k).cooked));
});
test('food typed by hand before moves to its place in the database', () => {
  const home = S.blankHome(), stock = { custom: [{ id: 'k1', key: 'n:avocado', n: 2, name: 'Avocado' }] }, sizes = { 'n:almond:g': 200 };
  S.count(home, 'n:avocado', 3, '2027-01-04', 1); S.count(home, 'n:almond:g', 150, '2027-01-04', 2); S.count(home, 'n:honey', 1, '2027-01-04', 3); S.count(home, 'n:unicorn', 1, '2027-01-04', 4); S.count(home, 'n:basil:g', 20, '2027-01-04', 5);
  S.adopt({ home, stock, sizes });
  assert.deepEqual(home.have, { 'n:unicorn': 1, avocado: 3, almonds: 150, honey: 500, basil: 1 }); assert.deepEqual(Object.keys(home.at).sort(), Object.keys(home.have).sort()); assert.deepEqual(home.log['set:1'].d, { avocado: 3 });
  assert.deepEqual([stock.custom[0].key, stock.custom[0].name, sizes], ['avocado', 'Avocados', { almonds: 200 }]);
  const same = JSON.stringify(home); S.adopt({ home, stock, sizes }); assert.equal(JSON.stringify(home), same);
});
test('the offline copy keeps the big pictures of the plan', async () => {
  const { readFileSync } = await import('node:fs'); assert.deepEqual(/const CORE = '([^']+)'/.exec(readFileSync('sw.js', 'utf8'))[1].split(' '), CORE); assert.ok(Object.keys(W).length > 1500);
});

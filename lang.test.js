import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { W } from './js/words.js';
import { back, dec, setLang, soft, tr, trStep } from './js/lang.js';
import * as F from './js/data-food.js';
import { EXERCISES, GROUPS, PROGRAMS } from './js/data-gym.js';
import { ALL, SWAPS } from './js/data-swaps.js';
import { foodKey, picFor, splitFoods } from './js/pics.js';
import * as S from './js/stock.js';
import { BOX, nutrition } from './js/nutrition.js';
import * as T from './js/training.js';

const tasks = Object.values(F.COOK).flatMap((c) => c.tasks), meals = F.MENU.flat(), steps = (l) => l.flatMap((s) => s.split(' | '));
const LINES = [...new Set([...meals.flatMap((m) => m.ing), ...tasks.flatMap((t) => t.need || []), ...SWAPS.flatMap((x) => x.ing), ...Object.values(BOX).flat()])];
const in2 = (f) => { for (const l of ['de', 'ru']) { setLang(l); try { f(l); } finally { setLang('en'); } } };

test('every text of the plan and the gym is translated', () => {
  const all = [...S.FOOD_KEYS.map((k) => S.food(k).name), ...F.SECTIONS, ...F.DAYS, ...F.DAYS.map((d) => `Every ${d}`), ...F.MEAL_SLOTS, ...Object.values(F.THAW).flat(), ...F.SAFETY.flatMap((x) => x.slice(1)), F.PORTIONS.intro, ...F.PORTIONS.rows.flat(),
    ...Object.values(F.TRIPS).flatMap((t) => t.items.flatMap((x) => [x.name, x.qty, x.use])), ...LINES, ...splitFoods(LINES), ...F.SHORT.flat(2), ...meals.flatMap((m) => [m.name, ...steps(m.steps)]), ...ALL.flatMap((x) => [x.name, ...steps(x.steps)]),
    ...Object.values(F.COOK).flatMap((c) => [c.name, c.time]), ...tasks.flatMap((t) => [t.title, ...t.steps.flatMap((s) => [s.text, s.more])]),
    ...Object.values(EXERCISES).flatMap((e) => [e.name, e.how, ...e.equip.split(',').map((x) => x.trim()).map((x) => x[0].toUpperCase() + x.slice(1))]), ...GROUPS, ...PROGRAMS.flatMap((p) => [p.name, ...p.notes, ...p.workouts.map((w) => w.focus)])];
  assert.deepEqual([...new Set(all)].filter((s) => s && !/^\d+$/.test(s) && !W[s]), []);
});
test('every button, title and message in the code is translated', () => {
  const miss = new Set(), need = (s) => { s = s.replace(/\\'/g, "'"); if (/[a-z]/i.test(s) && !/=|^checked$/.test(s) && !W[s]) miss.add(s); };
  for (const f of readdirSync('js').filter((x) => /^(ui|app|update|stock|meals|views-.*|workout|picker)\.js$/.test(x))) {
    const s = readFileSync(`js/${f}`, 'utf8');
    for (const re of [/\btr\('((?:\\'|[^'])*)'/g, /\b(?:toast|head|field|area|select|confirmSheet|group)\('((?:\\'|[^'])*)'/g, /\bib\((?:'\w+'|[^,']+ \? '\w+' : '\w+'), '((?:\\'|[^'])*)'/g, /\btitle: '((?:\\'|[^'])*)'/g, /\btr\([^'`]+ \? '((?:\\'|[^'])*)'/g, /\btr\([^'`]+ \? '(?:\\'|[^'])*' : '((?:\\'|[^'])*)'/g, /\btoast\([^'`]+ \? '((?:\\'|[^'])*)'/g]) for (const m of s.matchAll(re)) need(m[1]);
  }
  assert.deepEqual([...miss], []);
});
// "Paprika" is the vegetable in German and the spice in English, so a food name must go through tr() only once
test('translations keep their blanks and never read as another text', () => {
  const blanks = (s) => [...new Set([...s.matchAll(/\{(\w+)/g)].map((m) => m[1]))].sort();
  for (const [en, l] of Object.entries(W)) {
    assert.equal(l.length, 2, en); for (const x of l) { assert.ok(x.trim(), en); if (en[0] !== '#') assert.deepEqual(blanks(x), blanks(en), en); }
    assert.equal(en.includes(' | '), l[0].includes(' | '), en);
  }
  in2(() => { for (const en of Object.keys(W)) if (!en.includes('{') && en[0] !== '#' && en !== 'Peppers') assert.equal(tr(tr(en)), tr(en), en); });
});
test('numbers take the right word and decimal sign', () => {
  const n = (l, k) => { setLang(l); const r = [1, 2, 5, 11, 21, 22, 0.5, 1.5].map((x) => tr('{n} {n:set/sets}', { n: x })); setLang('en'); return r.slice(0, k); };
  assert.deepEqual(n('ru', 6), ['1 подход', '2 подхода', '5 подходов', '11 подходов', '21 подход', '22 подхода']); assert.deepEqual(n('de', 3), ['1 Satz', '2 Sätze', '5 Sätze']); assert.deepEqual(n('en', 3), ['1 set', '2 sets', '5 sets']);
  in2((l) => { assert.equal(S.fmt('rice', 1500), l === 'de' ? '1,5 kg' : '1,5 кг'); assert.equal(S.fmt('rye', 3), l === 'de' ? '3 Scheiben' : '3 ломтика'); assert.equal(S.shopFmt('cantomato', 2), l === 'de' ? '2 Dosen' : '2 банки'); assert.equal(dec(47.5), '47,5'); });
  assert.equal(S.fmt('rye', 3), '3 slices');
});
test('long words can break between syllables or word parts', () => {
  const s = (l, w) => { setLang(l); const r = soft(w).replace(/\u00AD/g, '-'); setLang('en'); return r; };
  assert.deepEqual([s('de', 'Hähnchenschenkel'), s('de', 'Putenaufschnitt'), s('de', '2 Tomaten')], ['Hähnchen-schenkel', 'Puten-aufschnitt', '2 Tomaten']);
  assert.deepEqual([s('ru', 'замороженных'), s('ru', 'Маринованные'), s('ru', 'картофель'), s('ru', 'яйца')], ['за-мо-ро-жен-ных', 'Ма-ри-но-ван-ные', 'кар-то-фель', 'яйца'].map((x) => (x[2] === '-' ? x.replace('-', '') : x)));
  assert.equal(s('en', 'Hyperextension'), 'Hyperextension');
});
test('a form that is saved without changes keeps the plan’s own text', () => {
  in2(() => {
    for (const m of [...meals, ...SWAPS]) { assert.equal(back(tr(m.name), [m.name]), m.name); assert.deepEqual(m.ing.map((l) => back(tr(l), m.ing)), m.ing); assert.deepEqual(m.steps.map((s) => back(trStep(s), m.steps)), m.steps); }
    for (const l of LINES) assert.deepEqual(nutrition([back(tr(l))]), nutrition([l]), l); // also without knowing where it came from
  });
  setLang('ru'); assert.equal(back('Лосось'), 'Лосось'); assert.equal(back('яйца'), 'Eggs'); setLang('en');
});
test('food typed in German or Russian is understood', () => {
  const is = (text, k, n) => { const a = S.amount(text); assert.equal(foodKey(text), k, text); if (n !== undefined) assert.equal(S.toUnits(k, a.hi, a.u), n, text); };
  for (const [t, k, n] of [['2 Eier', 'egg', 2], ['500 g Hähnchenbrust', 'breast', 500], ['1 Dose Bohnen', 'beans', 1], ['3 Scheiben Brot', 'rye', 3], ['2 Paprika', 'peppers', 2], ['1 TL Paprikapulver', 'paprika'], ['1,5 kg Kartoffeln', 'potato', 1500], ['1 Liter Sojamilch', 'soymilk', 1000], ['3 EL Öl', 'oil', 45], ['250 g Quark', 'skyr', 250], ['Reis', 'rice'], ['4 Reiswaffeln', 'ricecake', 4], ['200 g Rinderhack', 'beefmince', 200], ['2 Zehen Knoblauch', 'garlic', 2], ['Gewürzgurken', 'pickles'], ['Halbe Gurke', 'cucumber', 0.5],
    ['2 яйца', 'egg', 2], ['500 г куриной грудки', 'breast', 500], ['1 банка фасоли', 'beans', 1], ['3 ломтика хлеба', 'rye', 3], ['2 болгарских перца', 'peppers', 2], ['1,5 кг картошки', 'potato', 1500], ['1 л соевого молока', 'soymilk', 1000], ['2 ч. л. масла', 'oil', 10], ['1 ст. л. растительного масла', 'oil', 15], ['200 г говяжьего фарша', 'beefmince', 200], ['200 г фарша из индейки', 'turkeymince', 200], ['3 шт. банана', 'banana', 3], ['половина огурца', 'cucumber', 0.5], ['2 мерные ложки протеина', 'protein', 2], ['рис', 'rice'], ['гречка', 'buckwheat'], ['2 Avocados', 'avocado', 2], ['соль', 'salt'], ['чёрный перец', 'pepper']]) is(t, k, n);
  assert.equal(S.keyOf('300 г лосося'), 'n:лосося:g'); assert.equal(S.keyOf('200 g Lachs'), 'n:lachs:g'); assert.equal(S.food('n:лосось:g').name, 'Лосось');
  assert.equal(picFor('Омлет с сыром'), 'omelette'); assert.equal(picFor('Rührei'), 'scrambled'); assert.equal(picFor('Гречка'), 'buckwheat'); assert.equal(picFor('Лосось'), '');
  in2(() => { for (const k of S.FOOD_KEYS) if (!S.food(k).cooked) assert.equal(foodKey(back(tr(S.food(k).name))), k, tr(S.food(k).name)); });
});
test('equipment of your own exercises is understood in every language', () => {
  assert.deepEqual(['Langhantel, Rack', 'Штанга', 'SZ-Stange', 'EZ-штанга', 'Kurzhanteln'].map(T.barOf), [20, 20, 10, 10, 0]); assert.deepEqual(['Гантели', 'Maschine', 'Тренажёр', 'Штанга'].map(T.stepFor), [2, 5, 5, 2.5]);
});

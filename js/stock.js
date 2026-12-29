// What is at home: amounts go up when you buy or cook, and down when you cook or eat.
// Pure rules without DOM or storage, so they can be tested with node --test.
import { COOK, MENU, SECTIONS, TRIPS } from './data-food.js';
import { DB } from './data-db.js';
import { foodKey, splitFoods } from './pics.js';
import { addDays, daysBetween, dow } from './logic.js';
import { dec, lang, tr } from './lang.js';

/* ---------- foods ---------- */
// key: name, shop section, unit ('' = pieces, 'has' = only have it or not), days it keeps, usual use, one piece in g or ml, one pack in units, what a pack is called
const F = {
  potato: ['Potatoes', 0, 'g', 21, 125, 125], carrot: ['Carrots', 0, '', 21, 1, 80], onion: ['Onions', 0, '', 30, 1, 110], garlic: ['Garlic', 0, 'clove', 45, 1, 5, 10, 'bulb'],
  cucumber: ['Cucumbers', 0, '', 8, 1, 300], tomato: ['Tomatoes', 0, '', 8, 1, 110], salad: ['Salad', 0, 'bag', 5, 0.25, 150], broccoli: ['Broccoli', 0, '', 8, 1, 400], peppers: ['Peppers', 0, '', 10, 1, 150],
  banana: ['Bananas', 0, '', 7, 1, 120], pear: ['Pears', 0, '', 10, 1, 170], orange: ['Oranges', 0, '', 21, 1, 180],
  breast: ['Chicken breast', 1, 'g', 3, 200, 200], thigh: ['Chicken thighs', 1, 'g', 3, 150, 100], beefmince: ['Beef mince', 1, 'g', 3, 200, 200], turkeymince: ['Turkey mince', 1, 'g', 3, 200, 200],
  beef: ['Beef strips', 1, 'g', 3, 150, 150], porkten: ['Pork tenderloin', 1, 'g', 5, 150, 150], turkey: ['Sliced turkey', 1, 'g', 5, 80, 20], ham: ['Ham', 1, 'g', 5, 60, 20],
  egg: ['Eggs', 2, '', 21, 2, 55, 10], soymilk: ['Soy milk', 2, 'ml', 14, 250, 1000, 1000], skyr: ['Skyr', 2, 'g', 14, 250, 250], cottage: ['Cottage cheese', 2, 'g', 10, 150, 150], yoghurt: ['Plain yoghurt', 2, 'pot', 14, 1, 150],
  rye: ['Rye bread', 3, 'slice', 21, 1, 40, 12, 'loaf'], wrap: ['Wraps', 3, '', 30, 1, 60, 6, 'pack'], pita: ['Pita', 3, '', 21, 0.5, 60, 6, 'pack'], ricecake: ['Rice cakes', 3, '', 90, 1, 8, 12, 'pack'],
  berries: ['Frozen berries', 4, 'g', 180, 80, 80, 300, 'bag'], mango: ['Frozen mango', 4, 'g', 180, 80, 80, 300, 'bag'], cherries: ['Frozen cherries', 4, 'g', 180, 80, 80, 300, 'bag'], edamame: ['Frozen edamame', 4, 'g', 180, 150, 150],
  cantomato: ['Canned tomatoes', 5, 'can', 700, 1, 400], beans: ['Canned beans', 5, 'can', 700, 1, 400], lentils: ['Red lentils', 5, 'g', 365, 60, 60], stock: ['Stock', 5, 'ml', 180, 500, 500], coconut: ['Light coconut milk', 5, 'ml', 365, 200, 200],
  noodles: ['Noodles', 5, 'g', 365, 30, 30], pickles: ['Pickles', 5, 'g', 60, 50, 50, 350, 'jar'], sauerkraut: ['Sauerkraut', 5, 'g', 30, 150, 150, 500, 'pack'], cocoa: ['Cocoa', 5, 'g', 365, 6, 200, 200, 'pack'],
  rice: ['Rice', 5, 'g', 700, 70, 1000, 1000], pasta: ['Pasta', 5, 'g', 700, 70, 500, 500], oats: ['Oats', 5, 'g', 365, 40, 500, 500], oil: ['Oil', 5, 'ml', 365, 10, 500, 500], soysauce: ['Soy sauce', 5, 'ml', 365, 10, 150, 150],
  salt: ['Salt', 5, 'has', 999], pepper: ['Pepper', 5, 'has', 999], paprika: ['Paprika', 5, 'has', 999], cumin: ['Cumin', 5, 'has', 999], chilli: ['Chilli', 5, 'has', 999], curry: ['Curry powder', 5, 'has', 999],
  protein: ['Protein powder', 8, 'scoop', 365, 1, 30, 30, 'tub'], creatine: ['Creatine', 8, 'g', 700, 5, 5, 300, 'tub'],
  ...DB, // the food database
  // cooked food waiting in the fridge or freezer
  c_breast: ['Baked chicken breast', -1, 'portion', 4, 1], c_thigh: ['Baked chicken thighs', -1, 'portion', 4, 1], c_carrot: ['Roast carrots', -1, 'portion', 4, 1], c_potato: ['Roast potatoes', -1, 'portion', 4, 1], c_wedges: ['Potato wedges', -1, 'portion', 4, 1],
  c_chilli: ['Beef chilli', -1, 'portion', 4, 1], c_rice: ['Cooked rice', -1, 'portion', 1, 1], c_egg: ['Boiled eggs', -1, '', 4, 1], c_tburger: ['Turkey burgers', -1, '', 4, 1], c_bburger: ['Beef burger', -1, '', 30, 1],
  c_curry: ['Chicken curry', -1, 'portion', 30, 1], c_soup: ['Lentil chicken soup', -1, 'portion', 4, 1], c_paprika: ['Paprika chicken', -1, 'portion', 4, 1], c_stirfry: ['Beef stir-fry', -1, 'portion', 3, 1], c_pork: ['Pork and potatoes', -1, 'portion', 3, 1],
};
const COOKED_PICS = { c_breast: 'breast', c_thigh: 'thigh', c_carrot: 'carrot', c_potato: 'roastpotatoes', c_wedges: 'wedges', c_chilli: 'beefchilli', c_rice: 'rice', c_egg: 'egg', c_tburger: 'patties', c_bburger: 'burger', c_curry: 'currydish', c_soup: 'soup', c_paprika: 'kebab', c_stirfry: 'stirfry', c_pork: 'porkapple' };
/** Everything known about a food. Foods the app does not know have keys like "n:salmon:g". */
export function food(k) {
  const x = F[k];
  if (x) return { k, name: x[0], sec: x[1], unit: x[2], keep: x[3], use: x[4] || 1, each: x[5] || 1, pack: x[6] || 0, word: x[7] || '', pic: COOKED_PICS[k] || DB[k]?.[12] || k, cooked: x[1] < 0 };
  const [, name = '', unit = ''] = k.split(':');
  return { k, name: name.charAt(0).toUpperCase() + name.slice(1), sec: SECTIONS.length - 1, unit, keep: 9999, use: 1, each: 1, pack: 0, word: '', pic: '', cooked: false };
}
export const FOOD_KEYS = Object.keys(F);
const round = (n) => Math.round(n * 100) / 100;
/** An amount the way it is saved, always in English: "500 g", "2", "3 slices". */
export const qtyText = (k, n) => { const { unit } = food(k); return unit === 'has' ? '' : `${round(n)}${unit ? ` ${unit}${n > 1 && unit !== 'g' && unit !== 'ml' ? 's' : ''}` : ''}`; };
/** An ingredient line for a food: "Chicken breast, 200 g". tr() knows this form in every language. */
export const line = (k, n) => [food(k).name, qtyText(k, n)].filter(Boolean).join(', ');
/** The food and amount behind a line when it is one single food you can change, else null. */
export function lineFood(text) { const u = Object.entries(lineUse(text)); return u.length === 1 && !food(u[0][0]).cooked && !u[0][0].startsWith('n:') ? { k: u[0][0], n: u[0][1] } : null; }

/** The word after an amount: 1 slice, 3 slices, 3 Scheiben. */
export const unitWord = (u, n) => (lang() === 'en' ? (n > 1 ? (u === 'loaf' ? 'loaves' : `${u}s`) : u) : tr(`#${u}`, { n }));
/** Amount in words: 400 g, 1.5 kg, 2½, 3 slices. */
export function fmt(k, n) {
  const { unit } = food(k), r = round(n);
  if (unit === 'has') return tr(n > 0 ? 'Yes' : 'None');
  if (unit === 'g' || unit === 'ml') return r >= 1000 ? `${dec(round(r / 1000))} ${tr(unit === 'g' ? 'kg' : 'L')}` : `${Math.round(r)} ${tr(unit)}`;
  const whole = Math.floor(r), part = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[round(r - whole)], s = part ? `${whole || ''}${part}` : dec(round(r));
  return unit ? `${s} ${unitWord(unit, r)}` : s;
}

/** The same in packs, as you see it in a shop: 1 loaf, 2 bags. */
export function shopFmt(k, n) {
  const { unit, pack, word } = food(k), p = pack && n / pack;
  if (unit === 'has') return '';
  return word && p >= 1 && Number.isInteger(p) ? `${p} ${unitWord(word, p)}` : fmt(k, n);
}

/* ---------- reading amounts ---------- */
const NUM = '(\\d+(?:[.,]\\d+)?|½|¼|¾)(?:\\s*[–-]\\s*(\\d+(?:[.,]\\d+)?))?';
const WORDS = 'kg|g|ml|cl|dl|litres?|liters?|l|tsp|tbsp|scoops?|slices?|cloves?|cans?|tins?|bags?|packs?|packets?|loaf|loaves|jars?|bulbs?|bottles?|pots?|tubs?|boxes|box';
// German and Russian words for the same amounts, turned into the English ones above before reading
const WORD = new Map(Object.entries({
  kg: 'кг килограмм килограмма', g: 'г гр грамм граммов грамма gramm', ml: 'мл миллилитров milliliter', l: 'л литр литра литров', tsp: 'tl teelöffel чл', tbsp: 'el esslöffel стл', scoop: 'messlöffel', slice: 'scheibe scheiben ломтик ломтика ломтиков кусок куска кусков кусочек кусочка кусочков',
  clove: 'zehe zehen зубчик зубчика зубчиков', can: 'dose dosen банка банки банок банку', bag: 'beutel tüte tüten пакет пакета пакетов пакетик пакетика', pack: 'packung packungen päckchen pck pckg пачка пачки пачек пачку упаковка упаковки упаковок упаковку уп', loaf: 'laib laibe буханка буханки буханок буханку',
  jar: 'glas gläser', bulb: 'knolle knollen головка головки головок', bottle: 'flasche flaschen бутылка бутылки бутылок', pot: 'becher стаканчик стаканчика стаканчиков', half: 'halb halbe halber halbes halben половина половинка половину пол', handful: 'handvoll горсть горсти', pinch: 'prise щепотка щепотки',
}).flatMap(([en, l]) => l.split(' ').map((w) => [w, en])));
const plain = (text) => String(text).toLowerCase().replace(/([чс]т?)\.\s*л\./g, '$1л').replace(/мерн\S*\s+лож\S*/g, 'scoop').replace(/(\d)\s*(stück|stk|шт|штук|штуки|штука)(?![a-zа-яё])\.?/g, '$1').replace(/\p{L}+/gu, (w) => WORD.get(w) ?? w);
const val = (s) => ({ '½': 0.5, '¼': 0.25, '¾': 0.75 }[s] ?? parseFloat(s.replace(',', '.')));
/** "1–2 bags" -> { lo: 1, hi: 2, u: 'bag' }, or null without an amount. */
export function amount(text) {
  const s = plain(text).replace(/(omega|омега)-3/g, '$1');
  let m = /(\d+)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|dl|litres?|liters?|l)\b/.exec(s);
  if (m) return { lo: m[1] * val(m[2]), hi: m[1] * val(m[2]), u: m[3].replace(/^lit.*/, 'l') };
  m = new RegExp(`${NUM}\\s*(${WORDS})(?![a-zé])`).exec(s) || new RegExp(NUM).exec(s);
  const half = /\bhalf\b/.test(s);
  if (!m) return half ? { lo: 0.5, hi: 0.5, u: '' } : new RegExp('\\bhandful').test(s) ? { lo: 1, hi: 1, u: 'handful' } : null;
  const u = (m[3] || '').replace(/^(litres?|liters?)$/, 'l').replace('loaves', 'loaf').replace('boxes', 'box').replace(/s$/, '');
  return { lo: val(m[1]), hi: val(m[2] || m[1]), u };
}
const TO = { kg: 1000, g: 1, ml: 1, cl: 10, dl: 100, l: 1000 };
/** Turns an amount into the unit the food is counted in. */
export function toUnits(k, n, u) {
  const f = food(k), weight = f.unit === 'g' || f.unit === 'ml';
  if (f.unit === 'has') return 1;
  if (TO[u]) return round(weight ? n * TO[u] : k in F ? (n * TO[u]) / f.each : n);
  if (u === 'handful') return f.use;
  if (u === 'tsp' || u === 'tbsp') return round((u === 'tsp' ? 1 : 3) * n * (f.unit === 'ml' ? 5 : f.unit === 'g' ? 3 : 0.5));
  if (/^(can|tin|bag|pack|packet|loaf|jar|bulb|bottle|pot|tub|box)$/.test(u)) return round(n * (f.pack || (weight ? f.each : 1)));
  return round(weight ? n * f.each : n);
}
const NAME = new RegExp(`${NUM}\\s*(?:(?:${WORDS})(?![a-zé]))?\\s*(?:of\\s+)?`, 'g');
/** The food a line is about, known or not. */
export function keyOf(text, qty = '') {
  const k = foodKey(text); if (k) return k;
  const name = plain(text).replace(/\(.*?\)/g, ' ').replace(/,.*$/, '').replace(NAME, ' ').replace(/^\s*[x×]\s/, ' ').replace(/\b(handful|pinch|splash|half|a|an|some)\b(\s+of)?/g, ' ').replace(/[:;.]/g, ' ').replace(/\s+/g, ' ').trim().replace(/([^s])s$/, (m, c, at, all) => (/chs$/.test(all) ? m : c));
  if (!name || /^(water|ice|ice cubes|wasser|eis|eiswürfel|вода|воды|л[её]д)$/.test(name)) return '';
  const u = amount(qty || text)?.u, t = u === 'ml' || u === 'l' || u === 'cl' || u === 'dl' ? ':ml' : u === 'g' || u === 'kg' ? ':g' : u === 'tsp' || u === 'tbsp' ? ':has' : '';
  return `n:${name}${t}`;
}

/* ---------- what each meal and cooking task uses ---------- */
// lines that mean food cooked earlier, or that need a better guess than "1 of it"
const LINES = {
  'Half of the baked chicken breast (200 g raw)': { c_breast: 1 }, 'Rest of the baked chicken breast (200 g raw)': { c_breast: 1 }, '70% of the cooked rice (70 g dry)': { c_rice: 1 }, 'Rest of the cooked rice (30 g dry)': { c_rice: 1 },
  '2 boiled eggs': { c_egg: 2 }, '40% of the chilli': { c_chilli: 1 }, '60% of the chilli': { c_chilli: 1 }, '150 g baked chicken thighs': { c_thigh: 1 }, '125 g roast potatoes': { c_potato: 1 }, '250 g roast potatoes': { c_potato: 1 }, '3 roast carrots': { c_carrot: 1 },
  '1 turkey burger (150 g mince)': { c_tburger: 1 }, '1 turkey burger (200 g mince)': { c_tburger: 1 }, '125 g potato wedges': { c_wedges: 1 }, '70 g dry rice, cooked on Wednesday': { c_rice: 1 }, 'The soup from Wednesday': { c_soup: 1 }, '150 g paprika chicken': { c_paprika: 1 },
  '100 g paprika chicken, thawed': { c_paprika: 1 }, '1 beef burger (200 g mince), thawed': { c_bburger: 1 }, 'Smaller curry box, thawed': { c_curry: 1 }, 'Bigger curry box, thawed': { c_curry: 1 }, '30 g dry rice, cooked today': { c_rice: 1 }, '70 g dry rice, cooked on Saturday': { c_rice: 1 },
  'Big salad': { salad: 0.5, tomato: 1 }, 'Water or a splash of soy milk': {}, Tomatoes: { tomato: 2 }, Peppers: { peppers: 2 },
  'Half a can of tomatoes': { cantomato: 1 }, // the other half does not keep, so count the whole can
};
/** What a finished cooking task puts in the fridge or freezer: session.task */
export const MAKES = {
  'sun.a': { c_potato: 1, c_carrot: 1 }, 'sun.b': { c_breast: 2, c_thigh: 1 }, 'sun.c': { c_chilli: 2 }, 'sun.d': { c_rice: 2, c_egg: 2 },
  'wed.a': { c_wedges: 1 }, 'wed.b': { c_tburger: 2, c_bburger: 1 }, 'wed.c': { c_curry: 2 }, 'wed.d': { c_soup: 1 }, 'wed.e': { c_paprika: 2 }, 'wed.f': { c_rice: 1 },
  'thu.a': { c_stirfry: 1 }, 'sat.a': { c_potato: 1 }, 'sat.b': { c_rice: 2 }, 'sunfresh.a': { c_pork: 1 },
};
/** Dinners cooked and eaten as one dish, so their food is only counted when cooking. */
export const WHOLE = { '3-4': { c_stirfry: 1 }, '6-4': { c_pork: 1 } };
const seen = new Map();
export function lineUse(line) {
  if (LINES[line]) return LINES[line];
  if (!seen.has(line)) {
    const out = {};
    for (const part of splitFoods([line])) {
      const k = keyOf(part); if (!k) continue;
      const a = amount(part);
      out[k] = round((out[k] || 0) + (a ? toUnits(k, a.hi, a.u) : food(k).use));
    }
    seen.set(line, out);
  }
  return seen.get(line);
}
export const add = (into, uses) => { for (const [k, n] of Object.entries(uses)) into[k] = food(k).unit === 'has' ? 1 : round((into[k] || 0) + n); return into; };
export const usesOf = (list) => (list || []).reduce((o, l) => add(o, lineUse(l)), {});

/* ---------- the stock itself ---------- */
export const blankHome = () => ({ have: {}, at: {}, log: {}, short: {} });
export const has = (home, k) => home.have[k] || 0;
/** Bought or checked too long ago to plan with. */
export const isOld = (home, k, date, spare = 0) => has(home, k) > 0 && !!home.at[k] && daysBetween(home.at[k], date) + spare > food(k).keep;
export const usable = (home, k, date) => (isOld(home, k, date) ? 0 : has(home, k));
const LOG_DAYS = 90;
/** Books one event, for example { egg: -3 }. The same event is never booked twice, and stock never goes below 0.
 *  New food replaces what has gone off, so old leftovers do not pile up. */
export function book(home, src, label, change, date, extra = {}) {
  if (home.log[src]) return;
  const d = {}, debt = home.short[src] || {}, waste = {};
  for (const [k, n] of Object.entries(change)) {
    if (!n) continue;
    if (food(k).unit === 'has') { if (n > 0) { d[k] = has(home, k) ? 0 : 1; home.have[k] = 1; home.at[k] = date; } continue; }
    if (n > 0) { const gone = isOld(home, k, date, src.startsWith('shop:') ? 2 : 0) ? has(home, k) : 0; if (gone) waste[k] = gone; home.have[k] = round(Math.max(0, has(home, k) - gone + n - (debt[k] || 0))); home.at[k] = date; d[k] = round(n - gone); } else { const u = Math.min(has(home, k), -n); home.have[k] = round(has(home, k) - u); d[k] = -round(u); }
  }
  delete home.short[src];
  home.log[src] = { at: date, n: label, d, ...extra, ...(Object.keys(waste).length ? { waste } : {}) };
  for (const [s, e] of Object.entries(home.log)) if (daysBetween(e.at, date) > LOG_DAYS) { delete home.log[s]; delete home.short[s]; }
}
/** Takes an event back. What was already used of it is remembered, so booking it again gives the right amount. */
export function unbook(home, src) {
  const e = home.log[src]; if (!e) return;
  for (const [k, n] of Object.entries(e.d)) {
    const v = round(has(home, k) - n);
    if (v < 0) (home.short[src] ||= {})[k] = -v;
    home.have[k] = Math.max(0, v);
  }
  delete home.log[src];
}
/** You counted: this is what is really there. With `thrown`, what is missing went in the bin. */
export function count(home, k, n, date, id, thrown) {
  const diff = round(n - has(home, k));
  home.have[k] = round(n); home.at[k] = date;
  for (const s of Object.values(home.short)) delete s[k];
  if (diff) home.log[`set:${id}`] = { at: date, n: thrown ? 'Thrown away' : 'Counted', d: { [k]: diff }, ...(thrown && diff < 0 ? { waste: { [k]: -diff } } : {}) };
}

/** Food you once typed yourself that the database knows by now gets its real place, with amounts turned into its unit. */
export function adopt({ home, stock, sizes }) {
  const to = new Map(), key = (k) => { if (!k?.startsWith('n:')) return ''; if (!to.has(k)) { const t = foodKey(k.split(':')[1]); to.set(k, t.startsWith('n:') ? '' : t); } return to.get(k); };
  const conv = (k, n) => { const t = key(k), u = k.split(':')[2]; return food(t).unit === 'has' ? (n > 0 ? 1 : 0) : u === 'has' ? (n > 0 ? food(t).use : 0) : Math.sign(n) * toUnits(t, Math.abs(n), u || ''); };
  const move = (o) => { for (const k of Object.keys(o || {})) if (key(k)) { o[key(k)] = round((o[key(k)] || 0) + conv(k, o[k])); delete o[k]; } };
  for (const k of Object.keys(home.at)) if (key(k)) { const t = key(k); if (!(home.at[t] > home.at[k])) home.at[t] = home.at[k]; delete home.at[k]; }
  for (const e of Object.values(home.log)) { if (e.q !== undefined) { const k = Object.keys(e.d)[0]; if (key(k)) e.q = conv(k, e.q); } move(e.d); move(e.waste); }
  for (const s of Object.values(home.short)) move(s);
  move(home.have); move(sizes);
  for (const x of stock.custom) if (key(x.key)) { x.n = conv(x.key, x.n || 1); x.key = key(x.key); x.name = food(x.key).name; }
}

/* ---------- planning ---------- */
const COOK_DAY = Object.fromEntries(Object.entries(COOK).map(([k, c]) => [k, c.day]));
export const cookSrc = (s, date, t) => `cook:${s}:${date}:${t}`;
export const mealSrc = (date, i) => `meal:${date}:${i}`;
/** The cooking task a box came from: the last one on or before the day it is eaten. */
export function makerOf(k, date) {
  let best = null;
  for (const [id, made] of Object.entries(MAKES)) {
    if (!made[k]) continue;
    const [s, t] = id.split('.'), ago = (dow(date) - COOK_DAY[s] + 7) % 7, on = addDays(date, -(s === 'sun' && !ago ? 7 : ago)); // Sunday's batch is for Monday on
    if (!best || on > best.date) best = { s, t, date: on, made };
  }
  return best;
}
// A window is what one shopping trip feeds: Sunday's until Wednesday's trip, Wednesday's until Sunday's.
export const windowAt = (date) => { const d = dow(date), sun = d === 6 || d < 2; return { trip: sun ? 'sun' : 'wed', date: addDays(date, sun ? -((d + 1) % 7) : 2 - d) }; };
export const nextWindow = (w) => (w.trip === 'sun' ? { trip: 'wed', date: addDays(w.date, 3) } : { trip: 'sun', date: addDays(w.date, 4) });
/** ctx: { home, start, today, items(trip), mealUse(day, i, date), taskUse(session, task) } */
function events(ctx, w) {
  const out = [], cook = (s, date) => { if (!(COOK[s].fresh && ctx.start && date < ctx.start)) for (const t of COOK[s].tasks) if (!t.pack) out.push({ src: cookSrc(s, date, t.id), date, task: t.title, uses: ctx.taskUse(s, t) }); };
  const eat = (date, from, to) => { for (let i = from; i <= to; i++) out.push({ src: mealSrc(date, i), date, i, uses: ctx.mealUse(dow(date), i, date) }); };
  const day = (n) => addDays(w.date, n), dose = (n) => out.push({ src: `creatine:${day(n)}`, date: day(n), uses: { creatine: food('creatine').use } });
  cook(w.trip, w.date);
  if (w.trip === 'sun') { eat(day(1), 0, 4); eat(day(2), 0, 4); eat(day(3), 0, 3); [1, 2, 3].forEach(dose); } else {
    eat(w.date, 4, 4); for (let n = 1; n <= 4; n++) { eat(day(n), 0, 4); dose(n); }
    cook('thu', day(1)); cook('sat', day(3)); cook('sunfresh', day(4));
  }
  // when every meal from a cooking task was swapped or skipped, that task is not cooked
  const eaten = new Set(out.filter((e) => e.i !== undefined).flatMap((e) => Object.keys(e.uses).filter((k) => food(k).cooked).map((k) => { const m = makerOf(k, e.date); return m && cookSrc(m.s, m.date, m.t); })));
  return out.filter((e) => !e.task || eaten.has(e.src));
}
/** The cooking tasks that some meal still needs, for the shopping window a date is in. */
export const cookingNeeded = (ctx, date) => new Set(events(ctx, windowAt(date)).filter((e) => e.task).map((e) => e.src));
/** Food that goes off within 2 days: { k, left (days), next (the first planned use before that), spare }. */
export function useFirst(ctx) {
  const { home, today } = ctx, w = firstWindow(ctx), plan = [w, nextWindow(w)].flatMap((x) => events(ctx, x)).filter((e) => !home.log[e.src] && e.date >= today).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return Object.keys(home.have).filter((k) => has(home, k) > 0 && home.at[k] && food(k).unit !== 'has').map((k) => {
    const left = food(k).keep - daysBetween(home.at[k], today), uses = left < 0 ? [] : plan.filter((e) => e.uses[k] && daysBetween(today, e.date) <= left);
    return { k, left, next: uses[0], spare: round(Math.max(0, has(home, k) - uses.reduce((s, e) => s + e.uses[k], 0))) };
  }).filter((x) => x.left <= 2).sort((a, b) => a.left - b.left || b.spare - a.spare);
}
/** Food still needed in a window (or all of it), without boxes that cooking will make. */
function need(ctx, w, all) {
  const o = {}, list = events(ctx, w), open = list.filter((e) => !ctx.home.log[e.src]), next = open.filter((e) => e.date >= ctx.today);
  // a cooking day that has passed still counts while meals wait for its boxes, so you can shop and cook a day late
  const waiting = new Set(next.filter((e) => e.src.startsWith('meal:')).flatMap((e) => Object.keys(e.uses).filter((k) => food(k).cooked).map((k) => { const m = makerOf(k, e.date); return m && cookSrc(m.s, m.date, m.t); })));
  for (const e of all ? list : [...next, ...open.filter((x) => x.date < ctx.today && waiting.has(x.src))]) add(o, e.uses);
  for (const k of Object.keys(o)) if (food(k).cooked) delete o[k];
  return o;
}
/** Need until the next trip that has this food on its list, so bread bought on Sunday lasts the week. */
function target(ctx, w, all) {
  const next = nextWindow(w), later = need(ctx, next, all), carried = new Set(ctx.items(next.trip).map((x) => x.f));
  return add(need(ctx, w, all), Object.fromEntries(Object.entries(later).filter(([k]) => !carried.has(k))));
}
const firstWindow = (ctx) => { const w = windowAt(addDays(ctx.today, -1)), f = ctx.start && addDays(ctx.start, -1); return f && w.date < f ? { trip: 'sun', date: f } : w; };
const ORIGINAL = new Set([...MENU.flat().flatMap((m) => Object.keys(usesOf(m.ing))), ...Object.values(COOK).flatMap((c) => c.tasks.flatMap((t) => Object.keys(usesOf(t.need)))), 'creatine']);

/** What to buy on a trip: { food: { need, have, buy } }. Meals still to come before the trip are taken off first. */
export function shopping(ctx, trip, date) {
  // `spare`: food that goes off within 2 days of a trip is bought again
  const left = {}, at = { ...ctx.home.at }, on = (k, day, spare = 0) => (at[k] && daysBetween(at[k], day) + spare > food(k).keep ? 0 : left[k] || 0);
  Object.assign(left, ctx.home.have);
  for (const [s, e] of Object.entries(ctx.home.log)) if (s.startsWith(`shop:${trip}:${date}:`)) for (const k of Object.keys(e.d)) if (at[k] < date) at[k] = date; // bought a day or two early for this very trip
  let w = firstWindow(ctx);
  while (w.date < date) {
    if (w.date >= ctx.today) for (const [k, n] of Object.entries(target(ctx, w))) if (on(k, w.date, 2) < n) { left[k] = Math.max(n, food(k).pack); at[k] = w.date; } // a trip still to come fills up what it should
    for (const [k, n] of Object.entries(need(ctx, w))) if (food(k).unit !== 'has') left[k] = round(Math.max(0, on(k, w.date > ctx.today ? w.date : ctx.today) - n));
    w = nextWindow(w);
  }
  w = { trip, date };
  const now = target(ctx, w), full = target(ctx, w, true), day = date > ctx.today ? date : ctx.today, out = {};
  for (const k of new Set([...Object.keys(full), ...Object.keys(now)])) { const have = on(k, day, date >= ctx.today ? 2 : 0), n = now[k] || 0; out[k] = { need: n, have, buy: have >= n ? 0 : buyAmount(k, n, have) }; }
  return { of: out, inPlan: (k) => k in out || ORIGINAL.has(k) };
}
/** The first cooking or meal that `total` of a food does not reach, from a trip on. */
export function firstShort(ctx, trip, date, k, total) {
  const w = { trip, date }, next = nextWindow(w), carried = ctx.items(next.trip).some((x) => x.f === k);
  let left = total;
  return (carried ? [w] : [w, next]).flatMap((x) => events(ctx, x)).filter((e) => e.uses[k] && !ctx.home.log[e.src] && e.date >= ctx.today).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).find((e) => (left = round(left - e.uses[k])) < 0);
}
// usual pack sizes in shops; other foods in g or ml use the general list
const SIZES = { potato: [500, 1000, 2000, 2500], egg: [6, 10, 12, 20], rye: [12, 16, 20], wrap: [6, 8, 10], pita: [4, 6, 8], ricecake: [12, 16], noodles: [250, 500], lentils: [250, 500, 1000], stock: [500, 1000], coconut: [200, 400], rice: [500, 1000, 2000], pasta: [500, 1000], oats: [500, 1000], oil: [500, 750, 1000],
  soysauce: [150, 250, 500], cocoa: [125, 200, 250], pickles: [350, 500, 670], sauerkraut: [400, 500, 800], berries: [300, 500, 750, 1000], mango: [300, 500, 750], cherries: [300, 500, 750], soymilk: [1000, 2000, 3000], creatine: [300, 500], protein: [30, 60, 75] };
const GENERAL = [100, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1500, 2000];
/** Up to 4 amounts to tap in the shop: as many of the pack you bought last time as it takes, then packs that are enough. */
export function sizesFor(k, need, last) {
  const { unit } = food(k), l = SIZES[k] || (unit === 'g' || unit === 'ml' ? GENERAL : []), ok = l.filter((n) => n >= need);
  return [...new Set([...(last ? [last * Math.max(1, Math.ceil(need / last))] : []), ...(ok.length ? ok : l.slice(-2))])].slice(0, 4).sort((a, b) => a - b);
}
/** How far − and + move. */
export function stepOf(k, n, last) {
  const f = food(k); if (f.pack) return last || f.pack;
  return f.unit === 'g' || f.unit === 'ml' ? (n < 100 ? 10 : n < 500 ? 50 : 100) : 1;
}
/** Rounds a missing amount up to what a shop sells; `list` is the amount written on the list. */
export function buyAmount(k, n, have = 0, list = 0) {
  const f = food(k);
  if (f.unit === 'has') return 1;
  if (f.pack) return f.pack * Math.max(Math.ceil((n - have) / f.pack - 1e-9), have > 0 ? 1 : Math.ceil(list / f.pack - 1e-9));
  const m = Math.max(n, list) - have;
  return f.unit === 'g' || f.unit === 'ml' ? Math.ceil(m / 5 - 1e-9) * 5 : Math.ceil(m - 1e-9);
}

/** Food that will run out before the next trip, once this trip's shopping has been booked. */
export function runningShort(ctx) {
  const o = {}, w = firstWindow(ctx), now = windowAt(ctx.today), list = now.date === w.date ? [w] : [w, now];
  for (const x of list) if (Object.keys(ctx.home.log).some((s) => s.startsWith(`shop:${x.trip}:${x.date}:`))) add(o, need(ctx, x));
  return Object.entries(o).map(([k, n]) => ({ k, miss: round(n - usable(ctx.home, k, ctx.today)) })).filter((x) => x.miss > 0);
}
/** Foods of these uses that are not at home. */
export const lacking = (home, uses, date) => Object.keys(uses).filter((k) => !food(k).cooked && usable(home, k, date) < (food(k).unit === 'has' ? 1 : uses[k]));
/** The lists as written in the plan, with the food each line means. */
export const planItems = (trip) => TRIPS[trip].items.map((x) => ({ ...x, f: keyOf(x.name, x.qty) }));

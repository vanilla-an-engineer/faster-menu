// Finding foods and dishes while you type, in any of the three languages. No DOM, so it can be tested.
import { ALIAS, DB } from './data-db.js';
import { SECTIONS } from './data-food.js';
import { ALL } from './data-swaps.js';
import { FOOD_KEYS, food } from './stock.js';
import { lang, tr } from './lang.js';
import { W } from './words.js';

/** Lower case without accents, so "Jalapeño", "jalapeno" and "мёд", "мед" are the same. */
export const fold = (s) => String(s).toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\d]+/gu, ' ').trim();
/** How many letters differ, counted only up to `max`. */
function apart(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i), before = null;
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) { next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); if (before && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1); }
    if (Math.min(...next) > max) return max + 1; before = row; row = next;
  }
  return row[b.length];
}
/** 0 this word (or its plural), 0.1 the word starts like this, 1.5 it stands inside the word, 3 it is a typing mistake away, Infinity no match. */
function near(token, words) {
  let best = Infinity;
  words.forEach((w, i) => {
    if (w.startsWith(token)) best = Math.min(best, (i ? 0.4 : 0) + (w.length < token.length + 3 ? 0 : 0.1));
    else if (token.length > 2 && w.includes(token)) best = Math.min(best, 1.5 + (i ? 0.2 : 0));
    else if (token.length > 3) { const max = token.length > 7 ? 2 : 1; for (const l of [0, 1, -1]) { const n = apart(token, w.slice(0, token.length + l), max); if (n <= max) best = Math.min(best, 2.5 + n * 0.5 + (i ? 0.2 : 0)); } }
  });
  return best;
}

let list = null, made = '';
/** Everything you can pick: { id, k (food) or x (dish), cat, name }. Dishes are 'dish' or 'out', foods their shop section. */
export function entries() {
  if (list && made === lang()) return list;
  made = lang();
  const make = (id, name, cat, alias, more) => { const own = tr(name), others = [name, ...(W[name] || [])].filter((n) => n !== own); return { id, name, cat, own: fold(own).split(' '), others: others.map((n) => fold(n).split(' ')), alias: fold(alias || '').split(' ').filter(Boolean), size: own.length, ...more }; };
  list = [...FOOD_KEYS.map(food).filter((f) => !f.cooked).map((f) => make(`f:${f.k}`, f.name, SECTIONS[f.sec], DB[f.k]?.[13] || ALIAS[f.k], { k: f.k, pic: f.pic })), ...ALL.map((x) => make(`d:${x.id}`, x.name, x.kind === 'out' ? 'out' : 'dish', '', { x, pic: x.pic }))];
  return list;
}
export const entry = (id) => entries().find((e) => e.id === id);
/** The best matches first. `ok` says which entries may be found at all. */
export function find(text, ok = () => true, max = 40) {
  const tokens = fold(text).split(' ').filter(Boolean); if (!tokens.length) return [];
  const hits = [];
  for (const e of entries()) {
    if (!ok(e)) continue;
    let sum = 0;
    for (const t of tokens) sum += Math.min(near(t, e.own), ...e.alias.map((w) => 0.3 + near(t, [w])), ...e.others.map((w) => 1 + near(t, w)));
    if (sum < Infinity) hits.push({ e, s: sum / tokens.length + e.size / 200 + (e.x ? 0.3 : 0) });
  }
  hits.sort((a, b) => a.s - b.s);
  const sure = hits.filter((h) => h.s < 2.4); // guesses at typing mistakes only when little else fits
  return (sure.length > 2 ? sure : hits).slice(0, max).map((h) => h.e);
}

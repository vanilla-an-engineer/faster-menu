// Finds meals that fit: for the rest of a day that went differently, and for meals whose food comes later than planned.
import { state } from './store.js';
import * as L from './logic.js';
import { COOK, MEAL_SLOTS } from './data-food.js';
import { ALL } from './data-swaps.js';
import { BOX } from './nutrition.js';
import * as S from './stock.js';
import { cookReal, tripReal } from './shift.js';
import { eatenOn, goal, meal, mealUse, sideOf, setSwap, swapMeal, taskUse, valueOf } from './meals.js';
import { today } from './ui.js';

const KINDS = [['breakfast'], ['snack', 'shake'], ['lunch'], ['snack', 'shake'], ['dinner']];
const useOf = (x) => x.use || S.usesOf(x.ing), counts = (k) => S.food(k).unit !== 'has'; // salt and spices never stop a meal
/** What is at home, to be used up step by step while looking ahead. */
function pantry() {
  const { home } = state, left = { ...home.have }, on = (k, date) => (S.isOld(home, k, date) ? 0 : left[k] || 0);
  return { on, can: (uses, date) => Object.entries(uses).every(([k, n]) => !counts(k) || on(k, date) >= n), take: (uses) => { for (const [k, n] of Object.entries(uses)) if (counts(k)) left[k] = Math.max(0, (left[k] || 0) - n); } };
}
/** Meals for a slot that can be made from what is there, closest in calories and protein first. */
function choices(i, date, p, like, not = []) {
  const v = valueOf(like), far = (x) => { const y = valueOf(x); return Math.abs(y.kcal - v.kcal) / 100 + Math.abs(y.protein - v.protein) / 10; };
  const boxes = i === 2 || i === 4 ? Object.keys(BOX).filter((k) => p.on(k, date) >= 1).map((k) => swapMeal(`box:${k}`)) : [];
  return [...boxes, ...ALL.filter((x) => KINDS[i].includes(x.kind))].filter((x) => x.short !== like.short && !not.includes(x.id) && p.can(useOf(x), date)).sort((a, b) => far(a) - far(b));
}

/* ---------- the rest of today ---------- */
const nearGoal = (v, g) => { const d = v.kcal - g.kcal; return (d > 0 ? d / 100 : -d / 150) + Math.max(0, g.protein - 10 - v.protein) / 12; };
const sign = (date) => { const e = eatenOn(date); return [date, e.kcal, (state.extra[date] || []).length, Object.entries(state.swap[date] || {}).filter(([, s]) => s.skip && !s.fit).map(([i]) => i)].join('|'); };
/** What to change in the meals still to come when a day went differently, or null: { over, protein, big, list: [{ i, from, to, change }] }.
 *  Snacks change first, then the side dish of a meal. Cooked food is always eaten, and dinner is never dropped. */
export function fitDay(date) {
  const swaps = state.swap[date] || {}, eaten = state.meals[date] || {}, extra = state.extra[date] || [];
  if (state.fit === sign(date) || !(extra.length || Object.keys(swaps).length)) return null;
  const g = goal(), base = eatenOn(date), d = L.dow(date), slots = MEAL_SLOTS.map((_, i) => i).filter((i) => !eaten[i]), open = slots.filter((i) => !meal(d, i, date).skip);
  // food that is kept for the meals up to the next day's end is not offered
  const p = pantry(); for (const i of open) if (i === 0 || i === 2 || i === 4) p.take(mealUse(d, i, date)); const next = L.addDays(date, 1); MEAL_SLOTS.forEach((_, i) => p.take(mealUse(L.dow(next), i, next)));
  const now = open.reduce((a, i) => { const v = valueOf(meal(d, i, date)); return { kcal: a.kcal + v.kcal, protein: a.protein + v.protein }; }, base), over = now.kcal - g.kcal, short = g.protein - now.protein;
  if (over < 120 && over > -200 && short < 25) return null;
  const options = slots.map((i) => {
    const x = meal(d, i, date), v = valueOf(x), old = swaps[i] || {}, stay = { cost: 0, v: x.skip ? { kcal: 0, protein: 0 } : v }, out = [stay], put = (cost, w, change, to) => out.push({ cost, v: w, i, from: x, to, change });
    const snacks = () => choices(i, date, p, x).slice(0, 14);
    if (x.skip) { if (over < -200 && !old.fit) for (const y of choices(1, date, p, x).slice(0, 8)) put(0.8, valueOf(y), { alt: y.id }, y); return out; }
    if (i === 1 || i === 3) { if (over > 0) put(0.7, { kcal: 0, protein: 0 }, { skip: 1, fit: 1 }); for (const y of snacks()) put(0.6, valueOf(y), { alt: y.id }, y); return out; }
    if (i === 0) return out;
    const side = !old.own && old.less === undefined && sideOf(x);
    if (side && over > 0) for (const [less, cost] of side.kcal >= 150 ? [[0.5, 0.5], [0, 0.8]] : [[0, 0.7]]) put(cost, { kcal: Math.round(v.kcal - side.kcal * (1 - less)), protein: Math.round(v.protein - side.protein * (1 - less)) }, { ...old, less }, meal(d, i, date, { ...old, less }));
    if (S.lacking(state.home, mealUse(d, i, date), date).some(counts) && !Object.keys(mealUse(d, i, date)).some((k) => S.food(k).cooked)) for (const y of choices(i, date, p, x).slice(0, 6)) put(1.2, valueOf(y), { alt: y.id }, y);
    return out;
  });
  let best = null; const walk = (n, v, cost, list) => {
    if (n === options.length) { const s = nearGoal(v, g) + cost; if (!best || s < best.s - 1e-9) best = { s, v, list }; return; }
    for (const o of options[n]) walk(n + 1, { kcal: v.kcal + o.v.kcal, protein: v.protein + o.v.protein }, cost + o.cost, o.change ? [...list, o] : list);
  };
  walk(0, { kcal: base.kcal, protein: base.protein }, 0, []);
  if (!best?.list.length || nearGoal(now, g) - best.s < 0.6) return null;
  return { over, short, after: best.v.kcal - g.kcal, list: best.list };
}
export function useFit(date) { const f = fitDay(date); if (!f) return null; for (const x of f.list) setSwap(date, x.i, x.change); state.fit = sign(date); return f; }
export const leaveFit = (date) => { state.fit = sign(date); };

/* ---------- food that comes later ---------- */
const windowOf = (trip, date) => (trip === 'sun' ? [1, 2, 3] : [0, 1, 2, 3, 4]).flatMap((n) => [0, 1, 2, 3, 4].filter((i) => (trip === 'sun' ? n < 3 || i < 4 : n || i === 4)).map((i) => [L.addDays(date, n), i]));
/** Meals that miss their food when a trip happens on `shop` and its cooking on `cook`: { list: [{ date, i, x, old, swap }], rice }. */
export function gaps(trip, date, shop, cook) {
  const p = pantry(), now = today(), out = [], used = []; let rice = false;
  for (const [day, i] of windowOf(trip, date)) {
    if (day < now || state.meals[day]?.[i]) continue;
    const x = meal(L.dow(day), i, day); if (x.skip) continue;
    const later = (r) => r > day || (r === day && i < 4), uses = mealUse(L.dow(day), i, day), all = {}; let miss = false, old = false;
    for (const [k, n] of Object.entries(uses)) {
      if (!S.food(k).cooked || p.on(k, day) >= n) { S.add(all, { [k]: n }); continue; }
      const m = S.makerOf(k, day); if (!m) continue;
      if (COOK[m.s].fresh) S.add(all, taskUse(m.s, COOK[m.s].tasks.find((t) => t.id === m.t)));
      else if (m.s === trip && m.date === date && !state.home.log[S.cookSrc(m.s, m.date, m.t)]) { if (later(cook)) miss = true; else if (L.daysBetween(cook, day) > S.food(k).keep) { if (k === 'c_rice') rice = true; else old = true; } }
    }
    if (later(shop) && !p.can(all, day)) miss = true;
    if (!miss && !old) { p.take(all); continue; }
    const swap = choices(i, day, p, x, used)[0]; if (swap) { p.take(useOf(swap)); used.push(swap.id); }
    out.push({ date: day, i, x, old: old && !miss, swap });
  }
  return { list: out, rice };
}
/** Fresh meat a cooking session needs. */
const meat = (s) => COOK[s].tasks.flatMap((t) => (t.pack ? [] : Object.keys(taskUse(s, t)))).filter((k) => S.food(k).sec === 1 && k !== 'porkten'); // the pork waits in the freezer
const NEXT = { sun: ['wed', 3], wed: ['sun', 4] }, BEFORE = { sun: ['wed', -4], wed: ['sun', -3] };
/** Why something cannot happen on a day, or ''. kind: 'shop' or 'cook'. */
export function blocked(kind, s, date, to, { bought, cooked }) {
  const day = ([t, n]) => tripReal(t, L.addDays(date, n)), shop = tripReal(s, date), cook = cookReal(s, date);
  if (kind === 'shop') {
    if (to >= day(NEXT[s]) || (to <= day(BEFORE[s]) && L.addDays(date, BEFORE[s][1]) >= L.addDays(state.start, -1))) return 'The other shopping is on that day.';
    const late = cook > to ? cook : to, fresh = Object.keys(COOK).filter((k) => COOK[k].fresh).map((k) => [k, L.addDays(date, (COOK[k].day - L.dow(date) + 7) % 7 || 7)]).filter(([, d]) => d > date && d <= day(NEXT[s]));
    if (!cooked && meat(s).some((k) => L.daysBetween(to, late) > S.food(k).keep)) return 'The meat would be too old.';
    return fresh.some(([k, d]) => d > to && meat(k).some((f) => L.daysBetween(to, d) > S.food(f).keep)) ? 'The meat would be too old.' : '';
  }
  if (!bought && to < shop) return 'You only shop after that.';
  return meat(s).some((k) => S.has(state.home, k) > 0 && state.home.at[k] && L.daysBetween(state.home.at[k], to) > S.food(k).keep) ? 'The meat would be too old.' : '';
}

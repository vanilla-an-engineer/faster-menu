// What you eat on a day: the plan, your edits, swaps and extra food. Ticking things here also moves the home stock.
import { state } from './store.js';
import * as L from './logic.js';
import { COOK, MENU, SHORT, TRIPS } from './data-food.js';
import { MEAL_PICS, TASK_PICS, picFor } from './pics.js';
import { ALL, swapById } from './data-swaps.js';
import { BOX, GOAL, nutrition } from './nutrition.js';
import * as S from './stock.js';
import { cookReal, tripReal } from './shift.js';
import { tr } from './lang.js';
import { today } from './ui.js';

/* ---------- lookups (your changes win over the built-in plan) ---------- */
function planned(d, i) {
  const k = `${d}-${i}`, e = state.mealEdits[k], own = e && e.name !== MENU[d][i].name; // renamed: find a picture for the new name
  return { ...MENU[d][i], short: own ? e.name : SHORT[d][i][0], det: e ? '' : SHORT[d][i][1], pic: own ? picFor(e.name) || e.ing.map(picFor).find(Boolean) || '' : MEAL_PICS[d][i], ...(e || {}), ...(own ? { from: undefined } : { whole: S.WHOLE[k] }) };
}
/** A swap by its id. "box:c_chilli" is a portion waiting in the fridge. */
export function swapMeal(id) {
  if (id.startsWith('box:')) { const k = id.slice(4), f = S.food(k); return BOX[k] && { id, name: f.name, short: f.name, pic: f.pic, ing: [], use: { [k]: 1 }, value: BOX[k], steps: ['Reheat until steaming hot.'] }; }
  return swapById(id);
}
const SIDES = { rice: 'rice', c_rice: 'rice', potato: 'potato', c_potato: 'potato', c_wedges: 'potato', pasta: 'pasta', noodles: 'noodles', rye: 'rye', pita: 'pita' };
/** The side dish of a meal: { lines, name, kcal, protein }, or null. Not for dishes cooked in one pan. */
export function sideOf(x) {
  if (x.whole || x.use || !x.ing?.length) return null;
  const side = (l) => Object.keys(S.lineUse(l)).map((k) => SIDES[k]).find(Boolean), lines = x.ing.filter(side); if (!lines.length || lines.length === x.ing.length) return null;
  const { kcal, protein } = nutrition(lines); return { lines, name: S.food(side(lines[0])).name, kcal, protein };
}
/** A meal with only part of its side dish: 0.5 or 0. */
function lessSide(x, less) {
  const s = sideOf(x); if (!s) return x; const v = valueOf(x), use = S.usesOf(x.ing.filter((l) => !s.lines.includes(l)));
  if (less) for (const [k, n] of Object.entries(S.usesOf(s.lines))) use[k] = S.food(k).unit === 'has' ? 1 : (use[k] || 0) + n * less;
  return { ...x, less, use, ing: less ? x.ing : x.ing.filter((l) => !s.lines.includes(l)), kcal: Math.round(v.kcal - s.kcal * (1 - less)), protein: Math.round(v.protein - s.protein * (1 - less)), det: tr(less ? 'Half the side: {x}' : 'No side: {x}', { x: tr(s.name) }), changed: true };
}
/** The meal in a slot (day 0-6, meal 0-4). With a date, changes for that one day count too; `as` tries out another change. */
export function meal(d, i, date, as) {
  const o = as || (date && state.swap[date]?.[i]), week = state.weekly[`${d}-${i}`];
  if (o?.own) return { ...o.own, short: o.own.name, det: '', pic: picFor(o.own.name) || (o.own.ing || []).map(picFor).find(Boolean) || '', ing: o.own.ing || [], steps: [], changed: true };
  const alt = !o?.plan && swapMeal(o?.alt || week || '');
  const y = alt ? { ...alt, det: '', from: undefined, changed: true } : planned(d, i), x = o?.less === undefined ? y : lessSide(y, o.less);
  return o?.skip ? { ...x, skip: true, changed: true } : o ? { ...x, changed: true } : x;
}
export const mealUse = (d, i, date) => { const x = meal(d, i, date); return x.skip ? {} : x.use || x.whole || S.usesOf(x.ing); };
/** Typed numbers win, the rest is worked out from the ingredients. */
export const valueOf = (x) => { const n = nutrition(x.value || x.ing), typed = x.kcal != null; return { kcal: x.kcal ?? n.kcal, protein: x.protein ?? n.protein, sure: typed || (n.sure && (x.value || x.ing || []).length > 0) }; };
export const task = (s, t) => ({ ...t, pic: TASK_PICS[`${s}.${t.id}`] || '', ...(state.cook.edits[`${s}.${t.id}`] || {}) });
export const taskUse = (s, t) => S.usesOf(task(s, t).need);
export const listed = (trip) => TRIPS[trip].items.filter((x) => !state.shop.removed[x.id]).map((x) => { const y = { ...x, ...(state.shop.edits[x.id] || {}) }; return { ...y, f: S.keyOf(y.name, y.qty) }; });
export const ctx = () => ({ home: state.home, start: state.start, today: today(), items: listed, mealUse, taskUse, tripReal, cookReal });
export const tracking = () => Object.keys(state.home.log).some((s) => s.startsWith('shop:')); // nothing is called missing before the first shop

/* ---------- booking ---------- */
const minus = (uses) => Object.fromEntries(Object.entries(uses).filter(([k]) => S.food(k).unit !== 'has').map(([k, n]) => [k, -n]));
export const bookTask = (s, t, date, extra, src = S.cookSrc(s, date, t.id)) => S.book(state.home, src, task(s, t).title, { ...minus(taskUse(s, t)), ...S.MAKES[`${s}.${t.id}`] }, date, extra);
/** Eating from a box that was never ticked as cooked means it was cooked, so book that first. */
function bookMeal(date, i) {
  const d = L.dow(date), uses = mealUse(d, i, date), autos = [];
  for (const [k, n] of Object.entries(uses)) {
    const m = S.food(k).cooked && S.has(state.home, k) < n && S.makerOf(k, date); if (!m || (state.start && m.date < L.addDays(state.start, -1))) continue;
    const src = S.cookSrc(m.s, m.date, m.t); if (state.home.log[src]) continue;
    const real = cookReal(m.s, m.date); bookTask(m.s, COOK[m.s].tasks.find((t) => t.id === m.t), real < date ? real : date, { auto: 1 }, src); autos.push(src);
  }
  S.book(state.home, S.mealSrc(date, i), meal(d, i, date).short, minus(uses), date, autos.length ? { autos } : {});
}
function unbookMeal(date, i) {
  const src = S.mealSrc(date, i), { autos = [] } = state.home.log[src] || {}; S.unbook(state.home, src);
  // take the cooking back too, unless another meal already ate from the same boxes
  for (const a of autos) { const e = state.home.log[a]; if (e?.auto && Object.entries(e.d).every(([k, n]) => n < 0 || S.has(state.home, k) >= n)) S.unbook(state.home, a); }
}
/** Nothing can be eaten on a day that has not come yet. */
export const isAhead = (date) => date > today();
export function setEaten(date, i, on) {
  if (on && isAhead(date)) return;
  const m = (state.meals[date] ||= {}), x = meal(L.dow(date), i, date); if (!!m[i] === !!on || (on && x.skip)) return;
  if (on) { const { kcal, protein } = valueOf(x); m[i] = { kcal, protein }; bookMeal(date, i); } else { delete m[i]; unbookMeal(date, i); }
}
/** Changes one meal on one date: { alt }, { own }, { skip } or { plan }; null goes back to normal. */
export function setSwap(date, i, change) {
  setEaten(date, i, false);
  const s = (state.swap[date] ||= {}); if (change) s[i] = change; else delete s[i];
  if (!Object.keys(s).length) delete state.swap[date];
}
export function addExtra(date, x) { if (isAhead(date)) return; (state.extra[date] ||= []).push(x); S.book(state.home, `extra:${x.id}`, x.name, minus(S.usesOf(x.ing)), date); }
export function delExtra(date, id) { state.extra[date] = (state.extra[date] || []).filter((x) => x.id !== id); if (!state.extra[date].length) delete state.extra[date]; S.unbook(state.home, `extra:${id}`); }

/** Earlier versions let you tick meals of days to come. Takes these ticks back once, and the food with them. */
export function tidyFuture() {
  if (state.v >= 2) return; const last = [today(), L.iso(new Date())].sort().at(-1); state.v = 2;
  for (const date of Object.keys(state.meals)) if (date > last) { for (const i of Object.keys(state.meals[date])) setEaten(date, +i, false); delete state.meals[date]; }
  for (const date of Object.keys(state.extra)) if (date > last) for (const x of [...state.extra[date]]) delExtra(date, x.id);
  for (const date of Object.keys(state.thaw)) if (date > last) delete state.thaw[date];
}

/* ---------- numbers ---------- */
export const goal = () => ({ kcal: state.eatMore ? GOAL.more : GOAL.kcal, protein: GOAL.protein });
/** What was eaten on a day: { kcal, protein, meals }. */
export function eatenOn(date) {
  const o = { kcal: 0, protein: 0, meals: 0 }, plus = (v) => { o.kcal += v.kcal || 0; o.protein += v.protein || 0; };
  for (const [i, v] of Object.entries(state.meals[date] || {})) if (v) { o.meals++; plus(v === true ? valueOf(meal(L.dow(date), +i, date)) : v); }
  for (const x of state.extra[date] || []) plus(valueOf(x));
  return o;
}
/** Food at home that is not enough for a meal today, before it is eaten or cooked. */
export function checkMeal(d, i, date) {
  if (date !== today() || state.meals[date]?.[i] || !tracking() || (state.start && date < state.start)) return false;
  const x = meal(d, i, date), k = x.whole && Object.keys(x.whole)[0], m = k && S.makerOf(k, date);
  return !x.skip && !(m && state.home.log[S.cookSrc(m.s, m.date, m.t)]);
}
/** Swaps for a slot, the closest in calories and protein first; what you have at home counts for a lot. */
export function swapsFor(d, i, date) {
  const now = meal(d, i, date), base = valueOf(planned(d, i)), kinds = i === 0 ? ['breakfast'] : i === 2 ? ['lunch'] : i === 4 ? ['dinner'] : ['shake', 'snack'], t = today();
  const miss = (x) => (tracking() ? S.lacking(state.home, S.usesOf(x.ing), date || t).length : 0);
  const score = (x) => { const v = valueOf(x); return Math.abs(v.kcal - base.kcal) / 100 + Math.abs(v.protein - base.protein) / 10 + (date ? miss(x) * 0.8 : 0); };
  const boxes = date && (i === 2 || i === 4) ? Object.keys(BOX).filter((k) => S.usable(state.home, k, date) >= 1 && !planned(d, i).ing.some((l) => S.lineUse(l)[k])).map((k) => swapMeal(`box:${k}`)) : [];
  const pool = ALL.filter((x) => kinds.includes(x.kind) && x.short !== now.short && x.short !== planned(d, i).short);
  return [...boxes.slice(0, 2), ...pool.sort((a, b) => score(a) - score(b)).slice(0, 4)].map((x) => ({ ...x, miss: miss(x) }));
}
export const cookNeeded = (s, date, t) => t.pack || S.cookingNeeded(ctx(), COOK[s].fresh ? L.addDays(date, -1) : date).has(S.cookSrc(s, date, t.id));

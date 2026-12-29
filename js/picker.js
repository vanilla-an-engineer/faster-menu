// Adding from the food database: type a few letters, tap a suggestion, set the amount.
// Every place that adds food uses this one sheet, so nothing has to be typed by hand. Own food is a setting (state.own).
import { state } from './store.js';
import * as S from './stock.js';
import { SECTIONS } from './data-food.js';
import { macros, nutrition } from './nutrition.js';
import { entries, entry, find } from './search.js';
import { valueOf } from './meals.js';
import { picFor, splitFoods } from './pics.js';
import { $, actions, breakWords, esc, hero, icon, ings, inputs, num, pic, sheet, toast } from './ui.js';
import { dec, tr } from './lang.js';

// { title, act, foods, dishes, out, portions, foot(e), done(e, n, form), own(text) }; q what is typed, cat the chosen group, sel the open entry
let P = null;
const OTHER = SECTIONS.at(-1), ok = (e) => (e.k ? P.foods : e.cat === 'out' ? P.out : P.dishes) && (!P.cat || e.cat === P.cat);
const LABEL = { dish: 'Dishes', out: 'Eating out' };
// in the shop foods come first, for a meal the dishes
const cats = () => { const meals = [...(P.dishes ? ['dish'] : []), ...(P.out ? ['out'] : [])], food = P.foods ? SECTIONS.filter((s) => s !== OTHER) : []; return P.shop ? [...food, ...meals] : [...meals, ...food]; };
/** The suggestions are the same everywhere. opts: see above. */
export function pick(opts) { P = { foods: true, q: '', cat: '', sel: '', ...opts }; list(); $('#sheet .search').focus({ preventScroll: true }); }

const lazy = (k) => pic(k).replace('decoding="sync"', 'loading="lazy" decoding="async"');
function sub(e) {
  if (e.x) { const v = valueOf(e.x); return `${v.kcal} ${tr('kcal')} · ${tr('{n} g protein', { n: v.protein })}`; }
  const f = S.food(e.k); if (f.unit === 'has') return tr(e.cat);
  const m = macros(e.k, f.unit === 'g' || f.unit === 'ml' ? 100 : 1), per = f.unit === 'g' || f.unit === 'ml' ? `100 ${tr(f.unit)}` : f.unit ? `1 ${S.unitWord(f.unit, 1)}` : tr('piece');
  return m.kcal || m.protein ? `${tr('{n} kcal per {x}', { n: Math.round(m.kcal), x: per })} · ${tr('{n} g protein', { n: Math.round(m.protein * 10) / 10 })}` : tr(e.cat);
}
const row = (e) => { const n = e.k ? S.has(state.home, e.k) : 0; return `<div class="row"><button type="button" class="hit" data-a="pick-it" data-id="${e.id}">${lazy(e.pic)}<span class="txt"><span class="t">${esc(tr(e.name))}</span><span class="s">${esc(sub(e))}</span></span>${n ? `<span class="q home">${icon('home')}${S.food(e.k).unit === 'has' ? '' : S.fmt(e.k, n)}</span>` : ''}</button></div>`; };
const group = (name, l) => (l.length ? `<h3>${tr(name)}</h3>${l.map(row).join('')}` : '');
function rows() {
  const own = P.own && state.own && P.q.trim() ? `<div class="row"><button type="button" class="hit add" data-a="pick-own">${icon('plus')}<span class="t">${tr('Add “{x}” yourself', { x: esc(P.q.trim()) })}</span></button></div>` : '';
  if (P.q.trim()) { const l = find(P.q, ok); return l.map(row).join('') + (l.length ? '' : `<p class="note">${tr('Nothing found')}${P.own && !state.own ? `<br>${tr('You can allow your own entries in Settings.')}` : ''}</p>`) + own; }
  const all = entries().filter(ok); if (P.cat) return all.map(row).join('');
  const last = (state.recent || []).map(entry).filter((e) => e && ok(e)).slice(0, 6);
  return group('Last used', last) + cats().map((c) => group(LABEL[c] || c, all.filter((e) => e.cat === c))).join('');
}
const chips = () => cats().map((c) => `<button type="button" class="pill" aria-pressed="${P.cat === c}" data-a="pick-cat" data-cat="${c}">${tr(LABEL[c] || c)}</button>`).join('');
function list() {
  P.sel = '';
  sheet(`<div class="find"><h2>${P.title}</h2><input class="search" type="search" data-l="pick-q" value="${esc(P.q)}" placeholder="${tr(P.foods ? P.dishes ? 'Search foods and dishes' : 'Search foods' : 'Search dishes')}" aria-label="${tr('Search')}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"><nav class="chips">${chips()}</nav></div><div class="picks">${rows()}</div>`, submit, 'tall');
}
const redraw = () => { const p = $('#sheet .picks'); p.innerHTML = rows(); breakWords(p); p.scrollTop = 0; };
inputs['pick-q'] = (el) => { P.q = el.value; redraw(); };
actions['pick-cat'] = (d, el) => { P.cat = P.cat === d.cat ? '' : d.cat; for (const b of el.parentElement.children) b.setAttribute('aria-pressed', b.dataset.cat === P.cat); redraw(); };
actions['pick-own'] = () => P.own(P.q.trim());
actions['pick-back'] = () => { if (P.back) return P.back(); list(); };

/* ---------- one food or dish: how much? ---------- */
const numbers = (v) => `<div class="macros" data-macros>${[['kcal', 'kcal'], ['protein', 'protein'], ['carbs', 'carbs'], ['fat', 'fat']].map(([k, l]) => (v[k] === undefined ? '' : `<span><b>${Math.round(v[k])}${k === 'kcal' ? '' : ` ${tr('g')}`}</b>${tr(l)}</span>`)).join('')}</div>`;
const worth = (e, n) => { if (e.k) return macros(e.k, n); const v = valueOf(e.x), t = e.x.kcal === undefined ? nutrition(e.x.ing) : {}; return { kcal: v.kcal * n, protein: v.protein * n, ...(t.carbs === undefined ? {} : { carbs: t.carbs * n, fat: t.fat * n }) }; };
const stepSize = (e, n) => { if (!e.k) return 0.5; const { unit } = S.food(e.k); return unit === 'g' || unit === 'ml' ? (n < 50 ? 5 : n < 100 ? 10 : n < 500 ? 50 : 100) : 1; };
function sizes(e, n) {
  if (!e.k) return [0.5, 1, 1.5, 2];
  const f = S.food(e.k); if (f.unit !== 'g' && f.unit !== 'ml') return f.pack ? [f.pack, f.pack * 2] : [];
  return P.shop ? S.sizesFor(e.k, f.pack || f.each) : [...new Set([0.5, 1, 1.5, 2].map((x) => Math.round(f.use * x)))];
}
const show = (e, n) => (e.k ? S.fmt(e.k, n) : `${dec(n).replace(/^0[.,]5$/, '½').replace(/[.,]5$/, '½')}×`);
/** Opens the amount for an entry; also used to change an amount that is already there. */
export function amountSheet(e, n, opts) { if (opts) P = { foods: true, q: '', cat: '', ...opts }; detail(e, n); }
function detail(e, n) {
  P.sel = e.id;
  const f = e.k && S.food(e.k), has = f && f.unit === 'has', ask = !has && (e.k || P.portions);
  n ??= has ? 1 : !f ? 1 : P.shop ? f.pack || (f.unit === 'g' || f.unit === 'ml' ? f.each : f.use) : f.use;
  const l = ask ? sizes(e, n) : [];
  sheet(`<button type="button" class="ib close left" data-a="pick-back" aria-label="${tr('Back')}">${icon('back')}</button>${hero(e.pic)}<h2>${esc(tr(e.name))}</h2>${has ? '' : numbers(worth(e, n))}
    ${ask ? `<div class="stepper"><button type="button" class="ib" data-a="pick-n" data-by="-1" aria-label="${tr('Less')}">${icon('minus')}</button><label><input name="n" data-l="pick-n" inputmode="decimal" autocomplete="off" value="${dec(n)}" aria-label="${tr('Amount')}"><span data-unit>${unitName(e, n)}</span></label><button type="button" class="ib" data-a="pick-n" data-by="1" aria-label="${tr('More')}">${icon('plus')}</button></div>` : ''}
    ${l.length ? `<div class="sizes">${l.map((x) => `<button type="button" class="pill" data-a="pick-n" data-n="${x}" aria-pressed="${x === n}">${show(e, x)}</button>`).join('')}</div>` : ''}
    ${P.foot?.(e) || ''}<button class="btn">${tr(P.act || 'Add')}</button>${P.del ? `<button type="button" class="btn text danger" data-a="pick-del">${tr('Remove')}</button>` : ''}
    ${e.x?.ing.length ? `<h3>${tr('Ingredients')}</h3>${ings(splitFoods(e.x.ing).map((t) => [picFor(t), t, false]))}` : ''}`, submit);
}
const unitName = (e, n) => { const u = e.k ? S.food(e.k).unit : 'portion'; return u === 'g' || u === 'ml' ? tr(u) : u ? S.unitWord(u, n) : tr('{n:piece/pieces}', { n }); };
function amountIs(n) {
  const e = entry(P.sel), d = $('#sheet'), m = $('[data-macros]', d), u = $('[data-unit]', d); if (u && n !== null) u.textContent = unitName(e, n); if (m && n !== null) m.outerHTML = numbers(worth(e, n));
  for (const b of d.querySelectorAll('.sizes .pill')) b.setAttribute('aria-pressed', +b.dataset.n === n);
}
actions['pick-it'] = (d) => detail(entry(d.id));
actions['pick-n'] = (d) => { const e = entry(P.sel), i = $('#sheet [name="n"]'), was = num(i.value) || 0, by = d.by && (+d.by > 0 ? stepSize(e, was) : -stepSize(e, was - 0.01)), n = Math.max(0, Math.round((d.n ? +d.n : was + by) * 100) / 100); i.value = dec(n); amountIs(n); };
inputs['pick-n'] = (el) => amountIs(num(el.value));
actions['pick-del'] = () => P.del();
function submit(f) {
  if (!P.sel) { document.activeElement?.blur(); return false; } // the search key of the keyboard
  const e = entry(P.sel), n = f.n === undefined ? 1 : num(f.n);
  if (n === null || n <= 0 || n > 1e5) { toast('Check that number'); return false; }
  state.recent = [e.id, ...(state.recent || []).filter((x) => x !== e.id)].slice(0, 12);
  return P.done(e, n, f);
}

/* ---------- a list of ingredients ---------- */
let E = null; // { title, lines, save(lines), text() for typing it all by hand }
export function editLines(opts) { E = opts; lines(); }
function lines() {
  sheet(`<h2>${E.title}</h2>${E.lines.map((t, i) => { const x = S.lineFood(t), [name, amt] = x ? [tr(S.food(x.k).name), S.food(x.k).unit === 'has' ? '' : S.fmt(x.k, x.n)] : [tr(t), ''], inner = `${pic(picFor(t))}<span class="t">${esc(name)}</span>${amt ? `<span class="q">${amt}</span>` : ''}`;
    return `<div class="row">${x && amt ? `<button type="button" class="hit" data-a="line" data-i="${i}">${inner}</button>` : `<span class="hit">${inner}</span>`}<button type="button" class="ib" data-a="line-del" data-i="${i}" aria-label="${tr('Remove {x}', { x: esc(name) })}">${icon('x')}</button></div>`; }).join('')}
    <div class="row"><button type="button" class="hit add" data-a="line-add">${icon('plus')}<span class="t">${tr('Add food')}</span></button></div>
    <p class="note under">${tr('The shopping list follows the ingredients.')}</p><button class="btn">${tr('Save')}</button>${state.own && E.text ? `<button type="button" class="btn text" data-a="line-text">${tr('Edit as text')}</button>` : ''}${E.extra || ''}`, () => E.save(E.lines));
}
actions['line-del'] = (d) => { E.lines.splice(+d.i, 1); lines(); };
actions['line-text'] = () => E.text();
actions['line-add'] = () => pick({ title: tr('Add food'), done: (e, n) => {
  const i = E.lines.findIndex((t) => S.lineFood(t)?.k === e.k), was = i >= 0 && S.food(e.k).unit !== 'has' ? S.lineFood(E.lines[i]).n : 0;
  if (i >= 0) E.lines[i] = S.line(e.k, was + n); else E.lines.push(S.line(e.k, n)); lines(); return false;
} });
actions.line = (d) => { const x = S.lineFood(E.lines[d.i]); amountSheet(entry(`f:${x.k}`), x.n, { act: 'Done', back: lines, done: (e, n) => { E.lines[d.i] = S.line(x.k, n); lines(); return false; } }); };

import { state, save } from './store.js';
import * as L from './logic.js';
import { DAYS, MEAL_SLOTS, PORTIONS, SECTIONS, TRIPS, COOK, TIMES, SAFETY } from './data-food.js';
import { moveOf } from './views-move.js';
import { actions, tick, bigCard, changes, inputs, area, bar, commit, confirmSheet, esc, field, fmtDay, fmtShort, head, hero, ib, icon, ings, linkRow, lines, menus, moreBtn, num, pic, picBtn, seg, select, sheet, splitStep, stepList, stepRow, doneRow, strip, today, toast, uid } from './ui.js';
import { isPhoto, picFor, splitFoods } from './pics.js';
import * as S from './stock.js';
import { ALL } from './data-swaps.js';
import { macros } from './nutrition.js';
import { amounts, amountSheet, editLines, pick } from './picker.js';
import { entry } from './search.js';
import { busy, half, wheel } from './wheel.js';
import { addExtra, bookTask, checkMeal, cookNeeded, ctx, delExtra, isAhead, listed, meal, setEaten, setSwap, swapsFor, swapMeal, task, tracking, valueOf } from './meals.js';
import { cookReal, nextTrip, sessionDay, tripDay, tripReal } from './shift.js';
import { back, dayTop, dec, locale, tr, trStep, upper } from './lang.js';

const edit = { shop: false, cook: false, item: '', step: null };   // pencil in the header switches a page to editing
export const leaveEdit = () => { edit.shop = edit.cook = edit.past = edit.peek = false; edit.item = edit.dish = ''; edit.step = null; };
actions['edit-mode'] = (d) => { edit[d.k] = !edit[d.k]; commit(); };

export const foods = (list, check) => splitFoods(list).map((x) => [picFor(x), x, !!check && S.lacking(state.home, S.lineUse(x), today()).length > 0]);

const cookKey = (s, date) => `${s}:${sessionDay(s, date)}`;
export function cookCount(s, date) {
  const ticks = state.cook.ticks[cookKey(s, date)] || {};
  let n = 0, total = 0; const open = [];
  for (const t of COOK[s].tasks) if (cookNeeded(s, cookKey(s, date).split(':')[1], t)) { const x = task(s, t), did = x.steps.filter((_, i) => ticks[`${t.id}${i}`]).length; total += x.steps.length; n += did; if (did < x.steps.length) open.push(x); }
  return { n, total, open };
}
const keptKey = (x) => x.key || S.keyOf(x.name) || `n:${x.name.toLowerCase()}`; // things you always want at home
/** The list for one trip: what the plan needs minus what is at home, plus your own items.
 *  `cov` marks food you do not have to buy, `n` is the amount in the food's own unit. */
export function shopItems(trip, key) {
  const { edits, removed, custom } = state.shop, { log } = state.home, pre = `shop:${key}:`, plan = S.shopping(ctx(), trip, key.split(':')[1]);
  const amt = (x) => { const a = S.amount(x.qty); return a ? S.toUnits(x.f, a.lo, a.u) : S.food(x.f).unit === 'has' ? 1 : S.food(x.f).pack || S.food(x.f).use; };
  const base = listed(trip).map((x) => { if (!plan.inPlan(x.f)) return { ...x, n: amt(x) }; const r = plan.of[x.f]; const last = S.food(x.f).pack && state.sizes[x.f]; return r?.buy ? { ...x, n: last >= r.need - r.have ? last : S.buyAmount(x.f, r.need, r.have, amt(x)) } : { ...x, n: 0, cov: true, have: r?.have ?? S.has(state.home, x.f) }; });
  const mine = custom.filter((x) => x.trip === trip && (!x.once || x.once === key)).map((x) => { const f = S.keyOf(x.name, x.qty) || `n:${x.name.toLowerCase()}`; return { ...x, f, n: amt({ ...x, f }), own: true }; });
  // food the plan needs that is on neither list, and things you always keep. Food you removed or swapped stays off.
  const known = new Set([...base, ...mine].map((x) => x.f)), off = new Set(S.planItems(trip).filter((x) => removed[x.id] || edits[x.id]).map((x) => x.f)), more = {};
  for (const [k, r] of Object.entries(plan.of)) if (r.buy) more[k] = r.buy;
  for (const x of state.stock.custom) { const k = keptKey(x); if (!S.has(state.home, k)) more[k] ||= x.n || S.food(k).pack || S.food(k).use; }
  for (const k of Object.keys(more)) if (known.has(k) || off.has(k) || removed[`a-${k}`]) delete more[k];
  for (const s of Object.keys(log)) if (s.startsWith(`${pre}a-`)) more[s.slice(pre.length + 2)] ||= 0;
  const order = (k) => { const i = S.FOOD_KEYS.indexOf(k); return i < 0 ? 999 : i; };
  const extra = Object.keys(more).sort((a, b) => order(a) - order(b)).map((k) => ({ id: `a-${k}`, f: k, name: S.food(k).name, n: more[k], sec: SECTIONS[S.food(k).sec], use: '', extra: true }));
  const at = new Map(); [...base, ...mine, ...extra].forEach((x, i) => at.has(x.f) || at.set(x.f, i)); // food you added stands next to the same food of the plan
  return [...base, ...mine, ...extra].sort((a, b) => at.get(a.f) - at.get(b.f)).map((x) => {
    const e = log[pre + x.id], n = e ? e.q : x.n;
    // toBuy: what this trip still has to bring home. diff: what is left over with the amount shown, below 0 is not enough
    const p = !x.own && S.food(x.f).unit !== 'has' && plan.of[x.f], had = p ? p.have - (e?.q || 0) : 0, know = p ? { toBuy: Math.max(0, p.need - had), diff: Math.round((had + n - p.need) * 100) / 100, had, need: p.need } : {};
    return { ...x, ...know, n, on: !!e, cov: !e && x.cov, qty: x.own && !x.qty ? '' : x.own && !e ? tr(x.qty) : S.shopFmt(x.f, n) };
  });
}

export const num2 = (v, long) => (v.sure || v.kcal ? `${v.sure ? '' : `${tr('over')} `}${v.kcal} ${tr('kcal')} · ${tr(long ? '{n} g protein' : '{n} g', { n: v.protein })}` : tr('No calories entered'));
const risky = (f) => f.cooked || f.sec === 1; // cooked food and meat: never suggest it may be fine
/** Food that goes off soon, and the meal that will use it. */
function firstRow({ k, left, next, spare }) {
  const f = S.food(k), when = next && (next.date === today() ? tr('Today') : upper(fmtDay(next.date, { weekday: 'short' }))), what = next && (next.i === undefined ? next.task : meal(L.dow(next.date), next.i, next.date).short);
  return `<div class="row"><button class="hit" data-a="food" data-k="${esc(k)}">${pic(f.pic || picFor(f.name))}<span class="txt"><span class="t">${esc(tr(f.name))}</span><span class="s">${next ? `${when}: ${esc(tr(what))}${spare ? `, ${tr('{a} left over', { a: S.fmt(k, spare) })}` : ''}` : tr(left < 0 ? (risky(f) ? 'Too old, unless you froze it' : 'Check if it is still good') : 'Not in any meal')}</span></span><span class="lvl ${left <= 0 || !next ? 'low' : ''}">${left < 0 ? tr('Old?') : left === 0 ? tr('Today') : tr('{n} {n:day/days}', { n: left })}</span></button></div>`;
}

/** The four food pages in the order you need them. */
const foodNav = (cur) => seg([['#/menu', 'Menu', 'Menu'], ['#/shop', 'Shop', 'Shop'], ['#/cook', 'Cook', 'Cook'], ['#/shop/home', 'Home', 'At home']], cur);

/* ---------- shopping ---------- */
const listName = (t) => tr(t === 'sun' ? 'Sunday list' : 'Wednesday list'), listDay = (t) => fmtShort(tripReal(t, tripDay(t, today())));
menus.shop = ({ t }) => {
  const key = `${t}:${tripDay(t, today())}`, other = t === 'sun' ? 'wed' : 'sun', mv = moveOf('shop', t, tripDay(t, today()));
  return [['shop', listName(other), `#/shop/${other}`, '', listDay(other)], ['edit', 'Edit the list', 'edit-mode', 'data-k="shop"'], state.shop.hideDone ? ['eye', 'Show bought items', 'hide-done'] : ['eyeoff', 'Hide bought items', 'hide-done'], mv && ['today', 'Move shopping', 'move', mv],
    shopItems(t, key).some((x) => x.on) && ['loop', 'Untick all', 'untick', `data-key="${key}"`]];
};
export function viewShop(arg) {
  const tab = ['sun', 'wed', 'home'].includes(arg) ? arg : nextTrip(today());
  if (tab === 'home') return viewHome();
  const date = tripDay(tab, today()), key = `${tab}:${date}`, all = shopItems(tab, key), items = all.filter((x) => !x.cov), cov = all.filter((x) => x.cov), n = items.filter((x) => x.on).length, left = items.length - n, ed = edit.shop;
  const twice = (x) => x.own && all.some((y) => y !== x && y.f === x.f);
  const shown = ed ? all : state.shop.hideDone ? items.filter((x) => !x.on) : items;
  const row = (x) => {
    const p = picFor(x.name), data = `data-key="${key}" data-id="${esc(x.id)}"`;
    if (ed) return `<div class="row">${pic(p)}${x.extra ? `<span class="t">${esc(tr(x.name))}</span>${ib('x', tr('Remove {x}', { x: esc(tr(x.name)) }), 'item-del', `data-id="${esc(x.id)}"`)}` : `<button class="hit" data-a="item-edit" data-trip="${tab}" data-id="${x.id}"><span class="t">${esc(tr(x.name))}</span><span class="q">${esc(x.cov ? '' : x.qty)}</span>${icon('edit')}</button>`}</div>`;
    const short = x.on && x.diff < 0, open = edit.item === `${key}|${x.id}`;
    return `<div class="row check ${x.on ? 'on' : ''} ${short ? 'short' : ''}">${picBtn(p, x.name, [x.qty, tr(x.use)].filter(Boolean).join(' · '))}<button class="hit" role="checkbox" aria-checked="${x.on}" data-a="buy" ${data}><span class="txt"><span class="t">${esc(tr(x.name))}</span>${short ? `<span class="s">${tr('{a} short', { a: S.fmt(x.f, -x.diff) })}</span>` : twice(x) ? `<span class="s">${esc(tr(x.use || 'Extra'))}</span>` : ''}</span></button>${S.food(x.f).unit === 'has' ? '' : `<button class="amt" data-a="buy-amt" ${data} aria-expanded="${open}" aria-label="${esc(tr(x.name))}, ${esc(x.qty)}. ${tr('Change the amount')}">${esc(x.qty || S.fmt(x.f, x.n))}</button>`}<button class="hitbox" aria-hidden="true" tabindex="-1" data-a="buy" ${data}><span class="box" ${x.on ? 'aria-checked="true"' : ''}>${tick}</span></button></div>${open ? adjuster(x, data) : ''}`;
  };
  const shorts = items.filter((x) => x.on && x.diff < 0);
  return head(left ? tr('{n} left', { n: left }) : shorts.length ? 'Not enough yet' : 'All bought', { sub: listDay(tab), right: ib('plus', 'Add item', 'item-add', `data-trip="${tab}"`) + (ed ? ib('check', 'Finish editing', 'edit-mode', 'data-k="shop"', true) : moreBtn('shop', `data-t="${tab}"`)) }) + foodNav('#/shop') + bar(n, items.length) +
    (left || !shorts.length ? '' : `<div class="alert">${icon('shop')}<span><b>${tr('Still short')}</b>${shorts.map((x) => `${esc(tr(x.name))} ${S.fmt(x.f, -x.diff)}`).join(', ')}</span></div>`) +
    (left ? '' : `<a class="btn wide" href="#/cook/${tab}">${icon('cook')} ${tr('Cook')}</a>`) +
    SECTIONS.map((s) => { const l = shown.filter((x) => (SECTIONS.includes(x.sec) ? x.sec : 'Other') === s); return l.length ? `<section class="list"><h2>${tr(s)}</h2>${l.map(row).join('')}</section>` : ''; }).join('') +
    (cov.length && !ed ? `<details class="fold" ${cov.some((x) => edit.item === `${key}|${x.id}`) ? 'open' : ''}><summary>${icon('home')}<span class="t">${tr('No need to buy')}</span><span class="q">${cov.length}</span></summary>${cov.map((x) => `<div class="row">${picBtn(picFor(x.name), x.name, x.use)}<button class="hit" data-a="buy-amt" data-key="${key}" data-id="${x.id}"><span class="t">${esc(tr(x.name))}</span><span class="q">${x.have ? tr('{a} at home', { a: S.fmt(x.f, x.have) }) : ''}</span></button></div>${edit.item === `${key}|${x.id}` ? adjuster(x, `data-key="${key}" data-id="${x.id}"`) : ''}`).join('')}</details>` : '') +
    (ed ? '' : linkRow({ href: `#/shop/${tab === 'sun' ? 'wed' : 'sun'}`, left: icon('shop'), title: listName(tab === 'sun' ? 'wed' : 'sun'), sub: listDay(tab === 'sun' ? 'wed' : 'sun') }));
}
const shopItem = (d) => shopItems(d.key.split(':')[0], d.key).find((x) => x.id === d.id);
function buy(d, n) { // n: what you really bought, in the food's own unit
  const x = shopItem(d), src = `shop:${d.key}:${d.id}`; if (!x) return;
  S.unbook(state.home, src); if (n > 0) S.book(state.home, src, 'Bought', { [x.f]: n }, today(), { q: n });
}
let typed = 0; // tapping the circle right after typing an amount confirms it, it does not untick
actions.buy = (d) => {
  const x = shopItem(d), here = edit.item === `${d.key}|${d.id}`; if (!x) return;
  if (!(here && x.on && Date.now() - typed < 700)) buy(d, x.on ? 0 : x.n || S.food(x.f).pack || S.food(x.f).use);
  if (here) edit.item = ''; commit();
};
/** "Enough, 50 g extra" or "150 g short for Chilli" for an amount in the basket. */
function verdict(x, n) {
  if (x.diff === undefined) return '';
  const diff = Math.round((x.had + n - x.need) * 100) / 100;
  if (diff >= 0) return `<span class="ok">${icon('check')}${diff ? tr('Enough, {a} extra', { a: S.fmt(x.f, diff) }) : tr('Enough')}</span>`;
  const [trip, date] = edit.item.split('|')[0].split(':'), e = S.firstShort(ctx(), trip, date, x.f, x.had + n), what = e && (e.i === undefined ? e.task : meal(L.dow(e.date), e.i, e.date).short);
  return `<span class="no">${what ? tr('{a} short for {x}', { a: S.fmt(x.f, -diff), x: esc(tr(what)) }) : tr('{a} short', { a: S.fmt(x.f, -diff) })}</span>`;
}
/** Opens under a row in the shop: every tap here counts as bought. */
function adjuster(x, data) {
  const { unit } = S.food(x.f), last = state.sizes[x.f], word = unit === 'g' || unit === 'ml' ? tr(unit) : unit ? S.unitWord(unit, 5) : '';
  return `<div class="adj">${wheel({ list: amounts(x.f, true, true), value: x.n || 0, text: half, label: tr('Amount of {x}', { x: tr(x.name) }), unit: word, attrs: `data-c="adj" data-l="adj" ${data}`, cls: 'low' })}
    <div class="sizes">${S.sizesFor(x.f, x.toBuy || 0, last).map((n) => `<button class="pill" data-a="adj" data-size="1" data-n="${n}" ${data} aria-pressed="${x.on && n === x.n}">${S.fmt(x.f, n)}</button>`).join('')}</div>
    ${x.diff === undefined ? '' : `<p class="verd"><span>${tr('Need {a}', { a: S.fmt(x.f, x.toBuy) })}</span><span data-verdict>${verdict(x, x.n)}</span></p>`}</div>`;
}
const learn = (d, n) => { const x = shopItem(d); if (x && n > 0) state.sizes[x.f] = n; };
actions.adj = (d) => { if (d.size) learn(d, +d.n); buy(d, +d.n); commit(); };
inputs.adj = (el) => { const x = shopItem(el.dataset), v = el.closest('.adj').querySelector('[data-verdict]'); if (x && v) v.innerHTML = verdict(x, num(el.value) || 0); };
/** Redraws the list once no finger is on a wheel, or the wheel would vanish under it. */
const calm = () => setTimeout(() => (busy() ? calm() : commit()), 300);
changes.adj = (el) => {
  const n = num(el.value); if (n === null || n < 0 || n > 1e5) { toast('Check that number'); return commit(); }
  learn(el.dataset, n); buy(el.dataset, n); typed = Date.now(); save(); calm();
};
/** How much of a food is at home. */
const amountWheel = (k, n) => { const { unit } = S.food(k); return wheel({ list: amounts(k, false, true), value: n, text: half, label: tr('Amount'), unit: unit ? (/^(g|ml)$/.test(unit) ? tr(unit) : S.unitWord(unit, 5)) : tr('pieces') }); };
const readN = (f) => { const n = num(f.n); if (n === null || n < 0 || n > 1e5) { toast('Check that number'); return null; } return n; };
actions['buy-amt'] = (d) => { const id = `${d.key}|${d.id}`; edit.item = edit.item === id ? '' : id; commit(); };
actions['hide-done'] = () => { state.shop.hideDone = !state.shop.hideDone; commit(); };
actions.untick = (d) => confirmSheet('Untick all?', 'This also takes the food out of your home stock.', 'Untick', () => { for (const s of Object.keys(state.home.log)) if (s.startsWith(`shop:${d.key}:`)) S.unbook(state.home, s); });
const secOpts = SECTIONS.map((s) => [s, s]);
/** Adds food to one trip's list; the same food twice becomes one line. */
function putOnList(trip, k, n, weekly, use = '') {
  const once = weekly ? null : `${trip}:${tripDay(trip, today())}`, f = S.food(k), old = state.shop.custom.find((x) => x.trip === trip && x.once === once && S.keyOf(x.name, x.qty) === k), a = old && S.amount(old.qty);
  if (old && f.unit !== 'has') old.qty = S.qtyText(k, n + (a ? S.toUnits(k, a.lo, a.u) : 0)); else if (!old) state.shop.custom.push({ id: 'c' + uid(), trip, name: f.name, qty: S.qtyText(k, n), sec: SECTIONS[f.sec], use, once });
  if (old && old.use !== use) old.use = '';
}
actions['item-add'] = (d) => pick({ title: tr('Add to the list'), dishes: true, shop: true, own: (q) => ownItem(d, q),
  foot: (e) => (e.k ? `<label class="chk"><input type="checkbox" name="weekly"> ${tr('Every week')}</label>` : `<p class="nu">${tr('Adds what is missing at home.')}</p>`),
  done: (e, n, f) => {
    if (e.k) return putOnList(d.trip, e.k, n, f.weekly);
    // a bottle of oil or a bag of rice that is on the list already is enough for this dish too
    const uses = S.usesOf(e.x.ing), now = new Set(shopItems(d.trip, `${d.trip}:${tripDay(d.trip, today())}`).filter((x) => !x.cov && !x.on).map((x) => x.f)), big = (k) => { const f = S.food(k); return f.unit === 'has' || ((f.unit === 'g' || f.unit === 'ml') && f.pack >= uses[k] * 3); };
    const miss = S.lacking(state.home, uses, today()).filter((k) => !(now.has(k) && big(k)));
    for (const k of miss) putOnList(d.trip, k, S.buyAmount(k, uses[k], S.usable(state.home, k, today())), false, e.x.name);
    toast(miss.length ? tr('{n} {n:food/foods} added', { n: miss.length }) : 'Everything is at home');
  } });
const ownItem = (d, name) => sheet(`<h2>${tr('Add item')}</h2>${field('Item', 'name', name, 'required autocomplete="off"')}${field('Amount', 'qty', '', 'autocomplete="off"')}${select('Section', 'sec', secOpts, 'Other')}
  ${select('Repeat', 'often', [['once', 'Once'], ['weekly', 'Every week']], 'once')}<button class="btn">${tr('Add')}</button>`, (f) => {
  if (!f.name.trim()) return false;
  state.shop.custom.push({ id: 'c' + uid(), trip: d.trip, name: back(f.name.trim()), qty: back(f.qty.trim()), sec: f.sec, use: '', once: f.often === 'once' ? `${d.trip}:${tripDay(d.trip, today())}` : null });
});
actions['item-edit'] = (d) => {
  const own = state.shop.custom.find((x) => x.id === d.id), base = TRIPS[d.trip].items.find((x) => x.id === d.id);
  const x = own || { ...base, ...(state.shop.edits[d.id] || {}) };
  const put = (v) => { if (own) Object.assign(own, v); else state.shop.edits[d.id] = v; }, k = S.keyOf(x.name, x.qty), shown = entry(`f:${k}`);
  if (!state.own && shown) {
    const a = S.amount(x.qty), n = a ? S.toUnits(k, a.lo, a.u) : undefined, save = (e, m) => put({ name: e.k === k ? x.name : S.food(e.k).name, qty: S.qtyText(e.k, m), sec: e.k === k ? x.sec : SECTIONS[S.food(e.k).sec] });
    return amountSheet(shown, n, { shop: true, act: 'Save', back: () => actions['close-sheet'](), del: () => actions['item-del']({ id: d.id }), done: save, foot: () => `<button type="button" class="btn ghost" data-a="item-swap" data-id="${d.id}">${icon('loop')} ${tr('Other food')}</button>` });
  }
  sheet(`<h2>${tr('Edit item')}</h2>${field('Item', 'name', tr(x.name), 'required')}${field('Amount', 'qty', tr(x.qty))}${select('Section', 'sec', secOpts, x.sec)}
    <button class="btn">${tr('Save')}</button><button type="button" class="btn text danger" data-a="item-del" data-id="${d.id}">${tr('Remove')}</button>`, (f) => {
    if (!f.name.trim()) return false;
    const v = { name: back(f.name.trim(), [x.name]), qty: back(f.qty.trim(), [x.qty]), sec: f.sec };
    put(v);
  });
};
actions['item-swap'] = (d) => { const x = state.shop.custom.find((y) => y.id === d.id); pick({ title: tr('Other food'), shop: true, act: 'Save', done: (e, n) => { const v = { name: S.food(e.k).name, qty: S.qtyText(e.k, n), sec: SECTIONS[S.food(e.k).sec] }; if (x) Object.assign(x, v); else state.shop.edits[d.id] = v; } }); };
actions['item-del'] = (d) => {
  if (d.id.startsWith('a-')) state.stock.custom = state.stock.custom.filter((x) => keptKey(x) !== d.id.slice(2));
  if (state.shop.custom.some((x) => x.id === d.id)) state.shop.custom = state.shop.custom.filter((x) => x.id !== d.id); else state.shop.removed[d.id] = 1;
  actions['close-sheet'](); commit(); toast('Removed');
};

/* ---------- at home ---------- */
function viewHome() {
  const { home } = state, t = today(), keys = Object.keys(home.have).filter((k) => S.has(home, k) > 0), short = S.runningShort(ctx());
  const row = (k, right) => { const f = S.food(k); return `<div class="row"><button class="hit" data-a="food" data-k="${esc(k)}">${pic(f.pic || picFor(f.name))}<span class="t">${esc(tr(f.name))}</span>${right}</button></div>`; };
  const amt = (k) => (S.isOld(home, k, t) ? `<span class="lvl low">${tr('Old?')}</span>` : '') + (S.food(k).unit === 'has' ? '' : `<span class="q">${S.fmt(k, S.has(home, k))}</span>`);
  const group = (name, ic, l) => (l.length ? `<section class="list"><h2>${ic ? icon(ic) : ''}${tr(name)}</h2>${l.join('')}</section>` : '');
  return head('At home', { right: ib('plus', 'Add food you have at home', 'food-add') }) + foodNav('#/shop/home') +
    group('Not enough until the next shop', 'shop', short.map(({ k, miss }) => row(k, `<span class="lvl low">${S.food(k).unit === 'has' ? tr('None') : tr('{a} short', { a: S.fmt(k, miss) })}</span>`))) +
    group('Use first', 'clock', S.useFirst(ctx()).map(firstRow)) +
    group('Cooked', 'box', keys.filter((k) => S.food(k).cooked).map((k) => row(k, amt(k)))) +
    SECTIONS.map((s, i) => group(s, '', keys.filter((k) => S.food(k).sec === i).sort((a, b) => tr(S.food(a).name).localeCompare(tr(S.food(b).name), locale())).map((k) => row(k, amt(k))))).join('') +
    (keys.length ? '' : `<p class="note">${tr('Nothing at home yet. What you tick on a list appears here, and what you cook or eat is taken off.')}</p>`);
}
const kept = (k) => state.stock.custom.find((x) => keptKey(x) === k);
const keepBox = (k) => `<label class="chk"><input type="checkbox" name="keep" ${kept(k) ? 'checked' : ''}> ${tr('Put on the list when it runs out')}</label>`;
function setKept(k, on, n) { if (on && !kept(k)) state.stock.custom.push({ id: 'k' + uid(), key: k, n, name: S.food(k).name }); if (!on) state.stock.custom = state.stock.custom.filter((x) => keptKey(x) !== k); }
actions.food = ({ k }) => {
  const f = S.food(k), n = S.has(state.home, k), t = today(), has = f.unit === 'has', own = !f.cooked && !FROM_PLAN.has(k);
  const log = Object.values(state.home.log).filter((e) => e.d[k]).reverse().sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, 8);
  const sign = (e) => { const v = e.q ?? e.d[k]; return has ? '' : `${v > 0 ? '+' : '−'}${S.fmt(k, Math.abs(v))}`; };
  sheet(`${hero(f.pic || picFor(f.name))}<h2>${esc(tr(f.name))}</h2>${S.isOld(state.home, k, t) ? `<p class="alert">${icon('clock')}<span><b>${tr(risky(f) ? 'Too old' : 'Still good?')}</b>${tr('From {d}, not counted for meals.', { d: fmtShort(state.home.at[k]) })} ${tr(risky(f) ? 'Bin it, or tap Save if you froze it in time.' : 'Tap Save if it is fine.')}</span></p>` : ''}
    ${has || !macros(k) ? '' : `<p class="nu">${foodInfo(k)}</p>`}${has ? '' : amountWheel(k, n)}${own ? keepBox(k) : ''}<div class="btns">${has && n ? '' : `<button class="btn">${tr(has ? 'I have it' : 'Save')}</button>`}${n ? `<button type="button" class="btn ghost" data-a="food-out" data-k="${esc(k)}">${tr('Used up')}</button>${has ? '' : `<button type="button" class="btn ghost" data-a="food-out" data-bin="1" data-k="${esc(k)}">${tr('Bin it')}</button>`}` : ''}</div>${n && !has ? useIn(k) : ''}
    ${log.length ? `<table>${log.map((e) => `<tr><td>${fmtShort(e.at)}</td><td>${esc(tr(e.n))}</td><td><b>${sign(e)}</b></td></tr>`).join('')}</table>` : ''}`, (v) => {
    const c = has ? 1 : readN(v); if (c === null) return false;
    S.count(state.home, k, c, t, uid()); if (own) setKept(k, !!v.keep, c || n);
  });
};
const foodInfo = (k) => { const { unit } = S.food(k), w = unit === 'g' || unit === 'ml', m = macros(k, w ? 100 : 1), r = (x) => dec(Math.round(x * 10) / 10); return `${w ? `100 ${tr(unit)}` : unit ? `1 ${S.unitWord(unit, 1)}` : tr('1 piece')}: ${Math.round(m.kcal)} ${tr('kcal')}, ${tr('{n} g protein', { n: r(m.protein) })}, ${tr('{n} g carbs', { n: r(m.carbs) })}, ${tr('{n} g fat', { n: r(m.fat) })}`; };
/** Meals that would use a food up, for the next free slot. */
function useIn(k) {
  if (S.isOld(state.home, k, today())) return '';
  const l = f2(k).map((x) => { const s = slotFor(x.kind); return s && { ...x, ...s }; }).filter(Boolean).slice(0, 3); if (!l.length) return '';
  return `<h3>${tr('Use it in')}</h3>${l.map((x) => swapRow(x, `data-date="${x.date}" data-i="${x.i}"`, tr('{d}, instead of {x}', { d: tr(x.date === today() ? 'Today' : 'Tomorrow'), x: tr(meal(L.dow(x.date), x.i, x.date).short) }))).join('')}`;
}
const f2 = (k) => (S.food(k).cooked ? ['lunch', 'dinner'].map((kind) => swapMeal(`box:${k}`) && { ...swapMeal(`box:${k}`), kind }).filter(Boolean) : ALL.filter((x) => S.usesOf(x.ing)[k]));
function slotFor(kind) {
  const list = { breakfast: [0], lunch: [2], dinner: [4], shake: [1, 3], snack: [1, 3] }[kind];
  for (const date of [today(), L.addDays(today(), 1)]) if (!state.start || date >= state.start) for (const i of list) if (!state.meals[date]?.[i] && !state.swap[date]?.[i]) return { date, i };
  return null;
}
actions['food-out'] = ({ k, bin }) => { S.count(state.home, k, 0, today(), uid(), !!bin); actions['close-sheet'](); commit(); };
actions['food-add'] = () => pick({ title: tr('What do you have at home?'), shop: true, own: ownFood,
  foot: (e) => (FROM_PLAN.has(e.k) ? '' : keepBox(e.k)),
  done: (e, n, f) => { const has = S.food(e.k).unit === 'has', all = has ? 1 : S.has(state.home, e.k) + n; S.count(state.home, e.k, all, today(), uid()); if (!FROM_PLAN.has(e.k)) setKept(e.k, !!f.keep, n); toast('Added'); } });
const FROM_PLAN = new Set(['sun', 'wed'].flatMap((t) => S.planItems(t).map((x) => x.f))); // the lists take care of these
const ownFood = (name) => sheet(`<h2>${tr('Add food')}</h2>${field('Food', 'name', name, 'required autocomplete="off"')}${field('Amount', 'qty', '', 'autocomplete="off" placeholder="' + tr('500 g, 6, 1 pack') + '"')}<label class="chk"><input type="checkbox" name="keep"> ${tr('Put on the list when it runs out')}</label><button class="btn">${tr('Add')}</button>`, (f) => {
  const k = S.keyOf(back(f.name.trim()), f.qty); if (!k) { toast('Add a name'); return false; }
  const a = S.amount(f.qty); S.count(state.home, k, S.food(k).unit === 'has' ? 1 : S.has(state.home, k) + (a ? S.toUnits(k, a.lo, a.u) : S.food(k).pack || S.food(k).use), today(), uid());
  if (k.startsWith('n:') && f.keep) setKept(k, true, S.has(state.home, k));
});

/* ---------- menu ---------- */
export function viewMenu(arg) {
  const d = /^[0-6]$/.test(arg || '') ? +arg : L.dow(today());
  const sum = MEAL_SLOTS.map((_, i) => valueOf(meal(d, i))).reduce((a, v) => ({ kcal: a.kcal + v.kcal, protein: a.protein + v.protein }));
  return head(DAYS[d], { sub: `${sum.kcal.toLocaleString(locale())} ${tr('kcal')} · ${tr('{n} g protein', { n: sum.protein })}` }) + foodNav('#/menu') + strip(DAYS.map((x, i) => ({ href: `#/menu/${i}`, name: tr(x), top: dayTop(x, i, 2), on: i === d, now: i === L.dow(today()) }))) +
    `<section class="list big">${MEAL_SLOTS.map((slot, i) => { const x = meal(d, i); return `<div class="row"><button class="hit" data-a="meal" data-d="${d}" data-i="${i}">${pic(x.pic)}<span class="txt"><span class="t">${esc(tr(x.short))}</span><span class="s">${x.det ? esc(tr(x.det)) : num2(valueOf(x))}</span></span></button></div>`; }).join('')}</section>
    <section class="list"><div class="row"><button class="hit" data-a="portions">${icon('scale')}<span class="t">${tr('Portions')}</span>${icon('next')}</button></div></section>`;
}
actions.meal = (d) => {
  const x = meal(+d.d, +d.i, d.date), at = `data-d="${d.d}" data-i="${d.i}" ${d.date ? `data-date="${d.date}"` : ''}`, v = valueOf(x);
  sheet(`${hero(x.pic)}<h2>${esc(tr(x.short))}</h2><p class="nu">${x.skip ? tr('Skipped') : num2(v, true)}${x.from && !x.skip ? ` · ${tr(COOK[x.from].fresh ? 'cook today' : 'from the box')}` : ''}</p>${d.date && !x.skip && !isAhead(d.date) ? `<div class="btns eatb"><button type="button" class="btn ${state.meals[d.date]?.[d.i] ? 'ghost' : 'go'}" data-a="eat" ${at}>${state.meals[d.date]?.[d.i] ? tr('Not eaten') : `${icon('check')} ${tr('Ate it')}`}</button></div>` : ''}${ings(foods(x.ing, checkMeal(+d.d, +d.i, d.date)))}${stepList(x.steps)}
    ${x.from && COOK[x.from].fresh && !x.skip && (!d.date || L.sessionDate(COOK[x.from].day, today(), state.start, true) === d.date) ? `<div class="btns"><a class="btn" href="#/cook/${x.from}" data-a="close-sheet">${icon('flame')} ${tr('Cook')}</a></div>` : ''}
    <div class="btns"><button type="button" class="btn ghost" data-a="swap" ${at}>${icon('loop')} ${tr('Swap')}</button>${d.date ? (x.changed ? '' : `<button type="button" class="btn ghost" data-a="swap-set" data-id="skip" ${at}>${tr('Skip meal')}</button>`) : x.changed ? '' : `<button type="button" class="btn ghost" data-a="meal-edit" ${at}>${icon('edit')} ${tr('Edit')}</button>`}${x.changed ? `<button type="button" class="btn ghost" data-a="swap-set" data-id="" ${at}>${tr('Back to plan')}</button>` : ''}</div>`);
};
const swapRow = (x, at, sub = '') => `<div class="row"><button type="button" class="hit" data-a="swap-set" data-id="${x.id}" ${at}>${pic(x.pic)}<span class="txt"><span class="t">${esc(tr(x.short))}</span><span class="s">${sub ? esc(sub) : num2(valueOf(x))}</span></span>${x.miss ? `<span class="src warn" role="img" aria-label="${tr('Needs shopping')}">${icon('shop')}</span>` : x.use ? `<span class="src" role="img" aria-label="${tr('Already cooked')}">${icon('box')}</span>` : ''}</button></div>`;
actions.swap = (d) => {
  const at = `data-d="${d.d}" data-i="${d.i}" ${d.date ? `data-date="${d.date}"` : ''}`, x = meal(+d.d, +d.i, d.date);
  sheet(`<h2>${tr(d.date ? 'Eat instead' : `Every ${DAYS[d.d]}`)}</h2><p class="nu">${esc(tr(x.short))}, ${num2(valueOf(x))}</p>${swapsFor(+d.d, +d.i, d.date).map((y) => swapRow(y, at)).join('')}
    ${d.date ? `<div class="row"><button type="button" class="hit add" data-a="own" ${at}>${icon('search')}<span class="t">${tr('Search all foods and dishes')}</span></button></div>` : `<div class="row"><button type="button" class="hit add" data-a="swap-find" ${at}>${icon('search')}<span class="t">${tr('Search all dishes')}</span></button></div><p class="note under">${tr('The shopping lists follow.')}</p>`}`);
};
actions['swap-set'] = (d) => {
  if (d.date) { const wk = state.weekly[`${L.dow(d.date)}-${d.i}`]; setSwap(d.date, +d.i, d.id === 'skip' ? { skip: 1, ...(state.swap[d.date]?.[d.i] || {}) } : d.id ? { alt: d.id } : wk && !state.swap[d.date]?.[d.i] ? { plan: 1 } : null); } else if (d.id) state.weekly[`${d.d}-${d.i}`] = d.id; else delete state.weekly[`${d.d}-${d.i}`];
  actions['close-sheet'](); commit(); toast(d.id === 'skip' ? 'Skipped' : d.id ? 'Swapped. The shopping list follows.' : 'Back to plan');
};
// food outside the plan: instead of a meal (with data-i) or on top of the day
actions['swap-find'] = (d) => pick({ title: tr(`Every ${DAYS[d.d]}`), foods: false, dishes: true, out: true, act: 'Choose', done: (e) => { state.weekly[`${d.d}-${d.i}`] = e.x.id; toast('Swapped. The shopping list follows.'); } });
/** A dish as plain foods, for n portions. */
const portionOf = (x, n) => Object.entries(S.usesOf(x.ing)).map(([k, m]) => S.line(k, S.food(k).unit === 'has' ? 1 : m * n));
actions.own = (d) => { const slot = d.i !== undefined; pick({ title: tr(slot ? 'Eat instead' : 'What did you eat?'), dishes: true, out: true, portions: !slot, act: slot ? 'Choose' : 'Ate it', own: (q) => ownMeal(d, q),
  foot: (e) => (e.k || (!slot && e.x.ing.length) ? `<label class="chk"><input type="checkbox" name="home" ${slot || !S.lacking(state.home, e.k ? { [e.k]: S.food(e.k).use } : S.usesOf(e.x.ing), today()).length ? 'checked' : ''}> ${tr('From my kitchen')}</label>` : ''),
  done: (e, n, f) => {
    if (slot && e.x) { setSwap(d.date, +d.i, { alt: e.x.id }); return toast('Swapped. The shopping list follows.'); }
    const v = e.k ? macros(e.k, n) : valueOf(e.x), t = e.k ? 1 : n, amt = e.k ? S.qtyText(e.k, n) : n === 1 ? '' : `× ${n}`;
    const x = { name: e.name, ing: !f.home ? [] : e.k ? [S.line(e.k, n)] : portionOf(e.x, n), kcal: Math.round(v.kcal * t), protein: Math.round(v.protein * t), ...(amt ? { amt } : {}) };
    if (slot) setSwap(d.date, +d.i, { own: x }); else { addExtra(d.date, { id: uid(), ...x }); toast('Added'); }
  } }); };
const ownMeal = (d, name) => sheet(`<h2>${tr('What did you eat?')}</h2>${field('Food', 'name', name, 'required autocomplete="off"')}<div class="two2">${field('kcal', 'kcal', '', 'inputmode="numeric" autocomplete="off"')}${field('Protein, g', 'protein', '', 'inputmode="numeric" autocomplete="off"')}</div>
  ${area('From home, one per line', 'ing', '', 'Optional. For example: 2 eggs. Comes off your home stock and fills in the calories.')}<button class="btn">${icon('check')} ${tr('Ate it')}</button>`, (f) => {
  const kcal = num(f.kcal), protein = num(f.protein), ing = lines(f.ing).map((l) => back(l)); if (!f.name.trim()) return false;
  if ((kcal ?? 0) < 0 || kcal > 9999 || (protein ?? 0) < 0 || protein > 999) { toast('Check that number'); return false; }
  const x = { name: back(f.name.trim()), ing, ...(kcal === null ? {} : { kcal }), ...(protein === null ? {} : { protein }) };
  if (d.i !== undefined) { setSwap(d.date, +d.i, { own: x }); setEaten(d.date, +d.i, true); } else addExtra(d.date, { id: uid(), ...x });
});
actions['extra-del'] = (d) => { delExtra(d.date, d.id); actions['close-sheet'](); commit(); };
actions['meal-edit'] = (d, el, byText) => {
  const k = `${d.d}-${d.i}`, x = meal(+d.d, +d.i);
  if (!byText) return editLines({ title: esc(tr(x.short)), lines: [...x.ing], save: (ing) => { state.mealEdits[k] = { name: x.name, ing, steps: x.steps }; }, text: () => actions['meal-edit'](d, null, true), extra: state.mealEdits[k] ? `<button type="button" class="btn text danger" data-a="meal-reset" data-k="${k}">${tr('Restore original')}</button>` : '' });
  sheet(`<h2>${tr('Edit meal')}</h2>${field('Name', 'name', tr(x.name), 'required')}${area('Ingredients, one per line', 'ing', x.ing.map((l) => tr(l)).join('\n'))}${area('Steps, one per line', 'steps', x.steps.map(trStep).join('\n'), 'Text after | is shown as details.')}
    <p class="note">${tr('The shopping list follows the ingredients.')}</p><button class="btn">${tr('Save')}</button>
    ${state.mealEdits[k] ? `<button type="button" class="btn text danger" data-a="meal-reset" data-k="${k}">${tr('Restore original')}</button>` : ''}`,
  (f) => { if (!f.name.trim()) return false; state.mealEdits[k] = { name: back(f.name.trim(), [x.name]), ing: lines(f.ing).map((l) => back(l, x.ing)), steps: lines(f.steps).map((l) => back(l, x.steps)) }; });
};
actions['meal-reset'] = (d) => { delete state.mealEdits[d.k]; actions['close-sheet'](); commit(); };
actions.portions = () => sheet(`<h2>${tr('Portions')}</h2><p>${tr(PORTIONS.intro)}</p>${PORTIONS.rows.map(([a, b]) => `<h3>${tr(a)}</h3><p>${tr(b)}</p>`).join('')}`);

/* ---------- cooking ---------- */
export function viewCook(arg, sub) {
  if (COOK[arg]) return viewSession(arg, sub === 'time' && !!TIMES[arg]);
  const t = today(), all = Object.keys(COOK).map((k) => ({ k, c: COOK[k], date: cookReal(k, sessionDay(k, t)), ...cookCount(k, t) })).sort((a, b) => (a.date < b.date ? -1 : 1));
  const row = ({ k, c, date, n, total }) => linkRow({ href: `#/cook/${k}`, title: tr(c.name), sub: (date === t ? `<b class="nowt">${tr('Today')}</b>` : fmtDay(date, c.fresh ? { weekday: 'short', day: 'numeric' } : { day: 'numeric', month: 'short' })) + `, ${tr(c.time)}`, left: pic(firstPic(k)), right: n ? `${n}/${total}` : '' });
  const next = all.find((x) => x.n < x.total && x.date >= t) || all[0], { k, c, n, total } = next, p = firstPic(k), dishes = c.tasks.map((x) => task(k, x)).filter((x) => !x.pack).map((x) => tr(x.title));
  return head('Cook') + foodNav('#/cook') + bigCard({ img: p ? `<a class="cimg ${isPhoto(p) ? 'ph' : ''}" href="#/cook/${k}" aria-hidden="true" tabindex="-1"><img src="pics/l/${p}.webp" alt=""></a>` : '', label: next.date === t ? tr('Today') : upper(fmtDay(next.date, { weekday: 'long' })), title: c.fresh ? c.name : 'Cook', sub: c.fresh ? '' : esc(dishes.join(', ')), facts: [tr(c.time), n ? tr('{n} of {m} done', { n, m: total }) : ''], btns: `<a class="btn go" href="#/cook/${k}">${icon('play')}${tr(n && n < total ? 'Continue' : 'Start')}</a>` }) +
    `<section class="list big">${[...all.filter((x) => x.date >= t), ...all.filter((x) => x.date < t)].filter((x) => x !== next).map(row).join('')}</section><section class="list"><div class="row"><button class="hit" data-a="safety">${icon('thermo')}<span class="t">${tr('Food safety')}</span>${icon('next')}</button></div></section>`;
}
/** The first dish of a session that has a picture. */
const firstPic = (k) => COOK[k].tasks.map((x) => task(k, x).pic).find(Boolean) || '';
menus.cook = ({ s, time }) => {
  const date = sessionDay(s, today()), key = `${s}:${date}`, mv = !COOK[s].fresh && moveOf('cook', s, date);
  return [['list', 'All ingredients', 'needs', `data-s="${s}"`], !time && ['edit', 'Edit the ingredients', 'edit-mode', 'data-k="cook"'], time && state.cook.run[key] && ['loop', 'Start the clock again', 'cook-run', `data-key="${key}"`], mv && ['today', 'Move cooking', 'move', mv],
    ['thermo', 'Food safety', 'safety'], cookCount(s, today()).n && ['loop', 'Untick all', 'cook-reset', `data-key="${key}"`]];
};
actions.safety = () => sheet(`<h2>${tr('Food safety')}</h2><section class="rules">${SAFETY.map(([ic, a, b]) => `<div>${icon(ic)}<b>${tr(a)}</b><span>${tr(b)}</span></div>`).join('')}</section>`);
function viewSession(k, byTime) {
  const c = COOK[k], t = today(), key = cookKey(k, t), date = key.split(':')[1], ticks = state.cook.ticks[key] || {}, { n, total } = cookCount(k, t), ed = edit.cook && !byTime, tasks = c.tasks.map((x) => ({ ...task(k, x), off: !cookNeeded(k, date, x) })), run = state.cook.run[key];
  const timer = (x, s) => (s.min ? `<button class="timer" data-a="timer-start" data-min="${s.min}" data-label="${esc(x.title)}" aria-label="${tr('Start {n} minute timer', { n: s.min })}">${icon('clock')}${s.min}</button>` : '');
  const top = head(c.name, { back: '#/cook', right: ed ? ib('check', 'Finish editing', 'edit-mode', 'data-k="cook"', true) : moreBtn('cook', `data-s="${k}" ${byTime ? 'data-time="1"' : ''}`) }) + (TIMES[k] ? seg([[`#/cook/${k}`, 'By dish', 'Steps by dish'], [`#/cook/${k}/time`, 'By time', 'Steps in the order to do them']], `#/cook/${k}${byTime ? '/time' : ''}`) : '') + bar(n, total);
  if (byTime) {
    const rows = timeline(k, tasks), next = rows.findIndex((r) => !ticks[r.id]), open = edit.step?.key === key ? edit.step.id : rows[next]?.id, clock = (m) => (run ? new Date(run + m * 60000).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' }) : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`);
    const past = rows.filter((r) => ticks[r.id]).length;
    return top + (run || past === rows.length ? '' : `<button class="btn wide" data-a="cook-run" data-key="${key}">${icon('play')} ${tr('Start cooking now')}</button>`) + doneRow(past, rows.length, 'cook-past', edit.past) + `<section class="list time">${rows.map((r, i) => (ticks[r.id] && !edit.past ? '' : stepRow({ on: ticks[r.id], open: open === r.id, more: esc(tr(r.step.more || '')), cls: i === next ? 'next' : '', data: `data-key="${key}" data-id="${r.id}"`, title: esc(tr(r.step.text)), small: esc(tr(r.task.title)), left: `<span class="when">${clock(r.at)}</span>`, right: timer(r.task, r.step) }))).join('')}</section><p class="note">${tr('Timers ring only while the app is open.')}</p>`;
  }
  // details are open for one step only: the one you tapped, else the next one in the dish you are busy with
  const undone = (x) => { const i = x.off ? -1 : x.steps.findIndex((_, j) => !ticks[`${x.id}${j}`]); return i < 0 ? null : `${x.id}${i}`; }, cur = ed || edit.dish === '-' ? null : tasks.find((x) => x.id === edit.dish && (undone(x) || edit.peek)) || tasks.find(undone), open = edit.step?.key === key ? edit.step.id : cur && undone(cur);
  return top + tasks.map((x) => {
    const did = x.steps.filter((_, i) => ticks[`${x.id}${i}`]).length, done = did === x.steps.length, mark = x.pack ? `<span class="p">${icon(x.title === 'Freezer' ? 'snow' : 'box')}</span>` : pic(x.pic), name = `<span class="t">${esc(tr(x.title))}${x.off ? `<small>${tr('Not needed, you swapped the meal')}</small>` : ''}</span>`;
    if (x !== cur) return `<section class="dish ${x.off ? 'off' : ''}"><div class="row ${done ? 'on' : ''}">${ed || x.off ? `${mark}${name}` : `<button class="hit" data-a="dish" data-t="${x.id}" data-peek="${done ? 1 : ''}" aria-expanded="false">${mark}${name}${done ? `<span class="box" aria-checked="true">${tick}</span>` : `<span class="q">${did}/${x.steps.length}</span>`}${icon('down')}</button>`}${ed && (state.own || !x.pack) ? ib('edit', tr('Edit {x}', { x: esc(tr(x.title)) }), 'task-edit', `data-s="${k}" data-t="${x.id}"`) : ''}</div></section>`;
    return `<section class="list task"><h2><button class="hit" data-a="dish" data-t="-" aria-expanded="true">${mark}${name}</button><button class="donebtn" role="checkbox" aria-checked="${done}" aria-label="${tr('All of {x} done', { x: esc(tr(x.title)) })}" data-a="task-done" data-key="${key}" data-t="${x.id}">${icon('check')}${tr(done ? 'Done' : 'All done')}</button></h2>${x.need?.length ? ings(foods(x.need, tracking() && !state.home.log[`cook:${key}:${x.id}`]), true) : ''}
      ${x.steps.map((s, i) => stepRow({ on: ticks[`${x.id}${i}`], open: open === `${x.id}${i}`, more: esc(tr(s.more || '')), data: `data-key="${key}" data-id="${x.id}${i}"`, title: esc(tr(s.text)), right: timer(x, s) })).join('')}</section>`;
  }).join('') + `<p class="note">${tr('Timers ring only while the app is open.')}</p>`;
}
/** Steps in the order to start them. Steps you added yourself follow the ones they stand after. */
function timeline(k, tasks) {
  const at = Object.fromEntries(TIMES[k].map(([m, id]) => [id, m])), rows = [];
  for (const x of tasks) if (!x.off) { let last = at[`${x.id}0`] ?? 0; x.steps.forEach((step, i) => { const id = `${x.id}${i}`; last = at[id] ?? last; rows.push({ id, at: last, task: x, step }); }); }
  return rows.sort((a, b) => a.at - b.at);
}
actions['cook-run'] = (d) => { state.cook.run = { [d.key]: Date.now() }; commit(); };
actions.needs = (d) => sheet(`<h2>${tr('Get out')}</h2>${ings(foods(COOK[d.s].tasks.flatMap((x) => task(d.s, x).need || [])))}`);
// the last step of a task takes its food out of stock and puts the boxes in
function settle(key, base) {
  const s = key.split(':')[0], src = `cook:${key}:${base.id}`, e = state.home.log[src], t = state.cook.ticks[key] || {}; if (base.pack) return;
  const done = task(s, base).steps.every((_, i) => t[`${base.id}${i}`]);
  if (done && !e) { bookTask(s, base, today(), {}, src); toast('Home stock updated'); } else if (done) delete e.auto; else if (e && !e.auto) S.unbook(state.home, src);
}
actions.step = (d) => {
  const t = (state.cook.ticks[d.key] ||= {}); if (t[d.id]) delete t[d.id]; else t[d.id] = 1;
  edit.step = null; edit.dish = d.id.replace(/\d+$/, ''); edit.peek = false;
  settle(d.key, COOK[d.key.split(':')[0]].tasks.find((x) => d.id.startsWith(x.id))); commit();
};
actions['step-open'] = (d, el) => { edit.step = { key: d.key, id: el.getAttribute('aria-expanded') === 'true' ? '' : d.id }; commit(); };
actions.dish = (d) => { edit.dish = d.t; edit.peek = !!d.peek; edit.step = null; commit(); };
actions['cook-past'] = () => { edit.past = !edit.past; commit(); };
actions['task-done'] = (d) => {
  edit.step = null; edit.peek = false; edit.dish = '';
  const s = d.key.split(':')[0], base = COOK[s].tasks.find((x) => x.id === d.t), t = (state.cook.ticks[d.key] ||= {}), ids = task(s, base).steps.map((_, i) => `${base.id}${i}`), done = ids.every((i) => t[i]);
  for (const i of ids) if (done) delete t[i]; else t[i] = 1;
  settle(d.key, base); commit();
};
actions['cook-reset'] = (d) => confirmSheet('Untick all?', '', 'Untick', () => { delete state.cook.ticks[d.key]; for (const [s, e] of Object.entries(state.home.log)) if (s.startsWith(`cook:${d.key}:`) && !e.auto) S.unbook(state.home, s); });
actions['task-edit'] = (d, el, byText) => {
  const k = `${d.s}.${d.t}`, t = task(d.s, COOK[d.s].tasks.find((x) => x.id === d.t));
  if (!byText && !t.pack) return editLines({ title: esc(tr(t.title)), lines: [...(t.need || [])], save: (need) => { state.cook.edits[k] = { title: t.title, need, steps: t.steps }; }, text: () => actions['task-edit'](d, null, true), extra: state.cook.edits[k] ? `<button type="button" class="btn text danger" data-a="task-reset" data-k="${k}">${tr('Restore original')}</button>` : '' });
  sheet(`<h2>${tr('Edit')}</h2>${field('Title', 'title', tr(t.title), 'required')}${t.pack ? '' : area('Ingredients, one per line', 'need', (t.need || []).map((l) => tr(l)).join('\n'))}
    ${area('Steps, one per line', 'steps', t.steps.map((s) => tr(s.text) + (s.more ? ` | ${tr(s.more)}` : '') + (s.min ? ` [${s.min} ${tr('min')}]` : '')).join('\n'), 'Text after | is shown as details. [20 min] at the end adds a timer.')}<button class="btn">${tr('Save')}</button>
    ${state.cook.edits[k] ? `<button type="button" class="btn text danger" data-a="task-reset" data-k="${k}">${tr('Restore original')}</button>` : ''}`, (f) => {
    if (!f.title.trim() || !lines(f.steps).length) { toast('Add a title and at least one step'); return false; }
    state.cook.edits[k] = { title: back(f.title.trim(), [t.title]), need: lines(f.need || '').map((l) => back(l, t.need)), steps: lines(f.steps).map((l) => { const m = /^(.*?)\s*\[(\d+)\s*(?:min|мин)\.?\]$/i.exec(l); const timed = m && +m[2] > 0, [text, more] = splitStep(back(timed ? m[1] : l, t.steps.map((s) => s.text + (s.more ? ` | ${s.more}` : '')))); return { text, ...(timed ? { min: +m[2] } : {}), ...(more ? { more } : {}) }; }) };
  });
};
actions['task-reset'] = (d) => { delete state.cook.edits[d.k]; actions['close-sheet'](); commit(); };

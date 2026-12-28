import { state } from './store.js';
import * as L from './logic.js';
import { DAYS, MEAL_SLOTS, MENU, SHORT, PORTIONS, SECTIONS, TRIPS, COOK, THAW, SAFETY } from './data-food.js';
import { actions, tick, changes, area, bar, checkRow, cog, commit, confirmSheet, esc, field, fmtDay, fmtShort, head, hero, ib, icon, ings, linkRow, lines, logo, num, pic, picBtn, ring, seg, select, sheet, strip, tile, today, toast, uid } from './ui.js';
import { MEAL_PICS, TASK_PICS, picFor, splitFoods } from './pics.js';
import * as S from './stock.js';
import { gymTiles } from './views-gym.js';

const edit = { shop: false, cook: false };   // pencil in the header switches a page to editing
export const leaveEdit = () => { edit.shop = edit.cook = false; };
actions['edit-mode'] = (d) => { edit[d.k] = !edit[d.k]; commit(); };

/* ---------- shared lookups (your edits win over the built-in plan) ---------- */
const meal = (d, i) => {
  const e = state.mealEdits[`${d}-${i}`], own = e && e.name !== MENU[d][i].name; // renamed: find a picture for the new name
  return { ...MENU[d][i], short: own ? e.name : SHORT[d][i][0], det: e ? '' : SHORT[d][i][1], pic: own ? picFor(e.name) || e.ing.map(picFor).find(Boolean) || '' : MEAL_PICS[d][i], ...(e || {}) };
};
const task = (s, t) => ({ ...t, pic: TASK_PICS[`${s}.${t.id}`] || '', ...(state.cook.edits[`${s}.${t.id}`] || {}) });
const foods = (list, check) => splitFoods(list).map((x) => [picFor(x), x, !!check && S.lacking(state.home, S.lineUse(x), today()).length > 0]);

/* ---------- home stock: what the plan uses and what is there ---------- */
const mealUse = (d, i) => { const e = state.mealEdits[`${d}-${i}`]; return (!e || e.name === MENU[d][i].name) && S.WHOLE[`${d}-${i}`] || S.usesOf((e || MENU[d][i]).ing); };
const taskUse = (s, t) => S.usesOf(task(s, t).need);
const listed = (trip) => TRIPS[trip].items.filter((x) => !state.shop.removed[x.id]).map((x) => { const y = { ...x, ...(state.shop.edits[x.id] || {}) }; return { ...y, f: S.keyOf(y.name, y.qty) }; });
const ctx = () => ({ home: state.home, start: state.start, today: today(), items: listed, mealUse, taskUse });
const tracking = () => Object.keys(state.home.log).some((s) => s.startsWith('shop:')); // nothing is called missing before the first shop
function bookTask(s, t, date, extra, src = S.cookSrc(s, date, t.id)) {
  const change = {}; for (const [k, n] of Object.entries(taskUse(s, t))) if (S.food(k).unit !== 'has') change[k] = -n;
  S.book(state.home, src, task(s, t).title, { ...change, ...S.MAKES[`${s}.${t.id}`] }, date, extra);
}
/** Eating from a box that was never ticked as cooked means it was cooked, so book that first. */
function bookMeal(date, i) {
  const d = L.dow(date), uses = mealUse(d, i), autos = [], change = {};
  for (const [k, n] of Object.entries(uses)) {
    if (S.food(k).unit !== 'has') change[k] = -n;
    const m = S.food(k).cooked && S.has(state.home, k) < n && S.makerOf(k, date); if (!m || (state.start && m.date < L.addDays(state.start, -1))) continue;
    const src = S.cookSrc(m.s, m.date, m.t); if (state.home.log[src]) continue;
    bookTask(m.s, COOK[m.s].tasks.find((t) => t.id === m.t), m.date, { auto: 1 }); autos.push(src);
  }
  S.book(state.home, S.mealSrc(date, i), meal(d, i).short, change, date, autos.length ? { autos } : {});
}
function unbookMeal(date, i) {
  const src = S.mealSrc(date, i), { autos = [] } = state.home.log[src] || {}; S.unbook(state.home, src);
  // take the cooking back too, unless another meal already ate from the same boxes
  for (const a of autos) { const e = state.home.log[a]; if (e?.auto && Object.entries(e.d).every(([k, n]) => n < 0 || S.has(state.home, k) >= n)) S.unbook(state.home, a); }
}
/** Should this meal's food be checked against home? Only today, before it is eaten or cooked. */
const checkMeal = (d, i) => { const t = today(); if (d !== L.dow(t) || state.meals[t]?.[i] || !tracking() || (state.start && t < state.start)) return false; const w = Object.keys(mealUse(d, i)).find((k) => S.WHOLE[`${d}-${i}`]?.[k]), m = w && S.makerOf(w, t); return !(m && state.home.log[S.cookSrc(m.s, m.date, m.t)]); };
const cookKey = (s, date) => `${s}:${L.sessionDate(COOK[s].day, date, state.start, COOK[s].fresh)}`;
function cookCount(s, date) {
  const ticks = state.cook.ticks[cookKey(s, date)] || {};
  let n = 0, total = 0;
  for (const t of COOK[s].tasks) task(s, t).steps.forEach((_, i) => { total++; if (ticks[`${t.id}${i}`]) n++; });
  return { n, total };
}
const keptKey = (x) => x.key || S.keyOf(x.name) || `n:${x.name.toLowerCase()}`; // things you always want at home
/** The list for one trip: what the plan needs minus what is at home, plus your own items.
 *  `cov` marks food you do not have to buy, `n` is the amount in the food's own unit. */
function shopItems(trip, key) {
  const { edits, removed, custom } = state.shop, { log } = state.home, pre = `shop:${key}:`, plan = S.shopping(ctx(), trip, key.split(':')[1]);
  const amt = (x) => { const a = S.amount(x.qty); return a ? S.toUnits(x.f, a.lo, a.u) : S.food(x.f).unit === 'has' ? 1 : S.food(x.f).pack || S.food(x.f).use; };
  const base = listed(trip).map((x) => { if (!plan.inPlan(x.f)) return { ...x, n: amt(x) }; const r = plan.of[x.f]; return r?.buy ? { ...x, n: S.buyAmount(x.f, r.need, r.have, amt(x)) } : { ...x, n: 0, cov: true, have: r?.have ?? S.has(state.home, x.f) }; });
  const mine = custom.filter((x) => x.trip === trip && (!x.once || x.once === key)).map((x) => { const f = S.keyOf(x.name, x.qty) || `n:${x.name.toLowerCase()}`; return { ...x, f, n: amt({ ...x, f }), own: true }; });
  // food the plan needs that is on neither list, and things you always keep. Food you removed or swapped stays off.
  const known = new Set([...base, ...mine].map((x) => x.f)), off = new Set(S.planItems(trip).filter((x) => removed[x.id] || edits[x.id]).map((x) => x.f)), more = {};
  for (const [k, r] of Object.entries(plan.of)) if (r.buy) more[k] = r.buy;
  for (const x of state.stock.custom) { const k = keptKey(x); if (!S.has(state.home, k)) more[k] ||= x.n || S.food(k).pack || S.food(k).use; }
  for (const k of Object.keys(more)) if (known.has(k) || off.has(k) || removed[`a-${k}`]) delete more[k];
  for (const s of Object.keys(log)) if (s.startsWith(`${pre}a-`)) more[s.slice(pre.length + 2)] ||= 0;
  const order = (k) => { const i = S.FOOD_KEYS.indexOf(k); return i < 0 ? 999 : i; };
  const extra = Object.keys(more).sort((a, b) => order(a) - order(b)).map((k) => ({ id: `a-${k}`, f: k, name: S.food(k).name, n: more[k], sec: SECTIONS[S.food(k).sec], use: '', extra: true }));
  return [...base, ...mine, ...extra].map((x) => {
    const e = log[pre + x.id], n = e ? e.q : x.n;
    return { ...x, n, on: !!e, cov: !e && x.cov, qty: x.own && !x.qty ? '' : x.own && !e ? x.qty : S.shopFmt(x.f, n) };
  });
}
const shopCount = (trip, date) => { const l = shopItems(trip, `${trip}:${L.tripDate(trip, date, state.start)}`).filter((x) => !x.cov); return { n: l.filter((x) => x.on).length, total: l.length }; };

/* ---------- today ---------- */
export function viewToday(arg) {
  const date = /^\d{4}-\d\d-\d\d$/.test(arg || '') ? arg : today();
  const w = L.planWeek(state.start, date), d = L.dow(date), now = today(), mon = L.mondayOf(date);
  const right = `<a class="ib" href="#/progress" aria-label="Weight and waist">${icon('chart')}</a>${cog}`;
  const ios = /iPhone|iPad/.test(navigator.userAgent), app = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const hint = ios && !app ? `<p class="alert">${icon('load')}<span><b>Add to Home Screen first</b>Tap Share, then Add to Home Screen. Data entered here does not move over.</span></p>` : '';
  if (!state.start) return `<header class="top"><div class="ttl"></div>${cog}</header><section class="start">${logo}${hint}<label class="fld"><span>First Monday</span><input id="startdate" type="date" value="${L.nextMonday(L.addDays(today(), 1))}"></label><button class="btn wide" data-a="set-start">Start</button><p class="note">Shop and cook on the Sunday before.</p><label class="btn text wide filebtn">${icon('load')} Load a backup<input type="file" accept=".json,application/json" data-c="restore" aria-label="Load a backup"></label></section>`;

  let h = head(date === now ? 'Today' : fmtDay(date, { weekday: 'long' }), { sub: w === 0 ? `Starts ${fmtShort(state.start)}` : w > 8 ? '8 weeks done' : `Week ${w} of 8`, right }) + hint +
    `<div class="weeknav"><a class="ib" href="#/today/${L.addDays(date, -7)}" aria-label="Week before">${icon('back')}</a>${strip(DAYS.map((n, i) => { const x = L.addDays(mon, i); return { href: `#/today/${x}`, name: `${n} ${fmtDay(x, { day: 'numeric', month: 'long' })}`, top: n[0], bottom: +x.slice(8), on: x === date, now: x === now }; }))}<a class="ib" href="#/today/${L.addDays(date, 7)}" aria-label="Week after">${icon('next')}</a></div>`;
  if (w > 8) h += `<p class="alert">${icon('clock')}<span><b>8 weeks done</b>Your plan says stop here and take a break.</span></p>`;
  if (state.eatMore || L.losingTooFast(state.weigh, now)) h += `<a class="alert" href="#/progress">${icon('up')}<span><b>Eat more: 2,200 kcal</b></span></a>`;

  const tiles = [];
  if (d === 6 || d === 2) { const t = d === 6 ? 'sun' : 'wed', s = shopCount(t, date); tiles.push(tile({ href: `#/shop/${t}`, mark: ring('shop', s.n, s.total), title: 'Shop' })); }
  for (const [k, c] of Object.entries(COOK)) if (c.day === d && !(k === 'sunfresh' && w === 0)) { const s = cookCount(k, date); tiles.push(tile({ href: `#/cook/${k}`, mark: ring(c.fresh ? 'flame' : 'cook', s.n, s.total), title: c.fresh ? c.name : 'Cook' })); }
  if (w > 0) tiles.push(...gymTiles(date));
  h += tiles.length ? `<section class="tiles">${tiles.join('')}</section>` : '';
  if (w === 0) return h;

  const eaten = state.meals[date] || {}, k = state.thaw[date] || {}, b = state.habits[date] || {};
  h += `<section class="list">${MEAL_SLOTS.map((slot, i) => { const x = meal(d, i), miss = date === now && checkMeal(d, i) && foods(x.ing, true).some((y) => y[2]); return `<div class="row meal ${eaten[i] ? 'on' : ''}"><button class="hit" data-a="meal" data-d="${d}" data-i="${i}">${pic(x.pic)}<span class="t">${esc(x.short)}</span>${miss ? `<span class="src warn" role="img" aria-label="Something is not at home">${icon('shop')}</span>` : ''}</button>
    <button class="hitbox" role="checkbox" aria-checked="${!!eaten[i]}" aria-label="${slot} eaten" data-a="eat" data-date="${date}" data-i="${i}"><span class="box">${tick}</span></button></div>`; }).join('')}</section>`;
  if (THAW[d]) h += `<section class="list"><h2>${icon('snow')}Thaw tonight</h2>${THAW[d].map((x, i) => checkRow({ on: k[i], a: 'thaw', data: `data-date="${date}" data-i="${i}"`, title: x, left: picBtn(picFor(x), x) })).join('')}</section>`;
  const inp = (ic, label, c, val, unit, mode) => `<label class="cell">${icon(ic)}<input ${c} data-date="${date}" inputmode="${mode}" placeholder="–" value="${val ?? ''}" aria-label="${label}"><span>${unit}</span></label>`;
  h += `<section class="cells"><button class="cell ${b.creatine ? 'on' : ''}" role="checkbox" aria-checked="${!!b.creatine}" data-a="creatine" data-date="${date}">${icon('pill')}<span class="box">${tick}</span><span>creatine</span></button>
    ${inp('steps', 'Steps, goal 10,000', 'data-c="habit" data-k="steps"', b.steps, 'steps', 'numeric')}${inp('bed', 'Hours of sleep, goal 7 to 9', 'data-c="habit" data-k="sleep"', b.sleep, 'h sleep', 'decimal')}${inp('scale', 'Weight in kg, 3 mornings a week', 'data-c="weigh"', state.weigh[date], 'kg', 'decimal')}</section>`;
  return h;
}
actions['set-start'] = () => {
  const v = document.getElementById('startdate').value; if (!v) return;
  state.start = L.nextMonday(v); commit(); toast(`Week 1 starts on ${fmtShort(state.start)}`);
};
actions.eat = (d) => { const m = (state.meals[d.date] ||= {}); m[d.i] = !m[d.i]; (m[d.i] ? bookMeal : unbookMeal)(d.date, +d.i); commit(); };
actions.thaw = (d) => { (state.thaw[d.date] ||= {})[d.i] = !state.thaw[d.date]?.[d.i]; commit(); };
actions.creatine = (d) => { const h = (state.habits[d.date] ||= {}); h.creatine = !h.creatine; if (h.creatine) S.book(state.home, `creatine:${d.date}`, 'Taken', { creatine: -S.food('creatine').use }, d.date); else S.unbook(state.home, `creatine:${d.date}`); commit(); };
changes.habit = (el) => {
  const max = el.dataset.k === 'sleep' ? 24 : 200000;
  let v = num(el.dataset.k === 'steps' ? el.value.replace(/[\s.,]/g, '') : el.value); if (v !== null && (v < 0 || v > max)) { v = null; toast('Check that number'); }
  const h = (state.habits[el.dataset.date] ||= {}); if (v === null) delete h[el.dataset.k]; else h[el.dataset.k] = v; commit();
};
changes.weigh = (el) => {
  const v = num(el.value);
  if (v === null) delete state.weigh[el.dataset.date]; else if (v < 30 || v > 300) toast('Check that number'); else state.weigh[el.dataset.date] = v;
  commit();
};

/* ---------- shopping ---------- */
export function viewShop(arg) {
  const tab = ['sun', 'wed', 'home'].includes(arg) ? arg : L.defaultTrip(today(), state.start);
  const lbl = (t) => fmtDay(L.tripDate(t, today(), state.start), { weekday: 'short', day: 'numeric' });
  const segs = seg([['#/shop/sun', lbl('sun'), 'Sunday list'], ['#/shop/wed', lbl('wed'), 'Wednesday list'], ['#/shop/home', icon('home'), 'At home']], `#/shop/${tab}`);
  if (tab === 'home') return viewHome(segs);
  const date = L.tripDate(tab, today(), state.start), key = `${tab}:${date}`, all = shopItems(tab, key), items = all.filter((x) => !x.cov), cov = all.filter((x) => x.cov), n = items.filter((x) => x.on).length, left = items.length - n, ed = edit.shop;
  const shown = ed ? all : state.shop.hideDone ? items.filter((x) => !x.on) : items;
  const row = (x) => {
    const p = picFor(x.name), data = `data-key="${key}" data-id="${esc(x.id)}"`;
    if (ed) return `<div class="row">${pic(p)}${x.extra ? `<span class="t">${esc(x.name)}</span>${ib('x', `Remove ${esc(x.name)}`, 'item-del', `data-id="${esc(x.id)}"`)}` : `<button class="hit" data-a="item-edit" data-trip="${tab}" data-id="${x.id}"><span class="t">${esc(x.name)}</span><span class="q">${esc(x.cov ? '' : x.qty)}</span>${icon('edit')}</button>`}</div>`;
    return `<div class="row check ${x.on ? 'on' : ''}">${picBtn(p, x.name, [x.qty, x.use].filter(Boolean).join(' · '))}<button class="hit" role="checkbox" aria-checked="${x.on}" data-a="buy" ${data}><span class="t">${esc(x.name)}</span></button>${x.qty ? `<button class="amt" data-a="buy-amt" ${data} aria-label="${esc(x.name)}, ${esc(x.qty)}. Change the amount you bought">${esc(x.qty)}</button>` : ''}<button class="hitbox" aria-hidden="true" tabindex="-1" data-a="buy" ${data}><span class="box" ${x.on ? 'aria-checked="true"' : ''}>${tick}</span></button></div>`;
  };
  return head(left ? `${left} left` : 'All bought', { right: ib('plus', 'Add item', 'item-add', `data-trip="${tab}"`) + ib(ed ? 'check' : 'edit', ed ? 'Finish editing' : 'Edit the list', 'edit-mode', 'data-k="shop"', ed) + cog }) + segs + `<div class="barrow">${bar(n, items.length)}${ib(state.shop.hideDone ? 'eyeoff' : 'eye', state.shop.hideDone ? 'Show bought items' : 'Hide bought items', 'hide-done')}</div>` +
    (left ? '' : `<a class="btn wide" href="#/cook/${tab}">${icon('cook')} Cook</a>`) +
    SECTIONS.map((s) => { const l = shown.filter((x) => (SECTIONS.includes(x.sec) ? x.sec : 'Other') === s); return l.length ? `<section class="list"><h2>${s}</h2>${l.map(row).join('')}</section>` : ''; }).join('') +
    (cov.length && !ed ? `<details class="fold"><summary>${icon('home')}<span class="t">No need to buy</span><span class="q">${cov.length}</span></summary>${cov.map((x) => `<div class="row">${picBtn(picFor(x.name), x.name, x.use)}<button class="hit" data-a="buy-amt" data-key="${key}" data-id="${x.id}"><span class="t">${esc(x.name)}</span><span class="q">${x.have ? `${S.fmt(x.f, x.have)} at home` : ''}</span></button></div>`).join('')}</details>` : '') +
    (ed && n ? `<button class="btn text wide" data-a="untick" data-key="${key}">Untick all</button>` : '');
}
const shopItem = (d) => shopItems(d.key.split(':')[0], d.key).find((x) => x.id === d.id);
function buy(d, n) { // n: what you really bought, in the food's own unit
  const x = shopItem(d), src = `shop:${d.key}:${d.id}`; if (!x) return;
  S.unbook(state.home, src); if (n > 0) S.book(state.home, src, 'Bought', { [x.f]: n }, today(), { q: n });
}
actions.buy = (d) => { const x = shopItem(d); if (x) buy(d, x.on ? 0 : x.n || S.food(x.f).pack || S.food(x.f).use); commit(); };
/** A number with − and + around it. */
const stepper = (k, n) => { const { unit } = S.food(k); return `<div class="stepper"><button type="button" class="ib" data-a="step-n" data-by="${unit === 'g' || unit === 'ml' ? -50 : -1}" aria-label="Less">${icon('minus')}</button><label><input name="n" inputmode="decimal" autocomplete="off" value="${n}" aria-label="Amount"><span>${unit ? unit + (/^(g|ml)$/.test(unit) ? '' : 's') : 'pieces'}</span></label><button type="button" class="ib" data-a="step-n" data-by="${unit === 'g' || unit === 'ml' ? 50 : 1}" aria-label="More">${icon('plus')}</button></div>`; };
actions['step-n'] = (d, el) => { const i = el.parentElement.querySelector('input'); i.value = Math.max(0, Math.round(((num(i.value) || 0) + +d.by) * 100) / 100); };
const readN = (f) => { const n = num(f.n); if (n === null || n < 0 || n > 1e5) { toast('Check that number'); return null; } return n; };
actions['buy-amt'] = (d) => {
  const x = shopItem(d); if (!x) return; const has = S.food(x.f).unit === 'has';
  sheet(`${hero(picFor(x.name))}<h2>${esc(x.name)}</h2>${has ? '' : `<p>How much did you buy?</p>${stepper(x.f, x.n || S.food(x.f).pack || S.food(x.f).use)}`}<button class="btn">${icon('check')} Bought</button>`, (f) => { const n = has ? 1 : readN(f); if (n === null) return false; buy(d, n); });
};
actions['hide-done'] = () => { state.shop.hideDone = !state.shop.hideDone; commit(); };
actions.untick = (d) => confirmSheet('Untick all?', 'This also takes the food out of your home stock.', 'Untick', () => { for (const s of Object.keys(state.home.log)) if (s.startsWith(`shop:${d.key}:`)) S.unbook(state.home, s); });
const secOpts = SECTIONS.map((s) => [s, s]);
actions['item-add'] = (d) => sheet(`<h2>Add item</h2>${field('Item', 'name', '', 'required autocomplete="off"')}${field('Amount', 'qty', '', 'autocomplete="off"')}${select('Section', 'sec', secOpts, 'Other')}
  ${select('Repeat', 'often', [['once', 'Once'], ['weekly', 'Every week']], 'once')}<button class="btn">Add</button>`, (f) => {
  if (!f.name.trim()) return false;
  state.shop.custom.push({ id: 'c' + uid(), trip: d.trip, name: f.name.trim(), qty: f.qty.trim(), sec: f.sec, use: '', once: f.often === 'once' ? `${d.trip}:${L.tripDate(d.trip, today(), state.start)}` : null });
});
actions['item-edit'] = (d) => {
  const own = state.shop.custom.find((x) => x.id === d.id), base = TRIPS[d.trip].items.find((x) => x.id === d.id);
  const x = own || { ...base, ...(state.shop.edits[d.id] || {}) };
  sheet(`<h2>Edit item</h2>${field('Item', 'name', x.name, 'required')}${field('Amount', 'qty', x.qty)}${select('Section', 'sec', secOpts, x.sec)}
    <button class="btn">Save</button><button type="button" class="btn text danger" data-a="item-del" data-id="${d.id}">Remove</button>`, (f) => {
    if (!f.name.trim()) return false;
    const v = { name: f.name.trim(), qty: f.qty.trim(), sec: f.sec };
    if (own) Object.assign(own, v); else state.shop.edits[d.id] = v;
  });
};
actions['item-del'] = (d) => {
  if (d.id.startsWith('a-')) state.stock.custom = state.stock.custom.filter((x) => keptKey(x) !== d.id.slice(2));
  if (state.shop.custom.some((x) => x.id === d.id)) state.shop.custom = state.shop.custom.filter((x) => x.id !== d.id); else state.shop.removed[d.id] = 1;
  actions['close-sheet'](); commit(); toast('Removed');
};

/* ---------- at home ---------- */
function viewHome(segs) {
  const { home } = state, t = today(), keys = Object.keys(home.have).filter((k) => S.has(home, k) > 0), short = S.runningShort(ctx());
  const row = (k, right) => { const f = S.food(k); return `<div class="row"><button class="hit" data-a="food" data-k="${esc(k)}">${pic(f.pic || picFor(f.name))}<span class="t">${esc(f.name)}</span>${right}</button></div>`; };
  const amt = (k) => (S.isOld(home, k, t) ? '<span class="lvl low">Old?</span>' : '') + (S.food(k).unit === 'has' ? '' : `<span class="q">${S.fmt(k, S.has(home, k))}</span>`);
  const group = (name, ic, l) => (l.length ? `<section class="list"><h2>${ic ? icon(ic) : ''}${name}</h2>${l.join('')}</section>` : '');
  return head('At home', { right: ib('plus', 'Add food you have at home', 'food-add') + cog }) + segs +
    group('Not enough until the next shop', 'shop', short.map(({ k, miss }) => row(k, `<span class="lvl low">${S.food(k).unit === 'has' ? 'None' : `${S.fmt(k, miss)} short`}</span>`))) +
    group('Cooked', 'box', keys.filter((k) => S.food(k).cooked).map((k) => row(k, amt(k)))) +
    SECTIONS.map((s, i) => group(s, '', keys.filter((k) => S.food(k).sec === i).sort((a, b) => (S.food(a).name < S.food(b).name ? -1 : 1)).map((k) => row(k, amt(k))))).join('') +
    (keys.length ? '' : `<p class="note">Nothing at home yet. What you tick on a list appears here, and what you cook or eat is taken off.</p>`);
}
const kept = (k) => state.stock.custom.find((x) => keptKey(x) === k);
const keepBox = (k) => `<label class="chk"><input type="checkbox" name="keep" ${kept(k) ? 'checked' : ''}> Put on the list when it runs out</label>`;
function setKept(k, on, n) { if (on && !kept(k)) state.stock.custom.push({ id: 'k' + uid(), key: k, n, name: S.food(k).name }); if (!on) state.stock.custom = state.stock.custom.filter((x) => keptKey(x) !== k); }
actions.food = ({ k }) => {
  const f = S.food(k), n = S.has(state.home, k), t = today(), has = f.unit === 'has', own = k.startsWith('n:');
  const log = Object.values(state.home.log).filter((e) => e.d[k]).reverse().sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, 8);
  const sign = (e) => { const v = e.q ?? e.d[k]; return has ? '' : `${v > 0 ? '+' : '−'}${S.fmt(k, Math.abs(v))}`; };
  sheet(`${hero(f.pic || picFor(f.name))}<h2>${esc(f.name)}</h2>${S.isOld(state.home, k, t) ? `<p class="alert">${icon('clock')}<span><b>Still good?</b>From ${fmtShort(state.home.at[k])}. Not counted for meals. Save it if it is fine.</span></p>` : ''}
    ${has ? '' : stepper(k, n)}${own ? keepBox(k) : ''}<div class="btns">${has && n ? '' : `<button class="btn">${has ? 'I have it' : 'Save'}</button>`}${n ? `<button type="button" class="btn ghost" data-a="food-out" data-k="${esc(k)}">Used up</button>` : ''}</div>
    ${log.length ? `<table>${log.map((e) => `<tr><td>${fmtShort(e.at)}</td><td>${esc(e.n)}</td><td><b>${sign(e)}</b></td></tr>`).join('')}</table>` : ''}`, (v) => {
    const c = has ? 1 : readN(v); if (c === null) return false;
    S.count(state.home, k, c, t, uid()); if (own) setKept(k, !!v.keep, c || n);
  });
};
actions['food-out'] = ({ k }) => { S.count(state.home, k, 0, today(), uid()); actions['close-sheet'](); commit(); };
actions['food-add'] = () => sheet(`<h2>Add food</h2>${field('Food', 'name', '', 'required autocomplete="off"')}${field('Amount', 'qty', '', 'autocomplete="off" placeholder="500 g, 6, 1 pack"')}<label class="chk"><input type="checkbox" name="keep"> Put on the list when it runs out</label><button class="btn">Add</button>`, (f) => {
  const k = S.keyOf(f.name, f.qty); if (!k) { toast('Add a name'); return false; }
  const a = S.amount(f.qty); S.count(state.home, k, S.food(k).unit === 'has' ? 1 : S.has(state.home, k) + (a ? S.toUnits(k, a.lo, a.u) : S.food(k).pack || S.food(k).use), today(), uid());
  if (k.startsWith('n:') && f.keep) setKept(k, true, S.has(state.home, k));
});

/* ---------- menu ---------- */
export function viewMenu(arg) {
  const d = /^[0-6]$/.test(arg || '') ? +arg : L.dow(today());
  return head(DAYS[d], { right: ib('scale', 'Portions', 'portions') + cog }) + strip(DAYS.map((x, i) => ({ href: `#/menu/${i}`, name: x, top: x.slice(0, 2), on: i === d, now: i === L.dow(today()) }))) +
    `<section class="list big">${MEAL_SLOTS.map((slot, i) => { const x = meal(d, i); return `<div class="row"><button class="hit" data-a="meal" data-d="${d}" data-i="${i}">${pic(x.pic)}<span class="txt"><span class="t">${esc(x.short)}</span>${x.det ? `<span class="s">${esc(x.det)}</span>` : ''}</span>${x.from ? `<span class="src" title="${COOK[x.from].fresh ? 'Cook today' : 'Already cooked'}">${icon(COOK[x.from].fresh ? 'flame' : 'box')}</span>` : ''}</button></div>`; }).join('')}</section>
    <p class="legend"><span>${icon('box')} from the box</span><span>${icon('flame')} cook today</span></p>`;
}
actions.meal = (d) => {
  const x = meal(+d.d, +d.i);
  sheet(`${hero(x.pic)}<h2>${esc(x.short)}</h2>${ings(foods(x.ing, checkMeal(+d.d, +d.i)))}<ol class="steps">${x.steps.map((y) => `<li>${esc(y)}</li>`).join('')}</ol>
    <div class="btns">${x.from && COOK[x.from].fresh ? `<a class="btn" href="#/cook/${x.from}" data-a="close-sheet">${icon('flame')} Cook</a>` : ''}<button type="button" class="btn ghost" data-a="meal-edit" data-d="${d.d}" data-i="${d.i}">${icon('edit')} Edit</button></div>`);
};
actions['meal-edit'] = (d) => {
  const k = `${d.d}-${d.i}`, x = meal(+d.d, +d.i);
  sheet(`<h2>Edit meal</h2>${field('Name', 'name', x.name, 'required')}${area('Ingredients, one per line', 'ing', x.ing.join('\n'))}${area('Steps, one per line', 'steps', x.steps.join('\n'))}
    <p class="note">The shopping list follows the ingredients.</p><button class="btn">Save</button>
    ${state.mealEdits[k] ? `<button type="button" class="btn text danger" data-a="meal-reset" data-k="${k}">Restore original</button>` : ''}`,
  (f) => { if (!f.name.trim()) return false; state.mealEdits[k] = { name: f.name.trim(), ing: lines(f.ing), steps: lines(f.steps) }; });
};
actions['meal-reset'] = (d) => { delete state.mealEdits[d.k]; actions['close-sheet'](); commit(); };
actions.portions = () => sheet(`<h2>Portions</h2><p>${PORTIONS.intro}</p>${PORTIONS.rows.map(([a, b]) => `<h3>${a}</h3><p>${b}</p>`).join('')}`);

/* ---------- cooking ---------- */
export function viewCook(arg) {
  if (COOK[arg]) return viewSession(arg);
  const t = today(), all = Object.keys(COOK).map((k) => ({ k, c: COOK[k], date: L.sessionDate(COOK[k].day, t, state.start, COOK[k].fresh), ...cookCount(k, t) })).sort((a, b) => (a.date < b.date ? -1 : 1));
  const row = ({ k, c, date, n, total }) => linkRow({ href: `#/cook/${k}`, title: c.name, sub: (date === t ? '<b class="nowt">Today</b>' : fmtDay(date, c.fresh ? { weekday: 'short', day: 'numeric' } : { day: 'numeric', month: 'short' })) + `, ${c.time}`, left: ring(c.fresh ? 'flame' : 'cook', n, total), right: `<span class="minis">${[...new Set(c.tasks.map((x) => task(k, x).pic).filter(Boolean))].map(pic).join('')}</span>` });
  return head('Cook', { right: cog }) + `<section class="list big">${all.filter((x) => !x.c.fresh).map(row).join('')}</section><section class="list"><h2>Fresh</h2>${all.filter((x) => x.c.fresh).map(row).join('')}</section>
    <section class="rules">${SAFETY.map(([ic, a, b]) => `<div>${icon(ic)}<b>${a}</b><span>${b}</span></div>`).join('')}</section>`;
}
function viewSession(k) {
  const c = COOK[k], t = today(), key = cookKey(k, t), ticks = state.cook.ticks[key] || {}, { n, total } = cookCount(k, t), ed = edit.cook, tasks = c.tasks.map((x) => task(k, x));
  return head(c.name, { back: '#/cook', right: ib('list', 'All ingredients', 'needs', `data-s="${k}"`) + ib(ed ? 'check' : 'edit', ed ? 'Finish editing' : 'Edit the steps', 'edit-mode', 'data-k="cook"', ed) }) + bar(n, total) +
    tasks.map((x) => `<section class="list task"><h2>${x.pack ? icon(x.title === 'Freezer' ? 'snow' : 'box') : picBtn(x.pic, x.title)}${esc(x.title)}${ed ? ib('edit', `Edit ${esc(x.title)}`, 'task-edit', `data-s="${k}" data-t="${x.id}"`) : ''}</h2>${x.need?.length ? ings(foods(x.need, tracking() && !state.home.log[`cook:${key}:${x.id}`]), true) : ''}
      ${x.steps.map((s, i) => checkRow({ on: ticks[`${x.id}${i}`], a: 'step', data: `data-key="${key}" data-id="${x.id}${i}"`, title: esc(s.text),
        right: s.min ? `<button class="timer" data-a="timer-start" data-min="${s.min}" data-label="${esc(x.title)}" aria-label="Start ${s.min} minute timer">${icon('clock')}${s.min}</button>` : '' })).join('')}</section>`).join('') +
    `<p class="note">Timers ring only while the app is open.</p>${n && ed ? `<button class="btn text wide" data-a="cook-reset" data-key="${key}">Untick all</button>` : ''}`;
}
actions.needs = (d) => sheet(`<h2>Get out</h2>${ings(foods(COOK[d.s].tasks.flatMap((x) => task(d.s, x).need || [])))}`);
actions.step = (d) => {
  const t = (state.cook.ticks[d.key] ||= {}); if (t[d.id]) delete t[d.id]; else t[d.id] = 1;
  // the last step of a task takes its food out of stock and puts the boxes in
  const s = d.key.split(':')[0], base = COOK[s].tasks.find((x) => d.id.startsWith(x.id)), src = `cook:${d.key}:${base.id}`, e = state.home.log[src];
  if (!base.pack) {
    const done = task(s, base).steps.every((_, i) => t[`${base.id}${i}`]);
    if (done && !e) { bookTask(s, base, today(), {}, src); toast('Home stock updated'); } else if (done) delete e.auto; else if (e && !e.auto) S.unbook(state.home, src);
  }
  commit();
};
actions['cook-reset'] = (d) => confirmSheet('Untick all?', '', 'Untick', () => { delete state.cook.ticks[d.key]; for (const [s, e] of Object.entries(state.home.log)) if (s.startsWith(`cook:${d.key}:`) && !e.auto) S.unbook(state.home, s); });
actions['task-edit'] = (d) => {
  const k = `${d.s}.${d.t}`, t = task(d.s, COOK[d.s].tasks.find((x) => x.id === d.t));
  sheet(`<h2>Edit</h2>${field('Title', 'title', t.title, 'required')}${t.pack ? '' : area('Ingredients, one per line', 'need', (t.need || []).join('\n'))}
    ${area('Steps, one per line', 'steps', t.steps.map((s) => s.text + (s.min ? ` [${s.min} min]` : '')).join('\n'), '[20 min] at the end adds a timer.')}<button class="btn">Save</button>
    ${state.cook.edits[k] ? `<button type="button" class="btn text danger" data-a="task-reset" data-k="${k}">Restore original</button>` : ''}`, (f) => {
    if (!f.title.trim() || !lines(f.steps).length) { toast('Add a title and at least one step'); return false; }
    state.cook.edits[k] = { title: f.title.trim(), need: lines(f.need || ''), steps: lines(f.steps).map((l) => { const m = /^(.*?)\s*\[(\d+)\s*min\]$/.exec(l); return m && +m[2] > 0 ? { text: m[1], min: +m[2] } : { text: l }; }) };
  });
};
actions['task-reset'] = (d) => { delete state.cook.edits[d.k]; actions['close-sheet'](); commit(); };

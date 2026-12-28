import { state } from './store.js';
import * as L from './logic.js';
import { DAYS, MEAL_SLOTS, MENU, PORTIONS, SECTIONS, TRIPS, STOCK, COOK, THAW, SAFETY } from './data-food.js';
import { actions, changes, area, bar, checkRow, commit, confirmSheet, esc, field, fmtDay, fmtShort, head, icon, linkRow, lines, num, seg, select, sheet, today, toast, uid } from './ui.js';
import { gymToday } from './views-gym.js';

/* ---------- shared lookups (your edits win over the built-in plan) ---------- */
const meal = (d, i) => ({ ...MENU[d][i], ...(state.mealEdits[`${d}-${i}`] || {}) });
const task = (s, t) => ({ ...t, ...(state.cook.edits[`${s}.${t.id}`] || {}) });
const cookKey = (s, date) => `${s}:${L.sessionDate(COOK[s].day, date, state.start, COOK[s].fresh)}`;
function cookCount(s, date) {
  const ticks = state.cook.ticks[cookKey(s, date)] || {};
  let n = 0, total = 0;
  for (const t of COOK[s].tasks) task(s, t).steps.forEach((_, i) => { total++; if (ticks[`${t.id}${i}`]) n++; });
  return { n, total };
}
function shopItems(trip, key) {
  const { edits, removed, custom } = state.shop;
  const base = TRIPS[trip].items.filter((x) => !removed[x.id]).map((x) => ({ ...x, ...(edits[x.id] || {}) }));
  const mine = custom.filter((x) => x.trip === trip && (!x.once || x.once === key));
  const bought = state.stock.bought[key] || {};
  const cup = [...STOCK, ...state.stock.custom].filter((x) => state.stock.low[x.id] || bought[x.id]).map((x) => ({ id: x.id, name: x.name, qty: '', use: 'Running low at home', stock: true, sec: 'From your cupboard' }));
  const ticks = state.shop.ticks[key] || {};
  return [...base, ...mine, ...cup].map((x) => ({ ...x, on: x.stock ? !!bought[x.id] : !!ticks[x.id] }));
}
const shopCount = (trip, date) => { const l = shopItems(trip, `${trip}:${L.tripDate(trip, date, state.start)}`); return { n: l.filter((x) => x.on).length, total: l.length }; };

/* ---------- today ---------- */
export function viewToday(arg) {
  const date = /^\d{4}-\d\d-\d\d$/.test(arg || '') ? arg : today();
  const w = L.planWeek(state.start, date), d = L.dow(date), isToday = date === today();
  const over = !state.start ? 'Set your start date' : w === 0 ? `Starts ${fmtShort(state.start)}` : w > 8 ? 'Eight weeks done' : `Week ${w} of 8`;
  const right = `<a class="ib" href="#/progress" aria-label="Weight and waist">${icon('chart')}</a><a class="ib" href="#/settings" aria-label="Settings">${icon('gear')}</a>`;
  let h = head(fmtDay(date, { weekday: 'long' }), { sub: over, right }) + `
    <div class="daynav"><a class="ib" href="#/today/${L.addDays(date, -1)}" aria-label="Day before">${icon('back')}</a>
    <span>${fmtDay(date, { day: 'numeric', month: 'long' })}${isToday ? '' : ' <a href="#/today">Go to today</a>'}</span>
    <a class="ib" href="#/today/${L.addDays(date, 1)}" aria-label="Day after">${icon('next')}</a></div>`;

  const ios = /iPhone|iPad/.test(navigator.userAgent), app = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  if (ios && !app) h += `<section class="card tip"><h2>Put this on your Home Screen first</h2><p>In Safari tap Share, then Add to Home Screen. Open it from the new icon before you tick anything, because the icon keeps its own data.</p></section>`;
  if (!state.start) return h + `<section class="card"><h2>When do you start?</h2><p>Week 1 starts on a Monday. You shop and cook on the Sunday before.</p>
      <label class="fld"><span>First Monday</span><input id="startdate" type="date" value="${L.nextMonday(L.addDays(today(), 1))}"></label><button class="btn" data-a="set-start">Start the plan</button></section>`;

  if (w > 8) h += `<section class="card tip"><h2>Your 8 weeks are over</h2><p>Your plan says 8 weeks at most. Take a break at normal calories before you do another round. You can set a new start date in Settings.</p></section>`;
  if (state.eatMore || L.losingTooFast(state.weigh, today())) h += `<section class="card tip"><h2>Eat more: 2,200 kcal a day</h2><p>${state.eatMore ? 'You switched this on.' : 'You lost more than 0.7 kg a week for two weeks.'} That is about 250 kcal more than the menu.</p><a class="btn small ghost" href="#/progress">See your weight</a></section>`;

  // shopping and cooking come first
  const jobs = [];
  if (d === 6 || d === 2) {
    const trip = d === 6 ? 'sun' : 'wed', s = shopCount(trip, date);
    jobs.push(linkRow({ href: `#/shop/${trip}`, title: `${TRIPS[trip].name} shopping`, sub: `${s.n} of ${s.total} bought`, left: `<span class="disc">${icon('shop')}</span>` }));
  }
  for (const [k, c] of Object.entries(COOK)) if (c.day === d && !(k === 'sunfresh' && w === 0)) {
    const s = cookCount(k, date);
    jobs.push(linkRow({ href: `#/cook/${k}`, title: c.name, sub: s.n === s.total ? 'Done' : `${c.time}${s.n ? `, ${s.n} of ${s.total} steps done` : ''}`, left: `<span class="disc amb">${icon('cook')}</span>` }));
  }
  if (jobs.length) h += `<section class="card list"><h2>Shop and cook</h2>${jobs.join('')}</section>`;
  if (THAW[d] && w > 0) {
    const k = state.thaw[date] || {};
    h += `<section class="card list"><h2>Tonight: move to the fridge</h2>${THAW[d].map((x, i) => checkRow({ on: k[i], a: 'thaw', data: `data-date="${date}" data-i="${i}"`, title: x })).join('')}</section>`;
  }
  if (w > 0) {
    const eaten = state.meals[date] || {};
    h += `<section class="card list"><h2>Meals <span class="cnt">${Object.values(eaten).filter(Boolean).length} of 5</span></h2>${MEAL_SLOTS.map((s, i) => checkRow({
      on: eaten[i], a: 'eat', data: `data-date="${date}" data-i="${i}"`, title: esc(meal(d, i).name), sub: s.replace(' 2', ''),
      right: `<button class="ib" data-a="meal" data-d="${d}" data-i="${i}" aria-label="How to make it">${icon('next')}</button>` })).join('')}</section>`;
    h += gymToday(date);
    const b = state.habits[date] || {};
    h += `<section class="card list"><h2>Daily habits</h2>
      ${checkRow({ on: b.creatine, a: 'creatine', data: `data-date="${date}"`, title: 'Creatine', sub: '3–5 g' })}
      <label class="row inp"><span class="txt"><span class="t">Steps</span><span class="s">Goal 10,000</span></span><input data-c="habit" data-k="steps" data-date="${date}" inputmode="numeric" placeholder="0" value="${b.steps ?? ''}"></label>
      <label class="row inp"><span class="txt"><span class="t">Sleep, hours</span><span class="s">Goal 7–9</span></span><input data-c="habit" data-k="sleep" data-date="${date}" inputmode="decimal" placeholder="0" value="${b.sleep ?? ''}"></label></section>`;
    const n = Object.keys(state.weigh).filter((x) => L.mondayOf(x) === L.mondayOf(date)).length;
    h += `<section class="card list"><h2>Weigh-in <span class="cnt">${Math.min(n, 3)} of 3 this week</span></h2>
      <label class="row inp"><span class="txt"><span class="t">Weight, kg</span><span class="s">Morning, before breakfast</span></span><input data-c="weigh" data-date="${date}" inputmode="decimal" placeholder="kg" value="${state.weigh[date] ?? ''}"></label></section>`;
  }
  return h;
}
actions['set-start'] = () => {
  const v = document.getElementById('startdate').value; if (!v) return;
  state.start = L.nextMonday(v); commit(); toast(`Week 1 starts on ${fmtShort(state.start)}`);
};
actions.eat = (d) => { (state.meals[d.date] ||= {})[d.i] = !state.meals[d.date]?.[d.i]; commit(); };
actions.thaw = (d) => { (state.thaw[d.date] ||= {})[d.i] = !state.thaw[d.date]?.[d.i]; commit(); };
actions.creatine = (d) => { const h = (state.habits[d.date] ||= {}); h.creatine = !h.creatine; commit(); };
changes.habit = (el) => {
  const max = el.dataset.k === 'sleep' ? 24 : 200000;
  let v = num(el.dataset.k === 'steps' ? el.value.replace(/[\s.,]/g, '') : el.value); if (v !== null && (v < 0 || v > max)) { v = null; toast('That number looks wrong'); }
  const h = (state.habits[el.dataset.date] ||= {}); if (v === null) delete h[el.dataset.k]; else h[el.dataset.k] = v; commit();
};
changes.weigh = (el) => {
  const v = num(el.value);
  if (v === null) delete state.weigh[el.dataset.date]; else if (v < 30 || v > 300) toast('That number looks wrong'); else state.weigh[el.dataset.date] = v;
  commit();
};

/* ---------- shopping ---------- */
export function viewShop(arg) {
  const tab = ['sun', 'wed', 'home'].includes(arg) ? arg : L.defaultTrip(today(), state.start);
  const segs = seg([['#/shop/sun', 'Sunday'], ['#/shop/wed', 'Wednesday'], ['#/shop/home', 'At home']], `#/shop/${tab}`);
  if (tab === 'home') {
    const list = [...STOCK, ...state.stock.custom];
    return head('At home', { sub: 'Cupboard' }) + segs + `<p class="lead">Tap what is running low. It goes on your shopping list until you buy it.</p>
      <section class="card list">${list.map((x) => `<div class="row"><span class="txt"><span class="t">${esc(x.name)}</span>${x.note ? `<span class="s">${esc(x.note)}</span>` : ''}</span>
      ${x.custom ? `<button class="ib" data-a="stock-del" data-id="${x.id}" aria-label="Remove ${esc(x.name)}">${icon('x')}</button>` : ''}
      <button class="pill ${state.stock.low[x.id] ? 'warn' : ''}" aria-pressed="${!!state.stock.low[x.id]}" data-a="stock" data-id="${x.id}">${state.stock.low[x.id] ? 'Low' : 'Enough'}</button></div>`).join('')}</section>
      <button class="btn ghost wide" data-a="stock-add">${icon('plus')} Add something you keep at home</button>`;
  }
  const date = L.tripDate(tab, today(), state.start), key = `${tab}:${date}`, items = shopItems(tab, key), n = items.filter((x) => x.on).length;
  const shown = state.shop.hideDone ? items.filter((x) => !x.on) : items;
  const secs = [...SECTIONS, 'From your cupboard'];
  return head(`${TRIPS[tab].name} shop`, { sub: `${fmtShort(date)}, for ${TRIPS[tab].covers}`, right: `<button class="ib" data-a="item-add" data-trip="${tab}" aria-label="Add item">${icon('plus')}</button>` }) + segs + `
    <div class="prog"><p><b>${n}</b> of ${items.length} bought</p><button class="pill" aria-pressed="${state.shop.hideDone}" data-a="hide-done">${state.shop.hideDone ? 'Show bought' : 'Hide bought'}</button>${bar(n, items.length)}</div>` +
    (n === items.length ? `<section class="card tip"><h2>Everything is bought</h2><p>Next: <a href="#/cook/${tab}">${COOK[tab].name}</a>.</p></section>` : '') +
    secs.map((s) => {
      const l = shown.filter((x) => (secs.includes(x.sec) ? x.sec : 'Other') === s); if (!l.length) return '';
      return `<section class="card list"><h2>${s}</h2>${l.map((x) => checkRow({ on: x.on, a: x.stock ? 'buy-stock' : 'buy', data: `data-key="${key}" data-id="${x.id}"`, title: `${esc(x.name)}${x.qty ? ` <em>${esc(x.qty)}</em>` : ''}`, sub: esc(x.use || ''),
        right: x.stock ? '' : `<button class="ib dim" data-a="item-edit" data-trip="${tab}" data-id="${x.id}" aria-label="Edit ${esc(x.name)}">${icon('edit')}</button>` })).join('')}</section>`;
    }).join('') + `<button class="btn ghost wide" data-a="item-add" data-trip="${tab}">${icon('plus')} Add item</button>
    ${n ? `<button class="btn text wide" data-a="untick" data-key="${key}">Untick everything</button>` : ''}`;
}
actions.buy = (d) => { const t = (state.shop.ticks[d.key] ||= {}); if (t[d.id]) delete t[d.id]; else t[d.id] = 1; commit(); };
actions['buy-stock'] = (d) => {
  const b = (state.stock.bought[d.key] ||= {});
  if (b[d.id]) { delete b[d.id]; state.stock.low[d.id] = 1; } else { b[d.id] = 1; delete state.stock.low[d.id]; }
  commit();
};
actions['hide-done'] = () => { state.shop.hideDone = !state.shop.hideDone; commit(); };
actions.untick = (d) => confirmSheet('Untick everything?', 'All items on this list go back to not bought.', 'Untick all', () => {
  delete state.shop.ticks[d.key]; for (const id of Object.keys(state.stock.bought[d.key] || {})) state.stock.low[id] = 1; delete state.stock.bought[d.key];
});
const secOpts = SECTIONS.map((s) => [s, s]);
actions['item-add'] = (d) => sheet(`<h2>Add to ${TRIPS[d.trip].name}</h2>${field('What', 'name', '', 'required autocomplete="off"')}${field('How much', 'qty', '', 'autocomplete="off"')}${select('Shop section', 'sec', secOpts, 'Other')}
  ${select('How often', 'often', [['once', 'Only this time'], ['weekly', 'Every week']], 'once')}<button class="btn">Add item</button>`, (f) => {
  if (!f.name.trim()) return false;
  state.shop.custom.push({ id: 'c' + uid(), trip: d.trip, name: f.name.trim(), qty: f.qty.trim(), sec: f.sec, use: '', once: f.often === 'once' ? `${d.trip}:${L.tripDate(d.trip, today(), state.start)}` : null });
});
actions['item-edit'] = (d) => {
  const own = state.shop.custom.find((x) => x.id === d.id), base = TRIPS[d.trip].items.find((x) => x.id === d.id);
  const x = own || { ...base, ...(state.shop.edits[d.id] || {}) };
  sheet(`<h2>Edit item</h2>${field('What', 'name', x.name, 'required')}${field('How much', 'qty', x.qty)}${field('For', 'use', x.use)}${select('Shop section', 'sec', secOpts, x.sec)}
    <button class="btn">Save</button><button type="button" class="btn text danger" data-a="item-del" data-id="${d.id}">Remove from this list</button>`, (f) => {
    if (!f.name.trim()) return false;
    const v = { name: f.name.trim(), qty: f.qty.trim(), use: f.use.trim(), sec: f.sec };
    if (own) Object.assign(own, v); else state.shop.edits[d.id] = v;
  });
};
actions['item-del'] = (d) => {
  if (state.shop.custom.some((x) => x.id === d.id)) state.shop.custom = state.shop.custom.filter((x) => x.id !== d.id); else state.shop.removed[d.id] = 1;
  actions['close-sheet'](); commit(); toast('Removed. Settings can bring back the original list.');
};
actions.stock = (d) => { if (state.stock.low[d.id]) delete state.stock.low[d.id]; else state.stock.low[d.id] = 1; commit(); };
actions['stock-add'] = () => sheet(`<h2>Add to your cupboard</h2>${field('What', 'name', '', 'required autocomplete="off"')}<button class="btn">Add</button>`, (f) => { if (!f.name.trim()) return false; state.stock.custom.push({ id: 'k' + uid(), name: f.name.trim(), note: '', custom: true }); });
actions['stock-del'] = (d) => { state.stock.custom = state.stock.custom.filter((x) => x.id !== d.id); delete state.stock.low[d.id]; commit(); };

/* ---------- menu ---------- */
export function viewMenu(arg) {
  const d = /^[0-6]$/.test(arg || '') ? +arg : L.dow(today());
  return head(DAYS[d], { sub: 'Menu', right: `<button class="btn small ghost" data-a="portions">Portions</button>` }) +
    `<nav class="days">${DAYS.map((x, i) => `<a href="#/menu/${i}" ${i === d ? 'aria-current="page"' : ''} ${i === L.dow(today()) ? 'class="now"' : ''} aria-label="${x}">${x.slice(0, 3)}</a>`).join('')}</nav>
    <section class="meals">${MEAL_SLOTS.map((s, i) => { const x = meal(d, i); return `<button class="card meal" data-a="meal" data-d="${d}" data-i="${i}"><span class="over">${s.replace(' 2', '')}</span><strong>${esc(x.name)}</strong>
      ${x.from ? `<span class="tag">${COOK[x.from].fresh ? 'Cook fresh today' : `From ${COOK[x.from].name.toLowerCase().replace(/^./, (c) => c.toUpperCase())}`}</span>` : ''}</button>`; }).join('')}</section>`;
}
actions.meal = (d) => {
  const x = meal(+d.d, +d.i);
  sheet(`<p class="over">${DAYS[d.d]}, ${MEAL_SLOTS[d.i].replace(' 2', '').toLowerCase()}</p><h2>${esc(x.name)}</h2><h3>You need</h3><ul class="need">${x.ing.map((y) => `<li>${esc(y)}</li>`).join('')}</ul>
    <h3>How to make it</h3><ol class="steps">${x.steps.map((y) => `<li>${esc(y)}</li>`).join('')}</ol>
    ${x.from ? `<a class="btn ghost" href="#/cook/${x.from}" data-a="close-sheet" data-go>Open ${COOK[x.from].name}</a>` : ''}
    <button type="button" class="btn text" data-a="meal-edit" data-d="${d.d}" data-i="${d.i}">${icon('edit')} Edit this meal</button>`);
};
actions['meal-edit'] = (d) => {
  const k = `${d.d}-${d.i}`, x = meal(+d.d, +d.i);
  sheet(`<h2>Edit meal</h2>${field('Name', 'name', x.name, 'required')}${area('You need', 'ing', x.ing.join('\n'), 'One per line')}${area('Steps', 'steps', x.steps.join('\n'), 'One per line')}
    <p class="note">The shopping list does not change by itself. Edit it in Shop if you need other food.</p><button class="btn">Save</button>
    ${state.mealEdits[k] ? `<button type="button" class="btn text danger" data-a="meal-reset" data-k="${k}">Go back to the original meal</button>` : ''}`,
  (f) => { if (!f.name.trim()) return false; state.mealEdits[k] = { name: f.name.trim(), ing: lines(f.ing), steps: lines(f.steps) }; });
};
actions['meal-reset'] = (d) => { delete state.mealEdits[d.k]; actions['close-sheet'](); commit(); };
actions.portions = () => sheet(`<h2>Portions</h2><p>${PORTIONS.intro}</p>${PORTIONS.rows.map(([a, b]) => `<h3>${a}</h3><p>${b}</p>`).join('')}`);

/* ---------- cooking ---------- */
export function viewCook(arg) {
  if (COOK[arg]) return viewSession(arg);
  const t = today(), order = Object.keys(COOK).map((k) => ({ k, date: L.sessionDate(COOK[k].day, t, state.start, COOK[k].fresh), ...cookCount(k, t) }));
  const row = ({ k, date, n, total }) => linkRow({ href: `#/cook/${k}`, title: COOK[k].name, sub: `${date === t ? 'Today' : fmtShort(date)}, ${COOK[k].time.toLowerCase()}${n ? `. ${n === total ? 'Done' : `${n} of ${total} steps done`}` : ''}`, left: `<span class="disc ${date === t ? 'amb' : ''}">${icon('cook')}</span>` });
  const big = order.filter((x) => !COOK[x.k].fresh).sort((a, b) => (a.date < b.date ? -1 : 1)), fresh = order.filter((x) => COOK[x.k].fresh).sort((a, b) => (a.date < b.date ? -1 : 1));
  return head('Cook', { sub: 'Two big sessions a week' }) + `<section class="card list"><h2>Batch cooking</h2>${big.map(row).join('')}</section>
    <section class="card list"><h2>Cook fresh</h2>${fresh.map(row).join('')}</section>
    <section class="card"><h2>Food safety</h2><ul class="need">${SAFETY.map((x) => `<li>${x}</li>`).join('')}</ul></section>`;
}
function viewSession(k) {
  const c = COOK[k], date = L.sessionDate(c.day, today(), state.start, c.fresh), key = cookKey(k, today()), ticks = state.cook.ticks[key] || {}, { n, total } = cookCount(k, today());
  const tasks = c.tasks.map((t) => task(k, t)), need = tasks.flatMap((t) => t.need || []);
  return head(c.name, { back: '#/cook', sub: `${fmtShort(date)}, for ${c.for}` }) + `<div class="prog"><p><b>${n}</b> of ${total} steps done</p>${bar(n, total)}</div>
    <details class="card"><summary>Get these out first</summary><ul class="need">${need.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` +
    tasks.map((t, ti) => `<section class="card list task ${t.pack ? 'pack' : ''}"><h2>${t.pack ? '' : `<i>${ti + 1}</i>`}${esc(t.title)}<button class="ib dim" data-a="task-edit" data-s="${k}" data-t="${t.id}" aria-label="Edit ${esc(t.title)}">${icon('edit')}</button></h2>
      ${t.need?.length ? `<p class="needs">${t.need.map(esc).join(', ')}</p>` : ''}
      ${t.steps.map((s, i) => checkRow({ on: ticks[`${t.id}${i}`], a: 'step', data: `data-key="${key}" data-id="${t.id}${i}"`, title: esc(s.text),
        right: s.min ? `<button class="pill timer" data-a="timer-start" data-min="${s.min}" data-label="${esc(t.title)}">${icon('clock')} ${s.min} min</button>` : '' })).join('')}</section>`).join('') +
    (n === total ? '<section class="card tip"><h2>All done</h2><p>Box it, cool it, and get it in the fridge within 1–2 hours.</p></section>' : '') +
    `<p class="note">The screen stays on here. Timers ring only while the app is open on screen, so keep it open or set a phone alarm too.</p>${n ? `<button class="btn text wide" data-a="cook-reset" data-key="${key}">Start again from step 1</button>` : ''}`;
}
actions.step = (d) => { const t = (state.cook.ticks[d.key] ||= {}); if (t[d.id]) delete t[d.id]; else t[d.id] = 1; commit(); };
actions['cook-reset'] = (d) => confirmSheet('Start again?', 'All steps in this session go back to not done.', 'Start again', () => { delete state.cook.ticks[d.key]; });
actions['task-edit'] = (d) => {
  const k = `${d.s}.${d.t}`, t = task(d.s, COOK[d.s].tasks.find((x) => x.id === d.t));
  sheet(`<h2>Edit</h2>${field('Title', 'title', t.title, 'required')}${t.pack ? '' : area('You need', 'need', (t.need || []).join('\n'), 'One per line')}
    ${area('Steps', 'steps', t.steps.map((s) => s.text + (s.min ? ` [${s.min} min]` : '')).join('\n'), 'One per line. End a line with [20 min] to get a timer button.')}<button class="btn">Save</button>
    ${state.cook.edits[k] ? `<button type="button" class="btn text danger" data-a="task-reset" data-k="${k}">Go back to the original</button>` : ''}`, (f) => {
    if (!f.title.trim() || !lines(f.steps).length) { toast('Add a title and at least one step'); return false; }
    state.cook.edits[k] = { title: f.title.trim(), need: lines(f.need || ''), steps: lines(f.steps).map((l) => { const m = /^(.*?)\s*\[(\d+)\s*min\]$/.exec(l); return m && +m[2] > 0 ? { text: m[1], min: +m[2] } : { text: l }; }) };
  });
};
actions['task-reset'] = (d) => { delete state.cook.edits[d.k]; actions['close-sheet'](); commit(); };

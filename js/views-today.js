// The Today page: a week strip that shows what each day holds, then only what is still to do. Finished things fold away.
import { state } from './store.js';
import * as L from './logic.js';
import * as S from './stock.js';
import { COOK, DAYS, MEAL_SLOTS, THAW } from './data-food.js';
import { actions, cog, commit, doneRow, esc, field, fmtDay, fmtShort, head, ib, icon, logo, num, pic, ring, sheet, strip, tick, toast, today } from './ui.js';
import { picFor } from './pics.js';
import { checkMeal, ctx, eatenOn, goal, meal, setEaten, valueOf } from './meals.js';
import { cookCount, foods, num2, shopItems } from './views-food.js';
import { trainOn } from './views-gym.js';
import { dayTop, dec, lang, locale, tr, upper } from './lang.js';

let showDone = false;
/** "Potatoes, broccoli, peppers": German nouns keep their capital. */
const names = (l) => l.slice(0, 12).map((x, i) => { const s = tr(x); return i && lang() !== 'de' && s[1] === s[1]?.toLowerCase() ? s[0].toLowerCase() + s.slice(1) : s; }).join(', ');

/* ---------- what a day holds ---------- */
const TRIP = { 6: 'sun', 2: 'wed' };
/** Shopping and cooking of a day: { ic, t, s, meta, n, m, href, done, late }. */
function chores(date) {
  const d = L.dow(date), out = [], trip = TRIP[d]; if (!state.start || date < L.addDays(state.start, -1)) return out;
  if (trip) {
    const l = shopItems(trip, `${trip}:${date}`).filter((x) => !x.cov), left = l.filter((x) => !x.on);
    if (l.length) out.push({ ic: 'shop', t: 'Shop', s: names([...new Set(left.map((x) => x.name))]), meta: left.length ? tr('{n} left', { n: left.length }) : '', n: l.length - left.length, m: l.length, href: `#/shop/${trip}`, done: !left.length });
  }
  for (const [k, c] of Object.entries(COOK)) if (c.day === d && !(c.fresh && date < state.start)) {
    const { n, total, open } = cookCount(k, date), dish = open.filter((x) => !x.pack);
    if (total) out.push({ ic: c.fresh ? 'flame' : 'cook', t: c.fresh ? c.name : 'Cook', s: c.fresh ? '' : names((dish.length ? dish : open).map((x) => x.title)), meta: n ? `${n}/${total}` : tr(c.time), n, m: total, href: `#/cook/${k}`, done: n >= total, big: !c.fresh });
  }
  return out;
}
/** Shopping or cooking nobody started on its day stays on the list for two more days. */
const leftOver = (now) => [2, 1].flatMap((b) => { const x = L.addDays(now, -b); return chores(x).filter((c) => !c.n && (c.ic === 'shop' || c.big)).map((c) => ({ ...c, late: x })); });
function thaw(date, late) {
  const l = THAW[L.dow(date)]; if (!l || L.planWeek(state.start, date) < 1) return [];
  const k = state.thaw[date] || {}, n = l.filter((_, i) => k[i]).length;
  return [{ ic: 'snow', t: late ? 'Thaw now' : 'Thaw tonight', n, m: l.length, done: n === l.length, late, chips: l.map((x, i) => `<button class="pill ck" role="checkbox" aria-checked="${!!k[i]}" data-a="thaw" data-date="${date}" data-i="${i}"><span class="box">${tick}</span>${esc(tr(x))}</button>`).join('') }];
}
const dayTasks = (date) => [...chores(date), ...(L.planWeek(state.start, date) > 0 ? trainOn(date) : [])];
/** Small signs under each day of the week strip; green when done. */
const marks = (list) => { const m = {}; for (const x of list) { const k = x.ic === 'flame' ? 'cook' : x.ic; m[k] = (m[k] ?? true) && x.done; } return Object.entries(m).map(([k, on]) => `<i class="${on ? 'dn' : ''}">${icon(k)}</i>`).join(''); };

/* ---------- rows ---------- */
function taskRow(x) {
  const inner = `${ring(x.ic, x.n || 0, x.m || 1)}<span class="txt"><span class="t">${esc(tr(x.t))}${x.late && !x.chips ? ` <span class="late">${tr('From {d}', { d: fmtDay(x.late, { weekday: 'long' }) })}</span>` : ''}</span>${x.chips ? `<span class="chks">${x.chips}</span>` : x.s ? `<span class="s">${esc(x.s)}</span>` : ''}</span>${x.meta ? `<span class="q">${esc(x.meta)}</span>` : ''}`;
  return x.href ? `<a class="row do" href="${x.href}">${inner}</a>` : x.a ? `<button class="row do" data-a="${x.a}" ${x.data}>${inner}</button>` : `<div class="row do">${inner}</div>`;
}
function mealRow(d, i, date, eaten) {
  const x = meal(d, i, date), v = valueOf(x), miss = !eaten && checkMeal(d, i, date) && foods(x.ing, true).some((y) => y[2]);
  return `<div class="row meal ${eaten || x.skip ? 'on' : ''}"><button class="hit" data-a="meal" data-d="${d}" data-i="${i}" data-date="${date}">${pic(x.pic)}<span class="txt"><span class="t">${esc(tr(x.short))}</span><span class="s">${x.skip ? tr('Skipped') : `${x.det ? `${v.sure ? '' : `${tr('over')} `}${v.kcal} ${tr('kcal')} · ${esc(tr(x.det))}` : num2(v)}`}</span></span>${miss ? `<span class="src warn" role="img" aria-label="${tr('Something is not at home')}">${icon('shop')}</span>` : ''}</button>
    ${x.skip ? '' : `<button class="hitbox" role="checkbox" aria-checked="${!!eaten}" aria-label="${tr('{x} eaten', { x: tr(MEAL_SLOTS[i]) })}" data-a="eat" data-date="${date}" data-i="${i}"><span class="box">${tick}</span></button>`}</div>`;
}
const extraRow = (x, date) => `<div class="row meal on">${pic(picFor(x.name) || x.ing.map(picFor).find(Boolean) || '')}<span class="txt"><span class="t">${esc(tr(x.name))}</span><span class="s">${x.amt ? `${esc(tr(x.amt))} · ` : ''}${num2(valueOf(x))}</span></span>${ib('x', tr('Remove {x}', { x: esc(tr(x.name)) }), 'extra-del', `data-date="${date}" data-id="${x.id}"`)}</div>`;
const meter = (n, max, unit) => `<span><span><b>${Math.round(n).toLocaleString(locale())}</b> / ${max.toLocaleString(locale())} ${tr(unit)}</span><span class="bar"><i style="width:${Math.min(100, (100 * n) / max)}%"></i></span></span>`;
/** Food that goes off soon and is not on today's menu anyway. */
function firstChips(now) {
  const l = S.useFirst(ctx()).filter((x) => x.spare > 0 || x.next?.date !== now).slice(0, 3);
  return l.length ? taskRow({ ic: 'clock', t: 'Use first', chips: l.map(({ k, left, next }) => `<button class="pill ck ${left <= 0 || !next ? 'low' : ''}" data-a="food" data-k="${esc(k)}">${esc(tr(S.food(k).name))}<small>${left < 0 ? tr('Old?') : left === 0 ? tr('Today') : tr('{n} {n:day/days}', { n: left })}</small></button>`).join('') }) : '';
}

/* ---------- daily numbers: one line at the bottom. A new one is one more entry here. ---------- */
const TRACK = [
  { k: 'creatine', ic: 'pill', t: 'Creatine', check: true },
  { k: 'steps', ic: 'steps', t: 'Steps', label: 'Steps, goal 10,000', max: 200000, whole: true, ok: (v) => v >= 10000 },
  { k: 'sleep', ic: 'bed', t: 'Sleep', label: 'Hours of sleep, goal 7 to 9', max: 24, unit: 'h', ok: (v) => v >= 7 },
  { k: 'weight', ic: 'scale', t: 'Weight', label: 'Weight in kg, 3 mornings a week', min: 30, max: 300, unit: 'kg', get: (d) => state.weigh[d], set: (d, v) => { if (v === null) delete state.weigh[d]; else state.weigh[d] = v; } },
];
const valOf = (x, date) => (x.get ? x.get(date) : state.habits[date]?.[x.k]);
const trackBar = (date) => `<section class="track" aria-label="${tr('Daily numbers')}">${TRACK.map((x) => {
  const v = valOf(x, date), on = x.check ? !!v : v !== undefined && v !== null;
  return x.check ? `<button role="checkbox" aria-checked="${on}" aria-label="${tr(x.t)}" data-a="creatine" data-date="${date}">${icon(x.ic)}<span class="box">${tick}</span></button>`
    : `<button class="${on && x.ok?.(v) ? 'ok' : ''}" aria-label="${tr(x.t)}${on ? `: ${dec(v)}` : ''}" data-a="track" data-k="${x.k}" data-date="${date}">${icon(x.ic)}<b>${on ? x.whole ? v.toLocaleString(locale()) : dec(v) : '–'}</b></button>`;
}).join('')}</section>`;
actions.track = (d) => {
  const l = TRACK.filter((x) => !x.check);
  sheet(`<h2>${d.date === today() ? tr('Today') : upper(fmtDay(d.date))}</h2>${l.map((x) => field(x.label, x.k, dec(valOf(x, d.date)), `inputmode="${x.whole ? 'numeric' : 'decimal'}" autocomplete="off"`)).join('')}<button class="btn">${tr('Save')}</button>`, (f) => {
    const got = l.map((x) => { const s = f[x.k].trim(); return s ? num(x.whole ? s.replace(/[\s.,]/g, '') : s) ?? NaN : null; });
    if (got.some((v, i) => v !== null && !(v >= (l[i].min || 0) && v <= l[i].max))) { toast('Check that number'); return false; }
    l.forEach((x, i) => { if (x.set) x.set(d.date, got[i]); else if (got[i] === null) delete state.habits[d.date]?.[x.k]; else (state.habits[d.date] ||= {})[x.k] = got[i]; });
  });
  const i = document.querySelector(`#sheet [name="${d.k}"]`); i.focus(); i.select();
};

/* ---------- the page ---------- */
export function viewToday(arg) {
  const date = /^\d{4}-\d\d-\d\d$/.test(arg || '') ? arg : today();
  const w = L.planWeek(state.start, date), d = L.dow(date), now = today(), mon = L.mondayOf(date), live = date === now;
  const right = `<a class="ib" href="#/week" aria-label="${tr('Week and weight')}">${icon('chart')}</a>${cog()}`;
  const ios = /iPhone|iPad/.test(navigator.userAgent), app = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const hint = ios && !app ? `<p class="alert">${icon('load')}<span><b>${tr('Add to Home Screen first')}</b>${tr('Tap Share, then Add to Home Screen. Data entered here does not move over.')}</span></p>` : '';
  if (!state.start) return `<header class="top"><div class="ttl"></div>${cog()}</header><section class="start">${logo}${hint}<label class="fld"><span>${tr('First Monday')}</span><input id="startdate" type="date" value="${L.nextMonday(L.addDays(today(), 1))}"></label><button class="btn wide" data-a="set-start">${tr('Start')}</button><p class="note">${tr('Shop and cook on the Sunday before.')}</p><label class="btn text wide filebtn">${icon('load')} ${tr('Load a backup')}<input type="file" accept=".json,application/json" data-c="restore" aria-label="${tr('Load a backup')}"></label></section>`;

  const week = DAYS.map((_, i) => dayTasks(L.addDays(mon, i)));
  let h = head(live ? 'Today' : upper(fmtDay(date, { weekday: 'long' })), { sub: w === 0 ? tr('Starts {d}', { d: fmtShort(state.start) }) : w > 8 ? '8 weeks done' : tr('Week {n} of {m}', { n: w, m: 8 }), right }) + hint +
    `<div class="weeknav"><a class="ib" href="#/today/${L.addDays(date, -7)}" aria-label="${tr('Week before')}">${icon('back')}</a>${strip(DAYS.map((n, i) => { const x = L.addDays(mon, i); return { href: x === now ? '#/today' : `#/today/${x}`, name: `${tr(n)} ${fmtDay(x, { day: 'numeric', month: 'long' })}`, top: dayTop(n, i, 1), bottom: +x.slice(8), marks: marks(week[i]), on: x === date, now: x === now }; }))}<a class="ib" href="#/today/${L.addDays(date, 7)}" aria-label="${tr('Week after')}">${icon('next')}</a></div>`;
  if (w > 8) h += `<p class="alert">${icon('clock')}<span><b>${tr('8 weeks done')}</b>${tr('Your plan says stop here and take a break.')}</span></p>`;
  if (live && backupDue()) h += `<div class="alert">${icon('save')}<button data-a="backup"><b>${tr('Save a backup')}</b>${state.lastBackup ? tr('Last: {d}', { d: fmtShort(state.lastBackup) }) : tr('Your data is only on this phone.')}</button>${ib('x', 'Remind me tomorrow', 'backup-later')}</div>`;
  if (state.eatMore || L.losingTooFast(state.weigh, now)) h += `<a class="alert" href="#/progress">${icon('up')}<span><b>${tr('Eat more: 2,200 kcal')}</b></span></a>`;

  const last = L.addDays(date, -1), tasks = [...(live ? [...leftOver(now), ...thaw(last, last).filter((x) => !x.done)] : []), ...week[d], ...thaw(date)], open = tasks.filter((x) => !x.done), done = tasks.filter((x) => x.done);
  open.sort((a, b) => !!b.live - !!a.live); // a workout you are in comes first
  const first = live && w > 0 ? firstChips(now) : '', eaten = state.meals[date] || {}, isDone = (i) => eaten[i] || meal(d, i, date).skip, slots = w > 0 ? MEAL_SLOTS.map((_, i) => i) : [], extra = w > 0 ? state.extra[date] || [] : [];
  h += open.length || first ? `<section class="list todo">${open.map(taskRow).join('')}${first}</section>` : '';
  if (w > 0) {
    const e = eatenOn(date), g = goal(), next = slots.filter((i) => !isDone(i));
    h += `<section class="list eat"><h2>${tr('Eat')}<a class="nut" href="#/week" aria-label="${tr('This week')}">${meter(e.kcal, g.kcal, 'kcal')}${meter(e.protein, g.protein, 'g protein')}</a>${ib('plus', 'I ate something else', 'own', `data-date="${date}"`)}</h2>${next.map((i) => mealRow(d, i, date, false)).join('')}</section>`;
  }
  const n = done.length + slots.filter(isDone).length + extra.length, all = tasks.length + slots.length + extra.length;
  if (n) h += `<section class="list dones">${doneRow(n, all, 'today-done', showDone)}${showDone ? done.map(taskRow).join('') + slots.filter(isDone).map((i) => mealRow(d, i, date, eaten[i])).join('') + extra.map((x) => extraRow(x, date)).join('') : ''}</section>`;
  return h + (w > 0 && date <= now ? trackBar(date) : '');
}
actions['today-done'] = () => { showDone = !showDone; commit(); };
/** A week without a backup, counted from the first day there was something to save. */
function backupDue() { if (!state.start) return false; state.since ||= today(); return L.daysBetween(state.lastBackup || state.since, today()) >= 7 && state.snooze !== today(); }
actions['backup-later'] = () => { state.snooze = today(); commit(); };
actions['set-start'] = () => {
  const v = document.getElementById('startdate').value; if (!v) return;
  state.start = L.nextMonday(v); commit(); toast(tr('Week 1 starts on {d}', { d: fmtShort(state.start) }));
};
actions.eat = (d) => { setEaten(d.date, +d.i, !state.meals[d.date]?.[d.i]); commit(); };
actions.thaw = (d) => { (state.thaw[d.date] ||= {})[d.i] = !state.thaw[d.date]?.[d.i]; commit(); };
actions.creatine = (d) => { const h = (state.habits[d.date] ||= {}); h.creatine = !h.creatine; if (h.creatine) S.book(state.home, `creatine:${d.date}`, 'Taken', { creatine: -S.food('creatine').use }, d.date); else S.unbook(state.home, `creatine:${d.date}`); commit(); };

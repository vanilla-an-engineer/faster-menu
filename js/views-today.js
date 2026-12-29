// The Today page: the border of the day in the week strip fills up with every step, then the daily numbers, then only what is still to do.
import { state } from './store.js';
import * as L from './logic.js';
import * as S from './stock.js';
import { COOK, DAYS, MEAL_SLOTS, THAW, THAW_FOR } from './data-food.js';
import { actions, cog, commit, esc, fmtDay, fmtShort, ib, icon, logo, numberSheet, pic, ring, tick, toast, today } from './ui.js';
import { picFor } from './pics.js';
import { checkMeal, ctx, eatenOn, goal, isAhead, meal, setEaten, tracking, valueOf } from './meals.js';
import { cookCount, foods, num2, shopItems } from './views-food.js';
import { trainOn } from './views-gym.js';
import { bedRow, dayHour, sleepSheet } from './views-sleep.js';
import { GOAL_H, hm } from './sleep.js';
import { pasteRow } from './views-sync.js';
import { dayTop, dec, lang, locale, tr, upper } from './lang.js';
import { wheelTenths, wheelThousands } from './wheel.js';

let showDone = false;
/** "Potatoes, broccoli, peppers": German nouns keep their capital. */
const names = (l) => l.slice(0, 12).map((x, i) => { const s = tr(x); return i && lang() !== 'de' && s[1] === s[1]?.toLowerCase() ? s[0].toLowerCase() + s.slice(1) : s; }).join(', ');

/* ---------- what a day holds ---------- */
const TRIP = { 6: 'sun', 2: 'wed' };
/** The last day something of this list was booked. */
const doneAt = (pre) => Object.entries(state.home.log).reduce((a, [s, e]) => (s.startsWith(pre) && e.at > a ? e.at : a), '');
/** Shopping and cooking planned for a day: { ic, t, s, meta, n, m, href, done, late, at, needed }. `at`: the day it was really finished. */
function chores(date) {
  const d = L.dow(date), out = [], trip = TRIP[d]; if (!state.start || date < L.addDays(state.start, -1)) return out;
  if (trip) {
    const l = shopItems(trip, `${trip}:${date}`).filter((x) => !x.cov), left = l.filter((x) => !x.on);
    if (l.length) out.push({ ic: 'shop', t: 'Shop', s: names([...new Set(left.map((x) => x.name))]), meta: left.length ? tr('{n} left', { n: left.length }) : '', n: l.length - left.length, m: l.length, href: L.tripDate(trip, today(), state.start) === date ? `#/shop/${trip}` : '', done: !left.length, at: doneAt(`shop:${trip}:${date}:`), needed: left.some((x) => x.toBuy > 0) });
  }
  for (const [k, c] of Object.entries(COOK)) if (c.day === d && !(c.fresh && date < state.start)) {
    const { n, total, open } = cookCount(k, date), dish = open.filter((x) => !x.pack);
    if (total) out.push({ ic: c.fresh ? 'flame' : 'cook', t: c.fresh ? c.name : 'Cook', s: c.fresh ? '' : names((dish.length ? dish : open).map((x) => x.title)), meta: n ? `${n}/${total}` : tr(c.time), n, m: total, href: L.sessionDate(c.day, today(), state.start, c.fresh) === date ? `#/cook/${k}` : '', done: n >= total, big: !c.fresh, at: doneAt(`cook:${k}:${date}:`), needed: dish.length > 0 });
  }
  return out;
}
/** What a stretch of days holds. Finished shopping and cooking counts for the day you did it, also when that was early or late. */
function plan(from, days, now) {
  const all = Array.from({ length: days }, (_, i) => L.addDays(from, i)).flatMap((date) => chores(date).map((c) => ({ ...c, date, on: c.done ? c.at || date : date })));
  return (date) => [
    ...(date === now ? all.filter((c) => !c.done && c.needed && c.date < now && L.daysBetween(c.date, now) <= 2 && (c.ic === 'shop' || c.big)).map((c) => ({ ...c, late: c.date })) : []), // still needed: it stays for two more days
    ...all.filter((c) => (c.done ? c.on === date : c.date === date && date >= now)),
    ...(L.planWeek(state.start, date) > 0 ? trainOn(date) : [])];
}
function thaw(date, late) {
  const d = L.dow(date), next = L.addDays(date, 1); if (!THAW[d] || L.planWeek(state.start, date) < 1) return [];
  // only what tomorrow's meals still need, and what is really in the freezer
  const l = THAW[d].map((x, i) => [x, i]).filter(([, i]) => { const [slot, food] = THAW_FOR[d][i]; return !meal(L.dow(next), slot, next).changed && (isAhead(date) || !tracking() || S.has(state.home, food) > 0); }); if (!l.length) return [];
  const k = state.thaw[date] || {}, n = l.filter(([, i]) => k[i]).length;
  if (isAhead(date)) return [{ ic: 'snow', t: 'Thaw tonight', s: names(l.map(([x]) => x)) }];
  return [{ ic: 'snow', t: late ? 'Thaw now' : 'Thaw tonight', n, m: l.length, done: n === l.length, late, chips: l.map(([x, i]) => `<button class="pill ck" role="checkbox" aria-checked="${!!k[i]}" data-a="thaw" data-date="${date}" data-i="${i}"><span class="box">${tick}</span>${esc(tr(x))}</button>`).join('') }];
}
/** Small signs under each day of the week strip: only what still has to be done, three fit. */
const marks = (list) => [...new Set(list.filter((x) => !x.done).map((x) => (x.ic === 'flame' ? 'cook' : x.ic)))].slice(0, 3).map((k) => `<i>${icon(k)}</i>`).join('');

/* ---------- rows ---------- */
function taskRow(x) {
  const inner = `${ring(x.ic, x.n || 0, x.m || 1)}<span class="txt"><span class="t">${esc(tr(x.t))}${x.late && !x.chips ? ` <span class="late">${tr('From {d}', { d: fmtDay(x.late, { weekday: 'long' }) })}</span>` : ''}</span>${x.chips ? `<span class="chks">${x.chips}</span>` : x.s ? `<span class="s">${esc(x.s)}</span>` : ''}</span>${x.meta ? `<span class="q">${esc(x.meta)}</span>` : ''}`;
  return x.href ? `<a class="row do" href="${x.href}">${inner}</a>` : x.a ? `<button class="row do" data-a="${x.a}" ${x.data}>${inner}</button>` : `<div class="row do">${inner}</div>`;
}
/** Until when each meal of the day is usual, as an hour. */
const UNTIL = [11, 12, 15, 18, 28];
function mealRow(d, i, date, eaten, past) {
  const x = meal(d, i, date), v = valueOf(x), miss = !eaten && checkMeal(d, i, date) && foods(x.ing, true).some((y) => y[2]);
  return `<div class="row meal ${eaten || x.skip ? 'on' : ''}"><button class="hit" data-a="meal" data-d="${d}" data-i="${i}" data-date="${date}">${pic(x.pic)}<span class="txt"><span class="t">${esc(tr(x.short))}${past ? ` <span class="late">${tr('Earlier')}</span>` : ''}</span><span class="s">${x.skip ? tr('Skipped') : `${x.det ? `${v.sure ? '' : `${tr('over')} `}${v.kcal} ${tr('kcal')} · ${esc(tr(x.det))}` : num2(v)}`}</span></span>${miss ? `<span class="src warn" role="img" aria-label="${tr('Something is not at home')}">${icon('shop')}</span>` : ''}</button>
    ${x.skip || isAhead(date) ? '' : `<button class="hitbox" role="checkbox" aria-checked="${!!eaten}" aria-label="${tr('{x} eaten', { x: tr(MEAL_SLOTS[i]) })}" data-a="eat" data-date="${date}" data-i="${i}"><span class="box">${tick}</span></button>`}</div>`;
}
const extraRow = (x, date) => `<div class="row meal on">${pic(picFor(x.name) || x.ing.map(picFor).find(Boolean) || '')}<span class="txt"><span class="t">${esc(tr(x.name))}</span><span class="s">${x.amt ? `${esc(tr(x.amt))} · ` : ''}${num2(valueOf(x))}</span></span>${ib('x', tr('Remove {x}', { x: esc(tr(x.name)) }), 'extra-del', `data-date="${date}" data-id="${x.id}"`)}</div>`;
const meter = (n, max, unit, plan) => `<span class="${plan ? 'plan' : ''}"><span><b>${Math.round(n).toLocaleString(locale())}</b> / ${max.toLocaleString(locale())} ${tr(unit)}</span><span class="bar"><i style="width:${Math.min(100, (100 * n) / max)}%"></i></span></span>`;
/** Food that goes off soon and is not on today's menu anyway. */
function firstChips(now) {
  const l = S.useFirst(ctx()).filter((x) => x.spare > 0 || x.next?.date !== now).slice(0, 3);
  return l.length ? taskRow({ ic: 'clock', t: 'Use first', chips: l.map(({ k, left, next }) => `<button class="pill ck ${left <= 0 || !next ? 'low' : ''}" data-a="food" data-k="${esc(k)}">${esc(tr(S.food(k).name))}<small>${left < 0 ? tr('Old?') : left === 0 ? tr('Today') : tr('{n} {n:day/days}', { n: left })}</small></button>`).join('') }) : '';
}

/* ---------- daily numbers: big circles that wait to be filled. A new one is one more entry here. ---------- */
const weighed = (date) => [0, 1, 2, 3, 4, 5, 6].filter((i) => { const x = L.addDays(L.mondayOf(date), i); return x !== date && state.weigh[x]; }).length;
const TRACK = [
  { k: 'sleep', ic: 'bed', t: 'Sleep', part: (v) => v / GOAL_H, show: (v) => hm(v), open: (d) => sleepSheet(d) },
  { k: 'weight', ic: 'scale', t: 'Weight', label: 'Weight in kg, 3 mornings a week', wheel: (value, label) => wheelTenths({ lo: 40, hi: 200, value, label, unit: tr('kg') }), start: (d) => lastWeight(d) || 80, get: (d) => state.weigh[d], set: (d, v) => { if (v === null) delete state.weigh[d]; else state.weigh[d] = v; },
    due: (d) => weighed(d) < 3 && !state.weigh[L.addDays(d, -1)], rare: true }, // 3 mornings a week, not two in a row
  { k: 'creatine', ic: 'pill', t: 'Creatine', check: true, plan: true },
  { k: 'steps', ic: 'steps', t: 'Steps', label: 'Steps, goal 10,000', whole: true, wheel: (value, label) => wheelThousands({ hi: 60000, value, label }), start: () => 8000, part: (v) => v / 10000, due: (d) => d < today() || dayHour() >= 18 },
];
const valOf = (x, date) => (x.get ? x.get(date) : state.habits[date]?.[x.k]);
const filled = (x, date) => (x.check ? !!valOf(x, date) : (valOf(x, date) ?? null) !== null);
const tracked = (date) => TRACK.filter((x) => !x.plan || L.planWeek(state.start, date) > 0);
/** The numbers that count for the day. Weight only on the days it is due. */
const counted = (date) => tracked(date).filter((x) => !x.rare || filled(x, date) || (date === today() && x.due(date)));
const trackRow = (date) => `<section class="track" aria-label="${tr('Daily numbers')}">${tracked(date).map((x) => {
  const v = valOf(x, date), on = filled(x, date), p = on ? Math.min(1, x.part ? x.part(v) : 1) : 0, due = !on && (!x.due || x.due(date)), C = 157.1;
  return `<button class="${on ? 'on' : due ? 'due' : ''} ${p >= 1 ? 'full' : ''}" ${x.check ? `role="checkbox" aria-checked="${on}" data-a="creatine"` : `data-a="track" data-k="${x.k}"`} data-date="${date}" aria-label="${tr(x.t)}${on && !x.check ? `: ${x.show ? x.show(v) : dec(v)}` : ''}">
    <span class="tr"><svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="25"/>${on && p > 0 ? `<circle class="v" cx="28" cy="28" r="25" stroke-dasharray="${(C * p).toFixed(1)} ${C}"/>` : ''}</svg>${icon(x.ic)}${due ? `<i>${icon('plus')}</i>` : ''}</span><b>${!on ? '' : x.check ? icon('check') : x.show ? x.show(v) : x.whole ? v.toLocaleString(locale()) : dec(v)}</b></button>`;
}).join('')}</section>`;
actions.track = (d) => {
  const x = TRACK.find((y) => y.k === d.k), v = valOf(x, d.date); if (x.open) return x.open(d.date);
  numberSheet({ title: `${tr(x.t)}${d.date === today() ? '' : ` <small>${fmtShort(d.date)}</small>`}`, note: x.label, wheel: x.wheel(v ?? x.start(d.date), tr(x.t)), had: (v ?? null) !== null,
    set: (n) => { if (x.set) x.set(d.date, n); else if (n === null) delete state.habits[d.date]?.[x.k]; else (state.habits[d.date] ||= {})[x.k] = n; } });
};
const lastWeight = (date) => state.weigh[Object.keys(state.weigh).filter((d) => d < date).sort().at(-1)] ?? '';

/* ---------- how far a day is, shown by its border in the week strip ---------- */
/** How far a day is: { n, m }. Planned sport, meals, numbers and what you finished that day; skipped meals do not count. */
function score(date, tasks) {
  const eat = L.planWeek(state.start, date) > 0 ? MEAL_SLOTS.map((_, i) => i).filter((i) => !meal(L.dow(date), i, date).skip) : [], num = counted(date), t = tasks.filter((x) => x.done || date >= today());
  return { n: t.filter((x) => x.done).length + eat.filter((i) => state.meals[date]?.[i]).length + num.filter((x) => filled(x, date)).length, m: t.length + eat.length + num.length };
}
const share = ({ n, m }) => (m ? Math.min(100, (100 * n) / m) : 0), dash = (p) => `${p.toFixed(1)} ${(100 - p).toFixed(1)}`;
/** The border of a day: a line that starts at the top in the middle and goes round as the day fills up. */
const edgeLine = ({ n, m }) => { const p = share({ n, m }), r = 'width="100%" height="100%" rx="12"'; return `<svg aria-hidden="true"><rect ${r}/>${p ? `<rect class="v" ${r} pathLength="100" stroke-dasharray="${dash(p)}" stroke-dashoffset="-4"/>` : ''}</svg>`; };
const dayStrip = (cells) => `<nav class="strip days">${cells.map((c) => `<a href="${c.href}" aria-label="${c.name}${c.s ? `, ${tr('{n} of {m} done', c.s)}` : ''}" class="${c.now ? 'now' : ''} ${c.s && c.s.n >= c.s.m ? 'full' : ''}" ${c.on ? `aria-current="page" ${c.s ? `data-date="${c.date}" data-n="${c.s.n}" data-m="${c.s.m}"` : ''}` : ''}>${c.s ? edgeLine(c.s) : ''}<span>${c.top}</span><b>${c.bottom}</b><span class="marks">${c.marks}</span></a>`).join('')}</nav>`;

let tap = null; const seen = {};
document.addEventListener('pointerdown', (e) => { tap = { x: e.clientX, y: e.clientY, t: Date.now() }; }, { capture: true, passive: true });
/** After a redraw: when the day has moved on, a spark flies from the finger to the day in the week strip and its border grows on from where it was. */
export function afterToday(root) {
  const el = root.querySelector('.days a[data-n]'); if (!el) return;
  const { date } = el.dataset, n = +el.dataset.n, m = +el.dataset.m, p = share({ n, m }), was = seen[date]; seen[date] = { n, p };
  if (!was || n <= was.n || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, fly = tap && Date.now() - tap.t < 1500 ? 480 : 0, at = (px, py, k) => `translate(${px}px, ${py}px) scale(${k})`;
  const dot = (frames, opt) => { const s = document.createElement('i'); s.className = 'spark'; document.body.append(s); const a = s.animate(frames, { fill: 'both', ...opt }); a.onfinish = a.oncancel = () => s.remove(); };
  if (fly) dot([{ transform: at(tap.x, tap.y, 0.4), opacity: 0.4 }, { transform: at((tap.x + x) / 2 + 20, (tap.y + y) / 2 - 40, 1.2), opacity: 1, offset: 0.45 }, { transform: at(x, y, 0.7), opacity: 1 }], { duration: fly, easing: 'ease-in' });
  el.querySelector('.v').animate([{ strokeDasharray: dash(Math.min(was.p, p)), strokeWidth: 3 }, { strokeWidth: 6, offset: 0.4 }, { strokeDasharray: dash(p), strokeWidth: 3 }], { duration: 700, delay: fly, easing: 'ease-out', fill: 'backwards' });
  el.animate([{ transform: 'none' }, { transform: 'scale(1.1)', offset: 0.4 }, { transform: 'none' }], { duration: 450, delay: fly, easing: 'ease-out' });
  if (n >= m) for (let i = 0; i < 12; i++) { const w = (i * Math.PI) / 6; dot([{ transform: at(x, y, 0), opacity: 0 }, { transform: at(x + Math.cos(w) * 34, y + Math.sin(w) * 48, 0.8), opacity: 1, offset: 0.4 }, { transform: at(x + Math.cos(w) * 62, y + Math.sin(w) * 76, 0), opacity: 0 }], { duration: 750, delay: fly + 500, easing: 'ease-out' }); } // the day is full
}
/** Finished things as small pictures: what you did today, at a glance. */
const donePics = (n, all, pics, open) => `<button class="row do donerow" data-a="today-done" aria-expanded="${open}" aria-label="${tr('Done')} ${n}/${all}"><span class="box" aria-checked="true">${tick}</span><span class="minis">${pics.join('')}</span>${icon(open ? 'up' : 'down')}</button>`;

/* ---------- the page ---------- */
export function viewToday(arg) {
  const date = /^\d{4}-\d\d-\d\d$/.test(arg || '') ? arg : today();
  const w = L.planWeek(state.start, date), d = L.dow(date), now = today(), mon = L.mondayOf(date), live = date === now;
  const right = `<a class="ib" href="#/week" aria-label="${tr('Week and weight')}">${icon('chart')}</a>${cog()}`;
  const ios = /iPhone|iPad/.test(navigator.userAgent), app = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const hint = ios && !app ? `<p class="alert">${icon('load')}<span><b>${tr('Add to Home Screen first')}</b>${tr('Tap Share, then Add to Home Screen. Data entered here does not move over.')}</span></p>` : '';
  if (!state.start) return `<header class="top"><div class="ttl"></div>${cog()}</header><section class="start">${logo}${hint}<label class="fld"><span>${tr('First Monday')}</span><input id="startdate" type="date" value="${L.nextMonday(L.addDays(today(), 1))}"></label><button class="btn wide" data-a="set-start">${tr('Start')}</button><p class="note">${tr('Shop and cook on the Sunday before.')}</p><label class="btn text wide filebtn">${icon('load')} ${tr('Load a backup')}<input type="file" accept=".json,application/json" data-c="restore" aria-label="${tr('Load a backup')}"></label></section>`;

  // two days back for what is late, and up to two weeks on for what was done early
  const at = plan(L.addDays(mon, -2), 11, now), week = DAYS.map((_, i) => at(L.addDays(mon, i))), points = DAYS.map((_, i) => { const x = L.addDays(mon, i); return x > now ? null : score(x, week[i]); });
  let h = `<header class="top"><div class="ttl"><h1>${live ? tr('Today') : upper(fmtDay(date, { weekday: 'long' }))}</h1><p>${w === 0 ? tr('Starts {d}', { d: fmtShort(state.start) }) : w > 8 ? tr('8 weeks done') : tr('Week {n} of {m}', { n: w, m: 8 })}</p></div>${right}</header>` + hint +
    `<div class="weeknav">${mon > L.mondayOf([now, L.addDays(state.start, -1)].sort()[0]) ? `<a class="ib" href="#/today/${L.addDays(date, -7)}" aria-label="${tr('Week before')}">${icon('back')}</a>` : '<span class="ib"></span>'}${dayStrip(DAYS.map((n, i) => { const x = L.addDays(mon, i); return { date: x, href: x === now ? '#/today' : `#/today/${x}`, name: `${tr(n)} ${fmtDay(x, { day: 'numeric', month: 'long' })}`, top: dayTop(n, i, 1), bottom: +x.slice(8), marks: x < now ? '' : marks(week[i]), s: points[i], on: x === date, now: x === now }; }))}${mon < L.mondayOf([now, L.addDays(state.start, 55)].sort()[1]) ? `<a class="ib" href="#/today/${L.addDays(date, 7)}" aria-label="${tr('Week after')}">${icon('next')}</a>` : '<span class="ib"></span>'}</div>`;
  if (date <= now) h += trackRow(date) + (live ? pasteRow(now) : '');
  if (w > 8) h += `<p class="alert">${icon('clock')}<span><b>${tr('8 weeks done')}</b>${tr('Your plan says stop here and take a break.')}</span></p>`;
  if (live && backupDue()) h += `<div class="alert">${icon('save')}<button data-a="backup"><b>${tr('Save a backup')}</b>${state.lastBackup ? tr('Last: {d}', { d: fmtShort(state.lastBackup) }) : tr('Your data is only on this phone.')}</button>${ib('x', 'Remind me tomorrow', 'backup-later')}</div>`;
  if (live && (state.eatMore || L.losingTooFast(state.weigh, now))) h += `<a class="alert" href="#/progress">${icon('up')}<span><b>${tr('Eat more: 2,200 kcal')}</b></span></a>`;

  const ahead = date > now, last = L.addDays(date, -1), tasks = [...week[d], ...(live ? thaw(last, last).filter((x) => !x.done) : []), ...(date >= now ? thaw(date) : [])], open = tasks.filter((x) => !x.done), done = tasks.filter((x) => x.done);
  open.sort((a, b) => !!b.live - !!a.live); // a workout you are in comes first
  const first = live && w > 0 ? firstChips(now) : '', bed = live && bedRow(now), eaten = state.meals[date] || {}, isDone = (i) => !ahead && (eaten[i] || meal(d, i, date).skip), slots = w > 0 ? MEAL_SLOTS.map((_, i) => i) : [], extra = w > 0 && !ahead ? state.extra[date] || [] : [];
  h += open.length || first || bed ? `<section class="list todo">${bed ? taskRow(bed) : ''}${open.map(taskRow).join('')}${first}</section>` : '';
  if (w > 0) {
    // a day to come shows what is planned; today the meal for this time of day comes first, what you did not tick before it goes last
    const sum = (l) => l.reduce((a, v) => ({ kcal: a.kcal + v.kcal, protein: a.protein + v.protein }), { kcal: 0, protein: 0 }), e = ahead ? sum(slots.map((i) => meal(d, i, date)).filter((x) => !x.skip).map(valueOf)) : eatenOn(date), g = goal();
    const next = slots.filter((i) => !isDone(i)), gone = (i) => live && dayHour() >= UNTIL[i], meters = meter(e.kcal, g.kcal, 'kcal', ahead) + meter(e.protein, g.protein, 'g protein', ahead);
    h += `<section class="list eat"><h2>${tr(ahead ? 'Planned' : 'Eat')}${ahead ? `<span class="nut">${meters}</span>` : `<a class="nut" href="#/week" aria-label="${tr('This week')}">${meters}</a>${ib('plus', 'I ate something else', 'own', `data-date="${date}"`)}`}</h2>${[...next.filter((i) => !gone(i)), ...next.filter(gone)].map((i) => mealRow(d, i, date, false, gone(i))).join('')}</section>`;
  }
  const n = done.length + slots.filter(isDone).length + extra.length, all = tasks.length + slots.length + extra.length;
  const pics = [...done.map((x) => `<span class="p dm">${icon(x.ic)}</span>`), ...slots.filter((i) => eaten[i]).map((i) => pic(meal(d, i, date).pic)), ...extra.map((x) => pic(picFor(x.name) || x.ing.map(picFor).find(Boolean) || ''))];
  if (n) h += `<section class="list dones">${donePics(n, all, pics, showDone)}${showDone ? done.map(taskRow).join('') + slots.filter(isDone).map((i) => mealRow(d, i, date, eaten[i])).join('') + extra.map((x) => extraRow(x, date)).join('') : ''}</section>`;
  return h;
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

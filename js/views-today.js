// The Today page: one big card with what comes now, and the whole day as three rings in each other: meals, things to do, body. A tap on a ring or its line shows what is in it, the button at the top shows the week, both in a panel from below, so the page never moves.
import { state } from './store.js';
import * as L from './logic.js';
import * as S from './stock.js';
import { COOK, DAYS, MEAL_SLOTS, THAW, THAW_FOR } from './data-food.js';
import { $, actions, bigCard, closeSheet, commit, doneHere, esc, fmtDay, fmtShort, hero, ib, icon, langMenu, logo, numberSheet, panel, pic, renewPanel, sheet, tick, toast, wide, wideCls, today } from './ui.js';
import { picFor } from './pics.js';
import { checkMeal, ctx, eatenOn, goal, isAhead, meal, setEaten, tracking, valueOf } from './meals.js';
import { cookCount, foods, num2, shopItems } from './views-food.js';
import { trainOn } from './views-gym.js';
import { bedRow, dayHour, sleepSheet } from './views-sleep.js';
import { GOAL_H, hm } from './sleep.js';
import { pasteDue } from './views-sync.js';
import { dayTop, dec, lang, locale, tr, upper } from './lang.js';
import { range, wheel, wheelTenths, wheelThousands } from './wheel.js';
import { cookReal, nextTrip, sessionDay, tripDay, tripReal } from './shift.js';
import { fitDay, leaveFit, useFit } from './adjust.js';
import { moveOf } from './views-move.js';
import { reviewRow } from './views-review.js';

/** "Potatoes, broccoli, peppers": German nouns keep their capital. */
const names = (l) => l.slice(0, 12).map((x, i) => { const s = tr(x); return i && lang() !== 'de' && s[1] === s[1]?.toLowerCase() ? s[0].toLowerCase() + s.slice(1) : s; }).join(', ');

/* ---------- what a day holds ---------- */
const TRIP = { 6: 'sun', 2: 'wed' };
/** The last day something of this list was booked. */
const doneAt = (pre) => Object.entries(state.home.log).reduce((a, [s, e]) => (s.startsWith(pre) && e.at > a ? e.at : a), '');
/** Shopping and cooking of a day: { ic, t, s, meta, n, m, href, done, late, at, needed, move, from }. `at`: the day it was really finished, `from`: its day in the plan when it was moved. */
const chores = (on) => (state.start ? [-2, -1, 0, 1, 2].flatMap((n) => { const date = L.addDays(on, n); return date < L.addDays(state.start, -1) ? [] : choresOf(date).filter((c) => c.real === on).map((c) => c.get()); }) : []);
/** The same by the day of the plan: which day it really is on, and `get` to work it out. */
function choresOf(date) {
  const d = L.dow(date), trip = TRIP[d], l = [];
  if (trip) l.push({ real: tripReal(trip, date), get: () => chore(date, trip, null) });
  for (const [k, c] of Object.entries(COOK)) if (c.day === d && !(c.fresh && date < state.start)) l.push({ real: c.fresh ? date : cookReal(k, date), get: () => chore(date, null, k) });
  return l;
}
function chore(date, trip, k) {
  const moved = (kind, s, on) => ({ move: [kind, s, date], ...(on === date ? {} : { from: date }) });
  if (trip) {
    const l = shopItems(trip, `${trip}:${date}`).filter((x) => !x.cov), left = l.filter((x) => !x.on);
    return l.length ? { ...moved('shop', trip, tripReal(trip, date)), ic: 'shop', t: 'Shop', pics: left.map((x) => picFor(x.name)).filter(Boolean), meta: left.length ? tr('{n} left', { n: left.length }) : '', n: l.length - left.length, m: l.length, href: tripDay(trip, today()) === date ? `#/shop/${trip}` : '', done: !left.length, at: doneAt(`shop:${trip}:${date}:`), needed: left.some((x) => x.toBuy > 0) } : null;
  }
  const c = COOK[k], { n, total, open } = cookCount(k, date), dish = open.filter((x) => !x.pack);
  return total ? { ...(c.fresh ? {} : moved('cook', k, cookReal(k, date))), ic: c.fresh ? 'flame' : 'cook', k, t: c.fresh ? c.name : 'Cook', pics: open.map((x) => x.pic).filter(Boolean), s: c.fresh ? '' : names((dish.length ? dish : open).map((x) => x.title)), meta: n ? `${n}/${total}` : tr(c.time), time: tr(c.time), n, m: total, href: sessionDay(k, today()) === date ? `#/cook/${k}` : '', done: n >= total, big: !c.fresh, at: doneAt(`cook:${k}:${date}:`), needed: dish.length > 0 } : null;
}
/** What a stretch of days holds. Finished shopping and cooking counts for the day you did it, also when that was early or late. */
function plan(from, days, now) {
  const all = Array.from({ length: days }, (_, i) => L.addDays(from, i)).flatMap((date) => chores(date).filter(Boolean).map((c) => ({ ...c, date, on: c.done ? c.at || date : date })));
  return (date) => [
    ...(date === now ? all.filter((c) => !c.done && c.needed && c.date < now && L.daysBetween(c.date, now) <= 2 && (c.ic === 'shop' || c.big)).map((c) => ({ ...c, late: c.date })) : []), // still needed: it stays for two more days
    ...all.filter((c) => (c.done ? c.on === date : c.date === date && date >= now)),
    ...(L.planWeek(state.start, date) > 0 ? trainOn(date) : [])];
}
function thaw(date, late) {
  const d = L.dow(date), next = L.addDays(date, 1); if (!THAW[d] || L.planWeek(state.start, date) < 1) return [];
  // only what tomorrow's meals still need, and what is really in the freezer
  const wed = L.addDays(date, 2 - d), fresh = cookReal('wed', wed) >= date; // cooked today or later: it does not go in the freezer first
  const l = THAW[d].map((x, i) => [x, i]).filter(([, i]) => { const [slot, food] = THAW_FOR[d][i]; return !(fresh && S.food(food).cooked) && !meal(L.dow(next), slot, next).changed && (isAhead(date) || !tracking() || S.has(state.home, food) > 0); }); if (!l.length) return [];
  const k = state.thaw[date] || {}, n = l.filter(([, i]) => k[i]).length;
  if (isAhead(date)) return [{ ic: 'snow', t: 'Thaw tonight', s: names(l.map(([x]) => x)) }];
  return [{ ic: 'snow', t: late ? 'Thaw now' : 'Thaw tonight', n, m: l.length, done: n === l.length, late, parts: l.map(([x, i]) => ({ t: x, on: !!k[i], pic: S.food(THAW_FOR[d][i][1]).pic || picFor(x), data: `data-date="${date}" data-i="${i}"` })) }];
}
/* ---------- the daily numbers. A new one is one more entry here. ---------- */
const weighed = (date) => [0, 1, 2, 3, 4, 5, 6].filter((i) => { const x = L.addDays(L.mondayOf(date), i); return x !== date && state.weigh[x]; }).length;
const TRACK = [
  { k: 'sleep', ic: 'bed', t: 'Sleep', part: (v) => v / GOAL_H, show: (v) => `${hm(v)} ${tr('h')}`, open: (d) => sleepSheet(d), dawn: true },
  { k: 'weight', ic: 'scale', t: 'Weight', label: 'Weight in kg, 3 mornings a week', show: (v) => `${dec(v)} ${tr('kg')}`, wheel: (value, label) => wheelTenths({ lo: 40, hi: 200, value, label, unit: tr('kg') }), start: (d) => lastWeight(d) || 80, get: (d) => state.weigh[d], set: (d, v) => { if (v === null) delete state.weigh[d]; else state.weigh[d] = v; },
    due: (d) => weighed(d) < 3 && !state.weigh[L.addDays(d, -1)], rare: true, dawn: true }, // 3 mornings a week, not two in a row
  { k: 'creatine', ic: 'pill', t: 'Creatine', check: true, plan: true, dawn: true },
  { k: 'steps', ic: 'steps', t: 'Steps', part: (v) => v / state.stepGoal, label: () => tr('Steps, goal {n}', { n: state.stepGoal.toLocaleString(locale()) }), show: (v) => v.toLocaleString(locale()), wheel: (value, label) => wheelThousands({ hi: 60000, value, label }), start: () => 8000, due: (d) => d < today() || dayHour() >= 18 },
  { k: 'water', ic: 'drop', t: 'Water', label: 'One tap is a glass, 250 ml', rare: true, due: () => true, tap: true, part: (v, d) => v / waterGoal(d), goal: (d) => waterGoal(d), show: (v) => `${dec(v / 1000)} ${tr('l')}`, wheel: (value, label) => wheel({ list: range(250, 8000, 250), value, label, unit: tr('ml') }), start: () => 250 },
];
/** Water for a day in ml: more on days with training. */
const waterGoal = (date) => 2500 + (trainOn(date).some((x) => x.t !== 'Walk') ? 500 : 0);
const valOf = (x, date) => (x.get ? x.get(date) : state.habits[date]?.[x.k]);
const filled = (x, date) => (x.check ? !!valOf(x, date) : (valOf(x, date) ?? null) !== null);
const tracked = (date) => TRACK.filter((x) => !x.plan || L.planWeek(state.start, date) > 0);
/** Counts as done for the day: noted, or for water the whole goal. */
const reached = (x, date) => filled(x, date) && (!x.tap || valOf(x, date) >= x.goal(date));
/** The numbers that count for the day. Weight only on the days it is due. */
const counted = (date) => tracked(date).filter((x) => !x.rare || filled(x, date) || (date === today() && x.due(date)));
/** The numbers still to fill in. For a past day all of them can be added later. */
const missing = (date) => tracked(date).filter((x) => !reached(x, date) && (date < today() || !x.due || x.due(date)));
actions.track = (d) => {
  const x = TRACK.find((y) => y.k === d.k), v = valOf(x, d.date); if (x.open) return x.open(d.date);
  numberSheet({ title: `${tr(x.t)}${d.date === today() ? '' : ` <small>${fmtShort(d.date)}</small>`}`, note: typeof x.label === 'function' ? x.label() : x.label, wheel: x.wheel(v ?? x.start(d.date), tr(x.t)), had: (v ?? null) !== null,
    set: (n) => { if (x.set) x.set(d.date, n); else if (n === null) delete state.habits[d.date]?.[x.k]; else (state.habits[d.date] ||= {})[x.k] = n; } });
};
// water: a tap adds a glass, holding opens the wheel to correct it
let hold = 0, held = false, from = null;
document.addEventListener('pointerdown', (e) => { held = false; clearTimeout(hold); const b = e.target.closest?.('[data-a="water"]'); if (b) { from = [e.clientX, e.clientY]; hold = setTimeout(() => { held = true; actions.track(b.dataset); }, 450); } }, { passive: true });
document.addEventListener('pointermove', (e) => { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 10) clearTimeout(hold); }, { passive: true });
for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, () => { clearTimeout(hold); from = null; }, { passive: true });
actions.water = (d) => {
  if (held) { held = false; return; } const h = (state.habits[d.date] ||= {}), first = !Object.values(state.habits).some((x) => x.water);
  h.water = Math.min(8000, (h.water || 0) + 250); commit(); if (first) toast('+1 glass. Hold to correct.');
};
const lastWeight = (date) => state.weigh[Object.keys(state.weigh).filter((d) => d < date).sort().at(-1)] ?? '';

/* ---------- the day at a glance: small tiles that always stand in the same place, green when done ---------- */
/** x = { pic | ic, t, s, done, now, warn, quiet, part, href | a + data, check } */
function tile(x) {
  const cls = ['tcell', x.pic === undefined ? 'sym' : '', x.done ? 'done' : '', x.now ? 'now' : '', x.quiet ? 'quiet' : '', x.warn ? 'warn' : ''].filter(Boolean).join(' ');
  const inner = `<span class="tp">${x.pic === undefined ? icon(x.ic) : pic(x.pic)}${x.pic === undefined && !x.done && !x.plain ? `<svg class="fr" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/>${x.part ? `<circle class="v" cx="24" cy="24" r="22" pathLength="100" stroke-dasharray="${dash(Math.min(100, 100 * x.part))}"/>` : ''}</svg>` : ''}${x.done && x.pic !== undefined ? `<i>${icon('check')}</i>` : ''}</span><b>${esc(tr(x.t))}</b>${x.s ? `<small>${esc(x.s)}</small>` : ''}`;
  const label = `aria-label="${esc([x.name || tr(x.t), x.s, x.done ? tr('done') : ''].filter(Boolean).join(', '))}"`;
  return x.href ? `<a class="${cls}" href="${x.href}" ${label}>${inner}</a>` : `<button type="button" class="${cls}" data-a="${x.a}" ${x.data || ''} ${x.check ? `role="checkbox" aria-checked="${!!x.done}"` : ''} ${label}>${inner}</button>`;
}
/** From and until when each meal of the day is usual, as an hour. */
const FROM = [4, 10, 12, 15, 18], UNTIL = [11, 12, 15, 18, 28];
const kcalOf = (x) => { const v = valueOf(x); return `${v.sure ? '' : `${tr('over')} `}${v.kcal} ${tr('kcal')}`; }, slotName = (i) => tr(MEAL_SLOTS[i].replace(' 2', ''));
function mealItem(i, date) {
  const d = L.dow(date), x = meal(d, i, date), on = !!state.meals[date]?.[i];
  const warn = !on && !x.skip && !isAhead(date) && !(date === today() && dayHour() >= UNTIL[i]) && checkMeal(d, i, date) && foods(x.ing, true).some((y) => y[2]);
  return { slot: i, x, pic: x.pic, t: slotName(i), name: `${slotName(i)}: ${tr(x.short)}`, title: x.short, s: x.skip ? tr('Skipped') : '', quiet: x.skip, warn, a: 'meal', data: `data-d="${d}" data-i="${i}" data-date="${date}"`, done: on, over: on || x.skip };
}
const extraItem = (x, date) => ({ pic: picFor(x.name) || x.ing.map(picFor).find(Boolean) || '', t: x.name, done: true, a: 'extra', data: `data-date="${date}" data-id="${x.id}"` });
actions.extra = (d) => { const x = state.extra[d.date]?.find((y) => y.id === d.id); if (x) sheet(`${hero(picFor(x.name) || '')}<h2>${esc(tr(x.name))}</h2><p class="nu">${[x.amt ? esc(tr(x.amt)) : '', num2(valueOf(x), true)].filter(Boolean).join(' · ')}</p><button type="button" class="btn ghost" data-a="extra-del" data-date="${d.date}" data-id="${esc(d.id)}">${tr('Remove')}</button>`); };
/** The numbers: how you slept, weight, creatine, steps, water. */
function numberItem(x, date) {
  const v = valOf(x, date), on = filled(x, date), part = !on ? 0 : x.part ? x.part(v, date) : 1, at = `data-k="${x.k}" data-date="${date}"`;
  return { ic: x.ic, t: x.t, s: x.tap ? `${dec((v || 0) / 1000)}/${x.show(x.goal(date))}` : on && !x.check ? x.show(v) : '', done: part >= 1, part, quiet: !on && !missing(date).includes(x), ...(x.check ? { a: 'creatine', data: `data-date="${date}"`, check: true } : { a: x.tap ? 'water' : 'track', data: at }) };
}
/** Shopping, cooking, training, thawing and what else there is to do. A day to come opens a sheet with the plan. */
function choreItem(x, i, date) {
  const base = { ic: x.ic, t: x.t, done: x.done, part: x.m > 1 ? x.n / x.m : 0, warn: !!x.late, s: x.late ? tr('From {d}', { d: fmtDay(x.late, { weekday: 'short' }) }) : x.parts && x.m > 1 ? `${x.n}/${x.m}` : x.meta || (x.done ? x.s : '') };
  if (isAhead(date)) return { ...base, a: 'chore', data: `data-date="${date}" data-n="${i}"` };
  return { ...base, ...(x.parts ? { a: 'thaw-list', data: `data-date="${x.late || date}" data-late="${x.late ? 1 : ''}"` } : x.href ? { href: x.href } : x.a ? { a: x.a, data: x.data } : { a: 'chore', data: `data-date="${date}" data-n="${i}"` }) };
}
actions.chore = (d) => {
  const x = tasksOf(d.date)[+d.n]; if (!x) return; const mv = x.move && !x.done && moveOf(...x.move);
  sheet(`<h2>${esc(tr(x.t))}</h2><p class="nu">${[upper(fmtDay(d.date, { weekday: 'long' })), x.meta].filter(Boolean).join(' · ')}</p>${x.s ? `<p>${esc(x.s)}</p>` : x.pics?.length ? `<div class="cimg row5 in">${x.pics.slice(0, 5).map(pic).join('')}</div>` : ''}${x.href || mv ? `<div class="btns">${x.href ? `<a class="btn" href="${x.href}" data-a="close-sheet">${tr('Open')}</a>` : ''}${mv ? `<button type="button" class="btn ghost" data-a="move" ${mv}>${tr('Move')}</button>` : ''}</div>` : ''}`);
};
const thawRows = (x) => x.parts.map((p) => `<div class="row"><button type="button" class="hit" role="checkbox" aria-checked="${p.on}" data-a="thaw" ${p.data}>${p.pic ? pic(p.pic) : icon('snow')}<span class="t">${esc(tr(p.t))}</span><span class="box">${tick}</span></button></div>`).join('');
let thawing = null;
actions['thaw-list'] = (d) => { const [x] = thaw(d.date, d.late ? d.date : undefined); if (!x) return; thawing = d; sheet(`<h2>${tr(x.t)}</h2><div data-thaw>${thawRows(x)}</div>`); };
/** Food that goes off soon and is not on today's menu anyway. */
function firstLine(now) {
  const l = S.useFirst(ctx()).filter((x) => x.spare > 0 || x.next?.date !== now).filter((x) => x.left <= 2).slice(0, 3); if (!l.length) return '';
  const inner = `${icon('clock')}<span><b>${tr('Use first')}</b> ${esc(names(l.map((x) => S.food(x.k).name)))}</span>`;
  return l.length > 1 ? `<a class="hintl" href="#/shop/home">${inner}</a>` : `<button type="button" class="hintl" data-a="food" data-k="${esc(l[0].k)}">${inner}</button>`;
}

/* ---------- what comes now, as one big card ---------- */
const face = (k) => `<div class="cimg flat">${icon(k)}</div>`, minis = (l) => (l.length ? `<div class="cimg row5">${l.slice(0, 10).map((k) => pic(k)).join('')}</div>` : face('shop'));
function nowCard(x, foot) {
  const v = x.slot === undefined ? null : valueOf(x.x);
  const mv = x.move && moveOf(...x.move), move = mv ? `<button class="btn ghost" data-a="move" ${mv}>${tr('Move')}</button>` : '', when = x.late || x.from, label = when ? tr('From {d}', { d: fmtDay(when, { weekday: 'long' }) }) : '';
  const go = (text, attrs, ic = '') => (/^href/.test(attrs) ? `<a class="btn go" ${attrs}>${ic ? icon(ic) : ''}${tr(text)}</a>` : `<button class="btn go" ${attrs}>${ic ? icon(ic) : ''}${tr(text)}</button>`);
  if (x.slot !== undefined) return bigCard({ img: `<button class="cimg ${wideCls(x.pic)}" data-a="meal" ${x.data} aria-label="${esc(tr('Show {x}', { x: tr(x.title) }))}">${x.pic ? wide(x.pic) : icon('bowl')}</button>`, foot, label: slotName(x.slot), title: x.title, sub: x.x.det ? esc(tr(x.x.det)) : '', facts: v.kcal || v.sure ? [kcalOf(x.x), tr('{n} g protein', { n: v.protein })] : [], warn: x.warn ? tr('Something is not at home') : '', btns: go('Ate it', `data-a="eat" ${x.data}`, 'check') + `<button class="btn ghost" data-a="swap" ${x.data}>${tr('Swap')}</button>` });
  if (x.ic === 'shop') return bigCard({ foot, img: minis(x.pics), label, title: 'Shop', facts: [x.meta, x.n ? tr('{n} of {m} done', x) : ''], btns: go('Open the list', `href="${x.href}"`) + move });
  if (x.ic === 'cook' || x.ic === 'flame') return bigCard({ img: x.pics[0] ? `<a class="cimg ${wideCls(x.pics[0])}" href="${x.href}" aria-hidden="true" tabindex="-1">${wide(x.pics[0])}</a>` : face(x.ic), foot, label, title: x.t, sub: esc(x.s), facts: [x.time, x.n ? tr('{n} of {m} done', x) : ''], btns: go(x.n ? 'Continue' : 'Start', `href="${x.href}"`, 'play') + move });
  if (x.live) return bigCard({ img: x.fig ? `<a class="cimg fig" href="${x.href}" tabindex="-1">${x.fig}</a>` : face('gym'), foot, title: x.t, facts: [x.s], btns: go('Continue', `href="${x.href}"`, 'play') });
  if (x.ic === 'gym') return bigCard({ img: x.fig ? `<a class="cimg fig" href="#/gym" tabindex="-1">${x.fig}</a>` : face('gym'), foot, label, title: x.t, facts: [x.meta, tr('{n} {n:exercise/exercises}', { n: x.cnt })], btns: go('Start', `data-a="run-start" data-w="${x.w}"`, 'play') + move });
  if (x.parts) return bigCard({ foot, title: x.t, body: `<div class="cchk">${thawRows(x)}</div>`, btns: '' });
  if (x.a === 'sport-log') return bigCard({ foot, img: face(x.ic), label, title: x.t, btns: go('Log', `data-a="sport-log" ${x.data}`, 'check') + move });
  if (x.a === 'bed') return bigCard({ img: face('moon'), title: x.t, sub: x.meta, btns: go('Good night', `data-a="bed" ${x.data}`) });
  return bigCard({ img: face(x.ic), title: x.t, foot, btns: go('Open', `href="${x.href}"`) });
}
/** The line at the bottom of the card: what comes after it. */
function nextLine(x, tasks, date) {
  if (!x) return '';
  const y = x.slot !== undefined ? { ...x, t: x.title, s: kcalOf(x.x) } : x.a === 'bed' ? { ...x, s: x.meta } : x.ic === 'chart' ? x : choreItem(x, tasks.findIndex((z) => z.t === x.t && z.ic === x.ic), date);
  const inner = `<small>${tr('Next')}</small><b>${esc(tr(y.t))}</b>${y.s ? `<span>${esc(y.s)}</span>` : ''}${icon('next')}`;
  return y.href ? `<a class="nextl" href="${y.href}">${inner}</a>` : `<button class="nextl" data-a="${y.a}" ${y.data || ''}>${inner}</button>`;
}
/** The morning starts with one question: how did you sleep? */
const dawnCard = (date, paste, foot) => bigCard({ foot, img: face('dawn'), title: 'Good morning', sub: tr('How did you sleep?'), btns: paste ? `<button class="btn go" data-a="paste">${icon('save')}${tr('From iPhone')}</button><button class="btn ghost" data-a="track" data-k="sleep" data-date="${date}">${tr('Type in')}</button>` : `<button class="btn go" data-a="track" data-k="sleep" data-date="${date}">${icon('bed')}${tr('Last night')}</button>` });

/* ---------- how far a day is: the ring at the top and the border in the week strip ---------- */
/** How far a day is, by group: meals, things to do, body, each { n, m }. Skipped meals do not count, and what was finished counts for the day you did it. */
function groupsOf(date, tasks) {
  const eat = L.planWeek(state.start, date) > 0 ? MEAL_SLOTS.map((_, i) => i).filter((i) => !meal(L.dow(date), i, date).skip) : [], num = counted(date), t = tasks.filter((x) => x.done || date >= today());
  return { eat: { n: eat.filter((i) => state.meals[date]?.[i]).length, m: eat.length }, do: { n: t.filter((x) => x.done).length, m: t.length }, body: { n: num.filter((x) => reached(x, date)).length, m: num.length } };
}
const score = (date, tasks) => Object.values(groupsOf(date, tasks)).reduce((a, x) => ({ n: a.n + x.n, m: a.m + x.m }));
const share = ({ n, m }) => (m ? Math.min(100, (100 * n) / m) : 0), dash = (p) => `${p.toFixed(1)} ${(100 - p).toFixed(1)}`;
/** Seven days as rings that fill up. */
const dayStrip = (cells) => `<nav class="strip days">${cells.map((c) => `<a href="${c.href}" aria-label="${c.name}${c.s ? `, ${tr('{n} of {m} done', c.s)}` : ''}" class="${c.now ? 'now' : ''} ${c.s && c.s.n >= c.s.m ? 'full' : ''}" ${c.on ? 'aria-current="page"' : ''}><span>${c.top}</span><b><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/>${c.s && share(c.s) ? `<circle class="v" cx="24" cy="24" r="21" pathLength="100" stroke-dasharray="${dash(share(c.s))}"/>` : ''}</svg>${c.bottom}</b></a>`).join('')}</nav>`;

/** The day as one picture: three rings in each other, and next to them what they stand for. Both open the tiles of their group. */
const GROUPS = [['eat', 'Eat'], ['do', 'To do'], ['body', 'Body']];
function dayRings(date, g, say) {
  const l = GROUPS.filter(([k]) => k !== 'eat' || g.eat.m), part = (k) => (g[k].m ? share(g[k]) : 100), at = (k) => `data-a="today-group" data-k="${k}"`, all = l.every(([k]) => g[k].n >= g[k].m);
  return `<section class="rings"><div class="pic3"><svg viewBox="0 0 128 128" aria-hidden="true">${l.map(([k], i) => `<g class="g-${k}" ${at(k)}><circle cx="64" cy="64" r="${57 - i * 16}"/>${part(k) ? `<circle class="v" cx="64" cy="64" r="${57 - i * 16}" pathLength="100" stroke-dasharray="${dash(part(k))}"/>` : ''}</g>`).join('')}</svg>${all ? icon('check') : ''}</div>
    <div class="legend3">${l.map(([k, t]) => { const x = g[k]; return `<button ${at(k)} class="g-${k}" data-ring="${date}:${k}" data-n="${x.n}" data-m="${x.m}" aria-label="${tr(t)}, ${tr('{n} of {m} done', x)}"><span><i></i><strong>${tr(t)}</strong>${x.n >= x.m ? icon('check') : `<b>${x.n}<small>/${x.m}</small></b>`}</span>${say[k].map((y) => `<em>${y}</em>`).join('')}</button>`; }).join('')}</div></section>`;
}
/* the short lines next to the rings */
const pair = (t, v) => `<b>${esc(tr(t))}</b> ${esc(v)}`;
const eatLines = (e, g) => [pair('Eaten', `${Math.round(e.kcal).toLocaleString(locale())}/${g.kcal.toLocaleString(locale())} ${tr('kcal')}`), pair('Protein', `${Math.round(e.protein)}/${tr('{n} g', { n: g.protein })}`)];
/** What is left to do, what is late first and in amber. */
const doLines = (tasks) => { const l = tasks.filter((x) => !x.done), late = [...new Set(l.filter((x) => x.late).map((x) => tr(x.t)))], rest = [...new Set(l.filter((x) => !x.late).map((x) => tr(x.t)))].filter((x) => !late.includes(x)); return [l.length ? [...late.map((x) => `<u>${esc(x)}</u>`), ...rest.map(esc)].join(', ') : tr('All done')]; };
function bodyLines(date) {
  const water = TRACK.find((x) => x.k === 'water'), open = counted(date).filter((x) => !reached(x, date) && x.k !== 'water').length;
  return [`${pair('Water', `${dec((valOf(water, date) || 0) / 1000)}/${water.show(water.goal(date))}`)}${open ? `, ${tr('{n} open', { n: open })}` : ''}`];
}

let tap = null; const seen = {};
document.addEventListener('pointerdown', (e) => { tap = { x: e.clientX, y: e.clientY, t: Date.now() }; }, { capture: true, passive: true });
/** After a redraw: when a ring has moved on, a spark flies from the finger to it and it grows on from where it was. */
export function afterToday(root) {
  renewPanel();
  for (const btn of root.querySelectorAll('[data-ring]')) {
    const id = btn.dataset.ring, el = root.querySelector('.pic3'), arc = el.querySelector(`.g-${btn.dataset.k} .v`), n = +btn.dataset.n, m = +btn.dataset.m, p = share({ n, m }), was = seen[id]; seen[id] = { n, p };
    if (!was || n <= was.n || matchMedia('(prefers-reduced-motion: reduce)').matches) continue;
    const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, fly = tap && Date.now() - tap.t < 1500 ? 480 : 0, to = (px, py, k) => `translate(${px}px, ${py}px) scale(${k})`;
    const dot = (frames, opt) => { const s = document.createElement('i'); s.className = 'spark'; s.style.background = getComputedStyle(arc).stroke; document.body.append(s); const a = s.animate(frames, { fill: 'both', ...opt }); a.onfinish = a.oncancel = () => s.remove(); };
    if (fly) dot([{ transform: to(tap.x, tap.y, 0.4), opacity: 0.4 }, { transform: to((tap.x + x) / 2 + 20, (tap.y + y) / 2 - 40, 1.2), opacity: 1, offset: 0.45 }, { transform: to(x, y, 0.7), opacity: 1 }], { duration: fly, easing: 'ease-in' });
    arc.animate([{ strokeDasharray: dash(Math.min(was.p, p)), strokeWidth: 12 }, { strokeWidth: 15, offset: 0.4 }, { strokeDasharray: dash(p), strokeWidth: 12 }], { duration: 700, delay: fly, easing: 'ease-out', fill: 'backwards' });
    el.animate([{ transform: 'none' }, { transform: 'scale(1.05)', offset: 0.4 }, { transform: 'none' }], { duration: 450, delay: fly, easing: 'ease-out' });
    if (n >= m) for (let i = 0; i < 12; i++) { const w = (i * Math.PI) / 6; dot([{ transform: to(x, y, 0), opacity: 0 }, { transform: to(x + Math.cos(w) * 66, y + Math.sin(w) * 66, 0.8), opacity: 1, offset: 0.4 }, { transform: to(x + Math.cos(w) * 100, y + Math.sin(w) * 100, 0), opacity: 0 }], { duration: 750, delay: fly + 500, easing: 'ease-out' }); } // the ring is full
  }
}
const meter = (n, max, unit) => `<span><span><b>${Math.round(n).toLocaleString(locale())}</b> / ${max.toLocaleString(locale())} ${tr(unit)}</span><span class="bar"><i style="width:${Math.min(100, (100 * n) / max)}%"></i></span></span>`;

/* ---------- the page ---------- */
/* Details open in a panel from below, over the page: nothing on the page itself moves. */
let inside = {}, weekPanel = ''; // what the panels show, renewed with every redraw
const groupPanel = (k) => { const x = inside[k]; return !x ? '' : `<h2>${tr(GROUPS.find((y) => y[0] === k)[1])} <small>${x.n}/${x.m}</small></h2>${x.html()}`; };
actions['week-open'] = () => sheet(weekPanel);
actions['today-group'] = (d) => { if (inside[d.k]) panel(() => groupPanel(d.k)); };
/** Lower comes first. The first one becomes the big card. */
function rankOf(x, h) {
  if (x.rank !== undefined) return x.rank;
  if (x.live) return -1;
  if (x.slot !== undefined) return h >= UNTIL[x.slot] ? 50 + x.slot : (h >= FROM[x.slot] ? 3 : 20) + x.slot / 10;
  if (x.a === 'bed') return x.n ? 62 : h >= 22 ? 2 : 35;
  if (x.parts) return x.late ? 2.5 : h >= 18 ? 10 : 30;
  return h >= 21 ? 40 : x.late ? 4 : 5; // shopping, cooking, training: not at night
}
/** Things the app has to tell you, the most important first. Only one shows at a time. */
function notice(now, w) {
  const ios = /iPhone|iPad/.test(navigator.userAgent), app = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  if (ios && !app) return `<p class="alert">${icon('load')}<span><b>${tr('Add to Home Screen first')}</b>${tr('Tap Share, then Add to Home Screen. Data entered here does not move over.')}</span></p>`;
  if (w > 0 && fitDay(now)) return fitCard(now);
  if (w > 8) return `<p class="alert">${icon('clock')}<span><b>${tr('8 weeks done')}</b>${tr('Your plan says stop here and take a break.')}</span></p>`;
  if (backupDue()) return `<div class="alert">${icon('save')}<button data-a="backup"><b>${tr('Save a backup')}</b>${state.lastBackup ? tr('Last: {d}', { d: fmtShort(state.lastBackup) }) : tr('Your data is only on this phone.')}</button>${ib('x', 'Remind me tomorrow', 'backup-later')}</div>`;
  if (state.start && (state.eatMore || L.losingTooFast(state.weigh, now))) return `<a class="alert" href="#/progress">${icon('up')}<span><b>${tr('Eat more: 2,200 kcal')}</b></span></a>`;
  return '';
}
export function viewToday(arg) {
  const date = /^\d{4}-\d\d-\d\d$/.test(arg || '') ? arg : today();
  const w = L.planWeek(state.start, date), d = L.dow(date), now = today(), mon = L.mondayOf(date), live = date === now, ahead = date > now;
  if (!state.start) return `<header class="top"><div class="ttl"></div>${langMenu()}</header><section class="start">${logo}${notice(now, 0)}<label class="fld"><span>${tr('First Monday')}</span><input id="startdate" type="date" value="${L.nextMonday(L.addDays(today(), 1))}"></label><button class="btn wide" data-a="set-start">${tr('Start')}</button><p class="note">${tr('Shop and cook on the Sunday before.')}</p><label class="btn text wide filebtn">${icon('load')} ${tr('Load a backup')}<input type="file" accept=".json,application/json" data-c="restore" aria-label="${tr('Load a backup')}"></label></section>`;

  // two days back for what is late, and up to two weeks on for what was done early
  const of = plan(L.addDays(mon, -2), 11, now), points = DAYS.map((_, i) => { const x = L.addDays(mon, i); return x > now ? null : score(x, of(x)); });
  const weekName = w === 0 ? tr('Starts {d}', { d: fmtShort(state.start) }) : w > 8 ? tr('8 weeks done') : tr('Week {n} of {m}', { n: w, m: 8 });
  let h = live ? `<header class="top"><button class="dayhead" data-a="week-open" aria-haspopup="dialog"><span><h1>${tr('Today')}</h1><p>${fmtDay(date)}</p></span><span class="pill">${icon('today')}${w > 0 && w < 9 ? tr('Week {n}', { n: w }) : ''}${icon('down')}</span></button></header>` : `<header class="top"><div class="ttl"><h1>${upper(fmtDay(date, { weekday: 'long' }))}</h1><p>${fmtDay(date, { day: 'numeric', month: 'long' })} · ${weekName}</p></div><a class="pill back" href="#/today">${tr('Today')}</a></header>`;
  const strip = `<div class="weeknav">${mon > L.mondayOf([now, L.addDays(state.start, -1)].sort()[0]) ? `<a class="ib" href="#/today/${L.addDays(date, -7)}" aria-label="${tr('Week before')}">${icon('back')}</a>` : '<span class="ib"></span>'}${dayStrip(DAYS.map((n, i) => { const x = L.addDays(mon, i); return { date: x, href: x === now ? '#/today' : `#/today/${x}`, name: `${tr(n)} ${fmtDay(x, { day: 'numeric', month: 'long' })}`, top: dayTop(n, i, 1), bottom: +x.slice(8), s: points[i], on: x === date, now: x === now }; }))}${mon < L.mondayOf([now, L.addDays(state.start, 55)].sort()[1]) ? `<a class="ib" href="#/today/${L.addDays(date, 7)}" aria-label="${tr('Week after')}">${icon('next')}</a>` : '<span class="ib"></span>'}</div>`;
  if (live) weekPanel = `<h2>${weekName}</h2>${strip.replaceAll('<a ', '<a data-a="close-sheet" ')}`; else h += strip;

  const tasks = tasksOf(date, of), meals = w > 0 ? MEAL_SLOTS.map((_, i) => mealItem(i, date)) : [], extra = w > 0 && !ahead ? state.extra[date] || [] : [], hour = dayHour();
  const bed = live && bedRow(now), review = live && reviewRow(now), paste = live && pasteDue(now), early = live && hour < 12 && !state.habits[date]?.sleep;
  let top = null, open = [];
  if (live) {
    const due = meals.find((x) => !x.over && hour >= FROM[x.slot] && hour < UNTIL[x.slot])?.x.from; // cooked fresh for the meal that is due: cooking comes before eating
    open = [...tasks.filter((x) => !x.done).map((x) => (x.ic === 'flame' && x.k === due ? { ...x, rank: 2.9 } : x)), ...meals.filter((x) => !x.over), ...[bed, review].filter(Boolean)].map((x) => ({ of: x, ...x, r: rankOf(x, hour) })).filter((x) => x.r < 50).sort((a, b) => a.r - b.r); if (!early && !bed?.n) top = open.shift() || null;
    const foot = nextLine(open[0], tasks, date);
    h += (early ? dawnCard(date, paste, foot) : bed?.n ? `<section class="card alldone"><span class="p i">${icon('moon')}</span><h2>${tr('Good night')}</h2></section>` : top ? nowCard(top, foot) : `<section class="card alldone"><span class="p i">${icon('check')}</span><h2>${tr('All done')}</h2></section>`);
  }
  const sum = (l) => l.reduce((a, v) => ({ kcal: a.kcal + v.kcal, protein: a.protein + v.protein }), { kcal: 0, protein: 0 }), g = goal(), e = ahead ? sum(meals.filter((x) => !x.x.skip).map((x) => valueOf(x.x))) : eatenOn(date), meters = meter(e.kcal, g.kcal, 'kcal') + meter(e.protein, g.protein, 'g protein');
  const groups = groupsOf(date, tasks), parts = {
    eat: () => (meals.length ? `<section class="glance">${ahead ? `<div class="nut plan">${meters}</div>` : `<a class="nut" href="#/week" aria-label="${tr('This week')}">${meters}</a>`}<div class="tls">${[...meals.map((x) => ({ ...x, now: top?.slot === x.slot })), ...extra.map((x) => extraItem(x, date))].map(tile).join('')}</div>${live ? firstLine(now) : ''}</section>` : ''),
    do: () => {
      const jobs = [...tasks.map((x, i) => ({ ...choreItem(x, i, date), now: !!top && top.t === x.t && top.ic === x.ic && !x.done })), ...(paste && !early ? [{ ic: 'save', t: 'From iPhone', a: 'paste' }] : []), ...(review ? [{ ic: 'chart', t: review.t, href: review.href, now: top?.t === review.t }] : []), ...(bed ? [{ ic: 'moon', t: bed.t, s: bed.meta, a: 'bed', data: bed.data, done: !!bed.n, now: top?.a === 'bed' }] : [])];
      const next = L.addDays(now, 1), plans = live ? [...new Set(of(next).filter((x) => !x.done).map((x) => tr(x.t)))] : [];
      return jobs.length || plans.length ? `<section class="glance">${jobs.length ? `<div class="tls round">${jobs.map(tile).join('')}</div>` : live ? `<p class="nu">${tr('All done')}</p>` : ''}${plans.length ? `<a class="tmr" href="#/today/${next}"><b>${tr('Tomorrow')}</b><span>${esc(plans.join(', '))}</span>${icon('next')}</a>` : ''}</section>` : live ? `<p class="nu">${tr('All done')}</p>` : '';
    },
    body: () => (ahead ? '' : `<section class="glance"><div class="tls round">${tracked(date).map((x) => tile(numberItem(x, date))).join('')}</div></section>`),
  };
  if (!live) return h + parts.eat() + parts.do() + parts.body(); // another day has room for everything
  inside = Object.fromEntries(Object.entries(parts).map(([k, html]) => [k, { ...groups[k], html }]));
  h += dayRings(date, groups, { eat: eatLines(e, g), do: doLines(tasks), body: bodyLines(date) }) + notice(now, w);
  return h;
}
/** What there is to do on a day: shopping, cooking, training, and what to thaw. */
function tasksOf(date, of = plan(L.addDays(L.mondayOf(date), -2), 11, today())) {
  const last = L.addDays(date, -1), now = today();
  return [...of(date), ...(date === now ? thaw(last, last).filter((x) => !x.done) : []), ...(date >= now ? thaw(date) : [])];
}

/* ---------- the plus in the middle of the tabs: the whole day to tick off, and what you can add, from every page ---------- */
actions.add = () => panel(plusPanel);
function plusPanel() {
  const now = today(), on = L.planWeek(state.start, now) > 0, at = `data-date="${now}"`, tasks = state.start ? tasksOf(now) : [], s = state.start ? score(now, tasks) : null;
  const meals = on ? MEAL_SLOTS.map((_, i) => { const x = mealItem(i, now); return x.x.skip ? x : { ...x, a: 'eat', check: true, warn: false }; }) : [];
  const sport = state.sportLog.filter((x) => x.date === now).reduce((a, x) => a + (+x.min || 0), 0), extra = on ? (state.extra[now] || []).length : 0;
  const row = (l, cls = 'round') => (l.length ? `<div class="tls ${cls}">${l.map(tile).join('')}</div>` : '');
  return `<h2>${tr('Tick off')}${s ? ` <small>${s.n}/${s.m}</small>` : ''}</h2><section class="glance dayall">${row(meals, '')}${row(tracked(now).map((x) => numberItem(x, now)))}${row(tasks.map((x, i) => choreItem(x, i, now)))}</section><h3>${tr('Add')}</h3><section class="glance">${row([
    ...(on ? [{ ic: 'menu', t: 'Something else', s: extra ? `+${extra}` : '', a: 'own', data: at, plain: true }] : []), { ic: 'swim', t: 'Sport', s: sport ? `${sport} ${tr('min')}` : '', a: 'sport-log', data: `data-type="Swim" ${at}`, plain: true, done: sport > 0 },
    { ic: 'tape', t: 'Waist', s: state.waist[now] ? `${dec(state.waist[now])} ${tr('cm')}` : '', a: 'waist', data: at, plain: true, done: !!state.waist[now] }, { ic: 'shop', t: 'To buy', a: 'item-add', data: `data-trip="${nextTrip(now)}"`, plain: true }, { ic: 'home', t: 'At home', a: 'food-add', plain: true }])}</section>`;
}
/** What to change in the meals to come when the day went differently: accept it, or leave the plan as it is. */
function fitCard(date) {
  const f = fitDay(date); if (!f) return '';
  const text = (x) => { const a = esc(tr(x.from.short)); return x.change.skip ? tr('{x}: leave out', { x: a }) : x.change.less !== undefined ? `${a} · ${esc(x.to.det)}` : `${a} → ${esc(tr(x.to.short))}`; };
  const t = f.over >= 120 ? tr('{n} kcal too much today', { n: f.over }) : f.over <= -200 ? tr('{n} kcal too little today', { n: -f.over }) : tr('{n} g protein missing today', { n: f.short });
  return `<div class="fit"><b>${t}</b>${f.list.map((x) => `<p>${text(x)}</p>`).join('')}<div class="btns"><button class="btn small" data-a="fit" data-date="${date}">${tr('Adjust')}</button><button class="btn small ghost" data-a="fit-no" data-date="${date}">${tr('Leave it')}</button></div></div>`;
}
actions.fit = ({ date }) => { const f = useFit(date); commit(); if (f) toast(f.after > 300 ? 'Adjusted. Tomorrow is a normal day.' : 'Adjusted'); };
actions['fit-no'] = ({ date }) => { leaveFit(date); commit(); };
/** A week without a backup, counted from the first day there was something to save. */
function backupDue() { if (!state.start) return false; state.since ||= today(); return L.daysBetween(state.lastBackup || state.since, today()) >= 7 && state.snooze !== today(); }
actions['backup-later'] = () => { state.snooze = today(); commit(); };
actions['set-start'] = () => {
  const v = document.getElementById('startdate').value; if (!v) return;
  state.start = L.nextMonday(v); commit(); toast(tr('Week 1 starts on {d}', { d: fmtShort(state.start) }));
};
actions.eat = (d) => { setEaten(d.date, +d.i, !state.meals[d.date]?.[d.i]); doneHere(); commit(); };
actions.thaw = (d) => { (state.thaw[d.date] ||= {})[d.i] = !state.thaw[d.date]?.[d.i]; commit(); if ($('[data-thaw]')) { const [x] = thaw(thawing.date, thawing.late ? thawing.date : undefined); if (!x || x.done) closeSheet(); else $('[data-thaw]').innerHTML = thawRows(x); } };
actions.creatine = (d) => { const h = (state.habits[d.date] ||= {}); h.creatine = !h.creatine; if (h.creatine) S.book(state.home, `creatine:${d.date}`, 'Taken', { creatine: -S.food('creatine').use }, d.date); else S.unbook(state.home, `creatine:${d.date}`); commit(); };

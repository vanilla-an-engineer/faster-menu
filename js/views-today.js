// The Today page: one big card with what comes now, under it the rest of the day in order, at the end what is done. The ring at the top fills up with every step.
import { state } from './store.js';
import * as L from './logic.js';
import * as S from './stock.js';
import { COOK, DAYS, MEAL_SLOTS, THAW, THAW_FOR } from './data-food.js';
import { $, actions, bigCard, closeSheet, commit, esc, fmtDay, fmtShort, ib, icon, langMenu, logo, numberSheet, pic, sheet, tick, toast, today } from './ui.js';
import { isPhoto, picFor } from './pics.js';
import { checkMeal, ctx, eatenOn, goal, isAhead, meal, setEaten, tracking, valueOf } from './meals.js';
import { cookCount, foods, shopItems } from './views-food.js';
import { trainOn } from './views-gym.js';
import { bedRow, dayHour, sleepSheet } from './views-sleep.js';
import { hm } from './sleep.js';
import { pasteDue } from './views-sync.js';
import { dayTop, dec, lang, locale, tr, upper } from './lang.js';
import { range, wheel, wheelTenths, wheelThousands } from './wheel.js';
import { cookReal, nextTrip, sessionDay, tripDay, tripReal } from './shift.js';
import { fitDay, leaveFit, useFit } from './adjust.js';
import { moveOf } from './views-move.js';
import { reviewRow } from './views-review.js';

let showDone = false;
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
  return total ? { ...(c.fresh ? {} : moved('cook', k, cookReal(k, date))), ic: c.fresh ? 'flame' : 'cook', k, t: c.fresh ? c.name : 'Cook', pics: open.map((x) => x.pic).filter(Boolean), s: c.fresh ? '' : names((dish.length ? dish : open).map((x) => x.title)), meta: n ? `${n}/${total}` : tr(c.time), n, m: total, href: sessionDay(k, today()) === date ? `#/cook/${k}` : '', done: n >= total, big: !c.fresh, at: doneAt(`cook:${k}:${date}:`), needed: dish.length > 0 } : null;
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
/** Small signs under each day of the week strip: only what still has to be done, three fit. */
const marks = (list) => [...new Set(list.filter((x) => !x.done).map((x) => (x.ic === 'flame' ? 'cook' : x.ic)))].slice(0, 3).map((k) => `<i>${icon(k)}</i>`).join('');

/* ---------- the daily numbers. A new one is one more entry here. ---------- */
const weighed = (date) => [0, 1, 2, 3, 4, 5, 6].filter((i) => { const x = L.addDays(L.mondayOf(date), i); return x !== date && state.weigh[x]; }).length;
const TRACK = [
  { k: 'sleep', ic: 'bed', t: 'Sleep', show: (v) => `${hm(v)} ${tr('h')}`, open: (d) => sleepSheet(d), dawn: true },
  { k: 'weight', ic: 'scale', t: 'Weight', label: 'Weight in kg, 3 mornings a week', show: (v) => `${dec(v)} ${tr('kg')}`, wheel: (value, label) => wheelTenths({ lo: 40, hi: 200, value, label, unit: tr('kg') }), start: (d) => lastWeight(d) || 80, get: (d) => state.weigh[d], set: (d, v) => { if (v === null) delete state.weigh[d]; else state.weigh[d] = v; },
    due: (d) => weighed(d) < 3 && !state.weigh[L.addDays(d, -1)], rare: true, dawn: true }, // 3 mornings a week, not two in a row
  { k: 'creatine', ic: 'pill', t: 'Creatine', check: true, plan: true, dawn: true },
  { k: 'steps', ic: 'steps', t: 'Steps', label: () => tr('Steps, goal {n}', { n: state.stepGoal.toLocaleString(locale()) }), show: (v) => v.toLocaleString(locale()), wheel: (value, label) => wheelThousands({ hi: 60000, value, label }), start: () => 8000, due: (d) => d < today() || dayHour() >= 18 },
  { k: 'water', ic: 'drop', t: 'Water', label: 'One tap is a glass, 250 ml', rare: true, due: () => true, tap: true, goal: (d) => waterGoal(d), show: (v) => `${dec(v / 1000)} ${tr('l')}`, wheel: (value, label) => wheel({ list: range(250, 8000, 250), value, label, unit: tr('ml') }), start: () => 250 },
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
  h.water = Math.min(8000, (h.water || 0) + 250); const open = $('#sheet').open; closeSheet(); commit(); if (first || open) toast(first ? '+1 glass. Hold to correct.' : tr('Water: {a}', { a: `${dec(h.water / 1000)} ${tr('l')}` }));
};
const lastWeight = (date) => state.weigh[Object.keys(state.weigh).filter((d) => d < date).sort().at(-1)] ?? '';

/* ---------- one line of the day: picture, name, a few words, and at the end what you can do ---------- */
/** x = { pic | ic, t, s, warn, href | a + data, check, box, move, end, done } */
function line(x) {
  const mv = x.move && !x.done && moveOf(...x.move), when = x.late || x.from, box = `<span class="box">${tick}</span>`;
  const sub = [when ? `<b class="late ${x.late ? '' : 'from'}">${tr('From {d}', { d: fmtDay(when, { weekday: 'short' }) })}</b>` : '', x.s ? `<span class="${x.warn ? 'late' : ''}">${x.html ? x.s : esc(x.s)}</span>` : ''].filter(Boolean).join(' · ');
  const inner = `${x.pic === undefined ? `<span class="p i">${icon(x.ic)}</span>` : pic(x.pic)}<span class="txt"><span class="t">${esc(tr(x.t))}</span>${sub ? `<span class="s">${sub}</span>` : ''}${x.under || ''}</span>`;
  const main = x.check ? `<button class="hit" role="checkbox" aria-checked="${!!x.check.on}" data-a="${x.a}" ${x.data}>${inner}${box}</button>` : x.href ? `<a class="hit" href="${x.href}">${inner}${mv ? '' : x.end || icon('next')}</a>` : x.a ? `<button class="hit" data-a="${x.a}" ${x.data || ''}>${inner}${mv || x.box ? '' : x.end || icon('next')}</button>` : `<div class="hit">${inner}</div>`;
  return `<div class="row li ${x.done ? 'on' : ''}">${main}${x.box ? `<button class="hitbox" role="checkbox" aria-checked="${!!x.box.on}" aria-label="${x.box.label}" data-a="${x.box.a}" ${x.box.data}>${box}</button>` : x.del || (mv ? ib('more', tr('Move {x}', { x: tr(x.t) }), 'move', mv) : '')}</div>`;
}
/** From and until when each meal of the day is usual, as an hour. */
const FROM = [4, 10, 12, 15, 18], UNTIL = [11, 12, 15, 18, 28];
const kcalOf = (x) => { const v = valueOf(x); return `${v.sure ? '' : `${tr('over')} `}${v.kcal} ${tr('kcal')}`; }, slotName = (i) => tr(MEAL_SLOTS[i].replace(' 2', ''));
function mealLine(i, date) {
  const d = L.dow(date), x = meal(d, i, date), on = state.meals[date]?.[i], data = `data-d="${d}" data-i="${i}" data-date="${date}"`;
  const miss = !on && !x.skip && checkMeal(d, i, date) && foods(x.ing, true).some((y) => y[2]);
  return { slot: i, x, pic: x.pic, t: x.short, s: x.skip ? tr('Skipped') : miss ? tr('Something is not at home') : `${slotName(i)} · ${kcalOf(x)}`, warn: miss, a: 'meal', data, done: on || x.skip, box: x.skip || isAhead(date) ? null : { on, label: tr('{x} eaten', { x: tr(MEAL_SLOTS[i]) }), a: 'eat', data } };
}
function numberLine(x, date) {
  const v = valOf(x, date), on = filled(x, date), at = `data-k="${x.k}" data-date="${date}"`, plus = `<span class="add">${icon('plus')}</span>`;
  if (x.check) return { num: x, ic: x.ic, t: x.t, s: '', a: 'creatine', data: `data-date="${date}"`, check: { on }, done: on };
  if (x.tap && !reached(x, date)) return { num: x, ic: x.ic, t: x.t, s: tr('{a} of {b}', { a: dec((v || 0) / 1000), b: x.show(x.goal(date)) }), under: `<span class="bar"><i style="width:${Math.min(100, (100 * (v || 0)) / x.goal(date))}%"></i></span>`, a: 'water', data: at, end: plus };
  return { num: x, ic: x.ic, t: x.t, s: on ? x.show(v) : '', a: 'track', data: at, end: on ? '' : plus, done: on };
}
const extraLine = (x, date) => ({ pic: picFor(x.name) || x.ing.map(picFor).find(Boolean) || '', t: x.name, s: [x.amt ? tr(x.amt) : '', kcalOf(x)].filter(Boolean).join(' · '), done: true, del: ib('x', tr('Remove {x}', { x: esc(tr(x.name)) }), 'extra-del', `data-date="${date}" data-id="${x.id}"`) });
/** Food that goes off soon and is not on today's menu anyway. */
function firstLine(now) {
  const l = S.useFirst(ctx()).filter((x) => x.spare > 0 || x.next?.date !== now).filter((x) => x.left <= 2).slice(0, 3); if (!l.length) return null;
  return { rank: 27, ic: 'clock', t: 'Use first', s: names(l.map((x) => S.food(x.k).name)), warn: true, ...(l.length > 1 ? { href: '#/shop/home' } : { a: 'food', data: `data-k="${esc(l[0].k)}"` }) };
}
/** Shopping, cooking, training and thawing as a line: how much is left, or how long it takes. */
const choreLines = (x) => (x.parts ? x.parts.map((p) => ({ ic: 'snow', pic: p.pic || undefined, t: p.t, s: tr(x.t), warn: !!x.late, a: 'thaw', data: p.data, check: { on: p.on }, done: p.on })) : [{ ...x, s: x.meta || x.s }]);

/* ---------- what comes now, as one big card ---------- */
const face = (k) => `<div class="cimg flat">${icon(k)}</div>`, minis = (l) => `<div class="cimg row5">${l.slice(0, 5).map((k) => pic(k)).join('')}</div>`;
function nowCard(x, date) {
  const mv = x.move && moveOf(...x.move), move = mv ? `<button class="btn ghost" data-a="move" ${mv}>${tr('Move')}</button>` : '', when = x.late || x.from, label = when ? tr('From {d}', { d: fmtDay(when, { weekday: 'long' }) }) : '';
  const go = (text, attrs, ic = '') => (/^href/.test(attrs) ? `<a class="btn go" ${attrs}>${ic ? icon(ic) : ''}${tr(text)}</a>` : `<button class="btn go" ${attrs}>${ic ? icon(ic) : ''}${tr(text)}</button>`);
  if (x.slot !== undefined) return bigCard({ img: `<button class="cimg ${isPhoto(x.pic) ? 'ph' : ''}" data-a="meal" ${x.data} aria-label="${esc(tr('Show {x}', { x: tr(x.t) }))}">${x.pic ? `<img src="pics/l/${x.pic}.webp" alt="">` : icon('bowl')}</button>`, label: slotName(x.slot), title: x.t, sub: [x.x.det ? esc(tr(x.x.det)) : '', kcalOf(x.x)].filter(Boolean).join(' · '), warn: x.warn ? x.s : '', btns: go('Ate it', `data-a="eat" ${x.data}`, 'check') + `<button class="btn ghost" data-a="swap" ${x.data}>${tr('Swap')}</button>` });
  if (x.ic === 'shop') return bigCard({ img: minis(x.pics), label, title: 'Shop', sub: x.meta, btns: go('Open the list', `href="${x.href}"`) + move });
  if (x.ic === 'cook' || x.ic === 'flame') return bigCard({ img: x.pics[0] ? `<a class="cimg ${isPhoto(x.pics[0]) ? 'ph' : ''}" href="${x.href}" aria-hidden="true" tabindex="-1"><img src="pics/l/${x.pics[0]}.webp" alt=""></a>` : face(x.ic), label, title: x.t, sub: [esc(x.s), x.meta].filter(Boolean).join(' · '), btns: go(x.n ? 'Continue' : 'Start', `href="${x.href}"`, 'play') + move });
  if (x.live) return bigCard({ img: x.fig ? `<a class="cimg fig" href="${x.href}" tabindex="-1">${x.fig}</a>` : face('gym'), title: x.t, sub: x.s, btns: go('Continue', `href="${x.href}"`, 'play') });
  if (x.ic === 'gym') return bigCard({ img: x.fig ? `<a class="cimg fig" href="#/gym" tabindex="-1">${x.fig}</a>` : face('gym'), label, title: x.t, sub: x.meta, btns: go('Start', `data-a="run-start" data-w="${x.w}"`, 'play') + move });
  if (x.parts) return bigCard({ img: '', title: x.t, sub: '', body: `<div class="cchk">${x.parts.map((p) => line({ ic: 'snow', pic: p.pic || undefined, t: p.t, a: 'thaw', data: p.data, check: { on: p.on } })).join('')}</div>`, btns: '' });
  if (x.a === 'sport-log') return bigCard({ img: face(x.ic), label, title: x.t, sub: '', btns: go('Log', `data-a="sport-log" ${x.data}`, 'check') + move });
  if (x.a === 'bed') return bigCard({ img: face('moon'), title: x.t, sub: x.meta, btns: go('Good night', `data-a="bed" ${x.data}`) });
  return bigCard({ img: face(x.ic), title: x.t, sub: '', btns: go('Open', `href="${x.href}"`) });
}
/** The morning: a few big circles to fill in. */
function dawnCard(date, list, paste) {
  return bigCard({ img: '', title: 'Good morning', sub: '', body: `<section class="track" aria-label="${tr('Daily numbers')}">${list.map((x) => {
    const on = filled(x, date), v = valOf(x, date);
    return `<button class="${on ? 'on' : 'due'}" ${x.check ? `role="checkbox" aria-checked="${on}" data-a="creatine"` : `data-a="track" data-k="${x.k}"`} data-date="${date}"><span class="tr">${icon(on ? 'check' : x.ic)}</span><b>${on && !x.check ? x.show(v) : tr(x.t)}</b></button>`; }).join('')}</section>`, btns: paste ? `<button class="btn ghost" data-a="paste">${icon('save')} ${tr('From iPhone')}</button>` : '' });
}

/* ---------- how far a day is: the ring at the top and the border in the week strip ---------- */
/** How far a day is: { n, m }. Planned sport, meals, numbers and what you finished that day; skipped meals do not count. */
function score(date, tasks) {
  const eat = L.planWeek(state.start, date) > 0 ? MEAL_SLOTS.map((_, i) => i).filter((i) => !meal(L.dow(date), i, date).skip) : [], num = counted(date), t = tasks.filter((x) => x.done || date >= today());
  return { n: t.filter((x) => x.done).length + eat.filter((i) => state.meals[date]?.[i]).length + num.filter((x) => reached(x, date)).length, m: t.length + eat.length + num.length };
}
const share = ({ n, m }) => (m ? Math.min(100, (100 * n) / m) : 0), dash = (p) => `${p.toFixed(1)} ${(100 - p).toFixed(1)}`;
/** The border of a day: a line that starts at the top in the middle and goes round as the day fills up. */
const edgeLine = ({ n, m }) => { const p = share({ n, m }), r = 'width="100%" height="100%" rx="12"'; return `<svg aria-hidden="true"><rect ${r}/>${p ? `<rect class="v" ${r} pathLength="100" stroke-dasharray="${dash(p)}" stroke-dashoffset="-4"/>` : ''}</svg>`; };
const dayStrip = (cells) => `<nav class="strip days">${cells.map((c) => `<a href="${c.href}" aria-label="${c.name}${c.s ? `, ${tr('{n} of {m} done', c.s)}` : ''}" class="${c.now ? 'now' : ''} ${c.s && c.s.n >= c.s.m ? 'full' : ''}" ${c.on ? 'aria-current="page"' : ''}>${c.s ? edgeLine(c.s) : ''}<span>${c.top}</span><b>${c.bottom}</b><span class="marks">${c.marks}</span></a>`).join('')}</nav>`;
/** The ring next to the title. */
const dayRing = (s, date) => { const p = share(s), full = s.m && s.n >= s.m; return `<span class="dring ${full ? 'full' : ''}" data-date="${date}" data-n="${s.n}" data-m="${s.m}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/>${p ? `<circle class="v" cx="24" cy="24" r="21" pathLength="100" stroke-dasharray="${dash(p)}"/>` : ''}</svg>${full ? icon('check') : `<b>${s.n}<small>/${s.m}</small></b>`}</span>`; };

let tap = null; const seen = {};
document.addEventListener('pointerdown', (e) => { tap = { x: e.clientX, y: e.clientY, t: Date.now() }; }, { capture: true, passive: true });
/** After a redraw: when the day has moved on, a spark flies from the finger to the ring and it grows on from where it was. */
export function afterToday(root) {
  const el = root.querySelector('.dring'); if (!el) return;
  const { date } = el.dataset, n = +el.dataset.n, m = +el.dataset.m, p = share({ n, m }), was = seen[date]; seen[date] = { n, p };
  if (!was || n <= was.n || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, fly = tap && Date.now() - tap.t < 1500 ? 480 : 0, to = (px, py, k) => `translate(${px}px, ${py}px) scale(${k})`;
  const dot = (frames, opt) => { const s = document.createElement('i'); s.className = 'spark'; document.body.append(s); const a = s.animate(frames, { fill: 'both', ...opt }); a.onfinish = a.oncancel = () => s.remove(); };
  if (fly) dot([{ transform: to(tap.x, tap.y, 0.4), opacity: 0.4 }, { transform: to((tap.x + x) / 2 + 20, (tap.y + y) / 2 - 40, 1.2), opacity: 1, offset: 0.45 }, { transform: to(x, y, 0.7), opacity: 1 }], { duration: fly, easing: 'ease-in' });
  el.querySelector('.v').animate([{ strokeDasharray: dash(Math.min(was.p, p)), strokeWidth: 4 }, { strokeWidth: 7, offset: 0.4 }, { strokeDasharray: dash(p), strokeWidth: 4 }], { duration: 700, delay: fly, easing: 'ease-out', fill: 'backwards' });
  el.animate([{ transform: 'none' }, { transform: 'scale(1.12)', offset: 0.4 }, { transform: 'none' }], { duration: 450, delay: fly, easing: 'ease-out' });
  if (n >= m) for (let i = 0; i < 12; i++) { const w = (i * Math.PI) / 6; dot([{ transform: to(x, y, 0), opacity: 0 }, { transform: to(x + Math.cos(w) * 36, y + Math.sin(w) * 36, 0.8), opacity: 1, offset: 0.4 }, { transform: to(x + Math.cos(w) * 70, y + Math.sin(w) * 70, 0), opacity: 0 }], { duration: 750, delay: fly + 500, easing: 'ease-out' }); } // the day is full
}
/** Finished things as small pictures: what you did today, at a glance. */
const donePics = (n, pics, open) => `<button class="row do donerow" data-a="today-done" aria-expanded="${open}" aria-label="${tr('Done')} ${n}"><span class="minis">${pics.join('')}</span>${icon(open ? 'up' : 'down')}</button>`;
const meter = (n, max, unit) => `<span><span><b>${Math.round(n).toLocaleString(locale())}</b> / ${max.toLocaleString(locale())} ${tr(unit)}</span><span class="bar"><i style="width:${Math.min(100, (100 * n) / max)}%"></i></span></span>`;

/* ---------- the page ---------- */
let weekOpen = false, all = false;
export const leaveToday = () => { weekOpen = showDone = all = false; };
actions['today-all'] = () => { all = !all; commit(); };
const SHOW = 4; // so many lines under the card, the others wait behind "more"
actions['week-open'] = () => { weekOpen = !weekOpen; commit(); };
/** Lower comes first. The first one becomes the big card. */
function rankOf(x, h) {
  if (x.rank !== undefined) return x.rank;
  if (x.live) return -1;
  if (x.slot !== undefined) return h >= UNTIL[x.slot] ? 50 + x.slot : (h >= FROM[x.slot] ? 3 : 20) + x.slot / 10;
  if (x.num) return { sleep: 8, weight: 9, creatine: 28, steps: 29, water: 60 }[x.num.k];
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
  const of = plan(L.addDays(mon, -2), 11, now), week = DAYS.map((_, i) => of(L.addDays(mon, i))), points = DAYS.map((_, i) => { const x = L.addDays(mon, i); return x > now ? null : score(x, week[i]); }), open = weekOpen || !live;
  const weekName = w === 0 ? tr('Starts {d}', { d: fmtShort(state.start) }) : w > 8 ? tr('8 weeks done') : tr('Week {n} of {m}', { n: w, m: 8 });
  let h = `<header class="top"><button class="dayhead" data-a="week-open" aria-expanded="${open}" ${live ? '' : 'disabled'}><span class="ttl"><h1>${live ? tr('Today') : upper(fmtDay(date, { weekday: 'long' }))}${live ? icon(open ? 'up' : 'down') : ''}</h1><p>${live ? fmtShort(date) : fmtDay(date, { day: 'numeric', month: 'long' })} · ${weekName}</p></span></button>${live ? '' : `<a class="pill back" href="#/today">${tr('Today')}</a>`}${points[d] ? dayRing(points[d], date) : ''}</header>`;
  if (open) h += `<div class="weeknav">${mon > L.mondayOf([now, L.addDays(state.start, -1)].sort()[0]) ? `<a class="ib" href="#/today/${L.addDays(date, -7)}" aria-label="${tr('Week before')}">${icon('back')}</a>` : '<span class="ib"></span>'}${dayStrip(DAYS.map((n, i) => { const x = L.addDays(mon, i); return { date: x, href: x === now ? '#/today' : `#/today/${x}`, name: `${tr(n)} ${fmtDay(x, { day: 'numeric', month: 'long' })}`, top: dayTop(n, i, 1), bottom: +x.slice(8), marks: x < now ? '' : marks(week[i]), s: points[i], on: x === date, now: x === now }; }))}${mon < L.mondayOf([now, L.addDays(state.start, 55)].sort()[1]) ? `<a class="ib" href="#/today/${L.addDays(date, 7)}" aria-label="${tr('Week after')}">${icon('next')}</a>` : '<span class="ib"></span>'}</div>`;

  const last = L.addDays(date, -1), tasks = [...week[d], ...(live ? thaw(last, last).filter((x) => !x.done) : []), ...(date >= now ? thaw(date) : [])], meals = w > 0 ? MEAL_SLOTS.map((_, i) => mealLine(i, date)) : [], extra = w > 0 && !ahead ? state.extra[date] || [] : [], hour = dayHour();
  const sum = (l) => l.reduce((a, v) => ({ kcal: a.kcal + v.kcal, protein: a.protein + v.protein }), { kcal: 0, protein: 0 }), g = goal(), e = ahead ? sum(meals.filter((x) => !x.x.skip).map((x) => valueOf(x.x))) : eatenOn(date), meters = w > 0 ? meter(e.kcal, g.kcal, 'kcal') + meter(e.protein, g.protein, 'g protein') : '';
  if (ahead) return h + `<section class="list day">${[...tasks.flatMap(choreLines), ...meals].map(line).join('')}</section>${meters ? `<section class="list dones"><h2>${tr('Planned')}</h2><div class="nut">${meters}</div></section>` : ''}`;

  const paste = live && pasteDue(now) ? { rank: 7, ic: 'save', t: 'From iPhone', s: tr('Sleep, steps, weight'), a: 'paste' } : null, left = missing(date), dawn = tracked(date).filter((x) => x.dawn && (left.includes(x) || filled(x, date)));
  const early = live && ((hour < 12 && left.some((x) => x.k === 'sleep')) || (hour < 11 && dawn.some((x) => left.includes(x))));
  const fresh = live && meals.find((x) => !x.done && hour >= FROM[x.slot] && hour < UNTIL[x.slot])?.x.from; // cooked fresh for the meal that is due: cooking comes before eating
  const todo = [...tasks.filter((x) => !x.done).map((x) => (x.ic === 'flame' && x.k === fresh ? { ...x, rank: 2.9 } : x)), ...meals.filter((x) => !x.done), ...left.filter((x) => !(early && dawn.includes(x))).map((x) => numberLine(x, date)), ...(live ? [bedRow(now), reviewRow(now), w > 0 && firstLine(now), !early && paste].filter(Boolean) : [])].map((x) => ({ ...x, r: rankOf(x, live ? hour : 0) })).sort((a, b) => a.r - b.r);
  const top = live && !early ? todo.find((x) => x.r < 50 && !x.num && x.a !== 'paste' && x.a !== 'food' && x.t !== 'Use first') : null;
  if (live) h += notice(now, w) + (early ? dawnCard(date, dawn, paste) : top ? nowCard(top, date) : todo.every((x) => x.num?.k === 'water' || x.a === 'bed') ? `<section class="card alldone"><span class="p i">${icon('check')}</span><h2>${tr('All done')}</h2></section>` : '');
  const rest = todo.filter((x) => x !== top).flatMap((x) => (x.slot === undefined && !x.num && x.a !== 'bed' && x.a !== 'paste' && x.t !== 'Use first' ? choreLines(x) : [x.a === 'bed' ? { ...x, s: x.meta, end: x.n ? icon('check') : '' } : x])), water = rest.filter((x) => x.num?.k === 'water'), rows = rest.filter((x) => !water.includes(x)), fold = live && rows.length > SHOW + 1, shown = fold && !all ? rows.slice(0, SHOW) : rows;
  if (rest.length) h += `<section class="list day">${shown.map(line).join('')}${fold ? `<button class="row more1" data-a="today-all" aria-expanded="${all}"><span>${all ? tr('Show less') : tr('{n} more', { n: rows.length - SHOW })}</span>${icon(all ? 'up' : 'down')}</button>` : ''}${water.map(line).join('')}</section>`;

  const done = [...tasks.filter((x) => x.done).flatMap(choreLines), ...meals.filter((x) => x.done), ...extra.map((x) => extraLine(x, date)), ...tracked(date).filter((x) => reached(x, date) && !(early && x.dawn)).map((x) => numberLine(x, date))];
  const pics = done.map((x) => (x.pic ? pic(x.pic) : `<span class="p dm">${icon(x.ic || 'bowl')}</span>`));
  if (meters || done.length) h += `<section class="list dones"><h2>${tr('Done')}</h2>${meters ? `<a class="nut" href="#/week" aria-label="${tr('This week')}">${meters}</a>` : ''}${done.length ? donePics(done.length, pics, showDone) + (showDone ? done.map(line).join('') : '') : ''}</section>`;
  return h;
}

/* ---------- the plus in the middle of the tabs: note anything, from every page ---------- */
actions.add = () => {
  const now = today(), on = L.planWeek(state.start, now) > 0, at2 = `data-date="${now}"`, trip = nextTrip(now);
  const b = (ic, t, a, data = '') => `<button type="button" class="tile" data-a="${a}" ${data}><span class="ring">${icon(ic)}</span><span>${tr(t)}</span></button>`;
  sheet(`<h2>${tr('Add')}</h2><section class="tiles three">${on ? b('menu', 'Eaten', 'own', at2) : ''}${b('drop', 'Water', 'water', `data-k="water" ${at2}`)}${b('scale', 'Weight', 'track', `data-k="weight" ${at2}`)}${b('bed', 'Sleep', 'track', `data-k="sleep" ${at2}`)}${b('steps', 'Steps', 'track', `data-k="steps" ${at2}`)}${b('swim', 'Sport', 'sport-log', `data-type="Swim" ${at2}`)}${b('tape', 'Waist', 'waist', at2)}${b('shop', 'To buy', 'item-add', `data-trip="${trip}"`)}${b('home', 'At home', 'food-add')}</section>`);
};
/** What to change in the meals to come when the day went differently: accept it, or leave the plan as it is. */
function fitCard(date) {
  const f = fitDay(date); if (!f) return '';
  const text = (x) => { const a = esc(tr(x.from.short)); return x.change.skip ? tr('{x}: leave out', { x: a }) : x.change.less !== undefined ? `${a} · ${esc(x.to.det)}` : `${a} → ${esc(tr(x.to.short))}`; };
  const t = f.over >= 120 ? tr('{n} kcal too much today', { n: f.over }) : f.over <= -200 ? tr('{n} kcal too little today', { n: -f.over }) : tr('{n} g protein missing today', { n: f.short });
  return `<div class="fit"><b>${t}</b>${f.list.map((x) => `<p>${text(x)}</p>`).join('')}<div class="btns"><button class="btn small" data-a="fit" data-date="${date}">${tr('Adjust')}</button><button class="btn small ghost" data-a="fit-no" data-date="${date}">${tr('Leave it')}</button></div></div>`;
}
actions.fit = ({ date }) => { const f = useFit(date); commit(); if (f) toast(f.after > 300 ? 'Adjusted. Tomorrow is a normal day.' : 'Adjusted'); };
actions['fit-no'] = ({ date }) => { leaveFit(date); commit(); };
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

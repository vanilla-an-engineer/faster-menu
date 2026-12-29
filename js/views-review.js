// The weekly review: how the week went at a glance, and one suggestion for the next one to accept or skip.
import { save, state } from './store.js';
import * as L from './logic.js';
import { DAYS, MEAL_SLOTS } from './data-food.js';
import { eatenOn, goal, meal, valueOf } from './meals.js';
import { GOAL } from './nutrition.js';
import { swapById } from './data-swaps.js';
import { GOAL_H, clock, hm, mins, nights, usual } from './sleep.js';
import { editable, getProgram, planOf } from './views-gym.js';
import { dayHour } from './views-sleep.js';
import { actions, commit, esc, fmtDay, head, icon, linkRow, ring, today, toast } from './ui.js';
import { dec, locale, tr } from './lang.js';

/** Monday of the week to look back on: this week from Sunday 18:00, the last one on Monday. */
export function reviewWeek(now = today()) {
  const d = L.dow(now), mon = d === 6 && dayHour() >= 18 ? L.mondayOf(now) : d === 0 ? L.addDays(now, -7) : null;
  return mon && state.start && L.planWeek(state.start, mon) > 0 && (feed(mon).fed.length > 2 || state.gym.log.some((x) => x.date >= mon) || L.weeklyAverages(state.weigh).some((x) => x.week === mon)) ? mon : null;
}
/** The line on the Today page, until the review was opened. */
export function reviewRow(now) { const mon = reviewWeek(now); return mon && !state.review.seen[mon] ? { ic: 'chart', t: 'Your week', href: `#/review/${mon}`, n: 0, m: 1 } : null; }

const avg = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);
/** Days of a week with food noted. Sunday only counts once dinner is ticked, so it does not pull the average down. */
function feed(mon) {
  const now = today(), days = [0, 1, 2, 3, 4, 5, 6].map((n) => L.addDays(mon, n)).filter((d) => d < now || (d === now && state.meals[d]?.[4])), fed = days.filter((d) => eatenOn(d).kcal > 0);
  return { days, fed, kcal: avg(fed.map((d) => eatenOn(d).kcal)), protein: avg(fed.map((d) => eatenOn(d).protein)) };
}
/** Gym days of a week without a workout, as weekdays. Extra workouts on other days make up for them. */
function missed(mon) {
  const p = planOf(), now = today(), days = [0, 1, 2, 3, 4, 5, 6].map((n) => L.addDays(mon, n)), did = days.filter((d) => state.gym.log.some((x) => x.date === d)), plan = days.filter((d) => L.isGymDay(p, d) && d < now);
  return did.length >= plan.length ? [] : plan.filter((d) => !did.includes(d)).map(L.dow);
}
const SHAKES = ['k1', 'k7', 'k6'];
/** Snacks of the week as { key, protein, kcal }. */
const snacks = () => DAYS.flatMap((_, d) => [1, 3].map((i) => ({ key: `${d}-${i}`, ...valueOf(meal(d, i)) })));
/** The one suggestion that helps most: { id, t, why, set: [[path, value]] }, or null. */
function advice(mon) {
  const now = today(), g = goal(), f = feed(mon), w = L.weeklyAverages(state.weigh), last = w.filter((x) => x.week <= mon).slice(-3), row = last.length === 3 && L.daysBetween(last[0].week, mon) === 14, loss = row ? (last[0].avg - last[2].avg) / 2 : null;
  const weekly = (l, ids) => l.map((x, n) => [['weekly', x.key], ids[n % ids.length]]), out = [];
  if (!state.eatMore && L.losingTooFast(state.weigh, now)) {
    const l = snacks().filter((x) => x.kcal < 200), nf = GOAL.more.toLocaleString(locale());
    out.push({ id: 'more', ic: 'up', t: tr('Eat {n} kcal', { n: nf }), why: tr('You lose over 0.7 kg a week, that costs muscle. Small snacks become shakes.'), set: [[['eatMore'], true], [['more'], l.map((x) => x.key)], ...weekly(l, SHAKES)] });
  }
  if (state.eatMore && loss !== null && loss < 0.2) out.push({ id: 'less', ic: 'down', t: tr('Back to {n} kcal', { n: GOAL.kcal.toLocaleString(locale()) }), why: tr('Your weight has not moved for two weeks.'), set: [[['eatMore'], false], [['more'], []], ...state.more.map((k) => [['weekly', k], null])] });
  if (f.fed.length > 3) {
    // a meal that is left out again and again: something quicker in its place
    const worst = [0, 1, 3].map((i) => ({ i, l: f.fed.filter((d) => !state.meals[d]?.[i] && !state.swap[d]?.[i]?.fit).map(L.dow) })).sort((a, b) => b.l.length - a.l.length)[0], alt = swapById(worst.i ? 'n1' : 'b2'), l = worst.l.filter((d) => meal(d, worst.i).short !== alt.short);
    if (l.length > 2) out.push({ id: `slot${worst.i}`, ic: 'clock', t: `${tr(MEAL_SLOTS[worst.i])}: ${tr(alt.short)}`, why: tr('Left out on {n} days. This is ready in two minutes.', { n: worst.l.length }), set: l.map((d) => [['weekly', `${d}-${worst.i}`], alt.id]) });
    const weak = snacks().filter((x) => x.protein < 22).sort((a, b) => a.protein - b.protein).slice(0, 3);
    if (f.protein < g.protein - 20 && weak.length) out.push({ id: 'protein', ic: 'body', t: tr('More protein'), why: tr('{a} g a day, the goal is {b} g. Your weakest snacks become shakes.', { a: Math.round(f.protein), b: g.protein }), set: weekly(weak, SHAKES) });
  }
  const p = getProgram(state.gym.program), before = L.planWeek(state.start, L.addDays(mon, -7)) > 0 && state.gym.log.some((x) => x.date < mon) ? missed(L.addDays(mon, -7)) : [], day = state.gym.deload ? undefined : missed(mon).find((d) => before.includes(d));
  if (day !== undefined) {
    const free = [1, 6, 2, 5].map((n) => (day + n) % 7).filter((d) => p.days[d] !== 'W'), near = (d) => [d + 1, d + 6].filter((x) => x % 7 !== day && p.days[x % 7] === 'W').length + (['', 'Walk', undefined].includes(state.sport[d]) ? 0 : 0.5), to = free.sort((a, b) => near(a) - near(b))[0];
    if (to !== undefined) out.push({ id: `gym${day}`, ic: 'gym', t: tr('New gym day: {d}', { d: tr(DAYS[to]) }), why: tr('{d} was missed two weeks in a row.', { d: tr(DAYS[day]) }), gym: [day, to] });
  }
  const u = usual(nights(state, L.addDays(mon, 6), 7));
  if (u.n > 3 && u.h < GOAL_H - 0.25 && u.up) { const by = clock(Math.floor((mins(u.up) - 450 + 1440) / 15) * 15); if (by !== state.bedBy) out.push({ id: 'bed', ic: 'moon', t: tr('In bed by {t}', { t: by }), why: tr('{h} h a night. With 7 h and more you lose more fat and recover better.', { h: hm(u.h) }), set: [[['bedBy'], by]] }); }
  if (!state.eatMore && loss !== null && loss < 0.1 && state.stepGoal < 14000) out.push({ id: 'steps', ic: 'steps', t: tr('{n} steps a day', { n: (state.stepGoal + 1000).toLocaleString(locale()) }), why: tr('Your weight has not moved for two weeks. More steps help without eating less.'), set: [[['stepGoal'], state.stepGoal + 1000]] });
  return out.find((x) => !(state.review.no[x.id] && L.daysBetween(state.review.no[x.id], mon) < 21)) || null; // skipped: not again for three weeks
}
/** Sets a value and returns how to take it back. */
function put([path, v]) { const o = path.slice(0, -1).reduce((a, k) => a[k], state), k = path.at(-1), old = o[k]; if (v === null) delete o[k]; else o[k] = v; return [path, old ?? null]; }

export function viewReview(arg) {
  const mon = /^\d{4}-\d\d-\d\d$/.test(arg || '') ? L.mondayOf(arg) : reviewWeek() || L.addDays(L.mondayOf(today()), -7), end = L.addDays(mon, 6), g = goal(), f = feed(mon);
  if (!state.review.seen[mon] && mon === reviewWeek()) { state.review.seen[mon] = 1; save(); }
  const w = L.weeklyAverages(state.weigh), i = w.findIndex((x) => x.week === mon), now = w[i], prev = i > 0 && w[i - 1].week === L.addDays(mon, -7) ? w[i - 1] : null, diff = now && prev ? now.avg - prev.avg : null;
  const days = [0, 1, 2, 3, 4, 5, 6].map((n) => L.addDays(mon, n)), p = planOf(), gym = state.gym.log.filter((x) => days.includes(x.date)).length, plan = state.gym.deload ? 0 : days.filter((d) => L.isGymDay(p, d)).length, sport = state.sportLog.filter((x) => days.includes(x.date)).length, u = usual(nights(state, end, 7));
  const line = (href, mark, t, sub, v) => linkRow({ href, left: mark, title: tr(t), sub, right: `<b class="big">${v ?? '–'}</b>` }), short = (d) => fmtDay(d, { day: 'numeric', month: 'short' });
  const did = state.review.did[mon], a = did ? null : mon >= L.addDays(L.mondayOf(today()), -7) && (mon === reviewWeek() || end < today()) ? advice(mon) : null;
  return head('Your week', { back: 'history', sub: tr('{a} to {b}', { a: short(mon), b: short(end) }) }) + `<section class="list big rev">
    ${line('#/progress', ring('scale', diff !== null && diff < 0 ? 1 : 0, 1), 'Weight', diff === null ? '' : tr('{a} kg on last week', { a: `${diff > 0 ? '+' : diff < 0 ? '−' : ''}${dec(Math.abs(diff).toFixed(1))}` }), now ? `${dec(now.avg.toFixed(1))} ${tr('kg')}` : null)}
    ${line(`#/week/${mon}`, ring('body', f.protein || 0, g.protein), 'Protein a day', tr('Goal {a}', { a: tr('{n} g', { n: g.protein }) }), f.protein === null ? null : tr('{n} g', { n: Math.round(f.protein) }))}
    ${line('#/gym/stats', ring('gym', gym, plan || 1), 'Training', sport ? `+ ${tr('Sport')}: ${sport}` : '', plan ? `${gym}/${plan}` : gym)}
    ${line('#/sleep', ring('bed', u.h || 0, GOAL_H), 'Sleep a night', tr('Goal {a}', { a: `7–9 ${tr('h')}` }), u.h === null ? null : `${hm(u.h)} ${tr('h')}`)}</section>
    ${did ? `<section class="tip did"><span class="p dm">${icon(did.undo ? 'check' : 'x')}</span><div><b>${esc(did.t)}</b><p>${tr(did.undo ? 'Set for the coming weeks.' : 'Skipped')}</p></div><button class="btn text" data-a="review-undo" data-mon="${mon}">${tr('Undo')}</button></section>`
      : a ? `<section class="tip"><span class="p dm">${icon(a.ic)}</span><div><b>${esc(a.t)}</b><p>${esc(a.why)}</p></div><div class="btns"><button class="btn" data-a="review-yes" data-mon="${mon}">${tr('Accept')}</button><button class="btn ghost" data-a="review-no" data-mon="${mon}" data-id="${a.id}">${tr('Not now')}</button></div></section>`
        : `<section class="tip"><span class="p dm">${icon('check')}</span><div><b>${tr('Nothing to change')}</b><p>${tr('Carry on like this.')}</p></div></section>`}`;
}
actions['review-yes'] = ({ mon }) => {
  const a = advice(mon); if (!a) return; let undo;
  if (a.gym) { const { id } = getProgram(state.gym.program), had = !!state.gym.edits[id], p = editable(id), l = [...p.days]; undo = { days: p.days, id, had }; l[a.gym[0]] = 'X'; l[a.gym[1]] = 'W'; p.days = l.join(''); } else undo = a.set.map(put);
  state.review.did = { [mon]: { id: a.id, t: a.t, undo } }; commit(); toast('Accepted');
};
actions['review-no'] = ({ mon, id }) => { const { t } = advice(mon) || {}; state.review.no[id] = mon; state.review.did = { [mon]: { id, t } }; commit(); };
actions['review-undo'] = ({ mon }) => {
  const { id, undo } = state.review.did[mon] || {}; if (!id) return;
  if (!undo) delete state.review.no[id]; else if (!undo.days) undo.forEach(put); else { editable(undo.id).days = undo.days; if (!undo.had) delete state.gym.edits[undo.id]; }
  delete state.review.did[mon]; commit();
};

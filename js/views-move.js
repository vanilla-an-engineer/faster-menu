// The sheet that moves shopping, cooking, a workout or sport to another day.
import { state } from './store.js';
import * as L from './logic.js';
import { cookReal, movesOf, setMove, sportsOn, tripReal } from './shift.js';
import { blocked, gaps } from './adjust.js';
import { meal, setSwap } from './meals.js';
import { cookCount, shopItems } from './views-food.js';
import { planOf } from './views-gym.js';
import { actions, closeSheet, commit, esc, fmtDay, icon, pic, sheet, today, toast } from './ui.js';
import { dayTop, tr, upper } from './lang.js';
import { DAYS, MEAL_SLOTS } from './data-food.js';

const weekday = (d) => upper(fmtDay(d, { weekday: 'long' })), between = (a, n, b) => Array.from({ length: n }, (_, i) => L.addDays(a, i)).filter((d) => d >= b);
/** How far a trip and its cooking are. */
const facts = (s, date) => { const c = cookCount(s, date); return { bought: shopItems(s, `${s}:${date}`).every((x) => x.cov || x.on), cooked: c.n >= c.total }; };
const nowOn = (kind, s, from) => (kind === 'shop' ? tripReal(s, from) : kind === 'cook' ? cookReal(s, from) : movesOf(kind)[from] || from);
/** Days to choose from: two days around the plan for food, a week for training. */
const daysFor = (kind, from) => (kind === 'shop' || kind === 'cook' ? between(L.addDays(from, -2), 5, today()) : between(L.addDays(from, -3) > today() ? L.addDays(from, -3) : today(), 7, today()));
export const canMove = (kind, s, from) => daysFor(kind, from).some((d) => d !== nowOn(kind, s, from));

/** What a day means: { no } when it does not work, else { warn, cook, gaps }. */
function check(kind, s, from, to) {
  const cur = nowOn(kind, s, from);
  if (kind === 'gym') {
    const p = planOf(), rest = { ...p, moved: { ...p.moved, [from]: '0000-01-01' } }, busy = (d) => L.isGymDay(rest, d) || state.gym.log.some((x) => x.date === d);
    if (busy(to)) return { no: 'There is a workout on that day already.' };
    return { warn: [busy(L.addDays(to, -1)) || busy(L.addDays(to, 1)) ? 'Two gym days in a row, so less rest.' : '', sportsOn(to).some((x) => x.type !== 'Walk') ? 'There is sport on the same day.' : ''].filter(Boolean) };
  }
  if (kind === 'sport') { const type = state.sport[L.dow(from)]; return sportsOn(to).some((x) => x.type === type && x.from !== from) ? { no: 'That is planned on this day already.' } : { warn: type !== 'Walk' && L.isGymDay(planOf(), to) ? ['There is a workout on the same day.'] : [] }; }
  const f = facts(s, from), no = blocked(kind, s, from, to, f); if (no) return { no };
  const own = state.moved[`cook:${s}:${from}`]?.with ? from : cookReal(s, from), cook = kind === 'cook' ? to : !f.cooked && own < to ? to : own, g = to === cur ? { list: [] } : gaps(s, from, kind === 'shop' ? to : f.bought ? today() : tripReal(s, from), cook);
  return { warn: g.rice ? ['Cook the rice fresh, it only keeps for a day.'] : [], cook: kind === 'shop' && cook !== own ? cook : '', gaps: g.list };
}
const idOf = (kind, s, from) => (kind === 'shop' || kind === 'cook' ? `${kind}:${s}:${from}` : `${kind}:${from}`);
/** Takes back the meals a move changed. Those before `to` stay: their food still comes too late. Returns what stays. */
const undoSwaps = (id, to = '') => (state.moved[id]?.swaps || []).filter(([date, i]) => { const keep = date < to || (date === to && i < 4); if (!keep && !state.meals[date]?.[i] && date >= today()) setSwap(date, i, null); return keep; });
/** Puts something back on its day in the plan, with the cooking and the meals that changed because of it. */
function back(kind, s, from, to) {
  const id = idOf(kind, s, from), linked = `cook:${s}:${from}`, stay = undoSwaps(id, to);
  if (kind === 'shop' && state.moved[linked]?.with) delete state.moved[linked];
  delete state.moved[id]; return stay;
}
const TITLE = { shop: 'Move shopping', cook: 'Move cooking', gym: 'Move the workout', sport: 'Move the sport' };
actions.move = (d) => {
  const { kind, s = '', from } = d, cur = nowOn(kind, s, from), days = daysFor(kind, from), to = d.to || days.find((x) => x > cur && !check(kind, s, from, x).no) || days.find((x) => x !== cur && !check(kind, s, from, x).no) || days.find((x) => x !== cur) || cur;
  const c = check(kind, s, from, to), at = `data-kind="${kind}" data-s="${s}" data-from="${from}"`, l = c.gaps || [], when = (x) => `${tr(x.date === today() ? 'Today' : DAYS[L.dow(x.date)])}, ${tr(MEAL_SLOTS[x.i])}`;
  sheet(`<h2>${tr(TITLE[kind])}</h2><div class="mdays">${days.map((x) => { const no = x !== cur && check(kind, s, from, x).no; return `<button type="button" data-a="move" ${at} data-to="${x}" aria-pressed="${x === to}" class="${no ? 'no' : ''} ${x === cur ? 'cur' : ''}" aria-label="${weekday(x)} ${+x.slice(8)}"><span>${dayTop(DAYS[L.dow(x)], L.dow(x), 1)}</span><b>${+x.slice(8)}</b></button>`; }).join('')}</div>
    ${to === cur ? `<p class="nu">${tr('It is on this day now.')}</p>` : c.no ? `<p class="alert">${icon('x')}<span>${tr(c.no)}</span></p>` : `${c.cook ? `<div class="row mv">${icon('cook')}<span class="t">${tr('Cooking moves too: {d}', { d: fmtDay(c.cook, { weekday: 'long' }) })}</span></div>` : ''}${c.warn.map((x) => `<p class="alert">${icon('clock')}<span>${tr(x)}</span></p>`).join('')}
    ${l.length ? `<h3>${tr('Until then')}</h3>${l.map((x, n) => { const y = x.swap; return `<label class="row mv">${pic((y || x.x).pic)}<span class="txt"><span class="t">${esc(tr((y || x.x).short))}</span><span class="s">${when(x)}${y ? `, ${tr('instead of {x}', { x: esc(tr(x.x.short)) })}` : `. ${tr(x.old ? 'Would be too old' : 'Food is missing')}`}</span></span>${y ? `<input type="checkbox" name="g${n}" checked>` : ''}</label>`; }).join('')}` : ''}
    <button class="btn">${tr('Move to {d}', { d: fmtDay(to, { weekday: 'long' }) })}</button>`}
    ${cur !== from ? `<button type="button" class="btn text" data-a="move-back" ${at}>${tr('Back to plan')}</button>` : `<p class="note">${tr('Only this time. Next week is as usual.')}</p>`}`, (f) => {
    if (to === cur || c.no) return false;
    const id = idOf(kind, s, from), swaps = back(kind, s, from, to);
    l.forEach((x, n) => { if (x.swap && f[`g${n}`]) { setSwap(x.date, x.i, { alt: x.swap.id }); swaps.push([x.date, x.i]); } });
    setMove(id, to, swaps); if (c.cook) { setMove(`cook:${s}:${from}`, c.cook); if (state.moved[`cook:${s}:${from}`]) state.moved[`cook:${s}:${from}`].with = 1; }
    toast(tr('Moved to {d}', { d: fmtDay(to, { weekday: 'long' }) }));
  });
};
actions['move-back'] = ({ kind, s, from }) => { back(kind, s, from); closeSheet(); commit(); toast('Back to plan'); };
/** What the ⋯ button of a task needs, or nothing when there is no other day left. */
export const moveOf = (kind, s, from) => (canMove(kind, s, from) ? `data-kind="${kind}" data-s="${s}" data-from="${from}"` : '');

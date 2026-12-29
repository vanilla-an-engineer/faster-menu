// Sleep: the form for one night, "Going to bed" in the evening, and the page with the last two weeks.
import { save, state } from './store.js';
import * as L from './logic.js';
import { GOAL_H, clock, guess, hm, hoursOf, mark, mins, nights, plausible, setNight, sinceNoon, usual } from './sleep.js';
import { $, actions, commit, fmtDay, fmtShort, head, icon, inputs, sheet, toast, today } from './ui.js';
import { tabs } from './views-more.js';
import { tr } from './lang.js';

// ?time=23:30 pretends it is another time, only when testing on this computer
const fake = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('time');
export const clockNow = () => { const d = new Date(); if (fake) { const [y, m, dd] = today().split('-').map(Number); return new Date(y, m - 1, dd, Math.floor(mins(fake) / 60), mins(fake) % 60); } return d; };

/** Notes that the app was opened or left: the last use at night and the first in the morning frame the night. */
export function noteUse() { mark(state, clockNow().getTime()); save(); }

const MOUTH = ['M8.500 16.200c1-1.500 2.200-2.200 3.500-2.200s2.500.7 3.500 2.200', 'M8.500 15h7', 'M8 13.800c1 1.700 2.400 2.500 4 2.500s3-.8 4-2.500'], FEEL = ['Tired', 'Okay', 'Rested'];
const face = (q) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.500"/><path d="M9.200 9.600v.8M14.800 9.600v.8${MOUTH[q - 1]}"/></svg>`;

/* ---------- one night ---------- */
/** The night on a line from 8 in the evening to noon. */
const span = (bed, up) => { const a = (sinceNoon(bed) - 480) / 9.6, w = (hoursOf(bed, up) * 60) / 9.6, l = Math.min(98, Math.max(0, a)); return `left:${l}%;width:${Math.max(2, Math.min(100 - l, w + Math.min(0, a)))}%`; };
const total = (bed, up) => { const h = hoursOf(bed, up); return plausible(h) ? hm(h) : '–'; };
export function sleepSheet(date) {
  const g = guess(state, date, today(), clockNow()), had = state.habits[date]?.sleep > 0;
  const line = (ic, k, label) => `<div class="slrow">${icon(ic)}<button type="button" class="ib" data-a="sleep-adj" data-k="${k}" data-n="-15" aria-label="${tr(label)}: ${tr('15 minutes earlier')}">${icon('minus')}</button><input type="time" name="${k}" data-l="sleep" value="${g[k]}" required aria-label="${tr(label)}"><button type="button" class="ib" data-a="sleep-adj" data-k="${k}" data-n="15" aria-label="${tr(label)}: ${tr('15 minutes later')}">${icon('plus')}</button></div>`;
  sheet(`<h2>${tr('Sleep')}${date === today() ? '' : ` <small>${fmtShort(date)}</small>`}</h2><p class="slsum"><b data-sl="h" class="${hoursOf(g.bed, g.up) >= GOAL_H ? 'ok' : ''}">${total(g.bed, g.up)}</b><span>${tr('h')}</span></p>
    <div class="night" aria-hidden="true"><i data-sl="bar" style="${span(g.bed, g.up)}"></i></div>${g.est ? `<p class="note est">${icon('eye')}${tr('Worked out from your phone. Check it.')}</p>` : ''}${line('moon', 'bed', 'Fell asleep')}${line('dawn', 'up', 'Woke up')}
    <div class="faces" role="radiogroup" aria-label="${tr('How rested?')}">${FEEL.map((f, i) => `<label><input type="radio" name="q" value="${i + 1}" ${g.q === i + 1 ? 'checked' : ''} aria-label="${tr(f)}"><span>${face(i + 1)}</span></label>`).join('')}</div>
    <button class="btn">${tr('Save')}</button>${had ? `<button type="button" class="btn text" data-a="sleep-del" data-date="${date}">${tr('Delete')}</button>` : ''}`, (f) => {
    const h = f.bed && f.up ? hoursOf(f.bed, f.up) : 0; if (!plausible(h)) { toast('Check the times'); return false; }
    setNight(state, date, { bed: f.bed, up: f.up, q: +f.q });
    if (date === today()) state.bedAt = null;
  });
}
function show() {
  const f = $('#sheet form'), bed = f.bed.value, up = f.up.value; if (!bed || !up) return;
  const h = $('[data-sl="h"]', f); h.textContent = total(bed, up); h.classList.toggle('ok', hoursOf(bed, up) >= GOAL_H && plausible(hoursOf(bed, up))); $('[data-sl="bar"]', f).style.cssText = span(bed, up);
}
inputs.sleep = show;
actions['sleep-adj'] = (d) => { const i = $(`#sheet [name="${d.k}"]`); i.value = clock(mins(i.value || '00:00') + +d.n); show(); };
actions['sleep-edit'] = (d) => sleepSheet(d.date);
actions['sleep-del'] = (d) => { delete state.sleep[d.date]; delete state.habits[d.date]?.sleep; actions['close-sheet'](); commit(); };

/* ---------- going to bed ---------- */
/** A line on the Today page from 8 in the evening until 4: one tap notes the time, the morning form then knows it. */
export function bedRow(now) {
  const t = clockNow(), h = t.getHours(); if (h >= 4 && h < 20) return null;
  if (state.habits[h < 4 ? now : L.addDays(now, 1)]?.sleep) return null;
  const on = state.bedAt && t - state.bedAt >= 0 && t - state.bedAt < 8 * 36e5, d = new Date(state.bedAt);
  return { ic: 'moon', t: on ? 'Good night' : 'Going to bed', a: 'bed', data: `aria-pressed="${!!on}"`, n: on ? 1 : 0, m: 1, meta: on ? clock(d.getHours() * 60 + d.getMinutes()) : '' };
}
actions.bed = (d, el) => { state.bedAt = el.getAttribute('aria-pressed') === 'true' ? null : clockNow().getTime(); commit(); };

/* ---------- the last two weeks ---------- */
const label = (x) => `${fmtShort(x.date)}: ${x.bed ? `${x.bed} – ${x.up}, ` : ''}${hm(x.h)} ${tr('h')}`;
function chart(list) {
  const l = list.filter((x) => x.bed); if (l.length < 2) return '';
  const a = (x) => sinceNoon(x.bed), z = (x) => a(x) + hoursOf(x.bed, x.up) * 60, lo = Math.floor((Math.min(...l.map(a)) - 20) / 60) * 60, hi = Math.ceil((Math.max(...l.map(z)) + 20) / 60) * 60;
  const W = 340, H = 210, left = 40, r = 4, t = 8, b = 24, y = (m) => t + ((H - t - b) * (m - lo)) / (hi - lo), w = (W - left - r) / list.length, step = hi - lo > 720 ? 180 : 120, grid = [];
  for (let m = Math.ceil(lo / step) * step; m <= hi; m += step) grid.push(m);
  return `<svg class="chart sleep" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr('When you slept on the last 14 nights. The list below has the times.')}">
    ${grid.map((m) => `<line class="grid" x1="${left}" x2="${W - r}" y1="${y(m)}" y2="${y(m)}"/><text x="${left - 6}" y="${y(m) + 4}" text-anchor="end">${clock(m + 720)}</text>`).join('')}
    ${list.map((x, i) => { const cx = left + w * (i + 0.5); return `${x.bed ? `<rect class="bar1 ${x.h >= GOAL_H ? '' : 'low'}" x="${cx - 6}" width="12" y="${y(a(x))}" height="${y(z(x)) - y(a(x))}" rx="4"/>` : ''}${i % 2 ? `<text x="${cx}" y="${H - 6}" text-anchor="middle">${+x.date.slice(8)}</text>` : ''}${x.h ? `<rect class="hitr" x="${cx - w / 2}" width="${w}" y="0" height="${H}" data-a="pt" data-text="${label(x)}" tabindex="0" role="button" aria-label="${label(x)}"/>` : ''}`; }).join('')}</svg>
    <p class="needs" id="pt"><span class="legend"><span><i class="dot"></i>${tr('7 h or more')}</span><span><i class="dot low"></i>${tr('Less')}</span></span></p>`;
}
export function viewSleep() {
  const now = today(), list = nights(state, now, 14), u = usual(list), noted = list.filter((x) => x.h).reverse(), cell = (ic, v, unit, note = '') => `<div class="stat">${icon(ic)}<b>${v ?? '–'}</b><span>${tr(unit)}</span>${note ? `<small>${note}</small>` : ''}</div>`;
  return head('Sleep', { back: '#/today' }) + tabs('#/sleep') + (state.habits[now]?.sleep ? '' : `<button class="btn wide" data-a="sleep-edit" data-date="${now}">${icon('plus')} ${tr('Last night')}</button>`) + (noted.length ? `
    <section class="stats three">${cell('bed', u.h === null ? null : `${hm(u.h)} ${tr('h')}`, 'a night', tr('Goal {a}', { a: `7–9 ${tr('h')}` }))}${cell('moon', u.bed, 'usually asleep')}${cell('dawn', u.up, 'usually up')}</section>${chart(list)}
    <section class="list">${noted.map((x) => `<div class="row"><button class="hit" data-a="sleep-edit" data-date="${x.date}"><span class="t">${fmtDay(x.date, { weekday: 'short', day: 'numeric', month: 'short' })}</span>${x.bed ? `<span class="s">${x.bed} – ${x.up}</span>` : ''}<b class="slh ${x.h >= GOAL_H ? 'ok' : ''}">${x.auto ? '~' : ''}${hm(x.h)}</b><span class="slq">${x.q ? face(x.q) : ''}</span></button></div>`).join('')}</section>` : `<p class="note">${tr('Nothing here yet.')}</p>`) + `<section class="list"><a class="row link" href="#/sync">${icon('loop')}<span class="t">${tr('Fill in from iPhone')}</span>${icon('next')}</a></section>`;
}

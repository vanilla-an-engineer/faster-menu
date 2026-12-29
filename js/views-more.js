import { state, exportAll, importAll } from './store.js';
import * as L from './logic.js';
import { adopt, blankHome, fmt, food } from './stock.js';
import { eatenOn, goal, tidyFuture } from './meals.js';
import { picFor } from './pics.js';
import { hm } from './sleep.js';
import { planOf } from './views-gym.js';
import { dec, locale, tr } from './lang.js';
import { versionRow } from './update.js';
import { wheelTenths } from './wheel.js';
import { nights, usual } from './sleep.js';
import { actions, changes, commit, confirmSheet, esc, fmtDay, langMenu, fmtShort, head, icon, kg, linkRow, logo, numberSheet, pic, ring, today, toast } from './ui.js';
const day = (d) => fmtDay(d, { day: 'numeric', month: 'short' });

/* ---------- me: how it is going, one line each ---------- */
export function viewMe() {
  const t = today(), mon = L.mondayOf(t), days = [0, 1, 2, 3, 4, 5, 6].map((n) => L.addDays(mon, n)), w = L.weeklyAverages(state.weigh), now = w.at(-1), before = now && w.at(-2)?.week === L.addDays(now.week, -7) ? w.at(-2) : null, diff = before ? now.avg - before.avg : null;
  const p = planOf(), gym = state.gym.log.filter((x) => days.includes(x.date)).length, plan = state.gym.deload ? 0 : days.filter((d) => L.isGymDay(p, d)).length, meals = days.reduce((s, d) => s + eatenOn(d).meals, 0), u = usual(nights(state, t, 7)), last = L.addDays(mon, -7);
  const row = (ic, href, title, v, sub = '') => linkRow({ href, left: `<span class="p i">${icon(ic)}</span>`, title: tr(title), sub, right: `<b class="val">${v}</b>${icon('next')}` });
  return head('Me', { right: langMenu() }) + `<section class="list big me">
    ${row('scale', '#/progress', 'Weight', now ? `${dec(now.avg.toFixed(1))} ${tr('kg')}` : '', diff === null ? '' : tr('{a} kg on last week', { a: `${diff > 0 ? '+' : diff < 0 ? '−' : ''}${dec(Math.abs(diff).toFixed(1))}` }))}
    ${row('bed', '#/sleep', 'Sleep', u.h === null ? '' : `${hm(u.h)} ${tr('h')}`)}
    ${row('gym', '#/gym/stats', 'Training', plan ? `${gym}/${plan}` : gym || '')}
    ${row('chart', '#/week', 'This week', `${meals}/35`, tr('meals'))}
    ${state.start && L.planWeek(state.start, last) > 0 ? row('list', '#/review', 'Weekly review', '') : ''}</section>
    <section class="list me"><div class="row"><button class="hit" data-a="backup"><span class="p i">${icon('save')}</span><span class="txt"><span class="t">${tr('Save backup')}</span><span class="s">${state.lastBackup ? tr('Last: {d}', { d: day(state.lastBackup) }) : tr('Never saved')}</span></span></button></div>
    ${row('gear', '#/settings', 'Settings', '')}</section>`;
}
/* ---------- the week in numbers ---------- */
export function viewWeek(arg) {
  const t = today(), mon = L.mondayOf(/^\d{4}-\d\d-\d\d$/.test(arg || '') ? arg : t), days = [0, 1, 2, 3, 4, 5, 6].map((n) => L.addDays(mon, n)), past = days.filter((d) => d <= t), g = goal();
  const avg = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null), eaten = days.map(eatenOn), fed = eaten.filter((e, i) => e.kcal > 0 && days[i] <= t), habit = (k) => avg(days.map((d) => state.habits[d]?.[k]).filter((v) => v > 0));
  const w = L.weeklyAverages(state.weigh), i = w.findIndex((x) => x.week === mon), now = w[i], before = i > 0 && w[i - 1].week === L.addDays(mon, -7) ? w[i - 1] : null, diff = now && before ? now.avg - before.avg : null;
  const p = planOf(), gym = state.gym.log.filter((x) => days.includes(x.date)).length, plan = state.gym.deload ? 0 : days.filter((d) => L.isGymDay(p, d)).length, sport = state.sportLog.filter((x) => days.includes(x.date)).reduce((s, x) => s + (+x.min || 0), 0);
  const bin = {}; for (const e of Object.values(state.home.log)) if (e.waste && days.includes(e.at)) for (const [k, n] of Object.entries(e.waste)) bin[k] = (bin[k] || 0) + n;
  const kcal = avg(fed.map((e) => e.kcal)), prot = avg(fed.map((e) => e.protein)), nf = (v) => Math.round(v).toLocaleString(locale()), meals = eaten.reduce((s, e) => s + e.meals, 0), inPlan = !state.start || L.addDays(mon, 6) >= state.start;
  const cell = (mark, v, unit, note = '') => `<div class="stat">${mark}<b>${v ?? '–'}</b><span>${tr(unit)}</span>${note ? `<small>${note}</small>` : ''}</div>`, nav = (n, ic, label) => `<a class="ib" href="#/week/${L.addDays(mon, n)}" aria-label="${tr(label)}">${icon(ic)}</a>`;
  return head('Week', { back: '#/me' }) + `<div class="wk">${nav(-7, 'back', 'Week before')}<b>${tr('{a} to {b}', { a: day(mon), b: day(days[6]) })}</b>${days[6] < t ? nav(7, 'next', 'Week after') : '<span class="ib"></span>'}</div>` + (past.length && inPlan ? `<section class="stats">
    ${cell(ring('menu', meals, 35), `${meals}/35`, 'meals')}${cell(ring('gym', gym, plan || 1), plan ? `${gym}/${plan}` : gym, 'workouts')}
    ${cell(ring('flame', kcal || 0, g.kcal), kcal === null ? null : nf(kcal), 'kcal a day', tr('Goal {a}', { a: nf(g.kcal) }))}${cell(ring('body', prot || 0, g.protein), prot === null ? null : tr('{n} g', { n: Math.round(prot) }), 'protein a day', tr('Goal {a}', { a: tr('{n} g', { n: g.protein }) }))}
    ${cell(icon('scale'), now ? `${dec(now.avg.toFixed(1))} ${tr('kg')}` : null, 'average weight', diff === null ? '' : tr('{a} kg on last week', { a: `${diff > 0 ? '+' : diff < 0 ? '−' : ''}${dec(Math.abs(diff).toFixed(1))}` }))}${cell(icon('steps'), habit('steps') === null ? null : nf(habit('steps')), 'steps a day')}
    ${cell(icon('bed'), habit('sleep') === null ? null : `${hm(habit('sleep'))} ${tr('h')}`, 'sleep a night')}${cell(icon('swim'), `${sport} ${tr('min')}`, 'swim and other sport')}</section>
    <section class="list"><h2>${tr('Thrown away')}</h2>${Object.entries(bin).map(([k, n]) => `<div class="row">${pic(food(k).pic || picFor(food(k).name))}<span class="t">${esc(tr(food(k).name))}</span><span class="q">${fmt(k, n)}</span></div>`).join('') || `<p class="note under">${tr('Nothing.')}</p>`}</section>
    ${days[6] < t && mon >= L.addDays(L.mondayOf(t), -7) ? `<a class="btn ghost wide" href="#/review/${mon}">${icon('chart')} ${tr('Your week')}</a>` : ''}
    <p class="note">${tr('Averages use only days you logged. Calories are estimates.')}</p>` : `<p class="note">${tr('Nothing here yet.')}</p>`);
}

/* ---------- weight and waist ---------- */
function chart() {
  const days = Object.keys(state.weigh).sort(); if (days.length < 2) return '';
  const avg = L.weeklyAverages(state.weigh), W = 340, H = 190, l = 34, r = 10, t = 12, b = 24;
  const v = Object.values(state.weigh), lo = Math.floor(Math.min(...v) - 0.4), hi = Math.ceil(Math.max(...v) + 0.4), d0 = days[0], span = Math.max(6, L.daysBetween(d0, days.at(-1)));
  const x = (d) => l + ((W - l - r) * L.daysBetween(d0, d)) / span, y = (k) => t + ((H - t - b) * (hi - k)) / (hi - lo);
  const step = Math.max(1, Math.ceil((hi - lo) / 4)), grid = []; for (let k = lo; k <= hi; k += step) grid.push(k);
  // each weekly average sits in the middle of the days it was measured on
  const mid = (w) => { const ds = days.filter((d) => L.mondayOf(d) === w); return ds.reduce((s, d) => s + x(d), 0) / ds.length; };
  const pts = avg.map((a) => [mid(a.week), y(a.avg), a]);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr('Weight in kg from {a} to {b}. The table below has the numbers.', { a: fmtShort(d0), b: fmtShort(days.at(-1)) })}">
    ${grid.map((k) => `<line class="grid" x1="${l}" x2="${W - r}" y1="${y(k)}" y2="${y(k)}"/><text x="${l - 6}" y="${y(k) + 4}" text-anchor="end">${k}</text>`).join('')}
    <text x="${l}" y="${H - 6}">${fmtShort(d0)}</text><text x="${W - r}" y="${H - 6}" text-anchor="end">${fmtShort(days.at(-1))}</text>
    ${days.map((d) => `<circle class="raw" cx="${x(d)}" cy="${y(state.weigh[d])}" r="2.5"/>`).join('')}
    <polyline class="avg" points="${pts.map((p) => `${p[0]},${p[1]}`).join(' ')}"/>${pts.map((p) => `<circle class="pt" cx="${p[0]}" cy="${p[1]}" r="4.5"/><rect class="hitr" x="${p[0] - 16}" y="${t}" width="32" height="${H - t - b}" data-a="pt" data-text="${day(p[2].week)}: ${dec(p[2].avg.toFixed(1))} ${tr('kg')}" tabindex="0" role="button" aria-label="${tr('Week of {d}', { d: fmtShort(p[2].week) })}"/>`).join('')}</svg>
    <p class="needs" id="pt">${tr('Weekly average. Tap a point.')}</p>`;
}
actions.pt = (d) => { document.getElementById('pt').textContent = d.text; };
export function viewProgress() {
  const t = today(), avg = L.weeklyAverages(state.weigh), fast = L.losingTooFast(state.weigh, t), waist = Object.entries(state.waist).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  const cell = (ic, a, v, unit, label) => `<button class="cell" data-a="${a}" data-k="weight" data-date="${t}" aria-label="${tr(label)}${v ? `: ${dec(v)}` : ''}">${icon(ic)}<b>${v ? dec(v) : '–'}</b><span>${tr(unit)}</span></button>`;
  return head('Weight', { back: '#/me' }) + `<section class="cells two">${cell('scale', 'track', state.weigh[t], 'kg today', 'Weight today in kg')}${cell('tape', 'waist', state.waist[t], 'cm waist', 'Waist today in cm')}</section>${chart()}
    ${avg.length ? `<section class="list"><h2>${tr('Weeks')}</h2><table>${avg.map((a, i) => { const p = avg[i - 1], c = p ? a.avg - p.avg : null; return `<tr><td>${day(a.week)}</td><td><b>${dec(a.avg.toFixed(1))} ${tr('kg')}</b></td><td>${c === null ? '' : `${c > 0 ? '+' : c < 0 ? '−' : ''}${dec(Math.abs(c).toFixed(1))}`}</td></tr>`; }).reverse().join('')}</table></section>` : ''}
    ${waist.length ? `<section class="list"><h2>${tr('Waist')}</h2><table>${waist.map(([d, v]) => `<tr><td>${day(d)}</td><td><b>${kg(v)} ${tr('cm')}</b></td></tr>`).join('')}</table></section>` : ''}
    <section class="list"><div class="row"><button class="hit" role="switch" aria-checked="${state.eatMore}" data-a="eatmore"><span class="t">${tr('Eat 2,200 kcal')}</span><span class="sw"></span></button></div></section>
    <p class="note">${fast ? `<b>${tr('You are losing too fast.')}</b> ` : ''}${tr('Turn on if you lose over 0.7 kg a week for 2 weeks, or feel weak or dizzy. If dizziness stays, see a doctor.')}</p>`;
}
actions.eatmore = () => { state.eatMore = !state.eatMore; commit(); };
actions.waist = (d) => {
  const v = state.waist[d.date], last = Object.keys(state.waist).sort().map((k) => state.waist[k]).at(-1);
  numberSheet({ title: tr('Waist'), wheel: wheelTenths({ lo: 50, hi: 170, value: v ?? last ?? 90, label: tr('Waist'), unit: tr('cm') }), had: v !== undefined, set: (n) => { if (n === null) delete state.waist[d.date]; else state.waist[d.date] = n; } });
};

/* ---------- settings ---------- */
export function viewSettings() {
  const row = (ic, t, s = '') => `${icon(ic)}<span class="txt"><span class="t">${tr(t)}</span>${s ? `<span class="s">${tr(s)}</span>` : ''}</span>`;
  return head('Settings', { back: 'history', right: langMenu() }) + `<section class="list"><h2>${tr('Backup')}</h2>
      <div class="row"><button class="hit" data-a="backup">${row('save', 'Save backup', state.lastBackup ? tr('Last: {d}', { d: day(state.lastBackup) }) : 'Never saved')}</button></div>
      <div class="row"><label class="hit filebtn">${row('load', 'Load backup')}<input type="file" accept=".json,application/json" data-c="restore" aria-label="${tr('Load a backup')}"></label></div>
      <p class="note under">${tr('Your data is only on this phone.')}</p></section>
    <section class="list"><h2>${tr('Advanced')}</h2><div class="row"><label class="hit">${row('edit', 'Own food and exercises', 'Type in things the app does not know')}<input type="checkbox" role="switch" class="switch" data-c="own" ${state.own ? 'checked' : ''}></label></div></section>
    <section class="list"><h2>${tr('App')}</h2>${versionRow()}<a class="row link" href="#/sync">${row('loop', 'Fill in from iPhone', 'Sleep, steps, weight')}</a></section>
    <section class="list"><h2>${tr('Plan')}</h2><div class="row"><label class="hit" for="startdate">${row('today', 'First Monday')}</label></div><div class="inline"><input id="startdate" type="date" value="${state.start || L.nextMonday(L.addDays(today(), 1))}"><button class="btn small" data-a="set-start">${tr('Save')}</button></div>
      <div class="row"><button class="hit" data-a="reset-food">${row('loop', 'Restore original menu', 'Removes your edits to meals, lists, cooking')}</button></div>
      <div class="row"><button class="hit" data-a="empty-home">${row('home', 'Empty home stock', 'Sets every food at home to zero')}</button></div></section>
    <footer>${logo}<p>${tr('Food photos:')} <a href="https://www.themealdb.com" target="_blank" rel="noopener">TheMealDB</a>, <a href="https://www.thecocktaildb.com" target="_blank" rel="noopener">TheCocktailDB</a>, <a href="https://commons.wikimedia.org" target="_blank" rel="noopener">Wikimedia Commons</a><br>${tr('Gym programs:')} <a href="https://weighttraining.guide/training-programs/" target="_blank" rel="noopener">weighttraining.guide</a><br>${tr('Muscle shapes adapted from BodyParts3D, © The Database Center for Life Science, licensed under')} <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC Attribution 4.0 International</a>. ${tr('Body:')} <a href="https://static.makehumancommunity.org/" target="_blank" rel="noopener">MakeHuman</a><br>${tr('Not medical advice')}</p></footer>`;
}
changes.own = (el) => { state.own = el.checked; commit(); };
actions['reset-food'] = () => confirmSheet('Restore original?', 'Your edits and swaps of meals, lists and cooking are removed.', 'Restore', () => { state.mealEdits = {}; state.weekly = {}; state.swap = {}; state.cook.edits = {}; Object.assign(state.shop, { edits: {}, removed: {}, custom: [] }); });
actions['empty-home'] = () => confirmSheet('Empty home stock?', 'Every amount goes to zero, and this week’s lists start unticked.', 'Empty', () => { state.home = blankHome(); });
actions.backup = async () => {
  const name = `faster-menu-${today()}.json`, file = new File([await exportAll()], name, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [file] }) && /iPhone|iPad|Android/.test(navigator.userAgent)) await navigator.share({ files: [file] });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    state.lastBackup = today(); commit(); toast('Saved');
  } catch (e) { if (e.name !== 'AbortError') toast('Not saved'); }
};
changes.restore = async (el) => {
  const f = el.files[0]; if (!f) return; const text = await f.text(); el.value = '';
  confirmSheet('Load backup?', tr('Replaces everything with {x}.', { x: esc(f.name) }), 'Replace', async () => { try { await importAll(text); adopt(state); tidyFuture(); toast('Loaded'); } catch { toast('Not a backup file'); } });
};

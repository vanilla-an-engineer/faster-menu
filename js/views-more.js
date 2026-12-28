import { state, exportAll, importAll } from './store.js';
import * as L from './logic.js';
import { blankHome, fmt, food } from './stock.js';
import { eatenOn, goal } from './meals.js';
import { picFor } from './pics.js';
import { getProgram } from './views-gym.js';
import { actions, changes, commit, confirmSheet, esc, fmtDay, fmtShort, head, icon, kg, logo, num, pic, ring, seg, today, toast } from './ui.js';
const day = (d) => fmtDay(d, { day: 'numeric', month: 'short' });

const tabs = (cur) => seg([['#/week', 'Week', 'This week'], ['#/progress', 'Weight', 'Weight and waist']], cur);
/* ---------- the week in numbers ---------- */
export function viewWeek(arg) {
  const t = today(), mon = L.mondayOf(/^\d{4}-\d\d-\d\d$/.test(arg || '') ? arg : t), days = [0, 1, 2, 3, 4, 5, 6].map((n) => L.addDays(mon, n)), past = days.filter((d) => d <= t), g = goal();
  const avg = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null), eaten = days.map(eatenOn), fed = eaten.filter((e, i) => e.kcal > 0 && days[i] <= t), habit = (k) => avg(days.map((d) => state.habits[d]?.[k]).filter((v) => v > 0));
  const w = L.weeklyAverages(state.weigh), i = w.findIndex((x) => x.week === mon), now = w[i], before = i > 0 && w[i - 1].week === L.addDays(mon, -7) ? w[i - 1] : null, diff = now && before ? now.avg - before.avg : null;
  const p = getProgram(state.gym.program), gym = state.gym.log.filter((x) => days.includes(x.date)).length, plan = state.gym.deload ? 0 : days.filter((d) => L.isGymDay(p, d)).length, sport = state.sportLog.filter((x) => days.includes(x.date)).reduce((s, x) => s + (+x.min || 0), 0);
  const bin = {}; for (const e of Object.values(state.home.log)) if (e.waste && days.includes(e.at)) for (const [k, n] of Object.entries(e.waste)) bin[k] = (bin[k] || 0) + n;
  const kcal = avg(fed.map((e) => e.kcal)), prot = avg(fed.map((e) => e.protein)), nf = (v) => Math.round(v).toLocaleString('en-GB'), meals = eaten.reduce((s, e) => s + e.meals, 0), inPlan = !state.start || L.addDays(mon, 6) >= state.start;
  const cell = (mark, v, unit, note = '') => `<div class="stat">${mark}<b>${v ?? '–'}</b><span>${unit}</span>${note ? `<small>${note}</small>` : ''}</div>`, nav = (n, ic, label) => `<a class="ib" href="#/week/${L.addDays(mon, n)}" aria-label="${label}">${icon(ic)}</a>`;
  return head('Week', { back: '#/today', }) + tabs('#/week') + `<div class="wk">${nav(-7, 'back', 'Week before')}<b>${day(mon)} to ${day(days[6])}</b>${days[6] < t ? nav(7, 'next', 'Week after') : '<span class="ib"></span>'}</div>` + (past.length && inPlan ? `<section class="stats">
    ${cell(ring('menu', meals, 35), `${meals}/35`, 'meals')}${cell(ring('gym', gym, plan || 1), plan ? `${gym}/${plan}` : gym, 'workouts')}
    ${cell(ring('flame', kcal || 0, g.kcal), kcal === null ? null : nf(kcal), 'kcal a day', `Goal ${nf(g.kcal)}`)}${cell(ring('body', prot || 0, g.protein), prot === null ? null : `${nf(prot)} g`, 'protein a day', `Goal ${g.protein} g`)}
    ${cell(icon('scale'), now ? `${now.avg.toFixed(1)} kg` : null, 'average weight', diff === null ? '' : `${diff > 0 ? '+' : diff < 0 ? '−' : ''}${Math.abs(diff).toFixed(1)} kg on last week`)}${cell(icon('steps'), habit('steps') === null ? null : nf(habit('steps')), 'steps a day')}
    ${cell(icon('bed'), habit('sleep') === null ? null : `${habit('sleep').toFixed(1)} h`, 'sleep a night')}${cell(icon('swim'), `${sport} min`, 'swim and other sport')}</section>
    <section class="list"><h2>Thrown away</h2>${Object.entries(bin).map(([k, n]) => `<div class="row">${pic(food(k).pic || picFor(food(k).name))}<span class="t">${esc(food(k).name)}</span><span class="q">${fmt(k, n)}</span></div>`).join('') || '<p class="note under">Nothing.</p>'}</section>
    <p class="note">Averages use only days you logged. Calories are estimates.</p>` : '<p class="note">Nothing here yet.</p>');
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
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Weight in kg from ${fmtShort(d0)} to ${fmtShort(days.at(-1))}. The table below has the numbers.">
    ${grid.map((k) => `<line class="grid" x1="${l}" x2="${W - r}" y1="${y(k)}" y2="${y(k)}"/><text x="${l - 6}" y="${y(k) + 4}" text-anchor="end">${k}</text>`).join('')}
    <text x="${l}" y="${H - 6}">${fmtShort(d0)}</text><text x="${W - r}" y="${H - 6}" text-anchor="end">${fmtShort(days.at(-1))}</text>
    ${days.map((d) => `<circle class="raw" cx="${x(d)}" cy="${y(state.weigh[d])}" r="2.5"/>`).join('')}
    <polyline class="avg" points="${pts.map((p) => `${p[0]},${p[1]}`).join(' ')}"/>${pts.map((p) => `<circle class="pt" cx="${p[0]}" cy="${p[1]}" r="4.5"/><rect class="hitr" x="${p[0] - 16}" y="${t}" width="32" height="${H - t - b}" data-a="pt" data-text="${day(p[2].week)}: ${p[2].avg.toFixed(1)} kg" tabindex="0" role="button" aria-label="Week of ${fmtShort(p[2].week)}"/>`).join('')}</svg>
    <p class="needs" id="pt">Weekly average. Tap a point.</p>`;
}
actions.pt = (d) => { document.getElementById('pt').textContent = d.text; };
export function viewProgress() {
  const t = today(), avg = L.weeklyAverages(state.weigh), fast = L.losingTooFast(state.weigh, t), waist = Object.entries(state.waist).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  const cell = (ic, c, v, unit, label) => `<label class="cell">${icon(ic)}<input data-c="${c}" data-date="${t}" inputmode="decimal" placeholder="–" value="${v ?? ''}" aria-label="${label}"><span>${unit}</span></label>`;
  return head('Weight', { back: '#/today' }) + tabs('#/progress') + `<section class="cells two">${cell('scale', 'weigh', state.weigh[t], 'kg today', 'Weight today in kg')}${cell('tape', 'waist', state.waist[t], 'cm waist', 'Waist today in cm')}</section>${chart()}
    ${avg.length ? `<section class="list"><h2>Weeks</h2><table>${avg.map((a, i) => { const p = avg[i - 1], c = p ? a.avg - p.avg : null; return `<tr><td>${day(a.week)}</td><td><b>${a.avg.toFixed(1)} kg</b></td><td>${c === null ? '' : `${c > 0 ? '+' : c < 0 ? '−' : ''}${Math.abs(c).toFixed(1)}`}</td></tr>`; }).reverse().join('')}</table></section>` : ''}
    ${waist.length ? `<section class="list"><h2>Waist</h2><table>${waist.map(([d, v]) => `<tr><td>${day(d)}</td><td><b>${kg(v)} cm</b></td></tr>`).join('')}</table></section>` : ''}
    <section class="list"><div class="row"><button class="hit" role="switch" aria-checked="${state.eatMore}" data-a="eatmore"><span class="t">Eat 2,200 kcal</span><span class="sw"></span></button></div></section>
    <p class="note">${fast ? '<b>You are losing too fast.</b> ' : ''}Turn on if you lose over 0.7 kg a week for 2 weeks, or feel weak or dizzy. If dizziness stays, see a doctor.</p>`;
}
actions.eatmore = () => { state.eatMore = !state.eatMore; commit(); };
changes.waist = (el) => { const v = num(el.value); if (v === null) delete state.waist[el.dataset.date]; else if (v < 40 || v > 250) toast('That number looks wrong'); else state.waist[el.dataset.date] = v; commit(); };

/* ---------- settings ---------- */
export function viewSettings() {
  const row = (ic, t, s = '') => `${icon(ic)}<span class="txt"><span class="t">${t}</span>${s ? `<span class="s">${s}</span>` : ''}</span>`;
  return head('Settings', { back: 'history' }) + `<section class="list"><h2>Backup</h2>
      <div class="row"><button class="hit" data-a="backup">${row('save', 'Save backup', state.lastBackup ? `Last: ${day(state.lastBackup)}` : 'Never saved')}</button></div>
      <div class="row"><label class="hit filebtn">${row('load', 'Load backup')}<input type="file" accept=".json,application/json" data-c="restore" aria-label="Load a backup"></label></div>
      <p class="note under">Your data is only on this phone.</p></section>
    <section class="list"><h2>Plan</h2><div class="row"><label class="hit" for="startdate">${row('today', 'First Monday')}</label></div><div class="inline"><input id="startdate" type="date" value="${state.start || L.nextMonday(L.addDays(today(), 1))}"><button class="btn small" data-a="set-start">Save</button></div>
      <div class="row"><button class="hit" data-a="reset-food">${row('loop', 'Restore original menu', 'Removes your edits to meals, lists, cooking')}</button></div>
      <div class="row"><button class="hit" data-a="empty-home">${row('home', 'Empty home stock', 'Sets every food at home to zero')}</button></div></section>
    <footer>${logo}<p>Food photos: <a href="https://www.themealdb.com" target="_blank" rel="noopener">TheMealDB</a>, <a href="https://www.thecocktaildb.com" target="_blank" rel="noopener">TheCocktailDB</a><br>Gym programs: <a href="https://weighttraining.guide/training-programs/" target="_blank" rel="noopener">weighttraining.guide</a><br>Muscle shapes adapted from BodyParts3D, © The Database Center for Life Science, licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC Attribution 4.0 International</a>. Body: <a href="https://static.makehumancommunity.org/" target="_blank" rel="noopener">MakeHuman</a><br>Not medical advice</p></footer>`;
}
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
  confirmSheet('Load backup?', `Replaces everything with ${esc(f.name)}.`, 'Replace', async () => { try { await importAll(text); toast('Loaded'); } catch { toast('Not a backup file'); } });
};

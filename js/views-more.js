import { state, exportAll, importAll } from './store.js';
import * as L from './logic.js';
import { blankHome } from './stock.js';
import { actions, changes, commit, confirmSheet, esc, fmtDay, fmtShort, head, icon, kg, logo, num, today, toast } from './ui.js';
const day = (d) => fmtDay(d, { day: 'numeric', month: 'short' });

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
  return head('Weight', { back: '#/today' }) + `<section class="cells two">${cell('scale', 'weigh', state.weigh[t], 'kg today', 'Weight today in kg')}${cell('tape', 'waist', state.waist[t], 'cm waist', 'Waist today in cm')}</section>${chart()}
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
    <footer>${logo}<p>Food photos: <a href="https://www.themealdb.com" target="_blank" rel="noopener">TheMealDB</a>, <a href="https://www.thecocktaildb.com" target="_blank" rel="noopener">TheCocktailDB</a><br>Gym programs: <a href="https://weighttraining.guide/training-programs/" target="_blank" rel="noopener">weighttraining.guide</a><br>Not medical advice</p></footer>`;
}
actions['reset-food'] = () => confirmSheet('Restore original?', 'Your edits to meals, lists and cooking are removed.', 'Restore', () => { state.mealEdits = {}; state.cook.edits = {}; Object.assign(state.shop, { edits: {}, removed: {}, custom: [] }); });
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

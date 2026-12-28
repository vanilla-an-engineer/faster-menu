import { state, exportAll, importAll } from './store.js';
import * as L from './logic.js';
import { actions, changes, commit, confirmSheet, esc, fmtShort, head, kg, num, sheet, today, toast } from './ui.js';

/* ---------- weight and waist ---------- */
function chart() {
  const days = Object.keys(state.weigh).sort(); if (days.length < 2) return '<p class="empty">The chart appears after two weigh-ins.</p>';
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
    <polyline class="avg" points="${pts.map((p) => `${p[0]},${p[1]}`).join(' ')}"/>${pts.map((p) => `<circle class="pt" cx="${p[0]}" cy="${p[1]}" r="4.5"/><rect class="hitr" x="${p[0] - 16}" y="${t}" width="32" height="${H - t - b}" data-a="pt" data-text="Week of ${fmtShort(p[2].week)}: ${kg(Math.round(p[2].avg * 10) / 10)} kg average" tabindex="0" role="button" aria-label="Week of ${fmtShort(p[2].week)}"/>`).join('')}</svg>
    <p class="needs" id="pt">Line: weekly average. Small dots: each weigh-in. Tap a week to see the number.</p>`;
}
actions.pt = (d) => { document.getElementById('pt').textContent = d.text; };
export function viewProgress() {
  const t = today(), avg = L.weeklyAverages(state.weigh), fast = L.losingTooFast(state.weigh, t), waist = Object.entries(state.waist).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  return head('Weight and waist', { back: '#/today' }) + `<section class="card list"><h2>Today</h2>
    <label class="row inp"><span class="txt"><span class="t">Weight, kg</span><span class="s">3 mornings a week</span></span><input data-c="weigh" data-date="${t}" inputmode="decimal" placeholder="kg" value="${state.weigh[t] ?? ''}"></label>
    <label class="row inp"><span class="txt"><span class="t">Waist, cm</span><span class="s">Once a week</span></span><input data-c="waist" data-date="${t}" inputmode="decimal" placeholder="cm" value="${state.waist[t] ?? ''}"></label></section>
    <section class="card"><h2>Weight</h2>${chart()}</section>
    ${avg.length ? `<section class="card"><h2>By week</h2><table><thead><tr><th>Week of</th><th>Weigh-ins</th><th>Average</th><th>Change</th></tr></thead><tbody>${avg.map((a, i) => { const p = avg[i - 1], c = p ? a.avg - p.avg : null; return `<tr><td>${fmtShort(a.week)}</td><td>${a.n}</td><td>${a.avg.toFixed(1)}</td><td>${c === null ? '' : `${c > 0 ? '+' : c < 0 ? '−' : ''}${Math.abs(c).toFixed(1)}`}</td></tr>`; }).reverse().join('')}</tbody></table></section>` : ''}
    ${waist.length ? `<section class="card"><h2>Waist</h2><table><tbody>${waist.map(([d, v]) => `<tr><td>${fmtShort(d)}</td><td>${kg(v)} cm</td></tr>`).join('')}</tbody></table></section>` : ''}
    <section class="card list"><h2>Eat more</h2><p class="needs">${fast ? 'You lost more than 0.7 kg a week for two weeks. Your plan says to move to 2,200 kcal.' : 'Your plan says to move to 2,200 kcal if you lose more than 0.7 kg a week for two weeks, or if you feel weak or dizzy. If the dizziness does not go away, see a doctor.'}</p>
    <div class="row"><span class="txt"><span class="t">Eat 2,200 kcal</span></span><button class="pill ${state.eatMore ? 'warn' : ''}" aria-pressed="${state.eatMore}" data-a="eatmore">${state.eatMore ? 'On' : 'Off'}</button></div></section>`;
}
actions.eatmore = () => { state.eatMore = !state.eatMore; commit(); };
changes.waist = (el) => { const v = num(el.value); if (v === null) delete state.waist[el.dataset.date]; else if (v < 40 || v > 250) toast('That number looks wrong'); else state.waist[el.dataset.date] = v; commit(); };

/* ---------- settings ---------- */
export function viewSettings() {
  return head('Settings', { back: '#/today' }) + `<section class="card"><h2>Start date</h2><label class="fld"><span>First Monday</span><input id="startdate" type="date" value="${state.start || L.nextMonday(L.addDays(today(), 1))}"></label><button class="btn small" data-a="set-start">Save</button></section>
    <section class="card"><h2>Backup</h2><p>Everything is stored only on this phone. If you delete the app or lose the phone, it is gone. Save a backup file to iCloud Drive now and then.</p><p class="note">${state.lastBackup ? `Last backup: ${fmtShort(state.lastBackup)}` : 'No backup yet.'}</p>
    <div class="btns"><button class="btn" data-a="backup">Save a backup</button><label class="btn ghost filebtn">Load a backup<input type="file" accept=".json,application/json" data-c="restore"></label></div></section>
    <section class="card"><h2>Go back to the original plan</h2><p>Removes your edits to the shopping lists, meals and cooking steps. Ticks, weight and gym stay.</p><button class="btn ghost" data-a="reset-food">Reset menu and lists</button></section>
    <section class="card"><h2>About</h2><p>Gym programs follow <a href="https://weighttraining.guide/training-programs/" target="_blank" rel="noopener">weighttraining.guide</a>. The drawings and notes were made for this app. This is a plan tracker, not medical advice.</p></section>`;
}
actions['reset-food'] = () => confirmSheet('Reset menu and lists?', 'Your edits and the items you added to the shopping lists are removed.', 'Reset', () => { state.mealEdits = {}; state.cook.edits = {}; Object.assign(state.shop, { edits: {}, removed: {}, custom: [] }); });
actions.backup = async () => {
  const name = `faster-menu-${today()}.json`, file = new File([await exportAll()], name, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [file] }) && /iPhone|iPad|Android/.test(navigator.userAgent)) await navigator.share({ files: [file] });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    state.lastBackup = today(); commit(); toast('Backup made');
  } catch (e) { if (e.name !== 'AbortError') toast('The backup could not be saved'); }
};
changes.restore = async (el) => {
  const f = el.files[0]; if (!f) return; const text = await f.text(); el.value = '';
  confirmSheet('Load this backup?', `Everything in the app now is replaced by ${esc(f.name)}.`, 'Replace', async () => { try { await importAll(text); toast('Backup loaded'); } catch { toast('This is not a Faster Menu backup file'); } });
};

// "From iPhone": takes what the iPhone shortcut copied and fills in sleep, steps and weight. A web app cannot read Health itself.
import { state } from './store.js';
import * as L from './logic.js';
import { SETUP, TEMPLATE, mergeSync, parseSync } from './sync.js';
import { fillNights } from './sleep.js';
import { clockNow, sleepSheet } from './views-sleep.js';
import { actions, area, commit, esc, fmtDay, head, icon, ring, sheet, toast, today } from './ui.js';
import { tr } from './lang.js';

/** Fills in what the text holds. False when it is not from the shortcut, 'look' when the night is open for you to check. */
function take(text) {
  const now = clockNow(), r = parseSync(text, now.getTime()), day = today(); if (!r) return false;
  mergeSync(state, r, now.getTime()); fillNights(state, day, now); commit();
  toast(r.bad.includes('steps') ? 'Steps could not be read' : r.bad.includes('weight') ? 'Weight could not be read' : 'Filled in');
  if (r.signs.length && !state.habits[day]?.sleep) { sleepSheet(day); return 'look'; }
  return true;
}
const byHand = () => sheet(`<h2>${tr('From iPhone')}</h2>${area('Paste here', 'text', '', 'Run the shortcut first, then paste.')}<button class="btn">${tr('Read')}</button>`, (f) => { const ok = take(f.text); if (!ok) toast('Not from the shortcut'); return ok === true; });
actions.paste = async () => {
  let text = ''; try { text = await navigator.clipboard.readText(); } catch { return byHand(); } // not allowed: a field to paste into
  if (!take(text)) { byHand(); toast('Not from the shortcut'); }
};
/** On the Today page once the shortcut has been used, while something it knows is still open. */
export function pasteRow(now) {
  if (!state.sync || clockNow() - state.sync.t < 18e5) return '';
  const h = state.habits, late = clockNow().getHours() >= 18; if (h[now]?.sleep && h[L.addDays(now, -1)]?.steps && !(late && !h[now]?.steps)) return '';
  return `<button class="btn ghost wide" data-a="paste">${icon('save')} ${tr('From iPhone')}</button>`;
}
export function viewSync() {
  const s = state.sync, cell = (ic, n, unit) => `<div class="stat">${ring(ic, n ? 1 : 0, 1)}<b>${s ? n : '–'}</b><span>${tr(unit)}</span></div>`;
  const step = ([a, b, box]) => `<li><span>${esc(tr(a))}<small>${esc(tr(b))}</small>${box ? `<code>${TEMPLATE.map(([w, v]) => (w ? w : `<i>${v}</i>`)).join('\n')}</code>` : ''}</span></li>`;
  return head('Fill in from iPhone', { back: 'history', sub: s ? tr('Last: {d}', { d: fmtDay(L.iso(new Date(s.t)), { day: 'numeric', month: 'short' }) }) : '' }) +
    `<section class="stats three">${cell('moon', s?.night, 'signals')}${cell('steps', s?.steps, 'days with steps')}${cell('scale', s?.weight, 'weigh-ins')}</section><button class="btn wide" data-a="paste">${icon('save')} ${tr('From iPhone')}</button>` +
    SETUP.map(([t, ic, l]) => `<section class="list setup"><h2>${icon(ic)}${tr(t)}</h2><ol class="steps">${l.map(step).join('')}</ol></section>`).join('');
}

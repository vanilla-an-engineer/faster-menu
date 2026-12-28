import { state, save, saveFailed } from './store.js';
import { iso, parse } from './logic.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (q, el = document) => el.querySelector(q);
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ?date=2027-01-04 pretends it is another day, only when testing on this computer
const fake = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('date');
export const today = () => fake || iso(new Date());

export const fmtDay = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => parse(s).toLocaleDateString('en-GB', o);
export const fmtShort = (s) => fmtDay(s, { weekday: 'short', day: 'numeric', month: 'short' });
export const num = (v) => { const x = parseFloat(String(v).replace(',', '.')); return Number.isFinite(x) ? x : null; };
export const kg = (v) => (Math.round(v * 100) / 100).toString();

/* ---------- icons ---------- */
const I = {
  today: '<rect x="4" y="5.5" width="16" height="15" rx="3"/><path d="M4 10.5h16M8.5 3v4M15.5 3v4"/><path d="m9 15.2 2 2 4-4"/>',
  shop: '<path d="M4 9h16l-1.6 9.2a2.2 2.2 0 0 1-2.2 1.8H7.8a2.2 2.2 0 0 1-2.2-1.8z"/><path d="m8 9 3-5.5M16 9l-3-5.5M9.7 13v3.5M14.3 13v3.5"/>',
  menu: '<path d="M7 3v7a2.5 2.5 0 0 0 5 0V3M9.500 3v18M17.500 21v-7.500M17.500 13.500c-2 0-2.500-2-2.500-5s1-5.500 2.500-5.500z"/>',
  cook: '<path d="M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM2.500 11.500H5M19 11.500h2.500M9 3.500c-1 1.200 1 2 0 3.500M14 3.500c-1 1.200 1 2 0 3.500"/>',
  gym: '<path d="M7 7v10M17 7v10M4 9.500v5M20 9.500v5M7 12h10"/>',
  gear: '<path d="M4 7.5h9M17 7.5h3M4 16.5h3M11 16.5h9"/><circle cx="15" cy="7.5" r="2.2"/><circle cx="9" cy="16.5" r="2.2"/>',
  back: '<path d="m14.500 5-7 7 7 7"/>', next: '<path d="m9.500 5 7 7-7 7"/>', edit: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  up: '<path d="m6 14 6-6 6 6"/>', down: '<path d="m6 10 6 6 6-6"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', clock: '<circle cx="12" cy="13" r="7.500"/><path d="M12 9v4l2.500 2M9.500 2.500h5"/>',
  out: '<path d="M9 5H5v14h14v-4M13 5h6v6M19 5l-8.500 8.500"/>', chart: '<path d="M4 19h16M6 15l4-4 3 2.500L19 7"/>', swim: '<path d="M3 17c2 0 2 1.500 4.500 1.500S10 17 12 17s2.500 1.500 4.500 1.500S19 17 21 17M4 13l5-3 3.500 3.200M9 10l3.500-3.500H16"/><circle cx="17.500" cy="11.500" r="1.800"/>',
};
export const icon = (k) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
export const tick = '<svg class="tk" viewBox="0 0 24 24" aria-hidden="true"><path d="m6.500 12.500 3.700 3.700 7.300-8"/></svg>';

/** One tappable line with a tick box. */
export const checkRow = ({ on, a, data = '', title, sub = '', right = '', cls = '' }) => `
  <div class="row check ${on ? 'on' : ''} ${cls}">
    <button class="hit" role="checkbox" aria-checked="${!!on}" data-a="${a}" ${data}><span class="box">${tick}</span>
      <span class="txt"><span class="t">${title}</span>${sub ? `<span class="s">${sub}</span>` : ''}</span></button>${right}</div>`;
export const linkRow = ({ href, title, sub = '', left = '', right = '' }) => `
  <a class="row link" href="${href}">${left}<span class="txt"><span class="t">${title}</span>${sub ? `<span class="s">${sub}</span>` : ''}</span>${right}${icon('next')}</a>`;
export const bar = (n, total) => `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${n}"><i style="width:${total ? (100 * n) / total : 0}%"></i></div>`;
export const head = (title, { sub = '', back = '', right = '' } = {}) => `
  <header class="top">${back === 'history' ? `<button class="ib" data-a="back" aria-label="Back">${icon('back')}</button>` : back ? `<a class="ib" href="${back}" aria-label="Back">${icon('back')}</a>` : ''}
  <div class="ttl">${sub ? `<p class="over">${sub}</p>` : ''}<h1>${title}</h1></div>${right}</header>`;
export const seg = (items, cur) => `<nav class="seg">${items.map(([href, label]) => `<a href="${href}" ${href === cur ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</nav>`;

/* ---------- actions, sheets, messages ---------- */
export const actions = {};   // data-a   -> click
export const changes = {};   // data-c   -> value changed
let redraw = () => {};
export const onRedraw = (f) => { redraw = f; };
export const commit = () => { save(); if (saveFailed) toast('Could not save. The phone storage may be full.'); redraw(); };

const dlg = $('#sheet');
let submit = null;
export function sheet(html, onSubmit) {
  submit = onSubmit || null;
  dlg.innerHTML = `<form method="dialog" class="sheet-in"><button type="button" class="ib close" data-a="close-sheet" aria-label="Close">${icon('x')}</button>${html}</form>`;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
export const closeSheet = () => { if (dlg.open) dlg.close(); dlg.innerHTML = ''; submit = null; };
actions['close-sheet'] = closeSheet;
actions.back = () => { if (history.length > 1) history.back(); else location.hash = '#/gym/exercises'; };
dlg.addEventListener('click', (e) => { if (e.target === dlg) closeSheet(); });
dlg.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = submit; if (!f) return closeSheet();
  const ok = await f(Object.fromEntries(new FormData(e.target)), e.target);
  if (ok !== false) { closeSheet(); commit(); }
});
export const confirmSheet = (title, text, yes, fn) => sheet(`<h2>${title}</h2><p>${text}</p><div class="btns"><button class="btn danger">${yes}</button><button type="button" class="btn ghost" data-a="close-sheet">Cancel</button></div>`, fn);
export const field = (label, name, value = '', attrs = '') => `<label class="fld"><span>${label}</span><input name="${name}" value="${esc(value)}" ${attrs}></label>`;
export const area = (label, name, value = '', hint = '') => `<label class="fld"><span>${label}</span><textarea name="${name}" rows="${Math.min(9, Math.max(3, String(value).split('\n').length + 1))}">${esc(value)}</textarea>${hint ? `<small>${hint}</small>` : ''}</label>`;
export const select = (label, name, opts, cur) => `<label class="fld"><span>${label}</span><select name="${name}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
export const lines = (s) => String(s).split('\n').map((x) => x.trim()).filter(Boolean);

let tt;
export function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 2800);
}

/* ---------- timers ---------- */
let audio;
const wakeAudio = () => { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { /* no sound */ } };
function beep() {
  if (!audio) return;
  for (let i = 0; i < 4; i++) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.35;
    o.frequency.value = 880; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.3);
  }
}
export function startTimer(label, sec, id = uid()) {
  wakeAudio();
  state.timers = state.timers.filter((t) => t.id !== id);
  state.timers.push({ id, label, end: Date.now() + sec * 1000 });
  save(); drawTimers();
}
const clock = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}` : Math.floor(s / 60)) + `:${String(s % 60).padStart(2, '0')}`;
export function drawTimers() {
  const el = $('#timers'), now = Date.now();
  let rang = false;
  // a rest timer clears itself, a cooking timer waits until you dismiss it
  const keep = state.timers.filter((t) => !(t.id === 'rest' && now > t.end + 4000));
  if (keep.length !== state.timers.length) { state.timers = keep; save(); }
  for (const t of state.timers) if (!t.rang && now >= t.end) { t.rang = true; rang = true; }
  if (rang) { beep(); navigator.vibrate?.([200, 100, 200]); save(); }
  el.innerHTML = state.timers.map((t) => {
    const left = Math.max(0, Math.ceil((t.end - now) / 1000));
    return `<div class="tm ${left ? '' : 'done'}" ${left ? '' : 'role="alert"'}><span class="tl">${esc(t.label)}</span><b>${left ? clock(left) : 'Done'}</b>
      ${left ? '' : `<button data-a="timer-more" data-id="${t.id}">+5 min</button>`}<button class="ib" data-a="timer-stop" data-id="${t.id}" aria-label="Stop timer">${icon('x')}</button></div>`;
  }).join('');
  document.body.classList.toggle('has-timers', state.timers.length > 0);
}
actions['timer-start'] = (d) => startTimer(d.label, +d.min * 60);
actions['timer-stop'] = (d) => { state.timers = state.timers.filter((t) => t.id !== d.id); save(); drawTimers(); };
actions['timer-more'] = (d) => { const t = state.timers.find((x) => x.id === d.id); if (t) { t.end = Date.now() + 300000; delete t.rang; save(); drawTimers(); } };
setInterval(() => { if (state.timers.length) drawTimers(); }, 500);

/* ---------- keep the screen on while cooking or training ---------- */
let lock = null, want = false;
export async function keepAwake(on) {
  want = on;
  try {
    if (on && !lock && document.visibilityState === 'visible') { lock = await navigator.wakeLock?.request('screen'); lock?.addEventListener('release', () => { lock = null; }); }
    if (!on && lock) { await lock.release(); lock = null; }
  } catch { lock = null; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { drawTimers(); if (want) keepAwake(true); } });

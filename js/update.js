// New versions: the phone loads them in the background and switches by itself when you open the app.
// If you are already busy in the app, a strip with an Update button shows instead, and nothing reloads under your thumb.
import { $, actions, drawTimers, icon, onNote, refresh, toast } from './ui.js';
import { state } from './store.js';
import { tr } from './lang.js';

export const VERSION = 32; // the same number as V in sw.js
const sw = navigator.serviceWorker, MIN = 60000;
const before = sessionStorage.getItem('updating'); sessionStorage.removeItem('updating');
const failed = before === String(VERSION); // the last switch did not work: do not try again by itself, or the app would reload for ever
let reg = null, had = !!sw?.controller, ready = false, busy = false, later = false, status = '', opened = Date.now(), left = 0, touched = false, checked = 0;

/** Just opened, nothing touched yet, and nothing going on that a reload would disturb. */
const calm = () => !failed && !touched && Date.now() - opened < 10000 && !state.gym.active && !state.timers.length && !$('#sheet').open;
const draw = () => { drawTimers(); if (location.hash === '#/settings') refresh(); };
const reload = () => { sessionStorage.setItem('updating', VERSION); location.reload(); };
function apply() {
  if (busy) return; busy = true; draw();
  if (reg?.waiting) { reg.waiting.postMessage('now'); setTimeout(reload, 5000); } else reload();
}
function offer() { ready = true; later = false; if (calm()) apply(); else draw(); }
function watch(w) {
  if (!w) return;
  const see = () => {
    if (w.state === 'installed' && had) offer();
    else if (w.state === 'installing' && had) { status = 'Downloading…'; draw(); }
    else if (w.state === 'redundant' && !ready) { status = 'Download failed'; draw(); }
  };
  see(); w.addEventListener('statechange', see);
}
async function start() {
  if (reg) return; reg = await sw.register('sw.js', { updateViaCache: 'none' });
  reg.addEventListener('updatefound', () => watch(reg.installing)); watch(reg.waiting); watch(reg.installing);
}
async function check() {
  checked = Date.now();
  try { await start(); await reg.update(); if (!reg.installing && !ready) status = 'Up to date'; } catch { status = 'No connection'; }
}
onNote(() => (busy ? `<div class="tm" role="status"><span class="tl">${tr('Updating…')}</span></div>`
  : ready && !later ? `<div class="tm" role="status"><span class="tl">${tr('New version ready')}</span><button class="go" data-a="app-update">${tr('Update')}</button><button class="ib" data-a="app-later" aria-label="${tr('Later')}">${icon('x')}</button></div>` : ''));
actions['app-update'] = apply;
actions['app-later'] = () => { later = true; draw(); };
actions['app-check'] = async () => { if (ready) return apply(); status = 'Checking…'; draw(); await check(); draw(); };
/** The line in Settings. */
export const versionRow = () => (sw ? `<div class="row"><button class="hit" data-a="app-check">${icon('loop')}<span class="txt"><span class="t">${tr('Version {n}', { n: VERSION })}</span><span class="s">${tr(busy ? 'Updating…' : ready ? 'New version ready' : status || 'Check for updates')}</span></span>${ready && !busy ? `<span class="q">${tr('Update')}</span>` : ''}</button></div>` : '');

export async function startUpdates() {
  if (before && !failed) toast('Updated');
  if (!sw) return;
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { touched = true; }, { capture: true, passive: true });
  sw.addEventListener('controllerchange', () => { if (!had) had = true; else if (busy) reload(); else offer(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') { left = Date.now(); return; }
    if (Date.now() - left > 5 * MIN) { opened = Date.now(); touched = false; later = false; } // away for a while counts as opening it again
    if (ready) { if (calm()) apply(); else draw(); } else if (Date.now() - checked > MIN) check();
  });
  setInterval(() => { if (document.visibilityState === 'visible' && !ready) check(); }, 60 * MIN);
  try { await start(); checked = Date.now(); } catch { /* offline: tried again at the next check */ }
}

import { $, actions, changes, closeSheet, drawTimers, icon, keepAwake, onRedraw, toast } from './ui.js';
import { viewToday, viewShop, viewMenu, viewCook } from './views-food.js';
import { viewGym, afterGym } from './views-gym.js';
import { viewProgress, viewSettings } from './views-more.js';

const VIEWS = { today: viewToday, shop: viewShop, menu: viewMenu, cook: viewCook, gym: viewGym, progress: viewProgress, settings: viewSettings };
const TABS = [['today', 'Today'], ['shop', 'Shop'], ['menu', 'Menu'], ['cook', 'Cook'], ['gym', 'Gym']];
const app = $('#app'), tabs = $('#tabs');
let last = '';
const scrolls = {};

function render() {
  const [, view = 'today', ...args] = (location.hash || '#/today').split('/');
  const v = VIEWS[view] ? view : 'today', here = location.hash || '#/today';
  if (last && last !== here) scrolls[last] = scrollY;
  // keep the cursor in the same field when the page is redrawn
  const f = document.activeElement, sel = f?.dataset?.c && last === here ? `[data-c="${f.dataset.c}"]` + ['i', 's', 'k', 'date'].filter((k) => f.dataset[k] !== undefined).map((k) => `[data-${k}="${f.dataset[k]}"]`).join('') : '';
  app.innerHTML = VIEWS[v](...args);
  const cur = { progress: 'today', settings: 'today' }[v] || v;
  tabs.innerHTML = TABS.map(([k, l]) => `<a href="#/${k}" ${k === cur ? 'aria-current="page"' : ''}>${icon(k)}<span>${l}</span></a>`).join('');
  afterGym(app);
  if (sel) $(sel, app)?.focus({ preventScroll: true });
  if (last !== here) scrollTo(0, scrolls[here] && performance.now() - popped < 400 ? scrolls[here] : 0);
  last = here;
  keepAwake((v === 'cook' && args[0]) || (v === 'gym' && args[0] === 'run'));
}
let popped = -1e9;
addEventListener('popstate', () => { popped = performance.now(); });
addEventListener('hashchange', () => { if ($('#sheet').open) closeSheet(); render(); });
onRedraw(render);

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  if (b.tagName !== 'A') e.preventDefault();
  if (b.type === 'submit' && b.form) return; // real submit buttons go through the sheet's own handler
  actions[b.dataset.a]?.(b.dataset, b);
});
document.addEventListener('change', (e) => { const c = e.target.dataset?.c; if (c) changes[c]?.(e.target); });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('#app input')) e.target.blur(); });

render(); drawTimers();
// a new day while the app was in the background
let day = new Date().toDateString();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && day !== (day = new Date().toDateString())) render(); });
navigator.storage?.persist?.();

if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('App updated. Close and open it to see the new version.'); });
}

import { $, actions, breakWords, changes, inputs, closeAll, drawTimers, icon, keepAwake, onRedraw, today, uid } from './ui.js';
import { lang, setLang, tr } from './lang.js';
import { replaceLang, state } from './store.js';
import { adopt } from './stock.js';
import { tidyFuture } from './meals.js';
import { afterToday, viewToday } from './views-today.js';
import { viewShop, viewMenu, viewCook, leaveEdit } from './views-food.js';
import { viewGym, afterGym, leaveGym } from './views-gym.js';
import { startUpdates } from './update.js';
import { mountWheels } from './wheel.js';
import { viewMe, viewProgress, viewSettings, viewWeek } from './views-more.js';
import { noteUse, viewSleep } from './views-sleep.js';
import { viewSync } from './views-sync.js';
import { viewReview } from './views-review.js';

const VIEWS = { today: viewToday, shop: viewShop, menu: viewMenu, cook: viewCook, gym: viewGym, progress: viewProgress, week: viewWeek, sleep: viewSleep, sync: viewSync, review: viewReview, me: viewMe, settings: viewSettings };
// each page belongs to one of four tabs; the plus in the middle notes something from everywhere
const TABS = [['today', 'Today', 'today'], ['food', 'Food', 'menu'], null, ['gym', 'Gym', 'gym'], ['me', 'Me', 'body']], FOOD = ['menu', 'shop', 'cook'], ME = ['me', 'week', 'progress', 'sleep', 'review', 'sync', 'settings'];
let foodAt = '#/menu';
const app = $('#app'), tabs = $('#tabs');
let last = '';
// Every page opens at the top. Only the phone's own back gesture returns to where you were:
// each visit gets its own id in the browser history, and only visits seen before have one.
history.scrollRestoration = 'manual';
const scrolls = {};
let visit = '';

function render() {
  const [, view = 'today', ...args] = (location.hash || '#/today').split('/');
  const v = VIEWS[view] ? view : 'today', here = location.hash || '#/today';
  const moved = last !== here;
  let top = 0;
  if (moved) {
    if (last) scrolls[visit] = leftAt;
    const known = history.state?.visit;
    if (known) { visit = known; top = scrolls[known] || 0; } else { visit = uid(); history.replaceState({ visit }, ''); }
    leaveEdit(); leaveGym();
  }
  // keep the cursor in the same field when the page is redrawn
  const wasHigh = !moved && v === 'today' ? app.querySelector('.card')?.offsetHeight : 0;
  const f = document.activeElement, sel = f?.dataset?.c && last === here ? `[data-c="${f.dataset.c}"]` + ['i', 's', 'k', 'date'].filter((k) => f.dataset[k] !== undefined).map((k) => `[data-${k}="${f.dataset[k]}"]`).join('') : '';
  // on a redraw the pictures and figures already on screen are reused, so they never flicker
  // They wait outside the template: a picture that enters another document is loaded again.
  const next = document.createElement('template'), old = {}, keep = [];
  next.innerHTML = VIEWS[v](...args);
  if (!moved) {
    const PICS = 'img[data-p], img[data-photo], .cimg > img, gym-move', key = (e) => `${e.tagName} ${['data-p', 'data-photo', 'fig', 'group', 'play'].map((a) => e.getAttribute(a)).join(' ')} ${e.closest('.cimg') ? `big ${e.getAttribute('src')}` : ''}`;
    app.querySelectorAll(PICS).forEach((e) => (old[key(e)] ||= []).push(e)); next.content.querySelectorAll(PICS).forEach((e) => { const o = old[key(e)]?.shift(); if (o) { const slot = document.createElement('i'); e.replaceWith(slot); keep.push([slot, o]); } });
  }
  const pin = pinned(next.content); app.dataset.view = v;
  breakWords(next.content); app.replaceChildren(next.content); for (const [slot, o] of keep) slot.replaceWith(o);
  document.documentElement.style.setProperty('--pin', `${pin?.offsetHeight || 0}px`);
  document.body.classList.toggle('run', v === 'gym' && args[0] === 'run' && !!app.querySelector('.rtop'));
  if (FOOD.includes(v)) foodAt = `#/${v}${args[0] === 'home' ? '/home' : ''}`;
  const cur = FOOD.includes(v) ? 'food' : ME.includes(v) ? 'me' : v;
  tabs.innerHTML = TABS.map((x) => (x ? `<a href="${x[0] === 'food' ? foodAt : `#/${x[0]}`}" ${x[0] === cur ? 'aria-current="page"' : ''}>${icon(x[2])}<span>${x[0] === 'food' && lang() !== 'en' ? tr('#food') : tr(x[1])}</span></a>` : `<button data-a="add" aria-label="${tr('Add')}"><span>${icon('plus')}</span></button>`)).join('');
  mountWheels(app); afterGym(app); drawTimers(); fit(); if (wasHigh) glide(wasHigh); app.querySelector('.rsets [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  if (sel) $(sel, app)?.focus({ preventScroll: true });
  if (moved) scrollTo({ top, behavior: 'instant' });
  last = here; leftAt = scrollY; edge(); afterToday(app);
  keepAwake((v === 'cook' && args[0]) || (v === 'gym' && args[0] === 'run' && !state.gym.active?.paused));
}
/** A page that fits on the screen does not scroll or bounce. A little too long: the picture of the big card gives way first. On Today the card has one height for everything, only a small phone makes it lower. */
function fit() {
  const root = document.documentElement, card = app.dataset.view === 'today' && app.querySelector('.card'), img = !card && app.querySelector('.card > .cimg:not(.row5)'), f = document.activeElement, typing = app.contains(f) && f.matches('input:not([type="checkbox"]), textarea, select');
  if (card) { card.style.height = ''; const over = Math.ceil(app.getBoundingClientRect().height) - innerHeight; if (over > 0 && card.offsetHeight > 272) card.style.height = `${Math.max(272, card.offsetHeight - over)}px`; }
  if (img) { img.style.height = ''; const over = Math.ceil(app.getBoundingClientRect().height) - innerHeight; if (over > 0) { const h = Math.floor(img.getBoundingClientRect().height) - over; img.style.height = `${Math.max(72, h)}px`; } }
  root.classList.toggle('fits', document.body.classList.contains('run') || !typing && app.getBoundingClientRect().height <= innerHeight + 0.5);
}
/** The next thing to do may need a lower or higher card: it grows or shrinks softly, and what is below follows. */
function glide(from) {
  const card = app.querySelector('.card'), to = card?.offsetHeight; if (!to || Math.abs(to - from) < 4 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  card.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 300, easing: 'cubic-bezier(.3, .7, .2, 1)' }).onfinish = () => { for (const m of card.querySelectorAll('gym-move')) m.again(); }; // drawn sharp for its final size
}
new ResizeObserver(fit).observe(app);
for (const k of ['focusin', 'focusout']) app.addEventListener(k, () => setTimeout(fit));
addEventListener('resize', fit);
/** The title and the controls under it stay in place, only what comes after them scrolls. */
function pinned(page) {
  const top = page.firstElementChild; if (!top?.matches('header.top')) return null;
  const pin = document.createElement('div'); pin.className = 'pin'; top.before(pin); pin.append(top);
  while (pin.nextElementSibling?.matches('.weeknav, .strip, .seg, .bar, .barrow, .search, .chips, .wk')) pin.append(pin.nextElementSibling);
  return pin;
}
const edge = () => document.body.classList.toggle('scrolled', scrollY > 2);
let leftAt = 0; // last scroll position the person chose, noted before the page is swapped
addEventListener('scroll', () => { edge(); if (last === (location.hash || '#/today')) leftAt = scrollY; }, { passive: true });
addEventListener('hashchange', () => { if ($('#sheet').open) closeAll(); render(); });
onRedraw(render);
function useLang(l) { setLang(l); document.documentElement.lang = lang(); tabs.setAttribute('aria-label', tr('Main')); }
actions.lang = (d) => { replaceLang(d.l); useLang(d.l); render(); };
document.addEventListener('click', (e) => { for (const m of document.querySelectorAll('details.lang[open]')) if (!m.contains(e.target)) m.open = false; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') for (const m of document.querySelectorAll('details.lang[open]')) m.open = false; });

document.addEventListener('click', (e) => {
  if (e.target.closest('#tabs [aria-current]')?.getAttribute('href') === location.hash) scrollTo({ top: 0, behavior: 'smooth' }); // tap the open tab again: back to the top
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  if (b.tagName !== 'A') e.preventDefault();
  if (b.type === 'submit' && b.form) return; // real submit buttons go through the sheet's own handler
  actions[b.dataset.a]?.(b.dataset, b);
});
document.addEventListener('change', (e) => { const c = e.target.dataset?.c; if (c) changes[c]?.(e.target); });
document.addEventListener('input', (e) => { const l = e.target.dataset?.l; if (l) inputs[l]?.(e.target); });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('#app input')) e.target.blur(); });

useLang(state.lang); adopt(state); tidyFuture(); noteUse();
render(); drawTimers();
document.addEventListener('visibilitychange', noteUse);
// a new day while the app was in the background
let day = today();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && day !== (day = today())) render(); });
navigator.storage?.persist?.();

startUpdates();

// A number wheel like the one on the iPhone, so everyday numbers need no keyboard.
// The chosen number sits in a hidden field: it sends "input" while the wheel turns and "change" once it stands still.
import { dec } from './lang.js';

const attr = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const two = (n) => String(n).padStart(2, '0'), tidy = (n) => Math.round(n * 1000) / 1000;
export const range = (lo, hi, step = 1) => Array.from({ length: Math.floor((hi - lo) / step + 1e-9) + 1 }, (_, i) => tidy(lo + i * step));
/** 0.5 -> ½, 1.5 -> 1½ */
export const half = (v) => dec(v).replace(/^0[.,]5$/, '½').replace(/[.,]5$/, '½');
/** A list that surely has the number in it, also one that is off the usual steps. */
export const withValue = (list, v) => (list.includes(v) ? list : [...list, v].sort((a, b) => a - b));

const LOOPS = 5; // hours and minutes go round, so their lists are repeated
function drum({ list, cur, text = dec, loop = false, label = '' }) {
  const at = Math.max(0, list.indexOf(cur)), all = loop ? Array.from({ length: LOOPS }, () => list).flat() : list;
  return `<div class="drum" tabindex="0" role="spinbutton" aria-label="${attr(label)}" data-at="${loop ? at + list.length * Math.floor(LOOPS / 2) : at}">${all.map((v) => `<i data-v="${v}"><b>${v === '' ? '–' : text(v)}</b></i>`).join('')}</div>`;
}
const box = (cols, { name = 'n', value, unit = '', attrs = '', cls = '', join = 'sum', sep = '' }) => `<div class="whl ${cols.length > 1 ? 'pair' : ''} ${cls}" data-join="${join}">${cols.map(drum).join(sep ? `<span class="sep">${sep}</span>` : '')}${unit ? `<span class="u" data-unit>${unit}</span>` : ''}<input type="hidden" name="${name}" value="${value ?? ''}" ${attrs}></div>`;

/** One wheel. Without a value it starts at "–". */
export const wheel = ({ list, value, text, label, ...o }) => { const none = value === null || value === undefined || value === ''; return box([{ list: none ? ['', ...list] : withValue(list, value), cur: none ? '' : value, text, label }], { value, ...o }); };
/** Whole numbers and tenths next to each other: 84 | ,9 */
export const wheelTenths = ({ lo, hi, value, label, ...o }) => {
  const t = Math.round(value * 10), whole = Math.floor(t / 10);
  return box([{ list: withValue(range(lo, hi), whole), cur: whole, label }, { list: range(0, 0.9, 0.1), cur: tidy((t % 10) / 10), text: (v) => dec(v.toFixed(1)).slice(1), label }], { value: t / 10, ...o });
};
/** Thousands and hundreds next to each other: 8 | 400 */
export const wheelThousands = ({ hi, value, label, ...o }) => {
  const k = Math.floor(value / 1000) * 1000, rest = value - k;
  return box([{ list: withValue(range(0, hi, 1000), k), cur: k, text: (v) => v / 1000, label }, { list: withValue(range(0, 900, 100), rest), cur: rest, text: (v) => String(v).padStart(3, '0'), label }], { value, ...o });
};
/** Hours and minutes, both go round. */
export const wheelTime = ({ value, label, ...o }) => {
  const [h, m] = value.split(':').map(Number);
  return box([{ list: range(0, 23), cur: h, text: two, loop: true, label }, { list: withValue(range(0, 55, 5), m), cur: m, text: two, loop: true, label }], { value, join: 'time', sep: ':', ...o });
};

/* ---------- turning ---------- */
const S = new WeakMap(), turning = new Set(); let held = null; // the wheel under the finger
/** True while a wheel is touched or still turns: the page must not be redrawn then. */
export const busy = () => { for (const el of turning) if (!el.isConnected) turning.delete(el); return !!held?.isConnected || turning.size > 0; };
const field = (el) => el.parentElement.querySelector('input'), clamp = (el, i) => Math.max(0, Math.min(el.children.length - 1, i));

/** Rolls the numbers back at the top and bottom, as if they sat on a drum. */
function paint(el, st) {
  const at = el.scrollTop / st.h, i = Math.round(at);
  for (let j = Math.max(0, i - 4); j <= i + 4 && j < el.children.length; j++) { const d = j - at, a = Math.abs(d), b = el.children[j].firstElementChild; b.style.transform = `perspective(300px) rotateX(${(-d * 20).toFixed(1)}deg) scale(${Math.max(0.6, 1 - a * 0.11).toFixed(3)})`; b.style.opacity = Math.max(0.12, 1 - a * 0.42).toFixed(2); }
}
/** Writes the number in the middle into the field. */
function write(el, i) {
  const st = S.get(el), f = field(el); st.i = i;
  const v = [...el.parentElement.querySelectorAll('.drum')].map((d) => d.children[S.get(d).i].dataset.v), out = el.parentElement.dataset.join === 'time' ? v.map(two).join(':') : v.includes('') ? '' : String(tidy(v.reduce((a, b) => a + +b, 0)));
  el.setAttribute('aria-valuetext', el.children[i].textContent);
  if (f.value !== out) { f.value = out; f.dispatchEvent(new Event('input', { bubbles: true })); }
}
function settle(el) {
  const st = S.get(el); if (!el.isConnected) return turning.delete(el);
  if (held === el) return;
  turning.delete(el); if (st.goal !== null) { el.scrollTop = st.goal * st.h; st.goal = null; } el.style.scrollSnapType = '';
  const i = clamp(el, Math.round(el.scrollTop / st.h)); if (i !== st.i) write(el, i);
  const f = field(el); if (f.dataset.was !== f.value) { f.dataset.was = f.value; f.dispatchEvent(new Event('change', { bubbles: true })); }
}
const later = (el, ms = 140) => { const st = S.get(el); turning.add(el); clearTimeout(st.t); st.t = setTimeout(settle, ms, el); };
/** Turns to a number. The field has it at once, so a quick tap on Save is right too. */
function go(el, i) {
  const st = S.get(el), from = el.scrollTop, t0 = performance.now(), ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 240; i = clamp(el, i); st.goal = i; write(el, i); later(el, 400);
  el.style.scrollSnapType = 'none'; // or the snapping holds the wheel back
  const step = () => { if (st.goal !== i) return; const p = ms ? Math.min(1, (performance.now() - t0) / ms) : 1; el.scrollTop = from + (i * st.h - from) * (1 - (1 - p) ** 3); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
/** Puts all wheels on a freshly drawn page or sheet to their number. */
export function mountWheels(root) {
  for (const el of root.querySelectorAll('.drum')) S.set(el, { i: +el.dataset.at, h: el.firstElementChild.offsetHeight || 36, goal: null });
  for (const el of root.querySelectorAll('.drum')) { const st = S.get(el), f = field(el); el.scrollTop = st.i * st.h; f.dataset.was = f.value; el.setAttribute('aria-valuetext', el.children[st.i].textContent); paint(el, st); }
}
/** Turns the wheel of a field from outside, for example from a button with a usual size. */
export function setWheel(f, v) {
  const el = f.parentElement.querySelector('.drum'), st = S.get(el); let i = [...el.children].findIndex((x) => x.dataset.v === String(v));
  if (i < 0) {
    i = [...el.children].findIndex((x) => x.dataset.v !== '' && +x.dataset.v > v); if (i < 0) i = el.children.length;
    const x = document.createElement('i'), b = document.createElement('b'); x.dataset.v = v; b.textContent = dec(v); x.append(b); el.insertBefore(x, el.children[i] || null);
    if (i <= st.i) { st.i++; el.scrollTop = st.i * st.h; }
  }
  go(el, i);
}
if (typeof document !== 'undefined') {
  document.addEventListener('scroll', (e) => {
    const el = e.target, st = S.get(el); if (!st) return;
    paint(el, st); const i = clamp(el, Math.round(el.scrollTop / st.h));
    if (st.goal === null && i !== st.i) write(el, i);
    if (st.goal !== null || turning.has(el) || held === el || Math.abs(el.scrollTop - st.i * st.h) > 1) later(el);
  }, { capture: true, passive: true });
  document.addEventListener('touchstart', (e) => { const el = e.target.closest?.('.drum'); held = el || null; if (el) { S.get(el).goal = null; el.style.scrollSnapType = ''; } }, { capture: true, passive: true });
  const up = () => { const el = held; held = null; if (el) later(el); };
  document.addEventListener('touchend', up, { capture: true, passive: true }); document.addEventListener('touchcancel', up, { capture: true, passive: true });
  document.addEventListener('click', (e) => { const x = e.target.closest?.('.drum i'); if (x) go(x.parentElement, [...x.parentElement.children].indexOf(x)); });
  document.addEventListener('keydown', (e) => {
    const el = e.target.closest?.('.drum'), by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key]; if (!el || !by) return;
    e.preventDefault(); go(el, S.get(el).i + by);
  });
}

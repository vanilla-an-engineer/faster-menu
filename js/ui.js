import { state, save, saveFailed } from './store.js';
import { dayOf, parse } from './logic.js';
import { isPhoto, isTall } from './pics.js';
import { LANGS, dec, lang, locale, soft, tr } from './lang.js';
import { mountWheels } from './wheel.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (q, el = document) => el.querySelector(q);
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ?date=2027-01-04 pretends it is another day, only when testing on this computer
const fake = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('date');
export const today = () => fake || dayOf(Date.now());

export const fmtDay = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => parse(s).toLocaleDateString(locale(), o);
export const fmtShort = (s) => fmtDay(s, { weekday: 'short', day: 'numeric', month: 'short' });
export const num = (v) => { const x = parseFloat(String(v).replace(',', '.')); return Number.isFinite(x) ? x : null; };
export const kg = (v) => dec(Math.round(v * 100) / 100);

/* ---------- icons ---------- */
const I = {
  today: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>',
  shop: '<path d="M3 5h2.600l2 10.500h10l2-7.500H6.400"/><circle cx="9.500" cy="19" r="1.300"/><circle cx="16" cy="19" r="1.300"/>',
  menu: '<path d="M7 3v6.500a2.500 2.500 0 0 0 5 0V3M9.500 3v18M17.500 21v-7.500M17.500 13.500c-2 0-2.500-2-2.500-5s1-5.500 2.500-5.500z"/>',
  cook: '<path d="M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM2.500 12H5M19 12h2.500M8 6.500h8"/>',
  gym: '<path d="M7 7v10M17 7v10M4 9.500v5M20 9.500v5M7 12h10"/>',
  gear: '<path d="M10.6 3.1L13.4 3.1L13.7 5.5L15.4 6.2L17.3 4.7L19.3 6.7L17.8 8.6L18.5 10.3L20.9 10.6L20.9 13.4L18.5 13.7L17.8 15.4L19.3 17.3L17.3 19.3L15.4 17.8L13.7 18.5L13.4 20.9L10.6 20.9L10.3 18.5L8.6 17.8L6.7 19.3L4.7 17.3L6.2 15.4L5.5 13.7L3.1 13.4L3.1 10.6L5.5 10.3L6.2 8.6L4.7 6.7L6.7 4.7L8.6 6.2L10.3 5.5z"/><circle cx="12" cy="12" r="3"/>',
  back: '<path d="m14.500 5-7 7 7 7"/>', next: '<path d="m9.500 5 7 7-7 7"/>', edit: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  up: '<path d="m6 14 6-6 6 6"/>', down: '<path d="m6 10 6 6 6-6"/>', minus: '<path d="M5 12h14"/>', more: '<path d="M5.500 12h.01M12 12h.01M18.500 12h.01" stroke-width="2.800"/>', trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5.500H4.500c0 3 1.500 4.500 3.700 4.500M16 5.500h3.500c0 3-1.500 4.500-3.700 4.500M12 13v4M8.500 20h7M10 17h4"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>', out: '<path d="M9 5H5v14h14v-4M13 5h6v6M19 5l-8.500 8.500"/>', chart: '<path d="M4 19h16M6 15l4-4 3 2.500L19 7"/>',
  swim: '<path d="M3 17c2 0 2 1.500 4.500 1.500S10 17 12 17s2.500 1.500 4.500 1.500S19 17 21 17M4 13l5-3 3.500 3.200M9 10l3.500-3.500H16"/><circle cx="17.500" cy="11.500" r="1.800"/>',
  dawn: '<path d="M3 18.500h18M6.500 15a5.500 5.500 0 0 1 11 0M12 4.500V7M4.800 8.800l1.700 1.500M19.200 8.800l-1.700 1.500"/>',
  apple: '<path d="M12 8.200c-1.500-1.300-6-1.500-6 4 0 4 2.500 7.800 4.500 7.800.7 0 1-.4 1.500-.4s.8.4 1.500.4c2 0 4.500-3.800 4.500-7.800 0-5.500-4.500-5.300-6-4zM12 8.200c0-2 1-3.700 3-4.200"/>',
  drop: '<path d="M12 3.500c3 3.800 5.500 6.700 5.500 10a5.500 5.500 0 0 1-11 0c0-3.300 2.500-6.200 5.500-10z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M18.400 5.600l-1.800 1.800M7.400 16.600l-1.800 1.800"/>',
  moon: '<path d="M19.500 14.500A8 8 0 1 1 9.500 4.500a6.500 6.500 0 0 0 10 10z"/>',
  flame: '<path d="M12 3c1 3.500 5 5 5 10.500a5 5 0 0 1-10 0c0-2 1-3.200 1.500-4.200.8 1.200 1.500 1.700 2 1.700C11.500 8.500 11 5.500 12 3z"/>',
  snow: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9"/>', pill: '<g transform="rotate(-45 12 12)"><rect x="3.500" y="8.500" width="17" height="7" rx="3.500"/><path d="M12 8.500v7"/></g>',
  steps: '<ellipse cx="8.200" cy="7.500" rx="2.600" ry="4"/><path d="M6.200 14h4a2 2 0 0 1-4 0z"/><ellipse cx="15.800" cy="11" rx="2.600" ry="4"/><path d="M13.800 17.500h4a2 2 0 0 1-4 0z"/>',
  search: '<circle cx="10.500" cy="10.500" r="6"/><path d="m15 15 5 5"/>',
  bed: '<path d="M3 18V6.500M3 14.500h18V18M21 14.500V13a3 3 0 0 0-3-3h-7v4.500"/><circle cx="7" cy="11" r="1.600"/>',
  scale: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M7.800 10.300a6 6 0 0 1 8.400 0l-2.200 2.200h-4z"/>', tape: '<path d="M3 8.500h18v7H3zM7 8.500V12M11 8.500V11M15 8.500V12M18.500 8.500V11"/>',
  home: '<path d="M4 11.500 12 5l8 6.500V20h-5.500v-5h-5v5H4z"/>', eye: '<path d="M2.500 12S6 6 12 6s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6z"/><circle cx="12" cy="12" r="2.500"/>', eyeoff: '<path d="M2.500 12S6 6 12 6s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6zM4.500 19.500l15-15"/>',
  pause: '<path d="M9 6v12M15 6v12" stroke-width="2.800"/>',
  list: '<path d="M9 6.500h11M9 12h11M9 17.500h11M4.500 6.500h.01M4.500 12h.01M4.500 17.500h.01"/>', play: '<path d="M8 5.500v13l10.500-6.500z" fill="currentColor"/>', skip: '<path d="M6 6v12l9-6zM18 6v12"/>',
  undo: '<path d="M9 5 4.500 9.500 9 14M5 9.500h9a5 5 0 0 1 0 10h-4"/>', loop: '<path d="m17 4 3 3-3 3M20 7H8a4 4 0 0 0-4 4M7 20l-3-3 3-3M4 17h12a4 4 0 0 0 4-4"/>', thermo: '<path d="M14 13.500V5.500a2 2 0 0 0-4 0v8a4 4 0 1 0 4 0zM12 9.500v7"/>', bowl: '<path d="M3.500 11h17a8.500 8.500 0 0 1-5 7.500V20h-7v-1.500a8.500 8.500 0 0 1-5-7.500zM8 11a4 4 0 0 1 8 0"/>',
  body: '<circle cx="12" cy="5" r="2"/><path d="M12 8.500V14M7.500 10h9M12 14l-3 6M12 14l3 6"/>', layers: '<path d="m12 4 9 4.500-9 4.500-9-4.500zM3.500 13l8.500 4.300 8.500-4.300"/>', camera: '<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z"/><circle cx="12" cy="13" r="3.300"/>', save: '<path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M5 19.500h14"/>', load: '<path d="M12 15V4M7.500 8.500 12 4l4.500 4.500M5 19.500h14"/>', box: '<path d="M4 8l8-4 8 4v8.500l-8 4-8-4zM4 8l8 4 8-4M12 12v8.500"/>',
};
export const icon = (k) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
export const tick = '<svg class="tk" viewBox="0 0 24 24" aria-hidden="true"><path d="m6.500 12.500 3.700 3.700 7.300-8"/></svg>';
/** The mark from logo.svg, drawn in the current text colour. */
export const logo = '<svg class="logo" viewBox="17 23 66 54" role="img" aria-label="Faster Menu"><path fill="currentColor" d="M29 25H81L78.400 38H26.400ZM25.300 43.500H62.300L59.700 56.500H22.700Z"/><path fill="var(--acc)" d="M21.600 62H35.600L33 75H19Z"/></svg>';

/* ---------- food pictures ---------- */
/** Small picture. Foods without one show a plain bowl. */
export const pic = (k) => (k ? `<img class="p" data-p="${k}" src="pics/s/${k}.webp" alt="" decoding="sync">` : `<span class="p">${icon('bowl')}</span>`);
/** Small picture that opens the big one. */
export const picBtn = (k, title, sub = '') => (k ? `<button type="button" class="pb" data-a="pic" data-k="${k}" data-title="${esc(tr(title))}" data-sub="${esc(tr(sub))}" aria-label="${esc(tr('Show {x}', { x: tr(title) }))}">${pic(k)}</button>` : pic(k));
/** A big picture in a wide frame and the class of its frame: a photo fills it, an upright one stands whole in front of its own blur, cut-out food is always shown whole. */
export const wideCls = (k) => (isTall(k) ? 'ph upright' : isPhoto(k) ? 'ph' : ''), wide = (k) => (isTall(k) ? `<img src="pics/l/${k}.webp" alt="">` : '') + `<img src="pics/l/${k}.webp" alt="">`;
/** Big picture for the top of a sheet. */
export const hero = (k) => (k ? `<div class="hero ${wideCls(k)}">${wide(k)}</div>` : '');
/** Ingredients as small pictures with the amount below: [[picture, text, not enough at home]] */
export const ings = (list, open) => `<div class="ings">${list.map(([k, t, miss]) => `<div${miss ? ' class="miss"' : ''}>${open ? picBtn(k, t) : pic(k)}<span>${esc(tr(t))}</span>${miss ? `<b>${tr('Not enough')}</b>` : ''}</div>`).join('')}</div>`;

/** An icon inside a circle that fills up as things get done. */
export const ring = (k, n, total) => {
  const C = 131.95, full = total > 0 && n >= total;
  return `<span class="ring ${full ? 'full' : ''}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/>${n ? `<circle class="v" cx="24" cy="24" r="21" stroke-dasharray="${(C * Math.min(1, n / total)).toFixed(1)} ${C}"/>` : ''}</svg>${icon(full ? 'check' : k)}</span>`;
};
/** One tappable line with a tick circle. */
export const checkRow = ({ on, a, data = '', title, qty = '', right = '', cls = '', left = '' }) => {
  const box = `<span class="box">${tick}</span>`; // with a picture in front, the circle moves to the end
  return `<div class="row check ${on ? 'on' : ''} ${cls}">${left}<button class="hit" role="checkbox" aria-checked="${!!on}" data-a="${a}" ${data}>${left ? '' : box}<span class="t">${title}</span>${qty ? `<span class="q">${qty}</span>` : ''}${left ? box : ''}</button>${right}</div>`;
};
/** "Short step | details" -> [short, details] */
export const splitStep = (s) => { const [a, ...b] = String(s).split(' | '); return [a.trim(), b.join(' | ').trim()]; };
/** Steps of a meal: short lines, tap one for its details. The first is open. */
export const stepList = (steps) => `<ol class="steps">${steps.map((s, i) => { const [a, b] = splitStep(s); return `<li>${b ? `<details name="step" ${i ? '' : 'open'}><summary>${esc(tr(a))}${icon('down')}</summary><p>${esc(tr(b))}</p></details>` : esc(tr(a))}</li>`; }).join('')}</ol>`;
/** One cooking step: the circle ticks it, the text opens its details. */
export const stepRow = ({ on, open, data, title, more, small = '', left = '', right = '', cls = '' }) => {
  const box = `<button class="hitbox" role="checkbox" aria-checked="${!!on}" aria-label="${title}" data-a="step" ${data}><span class="box">${tick}</span></button>`;
  return `<div class="row check step ${on ? 'on' : ''} ${cls}">${left || box}<button class="hit" data-a="${more ? 'step-open' : 'step'}" ${data} ${more ? `aria-expanded="${!!open}"` : ''}><span class="t">${title}${small ? `<small>${small}</small>` : ''}</span>${more ? icon(open ? 'up' : 'down') : ''}</button>${right}${left ? box : ''}</div>${open && more ? `<p class="more ${left ? 'in' : ''}">${more}</p>` : ''}`;
};
/** "Done 3/8": finished things fold into this line. */
export const doneRow = (n, all, a, open) => (n ? `<button class="row do donerow" data-a="${a}" aria-expanded="${!!open}"><span class="box" aria-checked="true">${tick}</span><span class="t">${n === all ? tr('All done') : `${tr('Done')} ${n}/${all}`}</span>${icon(open ? 'up' : 'down')}</button>` : '');
/** One line that opens another page. */
export const linkRow = ({ href, title, sub = '', left = '', right = '' }) => `
  <a class="row link" href="${href}">${left}<span class="txt"><span class="t">${title}</span>${sub ? `<span class="s">${sub}</span>` : ''}</span>${right ? `<span class="q">${right}</span>` : ''}</a>`;
export const tile = ({ href = '', a = '', data = '', mark, title }) => (href ? `<a class="tile" href="${href}">${mark}<span>${tr(title)}</span></a>` : `<button class="tile" data-a="${a}" ${data}>${mark}<span>${tr(title)}</span></button>`);
export const ib = (k, label, a, data = '', on = false) => `<button class="ib ${on ? 'act' : ''}" data-a="${a}" ${data} aria-label="${tr(label)}" ${on ? 'aria-pressed="true"' : ''}>${icon(k)}</button>`;
/** Small flags, drawn here because Windows has no flag emoji. */
const FLAG = {
  en: '<path fill="#012169" d="M0 0h60v40H0z"/><path stroke="#fff" stroke-width="8" d="m0 0 60 40M60 0 0 40"/><path stroke="#C8102E" stroke-width="3" d="m0 0 60 40M60 0 0 40"/><path stroke="#fff" stroke-width="13" d="M30 0v40M0 20h60"/><path stroke="#C8102E" stroke-width="8" d="M30 0v40M0 20h60"/>',
  de: '<path d="M0 0h60v14H0z"/><path fill="#D00" d="M0 13.300h60v13.400H0z"/><path fill="#FFCE00" d="M0 26.700h60V40H0z"/>',
  ru: '<path fill="#fff" d="M0 0h60v14H0z"/><path fill="#0039A6" d="M0 13.300h60v13.400H0z"/><path fill="#D52B1E" d="M0 26.700h60V40H0z"/>',
};
const flag = (l) => `<svg class="flag" viewBox="0 0 60 40" aria-hidden="true">${FLAG[l]}</svg>`;
/** The flag in the header: tap it to choose a language. */
export const langMenu = () => `<details class="lang"><summary class="ib" aria-label="${tr('Language')}: ${LANGS[lang()]}">${flag(lang())}</summary><div class="lmenu">${Object.entries(LANGS).map(([k, n]) => `<button type="button" data-a="lang" data-l="${k}" lang="${k}" aria-pressed="${k === lang()}">${flag(k)}<span>${n}</span>${k === lang() ? icon('check') : ''}</button>`).join('')}</div></details>`;
/** The one big thing of a page: picture, title, a few words, and what to do about it. */
export const bigCard = ({ img = '', label = '', title, sub = '', facts = [], warn = '', body = '', btns = '', foot = '' }) => `<section class="card">${img}<div class="cbody"><div class="ctxt">${label ? `<p class="lab">${label}</p>` : ''}<h2>${esc(tr(title))}</h2>${sub ? `<p>${sub}</p>` : ''}${facts.some(Boolean) ? `<p class="facts">${facts.filter(Boolean).map((x) => `<span>${String(x).replace(/^[\d.,\s/–]*\d/, '<b>$&</b>')}</span>`).join('')}</p>` : ''}${warn ? `<p class="no">${icon('shop')}${warn}</p>` : ''}</div>${body}${btns ? `<div class="btns">${btns}</div>` : ''}</div>${foot}</section>`;
/** The ⋯ at the top right: everything you rarely need on a page, by name. menus.x(data) = [[icon, text, action or #link, data]] */
export const menus = {};
export const moreBtn = (k, data = '') => ib('more', 'More', 'menu', `data-m="${k}" ${data}`);
export const bar = (n, total) => `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${n}"><i style="width:${total ? (100 * n) / total : 0}%"></i></div>`;
export const head = (title, { sub = '', back = '', right = '' } = {}) => `
  <header class="top">${back === 'history' ? `<button class="ib" data-a="back" aria-label="${tr('Back')}">${icon('back')}</button>` : back ? `<a class="ib" href="${back}" aria-label="${tr('Back')}">${icon('back')}</a>` : ''}
  <div class="ttl"><h1>${tr(title)}</h1>${sub ? `<p>${tr(sub)}</p>` : ''}</div>${right}</header>`;
export const seg = (items, cur) => `<nav class="seg">${items.map(([href, label, name]) => `<a href="${href}" aria-label="${tr(name)}" ${href === cur ? 'aria-current="page"' : ''}>${tr(label)}</a>`).join('')}</nav>`;
/** Seven day buttons: cells = [{ href, top, bottom, on, now }] */
export const strip = (cells) => `<nav class="strip">${cells.map((c) => `<a href="${c.href}" aria-label="${c.name}" class="${c.now ? 'now' : ''} ${c.done ? 'dn' : ''}" ${c.on ? 'aria-current="page"' : ''}><span>${c.top}</span>${c.bottom ? `<b>${c.bottom}</b>` : ''}${c.marks === undefined ? '' : `<span class="marks">${c.marks}</span>`}</a>`).join('')}</nav>`;

/* ---------- actions, sheets, messages ---------- */
export const actions = {};   // data-a   -> click
export const changes = {};   // data-c   -> value changed
export const inputs = {};    // data-l   -> while typing
/** Lets long German and Russian words break in the right place. */
export function breakWords(root) {
  if (lang() === 'en') return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode; if (/\p{L}{9}/u.test(n.data) && !n.parentElement?.closest('textarea,option')) n.data = soft(n.data); }
}
let redraw = () => {};
export const onRedraw = (f) => { redraw = f; };
export const refresh = () => redraw();
export const commit = () => { save(); if (saveFailed) toast('Not saved. Storage may be full.'); redraw(); };

const dlg = $('#sheet');
let submit = null, home = null, child = false;
/** A panel you work in, such as the plus: what you open from it comes back to it, and it stays open while you tick things off. render() gives its content. */
export function panel(render) { home = null; sheet(render(), null, 'home'); home = render; }
/** After a redraw of the page the open panel shows the new state too. Pictures already on it are kept, so they do not blink. */
export function renewPanel() {
  const box = $('.sbody', dlg); if (!home || child || !dlg.open || !box) return;
  const next = document.createElement('template'), old = {}, keep = []; next.innerHTML = home(); breakWords(next.content);
  for (const i of box.querySelectorAll('img[data-p]')) (old[i.dataset.p] ||= []).push(i);
  for (const i of next.content.querySelectorAll('img[data-p]')) { const o = old[i.dataset.p]?.shift(); if (o) { const slot = document.createElement('i'); i.replaceWith(slot); keep.push([slot, o]); } }
  box.replaceChildren(next.content); for (const [slot, o] of keep) slot.replaceWith(o);
}
/** Something was ticked: go back to the panel if this was opened from one, stay if this is the panel, else close. */
export const doneHere = () => { if (!home || child) closeSheet(); };
export function sheet(html, onSubmit, cls = '') {
  child = !!home && dlg.open; if (!child) home = null;
  submit = onSubmit || null; dlg.className = cls;
  // the buttons and the big picture stay in place, only what comes after them scrolls
  const [fixed] = /^(\s*<button[^>]*class="ib close left".*?<\/button>)?(\s*<div class="hero.*?<\/div>)?/s.exec(html);
  dlg.innerHTML = `<form method="dialog" class="sheet-in" tabindex="-1" autofocus><button type="button" class="ib close" data-a="close-sheet" aria-label="${tr('Close')}">${icon('x')}</button>${fixed}${cls === 'tall' ? html.slice(fixed.length) : `<div class="sbody">${html.slice(fixed.length)}</div>`}</form>`;
  breakWords(dlg);
  if (!dlg.open) dlg.showModal();
  mountWheels(dlg);
}
actions.menu = (d) => sheet(`<h2>${tr('More')}</h2>${menus[d.m](d).filter(Boolean).map(([ic, t, a, data = '', sub = '']) => { const inner = `${icon(ic)}<span class="txt"><span class="t">${esc(tr(t))}</span>${sub ? `<span class="s">${sub}</span>` : ''}</span>`; return `<div class="row">${a[0] === '#' ? `<a class="hit" href="${a}" data-a="close-sheet">${inner}</a>` : `<button type="button" class="hit" data-a="menu-do" data-do="${a}" ${data}>${inner}</button>`}</div>`; }).join('')}`);
actions['menu-do'] = (d, el) => { closeSheet(); actions[d.do](d, el); };
export const closeAll = () => { if (dlg.open) dlg.close(); dlg.innerHTML = ''; submit = home = null; child = false; };
export const closeSheet = () => { if (home && child) panel(home); else closeAll(); };
actions['close-sheet'] = closeSheet;
actions.back = () => { if (history.length > 1) history.back(); else location.hash = location.hash.startsWith('#/gym') ? '#/gym/exercises' : '#/today'; };
actions.pic = (d) => sheet(`${hero(d.k)}<h2>${esc(d.title)}</h2>${d.sub ? `<p>${esc(d.sub)}</p>` : ''}`);
dlg.addEventListener('click', (e) => { if (e.target === dlg) closeAll(); });
dlg.addEventListener('cancel', (e) => { e.preventDefault(); closeSheet(); });
dlg.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = submit; if (!f) return closeSheet();
  const ok = await f(Object.fromEntries(new FormData(e.target)), e.target);
  if (ok !== false) { closeSheet(); commit(); }
});
export const confirmSheet = (title, text, yes, fn, no = 'Cancel', extra = '') => sheet(`<h2>${tr(title)}</h2>${text ? `<p>${tr(text)}</p>` : ''}<div class="btns"><button class="btn danger">${tr(yes)}</button><button type="button" class="btn ghost" data-a="close-sheet">${tr(no)}</button></div>${extra}`, fn);
export const field = (label, name, value = '', attrs = '') => `<label class="fld"><span>${tr(label)}</span><input name="${name}" value="${esc(value)}" ${attrs}></label>`;
/** A number wheel in a form, with its name above it like the other fields. */
export const wheelField = (label, wheel) => `<div class="fld"><span>${tr(label)}</span>${wheel}</div>`;
/** One number to fill in: a wheel, Save, and Remove when there is one already. */
export function numberSheet({ title, note = '', wheel, had, set }) {
  clear = () => { set(null); closeSheet(); commit(); };
  sheet(`<h2>${title}</h2>${note ? `<p class="nu">${tr(note)}</p>` : ''}${wheel}<button class="btn">${tr('Save')}</button>${had ? `<button type="button" class="btn text danger" data-a="number-del">${tr('Remove')}</button>` : ''}`, (f) => { set(num(f.n)); });
}
let clear = null;
actions['number-del'] = () => clear();
export const area = (label, name, value = '', hint = '') => `<label class="fld"><span>${tr(label)}</span><textarea name="${name}" rows="${Math.min(9, Math.max(3, String(value).split('\n').length + 1))}">${esc(value)}</textarea>${hint ? `<small>${tr(hint)}</small>` : ''}</label>`;
export const select = (label, name, opts, cur) => `<label class="fld"><span>${tr(label)}</span><select name="${name}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(tr(l))}</option>`).join('')}</select></label>`;
export const lines = (s) => String(s).split('\n').map((x) => x.trim()).filter(Boolean);

let tt;
export function toast(msg) {
  const el = $('#toast'); el.textContent = tr(msg);
  if (el.showPopover) { el.popover = 'manual'; if (el.matches(':popover-open')) el.hidePopover(); el.showPopover(); } // so it also shows above an open sheet
  el.classList.add('show');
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
  state.timers.push({ id, label, sec, end: Date.now() + sec * 1000 });
  save(); drawTimers();
}
export const dropTimer = (id) => { state.timers = state.timers.filter((t) => t.id !== id); };
let ticking = () => {};
export const onTick = (f) => { ticking = f; }; // the workout screen updates its own clock and rest
let note = () => '';
export const onNote = (f) => { note = f; }; // a strip in the same place when no timer runs: a new version is ready
const clock = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}` : Math.floor(s / 60)) + `:${String(s % 60).padStart(2, '0')}`;
export function drawTimers() {
  const el = $('#timers'), now = Date.now();
  let rang = false;
  // a rest timer clears itself, a cooking timer waits until you dismiss it
  const keep = state.timers.filter((t) => !(t.id === 'rest' && now > t.end + 4000));
  if (keep.length !== state.timers.length) { state.timers = keep; save(); }
  for (const t of state.timers) if (!t.rang && now >= t.end) { t.rang = true; rang = true; }
  if (rang) { beep(); navigator.vibrate?.([200, 100, 200]); save(); }
  const run = document.body.classList.contains('run'), shown = state.timers.filter((t) => !(run && t.id === 'rest'));
  const strip = shown.length || run ? '' : note();
  el.innerHTML = strip || shown.map((t) => {
    const left = Math.max(0, Math.ceil((t.end - now) / 1000));
    return `<div class="tm ${left ? '' : 'done'}" ${left ? '' : 'role="alert"'}><span class="tl">${esc(tr(t.label))}</span><b>${left ? clock(left) : tr('Done')}</b>
      ${left ? '' : `<button data-a="timer-more" data-id="${t.id}">${tr('+5 min')}</button>`}<button class="ib" data-a="timer-stop" data-id="${t.id}" aria-label="${tr('Stop timer')}">${icon('x')}</button></div>`;
  }).join('');
  document.body.classList.toggle('has-timers', shown.length > 0 || !!strip); ticking();
}
actions['timer-start'] = (d) => startTimer(d.label, +d.min * 60);
actions['timer-stop'] = (d) => { state.timers = state.timers.filter((t) => t.id !== d.id); save(); drawTimers(); };
actions['timer-more'] = (d) => { const t = state.timers.find((x) => x.id === d.id); if (t) { t.end = Date.now() + 300000; delete t.rang; save(); drawTimers(); } };
setInterval(() => { if (state.timers.length) drawTimers(); else ticking(); }, 500);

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

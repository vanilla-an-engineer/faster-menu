// The workout screen: one exercise at a time, everything on one screen, in any order.
import { state, save } from './store.js';
import * as L from './logic.js';
import * as T from './training.js';
import { EXERCISES, GROUPS, LOWER } from './data-gym.js';
import { hasFigure } from './figures.js';
import { actions, changes, inputs, commit, confirmSheet, dropTimer, esc, field, fmtDay, head, ib, icon, kg, num, onTick, pic, ring, sheet, startTimer, tick, tile, toast, today, uid, wheelField } from './ui.js';
import { range, wheel } from './wheel.js';
import { dec, locale, tr, upper } from './lang.js';
import { advance, gear, getEx, getProgram, photoSlot, pickEx, setsText, thumb } from './views-gym.js';

const NOLOAD = /^(mat|bodyweight|bench|decline bench|captain's chair|ab wheel|dip bars|pull-up bar)$/i; // done with your own weight: no weight to choose unless you want one
const g = () => state.gym, act = () => state.gym.active;
export const historyOf = (ex, log = state.gym.log) => log.flatMap((x) => x.items.filter((i) => i.ex === ex && i.sets.some((s) => s.done)).map((i) => ({ ...i, date: x.date }))).reverse();
export const stepOf = (ex) => state.gym.steps[ex] || T.stepFor(getEx(ex).equip);
export const barFor = (ex) => state.gym.bars[ex] ?? T.barOf(getEx(ex).equip);
export const twoOf = (ex) => T.TWO.test(getEx(ex).equip);
const PLANK = /plank|планк|unterarmstütz/i;
const isTime = (it) => it.target.endsWith('s');
const words = (t) => (t.endsWith('s') ? `${t.slice(0, -1)} ${tr('sec')}` : tr('{t} reps', { t }));
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/* ---------- starting ---------- */
function makeItem(ex, target, count, ss = false) {
  const hist = historyOf(ex), s = T.suggest(hist, target, LOWER.has(getEx(ex).group), stepOf(ex), count), r = L.repRange(target), same = s.why === 'same' && hist.find((h) => h.target === target);
  return { ex, ss, target, why: s.why, diff: s.diff, sets: s.kgs.map((w, i) => ({ kg: w, reps: r?.time ? null : (same && same.sets[i]?.reps) || r?.lo || null, done: false })) };
}
actions['run-start'] = (d) => {
  const p = getProgram(g().program), st = L.programState(p, g().done), wi = d.w === undefined ? st.workout : +d.w, w = p.workouts[wi];
  if (!w.items.length) return toast('This workout has no exercises yet');
  g().active = { program: p.id, programName: p.name, circuit: !!p.circuit, rest: p.rest || [60, 90], w: wi, name: w.name, focus: w.focus, week: st.week, date: today(), t0: Date.now(), cur: 0, set: null, later: [],
    items: w.items.map((it) => makeItem(it.ex, L.repsFor(it, st.week), it.sets, it.ss)) };
  save(); location.hash = '#/gym/run';
};

/* ---------- the screen ---------- */
const firstOpen = (it) => { const i = it.sets.findIndex((s) => !s.done); return i < 0 ? it.sets.length - 1 : i; };
const here = () => { const a = act(), it = a.items[a.cur ??= 0] || a.items[a.cur = 0], si = a.set !== null && a.set !== undefined && it.sets[a.set] ? a.set : firstOpen(it); return { a, it, si, s: it.sets[si], e: getEx(it.ex) }; };
const counts = (a) => { const l = a.items.flatMap((x) => x.sets); return [l.filter((s) => s.done).length, l.length]; };
const platesText = (ex, w) => {
  const bar = barFor(ex); if (!bar || !w) return ''; if (w < bar) return tr('Bar alone is {n} kg', { n: bar });
  const p = T.plates(w, bar); return p.list.length ? `${tr('Each side:')} ${p.list.map(dec).join(' + ')}${p.off ? `, ${tr('{n} kg missing', { n: p.off })}` : ''}` : tr(p.off ? 'No plates that small' : 'Bar only');
};
const WHY = {
  new: () => tr('First time: pick a weight that leaves about 3 reps in you.'), up: (it) => tr('+{a} kg: you did every rep last time.', { a: kg(it.diff) }), down: (it) => tr('{a} kg lighter: last time was too heavy.', { a: kg(Math.abs(it.diff)) }),
  est: () => tr('Weight worked out for today’s rep range.'), same: () => '',
};
export function viewRun() {
  const a = act(); if (!a) return head('No workout', { back: '#/gym' });
  a.later ||= []; a.t0 ||= Date.now();
  const { it, si, s, e } = here(), [n, all] = counts(a), last = historyOf(it.ex)[0], r = L.repRange(it.target), time = isTime(it), note = state.ex.notes[it.ex], prev = a.prev !== undefined && a.prev !== a.cur && a.items[a.prev] && T.isOpen(a.items[a.prev]) ? tr(getEx(a.items[a.prev].ex).name) : '';
  if (a.paused) return `<header class="rtop"><a class="ib" href="#/gym" aria-label="${tr('Leave, the workout stays open')}">${icon('down')}</a></header><section class="rcard end">${ring('pause', n, all)}<h1>${tr('Paused')}</h1><p class="ptime" data-clock></p><p>${tr('{n} of {m} sets done', { n, m: all })}</p></section>
    <button class="btn go cta" data-a="run-pause">${icon('play')} ${tr('Continue')}</button><div class="btns cta2"><button class="btn ghost danger" data-a="run-cancel">${tr('Cancel workout')}</button>${n ? `<button class="btn ghost" data-a="run-finish">${tr('Finish')}</button>` : ''}</div>`;
  const top = `<header class="rtop"><a class="ib" href="#/gym" aria-label="${tr('Leave, the workout stays open')}">${icon('down')}</a><button class="rclock" data-a="run-pause" aria-label="${tr('Pause')}">${icon('pause')}<b data-clock></b></button><span>${n}/${all}<i> ${tr('sets')}</i></span><button class="btn small ${n === all ? 'go' : 'ghost'}" data-a="run-finish">${tr('Finish')}</button>${ib('list', 'All exercises', 'run-list')}</header>`;
  const nav = `<nav class="rnav">${a.items.map((x, i) => { const d = T.doneSets(x); return `<button data-a="run-go" data-i="${i}" class="${d === x.sets.length ? 'dn' : d ? 'part' : ''} ${x.ss ? 'ln' : ''}" ${d ? `style="--p:${Math.round((100 * d) / x.sets.length)}%"` : ''} ${i === a.cur ? 'aria-current="true"' : ''} aria-label="${esc(tr(getEx(x.ex).name))}, ${tr('{n} of {m} sets', { n: d, m: x.sets.length })}">${d === x.sets.length ? tick : i + 1}</button>`; }).join('')}</nav>`;
  const undo = a.last && a.items[a.last.i]?.sets[a.last.s]?.done ? `<button class="pill undo" data-a="run-back">${icon('undo')}${tr('Undo')}</button>` : '';
  if (n === all && !a.look) return `${top}${nav}<section class="rcard end">${ring('check', 1, 1)}<h1>${tr('All sets done')}</h1><p>${tr('Finish, or tap a number to add a set.')}</p>${undo}</section><button class="btn go cta" data-a="run-finish">${tr('Finish workout')}</button>`;
  const partner = a.circuit ? tr('Round {n}', { n: si + 1 }) : it.ss ? tr('Superset with next') : a.items[a.cur - 1]?.ss ? tr('Superset') : '';
  const spin = (k, val, unit, list) => `<div class="rstep">${wheel({ name: k, list, value: val, label: tr(unit), attrs: `data-l="run-val" data-c="run-val" data-k="${k}"`, cls: 'run' })}<span>${tr(unit)}</span></div>`, bare = !it.load && NOLOAD.test(e.equip) && !it.sets.some((x) => x.kg);
  return `${top}${nav}
    <section class="rcard"><a class="rfig" href="#/gym/x/${encodeURIComponent(e.id)}" aria-label="${tr('How to do it')}">${state.ex.photos[e.id] ? photoSlot(e.id) : hasFigure(e.fig) ? `<gym-move play fig="${e.fig}" group="${e.group}" aria-hidden="true"></gym-move>` : icon('gym')}</a>
      <div class="rname"><div class="rhead"><h1>${esc(tr(e.name))}</h1>${ib('more', 'More for this exercise', 'run-more')}</div><p><b>${it.sets.length} × ${esc(words(it.target))}</b>${partner ? ` · ${partner}` : ''}</p><p>${last ? tr('Last: {d}', { d: esc(setsText(last.sets)) }) : tr('Not done before')}</p>${note ? `<p class="rnote">${icon('edit')}${esc(note)}</p>` : ''}</div></section>
    <nav class="ract">${undo}${prev ? `<button class="pill again" data-a="run-again" aria-label="${tr('Once more')}: ${esc(prev)}">${icon('back')}<span>${tr('Once more')}</span></button>` : ''}<button class="pill" data-a="run-later">${tr('Later')}</button><button class="pill" data-a="run-swap">${tr('Swap')}</button></nav>
    <div class="rsets"><div>${it.sets.map((x, i) => `<button data-a="run-set" data-s="${i}" class="${x.done ? 'dn' : ''}" ${i === si ? 'aria-current="true"' : ''} aria-label="${tr('Set {n}', { n: i + 1 })}${x.done ? `, ${tr('done')}` : ''}">${x.done ? `${icon(x.pr ? 'trophy' : 'check')}${x.kg ? `${kg(x.kg)}×` : ''}${x.reps ?? ''}` : tr('Set {n}', { n: i + 1 })}</button>`).join('')}</div><button class="pm" data-a="run-delset" ${it.sets.length > 1 && T.isOpen(it) ? '' : 'disabled'} aria-label="${tr('One set less')}">${icon('minus')}</button><button class="pm" data-a="run-addset" ${it.sets.length < 12 ? '' : 'disabled'} aria-label="${tr('Add a set')}">${icon('plus')}</button></div>
    <div class="rval ${bare ? 'bare' : ''}">${bare ? `<button class="rstep load" data-a="run-load">${icon('plus')}<span>${tr('kg')}</span></button>` : spin('kg', s.kg, twoOf(it.ex) ? 'kg each' : 'kg', range(0, Math.max(100, stepOf(it.ex) * 120), stepOf(it.ex)))}${time ? `<div class="rstep hold"><b data-hold>${a.hold ? '' : s.reps || L.repRange(it.target).lo}</b><span>${tr(a.hold ? 'holding' : 'sec')}</span></div>` : spin('reps', s.reps, 'reps', range(1, 60))}</div>
    ${barFor(it.ex) && !bare ? `<p class="rplates" data-plates>${platesText(it.ex, s.kg)}</p>` : ''}
    ${restBox(a, it)}
    ${s.done ? `<div class="btns cta2"><button class="btn ghost" data-a="run-undo">${tr('Undo set')}</button><button class="btn go" data-a="run-next">${tr(n === all ? 'Done' : 'Next set')}</button></div>` : time && !a.hold ? `<div class="btns cta2"><button class="btn ghost" data-a="run-done">${tr('Done')}</button><button class="btn go" data-a="run-hold">${icon('play')} ${tr('Start {n} s', { n: r.lo })}</button></div>` : `<button class="btn go cta" data-a="run-done">${icon('check')} ${time ? tr('Stop') : tr('Set {n} done', { n: si + 1 })}</button>`}`;
}
/** What follows the set you are at: another exercise, the next set, or nothing. */
function upNext(a) {
  const { it, si, s, e } = here(); if (s.done) return null; s.done = true; const n = T.nextItem(a, a.cur); s.done = false;
  if (n < 0) return { text: tr('That is the last set') };
  return n === a.cur ? { e, text: tr('Set {n}', { n: Math.min(it.sets.length, si + 2) }) } : { e: getEx(a.items[n].ex), text: tr(getEx(a.items[n].ex).name) };
}
/** The strip above the big button: the rest countdown, or a tip for the weight. */
function restBox(a, it) {
  const t = state.timers.find((x) => x.id === 'rest');
  if (!t) {
    const tip = it && !T.doneSets(it) && !(it.why === 'new' && NOLOAD.test(getEx(it.ex).equip)) ? WHY[it.why]?.(it) : '', next = upNext(a);
    return `<div class="rrest" data-rest="">${tip ? `<p>${icon(it.why === 'up' ? 'up' : 'scale')}${esc(tip)}</p>` : ''}${!next ? '' : tip || !next.e ? `<p class="rnext">${next.e ? `<span>${tr('Next')}</span>` : ''}<b>${esc(next.text)}</b></p>` : `<div class="rthen">${thumb(next.e)}<span><small>${tr('Next')}</small><b>${esc(next.text)}</b></span></div>`}</div>`;
  }
  const q = a.rated && a.items[a.rated.i]?.sets[a.rated.s];
  return `<div class="rrest on" data-rest="1"><div class="rt"><b data-left></b><span>${t.label === 'Rest' && a.moved ? tr('Rest, then this') : esc(tr(t.label))}</span><button data-a="rest-add" data-by="-15" aria-label="${tr('15 seconds less')}">−15</button><button data-a="rest-add" data-by="15" aria-label="${tr('15 seconds more')}">+15</button><button data-a="rest-skip">${tr('Skip')}</button></div><span class="bar"><i data-restbar></i></span>
    ${q ? `<div class="rir"><span>${tr('Reps left?')}</span>${[0, 1, 2, 3, 4].map((v) => `<button data-a="run-rir" data-v="${v}" aria-pressed="${q.rir === v}">${v === 4 ? '4+' : v}</button>`).join('')}</div>` : ''}</div>`;
}
/** Twice a second: clock, rest and hold numbers, without redrawing buttons under your thumb. */
onTick(() => {
  const a = act(), $ = (q) => document.querySelector(`#app ${q}`), clock = $('[data-clock]'); if (!a || !clock) return;
  clock.textContent = mmss(T.trained(a, Date.now()) / 1000);
  const box = $('[data-rest]'), t = state.timers.find((x) => x.id === 'rest');
  if (box && !!box.dataset.rest !== !!t) box.outerHTML = restBox(a, here().it);
  if (t && $('[data-left]')) { const left = Math.ceil((t.end - Date.now()) / 1000); $('[data-left]').textContent = left > 0 ? mmss(left) : tr('Go!'); $('[data-restbar]').style.width = `${Math.max(0, Math.min(100, (100 * (t.end - Date.now())) / (t.sec * 1000)))}%`; }
  if (a.hold && $('[data-hold]')) { const s = Math.floor((Date.now() - a.hold) / 1000); $('[data-hold]').textContent = s; $('[data-hold]').classList.toggle('ok', s >= L.repRange(here().it.target).lo); }
});

/** Pause stops the clock. Your muscles rest anyway, so the rest countdown goes on, only silently; a warm-up waits. */
actions['run-pause'] = () => {
  const a = act(), now = Date.now();
  if (!a.paused) { a.paused = now; a.held = state.timers.find((x) => x.id === 'rest'); delete a.hold; dropTimer('rest'); return commit(); }
  if (a.held && a.held.label !== 'Rest') a.held.end += now - a.paused;
  if (a.held?.end > now) state.timers.push(a.held); else a.rated = null;
  (a.breaks ||= []).push([a.paused, now]); delete a.paused; delete a.held; commit();
};

/* ---------- numbers ---------- */
function setVal(k, v) {
  const { it, si, s } = here(); s[k] = v;
  if (k === 'kg') it.sets.forEach((x, i) => { if (i > si && !x.done) x.kg = v; }); // later sets follow
  if (s.done) markRecord(it, s);
  const p = document.querySelector('#app [data-plates]'); if (p) p.textContent = platesText(it.ex, s.kg);
}
inputs['run-val'] = (el) => setVal(el.dataset.k, num(el.value));
changes['run-val'] = save;

/* ---------- sets ---------- */
const markRecord = (it, s) => { const earlier = act().items.filter((x) => x.ex === it.ex).map((x) => ({ sets: x.sets.filter((y) => y !== s && y.done) })), pr = T.record(T.best(historyOf(it.ex)) && T.best([...historyOf(it.ex), ...earlier]), s); if (pr) s.pr = pr; else delete s.pr; return pr; };
actions['run-done'] = () => {
  const { a, it, s, e } = here();
  if (isTime(it)) { if (a.hold) s.reps = Math.max(1, Math.round((Date.now() - a.hold) / 1000)); else s.reps ||= L.repRange(it.target).lo; delete a.hold; }
  if (!s.reps) return toast('Enter your reps first');
  s.done = true; s.at = Date.now(); a.later = a.later.filter((i) => i !== a.cur); const pr = markRecord(it, s);
  a.last = { i: a.cur, s: it.sets.indexOf(s) }; a.look = false;
  a.rated = isTime(it) ? null : { ...a.last };
  const next = T.nextItem(a, a.cur), sec = T.restAfter(a, a.cur, next);
  if (sec) startTimer('Rest', sec, 'rest'); else { dropTimer('rest'); a.rated = null; }
  a.moved = next >= 0 && next !== a.cur; if (next >= 0) { a.prev = a.cur; a.cur = next; } a.set = null; commit();
  if (pr) toast(`${tr(`${pr === 'Longest' ? 'Most reps' : pr} ever`)}: ${tr(e.name)}`); else if (next >= 0 && next === a.prev && a.items.length > 1 && T.nextItem(a, a.cur, true) === a.cur) toast('Last exercise');
};
actions['run-hold'] = () => { act().hold = Date.now(); dropTimer('rest'); commit(); };
actions['run-set'] = (d) => { const a = act(); a.set = +d.s; delete a.hold; commit(); };
actions['run-next'] = () => { const a = act(); a.set = null; a.look = false; if (!T.isOpen(a.items[a.cur])) { const n = T.nextItem(a, a.cur); if (n >= 0) a.cur = n; } commit(); };
/** Takes back the set you just confirmed, wherever you are now. */
actions['run-back'] = () => {
  const a = act(), u = a.last, s = u && a.items[u.i]?.sets[u.s]; a.last = null; if (!s?.done) return commit();
  s.done = false; delete s.pr; delete s.rir; delete s.at; go(u.i); a.set = u.s; a.prev = undefined; a.rated = null; a.look = false; dropTimer('rest'); commit(); toast(tr('Set {n} is open again', { n: u.s + 1 }));
};
/** One set less: the last one that is not done yet. */
actions['run-delset'] = () => {
  const { a, it } = here(), i = it.sets.findLastIndex((s) => !s.done); if (i < 0 || it.sets.length < 2) return;
  it.sets.splice(i, 1); if (a.last?.i === a.cur && a.last.s > i) a.last.s--; if (a.rated?.i === a.cur && a.rated.s > i) a.rated.s--; a.set = null; delete a.hold;
  if (!T.isOpen(it)) { const n = T.nextItem(a, a.cur); if (n >= 0) go(n); } commit();
};
actions['run-load'] = () => { here().it.load = true; commit(); };
actions['run-undo'] = () => { const { a, s } = here(); s.done = false; delete s.pr; delete s.rir; delete s.at; a.rated = null; dropTimer('rest'); commit(); };
actions['run-addset'] = () => { const { a, it } = here(), l = it.sets.at(-1); if (it.sets.length >= 12) return; it.sets.push({ kg: l.kg, reps: isTime(it) ? null : l.reps, done: false }); a.set = null; a.look = false; commit(); };
actions['run-rir'] = (d) => { const a = act(), q = a.items[a.rated.i].sets[a.rated.s]; q.rir = q.rir === +d.v ? undefined : +d.v; commit(); };
actions['rest-add'] = (d) => { const t = state.timers.find((x) => x.id === 'rest'); if (t) { t.end = Math.max(Date.now(), t.end) + +d.by * 1000; t.sec = Math.max(t.sec, (t.end - Date.now()) / 1000); delete t.rang; commit(); } };
actions['rest-skip'] = () => { dropTimer('rest'); act().rated = null; commit(); };

/* ---------- moving around: any order, machine taken, once more ---------- */
function go(i) { const a = act(); if (a.cur !== i) a.prev = a.cur; a.cur = i; a.set = null; delete a.hold; }
actions['run-go'] = (d) => { const a = act(), [n, all] = counts(a); go(+d.i); a.look = n === all; // everything done: look at this one, to add or take back a set
  if (document.getElementById('sheet').open) actions['close-sheet'](); commit(); };
actions['run-again'] = () => {
  const a = act(), i = a.prev; go(i); a.moved = false;
  const t = state.timers.find((x) => x.id === 'rest'), last = Math.max(0, ...a.items[i].sets.map((s) => s.at || 0)), need = Math.max(a.rest[0], 90); // the same muscles need more rest than a change of exercise
  if (t) { t.end = Math.max(t.end, last + need * 1000); t.sec = need; t.label = 'Rest'; }
  commit();
};
actions['run-later'] = () => {
  const a = act(), from = a.cur, n = T.nextItem(a, from, true); if (n === from) return toast('Nothing else is left');
  a.later = [...a.later.filter((i) => i !== from), from]; go(n); a.prev = undefined; commit(); toast(tr('{x} comes back later', { x: tr(getEx(a.items[from].ex).name) }));
};
/** Other exercises for the same muscle, on other equipment first, because this machine is taken. */
function options(it) {
  const e = getEx(it.ex), used = new Set(act().items.map((x) => x.ex)), kind = (x) => x.equip.split(',')[0].toLowerCase().replace(/s$/, '').replace('light ', '');
  return [...Object.keys(state.ex.custom), ...Object.keys(EXERCISES)].map(getEx).filter((x) => x.group === e.group && !used.has(x.id)).map((x) => ({ x, h: historyOf(x.id).length }))
    .sort((p, q) => (kind(p.x) === kind(e)) - (kind(q.x) === kind(e)) || q.h - p.h || tr(p.x.name).localeCompare(tr(q.x.name), locale())).map((o) => o.x);
}
const pickRow = (x, a, data = '') => `<div class="row"><button type="button" class="hit" data-a="${a}" data-x="${esc(x.id)}" ${data}>${thumb(x)}<span class="txt"><span class="t">${esc(tr(x.name))}</span><span class="s">${esc(gear(x.equip))}</span></span></button></div>`;
actions['run-swap'] = () => { const { it, e } = here(), l = options(it); sheet(`<h2>${tr('Instead of {x}', { x: esc(tr(e.name)) })}</h2><p class="nu">${tr('Same muscle, only for today.')}</p>${l.map((x) => pickRow(x, 'run-swap-to')).join('') || `<p>${tr('No other exercise for this muscle.')}</p>`}`); };
actions['run-swap-to'] = (d) => {
  const { a, it } = here(), left = it.sets.filter((s) => !s.done).length || 1, plank = PLANK.test(getEx(d.x).name), target = plank ? (isTime(it) ? it.target : '45–60s') : isTime(it) ? '15–20' : it.target, fresh = makeItem(d.x, target, left, it.ss);
  if (T.doneSets(it)) { // keep what was done, and do the open sets on the new exercise
    it.sets = it.sets.filter((s) => s.done); it.ss = false; a.items.splice(a.cur + 1, 0, fresh); a.later = a.later.map((i) => (i > a.cur ? i + 1 : i)); if (a.rated?.i > a.cur) a.rated.i++; a.cur++;
  } else a.items[a.cur] = fresh;
  a.prev = undefined; a.last = null; a.set = null; delete a.hold; a.later = a.later.filter((i) => i !== a.cur); actions['close-sheet'](); commit();
};
actions['run-list'] = () => {
  const a = act();
  sheet(`<h2>${esc(tr(a.focus))}</h2>${a.items.map((it, i) => { const e = getEx(it.ex), d = T.doneSets(it); return `<div class="row ${d === it.sets.length ? 'on' : ''} ${i === a.cur ? 'cur' : ''}"><button type="button" class="hit" data-a="run-go" data-i="${i}">${thumb(e)}<span class="txt"><span class="t">${esc(tr(e.name))}</span><span class="s">${d ? esc(setsText(it.sets)) : a.later.includes(i) ? tr('Later') : esc(words(it.target))}</span></span><span class="q">${d === it.sets.length ? icon('check') : ''}${d}/${it.sets.length}</span></button></div>`; }).join('')}
    <div class="btns"><button type="button" class="btn ghost" data-a="run-add">${icon('plus')} ${tr('Exercise')}</button><button type="button" class="btn ghost" data-a="run-warm5">${icon('clock')} ${tr('Warm-up 5 min')}</button></div><button type="button" class="btn text danger" data-a="run-cancel">${tr('Cancel workout')}</button>`);
};
actions['run-warm5'] = () => { act().rated = null; startTimer('Warm-up', 300, 'rest'); actions['close-sheet'](); commit(); };
actions['run-add'] = () => pickEx({ title: tr('Add exercise'), done: (x) => actions['run-add-it']({ x }) });
actions['run-add-it'] = (d) => { const a = act(), plank = PLANK.test(getEx(d.x).name), like = a.items.find((i) => !isTime(i)); a.items.push(makeItem(d.x, plank ? '45–60s' : like?.target || '9–11', like?.sets.length || 3)); go(a.items.length - 1); actions['close-sheet'](); commit(); };
actions['run-more'] = () => {
  const { it, s, e } = here(), bar = T.barOf(e.equip), w = it.sets[0].kg || s.kg, warm = w ? T.warmups(w, barFor(it.ex), stepOf(it.ex)) : [];
  sheet(`<h2>${esc(tr(e.name))}</h2>${warm.length ? `<h3>${tr('Warm-up sets')}</h3><table>${warm.map((x) => `<tr><td><b>${kg(x.kg)} ${tr('kg')} × ${x.reps}</b></td><td>${esc(platesText(it.ex, x.kg))}</td></tr>`).join('')}</table>` : `<p class="nu">${tr('Enter a weight to see warm-up sets.')}</p>`}
    <div class="two2">${wheelField('Weight step, kg', wheel({ name: 'step', list: [0.5, 1, 1.25, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 9, 10, 12.5, 15, 20], value: stepOf(it.ex), label: tr('Weight step, kg'), cls: 'low' }))}${bar ? wheelField('Empty bar, kg', wheel({ name: 'bar', list: range(0, 30, 0.5), value: barFor(it.ex), label: tr('Empty bar, kg'), cls: 'low' })) : ''}</div>${field('My note', 'note', state.ex.notes[it.ex] || '', `placeholder="${tr('Seat 4, narrow grip')}" autocomplete="off"`)}
    <button class="btn">${tr('Save')}</button><button type="button" class="btn text danger" data-a="run-drop">${tr('Leave out today')}</button>`, (f) => {
    const step = num(f.step), b = num(f.bar ?? ''); if (!(step > 0 && step <= 50) || (bar && !(b >= 0 && b <= 60))) { toast('Check that number'); return false; }
    state.gym.steps[it.ex] = step; if (bar) state.gym.bars[it.ex] = b; if (f.note.trim()) state.ex.notes[it.ex] = f.note.trim(); else delete state.ex.notes[it.ex];
  });
};
actions['run-drop'] = () => {
  const { a, it } = here(); if (a.items.length < 2) return toast('This is the only exercise');
  if (T.doneSets(it)) it.sets = it.sets.filter((s) => s.done); else { if (a.items[a.cur - 1]) a.items[a.cur - 1].ss = a.items[a.cur - 1].ss && it.ss; a.items.splice(a.cur, 1); a.later = a.later.filter((i) => i !== a.cur).map((i) => (i > a.cur ? i - 1 : i)); a.cur = Math.min(a.cur, a.items.length - 1); a.rated = null; }
  a.last = null; a.prev = undefined; a.set = null; if (!T.isOpen(a.items[a.cur])) { const n = T.nextItem(a, a.cur); if (n >= 0) a.cur = n; } actions['close-sheet'](); commit();
};

/* ---------- the end ---------- */
actions['run-finish'] = () => {
  const a = act(), [n, all] = counts(a); if (!n) return actions['run-cancel']();
  const end = () => {
    const last = Math.max(...a.items.flatMap((i) => i.sets.map((s) => s.at || 0))), id = uid(), items = a.items.filter((i) => T.doneSets(i)).map(({ ex, target, sets }) => ({ ex, target, name: getEx(ex).name, sets: sets.map(({ kg: w, reps, done, rir, pr }) => ({ kg: w, reps: done ? reps : null, done, ...(rir === undefined ? {} : { rir }), ...(pr ? { pr } : {}) })) }));
    g().log.push({ id, date: a.date, program: a.program, programName: a.programName, w: a.w, name: a.name, focus: a.focus, week: a.week, min: last > a.t0 ? Math.max(1, Math.round(T.trained(a, last) / 60000)) : 0, items });
    g().active = null; dropTimer('rest'); if (a.program === g().program) advance(); location.hash = `#/gym/log/${id}`;
  };
  if (n < all) confirmSheet('Finish now?', tr('{n} of {m} sets are not done.', { n: all - n, m: all }), 'Finish', end, 'Keep training', `<button type="button" class="btn text danger" data-a="run-cancel">${tr('Cancel workout')}</button>`); else { end(); commit(); }
};
actions['run-cancel'] = () => { const [n] = counts(act()); confirmSheet('Cancel workout?', n ? tr('{n} done {n:set/sets} will be deleted.', { n }) : 'Nothing is done yet.', 'Cancel workout', () => { g().active = null; dropTimer('rest'); location.hash = '#/gym'; }, 'Keep training'); };

/** One finished workout: the summary after training, and later its page in the history. */
export function viewLog(id) {
  const x = g().log.find((l) => l.id === id); if (!x) return head('Not found', { back: '#/gym/history' });
  const at = g().log.indexOf(x), before = g().log.slice(0, at).reverse().find((l) => l.program === x.program && l.name === x.name), v = T.volume(x.items, twoOf), old = before ? T.volume(before.items, twoOf) : 0, change = old && v ? Math.round((100 * (v - old)) / old) : null;
  const sets = x.items.reduce((s, i) => s + T.doneSets(i), 0), prs = x.items.flatMap((i) => i.sets.filter((s) => s.pr).map((s) => ({ i, s }))), nf = (n) => n.toLocaleString(locale());
  const cell = (ic, b, t, small = '') => `<div class="stat">${icon(ic)}<b>${b}</b><span>${tr(t)}</span>${small ? `<small>${small}</small>` : ''}</div>`;
  return head(esc(tr(x.focus)), { back: '#/gym/history', sub: `${upper(fmtDay(x.date))}, ${esc(tr(x.programName || ''))}` }) + `<section class="stats">${cell('clock', x.min ? `${x.min} ${tr('min')}` : '–', 'time')}${cell('check', sets, 'sets')}${cell('gym', v ? `${nf(v)} ${tr('kg')}` : '–', 'lifted in total', change === null ? '' : tr('{a}% on last time', { a: `${change > 0 ? '+' : change < 0 ? '−' : ''}${Math.abs(change)}` }))}${cell('trophy', prs.length, prs.length === 1 ? 'record' : 'records')}</section>
    ${prs.length ? `<section class="list"><h2>${icon('trophy')}${tr('Records')}</h2>${prs.map(({ i, s }) => `<div class="row"><span class="t">${esc(tr(i.name))}</span><span class="q">${s.kg ? `${kg(s.kg)} ${tr('kg')} × ` : ''}${s.reps}</span></div>`).join('')}</section>` : ''}
    <section class="list"><h2>${tr('Exercises')}</h2>${x.items.map((i) => `<a class="row link ex" href="#/gym/x/${encodeURIComponent(i.ex)}">${thumb(getEx(i.ex))}<span class="txt"><span class="t">${esc(tr(i.name))}</span><span class="s">${esc(setsText(i.sets)) || '–'}</span></span></a>`).join('')}</section>
    <label class="fld"><span>${tr('Note')}</span><input data-c="log-note" data-k="${x.id}" value="${esc(x.note || '')}" placeholder="${tr('How did it go?')}" autocomplete="off"></label><button class="btn text danger wide" data-a="log-del" data-id="${x.id}">${tr('Delete workout')}</button>`;
}
changes['log-note'] = (el) => { const x = g().log.find((l) => l.id === el.dataset.k); if (x) { x.note = el.value.trim(); save(); } };

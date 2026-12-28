// The workout screen: one exercise at a time, everything on one screen, in any order.
import { state, save } from './store.js';
import * as L from './logic.js';
import * as T from './training.js';
import { EXERCISES, GROUPS, LOWER } from './data-gym.js';
import { hasFigure } from './figures.js';
import { actions, changes, commit, confirmSheet, dropTimer, esc, field, fmtDay, head, ib, icon, kg, num, onTick, pic, ring, sheet, startTimer, tick, tile, toast, today, uid } from './ui.js';
import { advance, getEx, getProgram, photoSlot, setsText, thumb } from './views-gym.js';

const g = () => state.gym, act = () => state.gym.active;
export const historyOf = (ex, log = state.gym.log) => log.flatMap((x) => x.items.filter((i) => i.ex === ex && i.sets.some((s) => s.done)).map((i) => ({ ...i, date: x.date }))).reverse();
export const stepOf = (ex) => state.gym.steps[ex] || T.stepFor(getEx(ex).equip);
export const barFor = (ex) => state.gym.bars[ex] ?? T.barOf(getEx(ex).equip);
export const twoOf = (ex) => /Dumbbells/.test(getEx(ex).equip);
const isTime = (it) => it.target.endsWith('s');
const words = (t) => (t.endsWith('s') ? `${t.slice(0, -1)} sec` : `${t} reps`);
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
  const bar = barFor(ex); if (!bar || !w) return ''; if (w < bar) return `Bar alone is ${bar} kg`;
  const p = T.plates(w, bar); return p.list.length ? `Each side: ${p.list.join(' + ')}${p.off ? `, ${p.off} kg missing` : ''}` : p.off ? 'No plates that small' : 'Bar only';
};
const WHY = {
  new: () => 'First time: pick a weight that leaves about 3 reps in you.', up: (it) => `+${kg(it.diff)} kg: you did every rep last time.`, down: (it) => `${kg(Math.abs(it.diff))} kg lighter: last time was too heavy.`,
  est: () => 'Weight worked out for today’s rep range.', same: () => '',
};
export function viewRun() {
  const a = act(); if (!a) return head('No workout', { back: '#/gym' });
  a.later ||= []; a.t0 ||= Date.now();
  const { it, si, s, e } = here(), [n, all] = counts(a), last = historyOf(it.ex)[0], r = L.repRange(it.target), time = isTime(it), note = state.ex.notes[it.ex], prev = a.prev !== undefined && a.prev !== a.cur && a.items[a.prev] && T.isOpen(a.items[a.prev]) ? getEx(a.items[a.prev].ex).name : '';
  const top = `<header class="rtop"><a class="ib" href="#/gym" aria-label="Leave, the workout stays open">${icon('down')}</a><b data-clock></b><span>${n}/${all} sets</span><button class="btn small ${n === all ? '' : 'ghost'}" data-a="run-finish">Finish</button>${ib('list', 'All exercises', 'run-list')}</header>`;
  const nav = `<nav class="rnav">${a.items.map((x, i) => { const d = T.doneSets(x); return `<button data-a="run-go" data-i="${i}" class="${d === x.sets.length ? 'dn' : d ? 'pt' : ''} ${x.ss ? 'ln' : ''}" ${i === a.cur ? 'aria-current="true"' : ''} aria-label="${esc(getEx(x.ex).name)}, ${d} of ${x.sets.length} sets">${d === x.sets.length ? tick : i + 1}</button>`; }).join('')}</nav>`;
  if (n === all) return `${top}${nav}<section class="rcard end"><span class="ring full">${icon('check')}</span><h1>All sets done</h1><p>Finish, or tap a number to add a set.</p></section>${restBox(a)}<button class="btn cta" data-a="run-finish">Finish workout</button>`;
  const partner = a.circuit ? `Round ${si + 1}` : it.ss ? 'Superset with next' : a.items[a.cur - 1]?.ss ? 'Superset' : '';
  const step = (k, val, unit, by) => `<div class="rstep"><button data-a="run-step" data-k="${k}" data-by="-${by}" aria-label="Less ${unit}">${icon('minus')}</button><label><input data-c="run-val" data-k="${k}" inputmode="decimal" autocomplete="off" value="${val ?? ''}" placeholder="–" aria-label="${unit}"><span>${unit}</span></label><button data-a="run-step" data-k="${k}" data-by="${by}" aria-label="More ${unit}">${icon('plus')}</button></div>`;
  return `${top}${nav}
    <section class="rcard"><a class="rfig" href="#/gym/x/${encodeURIComponent(e.id)}" aria-label="How to do it">${state.ex.photos[e.id] ? photoSlot(e.id) : hasFigure(e.fig) ? `<gym-move play fig="${e.fig}" group="${e.group}" aria-hidden="true"></gym-move>` : icon('gym')}</a>
      <div class="rname"><h1>${esc(e.name)}</h1><p><b>${it.sets.length} × ${esc(words(it.target))}</b>${partner ? ` · ${partner}` : ''}</p><p>${last ? `Last: ${esc(setsText(last.sets))}` : 'Not done before'}</p>${note ? `<p class="rnote">${icon('edit')}${esc(note)}</p>` : ''}</div></section>
    <nav class="ract">${prev ? `<button class="pill again" data-a="run-again" aria-label="Once more: ${esc(prev)}">${icon('back')}<span>Once more</span></button>` : ''}<button class="pill" data-a="run-later">Later</button><button class="pill" data-a="run-swap">Swap</button>${ib('more', 'More for this exercise', 'run-more')}</nav>
    <div class="rsets">${it.sets.map((x, i) => `<button data-a="run-set" data-s="${i}" class="${x.done ? 'dn' : ''}" ${i === si ? 'aria-current="true"' : ''} aria-label="Set ${i + 1}${x.done ? ', done' : ''}">${x.done ? `${x.pr ? icon('trophy') : ''}${x.kg ? `${kg(x.kg)}×` : ''}${x.reps ?? ''}` : `Set ${i + 1}`}</button>`).join('')}<button class="plus" data-a="run-addset" aria-label="Add a set">${icon('plus')}</button></div>
    <div class="rval">${step('kg', s.kg, twoOf(it.ex) ? 'kg each' : 'kg', stepOf(it.ex))}${time ? `<div class="rstep hold"><b data-hold>${a.hold ? '' : s.reps || L.repRange(it.target).lo}</b><span>${a.hold ? 'holding' : 'sec'}</span></div>` : step('reps', s.reps, 'reps', 1)}</div>
    <p class="rplates" data-plates>${platesText(it.ex, s.kg)}</p>
    ${restBox(a, it)}
    ${s.done ? `<div class="btns cta2"><button class="btn ghost" data-a="run-undo">Undo set</button><button class="btn" data-a="run-next">Next set</button></div>` : time && !a.hold ? `<div class="btns cta2"><button class="btn ghost" data-a="run-done">Done</button><button class="btn" data-a="run-hold">${icon('play')} Start ${r.lo} s</button></div>` : `<button class="btn cta" data-a="run-done">${icon('check')} ${time ? 'Stop' : `Set ${si + 1} done`}</button>`}`;
}
/** The strip above the big button: the rest countdown, or a tip for the weight. */
function restBox(a, it) {
  const t = state.timers.find((x) => x.id === 'rest');
  if (!t) { const tip = it && !T.doneSets(it) ? WHY[it.why]?.(it) : ''; return `<div class="rrest" data-rest="">${tip ? `<p>${icon(it.why === 'up' ? 'up' : 'scale')}${esc(tip)}</p>` : ''}</div>`; }
  const q = a.rated && a.items[a.rated.i]?.sets[a.rated.s];
  return `<div class="rrest on" data-rest="1"><div class="rt"><b data-left></b><span>${t.label === 'Rest' && a.moved ? 'Rest, then this' : esc(t.label)}</span><button data-a="rest-add" data-by="-15" aria-label="15 seconds less">−15</button><button data-a="rest-add" data-by="15" aria-label="15 seconds more">+15</button><button data-a="rest-skip">Skip</button></div><span class="bar"><i data-restbar></i></span>
    ${q ? `<div class="rir"><span>Reps left?</span>${[0, 1, 2, 3, 4].map((v) => `<button data-a="run-rir" data-v="${v}" aria-pressed="${q.rir === v}">${v === 4 ? '4+' : v}</button>`).join('')}</div>` : ''}</div>`;
}
/** Twice a second: clock, rest and hold numbers, without redrawing buttons under your thumb. */
onTick(() => {
  const a = act(), $ = (q) => document.querySelector(`#app ${q}`), clock = $('[data-clock]'); if (!a || !clock) return;
  clock.textContent = mmss((Date.now() - a.t0) / 1000);
  const box = $('[data-rest]'), t = state.timers.find((x) => x.id === 'rest');
  if (box && !!box.dataset.rest !== !!t) box.outerHTML = restBox(a, here().it);
  if (t && $('[data-left]')) { const left = Math.ceil((t.end - Date.now()) / 1000); $('[data-left]').textContent = left > 0 ? mmss(left) : 'Go!'; $('[data-restbar]').style.width = `${Math.max(0, Math.min(100, (100 * (t.end - Date.now())) / (t.sec * 1000)))}%`; }
  if (a.hold && $('[data-hold]')) { const s = Math.floor((Date.now() - a.hold) / 1000); $('[data-hold]').textContent = s; $('[data-hold]').classList.toggle('ok', s >= L.repRange(here().it.target).lo); }
});

/* ---------- numbers ---------- */
function setVal(k, v) {
  const { it, si, s } = here(); s[k] = v;
  if (k === 'kg') it.sets.forEach((x, i) => { if (i > si && !x.done) x.kg = v; }); // later sets follow
  if (s.done) markRecord(it, s);
  const p = document.querySelector('#app [data-plates]'); if (p) p.textContent = platesText(it.ex, s.kg); save();
}
actions['run-step'] = (d, el) => {
  const i = el.parentElement.querySelector('input'), by = +d.by, now = num(i.value) || 0, size = Math.abs(by);
  const v = Math.max(0, Math.round((d.k === 'kg' ? (by > 0 ? Math.floor(now / size + 1e-6) + 1 : Math.ceil(now / size - 1e-6) - 1) * size : now + by) * 100) / 100); // weights snap to the steps the gym has
  i.value = v; setVal(d.k, v);
};
changes['run-val'] = (el) => { const v = num(el.value); if (v !== null && (v < 0 || v > 1000)) { toast('Check that number'); el.value = here().s[el.dataset.k] ?? ''; return; } setVal(el.dataset.k, v); };

/* ---------- sets ---------- */
const markRecord = (it, s) => { const earlier = act().items.filter((x) => x.ex === it.ex).map((x) => ({ sets: x.sets.filter((y) => y !== s && y.done) })), pr = T.record(T.best(historyOf(it.ex)) && T.best([...historyOf(it.ex), ...earlier]), s); if (pr) s.pr = pr; else delete s.pr; return pr; };
actions['run-done'] = () => {
  const { a, it, s, e } = here();
  if (isTime(it)) { if (a.hold) s.reps = Math.max(1, Math.round((Date.now() - a.hold) / 1000)); else s.reps ||= L.repRange(it.target).lo; delete a.hold; }
  if (!s.reps) return toast('Enter your reps first');
  s.done = true; s.at = Date.now(); a.later = a.later.filter((i) => i !== a.cur); const pr = markRecord(it, s);
  a.rated = isTime(it) ? null : { i: a.cur, s: it.sets.indexOf(s) };
  const next = T.nextItem(a, a.cur), sec = T.restAfter(a, a.cur, next);
  if (sec) startTimer('Rest', sec, 'rest'); else { dropTimer('rest'); a.rated = null; }
  a.moved = next >= 0 && next !== a.cur; if (next >= 0) { a.prev = a.cur; a.cur = next; } a.set = null; commit();
  if (pr) toast(`${pr === 'Longest' ? 'Most reps' : pr} ever: ${e.name}`); else if (next >= 0 && next === a.prev && a.items.length > 1 && T.nextItem(a, a.cur, true) === a.cur) toast('Last exercise');
};
actions['run-hold'] = () => { act().hold = Date.now(); dropTimer('rest'); commit(); };
actions['run-set'] = (d) => { const a = act(); a.set = +d.s; delete a.hold; commit(); };
actions['run-next'] = () => { const a = act(); a.set = null; if (!T.isOpen(a.items[a.cur])) { const n = T.nextItem(a, a.cur); if (n >= 0) a.cur = n; } commit(); };
actions['run-undo'] = () => { const { a, s } = here(); s.done = false; delete s.pr; delete s.rir; delete s.at; a.rated = null; dropTimer('rest'); commit(); };
actions['run-addset'] = () => { const { a, it } = here(), l = it.sets.at(-1); if (it.sets.length >= 12) return; it.sets.push({ kg: l.kg, reps: isTime(it) ? null : l.reps, done: false }); a.set = null; commit(); };
actions['run-rir'] = (d) => { const a = act(), q = a.items[a.rated.i].sets[a.rated.s]; q.rir = q.rir === +d.v ? undefined : +d.v; commit(); };
actions['rest-add'] = (d) => { const t = state.timers.find((x) => x.id === 'rest'); if (t) { t.end = Math.max(Date.now(), t.end) + +d.by * 1000; t.sec = Math.max(t.sec, (t.end - Date.now()) / 1000); delete t.rang; commit(); } };
actions['rest-skip'] = () => { dropTimer('rest'); act().rated = null; commit(); };

/* ---------- moving around: any order, machine taken, once more ---------- */
function go(i) { const a = act(); if (a.cur !== i) a.prev = a.cur; a.cur = i; a.set = null; delete a.hold; }
actions['run-go'] = (d) => { go(+d.i); if (document.getElementById('sheet').open) actions['close-sheet'](); commit(); };
actions['run-again'] = () => {
  const a = act(), i = a.prev; go(i); a.moved = false;
  const t = state.timers.find((x) => x.id === 'rest'), last = Math.max(0, ...a.items[i].sets.map((s) => s.at || 0)), need = Math.max(a.rest[0], 90); // the same muscles need more rest than a change of exercise
  if (t) { t.end = Math.max(t.end, last + need * 1000); t.sec = need; t.label = 'Rest'; }
  commit();
};
actions['run-later'] = () => {
  const a = act(), from = a.cur, n = T.nextItem(a, from, true); if (n === from) return toast('Nothing else is left');
  a.later = [...a.later.filter((i) => i !== from), from]; go(n); a.prev = undefined; commit(); toast(`${getEx(a.items[from].ex).name} comes back later`);
};
/** Other exercises for the same muscle, on other equipment first, because this machine is taken. */
function options(it) {
  const e = getEx(it.ex), used = new Set(act().items.map((x) => x.ex)), kind = (x) => x.equip.split(',')[0].toLowerCase().replace(/s$/, '').replace('light ', '');
  return [...Object.keys(state.ex.custom), ...Object.keys(EXERCISES)].map(getEx).filter((x) => x.group === e.group && !used.has(x.id)).map((x) => ({ x, h: historyOf(x.id).length }))
    .sort((p, q) => (kind(p.x) === kind(e)) - (kind(q.x) === kind(e)) || q.h - p.h || p.x.name.localeCompare(q.x.name)).map((o) => o.x);
}
const pickRow = (x, a, data = '') => `<div class="row"><button type="button" class="hit" data-a="${a}" data-x="${esc(x.id)}" ${data}>${thumb(x)}<span class="txt"><span class="t">${esc(x.name)}</span><span class="s">${esc(x.equip)}</span></span></button></div>`;
actions['run-swap'] = () => { const { it, e } = here(), l = options(it); sheet(`<h2>Instead of ${esc(e.name)}</h2><p class="nu">Same muscle, only for today.</p>${l.map((x) => pickRow(x, 'run-swap-to')).join('') || '<p>No other exercise for this muscle.</p>'}`); };
actions['run-swap-to'] = (d) => {
  const { a, it } = here(), left = it.sets.filter((s) => !s.done).length || 1, plank = getEx(d.x).name.toLowerCase().includes('plank'), target = plank ? (isTime(it) ? it.target : '45–60s') : isTime(it) ? '15–20' : it.target, fresh = makeItem(d.x, target, left, it.ss);
  if (T.doneSets(it)) { // keep what was done, and do the open sets on the new exercise
    it.sets = it.sets.filter((s) => s.done); it.ss = false; a.items.splice(a.cur + 1, 0, fresh); a.later = a.later.map((i) => (i > a.cur ? i + 1 : i)); if (a.rated?.i > a.cur) a.rated.i++; a.cur++;
  } else a.items[a.cur] = fresh;
  a.prev = undefined; a.set = null; delete a.hold; a.later = a.later.filter((i) => i !== a.cur); actions['close-sheet'](); commit();
};
actions['run-list'] = () => {
  const a = act();
  sheet(`<h2>${esc(a.focus)}</h2>${a.items.map((it, i) => { const e = getEx(it.ex), d = T.doneSets(it); return `<div class="row ${d === it.sets.length ? 'on' : ''}"><button type="button" class="hit" data-a="run-go" data-i="${i}">${thumb(e)}<span class="txt"><span class="t">${esc(e.name)}</span><span class="s">${d ? esc(setsText(it.sets)) : a.later.includes(i) ? 'Later' : esc(words(it.target))}</span></span><span class="q">${d}/${it.sets.length}</span></button></div>`; }).join('')}
    <div class="btns"><button type="button" class="btn ghost" data-a="run-add">${icon('plus')} Exercise</button><button type="button" class="btn ghost" data-a="run-warm5">${icon('clock')} Warm-up 5 min</button></div><button type="button" class="btn text danger" data-a="run-cancel">Discard workout</button>`);
};
actions['run-warm5'] = () => { act().rated = null; startTimer('Warm-up', 300, 'rest'); actions['close-sheet'](); commit(); };
actions['run-add'] = (d) => {
  const list = [...Object.keys(state.ex.custom), ...Object.keys(EXERCISES)].map(getEx), cur = d.g || GROUPS[0];
  sheet(`<h2>Add exercise</h2><nav class="chips">${GROUPS.map((x) => `<button type="button" class="pill" aria-pressed="${x === cur}" data-a="run-add" data-g="${x}">${x[0].toUpperCase() + x.slice(1)}</button>`).join('')}</nav>${list.filter((x) => x.group === cur).map((x) => pickRow(x, 'run-add-it')).join('')}`);
};
actions['run-add-it'] = (d) => { const a = act(), plank = /plank/i.test(getEx(d.x).name), like = a.items.find((i) => !isTime(i)); a.items.push(makeItem(d.x, plank ? '45–60s' : like?.target || '9–11', like?.sets.length || 3)); go(a.items.length - 1); actions['close-sheet'](); commit(); };
actions['run-more'] = () => {
  const { it, s, e } = here(), bar = T.barOf(e.equip), w = it.sets[0].kg || s.kg, warm = w ? T.warmups(w, barFor(it.ex), stepOf(it.ex)) : [];
  sheet(`<h2>${esc(e.name)}</h2>${warm.length ? `<h3>Warm-up sets</h3><table>${warm.map((x) => `<tr><td><b>${kg(x.kg)} kg × ${x.reps}</b></td><td>${esc(platesText(it.ex, x.kg))}</td></tr>`).join('')}</table>` : '<p class="nu">Enter a weight to see warm-up sets.</p>'}
    <div class="two2">${field('Weight step, kg', 'step', stepOf(it.ex), 'inputmode="decimal"')}${bar ? field('Empty bar, kg', 'bar', barFor(it.ex), 'inputmode="decimal"') : ''}</div>${field('My note', 'note', state.ex.notes[it.ex] || '', 'placeholder="Seat 4, narrow grip" autocomplete="off"')}
    <button class="btn">Save</button><button type="button" class="btn text danger" data-a="run-drop">Leave out today</button>`, (f) => {
    const step = num(f.step), b = num(f.bar ?? ''); if (!(step > 0 && step <= 50) || (bar && !(b >= 0 && b <= 60))) { toast('Check that number'); return false; }
    state.gym.steps[it.ex] = step; if (bar) state.gym.bars[it.ex] = b; if (f.note.trim()) state.ex.notes[it.ex] = f.note.trim(); else delete state.ex.notes[it.ex];
  });
};
actions['run-drop'] = () => {
  const { a, it } = here(); if (a.items.length < 2) return toast('This is the only exercise');
  if (T.doneSets(it)) it.sets = it.sets.filter((s) => s.done); else { if (a.items[a.cur - 1]) a.items[a.cur - 1].ss = a.items[a.cur - 1].ss && it.ss; a.items.splice(a.cur, 1); a.later = a.later.filter((i) => i !== a.cur).map((i) => (i > a.cur ? i - 1 : i)); a.cur = Math.min(a.cur, a.items.length - 1); a.rated = null; }
  a.prev = undefined; a.set = null; if (!T.isOpen(a.items[a.cur])) { const n = T.nextItem(a, a.cur); if (n >= 0) a.cur = n; } actions['close-sheet'](); commit();
};

/* ---------- the end ---------- */
actions['run-finish'] = () => {
  const a = act(), [n, all] = counts(a); if (!n) return toast('Do at least one set first');
  const end = () => {
    const last = Math.max(...a.items.flatMap((i) => i.sets.map((s) => s.at || 0))), id = uid(), items = a.items.filter((i) => T.doneSets(i)).map(({ ex, target, sets }) => ({ ex, target, name: getEx(ex).name, sets: sets.map(({ kg: w, reps, done, rir, pr }) => ({ kg: w, reps: done ? reps : null, done, ...(rir === undefined ? {} : { rir }), ...(pr ? { pr } : {}) })) }));
    g().log.push({ id, date: a.date, program: a.program, programName: a.programName, w: a.w, name: a.name, focus: a.focus, week: a.week, min: last > a.t0 ? Math.max(1, Math.round((last - a.t0) / 60000)) : 0, items });
    g().active = null; dropTimer('rest'); if (a.program === g().program) advance(); location.hash = `#/gym/log/${id}`;
  };
  if (n < all) confirmSheet('Finish now?', `${all - n} of ${all} sets are not done.`, 'Finish', end); else { end(); commit(); }
};
actions['run-cancel'] = () => confirmSheet('Discard workout?', 'Your sets are lost.', 'Discard', () => { g().active = null; dropTimer('rest'); location.hash = '#/gym'; });

/** One finished workout: the summary after training, and later its page in the history. */
export function viewLog(id) {
  const x = g().log.find((l) => l.id === id); if (!x) return head('Not found', { back: '#/gym/history' });
  const at = g().log.indexOf(x), before = g().log.slice(0, at).reverse().find((l) => l.program === x.program && l.name === x.name), v = T.volume(x.items, twoOf), old = before ? T.volume(before.items, twoOf) : 0, change = old && v ? Math.round((100 * (v - old)) / old) : null;
  const sets = x.items.reduce((s, i) => s + T.doneSets(i), 0), prs = x.items.flatMap((i) => i.sets.filter((s) => s.pr).map((s) => ({ i, s }))), nf = (n) => n.toLocaleString('en-GB');
  const cell = (ic, b, t, small = '') => `<div class="stat">${icon(ic)}<b>${b}</b><span>${t}</span>${small ? `<small>${small}</small>` : ''}</div>`;
  return head(esc(x.focus), { back: '#/gym/history', sub: `${fmtDay(x.date)}, ${esc(x.programName || '')}` }) + `<section class="stats">${cell('clock', x.min ? `${x.min} min` : '–', 'time')}${cell('check', sets, 'sets')}${cell('gym', v ? `${nf(v)} kg` : '–', 'lifted in total', change === null ? '' : `${change > 0 ? '+' : change < 0 ? '−' : ''}${Math.abs(change)}% on last time`)}${cell('trophy', prs.length, prs.length === 1 ? 'record' : 'records')}</section>
    ${prs.length ? `<section class="list"><h2>${icon('trophy')}Records</h2>${prs.map(({ i, s }) => `<div class="row"><span class="t">${esc(i.name)}</span><span class="q">${s.kg ? `${kg(s.kg)} kg × ` : ''}${s.reps}</span></div>`).join('')}</section>` : ''}
    <section class="list"><h2>Exercises</h2>${x.items.map((i) => `<a class="row link ex" href="#/gym/x/${encodeURIComponent(i.ex)}">${thumb(getEx(i.ex))}<span class="txt"><span class="t">${esc(i.name)}</span><span class="s">${esc(setsText(i.sets)) || '–'}</span></span></a>`).join('')}</section>
    <label class="fld"><span>Note</span><input data-c="log-note" data-k="${x.id}" value="${esc(x.note || '')}" placeholder="How did it go?" autocomplete="off"></label><button class="btn text danger wide" data-a="log-del" data-id="${x.id}">Delete workout</button>`;
}
changes['log-note'] = (el) => { const x = g().log.find((l) => l.id === el.dataset.k); if (x) { x.note = el.value.trim(); save(); } };

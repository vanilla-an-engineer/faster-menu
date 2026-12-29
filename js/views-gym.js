import { state, getPhoto, setPhoto, delPhoto, shrink } from './store.js';
import * as L from './logic.js';
import { EXERCISES, GROUPS, PROGRAMS } from './data-gym.js';
import { hasFigure } from './figures.js';
import { DAYS } from './data-food.js';
import * as T from './training.js';
import { back, dayTop, dec, lang, locale, tr, upper } from './lang.js';
import { historyOf, twoOf, viewLog, viewRun } from './workout.js';
import { fold } from './search.js';
import { movesOf, sourceOf, sportsOn } from './shift.js';
import { moveOf } from './views-move.js';
import { $, actions, area, bar, bigCard, breakWords, changes, inputs, commit, confirmSheet, esc, field, fmtDay, head, ib, icon, kg, linkRow, menus, moreBtn, num, seg, select, sheet, tile, today, toast, uid, wheelField } from './ui.js';
import { range, wheel } from './wheel.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const cap = upper;
/** Equipment such as "Dumbbells, bench", word by word. */
export const gear = (s) => (lang() === 'en' ? s : s.split(',').map((x, i) => { const w = tr(upper(x.trim())); return i && lang() === 'ru' ? w[0].toLowerCase() + w.slice(1) : w; }).join(', '));
export const getEx = (id) => {
  const base = EXERCISES[id] || state.ex.custom[id];
  return base ? { ...base, ...(state.ex.edits[id] || {}) } : { id, name: 'Removed exercise', group: 'core', equip: '', how: '', link: '', gone: true };
};
const allEx = () => [...Object.keys(state.ex.custom), ...Object.keys(EXERCISES)].map(getEx).sort((a, b) => tr(a.name).localeCompare(tr(b.name), locale()));
export const getProgram = (id) => state.gym.edits[id] || PROGRAMS.find((p) => p.id === id) || state.gym.custom.find((p) => p.id === id) || PROGRAMS[0];
const allPrograms = () => [...PROGRAMS.map((p) => getProgram(p.id)), ...state.gym.custom];
const nextProgram = (id) => { const i = PROGRAMS.findIndex((p) => p.id === id); return i >= 0 ? PROGRAMS[i + 1] : null; };

export const photoSlot = (id) => `<img class="photo" data-photo="${esc(id)}" alt="">`;
export const thumb = (e) => `<span class="thumb">${state.ex.photos[e.id] ? photoSlot(e.id) : hasFigure(e.fig) ? `<gym-move fig="${e.fig}" group="${e.group}" aria-hidden="true"></gym-move>` : icon('gym')}</span>`;
export async function fillPhotos(root) {
  for (const el of root.querySelectorAll('img[data-photo]')) { const p = await getPhoto(el.dataset.photo); if (!p) el.remove(); else if (el.src !== p) el.src = p; }
}
const target = (item, week) => { const r = L.repsFor(item, week); return `${item.sets} × ${r.endsWith('s') ? `${r.slice(0, -1)} ${tr('sec')}` : r}`; };
export const setsText = (sets) => {
  const d = sets.filter((s) => s.done);
  if (!d.some((s) => s.kg || s.reps)) return d.length ? tr('{n} {n:set/sets} done', { n: d.length }) : '';
  return d.map((s) => `${s.kg ? `${kg(s.kg)} ${tr('kg')}` : ''}${s.kg && s.reps ? ' × ' : ''}${s.reps || ''}` || tr('done')).join(', ');
};

/** The exercise drawn wide, for the big card. */
const bigFig = (id) => { const e = id && getEx(id); return e && hasFigure(e.fig) ? `<gym-move fig="${e.fig}" group="${e.group}" aria-hidden="true"></gym-move>` : ''; };

/* ---------- training on the Today page ---------- */
const SPORT_ICON = { Swim: 'swim', Walk: 'steps' };
const sportIcon = (s) => SPORT_ICON[s] || 'body';
/** The program you follow, with the workouts that were moved to another day. */
export const planOf = () => ({ ...getProgram(state.gym.program), moved: movesOf('gym') });
/** Workouts and sport of a day, in the form the Today page lists them. */
export function trainOn(date) {
  const g = state.gym, p = planOf(), now = today(), out = [], a = date === now && g.active, did = g.log.filter((x) => x.date === date), logged = state.sportLog.filter((x) => x.date === date);
  const moved = (kind, from, on) => ({ move: [kind, '', from], ...(from === on ? {} : { from }) });
  const days = g.log.map((x) => x.date), open = (x) => { const o = L.gymOpen(p, days, now, x); return o === 'late' && L.planWeek(state.start, L.addDays(x, -1)) < 1 ? '' : o; };
  for (const x of did) out.push({ ic: 'gym', t: x.focus || 'Gym', s: x.min ? `${x.min} ${tr('min')}` : '', n: 1, m: 1, href: `#/gym/log/${x.id}`, done: true });
  if (a) { const n = a.items.reduce((s, i) => s + T.doneSets(i), 0), m = a.items.reduce((s, i) => s + i.sets.length, 0); out.push({ ic: 'gym', t: a.focus, s: `${a.paused ? `${tr('Paused')} · ` : ''}${tr('{n} of {m} sets done', { n, m })}`, n, m, href: '#/gym/run', live: true, fig: bigFig(a.items[a.cur || 0]?.ex) }); }
  else if (!did.length && !g.deload && open(date)) {
    let ahead = 0; for (let x = now; x < date; x = L.addDays(x, 1)) if (open(x)) ahead++;
    const st = L.programState(p, g.done + ahead), w = p.workouts[st.workout];
    if (!st.finished) out.push({ ic: 'gym', t: w.focus, s: w.items.map((i) => tr(getEx(i.ex).name)).join(', '), meta: `${T.minutes(w, p.circuit, p.rest || [60, 90])} ${tr('min')}`, href: '#/gym', w: st.workout, cnt: w.items.length, fig: bigFig(w.items[0]?.ex), ...moved('gym', sourceOf('gym', open(date) === 'late' ? L.addDays(date, -1) : date), open(date) === 'late' ? L.addDays(date, -1) : date), ...(open(date) === 'late' ? { late: L.addDays(date, -1) } : {}) });
  }
  for (const x of logged) out.push({ ic: sportIcon(x.type), t: x.type, s: `${x.min} ${tr('min')}`, n: 1, m: 1, href: '#/gym/history', done: true });
  for (const { type, from } of sportsOn(date)) if (!logged.some((x) => x.type === type)) out.push({ ic: sportIcon(type), t: type, ...moved('sport', from, date), ...(date > now ? {} : { a: 'sport-log', data: `data-type="${esc(type)}" data-date="${date}" data-from="${from}"` }) });
  return out;
}

/* ---------- gym home ---------- */
export function viewGym(a, b, c) {
  if (a === 'run') return viewRun();
  if (a === 'programs') return viewPrograms();
  if (a === 'p') return viewProgram(b);
  if (a === 'edit') return viewEdit(b, +c);
  if (a === 'exercises') return viewLibrary();
  if (a === 'x') return viewExercise(decodeURIComponent(b || ''));
  if (a === 'history') return viewHistory();
  if (a === 'stats') return viewStats();
  if (a === 'log') return viewLog(b);
  const g = state.gym, p = getProgram(g.program), st = L.programState(p, g.done), wi = p.workouts[pickW] && !g.deload ? pickW : st.workout, w = p.workouts[wi];
  let h = head('Gym', { sub: `${esc(tr(p.name))} · ${g.deload ? tr('Done') : tr('Week {n} of {m}', { n: st.week, m: p.weeks })}`, right: moreBtn('gym', `data-w="${wi}"`) });
  if (g.deload) {
    const nx = nextProgram(p.id);
    h += `<p class="alert">${icon('bed')}<span><b>${tr('Easy week')}</b>${tr('Rest or train light for 7 days.')}</span></p>${nx ? `<button class="btn wide" data-a="prog-use" data-id="${nx.id}">${tr('Start {x}', { x: esc(tr(nx.name)) })}</button>` : ''}<button class="btn ghost wide" data-a="prog-use" data-id="${p.id}">${tr('Repeat {x}', { x: esc(tr(p.name)) })}</button>`;
  } else {
    const live = g.active, sets = w.items.reduce((s, i) => s + i.sets, 0);
    const fig = bigFig(live ? live.items[live.cur || 0]?.ex : w.items[0]?.ex), img = (go) => (fig ? `<${go} class="cimg fig" tabindex="-1">${fig}</${go.split(' ')[0]}>` : `<div class="cimg flat">${icon('gym')}</div>`);
    h += (live ? bigCard({ img: img('a href="#/gym/run"'), title: live.focus, sub: `${live.paused ? `${tr('Paused')} · ` : ''}${tr('{n} of {m} sets done', { n: live.items.reduce((s, i) => s + T.doneSets(i), 0), m: live.items.reduce((s, i) => s + i.sets.length, 0) })}`, btns: `<a class="btn go" href="#/gym/run">${icon('play')}${tr('Continue')}</a><button class="btn ghost" data-a="run-cancel">${tr('Cancel')}</button>` })
      : bigCard({ img: img('div'), title: w.focus, sub: p.circuit ? tr('{n} {n:round/rounds}', { n: w.items[0]?.sets || 2 }) : tr('{n} {n:set/sets}', { n: sets }), facts: [`${T.minutes(w, p.circuit, p.rest || [60, 90])} ${tr('min')}`, tr('{n} {n:exercise/exercises}', { n: w.items.length })], btns: `<button class="btn go" data-a="run-start" data-w="${wi}">${icon('play')}${tr('Start')}</button>` })) +
      `<section class="list plain"><div class="exs">${exStrip(w, st.week)}</div></section>`;
  }
  return h + `<section class="tiles four">${tile({ a: 'sport-log', data: `data-type="Swim" data-date="${today()}"`, mark: `<span class="ring">${icon('swim')}</span>`, title: 'Log sport' })}${tile({ href: '#/gym/programs', mark: `<span class="ring">${icon('layers')}</span>`, title: 'Programs' })}${tile({ href: '#/gym/exercises', mark: `<span class="ring">${icon('body')}</span>`, title: 'Exercises' })}${tile({ href: '#/gym/stats', mark: `<span class="ring">${icon('chart')}</span>`, title: 'Progress' })}</section>`;
}
let pickW = -1; // another workout than the next one, chosen on the gym page
export const leaveGym = () => { pickW = -1; };
actions['run-pick'] = (d) => { pickW = +d.w; commit(); };
menus.gym = (d) => {
  const g = state.gym, p = getProgram(g.program), st = L.programState(p, g.done), busy = g.deload || g.active, open = !busy && trainOn(today()).find((x) => x.ic === 'gym' && x.move && !x.done), mv = open && moveOf(...open.move);
  return [...(busy || p.workouts.length < 2 ? [] : p.workouts.map((x, i) => [i === +d.w ? 'check' : 'gym', `${tr(x.name)}: ${tr(x.focus)}`, 'run-pick', `data-w="${i}"`, i === st.workout ? tr('next') : ''])),
    !busy && ['edit', 'Change exercises', `#/gym/edit/${p.id}/${d.w}`], !busy && ['skip', 'Skip this workout', 'run-skip'], mv && ['today', 'Move the workout', 'move', mv],
    ['swim', 'Change your sport days', 'week-edit', '', DAYS.map((x, i) => [x, i]).filter(([, i]) => state.sport[i]).map(([x, i]) => `${dayTop(x, i, 2)} ${tr(state.sport[i])}`).join(', ')]];
};
const weekCells = (days, sport) => DAYS.map((d, i) => `<span class="${sport && i === L.dow(today()) ? 'now' : ''}"><i>${dayTop(d, i, 1)}</i>${days[i] === 'W' ? icon('gym') : ''}${sport && state.sport[i] ? icon(sportIcon(state.sport[i])) : ''}</span>`).join('');
/** The same as small cards side by side, so the gym page fits on one screen. */
const exStrip = (w, week) => w.items.map((it, i) => { const e = getEx(it.ex); return `<a class="${it.ss || w.items[i - 1]?.ss ? 'ln' : ''}" href="#/gym/x/${encodeURIComponent(e.id)}">${thumb(e)}<b>${esc(target(it, week))}</b><span>${esc(tr(e.name))}</span></a>`; }).join('');
const exList = (w, week) => w.items.map((it, i) => {
  const e = getEx(it.ex), linked = it.ss || w.items[i - 1]?.ss;
  return `<a class="row link ex ${linked ? 'ss' : ''}" href="#/gym/x/${encodeURIComponent(e.id)}">${thumb(e)}<span class="t">${esc(tr(e.name))}</span><span class="q">${esc(target(it, week))}</span></a>`;
}).join('');

actions['week-edit'] = () => {
  const opts = [['', '–'], ['Swim', 'Swim'], ['Walk', 'Walk'], ['Run', 'Run'], ['Bike', 'Bike'], ['Football', 'Football'], ['Other sport', 'Other sport']];
  sheet(`<h2>${tr('Other sports')}</h2>${DAYS.map((d, i) => select(d, `d${i}`, opts, state.sport[i])).join('')}<button class="btn">${tr('Save')}</button>`, (f) => { state.sport = DAYS.map((_, i) => f[`d${i}`]); });
};
actions['sport-log'] = (d) => {
  const types = ['Swim', 'Walk', 'Run', 'Bike', 'Football', 'Other sport'], last = state.sportLog.filter((x) => x.type === d.type).at(-1), mv = d.from ? moveOf('sport', '', d.from) : '';
  sheet(`<h2>${tr('Log sport')}</h2>${select('Sport', 'type', types.map((x) => [x, x]), d.type)}${field('Date', 'date', d.date, `type="date" max="${today()}" required`)}<div class="two2">${wheelField('Minutes', wheel({ name: 'min', list: range(5, 300, 5), value: last?.min || 30, label: tr('Minutes'), cls: 'low' }))}${wheelField('Metres (optional)', wheel({ name: 'dist', list: [...range(50, 3000, 50), ...range(3250, 10000, 250), ...range(11000, 100000, 1000)], label: tr('Metres (optional)'), cls: 'low' }))}</div>${field('Note (optional)', 'note')}<button class="btn">${tr('Save')}</button>${mv ? `<button type="button" class="btn text" data-a="move" ${mv}>${tr('Move the sport')}</button>` : ''}`, (f) => {
    const min = num(f.min); if (!min || min <= 0 || min > 1000) { toast('Enter the minutes'); return false; }
    state.sportLog.push({ id: uid(), date: f.date, type: f.type, min, dist: num(f.dist) || '', note: f.note.trim() });
    state.sportLog.sort((x, y) => (x.date < y.date ? -1 : 1));
  });
};

actions['run-skip'] = () => confirmSheet('Skip this workout?', 'It will not be in your history.', 'Skip it', () => { advance(); });
export function advance() {
  const g = state.gym, p = getProgram(g.program); g.done++;
  if (!L.programState(p, g.done).finished) return;
  const nx = nextProgram(p.id);
  if (p.deload || !nx) { g.deload = true; } else { g.program = nx.id; g.done = 0; toast(tr('{x} finished. Next: {y}', { x: tr(p.name), y: tr(nx.name) })); }
}
/* ---------- programs ---------- */
function viewPrograms() {
  const cur = state.gym.program;
  return head('Programs', { back: '#/gym', right: ib('plus', 'Make my own plan', 'prog-new') }) + `<section class="list big">${allPrograms().map((p) => linkRow({ href: `#/gym/p/${p.id}`, title: esc(tr(p.name)), sub: tr('{n} {n:week/weeks}, {m}× a week', { n: p.weeks, m: L.perWeek(p) }), right: p.id === cur ? icon('check') : '' })).join('')}</section><p class="note">${tr('From')} <a href="https://weighttraining.guide/training-programs/" target="_blank" rel="noopener">weighttraining.guide</a></p>`;
}
const dayBoxes = (days) => `<fieldset class="daybox"><legend>${tr('Gym days')}</legend>${DAYS.map((d, i) => `<label><input type="checkbox" name="g${i}" ${days[i] === 'W' ? 'checked' : ''}><span>${dayTop(d, i, 2)}</span></label>`).join('')}</fieldset>`;
const readDays = (f) => DAYS.map((_, i) => (f[`g${i}`] ? 'W' : 'X')).join('');
function viewProgram(id) {
  const p = getProgram(id), cur = state.gym.program === p.id, st = L.programState(p, cur ? state.gym.done : 0);
  return head(esc(tr(p.name)), { back: '#/gym/programs', sub: tr('{n} {n:week/weeks}', { n: p.weeks }), right: (p.link ? `<a class="ib" href="${esc(p.link)}" target="_blank" rel="noopener" aria-label="${tr('Open on weighttraining.guide')}">${icon('out')}</a>` : '') + ib('edit', 'Edit plan', 'prog-edit', `data-id="${p.id}"`) }) +
    `<div class="week">${weekCells(p.days, false)}</div>${cur ? bar(st.done, st.total) : `<button class="btn wide" data-a="prog-use" data-id="${p.id}">${tr('Use this program')}</button>`}
    ${p.notes?.length ? `<details class="fold"><summary>${tr('Rules')}</summary><ul class="need">${p.notes.map((x) => `<li>${esc(tr(x))}</li>`).join('')}</ul></details>` : ''}
    ${p.workouts.map((w, i) => `<details class="fold" ${p.workouts.length === 1 ? 'open' : ''}><summary><b class="let">${esc(tr(w.name))}</b>${esc(tr(w.focus))}<span class="q">${w.items.length}</span></summary>${exList(w, st.week)}<a class="btn text" href="#/gym/edit/${p.id}/${i}">${icon('edit')} ${tr('Edit')}</a></details>`).join('')}
    ${state.gym.edits[p.id] ? `<button class="btn text danger wide" data-a="prog-reset" data-id="${p.id}">${tr('Restore original')}</button>` : ''}
    ${p.custom ? `<button class="btn text danger wide" data-a="prog-del" data-id="${p.id}">${tr('Delete plan')}</button>` : ''}`;
}
actions['prog-use'] = (d) => {
  const go = () => { state.gym.program = d.id; state.gym.done = 0; state.gym.deload = false; location.hash = '#/gym'; };
  if (state.gym.done && !state.gym.deload) confirmSheet('Switch program?', 'You start at workout 1. History stays.', 'Switch', go); else { go(); commit(); }
};
export const editable = (id) => {
  const c = state.gym.custom.find((p) => p.id === id); if (c) return c;
  return (state.gym.edits[id] ||= clone(PROGRAMS.find((p) => p.id === id)));
};
const planForm = (p) => `${field('Name', 'name', tr(p.name), 'required')}${wheelField('Weeks', wheel({ name: 'weeks', list: range(1, 52), value: p.weeks, label: tr('Weeks'), cls: 'low' }))}${dayBoxes(p.days)}${wheelField('Rest, seconds', wheel({ name: 'rest', list: range(5, 600, 5), value: p.rest[0], label: tr('Rest, seconds'), cls: 'low' }))}`;
const readPlan = (f, p) => {
  const weeks = Math.round(num(f.weeks) || 0), days = readDays(f);
  if (!f.name.trim() || weeks < 1 || weeks > 52 || !days.includes('W')) { toast('Name, 1–52 weeks, 1 gym day'); return false; }
  Object.assign(p, { name: back(f.name.trim(), [p.name]), weeks, days, rest: [Math.min(600, Math.max(5, num(f.rest) || 60)), p.rest[1]] }); return true;
};
actions['prog-edit'] = (d) => { const p = getProgram(d.id); sheet(`<h2>${tr('Edit plan')}</h2>${planForm(p)}<button class="btn">${tr('Save')}</button>`, (f) => { const t = clone(p); if (!readPlan(f, t)) return false; Object.assign(editable(d.id), t); }); };
actions['prog-new'] = () => sheet(`<h2>${tr('New plan')}</h2>${planForm({ name: 'My plan', weeks: 8, days: 'WXWXWXX', rest: [60, 90] })}${select('Workouts', 'n', ['1', '2', '3', '4', '5'].map((x) => [x, x]), '2')}<button class="btn">${tr('Create')}</button>`, (f) => {
  const p = { id: 'p' + uid(), custom: true, sub: 'My own plan', rest: [60, 90], notes: [], workouts: Array.from({ length: +f.n }, (_, i) => ({ name: 'ABCDE'[i], focus: `Workout ${'ABCDE'[i]}`, items: [] })) };
  if (!readPlan(f, p)) return false; state.gym.custom.push(p); location.hash = `#/gym/p/${p.id}`;
});
actions['prog-reset'] = (d) => confirmSheet('Restore original?', 'Your changes are removed. History stays.', 'Restore', () => { delete state.gym.edits[d.id]; });
actions['prog-del'] = (d) => confirmSheet('Delete plan?', 'No undo. History stays.', 'Delete', () => {
  state.gym.custom = state.gym.custom.filter((p) => p.id !== d.id); if (state.gym.program === d.id) { state.gym.program = 'b1'; state.gym.done = 0; state.gym.deload = false; } location.hash = '#/gym/programs';
});

/* ---------- edit one workout ---------- */
function viewEdit(id, wi) {
  const p = getProgram(id), w = p.workouts[wi]; if (!w) return viewPrograms();
  return head(`${esc(tr(p.name))}, ${esc(tr(w.name))}`, { back: `#/gym/p/${p.id}`, right: ib('plus', 'Add exercise', 'it-add', `data-p="${p.id}" data-w="${wi}"`) }) + `<input class="search" data-c="w-name" data-p="${p.id}" data-w="${wi}" value="${esc(tr(w.focus))}" aria-label="${tr('Workout name')}">
    <section class="list">${w.items.map((it, i) => { const e = getEx(it.ex), k = `data-p="${p.id}" data-w="${wi}" data-i="${i}"`; return `<div class="row ed ${it.ss ? 'ss' : ''}"><button class="hit" data-a="it-edit" ${k}><span class="txt"><span class="t">${esc(tr(e.name))}</span><span class="s">${it.sets} × ${esc(it.reps.join(' / '))}</span></span></button>
      <button class="ib" data-a="it-move" data-by="-1" ${k} ${i ? '' : 'disabled'} aria-label="${tr('Move up')}">${icon('up')}</button><button class="ib" data-a="it-move" data-by="1" ${k} ${i < w.items.length - 1 ? '' : 'disabled'} aria-label="${tr('Move down')}">${icon('down')}</button></div>`; }).join('')}</section>
    ${w.items.length ? '' : `<button class="btn ghost wide" data-a="it-add" data-p="${p.id}" data-w="${wi}">${icon('plus')} ${tr('Add exercise')}</button>`}`;
}
/* choosing an exercise: search by name or muscle, tap a picture */
let X = null; // { title, done(id), q, g }
export function pickEx(opts) { X = { q: '', g: '', ...opts }; exList2(); }
const exRows = () => find2().map((e) => `<div class="row"><button type="button" class="hit" data-a="exp-it" data-x="${esc(e.id)}">${thumb(e)}<span class="txt"><span class="t">${esc(tr(e.name))}</span><span class="s">${esc([cap(tr(e.group)), gear(e.equip)].filter(Boolean).join(' · '))}</span></span></button></div>`).join('') || `<p class="note">${tr('Nothing found')}</p>`;
const find2 = () => { const w = fold(X.q).split(' ').filter(Boolean); return allEx().filter((e) => (!X.g || e.group === X.g) && w.every((t) => about(e).includes(t))).sort((a, b) => start(b, w) - start(a, w)); };
const about = (e) => ` ${fold(`${tr(e.name)} ${e.name} ${e.equip} ${gear(e.equip)} ${tr(e.group)} ${e.group}`)}`, start = (e, w) => w.filter((t) => about(e).includes(` ${t}`)).length; // words that begin like this come first
function exList2() {
  sheet(`<div class="find"><h2>${X.title}</h2><input class="search" type="search" data-l="exp-q" placeholder="${tr('Search exercises')}" aria-label="${tr('Search exercises')}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"><nav class="chips">${GROUPS.map((g) => `<button type="button" class="pill" aria-pressed="${X.g === g}" data-a="exp-g" data-g="${g}">${cap(tr(g))}</button>`).join('')}</nav></div><div class="picks">${exRows()}</div>`, () => { document.activeElement?.blur(); return false; }, 'tall');
  fillPhotos($('#sheet'));
}
const exAgain = () => { const p = $('#sheet .picks'); p.innerHTML = exRows(); breakWords(p); fillPhotos(p); p.scrollTop = 0; };
inputs['exp-q'] = (el) => { X.q = el.value; exAgain(); };
actions['exp-g'] = (d, el) => { X.g = X.g === d.g ? '' : d.g; for (const b of el.parentElement.children) b.setAttribute('aria-pressed', b.dataset.g === X.g); exAgain(); };
actions['exp-it'] = (d) => X.done(d.x);
const repsHint = '9–11, or 45–60s for time. 9–11 / 6–8 alternates by week.';
const exRow = (id) => { const e = getEx(id); return `<input type="hidden" name="ex" value="${esc(id)}"><div class="row"><button type="button" class="hit" data-a="it-ex">${thumb(e)}<span class="txt"><span class="t">${esc(tr(e.name))}</span><span class="s">${esc(cap(tr(e.group)))}</span></span>${icon('loop')}</button></div>`; };
const itForm = (it) => `${exRow(it.ex)}${wheelField('Sets', wheel({ name: 'sets', list: range(1, 10), value: +it.sets, label: tr('Sets'), cls: 'low' }))}<label class="fld"><span>${tr('Reps')}</span><input name="reps" value="${esc(it.reps.join(' / '))}" required><small>${tr(repsHint)}</small></label><label class="chk"><input type="checkbox" name="ss" ${it.ss ? 'checked' : ''}> ${tr('Superset with next')}</label>`;
const readIt = (f) => {
  const sets = Math.round(num(f.sets) || 0), reps = f.reps.split('/').map((r) => r.trim().replace(/\s*[-–]\s*/, '–')).filter(Boolean);
  if (sets < 1 || sets > 10 || !reps.length || !reps.every((r) => L.repRange(r))) { toast('Reps like 9–11 or 45–60s'); return null; }
  return { ex: f.ex, sets, reps, ss: !!f.ss };
};
/** Another exercise in the open form, the sets and reps stay as typed. */
actions['it-ex'] = (d, el) => { const f = Object.fromEntries(new FormData(el.form)), open = itOpen; pickEx({ title: tr('Exercise'), done: (id) => { open({ ex: id, sets: f.sets, reps: f.reps.split('/').map((x) => x.trim()), ss: !!f.ss }); } }); };
let itOpen = null;
actions['it-add'] = (d) => {
  const open = (it) => { itOpen = open; sheet(`<h2>${tr('Add exercise')}</h2>${itForm(it)}<button class="btn">${tr('Add')}</button>`, (f) => { const got = readIt(f); if (!got) return false; editable(d.p).workouts[d.w].items.push(got); }); fillPhotos($('#sheet')); };
  pickEx({ title: tr('Add exercise'), done: (id) => open({ ex: id, sets: 3, reps: [/plank/i.test(getEx(id).name) ? '45–60s' : '9–11'] }) });
};
actions['it-edit'] = (d) => { const open = (now) => { itOpen = open; sheet(`<h2>${tr('Edit exercise')}</h2>${itForm(now)}<button class="btn">${tr('Save')}</button><button type="button" class="btn text danger" data-a="it-del" data-p="${d.p}" data-w="${d.w}" data-i="${d.i}">${tr('Remove')}</button>`, (f) => { const it = readIt(f); if (!it) return false; editable(d.p).workouts[d.w].items[d.i] = it; }); fillPhotos($('#sheet')); }; open(getProgram(d.p).workouts[d.w].items[d.i]); };
actions['it-del'] = (d) => { editable(d.p).workouts[d.w].items.splice(+d.i, 1); actions['close-sheet'](); commit(); };
actions['it-move'] = (d) => { const l = editable(d.p).workouts[d.w].items, i = +d.i, j = i + +d.by; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; commit(); };
changes['w-name'] = (el) => { if (el.value.trim()) editable(el.dataset.p).workouts[el.dataset.w].focus = back(el.value.trim()); commit(); };

/* ---------- exercise library ---------- */
const lib = { q: '', g: '' };
function viewLibrary() {
  const l = allEx().filter((e) => (!lib.g || e.group === lib.g) && (!lib.q || `${e.name} ${e.equip} ${tr(e.name)} ${gear(e.equip)}`.toLowerCase().includes(lib.q.toLowerCase())));
  return head('Exercises', { back: '#/gym', right: state.own ? ib('plus', 'Add exercise', 'ex-add') : '' }) + `<input class="search" type="search" data-c="lib-q" placeholder="${tr('Search')}" aria-label="${tr('Search exercises')}" value="${esc(lib.q)}">
    <nav class="chips"><button class="pill" aria-pressed="${!lib.g}" data-a="lib-g" data-g="">${tr('All')}</button>${GROUPS.map((g) => `<button class="pill" aria-pressed="${lib.g === g}" data-a="lib-g" data-g="${g}">${cap(tr(g))}</button>`).join('')}</nav>
    <section class="list">${l.map((e) => `<a class="row link ex" href="#/gym/x/${encodeURIComponent(e.id)}">${thumb(e)}<span class="t">${esc(tr(e.name))}</span></a>`).join('') || `<p class="note">${tr('Nothing found')}</p>`}</section>`;
}
changes['lib-q'] = (el) => { lib.q = el.value; commit(); };
actions['lib-g'] = (d) => { lib.g = d.g; commit(); };
function viewExercise(id) {
  const e = getEx(id); if (e.gone) return head('Removed', { back: '#/gym/exercises' });
  const hist = historyOf(id), last = hist.slice(0, 5), has = state.ex.photos[id], top = T.best(hist), pts = hist.map((h) => ({ date: h.date, v: Math.max(...h.sets.filter((s) => s.done).map((s) => T.e1rm(s.kg, s.reps))) })).filter((x) => x.v > 0).reverse();
  const site = e.link.includes('youtube.com') ? 'Video' : 'Photos';
  return head(esc(tr(e.name)), { back: 'history', right: state.own ? ib('edit', 'Edit exercise', 'ex-edit', `data-id="${esc(id)}"`) : '' }) +
    (has ? `<figure class="pic">${photoSlot(id)}</figure>` : '') + (hasFigure(e.fig) ? `<figure class="pic"><gym-move play fig="${e.fig}" group="${e.group}" role="img" aria-label="${esc(tr(e.name))}"></gym-move></figure>` : '') +
    `<p class="chipsline"><span>${cap(tr(e.group))}</span>${e.equip ? gear(e.equip).split(',').map((x) => `<span>${esc(cap(x.trim()))}</span>`).join('') : ''}</p>${e.how ? `<p class="how">${esc(tr(e.how))}</p>` : ''}
    <div class="btns two">${/^https?:\/\//.test(e.link) ? `<a class="btn ghost" href="${esc(e.link)}" target="_blank" rel="noopener">${icon('out')} ${tr(site)}</a>` : ''}<label class="btn ghost filebtn">${icon('camera')} ${tr(has ? 'Change' : 'Add photo')}<input type="file" accept="image/*" data-c="photo" data-id="${esc(id)}" aria-label="${tr('Add my own photo')}"></label></div>
    ${state.ex.notes[id] ? `<p class="chipsline"><span>${esc(state.ex.notes[id])}</span></p>` : ''}${top?.kg ? `<section class="stats"><div class="stat">${icon('trophy')}<b>${kg(top.kg)} ${tr('kg')}</b><span>${tr('heaviest')}</span></div><div class="stat">${icon('up')}<b>${Math.round(top.e1)} ${tr('kg')}</b><span>${tr('best single, estimated')}</span><small>${tr('from {a}', { a: `${kg(top.set.kg)} ${tr('kg')} × ${top.set.reps}` })}</small></div></section>` : ''}${trend(pts)}
    ${last.length ? `<section class="list"><h2>${tr('Last')}</h2>${last.map((x) => `<div class="row"><span class="t">${esc(setsText(x.sets))}</span><span class="q">${fmtDay(x.date, { day: 'numeric', month: 'short' })}</span></div>`).join('')}</section>` : ''}
    ${has ? `<button class="btn text danger wide" data-a="photo-del" data-id="${esc(id)}">${tr('Remove photo')}</button>` : ''}`;
}
export function afterGym(root) { fillPhotos(root); }
changes.photo = async (el) => { const f = el.files[0]; if (!f) return; try { await setPhoto(el.dataset.id, await shrink(f)); commit(); toast('Photo saved'); } catch { toast('Could not read that picture'); } };
actions['photo-del'] = (d) => confirmSheet('Remove photo?', '', 'Remove', async () => { await delPhoto(d.id); });
const exForm = (e, photo) => `${field('Name', 'name', tr(e.name), 'required')}${select('Muscle', 'group', GROUPS.map((g) => [g, cap(tr(g))]), e.group)}${field('Equipment', 'equip', gear(e.equip))}${area('How to do it', 'how', tr(e.how))}${field('Link', 'link', e.link, 'type="url" placeholder="https://"')}${photo ? `<label class="fld"><span>${tr('Photo')}</span><input type="file" name="photo" accept="image/*"></label>` : ''}`;
const readEx = (f, e = {}) => ({ name: back(f.name.trim(), [e.name]), group: f.group, equip: e.equip && f.equip.trim() === gear(e.equip) ? e.equip : back(f.equip.trim()), how: back(f.how.trim(), [e.how]), link: /^https?:\/\//.test(f.link) ? f.link : '' });
actions['ex-add'] = () => sheet(`<h2>${tr('New exercise')}</h2>${exForm({ name: '', group: 'chest', equip: '', how: '', link: '' }, true)}<button class="btn">${tr('Add')}</button>`, async (f) => {
  if (!f.name.trim()) return false; const id = 'x' + uid(); state.ex.custom[id] = { id, ...readEx(f) };
  if (f.photo?.size) try { await setPhoto(id, await shrink(f.photo)); } catch { toast('Saved without the photo'); }
  location.hash = `#/gym/x/${id}`;
});
actions['ex-edit'] = (d) => {
  const own = state.ex.custom[d.id];
  sheet(`<h2>${tr('Edit exercise')}</h2>${exForm(getEx(d.id))}<button class="btn">${tr('Save')}</button>${own ? `<button type="button" class="btn text danger" data-a="ex-del" data-id="${esc(d.id)}">${tr('Delete')}</button>` : state.ex.edits[d.id] ? `<button type="button" class="btn text danger" data-a="ex-reset" data-id="${esc(d.id)}">${tr('Restore original')}</button>` : ''}`,
    (f) => { if (!f.name.trim()) return false; if (own) Object.assign(own, readEx(f, own)); else state.ex.edits[d.id] = readEx(f, getEx(d.id)); });
};
actions['ex-reset'] = (d) => { delete state.ex.edits[d.id]; actions['close-sheet'](); commit(); };
actions['ex-del'] = (d) => {
  const used = allPrograms().filter((p) => p.workouts.some((w) => w.items.some((i) => i.ex === d.id))).map((p) => tr(p.name));
  confirmSheet('Delete this exercise?', `${used.length ? `${tr('Also removed from {x}.', { x: esc(used.join(', ')) })} ` : ''}${tr('No undo.')}`, 'Delete', async () => {
    for (const p of [...Object.values(state.gym.edits), ...state.gym.custom]) for (const w of p.workouts) w.items = w.items.filter((i) => i.ex !== d.id);
    if (state.ex.photos[d.id]) await delPhoto(d.id); delete state.ex.custom[d.id]; location.hash = '#/gym/exercises';
  });
};

/* ---------- progress ---------- */
const gymTabs = (cur) => seg([['#/gym/stats', 'Numbers', 'Progress in numbers'], ['#/gym/history', 'History', 'All workouts']], cur);
/** Estimated best single over time. */
function trend(pts) {
  if (pts.length < 2) return '';
  const W = 340, H = 150, l = 34, r = 12, t = 12, b = 24, v = pts.map((p) => p.v), lo = Math.floor(Math.min(...v) * 0.95), hi = Math.ceil(Math.max(...v) * 1.05), span = Math.max(1, L.daysBetween(pts[0].date, pts.at(-1).date));
  const x = (d) => l + ((W - l - r) * L.daysBetween(pts[0].date, d)) / span, y = (k) => t + ((H - t - b) * (hi - k)) / (hi - lo || 1), short = (d) => fmtDay(d, { day: 'numeric', month: 'short' });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr('Estimated best single, from {a} kg to {b} kg', { a: Math.round(v[0]), b: Math.round(v.at(-1)) })}">${[lo, (lo + hi) / 2, hi].map((k) => `<line class="grid" x1="${l}" x2="${W - r}" y1="${y(k)}" y2="${y(k)}"/><text x="${l - 6}" y="${y(k) + 4}" text-anchor="end">${Math.round(k)}</text>`).join('')}<text x="${l}" y="${H - 6}">${short(pts[0].date)}</text><text x="${W - r}" y="${H - 6}" text-anchor="end">${short(pts.at(-1).date)}</text><polyline class="avg" points="${pts.map((p) => `${x(p.date)},${y(p.v)}`).join(' ')}"/>${pts.map((p) => `<circle class="pt" cx="${x(p.date)}" cy="${y(p.v)}" r="4.5"/>`).join('')}</svg><p class="note">${tr('Best single in kg, estimated')}</p>`;
}
function viewStats() {
  const log = state.gym.log, t = today(), mon = L.mondayOf(t); if (!log.length) return head('Progress', { back: '#/gym' }) + gymTabs('#/gym/stats') + `<p class="note">${tr('Your numbers appear after the first workout.')}</p>`;
  const muscles = T.muscleSets(log, L.addDays(t, -6), t, (ex) => getEx(ex).group), most = Math.max(1, ...muscles.map((m) => m[1])), vol = T.weeklyVolume(log, twoOf), weeks = Array.from({ length: 8 }, (_, i) => L.addDays(mon, -7 * (7 - i))), high = Math.max(1, ...weeks.map((w) => vol[w] || 0));
  const lifts = [...new Set(log.flatMap((x) => x.items.map((i) => i.ex)))].map((ex) => ({ ex, h: historyOf(ex) })).map((o) => ({ ...o, b: T.best(o.h) })).filter((o) => o.b?.kg).sort((a, b) => (a.h[0].date < b.h[0].date ? 1 : a.h[0].date > b.h[0].date ? -1 : b.b.e1 - a.b.e1)).slice(0, 12);
  return head('Progress', { back: '#/gym' }) + gymTabs('#/gym/stats') + `<section class="list"><h2>${tr('Sets per muscle, last 7 days')}</h2>${muscles.map(([k, n]) => `<div class="hbar"><span>${cap(tr(k))}</span><i style="width:${(100 * n) / most}%"></i><b>${n}</b></div>`).join('') || `<p class="note under">${tr('No workouts in the last 7 days.')}</p>`}</section>
    <section class="list"><h2>${tr('Lifted per week')}</h2><div class="vbars">${weeks.map((w) => `<div class="${w === mon ? 'now' : ''}"><b>${vol[w] ? (vol[w] >= 1000 ? `${dec((vol[w] / 1000).toFixed(1))} ${tr('t')}` : `${vol[w]} ${tr('kg')}`) : ''}</b><i style="height:${(90 * (vol[w] || 0)) / high}px"></i><span>${fmtDay(w, { day: 'numeric', month: 'numeric' })}</span></div>`).join('')}</div></section>
    ${lifts.length ? `<section class="list"><h2>${icon('trophy')}${tr('Best lifts')}</h2>${lifts.map(({ ex, b }) => `<a class="row link ex" href="#/gym/x/${encodeURIComponent(ex)}">${thumb(getEx(ex))}<span class="txt"><span class="t">${esc(tr(getEx(ex).name))}</span><span class="s">${kg(b.set.kg)} ${tr('kg')} × ${b.set.reps}</span></span><span class="q">${Math.round(b.e1)} ${tr('kg')}</span></a>`).join('')}</section><p class="note">${tr('On the right: your best single, estimated.')}</p>` : ''}`;
}

/* ---------- history ---------- */
function viewHistory() {
  const l = [...state.gym.log.map((x) => ({ ...x, k: 'g' })), ...state.sportLog.map((x) => ({ ...x, k: 's' }))].sort((a, b) => (a.date < b.date ? 1 : -1));
  const day = (x) => fmtDay(x.date, { day: 'numeric', month: 'short' });
  return head('Progress', { back: '#/gym' }) + gymTabs('#/gym/history') + (l.length ? l.map((x) => (x.k === 'g' ? linkRow({ href: `#/gym/log/${x.id}`, title: esc(tr(x.focus)), left: icon('gym'), sub: [x.min ? `${x.min} ${tr('min')}` : '', tr('{n} {n:set/sets}', { n: x.items.reduce((s, i) => s + T.doneSets(i), 0) }), x.items.some((i) => i.sets.some((s) => s.pr)) ? tr('record') : ''].filter(Boolean).join(', '), right: day(x) })
    : `<details class="fold"><summary>${icon(sportIcon(x.type))}${esc(tr(x.type))}, ${x.min} ${tr('min')}<span class="q">${day(x)}</span></summary>${x.dist || x.note ? `<p class="needs">${x.dist ? `${x.dist} ${tr('m')}` : ''} ${esc(x.note)}</p>` : ''}<button class="btn text danger" data-a="sport-del" data-id="${x.id}">${tr('Delete')}</button></details>`)).join('') : `<p class="note">${tr('Empty')}</p>`);
}
actions['log-del'] = (d) => confirmSheet('Delete workout?', 'No undo.', 'Delete', () => { state.gym.log = state.gym.log.filter((x) => x.id !== d.id); location.hash = '#/gym/history'; });
actions['sport-del'] = (d) => confirmSheet('Delete entry?', 'No undo.', 'Delete', () => { state.sportLog = state.sportLog.filter((x) => x.id !== d.id); });

import { state, save, getPhoto, setPhoto, delPhoto, shrink } from './store.js';
import * as L from './logic.js';
import { EXERCISES, GROUPS, LOWER, PROGRAMS } from './data-gym.js';
import { figure, animate } from './figures.js';
import { DAYS } from './data-food.js';
import { actions, area, bar, changes, cog, commit, confirmSheet, esc, field, fmtDay, fmtShort, head, ib, icon, kg, linkRow, num, ring, select, sheet, startTimer, tick, tile, today, toast, uid } from './ui.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const getEx = (id) => {
  const base = EXERCISES[id] || state.ex.custom[id];
  return base ? { ...base, ...(state.ex.edits[id] || {}) } : { id, name: 'Removed exercise', group: 'core', equip: '', how: '', link: '', gone: true };
};
const allEx = () => [...Object.keys(state.ex.custom), ...Object.keys(EXERCISES)].map(getEx).sort((a, b) => a.name.localeCompare(b.name));
export const getProgram = (id) => state.gym.edits[id] || PROGRAMS.find((p) => p.id === id) || state.gym.custom.find((p) => p.id === id) || PROGRAMS[0];
const allPrograms = () => [...PROGRAMS.map((p) => getProgram(p.id)), ...state.gym.custom];
const nextProgram = (id) => { const i = PROGRAMS.findIndex((p) => p.id === id); return i >= 0 ? PROGRAMS[i + 1] : null; };

const photoSlot = (id) => `<img class="photo" data-photo="${esc(id)}" alt="">`;
const thumb = (e) => `<span class="thumb">${state.ex.photos[e.id] ? photoSlot(e.id) : e.fig ? figure(e.fig, e.group, { ghost: true, title: '' }) : icon('gym')}</span>`;
export async function fillPhotos(root) {
  for (const el of root.querySelectorAll('img[data-photo]')) { const p = await getPhoto(el.dataset.photo); if (p) el.src = p; else el.remove(); }
}
const target = (item, week) => { const r = L.repsFor(item, week); return `${item.sets} × ${r.endsWith('s') ? r.slice(0, -1) + ' sec' : r}`; };
const lastFor = (ex) => { for (let i = state.gym.log.length - 1; i >= 0; i--) { const it = state.gym.log[i].items.find((x) => x.ex === ex && x.sets.some((s) => s.done)); if (it) return { ...it, date: state.gym.log[i].date }; } return null; };
const setsText = (sets) => {
  const d = sets.filter((s) => s.done);
  if (!d.some((s) => s.kg || s.reps)) return d.length ? `${d.length} ${d.length === 1 ? 'set' : 'sets'} done` : '';
  return d.map((s) => `${s.kg ? `${kg(s.kg)} kg` : ''}${s.kg && s.reps ? ' × ' : ''}${s.reps || ''}` || 'done').join(', ');
};

/* ---------- tiles on the Today page ---------- */
const SPORT_ICON = { Swim: 'swim', Walk: 'steps' };
const sportIcon = (s) => SPORT_ICON[s] || 'body';
export function gymTiles(date) {
  const p = getProgram(state.gym.program), out = [], sport = state.sport[L.dow(date)], logged = state.sportLog.filter((x) => x.date === date);
  const did = state.gym.log.find((x) => x.date === date);
  if (did) out.push(tile({ href: '#/gym/history', mark: ring('gym', 1, 1), title: 'Gym' }));
  else if (!state.gym.deload && L.isGymDay(p, date) && date >= today()) out.push(tile({ href: '#/gym', mark: ring('gym', 0, 1), title: 'Gym' }));
  for (const s of logged) out.push(tile({ href: '#/gym/history', mark: ring(sportIcon(s.type), 1, 1), title: `${s.min} min` }));
  if (sport && !logged.some((s) => s.type === sport)) out.push(tile({ a: 'sport-log', data: `data-type="${esc(sport)}" data-date="${date}"`, mark: ring(sportIcon(sport), 0, 1), title: esc(sport) }));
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
  const g = state.gym, p = getProgram(g.program), st = L.programState(p, g.done), w = p.workouts[st.workout];
  let h = head(esc(p.name), { sub: g.deload ? 'Done' : `Week ${st.week} of ${p.weeks}`, right: (g.deload || g.active ? '' : ib('skip', 'Skip this workout', 'run-skip') + `<a class="ib" href="#/gym/edit/${p.id}/${st.workout}" aria-label="Change exercises">${icon('edit')}</a>`) + cog });
  if (g.deload) {
    const nx = nextProgram(p.id);
    h += `<p class="alert">${icon('bed')}<span><b>Easy week</b>Rest or train light for 7 days.</span></p>${nx ? `<button class="btn wide" data-a="prog-use" data-id="${nx.id}">Start ${esc(nx.name)}</button>` : ''}<button class="btn ghost wide" data-a="prog-use" data-id="${p.id}">Repeat ${esc(p.name)}</button>`;
  } else {
    h += bar(st.done, st.total) + (g.active ? `<a class="btn wide" href="#/gym/run">${icon('play')} Continue</a>` : `<button class="btn wide" data-a="run-start">${icon('play')} Start</button>`) +
      `<section class="list"><h2>${esc(w.focus)}${p.circuit ? `<span class="q">${icon('loop')} ${w.items[0]?.sets || 2} rounds</span>` : ''}</h2>${exList(w, st.week)}</section>`;
  }
  return h + `<button class="week" data-a="week-edit" aria-label="Change your sport days">${weekCells(g.deload ? '' : p.days, true)}</button>
    <section class="tiles four">${tile({ a: 'sport-log', data: `data-type="Swim" data-date="${today()}"`, mark: `<span class="ring">${icon('swim')}</span>`, title: 'Log swim' })}${tile({ href: '#/gym/programs', mark: `<span class="ring">${icon('layers')}</span>`, title: 'Programs' })}${tile({ href: '#/gym/exercises', mark: `<span class="ring">${icon('body')}</span>`, title: 'Exercises' })}${tile({ href: '#/gym/history', mark: `<span class="ring">${icon('clock')}</span>`, title: 'History' })}</section>`;
}
const weekCells = (days, sport) => DAYS.map((d, i) => `<span class="${sport && i === L.dow(today()) ? 'now' : ''}"><i>${d[0]}</i>${days[i] === 'W' ? icon('gym') : ''}${sport && state.sport[i] ? icon(sportIcon(state.sport[i])) : ''}</span>`).join('');
const exList = (w, week) => w.items.map((it, i) => {
  const e = getEx(it.ex), linked = it.ss || w.items[i - 1]?.ss;
  return `<a class="row link ex ${linked ? 'ss' : ''}" href="#/gym/x/${encodeURIComponent(e.id)}">${thumb(e)}<span class="t">${esc(e.name)}</span><span class="q">${esc(target(it, week))}</span></a>`;
}).join('');

actions['week-edit'] = () => {
  const opts = [['', '–'], ['Swim', 'Swim'], ['Walk', 'Walk'], ['Run', 'Run'], ['Bike', 'Bike'], ['Football', 'Football'], ['Other sport', 'Other sport']];
  sheet(`<h2>Other sports</h2>${DAYS.map((d, i) => select(d, `d${i}`, opts, state.sport[i])).join('')}<button class="btn">Save</button>`, (f) => { state.sport = DAYS.map((_, i) => f[`d${i}`]); });
};
actions['sport-log'] = (d) => {
  const types = ['Swim', 'Walk', 'Run', 'Bike', 'Football', 'Other sport'];
  sheet(`<h2>Log sport</h2>${select('Sport', 'type', types.map((x) => [x, x]), d.type)}${field('Date', 'date', d.date, `type="date" max="${today()}" required`)}${field('Minutes', 'min', '', 'inputmode="numeric" required')}${field('Metres (optional)', 'dist', '', 'inputmode="numeric"')}${field('Note (optional)', 'note')}<button class="btn">Save</button>`, (f) => {
    const min = num(f.min); if (!min || min <= 0 || min > 1000) { toast('Enter the minutes'); return false; }
    state.sportLog.push({ id: uid(), date: f.date, type: f.type, min, dist: num(f.dist) || '', note: f.note.trim() });
    state.sportLog.sort((x, y) => (x.date < y.date ? -1 : 1));
  });
};

/* ---------- doing a workout ---------- */
actions['run-start'] = () => {
  const g = state.gym, p = getProgram(g.program), st = L.programState(p, g.done), w = p.workouts[st.workout];
  if (!w.items.length) return toast('This workout has no exercises yet');
  g.active = { program: p.id, programName: p.name, circuit: !!p.circuit, rest: p.rest || [60, 90], w: st.workout, name: w.name, focus: w.focus, week: st.week, date: today(),
    items: w.items.map((it) => { const last = lastFor(it.ex); return { ex: it.ex, ss: it.ss, target: L.repsFor(it, st.week), sets: Array.from({ length: it.sets }, (_, i) => ({ kg: last?.sets[i]?.kg ?? last?.sets[0]?.kg ?? null, reps: null, done: false })) }; }) };
  save(); location.hash = '#/gym/run';
};
actions['run-skip'] = () => confirmSheet('Skip this workout?', 'It will not be in your history.', 'Skip', () => { advance(); });
function advance() {
  const g = state.gym, p = getProgram(g.program); g.done++;
  if (!L.programState(p, g.done).finished) return;
  const nx = nextProgram(p.id);
  if (p.deload || !nx) { g.deload = true; } else { g.program = nx.id; g.done = 0; toast(`${p.name} finished. Next: ${nx.name}`); }
}
const setRow = (it, ii, si) => {
  const s = it.sets[si], r = L.repRange(it.target), time = it.target.endsWith('s');
  return `<div class="set ${s.done ? 'on' : ''}"><span class="n">${si + 1}</span>
    <label><input data-c="set" data-i="${ii}" data-s="${si}" data-k="kg" inputmode="decimal" value="${s.kg ?? ''}" placeholder="–" aria-label="Weight, set ${si + 1}"><span>kg</span></label>
    <label><input data-c="set" data-i="${ii}" data-s="${si}" data-k="reps" inputmode="numeric" value="${s.reps ?? ''}" placeholder="${r ? (r.lo === r.hi ? r.lo : `${r.lo}–${r.hi}`) : ''}" aria-label="${time ? 'Seconds' : 'Reps'}, set ${si + 1}"><span>${time ? 'sec' : 'reps'}</span></label>
    <button class="box" role="checkbox" aria-checked="${s.done}" aria-label="Set ${si + 1} done" data-a="set-done" data-i="${ii}" data-s="${si}">${tick}</button></div>`;
};
function viewRun() {
  const a = state.gym.active; if (!a) return head('No workout', { back: '#/gym' });
  const all = a.items.flatMap((x) => x.sets), n = all.filter((s) => s.done).length;
  const card = (it, ii, sis) => {
    const e = getEx(it.ex), last = lastFor(it.ex), up = last && L.progression(last.sets, last.target, LOWER.has(e.group));
    return `<section class="run ${it.ss ? 'ss' : ''}"><a class="exh" href="#/gym/x/${encodeURIComponent(e.id)}">${thumb(e)}<span class="txt"><span class="t">${esc(e.name)}</span>${last ? `<span class="s">${icon('clock')}${esc(setsText(last.sets))}</span>` : ''}</span>${up ? `<span class="up">+${up} kg</span>` : ''}</a>${sis.map((si) => setRow(it, ii, si)).join('')}</section>`;
  };
  let body;
  if (a.circuit) {
    const rounds = Math.max(...a.items.map((x) => x.sets.length));
    body = Array.from({ length: rounds }, (_, r) => `<h2 class="round">Round ${r + 1}</h2>${a.items.map((it, ii) => (it.sets[r] ? card(it, ii, [r]) : '')).join('')}`).join('');
  } else body = a.items.map((it, ii) => card(it, ii, it.sets.map((_, i) => i))).join('');
  return head(esc(a.focus), { back: '#/gym', right: `<button class="timer" data-a="timer-start" data-min="5" data-label="Warm-up" aria-label="Start 5 minute warm-up">${icon('clock')}Warm-up</button>` }) + bar(n, all.length) + `${body}<button class="btn wide" data-a="run-finish">Finish</button><button class="btn text danger wide" data-a="run-cancel">Discard</button>`;
}
changes.set = (el) => {
  const s = state.gym.active?.items[el.dataset.i]?.sets[el.dataset.s]; if (!s) return;
  const v = num(el.value); s[el.dataset.k] = v === null || v < 0 || v > 1000 ? null : v;
  if (el.dataset.k === 'kg') state.gym.active.items[el.dataset.i].sets.forEach((x, i) => { if (i > el.dataset.s && !x.done) x.kg = s.kg; }); // carry to later sets
  commit();
};
actions['set-done'] = (d) => {
  const a = state.gym.active, it = a.items[d.i], s = it.sets[d.s]; s.done = !s.done;
  if (s.done) {
    const lastOfRound = a.circuit ? !a.items.some((x, i) => i > +d.i && x.sets[d.s]) : +d.s === it.sets.length - 1;
    const left = a.items.some((x) => x.sets.some((y) => !y.done));
    if (left && !it.ss) startTimer('Rest', a.rest[lastOfRound ? 1 : 0], 'rest');
  }
  commit();
};
actions['run-finish'] = () => {
  const a = state.gym.active, open = a.items.flatMap((x) => x.sets).filter((s) => !s.done).length, all = a.items.flatMap((x) => x.sets).length;
  if (open === all) return toast('Tick at least one set first');
  const end = () => {
    state.gym.log.push({ id: uid(), date: a.date, program: a.program, programName: a.programName, name: a.name, focus: a.focus, week: a.week, items: a.items.map(({ ex, target: t, sets }) => ({ ex, target: t, name: getEx(ex).name, sets })) });
    state.gym.active = null; state.timers = state.timers.filter((t) => t.id !== 'rest'); if (a.program === state.gym.program) advance();
    location.hash = '#/gym'; toast('Saved. Now stretch.');
  };
  if (open) confirmSheet('Finish now?', `${open} of ${all} sets are not done.`, 'Finish', end); else { end(); commit(); }
};
actions['run-cancel'] = () => confirmSheet('Discard workout?', 'Your sets are lost.', 'Discard', () => { state.gym.active = null; state.timers = state.timers.filter((t) => t.id !== 'rest'); location.hash = '#/gym'; });

/* ---------- programs ---------- */
function viewPrograms() {
  const cur = state.gym.program;
  return head('Programs', { back: '#/gym', right: ib('plus', 'Make my own plan', 'prog-new') }) + `<section class="list big">${allPrograms().map((p) => linkRow({ href: `#/gym/p/${p.id}`, title: esc(p.name), sub: `${p.weeks} weeks, ${L.perWeek(p)}× a week`, right: p.id === cur ? icon('check') : '' })).join('')}</section><p class="note">From <a href="https://weighttraining.guide/training-programs/" target="_blank" rel="noopener">weighttraining.guide</a></p>`;
}
const dayBoxes = (days) => `<fieldset class="daybox"><legend>Gym days</legend>${DAYS.map((d, i) => `<label><input type="checkbox" name="g${i}" ${days[i] === 'W' ? 'checked' : ''}><span>${d.slice(0, 2)}</span></label>`).join('')}</fieldset>`;
const readDays = (f) => DAYS.map((_, i) => (f[`g${i}`] ? 'W' : 'X')).join('');
function viewProgram(id) {
  const p = getProgram(id), cur = state.gym.program === p.id, st = L.programState(p, cur ? state.gym.done : 0);
  return head(esc(p.name), { back: '#/gym/programs', sub: `${p.weeks} weeks`, right: (p.link ? `<a class="ib" href="${esc(p.link)}" target="_blank" rel="noopener" aria-label="Open on weighttraining.guide">${icon('out')}</a>` : '') + ib('edit', 'Edit plan', 'prog-edit', `data-id="${p.id}"`) }) +
    `<div class="week">${weekCells(p.days, false)}</div>${cur ? '' : `<button class="btn wide" data-a="prog-use" data-id="${p.id}">Use this program</button>`}
    ${p.notes?.length ? `<details class="fold"><summary>Rules</summary><ul class="need">${p.notes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}
    ${p.workouts.map((w, i) => `<details class="fold" ${p.workouts.length === 1 ? 'open' : ''}><summary><b class="let">${esc(w.name)}</b>${esc(w.focus)}<span class="q">${w.items.length}</span></summary>${exList(w, st.week)}<a class="btn text" href="#/gym/edit/${p.id}/${i}">${icon('edit')} Edit</a></details>`).join('')}
    ${state.gym.edits[p.id] ? `<button class="btn text danger wide" data-a="prog-reset" data-id="${p.id}">Restore original</button>` : ''}
    ${p.custom ? `<button class="btn text danger wide" data-a="prog-del" data-id="${p.id}">Delete plan</button>` : ''}`;
}
actions['prog-use'] = (d) => {
  const go = () => { state.gym.program = d.id; state.gym.done = 0; state.gym.deload = false; location.hash = '#/gym'; };
  if (state.gym.done && !state.gym.deload) confirmSheet('Switch program?', 'You start at workout 1. History stays.', 'Switch', go); else { go(); commit(); }
};
const editable = (id) => {
  const c = state.gym.custom.find((p) => p.id === id); if (c) return c;
  return (state.gym.edits[id] ||= clone(PROGRAMS.find((p) => p.id === id)));
};
const planForm = (p) => `${field('Name', 'name', p.name, 'required')}${field('Weeks', 'weeks', p.weeks, 'inputmode="numeric" required')}${dayBoxes(p.days)}${field('Rest, seconds', 'rest', p.rest[0], 'inputmode="numeric"')}`;
const readPlan = (f, p) => {
  const weeks = Math.round(num(f.weeks) || 0), days = readDays(f);
  if (!f.name.trim() || weeks < 1 || weeks > 52 || !days.includes('W')) { toast('Name, 1–52 weeks, 1 gym day'); return false; }
  Object.assign(p, { name: f.name.trim(), weeks, days, rest: [Math.min(600, Math.max(5, num(f.rest) || 60)), p.rest[1]] }); return true;
};
actions['prog-edit'] = (d) => { const p = getProgram(d.id); sheet(`<h2>Edit plan</h2>${planForm(p)}<button class="btn">Save</button>`, (f) => { const t = clone(p); if (!readPlan(f, t)) return false; Object.assign(editable(d.id), t); }); };
actions['prog-new'] = () => sheet(`<h2>New plan</h2>${planForm({ name: 'My plan', weeks: 8, days: 'WXWXWXX', rest: [60, 90] })}${select('Workouts', 'n', ['1', '2', '3', '4', '5'].map((x) => [x, x]), '2')}<button class="btn">Create</button>`, (f) => {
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
  return head(`${esc(p.name)}, ${esc(w.name)}`, { back: `#/gym/p/${p.id}`, right: ib('plus', 'Add exercise', 'it-add', `data-p="${p.id}" data-w="${wi}"`) }) + `<input class="search" data-c="w-name" data-p="${p.id}" data-w="${wi}" value="${esc(w.focus)}" aria-label="Workout name">
    <section class="list">${w.items.map((it, i) => { const e = getEx(it.ex), k = `data-p="${p.id}" data-w="${wi}" data-i="${i}"`; return `<div class="row ed ${it.ss ? 'ss' : ''}"><button class="hit" data-a="it-edit" ${k}><span class="txt"><span class="t">${esc(e.name)}</span><span class="s">${it.sets} × ${esc(it.reps.join(' / '))}</span></span></button>
      <button class="ib" data-a="it-move" data-by="-1" ${k} ${i ? '' : 'disabled'} aria-label="Move up">${icon('up')}</button><button class="ib" data-a="it-move" data-by="1" ${k} ${i < w.items.length - 1 ? '' : 'disabled'} aria-label="Move down">${icon('down')}</button></div>`; }).join('')}</section>
    ${w.items.length ? '' : `<button class="btn ghost wide" data-a="it-add" data-p="${p.id}" data-w="${wi}">${icon('plus')} Add exercise</button>`}`;
}
const exSelect = (cur) => `<label class="fld"><span>Exercise</span><select name="ex">${GROUPS.map((g) => { const l = allEx().filter((e) => e.group === g); return l.length ? `<optgroup label="${cap(g)}">${l.map((e) => `<option value="${esc(e.id)}" ${e.id === cur ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</optgroup>` : ''; }).join('')}</select></label>`;
const repsHint = '9–11, or 45–60s for time. 9–11 / 6–8 alternates by week.';
const itForm = (it) => `${exSelect(it.ex)}${field('Sets', 'sets', it.sets, 'inputmode="numeric" required')}<label class="fld"><span>Reps</span><input name="reps" value="${esc(it.reps.join(' / '))}" required><small>${repsHint}</small></label><label class="chk"><input type="checkbox" name="ss" ${it.ss ? 'checked' : ''}> Superset with next</label>`;
const readIt = (f) => {
  const sets = Math.round(num(f.sets) || 0), reps = f.reps.split('/').map((r) => r.trim().replace(/\s*[-–]\s*/, '–')).filter(Boolean);
  if (sets < 1 || sets > 10 || !reps.length || !reps.every((r) => L.repRange(r))) { toast('Reps like 9–11 or 45–60s'); return null; }
  return { ex: f.ex, sets, reps, ss: !!f.ss };
};
actions['it-add'] = (d) => sheet(`<h2>Add exercise</h2>${itForm({ ex: 'squat-db', sets: 3, reps: ['9–11'] })}<button class="btn">Add</button>`, (f) => { const it = readIt(f); if (!it) return false; editable(d.p).workouts[d.w].items.push(it); });
actions['it-edit'] = (d) => sheet(`<h2>Edit exercise</h2>${itForm(getProgram(d.p).workouts[d.w].items[d.i])}<button class="btn">Save</button><button type="button" class="btn text danger" data-a="it-del" data-p="${d.p}" data-w="${d.w}" data-i="${d.i}">Remove</button>`, (f) => { const it = readIt(f); if (!it) return false; editable(d.p).workouts[d.w].items[d.i] = it; });
actions['it-del'] = (d) => { editable(d.p).workouts[d.w].items.splice(+d.i, 1); actions['close-sheet'](); commit(); };
actions['it-move'] = (d) => { const l = editable(d.p).workouts[d.w].items, i = +d.i, j = i + +d.by; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; commit(); };
changes['w-name'] = (el) => { if (el.value.trim()) editable(el.dataset.p).workouts[el.dataset.w].focus = el.value.trim(); commit(); };

/* ---------- exercise library ---------- */
const lib = { q: '', g: '' };
function viewLibrary() {
  const l = allEx().filter((e) => (!lib.g || e.group === lib.g) && (!lib.q || `${e.name} ${e.equip}`.toLowerCase().includes(lib.q.toLowerCase())));
  return head('Exercises', { back: '#/gym', right: ib('plus', 'Add exercise', 'ex-add') }) + `<input class="search" type="search" data-c="lib-q" placeholder="Search" aria-label="Search exercises" value="${esc(lib.q)}">
    <nav class="chips"><button class="pill" aria-pressed="${!lib.g}" data-a="lib-g" data-g="">All</button>${GROUPS.map((g) => `<button class="pill" aria-pressed="${lib.g === g}" data-a="lib-g" data-g="${g}">${cap(g)}</button>`).join('')}</nav>
    <section class="list">${l.map((e) => `<a class="row link ex" href="#/gym/x/${encodeURIComponent(e.id)}">${thumb(e)}<span class="t">${esc(e.name)}</span></a>`).join('') || '<p class="note">Nothing found</p>'}</section>`;
}
changes['lib-q'] = (el) => { lib.q = el.value; commit(); };
actions['lib-g'] = (d) => { lib.g = d.g; commit(); };
function viewExercise(id) {
  const e = getEx(id); if (e.gone) return head('Removed', { back: '#/gym/exercises' });
  const last = state.gym.log.filter((x) => x.items.some((i) => i.ex === id && i.sets.some((s) => s.done))).slice(-5).reverse(), has = state.ex.photos[id];
  const site = e.link.includes('youtube.com') ? 'Video' : 'Photos';
  return head(esc(e.name), { back: 'history', right: ib('edit', 'Edit exercise', 'ex-edit', `data-id="${esc(id)}"`) }) +
    (has ? `<figure class="pic">${photoSlot(id)}</figure>` : '') + (e.fig ? `<figure class="pic" data-fig="${e.fig}" data-group="${e.group}" data-title="${esc(e.name)}"></figure>` : '') +
    `<p class="chipsline"><span>${cap(e.group)}</span>${e.equip ? e.equip.split(',').map((x) => `<span>${esc(cap(x.trim()))}</span>`).join('') : ''}</p>${e.how ? `<p class="how">${esc(e.how)}</p>` : ''}
    <div class="btns two">${/^https?:\/\//.test(e.link) ? `<a class="btn ghost" href="${esc(e.link)}" target="_blank" rel="noopener">${icon('out')} ${site}</a>` : ''}<label class="btn ghost filebtn">${icon('camera')} ${has ? 'Change' : 'Add photo'}<input type="file" accept="image/*" data-c="photo" data-id="${esc(id)}" aria-label="Add my own photo"></label></div>
    ${last.length ? `<section class="list"><h2>Last</h2>${last.map((x) => `<div class="row"><span class="t">${esc(setsText(x.items.find((i) => i.ex === id).sets))}</span><span class="q">${fmtDay(x.date, { day: 'numeric', month: 'short' })}</span></div>`).join('')}</section>` : ''}
    ${has ? `<button class="btn text danger wide" data-a="photo-del" data-id="${esc(id)}">Remove photo</button>` : ''}`;
}
let stopAnim = () => {};
export function afterGym(root) { stopAnim(); stopAnim = () => {}; const f = root.querySelector('[data-fig]'); if (f) stopAnim = animate(f, f.dataset.fig, f.dataset.group, f.dataset.title); fillPhotos(root); }
changes.photo = async (el) => { const f = el.files[0]; if (!f) return; try { await setPhoto(el.dataset.id, await shrink(f)); commit(); toast('Photo saved'); } catch { toast('Could not read that picture'); } };
actions['photo-del'] = (d) => confirmSheet('Remove photo?', '', 'Remove', async () => { await delPhoto(d.id); });
const exForm = (e, photo) => `${field('Name', 'name', e.name, 'required')}${select('Muscle', 'group', GROUPS.map((g) => [g, cap(g)]), e.group)}${field('Equipment', 'equip', e.equip)}${area('How to do it', 'how', e.how)}${field('Link', 'link', e.link, 'type="url" placeholder="https://"')}${photo ? '<label class="fld"><span>Photo</span><input type="file" name="photo" accept="image/*"></label>' : ''}`;
const readEx = (f) => ({ name: f.name.trim(), group: f.group, equip: f.equip.trim(), how: f.how.trim(), link: /^https?:\/\//.test(f.link) ? f.link : '' });
actions['ex-add'] = () => sheet(`<h2>New exercise</h2>${exForm({ name: '', group: 'chest', equip: '', how: '', link: '' }, true)}<button class="btn">Add</button>`, async (f) => {
  if (!f.name.trim()) return false; const id = 'x' + uid(); state.ex.custom[id] = { id, ...readEx(f) };
  if (f.photo?.size) try { await setPhoto(id, await shrink(f.photo)); } catch { toast('Saved without the photo'); }
  location.hash = `#/gym/x/${id}`;
});
actions['ex-edit'] = (d) => {
  const own = state.ex.custom[d.id];
  sheet(`<h2>Edit exercise</h2>${exForm(getEx(d.id))}<button class="btn">Save</button>${own ? `<button type="button" class="btn text danger" data-a="ex-del" data-id="${esc(d.id)}">Delete</button>` : state.ex.edits[d.id] ? `<button type="button" class="btn text danger" data-a="ex-reset" data-id="${esc(d.id)}">Restore original</button>` : ''}`,
    (f) => { if (!f.name.trim()) return false; if (own) Object.assign(own, readEx(f)); else state.ex.edits[d.id] = readEx(f); });
};
actions['ex-reset'] = (d) => { delete state.ex.edits[d.id]; actions['close-sheet'](); commit(); };
actions['ex-del'] = (d) => {
  const used = allPrograms().filter((p) => p.workouts.some((w) => w.items.some((i) => i.ex === d.id))).map((p) => p.name);
  confirmSheet('Delete this exercise?', `${used.length ? `Also removed from ${esc(used.join(', '))}. ` : ''}No undo.`, 'Delete', async () => {
    for (const p of [...Object.values(state.gym.edits), ...state.gym.custom]) for (const w of p.workouts) w.items = w.items.filter((i) => i.ex !== d.id);
    if (state.ex.photos[d.id]) await delPhoto(d.id); delete state.ex.custom[d.id]; location.hash = '#/gym/exercises';
  });
};

/* ---------- history ---------- */
function viewHistory() {
  const l = [...state.gym.log.map((x) => ({ ...x, k: 'g' })), ...state.sportLog.map((x) => ({ ...x, k: 's' }))].sort((a, b) => (a.date < b.date ? 1 : -1));
  const day = (x) => fmtDay(x.date, { day: 'numeric', month: 'short' });
  return head('History', { back: '#/gym' }) + (l.length ? l.map((x) => (x.k === 'g' ? `<details class="fold"><summary>${icon('gym')}${esc(x.focus)}<span class="q">${day(x)}</span></summary>${x.items.map((i) => `<p class="hx"><span>${esc(i.name)}</span><b>${esc(setsText(i.sets)) || '–'}</b></p>`).join('')}<button class="btn text danger" data-a="log-del" data-id="${x.id}">Delete</button></details>`
    : `<details class="fold"><summary>${icon(sportIcon(x.type))}${esc(x.type)}, ${x.min} min<span class="q">${day(x)}</span></summary>${x.dist || x.note ? `<p class="needs">${x.dist ? `${x.dist} m` : ''} ${esc(x.note)}</p>` : ''}<button class="btn text danger" data-a="sport-del" data-id="${x.id}">Delete</button></details>`)).join('') : '<p class="note">Empty</p>');
}
actions['log-del'] = (d) => confirmSheet('Delete workout?', 'No undo.', 'Delete', () => { state.gym.log = state.gym.log.filter((x) => x.id !== d.id); });
actions['sport-del'] = (d) => confirmSheet('Delete entry?', 'No undo.', 'Delete', () => { state.sportLog = state.sportLog.filter((x) => x.id !== d.id); });

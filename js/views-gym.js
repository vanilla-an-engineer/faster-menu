import { state, save, getPhoto, setPhoto, delPhoto, shrink } from './store.js';
import * as L from './logic.js';
import { EXERCISES, GROUPS, LOWER, PROGRAMS } from './data-gym.js';
import { figure, animate } from './figures.js';
import { DAYS } from './data-food.js';
import { actions, area, bar, changes, commit, confirmSheet, esc, field, fmtShort, head, icon, kg, linkRow, lines, num, select, sheet, startTimer, tick, today, toast, uid } from './ui.js';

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

/* ---------- today card ---------- */
const sportOn = (date) => state.sport[L.dow(date)];
export function gymToday(date) {
  const p = getProgram(state.gym.program), st = L.programState(p, state.gym.done), sport = sportOn(date), rows = [];
  const did = state.gym.log.find((x) => x.date === date), sdid = state.sportLog.filter((x) => x.date === date);
  if (did) rows.push(linkRow({ href: '#/gym/history', title: `Gym: ${esc(did.programName)}, workout ${esc(did.name)}`, sub: 'Done', left: `<span class="disc ok">${tick}</span>` }));
  else if (state.gym.deload) rows.push(linkRow({ href: '#/gym', title: 'Deload week', sub: 'Rest or train lightly', left: `<span class="disc">${icon('gym')}</span>` }));
  else if (L.isGymDay(p, date) && date >= today()) {
    const w = p.workouts[st.workout], isNow = date === today();
    rows.push(linkRow({ href: '#/gym', title: isNow ? `Gym: ${esc(w.focus)}` : 'Gym day', sub: isNow ? `${esc(p.name)}, week ${st.week}, workout ${w.name}` : esc(p.name), left: `<span class="disc">${icon('gym')}</span>` }));
  }
  for (const s of sdid) rows.push(linkRow({ href: '#/gym/history', title: esc(s.type), sub: `${s.min} min${s.dist ? `, ${esc(s.dist)} m` : ''}`, left: `<span class="disc ok">${tick}</span>` }));
  if (sport && !sdid.some((s) => s.type === sport)) rows.push(`<button class="row link" data-a="sport-log" data-type="${esc(sport)}" data-date="${date}"><span class="disc blue">${icon('swim')}</span><span class="txt"><span class="t">${esc(sport)}</span><span class="s">${sport === 'Swim' ? '30–40 minutes. ' : ''}Tap to log it</span></span>${icon('next')}</button>`);
  if (!rows.length) rows.push('<p class="empty">Rest day. The 10,000 steps still count.</p>');
  return `<section class="card list"><h2>Training</h2>${rows.join('')}</section>`;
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
  let h = head('Gym', { sub: esc(p.name) + (g.deload ? ', finished' : `, week ${st.week} of ${p.weeks}`) });
  if (g.active) h += `<section class="card tip"><h2>Workout in progress</h2><p>${esc(g.active.programName)}, ${esc(g.active.focus)}</p><a class="btn" href="#/gym/run">Continue</a></section>`;
  if (g.deload) {
    const nx = nextProgram(p.id);
    h += `<section class="card"><h2>Deload week</h2><p>You finished ${esc(p.name)}. Rest or train lightly for one week so your body recovers.</p><div class="btns">${nx ? `<button class="btn" data-a="prog-use" data-id="${nx.id}">Week is over: start ${esc(nx.name)}</button>` : ''}
      <button class="btn ghost" data-a="prog-use" data-id="${p.id}">Repeat ${esc(p.name)}</button></div></section>`;
  } else {
    h += `<section class="card list"><h2>Next: ${esc(w.focus)} <span class="cnt">workout ${st.done + 1} of ${st.total}</span></h2>${bar(st.done, st.total)}
      ${p.circuit ? `<p class="needs">Circuit: one set of each exercise in a row, ${w.items[0]?.sets || 2} rounds.</p>` : ''}${g.active ? '' : '<button class="btn wide" data-a="run-start">Start workout</button>'}
      ${exList(w, st.week)}
      <div class="btns two"><a class="btn small ghost" href="#/gym/edit/${p.id}/${st.workout}">Change exercises</a><button class="btn small ghost" data-a="run-skip">Skip this one</button></div></section>`;
  }
  h += `<section class="card list"><h2>Your week<button class="ib dim" data-a="week-edit" aria-label="Edit week">${icon('edit')}</button></h2><div class="week">${DAYS.map((d, i) => {
    const gym = !g.deload && p.days[i] === 'W', s = state.sport[i];
    return `<div class="${i === L.dow(today()) ? 'now' : ''}"><b>${d.slice(0, 2)}</b><span class="${gym ? 'g' : ''}">${gym ? 'Gym' : ''}</span><span class="${s ? 'p' : ''}">${esc(s)}</span></div>`;
  }).join('')}</div>${p.days.split('').some((x, i) => x === 'W' && state.sport[i] === 'Swim') && !g.deload ? '<p class="needs">Some days have both gym and swim. Tap the pencil to move the swim.</p>' : ''}</section>
    <button class="btn ghost wide" data-a="sport-log" data-type="Swim" data-date="${today()}">${icon('swim')} Log a swim or other sport</button>
    <section class="card list">${linkRow({ href: '#/gym/programs', title: 'Programs', sub: 'Beginner to Muscle and Strength 3, or your own' })}${linkRow({ href: '#/gym/exercises', title: 'Exercises', sub: `${allEx().length} with drawings. Add your own with a photo` })}${linkRow({ href: '#/gym/history', title: 'History', sub: `${g.log.length} workouts, ${state.sportLog.length} other` })}</section>`;
  return h;
}
const exList = (w, week) => w.items.map((it, i) => {
  const e = getEx(it.ex), linked = it.ss || w.items[i - 1]?.ss;
  return `<a class="row link ex ${linked ? 'ss' : ''}" href="#/gym/x/${encodeURIComponent(e.id)}">${thumb(e)}<span class="txt"><span class="t">${esc(e.name)}</span><span class="s">${esc(target(it, week))}${it.ss ? ', superset with next' : ''}</span></span>${icon('next')}</a>`;
}).join('');

actions['week-edit'] = () => {
  const opts = [['', 'Nothing'], ['Swim', 'Swim'], ['Walk', 'Walk'], ['Run', 'Run'], ['Bike', 'Bike'], ['Football', 'Football'], ['Other sport', 'Other sport']];
  sheet(`<h2>Other sports in your week</h2><p>Gym days come from your program. Pick what else you do. Gym and swim on one day is fine.</p>${DAYS.map((d, i) => select(d, `d${i}`, opts, state.sport[i])).join('')}<button class="btn">Save</button>`, (f) => { state.sport = DAYS.map((_, i) => f[`d${i}`]); });
};
actions['sport-log'] = (d) => {
  const types = ['Swim', 'Walk', 'Run', 'Bike', 'Football', 'Other sport'];
  sheet(`<h2>Log a sport</h2>${select('Sport', 'type', types.map((x) => [x, x]), d.type)}${field('Date', 'date', d.date, `type="date" max="${today()}" required`)}${field('Minutes', 'min', '', 'inputmode="numeric" required')}${field('Distance in metres, if you know it', 'dist', '', 'inputmode="numeric"')}${field('Note', 'note')}<button class="btn">Save</button>`, (f) => {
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
actions['run-skip'] = () => confirmSheet('Skip this workout?', 'It counts as done in the plan but is not saved in your history.', 'Skip it', () => { advance(); });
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
  const a = state.gym.active; if (!a) return head('Workout', { back: '#/gym' }) + '<p class="lead">No workout is running. Start one from the Gym tab.</p>';
  const all = a.items.flatMap((x) => x.sets), n = all.filter((s) => s.done).length;
  const card = (it, ii, sis) => {
    const e = getEx(it.ex), last = lastFor(it.ex), up = last && L.progression(last.sets, last.target, LOWER.has(e.group));
    return `<section class="card run ${it.ss ? 'ss' : ''}"><a class="exh" href="#/gym/x/${encodeURIComponent(e.id)}">${thumb(e)}<span class="txt"><span class="t">${esc(e.name)}</span><span class="s">${it.target.replace(/s$/, ' sec')}${last ? `. Last: ${esc(setsText(last.sets))}` : ''}</span></span></a>
      ${up ? `<p class="hint">You hit the top last time. Add up to ${up} kg.</p>` : ''}${sis.map((si) => setRow(it, ii, si)).join('')}${it.ss ? '<p class="needs">Superset: go straight to the next exercise.</p>' : ''}</section>`;
  };
  let body;
  if (a.circuit) {
    const rounds = Math.max(...a.items.map((x) => x.sets.length));
    body = Array.from({ length: rounds }, (_, r) => `<h2 class="round">Round ${r + 1}</h2>${a.items.map((it, ii) => (it.sets[r] ? card(it, ii, [r]) : '')).join('')}`).join('');
  } else body = a.items.map((it, ii) => card(it, ii, it.sets.map((_, i) => i))).join('');
  return head(esc(a.focus), { back: '#/gym', sub: `${esc(a.programName)}, week ${a.week}, workout ${esc(a.name)}` }) + `<div class="prog"><p><b>${n}</b> of ${all.length} sets done</p>${bar(n, all.length)}</div>
    <p class="lead">Warm up for 5 minutes first.</p>${body}<button class="btn wide" data-a="run-finish">Finish workout</button><button class="btn text danger wide" data-a="run-cancel">Throw this workout away</button>`;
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
    location.hash = '#/gym'; toast('Workout saved. Now stretch.');
  };
  if (open) confirmSheet('Finish now?', `${open} of ${all} sets are not ticked. They are saved as not done.`, 'Finish', end); else { end(); commit(); }
};
actions['run-cancel'] = () => confirmSheet('Throw it away?', 'The sets you ticked in this workout are lost.', 'Throw away', () => { state.gym.active = null; state.timers = state.timers.filter((t) => t.id !== 'rest'); location.hash = '#/gym'; });

/* ---------- programs ---------- */
function viewPrograms() {
  const cur = state.gym.program;
  return head('Programs', { back: '#/gym' }) + `<p class="lead">Do them from top to bottom. After each block with a deload you take one easy week.</p><section class="card list">${allPrograms().map((p) => linkRow({ href: `#/gym/p/${p.id}`, title: esc(p.name), sub: `${esc(p.sub)}, ${p.weeks} weeks, ${L.perWeek(p)} days a week${p.deload ? ', then deload' : ''}`, right: p.id === cur ? '<span class="tag">Now</span>' : '' })).join('')}</section>
    <button class="btn ghost wide" data-a="prog-new">${icon('plus')} Make my own plan</button><p class="note">Exercises, sets, reps and schedules follow the men’s programs on <a href="https://weighttraining.guide/training-programs/" target="_blank" rel="noopener">weighttraining.guide</a>.</p>`;
}
const dayBoxes = (days) => `<fieldset class="daybox"><legend>Gym days</legend>${DAYS.map((d, i) => `<label><input type="checkbox" name="g${i}" ${days[i] === 'W' ? 'checked' : ''}><span>${d.slice(0, 2)}</span></label>`).join('')}</fieldset>`;
const readDays = (f) => DAYS.map((_, i) => (f[`g${i}`] ? 'W' : 'X')).join('');
function viewProgram(id) {
  const p = getProgram(id), cur = state.gym.program === p.id, st = L.programState(p, cur ? state.gym.done : 0);
  return head(esc(p.name), { back: '#/gym/programs', sub: `${esc(p.sub)}, ${p.weeks} weeks`, right: `<button class="ib" data-a="prog-edit" data-id="${p.id}" aria-label="Edit plan details">${icon('edit')}</button>` }) +
    `<div class="week card">${DAYS.map((d, i) => `<div><b>${d.slice(0, 2)}</b><span class="${p.days[i] === 'W' ? 'g' : ''}">${p.days[i] === 'W' ? 'Gym' : ''}</span></div>`).join('')}</div>
    ${p.notes?.length ? `<section class="card"><h2>How it works</h2><ul class="need">${p.notes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
    ${p.workouts.map((w, i) => `<section class="card list"><h2>${esc(w.name)}: ${esc(w.focus)}<a class="ib dim" href="#/gym/edit/${p.id}/${i}" aria-label="Edit workout ${esc(w.name)}">${icon('edit')}</a></h2>${w.items.length ? exList(w, st.week) : '<p class="empty">No exercises yet. Tap the pencil to add some.</p>'}</section>`).join('')}
    ${cur ? '<p class="lead">This is your current program.</p>' : `<button class="btn wide" data-a="prog-use" data-id="${p.id}">Use this program</button>`}
    ${p.link ? `<a class="btn ghost wide" href="${esc(p.link)}" target="_blank" rel="noopener">${icon('out')} Open on weighttraining.guide</a>` : ''}
    ${state.gym.edits[p.id] ? `<button class="btn text danger wide" data-a="prog-reset" data-id="${p.id}">Go back to the original program</button>` : ''}
    ${p.custom ? `<button class="btn text danger wide" data-a="prog-del" data-id="${p.id}">Delete this plan</button>` : ''}`;
}
actions['prog-use'] = (d) => {
  const go = () => { state.gym.program = d.id; state.gym.done = 0; state.gym.deload = false; location.hash = '#/gym'; };
  if (state.gym.done && !state.gym.deload) confirmSheet('Switch program?', 'You start the new one at workout 1. Your history stays.', 'Switch', go); else { go(); commit(); }
};
const editable = (id) => {
  const c = state.gym.custom.find((p) => p.id === id); if (c) return c;
  return (state.gym.edits[id] ||= clone(PROGRAMS.find((p) => p.id === id)));
};
const planForm = (p) => `${field('Name', 'name', p.name, 'required')}${field('Weeks', 'weeks', p.weeks, 'inputmode="numeric" required')}${dayBoxes(p.days)}${field('Rest between sets, seconds', 'rest', p.rest[0], 'inputmode="numeric"')}`;
const readPlan = (f, p) => {
  const weeks = Math.round(num(f.weeks) || 0), days = readDays(f);
  if (!f.name.trim() || weeks < 1 || weeks > 52 || !days.includes('W')) { toast('Add a name, 1–52 weeks and at least one gym day'); return false; }
  Object.assign(p, { name: f.name.trim(), weeks, days, rest: [Math.min(600, Math.max(5, num(f.rest) || 60)), p.rest[1]] }); return true;
};
actions['prog-edit'] = (d) => { const p = getProgram(d.id); sheet(`<h2>Edit plan</h2>${planForm(p)}<button class="btn">Save</button>`, (f) => { const t = clone(p); if (!readPlan(f, t)) return false; Object.assign(editable(d.id), t); }); };
actions['prog-new'] = () => sheet(`<h2>Make my own plan</h2>${planForm({ name: 'My plan', weeks: 8, days: 'WXWXWXX', rest: [60, 90] })}${select('How many different workouts', 'n', ['1', '2', '3', '4', '5'].map((x) => [x, x]), '2')}<button class="btn">Create, then add exercises</button>`, (f) => {
  const p = { id: 'p' + uid(), custom: true, sub: 'My own plan', rest: [60, 90], notes: [], workouts: Array.from({ length: +f.n }, (_, i) => ({ name: 'ABCDE'[i], focus: `Workout ${'ABCDE'[i]}`, items: [] })) };
  if (!readPlan(f, p)) return false; state.gym.custom.push(p); location.hash = `#/gym/p/${p.id}`;
});
actions['prog-reset'] = (d) => confirmSheet('Go back to the original?', 'Your changes to this program are removed. Your history stays.', 'Go back', () => { delete state.gym.edits[d.id]; });
actions['prog-del'] = (d) => confirmSheet('Delete this plan?', 'This cannot be undone. Your history stays.', 'Delete', () => {
  state.gym.custom = state.gym.custom.filter((p) => p.id !== d.id); if (state.gym.program === d.id) { state.gym.program = 'b1'; state.gym.done = 0; state.gym.deload = false; } location.hash = '#/gym/programs';
});

/* ---------- edit one workout ---------- */
function viewEdit(id, wi) {
  const p = getProgram(id), w = p.workouts[wi]; if (!w) return viewPrograms();
  return head(`Edit ${esc(w.name)}`, { back: `#/gym/p/${p.id}`, sub: esc(p.name) }) + `<section class="card list">
    <label class="row inp"><span class="txt"><span class="t">Name</span></span><input class="wide" data-c="w-name" data-p="${p.id}" data-w="${wi}" value="${esc(w.focus)}"></label></section>
    <section class="card list">${w.items.map((it, i) => { const e = getEx(it.ex), k = `data-p="${p.id}" data-w="${wi}" data-i="${i}"`; return `<div class="row ed">${thumb(e)}<button class="txt" data-a="it-edit" ${k}><span class="t">${esc(e.name)}</span><span class="s">${it.sets} × ${esc(it.reps.join(' / '))}${it.ss ? ', superset with next' : ''}</span></button>
      <button class="ib" data-a="it-move" data-by="-1" ${k} ${i ? '' : 'disabled'} aria-label="Move up">${icon('up')}</button><button class="ib" data-a="it-move" data-by="1" ${k} ${i < w.items.length - 1 ? '' : 'disabled'} aria-label="Move down">${icon('down')}</button></div>`; }).join('') || '<p class="empty">No exercises yet.</p>'}</section>
    <button class="btn wide" data-a="it-add" data-p="${p.id}" data-w="${wi}">${icon('plus')} Add exercise</button>`;
}
const exSelect = (cur) => `<label class="fld"><span>Exercise</span><select name="ex">${GROUPS.map((g) => { const l = allEx().filter((e) => e.group === g); return l.length ? `<optgroup label="${cap(g)}">${l.map((e) => `<option value="${esc(e.id)}" ${e.id === cur ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</optgroup>` : ''; }).join('')}</select></label>`;
const repsHint = 'For example 9–11, or 45–60s for seconds. Use / for reps that change every week: 9–11 / 6–8';
const itForm = (it) => `${exSelect(it.ex)}${field('Sets', 'sets', it.sets, 'inputmode="numeric" required')}<label class="fld"><span>Reps</span><input name="reps" value="${esc(it.reps.join(' / '))}" required><small>${repsHint}</small></label><label class="chk"><input type="checkbox" name="ss" ${it.ss ? 'checked' : ''}> Superset with the next exercise</label>`;
const readIt = (f) => {
  const sets = Math.round(num(f.sets) || 0), reps = f.reps.split('/').map((r) => r.trim().replace(/\s*[-–]\s*/, '–')).filter(Boolean);
  if (sets < 1 || sets > 10 || !reps.length || !reps.every((r) => L.repRange(r))) { toast('Use 1–10 sets and reps like 9–11 or 45–60s'); return null; }
  return { ex: f.ex, sets, reps, ss: !!f.ss };
};
actions['it-add'] = (d) => sheet(`<h2>Add exercise</h2>${itForm({ ex: 'squat-db', sets: 3, reps: ['9–11'] })}<button class="btn">Add</button>`, (f) => { const it = readIt(f); if (!it) return false; editable(d.p).workouts[d.w].items.push(it); });
actions['it-edit'] = (d) => sheet(`<h2>Edit exercise</h2>${itForm(getProgram(d.p).workouts[d.w].items[d.i])}<button class="btn">Save</button><button type="button" class="btn text danger" data-a="it-del" data-p="${d.p}" data-w="${d.w}" data-i="${d.i}">Remove from this workout</button>`, (f) => { const it = readIt(f); if (!it) return false; editable(d.p).workouts[d.w].items[d.i] = it; });
actions['it-del'] = (d) => { editable(d.p).workouts[d.w].items.splice(+d.i, 1); actions['close-sheet'](); commit(); };
actions['it-move'] = (d) => { const l = editable(d.p).workouts[d.w].items, i = +d.i, j = i + +d.by; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; commit(); };
changes['w-name'] = (el) => { if (el.value.trim()) editable(el.dataset.p).workouts[el.dataset.w].focus = el.value.trim(); commit(); };

/* ---------- exercise library ---------- */
const lib = { q: '', g: '' };
function viewLibrary() {
  const l = allEx().filter((e) => (!lib.g || e.group === lib.g) && (!lib.q || `${e.name} ${e.equip}`.toLowerCase().includes(lib.q.toLowerCase())));
  return head('Exercises', { back: '#/gym', right: `<button class="ib" data-a="ex-add" aria-label="Add exercise">${icon('plus')}</button>` }) + `<input class="search" type="search" data-c="lib-q" placeholder="Search name or equipment" aria-label="Search exercises" value="${esc(lib.q)}">
    <nav class="chips"><button class="pill" aria-pressed="${!lib.g}" data-a="lib-g" data-g="">All</button>${GROUPS.map((g) => `<button class="pill" aria-pressed="${lib.g === g}" data-a="lib-g" data-g="${g}">${cap(g)}</button>`).join('')}</nav>
    <section class="card list">${l.map((e) => `<a class="row link ex" href="#/gym/x/${encodeURIComponent(e.id)}">${thumb(e)}<span class="txt"><span class="t">${esc(e.name)}</span><span class="s">${cap(e.group)}${e.equip ? `, ${esc(e.equip.toLowerCase())}` : ''}</span></span>${icon('next')}</a>`).join('') || '<p class="empty">Nothing found. Add it with the plus button.</p>'}</section>`;
}
changes['lib-q'] = (el) => { lib.q = el.value; commit(); };
actions['lib-g'] = (d) => { lib.g = d.g; commit(); };
function viewExercise(id) {
  const e = getEx(id); if (e.gone) return head('Exercise', { back: '#/gym/exercises' }) + '<p class="lead">This exercise was removed.</p>';
  const last = state.gym.log.filter((x) => x.items.some((i) => i.ex === id && i.sets.some((s) => s.done))).slice(-5).reverse(), has = state.ex.photos[id];
  return head(esc(e.name), { back: 'history', sub: cap(e.group), right: `<button class="ib" data-a="ex-edit" data-id="${esc(id)}" aria-label="Edit exercise">${icon('edit')}</button>` }) +
    (has ? `<figure class="card pic">${photoSlot(id)}</figure>` : '') + (e.fig ? `<figure class="card pic" data-fig="${e.fig}" data-group="${e.group}" data-title="${esc(e.name)}"></figure>` : has ? '' : `<p class="lead">No picture yet. Add one below.</p>`) +
    `<section class="card"><h2>How to do it</h2><p>${esc(e.how) || 'No notes yet. Tap the pencil to add some.'}</p>${e.equip ? `<p class="note">You need: ${esc(e.equip.toLowerCase())}</p>` : ''}</section>
    ${/^https?:\/\//.test(e.link) ? `<a class="btn wide" href="${esc(e.link)}" target="_blank" rel="noopener">${icon('out')} ${e.link.includes('weighttraining.guide') ? 'Pictures on weighttraining.guide' : e.link.includes('youtube.com') ? 'Watch on YouTube' : 'Open link'}</a>` : ''}
    <label class="btn ghost wide filebtn">${icon('plus')} ${has ? 'Change my photo' : 'Add my own photo'}<input type="file" accept="image/*" data-c="photo" data-id="${esc(id)}"></label>
    ${has ? `<button class="btn text danger wide" data-a="photo-del" data-id="${esc(id)}">Remove my photo</button>` : ''}
    ${last.length ? `<section class="card list"><h2>Last results</h2>${last.map((x) => `<div class="row"><span class="txt"><span class="t">${esc(setsText(x.items.find((i) => i.ex === id).sets))}</span><span class="s">${fmtShort(x.date)}</span></span></div>`).join('')}</section>` : ''}`;
}
let stopAnim = () => {};
export function afterGym(root) { stopAnim(); stopAnim = () => {}; const f = root.querySelector('[data-fig]'); if (f) stopAnim = animate(f, f.dataset.fig, f.dataset.group, f.dataset.title); fillPhotos(root); }
changes.photo = async (el) => { const f = el.files[0]; if (!f) return; try { await setPhoto(el.dataset.id, await shrink(f)); commit(); toast('Photo saved on this phone'); } catch { toast('That file could not be read as a picture'); } };
actions['photo-del'] = (d) => confirmSheet('Remove your photo?', 'The drawing stays.', 'Remove', async () => { await delPhoto(d.id); });
const exForm = (e, photo) => `${field('Name', 'name', e.name, 'required')}${select('Muscle', 'group', GROUPS.map((g) => [g, cap(g)]), e.group)}${field('Equipment', 'equip', e.equip)}${area('How to do it', 'how', e.how)}${field('Link', 'link', e.link, 'type="url" placeholder="https://"')}${photo ? '<label class="fld"><span>Photo</span><input type="file" name="photo" accept="image/*"></label>' : ''}`;
const readEx = (f) => ({ name: f.name.trim(), group: f.group, equip: f.equip.trim(), how: f.how.trim(), link: /^https?:\/\//.test(f.link) ? f.link : '' });
actions['ex-add'] = () => sheet(`<h2>New exercise</h2>${exForm({ name: '', group: 'chest', equip: '', how: '', link: '' }, true)}<button class="btn">Add exercise</button>`, async (f) => {
  if (!f.name.trim()) return false; const id = 'x' + uid(); state.ex.custom[id] = { id, ...readEx(f) };
  if (f.photo?.size) try { await setPhoto(id, await shrink(f.photo)); } catch { toast('The photo could not be read. The exercise is saved without it.'); }
  location.hash = `#/gym/x/${id}`;
});
actions['ex-edit'] = (d) => {
  const own = state.ex.custom[d.id];
  sheet(`<h2>Edit exercise</h2>${exForm(getEx(d.id))}<button class="btn">Save</button>${own ? `<button type="button" class="btn text danger" data-a="ex-del" data-id="${esc(d.id)}">Delete this exercise</button>` : state.ex.edits[d.id] ? `<button type="button" class="btn text danger" data-a="ex-reset" data-id="${esc(d.id)}">Go back to the original text</button>` : ''}`,
    (f) => { if (!f.name.trim()) return false; if (own) Object.assign(own, readEx(f)); else state.ex.edits[d.id] = readEx(f); });
};
actions['ex-reset'] = (d) => { delete state.ex.edits[d.id]; actions['close-sheet'](); commit(); };
actions['ex-del'] = (d) => {
  const used = allPrograms().filter((p) => p.workouts.some((w) => w.items.some((i) => i.ex === d.id))).map((p) => p.name);
  confirmSheet('Delete this exercise?', `${used.length ? `It is also taken out of ${esc(used.join(', '))}. ` : ''}This cannot be undone.`, 'Delete', async () => {
    for (const p of [...Object.values(state.gym.edits), ...state.gym.custom]) for (const w of p.workouts) w.items = w.items.filter((i) => i.ex !== d.id);
    if (state.ex.photos[d.id]) await delPhoto(d.id); delete state.ex.custom[d.id]; location.hash = '#/gym/exercises';
  });
};

/* ---------- history ---------- */
function viewHistory() {
  const l = [...state.gym.log.map((x) => ({ ...x, k: 'g' })), ...state.sportLog.map((x) => ({ ...x, k: 's' }))].sort((a, b) => (a.date < b.date ? 1 : -1));
  return head('History', { back: '#/gym' }) + (l.length ? l.map((x) => (x.k === 'g' ? `<details class="card"><summary><span class="txt"><span class="t">${esc(x.programName)}, ${esc(x.focus)}</span><span class="s">${fmtShort(x.date)}, week ${x.week}</span></span></summary>${x.items.map((i) => `<p class="hx"><b>${esc(i.name)}</b><span>${esc(setsText(i.sets)) || 'not done'}</span></p>`).join('')}<button class="btn text danger" data-a="log-del" data-id="${x.id}">Delete</button></details>`
    : `<section class="card hs"><span class="disc blue">${icon('swim')}</span><span class="txt"><span class="t">${esc(x.type)}, ${x.min} min${x.dist ? `, ${x.dist} m` : ''}</span><span class="s">${fmtShort(x.date)}${x.note ? `. ${esc(x.note)}` : ''}</span></span><button class="ib dim" data-a="sport-del" data-id="${x.id}" aria-label="Delete">${icon('x')}</button></section>`)).join('') : '<p class="lead">Nothing yet. Finished workouts and swims show up here.</p>');
}
actions['log-del'] = (d) => confirmSheet('Delete this workout?', 'This cannot be undone. Your place in the program stays the same.', 'Delete', () => { state.gym.log = state.gym.log.filter((x) => x.id !== d.id); });
actions['sport-del'] = (d) => confirmSheet('Delete this entry?', 'This cannot be undone.', 'Delete', () => { state.sportLog = state.sportLog.filter((x) => x.id !== d.id); });

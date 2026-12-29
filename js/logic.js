// Pure date, shopping, gym and body-weight rules. No DOM, so they can be tested with node --test.

export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const dow = (s) => (parse(s).getDay() + 6) % 7; // Monday = 0
export const mondayOf = (s) => addDays(s, -dow(s));
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
export const nextMonday = (s) => (dow(s) === 0 ? s : addDays(s, 7 - dow(s)));

/** A day ends when you go to bed, not at midnight: until 4 in the morning it is still the day before. */
export const DAY_START = 4;
export const dayOf = (ms) => iso(new Date(ms - DAY_START * 36e5));

/** 1-based plan week, 0 before the start, null when there is no start date. */
export function planWeek(start, date) {
  if (!start) return null;
  const d = daysBetween(start, date);
  return d < 0 ? 0 : Math.floor(d / 7) + 1;
}

/** The nearest given weekday, 3 days either side, but never before `min`. The plan's first
 *  shop and cook is the Sunday before week 1, so nothing may land on an earlier week. */
function near(day, date, min) {
  let diff = day - dow(date);
  if (diff > 3) diff -= 7;
  if (diff < -3) diff += 7;
  let r = addDays(date, diff);
  while (min && r < min) r = addDays(r, 7);
  return r;
}
/** Date of the shopping trip a list belongs to: the nearest one, 3 days either side.
 *  Sunday's list is open Thu-Wed, Wednesday's list Sun-Sat, then ticks start fresh. */
export const tripDate = (trip, date, start) => near(trip === 'sun' ? 6 : 2, date, start && addDays(start, -1));
export const defaultTrip = (date, start) => (dow(date) <= 2 && !(start && date < start) ? 'wed' : 'sun');

/** Which cooking session matters on a date: today's, else the next one. */
export const sessionDate = (day, date, start, fresh) => near(day, date, start && (fresh ? start : addDays(start, -1)));

/* ---------- gym ---------- */
export const perWeek = (p) => [...p.days].filter((c) => c === 'W').length;
export const totalSessions = (p) => p.weeks * perWeek(p);

/** Where you are in a program after `done` workouts. Workouts rotate A, B, C... */
export function programState(p, done) {
  const total = totalSessions(p);
  return {
    total, done, finished: done >= total,
    week: Math.min(p.weeks, Math.floor(done / perWeek(p)) + 1),
    workout: done % p.workouts.length,
  };
}
/** Rep target for a week; programs can alternate over a 2 or 3 week cycle. */
export const repsFor = (item, week) => item.reps[(week - 1) % item.reps.length];
/** A gym day of the program. p.moved: { from: to } for workouts that were moved to another day. */
export function isGymDay(p, date) {
  const plan = (x) => p.days[dow(x)] === 'W', m = p.moved || {};
  return (plan(date) && !m[date]) || Object.keys(m).some((x) => m[x] === date && plan(x));
}
/** Is a workout still to do on a day? `done`: the dates of finished workouts, `now`: today.
 *  A workout done early covers the next gym day of that week. One you missed stays for the day after, marked 'late'. */
export function gymOpen(p, done, now, date) {
  if (date < now || done.includes(date)) return '';
  const week = (x, to) => { const l = []; for (let y = mondayOf(x); y <= to; y = addDays(y, 1)) l.push(y); return l; }, planned = (x) => week(x, x).filter((y) => isGymDay(p, y)).length;
  const had = (x) => done.filter((y) => y >= mondayOf(x) && y <= now).length + week(x, addDays(x, -1)).filter((y) => y >= now && gymOpen(p, done, now, y)).length;
  if (isGymDay(p, date)) return had(date) < planned(date) ? 'open' : '';
  const last = addDays(date, -1);
  return date === now && isGymDay(p, last) && !done.includes(last) && done.filter((y) => y >= mondayOf(last) && y <= last).length < planned(last) ? 'late' : '';
}

export function repRange(r) {
  const m = /^(\d+)–(\d+)(s?)$/.exec(r) || /^(\d+)()(s?)$/.exec(r);
  return m ? { lo: +m[1], hi: +(m[2] || m[1]), time: m[3] === 's' } : null;
}
/** All sets at the top of the range last time -> suggest a small increase (max 2.5 / 5 kg). */
export function progression(lastSets, target, lower) {
  const r = repRange(target);
  if (!r || r.time || !lastSets?.length) return null;
  const done = lastSets.filter((s) => s.done);
  if (!done.length || done.length < lastSets.length) return null;
  if (!done.every((s) => s.reps >= r.hi && s.kg > 0)) return null;
  return lower ? 5 : 2.5;
}

/* ---------- body weight ---------- */
/** Average per Monday-based week. */
export function weeklyAverages(weigh) {
  const w = {};
  for (const [d, kg] of Object.entries(weigh)) (w[mondayOf(d)] ||= []).push(kg);
  return Object.keys(w).sort().map((week) => ({ week, n: w[week].length, avg: w[week].reduce((a, b) => a + b, 0) / w[week].length }));
}
/** The plan's rule: losing over 0.7 kg a week for 2 weeks means eat more.
 *  The running week only counts once it has 3 weigh-ins. */
export function losingTooFast(weigh, today) {
  const cur = mondayOf(today);
  const a = weeklyAverages(weigh).filter((x) => x.week < cur || x.n >= 3).slice(-3);
  if (a.length < 3) return false;
  if (addDays(a[0].week, 7) !== a[1].week || addDays(a[1].week, 7) !== a[2].week) return false;
  const loss = (x, y) => Math.round((x.avg - y.avg) * 100) / 100; // so 0.7000001 does not count as over 0.7
  return loss(a[0], a[1]) > 0.7 && loss(a[1], a[2]) > 0.7;
}

// Rules for doing a workout: what comes next, how long to rest, which weight, records. No DOM, so it can be tested.
import { mondayOf, progression, repRange } from './logic.js';

export const doneSets = (it) => it.sets.filter((s) => s.done).length;
export const isOpen = (it) => it.sets.some((s) => !s.done);
/** Exercises done together: a whole circuit, a superset, or one exercise alone. */
export function blocks(items, circuit) {
  if (circuit) return [items.map((_, i) => i)];
  const out = []; let b = null;
  items.forEach((it, i) => { if (b) b.push(i); else out.push((b = [i])); if (!it.ss) b = null; });
  return out;
}
/** The exercise to do next, or -1 when all is done. Whatever order you did things in, it goes to
 *  what has the fewest sets. `skip`: not this one now, its machine is taken. */
export function nextItem({ items, circuit, later = [] }, cur, skip = false) {
  const n = items.length, open = items.map((_, i) => i).filter((i) => isOpen(items[i]) && !(skip && i === cur));
  if (!open.length) return skip && items[cur] && isOpen(items[cur]) ? cur : -1;
  const all = blocks(items, circuit), late = (i) => later.includes(i), away = (i) => (i - cur - 1 + 2 * n) % n;
  const pick = (b) => b.filter((i) => open.includes(i)).sort((x, y) => doneSets(items[x]) - doneSets(items[y]) || late(x) - late(y) || away(x) - away(y))[0];
  const at = all.findIndex((b) => b.includes(cur)), turn = all.map((_, k) => all[(at + k) % all.length]);
  const rest = turn.filter((b) => pick(b) !== undefined), ready = rest.filter((b) => !b.some(late));
  return pick(ready[0] || rest[0]);
}
/** Seconds of rest after a set, on the way from exercise `cur` to `next`. */
export function restAfter({ items, circuit, rest = [60, 90] }, cur, next) {
  if (next < 0) return 0;
  const it = items[cur], r = repRange(it.target), heavy = r && !r.time && r.hi <= 5 ? 180 : 0;
  if (circuit) return next === cur ? Math.max(rest[0], 90) : doneSets(items[next]) >= doneSets(it) ? rest[1] : rest[0];
  const same = blocks(items).find((b) => b.includes(cur)).includes(next);
  if (same && next !== cur && doneSets(items[next]) < doneSets(it)) return 0; // superset: straight to the partner
  return Math.max(same ? rest[0] : rest[1], heavy);
}

/* ---------- weights ---------- */
/** Estimated one-rep max (Epley). */
export const e1rm = (kg, reps) => (kg > 0 && reps > 0 ? (reps === 1 ? kg : kg * (1 + reps / 30)) : 0);
const down = (v, step) => Math.max(step, Math.floor(v / step + 1e-9) * step);
// also the German and Russian words, for exercises you add yourself
const EZ = /EZ bar|SZ|EZ-/, BAR = /Barbell|langhantel|штанг/i, DB = /dumbbell|kurzhantel|гантел/i, STACK = /cable|machine|kabel|maschine|gerät|тренаж|блок/i;
export const TWO = /Dumbbells|Kurzhanteln|Гантели/i;
export const barOf = (equip) => (EZ.test(equip) ? 10 : BAR.test(equip) ? 20 : 0);
export const stepFor = (equip) => (EZ.test(equip) || BAR.test(equip) ? 2.5 : DB.test(equip) ? 2 : STACK.test(equip) ? 5 : 2.5);
export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
/** Plates for one side of the bar; `off` is what the plates cannot make. */
export function plates(kg, bar) {
  let side = (kg - bar) / 2; const list = [];
  for (const p of PLATES) while (side >= p - 1e-9) { list.push(p); side -= p; }
  return { list, off: Math.round(side * 200) / 100 };
}
/** Lighter sets before the first working set. */
export function warmups(kg, bar, step) {
  const out = [];
  if (bar && kg > bar) out.push({ kg: bar, reps: 10 });
  for (const [f, reps] of [[0.5, 8], [0.7, 5], [0.85, 2]]) { const w = down(kg * f, step); if (w > (out.at(-1)?.kg || 0) && w < kg && w >= bar) out.push({ kg: w, reps }); }
  return out;
}
/** Weights for today from earlier workouts, newest first: [{ target, sets }].
 *  why: up (every rep done), down (too heavy), est (other rep range, worked out from your best set), same */
export function suggest(history, target, lower, step, count) {
  const r = repRange(target), did = (h) => h.sets.filter((s) => s.done), last = history.find((h) => did(h).length);
  const all = (kg, why, diff = 0) => ({ kgs: Array(count).fill(kg), why, diff });
  if (!last) return all(null, 'new');
  const same = history.find((h) => h.target === target && did(h).length), sets = did(same || last), top = Math.max(...sets.map((s) => s.kg || 0));
  if (!top) return all(null, 'same');
  if (!r || r.time) return all(top, 'same');
  if (!same) { const best = Math.max(...sets.map((s) => e1rm(s.kg, s.reps))); return best ? all(down(best / (1 + r.hi / 30), step), 'est') : all(top, 'same'); }
  const up = progression(same.sets, same.target, lower) || (sets.length === same.sets.length && sets.every((s) => s.rir >= 4 && s.reps >= r.lo) ? 2.5 : 0);
  if (up) { const add = Math.max(step, Math.round(up / step) * step); return all(top + add, 'up', add); }
  if (sets.every((s) => s.reps < r.lo)) { const kg = Math.min(down(top * 0.95, step), top - step > 0 ? top - step : top); return all(kg, 'down', kg - top); }
  return { kgs: Array.from({ length: count }, (_, i) => same.sets[i]?.kg ?? top), why: 'same', diff: 0 };
}

/* ---------- records and totals ---------- */
/** Best results of one exercise in earlier workouts, or null. */
export function best(history) {
  const s = history.flatMap((h) => h.sets).filter((x) => x.done && (x.kg || x.reps)); if (!s.length) return null;
  const max = s.reduce((a, b) => (e1rm(b.kg, b.reps) > e1rm(a.kg, a.reps) ? b : a));
  return { kg: Math.max(...s.map((x) => x.kg || 0)), e1: e1rm(max.kg, max.reps), set: max, reps: Math.max(...s.filter((x) => !x.kg).map((x) => x.reps || 0), 0) };
}
/** Is this set a record? '' when not, or when there is nothing to beat yet. */
export function record(old, s) {
  if (!old || !s.reps) return '';
  if (s.kg > 0) return s.kg > old.kg && old.kg ? 'Heaviest' : e1rm(s.kg, s.reps) > old.e1 + 0.05 && old.e1 ? 'Strongest' : '';
  return old.reps && !old.kg && s.reps > old.reps ? 'Longest' : '';
}
/** Total weight moved. Two dumbbells count twice. */
export const volume = (items, twoOf) => Math.round(items.reduce((t, it) => t + it.sets.reduce((v, s) => v + (s.done && s.kg && s.reps ? s.kg * s.reps * (twoOf(it.ex) ? 2 : 1) : 0), 0), 0));
/** Done sets per muscle group between two dates: [[group, sets]], most first. */
export function muscleSets(log, from, to, groupOf) {
  const o = {}; for (const x of log) if (x.date >= from && x.date <= to) for (const it of x.items) { const n = doneSets(it); if (n) { const g = groupOf(it.ex); o[g] = (o[g] || 0) + n; } }
  return Object.entries(o).sort((a, b) => b[1] - a[1]);
}
export function weeklyVolume(log, twoOf) { const o = {}; for (const x of log) o[mondayOf(x.date)] = (o[mondayOf(x.date)] || 0) + volume(x.items, twoOf); return o; }
/** Milliseconds trained up to a moment, without the pauses. */
export const trained = (a, until) => Math.max(0, until - a.t0 - [...(a.breaks || []), ...(a.paused ? [[a.paused, Infinity]] : [])].reduce((s, [from, to]) => s + Math.max(0, Math.min(to, until) - from), 0));
/** Rough length of a workout in minutes: 40 seconds a set plus the rests. */
export function minutes(w, circuit, rest) {
  const sets = w.items.reduce((s, i) => s + i.sets, 0), n = w.items.length, rounds = Math.max(0, ...w.items.map((i) => i.sets));
  const pause = circuit ? (sets - rounds) * rest[0] + (rounds - 1) * rest[1] : (sets - n) * rest[0] + (n - 1) * rest[1];
  return Math.round((sets * 40 + pause) / 300) * 5 + 5;
}

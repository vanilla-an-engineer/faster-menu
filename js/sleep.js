// Sleep rules: how long a night was, and what is usual. No DOM, so they can be tested with node --test.
// A night belongs to the morning it ends on: state.sleep['2027-01-05'] = { bed: '23:10', up: '07:00', q: 1 to 3 }.
import { addDays } from './logic.js';

export const GOAL_H = 7; // 7 to 9 hours is the goal, so 7 fills the ring
export const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const clock = (m) => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
/** Hours between two clock times, over midnight if needed. */
export const hoursOf = (bed, up) => ((mins(up) - mins(bed) + 1440) % 1440) / 60;
/** Swapped or mistyped times give a night nobody sleeps. */
export const plausible = (h) => h >= 1 && h <= 16;
/** 7.75 -> "7:45" */
export const hm = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
/** Minutes since noon, so 23:50 and 00:10 lie next to each other. */
export const sinceNoon = (t) => (mins(t) + 720) % 1440;

/** The last n nights up to a day, oldest first: { date, h, bed, up, q }; h is null when nothing was noted. */
export function nights(s, end, n) {
  return Array.from({ length: n }, (_, i) => { const date = addDays(end, i - n + 1), x = s.sleep[date], h = s.habits[date]?.sleep; return { date, h: h > 0 ? h : null, ...(x && h > 0 ? x : {}) }; });
}
/** Averages of the nights that were noted: hours, usual bed and wake-up time. */
export function usual(list) {
  const l = list.filter((x) => x.h), t = l.filter((x) => x.bed), avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const bed = avg(t.map((x) => sinceNoon(x.bed))), up = avg(t.map((x) => sinceNoon(x.bed) + hoursOf(x.bed, x.up) * 60));
  return { n: l.length, h: avg(l.map((x) => x.h)), bed: bed === null ? null : clock(bed + 720), up: up === null ? null : clock(up + 720) };
}
/** What the form starts with, so most mornings need one tap. `now`: the time as a Date, `bedAt`: when "Going to bed" was tapped. */
export function guess(s, date, today, now) {
  const old = s.sleep[date]; if (old) return { ...old };
  const last = Object.keys(s.sleep).filter((d) => d < date).sort().map((d) => s.sleep[d]).at(-1) || { bed: '23:00', up: '07:00' };
  const five = (d) => clock(Math.round((d.getHours() * 60 + d.getMinutes()) / 5) * 5), live = date === today, h = now.getHours();
  const bed = live && s.bedAt && now - s.bedAt > 0 && now - s.bedAt < 16 * 36e5 ? five(new Date(s.bedAt)) : last.bed;
  const up = live && h >= 4 && h < 11 && plausible(hoursOf(bed, five(now))) ? five(now) : last.up;
  return plausible(hoursOf(bed, up)) ? { bed, up } : { bed: last.bed, up: last.up };
}

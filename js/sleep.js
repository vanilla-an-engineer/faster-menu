// Sleep rules: how long a night was, and what is usual. No DOM, so they can be tested with node --test.
// A night belongs to the morning it ends on: state.sleep['2027-01-05'] = { bed: '23:10', up: '07:00', q: 1 to 3 }.
import { addDays, parse } from './logic.js';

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
/** Notes a night. `auto`: worked out by the app and not checked by you. */
export function setNight(s, date, { bed, up, q, auto }) {
  s.sleep[date] = { bed, up, ...(q ? { q } : {}), ...(auto ? { auto: 1 } : {}) }; (s.habits[date] ||= {}).sleep = Math.round(hoursOf(bed, up) * 100) / 100;
}
/** Nights of the last week that nobody filled in, as far as the signals show them. The last night is left for you to check. */
export function fillNights(s, today, now) {
  let n = 0;
  for (let i = 1; i <= 6; i++) { const date = addDays(today, -i); if (s.habits[date]?.sleep) continue; const g = guess(s, date, today, now); if (g.est) { setNight(s, date, { ...g, auto: 1 }); n++; } }
  return n;
}
/** The app was opened or left. Of one visit only the start and the end stay. */
export function mark(s, t) {
  const l = (s.marks || []).filter((x) => x > t - 14 * 24 * H), n = l.length; if (n > 1 && t - l[n - 1] < 3e5 && l[n - 1] - l[n - 2] < 18e5) l[n - 1] = t; else if (l[n - 1] !== t) l.push(t);
  s.marks = l;
}
/** Averages of the nights that were noted: hours, usual bed and wake-up time. */
export function usual(list) {
  const l = list.filter((x) => x.h), t = l.filter((x) => x.bed), avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const bed = avg(t.map((x) => sinceNoon(x.bed))), up = avg(t.map((x) => sinceNoon(x.bed) + hoursOf(x.bed, x.up) * 60));
  return { n: l.length, h: avg(l.map((x) => x.h)), bed: bed === null ? null : clock(bed + 720), up: up === null ? null : clock(up + 720) };
}
const H = 36e5;
/** Works out a night from when the phone was used: the longest quiet stretch, measured by how much of 22:00 to 8:00 it covers.
 *  s.signs: charger and alarm. s.marks: this app opened or left. s.bedAt: "Going to bed" was tapped, so sleep cannot start before it.
 *  Returns { a, z } in ms, or null when the signals do not show a believable night. */
export function quiet(s, date, extra = []) {
  const at = (d, h) => { const x = parse(d); x.setHours(h); return x.getTime(); }, from = at(addDays(date, -1), 18), to = at(date, 14), night = [at(addDays(date, -1), 22), at(date, 8)];
  const tap = s.bedAt > from && s.bedAt < to ? s.bedAt : 0, inside = (t) => t >= (tap || from) && t <= to, use = [...(s.marks || []), ...extra].filter(inside), signs = (s.signs || []).filter(inside), pts = [...new Set([...use, ...signs, ...(tap ? [tap] : [])])].sort((x, y) => x - y);
  const gaps = []; pts.forEach((p, i) => { if (i && p - pts[i - 1] >= H) gaps.push({ a: pts[i - 1], z: p }); });
  // up for a moment at night: unplugged and plugged in again, or a look at the phone after going to bed
  for (let i = gaps.length - 1; i > 0; i--) {
    const x = gaps[i - 1], y = gaps[i], near = (l) => l.filter((t) => t >= x.z && t <= y.a).length, h = new Date(x.z).getHours();
    if (y.a - x.z <= H / 2 && h < 6 && (tap || (near(signs) > 1 && !near(use) && x.a >= from + 2 * H)) && y.z - x.a <= 12 * H) gaps.splice(i - 1, 2, { a: x.a, z: y.z });
  }
  const cover = (g) => Math.min(g.z, night[1]) - Math.max(g.a, night[0]), best = gaps.filter((g) => g.z - g.a >= 3 * H && g.z - g.a <= 12 * H && cover(g) > 0).sort((x, y) => cover(y) - cover(x) || y.a - x.a)[0];
  return best || null;
}
/** Was "Going to bed" tapped for this night, and not already for the next one? */
export const ofNight = (s, date) => s.bedAt && s.bedAt < parse(date).getTime() + 14 * H;
/** What the form starts with, so most mornings need one tap. `now`: the time as a Date. `est`: worked out from the phone. */
export function guess(s, date, today, now) {
  const old = s.sleep[date]; if (old) return { ...old };
  const last = Object.keys(s.sleep).filter((d) => d < date).sort().map((d) => s.sleep[d]).at(-1) || { bed: '23:00', up: '07:00' };
  const five = (d) => clock(Math.round((d.getHours() * 60 + d.getMinutes()) / 5) * 5), live = date === today, h = now.getHours();
  const q = quiet(s, date, live ? [now.getTime()] : []); if (q) { const bed = five(new Date(q.a)), up = five(new Date(q.z)); if (plausible(hoursOf(bed, up))) return { bed, up, est: true }; }
  const bed = live && ofNight(s, date) && now - s.bedAt > 0 && now - s.bedAt < 16 * 36e5 ? five(new Date(s.bedAt)) : last.bed;
  const up = live && h >= 4 && h < 11 && plausible(hoursOf(bed, five(now))) ? five(now) : last.up;
  return plausible(hoursOf(bed, up)) ? { bed, up } : { bed: last.bed, up: last.up };
}

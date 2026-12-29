// Shopping, cooking, training and sport moved to another day, for one time only.
// state.moved['shop:wed:2027-01-06'] = { to: '2027-01-07', swaps: [[date, slot]] }. Everything else keeps using the day of the plan as the key.
import { state } from './store.js';
import * as L from './logic.js';
import { COOK } from './data-food.js';

const real = (id, date) => state.moved[`${id}:${date}`]?.to || date;
export const tripReal = (trip, date) => real(`shop:${trip}`, date);
export const cookReal = (s, date) => real(`cook:${s}`, date);
/** After a move to a later day the old list stays open for two days more, before the next one takes over. */
const older = (id, date, now) => { const p = L.addDays(date, -7), r = real(id, p); return r > p && L.daysBetween(r, now) <= 2 ? p : date; };
/** The trip or cooking session that is open on a day, by its day in the plan. */
export const tripDay = (trip, now) => older(`shop:${trip}`, L.tripDate(trip, now, state.start), now);
export const sessionDay = (s, now) => older(`cook:${s}`, L.sessionDate(COOK[s].day, now, state.start, COOK[s].fresh), now);
/** The list to open first: the next trip. */
export function nextTrip(now) {
  const l = ['wed', 'sun'].map((t) => [t, tripReal(t, tripDay(t, now))]).filter((x) => x[1] >= now).sort((a, b) => (a[1] < b[1] ? -1 : 1));
  return l[0]?.[0] || L.defaultTrip(now, state.start);
}
/** Moves of one kind as { from: to }. */
export const movesOf = (kind) => Object.fromEntries(Object.entries(state.moved).filter(([k]) => k.startsWith(`${kind}:`)).map(([k, v]) => [k.slice(kind.length + 1), v.to]));
/** The day of the plan behind something that stands on a day now. */
export const sourceOf = (kind, date) => Object.entries(movesOf(kind)).find(([, to]) => to === date)?.[0] || date;
/** Sports of a day after moves. */
export function sportsOn(date) {
  const m = movesOf('sport'), own = m[date] ? '' : state.sport[L.dow(date)];
  return [...(own ? [{ type: own, from: date }] : []), ...Object.keys(m).filter((f) => m[f] === date && state.sport[L.dow(f)]).map((f) => ({ type: state.sport[L.dow(f)], from: f }))];
}
export function setMove(id, to, swaps = []) {
  const from = id.slice(-10); for (const k of Object.keys(state.moved)) if (L.daysBetween(k.slice(-10), from) > 90) delete state.moved[k];
  if (to === from) delete state.moved[id]; else state.moved[id] = { to, ...(swaps.length ? { swaps } : {}) };
}

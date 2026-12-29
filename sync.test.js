import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SETUP, mergeSync, parseSync, takeDates } from './js/sync.js';
import { fillNights, guess, mark, quiet } from './js/sleep.js';
import { iso } from './js/logic.js';
import { W } from './js/words.js';

const T = (d, h, m = 0) => new Date(2027, 0, d, h, m).getTime(), NOW = T(7, 7, 10), DAY = '2027-01-07';
const st = (o = {}) => ({ sleep: {}, habits: {}, weigh: {}, signs: [], marks: [], bedAt: null, sync: null, ...o });
const span = (q) => q && [q.a, q.z].map((t) => new Date(t).toTimeString().slice(0, 5)).join('-');

test('dates are read the way an iPhone writes them in any region', () => {
  const want = T(6, 22, 50);
  for (const s of ['6 Jan 2027 at 22:50', '6 January 2027 at 22:50', 'Jan 6, 2027 at 10:50\u202FPM', '06.01.2027, 22:50', '6. Jan. 2027 um 22:50', '6 янв. 2027 г., 22:50', '6 января 2027 г. в 22:50', '1/6/27, 10:50 PM', '06/01/2027, 22:50', '2027-01-06 22:50', '2027-01-06T22:50:00']) assert.deepEqual(takeDates(s.replace(/\u202F/g, ' '), NOW).times, [want], s);
  assert.deepEqual(takeDates('2027-01-06T20:50:00Z 2027-01-06T22:50:00+02:00 2027-01-06T22:50:00+0200', NOW).times, Array(3).fill(Date.UTC(2027, 0, 6, 20, 50)));
  assert.equal(takeDates('Jan 7, 2027 at 12:05 AM', NOW).times[0], T(7, 0, 5)); assert.equal(iso(new Date(takeDates('2027-01-06', NOW).times[0])), '2027-01-06');
});
test('the text of the shortcut: lists below each other or in pairs', () => {
  const list = parseSync('Night\n6 Jan 2027 at 22:50\n7 Jan 2027 at 07:05\n\nSteps\n5 Jan 2027 at 00:00\n6 Jan 2027 at 00:00\n8.432\n10,250\nWeight\n6 Jan 2027 at 07:00\n84,3', NOW);
  assert.deepEqual(list, { signs: [T(6, 22, 50), T(7, 7, 5)], steps: { '2027-01-05': 8432, '2027-01-06': 10250 }, weigh: { '2027-01-06': 84.3 }, bad: [] });
  const pairs = parseSync('night\nsteps\n2027-01-05 8432.6 count\n2027-01-06T00:00:00+02:00 950\nweight:\n6 Jan 2027 at 07:00 186 lb\n6 Jan 2027 at 21:00 190 lb', NOW);
  assert.deepEqual([pairs.steps, pairs.weigh], [{ '2027-01-05': 8433, '2027-01-06': 950 }, { '2027-01-06': 84.4 }]);
  assert.deepEqual(parseSync('night\nsteps\n5 Jan 2027\n6 Jan 2027\n8432\nweight\n', NOW).bad, ['steps']); // one number missing: no guessing
  assert.equal(parseSync('buy milk 6 Jan 2027', NOW), null); assert.equal(parseSync('', NOW), null);
  assert.deepEqual(parseSync('steps\n31 Dec 2026 at 09:00\n100\n8 Jan 2027\n5', NOW).steps, {}); // half a day, and tomorrow
});
test('the longest quiet stretch is the night', () => {
  assert.equal(span(quiet(st({ signs: [T(6, 22, 50), T(7, 7, 0), T(7, 7, 5)] }), DAY)), '22:50-07:00');
  assert.equal(span(quiet(st({ signs: [T(6, 22, 50), T(7, 7, 0)], marks: [T(6, 23, 30)], bedAt: T(6, 23, 20) }), DAY)), '23:30-07:00', 'used after the tap');
  assert.equal(span(quiet(st({ signs: [T(6, 18, 5), T(7, 1, 30), T(7, 7, 0)] }), DAY)), '01:30-07:00', 'a long evening away is not sleep');
  assert.equal(span(quiet(st({ signs: [T(6, 23, 0), T(7, 3, 0), T(7, 3, 6), T(7, 7, 0)] }), DAY)), '23:00-07:00', 'unplugged for a moment');
  assert.equal(span(quiet(st({ signs: [T(6, 21, 30), T(7, 7, 0)], marks: [T(7, 2, 0)], bedAt: T(6, 22, 40) }), DAY)), '22:40-07:00', 'a look at the phone after going to bed');
  assert.equal(quiet(st({ signs: [T(7, 7, 0)] }), DAY), null); assert.equal(quiet(st({ signs: [T(6, 18, 0), T(7, 9, 0)] }), DAY), null, 'fifteen hours is not a night'); assert.equal(quiet(st(), DAY), null);
  assert.deepEqual(guess(st({ signs: [T(6, 22, 52), T(7, 6, 58)] }), DAY, DAY, new Date(NOW)), { bed: '22:50', up: '07:00', est: true });
});
test('pasting keeps what you typed, and only fills gaps', () => {
  const s = st({ habits: { '2027-01-05': { steps: 9000 }, '2027-01-06': { sleep: 8 } }, sleep: { '2027-01-06': { bed: '23:00', up: '07:00' } }, weigh: { '2027-01-06': 84 }, signs: [T(4, 23), T(5, 6, 30)] });
  const r = parseSync('night\n5 Jan 2027 at 22:00\n6 Jan 2027 at 05:00\nsteps\n5 Jan 2027\n6 Jan 2027\n7 Jan 2027\n8432\n10250\n300\nweight\n5 Jan 2027\n6 Jan 2027\n84.4\n85', NOW);
  mergeSync(s, r, NOW); mergeSync(s, r, NOW); assert.equal(s.signs.length, 4); assert.equal(fillNights(s, DAY, new Date(NOW)), 1);
  assert.deepEqual(s.habits, { '2027-01-05': { steps: 9000, sleep: 7.5 }, '2027-01-06': { sleep: 8, steps: 10250 } }); // today's 300 steps wait for the evening
  assert.deepEqual(s.weigh, { '2027-01-05': 84.4, '2027-01-06': 84 }); assert.deepEqual(s.sleep['2027-01-05'], { bed: '23:00', up: '06:30', auto: 1 });
  mergeSync(s, r, T(7, 19)); assert.equal(s.habits[DAY].steps, 300);
});
test('one visit to the app leaves its start and its end', () => {
  const s = st(); for (const m of [0, 1, 3, 7, 11]) mark(s, T(7, 6, m)); assert.deepEqual(s.marks, [T(7, 6, 0), T(7, 6, 11)]); mark(s, T(7, 9)); assert.equal(s.marks.length, 3); mark(s, T(28, 9)); assert.equal(s.marks.length, 1);
});
test('the setup steps are translated', () => assert.deepEqual(SETUP.flatMap(([t, , l]) => [t, ...l.flatMap((x) => x.slice(0, 2))]).filter((x) => !W[x]), []));

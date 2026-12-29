import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guess, hm, hoursOf, nights, plausible, usual } from './js/sleep.js';

test('a night is counted over midnight', () => {
  assert.equal(hoursOf('23:15', '07:00'), 7.75); assert.equal(hoursOf('00:30', '08:00'), 7.5); assert.equal(hm(7.75), '7:45'); assert.equal(hm(7.999), '8:00');
  assert.deepEqual([hoursOf('07:00', '07:00'), hoursOf('07:00', '23:30'), hoursOf('23:00', '07:00')].map(plausible), [false, false, true]);
});
const s = { sleep: { '2027-01-05': { bed: '23:40', up: '07:00', q: 3 }, '2027-01-06': { bed: '00:20', up: '08:00' } }, habits: { '2027-01-04': { sleep: 6 }, '2027-01-05': { sleep: 7.33 }, '2027-01-06': { sleep: 7.67 } }, bedAt: null };
test('usual times average around midnight, and old entries without times count for the hours', () => {
  const l = nights(s, '2027-01-07', 5), u = usual(l);
  assert.deepEqual(l.map((x) => x.h), [null, 6, 7.33, 7.67, null]); assert.equal(u.n, 3); assert.equal(u.h, 7); assert.equal(u.bed, '00:00'); assert.equal(u.up, '07:30');
  assert.deepEqual(usual([]), { n: 0, h: null, bed: null, up: null });
});
test('the form starts with a good guess', () => {
  const at = (d, h, m) => new Date(2027, 0, d, h, m), day = '2027-01-07';
  assert.deepEqual(guess(s, '2027-01-05', day, at(7, 8, 0)), s.sleep['2027-01-05']);
  assert.deepEqual(guess({ ...s, bedAt: at(6, 23, 12).getTime() }, day, day, at(7, 6, 48)), { bed: '23:10', up: '06:50', est: true });
  assert.deepEqual(guess(s, day, day, at(7, 15, 0)), { bed: '00:20', up: '08:00' }); // afternoon: last night's times
  assert.deepEqual(guess({ ...s, bedAt: at(5, 23, 0).getTime() }, day, day, at(7, 9, 0)), { bed: '00:20', up: '09:00' }); // a tap from days ago does not count
  assert.deepEqual(guess({ sleep: {}, habits: {} }, day, day, at(7, 21, 0)), { bed: '23:00', up: '07:00' });
});

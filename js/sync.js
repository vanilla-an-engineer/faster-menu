// Reads the text the iPhone shortcut copies: when the phone was charged or the alarm rang, steps and weight from Health. No DOM.
// Dates may come in any of the usual ways an iPhone writes them, because everybody's region setting is different.
import { addDays, iso } from './logic.js';

const MON = { jan: 1, янв: 1, feb: 2, фев: 2, mar: 3, mär: 3, мар: 3, apr: 4, апр: 4, may: 5, mai: 5, мая: 5, май: 5, jun: 6, июн: 6, jul: 7, июл: 7, aug: 8, авг: 8, sep: 9, сен: 9, oct: 10, okt: 10, окт: 10, nov: 11, ноя: 11, dec: 12, dez: 12, дек: 12 };
const CLOCK = '(?:,?\\s*(?:at|um|в)?\\s*(\\d{1,2}):(\\d\\d)(?::\\d\\d)?(?:\\s*([ap])\\.?m\\.?)?)?', NAME = `(${Object.keys(MON).join('|')})\\p{L}*\\.?`;
const DATE = new RegExp([
  '(\\d{4}-\\d\\d-\\d\\d(?:[T ]\\d\\d:\\d\\d(?::\\d\\d(?:\\.\\d+)?)?(?:Z|[+-]\\d\\d:?\\d\\d)?)?)', // 2026-12-29T22:50:00+02:00
  `(\\d{1,2})([./])(\\d{1,2})[./](\\d{4}|\\d\\d)(?!\\d)${CLOCK}`,                                   // 29.12.2026, 22:50 and 12/29/26, 10:50 PM
  `(\\d{1,2})\\.?\\s+${NAME},?\\s+(\\d{4})(?:\\s*г\\.?)?${CLOCK}`,                                  // 29 Dec 2026 at 22:50
  `${NAME}\\s+(\\d{1,2}),?\\s+(\\d{4})${CLOCK}`,                                                    // Dec 29, 2026 at 10:50 PM
].join('|'), 'giu');
const time = (y, m, d, h, min, ap) => { y = +y < 100 ? 2000 + +y : +y; h = +(h || 0); if (ap) h = (h % 12) + (/p/i.test(ap) ? 12 : 0); const t = new Date(y, m - 1, +d, h, +(min || 0)); return t.getMonth() === m - 1 && t.getDate() === +d && h < 24 ? t.getTime() : NaN; };
/** Takes the dates out of a text: { times: [ms], rest }. `now` tells 3/12 from 12/3: the one that was lately is right. */
export function takeDates(text, now) {
  const times = [], lately = (t) => t <= now + 864e5 && t > now - 60 * 864e5;
  const rest = text.replace(DATE, (...a) => {
    const [, is, n1, sep, n2, y2, h2, m2, p2, d3, mo3, y3, h3, m3, p3, mo4, d4, y4, h4, m4, p4] = a; let t;
    if (is) t = is.length === 10 ? time(...is.split('-')) : new Date(is.replace(' ', 'T').replace(/([+-]\d\d)(\d\d)$/, '$1:$2')).getTime();
    else if (n1) { const dm = time(y2, +n2, n1, h2, m2, p2), md = time(y2, +n1, n2, h2, m2, p2); t = sep === '/' && lately(md) && !(lately(dm) && !p2) ? md : lately(dm) || !lately(md) ? dm : md; }
    else if (d3) t = time(y3, MON[mo3.toLowerCase()], d3, h3, m3, p3); else t = time(y4, MON[mo4.toLowerCase()], d4, h4, m4, p4);
    times.push(t); return ' ; ';
  });
  return { times, rest };
}
/** Steps: 8.432 and 8,432 are thousands. Weight: they are decimals. */
const number = (s, steps) => +(steps ? s.replace(/[.,\s](?=\d{3}(?!\d))/g, '') : s).replace(',', '.');
const numbers = (s, steps) => [...s.matchAll(steps ? /\d+(?:[., ]\d{3}(?!\d))*(?:[.,]\d+)?/g : /\d+(?:[.,]\d+)?/g)].map((m) => number(m[0], steps));

/** { signs: [ms], steps: { date: n }, weigh: { date: kg }, bad: ['steps'] } or null when the text is something else. */
export function parseSync(text, now) {
  const part = { night: '', steps: '', weight: '' }; let cur = 'night', heads = 0;
  for (const line of String(text).slice(0, 5e5).normalize('NFC').replace(/[\u00A0\u202F\u2009]/g, ' ').replace(/[\u200E\u200F\u200B]/g, '').split(/\r?\n/)) {
    const m = /^\s*(night|steps|weight)\b\s*:?/i.exec(line); if (m) { cur = m[1].toLowerCase(); heads++; }
    part[cur] += `${m ? line.slice(m[0].length) : line}\n`;
  }
  if (!heads) return null;
  const out = { signs: [], steps: {}, weigh: {}, bad: [] }, today = iso(new Date(now));
  out.signs = [...new Set(takeDates(part.night, now).times.filter((t) => t <= now + 6e4 && t > now - KEEP))].sort((a, b) => a - b);
  for (const k of ['steps', 'weight']) {
    const { times, rest } = takeDates(part[k], now), n = numbers(rest, k === 'steps');
    if (times.length !== n.length || times.some(Number.isNaN)) { out.bad.push(k); continue; } // never guess which number belongs to which day
    const lb = k === 'weight' && /\blbs?\b/i.test(rest);
    times.map((t, i) => [t, n[i]]).sort((a, b) => a[0] - b[0]).forEach(([t, v]) => {
      const d = iso(new Date(t)); if (d > today || d < addDays(today, -6)) return; // the 7th day back is cut off in the middle
      if (k === 'steps') { if (v > 0) out.steps[d] = Math.round((out.steps[d] || 0) + v); }
      else { const kg = Math.round((lb ? v * 0.45359 : v) * 10) / 10; if (kg >= 30 && kg <= 300) out.weigh[d] ??= kg; } // the first of a day is the morning one
    });
  }
  for (const d of Object.keys(out.steps)) if (out.steps[d] > 200000) delete out.steps[d];
  return out;
}
export const KEEP = 14 * 864e5;
/** Puts what was read into the app's data. What you typed stays; steps only ever go up. Today's steps wait for the evening. */
export function mergeSync(s, r, now) {
  const today = iso(new Date(now)), late = new Date(now).getHours() >= 18;
  s.signs = [...new Set([...(s.signs || []), ...r.signs])].filter((t) => t > now - KEEP).sort((a, b) => a - b);
  for (const [d, n] of Object.entries(r.steps)) if ((d !== today || late) && n > (s.habits[d]?.steps || 0)) (s.habits[d] ||= {}).steps = n;
  for (const [d, kg] of Object.entries(r.weigh)) s.weigh[d] ??= kg;
  s.sync = { t: now, night: r.signs.length, steps: Object.keys(r.steps).length, weight: Object.keys(r.weigh).length };
}

/* ---------- how to set it up on the iPhone ---------- */
// The names of actions stay English in every language, because they were checked in English only.
export const SETUP = [
  ['Phone signals at night', 'moon', [
    ['Open Shortcuts, then Automation, + and Charger', 'Choose Is Connected and Is Disconnected, then Run Immediately.'],
    ['Choose New Blank Automation and add Append to Text File', 'Text: the variable Current Date. File path: faster-menu.txt. Make New Line: on.'],
    ['Do the same once more with Alarm', 'Any alarm, Run Immediately and the same action. This one is optional.'],
  ]],
  ['The shortcut', 'layers', [
    ['Make a new shortcut and add Find Health Samples', 'Type is Steps, Start Date is in the last 7 days, Group By Day.'],
    ['Add Find Health Samples once more', 'Type is Weight, Start Date is in the last 7 days. It stays empty until a smart scale writes to Health.'],
    ['Add Get File from Folder', 'Folder: Shortcuts. File path: faster-menu.txt. Error If Not Found: off.'],
    ['Add Get Text from Input', 'It reads the file from the step before.'],
    ['Add Text and fill it like this', 'Tap a Health variable to choose Start Date or Value.', 1],
    ['Add Copy to Clipboard', 'Then add the shortcut to the Home Screen, next to this app.'],
  ]],
  ['Every morning', 'dawn', [
    ['Tap the shortcut, open this app and tap From iPhone', 'Allow Health access and pasting the first time. Check the night, then save.'],
  ]],
];
export const TEMPLATE = [['night'], ['', 'Text'], ['steps'], ['', 'Steps: Start Date'], ['', 'Steps: Value'], ['weight'], ['', 'Weight: Start Date'], ['', 'Weight: Value']];

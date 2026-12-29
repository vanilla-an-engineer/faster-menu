// The app in three languages. Everything is written, saved and worked out in English;
// tr() turns it into the chosen language only when it is shown, and back() undoes that for text typed into a form.
import { W } from './words.js';

export const LANGS = { en: 'English', de: 'Deutsch', ru: 'Русский' };
const LOCALE = { en: 'en-GB', de: 'de-DE', ru: 'ru-RU' }, COL = { de: 0, ru: 1 };
const DAY2 = { de: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] };
let cur = 'en', rev = null;
export const lang = () => cur;
export const locale = () => LOCALE[cur];
export function setLang(l) { cur = Object.keys(LANGS).includes(l) ? l : 'en'; rev = null; }

/** Which form a number takes: English and German one/other, Russian one/few/many. Fractions: ½ Packung, 1,5 порции. */
function form(n) {
  n = Math.abs(n);
  if (cur !== 'ru') return n > 0 && n <= 1 ? 0 : 1;
  if (!Number.isInteger(n)) return 1;
  const a = n % 10, b = n % 100;
  return a === 1 && b !== 11 ? 0 : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 1 : 2;
}
/** A number with the decimal sign of the language. */
export const dec = (v) => (cur === 'en' ? `${v ?? ''}` : String(v ?? '').replace('.', ','));
const fill = (s, v) => s.replace(/\{(\w+)(?::([^}]*))?\}/g, (m, k, f) => { if (!(k in v)) return m; const x = v[k]; if (f) { const l = f.split('/'); return l[form(x)] ?? l.at(-1); } return typeof x === 'number' ? dec(x) : x; });
const HALF = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
/** "Chicken breast, 200 g" or just "3 slices": a food of the database with its amount, put together from its parts. */
function amountText(s) {
  const m = /^(?:(.+), )?(\d+(?:\.\d+)?)(?: (g|ml|[a-z]{3,}?)s?)?$/.exec(s); if (!m || (m[1] && !W[m[1]]) || (m[3] && m[3].length > 2 && !W[`#${m[3]}`])) return '';
  const n = +m[2], r = n % 1, amt = HALF[r] ? `${Math.floor(n) || ''}${HALF[r]}` : dec(n), u = !m[3] ? '' : m[3].length < 3 ? tr(m[3]) : cur === 'en' ? s.split(' ').at(-1) : tr(`#${m[3]}`, { n });
  return [m[1] && tr(m[1]), [amt, u].filter(Boolean).join(' ')].filter(Boolean).join(', ');
}
/** Text in the chosen language. With values: tr('{n} {n:set/sets}', { n: 3 }). Text it does not know, such as your own, stays as it is. */
export function tr(s, v) {
  const w = cur !== 'en' && W[s], x = Array.isArray(w) ? w[COL[cur]] : (typeof s === 'string' && amountText(s)) || s;
  return v ? fill(x, v) : x;
}
/** A step written as "short text | details". */
export const trStep = (s) => String(s).split(' | ').map((x) => tr(x)).join(' | ');
/** Letters above a weekday: M or Mo in English, always two in the others. */
export const dayTop = (name, i, letters) => (cur === 'en' ? name.slice(0, letters) : DAY2[cur][i]);
export const upper = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

// Long words get invisible hyphens, so a narrow column breaks them between syllables (Russian) or word parts (German).
const PARTS = /([a-zäöüß]{4,})(schenkel|brust|aufschnitt|spalten|tomaten|kartoffeln|gurken|joghurt|waffeln|filet|fleisch|pfanne|milch|streifen|flocken|pulver|schrank|fach|aufbau|rudern|drücken|strecken|stütz|heben|schritt|curl|beuger?|griff|liste|stange|käse|mittag|abend|tage?$|nehmen|führen|pfannkuchen)/gi;
const V = 'аеёиоуыэюя', C = 'бвгджзклмнпрстфхцчшщ', A = `[${V}${C}йьъ]`, SYL = [[`([йьъ])(${A}{2})`], [`([${V}])([${V}]${A}{2})`], [`([${V}][${C}])([${C}][${V}])`], [`([${C}][${V}])([${C}][${V}])`], [`([${V}][${C}])([${C}]{2}[${V}])`], [`([${V}][${C}]{2})([${C}]{2}[${V}])`]].map(([s]) => new RegExp(s, 'gi'));
export function soft(text) {
  if (cur === 'en') return text;
  return text.replace(/\p{L}{9,}/gu, (w) => {
    if (cur === 'de') return w.replace(PARTS, '$1\u00AD$2');
    let s = w; for (const r of SYL) for (let i = 0; i < 2; i++) s = s.replace(r, '$1\u00AD$2');
    const p = s.split('\u00AD'); while (p.length > 1 && p[0].length < 3) p.splice(0, 2, p[0] + p[1]); while (p.length > 1 && p.at(-1).length < 3) p.splice(-2, 2, p.at(-2) + p.at(-1)); return p.join('\u00AD');
  });
}

/** The English text behind something shown in a form, or what you typed when it is your own. `from`: the texts the form was filled with. */
export function back(text, from = []) {
  if (cur === 'en') return text;
  const hit = from.find((x) => trStep(x) === text); if (hit !== undefined) return hit;
  if (!rev) { rev = new Map(); for (const [k, v] of Object.entries(W)) { const w = v[COL[cur]].toLowerCase(); if (!k.includes('{') && !rev.has(w)) rev.set(w, k); } }
  return text.split(' | ').map((x) => rev.get(x.trim().toLowerCase()) ?? x).join(' | ');
}

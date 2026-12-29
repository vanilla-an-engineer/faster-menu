// Everything is saved on this phone only: settings and logs in localStorage, photos in IndexedDB.
const KEY = 'faster-menu';
const blank = () => ({
  v: 2, lang: 'en', start: null, lastBackup: null, eatMore: false,
  own: false, recent: [],            // may you type in things the app does not know; what you picked last
  meals: {}, mealEdits: {},
  swap: {}, weekly: {}, extra: {},   // changed meals on one date, on every such weekday, and food outside the menu
  moved: {},                         // shopping, cooking and training on another day than planned (js/shift.js)
  fit: '',                           // the day for which a changed rest of the day was accepted or left alone (js/adjust.js)
  review: { seen: {}, no: {}, did: {} }, more: [], bedBy: '', stepGoal: 10000, // the weekly review and what was accepted in it (js/views-review.js)
  sizes: {},                         // the pack you bought last time, per food
  since: null, snooze: null,         // for the backup reminder
  shop: { ticks: {}, edits: {}, removed: {}, custom: [], hideDone: false },
  stock: { low: {}, bought: {}, custom: [] },
  home: { have: {}, at: {}, log: {}, short: {} },
  cook: { ticks: {}, edits: {}, run: {} },
  sleep: {}, bedAt: null,             // nights by the morning they end on, and when "Going to bed" was tapped
  signs: [], marks: [], sync: null,    // charger and alarm times from the iPhone shortcut, uses of this app, and the last paste
  thaw: {}, timers: [], habits: {}, weigh: {}, waist: {},
  sport: ['', 'Swim', '', 'Walk', '', 'Swim', ''], sportLog: [],
  gym: { program: 'b1', done: 0, deload: false, edits: {}, custom: [], log: [], active: null, steps: {}, bars: {} },
  ex: { custom: {}, edits: {}, photos: {}, notes: {} },
});
const merge = (base, saved) => {
  if (!saved || typeof saved !== 'object') return base;
  const out = { ...base, ...saved };
  for (const k of Object.keys(base)) if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) out[k] = merge(base[k], saved[k]);
  return out;
};

export let state = blank();
try { state = merge(blank(), JSON.parse(localStorage.getItem(KEY))); } catch { /* first run or unreadable */ }

export let saveFailed = false;
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false; } catch { saveFailed = true; }
}
export function replaceLang(l) { state.lang = l; save(); }
export function replaceState(next) { state = merge(blank(), next); save(); }

/* ---------- photos ---------- */
const db = () => new Promise((ok, no) => {
  const r = indexedDB.open('faster-menu', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('photos');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const run = async (mode, fn) => {
  const d = await db();
  return new Promise((ok, no) => {
    const tx = d.transaction('photos', mode); const q = fn(tx.objectStore('photos'));
    tx.oncomplete = () => { d.close(); ok(q?.result); }; tx.onerror = () => { d.close(); no(tx.error); };
  });
};
const cache = new Map();
export async function getPhoto(id) {
  if (!cache.has(id)) cache.set(id, (await run('readonly', (s) => s.get(id))) || null);
  return cache.get(id);
}
export async function setPhoto(id, dataUrl) { await run('readwrite', (s) => s.put(dataUrl, id)); cache.set(id, dataUrl); state.ex.photos[id] = 1; save(); }
export async function delPhoto(id) { await run('readwrite', (s) => s.delete(id)); cache.delete(id); delete state.ex.photos[id]; save(); }

/** Shrinks a picked image so photos stay small. */
export async function shrink(file, max = 1000) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- backup ---------- */
export async function exportAll() {
  const photos = {};
  for (const id of Object.keys(state.ex.photos)) { const p = await getPhoto(id); if (p) photos[id] = p; }
  return JSON.stringify({ app: 'faster-menu', exported: new Date().toISOString(), state, photos });
}
export async function importAll(text) {
  const data = JSON.parse(text);
  if (data?.app !== 'faster-menu' || typeof data.state !== 'object') throw new Error('not a backup');
  for (const id of Object.keys(state.ex.photos)) await delPhoto(id);
  replaceState({ ...data.state, lang: state.lang }); state.ex.photos = {}; // the language stays the one in use
  for (const [id, p] of Object.entries(data.photos || {})) if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p)) await setPhoto(id, p);
  save();
}

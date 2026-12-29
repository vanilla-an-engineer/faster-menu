// The exercise animations: <gym-move fig="squat-db" group="legs" play></gym-move>
// One hidden 3D canvas draws every picture (studio.js); each element only shows a copy, so lists stay light.
import { MOVES } from './moves.js';
import { FITS } from './fits.js';
import { moment } from './moment.js';

const dark = matchMedia('(prefers-color-scheme: dark)'), still = matchMedia('(prefers-reduced-motion: reduce)');
export const hasFigure = (key) => key in MOVES;

/* ---------- the 3D studio, loaded when the first figure is needed ---------- */
let S = null, wait = null, dead = false;
const open = () => (wait ||= import('./studio.js').then((m) => m.studio()).then((s) => {
  if (!s) { dead = true; return null; } S = s; s.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); S = null; wait = null; for (const el of all) el.again(); }); return s;
}).catch(() => { wait = null; return null; })); // offline before the first download: try again at the next figure
const box = (key) => { const [a, b, c, d] = FITS[key]; return [a, b, c, d]; };
/** Draws one moment into a canvas of w × h real pixels. */
function draw(ctx, w, h, key, group, k, n, o) { S.draw(key, k, { w, h, group, n, box: box(key), dark: dark.matches, ...o }); ctx.clearRect(0, 0, w, h); ctx.drawImage(S.canvas, 0, 0, w, h, 0, 0, w, h); }

/* ---------- how much this phone can draw 30 times a second ---------- */
const LEVELS = [{ ss: 2, r: 2 }, { ss: 1, r: 3 }, { ss: 1, r: 2 }, { plain: 1, r: 2 }, { plain: 1, r: 1.3 }], KEY = 'faster-menu-3d'; // sharpest first
let level = 1; { const v = +sessionStorage.getItem(KEY); if (v >= 1 && v <= 4) level = v; }
const slower = () => { if (level < 4) sessionStorage.setItem(KEY, ++level); };

/* ---------- the element ---------- */
const all = new Set(), queue = [], ready = new Map(), clock = {}; let busy = false;
const later = (el) => { if (!queue.includes(el)) queue.push(el); if (!busy) { busy = true; requestAnimationFrame(work); } };
async function work() { if (!S && !(await open())) { busy = false; queue.length = 0; return; } const t0 = performance.now(); while (queue.length && S && performance.now() - t0 < 12) queue.shift().still(); if (queue.length) requestAnimationFrame(work); else busy = false; }
const seen = 'IntersectionObserver' in window ? new IntersectionObserver((l) => { for (const e of l) if (e.isIntersecting) { seen.unobserve(e.target); later(e.target); } }, { rootMargin: '200px' }) : null;
dark.addEventListener('change', () => { for (const el of all) el.again(); });

class GymMove extends HTMLElement {
  connectedCallback() {
    this.key = this.getAttribute('fig'); this.group = this.getAttribute('group'); if (!MOVES[this.key]) return;
    if (!this.cv) { this.cv = document.createElement('canvas'); this.append(this.cv); }
    all.add(this); if (this.hasAttribute('play') && !still.matches) this.play(); else if (ready.has(this.id0())) this.still(); else if (seen) seen.observe(this); else later(this);
  }
  disconnectedCallback() { all.delete(this); seen?.unobserve(this); cancelAnimationFrame(this.raf); }
  again() { this.drawn = ''; if (this.isConnected && !(this.hasAttribute('play') && !still.matches)) later(this); }
  id0() { return `${this.key} ${this.group} ${dark.matches} ${this.clientWidth}`; }
  size(r) {
    r = Math.min(r, devicePixelRatio || 1); const w = Math.round(this.clientWidth * r), h = Math.round(this.clientHeight * r); if (!w || !h) return false;
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } return true;
  }
  still() {
    if (!this.isConnected || !this.clientWidth) return; const id = this.id0(), want = `${id} ${this.clientHeight}`; if (this.drawn === want) return; // put back after a redraw of the page: the picture is still on it
    if (!S && !ready.has(id)) return later(this); // keep the old picture until the new one can be drawn
    if (!this.size(3)) return; const c = this.cv, x = c.getContext('2d'); let p = ready.get(id);
    if (!p || p.width !== c.width || p.height !== c.height) { if (!S) return later(this); draw(x, c.width, c.height, this.key, this.group, MOVES[this.key].show ?? 0.8, 0, { ss: 2 }); if (c.width < 400) { p = document.createElement('canvas'); p.width = c.width; p.height = c.height; p.getContext('2d').drawImage(c, 0, 0); if (ready.size > 240) ready.clear(); ready.set(id, p); } this.drawn = want; return; }
    x.clearRect(0, 0, c.width, c.height); x.drawImage(p, 0, 0); this.drawn = want;
  }
  play() {
    const c = clock[this.key], t = performance.now(), t0 = c && t - c.seen < 1000 ? c.t0 : t; let last = -99, n = 0, slow = 0; // a redrawn page goes on where it was
    const tick = (now) => {
      if (!this.isConnected) return; this.raf = requestAnimationFrame(tick); if (now - last < 30) return; // 30 pictures a second save the battery
      if (!S) { if (!dead) open(); return; } const L = LEVELS[level]; if (!this.size(L.r)) return; const g = this.cv.getContext('2d'), s = performance.now(); draw(g, this.cv.width, this.cv.height, this.key, this.group, ...moment(this.key, Math.max(0, now - t0) / 1000), L);
      if (n % 8 === 4) { S.gl.readPixels(0, S.canvas.height - 1, 1, 1, S.gl.RGBA, S.gl.UNSIGNED_BYTE, probe); if (performance.now() - s > 27) { if (++slow > 1) { slow = 0; slower(); } } else slow = 0; } // wait for the chip now and then, to know its real speed
      n++; last = now; clock[this.key] = { t0, seen: now };
    };
    tick(t);
  }
}
const probe = new Uint8Array(4);
customElements.define('gym-move', GymMove);

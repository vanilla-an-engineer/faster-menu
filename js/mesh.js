// Builds the 3D surface for one moment: body with muscles, clothes, and gym equipment. No screen needed.
import { add, sub, mul, dot, cross, len, norm, lerp, SEG } from './body.js';

export const S = 12; const MAX = 40000; // numbers per point: place 3, direction 3, colour 3, shine, main muscle, helping muscle
const TAU = Math.PI * 2, clamp = (v) => Math.min(1, Math.max(0, v)), step = (a, b, v) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const blend = (table, s) => { // smooth value from [[s, ...values]]
  let i = 1; while (i < table.length - 1 && table[i][0] < s) i++;
  const a = table[i - 1], b = table[i], k = step(a[0], b[0], s); return a.slice(1).map((v, n) => v + (b[n + 1] - v) * k);
};
export const HOT = { chest: ['pec'], back: ['lat', 'trap'], shoulders: ['delt'], biceps: ['bi'], triceps: ['tri'], forearms: ['fore'], legs: ['quad'], hamstrings: ['ham'], glutes: ['glute'], calves: ['calf'], core: ['abs', 'obl'] };

export class Mesh {
  constructor() { this.v = new Float32Array(MAX * S); this.i = new Uint16Array(MAX * 6); this.reset({}); }
  reset(pal) { this.n = 0; this.q = 0; this.pal = pal; this.fit = true; this.box = []; }
  /** A closed skin over rings of points. ring(i) gives the centre and at(t) → point; tint(i, t) → colour. */
  skin(rows, cols, point, tint, shine = 0.1, centre) {
    const start = this.n, v = this.v, pts = this.tmp ||= [];
    if (start + rows * (cols + 1) > MAX) return;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) pts[r * cols + c] = point(r, (c / cols) * TAU);
    for (let r = 0; r < rows; r++) for (let c = 0; c <= cols; c++) {
      const cc = c % cols, p = pts[r * cols + cc], a = pts[Math.min(rows - 1, r + 1) * cols + cc], b = pts[Math.max(0, r - 1) * cols + cc], d = pts[r * cols + ((cc + 1) % cols)], e = pts[r * cols + ((cc + cols - 1) % cols)];
      let n = cross(sub(a, b), sub(d, e)), l = len(n); const o = sub(p, centre(r));
      if (l < 1e-4) n = r < rows / 2 ? sub(centre(0), centre(1)) : sub(centre(rows - 1), centre(rows - 2)); else if (dot(n, o) < 0) n = mul(n, -1);
      n = norm(n); const col = tint(r, (cc / cols) * TAU), k = this.n * S;
      v[k] = p[0]; v[k + 1] = p[1]; v[k + 2] = p[2]; v[k + 3] = n[0]; v[k + 4] = n[1]; v[k + 5] = n[2]; v[k + 6] = col[0]; v[k + 7] = col[1]; v[k + 8] = col[2]; v[k + 9] = shine; v[k + 10] = col[3] || 0; v[k + 11] = col[4] || 0; this.n++;
      if (r < rows - 1 && c < cols) { const m = start + r * (cols + 1) + c; this.i.set([m, m + 1, m + cols + 1, m + 1, m + cols + 2, m + cols + 1], this.q); this.q += 6; }
    }
    if (this.fit) this.box.push([start, this.n]);
  }
  /** Rings [{ c, F, X, r: [front, back, right, left], s }] */
  loft(rings, cols, tint, shine, grow) {
    this.skin(rings.length, cols, (i, t) => {
      const g = rings[i], a = Math.cos(t), b = Math.sin(t), e = grow ? grow(g.s, t) : 0, x = a * ((a > 0 ? g.r[0] : g.r[1]) + e), y = b * ((b > 0 ? g.r[2] : g.r[3]) + e);
      return [g.c[0] + g.F[0] * x + g.X[0] * y, g.c[1] + g.F[1] * x + g.X[1] * y, g.c[2] + g.F[2] * x + g.X[2] * y];
    }, typeof tint === 'function' ? (i, t) => tint(rings[i].s, t) : () => tint, shine, (i) => rings[i].c);
  }
  ball(c, a, b, d, tint, shine = 0.1, n = 9) { // a, b, d: half-axes as vectors
    this.skin(n, n + 5, (i, t) => { const p = (i / (n - 1)) * Math.PI, s = Math.max(0.004, Math.sin(p)), q = Math.cos(p); return [0, 1, 2].map((x) => c[x] + a[x] * q + (b[x] * Math.cos(t) + d[x] * Math.sin(t)) * s); },
      typeof tint === 'function' ? (i, t) => { const p = (i / (n - 1)) * Math.PI; return tint(Math.cos(p), t); } : () => tint, shine, () => c);
  }
  /* ---- equipment ---- */
  cyl(a, b, r, tint = this.pal.metal, shine = 0.5, n = 14) {
    const T = norm(sub(b, a)), F = norm(cross(T, Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), X = cross(T, F), e = Math.min(0.4, r * 0.2), R = (v) => [v, v, v, v];
    this.loft([[a, 0.01, 0], [a, r - e, 0], [a, r, e], [b, r, -e], [b, r - e, 0], [b, 0.01, 0]].map(([c, q, o]) => ({ c: add(c, T, o), F, X, r: R(q), s: 0 })), n, tint, shine);
  }
  tube(pts, r, tint = this.pal.metal, shine = 0.5) { for (let i = 1; i < pts.length; i++) this.cyl(pts[i - 1], pts[i], r, tint, shine, 8); }
  /** Upholstered pad from a to b: w = half width along X, t = half thickness along N. */
  pad(a, b, N, w, t, tint = this.pal.pad, shine = 0.15) {
    const T = norm(sub(b, a)), X = norm(cross(N, T)), n = norm(cross(T, X)), sq = (v) => Math.sign(v) * Math.abs(v) ** 0.35, R = [[a, 0.02, 0], [a, 0.86, 0], [a, 1, 1.2], [b, 1, -1.2], [b, 0.86, 0], [b, 0.02, 0]];
    this.skin(6, 28, (i, q) => { const [c, k, o] = R[i], x = sq(Math.cos(q)) * w * (k > 0.9 ? 1 : k), y = sq(Math.sin(q)) * t * (k > 0.9 ? 1 : k); return add(add(add(c, T, o), X, x), n, y); }, () => tint, shine, (i) => add(R[i][0], T, R[i][2]));
  }
  post(x, z, y0, y1, r = 2.6) { this.cyl([x, y0, z], [x, y1, z], r, this.pal.frame, 0.3, 10); }
  plate(c, ax, r = 22, t = 2) { this.cyl(add(c, ax, -t), add(c, ax, t), r, this.pal.iron, 0.25, 30); this.cyl(add(c, ax, -t - 0.5), add(c, ax, t + 0.5), r * 0.62, this.pal.iron2, 0.25, 24); this.cyl(add(c, ax, -t - 1), add(c, ax, t + 1), 3, this.pal.metal, 0.6); }
  dumbbell(c, ax) { ax = norm(ax); this.cyl(add(c, ax, -7), add(c, ax, 7), 1.5); for (const k of [-1, 1]) { this.cyl(add(c, ax, 5.6 * k), add(c, ax, 12 * k), 5.6, this.pal.iron, 0.3, 18); this.cyl(add(c, ax, 11.5 * k), add(c, ax, 12.6 * k), 3.6, this.pal.iron2, 0.3, 14); } }
  bar(c, ax, r = 22, half = 66) { ax = norm(ax); this.cyl(add(c, ax, -half), add(c, ax, half), 1.4); for (const k of [-1, 1]) { this.cyl(add(c, ax, (half - 16) * k), add(c, ax, half * k), 2.2); this.plate(add(c, ax, (half - 11) * k), ax, r); } }
  ez(c, ax, n, r = 13) { // n: direction of the bends
    ax = norm(ax); const p = (x, y) => add(add(c, ax, x), n, y);
    this.tube([[-46, 0], [-24, 0], [-15, 2], [-6, -2], [6, -2], [15, 2], [24, 0], [46, 0]].map(([x, y]) => p(x, y)), 1.4); for (const k of [-1, 1]) this.plate(p(35 * k, 0), ax, r);
  }
  /** Cable machine column with its pulley, and the cable to `to`. */
  cable(from, to, floor = 0) { const f = this.fit; this.cyl(from, to, 0.45, this.pal.wire, 0.2, 6); this.fit = false; this.post(from[0] + (Math.abs(from[2]) > 60 ? 0 : Math.sign(from[0]) * 7), from[2] + (Math.abs(from[2]) > 60 ? Math.sign(from[2]) * 7 : 0), floor, 225, 4); this.fit = true; const ax = Math.abs(from[2]) > 60 ? [1, 0, 0] : [0, 0, 1]; this.cyl(add(from, ax, -1.4), add(from, ax, 1.4), 5, this.pal.iron2, 0.3, 20); this.fit = f; }
  grip(c, ax, n = 6) { this.cyl(add(c, ax, -n), add(c, ax, n), 1.7, this.pal.iron, 0.2); }
  bench(x0, x1, y, w = 14, cross = 0, z = 0) { // flat bench; y = top
    const q = cross ? cross - 8 : 20; this.pad([x0, y - 3.5, z], [x1, y - 3.5, z], [0, 1, 0], cross || w, 3.5);
    for (const x of [x0 + 12, x1 - 12]) { this.cyl([x, y - 6, z], [x, 2, z], 2.4, this.pal.frame, 0.3); this.cyl([x, 2, z - q], [x, 2, z + q], 2.2, this.pal.frame, 0.3); }
    this.cyl([x0 + 12, 8, z], [x1 - 12, 8, z], 2, this.pal.frame, 0.3);
  }

  /* ---- the person ---- */
  body(j, hot = {}) {
    const P = this.pal, on = (m) => hot[m] || 0; // 1 = main muscle, 0.4 = helps
    const paint = (c, list) => { let a = 0, b = 0; for (const [m, w] of list) { const k = on(m); if (k === 1) a = Math.max(a, w); else if (k) b = Math.max(b, w); } return a || b ? [c[0], c[1], c[2], a, b] : c; };
    const ang = (t, a) => { let d = Math.abs(t - a) % TAU; return d > Math.PI ? TAU - d : d; }, D = Math.PI / 180;
    const gs = (s, m, w) => Math.exp(-(((s - m) / w) ** 2)), ga = (t, a, w) => Math.exp(-((ang(t, a * D) / (w * D)) ** 2));

    /* trunk and neck, one skin along the spine */
    const rings = [], TR = [[-0.21, 1, 1, 2], [-0.2, 4.5, 5, 7], [-0.1, 8.5, 9, 14], [0, 9.8, 10, 16.4], [0.13, 10, 9.6, 16], [0.32, 9.4, 8.4, 14], [0.46, 10, 9, 15], [0.62, 11, 10.4, 17], [0.76, 11.4, 11.2, 17.6], [0.87, 10, 10.6, 16.6], [0.95, 7.8, 9.2, 13], [1.01, 6.2, 7.6, 8.6], [1.08, 5.7, 6.4, 6.2], [1.2, 5.6, 5.9, 5.8], [1.32, 5.2, 5.4, 5.2]];
    for (let i = 0; i <= 44; i++) {
      const s = -0.21 + (1.53 * i) / 44, q = Math.min(SEG, Math.max(0, s * SEG)), a = Math.floor(Math.min(SEG - 1, q)), k = q - a; let c, f;
      const F = norm(lerp(j.frames[a].f, j.frames[a + 1].f, k)), X = norm(lerp(j.frames[a].r, j.frames[a + 1].r, k));
      if (s < 0) c = add(j.hip, j.P.u, s * 52); else if (s <= 1) c = lerp(j.spine[a], j.spine[a + 1], k); else { f = (s - 1) / 0.32; c = add(add(j.neck, norm(lerp(j.C.u, j.H.u, f * 0.7)), (s - 1) * 52), j.H.f, f * f * 1.6); }
      const r = blend(TR, s); rings.push({ c, F, X, r: [r[0], r[1], r[2], r[2]], s });
    }
    const pec = (s, t) => gs(s, 0.79, 0.1) * Math.max(ga(t, 38, 30), ga(t, -38, 30)), lat = (s, t) => gs(s, 0.6, 0.2) * Math.max(ga(t, 128, 34), ga(t, 232, 34)), trap = (s, t) => gs(s, 0.88, 0.17) * ga(t, 180, 48);
    const abs = (s, t) => gs(s, 0.36, 0.23) * Math.max(ga(t, 15, 16), ga(t, -15, 16)), obl = (s, t) => gs(s, 0.3, 0.17) * Math.max(ga(t, 68, 26), ga(t, -68, 26)), low = (s, t) => gs(s, 0.24, 0.17) * Math.max(ga(t, 162, 18), ga(t, 198, 18));
    this.loft(rings, 36, (s, t) => { const cloth = step(0.13, 0.145, s) < 0.5; return cloth ? (s > 0.1 ? P.trim : P.cloth) : paint(P.skin, [['pec', pec(s, t)], ['lat', lat(s, t)], ['trap', trap(s, t)], ['abs', abs(s, t)], ['obl', obl(s, t)], ['low', low(s, t)]]); }, 0.12,
      (s, t) => 1.7 * pec(s, t) + 1.3 * lat(s, t) + 0.9 * trap(s, t) + 0.9 * low(s, t) + abs(s, t) * (0.55 + 0.4 * Math.cos((s - 0.2) * 48)) + 0.4 * obl(s, t) - 0.9 * gs(s, 0.4, 0.4) * ga(t, 0, 7) - 1.1 * gs(s, 0.5, 0.35) * ga(t, 180, 9) + (s < 0.135 ? 0.5 : 0));

    /* head */
    const HD = [[-11.8, 0.05, 0.05, 0.05], [-11.2, 5.4, 0.5, 2.8], [-9, 7.6, 2.4, 4.7], [-5, 8.4, 6.2, 6.2], [-1, 8.5, 8.8, 7.1], [3, 8.9, 9.6, 7.5], [6.5, 8.2, 9.2, 7], [9.4, 5.8, 6.8, 5], [11, 3, 3.6, 2.6], [11.6, 0.05, 0.05, 0.05]], hr = [];
    for (let i = 0; i <= 20; i++) { const s = -11.8 + (23.4 * i) / 20, r = blend(HD, s); hr.push({ c: add(j.head, j.H.u, s), F: j.H.f, X: j.H.r, r: [r[0], r[1], r[2], r[2]], s }); }
    const hair = (s, t) => { const b = ang(t, 0) / Math.PI; return s > 6.2 - 9.5 * step(0.28, 0.62, b); };
    this.loft(hr, 24, (s, t) => (hair(s, t) ? P.hair : P.skin), 0.12, (s, t) => (hair(s, t) && Math.abs(s) < 11 ? 0.55 : 0) - 0.7 * gs(s, 0.6, 1.8) * Math.max(ga(t, 24, 13), ga(t, -24, 13)));
    const hp = (f, u, r) => add(add(add(j.head, j.H.f, f), j.H.u, u), j.H.r, r);
    this.ball(hp(8.9, -2.2, 0), mul(j.H.u, 2.3), mul(j.H.f, 1.9), mul(j.H.r, 1.2), P.skin, 0.12, 7);
    for (const k of [1, -1]) this.ball(hp(-0.6, -1.4, 7.1 * k), mul(j.H.u, 2.9), mul(j.H.f, 1.8), mul(j.H.r, 1), P.skin, 0.12, 7);

    for (const s of ['R', 'L']) { const k = s === 'R' ? 1 : -1; this.leg(j, j['leg' + s], k, paint, gs, ga); this.arm(j, j['arm' + s], k, paint, gs, ga); }
  }
  /** Rings along two bones with a rounded joint between them. s runs 0–1 on the first bone, 1–2 on the second. */
  path(l, table, n, from, to) {
    const T = norm(sub(l.m, l.a)), U = norm(sub(l.e, l.m)), L1 = len(sub(l.m, l.a)), L2 = len(sub(l.e, l.m)), R = 6.5, out = [];
    for (let i = 0; i < n; i++) {
      const s = from + ((to - from) * i) / (n - 1), d = s < 1 ? (s - 1) * L1 : (s - 1) * L2; let c, t;
      if (Math.abs(d) >= R) { c = d < 0 ? add(l.m, T, d) : add(l.m, U, d); t = d < 0 ? T : U; } else { const q = (d / R + 1) / 2; c = add(add(l.m, T, -R * (1 - q) * (1 - q)), U, R * q * q); t = norm(lerp(T, U, q)); }
      const r = blend(table, s); out.push({ c, F: cross(l.X, t), X: l.X, r: [r[0], r[1], r[2], r[3] ?? r[2]], s });
    }
    return out;
  }
  leg(j, l, k, paint, gs, ga) {
    const P = this.pal, fx = l.flex / 140, h = (s) => s < 0.36;
    const quad = (s, t) => gs(s, 0.52, 0.36) * Math.max(ga(t, 0, 34), ga(t, 48, 26), ga(t, -48, 26)), ham = (s, t) => gs(s, 0.55, 0.32) * Math.max(ga(t, 158, 30), ga(t, 202, 30)), calf = (s, t) => gs(s, 1.31, 0.2) * Math.max(ga(t, 156, 32), ga(t, 204, 32));
    const T = [[-0.16, 0.05, 0.05, 0.05], [-0.13, 6, 6, 5.5], [0, 8.6, 8.6, 8.4], [0.2, 9, 8.4, 8.7], [0.5, 8, 7.4, 7.7], [0.8, 6.5, 6, 6.2], [1, 6.1, 5.4, 5.9], [1.12, 5.2, 5.6, 5.4], [1.32, 4.6, 6.4, 5.4], [1.6, 3.8, 4.6, 4.1], [1.85, 3.3, 3.6, 3.3], [2.04, 3.3, 3.6, 3.2], [2.06, 0.05, 0.05, 0.05]];
    this.loft(this.path(l, T, 40, -0.16, 2.06), 22, (s, t) => { const c = paint(h(s) ? (s > 0.31 ? P.trim : P.cloth) : P.skin, [['quad', quad(s, t) * (s < 0.98 ? 1 : 0)], ['ham', ham(s, t)], ['calf', calf(s, t)]]); return c; }, 0.12,
      (s, t) => (h(s) ? 0.8 : 0) + 0.9 * quad(s, t) + (0.7 + fx) * ham(s, t) + 1.1 * calf(s, t) + (0.9 + 1.2 * fx) * gs(s, 1, 0.07) * ga(t, 0, 34) - 0.7 * gs(s, 1.3, 0.3) * ga(t, 180, 10) - 0.5 * gs(s, 0.75, 0.2) * Math.max(ga(t, 24, 9), ga(t, -24, 9)));
    // seat
    const th = norm(sub(l.m, l.a)), F = cross(l.X, th), b = norm(add(mul(j.frames[0].f, -1), F, -0.75)), up = norm(sub(j.P.u, mul(b, dot(j.P.u, b)))), rr = cross(b, up);
    this.ball(add(add(add(l.a, b, 4), up, 1.5), j.P.r, -0.8 * k), mul(up, 10.4), mul(b, 8), mul(rr, 8.6), paint(P.cloth, [['glute', 1]]), 0.12, 13);
    this.shoe(l);
  }
  shoe(l) {
    const P = this.pal, { t, u, toe } = l.foot, X = norm(cross(t, u)), Q = [[-7, 0.05, 3, 3.1], [-6.6, 2.4, 0.6, 7], [-4.6, 3.7, 0, 9.6], [-1, 4, 0, 11.4], [2.6, 4.1, 0, 11], [6, 4.3, 0, 8.6], [10, 4.8, 0, 6.8], [13, 5, 0, 6], [16.5, 4.7, 0, 5.2], [19.3, 3.4, 0.3, 4], [20.6, 1.4, 1, 2.6], [20.9, 0.05, 1.7, 1.8]];
    const ball = add(add(l.e, t, 13), u, -8), at = (x, y) => (x <= 13 ? add(add(l.e, t, x), u, y - 8) : add(add(ball, toe, x - 13), norm(cross(X, toe))[1] * u[1] >= 0 || dot(cross(X, toe), u) > 0 ? cross(X, toe) : mul(cross(X, toe), -1), y));
    const sq = (v, e) => Math.sign(v) * Math.abs(v) ** e;
    this.skin(Q.length, 20, (i, a) => { const [x, w, lo, hi] = Q[i], s = Math.sin(a), m = (lo + hi) / 2; return add(at(x, m + (sq(s, s < 0 ? 0.5 : 0.8) * (hi - lo)) / 2), X, sq(Math.cos(a), 0.75) * w); }, (i, a) => (Math.sin(a) < -0.45 ? P.sole : P.shoe), 0.15, (i) => at(Q[i][0], (Q[i][2] + Q[i][3]) / 2));
  }
  arm(j, l, k, paint, gs, ga) {
    const P = this.pal, fx = l.flex / 140, bi = (s, t) => gs(s, 0.6, 0.25) * ga(t, 0, 48), tri = (s, t) => gs(s, 0.52, 0.27) * ga(t, 180, 62), delt = (s) => step(0.42, 0.24, s), fore = (s, t) => gs(s, 1.24, 0.24) * Math.max(ga(t, 60, 50), ga(t, -60, 50), 0.8 * ga(t, 180, 50));
    const T = [[-0.24, 0.05, 0.05, 0.05], [-0.2, 3.6, 3.6, 3.6], [-0.1, 6, 6, 6], [0.05, 6.9, 6.9, 6.7], [0.22, 6.1, 6.2, 5.9], [0.42, 4.7, 5, 4.5], [0.65, 4.4, 4.7, 4.2], [0.9, 3.7, 3.9, 3.9], [1, 3.6, 3.9, 4], [1.2, 4.2, 4.1, 4.5], [1.5, 3.4, 3.4, 3.8], [1.85, 2.4, 2.4, 2.9], [2.02, 2.4, 2.4, 3], [2.1, 0.05, 0.05, 0.05]];
    this.loft(this.path(l, T, 36, -0.24, 2.1), 20, (s, t) => paint(P.skin, [['delt', delt(s)], ['bi', bi(s, t) * step(0.3, 0.4, s)], ['tri', tri(s, t) * step(0.28, 0.38, s)], ['fore', fore(s, t)]]), 0.12,
      (s, t) => (0.7 + 1.5 * fx) * bi(s, t) + (1.3 - 0.6 * fx) * tri(s, t) + 0.5 * fore(s, t) + 0.8 * gs(s, 1, 0.07) * ga(t, 180, 30) - 0.7 * gs(s, 0.36, 0.05) - 0.4 * gs(s, 0.6, 0.2) * Math.max(ga(t, 85, 12), ga(t, -85, 12)));
    const U = norm(sub(l.m, l.a)), C = j.C;
    // chest and back muscles that run into the arm, and the slope from neck to shoulder
    const strap = (a, b, N, w, t, m, n = 7) => { const D = norm(sub(b, a)), X = norm(cross(N, D)), F = cross(D, X), c = paint(P.skin, [[m, 1]]); this.loft(Array.from({ length: n }, (_, i) => { const q = i / (n - 1), z = Math.max(0.02, Math.sin(Math.PI * (0.06 + 0.88 * q)) ** 0.5), v = [lerp(t[0], t[1], q) * z, lerp(w[0], w[1], q) * z]; return { c: add(lerp(a, b, q), F, Math.sin(Math.PI * q) * 0.8), F, X, r: [v[0], v[0], v[1], v[1]], s: q }; }), 14, c, 0.12); };
    const lift = Math.max(0, dot(U, C.u)); // with the arm up the chest is stretched flat
    strap(j.at(6.6 - 1.6 * lift, -12.5, 5.5 * k), add(add(l.a, U, 8 - 3 * lift), C.f, 1.2 - 1.4 * lift), C.f, [7.6 - 1.5 * lift, 3.6 - 0.6 * lift], [4.2 - 1.3 * lift, 3 - 0.9 * lift], 'pec');
    strap(j.at(-4.5, -24, 11 * k), add(add(l.a, U, 8), C.f, -1.8), norm(add(mul(C.f, -1), C.r, 0.8 * k)), [6.5, 3.2], [3.4, 2.8], 'lat');
    strap(j.at(-1.8, 4.5, 2.5 * k), add(add(l.a, C.u, 2.6), C.r, -2 * k), C.u, [4, 3.6], [3.6, 2.8], 'trap');
    this.hand(l, k);
  }
  hand(l) {
    const P = this.pal;
    if (l.open) {
      const f = l.fing || l.W, n0 = l.palm || l.X, n = norm(sub(n0, mul(f, dot(n0, f)))), x = cross(f, n), c = l.e;
      this.loft([[-1, 2.3, 1.9], [2, 3.6, 1.8], [6, 4.1, 1.5], [9, 4, 1.2], [13, 3.3, 0.9], [16, 1.6, 0.6], [16.6, 0.05, 0.05]].map(([d, w, t]) => ({ c: add(c, f, d), F: n, X: x, r: [t, t, w, w], s: d })), 14, P.skin, 0.12);
      for (const q of [1, -1]) if (dot(x, [1, 1, 0]) * q > 0) this.ball(add(add(c, f, 4.5), x, 3.8 * q), mul(norm(add(f, x, 0.7 * q)), 3.4), mul(n, 1.1), mul(x, 1.2), P.skin, 0.12, 7);
      return;
    }
    const ax = norm(sub(l.ax, mul(l.W, dot(l.ax, l.W) * 0.6))), n = norm(cross(ax, l.W)), w = cross(n, ax), c = l.hand; // fist closed around the handle
    this.ball(add(c, w, -1.8), mul(ax, 4.5), mul(w, 4.4), mul(n, 3), P.skin, 0.12, 10);
    this.ball(add(add(c, w, 1), n, 0.8), mul(ax, 4.2), mul(w, 2.6), mul(n, 3.1), P.skin, 0.12, 9);
    this.ball(add(add(c, ax, 3.3), n, -1.6), mul(norm(add(w, n, -0.4)), 3.2), mul(ax, 1.4), mul(n, 1.6), P.skin, 0.12, 7);
  }
}

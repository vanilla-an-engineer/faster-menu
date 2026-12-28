// The body behind the exercise drawings: a 3D skeleton whose bones never change length.
// Hands and feet are put where they belong (on a bar, on the floor) and the elbows and knees
// follow from that, so nothing can bend the wrong way. Centimetres; x = forward, y = up, z = the person's right.
const RAD = Math.PI / 180;
export const HAND = { d: 8.4, n: 2.7 }; // from the wrist to the middle of a held bar: along the hand, and out of the palm
export const LEN = { spine: 52, ua: 30, grip: 34, wrist: 26, th: 43, sh: 43, ank: 8, ball: 13 };
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k);
const perp = (v, n) => add(v, n, -dot(v, n));
/** Part of v square to n; when they are parallel, the first spare direction that is not. */
const side = (v, n, ...spare) => { for (const x of [v, ...spare, [1, 0, 0], [0, 1, 0]]) { const p = perp(x, n); if (len(p) > 0.05) return norm(p); } return [0, 0, 1]; };

/** Directions of a body part: pitch = leaning forward, yaw = turned to the right, roll = bent to the right. */
export function frame([p, y = 0, r = 0]) {
  const [sp, cp, sy, cy, sr, cr] = [Math.sin(p * RAD), Math.cos(p * RAD), Math.sin(y * RAD), Math.cos(y * RAD), Math.sin(r * RAD), Math.cos(r * RAD)];
  const w = (f, u, z) => { [u, z] = [u * cr - z * sr, z * cr + u * sr]; [f, z] = [f * cy - z * sy, z * cy + f * sy]; return [f * cp + u * sp, u * cp - f * sp, z]; };
  return { w, f: w(1, 0, 0), u: w(0, 1, 0), r: w(0, 0, 1) };
}
/** Two bones from a to t, the middle joint pointing towards `pole`. */
function twoBones(a, t, l1, l2, pole) {
  const d = sub(t, a), D0 = len(d), max = (l1 + l2) * 0.9995, D = Math.min(max, Math.max(Math.abs(l1 - l2) + 0.5, D0)), n = norm(d);
  const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), p = side(pole, n);
  return { mid: add(add(a, n, x), p, Math.sqrt(Math.max(0, l1 * l1 - x * x))), end: add(a, n, D), p, miss: Math.abs(D0 - D) };
}

export const SEG = 10; // spine pieces
// A real back is not a straight line: hollow in the lower back, round between the shoulders. Degrees added along the spine, times `arch`.
const CURVE = [11, 6, 0, -6, -10, -10, -7, -2, 3, 6, 8];
/** Turns a pose into joints. Arms and legs may be functions of the joints found so far. */
export function solve(pose) {
  const P = pose.pel || [0], C = pose.chest || P, j = { miss: 0, spine: [], frames: [] }, foot = {};
  const val = (a, i) => a[i] || 0;
  // feet that stand on something
  for (const s of ['R', 'L']) {
    const l = pose['leg' + s]; if (typeof l === 'function' || l.x === undefined) continue;
    const k = s === 'R' ? 1 : -1, y = (l.yaw || 0) * RAD, h = (l.h || 0) * RAD, flat = [Math.cos(y), 0, k * Math.sin(y)];
    const t = add(mul(flat, Math.cos(h)), [0, -1, 0], Math.sin(h)), u = add([0, Math.cos(h), 0], flat, Math.sin(h));
    foot[s] = { a: add(add(add([l.x, l.g || 0, l.z], flat, LEN.ball), t, -LEN.ball), u, LEN.ank), t, u, toe: h > 0 ? flat : t, flat };
  }
  // spine, from the pelvis up
  const pts = [[0, 0, 0]], fr = [];
  for (let i = 0; i <= SEG; i++) {
    const x = Math.min(1, Math.max(0, (i / SEG - 0.12) / 0.6)), e = x * x * (3 - 2 * x);
    fr.push(frame([0, 1, 2].map((q) => val(P, q) + (val(C, q) - val(P, q)) * e + (q ? 0 : CURVE[i] * ((pose.arch ?? 1) - 1)))));
    if (i) pts.push(add(pts[i - 1], norm(add(fr[i - 1].u, fr[i].u)), LEN.spine / SEG));
  }
  let hip = pose.neck ? sub(pose.neck, pts[SEG]) : [...pose.hip];
  const F0 = frame(P);
  if (!pose.neck) for (const s of ['R', 'L']) if (foot[s]) { // never stand higher than the legs are long
    const h = add(hip, F0.r, s === 'R' ? 9 : -9), a = foot[s].a, m = 85.6, dx = h[0] - a[0], dz = h[2] - a[2], top = a[1] + Math.sqrt(Math.max(0, m * m - dx * dx - dz * dz));
    if (h[1] > top) hip[1] -= h[1] - top;
  }
  j.ang = { P: [0, 1, 2].map((q) => val(P, q)), C: [0, 1, 2].map((q) => val(C, q)), H: [val(C, 0) + (pose.head || [0])[0], val(C, 1) + ((pose.head || [])[1] || 0), val(C, 2)], arch: pose.arch ?? 1 };
  j.spine = pts.map((p) => add(p, hip)); j.frames = fr; j.hip = hip; j.neck = j.spine[SEG]; j.P = F0; j.C = frame(C);
  const H = pose.head || [0, 0]; j.H = frame([val(C, 0) + H[0], val(C, 1) + (H[1] || 0), val(C, 2)]);
  j.head = add(add(add(j.neck, j.C.u, 6.5), j.H.u, 11), j.H.f, 2.2);
  j.at = (f, u, r) => add(j.neck, j.C.w(f, u, r)); j.pt = (f, u, r) => add(hip, j.P.w(f, u, r));
  for (const s of ['R', 'L']) { const k = s === 'R' ? 1 : -1; j['hip' + s] = add(hip, F0.r, 9 * k); j['sh' + s] = j.at(0, -3.6, 17.8 * k); }
  // legs
  for (const s of ['R', 'L']) {
    const k = s === 'R' ? 1 : -1, l = typeof pose['leg' + s] === 'function' ? pose['leg' + s](j, k) : pose['leg' + s], h = j['hip' + s]; let kn, an, F;
    if (l.th !== undefined) { // angles in degrees from hanging straight down, forward is plus
      const dir = (a, o) => norm([Math.sin(a * RAD), -Math.cos(a * RAD), k * (o || 0)]);
      const T = dir(l.th, l.out), S = dir(l.sh, l.outS ?? l.out); kn = add(h, T, LEN.th); an = add(kn, S, LEN.sh); F = side([Math.cos(l.th * RAD), Math.sin(l.th * RAD), 0], T);
    } else {
      const f = foot[s], q = twoBones(h, f ? f.a : l.ank, LEN.th, LEN.sh, l.pole || (f ? add(f.flat, [0, 0.15, 0]) : j.P.f)); kn = q.mid; an = q.end; F = q.p; j.miss = Math.max(j.miss, q.miss);
    }
    const T = norm(sub(kn, h)), S = norm(sub(an, kn)); F = side(F, T);
    const X = norm(cross(T, F)), Fs = cross(X, S), q = ((l.point ?? 100) - 90) * RAD, f = foot[s];
    const t = f ? f.t : l.toe ? norm(l.toe) : add(mul(S, Math.sin(q)), Fs, Math.cos(q));
    j['leg' + s] = { a: h, m: kn, e: an, X, flex: Math.acos(Math.min(1, Math.max(-1, dot(T, S)))) / RAD, foot: { t, u: f ? f.u : side(mul(S, -1), t), toe: f ? f.toe : l.bend ? norm(l.bend) : t } };
  }
  // arms
  for (const s of ['R', 'L']) {
    const k = s === 'R' ? 1 : -1, a = typeof pose['arm' + s] === 'function' ? pose['arm' + s](j, k) : pose['arm' + s], base = j['sh' + s];
    const aim = norm(a.ua || sub(a.to, base)), up = Math.max(0, (dot(aim, j.C.u) + 0.35) / 1.35); // the shoulder blade goes along
    const sh = add(add(add(base, j.C.u, 4 * up), j.C.r, -2.5 * k * up), j.C.f, 2.5 * Math.max(0, dot(aim, j.C.f))); j['sh' + s] = sh;
    // the hand: closed around a bar square to it, or flat with a given palm
    const grip = (W, X) => { // thumb direction, hand direction and palm for a forearm along W
      if (a.open) { const D = a.fing ? norm(a.fing) : W, n = a.palm ? side(a.palm, D) : side(mul(j.C.r, -k), D); return { D, N: n, T: mul(cross(D, n), k) }; }
      const Fs = cross(X, W), ax = Array.isArray(a.ax) ? norm(a.ax) : a.ax === 'n' ? Fs : X; // Fs: where the forearm bends to
      const sign = a.ax === 'n' || a.sg ? 1 : a.th ? (dot(ax, a.th) >= 0 ? 1 : -1) : dot(ax, Fs) + 0.55 * dot(ax, mul(X, a.sup ? k : -k)) >= 0 ? 1 : -1, T0 = mul(ax, sign), D = side(W, T0), T = side(T0, D); return { D, T, N: mul(cross(T, D), k) };
    };
    const reach = a.open ? [0, 0] : [HAND.d, HAND.n]; let el, wr, F, g;
    if (a.ua) { // an almost straight arm keeps the side its elbow bends to
      const U = norm(a.ua), W = norm(a.fa); el = add(sh, U, LEN.ua); wr = add(el, W, LEN.wrist); F = side(add(perp(W, U), side(a.front || j.C.f, U, j.C.u), a.front ? 0.12 : len(perp(W, U)) > 0.12 ? 0 : 0.12), U); g = grip(W, norm(cross(U, F)));
    } else {
      let t = add(a.to, norm(sub(a.to, sh)), -reach[0]), q;
      for (let r = 0; r < 7; r++) { q = twoBones(sh, t, LEN.ua, LEN.wrist, a.pole || [-1, -0.3, 0.3 * k]); F = mul(q.p, -1); const U = norm(sub(q.mid, sh)), W = norm(sub(q.end, q.mid)); g = grip(W, norm(cross(U, side(F, U)))); if (!a.open) t = add(add(a.to, g.D, -reach[0]), g.N, -reach[1]); else t = a.to; }
      el = q.mid; wr = q.end; j.miss = Math.max(j.miss, q.miss);
    }
    const U = norm(sub(el, sh)), W = norm(sub(wr, el)); F = side(F, U);
    j['arm' + s] = { a: sh, m: el, e: wr, hand: a.open ? wr : add(add(wr, g.D, reach[0]), g.N, reach[1]), W, X: norm(cross(U, F)), F, ax: g.T, D: g.D, N: g.N, open: !!a.open, flex: Math.acos(Math.min(1, Math.max(-1, dot(U, W)))) / RAD };
  }
  return j;
}

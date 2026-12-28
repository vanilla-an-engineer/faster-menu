// Bends the sculpted body into a pose: one matrix per bone, from the joints that body.js finds.
import { add, sub, mul, dot, cross, len, norm, lerp, frame, HAND, SEG } from './body.js';
const D = Math.PI / 180, side = (v, n) => { const p = add(v, n, -dot(v, n)); return len(p) > 1e-3 ? norm(p) : norm(cross(n, [0.3, 0.5, 0.8])); };
// matrices are [x-axis, y-axis, z-axis, place]
const ap = (m, p) => add(add(add(m[3], m[0], p[0]), m[1], p[1]), m[2], p[2]), rot = (m, v) => add(add(mul(m[0], v[0]), m[1], v[1]), m[2], v[2]);
const about = (R, rest, now) => [R[0], R[1], R[2], sub(now, rot([...R, 0], rest))];
/** Turns the rest directions (a, b, a×b) into (A, B, A×B), stretching along a by s. */
const basis = (a, b, A, B, s = 1) => { const c = cross(a, b), C = cross(A, B); return [0, 1, 2].map((i) => add(add(mul(A, a[i] * s), B, b[i]), C, c[i])); };
const spin = (ax, t) => { const c = Math.cos(t), s = Math.sin(t); return [0, 1, 2].map((i) => { const e = [0, 0, 0]; e[i] = 1; return add(add(mul(e, c), cross(ax, e), s), ax, dot(ax, e) * (1 - c)); }); };
const mm = (A, B) => B.map((v) => rot(A, v)), T = (R) => [0, 1, 2].map((i) => [R[0][i], R[1][i], R[2][i]]);
/** From rotation A a part k of the way to B. */
const part = (A, B, k) => { const R = mm(B, T(A)), tr = (R[0][0] + R[1][1] + R[2][2] - 1) / 2, t = Math.acos(Math.max(-1, Math.min(1, tr))); if (t < 1e-3) return B; const ax = norm([R[1][2] - R[2][1], R[2][0] - R[0][2], R[0][1] - R[1][0]]); return mm(spin(ax, t * k), A); };
/** Smallest turn that brings direction a to b. */
const swing = (a, b) => { const x = cross(a, b), l = len(x); return l < 1e-4 ? spin([0, 1, 0], 0) : spin(mul(x, 1 / l), Math.atan2(l, dot(a, b))); };
const plain = (R) => { const a = norm(R[0]), b = side(R[1], a); return [a, b, cross(a, b)]; };

export function makeRig(bones) {
  const at = Object.fromEntries(bones.map((b, i) => [b.n, i])), H = (n) => bones[at[n]].h;
  const HIP = 94.5, NECK = 146.5, R0 = { sho: [2.1, 143.2, 18.4], elb: H('lowerarm01.R'), wri: H('wrist.R'), hip: [0, HIP, 9], kn: H('lowerleg01.R'), an: H('foot.R') };
  const dir = (a, b) => norm(sub(b, a)), r = { U: dir(R0.sho, R0.elb), W: dir(R0.elb, R0.wri), Th: dir(R0.hip, R0.kn), S: dir(R0.kn, R0.an) }; r.Fu = side(r.W, r.U); r.Fw = cross(norm(cross(r.U, r.Fu)), r.W); r.Ft = side([1, 0, 0], r.Th); r.Fs = side([1, 0, 0], r.S);
  r.D = dir(R0.wri, lerp(H('finger3-1.R'), H('finger4-1.R'), 0.3)); r.R = side(sub(H('finger2-1.R'), H('finger5-1.R')), r.D); r.N = cross(r.R, r.D);
  const toeAx = [0, 0, 1], fl = { up: len(sub(R0.elb, R0.sho)), fo: len(sub(R0.wri, R0.elb)), th: len(sub(R0.kn, R0.hip)), sh: len(sub(R0.an, R0.kn)) };
  const flip = (v) => [v[0], v[1], -v[2]], mirror = (m) => [flip(m[0]), flip(m[1]), mul(flip(m[2]), -1), flip(m[3])], out = new Float32Array(bones.length * 12);
  const kids = (re) => bones.map((b, i) => [b, i]).filter(([b]) => re.test(b.n));
  const face = kids(/^(head|jaw|eye|tongue|orbic|levator|oculi|oris|risor|special|temporalis)/), torso = kids(/^(root|pelvis|spine|breast|neck)/);
  return function (j, squeeze = 1) {
    const M = {}, A = j.ang, C0 = [0, 1, 2].map((q) => A.C[q]);
    // spine: walk up from the hips, then through the neck to the head
    const N = 6, neck = []; { let p = j.neck; for (let i = 0; i <= N; i++) { const k = i / N, f = frame([0, 1, 2].map((q) => C0[q] + (A.H[q] - C0[q]) * k * 0.92)); if (i) p = add(p, norm(add(neck[i - 1].f.u, f.u)), 13.6 / N); neck.push({ p, f }); } }
    const spine = (y) => { if (y <= HIP) return { p: add(j.hip, j.frames[0].u, y - HIP), f: j.frames[0] }; const L = y <= NECK ? j.spine.map((p, i) => ({ p, f: j.frames[i] })) : neck, q = y <= NECK ? ((y - HIP) / (NECK - HIP)) * SEG : Math.min(N, ((y - NECK) / 13.6) * N), a = Math.min(L.length - 2, Math.floor(q)), k = q - a, u = norm(lerp(L[a].f.u, L[a + 1].f.u, k)), z = side(lerp(L[a].f.r, L[a + 1].f.r, k), u); return { p: lerp(L[a].p, L[a + 1].p, k), f: { u, r: z, f: cross(u, z) } }; };
    const seat = (h, y = h[1]) => { const s = spine(y), R = [s.f.f, s.f.u, s.f.r]; return about(R, [0, y, 0], s.p); };
    for (const [b] of torso) M[b.n] = seat(b.h, /^(root|pelvis)/.test(b.n) ? HIP : (b.h[1] + b.t[1]) / 2);
    const hd = spine(NECK + 13.6), hR = [j.H.f, j.H.u, j.H.r], hm = about(hR, [0, NECK + 13.6, 0], hd.p); for (const [b] of face) M[b.n] = hm;
    // arms and legs, worked out for the right side; the left is its mirror picture
    for (const s of ['R', 'L']) {
      const fx = s === 'R' ? (v) => v : flip, put = (n, m) => { M[n + '.' + s] = s === 'R' ? m : mirror(m); }, a = j['arm' + s], l = j['leg' + s], base = (n) => { const m = M[n]; return s === 'R' ? m : mirror(m); };
      const S = fx(a.a), E = fx(a.m), Wr = fx(a.e), U = dir(S, E), F = side(fx(a.F), U), W = dir(E, Wr), X = norm(cross(U, F)), Fw = cross(X, W);
      const ch = base('spine01'), cR = ch.slice(0, 3), ck = H('clavicle.R'), c0 = ap(ch, ck), clav = mm(swing(norm(sub(ap(ch, R0.sho), c0)), norm(sub(S, c0))), cR); const uR = basis(r.U, r.Fu, U, F, len(sub(E, S)) / fl.up), uP = plain(basis(r.U, r.Fu, U, F));
      put('clavicle', about(clav, ck, c0)); put('shoulder01', about(part(clav, uP, 0.4), R0.sho, S));
      const sw = mm(swing(rot([...clav, 0], r.U), U), clav), half = part(sw, uP, 0.45), st = len(sub(E, S)) / fl.up; const stretch = (R, d, k) => R.map((v, i) => add(v, rot([...R, 0], d), d[i] * (k - 1)));
      put('upperarm01', about(stretch(half, r.U, st), R0.sho, S)); put('upperarm02', about(uR, R0.sho, S));
      const fs = len(sub(Wr, E)) / fl.fo, fR = basis(r.W, r.Fw, W, Fw), D2 = fx(a.D), T2 = fx(a.ax), N2 = cross(T2, D2), handR = basis(r.R, r.D, T2, D2); put('lowerarm01', about(stretch(fR, r.W, fs), R0.elb, E));
      // the forearm turns with the hand, more so near the wrist
      const bend = swing(rot([...handR, 0], r.D), rot([...fR, 0], r.D)), along = mm(bend, handR); put('lowerarm02', about(stretch(part(fR, along, 0.62), r.W, fs), R0.elb, E));
      const hm2 = about(handR, R0.wri, Wr); put('wrist', hm2);
      const curl = a.open ? 0 : squeeze, ax = norm(cross(r.D, r.N));
      for (let f = 1; f <= 4; f++) put('metacarpal' + f, hm2);
      for (let f = 2; f <= 5; f++) { let m = hm2; const base1 = H(`finger${f}-1.R`), d = dir(base1, H(`finger${f}-2.R`)), axis = norm(cross(side(d, r.N), r.N)); [66, 92, 58].forEach((deg, i) => { const h = H(`finger${f}-${i + 1}.R`), g = (a.open ? 4 : deg * curl) * D, R = spin(axis, g), q = about(R, h, h); m = [...mm(m, R), ap(m, q[3])]; put(`finger${f}-${i + 1}`, m); }); }
      { let m = hm2; const tw = a.open ? [[norm(add(r.D, r.R, 0.3)), +(globalThis.TH ?? 30)], [r.N, 6], [r.N, 4]] : [[norm(add(r.D, r.R, 0.25)), -58 * curl], [norm(add(r.N, r.D, 0.55)), 38 * curl], [norm(add(r.N, r.D, 0.55)), 46 * curl]]; tw.forEach(([x, deg], i) => { const h = H(`finger1-${i + 1}.R`), R = spin(norm(x), deg * D), q = about(R, h, h); m = [...mm(m, R), ap(m, q[3])]; put(`finger1-${i + 1}`, m); }); }
      const Hp = fx(l.a), K = fx(l.m), An = fx(l.e), Th = dir(Hp, K), Sh = dir(K, An), XL = s === 'R' ? fx(l.X) : mul(fx(l.X), -1), Ft = cross(XL, Th), Fs = cross(XL, Sh), pm = base('root'), pR = pm.slice(0, 3);
      const tR = basis(r.Th, r.Ft, Th, Ft), ts = len(sub(K, Hp)) / fl.th, tw = mm(swing(rot([...pR, 0], r.Th), Th), pR); put('upperleg01', about(stretch(part(tw, tR, 0.5), r.Th, ts), R0.hip, Hp)); put('upperleg02', about(stretch(tR, r.Th, ts), R0.hip, Hp));
      const sR = stretch(basis(r.S, r.Fs, Sh, Fs), r.S, len(sub(An, K)) / fl.sh), sm = about(sR, R0.kn, K); put('lowerleg01', sm); put('lowerleg02', sm);
      const ft = norm(fx(l.foot.t)), fu = side(fx(l.foot.u), ft), fm = about(basis([1, 0, 0], [0, 1, 0], ft, fu), R0.an, An); put('foot', fm);
      const toe = norm(fx(l.foot.toe)), ang = Math.atan2(dot(toe, fu), dot(toe, ft)), pv = [14.6, 2.6, 18.5], tR2 = spin(toeAx, ang), q = about(tR2, pv, pv), tm = [...mm(fm, tR2), ap(fm, q[3])]; for (const [b] of kids(/^toe.*\.R$/)) put(b.n.slice(0, -2), tm);
    }
    bones.forEach((b, i) => { const m = M[b.n] || M.root; for (let c = 0; c < 4; c++) for (let q = 0; q < 3; q++) out[i * 12 + q * 4 + c] = m[c][q]; }); // three rows of four
    return out;
  };
}

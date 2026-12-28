// Simple movement drawings. A figure is a set of joint angles, so every
// drawing here is original and works offline.
// Angles: 0 = right, 90 = up, 180 = left, 270 = down. Figures in side view face right.

const LEN = { torso: 40, neck: 13, ua: 21, fa: 21, thigh: 32, shin: 32, foot: 10 };
const R = Math.PI / 180;
const go = (p, ang, len) => [p[0] + Math.cos(ang * R) * len, p[1] - Math.sin(ang * R) * len];
const mir = (a) => 180 - a;
const F = 126; // ankle height when standing on the floor

/* ---------- pose helpers ---------- */
// side view: near arm/leg = r, far arm/leg = l (same as near unless given)
const side = (at, joint, t, arm, leg, extra = {}) => ({
  at, joint, t, ra: arm, la: extra.la || arm, rl: leg, ll: extra.ll || leg, h: extra.h ?? t,
});
// front view: give the right-hand side of the picture, the left is mirrored
const front = (at, joint, arm, leg, extra = {}) => ({
  at, joint, t: extra.t ?? 90, h: extra.h ?? 90,
  ra: arm, la: extra.la || arm.map(mir),
  rl: leg, ll: extra.ll || [mir(leg[0]), mir(leg[1]), 180],
});

function solve(p, len, view) {
  const sw = view === 'front' ? 11 : 0;
  const hw = view === 'front' ? 6 : 0;
  const build = (hip) => {
    const j = { hip };
    j.neck = go(hip, p.t, len.torso);
    j.head = go(j.neck, p.h, len.neck);
    for (const s of ['r', 'l']) {
      const k = s === 'r' ? 1 : -1;
      const arm = p[s + 'a'], leg = p[s + 'l'];
      const sh = [j.neck[0] + k * sw, j.neck[1] + (view === 'front' ? 3 : 2)];
      const hp = [hip[0] + k * hw, hip[1]];
      j[s + 'sh'] = sh; j[s + 'hp'] = hp;
      j[s + 'el'] = go(sh, arm[0], len.ua);
      j[s + 'ha'] = go(j[s + 'el'], arm[1], len.fa);
      j[s + 'kn'] = go(hp, leg[0], len.thigh);
      j[s + 'an'] = go(j[s + 'kn'], leg[1], len.shin);
      j[s + 'to'] = go(j[s + 'an'], leg[2] ?? 0, len.foot);
    }
    return j;
  };
  const j0 = build([0, 0]);
  const a = j0[p.joint];
  return build([p.at[0] - a[0], p.at[1] - a[1]]);
}

const mix = (a, b, k) => {
  if (Array.isArray(a)) return a.map((v, i) => mix(v ?? 0, b[i] ?? 0, k));
  return a + (b - a) * k;
};
function mixPose(a, b, k) {
  const o = { joint: a.joint };
  for (const key of ['at', 't', 'h', 'ra', 'la', 'rl', 'll']) {
    const pad = (v) => (key === 'rl' || key === 'll' ? [v[0], v[1], v[2] ?? 0] : v);
    o[key] = mix(pad(a[key]), pad(b[key]), k);
  }
  return o;
}

/* ---------- equipment ---------- */
const n = (v) => Math.round(v * 10) / 10;
const line = (a, b, cls, w) => `<line x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}" class="${cls}"${w ? ` stroke-width="${w}"` : ''}/>`;
const dot = (p, r, cls) => `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${r}" class="${cls}"/>`;
const bench = (x, y, w) => `<rect x="${x}" y="${y}" width="${w}" height="6" rx="3" class="fg-prop"/>` +
  line([x + 10, y + 6], [x + 10, 132], 'fg-propl') + line([x + w - 10, y + 6], [x + w - 10, 132], 'fg-propl');
const slab = (x1, y1, x2, y2) => line([x1, y1], [x2, y2], 'fg-slab') +
  line([(x1 + x2) / 2, (y1 + y2) / 2 + 3], [(x1 + x2) / 2, 132], 'fg-propl');
const tower = (x, y) => line([x, y], [x, 132], 'fg-propl', 5) + dot([x, y], 4, 'fg-prop');
const block = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" class="fg-prop"/>`;

const plate = (p, r = 13) => dot(p, r, 'fg-plate') + dot(p, 3, 'fg-hub');
const dumbbell = (p, ang = 0) => {
  const a = go(p, ang, 8), b = go(p, ang + 180, 8);
  const cap = (c) => line(go(c, ang + 90, 5), go(c, ang + 270, 5), 'fg-cap');
  return line(a, b, 'fg-bar') + cap(a) + cap(b);
};
const longbar = (a, b, over = 22) => {
  const ang = Math.atan2(-(b[1] - a[1]), b[0] - a[0]) / R;
  const p = go(a, ang + 180, over), q = go(b, ang, over);
  const cap = (c) => line(go(c, ang + 90, 11), go(c, ang + 270, 11), 'fg-cap', 5);
  return line(p, q, 'fg-bar') + cap(go(p, ang, 3)) + cap(go(q, ang + 180, 3));
};
const EQ = {
  none: () => '',
  bar: (j) => plate(j.rha),
  barback: (j) => plate([j.neck[0] - 7, j.neck[1] + 1]),
  barfront: (j) => plate([j.neck[0] + 9, j.neck[1] + 3]),
  hipbar: (j) => plate([j.hip[0] + 3, j.hip[1] - 9], 11),
  db: (j) => dumbbell(j.rha),
  db2: (j) => dumbbell(j.lha) + dumbbell(j.rha),
  dbr: (j) => dumbbell(j.rha),
  dbv: (j) => dumbbell(j.rha, 90),
  dbv2: (j) => dumbbell(j.lha, 90) + dumbbell(j.rha, 90),
  dbfeet: (j) => dumbbell([j.ran[0] + 4, j.ran[1] + 8]),
  dbhip: (j) => dumbbell([j.hip[0] + 4, j.hip[1] - 9]),
  bar2: (j) => longbar(j.lha, j.rha),
  bar2back: (j) => longbar([j.neck[0] - 24, j.neck[1] + 1], [j.neck[0] + 24, j.neck[1] + 1], 20),
  grip: (j) => dot(j.rha, 3.5, 'fg-hub'),
  wheel: (j) => dot(j.rha, 8, 'fg-plate') + dot(j.rha, 2.5, 'fg-hub'),
  backplate: (j) => line(go([(j.hip[0] + j.neck[0]) / 2, (j.hip[1] + j.neck[1]) / 2 - 9], 14, 12), go([(j.hip[0] + j.neck[0]) / 2, (j.hip[1] + j.neck[1]) / 2 - 9], 194, 12), 'fg-cap', 6),
  chestplate: (j) => dot([(j.rha[0] + j.rel[0]) / 2 + 2, (j.rha[1] + j.rel[1]) / 2], 9, 'fg-plate'),
  kneepad: (j) => block(n(j.rkn[0] - 9), n(j.rkn[1] - 12), 18, 7),
  shoulderpad: (j) => block(n(j.neck[0] - 12), n(j.neck[1] - 6), 24, 6),
  anklepad: (j) => dot([j.ran[0], j.ran[1] - 6], 5, 'fg-prop'),
  shinpad: (j) => dot([j.ran[0] + 6, j.ran[1] - 2], 5, 'fg-prop'),
  tbar: (j) => line([190, 128], j.rha, 'fg-bar') + plate([j.rha[0] + 14, j.rha[1] + 4], 10),
};
const cable = (from, joint = 'rha') => (j) => line(from, j[joint], 'fg-cable') + dot(j[joint], 3.5, 'fg-hub');

/* ---------- movement patterns ---------- */
const ST = [270, 270, 0];             // standing leg
const legSeat = [0, 270, 0];
const backArm = [235, 85], backArmLow = [202, 52];
const seatedBack = block(74, 92, 34, 6) + line([91, 98], [91, 132], 'fg-propl');
const chair = block(70, 84, 34, 6) + line([87, 90], [87, 132], 'fg-propl');

const P = {
  squat: (eq, armA, armB) => ({ eq, a: side([98, F], 'ran', 88, armA, ST), b: side([98, F], 'ran', 55, armB, [350, 250, 0], { h: 65 }) }),
  sumoSquat: (eq, armA, armB) => ({ view: 'front', eq,
    a: front([100, 68], 'hip', armA, [300, 292, 0]), b: front([100, 90], 'hip', armB, [338, 272, 0]) }),
  sumoDead: () => ({ view: 'front', eq: ['bar2'],
    a: front([100, 88], 'hip', [272, 268], [336, 272, 0], { t: 90 }), b: front([100, 68], 'hip', [272, 268], [300, 292, 0]), len: { torso: 36 } }),
  deadlift: (eq) => ({ eq, a: side([88, F], 'ran', 22, [270, 270], [345, 255, 0], { h: 35 }), b: side([88, F], 'ran', 90, [272, 272], ST) }),
  rdl: (eq) => ({ eq, a: side([95, F], 'ran', 90, [272, 272], ST), b: side([95, F], 'ran', 14, [270, 270], [288, 266, 0], { h: 25 }) }),
  oneLegDead: () => ({ eq: ['db'], a: side([95, F], 'ran', 90, [272, 272], ST), b: side([95, F], 'ran', 8, [270, 270], [276, 270, 0], { ll: [185, 185, 270], h: 20 }) }),
  lunge: (back) => ({ eq: ['db2'], a: side(back ? [112, F] : [78, 62], back ? 'ran' : 'hip', 90, [270, 270], ST),
    b: side(back ? [112, F] : [92, 94], back ? 'ran' : 'hip', 88, [270, 270], [358, 270, 0], { ll: [255, 184, 270] }) }),
  bulgarian: () => ({ eq: ['db2'], bg: bench(28, 102, 40), a: side([110, F], 'ran', 88, [270, 270], [285, 268, 0], { ll: [245, 200, 200] }),
    b: side([110, F], 'ran', 80, [270, 270], [352, 262, 0], { ll: [262, 150, 180] }) }),
  sideLunge: () => ({ view: 'front', eq: ['db2'], a: front([100, 62], 'hip', [272, 270], [272, 270, 0]),
    b: front([118, 88], 'hip', [272, 268], [345, 262, 0], { ll: [212, 212, 180], t: 86 }) }),
  thrust: (eq, one) => ({ eq, bg: bench(30, 96, 42), a: side([62, 90], 'neck', 145, [320, 350], [40, 296, 0], { h: 160, ll: one ? [30, 20, 60] : undefined }),
    b: side([62, 90], 'neck', 180, [330, 0], [0, 270, 0], { h: 170, ll: one ? [2, 0, 60] : undefined }) }),
  legCurl: () => ({ eq: ['anklepad'], bg: bench(48, 86, 86), a: side([108, 80], 'hip', 180, [320, 200], [0, 355, 270], { h: 175 }),
    b: side([108, 80], 'hip', 180, [320, 200], [0, 100, 20], { h: 175 }) }),
  nordic: () => ({ eq: ['none'], bg: block(48, 112, 14, 8), a: side([92, 126], 'rkn', 90, [300, 60], [270, 180, 270]),
    b: side([92, 126], 'rkn', 38, [330, 60], [218, 180, 270], { h: 45 }) }),
  legExt: () => ({ eq: ['shinpad'], bg: chair + slab(72, 84, 64, 44), a: side([88, 80], 'hip', 100, [255, 285], [0, 265, 0]),
    b: side([88, 80], 'hip', 100, [255, 285], [0, 0, 70]) }),
  calf: (eq, bg, arm, one) => ({ eq, bg: (bg || '') + block(98, 126, 26, 6), a: side([106, 124], 'rto', 90, arm, [270, 270, 20], { ll: one ? [262, 200, 230] : undefined }),
    b: side([106, 124], 'rto', 90, arm, [270, 270, 308], { ll: one ? [262, 200, 230] : undefined }) }),
  seatedCalf: () => ({ eq: ['kneepad'], bg: chair + block(118, 126, 24, 6), a: side([126, 124], 'rto', 92, [300, 350], [0, 270, 18]),
    b: side([126, 124], 'rto', 92, [300, 350], [6, 270, 312]) }),
  bench: (eq) => ({ eq, bg: bench(48, 86, 78), a: side([112, 80], 'hip', 180, [325, 92], [345, 262, 0], { h: 178 }), b: side([112, 80], 'hip', 180, [88, 90], [345, 262, 0], { h: 178 }) }),
  incline: (eq) => ({ eq, bg: slab(108, 98, 66, 54) + block(100, 96, 26, 6), a: side([110, 90], 'hip', 135, [310, 88], [352, 262, 0]), b: side([110, 90], 'hip', 135, [82, 88], [352, 262, 0]) }),
  fly: () => ({ view: 'front', eq: ['db2'], bg: `<rect x="86" y="30" width="28" height="84" rx="6" class="fg-prop"/>`, a: front([100, 88], 'hip', [352, 10], [290, 270, 0]), b: front([100, 88], 'hip', [62, 118], [290, 270, 0]), len: { thigh: 20, shin: 20 } }),
  pushup: (eq) => ({ eq, a: side([128, 128], 'rha', 22, [270, 270], [202, 202, 270], { h: 30 }), b: side([128, 128], 'rha', 7, [158, 285], [187, 187, 270], { h: 15 }) }),
  plank: (one) => ({ eq: ['none'], a: side([130, 128], 'rel', 12, [270, 0], [192, 192, 270], { h: 15 }), b: side([130, 128], 'rel', 12, [270, 0], [192, 192, 270], { h: 15, ll: one ? [172, 172, 250] : [192, 192, 270] }) }),
  dip: (eq) => ({ eq, bg: line([84, 58], [130, 58], 'fg-slab') + line([88, 60], [88, 132], 'fg-propl') + line([126, 60], [126, 132], 'fg-propl'),
    a: side([106, 56], 'rha', 84, [270, 272], [268, 215, 250]), b: side([106, 56], 'rha', 72, [186, 292], [262, 205, 250]) }),
  pullup: (eq) => ({ view: 'front', eq, bg: line([48, -12], [152, -12], 'fg-slab'), a: front([100, 66], 'hip', [62, 76], [272, 262, 300]), b: front([100, 40], 'hip', [326, 80], [272, 262, 300]), len: { shin: 22 } }),
  pulldown: (kind) => ({ view: 'front', eq: kind === 'one' ? [cable([126, 6])] : ['bar2w', kind], a: front([100, 98], 'hip', kind === 'close' ? [82, 96] : kind === 'medium' ? [70, 82] : [52, 72], [318, 270, 0], kind === 'one' ? { la: [250, 300] } : {}),
    b: front([100, 98], 'hip', kind === 'close' ? [290, 108] : kind === 'medium' ? [305, 82] : [325, 78], [318, 270, 0], kind === 'one' ? { la: [250, 300] } : {}), bg: block(82, 100, 36, 6) + line([100, 106], [100, 132], 'fg-propl'), len: { thigh: 14, shin: 26 } }),
  seatedRow: (twist) => ({ eq: [cable([188, 78])], bg: tower(188, 78) + block(50, 104, 60, 6) + line([80, 110], [80, 132], 'fg-propl') + block(140, 92, 5, 24), a: side([80, 98], 'hip', 78, [345, 0], [16, 342, 70], { h: 82 }),
    b: side([80, 98], 'hip', 95, [218, 12], [16, 342, 70], twist ? { la: [330, 10] } : {}) }),
  bentRow: (eq) => ({ eq, a: side([88, F], 'ran', 26, [270, 270], [312, 254, 0], { h: 38 }), b: side([88, F], 'ran', 26, [165, 272], [312, 254, 0], { h: 38 }) }),
  invRow: () => ({ eq: ['chestw'], bg: line([128, 40], [128, 132], 'fg-propl') + dot([128, 42], 5, 'fg-prop'), a: side([128, 42], 'rha', 24, [90, 90], [204, 204, 80], { h: 34 }), b: side([128, 42], 'rha', 38, [200, 60], [218, 218, 80], { h: 46 }) }),
  facePull: () => ({ eq: [cable([186, 44])], bg: tower(186, 44), a: side([72, F], 'ran', 92, [2, 4], ST), b: side([72, F], 'ran', 94, [172, 25], ST) }),
  press: (eq, o = {}) => ({ view: 'front', eq, bg: o.seat ? block(80, 92, 40, 6) + line([100, 98], [100, 132], 'fg-propl') : '', a: front(o.seat ? [100, 90] : [100, 64], 'hip', o.a || [318, 86], o.seat ? [316, 270, 0] : [274, 270, 0], o.one ? { la: [238, 318] } : {}),
    b: front(o.seat ? [100, 90] : [100, 64], 'hip', [72, 94], o.seat ? [316, 270, 0] : [274, 270, 0], o.one ? { la: [238, 318] } : {}), len: o.seat ? { thigh: 14, shin: 28 } : {} }),
  lateral: () => ({ view: 'front', eq: ['db2'], a: front([100, 64], 'hip', [278, 274], [274, 270, 0]), b: front([100, 64], 'hip', [4, 356], [274, 270, 0]) }),
  upright: () => ({ view: 'front', eq: ['bar2'], a: front([100, 64], 'hip', [290, 272], [274, 270, 0]), b: front([100, 64], 'hip', [14, 262], [274, 270, 0]) }),
  revFly: () => ({ view: 'front', eq: ['db2'], a: front([100, 74], 'hip', [272, 262], [276, 270, 0]), b: front([100, 74], 'hip', [8, 350], [276, 270, 0]), len: { torso: 16, thigh: 25, shin: 27 } }),
  cuban: () => ({ view: 'front', eq: ['db2'], a: front([100, 64], 'hip', [0, 272], [274, 270, 0]), b: front([100, 64], 'hip', [0, 88], [274, 270, 0]) }),
  sideRot: () => ({ eq: ['db'], bg: bench(38, 106, 124), a: side([106, 98], 'hip', 180, [2, 300], [352, 348, 0], { h: 170, la: [225, 200] }), b: side([106, 98], 'hip', 180, [2, 82], [352, 348, 0], { h: 170, la: [225, 200] }) }),
  curl: (eq) => ({ eq, a: side([98, F], 'ran', 90, [268, 278], ST), b: side([98, F], 'ran', 90, [268, 62], ST) }),
  hammer: () => ({ view: 'front', eq: ['dbv2'], a: front([100, 64], 'hip', [278, 274], [274, 270, 0]), b: front([100, 64], 'hip', [278, 136], [274, 270, 0], { la: [262, 266] }) }),
  concCurl: () => ({ eq: ['db'], bg: chair, a: side([84, 80], 'hip', 48, [285, 275], [352, 268, 0], { la: [300, 285], h: 55 }), b: side([84, 80], 'hip', 48, [285, 82], [352, 268, 0], { la: [300, 285], h: 55 }) }),
  incCurl: () => ({ eq: ['db'], bg: slab(104, 98, 72, 46) + block(98, 96, 26, 6), a: side([108, 90], 'hip', 122, [266, 272], [352, 262, 0]), b: side([108, 90], 'hip', 122, [272, 66], [352, 262, 0]) }),
  kickback: (eq, bg) => ({ eq, bg, a: side([84, F], 'ran', 24, [186, 272], [308, 256, 0], { h: 34 }), b: side([84, F], 'ran', 24, [186, 188], [308, 256, 0], { h: 34 }) }),
  pushdown: () => ({ eq: [cable([140, 12])], bg: tower(140, 12), a: side([92, F], 'ran', 84, [276, 48], ST), b: side([92, F], 'ran', 84, [272, 284], ST) }),
  overhead: (seat) => ({ eq: ['bar'], bg: seat ? chair : '', a: side(seat ? [88, 80] : [98, F], seat ? 'hip' : 'ran', 92, [84, 222], seat ? legSeat : ST), b: side(seat ? [88, 80] : [98, F], seat ? 'hip' : 'ran', 92, [84, 88], seat ? legSeat : ST) }),
  skull: (eq) => ({ eq, bg: slab(118, 78, 46, 98), a: side([112, 74], 'hip', 194, [95, 196], [18, 262, 0], { h: 192 }), b: side([112, 74], 'hip', 194, [95, 92], [18, 262, 0], { h: 192 }) }),
  bicycle: () => ({ eq: ['none'], a: side([104, 122], 'hip', 154, [100, 215], [62, 330, 0], { ll: [14, 6, 40], h: 140 }), b: side([104, 122], 'hip', 154, [80, 210], [14, 6, 40], { ll: [62, 330, 0], h: 140 }) }),
  lyingRaise: () => ({ eq: ['none'], a: side([66, 124], 'neck', 180, [350, 0], [4, 2, 70], { h: 178 }), b: side([66, 124], 'neck', 156, [350, 0], [84, 88, 120], { h: 178 }) }),
  captain: (eq) => ({ eq, bg: line([76, 14], [76, 132], 'fg-propl', 5) + block(88, 46, 34, 6), a: side([90, 62], 'hip', 90, [272, 2], ST), b: side([92, 60], 'hip', 98, [272, 2], [28, 288, 0]) }),
  hanging: (eq, straight) => ({ eq, bg: line([70, -20], [130, -20], 'fg-slab'), a: side([96, -18], 'rha', 90, [88, 90], [268, 268, 320]), b: side([96, -18], 'rha', 104, [84, 88], straight ? [22, 18, 60] : [42, 292, 0]) }),
  seatedRaise: () => ({ eq: ['none'], bg: bench(58, 92, 48), a: side([98, 86], 'hip', 122, [248, 282], [346, 340, 40]), b: side([98, 86], 'hip', 112, [248, 282], [48, 318, 20]) }),
  rollout: () => ({ eq: ['wheel'], a: side([70, 126], 'rkn', 14, [285, 290], [270, 180, 200], { h: 20 }), b: side([70, 126], 'rkn', 5, [327, 327], [225, 180, 200], { h: 8 }) }),
  twist: (from, A, B) => ({ view: 'front', eq: [cable(from)], bg: tower(from[0], from[1]), a: front([92, 64], 'hip', [A, A + 4], [282, 274, 0], { la: [A - 4, A + 2] }), b: front([92, 64], 'hip', [B, B - 4], [282, 274, 0], { la: [B + 4, B - 2] }) }),
  pallof: () => ({ eq: [cable([44, 62])], bg: tower(44, 62), a: side([92, F], 'ran', 90, [262, 38], ST), b: side([92, F], 'ran', 90, [356, 358], ST) }),
  sideHip: () => ({ eq: ['none'], a: side([44, 126], 'ran', 32, [272, 340], [180, 180, 60], { h: 40, la: [110, 280] }), b: side([44, 126], 'ran', 13, [270, 340], [193, 193, 60], { h: 20, la: [110, 280] }) }),
  hyper: () => ({ eq: ['chestplate'], bg: slab(96, 88, 62, 122) + dot([64, 116], 5, 'fg-prop'), a: side([96, 78], 'hip', 318, [230, 330], [230, 230, 320], { h: 312 }), b: side([96, 78], 'hip', 48, [320, 70], [230, 230, 320], { h: 52 }) }),
  declineSit: () => ({ eq: ['none'], bg: slab(124, 88, 50, 118) + dot([148, 104], 5, 'fg-prop'), a: side([112, 86], 'hip', 202, [120, 230], [24, 288, 0], { h: 198 }), b: side([112, 86], 'hip', 112, [40, 170], [24, 288, 0], { h: 100 }) }),
  lowFly: () => ({ view: 'front', eq: [cable([178, 118], 'rha'), cable([22, 118], 'lha')], bg: tower(178, 118) + tower(22, 118), a: front([100, 64], 'hip', [318, 322], [276, 270, 0]), b: front([100, 64], 'hip', [38, 142], [276, 270, 0]) }),
  cablePress: () => ({ eq: [cable([18, 58])], bg: tower(18, 58), a: side([92, F], 'ran', 86, [196, 10], [282, 262, 0], { la: [350, 0], ll: [252, 262, 0] }), b: side([92, F], 'ran', 80, [2, 2], [282, 262, 0], { la: [230, 350], ll: [252, 262, 0] }) }),
  standRow: () => ({ eq: [cable([186, 62])], bg: tower(186, 62), a: side([78, F], 'ran', 84, [350, 0], [288, 262, 0], { ll: [262, 262, 0], la: [250, 300] }), b: side([78, F], 'ran', 94, [208, 8], [288, 262, 0], { ll: [262, 262, 0], la: [340, 0] }) }),
};
EQ.bar2w = (j) => { const m = [(j.rha[0] + j.lha[0]) / 2, (j.rha[1] + j.lha[1]) / 2]; return line([100, -4], m, 'fg-cable'); };
EQ.wide = (j) => line(go(j.lha, 180, 8), go(j.rha, 0, 8), 'fg-bar') + '';
EQ.medium = EQ.wide; EQ.close = (j) => line(j.lha, j.rha, 'fg-bar') + dot(j.lha, 3, 'fg-hub') + dot(j.rha, 3, 'fg-hub');
EQ.chestw = (j) => dot([(j.hip[0] + j.neck[0]) / 2 - 3, (j.hip[1] + j.neck[1]) / 2 - 10], 8, 'fg-plate');

const hang = [270, 270];
export const FIGS = {
  'squat-db': P.squat(['db'], hang, hang),
  'squat-bar': P.squat(['barback'], backArm, backArmLow),
  'squat-front': P.squat(['barfront'], [350, 140], [345, 128]),
  'squat-sumo': P.sumoSquat(['bar2back'], [320, 128], [320, 128]),
  'dead': P.deadlift(['bar']), 'dead-sumo': P.sumoDead(),
  'rdl-bar': P.rdl(['bar']), 'rdl-db': P.rdl(['db']), 'dead-one': P.oneLegDead(),
  'lunge': P.lunge(false), 'lunge-rear': P.lunge(true), 'bulgarian': P.bulgarian(), 'lunge-side': P.sideLunge(),
  'thrust': P.thrust(['hipbar']), 'thrust-one-db': P.thrust(['dbhip'], true), 'thrust-one-bar': P.thrust(['hipbar'], true),
  'leg-curl': P.legCurl(), 'leg-curl-inv': P.nordic(), 'leg-ext': P.legExt(),
  'calf-machine': P.calf(['shoulderpad'], tower(70, 40), [320, 100]), 'calf-one': P.calf(['db'], '', hang, true), 'calf-seated': P.seatedCalf(),
  'bench-bar': P.bench(['bar']), 'bench-db': P.bench(['db']), 'bench-hammer': P.bench(['dbv']), 'incline-rev': P.incline(['db']), 'fly': P.fly(),
  'pushup': P.pushup(['none']), 'pushup-w': P.pushup(['backplate']), 'plank': P.plank(false), 'plank-one': P.plank(true),
  'dip': P.dip(['none']), 'dip-w': P.dip(['dbfeet']), 'pullup-w': P.pullup(['dbfeet']),
  'pulldown-wide': P.pulldown('wide'), 'pulldown-medium': P.pulldown('medium'), 'pulldown-close': P.pulldown('close'), 'pulldown-one': P.pulldown('one'),
  'row-seated': P.seatedRow(false), 'row-seated-twist': P.seatedRow(true), 'row-db': P.bentRow(['db']), 'row-bar': P.bentRow(['bar']), 'row-t': P.bentRow(['tbar']),
  'row-inv': P.invRow(), 'row-stand': P.standRow(), 'face-pull': P.facePull(),
  'press-seat-db': P.press(['db2'], { seat: true }), 'press-one': P.press(['dbr'], { one: true }), 'press-bar': P.press(['bar2']), 'press-arnold': P.press(['db2'], { seat: true, a: [285, 98] }),
  'lateral': P.lateral(), 'upright': P.upright(), 'rev-fly': P.revFly(), 'cuban': P.cuban(), 'side-rot': P.sideRot(),
  'curl-db': P.curl(['db']), 'curl-bar': P.curl(['bar']), 'curl-hammer': P.hammer(), 'curl-conc': P.concCurl(), 'curl-incline': P.incCurl(),
  'kickback': P.kickback(['db']), 'kickback-cable': P.kickback([cable([176, 104])], tower(176, 104)), 'pushdown': P.pushdown(),
  'overhead-seat': P.overhead(true), 'overhead-stand': P.overhead(false), 'skull-db': P.skull(['db']), 'skull-bar': P.skull(['bar']),
  'bicycle': P.bicycle(), 'lying-raise': P.lyingRaise(), 'captain': P.captain(['none']), 'captain-w': P.captain(['dbfeet']),
  'hang-w': P.hanging(['dbfeet'], false), 'hang-straight': P.hanging(['none'], true), 'seated-raise': P.seatedRaise(),
  'rollout': P.rollout(), 'twist': P.twist([184, 58], 0, 180), 'chop': P.twist([184, 14], 42, 222), 'twist-up': P.twist([184, 118], -42, 138), 'pallof': P.pallof(),
  'side-hip': P.sideHip(), 'hyper': P.hyper(), 'decline-sit': P.declineSit(), 'low-fly': P.lowFly(), 'cable-press': P.cablePress(),
};

const HOT = {
  chest: ['torso', 'ua'], back: ['torso', 'ua'], shoulders: ['ua', 'cap'], biceps: ['ua'], triceps: ['ua'],
  legs: ['thigh'], glutes: ['thigh'], hamstrings: ['thigh'], calves: ['shin'], core: ['torso'], forearms: ['fa'],
};

function body(def, pose, hot) {
  const len = { ...LEN, ...(def.len || {}) };
  const j = solve(pose, len, def.view);
  const c = (seg, far) => `fg-limb${far ? ' fg-far' : ''}${hot.includes(seg) ? ' fg-hot' : ''}`;
  const limb = (s, far) => ({
    leg: line(j[s + 'hp'], j[s + 'kn'], c('thigh', far)) + line(j[s + 'kn'], j[s + 'an'], c('shin', far)) + line(j[s + 'an'], j[s + 'to'], c('foot', far)),
    arm: line(j[s + 'sh'], j[s + 'el'], c('ua', far)) + line(j[s + 'el'], j[s + 'ha'], c('fa', far)),
  });
  const frontV = def.view === 'front';
  const L = limb('l', !frontV), Rr = limb('r', false);
  const torso = frontV
    ? `<path d="M${n(j.lsh[0])} ${n(j.lsh[1])}L${n(j.rsh[0])} ${n(j.rsh[1])}L${n(j.rhp[0])} ${n(j.rhp[1])}L${n(j.lhp[0])} ${n(j.lhp[1])}Z" class="fg-trunk${hot.includes('torso') ? ' fg-hotf' : ''}"/>`
    : line(j.hip, j.neck, `${c('torso')} fg-torso`);
  const eq = (def.eq || []).map((e) => (typeof e === 'function' ? e(j) : EQ[e](j))).join('');
  return L.leg + (frontV ? '' : L.arm) + torso + dot(j.head, 8.5, 'fg-head') + Rr.leg + (frontV ? L.arm : '') + Rr.arm + eq;
}

const floor = '<line x1="8" y1="133.5" x2="192" y2="133.5" class="fg-floor"/>';

/** SVG for one moment of the movement. k = 0 start, 1 end. ghost adds a faint start pose. */
export function figure(key, group, { k = 1, ghost = false, title = '' } = {}) {
  const def = FIGS[key];
  if (!def) return '';
  const hot = HOT[group] || [];
  const inner = (def.bg || '') + floor +
    (ghost ? `<g class="fg-ghost">${body(def, def.a, [])}</g>` : '') +
    body(def, mixPose(def.a, def.b, k), hot);
  return `<svg class="fig" viewBox="0 -28 200 168" role="img" aria-label="${title}">${inner}</svg>`;
}

/** Loops the movement inside el. Returns a stop function. */
export function animate(el, key, group, title) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!FIGS[key]) return () => {};
  if (still) { el.innerHTML = figure(key, group, { ghost: true, title }); return () => {}; }
  let raf, on = true; const t0 = performance.now();
  const tick = (t) => {
    if (!on || !el.isConnected) return;
    const s = ((t - t0) / 3200) % 1;                       // 3.2 s per rep
    const u = s < 0.12 ? 0 : s < 0.45 ? (s - 0.12) / 0.33 : s < 0.6 ? 1 : s < 0.95 ? 1 - (s - 0.6) / 0.35 : 0;
    el.innerHTML = figure(key, group, { k: u * u * (3 - 2 * u), title });
    raf = requestAnimationFrame(tick);
  };
  el.innerHTML = figure(key, group, { k: 0, title });
  raf = requestAnimationFrame(tick);
  return () => { on = false; cancelAnimationFrame(raf); };
}

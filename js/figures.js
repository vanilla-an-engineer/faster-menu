// Draws the exercise animations: <gym-move fig="squat-db" group="legs" play></gym-move>
// One hidden 3D canvas (WebGL 2) draws every picture; each element only shows a copy, so lists stay light.
import { S as STRIDE } from './mesh.js';
import { MOVES } from './moves.js';
import { FITS } from './fits.js';
import { build, mesh, moment, view } from './scene.js';

const hex = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
const pal = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, hex(v)]));
const PAL = {
  light: pal({ skin: '#B9BEC3', cloth: '#30363B', trim: '#23282C', hair: '#2B2F33', shoe: '#3A4147', sole: '#F4F5F5', hot: '#12935C', metal: '#C3C8CC', iron: '#33383C', iron2: '#4A5157', frame: '#8E979D', pad: '#3D454B', mat: '#A9B4B9', wire: '#4A5157', rope: '#5A544A' }),
  dark: pal({ skin: '#C3C8CC', cloth: '#4A5359', trim: '#3A4247', hair: '#3A4045', shoe: '#59636A', sole: '#F1F3F3', hot: '#2FBF7F', metal: '#D5D9DC', iron: '#565F65', iron2: '#717B82', frame: '#7F898F', pad: '#5B656C', mat: '#4C575D', wire: '#8B959B', rope: '#8C8474' }),
};
const dark = matchMedia('(prefers-color-scheme: dark)'), still = matchMedia('(prefers-reduced-motion: reduce)');
const LIGHT = 1024;

const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; layout(location=3) in vec3 g;
uniform mat3 cam, sun; uniform vec3 mid; uniform vec4 fit; out vec3 N, C, V, S; out vec3 G; out vec2 W;
void main() { vec3 q = p - mid, v = cam * q; float w = 1. - v.z / 900.; N = n; C = c; G = g; W = p.xz; V = vec3(cam[0][2], cam[1][2], cam[2][2]);
  S = (sun * q) / 190. * .5 + .5; S.z = 1. - S.z; gl_Position = vec4((v.x - fit.x * w) * fit.z, (v.y - fit.y * w) * fit.w, -v.z / 420. * w, w); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 N, C, V, S; in vec3 G; in vec2 W; uniform vec3 hot; uniform sampler2DShadow map; uniform vec3 key; uniform float floorA; uniform vec2 spot; out vec4 o;
float lit(float b) { float s = 0.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) s += texture(map, vec3(S.xy + vec2(x, y) * 1.3 / ${LIGHT}., S.z - b)); return s / 9.; }
void main() {
  if (floorA > 0.) { float d = length(W - spot) / 135.; o = vec4(0., 0., 0., floorA * (1. - lit(.004)) * smoothstep(1., .55, d)); return; }
  vec3 n = normalize(N), v = normalize(V); if (dot(n, v) < 0.) n = -n;
  float d = max(dot(n, key), 0.), s = d > 0. ? lit(.006 + .008 * (1. - d)) : 0., e = max(dot(n, v), 0.), h = pow(max(dot(n, normalize(key + v)), 0.), 38.);
  vec3 base = mix(mix(C, hot, .42 * smoothstep(.34, .44, G.z)), hot, .94 * smoothstep(.34, .42, G.y));
  vec3 col = base * (mix(vec3(.30, .31, .33), vec3(.62, .64, .66), .5 + .5 * n.y) + vec3(1.02, 1., .96) * d * s * .82) * mix(.55, 1., smoothstep(0., .5, e)) + G.x * h * s;
  o = vec4(pow(col, vec3(1. / 2.2)), 1.); }`;
const SVS = `#version 300 es
layout(location=0) in vec3 p; uniform mat3 sun; uniform vec3 mid; void main() { vec3 s = (sun * (p - mid)) / 190.; gl_Position = vec4(s.xy, -s.z, 1.); }`;
const SFS = `#version 300 es
precision mediump float; void main() {}`;

let G; // the shared 3D canvas; null when this phone cannot do it
function setup() {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return null;
  const prog = (a, b) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); return { p, u: (n) => gl.getUniformLocation(p, n) }; };
  const main = prog(VS, FS), shade = prog(SVS, SFS), vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(), tex = gl.createTexture(), fb = gl.createFramebuffer();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, mesh.v.byteLength, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.i.byteLength, gl.DYNAMIC_DRAW);
  [[3, 0], [3, 12], [3, 24], [3, 36]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, o); });
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, LIGHT, LIGHT);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]);
  gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); G = undefined; });
  return { cv, gl, main, shade, fb };
}
const flat = (m) => [m[0][0], m[1][0], m[2][0], m[0][1], m[1][1], m[2][1], m[0][2], m[1][2], m[2][2]];

/** Draws one moment into a canvas of w × h real pixels. */
export function draw(ctx, w, h, key, group, k, n = 0) {
  if (G === undefined) G = setup(); if (!G || !MOVES[key]) return false;
  const { cv, gl, main, shade, fb } = G, [b0, b1, b2, b3, sx, sz0] = FITS[key], b = [b0, b1, b2, b3], mid = [0, 60, 0], spot = [sx, sz0], m = MOVES[key], c = view(m.cam), pad = 1.07, isDark = dark.matches;
  if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
  const pal = isDark ? PAL.dark : PAL.light; build(key, group, k, n, pal);
  const sz = Math.max((b[2] - b[0]) / w, (b[3] - b[1]) / h) * pad, fit = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, 2 / (sz * w), 2 / (sz * h)];
  const S = view([m.cam[0] - 32, 56]); // light from the upper left, in front
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh.v, 0, mesh.n * STRIDE); gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, mesh.i, 0, mesh.q);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, LIGHT, LIGHT); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(shade.p); gl.uniformMatrix3fv(shade.u('sun'), false, flat(S)); gl.uniform3fv(shade.u('mid'), mid); gl.drawElements(gl.TRIANGLES, mesh.q, gl.UNSIGNED_SHORT, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, cv.height - h, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.useProgram(main.p); gl.uniformMatrix3fv(main.u('cam'), false, flat(c)); gl.uniformMatrix3fv(main.u('sun'), false, flat(S)); gl.uniform3fv(main.u('mid'), mid); gl.uniform4fv(main.u('fit'), fit); gl.uniform3fv(main.u('key'), S[2]); gl.uniform2fv(main.u('spot'), spot); gl.uniform3fv(main.u('hot'), pal.hot); gl.uniform1f(main.u('floorA'), 0); gl.drawElements(gl.TRIANGLES, mesh.q, gl.UNSIGNED_SHORT, 0);
  const o = mesh.n; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) mesh.v.set([spot[0] + x * 140, 0, spot[1] + z * 140, 0, 1, 0, 0, 0, 0, 0, 0, 0], mesh.n++ * STRIDE); // floor, only its shadow shows
  gl.bufferSubData(gl.ARRAY_BUFFER, o * STRIDE * 4, mesh.v, o * STRIDE, STRIDE * 4); gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, new Uint16Array([o, o + 1, o + 2, o, o + 2, o + 3]));
  gl.enable(gl.BLEND); gl.depthMask(false); gl.uniform1f(main.u('floorA'), isDark ? 0.5 : 0.2); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); gl.depthMask(true); gl.disable(gl.BLEND);
  ctx.clearRect(0, 0, w, h); ctx.drawImage(cv, 0, 0, w, h, 0, 0, w, h); return true;
}

export const hasFigure = (key) => key in MOVES;

/* ---------- the element ---------- */
const all = new Set(), queue = []; let busy = false;
const later = (el) => { if (!queue.includes(el)) queue.push(el); if (!busy) { busy = true; requestAnimationFrame(work); } };
function work() { const t0 = performance.now(); while (queue.length && performance.now() - t0 < 10) queue.shift().still(); if (queue.length) requestAnimationFrame(work); else busy = false; }
const seen = 'IntersectionObserver' in window ? new IntersectionObserver((l) => { for (const e of l) if (e.isIntersecting) { seen.unobserve(e.target); later(e.target); } }, { rootMargin: '200px' }) : null;
dark.addEventListener('change', () => { for (const el of all) later(el); });

const clock = {};
class GymMove extends HTMLElement {
  connectedCallback() {
    this.key = this.getAttribute('fig'); this.group = this.getAttribute('group'); if (!MOVES[this.key]) return;
    if (!this.cv) { this.cv = document.createElement('canvas'); this.append(this.cv); }
    all.add(this); if (this.hasAttribute('play') && !still.matches) this.play(); else if (seen) seen.observe(this); else later(this);
  }
  disconnectedCallback() { all.delete(this); seen?.unobserve(this); cancelAnimationFrame(this.raf); }
  size() {
    const r = Math.min(2.5, devicePixelRatio || 1), w = Math.round(this.clientWidth * r), h = Math.round(this.clientHeight * r); if (!w || !h) return false;
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } return true;
  }
  paint(k, n) { return this.size() && draw(this.cv.getContext('2d'), this.cv.width, this.cv.height, this.key, this.group, k, n); }
  still() { if (this.isConnected) this.paint(MOVES[this.key].show ?? 0.8, 0); }
  play() {
    const c = clock[this.key], t = performance.now(), t0 = c && t - c.seen < 1000 ? c.t0 : t; let last = -99; // a redrawn page goes on where it was
    const tick = (now) => { if (!this.isConnected) return; this.raf = requestAnimationFrame(tick); if (now - last < 30) return; last = now; clock[this.key] = { t0, seen: now }; this.paint(...moment(this.key, Math.max(0, now - t0) / 1000)); }; // 30 pictures a second save the battery
    tick(t);
  }
}
customElements.define('gym-move', GymMove);

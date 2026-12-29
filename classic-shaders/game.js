'use strict';
{
const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const canvas = $('view'), gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) { $('tag').textContent = 'This browser has 3D graphics (WebGL 2) turned off, so the game cannot start here. Try a current Chrome, Edge, Firefox or Safari.'; document.querySelector('.go').hidden = true; throw new Error('no webgl2'); }

// ---------- settings and save ----------
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
const coarse = matchMedia('(pointer:coarse)').matches;
const opt = Object.assign({ q: 'auto', r: coarse ? 5 : 8, s: 8, v: 6 }, store.get('lumengrove-classic-shaders.opt'));
const fresh = () => ({ seed: Math.random() * 1e9 | 0, edits: {}, inv: {}, bar: Array(9).fill(0), tool: 0, glow: 100, time: .1, pos: null, yaw: .6, pitch: 0, mode: null });
let S = fresh(), started = false, playing = false, dirtySave = false;

// ---------- world data on this side ----------
const chunks = new Map(), key = (x, z) => (x + 32768) * 65536 + z + 32768;
let worker, incoming = [], spawn = null, pending = [], seq = 0, viewAt = null, idle = false;
function startWorker() {
  if (worker) worker.terminate();
  for (const c of chunks.values()) freeChunk(c); chunks.clear(); incoming = []; pending = []; seq = 0; viewAt = null; spawn = null; idle = false;
  worker = new Worker(URL.createObjectURL(new Blob([`(${worldWorker})(${JSON.stringify(BLOCKS)},${CH},${SEA})`], { type: 'text/javascript' })));
  worker.onmessage = ({ data: m }) => {
    if (m.t === 'spawn') { spawn = [m.x, m.y, m.z]; if (S.pos) P.pos = [...S.pos]; else P.pos = [...spawn]; }
    else if (m.t === 'idle') idle = true;
    else if (m.edit) applyMeshes(m.ms, m.seq); else incoming.push(m);
  };
  worker.onerror = e => toast('World builder stopped: ' + e.message, 9);
  worker.postMessage({ t: 'init', seed: S.seed, edits: S.edits });
}
function applyMeshes(ms, sq) {
  pending = pending.filter(p => p[4] > sq);
  for (const m of ms) {
    if (viewAt && Math.max(Math.abs(m.x - viewAt[0]), Math.abs(m.z - viewAt[1])) > radius + 2) continue;
    const k = key(m.x, m.z); let c = chunks.get(k);
    if (!c) { c = { x: m.x, z: m.z, vao: gl.createVertexArray(), vbo: gl.createBuffer(), born: now }; gl.bindVertexArray(c.vao); gl.bindBuffer(gl.ARRAY_BUFFER, c.vbo); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i); gl.vertexAttribPointer(0, 4, gl.SHORT, false, 16, 0); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, false, 16, 8); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 16, 12); gl.bindVertexArray(null); chunks.set(k, c); }
    gl.bindBuffer(gl.ARRAY_BUFFER, c.vbo); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW);
    Object.assign(c, { B: m.B, L: m.L, n: m.n, lo: m.lo, hi: m.hi });
    for (const p of pending) if (p[0] >> 4 === m.x && p[2] >> 4 === m.z) c.B[p[1] << 8 | (p[2] & 15) << 4 | p[0] & 15] = p[3];
  }
}
function freeChunk(c) { gl.deleteVertexArray(c.vao); gl.deleteBuffer(c.vbo); }
const chunkAt = (x, z) => chunks.get(key(x >> 4, z >> 4));
function block(x, y, z) { if (y < 0) return 24; if (y >= CH) return 0; const c = chunkAt(x, z); return c ? c.B[y << 8 | (z & 15) << 4 | x & 15] : 24; }
function lightAt(x, y, z) { x = Math.floor(x); y = Math.floor(y); z = Math.floor(z); if (y >= CH) return [1, 0, 0, 0]; const c = chunkAt(x, z); if (!c || y < 0) return [0, 0, 0, 0]; const l = c.L[y << 8 | (z & 15) << 4 | x & 15]; return [(l >> 12) / 15, (l >> 8 & 15) / 15, (l >> 4 & 15) / 15, (l & 15) / 15]; }
const solid = (x, y, z) => { const k = BLOCKS[block(x, y, z)].k; return k === 0 || k === 1 || k === 4; };
function setBlocks(list) {
  seq++; for (const e of list) { const [x, y, z, b] = e, c = chunkAt(x, z), i = y << 8 | (z & 15) << 4 | x & 15; if (c) c.B[i] = b; pending.push([x, y, z, b, seq]); const id = (x >> 4) + ',' + (z >> 4); (S.edits[id] ||= {})[i] = b; }
  worker.postMessage({ t: 'set', e: list, seq }); dirtySave = true;
}
function floodWater(x, y, z) {   // water pours into holes dug beside it, at or under sea level
  const out = [], seen = new Set(), q = [[x, y, z]];
  while (q.length && out.length < 80) { const [a, b, c] = q.shift(), k = a + ',' + b + ',' + c; if (seen.has(k) || b >= SEA + 1) continue; seen.add(k); const id = block(a, b, c); if (id !== 0 && BLOCKS[id].k !== 2) continue; if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(d => block(a + d[0], b, c + d[1]) === 12 || seen.has((a + d[0]) + ',' + b + ',' + (c + d[1])) && out.length) && block(a, b + 1, c) !== 12) continue; out.push([a, b, c, 12]); q.push([a, b - 1, c], [a + 1, b, c], [a - 1, b, c], [a, b, c + 1], [a, b, c - 1]); }
  if (out.length) setBlocks(out);
}

// ---------- GL setup ----------
const hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float'), COL = hdr ? gl.RGBA16F : gl.RGBA8, CT = hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
const ibo = gl.createBuffer(); { const n = 80000, a = new Uint32Array(n * 6); for (let i = 0; i < n; i++) a.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, a, gl.STATIC_DRAW); }
const art = paintTiles(), icons = BLOCKS.map((b, i) => b.t ? blockIcon(art, i) : null);
function tileTex(unit, data, fmt) {
  let N = art.N; if (PLAIN) [data, N] = chunky(data, N);
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, fmt, N, N, art.n, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
}
tileTex(0, art.alb, gl.SRGB8_ALPHA8); tileTex(1, art.nrm, gl.RGBA8);
// average each 4 by 4 patch into one big pixel
function chunky(d, N) { const k = 4, M = N / k, o = new Uint8Array(M * M * 4 * art.n); for (let t = 0; t < art.n; t++) for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const s = [0, 0, 0, 0]; let w = 0; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const p = ((t * N + y * k + j) * N + x * k + i) * 4, a = d[p + 3] + 1; for (let c = 0; c < 3; c++) s[c] += d[p + c] * a; s[3] += d[p + 3]; w += a; } const q = ((t * M + y) * M + x) * 4; for (let c = 0; c < 3; c++) o[q + c] = s[c] / w; o[q + 3] = s[3] / (k * k); } return [o, M]; }
const UNIT = { uAlb: 0, uNrm: 1, uSh: 2, uShD: 3, uScene: 4, uDep: 5, uT: 6, uBloom: 7, uBeam: 8 };
function program([vs, fs]) {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); p[t] = h; }
  gl.linkProgram(p); return p;
}
function finish(p, name) {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + ': ' + gl.getProgramInfoLog(p) + gl.getShaderInfoLog(p[gl.VERTEX_SHADER]) + gl.getShaderInfoLog(p[gl.FRAGMENT_SHADER]));
  p.u = {}; gl.useProgram(p); const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), nm = a.name.replace('[0]', ''), l = gl.getUniformLocation(p, a.name); if (nm in UNIT) { gl.uniform1i(l, UNIT[nm]); continue; }
    p.u[nm] = a.type === gl.FLOAT ? v => gl.uniform1f(l, v) : a.type === gl.FLOAT_VEC2 ? v => gl.uniform2fv(l, v) : a.type === gl.FLOAT_VEC3 ? v => gl.uniform3fv(l, v) : a.type === gl.FLOAT_VEC4 ? v => gl.uniform4fv(l, v) : a.type === gl.FLOAT_MAT4 ? v => gl.uniformMatrix4fv(l, false, v) : v => gl.uniform1i(l, v); }
  return p;
}
const use = (p, o) => { gl.useProgram(p); for (const k in o) if (p.u[k]) p.u[k](o[k]); };
let PR = {}, tier = -1, shTex, shFbo = [], shSize = 0, T = null, scale = 1, radius = opt.r;
const cmpS = gl.createSampler(), rawS = gl.createSampler();
for (const s of [cmpS, rawS]) { const f = s === cmpS ? gl.LINEAR : gl.NEAREST; gl.samplerParameteri(s, gl.TEXTURE_MIN_FILTER, f); gl.samplerParameteri(s, gl.TEXTURE_MAG_FILTER, f); gl.samplerParameteri(s, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.samplerParameteri(s, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
gl.samplerParameteri(cmpS, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.samplerParameteri(cmpS, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); gl.bindSampler(2, cmpS); gl.bindSampler(3, rawS);
function setTier(q) {
  if (q === tier) return; tier = q; for (const k in PR) gl.deleteProgram(PR[k]); PR = {};
  const names = ['terrain', 'depth', 'body', 'bodyDepth', 'line', 'sky', 'water', 'beams', 'beamBlur', 'down', 'up', 'final']; for (const n of names) PR[n] = program(GLSL[n](q)); for (const n of names) finish(PR[n], n);
  shSize = [1024, 1536, 2048][q]; if (shTex) { gl.deleteTexture(shTex); shFbo.forEach(f => gl.deleteFramebuffer(f)); }
  shTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, shTex); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT24, shSize, shSize, 3); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D_ARRAY, shTex);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  shFbo = [0, 1, 2].map(i => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, shTex, 0, i); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return f; });
  casc.forEach(c => c.at = -99); if (T) { T.free(); T = null; }
}
function targets() {
  const dpr = Math.min(devicePixelRatio || 1, 2), cw = Math.max(2, Math.round(innerWidth * dpr)), ch = Math.max(2, Math.round(innerHeight * dpr));
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  const k = scale * (tier === 2 || PLAIN ? 1 : Math.min(1, 1.35 / dpr)), w = Math.max(2, Math.round(cw * k)), h = Math.max(2, Math.round(ch * k)); if (T && T.w === w && T.h === h) return; if (T) T.free();
  const del = [], tex = (unit, w, h, i = COL, f = gl.RGBA, t = CT, flt = gl.LINEAR) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, flt], [gl.TEXTURE_MAG_FILTER, flt], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); del.push(() => gl.deleteTexture(x)); return x; };
  const fbo = (c, d) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); if (d) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); del.push(() => gl.deleteFramebuffer(f)); return f; };
  const n = Math.min(tier ? 4 : 0, gl.getInternalformatParameter(gl.RENDERBUFFER, COL, gl.SAMPLES)?.[0] || 0), ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
  for (const [a, f] of [[gl.COLOR_ATTACHMENT0, COL], [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24]]) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, r); del.push(() => gl.deleteRenderbuffer(r)); }
  del.push(() => gl.deleteFramebuffer(ms));
  const dep = tex(5, w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST), scene = tex(4, w, h), res = fbo(scene, dep), mips = [];
  for (let i = 0, a = w >> 1, b = h >> 1; i < 5 && a > 4 && b > 4; i++, a >>= 1, b >>= 1) { const t = tex(6, a, b); mips.push({ t, f: fbo(t), w: a, h: b }); }
  const bw = Math.max(1, w >> 2), bh = Math.max(1, h >> 2), b0 = tex(6, bw, bh), b1 = tex(8, bw, bh); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, mips[0].t);
  T = { w, h, ms, res, scene, mips, bw, bh, b0, bf0: fbo(b0), bf1: fbo(b1), free() { del.forEach(f => f()); } };
}
// smooth rounded-cube mesh shared by creatures, sparks and the held item
const MAXI = 700, inst = new Float32Array(MAXI * 20); let nInst = 0; const body = { vao: gl.createVertexArray(), ib: gl.createBuffer(), n: 0 };
{ const v = [], ix = [], A = 14, B = 9, pw = (x, e) => Math.sign(x) * Math.abs(x) ** e;
  for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const a = i / A * 6.2832, b = (j / B - .5) * 3.14159, f = e => [pw(Math.cos(b), e) * pw(Math.cos(a), e), pw(Math.sin(b), e), pw(Math.cos(b), e) * pw(Math.sin(a), e)]; v.push(...f(.62).map(x => x * .5), ...norm(f(1.38))); }
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  gl.bindVertexArray(body.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
  gl.bindBuffer(gl.ARRAY_BUFFER, body.ib); gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(i + 2); gl.vertexAttribPointer(i + 2, 4, gl.FLOAT, false, 80, i * 16); gl.vertexAttribDivisor(i + 2, 1); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null); body.n = ix.length; }
const emptyVao = gl.createVertexArray();
// place a rounded box: o = origin, yaw, local offset, size, colour, glow (or -1 for shade smoke), light
function box(o, yaw, l, s, c, g, L, pitch = 0) {
  if (nInst >= MAXI) return; const a = Math.cos(yaw), b = Math.sin(yaw), p = Math.cos(pitch), q = Math.sin(pitch), i = nInst++ * 20;
  inst.set([a * s[0], b * q * s[1], b * p * s[2], o[0] + a * l[0] + b * l[2] - cam[0], 0, p * s[1], -q * s[2], o[1] + l[1] - cam[1], -b * s[0], a * q * s[1], a * p * s[2], o[2] - b * l[0] + a * l[2] - cam[2], c[0], c[1], c[2], g, L[0], L[1], L[2], L[3]], i);
}

// ---------- maths ----------
function mul(a, b) { const o = new Float64Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
const F32 = m => new Float32Array(m), NEAR = .06, FARP = 600;

// ---------- player ----------
const P = { pos: [0, 60, 0], vel: [0, 0, 0], ground: false, fly: false, yaw: .6, pitch: 0, hurt: 0, swing: 0, bob: 0, wet: false, safe: 0 }, keys = {}, joy = [0, 0];
let sel = 0, now = 0, dt = 0, cam = [0, 60, 0], eye = 1, expo = 1, dig = null, mouse = [0, 0], placeAt = 0, target = null, lastJump = 0;
const forward = () => [-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch)];
function hits(p) { for (let y = Math.floor(p[1]); y <= Math.floor(p[1] + 1.75); y++) for (let z = Math.floor(p[2] - .3); z <= Math.floor(p[2] + .3); z++) for (let x = Math.floor(p[0] - .3); x <= Math.floor(p[0] + .3); x++) if (solid(x, y, z)) return true; return false; }
function move(axis, d) {
  const p = P.pos, n = Math.ceil(Math.abs(d) / .25) || 1; d /= n;
  for (let i = 0; i < n; i++) { p[axis] += d; if (!hits(p)) continue;
    if (axis !== 1 && P.ground && !P.fly && (coarse || P.wet)) { p[1] += 1.02; if (!hits(p)) continue; p[1] -= 1.02; }
    let a = 0, b = 1; for (let k = 0; k < 7; k++) { const m = (a + b) / 2; p[axis] -= d * (1 - m); hits(p) ? b = m : a = m; p[axis] += d * (1 - m); } p[axis] -= d * (1 - a);
    if (axis === 1) { if (d < 0) { P.ground = true; if (P.vel[1] < -15 && S.mode === 'wander') hurt((-P.vel[1] - 14) * 5); } } P.vel[axis] = 0; return; }
}
function stepPlayer() {
  const c = chunkAt(Math.floor(P.pos[0]), Math.floor(P.pos[2])); if (!c) return;
  if (hits(P.pos)) { P.pos[1] += dt * 12; P.vel[1] = 0; }
  let fx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy[0], fz = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) - joy[1]; const l = Math.hypot(fx, fz); if (l > 1) { fx /= l; fz /= l; }
  const feet = block(Math.floor(P.pos[0]), Math.floor(P.pos[1] + .7), Math.floor(P.pos[2])) === 12; if (feet && !P.wet && P.vel[1] < -4) sound('splash'); P.wet = feet;
  const run = keys.ShiftLeft || keys.ShiftRight, sp = P.fly ? (keys.KeyR ? 30 : 13) : feet ? 3.6 : run ? 6.8 : 4.5, s = Math.sin(P.yaw), k = Math.cos(P.yaw), tx = (fx * k - fz * s) * sp, tz = (-fx * s - fz * k) * sp;
  const a = 1 - Math.exp(-dt * (P.fly ? 7 : P.ground ? 14 : feet ? 5 : 5)); P.vel[0] += (tx - P.vel[0]) * a; P.vel[2] += (tz - P.vel[2]) * a;
  const up = keys.Space || keys.tJump;
  if (P.fly) P.vel[1] += (((up ? 1 : 0) - (run || keys.tDown ? 1 : 0)) * 11 - P.vel[1]) * a;
  else if (feet) P.vel[1] += ((up ? 4.2 : -1.6) - P.vel[1]) * (1 - Math.exp(-dt * 5));
  else { P.vel[1] = Math.max(-40, P.vel[1] - 26 * dt); if (up && P.ground) { P.vel[1] = 8.4; sound('step'); } }
  const was = P.ground; P.ground = false; move(1, P.vel[1] * dt); if (was && P.vel[1] <= 0) P.ground = P.ground || false; const g = P.ground; move(0, P.vel[0] * dt); move(2, P.vel[2] * dt); P.ground = g;
  if (g && P.fly && run) P.fly = false;
  const v = Math.hypot(P.vel[0], P.vel[2]); if (g && v > 1) { const b = P.bob; P.bob += v * dt * 1.7; if (Math.floor(b / 3.1416) !== Math.floor(P.bob / 3.1416)) sound('step'); }
  if (P.pos[1] < -10) P.pos = [...spawn];
}
function ray(max) {
  const d = forward(), p = cam.map(Math.floor), st = d.map(Math.sign), td = d.map(v => Math.abs(1 / (v || 1e-9))), t = d.map((v, i) => (v > 0 ? p[i] + 1 - cam[i] : cam[i] - p[i]) * td[i]); let n = [0, 0, 0], dist = 0;
  for (let i = 0; i < 60 && dist <= max; i++) { const b = block(...p); if (b && b !== 12) return { p, n, b, d: dist }; const a = t[0] < t[1] ? t[0] < t[2] ? 0 : 2 : t[1] < t[2] ? 1 : 2; dist = t[a]; t[a] += td[a]; p[a] += st[a]; n = [0, 0, 0]; n[a] = -st[a]; } return null;
}
// ---------- items ----------
const RECIPES = [
  { o: 11, n: 4, i: { 7: 1 } }, { o: 27, n: 4, i: { 11: 1, 20: 1 } }, { o: 13, n: 2, i: { 5: 2 } }, { o: 18, n: 2, i: { 3: 2 } }, { o: 26, n: 1, i: { 25: 2 } }, { o: 14, n: 2, i: { 26: 1, 13: 1, 20: 1 } },
  { tool: 1, name: 'Slate cutter', d: 'Digs twice as fast', i: { 11: 2, 19: 4 }, ic: 19 }, { tool: 2, name: 'Sunmetal cutter', d: 'Digs four times as fast', i: { 11: 2, 26: 3 }, ic: 26 }];
const has = id => S.mode === 'build' || (S.inv[id] || 0) > 0;
function gain(id, n = 1) { S.inv[id] = (S.inv[id] || 0) + n; if (!S.bar.includes(id)) { const i = S.bar.indexOf(0); if (i >= 0) S.bar[i] = id; } dirtySave = true; drawBar(); }
function spend(id, n = 1) { if (S.mode === 'build') return; S.inv[id] -= n; if (S.inv[id] <= 0) { delete S.inv[id]; const i = S.bar.indexOf(id); if (i >= 0) S.bar[i] = 0; } dirtySave = true; drawBar(); }
function slot(id, on, fn, label) { const b = document.createElement('button'); b.className = 'slot' + (on ? ' on' : ''); b.type = 'button'; b.setAttribute('aria-label', label || (id ? BLOCKS[id].n : 'Empty')); b.title = id ? BLOCKS[id].n : ''; if (id) { const c = document.createElement('canvas'); c.width = c.height = 72; c.getContext('2d').drawImage(icons[id], 0, 0); b.append(c); if (S.mode !== 'build') { const n = document.createElement('b'); n.textContent = S.inv[id] || 0; b.append(n); } } b.onclick = fn; return b; }
function drawBar() { $('bar').replaceChildren(...S.bar.map((id, i) => slot(id, i === sel, () => pick(i)))); }
function pick(i) { sel = (i + 9) % 9; drawBar(); const id = S.bar[sel]; if (id) toast(BLOCKS[id].n, 1.2); }
function drawBag() {
  const all = S.mode === 'build' ? BLOCKS.map((b, i) => i).filter(i => i && i !== 12 && i !== 24) : Object.keys(S.inv).map(Number);
  $('bagTip').textContent = all.length ? 'Choose an item to put it in the highlighted slot below.' : 'Nothing yet. Hold the left mouse button on a block to dig it up.';
  $('items').replaceChildren(...all.map(id => slot(id, false, () => { const o = S.bar.indexOf(id); if (o >= 0) S.bar[o] = S.bar[sel]; S.bar[sel] = id; drawBar(); dirtySave = true; })));
  $('craftH').hidden = $('recipes').hidden = S.mode === 'build';
  $('recipes').replaceChildren(...RECIPES.filter(r => !r.tool || r.tool > S.tool).map(r => {
    const b = document.createElement('button'); b.className = 'rec'; b.disabled = !Object.entries(r.i).every(([k, n]) => (S.inv[k] || 0) >= n);
    const c = document.createElement('canvas'); c.width = c.height = 72; c.getContext('2d').drawImage(icons[r.ic || r.o], 0, 0); const t = document.createElement('span'), s = document.createElement('small');
    t.textContent = r.tool ? `${r.name}. ${r.d}` : `${r.n} ${BLOCKS[r.o].n}`; s.textContent = 'Needs ' + Object.entries(r.i).map(([k, n]) => `${n} ${BLOCKS[k].n}`).join(', '); t.append(s); b.append(c, t);
    b.onclick = () => { for (const k in r.i) spend(+k, r.i[k]); if (r.tool) { S.tool = r.tool; toast(r.name + ' ready'); } else gain(r.o, r.n); sound('make'); drawBag(); }; return b; }));
}
let toastT = 0; function toast(s, d = 2.4) { $('toast').textContent = s; $('toast').classList.add('on'); toastT = d; }

// ---------- actions ----------
function breakBlock(h) {
  const [x, y, z] = h.p, b = BLOCKS[h.b]; if (h.b === 24) return;
  const list = [[x, y, z, 0]], up = block(x, y + 1, z); if (BLOCKS[up].k === 2) { list.push([x, y + 1, z, 0]); if (S.mode === 'wander' && BLOCKS[up].drop !== 0) gain(up); }
  setBlocks(list); sound('dig', b.hard); const L = lightAt(x + h.n[0], y + h.n[1], z + h.n[2]);
  for (let i = 0; i < 14; i++) sparks.push({ p: [x + Math.random(), y + Math.random(), z + Math.random()], v: [(Math.random() - .5) * 4, Math.random() * 4.5, (Math.random() - .5) * 4], s: .06 + Math.random() * .09, l: .5 + Math.random() * .5, c: art.avg[b.tex[1]], g: b.e ? .5 : 0, L });
  if (S.mode === 'wander') { const d = b.drop ?? h.b; if (d) gain(d); }
  floodWater(x, y, z);
}
function strike() { P.swing = 1; let best = null, bd = 4; const f = forward(); for (const m of mobs) { const d = [m.p[0] - cam[0], m.p[1] + .6 - cam[1], m.p[2] - cam[2]], t = dot(d, f); if (t < 0 || t > bd) continue; if (Math.hypot(...d.map((v, i) => v - f[i] * t)) < .75) { best = m; bd = t; } }
  if (!best || (target && target.d < bd - .8)) return false; if (best.k === 'shade') { best.hp -= 1 + S.tool; best.v = [f[0] * 7, 2, f[2] * 7]; puff(best.p, [.3, .15, .6], .4); sound('hit'); if (best.hp <= 0) { best.dead = true; if (Math.random() < .6) { gain(20); toast('The shade left a glow pod behind'); } } } else { best.v[1] = 5; sound('chirp'); } return true; }
function puff(p, c, g) { for (let i = 0; i < 16; i++) sparks.push({ p: [p[0], p[1] + .3 + Math.random(), p[2]], v: [(Math.random() - .5) * 3, Math.random() * 3, (Math.random() - .5) * 3], s: .05 + Math.random() * .08, l: .8, c, g, L: [.3, .2, .2, .2] }); }
function useItem() {
  const id = S.bar[sel]; P.swing = 1;
  if (id === 23 && has(23)) { const f = forward(), m = mobs.find(m => m.k === 'tumble' && !m.tame && Math.hypot(m.p[0] - cam[0] - f[0] * 2, m.p[2] - cam[2] - f[2] * 2) < 2.2); if (m) { m.tame = true; m.v[1] = 6; spend(23); sound('make'); puff(m.p, [1, .7, .3], .8); return toast('It likes you. It will follow and light your way.'); }
    if (S.mode === 'wander' && S.glow < 99 && !keys.ShiftLeft) { S.glow = Math.min(100, S.glow + 30); spend(23); sound('make'); return toast('Warmth returns'); } }
  if (!target || !id || !has(id)) return; let [x, y, z] = target.p; if (BLOCKS[target.b].k !== 2) { x += target.n[0]; y += target.n[1]; z += target.n[2]; } if (y < 1 || y >= CH - 1) return;
  const cur = block(x, y, z), k = BLOCKS[id].k; if (cur && cur !== 12 && BLOCKS[cur].k !== 2) return; if (k === 2 && (cur === 12 || !solid(x, y - 1, z))) return toast('That needs solid ground under it', 1.4);
  if (k !== 2 && P.pos[0] + .3 > x && P.pos[0] - .3 < x + 1 && P.pos[2] + .3 > z && P.pos[2] - .3 < z + 1 && P.pos[1] + 1.75 > y && P.pos[1] < y + 1) return;
  setBlocks([[x, y, z, id]]); spend(id); sound('place');
}
function hurt(n) { if (S.mode !== 'wander') return; S.glow -= n; P.hurt = 1; P.safe = 0; sound('hurt'); if (S.glow <= 0) { S.glow = 100; P.pos = [...spawn]; P.vel = [0, 0, 0]; mobs = mobs.filter(m => m.k !== 'shade'); toast('Your light went out. You wake where you began, bag intact.', 5); } }

// ---------- creatures ----------
let mobs = [], sparks = [], spawnT = 0;
const groundY = (x, y, z) => { x = Math.floor(x); z = Math.floor(z); y = Math.floor(y); for (let i = 3; i > -9; i--) if (solid(x, y + i, z) && !solid(x, y + i + 1, z)) return y + i + 1; return null; };
function stepMobs(night) {
  spawnT -= dt;
  if (spawnT < 0 && playing) { spawnT = 1.6; const sh = mobs.filter(m => m.k === 'shade').length, tu = mobs.length - sh, want = night > .6 && S.mode === 'wander' && sh < 5 ? 'shade' : tu < 7 ? 'tumble' : null;
    if (want) { const a = Math.random() * 6.28, r = 16 + Math.random() * 18, x = P.pos[0] + Math.cos(a) * r, z = P.pos[2] + Math.sin(a) * r, y = chunkAt(Math.floor(x), Math.floor(z)) ? groundY(x, P.pos[1] + 3, z) : null; if (y && block(Math.floor(x), y, Math.floor(z)) !== 12) { const l = lightAt(x, y, z); if (want === 'tumble' ? l[0] > .8 : Math.max(l[1], l[2], l[3]) < .3) mobs.push({ k: want, p: [x, y, z], v: [0, 0, 0], yaw: a, t: Math.random() * 9, hp: 3, wait: 1, hue: Math.random(), dis: 0 }); } } }
  for (const m of mobs) {
    m.t += dt; const dx = P.pos[0] - m.p[0], dz = P.pos[2] - m.p[2], d = Math.hypot(dx, dz), g = groundY(...m.p); if (g === null) { m.dead = true; continue; }
    if (m.k === 'shade') {
      const l = lightAt(m.p[0], m.p[1] + .5, m.p[2]), lamp = Math.max(l[1], l[2], l[3]), burn = lamp > .45 || night < .3 || pl.some(p => p.w && Math.hypot(p.x - m.p[0], p.z - m.p[2]) < p.w * .42);
      m.dis = clamp(m.dis + (burn ? dt * .7 : -dt * .5), 0, 1); if (m.dis >= 1) { m.dead = true; puff(m.p, [.5, .3, .9], .6); }
      const s = burn ? -2.5 : 2.3; for (const [i, w] of [[0, dx], [2, dz]]) m.v[i] += (w / (d || 1) * s - m.v[i]) * dt * 2.5; m.yaw = Math.atan2(dx, dz); m.p[1] += (g + .25 + Math.sin(m.t * 2) * .12 - m.p[1]) * Math.min(1, dt * 5);
      if (d < 1.1 && Math.abs(P.pos[1] - m.p[1]) < 1.8 && (m.cd || 0) < m.t && playing) { m.cd = m.t + 1.2; hurt(14); P.vel[0] += dx * 7; P.vel[2] += dz * 7; }
      const nx = m.p[0] + m.v[0] * dt, nz = m.p[2] + m.v[2] * dt, ng = groundY(nx, m.p[1], nz); if (ng !== null && ng - m.p[1] < 1.6) { m.p[0] = nx; m.p[2] = nz; }
    } else {
      m.v[1] -= 22 * dt; m.p[1] += m.v[1] * dt; const ground = m.p[1] <= g; if (ground) { m.p[1] = g; if (m.v[1] < -2) m.sq = 1; m.v[1] = 0; m.v[0] *= .8; m.v[2] *= .8; m.wait -= dt; }
      if (ground && m.wait < 0 && !(m.tame && d < 2.6)) { m.wait = m.tame ? .12 : .5 + Math.random() * 2.2; m.yaw = m.tame ? Math.atan2(dx, dz) : m.yaw + (Math.random() - .5) * 2.4; const s = m.tame ? clamp(d * .8, 2, 6.5) : 2.2; m.v = [Math.sin(m.yaw) * s, m.tame && d > 8 ? 8.5 : 6.6, Math.cos(m.yaw) * s]; }
      const nx = m.p[0] + m.v[0] * dt, nz = m.p[2] + m.v[2] * dt; if (!solid(Math.floor(nx), Math.floor(m.p[1] + .1), Math.floor(nz))) { m.p[0] = nx; m.p[2] = nz; } if (block(Math.floor(m.p[0]), Math.floor(m.p[1]), Math.floor(m.p[2])) === 12) m.v[1] = 4;
      if (m.tame && d > 34) m.p = [P.pos[0] - Math.sin(P.yaw), P.pos[1] + 1, P.pos[2] + 1];
    }
    if (d > 70 && !m.tame) m.dead = true;
  }
  mobs = mobs.filter(m => !m.dead);
  for (const s of sparks) { s.l -= dt; s.v[1] -= 13 * dt; for (let i = 0; i < 3; i++) s.p[i] += s.v[i] * dt; if (solid(...s.p.map(Math.floor))) { s.p[1] -= s.v[1] * dt; s.v = [0, 0, 0]; } } sparks = sparks.filter(s => s.l > 0).slice(-160);
}
function drawBodies(night) {
  nInst = 0;
  for (const m of mobs) { const L = lightAt(m.p[0], m.p[1] + .5, m.p[2]), b = (l, s, c, g = 0, r = 0) => box(m.p, m.yaw, l, s, c, g, L, r);
    if (m.k === 'shade') { const w = 1 - m.dis * .7, s = Math.sin(m.t * 3) * .06; b([0, .45, 0], [.95 * w, .9, .8 * w], [0, 0, 0], -1); b([s, 1.1, 0], [.72 * w, 1, .62 * w], [0, 0, 0], -1); b([-s, 1.7, .03], [.6 * w, .62, .56 * w], [0, 0, 0], -1); b([-s, 1.68, .27], [.4, .46, .12], [.75, .68, .85], .12); for (const e of [-.09, .09]) b([-s + e, 1.73, .33], [.09, .17, .05], [.02, 0, .04]); }
    else { m.sq = Math.max(0, (m.sq || 0) - dt * 5); const q = 1 - .22 * m.sq + clamp(m.v[1] * .02, -.05, .12), c = mix3([.86, .52, .42], [.5, .72, .74], m.hue), n = .25 + night * .75 + (m.tame ? .4 : 0);
      b([0, .36 * q, 0], [.78 / q, .66 * q, .74 / q], c); b([0, .27 * q, .1], [.6 / q, .42 * q, .62 / q], [.95, .86, .74]); for (const e of [-1, 1]) { b([e * .2, .05, .08], [.2, .13, .32], c.map(x => x * .6)); b([e * .17, .46 * q, .355], [.09, .13, .05], [.03, .01, .04]); b([e * .155, .49 * q, .378], [.03, .04, .02], [1, 1, 1], .3); b([e * .27, .37 * q, .33], [.1, .06, .05], [.95, .4, .38]); }
      const sw = Math.sin(m.t * 3) * .05; b([sw * .4, .82 * q, -.03], [.06, .34, .06], c.map(x => x * .6)); b([sw, 1.02 * q, .08], [.05, .06, .26], c.map(x => x * .6)); b([sw, .97 * q, .24], [.17, .19, .17], [1, .72, .32], n); }
  }
  for (const s of sparks) box(s.p, s.l * 5, [0, 0, 0], [s.s, s.s, s.s], s.c, s.g, s.L);
}
function drawHeld() { const id = S.bar[sel], f = forward(), L = lightAt(...cam), k = Math.sin(P.swing * 3.14), bx = Math.sin(P.bob) * .012, by = Math.abs(Math.cos(P.bob)) * .012, asp = canvas.width / canvas.height, X = Math.min(.46, .3 * asp);
  const r = [Math.cos(P.yaw), 0, -Math.sin(P.yaw)], u = cross(r, f), at = (a, b, c) => cam.map((v, i) => v + r[i] * (a + bx) + u[i] * (b - by) + f[i] * c), z = (asp < 1 ? 1.15 : .85) + k * .16, y = asp < 1 ? -.52 : -.44 - k * .06; const skin = [.62, .36, .4];
  box(at(X, y - .09, z - .08), P.yaw, [0, 0, 0], [.1, .1, .34], skin, 0, L, P.pitch + .35 - k * .8); if (id && has(id)) { const b = BLOCKS[id], s = b.k === 2 ? .07 : .15; box(at(X - .02, y + .05, z + .02), P.yaw + .5, [0, 0, 0], [s, b.k === 2 ? .18 : s, s], art.avg[b.tex[1]], b.e ? .7 : 0, L, P.pitch - k * .5); } }

// ---------- sky and time ----------
const DAY = 720; let lift = -1; let env = {}, pl = [];
function sky() {
  const t = S.time % 1, a = t < .62 ? t / .62 * Math.PI : Math.PI + (t - .62) / .38 * Math.PI, sun = norm([Math.cos(a), Math.sin(a), .38]), y = sun[1], day = smooth(-.1, .28, y), dusk = Math.exp(-((y - .02) ** 2) / .022), night = 1 - smooth(-.16, .06, y);
  const zen = mix3(mix3([.006, .010, .034], [.075, .22, .62], day), [.13, .13, .36], dusk * .6), hor = mix3(mix3([.018, .028, .075], [.50, .70, .92], day), [.98, .40, .24], dusk * .72);
  const up = y > -.02, l = up ? sun : norm([-sun[0], -sun[1], sun[2]]), pw = up ? smooth(-.02, .16, y) * 4 : smooth(.02, .2, l[1]) * .2, lc = (up ? mix3([1, .40, .15], [1, .93, .80], smooth(.02, .42, y)) : [.48, .62, 1]).map(v => v * pw);
  env = { sun, l, lc, zen, hor, glow: mix3([1.5, .55, .22], [1, .9, .7], smooth(.05, .5, y)).map(v => v * smooth(-.2, .05, y)), night, day };
}

// ---------- shadows ----------
const casc = [0, 1, 2].map(i => ({ at: -99, m: null, R: 1, c: [0, 0], ax: null })), every = [1, 2, 5]; let frame = 0;
const DR = 170;
function fitCascade(c, i) {
  c.R = [13, 42, clamp(radius * 16 + 6, 70, 190)][i]; const z = env.l, x = norm(cross([0, 0, 1], z)), y = cross(z, x), f = forward(), k = [.55, .5, .15][i] * c.R, p = cam.map((v, j) => v + f[j] * k), tx = 2 * c.R / shSize;
  const cx = Math.floor(dot(x, p) / tx) * tx, cy = Math.floor(dot(y, p) / tx) * tx, cz = dot(z, p), a = 1 / c.R, d = -1 / DR; c.c = [cx, cy, cz]; c.ax = [x, y, z]; c.at = frame;
  c.m = [x[0] * a, y[0] * a, z[0] * d, 0, x[1] * a, y[1] * a, z[1] * d, 0, x[2] * a, y[2] * a, z[2] * d, 0, -cx * a, -cy * a, -cz * d, 1];
}
const relM = m => { const o = Array.from(m); for (let r = 0; r < 3; r++) o[12 + r] += m[r] * cam[0] + m[4 + r] * cam[1] + m[8 + r] * cam[2]; return o; };
function drawShadows() {
  if (PLAIN) { gl.enable(gl.DEPTH_TEST); gl.depthMask(true); return; }
  gl.viewport(0, 0, shSize, shSize); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.2, 2);
  if (env.lc[0] + env.lc[2] < .002) { gl.disable(gl.POLYGON_OFFSET_FILL); return; }
  casc.forEach((c, i) => {
    if (frame - c.at < every[i] || (i === 2 && frame % 5 !== 1 && c.at > 0)) return; fitCascade(c, i); const vp = F32(relM(c.m)); gl.bindFramebuffer(gl.FRAMEBUFFER, shFbo[i]); gl.clear(gl.DEPTH_BUFFER_BIT);
    use(PR.depth, { uVP: vp, uCam: cam, uTime: now }); const D = PR.depth.u;
    for (const k of chunks.values()) { if (!k.n) continue; const h = (k.hi - k.lo) / 2, m = [k.x * 16 + 8, k.lo + h, k.z * 16 + 8]; let ok = true; for (let a = 0; a < 2 && ok; a++) { const v = c.ax[a]; if (Math.abs(dot(v, m) - c.c[a]) > c.R + 8 * (Math.abs(v[0]) + Math.abs(v[2])) + h * Math.abs(v[1])) ok = false; } if (!ok) continue;
      D.uOff([k.x * 16 - cam[0], -cam[1], k.z * 16 - cam[2]]); gl.bindVertexArray(k.vao); const [d, l, cu] = k.n;
      if (i === 2) { D.uCut(0); gl.drawElements(gl.TRIANGLES, l + cu, gl.UNSIGNED_INT, d * 4); } else { D.uCut(0); if (l) gl.drawElements(gl.TRIANGLES, l, gl.UNSIGNED_INT, d * 4); if (cu) { D.uCut(1); gl.drawElements(gl.TRIANGLES, cu, gl.UNSIGNED_INT, (d + l) * 4); } } }
    if (i < 2 && nInst) { use(PR.bodyDepth, { uVP: vp, uOff: [0, 0, 0] }); gl.bindVertexArray(body.vao); gl.drawElementsInstanced(gl.TRIANGLES, body.n, gl.UNSIGNED_SHORT, 0, nInst); }
  });
  gl.disable(gl.POLYGON_OFFSET_FILL);
}

// ---------- frame ----------
function render() {
  targets(); const W = T.w, H = T.h, f = forward(), r = [Math.cos(P.yaw), 0, -Math.sin(P.yaw)], u = cross(r, f), fov = (keys.ShiftLeft && !P.fly && playing ? 78 : 73) * Math.PI / 180, ty = Math.tan(fov / 2) * (W < H ? 1.15 : 1) * (W / H > 1.9 ? .88 : 1), tx = ty * W / H;
  const V = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, 0, 0, 0, 1], A = (FARP + NEAR) / (NEAR - FARP), B = 2 * FARP * NEAR / (NEAR - FARP), Pm = [1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, 0, 0, A, -1, 0, 0, B, 0], VP = F32(mul(Pm, V));
  const Vi = [r[0], r[1], r[2], 0, u[0], u[1], u[2], 0, -f[0], -f[1], -f[2], 0, 0, 0, 0, 1], Pi = [tx, 0, 0, 0, 0, ty, 0, 0, 0, 0, 0, 1 / B, 0, 0, -1, A / B], IVP = F32(mul(Vi, Pi));
  const lc = lightAt(...cam), under = block(...cam.map(Math.floor)) === 12 && cam[1] % 1 < (block(Math.floor(cam[0]), Math.floor(cam[1]) + 1, Math.floor(cam[2])) === 12 ? 2 : .88) ? 1 : 0; const ea = 1 - Math.exp(-dt * 2.2); eye += (Math.max(lc[0], under ? .7 : 0) - eye) * ea;
  expo += (mix(2.3, 1, eye * mix(.12, 1, env.day)) * mix(1, .75, Math.max(lc[1], lc[2]) * (1 - eye * env.day)) - expo) * ea;
  // moving lamps: held light, nearest glowing creatures
  pl = []; const held = BLOCKS[S.bar[sel]]; if (playing && held && held.e && has(S.bar[sel])) pl.push({ x: cam[0] + r[0] * .3, y: cam[1] - .1, z: cam[2] + r[2] * .3, w: 11, c: held.e.map(v => (v / 15) ** 2 * 2.1) });
  for (const m of mobs.filter(m => m.k === 'tumble').sort((a, b) => Math.hypot(a.p[0] - cam[0], a.p[2] - cam[2]) - Math.hypot(b.p[0] - cam[0], b.p[2] - cam[2])).slice(0, 5)) pl.push({ x: m.p[0] + Math.sin(m.yaw) * .4, y: m.p[1] + 1.1, z: m.p[2] + Math.cos(m.yaw) * .4, w: m.tame ? 10 : 5.5, c: [1, .62, .26].map(v => v * (m.tame ? 2 : .9)) });
  const PL = new Float32Array(24), PC = new Float32Array(18); pl.forEach((p, i) => { PL.set([p.x - cam[0], p.y - cam[1], p.z - cam[2], p.w], i * 4); PC.set(p.c, i * 3); });
  drawBodies(env.night); const mobN = nInst; gl.bindBuffer(gl.ARRAY_BUFFER, body.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst, 0, nInst * 20); drawShadows();
  const SM = new Float32Array(48); casc.forEach((c, i) => c.m && SM.set(relM(c.m), i * 16));
  const E = { uSun: env.sun, uLight: env.l, uLightC: env.lc, uZen: env.zen, uHor: env.hor, uGlow: env.glow, uCam: cam, uTime: now, uNight: env.night, uFar: under ? 60 : radius * 16 - 4, uEye: eye, uSM: SM, uSR: casc.map(c => c.R), uTexel: 1 / shSize, uDepth: 2 * DR, uPL: PL, uPC: PC, uPN: pl.length, uVP: VP, uIVP: IVP, uUnder: under, uRes: [W, H] };
  gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); gl.enable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL);
  // only chunks the camera can see, nearest first
  const pn = [[f, 0], [norm(f.map((v, i) => v * tx + r[i])), 0], [norm(f.map((v, i) => v * tx - r[i])), 0], [norm(f.map((v, i) => v * ty + u[i])), 0], [norm(f.map((v, i) => v * ty - u[i])), 0]], vis = [];
  for (const c of chunks.values()) { if (!c.n) continue; const h = (c.hi - c.lo) / 2, m = [c.x * 16 + 8 - cam[0], c.lo + h - cam[1], c.z * 16 + 8 - cam[2]]; if (Math.hypot(m[0], m[2]) > radius * 16 + 16) continue; if (pn.every(([n]) => dot(n, m) > -(8.2 * (Math.abs(n[0]) + Math.abs(n[2])) + (h + .2) * Math.abs(n[1])))) { c.d = m[0] * m[0] + m[2] * m[2]; vis.push(c); } }
  vis.sort((a, b) => a.d - b.d); stats.vis = vis.length;
  const off = c => [c.x * 16 - cam[0], -cam[1], c.z * 16 - cam[2]];
  use(PR.terrain, { ...E, uCut: 0 }); for (const c of vis) { const n = c.n[0] + c.n[1]; if (!n) continue; PR.terrain.u.uOff(off(c)); gl.bindVertexArray(c.vao); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0); }
  PR.terrain.u.uCut(1); for (const c of vis) { if (!c.n[2]) continue; PR.terrain.u.uOff(off(c)); gl.bindVertexArray(c.vao); gl.drawElements(gl.TRIANGLES, c.n[2], gl.UNSIGNED_INT, (c.n[0] + c.n[1]) * 4); }
  gl.disable(gl.CULL_FACE);
  if (playing) { drawHeld(); gl.bindBuffer(gl.ARRAY_BUFFER, body.ib); gl.bufferSubData(gl.ARRAY_BUFFER, mobN * 80, inst, mobN * 20, (nInst - mobN) * 20); }
  if (nInst) { use(PR.body, { ...E, uOff: [0, 0, 0] }); gl.bindVertexArray(body.vao); gl.drawElementsInstanced(gl.TRIANGLES, body.n, gl.UNSIGNED_SHORT, 0, nInst); }
  gl.bindVertexArray(emptyVao);
  if (target && playing) { use(PR.line, { uVP: VP, uOff: target.p.map((v, i) => v - cam[i]), uCol: [.09, .03, .1] }); gl.drawArrays(gl.LINES, 0, 24); }
  gl.depthMask(false); use(PR.sky, E); gl.disable(gl.DEPTH_TEST); gl.enable(gl.DEPTH_TEST); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
  const blit = m => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.res); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, m, gl.NEAREST); };
  blit(gl.COLOR_BUFFER_BIT); blit(gl.DEPTH_BUFFER_BIT);
  if (vis.some(c => c.n[3])) { gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); use(PR.water, E); for (let i = vis.length - 1; i >= 0; i--) { const c = vis[i]; if (!c.n[3]) continue; PR.water.u.uOff(off(c)); gl.bindVertexArray(c.vao); gl.drawElements(gl.TRIANGLES, c.n[3], gl.UNSIGNED_INT, (c.n[0] + c.n[1] + c.n[2]) * 4); } blit(gl.COLOR_BUFFER_BIT); }
  // light beams, bloom, final grade
  gl.bindVertexArray(emptyVao); gl.disable(gl.DEPTH_TEST); const tri = (fb, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); }, src = t => { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, t); }, beams = tier > 0 && hdr && !PLAIN;
  if (beams) { src(null); use(PR.beams, E); tri(T.bf0, T.bw, T.bh); src(T.b0); use(PR.beamBlur, {}); tri(T.bf1, T.bw, T.bh); }
  let s = { t: T.scene, w: W, h: H }; if (!PLAIN) T.mips.forEach((m, i) => { src(s.t); use(PR.down, { uPx: [.5 / s.w * 2, .5 / s.h * 2], uFirst: i ? 0 : 1 }); tri(m.f, m.w, m.h); s = m; });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = PLAIN ? 0 : T.mips.length - 1; i > 0; i--) { const m = T.mips[i], d = T.mips[i - 1]; src(m.t); use(PR.up, { uPx: [1 / m.w, 1 / m.h] }); tri(d.f, d.w, d.h); } gl.disable(gl.BLEND);
  src(T.scene); use(PR.final, { ...E, uExp: expo, uHurt: P.hurt, uBeamOn: beams ? 1 : 0, uWat: [.012, .11, .13].map((v, i) => v * mix(.05, 1, env.day) + env.lc[i] * .004) }); tri(null, canvas.width, canvas.height);
}

// ---------- sound (all made in code) ----------
let ac, master; function sound(k, h = 1) {
  if (!opt.v || !playing) return; try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); } catch { return; } master.gain.value = opt.v / 14; const t = ac.currentTime;
  const noise = (d, f, v, q = 1) => { const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; l.type = 'bandpass'; l.frequency.value = f * (.85 + Math.random() * .3); l.Q.value = q; g.gain.value = v; s.connect(l).connect(g).connect(master); s.start(); };
  const tone = (f, f2, d, v, w = 'sine', at = 0) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = w; o.frequency.setValueAtTime(f, t + at); o.frequency.exponentialRampToValueAtTime(f2, t + at + d); g.gain.setValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.001, t + at + d); o.connect(g).connect(master); o.start(t + at); o.stop(t + at + d); };
  ({ dig: () => { noise(.16, h > 1 ? 1500 : 600, 1.4); tone(h > 1 ? 240 : 140, 70, .1, .4); }, tick: () => noise(.06, h > 1 ? 1900 : 700, .6), place: () => { noise(.07, 900, .8); tone(210, 130, .09, .5); }, step: () => noise(.07, 420, .35), splash: () => noise(.4, 800, 1.2, .5), hit: () => { tone(320, 90, .2, .4, 'triangle'); }, hurt: () => { tone(190, 60, .35, .6, 'triangle'); noise(.2, 300, .8); }, chirp: () => { tone(620, 980, .09, .3); tone(880, 700, .12, .3, 'sine', .1); }, make: () => [523, 659, 784].forEach((f, i) => tone(f, f, .22, .25, 'sine', i * .07)) })[k]();
}

// ---------- loop, with automatic smoothness control ----------
const stats = { vis: 0, ms: 16, cpu: 0 }; let last = 0, acc = 0, cnt = 0, good = 0, cool = 2, hudT = 0, ceilS = 1;
function adapt(ms) {
  acc += ms; cnt++; if (acc < 700) return; const m = acc / cnt; stats.ms = m; acc = cnt = 0; if (opt.q !== 'auto' || (cool -= .7) > 0) return;
  if (m > 19.5) { good = 0; cool = 1.4; if (scale > .86) { scale = Math.max(.85, scale - (m > 30 ? .2 : .1)); ceilS = scale + .05; } else if (tier > 0) { setTier(tier - 1); scale = .85; ceilS = 1; cool = 3; } else if (radius > 4 && m > 24) { radius--; viewAt = null; } }
  else if (m < 17.4 && scale < 1 && ++good > 8) { good = 0; if (scale + .1 <= ceilS + .001 || Math.random() < .15) scale = Math.min(1, scale + .1); }
}
function tick(t) {
  requestAnimationFrame(tick); const raw = t - last; last = t; if (raw > 400 || raw <= 0) return; if (document.hidden) return; const c0 = performance.now(); if (idle) adapt(raw); dt = Math.min(raw / 1000, .05); now += dt; frame++;
  for (let n = 0; incoming.length && (!n || (n < 8 && performance.now() - c0 < 3)); n++) { const m = incoming.shift(); applyMeshes(m.ms, m.seq); }
  if (spawn) {
    const bx = Math.floor(P.pos[0]) >> 4, bz = Math.floor(P.pos[2]) >> 4;
    if (!viewAt || viewAt[0] !== bx || viewAt[1] !== bz) { viewAt = [bx, bz]; idle = false; worker.postMessage({ t: 'view', x: bx, z: bz, r: radius }); for (const [k, c] of chunks) if (Math.max(Math.abs(c.x - bx), Math.abs(c.z - bz)) > radius + 2) { freeChunk(c); chunks.delete(k); } }
    if (playing) { S.time += dt / DAY; for (const [k, a, d] of [['ArrowLeft', 'yaw', 1], ['ArrowRight', 'yaw', -1], ['ArrowUp', 'pitch', 1], ['ArrowDown', 'pitch', -1]]) if (keys[k]) P[a] += d * dt * 2; P.pitch = clamp(P.pitch, -1.55, 1.55); stepPlayer(); cam = [P.pos[0], P.pos[1] + 1.6 + (P.fly ? 0 : Math.abs(Math.sin(P.bob)) * .035), P.pos[2]]; }
    else if (!started) { P.yaw = .75 + Math.sin(now * .05) * .5; P.pitch = -.16; const d = 15; cam = [P.pos[0] + Math.sin(P.yaw) * d, P.pos[1] + 9.5, P.pos[2] + Math.cos(P.yaw) * d]; const f = forward(), clear = () => { for (let k = 0; k < 9; k++) for (const w of [-1.5, 0, 1.5]) if (solid(...cam.map((v, i) => Math.floor(v + f[i] * k + (i === 1 ? w : 0))))) return false; return true; }; let up = 0; while (up < 34 && !clear()) { cam[1]++; up++; } lift = lift < 0 ? up : mix(lift, up, .03); cam[1] += lift - up; }
    sky(); stepMobs(env.night); P.hurt = Math.max(0, P.hurt - dt * 1.6); P.swing = Math.max(0, P.swing - dt * 4);
    if (playing) act(); render();
  }
  stats.cpu = mix(stats.cpu, performance.now() - c0, .05);
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on');
  if ((hudT -= dt) < 0) { hudT = .25; const h = (6 + S.time % 1 / .62 * 12), hh = S.time % 1 < .62 ? h : (18 + (S.time % 1 - .62) / .38 * 12) % 24; $('stat').textContent = `${Math.round(1000 / stats.ms)} fps · ${String(Math.floor(hh)).padStart(2, '0')}:${String(Math.floor(hh % 1 * 60)).padStart(2, '0')}`; $('glowArc').setAttribute('stroke-dasharray', `${clamp(S.glow, 0, 100)} 100`); $('glow').classList.toggle('low', S.glow < 30);
    if (playing && S.mode === 'wander') { P.safe += .25; const l = lightAt(...cam); if (P.safe > 6 && Math.max(l[1], l[2], l[3], l[0] * env.day) > .4) S.glow = Math.min(100, S.glow + .6); if (env.night > .6 && !S.warned) { S.warned = true; toast('Night. Shades avoid lamps, so stay near a light.', 5); } } }
}
function act() {
  target = ray(5.2); placeAt -= dt; if (mouse[1] && placeAt < 0) { placeAt = .24; useItem(); }
  if (!mouse[0] || !target) dig = null; else if (target) { const k = target.p.join(); if (!dig || dig.k !== k) dig = { k, t: 0, s: 0 }; const h = BLOCKS[target.b].hard; dig.t += dt; dig.s -= dt; if (dig.s < 0) { dig.s = .22; P.swing = 1; sound('tick', h); }
    const need = S.mode === 'build' ? .2 : h / [1, 2, 4][S.tool]; if (dig.t >= need) { breakBlock(target); dig = null; } else if (h > 1e6) dig.t = 0; $('ring').setAttribute('stroke-dasharray', `${Math.min(100, dig ? dig.t / need * 100 : 0)} 100`); }
  if (!dig) $('ring').setAttribute('stroke-dasharray', '0 100');
}

// ---------- menus and input ----------
let bagOpen = false, wantLock = false;
function save() { S.pos = [...P.pos]; S.yaw = P.yaw; S.pitch = P.pitch; if (!store.set('lumengrove-classic-shaders.save', S)) toast('This browser is out of space, so new changes are not being saved', 6); dirtySave = false; }
setInterval(() => { if (started && (dirtySave || playing)) save(); }, 5000); addEventListener('pagehide', () => started && save());
function lock() { if (coarse) return; wantLock = true; try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { wantLock = false; }); } catch { wantLock = false; } }
function play(mode) {
  if (!spawn) return; if (!started) { P.yaw = S.yaw; P.pitch = S.pitch; } started = true; S.mode = mode; if (mode === 'build' && S.bar.every(b => !b)) S.bar = [11, 18, 19, 13, 14, 7, 8, 16, 27]; if (mode === 'wander') { P.fly = false; for (const [i, b] of S.bar.entries()) if (b && !S.inv[b]) S.bar[i] = 0; if (S.tool === 0 && !Object.keys(S.inv).length && !S.kit) { S.kit = 1; gain(27, 4); gain(23, 3); } }
  playing = true; $('menu').hidden = true; $('hud').hidden = false; $('touch').hidden = !coarse; $('tDown').hidden = mode !== 'build'; $('glow').hidden = mode === 'build'; drawBar(); canvas.focus(); lock(); toast(mode === 'build' ? 'Press F to fly, E for every block' : 'Hold to dig. Press E to make things.', 4); if (coarse) toast('Tap to place, hold to dig', 3);
}
function pause() { if (!playing && !bagOpen) return; playing = false; bagOpen = false; for (const k in keys) keys[k] = false; mouse = [0, 0]; joy[0] = joy[1] = 0; $('bag').hidden = true; $('menu').hidden = false; $('hud').hidden = $('touch').hidden = true; $('goWander').textContent = S.mode === 'wander' ? 'Keep going' : 'Wander'; $('goBuild').textContent = S.mode === 'build' ? 'Keep going' : 'Build'; save(); if (document.pointerLockElement) document.exitPointerLock(); }
function bag(o) { if (o === bagOpen || !started) return; bagOpen = o; mouse = [0, 0]; for (const k in keys) keys[k] = false; $('bag').hidden = !o; playing = !o; if (o) { drawBag(); if (document.pointerLockElement) document.exitPointerLock(); } else { canvas.focus(); lock(); } }
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && wantLock) { wantLock = false; if (playing) pause(); } });
$('goWander').onclick = () => play('wander'); $('goBuild').onclick = () => play('build'); $('bagX').onclick = () => bag(false); $('bag').onclick = e => { if (e.target === $('bag')) bag(false); };
addEventListener('keydown', e => {
  if (e.code === 'KeyE' && started && (playing || bagOpen)) { e.preventDefault(); return bag(!bagOpen); } if (e.code === 'Escape') return bagOpen ? bag(false) : pause(); if (!playing || e.ctrlKey || e.metaKey) return; if (/Space|Arrow|Tab|Quote|Slash/.test(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = true;
  if (/^Digit[1-9]$/.test(e.code)) pick(+e.code[5] - 1); if (e.code === 'KeyF' && S.mode === 'build') { P.fly = !P.fly; toast(P.fly ? 'Flying' : 'Walking', 1); } if (e.code === 'Space' && S.mode === 'build') { if (now - lastJump < .28) P.fly = !P.fly; lastJump = now; } if (e.code === 'KeyT' && S.mode === 'build') S.time += 2 / 24;
  if (e.code === 'KeyQ' && target) { const i = S.bar.indexOf(target.b); if (i >= 0) pick(i); else if (S.mode === 'build' && target.b !== 24) { S.bar[sel] = target.b; pick(sel); } } });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse = [0, 0]; });
canvas.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('wheel', e => { if (playing) pick(sel + Math.sign(e.deltaY)); }, { passive: true });
canvas.addEventListener('mousedown', e => { if (!playing || coarse) return; if (!document.pointerLockElement && !wantLock) lock(); if (e.button === 0) { if (!strike()) mouse[0] = 1; } if (e.button === 2) { mouse[1] = 1; placeAt = 0; } if (e.button === 1) e.preventDefault(); });
addEventListener('mouseup', e => { if (e.button === 0) mouse[0] = 0; if (e.button === 2) mouse[1] = 0; });
addEventListener('mousemove', e => { if (!playing || coarse) return; const k = opt.s * .00028; if (Math.abs(e.movementX) > 400) return; P.yaw -= e.movementX * k; P.pitch = clamp(P.pitch - e.movementY * k, -1.55, 1.55); });
{ let look = null, stick = null; const nub = document.querySelector('#stick i');
  const start = e => { if (!playing || e.pointerType === 'mouse') return; e.preventDefault(); canvas.setPointerCapture(e.pointerId); if (e.clientX < innerWidth * .42 && e.clientY > innerHeight * .4 && !stick) stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; else if (!look) { look = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0, t: performance.now() }; look.h = setTimeout(() => { if (look && look.m < 12) { look.dig = 1; if (!strike()) mouse[0] = 1; } }, 260); } };
  const moveP = e => { if (stick && e.pointerId === stick.id) { const dx = (e.clientX - stick.x) / 46, dy = (e.clientY - stick.y) / 46, l = Math.max(1, Math.hypot(dx, dy)); joy[0] = dx / l; joy[1] = dy / l; nub.style.transform = `translate(${joy[0] * 32}px,${joy[1] * 32}px)`; } if (look && e.pointerId === look.id) { const dx = e.clientX - look.x, dy = e.clientY - look.y; look.x = e.clientX; look.y = e.clientY; look.m += Math.abs(dx) + Math.abs(dy); P.yaw -= dx * opt.s * .0007; P.pitch = clamp(P.pitch - dy * opt.s * .0007, -1.55, 1.55); } };
  const end = e => { if (stick && e.pointerId === stick.id) { stick = null; joy[0] = joy[1] = 0; nub.style.transform = ''; } if (look && e.pointerId === look.id) { clearTimeout(look.h); mouse[0] = 0; if (!look.dig && look.m < 12 && playing && e.type === 'pointerup') useItem(); look = null; } };
  canvas.addEventListener('pointerdown', start); canvas.addEventListener('pointermove', moveP); canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  for (const [id, k] of [['tJump', 'tJump'], ['tDown', 'tDown']]) { $(id).onpointerdown = e => { e.preventDefault(); keys[k] = true; if (id === 'tJump' && S.mode === 'build') { if (now - lastJump < .3) P.fly = !P.fly; lastJump = now; } }; $(id).onpointerup = $(id).onpointercancel = $(id).onpointerleave = () => { keys[k] = false; }; } $('tBag').onclick = () => bag(true); $('tMenu').onclick = pause; }
const pickTier = () => { setTier(PLAIN ? 0 : opt.q === 'auto' ? (coarse ? 0 : 2) : +opt.q); scale = 1; ceilS = 1; cool = 2; };
$('oq').value = opt.q; $('or').value = opt.r; $('os').value = opt.s; $('ov').value = opt.v; const keep = () => store.set('lumengrove-classic-shaders.opt', opt);
$('oq').onchange = e => { opt.q = e.target.value; pickTier(); keep(); }; $('or').onchange = e => { opt.r = radius = +e.target.value; viewAt = null; keep(); }; $('os').onchange = e => { opt.s = +e.target.value; keep(); }; $('ov').onchange = e => { opt.v = +e.target.value; keep(); };
let sure = 0; $('fresh').onclick = e => { if (started || store.get('lumengrove-classic-shaders.save')) { if (!sure) { sure = 1; e.target.textContent = 'Erase this world? Press again'; setTimeout(() => { sure = 0; e.target.textContent = 'Start a new world'; }, 4000); return; } } sure = 0; e.target.textContent = 'Start a new world'; S = fresh(); store.set('lumengrove-classic-shaders.save', S); started = false; mobs = []; $('goWander').textContent = 'Wander'; $('goBuild').textContent = 'Build'; startWorker(); };
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (started) save(); location.reload(); });
function boot(d) {
  const old = d && d.save || store.get('lumengrove-classic-shaders.save'); if (old && old.seed) { S = Object.assign(fresh(), old); if (S.mode) $(S.mode === 'build' ? 'goBuild' : 'goWander').textContent = 'Keep going'; }
  if (!hdr) opt.q = '0'; pickTier(); startWorker(); requestAnimationFrame(tick);
}
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => { if (started) { S.pos = [...P.pos]; S.yaw = P.yaw; S.pitch = P.pitch; } return { save: started ? S : null }; });
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
window.lumengrove = { P, chunks, stats, get S() { return S; }, get mobs() { return mobs; }, set mobs(v) { mobs = v; }, get idle() { return idle && !incoming.length; }, get scale() { return [tier, scale, radius]; }, setBlocks, block, lightAt, play, keys, setTime(t) { S.time = t; }, gl };
}

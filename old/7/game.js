'use strict';
const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const canvas = $('view'), gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) { $('tag').textContent = 'This browser has 3D graphics (WebGL 2) turned off, so the game cannot start here. Try a current Chrome, Edge, Firefox or Safari.'; document.querySelector('.go').hidden = true; throw new Error('no webgl2'); }

// ---------- settings and save ----------
const store = { get(k) { k = k.replace('lumengrove', 'lumengrove-old7'); try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { k = k.replace('lumengrove', 'lumengrove-old7'); try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
const coarse = matchMedia('(pointer:coarse)').matches;
// Graphics presets. `cfg` is what is running now; `opt` is what the player chose.
const PRESETS = {
  Simple: { plain: 1, sh: 0, soft: 0, ssr: 0, beams: 0, bloom: 0, clouds: 0, sway: 0, aurora: 0, flare: 0, msaa: 0, tex: 16, pixel: 1, r: 6, parts: 1, amb: 0 },
  Fast: { plain: 0, sh: 1, soft: 0, ssr: 0, beams: 0, bloom: 6, clouds: 1, sway: 1, aurora: 0, flare: 0, msaa: 0, tex: 64, pixel: 0, r: 6, parts: 1, amb: 1 },
  Smooth: { plain: 0, sh: 1, soft: 1, ssr: 0, beams: 0, bloom: 8, clouds: 1, sway: 1, aurora: 1, flare: 0, msaa: 0, tex: 128, pixel: 0, r: 7, parts: 2, amb: 1 },
  Balanced: { plain: 0, sh: 2, soft: 1, ssr: 0, beams: 1, bloom: 10, clouds: 1, sway: 1, aurora: 1, flare: 1, msaa: 4, tex: 128, pixel: 0, r: 8, parts: 2, amb: 2 },
  Rich: { plain: 0, sh: 3, soft: 1, ssr: 0, beams: 1, bloom: 10, clouds: 1, sway: 1, aurora: 1, flare: 1, msaa: 4, tex: 128, pixel: 0, r: 9, parts: 2, amb: 2 },
  Beautiful: { plain: 0, sh: 3, soft: 2, ssr: 1, beams: 1, bloom: 10, clouds: 1, sway: 1, aurora: 1, flare: 1, msaa: 4, tex: 128, pixel: 0, r: 9, parts: 2, amb: 2 },
  Cinematic: { plain: 0, sh: 3, soft: 2, ssr: 1, beams: 1, bloom: 12, clouds: 1, sway: 1, aurora: 1, flare: 1, msaa: 4, tex: 256, pixel: 0, r: 11, parts: 3, amb: 3 },
  Ultra: { plain: 0, sh: 4, soft: 2, ssr: 1, beams: 1, bloom: 12, clouds: 1, sway: 1, aurora: 1, flare: 1, msaa: 4, tex: 256, pixel: 0, r: 13, parts: 3, amb: 3 },
  Meltdown: { plain: 0, sh: 4, soft: 2, ssr: 1, beams: 1, bloom: 14, clouds: 1, sway: 1, aurora: 1, flare: 1, msaa: 4, tex: 256, pixel: 0, r: 16, parts: 3, amb: 3, rt: 1 } }; for (const k in PRESETS) { PRESETS[k].rt ||= 0; PRESETS[k].an = { Simple: 1, Fast: 2, Smooth: 2, Balanced: 4, Rich: 8, Beautiful: 8 }[k] || 16; }
const ORDER = Object.keys(PRESETS);
const old1 = store.get('lumengrove.opt') || {}, opt = Object.assign({ preset: coarse ? 'Fast' : 'Beautiful', auto: 1, cap: 'screen', goalFps: 60, scale: 100, fov: 75, bright: 100, vib: 100, vig: 1, s: 8, invY: 0, v: 6, mus: 4, nat: 1, bob: 1, shake: 100, nums: 1, map: 1, fps: 1, names: 0, ui: 100, day: 12, held: 1, outline: 1, runLock: 0, grab: 1, wx: 1, rt: 0, foes: 2, camDist: 4, view: 0 }, PRESETS[coarse ? 'Fast' : 'Beautiful'], old1);
if (!(opt.tv >= 2)) { if (PRESETS[opt.preset]) Object.assign(opt, PRESETS[opt.preset]); else { opt.an = 4; if (!opt.tv && opt.tex === 64) opt.tex = 128; } opt.tv = 2; }     // older saves get the sharper textures
let cfg = { ...opt }, frozen = false;
const fresh = () => ({ worn: [0, 0, 0, 0], seed: Math.random() * 1e9 | 0, edits: {}, inv: {}, bar: Array(9).fill(0), tool: 0, glow: 100, time: .1, pos: null, yaw: .6, pitch: 0, mode: null, gen: 5, type: 'normal', goal: 0, kills: 0, made: {}, dug: {} });
let slotNo = clamp(store.get('lumengrove.slot') || 1, 1, 5); const saveKey = n => n === 0 ? 'lumengrove.tutorial' : 'lumengrove.save' + (n > 1 ? '.' + n : '');
let towns = [], townKey = '', NET = null, TUT = null, myLook = LOOK0;     // the shared game, the tutorial and your look: see net.js, tutor.js and look.js
const guest = () => NET && NET.role === 'guest';
let S = fresh(), started = false, playing = false, dirtySave = false;

// ---------- world data on this side ----------
const chunks = new Map(), key = (x, z) => (x + 32768) * 65536 + z + 32768;
let worker, incoming = [], spawn = null, pending = [], seq = 0, viewAt = null, idle = false;
function startWorker() {
  if (worker) worker.terminate();
  for (const c of chunks.values()) freeChunk(c); chunks.clear(); incoming = []; pending = []; seq = 0; viewAt = null; spawn = null; idle = false;
  worker = new Worker(URL.createObjectURL(new Blob([`(${worldWorker})(${JSON.stringify(BLOCKS.slice(0, 122))},${CH},${SEA})`], { type: 'text/javascript' })));
  worker.onmessage = ({ data: m }) => {
    if (m.t === 'spawn') { spawn = [m.x, m.y, m.z]; if (S.pos) P.pos = [...S.pos]; else P.pos = [...spawn]; }
    else if (m.t === 'towns') towns = m.v; else if (m.t === 'skip') { S.skip = m.v; dirtySave = true; }
    else if (m.t === 'idle') idle = true;
    else if (m.edit) applyMeshes(m.ms, m.seq); else incoming.push(m);
  };
  worker.onerror = e => toast('World builder stopped: ' + e.message, 9);
  const up = S.gen === 4; if (up) S.gen = 5; towns = []; townKey = '';      // older worlds get towns too, but never near anything you built
  worker.postMessage({ t: 'init', seed: S.seed, edits: S.edits, gen: S.gen, type: S.type, skip: S.skip, up, pos: S.pos });
}
function applyMeshes(ms, sq) {
  pending = pending.filter(p => p[4] > sq);
  for (const m of ms) {
    if (viewAt && Math.max(Math.abs(m.x - viewAt[0]), Math.abs(m.z - viewAt[1])) > radius + 2) continue;
    const k = key(m.x, m.z); let c = chunks.get(k);
    if (!c) { c = { x: m.x, z: m.z, vao: gl.createVertexArray(), vbo: gl.createBuffer(), born: now }; gl.bindVertexArray(c.vao); gl.bindBuffer(gl.ARRAY_BUFFER, c.vbo); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i); gl.vertexAttribPointer(0, 4, gl.SHORT, false, 16, 0); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, false, 16, 8); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 16, 12); gl.bindVertexArray(null); chunks.set(k, c); }
    gl.bindBuffer(gl.ARRAY_BUFFER, c.vbo); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW);
    Object.assign(c, { map: null, B: m.B, L: m.L, n: m.n, nf: m.nf, dlo: m.dlo, dhi: m.dhi, lo: m.lo, hi: m.hi, fl: m.fl, bio: m.bio });
    for (const p of pending) if (p[0] >> 4 === m.x && p[2] >> 4 === m.z) c.B[p[1] << 8 | (p[2] & 15) << 4 | p[0] & 15] = p[3];
  }
}
function freeChunk(c) { gl.deleteVertexArray(c.vao); gl.deleteBuffer(c.vbo); }
const chunkAt = (x, z) => chunks.get(key(x >> 4, z >> 4));
function block(x, y, z) { if (y < 0) return 24; if (y >= CH) return 0; const c = chunkAt(x, z); return c ? c.B[y << 8 | (z & 15) << 4 | x & 15] : 24; }
function lightAt(x, y, z) { x = Math.floor(x); y = Math.floor(y); z = Math.floor(z); if (y >= CH) return [1, 0, 0, 0]; const c = chunkAt(x, z); if (!c || y < 0) return [0, 0, 0, 0]; const l = c.L[y << 8 | (z & 15) << 4 | x & 15]; return [(l >> 12) / 15, (l >> 8 & 15) / 15, (l >> 4 & 15) / 15, (l & 15) / 15]; }
const solid = (x, y, z) => { const k = BLOCKS[block(x, y, z)].k; return k === 0 || k === 1 || k === 4; };
function setBlocks(list, remote) {
  if (NET && !remote) NET.edit(list);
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
const art = paintTiles(), icons = BLOCKS.map((b, i) => b.t || b.k === 8 ? blockIcon(art, i) : null);
const texOf = [];
function tileTex(unit, data, fmt, art) {
  if (texOf[unit]) gl.deleteTexture(texOf[unit]); const t = texOf[unit] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, fmt, art.N, art.N, art.n, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, cfg.pixel ? gl.NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  slant();
}
// sharpness of ground seen at a slant is one of the dearest things per pixel, so it follows the preset; bumps need less of it
function slant() { if (aniso) for (const u of [0, 1]) if (texOf[u]) { gl.activeTexture(gl.TEXTURE0 + u); gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.max(1, u && cfg.an < 16 ? cfg.an / 2 : cfg.an)); } }
let texKey = ''; function setTextures() { const k = cfg.tex + '/' + cfg.pixel; if (k === texKey) return; texKey = k; const put = a => { tileTex(0, a.alb, gl.SRGB8_ALPHA8, a); tileTex(1, a.nrm, gl.RGBA8, a); }; if (cfg.tex === 64) return put(art); if (!texOf[0]) put(art);
  // other sizes are painted on a second thread so the game never freezes
  const w = new Worker(URL.createObjectURL(new Blob([`const TILES=${JSON.stringify(TILES)};${paintTiles};const a=paintTiles(${cfg.tex},false);postMessage({N:a.N,n:a.n,alb:a.alb,nrm:a.nrm},[a.alb.buffer,a.nrm.buffer])`], { type: 'text/javascript' }))); w.onmessage = e => { if (texKey === k) put(e.data); w.terminate(); }; w.onerror = () => put(art); }
const UNIT = { uAlb: 0, uNrm: 1, uSh: 2, uShD: 3, uScene: 4, uDep: 5, uT: 6, uBloom: 7, uBeam: 8, uVox: 9, uPal: 10, uHist: 11, uCl: 12 };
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
let PR = {}, tier = '', shFor = -1, shTex, shFbo = [], shSize = 0, T = null, scale = 1, radius = cfg.r;
const cmpS = gl.createSampler(), rawS = gl.createSampler();
for (const s of [cmpS, rawS]) { const f = s === cmpS ? gl.LINEAR : gl.NEAREST; gl.samplerParameteri(s, gl.TEXTURE_MIN_FILTER, f); gl.samplerParameteri(s, gl.TEXTURE_MAG_FILTER, f); gl.samplerParameteri(s, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.samplerParameteri(s, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
gl.samplerParameteri(cmpS, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.samplerParameteri(cmpS, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); gl.bindSampler(2, cmpS); gl.bindSampler(3, rawS);
const shaderKey = c => ({ plain: +c.plain, sh: +c.sh, soft: +c.soft, ssr: +c.ssr, clouds: +c.clouds, sway: +c.sway, aurora: +c.aurora, rt: +c.rt });
function applyGfx() {     // bring the running pipeline in line with cfg, rebuilding only what changed
  setTextures(); slant(); if (radius !== cfg.r) { radius = cfg.r; viewAt = null; } const q = shaderKey(cfg), k = JSON.stringify(q); if (T) { T.free(); T = null; }
  if (k !== tier) { tier = k; for (const n in PR) gl.deleteProgram(PR[n]); PR = {}; const names = ['terrain', 'depth', 'body', 'bodyDepth', 'line', 'crack', 'sky', 'water', 'down', 'up', 'final', ...(q.clouds ? ['cloudMap'] : []), ...(q.rt ? ['settle'] : []), ...(q.sh ? ['beams', 'beamBlur'] : [])]; for (const n of names) PR[n] = program(GLSL[n](q)); for (const n of names) finish(PR[n], n); }
  if (shFor === cfg.sh) return; shFor = cfg.sh; shSize = Math.min([256, 1024, 1536, 2048, 3072][cfg.sh], gl.getParameter(gl.MAX_TEXTURE_SIZE)); if (shTex) { gl.deleteTexture(shTex); shFbo.forEach(f => gl.deleteFramebuffer(f)); }
  shTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, shTex); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT24, shSize, shSize, 3); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D_ARRAY, shTex);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  shFbo = [0, 1, 2].map(i => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, shTex, 0, i); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return f; });
  casc.forEach(c => c.at = -99);
}
function targets() {
  const dpr = Math.min(devicePixelRatio || 1, 2), cw = Math.max(2, Math.round(innerWidth * dpr)), ch = Math.max(2, Math.round(innerHeight * dpr));
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  const k = scale * cfg.scale / 100 * (cfg.sh > 2 ? 1 : Math.min(1, 1.75 / dpr)), w = Math.max(2, Math.round(cw * k)), h = Math.max(2, Math.round(ch * k)); if (T && T.w === w && T.h === h) return; if (T) T.free();
  const del = [], tex = (unit, w, h, i = COL, f = gl.RGBA, t = CT, flt = gl.LINEAR) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, flt], [gl.TEXTURE_MAG_FILTER, flt], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); del.push(() => gl.deleteTexture(x)); return x; };
  const fbo = (c, d) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); if (d) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); del.push(() => gl.deleteFramebuffer(f)); return f; };
  const n = Math.min(cfg.msaa, gl.getInternalformatParameter(gl.RENDERBUFFER, COL, gl.SAMPLES)?.[0] || 0), ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
  for (const [a, f] of [[gl.COLOR_ATTACHMENT0, COL], [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24]]) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, r); del.push(() => gl.deleteRenderbuffer(r)); }
  del.push(() => gl.deleteFramebuffer(ms));
  const dep = tex(5, w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST), scene = tex(4, w, h), res = fbo(scene, dep), mips = [];
  for (let i = 0, a = w >> 1, b = h >> 1; i < 5 && a > 4 && b > 4; i++, a >>= 1, b >>= 1) { const t = tex(6, a, b); mips.push({ t, f: fbo(t), w: a, h: b }); }
  const bw = Math.max(1, w >> 2), bh = Math.max(1, h >> 2), b0 = tex(6, bw, bh), b1 = tex(8, bw, bh); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, mips[0].t);
  const hist = cfg.rt ? [0, 1].map(() => { const t = tex(11, w, h); return { t, f: fbo(t) }; }) : null; T = { hist, flat: !n, w, h, ms, res, scene, mips, bw, bh, b0, bf0: fbo(b0), bf1: fbo(b1), free() { del.forEach(f => f()); } };
}
// 3D copy of the 8x8 chunks around the camera for ray tracing; slots are reused as you move
let voxTex = null, palTex = null; const voxOwn = new Array(64).fill(null);
function feedRays() {
  if (!voxTex) { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); voxTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_3D, voxTex); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.R8UI, 128, 128, CH); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_3D, a, b);
    const d = new Uint8Array(256 * 3 * 4); BLOCKS.forEach((b, i) => { if (!b.t) return; const o = i * 4, a = art.avg[b.tex[0]].map((v, k) => (v + art.avg[b.tex[1]][k]) / 2); for (let k = 0; k < 3; k++) { d[o + k] = Math.sqrt(a[k]) * 255; d[1024 + o + k] = b.e ? b.e[k] / 15 * 255 : 0; d[2048 + o + k] = b.tex[k]; } d[o + 3] = b.k === 0 ? 255 : b.k === 1 ? 128 : 0; });
    palTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, palTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 3, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, a, b); }
  const cx = Math.floor(cam[0]) >> 4, cz = Math.floor(cam[2]) >> 4; let n = 0; gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_3D, voxTex);
  for (let z = cz - 4; z < cz + 4 && n < 12; z++) for (let x = cx - 4; x < cx + 4; x++) { const c = chunks.get(key(x, z)), i = (z & 7) * 8 + (x & 7); if (!c || !c.B || voxOwn[i] === c.B) continue; voxOwn[i] = c.B; n++; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage3D(gl.TEXTURE_3D, 0, (x & 7) * 16, (z & 7) * 16, 0, 16, 16, CH, gl.RED_INTEGER, gl.UNSIGNED_BYTE, c.B); }
}
// smooth rounded-cube mesh shared by creatures, sparks and the held item
const MAXI = 4200, inst = new Float32Array(MAXI * 20); let nInst = 0; const body = { vao: gl.createVertexArray(), ib: gl.createBuffer(), n: 0 };
{ const v = [], ix = [], A = 12, B = 7, pw = (x, e) => Math.sign(x) * Math.abs(x) ** e;
  for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const a = i / A * 6.2832, b = (j / B - .5) * 3.14159, f = e => [pw(Math.cos(b), e) * pw(Math.cos(a), e), pw(Math.sin(b), e), pw(Math.cos(b), e) * pw(Math.sin(a), e)]; v.push(...f(.62).map(x => x * .5), ...norm(f(1.38))); }
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  gl.bindVertexArray(body.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
  gl.bindBuffer(gl.ARRAY_BUFFER, body.ib); gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(i + 2); gl.vertexAttribPointer(i + 2, 4, gl.FLOAT, false, 80, i * 16); gl.vertexAttribDivisor(i + 2, 1); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null); body.n = ix.length; }
const emptyVao = gl.createVertexArray();
// place a rounded box: o = origin, yaw, local offset, size, colour, glow (or -1 for shade smoke), light
function box(o, yaw, l, s, c, g, L = [0, 0, 0, 0], pitch = 0) {
  if (nInst >= MAXI) return; const a = Math.cos(yaw), b = Math.sin(yaw), p = Math.cos(pitch), q = Math.sin(pitch), i = nInst++ * 20;
  inst.set([a * s[0], b * q * s[1], b * p * s[2], o[0] + a * l[0] + b * l[2] - cam[0], 0, p * s[1], -q * s[2], o[1] + l[1] - cam[1], -b * s[0], a * q * s[1], a * p * s[2], o[2] - b * l[0] + a * l[2] - cam[2], c[0], c[1], c[2], g, L[0], L[1], L[2], L[3]], i);
}

let tris = 0, calls = 0; const DE = (n, t, o) => { gl.drawElements(gl.TRIANGLES, n, t, o); tris += n / 3; calls++; };
// ---------- maths ----------
function mul(a, b) { const o = new Float64Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
const F32 = m => new Float32Array(m), NEAR = .06, FARP = 600;

// ---------- player ----------
const P = { pos: [0, 60, 0], vel: [0, 0, 0], ground: false, fly: false, yaw: .6, pitch: 0, hurt: 0, swing: 0, bob: 0, wet: false, safe: 0 }, keys = {}, joy = [0, 0];
let eyeP = [0, 60, 0], camMode = +opt.view || 0, camD = 0, vYaw = 0, vPitch = 0, mining = 0, chop = 0; let sel = 0, now = 0, dt = 0, cam = [0, 60, 0], eye = 1, expo = 1, dig = null, mouse = [0, 0], placeAt = 0, target = null, lastJump = 0;
const dirOf = (y, p) => [-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)], viewF = () => dirOf(vYaw, vPitch);
let aimV = [0, 0, -1]; const forward = () => aimV;
let bodyW = .3; function hits(p) { const w = bodyW; for (let y = Math.floor(p[1]); y <= Math.floor(p[1] + 1.75); y++) for (let z = Math.floor(p[2] - w); z <= Math.floor(p[2] + w); z++) for (let x = Math.floor(p[0] - w); x <= Math.floor(p[0] + w); x++) if (solid(x, y, z)) return true; return false; }
function move(axis, d) {
  const p = P.pos, n = Math.ceil(Math.abs(d) / .25) || 1; d /= n;
  for (let i = 0; i < n; i++) { p[axis] += d; if (!hits(p)) continue;
    if (axis !== 1 && P.ground && !P.fly && (coarse || P.wet || P.ride)) { p[1] += 1.02; if (!hits(p)) continue; p[1] -= 1.02; }
    let a = 0, b = 1; for (let k = 0; k < 7; k++) { const m = (a + b) / 2; p[axis] -= d * (1 - m); hits(p) ? b = m : a = m; p[axis] += d * (1 - m); } p[axis] -= d * (1 - a);
    if (axis === 1) { if (d < 0) { P.ground = true; if (P.vel[1] < -15 && S.mode === 'wander') hurt((-P.vel[1] - 14) * 5); } } P.vel[axis] = 0; return; }
}
function stepPlayer() {
  if (P.ride) return stepRide();
  const c = chunkAt(Math.floor(P.pos[0]), Math.floor(P.pos[2])); if (!c) return;
  if (hits(P.pos)) { P.pos[1] += dt * 12; P.vel[1] = 0; }
  let fx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy[0], fz = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) - joy[1]; const l = Math.hypot(fx, fz); if (l > 1) { fx /= l; fz /= l; }
  const feet = block(Math.floor(P.pos[0]), Math.floor(P.pos[1] + .7), Math.floor(P.pos[2])) === 12; if (feet && !P.wet && P.vel[1] < -4) sound('splash'); P.wet = feet;
  const held1 = keys.ShiftLeft || keys.ShiftRight, run = held1 || (opt.runLock && !P.fly), sp = P.fly ? (keys.KeyR ? 30 : 13) : feet ? 3.6 : run ? 6.8 : 4.5, s = Math.sin(P.yaw), k = Math.cos(P.yaw), go1 = (P.fly ? sp : sp * RULE.run * WXS.r * (BOOST.on('swift') ? 1.6 : 1)) * (OWN.is && OWN.turbo && !pvp() ? 2.6 : 1) * (P.stuck ? .4 : 1), tx = (fx * k - fz * s) * go1, tz = (-fx * s - fz * k) * go1;
  const a = 1 - Math.exp(-dt * (P.fly ? 7 : P.ground ? P.slip ? 1.1 : 14 : feet ? 5 : 5)); P.vel[0] += (tx - P.vel[0]) * a; P.vel[2] += (tz - P.vel[2]) * a;
  const up = keys.Space || keys.tJump;
  if (P.fly) P.vel[1] += (((up ? 1 : 0) - (run || keys.tDown ? 1 : 0)) * 11 - P.vel[1]) * a;
  else if (feet) P.vel[1] += ((up ? 4.2 : -1.6) - P.vel[1]) * (1 - Math.exp(-dt * 5));
  else { P.vel[1] = Math.max(-40, P.vel[1] - 26 * RULE.gravity * WXS.g * (WXS.og ?? 1) * dt); if (up && P.ground) { P.vel[1] = 8.4 * RULE.jump * WXS.j * (BOOST.on('spring') ? 1.42 : 1); sound('step'); } }
  const was = P.ground; P.ground = false; move(1, P.vel[1] * dt); if (was && P.vel[1] <= 0) P.ground = P.ground || false; const g = P.ground; move(0, P.vel[0] * dt); move(2, P.vel[2] * dt); P.ground = g;
  if (g && P.fly && run) P.fly = false;
  const v = Math.hypot(P.vel[0], P.vel[2]); if (g && v > 1) { const b = P.bob; P.bob += v * dt * 1.7; if (Math.floor(b / 3.1416) !== Math.floor(P.bob / 3.1416)) sound('step'); }
  if (P.pos[1] < -10) P.pos = [...spawn];
}
function ray(max) {
  const d = forward(), p = eyeP.map(Math.floor), st = d.map(Math.sign), td = d.map(v => Math.abs(1 / (v || 1e-9))), t = d.map((v, i) => (v > 0 ? p[i] + 1 - eyeP[i] : eyeP[i] - p[i]) * td[i]); let n = [0, 0, 0], dist = 0;
  for (let i = 0; i < 60 && dist <= max; i++) { const b = block(...p); if (b && b !== 12) return { p, n, b, d: dist }; const a = t[0] < t[1] ? t[0] < t[2] ? 0 : 2 : t[1] < t[2] ? 1 : 2; dist = t[a]; t[a] += td[a]; p[a] += st[a]; n = [0, 0, 0]; n[a] = -st[a]; } return null;
}
// ---------- items ----------
const RECIPES = [
  { o: 27, n: 6, i: { 7: 1 } }, { o: 27, n: 2, i: { 11: 1 } },
  { o: 34, n: 1, i: { 26: 2, 11: 1 } }, { o: 35, n: 1, i: { 7: 3, 20: 2, 40: 2 } }, { o: 36, n: 1, i: { 26: 2, 15: 2, 40: 3 } }, { o: 37, n: 1, i: { 7: 2, 16: 3, 40: 5 } }, { o: 38, n: 1, i: { 19: 8, 26: 3, 40: 6 } }, { o: 39, n: 1, i: { 26: 4, 31: 3, 40: 10 } },
  { o: 170, n: 1, i: { 169: 1, 55: 1 } }, { o: 170, n: 2, i: { 169: 2, 7: 1 } }, { o: 173, n: 1, i: { 172: 1, 170: 1, 23: 1 } }, { o: 174, n: 1, i: { 23: 1, 22: 1, 40: 2 } }, { o: 175, n: 1, i: { 23: 1, 55: 1, 40: 3 } }, { o: 176, n: 1, i: { 23: 1, 19: 6, 40: 3 } }, { o: 177, n: 1, i: { 23: 1, 171: 1, 40: 1 } }, { o: 178, n: 1, i: { 23: 1, 56: 1, 40: 2 } },
  { o: 148, n: 1, i: { 144: 1, 145: 1, 146: 1, 147: 1 } }, { o: 186, n: 1, i: { 57: 4, 16: 6, 40: 10 } }, { o: 187, n: 1, i: { 56: 5, 55: 6, 40: 10 } }, { o: 190, n: 1, i: { 188: 1, 189: 1, 149: 2 } }, ...[2, 3, 2, 1].map((n, k) => ({ o: 150 + k, n: 1, i: { 149: n } })), { o: 154, n: 1, i: { 149: 2, 40: 10 } }, ...[0, 1, 2, 3].map(k => ({ o: 155 + k, n: 1, i: { 149: 3, 40: 10 } })),
  ...TIERS.slice(0, 7).flatMap((T, t) => [0, 1, 2].map(k => ({ o: 63 + t * 3 + k, n: 1, tier: t, i: { ...(t < 5 ? { [T.m]: k ? 3 : 2 } : { [T.m]: k ? 4 : 3, [60 + t * 3 + k]: 1 }), ...(t === 0 ? { 7: 1 } : t < 5 ? { 11: 2 } : t === 6 ? { 60: 1 } : { 40: 6 }) } }))),
  ...TIERS.slice(0, 7).flatMap((T, t) => [0, 1, 2, 3].map(k => ({ o: 94 + t * 4 + k, n: 1, tier: t, i: { [T.m]: t < 5 ? [4, 6, 5, 3][k] : [2, 3, 2, 1][k], ...(t > 2 ? { 40: [0, 0, 0, 3, 5, 8, 14][t] } : {}) } }))),
  { o: 84, n: 1, i: { 7: 2, 57: 3, 40: 4 } }, { o: 85, n: 1, i: { 15: 4, 57: 3, 40: 6 } }, { o: 86, n: 1, i: { 58: 3, 7: 2, 40: 12 } },
  { o: 138, n: 1, i: { 7: 6, 23: 2, 40: 10 } }, { o: 139, n: 1, i: { 57: 3, 40: 12 } }, { o: 140, n: 1, i: { 55: 8, 56: 3, 40: 16 } },
  { o: 56, n: 1, i: { 48: 2, 55: 1 } }, { o: 59, n: 1, i: { 51: 1, 58: 1, 55: 3 } }, { o: 61, n: 1, i: { 26: 4, 16: 2, 40: 10 } }, { o: 62, n: 1, i: { 23: 2, 22: 1 } }, { o: 62, n: 2, i: { 45: 3, 20: 1 } }, { o: 27, n: 12, i: { 55: 1, 11: 1 } }, { o: 53, n: 4, i: { 56: 1, 19: 2 } }, { o: 54, n: 2, i: { 57: 1, 13: 2 } }, { o: 14, n: 2, i: { 56: 1, 55: 1, 13: 1 } }, { o: 4, n: 2, i: { 19: 2, 55: 1 } }, { o: 6, n: 2, i: { 5: 4 } }, { o: 20, n: 1, i: { 23: 2 } }, { o: 1, n: 2, i: { 3: 2, 22: 1 } },
  { o: 11, n: 4, i: { 7: 1 } }, { o: 26, n: 1, i: { 25: 2 } }, { o: 13, n: 2, i: { 5: 2 } }, { o: 14, n: 2, i: { 26: 1, 13: 1, 20: 1 } }, { o: 29, n: 2, i: { 15: 1, 16: 1, 13: 1 } },
  { o: 18, n: 2, i: { 3: 2 } }, { o: 28, n: 4, i: { 19: 4 } }, { o: 30, n: 2, i: { 19: 2, 25: 1 } }, { o: 33, n: 2, i: { 8: 2, 22: 1 } }];
const GOALS = [['Gather 4 palewood logs', () => S.dug[7] || 0, 4], ['Make palewood planks', () => S.made[11] || 0, 1], ['Dig up 8 riven slate', () => S.dug[19] || 0, 8], ['Make any slate tool', () => Math.max(S.tool, S.made[66] || S.made[67] || S.made[68] ? 1 : 0), 1], ['Defeat 3 creatures of the dark', () => S.kills, 3], ['Feed a glowfruit to a tumble', () => S.friend || 0, 1],
  ['Find 4 sunmetal ore underground', () => S.dug[25] || 0, 4], ['Make a Comet bow', () => S.made[35] || 0, 1], ['Defeat 15 creatures of the dark', () => S.kills, 15], ['Make a Storm staff', () => S.made[37] || 0, 1], ['Defeat 40 creatures of the dark', () => S.kills, 40], ['Make the Sunlance', () => S.made[39] || 0, 1], ['Smelt a rustiron bar', () => S.made[56] || 0, 1], ['Dig up tideglass', () => S.dug[57] || 0, 1], ['Dig up a duskheart', () => S.dug[58] || 0, 1], ['Ring a dusk bell and beat the Dusk King', () => (S.inv[60] || S.made[81] || S.made[82] || S.made[83]) ? 1 : 0, 1], ['Dig up a fallen star', () => S.dug[51] || 0, 1], ['Make any starforged tool', () => (S.made[81] || S.made[82] || S.made[83]) ? 1 : 0, 1], ['Win all four boss cores', () => [144, 145, 146, 147].filter(i => S.inv[i]).length + (S.inv[148] || S.made[148] ? 4 : 0), 4], ['Join the cores and beat the Unlit Sun', () => S.inv[149] || [0, 1, 2, 3, 4, 5, 6, 7, 8].some(k => S.made[150 + k]) ? 1 : 0, 1], ['Wear the full Dawncore set', () => wornTiers().filter(t => t === 7).length, 4]];
const el = (tag, cls, text, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; e.append(...kids); return e; };
const pic = id => { const c = document.createElement('canvas'); c.width = c.height = 144; c.getContext('2d').drawImage(icons[id], 0, 0); c.setAttribute('aria-hidden', 'true'); return c; };
const weapon = () => { const b = BLOCKS[S.bar[sel]]; return b && b.w && has(S.bar[sel]) ? b : null; };
const has = id => BLOCKS[id] && BLOCKS[id].own ? OWN.is : S.mode === 'build' || (S.inv[id] || 0) > 0;
function gain(id, n = 1) { S.inv[id] = (S.inv[id] || 0) + n; if (BLOCKS[id].wear !== undefined) { const k = BLOCKS[id].wear, o = BLOCKS[S.worn[k]]; if (!o || !(o.def >= BLOCKS[id].def) || !has(S.worn[k])) wearIt(id); } else if (!S.bar.includes(id)) { const i = S.bar.indexOf(0); if (i >= 0) S.bar[i] = id; } dirtySave = true; drawBar(); }
function spend(id, n = 1) { if (S.mode === 'build') return; S.inv[id] -= n; if (S.inv[id] <= 0) { delete S.inv[id]; const i = S.bar.indexOf(id); if (i >= 0) S.bar[i] = 0; } dirtySave = true; drawBar(); }
const kindOf = id => { const b = BLOCKS[id]; return b.w || b.tier !== undefined ? 'arm' : b.e || id === 40 ? 'lit' : ''; };
function slot(id, on, fn, n) { const b = el('button', 'slot ' + (id ? kindOf(id) : 'empty') + (on ? ' on' : '')); b.type = 'button'; b.setAttribute('aria-label', id ? BLOCKS[id].n : 'Empty slot'); if (id) { b.title = BLOCKS[id].n; b.append(pic(id)); if (S.mode !== 'build' && !BLOCKS[id].w && BLOCKS[id].tier === undefined && !BLOCKS[id].own) b.append(el('b', '', S.inv[id] || 0)); } if (n) b.append(el('i', '', n)); b.onclick = fn; return b; }
function drawBar() { $('bar').replaceChildren(...S.bar.map((id, i) => slot(id, i === sel, () => pick(i), coarse ? 0 : i + 1))); $('bar').children[sel].style.setProperty('--hue', weapon() ? `rgb(${weapon().lc.map(v => v * 255 | 0)})` : '#ffc766'); $('aim').classList.toggle('arm', !!weapon()); }
let nameT = 0; function pick(i) { sel = (i + 9) % 9; draw = 0; drawBar(); const id = S.bar[sel]; if (id) { const b = BLOCKS[id]; $('nameB').textContent = b.n; $('nameS').textContent = b.k === 8 && has(id) ? b.d : ''; $('name').classList.add('on'); nameT = b.w ? 3 : 1.4; } }
let tab = 'arms', look1 = 0;
const need = (r, box) => { for (const [k, n] of Object.entries(r.i)) { const h = S.inv[k] || 0; box.append(el('span', h >= n ? 'ok' : '', null, pic(+k), `${Math.min(h, 99)}/${n}`)); box.lastChild.title = BLOCKS[k].n; } return box; };
const can = r => Object.entries(r.i).every(([k, n]) => (S.inv[k] || 0) >= n) ? 1 : 0, bestTier = () => TIERS.slice(0, 7).reduce((a, _, t) => [0, 1, 2].some(k => S.made[63 + t * 3 + k] || S.inv[63 + t * 3 + k]) ? t : a, 0);
function make(r) { for (const k in r.i) spend(+k, r.i[k]); if (r.tool) { S.tool = r.tool; toast(r.name + ' ready'); } else { gain(r.o, r.n); S.made[r.o] = (S.made[r.o] || 0) + r.n; toast(BLOCKS[r.o].n + ' made'); look1 = r.o; } sound('make'); drawBag(); }
function drawBag() {
  const all = (S.mode === 'build' ? BLOCKS.map((b, i) => i).filter(i => i && i !== 12 && i !== 24 && i !== 40 && !BLOCKS[i].gone && (!BLOCKS[i].own || OWN.is)).sort((a, b) => (b > 199) - (a > 199)) : [...Object.keys(S.inv).map(Number).filter(i => !BLOCKS[i].own), ...(OWN.is ? BLOCKS.map((b, i) => i).filter(i => BLOCKS[i] && BLOCKS[i].own) : [])]), build = S.mode === 'build'; if (tab === 'make' && build) tab = 'blocks';
  for (const b of $('tabs').children) { b.setAttribute('aria-pressed', b.dataset.t === tab); b.hidden = b.dataset.t === 'make' && build || b.dataset.t === 'orb' && !all.some(i => BLOCKS[i].orb); }
  const list = all.filter(i => BLOCKS[i].wear !== undefined ? tab === 'wear' : BLOCKS[i].orb ? tab === 'orb' : tab === 'arms' ? BLOCKS[i].k === 8 : tab === 'blocks' && BLOCKS[i].k !== 8); if (!list.includes(look1) && tab !== 'make') look1 = list[0] || 0;
  $('items').hidden = tab === 'make'; $('recipes').hidden = tab !== 'make'; $('info').hidden = tab === 'make' || !look1; $('bagTip').textContent = tab === 'make' ? 'Bright recipes are ready to make.' : list.length ? tab === 'wear' ? `Choose a piece to put it on or take it off. You block ${Math.round(shieldOf() * 100)}% of harm.` : 'Choose something to put it in your highlighted slot.' : tab === 'arms' ? 'No weapons yet. Open Make to see what they need.' : tab === 'orb' ? 'No creature orbs.' : tab === 'wear' ? 'No armour yet. Open Make to see what each piece needs.' : 'Nothing yet. Hold the left mouse button on a block to dig it up.';
  $('items').replaceChildren(...list.map(id => slot(id, tab === 'wear' ? S.worn.includes(id) : id === look1, () => { look1 = id; if (tab === 'wear') { wearIt(S.worn.includes(id) ? 0 : id, BLOCKS[id].wear); return drawBag(); } const o = S.bar.indexOf(id); if (o >= 0) S.bar[o] = S.bar[sel]; S.bar[sel] = id; drawBar(); drawBag(); dirtySave = true; })));
  if (look1) { const b = BLOCKS[look1]; $('info').replaceChildren(pic(look1), el('h3', '', b.n), el('p', '', b.d || (b.e ? 'Gives off light. Shades will not come near it.' : b.k === 2 ? 'Grows on solid ground.' : 'A block for building.')), ...(b.st ? ['Power', b.pick || b.axe ? 'Digging' : 'Speed', 'Reach'].map((n, i) => { const m = el('div', 'stat', n, el('u')); m.lastChild.style.setProperty('--v', Math.min(5, b.st[i]) * 20 + '%'); return m; }) : [])); $('info').className = kindOf(look1); }
  $('recipes').replaceChildren(...RECIPES.filter(r => r.tool ? r.tool > S.tool : !((BLOCKS[r.o].w || r.tier !== undefined) && S.inv[r.o]) && !(r.tier > bestTier() + 2)).sort((a, b) => can(b) - can(a)).map(r => { const b = el('button', 'rec ' + (r.o ? kindOf(r.o) : 'arm')); b.disabled = !can(r); b.append(pic(r.ic || r.o), el('span', '', null, el('strong', '', r.tool ? r.name : (r.n > 1 ? r.n + ' ' : '') + BLOCKS[r.o].n), el('small', '', r.d || BLOCKS[r.o].d || ''), need(r, el('span', 'need')))); b.onclick = () => make(r); return b; }));
}
let toastT = 0; function toast(s, d = 2.4) { $('toast').textContent = s; $('toast').classList.add('on'); toastT = d; }

// ---------- actions ----------
const inHand = () => { const id = S.bar[sel]; return id && has(id) ? BLOCKS[id] : null; }, level = () => inHand()?.pick || 0, STONE = new Set([4, 6, 18, 19, 25, 28, 30, 47, 48, 49, 50, 51, 52, 53, 54, 26, 15, 16, 31]), WOODY = new Set([7, 11, 8, 9, 10, 46]);
function digTime(id) { const b = BLOCKS[id]; if (b.hard > 1e6) return 1e9; if (OWN.is && OWN.dig) return .04; if (S.mode === 'build') return .2; const h = inHand() || {}, base = [1, 2, 4][S.tool]; let k = base; if (STONE.has(id)) k = h.pick ? Math.max(base, [0, 2.8, 4, 5.6, 7.8, 9.6, 12.5, 18, 28][h.pick]) : base * 1.2; else if (WOODY.has(id)) k = h.axe ? Math.max(base, 1.5 + h.axe * 1.6) : base; if ((b.lv || 0) > Math.max(h.pick || 0, S.tool)) k = Math.min(k, .45); return Math.max(.06, b.hard / k / RULE.dig / (BOOST.on('digger') ? 2 : 1)); }
// each material comes apart in its own way: leaves flutter, crystals flash, wood splinters, stone tumbles
const shades = BLOCKS.map(b => { if (!b.t) return [[1, 1, 1]]; const g = art.cans[b.tex[1]].getContext('2d').getImageData(0, 0, 64, 64).data, o = []; for (let i = 0; i < 400 && o.length < 14; i++) { const q = (i * 1237 % 4096) * 4; if (g[q + 3] > 100) o.push([0, 1, 2].map(k => (g[q + k] / 255) ** 2.2)); } return o.length ? o : [[1, 1, 1]]; });
function shatter(x, y, z, id, L) {
  if (!cfg.parts) return; const b = BLOCKS[id], cs = shades[id], n = [0, 12, 34, 80][cfg.parts], c = [x + .5, y + .5, z + .5], R = Math.random, leaf = b.k === 1 || b.k === 2, lit = b.e || id === 25 || id === 26, wood = id === 7 || id === 11, glass = id === 13;
  for (let i = 0; i < n; i++) { const p = [x + .1 + R() * .8, y + .1 + R() * .8, z + .1 + R() * .8], d = sub(p, c), k = leaf ? 1.6 : lit ? 7 : 4.6, s = .05 + R() * (leaf ? .08 : .13), hot = lit && i % 2 === 0;
    sparks.push({ p, v: [d[0] * k + (R() - .5), d[1] * k + 1.5 + R() * 2.4, d[2] * k + (R() - .5)], s, dim: leaf ? [s * 1.5, s * .25, s] : wood ? [s * .5, s * .5, s * 2.6] : glass ? [s * 1.4, s * .2, s * 1.1] : 0, l: leaf ? 1.3 + R() : .7 + R() * .8, c: cs[R() * cs.length | 0], g: hot ? 2 : glass ? .3 : 0, L, w: leaf ? 3.2 : lit ? 7 : 15, spin: (R() - .5) * 14, hop: leaf ? 0 : .45 }); }
  if (cfg.parts > 1 && !leaf) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; sparks.push({ p: [c[0], y + .1, c[2]], v: [Math.cos(a) * 3, .5, Math.sin(a) * 3], s: .14, l: .35, c: shades[id][0].map(v => v * .7 + .12), g: 0, L, w: 0, spin: 3 }); }
  if (lit) fx.push({ k: 'burst', p: c, t: 0, l: .35, c: b.e ? b.e.map(v => v / 15) : [1, .7, .3], R: 1.1 });
  if (cfg.parts > 2) fx.push({ k: 'frame', p: c, t: 0, l: .28, c: b.e ? b.e.map(v => v / 15) : [1, .75, .4], R: 1 });
  if (S.mode === 'wander' && b.drop !== 0) fx.push({ k: 'pick', p: c, t: 0, l: .5, id, R: .3 });
}
function breakBlock(h) {
  const [x, y, z] = h.p, b = BLOCKS[h.b]; if (h.b === 24) return;
  const list = [[x, y, z, 0]], up = block(x, y + 1, z); if (BLOCKS[up].k === 2) { list.push([x, y + 1, z, 0]); if (S.mode === 'wander' && BLOCKS[up].drop !== 0) gain(up); }
  const okDrop = S.mode === 'build' || (b.lv || 0) <= Math.max(level(), S.tool); setBlocks(list); sound('dig', b.hard); const L = lightAt(x + h.n[0], y + h.n[1], z + h.n[2]);
  shatter(x, y, z, h.b, L);
  if (S.mode === 'wander') { const d = okDrop ? b.drop ?? h.b : 0; if (!okDrop) toast(`It crumbles away. This needs a ${TIERS[b.lv - 1].n.toLowerCase()} pick or better.`, 3); if (d) { gain(d, b.lv || h.b === 25 || h.b === 22 || h.b === 47 ? RULE.luck : 1); S.dug[d] = (S.dug[d] || 0) + 1; } }
  floodWater(x, y, z);
}
const prey = () => foes().concat(mobs.filter(m => !LIFE[m.k] && !m.dead && !m.tame && !MOBS[m.k].folk)), LIFE = HOSTILE, rivals = () => NET && NET.pvp ? NET.rivals() : [], foes = () => mobs.filter(m => LIFE[m.k] && !m.dead).concat(rivals());
for (const o of [MOBS, LIFE]) Object.defineProperty(o, '_p', { value: { n: 'Player', foe: 1, hp: 100, w: .55, m: 1, H: 2.2 } });   // other players, while they are allowed to fight
const mid = m => [m.p[0], m.p[1] + (m.r && m.r.morph ? 1.8 : MOBS[m.k].m), m.p[2]], wide = m => m.r && m.r.morph ? 1.5 : MOBS[m.k].w;
const sub = (a, b) => a.map((v, i) => v - b[i]), len = a => Math.hypot(...a);
let shots = [], fx = [], nums = [], draw = 0, wcd = 0, wmax = 1, heat = 0, hot1 = false, shake = 0, mouseWas = 0;
const swap = c => c.map(v => v ** 1.5);
function hit(m, dmg, d, kb = 6, by = null) {
  if (m.dead || !dmg) return; if (MOBS[m.k].folk) return folkDuck(m, by); if (!by && OWN.is && OWN.smash && !m.r) dmg = 1e5; if (!by && lastW && lastW.mod) dmg *= lastW.pow; if (!by && BOOST.on('might')) dmg *= 2; if (!LIFE[m.k] && !m.r) m.scared = 6; if (!by && !P.ground && !P.fly && P.vel[1] < -2) dmg *= 1.5; if (m.r) { m.v = [0, 0, 0]; puff(mid(m), [1, .4, .4], 1.2, 9); sound('hit'); if (opt.nums && nums.length < 14 && dmg >= 1) { const e = el('span', dmg >= 10 ? 'big' : '', Math.round(dmg)); $('nums').append(e); nums.push({ e, p: mid(m), t: 0, x: (Math.random() - .5) * .8 }); } return NET.strike(m.r, dmg, d, kb); } if (MOBS[m.k].boss) kb *= .15; else if (MOBS[m.k].mini) kb *= .4; m.hp -= dmg; m.flash = 1; m.v = [d[0] * kb, 2, d[2] * kb]; m.stun = MOBS[m.k].boss ? 0 : .25; puff(mid(m), [.5, .25, 1], 1.2, 9); if (!by) sound('hit'); if (guest()) NET.hit(m, dmg, d, kb);
  if (!by && opt.nums && nums.length < 14 && dmg >= 1) { const e = el('span', dmg >= 10 ? 'big' : '', Math.round(dmg)); $('nums').append(e); nums.push({ e, p: mid(m), t: 0, x: (Math.random() - .5) * .8 }); }
  if (!by && lastW && lastW.mod) modHit(m, lastW, d); if (m.dead) return;
  if (guest()) { m.hp = Math.max(.1, m.hp); return; }
  if (m.hp <= 0 && !LIFE[m.k]) { m.dead = true; puff(mid(m), MOBS[m.k].lc || [1, .7, .6], 1.4, 26); return huntDrop(m, by); }
  if (m.hp <= 0) { m.dead = true; puff(mid(m), [.7, .5, 1], 1.6, 40); fx.push({ k: 'burst', p: mid(m), t: 0, l: .45, c: [.7, .5, 1], R: wide(m) * 2.4 }); if (MOBS[m.k].boss) bossDown(m); if (MOBS[m.k].mini && !by) miniDown(m); if (by) { NET.credit(by, m.k); return; } S.kills++; const n = MOBS[m.k].glim || 1; if (S.mode === 'wander') { gain(40, n); if (!MOBS[m.k].boss) toast(`+${n} glimmer`, 1.5); } dirtySave = true; }
}
let lastW = null;     // the weapon behind the current blow, so modded ones can add their own power
function strike() { lastW = null; P.swing = 1; let best = null, bd = 4; const f = forward(); for (const m of [...mobs, ...rivals()]) { const d = sub(LIFE[m.k] ? mid(m) : [m.p[0], m.p[1] + .5, m.p[2]], eyeP), t = dot(d, f); if (t < 0 || t > bd) continue; if (len(d.map((v, i) => v - f[i] * t)) < .75) { best = m; bd = t; } }
  if (!best || (target && target.d < bd - .8)) return false; const T = BLOCKS[S.bar[sel]], tool = T.dmg && has(S.bar[sel]); if (LIFE[best.k]) { if (wcd > 0) return true; hit(best, tool ? T.dmg : 2 + S.tool, f, T.axe ? 10 : 6); wcd = wmax = T.axe ? .75 : tool ? .45 : .3; shake = Math.max(shake, T.axe ? .4 : .15); } else { best.v[1] = 5; sound('chirp'); } return true; }
const sight = (a, b) => { const d = sub(b, a), n = Math.ceil(len(d) * 2.5); for (let i = 1; i < n; i++) if (solid(...a.map((v, j) => Math.floor(v + d[j] * i / n)))) return false; return true; };
function boom(p, R, dmg, c) { fx.push({ k: 'burst', p: [...p], t: 0, l: .4, c, R }); puff([p[0], p[1] - .8, p[2]], c, 2.2, 26); for (const m of prey()) { const d = sub(mid(m), p), l = len(d); if (l < R + wide(m)) hit(m, dmg * (1 - .4 * l / (R + 1)), norm(d), 8); } sound('boom'); }
const cool1 = t => { t /= lastW && lastW.spd || 1; wcd = wmax = t; P.swing = 1; P.acts = (P.acts || 0) + 1; };
function attack(W, power = 1) {      // power is the bow's draw, 0 to 1
  if (wcd > 0) return; lastW = W; if (W.kick) kickSwing(); const f = forward(), r = [Math.cos(P.yaw), 0, -Math.sin(P.yaw)], u = cross(r, f), muzzle = eyeP.map((v, i) => v + r[i] * .28 - u[i] * .22 + f[i] * .9);
  if (W.w === 'blade') { cool1(.34); P.flip = -(P.flip || 1); sound('swish'); fx.push({ k: 'slash', t: 0, l: .26, r, u, f, s: P.flip, c: W.lc }); for (const m of prey()) { const d = sub(mid(m), eyeP), l = len(d); if (l < 4.2 + wide(m) && (l < 1.6 || dot(d, f) / l > .45) && sight(eyeP, mid(m))) { hit(m, (W.dmg || 5) + Math.random() * 2, f, 7); if (W.tier === 5) S.glow = Math.min(100, S.glow + 3); shake = Math.max(shake, .25); } } }
  if (W.w === 'blade' && W.tier === 6) shots.push({ k: 'star', p: muzzle, v: f.map(v => v * 30), t: 0, d: 14, hit: new Map(), r, u });
  if (W.w === 'spear') { cool1(.5); sound('swish'); fx.push({ k: 'thrust', t: 0, l: .22, a: muzzle, b: eyeP.map((v, i) => v + f[i] * 6), c: W.lc }); for (const m of prey()) { const d = sub(mid(m), eyeP), t = dot(d, f); if (t > 0 && t < 6.4 && len(d.map((v, i) => v - f[i] * t)) < wide(m) + .35 && sight(eyeP, mid(m))) hit(m, W.dmg, f, 9); } }
  if (W.w === 'frost') { cool1(.9); sound('make'); shots.push({ k: 'frost', p: muzzle, v: f.map(v => v * 20), t: 0, d: 7, z: .6 }); }
  if (W.w === 'scythe') { cool1(.85); sound('swish'); shake = Math.max(shake, .3); fx.push({ k: 'spin', t: 0, l: .45, p: [P.pos[0], P.pos[1] + 1.1, P.pos[2]], c: W.lc }); for (const m of prey()) { const d = sub(mid(m), [P.pos[0], P.pos[1] + 1, P.pos[2]]); if (len(d) < 4.6 + wide(m) && Math.abs(d[1]) < 3) { hit(m, W.dmg, norm(d), 8); S.glow = Math.min(100, S.glow + 4); } } }
  if (W.w === 'bow') { cool1(.3); sound('bow'); shots.push({ k: 'comet', p: muzzle, v: f.map(v => v * (16 + 26 * power)), t: 0, d: 4 + 9 * power, z: power }); }
  if (W.w === 'ring') { if (shots.some(s => s.k === 'ring')) return; cool1(.3); sound('swish'); shots.push({ k: 'ring', p: muzzle, v: f.map(v => v * 24), t: 0, d: 6, hit: new Map() }); }
  if (W.w === 'staff') { cool1(.62); sound('zap'); let a = muzzle, from = eyeP, n = 0; const seen = new Set(); let best = null, bs = .8; for (const m of prey()) { const d = sub(mid(m), eyeP), l = len(d), c = dot(d, f) / l; if (l < 26 && c > bs && sight(eyeP, mid(m))) { bs = c; best = m; } }
    if (!best) { let e = 14; for (let i = 1; i < 28; i++) if (solid(...eyeP.map((v, j) => Math.floor(v + f[j] * i * .5)))) { e = i * .5; break; } fx.push({ k: 'bolt', a, b: eyeP.map((v, i) => v + f[i] * e), t: 0, l: .22, c: W.lc }); }
    while (best && n < 5) { const b = mid(best); fx.push({ k: 'bolt', a, b, t: 0, l: .3, c: W.lc }); seen.add(best); hit(best, 9 - n, norm(sub(b, from)), 3); from = a = b; n++; best = prey().filter(m => !seen.has(m) && len(sub(mid(m), b)) < 8 && sight(b, mid(m))).sort((x, y) => len(sub(mid(x), b)) - len(sub(mid(y), b)))[0]; } shake = Math.max(shake, .2); }
  if (W.w === 'hammer') { cool1(1); shake = 1; sound('slam'); const p = [P.pos[0] + f[0] * 1.8, P.pos[1] + .15, P.pos[2] + f[2] * 1.8]; fx.push({ k: 'wave', p, t: 0, l: .6, c: W.lc, R: 6.5 }); const g = target ? art.avg[(BLOCKS[target.b].tex || [0])[0]] : [.3, .25, .35]; for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283; sparks.push({ p: [p[0] + Math.cos(a) * 1.2, p[1] + .1, p[2] + Math.sin(a) * 1.2], v: [Math.cos(a) * (3 + Math.random() * 5), 3 + Math.random() * 5, Math.sin(a) * (3 + Math.random() * 5)], s: .08 + Math.random() * .12, l: .8, c: i % 4 ? g : W.lc, g: i % 4 ? 0 : 2, L: lightAt(p[0], p[1] + 1, p[2]) }); }
    for (const m of prey()) { const d = sub(mid(m), p), l = Math.hypot(d[0], d[2]); if (l < 6.5 && Math.abs(d[1]) < 4) { hit(m, 14 - l, norm(d), 12); m.v[1] = 7; m.stun = .8; } } }
}
function freeze(p) { boom(p, 3.2, 7, [.55, .85, 1]); for (const m of prey()) if (len(sub(mid(m), p)) < 4 + wide(m)) { m.ice = MOBS[m.k].boss ? .8 : 3.5; if (guest()) NET.op('f,' + m.id); } }
function stepWeapons() {
  wcd = Math.max(0, wcd - dt); shake = Math.max(0, shake - dt * 3); const W = playing && !P.morph && weapon(), down = mouse[0]; let ray1 = false;
  if (W && W.w === 'bow') { if (down) draw = Math.min(1, draw + dt * 1.25); else if (mouseWas && draw > 0) { attack(W, draw); draw = 0; } } else draw = 0;
  if (W && W.w === 'lance') { if (down && !hot1) { ray1 = true; heat += dt / 2.8; if (heat >= 1) { hot1 = true; toast('Sunlance is cooling', 1.4); } } } else if (W && down && W.w !== 'bow' && !handDig) attack(W);
  if (!ray1) heat = Math.max(0, heat - dt / 1.8); if (heat <= 0) hot1 = false; mouseWas = down; beam = null;
  if (ray1) { lastW = W; const f = forward(), r = [Math.cos(P.yaw), 0, -Math.sin(P.yaw)], u = cross(r, f); let e = 34; for (let i = 1; i < 136; i++) if (solid(...eyeP.map((v, j) => Math.floor(v + f[j] * i * .25)))) { e = i * .25; break; }
    beam = { a: eyeP.map((v, i) => v + r[i] * .3 - u[i] * .27 + f[i] * 1.05), b: eyeP.map((v, i) => v + f[i] * e), c: W.lc }; shake = Math.max(shake, .1); if ((beamT -= dt) < 0) { beamT = .1; sound('ray'); for (const m of prey()) { const d = sub(mid(m), eyeP), t = dot(d, f); if (t > 0 && t < e + .6 && len(d.map((v, i) => v - f[i] * t)) < wide(m) + .25) hit(m, 2.6, f, 1.5); } puff([beam.b[0], beam.b[1] - .8, beam.b[2]], W.lc, 2.5, 3); } }
  for (const s of shots) { s.t += dt; const n = Math.max(1, Math.ceil(len(s.v) * dt / .3));
    if (s.k === 'ring') { if (s.t > .55) s.back = true; if (s.back) { const d = sub([P.pos[0], P.pos[1] + 1.2, P.pos[2]], s.p), l = len(d); if (l < 1.2 || s.t > 5) { s.dead = true; sound('place'); continue; } s.v = norm(d).map(v => v * Math.min(34, 18 + s.t * 10)); } }
    for (let i = 0; i < n && !s.dead; i++) { if (s.k === 'comet' || s.k === 'frost') s.v[1] -= 9 * dt / n; for (let j = 0; j < 3; j++) s.p[j] += s.v[j] * dt / n;
      if (solid(...s.p.map(Math.floor))) { if (s.k === 'star') s.dead = true; else if (s.k === 'frost') { s.dead = true; if (!s.ghost) freeze(s.p); else puff(s.p, [.55, .85, 1], 2, 20); } else if (s.k === 'comet') { s.dead = true; s.p = sub(s.p, norm(s.v).map(v => v * .4)); boom(s.p, 1.4 + s.z * 1.8, s.d, s.tint || [1, .45, .16]); } else if (!s.back) s.back = true; }
      if (!s.ghost) for (const m of prey()) { if (s.dead || len(sub(mid(m), s.p)) > wide(m) + .35) continue; if (s.k === 'frost') { s.dead = true; freeze(s.p); } else if (s.k === 'comet') { s.dead = true; boom(s.p, 1.4 + s.z * 1.8, s.d, s.tint || [1, .45, .16]); } else if (!(s.hit.get(m) > s.t)) { s.hit.set(m, s.t + .35); hit(m, s.d, norm(s.v), 4); } } }
    if (Math.random() < dt * 70) sparks.push({ p: s.p.map(v => v + (Math.random() - .5) * .25), v: [0, .8, 0], s: .05 + Math.random() * .08, l: .5, c: s.k === 'comet' ? [1, .5, .2] : [.4, .85, 1], g: 2, L: [0, 0, 0, 0] }); if (s.t > (s.k === 'star' ? .8 : 6)) s.dead = true; }
  shots = shots.filter(s => !s.dead); for (const f of fx) f.t += dt; fx = fx.filter(f => f.t < f.l);
}
let beam = null, beamT = 0;
function puff(p, c, g, n = 16) { for (let i = 0; i < n; i++) sparks.push({ p: [p[0], p[1] + .3 + Math.random(), p[2]], v: [(Math.random() - .5) * 6, Math.random() * 4.5, (Math.random() - .5) * 6], s: .05 + Math.random() * .08, l: .8, c, g, L: [.3, .2, .2, .2] }); }
// one press puts a torch down where you look, making some from a log or plank if you have none
function placeLight() {
  if (!playing || P.morph || P.ride) return; if (!has(27)) { const r = RECIPES.find(r => r.o === 27 && can(r)); if (!r) return toast('Dig a log from a tree first. One log makes six torches.', 3); for (const k in r.i) spend(+k, r.i[k]); gain(27, r.n); S.made[27] = (S.made[27] || 0) + r.n; sound('make'); }
  target = ray(5.2); if (!target) return toast('Look at the ground near you, then press ' + (coarse ? 'Torch' : 'L'), 2); const t0 = target; if (t0.n[1] !== 1 && BLOCKS[t0.b].k !== 2) { let [x, y, z] = t0.p; x += t0.n[0]; z += t0.n[2]; y += t0.n[1]; for (let i = 0; i < 4 && !solid(x, y - 1, z); i++) y--; target = { ...t0, p: [x, y - 1, z], n: [0, 1, 0], b: block(x, y - 1, z) }; }
  const was = S.bar[sel], n = S.inv[27]; S.bar[sel] = 27; useItem(); if (S.bar[sel] !== was && (was || S.bar[sel] === 27)) S.bar[sel] = S.bar[sel] === 27 || !S.bar[sel] ? was : S.bar[sel]; if (!was && has(27) && !S.bar.includes(27)) S.bar[sel] = 27; drawBar(); target = t0;
}
function useItem() {
  if (folkUse() || bookUse()) return;
  const id = S.bar[sel]; if (BLOCKS[id].k === 8) { if (!has(id)) return; if (BLOCKS[id].ride) return mount(id); if (BLOCKS[id].orb) return useOrb(id); if (BLOCKS[id].call) return callBoss(id); if (BLOCKS[id].key) return useKey(); if (BLOCKS[id].eat) return eat(id); if (id === 62) { if (S.glow > 99 && S.mode === 'wander') return toast('Your light is already full', 1.4); S.glow = 100; spend(62); sound('make'); return toast('Light floods back in'); } if (id === 61) { if (mobs.some(m => m.k === 'king')) return toast('He is already here'); const x = P.pos[0] + aimV[0] * 9, z = P.pos[2] + aimV[2] * 9, y = groundY(x, P.pos[1] + 2, z) ?? P.pos[1]; summon('king', x, y, z, { tough: true, stun: 1.5 }); spend(61); sound('slam'); shake = 1.5; toast('The Dusk King answers the bell', 4); } return; } P.swing = 1;
  if (id === 23 && has(23)) { const f = forward(), m = mobs.find(m => m.k === 'tumble' && !m.tame && Math.hypot(m.p[0] - cam[0] - f[0] * 2, m.p[2] - cam[2] - f[2] * 2) < 2.2); if (m) { m.tame = true; if (guest()) NET.op('t,' + m.id); S.friend = 1; m.v[1] = 6; spend(23); sound('make'); puff(m.p, [1, .7, .3], .8); return toast('It likes you. It will follow and light your way.'); }
    if (S.mode === 'wander' && S.glow < 99 && !keys.ShiftLeft) { S.glow = Math.min(100, S.glow + 30); spend(23); sound('make'); return toast('Warmth returns'); } }
  if (!target || !id || !has(id)) return; let [x, y, z] = target.p; if (BLOCKS[target.b].k !== 2) { x += target.n[0]; y += target.n[1]; z += target.n[2]; } if (y < 1 || y >= CH - 1) return;
  const cur = block(x, y, z), k = BLOCKS[id].k; if (cur && cur !== 12 && BLOCKS[cur].k !== 2) return; if (k === 2 && (cur === 12 || !solid(x, y - 1, z))) return toast('That needs solid ground under it', 1.4);
  if (k !== 2 && P.pos[0] + .3 > x && P.pos[0] - .3 < x + 1 && P.pos[2] + .3 > z && P.pos[2] - .3 < z + 1 && P.pos[1] + 1.75 > y && P.pos[1] < y + 1) return;
  setBlocks([[x, y, z, id]]); spend(id); sound('place'); S.placed = (S.placed || 0) + 1; if (id === 27) S.wicks = (S.wicks || 0) + 1;
}
function hurt(n) { if (P.morph) n *= .5; if (OWN.is && OWN.safe || S.mode !== 'wander' || P.inv > 0) return; n *= [0, .6, 1, 1.5][opt.foes] * RULE.foe * (1 - shieldOf()) * (BOOST.on('stone') ? .5 : 1); if (!n) return; S.glow -= n; P.hurt = 1; P.safe = 0; sound('hurt'); if (S.glow <= 0) { S.glow = 100; P.pos = [...spawn]; P.vel = [0, 0, 0]; if (!NET && !TUT) { bossBack(); mobs = mobs.filter(m => !LIFE[m.k]); } toast('Your light went out. You wake where you began, bag intact.', 5); } }

// ---------- creatures ----------
let mobs = [], sparks = [], spawnT = 0, foeT = 6;   // foeT: a rest between one foe and the next
const groundY = (x, y, z) => { x = Math.floor(x); z = Math.floor(z); y = Math.floor(y); for (let i = 3; i > -9; i--) if (solid(x, y + i, z) && !solid(x, y + i + 1, z)) return y + i + 1; return null; };
const roll = t => { let q = Math.random() * t.reduce((s, v) => s + v[1], 0); for (const [k, w] of t) if ((q -= w) < 0) return k; return t[0][0]; };
const pickFoe = (cave, bio) => { const K = S.kills; return cave ? roll([['skit', 4], ['rot', 3], ['bone', 3], ['shade', 2], ['lurker', K > 3 ? 1.2 : 0], ['hound', K > 8 ? 1 : 0]]) : roll([['rot', 4], ['shade', 2.5], ['bone', K > 1 ? 2.2 : 0], ['wing', 1.8], ['skit', 1.8], ['lurker', K > 4 ? .9 : 0], ['hound', K > 6 || bio === 2 || bio === 5 || bio === 10 ? 1.4 : .2], ['spit', K > 3 || bio === 3 || bio === 9 ? 1.3 : 0]]); };
let mobId = 0; function summon(k, x, y, z, o) { if (guest()) return NET.op(`s,${k},${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}`), {}; const m = { id: ++mobId, k, p: [x, y, z], v: [0, 0, 0], yaw: Math.random() * 6, t: Math.random() * 9, hp: MOBS[k].hp, wait: 1, walk: 0, go: 0, atk: 0, hue: Math.random(), dis: 0, ...o }; mobs.push(m); return m; }
let bolts = [], PREY = P; const hurtT = n => PREY === P ? hurt(n) : NET.hurt(PREY, n), knockT = (x, z, k) => PREY === P ? knock(x, z, k) : NET.knock(PREY, x, z, k), knock = (dx, dz, k) => { if (P.inv > 0) return; const d = Math.hypot(dx, dz) || 1; P.vel[0] += dx / d * k; P.vel[2] += dz / d * k; if (S.mode === 'wander') shake = Math.max(shake, .7); };
function mobStrike(m, D, d, dx, dz, dy, near) {
  const from = mid(m), aim = sub([PREY.pos[0], PREY.pos[1] + 1, PREY.pos[2]], from), n = norm(aim), side = [n[2], 0, -n[0]], fire = (k, v, a = 0) => bolts.push({ id: ++mobId, k, p: from.map((q, i) => q + n[i] * (wide(m) + .3)), v: n.map((q, i) => (q + side[i] * a) * v + (i === 1 ? (k === 'orb' ? 0 : len(aim) * .16) : 0)), t: 0, d: D.dm });
  if (D.shot) { fire(D.shot, D.shot === 'bone' ? 17 : 12); sound(D.shot === 'bone' ? 'swish' : 'splash'); return; }
  if (!D.boss) { if (d < near + .5 && Math.abs(dy) < 2.4) { hurtT(D.dm); knockT(dx, dz, m.k === 'lurker' ? 11 : 6); } return; }
  if (bossStrike(m, D, d, dx, dz, near, fire)) return;
  if (m.move === 'volley') { for (let i = -2; i < 3; i++) fire(D.bolt || 'orb', D.bolt ? 15 : 12, i * .22); sound('zap'); } else if (m.move === 'call') { if (foes().length < 9) for (let i = 0; i < 2; i++) { const a = Math.random() * 6, x = m.p[0] + Math.cos(a) * 4, z = m.p[2] + Math.sin(a) * 4, y = groundY(x, m.p[1], z); if (y !== null) { summon((D.pals || ['rot', 'bone', 'skit'])[Math.random() * 3 | 0], x, y, z, { tough: true }); puff([x, y, z], [.7, .4, 1], 1.4); } } sound('chirp'); }
  else { sound('slam'); shake = Math.max(shake, 1); fx.push({ k: 'wave', p: [m.p[0] + dx / (d || 1) * 2.5, m.p[1] + .1, m.p[2] + dz / (d || 1) * 2.5], t: 0, l: .7, c: D.lc, R: 7 }); if (d < 7 && PREY.ground) { hurtT(d < near + 1 ? D.dm : D.dm * .6); knockT(dx, dz, 12); if (PREY === P) P.vel[1] = 6; } }
}
function stepBolts() { for (const b of bolts) { b.t += dt; if (b.k !== 'orb') b.v[1] -= 9 * dt; for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt; if (Math.hypot(b.p[0] - P.pos[0], b.p[2] - P.pos[2]) < .6 && b.p[1] > P.pos[1] - .1 && b.p[1] < P.pos[1] + 1.9 && playing) { b.t = 99; hurt(b.d); knock(b.v[0], b.v[2], 4); } if (solid(...b.p.map(Math.floor))) b.t = 99; if (b.t > 6) puff([b.p[0], b.p[1] - .8, b.p[2]], b.k === 'glob' ? [.5, 1, .25] : b.k === 'orb' ? [.75, .4, 1] : [.8, .74, .62], b.k === 'bone' ? 0 : 1.4, 10); } bolts = bolts.filter(b => b.t < 6); }
function stepMobs(night) {
  if (guest()) NET.stepMobs(); else liveMobs(night);
  stepSparks();
}
function liveMobs(night) {
  spawnT -= dt;
  if (spawnT < 0 && (playing || NET) && !TUT) { spawnT = 1.6; foeT -= 1.6; const C = NET ? NET.someone() : P, hol = inHollow(C.pos), here = lightAt(C.pos[0], C.pos[1] + 1.6, C.pos[2]), cave = here[0] < .2, sh = foes().length, tu = mobs.filter(m => !LIFE[m.k] && !MOBS[m.k].folk).length, want = (night > .6 || cave) && S.mode === 'wander' && opt.foes && foeT <= 0 && !(cave && Math.max(here[1], here[2], here[3]) > .22) && sh < (cave && night < .6 ? [0, 1, 2, 5] : [0, 3, 5, 10])[opt.foes] ? 'foe' : S.mode === 'wander' && opt.foes > 1 && here[0] > .5 && sh < 2 && Math.random() < .06 && [2, 5, 10].includes((chunkAt(Math.floor(C.pos[0]), Math.floor(C.pos[2])) || {}).bio) ? 'hound' : tu < (NET ? 9 : 11) ? roll([['tumble', 4], ['stag', 3], ['moss', 1.3], ['jelly', night > .4 ? 4 : .4]]) : null;
    if (want && !hol) { const a = Math.random() * 6.28, r = cave && want === 'foe' ? 8 + Math.random() * 10 : 16 + Math.random() * 18, x = C.pos[0] + Math.cos(a) * r, z = C.pos[2] + Math.sin(a) * r, y = chunkAt(Math.floor(x), Math.floor(z)) ? groundY(x, C.pos[1] + 3, z) : null; if (y && block(Math.floor(x), y, Math.floor(z)) !== 12) { const l = lightAt(x, y, z); if (want !== 'foe' ? l[0] > .8 : Math.max(l[1], l[2], l[3]) < .3) { if (want === 'foe') foeT = (cave ? [0, 26, 18, 7] : [0, 12, 7, 3])[opt.foes]; summon(want === 'foe' ? pickFoe(cave, (chunkAt(Math.floor(x), Math.floor(z)) || {}).bio) : want, x, y, z); } } } }
  stepMini(); stepWild(night); stepFolk();
  for (const m of mobs) {
    m.t += dt; PREY = NET ? NET.target(m) : P; const dx = PREY.pos[0] - m.p[0], dz = PREY.pos[2] - m.p[2], d = Math.hypot(dx, dz), g = groundY(...m.p); if (g === null) { m.dead = true; continue; }
    m.flash = Math.max(0, (m.flash || 0) - dt * 5); m.stun = (m.stun || 0) - dt;
    if (m.ice > 0) { m.ice -= dt; m.t -= dt; m.cd = Math.max(m.cd || 0, m.t + .3); continue; }
    if (m.k !== 'tumble') {
      const D = MOBS[m.k], foe = D.foe, dy = PREY.pos[1] - m.p[1], ox = m.p[0], oz = m.p[2]; let tx = 0, tz = 0, hy = g + (D.hover || 0) * (1 + .5 * Math.sin(m.t * 2));
      if (foe) {
        const l = lightAt(m.p[0], m.p[1] + .5, m.p[2]), lamp = D.lamp && (Math.max(l[1], l[2], l[3]) > .45 || pl.some(p => p.w && !p.fx && Math.hypot(p.x - m.p[0], p.z - m.p[2]) < p.w * .42)), burn = !m.tough && (lamp || (D.sun && night < .3 && l[0] > .5)), calm = S.mode === 'build' && !m.tough, see = d < (D.boss ? 60 : 26) && !calm;
        m.dis = clamp((m.dis || 0) + (burn ? dt * (m.k === 'lurker' ? .2 : .5) : -dt * .5), 0, 1); if (burn && Math.random() < dt * 14) sparks.push({ p: [m.p[0] + Math.random() - .5, m.p[1] + Math.random() * 1.8, m.p[2] + Math.random() - .5], v: [0, 1.5, 0], s: .08, l: .5, c: [1, .5, .2], g: 1.4, L: [0, 0, 0, 0], w: -2 }); if (m.dis >= 1) { m.dead = true; puff(mid(m), [.5, .3, .9], .6); }
        const dive = D.fly && Math.sin(m.t * 1.3) > .1, near = D.reach || 1.2 + D.w * .5; let s = lamp ? -2.5 : D.sp * (dive ? 2.8 : 1) * (m.rage ? 1.5 : 1), side = D.fly && !dive ? 3.5 : 0;
        if (D.keep) { if (d < D.keep * .55) s = -s; else if (d < D.keep) { s = 0; side = D.sp * .7 * (m.hue > .5 ? 1 : -1); } } else if (d < near * .75 && !D.fly) s = 0; if (!see) { s = 0; side = 0; if ((m.wait -= dt) < 0) { m.wait = 2 + Math.random() * 3; m.yaw += Math.random() * 3 - 1.5; } tx = Math.sin(m.yaw) * D.sp * .3; tz = Math.cos(m.yaw) * D.sp * .3; } else { tx = (dx * s + dz * side) / (d || 1); tz = (dz * s - dx * side) / (d || 1); if (m.dodge > 0) { m.dodge -= dt; [tx, tz] = m.hue > .5 ? [tz, -tx] : [-tz, tx]; } const a = Math.atan2(dx, dz) - m.yaw; m.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 7); }
        if (D.fly) hy = dive && d < 9 && see ? PREY.pos[1] + 1.1 : g + 3.2 + Math.sin(m.t * 2) * .4;
        // attacks are wound up first, so you can see them coming and step away
        if (m.atk > 0) { const was = m.atk; m.atk = Math.max(0, m.atk - dt * (D.boss ? 1.3 : 2.1)); if (!D.fly) tx = tz = 0; if (was > .5 && m.atk <= .5) mobStrike(m, D, d, dx, dz, dy, near); } else if (see && !lamp && (playing || PREY !== P) && (m.cd || 0) < m.t) {
          if (D.boss) { m.rage = m.hp < D.hp * .45; m.move = d < near + 1 ? 'slam' : (D.moves || ['volley', 'call', 'slam2'])[Math.random() * (D.moves ? D.moves.length : 3) | 0]; m.atk = 1; m.cd = m.t + (m.rage ? 1.7 : 2.8) * (D.rest || 1); }
          else if (D.shot ? d < 18 && sight(mid(m), PREY === P ? eyeP : [PREY.pos[0], PREY.pos[1] + 1.6, PREY.pos[2]]) : d < near && Math.abs(dy + (D.fly ? .8 : 0)) < 2) { m.atk = 1; m.cd = m.t + (D.shot ? 2.4 : 1.3); } else if (D.leap && d > 3 && d < 7 && Math.abs(dy) < 3 && m.air <= 0) { m.cd = m.t + 2.2; m.v = [dx / d * 8.5, 6, dz / d * 8.5]; m.air = .55; m.leapt = 1; } }
        if (m.leapt && d < 1.5 + (D.boss ? 2 : 0) && Math.abs(dy) < 1.6) { m.leapt = 0; hurtT(D.dm); knockT(dx, dz, 6); }
      } else {
        m.scared = (m.scared || 0) - dt; const afraid = m.scared > 0 || m.k === 'stag' && d < 6 && Math.hypot(PREY.vel[0], PREY.vel[2]) > 3; m.graze = (m.graze || 0) - dt; if (afraid) { m.yaw = Math.atan2(-dx, -dz); m.wait = 1.5; m.on = 1; m.graze = 0; } else if ((m.wait -= dt) < 0) { m.on = Math.random() < .55 ? 1 : 0; m.wait = 2 + Math.random() * 4; m.yaw += (Math.random() - .5) * 2.2; if (!m.on && Math.random() < .6) m.graze = m.wait; } const s = m.on ? D.sp * (afraid ? 4.2 : 1) : 0; tx = Math.sin(m.yaw) * s; tz = Math.cos(m.yaw) * s; const w = D.folk ? folkStep(m, d, dx, dz, night) : WILD[m.k] && wildStep(m, d, dx, dz, night); if (w) { [tx, tz] = w; if (w[0] || w[1]) m.yaw = Math.atan2(tx, tz); } }
      m.air = (m.air || 0) - dt; if (m.stun < 0 && m.air < 0) { const k = Math.min(1, dt * 5); m.v[0] += (tx - m.v[0]) * k; m.v[2] += (tz - m.v[2]) * k; }
      if (m.v[1] > 3 || m.air > 0) { m.p[1] = Math.max(g, m.p[1] + m.v[1] * dt); m.v[1] -= 20 * dt; } else { m.v[1] = 0; m.leapt = m.air > -.15 ? m.leapt : 0; m.p[1] += (hy - m.p[1]) * Math.min(1, dt * (D.fly ? 2.6 : hy > m.p[1] ? 9 : 7)); }
      const go = (x, z) => { const y = groundY(x, m.p[1], z); return D.fly || D.float ? !solid(Math.floor(x), Math.floor(m.p[1] + (D.float || 0)), Math.floor(z)) : y !== null && y - m.p[1] < (m.air > 0 ? 2 : 1.4) && (foe || y - m.p[1] > -3) && block(Math.floor(x), y, Math.floor(z)) !== 12; }, nx = m.p[0] + m.v[0] * dt, nz = m.p[2] + m.v[2] * dt;
      if (go(nx, nz)) { m.p[0] = nx; m.p[2] = nz; } else if (go(nx, oz)) { m.p[0] = nx; m.dodge = .4; } else if (go(ox, nz)) { m.p[2] = nz; m.dodge = .4; } else { m.dodge = .7; m.yaw += foe ? 0 : 2; }
      for (const o of mobs) if (o !== m && LIFE[o.k] && foe) { const a = m.p[0] - o.p[0], b = m.p[2] - o.p[2], q = Math.hypot(a, b), w = (wide(m) + wide(o)) * .8; if (q < w && q > .01) { m.p[0] += a / q * dt * 1.6; m.p[2] += b / q * dt * 1.6; } }
      const mv = Math.hypot(m.p[0] - ox, m.p[2] - oz) / Math.max(dt, .001); m.go += (clamp(mv / (D.sp || 1), 0, 1) - m.go) * Math.min(1, dt * 8); m.walk += Math.min(mv, 7) * dt * (m.k === 'moss' ? 3 : m.k === 'king' ? 1.4 : 3.4);
    } else {
      m.v[1] -= 22 * dt; m.p[1] += m.v[1] * dt; const ground = m.p[1] <= g; if (ground) { m.p[1] = g; if (m.v[1] < -2) m.sq = 1; m.v[1] = 0; m.v[0] *= .8; m.v[2] *= .8; m.wait -= dt; }
      if (ground && m.wait < 0 && !(m.tame && d < 2.6)) { m.wait = m.tame ? .12 : .5 + Math.random() * 2.2; m.yaw = m.tame ? Math.atan2(dx, dz) : m.yaw + (Math.random() - .5) * 2.4; const s = m.tame ? clamp(d * .8, 2, 6.5) : 2.2; m.v = [Math.sin(m.yaw) * s, m.tame && d > 8 ? 8.5 : 6.6, Math.cos(m.yaw) * s]; }
      const nx = m.p[0] + m.v[0] * dt, nz = m.p[2] + m.v[2] * dt; if (!solid(Math.floor(nx), Math.floor(m.p[1] + .1), Math.floor(nz))) { m.p[0] = nx; m.p[2] = nz; } if (block(Math.floor(m.p[0]), Math.floor(m.p[1]), Math.floor(m.p[2])) === 12) m.v[1] = 4;
      if (m.tame && d > 34) m.p = [PREY.pos[0] - Math.sin(PREY.yaw), PREY.pos[1] + 1, PREY.pos[2] + 1];
    }
    if (d > 70 && !m.tame) m.dead = true;
  }
  PREY = P; mobs = mobs.filter(m => !m.dead);
}
function stepSparks() {
  for (const s of sparks) { s.l -= dt; s.v[1] -= (s.w ?? 13) * dt; if (s.w === 3.2) { s.v[0] += Math.sin(now * 5 + s.spin) * dt * 5; s.v[2] += Math.cos(now * 4 + s.spin) * dt * 5; s.v[1] = Math.max(-1.1, s.v[1]); } for (let i = 0; i < 3; i++) s.p[i] += s.v[i] * dt; if (solid(...s.p.map(Math.floor))) { for (let i = 0; i < 3; i++) s.p[i] -= s.v[i] * dt; s.v = s.hop && s.v[1] < -1 ? [s.v[0] * .6, -s.v[1] * s.hop, s.v[2] * .6] : [0, 0, 0]; if (!s.v[1]) s.spin = 0; } } sparks = sparks.filter(s => s.l > 0).slice(-[60, 160, 340, 700][cfg.parts]);
}
let mobSide = 2;      // how wide the view is, so creatures far off to the side can be skipped
function drawBodies(night) {
  nInst = 0;
  AM.night = night; const A = mobArt(AM);
  for (const m of mobs) { const L = lightAt(m.p[0], m.p[1] + .5, m.p[2]); if (Math.hypot(m.p[0] - cam[0], m.p[2] - cam[2]) > radius * 16) continue; { const ex = m.p[0] - cam[0], ez = m.p[2] - cam[2]; if (ex * -Math.sin(vYaw) + ez * -Math.cos(vYaw) < -9 && !MOBS[m.k].boss) continue; const side = Math.abs(ex * Math.cos(vYaw) - ez * Math.sin(vYaw)), fwd = -ex * Math.sin(vYaw) - ez * Math.cos(vYaw); if (side > 14 + Math.max(0, fwd) * mobSide && !MOBS[m.k].boss) continue; } m.sq = Math.max(0, (m.sq || 0) - dt * 5); flashG = m.ice > 0 ? -2 : m.flash > .3 ? m.flash : 0; A.mob(m, L); flashG = 0;
    const D = MOBS[m.k], M = D.hp; if (D.foe && !D.boss && m.hp < M) { const o = [m.p[0], m.p[1] + D.H, m.p[2]], q = clamp(m.hp / M, 0, 1), W1 = D.w * 1.3; box(o, vYaw, [0, 0, 0], [W1 + .08, .13, .03], [.04, .02, .07], 0, L); box(o, vYaw, [-(1 - q) * W1 / 2, 0, .03], [W1 * q, .075, .03], [1, .35, .3], .8, L); } }
  for (const s of sparks) { const z = Math.min(1, s.l * 3), d = s.dim || [s.s, s.s, s.s]; box(s.p, s.l * (s.spin ?? 5), [0, 0, 0], d.map(v => v * z), s.c, s.g, s.L, s.dim ? s.l * 4 : 0); }
  for (const b of bolts) { const d = norm(b.v), o = b.p; if (b.k === 'bone') boxB(o, rot(rot([[1, 0, 0], [0, 1, 0], [0, 0, 1]], 1, now * 14), 0, now * 9), [0, 0, 0], [.1, .1, .55], [.85, .78, .64], .15, [1, 0, 0, 0]); else for (let i = 0; i < 4; i++) { const z = (b.k === 'orb' ? .42 : .34) * (1 - i * .2); box(o.map((v, j) => v - d[j] * i * .2), now * 5, [0, 0, 0], [z, z, z], b.k === 'orb' ? [.7, .35, 1] : [.45, 1, .22], 1.6 - i * .3, [.5, 0, 0, 0]); } }
  if (WXS.draw) WXS.draw(); drawOdd(A); drawMoves(A); drawBooks(A); if (NET) NET.draw(A);
  // your own character: always casts a shadow, and is only left out of the picture in first person
  if (P.ride && started) drawRide(A, P.pos, P.rideH + Math.PI, BLOCKS[P.ride].ride, P.spin || 0, P.tilt, P.roll, P.sag);
  worldN = nInst; if (started && OWN.is) crownFx(P.pos, P.morph ? MOBS[P.morph].H + .3 : 2.2, lightAt(...eyeP)); if (started && P.morph) { heldAt = null; MORPH.draw(A); } else if (started) { const L = lightAt(...eyeP), W = inHand(), h = A.keeper({ pos: ridePos(P), face: P.ride ? P.rideH + Math.PI : P.face, look: P.yaw + Math.PI, pitch: P.pitch, walk: P.bob, go: P.ride ? 0 : P.go, worn: wornTiers(), wave: P.wave, sit: P.ride && BLOCKS[P.ride].ride.k !== 1, air: !P.ride && !P.ground && !P.fly && !P.wet, swing: mining ? chop : P.swing, aim: W && (W.w === 'bow' && draw > 0 || W.w === 'lance' && beam) }, L, W, myLook); heldAt = camMode ? h : null; if (W && W.k === 8) { const C = rot(h[1], 0, 2.15), o = A.at(h[0], h[1], [0, 0, 0]); if (W.w === 'ring') { if (!shots.some(s => s.k === 'ring')) ringModel(o, rot(C, 2, 1.57), .22, L); } else model(W, o, W.w === 'lance' || W.w === 'bow' ? rot(C, 0, W.w === 'lance' ? 0 : -.2) : C, L); } }
}
let worldN = 0, heldAt = null, flashG = 0; const AM = { boxB: (...a) => boxB(...a), rot: (...a) => rot(...a), night: 0 };
// free-form box: B is a basis [right, up, forward], o its origin
function boxB(o, B, l, s, c, g, L = [0, 0, 0, 0]) { if (nInst >= MAXI) return; if (flashG) { if (flashG === -2) { c = [.45 + c[0] * .2, .75 + c[1] * .2, 1]; g = .12; } else if (g >= 0) { c = [1, .75, .65]; g = flashG * .9; } } else if (g >= 0 && g < .3) c = [c[0] ** 1.45, c[1] ** 1.45, c[2] ** 1.45]; const i = nInst++ * 20, [r, u, f] = B; for (let k = 0; k < 3; k++) { const j = i + k * 4; inst[j] = r[k] * s[0]; inst[j + 1] = u[k] * s[1]; inst[j + 2] = f[k] * s[2]; inst[j + 3] = o[k] - cam[k] + r[k] * l[0] + u[k] * l[1] + f[k] * l[2]; } inst.set([c[0], c[1], c[2], g, L[0], L[1], L[2], L[3]], i + 12); }
const rot = (B, ax, a) => { const c = Math.cos(a), s = Math.sin(a), p = B[(ax + 1) % 3], q = B[(ax + 2) % 3], o = [...B]; o[(ax + 1) % 3] = p.map((v, i) => v * c + q[i] * s); o[(ax + 2) % 3] = q.map((v, i) => v * c - p[i] * s); return o; };
function seg(a, b, w, c, g) { const d = sub(b, a), l = len(d); if (l < .001) return; const f = d.map(v => v / l), r = norm(cross(Math.abs(f[1]) > .95 ? [1, 0, 0] : [0, 1, 0], f)), u = cross(f, r); boxB(a.map((v, i) => (v + b[i]) / 2), [r, u, f], [0, 0, 0], [w, w, l * 1.06], c, g); }
const GOLD = [.95, .55, .22], IRON = [.2, .16, .32], WINE = [.28, .06, .13];
function ringModel(o, B, R, L) { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, C = rot(B, 1, a); boxB(o, C, [0, 0, R], [R * .5, .05, .075], [.4, .75, .95], .35, L); if (i % 5 === 0) boxB(o, C, [0, 0, R * 1.3], [R * .2, .035, R * .55], [.7, .95, 1], 1, L); } }
const at0 = (o, B, l) => o.map((v, i) => v + B[0][i] * l[0] + B[1][i] * l[1] + B[2][i] * l[2]);
function model(W, o, B, L) {
  if (W.mod) return modModel(W, o, B, L); if (W.core) return coreModel(W, o, B, L); if (W.eat) return foodModel(W, o, B, L); if (W.orb || W.call) return orbModel(W, o, B, L);
  const b = (l, s, c, g = 0) => boxB(o, B, l, s, c, g, L), T = now, c = W.lc;
  if (W.tier !== undefined) { const M = TIERS[W.tier], v = M.v, g1 = M.g, dk = v.map(q => q * .55), wd = W.tier > 4 ? [.12, .05, .2] : [.34, .17, .13], t = W.tier, gem = t === 6 ? [1, .35, .6] : t === 5 ? [.7, .3, 1] : v;
    if (W.w) { b([0, -.02, 0], [.045, .24, .045], wd); b([0, -.15, 0], [.07, .07, .07], dk, g1); b([0, .11, 0], [.2 + t * .008, .04, .05], t > 1 ? GOLD : dk, .02); if (t > 3) for (const e of [-1, 1]) b([e * .115, .14, 0], [.03, .09, .035], v, g1); b([0, .45, 0], [.075 + (t > 4 ? .012 : 0), .66 + t * .015, .025], v, g1 * .6); b([0, .45, 0], [.03, .67 + t * .015, .036], t > 3 ? [1, 1, 1] : v.map(q => Math.min(1, q * 1.5)), g1 * 1.6); b([0, .8, 0], [.05, .14, .022], v, g1); if (t === 5) for (let i = 0; i < 4; i++) for (const e of [-1, 1]) b([e * .06, .25 + i * .14, 0], [.03, .05, .016], v, .1); if (t > 2) b([0, .11, .035], [.05, .05, .03], gem, .4 + g1); if (t > 4) for (let i = 0; i < 4; i++) boxB(o, rot(B, 1, T * 2 + i * 1.57), [0, .3 + i * .15, .13], [.025, .04, .025], gem, 2, L); }
    else { b([0, .2, 0], [.05, .86, .05], wd); b([0, -.2, 0], [.062, .06, .062], dk); b([0, .5, 0], [.075, .14, .085], dk); if (W.axe) { for (let i = 0; i < 3; i++) b([0, .5, .09 + i * .075], [.05 - i * .008, .16 + i * .09, .19], v, g1 * .6); b([0, .5, .29], [.022, .38, .05], v.map(q => Math.min(1, q * 1.5)), g1 * 1.4); b([0, .5, -.09], [.06, t > 3 ? .24 : .12, .12], v, g1 * .5); } else { for (const e of [-1, 1]) { b([0, .55, e * .12], [.065, .075, .2], v, g1 * .5); boxB(at0(o, B, [0, .54, e * .2]), rot(B, 0, e * .42), [0, 0, e * .1], [.05, .06, .22], v, g1 * .7, L); boxB(at0(o, B, [0, .46, e * .38]), rot(B, 0, e * .75), [0, 0, e * .02], [.03, .04, .12], v.map(q => Math.min(1, q * 1.5)), g1 * 1.4, L); } } if (t > 3) b([.045, .52, 0], [.02, .06, .06], gem, 1.6); } return; }
  if (W.k === 8 && !W.w) { boxB(o, rot(B, 1, T), [0, .12, 0], [.14, .2, .14], W.mat ? [.7, .5, .8] : [.75, .6, 1], .5, L); return; }
  if (W.w === 'spear') { b([0, .1, 0], [.04, 1.3, .04], [.06, .2, .3]); b([0, .76, 0], [.13, .06, .06], GOLD, .05); b([0, .95, 0], [.1, .36, .035], [.2, .85, .85], .5); b([0, .97, 0], [.03, .4, .045], [.85, 1, 1], 1.4); b([0, 1.13, 0], [.045, .12, .025], [.6, 1, 1], 1); for (let i = 0; i < 3; i++) b([.05 + i * .03, .66 - i * .07, Math.sin(T * 4 + i) * .02], [.06, .1, .02], [.85, .2, .18]); }
  if (W.w === 'frost') { const z = .75 + wcd * .4; for (let i = 0; i < 6; i++) { const C = rot(rot(B, 1, i * 1.047 + T * .6), 0, .75); boxB(at0(o, B, [0, .2, 0]), C, [0, .14 * z, 0], [.08, .26 * z, .03], [.45, .78, 1], .7, L); boxB(at0(o, B, [0, .2, 0]), C, [0, .16 * z, .01], [.02, .26 * z, .03], [1, 1, 1], 1.4, L); } b([0, .2, 0], [.12, .12, .12], [.8, .95, 1], 1.8); b([0, .05, 0], [.05, .16, .05], [.2, .35, .5]); }
  if (W.w === 'scythe') { b([0, .2, 0], [.045, 1.25, .045], [.1, .04, .17]); b([0, .78, 0], [.09, .13, .09], GOLD, .05); let q = at0(o, B, [0, .82, 0]), C = rot(B, 0, 0); for (let i = 0; i < 6; i++) { boxB(q, C, [0, 0, .07], [.03, .15 - i * .02, .17], [.4, .14, .75], .5, L); boxB(q, C, [0, -.06 + i * .008, .07], [.02, .03, .17], [.95, .7, 1], 1.6, L); q = at0(q, C, [0, 0, .13]); C = rot(C, 0, .3); } b([0, .78, .05], [.05, .05, .05], [1, .4, .7], 1.8); }
  if (W.w === 'blade') { if (W.tier === undefined) { b([0, 0, 0], [.045, .24, .045], WINE); b([0, -.14, 0], [.07, .07, .07], [1, .25, .2], 1); b([0, .13, 0], [.26, .045, .06], GOLD, .05); for (const e of [-1, 1]) b([e * .13, .155, 0], [.05, .09, .05], GOLD, .05); b([0, .47, 0], [.085, .68, .022], [1, .82, .5], .45); b([0, .47, 0], [.022, .7, .034], [1, .55, .2], 1.5 + Math.sin(T * 4) * .3); b([0, .82, 0], [.045, .12, .02], [1, .85, .55], .6); b([0, .14, .03], [.055, .055, .03], [1, .25, .2], 1.4); } }
  if (W.w === 'bow') { let p = [0, 0]; for (const e of [-1, 1]) { p = [0, 0]; for (let i = 0; i < 6; i++) { const a = [.05, .35, .75, .95, .7, .2][i] + draw * .12, n = [p[0] - Math.sin(a) * .1, p[1] + Math.cos(a) * .1 * e]; const w = k => o.map((v, j) => v + B[1][j] * k[1] + B[2][j] * -k[0] * -1); seg(w(p), w(n), .055 - i * .005, i % 2 ? [.95, .35, .25] : WINE, i === 5 ? 1 : .03); p = n; } const tip = o.map((v, j) => v + B[1][j] * p[1] + B[2][j] * p[0]), nock = o.map((v, j) => v + B[2][j] * (-.32 - draw * .22)); seg(tip, nock, .009, [1, .85, .6], .5); } b([0, 0, 0], [.07, .16, .07], GOLD, .03); if (draw > .02) { b([0, 0, .02 - draw * .22], [.018, .018, .62], [1, .75, .4], .8); const z = .06 + draw * .07 + Math.sin(T * 30) * .008; b([0, 0, .34 - draw * .22], [z, z, z * 1.3], [1, .42, .12], 1 + draw * 2); } }
  if (W.w === 'staff') { b([0, .1, 0], [.045, .95, .045], [.13, .07, .22]); b([0, .3, 0], [.07, .05, .07], GOLD, .05); b([0, .5, 0], [.09, .05, .09], GOLD, .05); for (const e of [0, 1, 2, 3]) boxB(o, rot(B, 1, e * 1.57), [0, .62, .1], [.035, .24, .035], GOLD, .05, L); boxB(o, rot(B, 1, T), [0, .72, 0], [.12, .22, .12], [.65, .3, 1], 1.3 + Math.sin(T * 5) * .3 + wcd * 2); for (let i = 0; i < 3; i++) boxB(o, rot(B, 1, T * 2 + i * 2.09), [0, .72 + Math.sin(T * 3 + i) * .06, .2], [.035, .07, .035], [.85, .65, 1], 1.6); }
  if (W.w === 'hammer') { b([0, 0, 0], [.055, .75, .055], WINE); b([0, .42, 0], [.42, .24, .24], IRON); for (const e of [-1, 1]) { b([e * .13, .42, 0], [.045, .27, .27], GOLD, .04); b([e * .215, .42, 0], [.05, .17, .17], [1, .3, .2], .7); } b([0, .42, .115], [.1, .1, .05], [1, .3, .2], 1.6 + Math.sin(T * 3) * .4); b([0, -.36, 0], [.08, .06, .08], GOLD, .05); }
  if (W.w === 'lance') { const h = heat; b([0, 0, .12], [.1, .11, .62], GOLD, .03); for (const z of [-.08, .1, .28]) b([0, 0, z], [.13, .14, .05], WINE); b([0, 0, .47], [.15, .16, .08], IRON); b([0, 0, .5], [.1, .1, .08], mix3([1, .85, .4], [1, .2, .08], h), beam ? 3 : .9 + h); for (let i = 0; i < 4; i++) boxB(o, rot(B, 2, i * 1.57 + (beam ? T * 14 : T)), [0, .1, .4], [.03, .035, .34], [1, .85, .5], .5 + h * 1.5); b([0, .075, .02], [.04, .04, .16], [.35, .85, 1], 1.2); b([0, -.12, -.06], [.05, .17, .06], WINE); }
}
// real textured blocks in the hand (and flying to you when picked up): list of [origin, basis, size, id, light]
let cubes = []; const cubeF = new Float32Array(36 * 12 * 12), cubeV = gl.createVertexArray(), cubeB = gl.createBuffer(); gl.bindVertexArray(cubeV); gl.bindBuffer(gl.ARRAY_BUFFER, cubeB); gl.bufferData(gl.ARRAY_BUFFER, cubeF.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); } gl.bindVertexArray(null);
function drawCubes(E) {
  if (!cubes.length) return; let n = 0; const Q = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]], CN = [0, 1, 2, 0, 2, 3];
  for (const [o, B, z, id, L] of cubes.slice(0, 12)) { const b = BLOCKS[id], plant = b.k === 2, faces = plant ? [[6, [-.5, -.5, 0], [1, 0, 0], [0, 1, 0]], [6, [0, -.5, -.5], [0, 0, 1], [0, 1, 0]]] : [[0, [.5, -.5, .5], [0, 0, -1], [0, 1, 0]], [1, [-.5, -.5, -.5], [0, 0, 1], [0, 1, 0]], [2, [-.5, .5, .5], [1, 0, 0], [0, 0, -1]], [3, [-.5, -.5, -.5], [1, 0, 0], [0, 0, 1]], [4, [-.5, -.5, .5], [1, 0, 0], [0, 1, 0]], [5, [.5, -.5, -.5], [-1, 0, 0], [0, 1, 0]]];
    for (const [f, O, U, V] of faces) for (let i = 0; i < 6; i++) { const [u, v] = Q[i], l = O.map((a, k) => (a + U[k] * u + V[k] * v) * z), k = n++ * 12; for (let j = 0; j < 3; j++) { cubeF[k + j] = (o[j] - cam[j] + B[0][j] * l[0] + B[1][j] * l[1] + B[2][j] * l[2]) * 64; } let nf = f; if (f < 6) { const w = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]][f], a = [0, 1, 2].map(j => B[0][j] * w[0] + B[1][j] * w[1] + B[2][j] * w[2]), m = a.map(Math.abs), x = m.indexOf(Math.max(...m)); nf = x * 2 + (a[x] < 0 ? 1 : 0); } cubeF[k + 3] = nf; cubeF[k + 4] = b.tex[f === 2 ? 0 : f === 3 ? 2 : 1]; cubeF[k + 5] = 255; cubeF[k + 6] = L[0] * 255; cubeF[k + 7] = CN[i]; cubeF[k + 8] = L[1]; cubeF[k + 9] = L[2]; cubeF[k + 10] = L[3]; cubeF[k + 11] = 0; } }
  cubes = []; gl.disable(gl.CULL_FACE); use(PR.terrain, { ...E, uCut: 1, uOff: [0, 0, 0] }); gl.bindVertexArray(cubeV); gl.bindBuffer(gl.ARRAY_BUFFER, cubeB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, cubeF, 0, n * 12); gl.drawArrays(gl.TRIANGLES, 0, n);
}
function drawHeld() {
  const id = S.bar[sel], W = inHand(), L = lightAt(...eyeP), asp = canvas.width / canvas.height, X = Math.min(.6, .36 * asp), low = asp < 1;
  if (camMode) { if (heldAt && W && W.k !== 8 && W.tex) { const [o, B] = heldAt, C = rot(B, 0, -1.2); cubes.push([at0(o, C, [0, .1, .06]), rot(C, 1, .6), W.k === 2 ? .34 : .26, id, L]); } return; }
  const f = viewF(), r = [Math.cos(vYaw), 0, -Math.sin(vYaw)], u = cross(r, f), B = [r, u, f], walk = P.go * (P.fly ? 0 : 1) * opt.bob, bx = Math.sin(P.bob) * .022 * walk, by = Math.abs(Math.cos(P.bob)) * .02 * walk + Math.sin(now * 1.6) * .004, lag = swayX, at = (a, b, c) => cam.map((v, i) => v + r[i] * (a + bx + lag[0]) + u[i] * (b - by + lag[1]) + f[i] * c);
  // one smooth curve drives every swing: quick strike, soft return. Digging loops it.
  const p = mining ? chop : P.swing, q = p > 0 ? 1 - p : 1, e = q < .35 ? Math.sin(q / .35 * 1.571) : Math.cos((q - .35) / .65 * 1.571), wind = q < .12 ? -q * 3 : 0, z0 = low ? 1.12 : .86, y0 = low ? -.5 : -.42;
  let o = at(X, y0, z0), C = B, tool = W && W.k === 8;
  if (tool) { const w = W.w;
    if (W.pick || W.axe) { const k = p > 0 ? e * 1.35 - (1 - e) * .3 : .1; C = rot(rot(rot(B, 1, W.axe ? -.5 : -.32), 2, -.14 + e * .3), 0, k); o = at(X - e * .17, y0 + .04 + (1 - e) * (p > 0 ? .1 : 0) + e * .06, z0 + e * .16); }
    else if (w === 'blade') { const s = P.flip || 1; C = rot(rot(rot(B, 2, -.28 + e * 1.45 * s), 0, .25 + e * .95), 1, .5); o = at(X - e * .26 * (s > 0 ? 1.5 : .4), y0 + .06 + e * .16, z0); }
    else if (w === 'bow') { C = rot(B, 2, -.3 + draw * .22); o = at(X * (.86 - draw * .25), y0 + .16 + draw * .06, z0); }
    else if (w === 'spear') { C = rot(rot(B, 0, 1.1 + e * .3), 1, -.1); o = at(X - e * .2, y0 + .12 + e * .06, z0 - .15 + e * .55); }
    else if (w === 'scythe') { C = rot(rot(rot(B, 1, -.75 - e * 1.5), 2, -.2 - e * .5), 0, .12 + e * .55); o = at(X - e * .3, y0 + .02 + e * .1, z0 + .06); }
    else if (w === 'staff') { C = rot(rot(B, 2, -.12), 0, .2 + e * .6); o = at(X, y0 + e * .05, z0 + .06 + e * .08); }
    else if (w === 'hammer') { const k = q < .3 && p > 0 ? -q * 2.4 : p > 0 ? 1.45 * Math.cos((q - .3) / .7 * 1.571) : 0; C = rot(rot(B, 2, -.25), 0, .2 + k); o = at(X - .04, y0 + .05 + (k < 0 ? -k * .2 : 0), z0); }
    else if (w === 'lance') { C = rot(rot(B, 1, -.1), 0, -.04); o = at(X * .92, y0 + .13, z0 - .18 - (beam ? .03 + Math.random() * .01 : 0)); }
    else o = at(X - e * .1, y0 + .06 + e * .1, z0 + e * .1);
  } else o = at(X - e * .2, y0 + .03 + e * .13 - (q < .1 ? 0 : 0), z0 - .02 + e * .2);
  // arm: sleeve from below the screen up to the hand, so it always joins properly
  const lance = W && W.w === 'lance', hand = lance ? at0(o, C, [0, -.15, -.07]) : o, elbow = at(X + (low ? .1 : .3), y0 - .5, z0 - .42 + e * .1), d = norm(sub(hand, elbow)), sr = norm(cross(u, d)), su = cross(d, sr), A = [sr, su, d], Lh = len(sub(hand, elbow)), ct = wornTiers()[1], cl = ct >= 0 ? TIERS[ct].v : myLook.cloak, skin = myLook.skin, bk = (l, s, c, g = 0) => boxB(hand, A, l, s, c, g, L);
  bk([0, 0, -Lh * .62], [.17, .17, Lh * .85], cl); bk([0, 0, -.17], [.185, .185, .07], myLook.trim); bk([0, 0, -.115], [.1, .095, .12], skin); const H = tool ? [C[0], C[1], C[2]] : A, fist = (l, s, c = skin) => boxB(hand, H, l, s, c, 0, L);
  if (tool && !lance && W.w !== 'ring') { fist([0, 0, -.01], [.105, .15, .11]); for (let i = 0; i < 4; i++) fist([-.02, -.052 + i * .035, .05], [.1, .034, .05], skin.map(v => v * (.92 + i * .03))); fist([.05, .06, .02], [.045, .05, .1]); }
  else { bk([0, 0, -.02], [.12, .1, .14], skin); for (let i = 0; i < 4; i++) bk([-.043 + i * .029, -.012, .062], [.029, .055, .07], skin.map(v => v * (.92 + i * .03))); bk([-.068, .02, .02], [.04, .042, .1], skin); }
  if (tool) { if (W.w === 'ring') { if (!shots.some(s => s.k === 'ring')) ringModel(at0(hand, B, [0, .1, .06]), rot(rot(B, 0, 1.1 - e), 1, now * 1.5), .15, L); } else model(W, o, C, L); }
  else if (W && W.tex) cubes.push([at0(hand, B, [-.02, W.k === 2 ? .17 : .13, .07]), rot(rot(B, 1, .7), 0, .08 + e * .3), W.k === 2 ? .27 : .185, id, L]);
}
let swayX = [0, 0], lastLook = [0, 0];
const hsh = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const aimZ = v => norm(v);
function drawFx() {
  for (const s of shots) { if (s.k === 'star') { for (let i = -5; i < 5; i++) { const g1 = a => s.p.map((v, j) => v + s.r[j] * Math.sin(a) * 1.5 + s.u[j] * Math.sin(a) * .3 + aimZ(s.v)[j] * (Math.cos(a) - 1) * 1.2); seg(g1(i * .26), g1((i + 1) * .26), .1 * (1 - Math.abs(i + .5) / 6), [1, .85, .6], 2.6); } } else if (s.k === 'frost') { for (let i = 0; i < 6; i++) boxB(s.p, rot(rot([[1, 0, 0], [0, 1, 0], [0, 0, 1]], 0, now * 8), 2, i * 1.047), [0, .16, 0], [.1, .3, .05], [.5, .82, 1], 1.6); } else if (s.k === 'ring') ringModel(s.p, rot([[1, 0, 0], [0, 1, 0], [0, 0, 1]], 1, now * 26), .42, [1, 0, 0, 0]); else { const d = norm(s.v), z = .14 + s.z * .1; for (let i = 0; i < 7; i++) seg(s.p.map((v, j) => v - d[j] * i * .22), s.p.map((v, j) => v - d[j] * (i + 1) * .22), z * (1 - i / 7), [1, .62 - i * .06, .2], 2.4 - i * .28); } }
  for (const f of fx) { const q = f.t / f.l, k = 1 - q;
    if (f.k === 'slash') { const n = 22, P1 = i => { const a = (-1.25 + 2.5 * i / n) * f.s, x = Math.sin(a) * 1.7, zz = Math.cos(a) * 1.75, yy = -.12 - Math.sin(a) * .38 * f.s; return eyeP.map((v, j) => v + f.r[j] * -x + f.u[j] * yy + f.f[j] * zz); }, h = Math.min(1, q * 2.4) * n; for (let i = 0; i < n; i++) { if (i > h) break; const w = Math.max(0, 1 - (h - i) / n - Math.max(0, q - .42) * 1.7); if (w > .02) seg(P1(i), P1(i + 1), .055 * w, [1, .62 + .3 * w, .25 + .5 * w], 2.2 * w); } }
    if (f.k === 'thrust') { seg(f.a, f.a.map((v, i) => mix(v, f.b[i], Math.min(1, q * 2.2))), .07 * k, f.c, 2.4 * k); for (let i = 0; i < 3; i++) { const c = f.a.map((v, j) => mix(v, f.b[j], .35 + i * .28)), R = .2 + q * .5; for (let a = 0; a < 10; a++) box(c, vYaw, [Math.cos(a * .628) * R, Math.sin(a * .628) * R, 0], [.05 * k, .05 * k, .05 * k], f.c, 2 * k); } }
    if (f.k === 'spin') { const h = q * 8.5; for (let i = 0; i < 26; i++) { const a = h - i * .16, w = (1 - i / 26) * k, G = a => [f.p[0] + Math.sin(a) * 3.6, f.p[1] + Math.sin(a * 2) * .18, f.p[2] + Math.cos(a) * 3.6]; if (a > 0) seg(G(a), G(a - .17), .13 * w, i % 2 ? [.6, .2, 1] : [.95, .65, 1], 2.4 * w); } }
    if (f.k === 'bolt') { if (f.big) { seg(f.a, f.b, .2 * k + .05, [.8, .88, 1], 4 * k); seg(f.a, f.b, .5 * k, [.45, .6, 1], 1.2 * k); continue; } const N = 9; for (let s = 0; s < 2; s++) { let a = f.a; const fr = Math.floor(f.t * 24); for (let i = 1; i <= N; i++) { const t = i / N, j = i === N ? 0 : .32 + s * .25, b = f.a.map((v, x) => mix(v, f.b[x], t) + (hsh(i + s * 31 + fr * 7, x + 1) - .5) * j * 2); seg(a, b, (s ? .02 : .055) * k + .008, s ? [.9, .8, 1] : [.72, .45, 1], 3.2 * k); a = b; } } }
    if (f.k === 'wave') { const R = f.R * (1 - k * k), n = 40; for (let i = 0; i < n; i++) { const a = i / n * 6.283, x = f.p[0] + Math.cos(a) * R, zz = f.p[2] + Math.sin(a) * R; boxB([x, f.p[1] + .1 + .45 * k * hsh(i, 3), zz], [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]], [0, 0, 0], [.16 * k, .3 * k + .9 * k * hsh(i, 4), 6.6 * R / n], [1, .38, .2], 2 * k); } }
    if (f.k === 'frame') { const R = .5 + q * .35; for (const a of [-1, 1]) for (const b of [-1, 1]) for (let x = 0; x < 3; x++) { const l = [0, 0, 0], z = [.028 * k, .028 * k, .028 * k]; l[(x + 1) % 3] = a * R; l[(x + 2) % 3] = b * R; z[x] = R * 2; box(f.p, 0, l, z, f.c, 2.4 * k, [0, 0, 0, 0]); } }
    if (f.k === 'pick') { const e = q * q, t = [P.pos[0], P.pos[1] + 1, P.pos[2]]; cubes.push([f.p.map((v, i) => mix(v, t[i], e) + (i === 1 ? Math.sin(q * 3.14) * .5 : 0)), rot([[1, 0, 0], [0, 1, 0], [0, 0, 1]], 1, now * 6), .3 * (1 - e * .6), f.id, lightAt(f.p[0], f.p[1] + 1, f.p[2])]); }
    if (f.k === 'burst') { const R = f.R * (1 - k ** 3); for (let j = 0; j < 2; j++) for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283, c = Math.cos(a) * R, s = Math.sin(a) * R; box(f.p, 0, j ? [c, s * .25, s] : [c * .7, s, c * .7], [.16 * k, .16 * k, .16 * k], f.c, 2.4 * k, [0, 0, 0, 0]); } box(f.p, now * 4, [0, 0, 0], [R * .7 * k, R * .7 * k, R * .7 * k], f.c.map(v => Math.min(1, v + .3)), 2.5 * k, [0, 0, 0, 0]); } }
  if (beam) { seg(beam.a, beam.b, .1 + Math.sin(now * 40) * .012, [1, .92, .6], 3.4); for (let i = 0; i < 12; i++) { const t = (hsh(i, 1) + now * 2.5) % 1, a = now * 9 + i * 2, d = norm(sub(beam.b, beam.a)), r = norm(cross([0, 1, 0], d)), u = cross(d, r), l = Math.min(14, len(sub(beam.b, beam.a))) * t, w = .16 + t * .1; box(beam.a.map((v, j) => v + d[j] * l + (r[j] * Math.cos(a) + u[j] * Math.sin(a)) * w), a, [0, 0, 0], [.05, .05, .05], [1, .6, .2], 2.5); } box(beam.b, now * 8, [0, 0, 0], [.4, .4, .4], [1, .85, .45], 2.6, [0, 0, 0, 0]); }
  // drifting petals by day, fireflies by night, dust in caves
  const n = [0, 34, 80, 170][cfg.amb], night = env.night; for (let i = 0; i < n; i++) { const W1 = 26, w = (b, s, c) => { const v = b + s; return c + ((v - c) % W1 + W1 * 1.5) % W1 - W1 / 2; }, p = [w(hsh(i, 1) * W1, now * (.5 + hsh(i, 4) * .5) + Math.sin(now * .8 + i) * .8, cam[0]), 0, w(hsh(i, 2) * W1, Math.cos(now * .6 + i * 2) * 1.1 + now * .2, cam[2])], fly = i < n * night; const h = 15; p[1] = fly ? cam[1] - 1.4 + hsh(i, 3) * 4 + Math.sin(now * .9 + i * 3) * .6 : cam[1] - 6 + ((hsh(i, 3) * h - now * (.55 + hsh(i, 6) * .3)) % h + h) % h; if (block(...p.map(Math.floor))) continue; const L = lightAt(...p); if (L[0] < .3) continue;
    if (fly) { const g = Math.max(0, Math.sin(now * 1.7 + i * 5)); if (g > .05) box(p, 0, [0, 0, 0], [.05, .05, .05], i % 4 ? [1, .8, .25] : [.35, 1, .8], 2.8 * g, L); } else if (L[0] > .85 || i % 3 === 0) box(p, now * 2 + i, [0, 0, 0], [.09, .015, .06], i % 5 ? [.95, .3, .28] : [1, .75, .3], .02, L, Math.sin(now * 2 + i) * 1.2); }
  // sky gliders: slow, huge and harmless
  for (let g = 0; g < 3; g++) { const a = now * (.045 - g * .008) + g * 2.1, R = 46 + g * 13, o = [gl0[0] + Math.cos(a) * R, 88 + g * 6 + Math.sin(now * .3 + g) * 2.5, gl0[2] + Math.sin(a) * R], yw = -a, z = 1.5 + g * .35, F = Math.sin(now * .9 + g * 2), L = [1, 0, 0, 0], c = [.24, .3, .52], far = Math.hypot(o[0] - cam[0], o[2] - cam[2]), nr = Math.min(1, (radius * 16 - 4) * .45 / Math.max(1, far)), q = .1 + night * 1.6; for (let i = 0; i < 3; i++) o[i] = cam[i] + (o[i] - cam[i]) * nr; const b = (l, s, k, e = 0) => box(o, yw, l.map(v => v * z * nr), s.map(v => v * z * nr), k, e, L); b([0, 0, 0], [1.7, .7, 3.8], c); b([0, -.2, .2], [1.3, .5, 3], [.85, .78, .8]);
    for (const e of [-1, 1]) { b([e * 1.5, F * .35, .2], [2, .28, 2.5], c); b([e * 3.1, F * 1.1, -.1], [1.8, .2, 1.7], c); b([e * 4.4, F * 1.9, -.45], [1.3, .14, .9], [.45, .55, .85]); for (let i = 0; i < 4; i++) b([e * (1 + i * .95), F * (.1 + i * .5) - .16, .3 - i * .2], [.2, .12, .2], [.35, .95, 1], q); b([e * .5, .1, 2.1], [.3, .3, .8], c); } for (let i = 0; i < 6; i++) b([Math.sin(now + i * .6) * .09 * i, 0, -2.1 - i * .75], [.42 - i * .055, .2, .8], i % 2 ? c : [.45, .55, .85], i === 5 ? q : 0); }
}
let gl0 = [0, 0, 0], VPm = null;
const project = p => { const q = sub(p, cam), w = VPm[3] * q[0] + VPm[7] * q[1] + VPm[11] * q[2]; return w < .1 ? null : [(VPm[0] * q[0] + VPm[4] * q[1] + VPm[8] * q[2]) / w * .5 + .5, .5 - (VPm[1] * q[0] + VPm[5] * q[1] + VPm[9] * q[2]) / w * .5]; };

// ---------- sky and time ----------
let fovN = opt.fov, crackC = [1, .5, .2]; let lift = -1; let env = {}, pl = []; const WXS = { k: '', last: 'rain', on: 0, g: 1, r: 1, j: 1, flash: 0, draw: null };
// what the weather does to the light: [how much sun is left, sky colour, how much of it]
const WXC = { rain: [.42, [.30, .36, .44], .75], storm: [.2, [.13, .15, .22], .88], snow: [.6, [.66, .72, .80], .7], red: [.45, [.42, .05, .06], .72], stars: [.7, [.06, .05, .2], .5], coins: [1, [.95, .7, .25], .3], float: [1, [.35, .3, .7], .35] };
function wxSky() { const w = WXS.on; if (w > .01) { const t = now * .7, c = WXS.last === 'party' ? [1, [.5 + .4 * Math.sin(t), .5 + .4 * Math.sin(t + 2.1), .5 + .4 * Math.sin(t + 4.2)], .6] : WXC[WXS.last]; if (c) { const lum = WXS.last === 'party' || WXS.last === 'red' ? .5 + env.day * .5 : .12 + env.day * .88, s = c[1].map(v => v * lum); env.lc = env.lc.map(v => v * (1 - w * (1 - c[0]))); env.zen = mix3(env.zen, s.map(v => v * .75), c[2] * w); env.hor = mix3(env.hor, s, c[2] * w); env.glow = env.glow.map(v => v * (1 - w * (1 - c[0]))); } } if (WXS.flash > 0) { const f = WXS.flash; env.zen = env.zen.map(v => v + f * .5); env.hor = env.hor.map(v => v + f * .6); } }
function sky() {
  const t = S.time % 1, a = t < .62 ? t / .62 * Math.PI : Math.PI + (t - .62) / .38 * Math.PI, sun = norm([Math.cos(a), Math.sin(a), .38]), y = sun[1], day = smooth(-.1, .28, y), dusk = Math.exp(-((y - .02) ** 2) / .022), night = 1 - smooth(-.16, .06, y);
  const zen = mix3(mix3([.006, .010, .034], [.075, .22, .62], day), [.13, .13, .36], dusk * .6), hor = mix3(mix3([.018, .028, .075], [.50, .70, .92], day), [.98, .40, .24], dusk * .72);
  const up = y > -.02, l = up ? sun : norm([-sun[0], -sun[1], sun[2]]), pw = up ? smooth(-.02, .16, y) * 4 : smooth(.02, .2, l[1]) * .2, lc = (up ? mix3([1, .40, .15], [1, .93, .80], smooth(.02, .42, y)) : [.48, .62, 1]).map(v => v * pw);
  env = { sun, l, lc, zen, hor, glow: mix3([1.5, .55, .22], [1, .9, .7], smooth(.05, .5, y)).map(v => v * smooth(-.2, .05, y)), night, day }; wxSky(); hollowSky(); oddSky(); moveSky();
}

// ---------- shadows ----------
const casc = [0, 1, 2].map(i => ({ at: -99, m: null, R: 1, c: [0, 0], ax: null })), every = [1, 2, 5]; let frame = 0;
const DR = 170;
function fitCascade(c, i) {
  c.R = [13, 42, clamp(radius * 16 + 6, 70, 190)][i]; const z = env.l, x = norm(cross([0, 0, 1], z)), y = cross(z, x), f = viewF(), k = [.55, .5, .15][i] * c.R, p = cam.map((v, j) => v + f[j] * k), tx = 2 * c.R / shSize;
  const cx = Math.floor(dot(x, p) / tx) * tx, cy = Math.floor(dot(y, p) / tx) * tx, cz = dot(z, p), a = 1 / c.R, d = -1 / DR; c.c = [cx, cy, cz]; c.ax = [x, y, z]; c.at = frame;
  c.m = [x[0] * a, y[0] * a, z[0] * d, 0, x[1] * a, y[1] * a, z[1] * d, 0, x[2] * a, y[2] * a, z[2] * d, 0, -cx * a, -cy * a, -cz * d, 1];
}
const relM = m => { const o = Array.from(m); for (let r = 0; r < 3; r++) o[12 + r] += m[r] * cam[0] + m[4 + r] * cam[1] + m[8 + r] * cam[2]; return o; };
function drawShadows() {
  gl.viewport(0, 0, shSize, shSize); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.2, 2);
  if (!cfg.sh || env.lc[0] + env.lc[2] < .002) { gl.disable(gl.POLYGON_OFFSET_FILL); return; }
  casc.forEach((c, i) => {
    if (frame - c.at < every[i] * (cfg.sh < 2 ? 2 : 1) || (i === 2 && frame % 5 !== 1 && c.at > 0)) return; fitCascade(c, i); const vp = F32(relM(c.m)); gl.bindFramebuffer(gl.FRAMEBUFFER, shFbo[i]); gl.clear(gl.DEPTH_BUFFER_BIT);
    use(PR.depth, { uVP: vp, uCam: cam, uTime: now }); const D = PR.depth.u;
    for (const k of chunks.values()) { if (!k.n) continue; const h = (k.hi - k.lo) / 2, m = [k.x * 16 + 8, k.lo + h, k.z * 16 + 8]; let ok = true; for (let a = 0; a < 2 && ok; a++) { const v = c.ax[a]; if (Math.abs(dot(v, m) - c.c[a]) > c.R + 8 * (Math.abs(v[0]) + Math.abs(v[2])) + h * Math.abs(v[1])) ok = false; } if (!ok) continue;
      D.uOff([k.x * 16 - cam[0], -cam[1], k.z * 16 - cam[2]]); gl.bindVertexArray(k.vao); const [d, l, cu] = k.n;
      if (i === 2) { D.uCut(0); DE(l + cu, gl.UNSIGNED_INT, d * 4); } else { D.uCut(0); if (l) { const s = env.l; see[0] = s[0] < .02; see[1] = s[0] > -.02; see[2] = s[1] > -.02; see[3] = s[2] > -.02; see[4] = s[2] < .02; see[5] = s[1] < .02; drawSides(k.nf[1], d / 6); } if (cu) { D.uCut(1); DE(cu, gl.UNSIGNED_INT, (d + l) * 4); } if (!i && cfg.sh > 1 && k.n[4]) { D.uCut(1); DE(k.n[4], gl.UNSIGNED_INT, (d + l + cu + k.n[3]) * 4); } } }
    if (i < 2 && nInst) { use(PR.bodyDepth, { uVP: vp, uOff: [0, 0, 0] }); gl.bindVertexArray(body.vao); gl.drawElementsInstanced(gl.TRIANGLES, body.n, gl.UNSIGNED_SHORT, 0, nInst); }
  });
  gl.disable(gl.POLYGON_OFFSET_FILL);
}

// ---------- frame ----------
// draws the solid sides of a chunk that point the right way, joining neighbouring groups into one call. see: one yes or no for each group
const see = [true, true, true, true, true, true];
function drawSides(N, at) { for (let i = 0; i < 6;) { if (!see[i]) { at += N[i++]; continue; } let n = 0; while (i < 6 && (see[i] || N[i] < 70 && (!N[i] || i < 5 && see[i + 1]))) n += N[i++]; if (n) DE(n * 6, gl.UNSIGNED_INT, at * 24); at += n; } }
function facing(c) { const x = c.x * 16 - cam[0], z = c.z * 16 - cam[2]; see[0] = x + 16 > 0; see[1] = x < 0; see[2] = cam[1] > c.lo; see[3] = z < 0; see[4] = z + 16 > 0; see[5] = cam[1] < c.hi; }
function render() {
  tris = calls = 0; const beams = cfg.beams && cfg.sh && hdr; targets(); const W = T.w, H = T.h, f = viewF(), r = [Math.cos(vYaw), 0, -Math.sin(vYaw)], u = cross(r, f), fov = (fovN += ((keys.KeyZ && playing ? 22 : opt.fov + (keys.ShiftLeft && !P.fly && playing ? 6 : 0) - draw * 8) - fovN) * Math.min(1, dt * 12)) * Math.PI / 180, ty = Math.tan(fov / 2) * (W < H ? 1.15 : 1) * (W / H > 1.9 ? .88 : 1), tx = ty * W / H; mobSide = tx * 1.1 + .1;
  const V = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, 0, 0, 0, 1], A = (FARP + NEAR) / (NEAR - FARP), B = 2 * FARP * NEAR / (NEAR - FARP), Pm = [1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, 0, 0, A, -1, 0, 0, B, 0], VP = F32(mul(Pm, V)); VPm = VP; const sd = dot(env.sun, f), sunS = sd > .05 ? [dot(env.sun, r) / sd / tx * .5 + .5, dot(env.sun, u) / sd / ty * .5 + .5, smooth(1.5, .9, Math.max(Math.abs(dot(env.sun, r) / sd / tx), Math.abs(dot(env.sun, u) / sd / ty))) * smooth(-.02, .08, env.sun[1])] : [0, 0, 0];
  const Vi = [r[0], r[1], r[2], 0, u[0], u[1], u[2], 0, -f[0], -f[1], -f[2], 0, 0, 0, 0, 1], Pi = [tx, 0, 0, 0, 0, ty, 0, 0, 0, 0, 0, 1 / B, 0, 0, -1, A / B], IVP = F32(mul(Vi, Pi));
  const lc = lightAt(...cam), under = block(...cam.map(Math.floor)) === 12 && cam[1] % 1 < (block(Math.floor(cam[0]), Math.floor(cam[1]) + 1, Math.floor(cam[2])) === 12 ? 2 : .88) ? 1 : 0; const ea = 1 - Math.exp(-dt * 2.2); eye += (Math.max(lc[0], under ? .7 : 0) - eye) * ea;
  expo += (mix(2.3, 1, eye * mix(.12, 1, env.day)) * mix(1, .75, Math.max(lc[1], lc[2]) * (1 - eye * env.day)) - expo) * ea;
  // moving lamps: held light, nearest glowing creatures
  pl = []; const L1 = (p, w, c, m) => pl.length < 6 && pl.push({ x: p[0], y: p[1], z: p[2], w, c: c.map(v => v * m), fx: 1 }), wl = weapon();
  if (playing) { if (beam) { L1(beam.b, 11, beam.c, 3); L1(beam.a, 9, beam.c, 2); } for (const s of shots) L1(s.p, 9, s.k === 'comet' ? [1, .45, .16] : [.35, .8, 1], 3); for (const f of fx) if (f.k === 'burst' || f.k === 'wave' || f.k === 'bolt') L1(f.p || f.b, 10, f.c, 2.6 * (1 - f.t / f.l)); if (wl) L1([eyeP[0] + r[0] * .35 + aimV[0] * .8, eyeP[1] - .15, eyeP[2] + r[2] * .35 + aimV[2] * .8], 6.5, wl.lc, .7 + draw + P.swing * .9); }
  const held = BLOCKS[S.bar[sel]]; if (P.ride && env.night > .15) { const d = dirOf(P.rideH, 0); pl.unshift({ x: P.pos[0] + d[0] * 2.6, y: P.pos[1] + 1, z: P.pos[2] + d[2] * 2.6, w: 13, c: BLOCKS[P.ride].ride.c[2].map(v => .5 + v * 1.6) }); } else if (playing && held && held.e && has(S.bar[sel])) pl.unshift({ x: eyeP[0] + r[0] * .3, y: eyeP[1] - .1, z: eyeP[2] + r[2] * .3, w: 11, c: held.e.map(v => (v / 15) ** 2 * 2.1) });
  for (const m of mobs.filter(m => m.k === 'tumble' || m.k === 'jelly' || m.k === 'hound').sort((a, b) => Math.hypot(a.p[0] - cam[0], a.p[2] - cam[2]) - Math.hypot(b.p[0] - cam[0], b.p[2] - cam[2])).slice(0, 5)) if (pl.length < 6) pl.push({ x: m.p[0] + Math.sin(m.yaw) * .4, y: m.p[1] + 1.1, z: m.p[2] + Math.cos(m.yaw) * .4, w: m.tame ? 10 : 5.5, c: [1, .62, .26].map(v => v * (m.tame ? 2 : .9)) });
  pl.length = Math.min(6, pl.length); const PL = new Float32Array(24), PC = new Float32Array(18); pl.forEach((p, i) => { PL.set([p.x - cam[0], p.y - cam[1], p.z - cam[2], p.w], i * 4); PC.set(p.c, i * 3); });
  drawBodies(env.night); const mobN = nInst; gl.bindBuffer(gl.ARRAY_BUFFER, body.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst, 0, nInst * 20); drawShadows();
  const SM = new Float32Array(48); casc.forEach((c, i) => c.m && SM.set(relM(c.m), i * 16));
  if (cfg.rt) feedRays();
  if (cfg.clouds) { const sl = 1 / Math.max(env.l[1], .15), o = [cam[0] + env.l[0] * sl * (170 - cam[1]), cam[2] + env.l[2] * sl * (170 - cam[1])];
    if (!clT) { clT = gl.createTexture(); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, clT); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 256, 256); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); clF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, clF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, clT, 0); clAt = -1e9; }
    if (now - clAt > .1 || Math.hypot(o[0] - clO[0], o[1] - clO[1]) > 24) { clAt = now; clO = o; gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, clF); gl.viewport(0, 0, 256, 256); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(emptyVao); use(PR.cloudMap, { uTime: now, uClO: clO }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, clT); gl.enable(gl.DEPTH_TEST); } }
  const E = { uSun: env.sun, uLight: env.l, uLightC: env.lc, uZen: env.zen, uHor: env.hor, uGlow: env.glow, uCam: cam, uTime: now, uNight: env.night, uFar: under ? 60 : radius * 16 - 4, uEye: eye, uSM: SM, uSR: casc.map(c => c.R), uTexel: 1 / shSize, uDepth: 2 * DR, uPL: PL, uPC: PC, uPN: pl.length, uVO: [((cam[0] % 128) + 128) % 128, cam[1], ((cam[2] % 128) + 128) % 128], uFrame: frame % 4096, uClO: clO, uVP: VP, uIVP: IVP, uUnder: under, uRes: [W, H] };
  // only chunks the camera can see, nearest first
  const pn = [[f, 0], [norm(f.map((v, i) => v * tx + r[i])), 0], [norm(f.map((v, i) => v * tx - r[i])), 0], [norm(f.map((v, i) => v * ty + u[i])), 0], [norm(f.map((v, i) => v * ty - u[i])), 0]], vis = [];
  for (const c of chunks.values()) { if (!c.n) continue; const h = (c.hi - c.lo) / 2, m = [c.x * 16 + 8 - cam[0], c.lo + h - cam[1], c.z * 16 + 8 - cam[2]]; if (Math.hypot(m[0], m[2]) > radius * 16 + 16) continue; if (pn.every(([n]) => dot(n, m) > -(8.2 * (Math.abs(n[0]) + Math.abs(n[2])) + (h + .2) * Math.abs(n[1])))) { c.d = m[0] * m[0] + m[2] * m[2]; vis.push(c); } }
  const ccx = Math.floor(cam[0]) >> 4, ccz = Math.floor(cam[2]) >> 4; for (const c of vis) c.o = Math.abs(c.x - ccx) + Math.abs(c.z - ccz); vis.sort((a, b) => a.o - b.o || a.d - b.d);
  // hills hide what is behind them: walk outward keeping the skyline in 128 directions, and drop chunks wholly below it
  if (lc[0] > 0 && !under) { hz.fill(-1e9); let n = 0; for (const c of vis) { const x0 = c.x * 16 - cam[0], z0 = c.z * 16 - cam[2], nx = Math.max(x0, 0, -x0 - 16), nz = Math.max(z0, 0, -z0 - 16), dn = Math.hypot(nx, nz);
    if (dn < 1) { vis[n++] = c; continue; } const df = Math.hypot(Math.max(Math.abs(x0), Math.abs(x0 + 16)), Math.max(Math.abs(z0), Math.abs(z0 + 16))), mid = Math.atan2(z0 + 8, x0 + 8); let a0 = 0, a1 = 0; for (let i = 0; i < 4; i++) { let a = Math.atan2(z0 + (i & 1) * 16, x0 + (i >> 1) * 16) - mid; if (a > Math.PI) a -= 6.283185; else if (a < -Math.PI) a += 6.283185; if (a < a0) a0 = a; if (a > a1) a1 = a; }
    const s = HB / 6.283185, b0 = (mid + a0) * s, b1 = (mid + a1) * s, th = c.hi + .2 - cam[1], top = th > 0 ? th / dn : th / df; let hid = true; for (let i = Math.floor(b0); i <= Math.floor(b1) && hid; i++) if (top >= hz[i & HB - 1]) hid = false; if (!hid) vis[n++] = c;
    const H = c.fl - .1 - cam[1], q = H < 0 ? H / dn : H / df; for (let i = Math.ceil(b0); i < Math.floor(b1); i++) if (q > hz[i & HB - 1]) hz[i & HB - 1] = q; } vis.length = n; }
  stats.vis = vis.length;
  const wet = vis.some(c => c.n[3]), direct = !wet && T.flat, fbS = direct ? T.res : T.ms;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbS); gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); gl.enable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL);
  const off = c => [c.x * 16 - cam[0], -cam[1], c.z * 16 - cam[2]];
  use(PR.terrain, { ...E, uCut: 0 }); for (const c of vis) { if (!(c.n[0] + c.n[1])) continue; PR.terrain.u.uOff(off(c)); gl.bindVertexArray(c.vao); facing(c); if (c.n[0] && !(eye > .85 && c.d > 2300)) { const h = (c.dhi - c.dlo) / 2, m = [c.x * 16 + 8 - cam[0], c.dlo + h - cam[1], c.z * 16 + 8 - cam[2]]; if (pn.every(([n]) => dot(n, m) > -(8.2 * (Math.abs(n[0]) + Math.abs(n[2])) + (h + .2) * Math.abs(n[1])))) drawSides(c.nf[0], 0); } drawSides(c.nf[1], c.n[0] / 6); }
  PR.terrain.u.uCut(1); for (const c of vis) { if (!c.n[2]) continue; PR.terrain.u.uOff(off(c)); gl.bindVertexArray(c.vao); DE(c.n[2], gl.UNSIGNED_INT, (c.n[0] + c.n[1]) * 4); }
  const gd = Math.min(radius * 16, 30 + radius * 5) ** 2; for (const c of vis) if (c.n[4] && c.d < gd) { PR.terrain.u.uOff(off(c)); gl.bindVertexArray(c.vao); DE(c.n[4], gl.UNSIGNED_INT, (c.n[0] + c.n[1] + c.n[2] + c.n[3]) * 4); }
  gl.disable(gl.CULL_FACE);
  { if (started && !camMode) nInst = worldN; const mobN = nInst; if (playing && opt.held && !hideHud) drawHeld(); drawFx(); gl.bindBuffer(gl.ARRAY_BUFFER, body.ib); gl.bufferSubData(gl.ARRAY_BUFFER, mobN * 80, inst, mobN * 20, (nInst - mobN) * 20); }
  if (nInst) { use(PR.body, { ...E, uOff: [0, 0, 0] }); gl.bindVertexArray(body.vao); gl.drawElementsInstanced(gl.TRIANGLES, body.n, gl.UNSIGNED_SHORT, 0, nInst); }
  drawCubes(E);
  gl.bindVertexArray(emptyVao);
  if (dig && target && playing && cfg.parts) { gl.enable(gl.CULL_FACE); gl.disable(gl.CULL_FACE); const b = BLOCKS[target.b]; if (b.k !== 2) { use(PR.crack, { uVP: VP, uOff: target.p.map((v, i) => v - cam[i]), uP: clamp(dig.t / digTime(target.b), 0, 1), uTime: now, uCol: b.e ? b.e.map(v => v / 12) : [1, .42, .12] }); gl.drawArrays(gl.TRIANGLES, 0, 36); } }
  if (target && playing && opt.outline && !weapon()) { use(PR.line, { uVP: VP, uOff: target.p.map((v, i) => v - cam[i]), uCol: [.09, .03, .1] }); gl.drawArrays(gl.LINES, 0, 24); }
  gl.depthMask(false); use(PR.sky, E); gl.disable(gl.DEPTH_TEST); gl.enable(gl.DEPTH_TEST); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
  const blit = m => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.res); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, m, gl.NEAREST); };
  const needZ = wet || under || beams || T.hist || (cfg.flare && sunS[2] > .01), toss = () => gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
  if (!direct) { blit(gl.COLOR_BUFFER_BIT); if (needZ) blit(gl.DEPTH_BUFFER_BIT); if (!wet) toss(); }
  if (wet) { gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); use(PR.water, E); for (let i = vis.length - 1; i >= 0; i--) { const c = vis[i]; if (!c.n[3]) continue; PR.water.u.uOff(off(c)); gl.bindVertexArray(c.vao); DE(c.n[3], gl.UNSIGNED_INT, (c.n[0] + c.n[1] + c.n[2]) * 4); } blit(gl.COLOR_BUFFER_BIT); toss(); }
  // light beams, bloom, final grade
  gl.bindVertexArray(emptyVao); gl.disable(gl.DEPTH_TEST); const tri = (fb, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); }, src = t => { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, t); };
  let scene = T.scene;
  if (T.hist) { const [a, b] = T.hist; T.hist = [b, a]; const mv = prevCam ? sub(cam, prevCam) : [0, 0, 0], pv = prevVP || VP, M = Float32Array.from(pv); for (let i = 0; i < 4; i++) M[12 + i] = pv[12 + i] + pv[i] * mv[0] + pv[4 + i] * mv[1] + pv[8 + i] * mv[2]; src(T.scene); gl.activeTexture(gl.TEXTURE11); gl.bindTexture(gl.TEXTURE_2D, a.t); use(PR.settle, { uIVP: IVP, uPVP: M, uMove: mv }); tri(b.f, W, H); scene = b.t; prevVP = VP; prevCam = [...cam]; }
  if (beams) { src(null); use(PR.beams, E); tri(T.bf0, T.bw, T.bh); src(T.b0); use(PR.beamBlur, {}); tri(T.bf1, T.bw, T.bh); }
  let s = { t: scene, w: W, h: H }; if (cfg.bloom) T.mips.forEach((m, i) => { src(s.t); use(PR.down, { uPx: [.5 / s.w * 2, .5 / s.h * 2], uFirst: i ? 0 : 1 }); tri(m.f, m.w, m.h); s = m; });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = cfg.bloom ? T.mips.length - 1 : 0; i > 0; i--) { const m = T.mips[i], d = T.mips[i - 1]; src(m.t); use(PR.up, { uPx: [1 / m.w, 1 / m.h] }); tri(d.f, d.w, d.h); } gl.disable(gl.BLEND);
  src(scene); use(PR.final, { ...E, uSharp: cfg.plain ? 0 : T.w < canvas.width ? .7 : .3, uExp: expo * opt.bright / 100, uSunS: cfg.flare ? sunS : [0, 0, 0], uAsp: W / H, uHurt: Math.max(P.hurt, S.mode === 'wander' && S.glow < 30 && playing ? .35 + .15 * Math.sin(now * 4) : 0), uBeamOn: beams ? 1 : 0, uBloomK: cfg.bloom / 10, uVib: opt.vib / 100, uVig: opt.vig ? 1 : 0, uWat: [.012, .11, .13].map((v, i) => v * mix(.05, 1, env.day) + env.lc[i] * .004) }); tri(null, canvas.width, canvas.height);
}

// ---------- sound (all made in code) ----------
let ac, master; function sound(k, h = 1) {
  if (!opt.v || !playing) return; try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); } catch { return; } master.gain.value = opt.v / 14; const t = ac.currentTime;
  const noise = (d, f, v, q = 1) => { const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; l.type = 'bandpass'; l.frequency.value = f * (.85 + Math.random() * .3); l.Q.value = q; g.gain.value = v; s.connect(l).connect(g).connect(master); s.start(); };
  const tone = (f, f2, d, v, w = 'sine', at = 0) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = w; o.frequency.setValueAtTime(f, t + at); o.frequency.exponentialRampToValueAtTime(f2, t + at + d); g.gain.setValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.001, t + at + d); o.connect(g).connect(master); o.start(t + at); o.stop(t + at + d); };
  ({ swish: () => noise(.18, 1700, .9, .6), bow: () => { tone(420, 110, .16, .4, 'triangle'); noise(.25, 1200, .5); }, zap: () => { noise(.28, 3200, 1.3, .4); tone(1200, 90, .25, .25, 'sawtooth'); }, boom: () => { noise(.5, 180, 3, .5); tone(120, 35, .4, .9); }, slam: () => { noise(.6, 120, 4, .5); tone(95, 28, .55, 1.2); }, ray: () => tone(660 + Math.random() * 60, 640, .12, .12, 'sawtooth'), dig: () => { noise(.16, h > 1 ? 1500 : 600, 1.4); tone(h > 1 ? 240 : 140, 70, .1, .4); }, tick: () => noise(.06, h > 1 ? 1900 : 700, .6), place: () => { noise(.07, 900, .8); tone(210, 130, .09, .5); }, step: () => noise(.07, 420, .35), splash: () => noise(.4, 800, 1.2, .5), hit: () => { tone(320, 90, .2, .4, 'triangle'); }, hurt: () => { tone(190, 60, .35, .6, 'triangle'); noise(.2, 300, .8); }, chirp: () => { tone(620, 980, .09, .3); tone(880, 700, .12, .3, 'sine', .1); }, make: () => [523, 659, 784].forEach((f, i) => tone(f, f, .22, .25, 'sine', i * .07)) })[k]();
}

// ---------- loop, with automatic smoothness control ----------
const stats = { vis: 0, ms: 16, cpu: 0, low: 0 }, hist = new Float32Array(180); let last = 0, acc = 0, cnt = 0, good = 0, cool = 2, hudT = 0, ceilS = 1, refresh = 60, hi = 0, fence = null, rafLast = 0; const gaps = [];
const wantFps = () => Math.min(+opt.goalFps, refresh, opt.cap > 0 ? +opt.cap : 999);
function adapt(ms) {     // keeps the chosen frame rate by lowering sharpness first, then the preset
  acc += ms; cnt++; if (acc < 700) return; const m = acc / cnt, T0 = 1000 / wantFps(); acc = cnt = 0; if (cfg.rt) { slow = m > 1500 ? slow + 1 : 0; if (slow > 3) { slow = 0; usePreset('Balanced'); toast('Meltdown was too much for this machine, so it is back on Balanced', 6); } return; } if (!opt.auto || (cool -= .7) > 0) return;
  if (m > T0 * 1.17) { good = 0; cool = 1.4; if (scale > .87) { scale = Math.max(.85, scale - .075); ceilS = scale + .05; } else if (lowered < ORDER.length - 1 && ORDER.indexOf(base()) - lowered > 1) { lowered++; const p = PRESETS[ORDER[ORDER.indexOf(base()) - lowered]]; cfg = { ...opt, ...p, tex: cfg.tex, pixel: cfg.pixel, r: Math.min(cfg.r, p.r) }; scale = 1; ceilS = 1; cool = 3; applyGfx(); toast('Lowered the graphics to keep it smooth', 2.5); } else if (cfg.r > 4 && m > T0 * 1.4) { cfg.r--; applyGfx(); } else if (coarse && scale > .72) { scale -= .1; ceilS = scale + .05; } }
  else if (m < T0 * 1.05 && scale < 1 && ++good > 8) { good = 0; if (scale + .1 <= ceilS + .001 || Math.random() < .15) scale = Math.min(1, scale + .1); }
}
let slow = 0; const usePreset = n => { Object.assign(opt, PRESETS[n], { preset: n }); useOpt(true); }; let lowered = 0; const base = () => { if (PRESETS[opt.preset]) return opt.preset; return opt.plain ? 'Simple' : opt.rt ? 'Meltdown' : ['Fast', 'Fast', 'Balanced', 'Beautiful', 'Ultra'][opt.sh]; };
// The screen's own beat always gets a frame. Limits above the screen rate add frames in between, a few more
// each quarter second for as long as the beat stays on time. The moment it slips, they are cut back.
const extra = () => opt.cap === 'max' || (opt.cap !== 'screen' && +opt.cap > refresh + 2); let perBeat = 1, roof = 99, roofT = 0, pumping = false, beatAt = 0, sent = 0, beats = 0, beatSum = 0;
const pump = new MessageChannel(); pump.port1.onmessage = () => {
  if (!extra() || !playing || document.hidden || perBeat <= 1) { pumping = false; return; }
  const t = performance.now(), gap = 1000 / refresh; if (sent < perBeat && t >= beatAt + gap * sent / perBeat && t < beatAt + gap * .9) { sent++; tick(t); } pump.port2.postMessage(0);
};
function pace(g) {
  if (g < 200) { beatSum += g; beats++; } if (beatSum < 250) return; const late = beatSum / beats / (1000 / refresh); beats = beatSum = 0; roofT -= .25; if (roofT < 0) roof = 99;
  const top = opt.cap === 'max' ? 16 : opt.cap / refresh; if (late > 1.12) { if (perBeat > 1) { roof = Math.max(1, perBeat * .85); roofT = 8; } perBeat = Math.max(1, perBeat * .6); } else perBeat = Math.min(top, roof, perBeat * 1.12 + .1);
}
function beat(t) {
  requestAnimationFrame(beat); const g = t - rafLast; rafLast = t; if (g > 2 && g < 40) { gaps.push(g); if (gaps.length > 90) { gaps.sort((a, b) => a - b); const f = 1000 / gaps[20]; refresh = [60, 75, 90, 100, 120, 144, 165, 180, 240, 360].reduce((a, b) => Math.abs(b - f) < Math.abs(a - f) ? b : a); gaps.length = 0; } }
  beatAt = performance.now(); if (!playing && t - last < 30) return; if (extra() && playing) { pace(g); sent = 1; tick(beatAt); if (!pumping && perBeat > 1) { pumping = true; pump.port2.postMessage(0); } return; } perBeat = 1; if (opt.cap !== 'screen' && t - last < 1000 / opt.cap - 2) return; tick(t);
}
function tick(t) {
  const raw = t - last; last = t; if (raw > 400 || raw <= 0) return; if (document.hidden) return; const c0 = performance.now(); hist[hi = (hi + 1) % hist.length] = raw; if (idle) adapt(raw); dt = Math.min(raw / 1000, .05); now += dt; frame++;
  for (let n = 0; incoming.length && (!n || (n < 8 && performance.now() - c0 < 3)); n++) { const m = incoming.shift(); applyMeshes(m.ms, m.seq); }
  if (spawn) {
    const bx = Math.floor(P.pos[0]) >> 4, bz = Math.floor(P.pos[2]) >> 4;
    if (!viewAt || viewAt[0] !== bx || viewAt[1] !== bz) { viewAt = [bx, bz]; idle = false; worker.postMessage({ t: 'view', x: bx, z: bz, r: radius }); for (const [k, c] of chunks) if (Math.max(Math.abs(c.x - bx), Math.abs(c.z - bz)) > radius + 2) { freeChunk(c); chunks.delete(k); } }
    if ((playing || NET) && !frozen && !guest()) S.time += dt / (opt.day * 60); if (TUT) S.time = Math.min(S.time, .42);
    if (playing) { for (const [k, a, d] of [['ArrowLeft', 'yaw', 1], ['ArrowRight', 'yaw', -1], ['ArrowUp', 'pitch', 1], ['ArrowDown', 'pitch', -1]]) if (keys[k]) P[a] += d * dt * 2; P.pitch = clamp(P.pitch, -1.55, 1.55); stepPlayer(); eyeP = [P.pos[0], P.pos[1] + 1.6 + (P.fly ? 0 : Math.abs(Math.sin(P.bob)) * .035 * opt.bob), P.pos[2]]; lookFrom(); if (shake > 0) cam = cam.map(v => v + (Math.random() - .5) * .11 * shake * calm * opt.shake / 100); }
    else if (!started) { P.yaw = .75 + Math.sin(now * .05) * .5; P.pitch = -.16; const d = 15; cam = [P.pos[0] + Math.sin(P.yaw) * d, P.pos[1] + 9.5, P.pos[2] + Math.cos(P.yaw) * d]; vYaw = P.yaw; vPitch = P.pitch; const f = viewF(), clear = () => { for (let k = 0; k < 9; k++) for (const w of [-1.5, 0, 1.5]) if (solid(...cam.map((v, i) => Math.floor(v + f[i] * k + (i === 1 ? w : 0))))) return false; return true; }; let up = 0; while (up < 34 && !clear()) { cam[1]++; up++; } lift = lift < 0 ? up : mix(lift, up, .03); cam[1] += lift - up; }
    stepOdd(); sky(); stepHollow(); stepMobs(env.night); stepMoves(); nearFolk(); stepBooks(); stepBolts(); P.inv = Math.max(0, (P.inv || 0) - dt); P.dash = Math.max(0, (P.dash || 0) - dt); P.wave = Math.max(0, (P.wave || 0) - dt); chop = mining ? (chop - dt * 2.5 + 1) % 1 || .999 : chop > .04 ? Math.max(0, chop - dt * 3.4) : 0; if (!mining && chop > 0) P.swing = Math.max(P.swing, chop), chop = 0; P.hurt = Math.max(0, P.hurt - dt * 1.6); P.swing = Math.max(0, P.swing - dt * 3.1);
    if (playing) act(); stepWeapons(); gl0 = gl0.map((v, i) => Math.abs(cam[i] - v) > 150 ? cam[i] : mix(v, cam[i], dt * .02)); render(); overlay();
  }
  stats.cpu = mix(stats.cpu, performance.now() - c0, .05); stats.ms = mix(stats.ms, raw, .08);
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on');
  if ((hudT -= dt) < 0) { hudT = .25; const h = (6 + S.time % 1 / .62 * 12), hh = S.time % 1 < .62 ? h : (18 + (S.time % 1 - .62) / .38 * 12) % 24; $('fps').textContent = `${Math.round(1000 / stats.ms)} fps`; $('clock').textContent = `${String(Math.floor(hh)).padStart(2, '0')}:${String(Math.floor(hh % 1 * 60)).padStart(2, '0')}`; $('dial').style.setProperty('--t', hh / 24 * 360 - 180 + 'deg'); $('dial').classList.toggle('night', env.night > .5); $('kills').textContent = S.kills; $('shield').textContent = Math.round(shieldOf() * 100) + '%'; $('shieldBox').hidden = !shieldOf(); $('glim').textContent = S.inv[40] || 0; if (playing) { goals(); quietGoal(); } $('glow').style.setProperty('--h', clamp(S.glow, 0, 100) + '%'); $('glowN').textContent = Math.ceil(clamp(S.glow, 0, 100)); $('glow').classList.toggle('low', S.glow < 30);
    if (playing && S.mode === 'wander') { P.safe += .25; const l = lightAt(...cam); if (P.safe > 6 && Math.max(l[1], l[2], l[3], l[0] * env.day) > .4) S.glow = Math.min(100, S.glow + .6); if (env.night > .6 && !S.warned) { S.warned = true; toast('Night. Shades avoid lamps, so stay near a light.', 5); } } }
}
// where the picture is taken from: your eyes, over your shoulder, or in front looking back
function lookFrom() {
  const v = Math.hypot(P.vel[0], P.vel[2]); P.go = (P.go || 0) + (clamp(v / 4.5, 0, 1.25) * (P.ground || P.wet ? 1 : .3) - (P.go || 0)) * Math.min(1, dt * 9); if (P.fly) P.go *= .9;
  const d = dirOf(P.yaw, P.pitch), want = v > .6 ? Math.atan2(P.vel[0], P.vel[2]) : P.face ?? P.yaw + Math.PI, look = P.yaw + Math.PI, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); let turn = wrap(want - look); if (Math.abs(turn) > 1.9) turn = wrap(turn + Math.PI); turn = clamp(turn, -.9, .9) * (mining || P.swing > 0 ? 0 : 1); P.face = (P.face ?? look) + wrap(look + turn - (P.face ?? look)) * Math.min(1, dt * 11);
  const lx = wrap(P.yaw - lastLook[0]), ly = P.pitch - lastLook[1]; lastLook = [P.yaw, P.pitch]; swayX = [mix(swayX[0], clamp(lx * .5, -.05, .05), Math.min(1, dt * 10)), mix(swayX[1], clamp(-ly * .5, -.05, .05), Math.min(1, dt * 10))];
  if (!camMode) { vYaw = P.yaw; vPitch = P.pitch; aimV = d; cam = [...eyeP]; camD = 0; return; }
  const back = camMode === 1 ? d.map(q => -q) : d, r = [Math.cos(P.yaw), 0, -Math.sin(P.yaw)], sh = camMode === 1 ? .55 : 0; let m = P.morph ? Math.max(9, +opt.camDist) : +opt.camDist; for (let i = 1; i <= 24; i++) { const t = m * i / 24, k = Math.min(1, t); if ([0, .25, -.25].some(o => solid(...eyeP.map((q, j) => Math.floor(q + back[j] * t + r[j] * (sh * k + o) + (j === 1 ? .25 * k + o : 0)))))) { m = Math.max(.35, t - .3); break; } } camD = m < camD ? m : mix(camD, m, Math.min(1, dt * 8)); const k = Math.min(1, camD); cam = eyeP.map((q, j) => q + back[j] * camD + r[j] * sh * k + (j === 1 ? .25 * k : 0));
  if (camMode === 2) { vYaw = P.yaw + Math.PI; vPitch = -P.pitch; aimV = d; return; } vYaw = P.yaw; vPitch = P.pitch; let e = 40; for (let i = Math.ceil(camD * 5); i < 200; i++) if (solid(...cam.map((q, j) => Math.floor(q + d[j] * i * .2)))) { e = i * .2; break; } aimV = norm(sub(cam.map((q, j) => q + d[j] * Math.max(e, camD + 2)), eyeP));
}
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 1;
function overlay() {      // floating numbers, cooldown, name banner, map
  for (const n of nums) { n.t += dt; const q = project([n.p[0] + n.x * n.t, n.p[1] + .4 + n.t * 1.3, n.p[2]]); n.e.style.transform = q ? `translate(${q[0] * innerWidth}px,${q[1] * innerHeight}px) translate(-50%,-50%) scale(${1 + Math.max(0, .15 - n.t) * 5})` : 'translate(-99px,-99px)'; n.e.style.opacity = clamp(3 - n.t * 3.6, 0, 1); if (n.t > .85) n.e.remove(); } nums = nums.filter(n => n.t <= .85);
  if (nameT > 0 && (nameT -= dt) <= 0) $('name').classList.remove('on'); const on = $('bar').children[sel], c = Math.round((heat > 0 ? heat : wcd / wmax) * 100); if (on && on._c !== c) { on._c = c; on.style.setProperty('--cd', c + '%'); }
  const K = playing && mobs.find(m => MOBS[m.k].boss); $('boss').hidden = !K; if (K) { const t = $('boss').firstChild, n = MOBS[K.k].n; if (t.textContent !== n) t.textContent = n; $('boss').style.setProperty('--v', clamp(K.hp / MOBS[K.k].hp, 0, 1) * 100 + '%'); } stepPvp(); stepCore(); stepRealm(); infoScreen(); nameTags(); if (NET) NET.names(); if (TUT) TUT.step(); if (playing && opt.map && frame % 6 === 0) drawMap();
}
const mapC = $('map'), mg = mapC.getContext('2d');
function chunkMap(c) { const m = document.createElement('canvas'); m.width = m.height = 16; const g = m.getContext('2d'), im = g.createImageData(16, 16); for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) { let y = Math.min(CH - 1, c.hi), b = 0; for (; y > 0; y--) { b = c.B[y << 8 | z << 4 | x]; if (b && BLOCKS[b].k !== 2) break; } const t = b === 12 ? [.03, .22, .34] : b && BLOCKS[b].tex ? art.avg[BLOCKS[b].tex[0]] : [0, 0, 0], e = b === 12 ? 1 : .62 + (y - 26) / 62 + (y & 1) * .05, i = (z * 16 + x) * 4; for (let k = 0; k < 3; k++) im.data[i + k] = Math.min(255, t[k] ** .4545 * 255 * e); im.data[i + 3] = 255; } g.putImageData(im, 0, 0); return m; }
function drawMap() {
  const N = mapC.width, h = N / 2, k = N / 84; mg.setTransform(1, 0, 0, 1, 0, 0); mg.fillStyle = '#1d1030'; mg.fillRect(0, 0, N, N); mg.imageSmoothingEnabled = false; mg.translate(h, h); mg.rotate(P.yaw); mg.scale(k, k); let made = 0;
  for (const c of chunks.values()) { const x = c.x * 16 - P.pos[0], z = c.z * 16 - P.pos[2]; if (!c.B || Math.hypot(x + 8, z + 8) > 72) continue; if (!c.map) { if (made++ > 3) continue; c.map = chunkMap(c); } mg.drawImage(c.map, x, z, 16.1, 16.1); }
  if (env.night > .1) { mg.fillStyle = `rgba(14,10,60,${env.night * .45})`; mg.fillRect(-90, -90, 180, 180); }
  for (const m of mobs) { mg.fillStyle = LIFE[m.k] ? '#ff5a5a' : m.tame ? '#ffe08a' : '#fff3e4'; mg.beginPath(); mg.arc(m.p[0] - P.pos[0], m.p[2] - P.pos[2], LIFE[m.k] ? 1.7 : 1.1, 0, 7); mg.fill(); }
  oddMap(mg); townMap(mg); if (NET) NET.map(mg);
  mg.setTransform(1, 0, 0, 1, h, h); mg.fillStyle = '#fff'; mg.strokeStyle = '#2a1838'; mg.lineWidth = 3; mg.beginPath(); mg.moveTo(0, -11); mg.lineTo(8, 9); mg.lineTo(0, 5); mg.lineTo(-8, 9); mg.closePath(); mg.stroke(); mg.fill(); $('dial').style.setProperty('--n', P.yaw + 'rad');
}
// a goal speaks up when it changes, then keeps to its title. Timed things (a raid, a delve, a party game) stay in full
let goalWas = '', goalAt = 0; function quietGoal() { const t = $('goalT').textContent, busy = typeof RAID !== 'undefined' && (RAID.on || DEL.on || PAR.on); if (t !== goalWas) { goalWas = t; goalAt = now; } $('goal').classList.toggle('quiet', !busy && now - goalAt > 9); }
function goals() { if (S.mode !== 'wander' || TUT) { $('goal').hidden = true; return; } const g = GOALS[S.goal]; $('goal').hidden = !g; if (!g) return; const v = Math.min(g[1](), g[2]); $('goalT').textContent = g[0]; $('goalN').textContent = `${v} of ${g[2]}`; $('goal').style.setProperty('--v', v / g[2] * 100 + '%'); if (v >= g[2]) { S.goal++; S.glow = 100; sound('make'); if (S.mode === 'wander') gain(40, 1); toast('Goal complete: +1 glimmer', 3); $('goal').classList.remove('won'); void $('goal').offsetWidth; $('goal').classList.add('won'); } }
let clT = null, clF = null, clO = [0, 0], clAt = -1e9; const HB = 128, hz = new Float32Array(HB); let prevVP = null, prevCam = null; let info = false, hideHud = false, lastText = 0; const TITLES = Object.fromEntries(Object.entries(MOBS).map(([k, m]) => [k, m.n]));
let gpu = 'hidden by the browser'; try { const e = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 60); } catch { }
function infoScreen() {
  const on = info && !hideHud; $('debug').hidden = !on; $('hud').classList.toggle('info', on); if (!on) return; if (now - lastText > .2) { lastText = now;
    const p = P.pos, b = p.map(Math.floor), l = lightAt(...cam), c = chunkAt(b[0], b[2]) || {}, a = ((-P.yaw * 180 / Math.PI) % 360 + 360) % 360, dir = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(a / 45) % 8], h = [...hist].filter(v => v > 0).sort((x, y) => y - x), low = 1000 / (h[Math.max(0, Math.floor(h.length * .01))] || 16), cnt1 = {}; for (const m of mobs) cnt1[m.k] = (cnt1[m.k] || 0) + 1;
    const near = [...mobs].map(m => [m, Math.hypot(m.p[0] - p[0], m.p[1] - p[1], m.p[2] - p[2])]).sort((x, y) => x[1] - y[1]).slice(0, 6), N = n => n > 1e6 ? (n / 1e6).toFixed(2) + ' million' : Math.round(n).toLocaleString('en');
    $('dbgL').textContent = [`${Math.round(1000 / stats.ms)} frames per second, slowest 1%: ${Math.round(low)}`, `Frame ${stats.ms.toFixed(1)} ms, processor ${stats.cpu.toFixed(1)} ms`, `Screen refresh about ${refresh} Hz, limit: ${opt.cap === 'max' ? 'none' : opt.cap === 'screen' ? 'match screen' : opt.cap}`, `Picture ${T ? T.w + ' x ' + T.h : ''} (${Math.round(scale * 100)}% sharpness)`, `Preset ${opt.preset}${lowered ? ', auto-lowered ' + lowered : ''}`, `Chunks ${stats.vis} drawn of ${chunks.size}, view ${radius}`, `Triangles ${N(tris)} in ${calls} draws`, `Pieces and sparks ${nInst}`, `Graphics: ${gpu}`].join('\n');
    $('dbgR').textContent = [`Position ${p.map(v => v.toFixed(2)).join('  ')}`, `Block ${b.join('  ')}, chunk ${b[0] >> 4} ${b[2] >> 4}`, `Facing ${dir} (${Math.round(a)}°)`, `Biome ${S.type !== 'normal' ? '(' + S.type + ') ' : ''}${BIOMES[c.bio] || '...'}`, `Light: sky ${Math.round(l[0] * 15)}, lamps ${Math.round(Math.max(l[1], l[2], l[3]) * 15)}`, `Speed ${Math.hypot(...P.vel).toFixed(1)}${P.fly ? ' flying' : P.ground ? ' on ground' : ''}`, `World seed ${S.seed}`, target ? `Looking at ${BLOCKS[target.b].n} (${target.p.join(' ')})` : 'Looking at nothing close', '', `Creatures ${mobs.length}: ${Object.entries(cnt1).map(([k, n]) => n + ' ' + TITLES[k]).join(', ') || 'none'}`, ...near.map(([m, d]) => `  ${TITLES[m.k]}${m.tame ? ' (friend)' : ''}, ${d.toFixed(0)} blocks away${LIFE[m.k] ? `, health ${Math.max(0, m.hp).toFixed(0)}/${LIFE[m.k]}` : ''}`)].join('\n'); }
  const g = $('graph'), c = g.getContext('2d'), w = g.width, H = g.height; c.clearRect(0, 0, w, H); for (let i = 0; i < hist.length; i++) { const v = hist[(hi + 1 + i) % hist.length], q = Math.min(1, v / 50); c.fillStyle = v < 17.5 ? '#6fe3c4' : v < 34 ? '#ffc766' : '#ff6b6b'; c.fillRect(i * w / hist.length, H - q * H, w / hist.length + .5, q * H); } c.fillStyle = '#ffffff90'; c.fillRect(0, H - H / 3, w, 1);
}
const tags = []; function nameTags() { let n = 0; if ((opt.names || info) && playing && !hideHud) for (const m of mobs) { const d = Math.hypot(m.p[0] - cam[0], m.p[2] - cam[2]), q = d < 45 && project([m.p[0], m.p[1] + MOBS[m.k].H + .3, m.p[2]]); if (!q) continue; let e = tags[n]; if (!e) { e = tags[n] = el('em'); $('nums').append(e); } n++; const t = `${TITLES[m.k]}, ${Math.round(d)} away`; if (e.textContent !== t) e.textContent = t; e.className = LIFE[m.k] ? 'foe' : ''; e.style.transform = `translate(${q[0] * innerWidth}px,${q[1] * innerHeight}px) translate(-50%,-50%)`; } for (let i = 0; i < tags.length; i++) tags[i].hidden = i >= n; }
const full = () => { const d = document, on = d.fullscreenElement || d.webkitFullscreenElement; try { const p = on ? (d.exitFullscreen || d.webkitExitFullscreen).call(d) : (d.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen).call(d.documentElement); if (p && p.catch) p.catch(() => toast('This window does not allow full screen. Open the game in its own tab and try again.', 5)); } catch { toast('This browser does not allow full screen for games', 4); } };
document.addEventListener('fullscreenchange', () => { $('full').textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'; });
// ---------- digging ----------
// progress on a block is remembered for a while, a steady run on one material speeds up, and the right tool comes out by itself
const half = new Map(), SWINGS = { blade: 1, spear: 1, scythe: 1, hammer: 1 }; let handDig = false, holdT = 0, digRest = 0, run1 = { b: 0, n: 0, at: -9 };
const toolFor = id => STONE.has(id) ? 'pick' : WOODY.has(id) ? 'axe' : '';
function grabTool(id) { const k = toolFor(id), h = inHand(); if (!opt.grab || !k || (h && h[k])) return; let best = -1, v = 0; S.bar.forEach((q, i) => { if (q && has(q) && (BLOCKS[q][k] || 0) > v) { v = BLOCKS[q][k]; best = i; } }); if (best >= 0) pick(best); }
function mineTag(id, part) {
  const m = $('mine'), on = id > 0; if (m.hidden === on) m.hidden = !on; if (!on) return; const b = BLOCKS[id], lv = b.lv || 0, low = S.mode === 'wander' && lv > Math.max(level(), S.tool), t = low ? `Needs a ${TIERS[lv - 1].n.toLowerCase()} pick or better` : run1.n > 2 ? 'Good rhythm' : '';
  if (m._t !== id + t) { m._t = id + t; m.className = low ? 'low' : ''; m.firstChild.textContent = b.n; m.lastChild.textContent = t; } m.style.setProperty('--v', Math.min(100, part * 100) + '%');
}
function act() {
  if (P.morph) { mineTag(0); mining = 0; dig = null; target = ray(5.2); $('ring').setAttribute('stroke-dasharray', `${Math.round((1 - MORPH.cd2 / 3) * 100)} 100`); return morphAct(); }
  { const W = weapon(), t = mouse[0] && W && SWINGS[W.w] ? ray(5.2) : null; holdT = t && !foes().some(m => len(sub(m.p, P.pos)) < 8) ? holdT + dt : 0; handDig = holdT > .3 || (handDig && mouse[0] && !!W && !!SWINGS[W.w]); }
  if (weapon() && !handDig) { mineTag(0); mining = 0; target = ray(5.2); dig = null; $('ring').setAttribute('stroke-dasharray', `${Math.max(draw, heat) * 100} 100`); $('ring').style.stroke = hot1 ? '#ff5a4c' : ''; return; } $('ring').style.stroke = '';
  target = ray(5.2); if (mouse[0] && punch()) { mining = 0; dig = null; mineTag(0); return; } placeAt -= dt; if (mouse[1] && placeAt < 0) { placeAt = .24; useItem(); }
  mining = mouse[0] && target ? 1 : 0; const k = mining ? target.p.join() : '', put = () => { if (dig && dig.t > .05) { half.set(dig.k, [dig.t, now, dig.b]); if (half.size > 40) half.delete(half.keys().next().value); } };
  if (!mining) { put(); dig = null; mineTag(0); }
  else {
    if (!dig || dig.k !== k) { put(); const o = half.get(k); dig = { k, b: target.b, q: 1, t: o && o[2] === target.b && now - o[1] < 6 ? o[0] : 0 }; grabTool(target.b); }
    const b = BLOCKS[target.b], h = b.hard, q = 1 - chop, rhythm = run1.b === target.b && now - run1.at < 1.6 ? run1.n : 0; if (!rhythm) run1.n = 0;
    if ((digRest -= dt) <= 0) dig.t += dt;
    // chips fly and the block sounds at the moment the tool lands
    if (dig.q < .35 && q >= .35) { sound('tick', h); shake = Math.max(shake, Math.min(.16, .05 + h * .05)); if (cfg.parts) { const c = shades[target.b], at = eyeP.map((v, i) => v + aimV[i] * target.d); for (let i = 0; i < 5; i++) sparks.push({ p: at.map((v, k) => v + target.n[k] * .05 + (target.n[k] ? 0 : (Math.random() - .5) * .22)), v: target.n.map(v => v * 2.4 + (Math.random() - .5) * 3), s: .04 + Math.random() * .06, l: .55, c: c[Math.random() * c.length | 0], g: b.e ? 1 : 0, L: lightAt(...target.p.map((v, k) => v + target.n[k])), w: 13, spin: 6 }); if (h > 1 && inHand()?.pick) for (let i = 0; i < 3; i++) sparks.push({ p: [...at], v: target.n.map(v => v * 3 + (Math.random() - .5) * 4), s: .025, l: .25, c: [1, .75, .35], g: 2, L: [0, 0, 0, 0] }); } } dig.q = q;
    const need = digTime(target.b) / (1 + Math.min(rhythm, 8) * .05); if (h > 1e6) dig.t = 0; mineTag(target.b, dig.t / need);
    if (dig.t >= need) { half.delete(k); run1 = { b: target.b, n: rhythm + 1, at: now }; breakBlock(target); dig = null; digRest = S.mode === 'build' ? 0 : .06; }
    $('ring').setAttribute('stroke-dasharray', `${Math.min(100, dig ? dig.t / need * 100 : 0)} 100`);
  }
  if (!dig) $('ring').setAttribute('stroke-dasharray', '0 100');
}

// ---------- menus and input ----------
let bagOpen = false, wantLock = false;
function save() { if (guest()) return NET.saveBag(); if (slotNo < 0) return; S.pos = [...P.pos]; S.yaw = P.yaw; S.pitch = P.pitch; if (!store.set(saveKey(slotNo), S)) toast('This browser is out of space, so new changes are not being saved', 6); dirtySave = false; }
setInterval(() => { if (started && (dirtySave || playing)) save(); }, 5000); addEventListener('pagehide', () => started && save()); document.addEventListener('visibilitychange', () => { if (document.hidden && started) { save(); if (coarse) pause(); } });
window.appBack = () => { if (bagOpen) { bag(false); return true; } for (const [id, x] of [['set', 'setX'], ['worlds', 'worldsX'], ['keys', 'keysX'], ['friends', 'friendsX'], ['look', 'lookX']]) if (!$(id).hidden) { $(x).click(); return true; } if (playing) { pause(); return true; } if (started) save(); return false; };
function lock() { if (coarse) return; wantLock = true; try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { wantLock = false; }); } catch { wantLock = false; } }
function play(mode) {
  if (!spawn) return; if (NET && guest()) mode = S.mode || mode; if (!started) { P.yaw = S.yaw; P.pitch = S.pitch; } started = true; S.mode = mode; if (mode === 'build' && S.bar.every(b => !b)) S.bar = [81, 83, 35, 37, 86, 39, 11, 18, 14]; if (mode === 'wander') { P.fly = false; for (const [i, b] of S.bar.entries()) if (b && !S.inv[b]) S.bar[i] = 0; if (S.tool === 0 && !Object.keys(S.inv).length && !S.kit) { S.kit = 1; gain(27, 4); gain(23, 3); } }
  if (mode === 'wander' && !S.kit2) { S.kit2 = 1; if (!S.inv[34]) gain(34, 1); }
  playing = true; document.body.classList.add('in'); $('menu').hidden = true; $('hud').hidden = false; $('touch').hidden = !coarse; $('tDown').hidden = mode !== 'build'; $('vital').hidden = mode === 'build' && !pvp(); labelMorph(); drawBar(); goals(); canvas.focus(); lock(); if (!TUT) toast(mode === 'build' ? 'Press E for everything, F to fly, G to call a foe' : 'Hold to dig. Press E to make things, L for a torch.', 4); if (coarse && !TUT) toast('Tap to place, hold to dig', 3);
}
function pause() { if (!playing && !bagOpen) return; playing = false; bagOpen = false; for (const k in keys) keys[k] = false; mouse = [0, 0]; joy[0] = joy[1] = 0; $('bag').hidden = true; $('menu').hidden = false; document.body.classList.remove('in'); $('hud').hidden = $('touch').hidden = true; labels(); save(); if (document.pointerLockElement) document.exitPointerLock(); }
function bag(o) { if (o === bagOpen || !started) return; bagOpen = o; mouse = [0, 0]; for (const k in keys) keys[k] = false; $('bag').hidden = !o; playing = !o; if (o) { drawBag(); if (document.pointerLockElement) document.exitPointerLock(); } else { canvas.focus(); lock(); } }
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && wantLock) { wantLock = false; if (playing) pause(); } });
$('goWander').onclick = () => play('wander'); $('goBuild').onclick = () => play('build'); for (const b of $('tabs').children) b.onclick = () => { tab = b.dataset.t; drawBag(); };
{ const put = (id, l) => $(id).append(...l.map(pic)); put('artW', [34, 37, 36]); put('artB', [30, 29, 28]); put('iGlim', [40]); }
$('bagX').onclick = () => bag(false); $('bag').onclick = e => { if (e.target === $('bag')) bag(false); };
addEventListener('keydown', e => {
  if (e.code === 'KeyE' && started && (playing || bagOpen)) { e.preventDefault(); return bag(!bagOpen); } if (e.code === 'Escape') for (const p of ['set', 'worlds', 'keys', 'friends', 'look', 'mods']) if (!$(p).hidden) return panel(p, false); if (e.code === 'F3' || e.code === 'Backquote') { e.preventDefault(); if (!e.repeat) info = !info; return; } if (e.code === 'Escape') return bagOpen ? bag(false) : pause(); if (!playing || e.ctrlKey || e.metaKey) return; if (/Space|Arrow|Tab|Quote|Slash/.test(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = true;
  if (/^Digit[1-9]$/.test(e.code)) pick(+e.code[5] - 1); if (e.code === 'KeyV') full(); if (e.code === 'KeyK' && TUT) TUT.skip(); if (e.code === 'KeyB') { P.wave = 1.6; if (!camMode) toast('You wave', 1); } if (e.code === 'KeyC' || e.code === 'F5') { e.preventDefault(); camMode = (camMode + 1) % 3; toast(['Through your eyes', 'Behind you', 'In front of you'][camMode], 1.2); } if (e.code === 'KeyX' && P.ride) mount(0); if (e.code === 'KeyJ' && P.ride && !e.repeat) SFX.play(BLOCKS[P.ride].snd); if (e.code === 'KeyR' && !P.ride && !P.fly && !(P.dash > 0)) { const v = Math.hypot(P.vel[0], P.vel[2]), a = v > .5 ? [P.vel[0] / v, P.vel[2] / v] : [-Math.sin(P.yaw), -Math.cos(P.yaw)]; P.vel[0] = a[0] * 42; P.vel[2] = a[1] * 42; P.inv = .35; P.dash = .9; sound('swish'); } if (e.code === 'KeyH') { hideHud = !hideHud; $('hud').classList.toggle('off', hideHud); } if (e.code === 'KeyN') { opt.names = opt.names ? 0 : 1; keepOpt(); toast('Creature names ' + (opt.names ? 'on' : 'off'), 1); } if (e.code === 'KeyP' && S.mode === 'build' && !guest()) { frozen = !frozen; toast(frozen ? 'Time stopped' : 'Time moving', 1); }
  if (e.code === 'KeyF' && canFly() && !P.ride) { P.fly = !P.fly; toast(P.fly ? 'Flying' : 'Walking', 1); } if (e.code === 'Space' && canFly() && !P.ride) { if (now - lastJump < .28) P.fly = !P.fly; lastJump = now; } if (e.code === 'KeyT' && S.mode === 'build' && !guest()) S.time += 2 / 24;
  if (e.code === 'KeyG' && S.mode === 'build') { const f = forward(), ks = Object.keys(LIFE).filter(k => !MOBS[k].boss), k = ks[Math.random() * ks.length | 0], x = P.pos[0] + f[0] * 9, z = P.pos[2] + f[2] * 9, y = groundY(x, P.pos[1] + 2, z) ?? P.pos[1]; if (foes().length < 14) { summon(k, x, y, z, { tough: true }); puff([x, y, z], [.6, .3, 1], 1.4); } }
  if (e.code === 'KeyL') placeLight(); if (e.code === 'KeyQ' && target) { const i = S.bar.indexOf(target.b); if (i >= 0) pick(i); else if (S.mode === 'build' && target.b !== 24) { S.bar[sel] = target.b; pick(sel); } } });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse = [0, 0]; });
canvas.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('wheel', e => { if (playing) pick(sel + Math.sign(e.deltaY)); }, { passive: true });
canvas.addEventListener('mousedown', e => { if (!playing || coarse) return; if (!document.pointerLockElement && !wantLock) lock(); if (e.button === 0) { if (P.morph || weapon() || !strike()) mouse[0] = 1; if (!weapon()) P.swing = 1; } if (e.button === 2) { mouse[1] = 1; placeAt = 0; } if (e.button === 1) e.preventDefault(); });
addEventListener('mouseup', e => { if (e.button === 0) mouse[0] = 0; if (e.button === 2) mouse[1] = 0; });
addEventListener('mousemove', e => { if (!playing || coarse) return; const k = opt.s * .00028 * (keys.KeyZ ? .3 : 1); if (Math.abs(e.movementX) > 400) return; P.yaw -= e.movementX * k; P.pitch = clamp(P.pitch - e.movementY * k * (opt.invY ? -1 : 1), -1.55, 1.55); });
{ let look = null, stick = null; const nub = document.querySelector('#stick i');
  const start = e => { if (!playing || e.pointerType === 'mouse') return; e.preventDefault(); canvas.setPointerCapture(e.pointerId); if (e.clientX < innerWidth * .42 && e.clientY > innerHeight * .4 && !stick) stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; else if (!look) { look = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0, t: performance.now() }; look.h = setTimeout(() => { if (look && look.m < 12) { look.dig = 1; if (P.morph || weapon() || !strike()) mouse[0] = 1; if (!weapon()) P.swing = 1; } }, 260); } };
  const moveP = e => { if (stick && e.pointerId === stick.id) { const dx = (e.clientX - stick.x) / 46, dy = (e.clientY - stick.y) / 46, l = Math.max(1, Math.hypot(dx, dy)); joy[0] = dx / l; joy[1] = dy / l; nub.style.transform = `translate(${joy[0] * 32}px,${joy[1] * 32}px)`; } if (look && e.pointerId === look.id) { const dx = e.clientX - look.x, dy = e.clientY - look.y; look.x = e.clientX; look.y = e.clientY; look.m += Math.abs(dx) + Math.abs(dy); P.yaw -= dx * opt.s * .0007; P.pitch = clamp(P.pitch - dy * opt.s * .0007 * (opt.invY ? -1 : 1), -1.55, 1.55); } };
  const end = e => { if (stick && e.pointerId === stick.id) { stick = null; joy[0] = joy[1] = 0; nub.style.transform = ''; } if (look && e.pointerId === look.id) { clearTimeout(look.h); mouse[0] = 0; if (!look.dig && look.m < 12 && playing && e.type === 'pointerup') { const w = weapon(); if (w) attack(w, .5); else useItem(); } look = null; } };
  canvas.addEventListener('pointerdown', start); canvas.addEventListener('pointermove', moveP); canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  for (const [id, k] of [['tJump', 'tJump'], ['tDown', 'tDown']]) { $(id).onpointerdown = e => { e.preventDefault(); keys[k] = true; if (id === 'tJump' && canFly() && !P.ride) { if (now - lastJump < .3) P.fly = !P.fly; lastJump = now; } }; $(id).onpointerup = $(id).onpointercancel = $(id).onpointerleave = () => { keys[k] = false; }; } $('tBag').onclick = () => bag(true); $('tLight').onclick = placeLight; $('tMenu').onclick = pause; const dash = () => { if (P.ride) return mount(0); if (P.fly || P.dash > 0 || !playing) return; const v = Math.hypot(P.vel[0], P.vel[2]), a = v > .5 ? [P.vel[0] / v, P.vel[2] / v] : [-Math.sin(P.yaw), -Math.cos(P.yaw)]; P.vel[0] = a[0] * 42; P.vel[2] = a[1] * 42; P.inv = .35; P.dash = .9; sound('swish'); }; $('tDash').onclick = dash; $('tView').onclick = () => { camMode = (camMode + 1) % 3; }; }
// ---------- settings screen, built from this list ----------
const OFF = [[0, 'Off'], [1, 'On']], SETTINGS = {
  Graphics: [['auto', 'Lower graphics by itself if it gets slow', OFF], ['cap', 'Frame rate limit', [['screen', 'Match my screen'], [30, '30'], [60, '60'], [120, '120'], [144, '144'], [240, '240'], ['max', 'No limit']], () => `Your screen shows about ${refresh} pictures a second. Higher limits draw extra ones when your computer has time to spare.`], ['goalFps', 'Smoothness to aim for', [[30, '30'], [60, '60'], [120, '120'], [144, '144']]], ['scale', 'Sharpness', 50, 150, 5, '%'], ['r', 'View distance', 3, 20, 1, ' chunks', 1], ['msaa', 'Smooth edges', [[0, 'Off'], [2, '2x'], [4, '4x']], '', 1]],
  Light: [['rt', 'Ray tracing (extremely heavy)', OFF, '', 1], ['plain', 'Light style', [[0, 'Full lighting'], [1, 'Plain and simple']], '', 1], ['sh', 'Shadow quality', [[0, 'Off'], [1, 'Low'], [2, 'Medium'], [3, 'High'], [4, 'Ultra']], '', 1], ['soft', 'Shadow edges', [[0, 'Crisp'], [1, 'Smooth'], [2, 'Soften with distance']], '', 1], ['beams', 'Light beams', OFF, '', 1], ['ssr', 'Water reflections', [[0, 'Sky only'], [1, 'Whole scene']], '', 1], ['bloom', 'Glow', 0, 25, 1, '', 1], ['flare', 'Sun flare', OFF, '', 1], ['clouds', 'Clouds and their shadows', OFF, '', 1], ['aurora', 'Northern lights', OFF, '', 1], ['bright', 'Brightness', 50, 200, 5, '%'], ['vib', 'Colour strength', 0, 180, 5, '%'], ['vig', 'Dark corners', OFF]],
  World: [['foes', 'Hostile creatures', [[0, 'None'], [1, 'Easy'], [2, 'Normal'], [3, 'Hard']]], ['tex', 'Texture size', [[8, '8 pixels'], [16, '16 pixels'], [32, '32 pixels'], [64, '64 pixels'], [128, '128 pixels'], [256, '256 pixels']], '', 1], ['pixel', 'Texture look', [[0, 'Crisp'], [1, 'Hard pixels']], '', 1], ['an', 'Faraway texture sharpness', [[1, 'Low'], [2, 'Medium'], [4, 'High'], [8, 'Very high'], [16, 'Highest']], '', 1], ['sway', 'Swaying leaves and grass', OFF, '', 1], ['parts', 'Breaking effects', [[0, 'Off'], [1, 'A few'], [2, 'Lots'], [3, 'Wild']], '', 1], ['amb', 'Petals and fireflies', [[0, 'Off'], [1, 'A few'], [2, 'Lots'], [3, 'Swarms']], '', 1], ['day', 'Length of a day', 2, 60, 1, ' min']],
  Screen: [['camDist', 'Camera distance behind you', 2, 10, .5, ''], ['fov', 'Field of view', 50, 110, 1, '°'], ['ui', 'Interface size', 70, 140, 5, '%'], ['map', 'Map', OFF], ['fps', 'Frame rate counter', OFF], ['names', 'Creature names', OFF], ['nums', 'Damage numbers', OFF], ['held', 'Show held item', OFF], ['outline', 'Outline the block you look at', OFF], ['bob', 'Walking sway', OFF], ['shake', 'Screen shake', 0, 200, 10, '%']],
  Controls: [['s', 'Look speed', 1, 30, 1, ''], ['invY', 'Flip up and down', OFF], ['runLock', 'Always run', OFF], ['grab', 'Switch to the right tool when digging', OFF], ['wx', 'Rain and storms now and then', OFF], ['v', 'Sound volume', 0, 10, 1, ''], ['mus', 'Music volume', 0, 10, 1, ''], ['nat', 'Nature and creature sounds', OFF]] };
let armed = false, setTab = 'Graphics'; const keepOpt = () => store.set('lumengrove.opt', opt);
function useOpt(gfx) { if (gfx) { cfg = { ...opt }; lowered = 0; scale = ceilS = 1; cool = 2; applyGfx(); } else for (const k of ['scale']) cfg[k] = opt[k]; document.documentElement.style.setProperty('--ui', opt.ui / 100); $('dial').hidden = !opt.map; $('fps').hidden = !opt.fps; keepOpt(); }
function drawSettings() {
  $('presets').replaceChildren(...ORDER.map((n, i) => { const b = el('button', '', n, el('u')); b.lastChild.style.setProperty('--v', (i + 1) / ORDER.length * 100 + '%'); if (PRESETS[n].rt) { b.className = 'melt'; if (armed) b.firstChild.data = 'Sure? Press again'; } b.setAttribute('aria-pressed', opt.preset === n); b.onclick = () => { if (PRESETS[n].rt && opt.preset !== n && !armed) { armed = true; drawSettings(); $('setNote').textContent = 'Will destroy your computer. (Not really, but expect loud fans and very few frames. It switches itself off if things get too slow.)'; return; } armed = false; if (PRESETS[n].rt) { toast('Warming up the rays. This can take a while.', 6); $('setNote').textContent = 'Warming up the rays...'; setTimeout(() => { usePreset(n); drawSettings(); }, 60); return; } usePreset(n); drawSettings(); }; return b; }));
  $('setTabs').replaceChildren(...Object.keys(SETTINGS).map(n => { const b = el('button', '', n); b.setAttribute('aria-pressed', n === setTab); b.onclick = () => { setTab = n; drawSettings(); }; return b; })); $('setNote').textContent = opt.preset === 'Custom' ? 'Custom: your own mix' : { Simple: 'Flat, plain light and chunky pixels. The fastest.', Fast: 'Real sun shadows, kept light.', Balanced: 'Shadows, beams and glow.', Beautiful: 'Soft shadows and full reflections.', Ultra: 'Everything up. Needs a strong graphics card.', Meltdown: 'Will destroy your computer. Real ray tracing: every ray of light is followed block by block.' }[opt.preset];
  $('setBody').replaceChildren(...SETTINGS[setTab].map(d => { const [k, name] = d, l = el('label', '', null, el('span', '', name)); let i; const list = Array.isArray(d[2]), gfx = list ? d[4] : d[6], put = v => { opt[k] = v; if (gfx) opt.preset = 'Custom'; if (k === 'cap' || k === 'goalFps' || k === 'auto') { scale = ceilS = 1; if (lowered) { cfg = { ...opt }; lowered = 0; applyGfx(); } } useOpt(gfx); };
    if (list) { i = el('select'); for (const [v, t] of d[2]) { const o = el('option', '', t); o.value = v; i.append(o); } i.value = opt[k]; i.onchange = () => { const v = d[2].find(o => String(o[0]) === i.value)[0]; put(v); drawSettings(); }; if (d[3]) l.firstChild.append(el('small', '', typeof d[3] === 'function' ? d[3]() : d[3])); }
    else { i = el('input'); i.type = 'range'; [i.min, i.max, i.step] = [d[2], d[3], d[4]]; i.value = opt[k]; const o = el('output', '', opt[k] + d[5]); i.oninput = () => { o.textContent = i.value + d[5]; if (!gfx) put(+i.value); }; i.onchange = () => { put(+i.value); if (gfx) drawSettings(); }; l.append(o); }
    i.id = 'set-' + k; l.append(i); return l; }));
}
const panel = (id, on) => { $(id).hidden = !on; }; $('openSet').onclick = () => { drawSettings(); panel('set', true); }; $('setX').onclick = () => panel('set', false); $('full').onclick = full; $('openWorlds').onclick = () => { drawWorlds(); panel('worlds', true); }; $('worldsX').onclick = () => panel('worlds', false); $('openKeys').onclick = () => panel('keys', true); $('keysX').onclick = () => panel('keys', false);
const TYPES = { normal: 'Mixed lands', flat: 'Flat plains', islands: 'Islands', peaks: 'Mountains' }; let sure = 0;
function loadWorld(n, w) { if (started) save(); slotNo = n; if (n > 0) store.set('lumengrove.slot', n); S = w || Object.assign(fresh(), { gen: 1 }, store.get(saveKey(n))); if (w && n >= 0) store.set(saveKey(n), w); started = false; P.ride = 0; mobs = []; shots = []; fx = []; bolts = []; lift = -1; startWorker(); labels(); panel('worlds', false); }
const labels = () => { $('tWander').textContent = S.mode === 'wander' ? 'Keep going' : 'Wander'; $('tBuild').textContent = S.mode === 'build' ? 'Keep going' : 'Build'; $('goBuild').hidden = guest() && S.mode === 'wander' || !!TUT; $('goWander').hidden = guest() && S.mode === 'build'; $('worldName').textContent = guest() ? 'You are in a friend\'s world' : slotNo === 0 ? 'Tutorial world' : `World ${slotNo}, ${TYPES[S.type || 'normal'].toLowerCase()}`; };
function drawWorlds() {
  $('slots').replaceChildren(...[1, 2, 3, 4, 5].map(n => { const w = n === slotNo && started ? S : store.get(saveKey(n)), row = el('div', 'world' + (n === slotNo ? ' now' : ''), null, el('span', '', null, el('strong', '', 'World ' + n), el('small', '', w ? `${TYPES[w.type || 'normal']}, ${w.mode === 'build' ? 'Build' : 'Wander'}, ${Object.values(w.edits || {}).reduce((s, e) => s + Object.keys(e).length, 0)} blocks changed` : 'Empty')));
    if (w && n !== slotNo) { const b = el('button', '', 'Open'); b.onclick = () => loadWorld(n); row.append(b); } const c = el('button', '', w ? sure === n ? 'Erase and replace?' : 'Replace' : 'Create'); c.onclick = () => { if (w && sure !== n) { sure = n; return drawWorlds(); } sure = 0; const f = fresh(), t = $('seed').value.trim(); if (t) { let h = 7; for (const ch of t) h = Math.imul(h, 31) + ch.codePointAt(0) | 0; f.seed = /^\d{1,9}$/.test(t) ? +t : Math.abs(h); } f.type = $('type').value; if (n === slotNo) started = false; loadWorld(n, f); }; row.append(c); return row; }));
}
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (started) save(); if (opt.rt) { Object.assign(opt, PRESETS.Balanced, { preset: 'Balanced' }); keepOpt(); } location.reload(); });
function boot(d) {
  if (d && d.slot) slotNo = d.slot; const old = d && d.save || store.get(saveKey(slotNo)); if (old && old.seed) S = Object.assign(fresh(), { gen: 1 }, old); labels();
  useOpt(true); startWorker(); requestAnimationFrame(beat);
}
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => { if (started) { S.pos = [...P.pos]; S.yaw = P.yaw; S.pitch = P.pitch; } return started && slotNo > 0 && !guest() ? { save: S, slot: slotNo } : {}; });
addEventListener('DOMContentLoaded', () => { if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data); });     // once every script is in
window.lumengrove = { get OWN() { return OWN; }, setOwner: v => setOwner(v), ownerPanel: v => ownerPanel(v), get MODS() { return MODS; }, get RULE() { return RULE; }, mount: i => mount(i), get shieldOf() { return shieldOf; }, get dig() { return dig; }, get lastW() { return lastW; }, BLOCKS, drawBag, get NET() { return NET; }, get TUT() { return TUT; }, useItem, hit, S0() { return S; }, P, chunks, stats, get S() { return S; }, get mobs() { return mobs; }, summon, opt, useOpt, PRESETS, ray, breakBlock, loadWorld, fresh, get refresh() { return refresh; }, set info(v) { info = v; }, get shots() { return shots; }, mouse, pick, get cd() { return wcd; }, set cam(v) { camMode = v; }, get gpu() { return perBeat; }, get frame() { return frame; }, make, RECIPES, digTime, hurt, get bolts() { return bolts; }, get S2() { return { camMode, cam, eyeP, aimV }; }, set mobs(v) { mobs = v; }, get idle() { return idle && !incoming.length; }, get scale() { return [opt.preset, scale, radius, lowered]; }, setBlocks, block, lightAt, play, keys, setTime(t) { S.time = t; }, gl };

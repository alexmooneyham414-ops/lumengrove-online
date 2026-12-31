// Chopping down trees. Cut a trunk and everything above it creaks, tips away from you, crashes and breaks into logs.
const FELL = (() => {
  const LEAF = new Set([8, 9, 10, 46, 89, 90]), LOG = 7, POD = 20, D6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], R = Math.random; let list = [], own = false, rusT = 0;
  const K = (x, y, z) => x + ',' + y + ',' + z, placed = (x, y, z, b) => { const e = S.edits[(x >> 4) + ',' + (z >> 4)]; return !!e && e[y << 8 | (z & 15) << 4 | x & 15] === b; };
  // everything held up by the cut block, or null when it is not a tree that grew here (houses stay standing)
  function collect(x, y, z) {
    const at = new Map(), logs = [], leaves = []; if (block(x, y + 1, z) !== LOG) return null; const q = [[x, y + 1, z]]; at.set(K(...q[0]), LOG);
    for (let i = 0; i < q.length; i++) { const c = q[i]; if (q.length > 60 || placed(...c, LOG)) return null; logs.push([...c, LOG]); for (const d of D6) { const n = c.map((v, j) => v + d[j]), k = K(...n); if (n[1] <= y || at.has(k) || block(...n) !== LOG) continue; at.set(k, LOG); q.push(n); } }
    for (const [a, b, c] of logs) { if (at.has(K(a, b - 1, c)) || (a === x && c === z && b === y + 1)) continue; const u = block(a, b - 1, c); if (u && !LEAF.has(u) && u !== POD && solid(a, b - 1, c)) return null; }
    const top = Math.max(...logs.map(l => l[1])), others = []; for (let i = -9; i < 10; i++) for (let j = -9; j < 10; j++) for (let h = y - 3; h <= top + 4; h++) if ((i || j) && block(x + i, h, z + j) === LOG && !at.has(K(x + i, h, z + j))) { others.push([x + i, z + j]); break; }
    const Q = logs.map(l => [l[0], l[1], l[2], 0]); for (let i = 0; i < Q.length && leaves.length < 420; i++) { const c = Q[i]; if (c[3] > 8) continue; for (const d of D6) { const n = [c[0] + d[0], c[1] + d[1], c[2] + d[2]], k = K(...n); if (at.has(k)) continue; const b = block(...n); if (!LEAF.has(b) && b !== POD) continue; const r = Math.hypot(n[0] - x, n[2] - z); if (r > 5.6 || placed(...n, b) || others.some(o => Math.hypot(n[0] - o[0], n[2] - o[1]) < r)) continue; at.set(k, b); leaves.push([...n, b]); Q.push([...n, c[3] + 1]); } }
    return leaves.length < 4 ? null : { x, y, z, logs, leaves, at, top };
  }
  function start(t, dir, mine) {
    for (let i = t.leaves.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [t.leaves[i], t.leaves[j]] = [t.leaves[j], t.leaves[i]]; }
    const l = Math.hypot(...dir) || 1, d = [dir[0] / l, dir[1] / l], o = [t.x + .5 + d[0] * .5, t.y, t.z + .5 + d[1] * .5], all = [[t.x, t.y, t.z, LOG], ...t.logs, ...t.leaves]; t.at.set(K(t.x, t.y, t.z), LOG);
    const v = [], ends = [], UV = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]], CN = [0, 1, 2, 0, 2, 3], F = [[[1, 0, 1], [0, 0, -1], [0, 1, 0]], [[0, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 1], [1, 0, 0], [0, 0, -1]], [[0, 0, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[1, 0, 0], [-1, 0, 0], [0, 1, 0]]], X = [[[0, 0, .5], [1, 0, 0], [0, 1, 0]], [[.5, 0, 0], [0, 0, 1], [0, 1, 0]]];
    for (const [x, y, z, id] of all) { const b = BLOCKS[id], plant = b.k === 2; (plant ? X : F).forEach(([O, U, V], f) => { let L = null; if (!plant) { const n = [x + D6[f][0], y + D6[f][1], z + D6[f][2]], w = t.at.get(K(...n)); if (w && (BLOCKS[w].k === 0 || (BLOCKS[id].k !== 0 && f % 2))) return; L = lightAt(...n); } L ||= lightAt(x, y, z);
        for (let i = 0; i < 6; i++) { const [p, q] = UV[i]; for (let j = 0; j < 3; j++) v.push(((j === 0 ? x : j === 1 ? y : z) - o[j] + O[j] + U[j] * p + V[j] * q) * 64); v.push(plant ? 6 : f, b.tex[f === 2 && !plant ? 0 : f === 3 ? 2 : 1], 255, L[0] * 255, CN[i], L[1], L[2], L[3], 0); } }); ends.push(v.length / 12); }
    const vao = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); } gl.bindVertexArray(null);
    const H = t.top + 1 - t.y; list.push({ S, t: 0, o, d, H, a: .012, w: 0, rest: 0, bumps: 0, vao, vb, ends, n: ends.length, nl: t.logs.length, logs: t.logs, leaves: t.leaves, mine, hit: new Set(), rock: R() * 6, L: lightAt(t.x + .5, t.top + 2, t.z + .5) }); SFX.tree('creak', o, H);
  }
  const spot = (f, p) => { const x = p[0] + .5 - f.o[0], y = p[1] + .5 - f.o[1], z = p[2] + .5 - f.o[2], h = x * f.d[0] + z * f.d[1], c = Math.cos(f.a), s = Math.sin(f.a), H = h * c + y * s; return [f.o[0] + x + f.d[0] * (H - h), f.o[1] + y * c - h * s, f.o[2] + z + f.d[1] * (H - h)]; };
  function flutter(p, id, L, v = [0, 0, 0], k = 1) { if (!cfg.parts || sparks.length > [0, 100, 260, 560][cfg.parts]) return; const s = .06 + R() * .07, c = shades[id]; sparks.push({ p: p.map(q => q + (R() - .5) * k), v: [v[0] + (R() - .5) * 2, v[1] + R(), v[2] + (R() - .5) * 2], s, dim: [s * 1.5, s * .25, s], l: 1.6 + R() * 1.6, c: c[R() * c.length | 0], g: 0, L, w: 3.2, spin: (R() - .5) * 14 }); }
  const drop = f => { gl.deleteVertexArray(f.vao); gl.deleteBuffer(f.vb); f.gone = true; };
  function finish(f) {   // it comes apart where it lies
    const every = Math.max(1, Math.ceil(f.logs.length / 7)); f.logs.forEach((g, i) => { const p = spot(f, g); if (i % every === 0) { shatter(p[0] - .5, p[1] - .3, p[2] - .5, LOG, f.L); if (f.mine && S.mode === 'wander') fx.push({ k: 'pick', p, t: 0, l: .55 + i * .04, id: LOG, R: .3 }); } }); f.leaves.slice(0, 60).forEach(g => flutter(spot(f, g), g[3], f.L)); SFX.tree('split', f.o, f.H); drop(f);
    if (f.mine && S.mode === 'wander') { const n = f.logs.length, by = {}; for (const g of f.leaves) by[g[3]] = (by[g[3]] || 0) + 1; gain(LOG, n); S.dug[LOG] = (S.dug[LOG] || 0) + n; for (const b in by) { const k = +b === POD ? by[b] : Math.ceil(by[b] / 6); gain(+b, k); S.dug[b] = (S.dug[b] || 0) + k; } toast(`Timber! ${n + 1} logs`, 2.2); dirtySave = true; }
  }
  function step() {
    if (!list.length) return; for (const f of list) { if (f.S !== S) { drop(f); continue; } f.t += dt;
      if (f.rest) { f.rest -= dt; if (f.rest <= 0) finish(f); continue; }
      // a real falling pole: barely moving at first, then faster and faster
      for (let i = 0; i < 4; i++) { const h = dt / 4; f.w += (27 / (f.H + 2) * Math.sin(f.a) + (f.a < .12 && !f.bumps ? .11 : 0)) * h; f.w *= 1 - .12 * h; const a0 = f.a; f.a += f.w * h; if (f.w <= 0 || f.a < .3) continue; let stop = f.a > 2.2, end = 0;
        for (let s = 1.4; s < f.H && !stop; s += .6) { const p = [f.o[0] + f.d[0] * Math.sin(f.a) * s, f.o[1] + Math.cos(f.a) * s, f.o[2] + f.d[1] * Math.sin(f.a) * s]; if (solid(...p.map(Math.floor)) && !LEAF.has(block(...p.map(Math.floor)))) { stop = true; end = s; } }
        if (stop) { f.a = a0; land(f, end); break; } }
      if (f.w > .25 && R() < dt * 26) { const g = f.leaves[R() * f.leaves.length | 0]; flutter(spot(f, g), g[3], f.L, [0, .5, 0]); }
      if (f.mine && f.w > .5) for (const m of prey()) { if (f.hit.has(m)) continue; const q = mid(m), x = q[0] - f.o[0], y = q[1] - f.o[1], z = q[2] - f.o[2], h = x * f.d[0] + z * f.d[1], s = h * Math.sin(f.a) + y * Math.cos(f.a), off = Math.hypot(x - f.d[0] * h, z - f.d[1] * h), up = Math.abs(h * Math.cos(f.a) - y * Math.sin(f.a)); if (s < .8 || s > f.H + 1 || off > .8 + wide(m) || up > 1.4) continue; f.hit.add(m); const w = lastW; lastW = null; hit(m, Math.min(40, 12 + f.nl * 3), [f.d[0], 0, f.d[1]], 9); lastW = w; }
    } list = list.filter(f => !f.gone);
  }
  function land(f, end) {
    const v = f.w * f.H; f.bumps++; if (f.bumps === 1) { const far = Math.hypot(f.o[0] - P.pos[0], f.o[2] - P.pos[2]); shake = Math.max(shake, clamp(v / 26, .12, .55) * clamp(1.3 - far / 26, 0, 1)); SFX.tree('crash', [f.o[0] + f.d[0] * f.H * .6, f.o[1], f.o[2] + f.d[1] * f.H * .6], f.H);
      f.n = 1 + f.nl + Math.round(f.leaves.length * .6); for (const g of f.leaves.slice(Math.round(f.leaves.length * .6))) { const p = spot(f, g); flutter(p, g[3], f.L, [f.d[0] * 2, 2.5, f.d[1] * 2]); flutter(p, g[3], f.L, [0, 1.5, 0]); }
      if (cfg.parts) for (let i = 0; i < 26; i++) { const s = 1 + R() * (f.H - 1), e = i % 2 ? 1 : -1, p = [f.o[0] + f.d[0] * Math.sin(f.a) * s, f.o[1] + Math.cos(f.a) * s + .25, f.o[2] + f.d[1] * Math.sin(f.a) * s]; sparks.push({ p, v: [-f.d[1] * e * (1 + R() * 3), .5 + R() * 1.4, f.d[0] * e * (1 + R() * 3)], s: .1 + R() * .12, l: .5 + R() * .4, c: [.34, .28, .24], g: 0, L: f.L, w: 2, spin: 3 }); } }
    if (f.w > .35 && f.bumps < 4) f.w *= -.17; else { f.w = 0; f.rest = 1.15; }
  }
  // the trunk above this cut comes down. Only the one who cut it gets the wood
  function cut(x, y, z) { const t = collect(x, y, z); if (!t) return; const dir = [x + .5 - P.pos[0], z + .5 - P.pos[2]]; if (Math.hypot(...dir) < .3) { dir[0] = -Math.sin(P.yaw); dir[1] = -Math.cos(P.yaw); } start(t, dir, true); if (guest()) { NET.op(`w,${x},${y},${z},${dir[0].toFixed(2)},${dir[1].toFixed(2)}`); own = true; setBlocks(gone(t), true); own = false; } else setBlocks(gone(t)); }
  const gone = t => [...t.logs, ...t.leaves].map(b => [b[0], b[1], b[2], 0]);
  function asked(r, a) { const n = a.slice(1, 6).map(Number); if (!n.every(Number.isFinite)) return; const [x, y, z] = n.map(Math.floor); if (Math.hypot(x - r.pos[0], y - r.pos[1], z - r.pos[2]) > 14 || block(x, y, z) === LOG) return; const t = collect(x, y, z); if (!t) return; start(t, [n[3], n[4]], false); setBlocks(gone(t)); }
  // somebody else's tree: the blocks are about to vanish, so let it fall here too, away from whoever stands nearest
  function watch(L) { if (own || L.length < 6 || L.length > 480) return; const g = L.filter(c => !c[3] && block(c[0], c[1], c[2]) === LOG); if (g.length < 2) return; g.sort((a, b) => a[1] - b[1]); const [x, y, z] = g[0]; if (Math.hypot(x - P.pos[0], z - P.pos[2]) > 60) return; const t = collect(x, y - 1, z); if (!t) return; let w = null, bd = 8; for (const r of NET ? [...NET.players.values()].filter(r => r.live) : []) { const d = Math.hypot(r.pos[0] - x, r.pos[2] - z); if (d < bd) { bd = d; w = r; } } start(t, w ? [x + .5 - w.pos[0], z + .5 - w.pos[2]] : [1, .4], false); }
  // each blow shakes a few leaves out of the crown
  function knock1(x, y, z) { if (now - rusT < .12) return; rusT = now; let h = y; while (h < y + 16 && block(x, h, z) === LOG) h++; const c = [], T = h; for (let i = 0; i < 40 && c.length < 5; i++) { const p = [x + (R() * 7 | 0) - 3, T - (R() * 5 | 0) + 1, z + (R() * 7 | 0) - 3], b = block(...p); if (LEAF.has(b)) c.push([p, b]); } for (const [p, b] of c) flutter([p[0] + .5, p[1] - .1, p[2] + .5], b, lightAt(p[0], p[1] - 1, p[2])); if (c.length) SFX.tree('rustle', [x, T, z], 5); }
  function put(p, f, off) { const s = Math.sin(f.a + rock(f)), c = 1 - Math.cos(f.a + rock(f)); p.u.uTip([f.d[1], -f.d[0], s, c]); p.u.uOff(off); gl.bindVertexArray(f.vao); gl.drawArrays(gl.TRIANGLES, 0, f.ends[f.n - 1]); }
  const rock = f => f.bumps ? 0 : Math.sin(f.t * 19 + f.rock) * .006 * Math.exp(-f.t * 1.6), off = f => [f.o[0] - cam[0], f.o[1] - cam[1], f.o[2] - cam[2]];
  function draw(E) { if (!list.length) return; use(PR.terrain, { ...E, uCut: 1 }); for (const f of list) if (!f.gone) put(PR.terrain, f, off(f)); PR.terrain.u.uTip([0, 0, 0, 0]); }
  function shade() { if (!list.length) return; PR.depth.u.uCut(1); for (const f of list) if (!f.gone) put(PR.depth, f, off(f)); PR.depth.u.uTip([0, 0, 0, 0]); }
  return { cut, asked, watch, step, draw, shade, knock: knock1, collect, get list() { return list; } };
})();

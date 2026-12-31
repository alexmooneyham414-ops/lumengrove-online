// Feet that stand on things. For every leg, the ground under the foot is looked up and the knee is worked out backwards from
// where the foot has to be. A foot that carries weight stays where it was put, a foot that steps is lifted, feet stay off walls
// and ledges, and the hips sink a little when one side stands lower. Works for anything drawn with leg().
const FEET = (() => {
  const { min, max, abs, hypot, sqrt, atan2, exp, sin } = Math, cl = (v, a, b) => v < a ? a : v > b ? b : v, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  let G = null; const IN = [1, .66, .33, 0], RING = [[0, 0], [.28, 0], [-.28, 0], [0, .28], [0, -.28]];
  // q remembers the feet between frames, p is where the body stands, gnd(x, z, y, up, down, m) gives a height or NaN
  function begin(q, p, gnd, o) {
    G = null; if (!gnd || !q) return null; const n = performance.now(); let k = q.ik; if (!k || n - k.n > 400 || hypot(p[0] - k.x, p[2] - k.z) > 3) k = q.ik = { n: n - 16, w: 0, dr: 0, pi: 0, L: [], x: 0, z: 0 };
    let h = (n - k.n) / 1000; if (h < .002) h = 0; else k.n = n; h = min(h, .05); k.x = p[0]; k.z = p[2];
    const live = o.live && RING.some(r => abs(gnd(p[0] + r[0], p[2] + r[1], p[1], .5, .5, o.m) - p[1]) < .5); k.w += ((live ? 1 : 0) - k.w) * (1 - exp(-h * 14)); if (k.w < .01 && !live) { k.w = 0; k.L.length = 0; return null; }
    G = { k, h, p, d: p, B: null, gnd, i: 0, go: o.go || 0, m: o.m, lift: o.lift === undefined ? 1 : o.lift, four: o.four, n: 0, sz: 0, szz: 0, lo: 0, need: 0 }; return k;
  }
  const pose = (d, B) => { if (G) { G.d = d; G.B = B; } };
  // the height the ground adds under one foot, softened over time
  function under(t, x, z, R) {
    const { p, gnd, m, h } = G; let off = 0, sx = 0, sz = 0; for (const u of IN) { const X = p[0] + (x - p[0]) * u, Z = p[2] + (z - p[2]) * u, g = gnd(X, Z, p[1], R * .72, R * .5, m); if (g === g) { off = g - p[1]; sx = X - x; sz = Z - z; break; } }
    const k = t.new ? 1 : 1 - exp(-h * (off > t.y ? 32 : 16)); t.y += (off - t.y) * k; t.sx += (sx - t.sx) * k; t.sz += (sz - t.sz) * k;
  }
  const slot = () => G.k.L[G.i] ||= { y: 0, sx: 0, sz: 0, ex: 0, ez: 0, s: 0, t: 0, a: 0, lz: 0, fx: 0, fz: 0, new: 1 };
  function tally(lz, y, R) { G.i++; G.n++; G.sz += lz * y; G.szz += lz * lz; const v = y - (G.four ? lz * Math.tan(G.k.pi) : 0); if (v < G.lo) G.lo = v; G.R = R; }
  // o hip, S leg directions at rest, f the foot as animated, back: this knee bends backwards. Gives knee, foot, directions and ground tilt
  function solve(o, S, l1, l2, f, back) {
    const t = slot(), { k, h, p, d, B, go, w = k.w } = G, R = l1 + l2, F = B[2], lz = (f[0] - d[0]) * F[0] + (f[1] - d[1]) * F[1] + (f[2] - d[2]) * F[2], hf = (f[0] - d[0]) * B[1][0] + (f[1] - d[1]) * B[1][1] + (f[2] - d[2]) * B[1][2];
    if (h) {
      const v = (lz - t.lz) / h, sw = !t.new && go > .12 && v > .02, dx = f[0] - t.fx, dz = f[2] - t.fz; if (t.new || hypot(dx, dz) > .8) t.ex = t.ez = 0; else if (sw || t.t > 0) { const e = exp(-h * 13); t.ex *= e; t.ez *= e; } else { t.ex -= dx; t.ez -= dz; }
      const e = hypot(t.ex, t.ez), M = R * .42; if (e > M) { t.ex *= M / e; t.ez *= M / e; } if (go <= .12 && e > R * .17 && t.t <= 0 && !k.L.some(q => q.t > 0)) t.t = 1; t.t = max(0, t.t - h * 4.5); t.s += ((sw ? 1 : 0) - t.s) * (1 - exp(-h * (18 + min(30, abs(v) / R * 5)))); t.fx = f[0]; t.fz = f[2]; t.lz = lz;
      under(t, f[0] + t.ex, f[2] + t.ez, R); if (G.gnd.soft) { const X = f[0] + t.ex, Z = f[2] + t.ez, r = .12 + R * .15, a = G.gnd(X + F[0] * r, Z + F[2] * r, p[1], R, R, G.m), b = G.gnd(X - F[0] * r, Z - F[2] * r, p[1], R, R, G.m), to = a === a && b === b ? cl(atan2(a - b, r * 2), -.55, .55) : 0; t.a += (to - t.a) * (1 - exp(-h * 14)); } t.new = 0;
    }
    // a foot that carries weight stays low all through the step, and the hips come down just enough to reach it
    const hip = (o[0] - d[0]) * B[1][0] + (o[1] - d[1]) * B[1][1] + (o[2] - d[2]) * B[1][2], low = min(hf, max(.02, hip - R * .995)), hq = low + (hf - low) * min(1, t.s * 1.5 + .12);
    tally(lz, t.y, R); const up = (t.s * .15 * min(1, go * 1.4) * G.lift + sin(t.t * 3.1416) * .13) * R, T = [f[0] + (t.ex + t.sx) * w, f[1] + (p[1] + hq + t.y + up - f[1]) * w, f[2] + (t.ez + t.sz) * w];
    if (t.s < .4) { const q = R * R * .996 - (T[0] - o[0]) ** 2 - (T[2] - o[2]) ** 2, n = o[1] + (p[1] - d[1]) - T[1] - sqrt(max(0, q)); if (n > G.need) G.need = n; }
    let D = [T[0] - o[0], T[1] - o[1], T[2] - o[2]], l = hypot(...D) || 1e-6; D = D.map(v => v / l); l = cl(l, abs(l1 - l2) + R * .12, R * .9995); const c = cl((l1 * l1 + l * l - l2 * l2) / (2 * l1 * l), -1, 1), s = sqrt(1 - c * c) * (back ? -1 : 1), z = dot(S[2], D); let N = [S[2][0] - D[0] * z, S[2][1] - D[1] * z, S[2][2] - D[2] * z]; const nl = hypot(...N) || 1; N = N.map(v => v / nl);
    const K = D.map((v, i) => o[i] + (v * c + N[i] * s) * l1), E = D.map((v, i) => o[i] + v * l); return [K, E, basis(o, K, S), basis(K, E, S), t.a * w];
  }
  // directions for a piece that hangs from a to b
  function basis(a, b, S) { let Y = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], l = hypot(...Y) || 1; Y = Y.map(v => v / l); const q = dot(S[0], Y); let X = S[0].map((v, i) => v - Y[i] * q); l = hypot(...X) || 1; X = X.map(v => v / l); return [X, Y, [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]]; }
  // for feet that are drawn without a knee: just how much higher or lower they go
  function lay(f, R) { if (!G) return 0; const t = slot(), F = G.B[2], lz = (f[0] - G.d[0]) * F[0] + (f[2] - G.d[2]) * F[2]; if (G.h) { under(t, f[0], f[2], R); t.new = 0; } tally(lz, t.y, R); return (t.y + G.p[1] - G.d[1]) * G.k.w; }
  function end() { if (!G) return; const { k, h } = G; if (h && G.n) { const e = 1 - exp(-h * 10), pi = G.four && G.szz > .02 ? cl(atan2(G.sz, G.szz), -.42, .42) : 0; k.pi += (pi - k.pi) * e; k.dr += (min(G.R * .34, max(-G.lo * .7, min(G.need, G.R * .16), 0)) - k.dr) * e; } G = null; }
  return { begin, pose, solve, lay, end, on: () => !!G };
})();
// the top of the block under a foot
const footAt = (x, z, y, up, dn) => { const X = Math.floor(x), Z = Math.floor(z), b = Math.floor(y - dn) - 1; for (let j = Math.floor(y + up); j >= b; j--) if (solid(X, j, Z)) { const t = j + 1; return t <= y + up + .001 && t >= y - dn ? t : NaN; } return NaN; };

// Weight for every living thing. Each creature remembers how it was moving a moment ago, and its body answers with springs:
// it leans when it speeds up, bends into turns with the tail swinging late, squashes when it lands, winds up before a hit,
// rocks back when it is hit, breathes, and turns its head to look at you. All of it is laid over the pose it already has.
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a)), sm3 = (v, a, b) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const spr = (s, to, w, z, h) => { s[1] += ((to - s[0]) * w * w - 2 * z * w * s[1]) * h; s[0] += s[1] * h; };
const FOUR = { stag: 1, hound: 1, bram: 1, clod: 1, moss: 1, lurker: 0, rime: 1, gnash: 1, skit: 1, shard: 1, lure: 1, snail: 1, loom: 1 }, STIFF = { all: 1, sun: 1, wyrm: 1, choir: 1, jelly: 1, kite: 1, fin: 1, dandel: 1, tide: 1, rumble: 1, squall: 1 };
// how fast the legs go for each block walked, so feet stay where they are put
const PACE1 = { stag: 2.9, lurker: 3.1, rot: 3.9, bone: 3.4, hound: 2.2, rime: 2.2, gnash: 2.9, marrow: 2.6, walker: 3.3, clod: 6.4, zap: 4, lure: 4.7, pinch: 5, rumble: 3.6, warden: 2.9 };
const strideOf = m => { const D = MOBS[m.k], k = PACE1[m.k] || m.k === 'moss' ? 3 : m.k === 'skit' ? 3.4 : Math.min(3.6, Math.max(.9, 2.85 / ((D.m || 1) * .92))); return k / Math.max(.45, Math.min(1, m.go || 0)); };
function bodyOf(m) {
  const D = MOBS[m.k] || {}, n = performance.now(); let q = m.mo; if (!q || Math.abs(m.p[0] - q.x) + Math.abs(m.p[2] - q.z) > 6) q = m.mo = { n, x: m.p[0], y: m.p[1], z: m.p[2], ry: m.yaw, wv: 0, vx: 0, vz: 0, vy: 0, le: [0, 0], ba: [0, 0], sq: [0, 0], tl: [0, 0], hd: 0, fl: 0, sf: 0 };
  let h = (n - q.n) / 1000; if (h < .002) return q; q.n = n; if (h > .25) { q.x = m.p[0]; q.y = m.p[1]; q.z = m.p[2]; q.ry = m.yaw; q.wv = 0; h = .016; } h = Math.min(h, .05);
  const W = Math.min(2.4, Math.max(.8, (D.m || 1) / 1.05)), ice = m.ice > 0, k = 1 - Math.exp(-h * 14), vx = (m.p[0] - q.x) / h, vy = (m.p[1] - q.y) / h, vz = (m.p[2] - q.z) / h; q.x = m.p[0]; q.y = m.p[1]; q.z = m.p[2]; if (ice) return q;
  const px = q.vx, pz = q.vz, wasY = q.vy; q.vx += (vx - q.vx) * k; q.vz += (vz - q.vz) * k; q.vy += (vy - q.vy) * Math.min(1, k * 2);
  // turning has weight too: big ones come about slowly
  const sub = h > .02 ? 2 : 1; for (let i = 0; i < sub; i++) { const e = wrapA(m.yaw - q.ry), u = h / sub, w = 15 / W; q.wv += (e * w * w - q.wv * 1.7 * w) * u; q.wv = Math.min(11, Math.max(-11, q.wv)); q.ry += q.wv * u; }
  const c = Math.cos(q.ry), s = Math.sin(q.ry), sp = q.vx * s + q.vz * c, acc = ((q.vx - px) * s + (q.vz - pz) * c) / h, a = m.atk || 0, wind = a > .5 ? Math.sin((1 - a) * Math.PI) : 0, hitF = a > 0 && a <= .5 ? Math.sin(a * 2 * Math.PI) : 0, air = D.fly || D.float ? 0 : 1;
  if ((m.flash || 0) > q.fl + .3) { q.le[1] -= 5.5 / W; q.sq[1] -= 3.4 / W; q.tl[1] += (m.hue > .5 ? 1 : -1) * 7 / W; } q.fl = m.flash || 0;
  if (air && wasY < -4.5 && q.vy > wasY * .5 && !q.dn) { q.sq[1] -= Math.min(5, -wasY * .5); q.dn = 1; } if (q.vy > -1) q.dn = 0;
  const w = 13 / W; for (let i = 0; i < sub; i++) { const u = h / sub; spr(q.le, Math.max(-.3, Math.min(.36, sp * .028 + acc * .012)) - wind * .3 + hitF * .42 - (D.fly ? q.vy * .03 : 0), w, .5, u); spr(q.ba, Math.max(-.32, Math.min(.32, -q.wv * Math.min(1, Math.abs(sp) / 3) * .07)), w, .55, u); spr(q.sq, -wind * .12 + hitF * .1 + (air ? Math.max(-.05, Math.min(.13, Math.abs(q.vy) > 2 ? Math.abs(q.vy) * .014 : 0)) : 0), w * 1.25, .38, u); spr(q.tl, Math.max(-.6, Math.min(.6, -q.wv * .13)), w * .75, .36, u); }
  // look at whoever is near, now and then, never while running away
  let to = 0; if (typeof P !== 'undefined' && P.pos && !(m.scared > 0) && !STIFF[m.k]) { const dx = P.pos[0] - m.p[0], dz = P.pos[2] - m.p[2], d = Math.hypot(dx, dz); if (d < (D.foe || D.folk ? 14 : 8) && d > .5 && (D.foe || D.folk || Math.sin(m.t * .45 + m.hue * 20) > -.2)) { const b = wrapA(Math.atan2(dx, dz) - q.ry); if (Math.abs(b) < 1.9) to = Math.max(-.68, Math.min(.68, b)); } else if ((m.go || 0) < .15) to = Math.sin(Math.floor(m.t * .5 + m.hue * 9) * 2.4) * .4; }
  q.hd += (to * (FOUR[m.k] ? .7 : 1) - q.hd) * (1 - Math.exp(-h * 6 / W)); return q;
}
// carries one box from the pose into the bent body. Shared scratch arrays, because this runs for every piece of every creature
const bO = [0, 0, 0], bL = [0, 0, 0], bS = [0, 0, 0], bR = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
function bendBox(X, raw, o, B, l, s, c, g, L) {
  const { m, q, H, W, c0, s0, gr, fall } = X, p = m.p; let wx = o[0] - p[0], wy = o[1] - p[1], wz = o[2] - p[2]; for (let i = 0; i < 3; i++) { wx += B[i][0] * l[i]; wy += B[i][1] * l[i]; wz += B[i][2] * l[i]; }
  let x = wx * c0 - wz * s0, y = wy, z = wx * s0 + wz * c0; const hy = Math.max(0, Math.min(1.15, y / H)), up = Math.min(1, hy * 1.7), four = FOUR[m.k], head = four ? sm3(z / W, .35, .85) * sm3(hy, .2, .4) : sm3(hy, .53, .68);
  const ya = head * q.hd + (z < 0 ? -z / W * q.tl[0] * 1.1 : -z / W * q.tl[0] * .55) * (four ? 1 : .55), pa = q.le[0] * (four ? sm3(hy, .1, .5) * .7 : up * (.6 + .4 * hy)), ra = q.ba[0] * up + X.sway * up, sy = 1 + q.sq[0], sx = 1 - q.sq[0] * .5 + X.br * sm3(hy, .2, .45);
  const cy = Math.cos(ya), ny = Math.sin(ya), cp = Math.cos(pa), np = Math.sin(pa), cr = Math.cos(ra), nr = Math.sin(ra), fr = fall ? Math.sin(fall * 1.5708) * 1.52 : 0, cf = Math.cos(fr), nf = Math.sin(fr);
  const turn = (v, a, b, d) => { let X1 = a * cy + d * ny, Z1 = d * cy - a * ny, Y1 = b * cp - Z1 * np; Z1 = Z1 * cp + b * np; let X2 = X1 * cr + Y1 * nr; Y1 = Y1 * cr - X1 * nr; if (fr) { const t = X2 * cf + Y1 * nf; Y1 = Y1 * cf - X2 * nf; X2 = t; } v[0] = X2 * c0 + Z1 * s0; v[1] = Y1; v[2] = Z1 * c0 - X2 * s0; };
  turn(bO, x * sx * gr, y * sy * gr, z * sx * gr); bO[0] += p[0]; bO[1] += p[1] + (fr ? nf * W * .3 * gr : 0); bO[2] += p[2];
  for (let i = 0; i < 3; i++) { const v = B[i], n = v[1] * v[1]; bS[i] = s[i] * (sy * n + sx * (1 - n)) * gr; turn(bR[i], v[0] * c0 - v[2] * s0, v[1], v[0] * s0 + v[2] * c0); } alive = cfg.plain ? 0 : 4; raw(bO, bR, bL, bS, c, g, L); alive = 0;
}
// the fallen topple over and shrink away instead of blinking out
let fallen = [], hereWas = [];
function stepFallen() {
  const now1 = new Set(mobs); for (const m of hereWas) if (!now1.has(m) && !m.show && !MOBS[m.k].folk && (m.hp <= 0 || guest() && m.flash > .15) && fallen.length < 14 && Math.hypot(m.p[0] - cam[0], m.p[2] - cam[2]) < 40) { m.atk = 0; m.ice = 0; if (!CRUM.start(m)) { m.fall = .001; fallen.push(m); } } hereWas = mobs.slice();
  for (const m of fallen) { const big = MOBS[m.k].boss ? 1.9 : MOBS[m.k].mini ? 1.4 : .85; m.fall += dt / big; m.flash = Math.max(0, (m.flash || 0) - dt * 5); m.go = Math.max(0, (m.go || 0) - dt * 4); const g = groundY(...m.p); if (g !== null && m.p[1] > g) m.p[1] = Math.max(g, m.p[1] - dt * 7); } fallen = fallen.filter(m => m.fall < 1.25); CRUM.step(); CRUM.draw();
}
// ---------- the same for people: cloak, scarf and hair hang from springs, eyes blink and glance about ----------
function figure(P0) {
  const n = performance.now(), o = P0.pos; let q = P0.mo; if (!q) return { ca: .1, cb: .12, cr: 0, sc: .1, sd: .1, bl: 0, ex: 0, ey: 0, si: 0, ti: 0, hy: 0, lean: 0, bank: 0, sq: 0, id: 0 };
  if (!q.n || Math.abs(o[0] - q.x) + Math.abs(o[2] - q.z) > 5) Object.assign(q, { n: n - 16, x: o[0], y: o[1], z: o[2], f: P0.face, A: [.1, 0], B: [.12, 0], R: [0, 0], S: [.1, 0], T: [.1, 0], Q: [0, 0], vx: 0, vz: 0, wv: 0, vy: 0, sd0: q.sd0 ?? Math.random() * 9, L: [0, 0], K: [0, 0], still: 0, ca: .1, cb: .12, cr: 0, sc: .1, sd: .1, bl: 0, ex: 0, ey: 0, si: 0, ti: 0, hy: 0, lean: 0, bank: 0, sq: 0, id: 0 });
  let h = (n - q.n) / 1000; if (h < .002) return q; q.n = n; h = Math.min(h, .05); const k = 1 - Math.exp(-h * 12), vx = (o[0] - q.x) / h, vy = (o[1] - q.y) / h, vz = (o[2] - q.z) / h; q.x = o[0]; q.y = o[1]; q.z = o[2]; const ox = q.vx, oz = q.vz, wy = q.vy; q.vx += (vx - q.vx) * k; q.vz += (vz - q.vz) * k; q.vy += (vy - q.vy) * k; q.wv += (wrapA(P0.face - q.f) / h - q.wv) * k; q.f = P0.face;
  const s = Math.sin(P0.face), c = Math.cos(P0.face), sp = q.vx * s + q.vz * c, sd = q.vx * c - q.vz * s, t = n / 1000 + q.sd0, wind = Math.sin(t * 1.3) * .02 + Math.sin(t * 9 + 1) * .035 * Math.min(1, Math.abs(sp) / 5), ac = ((q.vx - ox) * s + (q.vz - oz) * c) / h, u = h / 2;
  if (wy < -4 && vy > -1 && !q.dn) { q.Q[1] -= Math.min(4.5, -wy * .45); q.dn = 1; } if (vy > -1) q.dn = 0;
  for (let i = 0; i < 2; i++) { spr(q.A, Math.max(-.12, Math.min(1.25, .09 + sp * .1 - q.vy * .07 + Math.abs(q.wv) * .02 + wind)), 9, .42, u); spr(q.B, q.A[0] * 1.12 + wind * 1.5, 11, .3, u); spr(q.R, Math.max(-.6, Math.min(.6, -sd * .09 + q.wv * .05)), 9, .4, u); spr(q.S, Math.max(-.1, Math.min(1.45, .12 + sp * .16 - q.vy * .09 + wind * 2)), 11, .32, u); spr(q.T, q.S[0] * 1.1 + wind * 3, 13, .26, u); spr(q.Q, 0, 17, .36, u); spr(q.L, Math.max(-.14, Math.min(.2, sp * .014 + ac * .007)), 10, .6, u); spr(q.K, Math.max(-.2, Math.min(.2, -q.wv * Math.min(1, Math.abs(sp) / 4) * .035)), 10, .6, u); }
  q.still = Math.hypot(q.vx, q.vz) < .3 && !P0.swing ? q.still + h : 0; const id = sm3(q.still, .6, 1.6), b = t * .27 % 1; Object.assign(q, { ca: q.A[0], cb: q.B[0], cr: q.R[0], sc: q.S[0], sd: q.T[0], sq: q.Q[0], lean: q.L[0], bank: q.K[0], id, bl: b > .965 || Math.sin(t * .31) > .7 && b > .915 && b < .945 ? 1 : 0 });
  const g = Math.floor(t * .6), gx = Math.sin(g * 12.9) * .02, gy = Math.sin(g * 7.7) * .008; q.ex += (gx - q.ex) * (1 - Math.exp(-h * 22)); q.ey += (gy - q.ey) * (1 - Math.exp(-h * 22)); q.si = Math.sin(t * .85) * .02 * id; q.hy = Math.sin(Math.floor(t * .23) * 3.7) * .32 * sm3(q.still, 4, 6); q.ti += (Math.sin(Math.floor(t * .3) * 5.1) * .07 * id - q.wv * .012 - q.ti) * (1 - Math.exp(-h * 5)); return q;
}

// Fighting: every creature has a real box around the body you see, measured from its own model. A blow lands when the
// weapon's path goes through that box, and only as far as the weapon reaches.
const BOXES = {}, REACH = { hand: 3, blade: 3.7, spear: 4.8, scythe: 3.6, hammer: 4.6 }, fxK = () => clamp((opt.fxK ?? 60) / 100, 0, 1.6);
function boxOf(k) {      // half width, half depth, bottom and top. Thin bits such as horns and tails do not count
  if (k === '_p') return [.42, .42, 0, 2]; if (BOXES[k]) return BOXES[k]; const D = MOBS[k]; let b = [D.w || .5, D.w || .5, 0, (D.H || 1.8) * .95];
  try {
    const d = capture(() => mobArt(AM).mob({ id: 1, k, p: [0, 0, 0], v: [0, 0, 0], yaw: 0, t: 1, walk: 0, go: 0, hp: D.hp, hue: .3, atk: 0, dis: 0, wait: 1, sq: 0, air: 0, show: 1 }, LIT)), L = []; let all = 0;
    for (let i = 0; i < d.length; i += 20) { const e = [0, 1, 2].map(r => (Math.abs(d[i + r * 4]) + Math.abs(d[i + r * 4 + 1]) + Math.abs(d[i + r * 4 + 2])) / 2), v = Math.cbrt(e[0] * e[1] * e[2]) ** 2; if (!Number.isFinite(v)) continue; L.push([d[i + 3], d[i + 7], d[i + 11], ...e, v]); all += v; }
    const edge = (a, s) => { let n = 0; for (const q of L.map(q => [q[a] + s * q[a + 3], q[6]]).sort((x, y) => s * (y[0] - x[0]))) { n += q[1]; if (n > all * .035) return q[0]; } return 0; };
    if (L.length) b = [clamp(Math.max(edge(0, 1), -edge(0, -1)), .3, 5), clamp(Math.max(edge(2, 1), -edge(2, -1)), .3, 6), Math.max(-.2, edge(1, -1)), Math.max(.6, edge(1, 1))];
  } catch (e) {}
  return BOXES[k] = b;
}
const bodyKind = m => m.r ? m.r.morph || '_p' : m.k, turnOf = m => m.r ? m.r.face || 0 : m.mo && m.mo.ry !== undefined ? m.mo.ry : m.yaw || 0;
const intoBox = (p, m) => { const a = turnOf(m), c = Math.cos(a), s = Math.sin(a), x = p[0] - m.p[0], z = p[2] - m.p[2]; return [x * c - z * s, p[1] - m.p[1], x * s + z * c]; };
// how far along the line o + d*t the box is met, or -1
function rayBox(o, d, m, grow = .1) {
  const [hx, hz, y0, y1] = boxOf(bodyKind(m)), O = intoBox(o, m), D = intoBox([d[0] + m.p[0], d[1] + m.p[1], d[2] + m.p[2]], m), lo = [-hx - grow, y0 - grow, -hz - grow], hi = [hx + grow, y1 + grow * .6, hz + grow]; let t0 = 0, t1 = 1e9;
  for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-6) { if (O[i] < lo[i] || O[i] > hi[i]) return -1; continue; } let a = (lo[i] - O[i]) / D[i], b = (hi[i] - O[i]) / D[i]; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return -1; }
  return t0;
}
function gapTo(p, m) { const [hx, hz, y0, y1] = boxOf(bodyKind(m)), [u, y, v] = intoBox(p, m); return Math.hypot(Math.max(0, Math.abs(u) - hx), Math.max(0, y0 - y, y - y1), Math.max(0, Math.abs(v) - hz)); }
const wallAt = (d, far) => { for (let t = .2; t < far; t += .2) if (solid(Math.floor(eyeP[0] + d[0] * t), Math.floor(eyeP[1] + d[1] * t), Math.floor(eyeP[2] + d[2] * t))) return t; return far; };
// a swing is a fan of lines from the eye: side to side as wide as the arc, and level with where you look
function swept(list, reach, arc) {
  const out = new Map(), f = forward(), r = [Math.cos(P.yaw), 0, -Math.sin(P.yaw)];
  for (let i = -5; i <= 5; i++) { const a = arc * i / 5, d = norm(f.map((v, j) => v * Math.cos(a) + r[j] * Math.sin(a))), lim = Math.min(reach, wallAt(d, reach) + .3); for (const m of list) { const t = rayBox(eyeP, d, m); if (t >= 0 && t <= lim && !(out.get(m) <= t)) out.set(m, t); } }
  return [...out].sort((a, b) => a[1] - b[1]).map(q => q[0]);
}
const inReach = () => { const W = !P.morph && !P.ride && weapon(), far = !W ? REACH.hand : REACH[W.w] || 24, f = forward(), lim = Math.min(far, wallAt(f, far) + .3); return prey().some(m => { const t = rayBox(eyeP, f, m); return t >= 0 && t <= lim; }); };
let reachT = 0; function stepReach() { if ((reachT -= dt) > 0) return; reachT = .08; $('aim').classList.toggle('near', !!(playing && inReach())); }
// boxes you can see: Settings, Screen, Show hitboxes
function drawBoxes() {
  if (!opt.hitbox || !playing) return; for (const m of [...mobs, ...rivals()]) { if (m.dead || Math.hypot(m.p[0] - cam[0], m.p[2] - cam[2]) > 28) continue; const [hx, hz, y0, y1] = boxOf(bodyKind(m)), a = turnOf(m), c = Math.cos(a), s = Math.sin(a), B = [[c, 0, -s], [0, 1, 0], [s, 0, c]], h = (y1 - y0) / 2, my = (y0 + y1) / 2, w = .035, col = LIFE[m.k] || m.r ? [1, .3, .25] : [.4, 1, .7];
    for (const i of [-1, 1]) for (const j of [-1, 1]) { boxB(m.p, B, [i * hx, my, j * hz], [w, h * 2, w], col, 1.2); boxB(m.p, B, [0, my + i * h, j * hz], [hx * 2, w, w], col, 1.2); boxB(m.p, B, [i * hx, my + j * h, 0], [w, w, hz * 2], col, 1.2); } }
}

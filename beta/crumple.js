// When something is beaten it goes limp and falls apart for real: the same bodies and joints as in Sandbox, landing on the
// blocks of this world. A hard last hit knocks pieces off. You can walk through and kick what is left, until it turns to light.
const CRUM = (() => {
  const { min, max, hypot, floor, random } = Math, R = () => random() * 2 - 1, cubes = new Map(); let W = null, list = [], left = 0, grp = 1, swung = 0;
  const cube = (x, y, z) => { const k = x + ',' + y + ',' + z; let c = cubes.get(k); if (!c) { if (cubes.size > 1500) cubes.clear(); c = PH.body({ fixed: true, half: [.5, .5, .5], p: [x + .5, y + .5, z + .5], fr: .8, m: 1 }); c.x0 = x; c.x1 = x + 1; c.y0 = y; c.y1 = y + 1; c.z0 = z; c.z1 = z + 1; cubes.set(k, c); } return c; };
  const near = b => { const out = [], e = .06; for (let y = floor(b.y0 - e); y <= floor(b.y1 + e); y++) for (let x = floor(b.x0 - e); x <= floor(b.x1 + e); x++) for (let z = floor(b.z0 - e); z <= floor(b.z1 + e); z++) if (solid(x, y, z) && out.length < 60) out.push(cube(x, y, z)); return out; };
  const space = () => W ||= PH.space({ near, g: 1.9, height: () => -1e9 });
  const room = () => [0, 40, 70, 110][opt.parts ?? 2] || 40, drop = c => { for (const b of c.B) PH.drop(W, b); };
  function start(m) {
    if (typeof PH === 'undefined' || fxK() <= 0) return false; const D = MOBS[m.k], big = D.boss || D.mini; m.H0 = D.H || 2; const at = [...m.p];
    let pl; try { pl = DOLL.plan(m); } catch (e) { return false; } if (!pl || pl.P.length < 2) return false; space();
    // make room: the oldest ones go first, big ones last
    while (list.length && W.bodies.length + pl.P.length > room()) { const o = list.find(c => !c.big) || list[0]; light(o, 6); drop(o); list.splice(list.indexOf(o), 1); }
    const mass = 60 * (D.w || .6) * m.H0, made = new Map(), pin = new Map(), v0 = m.v || [0, 0, 0], sp = hypot(v0[0], v0[2]), k = big ? .8 : 1.15, v = [v0[0] * k, max(1.5, min(4, v0[1] + sp * .2)), v0[2] * k], t = min(6, sp / m.H0 * 1.1), w = sp > .1 ? [v0[2] / sp * t, R() * 1.5, -v0[0] / sp * t] : [R(), R(), R()], g = 9000 + grp++;
    for (const P of pl.P) { const o = DOLL.pose(P, 0); if (!o) continue; if (P.lp) pin.set(P.t, DOLL.pinAt(P)); const b = PH.add(W, PH.body({ p: o.p, q: o.q, half: o.h.map(v => max(.085, v)), m: max(mass * .03, min(mass * .5, mass * o.v / pl.total)) + (P === pl.root ? mass * .18 : 0), v: v.map(q => q + R() * .5), w: w.map(q => q + R() * .6), fr: .75, grp: 0, spin: .4, drag: .06, noGround: true }));
      b.D = o.D.map(d => { const f = i => { const l = hypot(d[i], d[i + 1], d[i + 2]) || 1e-6; return [d[i] / l, d[i + 1] / l, d[i + 2] / l, l]; }, a = f(3), c = f(6), e = f(9); return { o: d.slice(0, 3), a, c, e, s: [a[3], c[3], e[3]], col: d.slice(12, 15), g: d[15] }; }); b.P = P; made.set(P.t, b); }
    if (made.size < 2) { for (const b of made.values()) PH.drop(W, b); return false; }
    // how much comes off: a finishing blow far stronger than what was left, and always something from the big ones
    const over = max(0, -(m.hp || 0)) / (D.hp || 10), off = D.boss ? .4 : D.mini ? .3 : over > .8 ? .6 : over > .25 ? .3 : .1, B = [...made.values()];
    for (const [q, b] of made) { const P = b.P; if (!P.up || !made.has(P.up.t) || !pin.has(q)) continue; if (random() < off) { b.vx += R() * 3; b.vy += 1.5 + random() * 3.5; b.vz += R() * 3; b.wx += R() * 7; b.wz += R() * 7; b.cut = 1; continue; } const h = P === pl.head; PH.joint(W, made.get(P.up.t), b, pin.get(q), { hz: 60, lim: h ? .75 : P.limb !== undefined ? P.low ? 1.25 : 1.45 : .6, spring: .5, damp: 1.1, maxT: mass * .5, brF: mass * (big ? 900 : 700) + 700 }); }
    PH.solidify(W, B); const c = { B, t: 0, big, l: D.boss ? 13 : D.mini ? 9 : 6 + random() * 2, c: D.lc || (D.foe ? [1, .55, .3] : [1, .7, .6]), at, S, m }; for (const b of B) b.own = c; list.push(c);
    for (const b of B) if (b.cut) puff([b.x, b.y, b.z], c.c, .7, 4); return true;
  }
  const light = (c, n) => { for (const b of c.B) if (!b.gone) puff([b.x, b.y - .3, b.z], c.c, 1.1, n); };
  function step() {
    if (!W || !list.length) return; const D1 = min(dt, .05);
    // your feet move what lies in the way, and a swing sends it flying
    const p = P.pos, s = P.swing > .8 && now - swung > .3, f = s ? forward() : null; if (s) swung = now; if (playing) for (const c of list) for (const b of c.B) { const x = b.x - p[0], z = b.z - p[2], y = b.y - p[1], d = hypot(x, z); if (d < .62 + b.hx * .5 && y > -.4 && y < 1.9) { const v = min(3.4, hypot(P.vel[0], P.vel[2])) * .9; if (v > .4) { PH.wake(W, b); const q = d || 1; b.vx += (x / q * v - b.vx) * min(1, D1 * 12); b.vz += (z / q * v - b.vz) * min(1, D1 * 12); b.vy += D1 * 9; } } if (f) { const e = sub([b.x, b.y, b.z], eyeP), t = dot(e, f); if (t > 0 && t < 3.6 && len(e.map((q, i) => q - f[i] * t)) < .5 + b.rad * .5) { PH.wake(W, b); b.vx += f[0] * 5.5; b.vy += 2.2 + f[1] * 3; b.vz += f[2] * 5.5; b.wx += R() * 6; b.wz += R() * 6; } } }
    left = min(.05, left + D1); while (left >= 1 / 61) { PH.step(W, 1 / 60); left -= 1 / 60; }
    for (const c of list) { c.t += D1; if (c.S !== S) c.t = 99; const far = hypot(c.at[0] - p[0], c.at[2] - p[2]) > 60; if (far) c.t = 99; if (!c.done && c.t > c.l && c.t < 90) { c.done = 1; light(c, c.big ? 7 : 4); } for (const b of c.B) if (!b.gone && solid(floor(b.x), floor(b.y), floor(b.z)) && !solid(floor(b.x), floor(b.y) + 1, floor(b.z))) { PH.wake(W, b); b.y += D1 * 3; if (b.vy < 0) b.vy = 0; } for (const b of c.B) if (b.y < -20 || !Number.isFinite(b.x)) { c.t = 99; } }
    for (const c of list) if (c.t > c.l + .55) { drop(c); c.out = 1; } list = list.filter(c => !c.out); if (!list.length) { W.bodies.length = 0; W.joints.length = 0; W.man.clear(); W.order.length = 0; if (W.part) W.part.length = 0; }
  }
  const I = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], o3 = [0, 0, 0], O0 = [0, 0, 0];
  function draw() {
    for (const c of list) { const z = c.t > c.l ? max(.01, 1 - (c.t - c.l) / .5) : 1; for (const b of c.B) { if (b.gone) continue; if (!b.L || (b.lt = (b.lt || 0) - dt) < 0) { b.lt = .25; b.L = lightAt(b.x, b.y + .2, b.z); }
      for (const q of b.D) { const [x, y, w] = q.o; o3[0] = b.x + (b.a * x + b.d * y + b.g * w) * z; o3[1] = b.y + (b.b * x + b.e * y + b.h * w) * z; o3[2] = b.z + (b.c * x + b.f * y + b.i * w) * z; for (const [r, v] of [[I[0], q.a], [I[1], q.c], [I[2], q.e]]) { r[0] = b.a * v[0] + b.d * v[1] + b.g * v[2]; r[1] = b.b * v[0] + b.e * v[1] + b.h * v[2]; r[2] = b.c * v[0] + b.f * v[1] + b.i * v[2]; } AM.boxB(o3, I, O0, z === 1 ? q.s : q.s.map(v => v * z), z === 1 ? q.col : q.col.map((v, i) => v + (c.c[i] - v) * (1 - z)), q.g + (1 - z) * .9, b.L); } } }
  }
  return { start, step, draw, get list() { return list; }, get W() { return W; } };
})();

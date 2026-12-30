// One move for each big boss that nobody else has. The host's game starts it and shares the marked places; every
// player's own game then decides what they feel. Each move is shown on the ground before it bites, and can be beaten.
const ZK = ['dark', 'lamp', 'thorn', 'ice', 'spike', 'heat', 'mirror', 'pull', 'blaze', 'shade'];
const SIGN = {
  king: ['Lights Out', 'Stand in a circle of light, or beside a torch!'], root: ['Thorn Garden', 'Get out of the pink circles!'], rime: ['Black Ice', 'The ground is slippery. Slide away from the blue circles!'],
  wyrm: ['Scorched Earth', 'The ground is about to burn. Leave the orange circles!'], choir: ['Hall of Mirrors', 'Only one is real. Walk into a reflection to break it.'], gnash: ['Dinner Time', 'It is pulling you in. Run the other way!'], sun: ['Noon', 'Hide behind a dark stone, or anything solid!'] };
let zones = [], zoneN = 0, zHurt = 0, zSaid = 0; const zSky = { dark: 0, blaze: 0, heat: 0, ice: 0 };
const zOn = z => z.t >= z.w && z.t < z.w + z.l, zIn = (z, p, pad = 0) => Math.hypot(p[0] - z.x, p[2] - z.z) < z.r + pad;
function sign(m, k) {
  const C = PREY.pos, add = (kind, x, z, r, w, l) => { const y = groundY(x, C[1] + 3, z); if (y === null && kind !== 'dark' && kind !== 'blaze') return; zones.push({ id: ++zoneN, b: m.id, bk: k, k: kind, x, y: y ?? m.p[1], z, r, t: 0, w, l }); }, ring = (n, a0, b0, f) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .7, r = a0 + Math.random() * (b0 - a0); f(Math.cos(a) * r, Math.sin(a) * r, i); } };
  if (k === 'king') { add('dark', C[0], C[2], 30, 2.6, 7); ring(3, 5, 9, (x, z) => add('lamp', C[0] + x, C[2] + z, 3, 2.6, 7)); }
  if (k === 'root') { add('thorn', C[0], C[2], 2.3, 1.6, 5); ring(7, 3.5, 10, (x, z) => add('thorn', C[0] + x, C[2] + z, 2.3, 1.6, 5)); }
  if (k === 'rime') { add('ice', C[0], C[2], 15, 1, 8.5); for (let j = 0; j < 3; j++) ring(4, 0, 9, (x, z) => add('spike', C[0] + x, C[2] + z, 2, 2 + j * 2.2, .5)); }
  if (k === 'wyrm') { const a = Math.atan2(C[0] - m.p[0], C[2] - m.p[2]); for (let i = -1; i < 2; i++) for (let j = 0; j < 4; j++) add('heat', C[0] + Math.sin(a + i * .8) * (j * 4.4 - 3), C[2] + Math.cos(a + i * .8) * (j * 4.4 - 3), 2.3, 1.5 + j * .3, 5.5); }
  if (k === 'choir') { const n = 5, r = clamp(Math.hypot(m.p[0] - C[0], m.p[2] - C[2]), 7, 11), a = Math.random() * 6.283; add('mirror', C[0], C[2], r, .4, 9); const z = zones[zones.length - 1]; if (z && z.k === 'mirror') { z.a = a; const x = C[0] + Math.sin(a) * r, q = C[2] + Math.cos(a) * r; if (!solid(Math.floor(x), Math.floor(m.p[1] + 1), Math.floor(q))) { m.p[0] = x; m.p[2] = q; } } }
  if (k === 'gnash') { add('pull', m.p[0], m.p[2], 20, 1.2, 3.2); m.stun = 4.4; }
  if (k === 'sun') { add('blaze', m.p[0], m.p[2], 34, 3.6, .5); ring(4, 4, 8, (x, z) => add('shade', C[0] + x, C[2] + z, 2.1, 3.6, .7)); }
}
function stepMoves() {
  if (!S) return; if (!guest()) {
    for (const m of mobs) { const D = MOBS[m.k]; if (!D.boss || m.dead || TUT || S.mode === 'build' && !m.tough) continue; if ((m.stun || 0) > 0 && !zones.some(z => z.b === m.id) || m.ice > 0) continue; PREY = NET ? NET.target(m) : P; const d = Math.hypot(PREY.pos[0] - m.p[0], PREY.pos[2] - m.p[2]); if (d > 34 || !playing && PREY === P) continue; if (zones.some(z => z.b === m.id)) continue;
      m.sig = (m.sig ?? 6) - dt; if (m.sig > 0) continue; m.sig = m.rage ? 6 : 9; const ks = Object.keys(SIGN), k = SIGN[m.k] ? m.k : ks[Math.random() * ks.length | 0]; sign(m, k); m.cd = Math.max(m.cd || 0, m.t + 2); } PREY = P;
    zones = zones.filter(z => z.t < z.w + z.l && mobs.some(m => m.id === z.b && !m.dead)); }
  P.slip = P.stuck = false; let hurtN = 0, why = null; const me = P.pos, live = playing && !P.fly || playing && P.vel[1] < 1, low = z => Math.abs(me[1] - z.y) < 2.2, on = { dark: 0, blaze: 0, heat: 0, ice: 0 };
  for (const z of zones) { const was = zOn(z); z.t += dt; const now1 = zOn(z), near = zIn(z, me, 14);
    if (near && playing && z.bk && z.id > zSaid && zones.find(q => q.bk === z.bk && q.b === z.b) === z) { zSaid = Math.max(...zones.map(q => q.id)); toast(`${SIGN[z.bk][0]}! ${SIGN[z.bk][1]}`, 4); sound('chirp'); sound('zap'); }
    if (z.k === 'dark' && near) on.dark = z.t < z.w ? z.t / z.w * .55 : z.t < z.w + z.l ? 1 : 0; if (z.k === 'blaze' && near) on.blaze = z.t < z.w ? z.t / z.w * .7 : 1; if (z.k === 'heat' && near) on.heat = .8; if (z.k === 'ice' && near) on.ice = .7;
    if (now1 && !was && near) { if (z.k === 'spike') { sound('hit'); puff([z.x, z.y, z.z], [.7, .92, 1], 2, 14); if (live && zIn(z, me, .2) && low(z)) { hurt(15); P.vel[1] = 6; } } if (z.k === 'thorn' || z.k === 'heat') { sound('hit'); puff([z.x, z.y, z.z], z.k === 'heat' ? [1, .5, .15] : [1, .35, .6], 1.6, 10); }
      if (z.k === 'blaze') { sound('boom'); shake = 1.6; const b = mobs.find(m => MOBS[m.k].boss), from = b ? mid(b) : [z.x, z.y + 5, z.z], safe = zones.some(q => q.k === 'shade' && zIn(q, me, .3)) || !sight(from, eyeP); if (playing) { if (safe) toast('Safe in the shade', 1.5); else { hurt(38); knock(me[0] - from[0], me[2] - from[2], 12); } } } }
    if (!now1 || !playing) continue;
    if (z.k === 'ice' && zIn(z, me) && low(z)) P.slip = true; if (z.k === 'thorn' && live && zIn(z, me) && low(z)) { hurtN = Math.max(hurtN, 9); P.stuck = true; } if (z.k === 'heat' && live && zIn(z, me) && low(z)) hurtN = Math.max(hurtN, 11);
    if (z.k === 'dark' && zIn(z, me)) { const l = lightAt(...eyeP), lit = zones.some(q => q.k === 'lamp' && zIn(q, me, .2)) || Math.max(l[1], l[2], l[3]) > .35; if (!lit) hurtN = Math.max(hurtN, 7); }
    if (z.k === 'pull' && zIn(z, me)) { const dx = z.x - me[0], dz = z.z - me[2], d = Math.hypot(dx, dz) || 1; if (d > 1.5) { const f = (P.ground ? 62 : 26) * dt; P.vel[0] += dx / d * f; P.vel[2] += dz / d * f; } if (d < 3.4 && !z.bit) { z.bit = 1; sound('slam'); hurt(30); P.vel = [-dx / d * 15, 7, -dz / d * 15]; } }
  }
  if (hurtN && (zHurt -= dt) <= 0) { zHurt = .5; hurt(hurtN * .5); } else if (!hurtN) zHurt = Math.min(zHurt, .1);
  for (const k in zSky) zSky[k] += (on[k] - zSky[k]) * Math.min(1, dt * (k === 'blaze' ? 4 : 2.4));
}
function moveSky() {
  const d = zSky.dark, b = zSky.blaze, h = zSky.heat, i = zSky.ice; if (d > .01) { env.lc = env.lc.map(v => v * (1 - d * .95)); env.zen = mix3(env.zen, [.012, .004, .03], d * .97); env.hor = mix3(env.hor, [.06, .02, .11], d * .95); env.glow = env.glow.map(v => v * (1 - d)); env.day *= 1 - d * .9; }
  if (b > .01) { env.lc = mix3(env.lc, [6, 4.6, 2.4], b * .7); env.zen = mix3(env.zen, [.95, .6, .2], b * .8); env.hor = mix3(env.hor, [1.3, .95, .5], b * .85); } if (h > .01) env.hor = mix3(env.hor, [.95, .3, .08].map(v => v * (.3 + env.day * .7)), h * .6); if (i > .01) env.hor = mix3(env.hor, [.6, .85, 1].map(v => v * (.25 + env.day * .75)), i * .6);
}
const ZC = { lamp: [1, .75, .25], thorn: [1, .12, .5], ice: [.6, .9, 1], spike: [.1, .45, 1], heat: [1, .3, .02], pull: [1, .6, .2], shade: [.4, .2, .95] };
function drawMoves(A) {
  const I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], sn = Math.sin, cs = Math.cos;
  for (const z of zones) { if (Math.hypot(z.x - cam[0], z.z - cam[2]) > radius * 16) continue; const act = zOn(z), c = ZC[z.k], q = clamp(z.t / z.w, 0, 1), up = act ? Math.min(1, (z.t - z.w) * 7) * Math.min(1, (z.w + z.l - z.t) * 4) : 0, L = [.7, 0, 0, 0];
    if (c && z.k !== 'pull') { const n = z.k === 'ice' ? 44 : 18, R = z.r, g = act ? .55 : .3 + q * .35 + (sn(z.t * 14) > 0 ? .25 : 0); for (let i = 0; i < n; i++) { const a = i / n * 6.283; boxB([z.x + cs(a) * R, z.y + .07, z.z + sn(a) * R], [[cs(a), 0, sn(a)], [0, 1, 0], [-sn(a), 0, cs(a)]], [0, 0, 0], [.2, .12, 5.4 * R / n], c, g, L); } if (!act && z.k !== 'ice' && z.k !== 'lamp' && z.k !== 'shade') for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; boxB([z.x + cs(a) * R * q, z.y + .06, z.z + sn(a) * R * q], I, [0, 0, 0], [.14, .06, .14], c, 1.4, L); } }
    if (z.k === 'thorn' && up) for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .35 + (i % 3) * .75, B = rot(rot(I, 0, sn(a) * .5), 2, cs(a) * -.5), h = (1.5 + (i % 4) * .35) * up; boxB([z.x + cs(a) * r, z.y, z.z + sn(a) * r], B, [0, h / 2, 0], [.2, h, .2], [.36, .1, .26], .05, L); boxB([z.x + cs(a) * r, z.y, z.z + sn(a) * r], B, [0, h + .1, 0], [.1, .36, .1], [1, .55, .75], .8, L); for (const e of [-1, 1]) boxB([z.x + cs(a) * r, z.y, z.z + sn(a) * r], B, [e * .15, h * .6, 0], [.24, .06, .06], [1, .4, .6], .3, L); }
    if (z.k === 'heat' && up) for (let i = 0; i < 11; i++) { const a = i * 2.4, r = Math.sqrt(i / 11) * z.r, h = (.6 + .5 * sn(now * 9 + i * 2)) * up; boxB([z.x + cs(a) * r, z.y + h * .5, z.z + sn(a) * r], A.B0(now * 2 + i), [0, 0, 0], [.42 * up, h + .15, .42 * up], i % 3 ? [1, .3, .04] : [1, .62, .14], .75, [0, 0, 0, 0]); }
    if (z.k === 'spike' && z.t > z.w - .12) for (let i = 0; i < 7; i++) { const a = i * .9, r = i ? 1.1 : 0, h = (i ? 1.5 : 2.6) * Math.min(1, (z.t - z.w + .12) * 9); boxB([z.x + cs(a) * r, z.y, z.z + sn(a) * r], rot(rot(I, 0, sn(a) * .3 * (i ? 1 : 0)), 2, cs(a) * -.3 * (i ? 1 : 0)), [0, h / 2, 0], [.42, h, .42], [.3, .68, .95], .2, L); }
    if (z.k === 'ice') for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt((i + .5) / 46) * z.r * Math.min(1, z.t * 1.4), x = z.x + cs(a) * r, y = groundY(x, z.y + 1, z.z + sn(a) * r); if (y !== null) boxB([x, y + .02, z.z + sn(a) * r], A.B0(i), [0, 0, 0], [1.7, .05, 1.5], i % 4 ? [.3, .62, .85] : [.6, .88, 1], .05, L); }
    if (z.k === 'lamp') { boxB([z.x, z.y + .5, z.z], I, [0, 0, 0], [.3, 1, .3], [.25, .2, .35], 0, L); boxB([z.x, z.y + 1.25 + sn(now * 3) * .05, z.z], A.B0(now), [0, 0, 0], [.55, .55, .55], c, 2.4, L); for (let i = 0; i < 8; i++) { const a = i * .785 + now * .6; boxB([z.x + cs(a) * 2, z.y + .3 + (now * .8 + i * .37) % 1.6, z.z + sn(a) * 2], I, [0, 0, 0], [.07, .07, .07], c, 1.8, L); } }
    if (z.k === 'shade') { const h = 3.4 * Math.min(1, z.t * 2.4); boxB([z.x, z.y + h / 2, z.z], A.B0(z.id), [0, 0, 0], [1.5, h, 1], [.07, .05, .13], 0, L); boxB([z.x, z.y + h * .55, z.z], A.B0(z.id), [0, 0, .5], [.4, .4, .08], c, 1.2, L); }
    if (z.k === 'pull') for (let i = 0; i < 30; i++) { const a = i * 2.4 + z.id, r = z.r * (1 - ((z.t * (act ? 1.3 : .5) + i * .137) % 1)); boxB([z.x + cs(a) * r, z.y + .4 + (i % 4) * .5, z.z + sn(a) * r], [[cs(a), 0, sn(a)], [0, 1, 0], [-sn(a), 0, cs(a)]], [0, 0, 0], [act ? 1.4 : .5, .07, .07], c, 1.3, L); }
    if (z.k === 'mirror' && act) { const real = mobs.find(m => m.k === 'choir') || mobs.find(m => MOBS[m.k].boss); z.gone ||= {}; if (real) for (let i = 1; i < 5; i++) { if (z.gone[i]) continue; const a = (z.a || 0) + i / 5 * 6.283 + z.t * .12, x = z.x + sn(a) * z.r, q = z.z + cs(a) * z.r; if (playing && Math.hypot(x - P.pos[0], q - P.pos[2]) < 2.8) { z.gone[i] = 1; puff([x, z.y + 1.5, q], [.6, 1, .9], 3, 34); sound('zap'); continue; } A.mob({ ...real, p: [x, real.p[1], q], yaw: Math.atan2(P.pos[0] - x, P.pos[2] - q), t: real.t + i * 1.7, atk: 0 }, L); } }
  }
}
const packZones = () => zones.slice(0, 16).map(z => [z.id, ZK.indexOf(z.k), Math.round(z.x * 10), Math.round(z.y), Math.round(z.z * 10), Math.round(z.r * 10), Math.round(z.t * 10), Math.round(z.w * 10), Math.round(z.l * 10), BOSSES.indexOf(z.bk), Math.round((z.a || 0) * 10), z.b].map(v => v.toString(36)).join('.')).join('|');
function takeZones(s) {      // in a friend's world: keep the ones we know, add new ones, drop what is over
  const seen = new Set(); for (const p of String(s || '').split('|').slice(0, 16)) { const v = p.split('.').map(q => parseInt(q, 36)); if (v.length < 12 || v.some(q => !Number.isFinite(q))) continue; const [id, k, x, y, z, r, t, w, l, bk, a, b] = v; if (!ZK[k] || !SIGN[BOSSES[bk]]) continue; seen.add(id); if (zones.some(q => q.id === id)) continue; if (y < -2 || y > CH) continue; zones.push({ id, k: ZK[k], x: x / 10, y, z: z / 10, r: clamp(r / 10, 0, 40), t: clamp(t / 10, 0, 30), w: clamp(w / 10, 0, 12), l: clamp(l / 10, 0, 15), bk: BOSSES[bk], a: a / 10, b }); }
  zones = zones.filter(z => seen.has(z.id) && z.t < z.w + z.l + .5);
}

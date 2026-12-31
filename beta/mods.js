// Armour, vehicles and mods. A mod is only a list of settings (names, numbers and colours), never program code,
// so a mod from a stranger cannot do anything the sliders in the editor could not. Every value is checked on the way in.
const wornTiers = () => S.worn.map(id => id && BLOCKS[id] && BLOCKS[id].wear !== undefined && has(id) ? BLOCKS[id].tier : -1), shieldOf = () => S.worn.reduce((a, id) => a + (id && BLOCKS[id] && has(id) ? BLOCKS[id].def || 0 : 0), 0);
function wearIt(id, k = BLOCKS[id].wear) { S.worn[k] = id; dirtySave = true; if (id) sound('place'); if (NET) NET.me(); }

// ---------- pictures of any model, painted from the very same boxes the game draws ----------
function capture(fn) { const n = nInst, c = cam; nInst = 0; cam = [0, 0, 0]; const keep = inst.slice(0, 20 * 200); fn(); const out = Array.from(inst.subarray(0, nInst * 20)); inst.set(keep); nInst = n; cam = c; return out; }
function paint(cv, d, yaw = -.6, tilt = .35) {
  const W = cv.width, H = cv.height, g = cv.getContext('2d'), faces = [], cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt); let x0 = 9e9, x1 = -9e9, y0 = 9e9, y1 = -9e9;
  const see = p => { const x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy; return [x, p[1] * ct - z * st, p[1] * st + z * ct]; };
  for (let i = 0; i < d.length; i += 20) { const at = (a, b, c) => see([0, 1, 2].map(r => d[i + r * 4] * a + d[i + r * 4 + 1] * b + d[i + r * 4 + 2] * c + d[i + r * 4 + 3])), col = [0, 1, 2].map(k => clamp(d[i + 12 + k], 0, 1) ** .55 * 255), e = d[i + 15];
    for (let a = 0; a < 3; a++) for (const s of [-.5, .5]) { const v = (u, w) => { const q = [0, 0, 0]; q[a] = s; q[(a + 1) % 3] = u; q[(a + 2) % 3] = w; return at(...q); }, q = [v(-.5, -.5), v(.5, -.5), v(.5, .5), v(-.5, .5)], c0 = at(0, 0, 0), m = q[0].map((_, k) => (q[0][k] + q[2][k]) / 2 - c0[k]), l = Math.hypot(...m) || 1; if (m[2] / l < .02) continue; const li = e > .55 ? 1.12 : .55 + .35 * Math.max(0, m[1] / l) + .3 * Math.max(0, m[2] / l); faces.push([q, col.map(v => Math.min(255, v * li))]); for (const p of q) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } } }
  g.clearRect(0, 0, W, H); if (!faces.length) return; const k = Math.min(W / (x1 - x0), H / (y1 - y0)) * .88, ox = W / 2 - (x0 + x1) / 2 * k, oy = H / 2 + (y0 + y1) / 2 * k, im = g.createImageData(W, H), px = im.data, Z = new Float32Array(W * H).fill(-1e9);
  for (const [q0, c] of faces) { const q = q0.map(p => [ox + p[0] * k, oy - p[1] * k, p[2]]), [a, b, , e] = q, ux = b[0] - a[0], uy = b[1] - a[1], vx = e[0] - a[0], vy = e[1] - a[1], D = ux * vy - uy * vx; if (Math.abs(D) < .01) continue; const xs = q.map(p => p[0]), ys = q.map(p => p[1]), X1 = Math.min(W - 1, Math.ceil(Math.max(...xs))), Y1 = Math.min(H - 1, Math.ceil(Math.max(...ys)));
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Y1; y++) for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= X1; x++) { const X = x + .5 - a[0], Y = y + .5 - a[1], u = (X * vy - Y * vx) / D, v = (Y * ux - X * uy) / D; if (u < 0 || v < 0 || u > 1 || v > 1) continue; const z = a[2] + (b[2] - a[2]) * u + (e[2] - a[2]) * v, i = y * W + x; if (z <= Z[i]) continue; Z[i] = z; px[i * 4] = c[0]; px[i * 4 + 1] = c[1]; px[i * 4 + 2] = c[2]; px[i * 4 + 3] = 255; } }
  g.putImageData(im, 0, 0);
}
const MOD0 = BLOCKS.length, I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], O3 = [0, 0, 0], LIT = [1, 0, 0, 0];
function snap(fn, yaw, tilt) { const big = document.createElement('canvas'), c = document.createElement('canvas'); big.width = big.height = 288; c.width = c.height = 144; paint(big, capture(fn), yaw, tilt); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, 144, 144); return c; }
// armour icons: the piece on its own, taken from the same shapes your character wears
function wearArt(t, k) {
  const T = TIERS[t], v = T.v, g = T.g, dk = v.map(q => q * .55), li = v.map(q => Math.min(1, q * 1.4)), b = (l, s, c, e = 0) => boxB(O3, I3, l, s, c, e, LIT), gem = t > 3 ? [1, .8, .5] : li;
  if (k === 0) { b([0, .22, 0], [.5, .2, .5], v, g); b([0, 0, -.2], [.5, .4, .1], v, g); for (const e of [-1, 1]) { b([e * .22, 0, 0], [.07, .36, .4], v, g); if (t > 4) b([e * .2, .4, .06], [.06, .22, .06], li, .5); } b([0, .13, .24], [.5, .07, .05], li, g); b([0, .35, 0], [.1, .1, .44], li, g); }
  if (k === 1) { b([0, 0, 0], [.56, .5, .36], v, g); b([0, -.28, 0], [.5, .1, .34], dk); b([0, .02, .2], [.07, .38, .04], li, g); b([0, .1, .21], [.14, .14, .04], gem, t > 3 ? 1 : g); for (const e of [-1, 1]) { b([e * .36, .2, 0], [.24, .16, .32], v, g); b([e * .37, .3, 0], [.15, .07, .24], li, g); } }
  if (k === 2) { b([0, .3, 0], [.54, .13, .34], dk); for (const e of [-1, 1]) { b([e * .15, .1, 0], [.23, .34, .28], v, g); b([e * .15, -.22, .01], [.21, .3, .25], v, g); b([e * .15, -.06, .13], [.16, .14, .1], li, g); } }
  if (k === 3) for (const e of [-1, 1]) { b([e * .17, .1, -.05], [.24, .3, .26], v, g); b([e * .17, -.1, .05], [.25, .16, .44], v, g); b([e * .17, .25, -.05], [.27, .07, .29], dk); b([e * .17, -.05, .27], [.2, .08, .05], li, g); }
}
for (let i = 94; i < 164; i++) if (i < 122 || i > 149 && BLOCKS[i].wear !== undefined) icons[i] = snap(() => wearArt(BLOCKS[i].tier, BLOCKS[i].wear), -.55, .32);

// ---------- vehicles ----------
const RIDES = ['Kart', 'Hoverboard', 'Flyer', 'Boat'], SEAT = [-.18, .42, -.05, -.34];
function vehicle(V, o, B, spin, z, L, t = now) {
  const [m, tr, gl1] = V.c, dk = m.map(v => v * .5), b = (l, s, c, g = 0) => boxB(o, B, l.map(v => v * z), s.map(v => v * z), c, g, L), black = [.06, .05, .08];
  if (V.k === 0) { b([0, .42, -.1], [1.05, .22, 2.3], m); b([0, .56, .85], [.86, .2, .8], m); b([0, .67, .8], [.16, .04, .8], tr, .1); b([0, .4, 1.28], [1.15, .16, .14], tr); b([0, .62, -.62], [.62, .5, .14], dk); b([0, .5, -.2], [.6, .1, .7], black); for (const e of [-1, 1]) { b([e * .52, .55, -.3], [.12, .2, 1.3], tr); b([e * .34, .56, 1.27], [.2, .13, .06], gl1, 2); b([e * .38, .5, -1.27], [.18, .1, .05], [1, .15, .1], 1.4); b([e * .3, .36, -1.35], [.13, .13, .24], black); b([e * .4, .88, -1.05], [.07, .44, .1], dk); } b([0, 1.1, -1.08], [1.25, .06, .34], tr); b([0, .82, .32], [.3, .05, .05], black);
    for (const e of [-1, 1]) for (const f of [-1, 1]) { const c = at0(o, B, [e * .66 * z, .3 * z, (f > 0 ? .82 : -.8) * z]), R = rot(B, 0, spin); for (let i = 0; i < 4; i++) boxB(c, rot(R, 0, i * .785), O3, [.24 * z, .6 * z, .26 * z], black, 0, L); boxB(c, R, [e * .125 * z, 0, 0], [.03 * z, .26 * z, .26 * z], tr, .1, L); } }
  if (V.k === 1) { const h = .28 + Math.sin(t * 3) * .03; b([0, h, 0], [.62, .09, 1.7], m); b([0, h + .05, 0], [.4, .03, 1.3], dk); for (const e of [-1, 1]) { b([0, h + .05, e * .95], [.5, .08, .34], tr); b([e * .3, h - .02, 0], [.07, .06, 1.5], gl1, 2); b([e * .22, h - .1, -.6], [.16, .14, .34], black); b([0, h - .12, e * .55], [.34, .04, .34], gl1, 2.2); } b([0, h + .2, -.95], [.06, .3, .3], tr); }
  if (V.k === 2) { b([0, .5, 0], [.62, .4, 2.5], m); b([0, .52, 1.4], [.4, .28, .5], tr); b([0, .74, .55], [.44, .22, .1], gl1, .5); b([0, .7, -.1], [.46, .08, .8], black); for (const e of [-1, 1]) { b([e * 1.05, .52, -.1], [1.6, .08, .78], m); b([e * 1.85, .56, -.2], [.22, .12, .9], tr); b([e * .95, .38, -.15], [.26, .26, .9], dk); b([e * .95, .38, -.68], [.18, .18, .2], gl1, 2.2 + Math.sin(t * 20) * .4); b([e * .45, .66, -1.2], [.6, .06, .4], tr); } b([0, .95, -1.2], [.08, .6, .46], tr); }
  if (V.k === 3) { b([0, .22, 0], [.9, .24, 2.3], m); b([0, .26, 1.3], [.56, .26, .46], m); b([0, .34, 1.6], [.24, .3, .24], tr); for (const e of [-1, 1]) b([e * .48, .4, 0], [.1, .22, 2.3], tr); b([0, .4, -1.15], [.9, .24, .1], tr); b([0, 1.15, .55], [.08, 1.6, .08], dk); for (let i = 0; i < 4; i++) b([0, .85 + i * .28, .6 + Math.sin(i * 1.1) * .16], [1.15 - i * .2, .27, .05], i % 2 ? tr : [.92, .88, .82]); b([0, .6, 1.62], [.16, .2, .16], gl1, 2); }
}
const drawRide = (A, p, face, V, spin, tilt = 0, roll = 0, sag = 0) => vehicle(V, [p[0], p[1] + sag, p[2]], rot(rot(A.B0(face), 0, -tilt), 2, roll), spin, V.z, lightAt(p[0], p[1] + 1, p[2])), ridePos = p => p.ride ? [p.pos[0], p.pos[1] + (p.sag || 0) + SEAT[BLOCKS[p.ride].ride.k] * BLOCKS[p.ride].ride.z, p.pos[2]] : p.pos;
let camWas = 0, bump = 0, flood = 0; const RIDE_W = [.62, .4, .7, .6], TIPS = ['W A S D to drive, Space to hop, Shift for a boost, X to get out. Keep out of deep water', 'W A S D to ride, Space to leap, X to get off. It glides over water', 'W A S D to fly, Space up, Shift down, X to get out', 'W A S D to sail, Shift for more wind, X to get out'];
const wetAt = y => block(Math.floor(P.pos[0]), Math.floor(P.pos[1] + y), Math.floor(P.pos[2])) === 12;
function mount(id) {
  if (P.ride) { P.ride = 0; ANI.out = camWas ? 0 : 1; camMode = camWas; sound('place'); return toast('You hop out', 1.2); } if (!id || !BLOCKS[id].ride) return; const k = BLOCKS[id].ride.k; if (k === 0 && wetAt(1)) return toast('A kart will not start in deep water. Get to land first.', 3);
  camWas = camMode; Object.assign(P, { ride: id, rideH: P.yaw, spin: 0, fly: false, tilt: 0, roll: 0, sag: 0 }); flood = 0; camMode = 1; SFX.play(BLOCKS[id].snd); toast(coarse ? 'Stick to drive, Dash to hop out' : TIPS[k], 5);
}
function stepRide() {
  if (!chunkAt(Math.floor(P.pos[0]), Math.floor(P.pos[2]))) return; const V = BLOCKS[P.ride].ride, K = V.k; if (hits(P.pos)) { P.pos[1] += dt * 12; P.vel[1] = 0; }
  const fx = clamp((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy[0], -1, 1), fz = clamp((keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) - joy[1], -1, 1), up = keys.Space || keys.tJump, sh = keys.ShiftLeft || keys.ShiftRight, sink = wetAt(.35), deep = wetAt(1), afloat = sink || wetAt(-.15), was = P.ground, v = Math.hypot(P.vel[0], P.vel[2]);
  // a kart is heavy: it sinks, crawls through shallows, and floods if it stays under
  if (K === 0) { flood = deep ? flood + dt : Math.max(0, flood - dt); if (flood > 1.3) { flood = 0; mount(0); P.vel = [P.vel[0] * .3, 3, P.vel[2] * .3]; sound('splash'); return toast('The engine flooded, so you hopped out. Karts cannot cross deep water. Try a boat.', 5); } if (sink && !P.wet && v > 3) { sound('splash'); puff([P.pos[0], P.pos[1] + .6, P.pos[2]], [.7, .9, 1], 0, 18); } }
  const grounded = was || K === 1 && afloat || K === 3 && afloat, boost = sh && K !== 2 && fz > 0 && !(K === 0 && sink) ? 1.45 : 1, roll = K === 0 || K === 3 ? clamp(v / 5, 0, 1) : 1;   // wheels and rudders only turn you while you move
  P.yaw -= fx * dt * 1.9 * (fz < 0 ? -1 : 1) * Math.min(1, .3 + v / 7) * (K === 0 && !was && !sink ? .4 : 1);
  const turn = Math.atan2(Math.sin(P.yaw - P.rideH), Math.cos(P.yaw - P.rideH)) * (1 - Math.exp(-dt * [6.5, 5.5, 4, 3][K] * roll * (K === 0 && !was && !sink ? .3 : 1))); P.rideH += turn;
  const f = dirOf(P.rideH, 0), under = K === 0 && was ? BLOCKS[block(Math.floor(P.pos[0]), Math.floor(P.pos[1] - .3), Math.floor(P.pos[2]))].n : '', ground = /sand(?!stone)/i.test(under) ? .78 : 1, slick = /frost|snow|ice/i.test(under) ? .3 : 1;
  const top = V.sp * boost * (fz < 0 ? .4 : 1) * ground * (K === 0 ? deep ? .1 : sink ? .28 : 1 : K === 3 && !afloat ? .1 : 1), air = K === 0 && !was && !sink, go = f[0] * P.vel[0] + f[2] * P.vel[2], sx = P.vel[0] - f[0] * go, sz = P.vel[2] - f[2] * go;
  const pull = air ? .25 : K === 0 && sink || K === 3 && !afloat ? 5 : fz ? fz * go < 0 ? 4.5 : [1.7, 2.1, 1.8, 1.1][K] : [1.1, .9, 1.4, .6][K], grip = air ? .2 : [8 * slick, 2.6, 3, 2.2][K], ng = go + (fz * top - go) * (1 - Math.exp(-dt * pull)), side = Math.exp(-dt * grip);
  P.vel[0] = f[0] * ng + sx * side; P.vel[2] = f[2] * ng + sz * side;
  const fall = () => { P.vel[1] = Math.max(-26, P.vel[1] - 26 * RULE.gravity * WXS.g * dt); };
  if (K === 2) { let t = (up ? 1 : 0) - (sh || keys.tDown ? 1 : 0); if (afloat) t = Math.max(t, sink ? .6 : 0); if (P.pos[1] > CH + 45) t = Math.min(t, -.2); P.vel[1] += (t * 9 - P.vel[1]) * (1 - Math.exp(-dt * 4)); }
  else if (K === 0) { fall(); if (sink) P.vel[1] = Math.max(P.vel[1], -3.2); }
  else if (sink) P.vel[1] += (3.2 - P.vel[1]) * (1 - Math.exp(-dt * 8)); else if (afloat && P.vel[1] <= .1 && !up) P.vel[1] = 0; else fall();
  if (up && grounded && K !== 2 && !(K === 0 && sink)) { P.vel[1] = [6.8, 11, 0, 3.4][K] * RULE.jump * (.6 + V.j * .4); sound('step'); }
  // the body is as wide as it looks, unless that would leave it stuck in a gap you walked into
  bodyW = RIDE_W[K] * Math.min(V.z, 1.25); if (hits(P.pos)) bodyW = .3;
  P.ground = false; const hs = Math.hypot(P.vel[0], P.vel[2]), drop = P.vel[1]; move(1, P.vel[1] * dt); const g = P.ground, y0 = P.pos[1]; P.ground = was || g; move(0, P.vel[0] * dt); move(2, P.vel[2] * dt); P.ground = g; bodyW = .3;
  const step = P.pos[1] - y0; if (step > .5) { P.sag -= step; P.vel[0] *= .86; P.vel[2] *= .86; P.ground = true; } if (g && drop < -9) { P.sag -= .16; shake = Math.max(shake, .25); sound('place'); }
  const hv = Math.hypot(P.vel[0], P.vel[2]); if (hs > 9 && hv < hs * .45 && step < .5) { shake = Math.max(shake, Math.min(.9, hs / 28)); sound('hit'); for (let i = 0; i < 8; i++) sparks.push({ p: [P.pos[0] + f[0] * 1.2, P.pos[1] + .6, P.pos[2] + f[2] * 1.2], v: [-f[0] * 3 + Math.random() * 3 - 1.5, 2 + Math.random() * 2, -f[2] * 3 + Math.random() * 3 - 1.5], s: .06, l: .4, c: [1, .7, .3], g: 1, L: lightAt(...eyeP) }); }
  P.wet = sink; P.spin += ng * dt / (.3 * V.z);
  // lean with the ground, the turn and the climb
  P.sag *= Math.exp(-dt * 11); let want = 0; if (K === 2) want = clamp(P.vel[1] / 24, -.4, .4); else if (g && !afloat) { const q = 1.05 * V.z, h = s => groundY(P.pos[0] + f[0] * s, P.pos[1] + 1, P.pos[2] + f[2] * s), a = h(q), b = h(-q); if (a !== null && b !== null && Math.abs(a - b) < 1.6) want = Math.atan2(a - b, 2 * q); } else if (afloat && K === 3) want = Math.sin(now * 1.7) * .04 + Math.min(.1, v * .004); else if (!afloat) want = clamp(P.vel[1] / 30, -.35, .35);
  P.tilt += (want - P.tilt) * (1 - Math.exp(-dt * 9)); P.roll += (clamp(turn / Math.max(dt, .001) * [.05, .22, .3, .08][K] * Math.min(1, v / 8), -.6, .6) - P.roll) * (1 - Math.exp(-dt * 7));
  // ramming, dust and engine glow
  if ((bump -= dt) < 0 && v > 7) for (const m of foes()) if (len(sub(mid(m), [P.pos[0], P.pos[1] + .8, P.pos[2]])) < 1.6 * V.z + wide(m)) { bump = .4; lastW = null; hit(m, v * .55, norm([P.vel[0], 0, P.vel[2]]), 11); shake = Math.max(shake, .5); break; }
  if (cfg.parts && v > 5 && Math.random() < dt * (boost > 1 ? 60 : 24)) { const fl = V.k !== 0 || boost > 1, u = target && !fl ? shades[target.b][0] : [.5, .42, .36]; sparks.push({ p: [P.pos[0] - f[0] * 1.3 * V.z + (Math.random() - .5) * .6, P.pos[1] + .25, P.pos[2] - f[2] * 1.3 * V.z + (Math.random() - .5) * .6], v: [-f[0] * 2, 1 + Math.random(), -f[2] * 2], s: .07 + Math.random() * .09, l: .6, c: fl ? V.c[2] : u, g: fl ? 2 : 0, L: lightAt(...eyeP) }); }
  if (P.pos[1] < -10) P.pos = [...spawn];
}
const hex4 = c => c.reduce((a, v) => a * 16 + Math.round(clamp(v, 0, 1) ** .6 * 15), 0), rideCode = () => { if (!P.ride) return 0; const V = BLOCKS[P.ride].ride; return 1 + V.k + 4 * (Math.round(V.z * 10) + 32 * (hex4(V.c[0]) + 4096 * (hex4(V.c[1]) + 4096 * hex4(V.c[2])))); };
const rideFrom = n => { n = Math.max(0, n - 1); const k = n % 4; n = Math.floor(n / 4); const z = clamp((n % 32) / 10, .6, 1.6); n = Math.floor(n / 32); const c = []; for (let i = 0; i < 3; i++) { const q = n % 4096; c.push([q >> 8, q >> 4 & 15, q & 15].map(v => (v / 15) ** 1.67)); n = Math.floor(n / 4096); } return { k, z, c }; };

// ---------- modded weapons ----------
const STYLES = [['Blade', 'blade', 34, 6], ['Great hammer', 'hammer', 38, 10], ['Spear', 'spear', 84, 9], ['Scythe', 'scythe', 86, 15], ['Bow', 'bow', 35, 9], ['Lightning staff', 'staff', 37, 8], ['Ice bloom', 'frost', 85, 7], ['Beam', 'lance', 39, 2.6]], EFFECTS = ['Nothing extra', 'Burns', 'Freezes', 'Chain lightning', 'Explodes', 'Heals you', 'Launches foes'];
let inFx = false, burns = [];
function modHit(m, W, d) {
  if (inFx || W.fx === 0) return; const was = lastW; inFx = true; lastW = null; const p = mid(m);
  if (W.fx === 1) { const b = burns.find(b => b.m === m); if (b) b.n = 5; else burns.push({ m, n: 5, t: .5 }); } if (W.fx === 2) { m.ice = MOBS[m.k].boss ? .4 : 1.6; if (guest()) NET.op('f,' + m.id); puff(p, [.55, .85, 1], 1.4, 12); }
  if (W.fx === 3) for (const q of foes().filter(q => q !== m && len(sub(mid(q), p)) < 7).slice(0, 2)) { fx.push({ k: 'bolt', a: p, b: mid(q), t: 0, l: .25, c: W.lc }); hit(q, 4, norm(sub(mid(q), p)), 3); }
  if (W.fx === 4) { boom(p, 2.6, 4, W.lc); shake = Math.max(shake, .3); } if (W.fx === 5) S.glow = Math.min(100, S.glow + 4); if (W.fx === 6 && !guest() && !MOBS[m.k].boss) { m.v[1] = 10; m.stun = .9; } inFx = false; lastW = was;
}
setInterval(() => { if (!playing || !burns.length) return; const was = lastW; inFx = true; lastW = null; for (const b of burns) { b.n--; if (b.m.dead || !mobs.includes(b.m)) { b.n = 0; continue; } puff(mid(b.m), [1, .45, .12], 2.4, 8); hit(b.m, 1.5, [0, 0, 0], 0); } inFx = false; lastW = was; burns = burns.filter(b => b.n > 0); }, 500);
function modModel(W, o, B, L) {
  if (W.ride) return vehicle({ ...W.ride }, at0(o, B, [0, .1, 0]), rot(B, 1, now), 0, .2, L); if (!W.base) return boxB(o, rot(B, 1, now), [0, .12, 0], [.14, .2, .14], [.5, .4, .6], .2, L);
  const n = nInst; model(W.base, o, B, L); const [main, edge, grip] = W.col, z = W.size;
  for (let i = n * 20; i < nInst * 20; i += 20) { for (let r = 0; r < 3; r++) { const j = i + r * 4, c = o[r] - cam[r]; inst[j] *= z; inst[j + 1] *= z; inst[j + 2] *= z; inst[j + 3] = c + (inst[j + 3] - c) * z; } const c = inst.subarray(i + 12, i + 16), v = Math.max(c[0], c[1], c[2]), k = c[3] > .55 ? edge : v < .16 ? grip : main, f = c[3] > .55 ? 1 : .7 + Math.min(.45, v * .5); for (let q = 0; q < 3; q++) c[q] = k[q] * f; }
}

// ---------- mods: checking, saving and switching on ----------
const RULES = { jump: ['Jump height', .5, 3], gravity: ['Gravity', .2, 2], run: ['Running speed', .5, 3], dig: ['Digging speed', .5, 5], luck: ['Ore from each vein block', 1, 5], foe: ['Harm from foes', 0, 3] }, RULE = { jump: 1, gravity: 1, run: 1, dig: 1, luck: 1, foe: 1, morph: 0 };
const COSTS = [['Cheap', { 11: 4, 40: 2 }, { 11: 8, 55: 2 }], ['Fair', { 26: 3, 40: 8 }, { 26: 4, 56: 3, 40: 6 }], ['Hard to get', { 58: 2, 26: 3, 40: 20 }, { 58: 2, 57: 4, 40: 20 }]];
const numIn = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; }, words = (s, n, d) => String(s ?? '').replace(/[^\p{L}\p{N} .,!?'’&:()+-]/gu, '').trim().slice(0, n) || d, hexOk = (s, d) => /^#[0-9a-f]{6}$/i.test(s) ? s.toLowerCase() : d, rnd = () => Math.random().toString(36).slice(2, 8), lin = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 1.35);
// a mod's sound is seven numbers: wave, pitch, pitch it slides to, length, hiss, repeats, wobble
const WAVES = ['Soft', 'Hollow', 'Buzzy', 'Beepy'], SND = { w: [0, 3, 0], f: [40, 3000, 400], to: [40, 3000, 200], d: [.05, 1.5, .25], n: [0, 1, .4], r: [1, 6, 1], v: [0, 40, 0] };
const cleanSnd = q => { if (!q || typeof q !== 'object') return null; const c = {}; for (const k in SND) c[k] = +numIn(q[k], ...SND[k]).toFixed(2); c.w |= 0; c.r |= 0; return c; };
// anything without a sound of its own gets one made from its name and type, so no two are alike
const autoSnd = i => { let h = 9; for (const c of i.n + i.id) h = h * 33 + c.charCodeAt(0) >>> 0; const u = (h % 100) / 100, z = i.z || 1; return cleanSnd(i.t === 'v' ? { w: i.k === 0 ? 2 : 1, f: (300 + u * 300) / z, to: (300 + u * 380) / z, d: .22, n: 0, r: 2, v: i.k === 2 ? 9 : 0 } : [{ f: 900, to: 2200, d: .16, n: .8 }, { f: 150, to: 45, d: .4, n: .7, w: 1 }, { f: 1300, to: 500, d: .12, n: .7 }, { f: 500, to: 1500, d: .28, n: .8 }, { f: 520, to: 140, d: .2, n: .3, w: 1 }, { f: 1500, to: 120, d: .3, n: .6, w: 2, v: 30 }, { f: 1900, to: 700, d: .35, n: .3, r: 3 }, { f: 700, to: 760, d: .12, n: .05, w: 2, v: 18 }].map(q => ({ ...q, f: q.f * (.8 + u * .4) / z, to: q.to * (.8 + u * .4) / z }))[i.s]); };
function cleanMod(o) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.items)) throw Error('That is not a Lumengrove mod.'); const ids = new Set();
  const items = o.items.slice(0, 8).filter(i => i && (i.t === 'w' || i.t === 'v')).map(i => { let id = /^[a-z0-9]{1,8}$/.test(i.id) ? i.id : rnd(); while (ids.has(id)) id = rnd(); ids.add(id); const c = [0, 1, 2].map(k => hexOk(i.c && i.c[k], ['#8a5cff', '#ffd98a', '#3a2438'][k])), b = { t: i.t, id, n: words(i.n, 24, i.t === 'w' ? 'My weapon' : 'My ride'), z: numIn(i.z, .6, i.t === 'w' ? 1.8 : 1.5, 1), c, cost: numIn(i.cost, 0, 2, 1) | 0, ...(i.snd ? { snd: cleanSnd(i.snd) || undefined } : {}) };
    return i.t === 'w' ? { ...b, s: numIn(i.s, 0, STYLES.length - 1, 0) | 0, d: numIn(i.d, 1, 40, 8), v: numIn(i.v, .5, 2.5, 1), fx: numIn(i.fx, 0, EFFECTS.length - 1, 0) | 0 } : { ...b, k: numIn(i.k, 0, 3, 0) | 0, sp: numIn(i.sp, 5, 30, 13), j: numIn(i.j, 0, 3, 1) }; });
  const rules = {}; for (const k in RULES) { const v = numIn(o.rules && o.rules[k], RULES[k][1], RULES[k][2], 1); if (v !== 1) rules[k] = v; } if (o.rules && o.rules.morph) rules.morph = 1;
  return { id: /^[a-z0-9-]{2,24}$/.test(o.id) ? o.id : 'm' + rnd() + rnd(), n: words(o.n, 30, 'My mod'), by: words(o.by, 20, 'Player'), about: words(o.about, 140, ''), ...(o.snd ? { snd: cleanSnd(o.snd) || undefined } : {}), items, rules, on: o.on === false ? false : true, own: o.own === true };
}
const RULE_SND = [];
let MODS = (store.get('lumengrove.mods') || []).flatMap(m => { try { return [cleanMod(m)]; } catch { return []; } }).slice(0, 30), modIds = store.get('lumengrove.modids2') || Object.fromEntries(Object.entries(store.get('lumengrove.modids') || {}).map(([k, v]) => [k, v + 100]));
for (const k in modIds) if (!(Number.isInteger(modIds[k]) && modIds[k] >= MOD0 && modIds[k] < 3100)) delete modIds[k];
const RECIPES0 = RECIPES.length, saveMods = () => { if (!store.set('lumengrove.mods', MODS)) say('This browser is out of space, so your mods could not be saved.'); store.set('lumengrove.modids2', modIds); };
// in a friend's world their mods count for everyone, and the world rules are theirs alone
const liveMods = () => { const r = guest() && NET.mods; return r ? [...r, ...MODS.filter(m => !r.some(q => q.id === m.id)).map(m => ({ ...m, rules: {} }))] : MODS; };
function useMods() {
  const MODS = liveMods(); RECIPES.length = RECIPES0; RULE_SND.length = 0; for (const k in RULE) RULE[k] = 1; RULE.morph = 0; let top = Math.max(MOD0 - 1, ...Object.values(modIds));
  for (const m of MODS) for (const i of m.items) { const k = m.id + '/' + i.id; if (!modIds[k]) modIds[k] = ++top; }
  // ids stay the same for ever, so a mod that is switched off never loses the things you made with it
  for (let i = BLOCKS.length; i <= top; i++) BLOCKS[i] = null; for (let i = MOD0; i < BLOCKS.length; i++) { BLOCKS[i] = { n: 'Item from a mod that is off', k: 8, mat: 1, mod: 1, gone: 1, d: 'Turn its mod back on to use it.', hard: 1 }; icons[i] = icons[40]; }
  for (const m of MODS) if (m.on) { if (m.snd) RULE_SND.push([m.rules, m.snd]); for (const k in m.rules) if (k === 'morph') RULE.morph = 1; else RULE[k] = clamp(RULE[k] * m.rules[k], RULES[k][1], RULES[k][2]);
    for (const i of m.items) { const id = modIds[m.id + '/' + i.id], col = i.c.map(lin), from = ` From the mod ${m.n}.`; let b;
      if (i.t === 'w') { const [sn, w, like, base] = STYLES[i.s]; b = { n: i.n, k: 8, mod: 1, w, like, dmg: base, pow: i.d / base, spd: i.v, fx: i.fx, size: i.z, col, lc: col[1].map(v => Math.min(1, v + .1)), base: { ...BLOCKS[like], lc: col[1] }, st: [i.d / 6, i.v * 2.2, [2, 3, 4, 3, 5, 4, 5, 5][i.s]], hard: 1, d: `${sn}. Hits for about ${Math.round(i.d)}${i.fx ? '. ' + EFFECTS[i.fx] : ''}.` + from }; }
      else b = { n: i.n, k: 8, mod: 1, mat: 1, hard: 1, ride: { k: i.k, sp: i.sp, j: i.j, z: i.z, c: col }, d: `${RIDES[i.k]}. Right click to get in, X to get out.` + from };
      b.snd = i.snd || autoSnd(i); BLOCKS[id] = b; icons[id] = itemPic(b); RECIPES.push({ o: id, n: 1, i: COSTS[i.cost][i.t === 'w' ? 1 : 2] }); } }
  RULE.luck = Math.round(RULE.luck); if (window.MORPH1) MORPH1(); if (NET) NET.modsNew(); if (P.ride && !BLOCKS[P.ride].ride) mount(0); if (started) drawBar();
}
const itemPic = b => b.ride ? snap(() => vehicle(b.ride, O3, I3, 0, 1, LIT, 0), -.75, .42) : snap(() => modModel(b, O3, rot(rot(I3, 2, -.6), 1, .7), LIT), -.35, .1);
function addMod(o, on = true) { const m = cleanMod(o); m.on = on; const i = MODS.findIndex(q => q.id === m.id); if (i < 0 && MODS.length >= 30) throw Error('You have 30 mods, which is the most that fit. Remove one first.'); if (i >= 0) MODS[i] = m; else MODS.push(m); useMods(); saveMods(); return m; }

// ---------- sharing: a mod as one line of text ----------
const toCode = m => { const { id, n, by, about, snd, items, rules } = m, b = new TextEncoder().encode(JSON.stringify({ id, n, by, about, snd, items, rules })); let s = ''; for (const v of b) s += String.fromCharCode(v); return 'LGMOD1:' + btoa(s); };
function fromCode(t) { t = String(t).trim(); if (t.length > 60000) throw Error('That is too long to be a mod.'); let o; try { if (t[0] === '{') o = JSON.parse(t); else { const m = /LGMOD1:([A-Za-z0-9+/=\s]+)/.exec(t); o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/\s/g, '')), c => c.charCodeAt(0)))); } } catch { throw Error('That code does not work. Copy all of it, starting with LGMOD1.'); } delete o.own; return o; }

// ---------- the Mods screen ----------
// These packs are not part of the game: each one is its own file, fetched only when you press Download.
const PACKS = [
  { id: 'ember-garage', n: 'Ember Garage', kind: '4 vehicles', about: 'A racing kart, a heavy hauler, a hoverboard and a sail boat.' },
  { id: 'skyforge', n: 'Skyforge', kind: '2 flyers, 1 weapon', about: 'Two flying machines, and a beam to clear the way.' },
  { id: 'storm-arsenal', n: 'Storm Arsenal', kind: '5 weapons', about: 'Oversized weapons that burn, freeze, spark and explode.' },
  { id: 'moon-boots', n: 'Moon Boots', kind: 'New rules', about: 'Weak gravity, huge jumps and a faster run.' },
  { id: 'deep-digger', n: 'Deep Digger', kind: 'New rules, 1 vehicle', about: 'Dig three times faster, get triple ore, and ride home in a mine cart.' },
  { id: 'boss-forms', n: 'Boss Forms', kind: 'New power', about: 'Beat a boss, then press M to become it. Crush foes, or your friends in PvP.' },
  { id: 'frost-parade', n: 'Frost Parade', kind: '3 weapons, 1 vehicle', about: 'Freezing weapons and a fast ice sled.' },
  { id: 'thunder-run', n: 'Thunder Run', kind: '4 vehicles', about: 'The fastest machines there are. Hold on tight.' },
  { id: 'pocket-titans', n: 'Pocket Titans', kind: '4 weapons', about: 'Tiny weapons that swing fast and hit like giants.' },
  { id: 'cloud-harbour', n: 'Cloud Harbour', kind: '3 flyers, 2 boats', about: 'Airships and sail boats for exploring.' },
  { id: 'easy-builder', n: 'Easy Builder', kind: 'New rules', about: 'Dig five times faster, and foes do no harm.' },
  { id: 'nightmare', n: 'Nightmare', kind: 'New rules, 2 weapons', about: 'Foes hurt twice as much. You get two cruel weapons to answer with.' } ];
let modTab = 'get', wip = null, pick1 = 0, landing = null, asked = ''; const say = s => { $('modSay').textContent = s; };
window.lumenMod = o => { if (landing) landing(o); };
const fetchPack = id => new Promise((ok, no) => { const s = document.createElement('script'), done = f => v => { landing = null; clearTimeout(late); s.remove(); f(v); }, late = setTimeout(() => done(no)(Error('late')), 15000); landing = done(ok); s.onerror = done(no); s.src = `mods/${id}.js`; document.head.append(s); });
const btn = (t, fn, cls = '') => { const b = el('button', cls, t); b.type = 'button'; b.onclick = fn; return b; }, thumbs = m => el('div', 'thumbs', null, ...m.items.map(i => { const id = modIds[m.id + '/' + i.id], c = m.on && id ? pic(id) : null; return c || el('span', '', i.n); }));
function drawMods() {
  for (const b of $('modTabs').children) b.setAttribute('aria-pressed', b.dataset.t === modTab); const box = $('modBody'); box.className = modTab;
  if (modTab === 'get') box.replaceChildren(...PACKS.map(p => { const have = MODS.some(m => m.id === p.id), b = btn(have ? 'Downloaded' : 'Download', async () => { b.disabled = true; b.textContent = 'Downloading...'; try { const m = addMod({ ...(await fetchPack(p.id)), id: p.id }); say(`${m.n} is ready. Find it in your bag in Build, or under Make in Journey.`); sound('make'); } catch (e) { say(e.message === 'late' || !e.message ? 'The download did not finish. Try again.' : e.message); } drawMods(); }); b.disabled = have; return el('article', '', null, el('h3', '', p.n), el('small', '', p.kind), el('p', '', p.about), b); }));
  if (modTab === 'all') drawShelf(box);
  if (modTab === 'mine') {
    const code = el('textarea'); code.rows = 2; code.placeholder = 'Paste a mod code here'; code.setAttribute('aria-label', 'Mod code'); const file = el('input'); file.type = 'file'; file.accept = '.txt,.json,text/plain,application/json'; const take = t => { try { const m = addMod({ ...fromCode(t), id: undefined }); say(`${m.n} added.`); drawMods(); } catch (e) { say(e.message); } }; file.onchange = async () => { const f = file.files[0]; if (f) f.size > 60000 ? say('That file is too big to be a mod.') : take(await f.text()); };
    box.replaceChildren(...(MODS.length ? MODS.map(m => { const on = btn(m.on ? 'On' : 'Off', () => { m.on = !m.on; useMods(); saveMods(); drawMods(); }); on.setAttribute('aria-pressed', m.on);
      const rm = btn(asked === m.id ? 'Press again to remove' : 'Remove', () => { if (asked !== m.id) { asked = m.id; return drawMods(); } asked = ''; MODS = MODS.filter(q => q !== m); useMods(); saveMods(); say(`${m.n} removed.`); drawMods(); });
      return el('article', '', null, el('h3', '', m.n), el('small', '', 'by ' + m.by), ...(m.about ? [el('p', '', m.about)] : []), thumbs(m), el('div', 'row', null, on, btn(m.own ? 'Edit' : 'Edit a copy', () => { wip = JSON.parse(JSON.stringify(m)); if (!m.own) { delete wip.id; wip = cleanMod(wip); wip.n = words(m.n, 25, 'Mod') + ' copy'; wip.own = true; } pick1 = 0; modTab = 'make'; say(''); drawMods(); }), ...(m.own ? [btn('Publish', () => publish(m))] : []), btn('Copy code', () => { const t = toCode(m); navigator.clipboard.writeText(t).then(() => say('Code copied. Send it to a friend, or keep it in a text file.'), () => { code.value = t; code.focus(); code.select(); say('Copy the code from the box below.'); }); }), rm)); }) : [el('p', '', 'No mods yet. Download one, or make your own.')]),
      el('article', 'wide', null, el('h3', '', 'Add a mod from someone else'), code, el('div', 'row', null, btn('Add from code', () => take(code.value)), el('label', '', 'or open a file ', file)), el('small', '', 'Mods are only names, numbers and colours. They cannot run programs.')));
  }
  if (modTab === 'make') drawMaker(box); if (modTab === 'ai') AIM.draw(box);
}
const newItem = t => cleanMod({ items: [t === 'w' ? { t, n: 'My weapon', c: ['#8a5cff', '#ffe08a', '#3a2438'] } : { t, n: 'My ride', c: ['#f0645c', '#ffe3a6', '#6fe3d8'] }] }).items[0];
function drawMaker(box) {
  if (!wip) { wip = cleanMod({ items: [newItem('w')], n: 'My mod', by: fair($('myName').value, OWN.real), own: true }); pick1 = 0; } const it = wip.items[pick1];
  const row = (t, c) => { const l = el('label', '', t + ' '); l.append(c); return l; }, text = (o, k, n) => { const c = el('input'); c.type = 'text'; c.maxLength = n; c.value = o[k]; c.oninput = () => { o[k] = c.value; }; return c; }, range = (o, k, a, b, st, f = v => v) => { const c = el('input'), v = el('output', '', f(o[k] ?? 1)), w = el('span', 'rng', null, c, v); c.type = 'range'; c.min = a; c.max = b; c.step = st; c.value = o[k] ?? 1; c.oninput = () => { o[k] = +c.value; v.textContent = f(+c.value); }; return w; }, choose = (o, k, l) => { const c = el('select'); l.forEach((t, i) => { const p = el('option', '', t); p.value = i; c.append(p); }); c.value = o[k]; c.onchange = () => { o[k] = +c.value; }; return c; }, colour = (k, t) => { const c = el('input'); c.type = 'color'; c.value = it.c[k]; c.oninput = () => { it.c[k] = c.value; }; return row(t, c); };
  const x = v => (+v).toFixed(1).replace('.0', '') + '×', chips = el('div', 'row', null, ...wip.items.map((q, i) => { const b = btn(q.n, () => { pick1 = i; drawMods(); }); b.setAttribute('aria-pressed', i === pick1); return b; })), add = t => () => { if (wip.items.length >= 8) return say('A mod holds up to eight things.'); wip.items.push(newItem(t)); pick1 = wip.items.length - 1; drawMods(); };
  const rulesB = btn('World rules', () => { pick1 = -1; drawMods(); }); rulesB.setAttribute('aria-pressed', pick1 === -1); chips.append(rulesB, btn('+ Weapon', add('w'), 'plus'), btn('+ Vehicle', add('v'), 'plus'));
  const form = el('div', 'form'), cv = el('canvas'); cv.width = 460; cv.height = 340; cv.setAttribute('aria-label', 'Preview');
  if (it) { const nm = text(it, 'n', 24), old = nm.oninput; nm.oninput = () => { old(); chips.children[pick1].textContent = it.n || 'Unnamed'; }; form.append(row('Name', nm));
    if (it.t === 'w') form.append(row('Type', choose(it, 's', STYLES.map(s => s[0]))), row('Damage', range(it, 'd', 1, 40, 1)), row('Speed', range(it, 'v', .5, 2.5, .1, x)), row('Size', range(it, 'z', .6, 1.8, .1, x)), row('When it hits', choose(it, 'fx', EFFECTS)), colour(0, 'Main colour'), colour(1, 'Glow colour'), colour(2, 'Handle colour'));
    else form.append(row('Type', choose(it, 'k', RIDES)), row('Top speed', range(it, 'sp', 5, 30, 1)), row('Hop height', range(it, 'j', 0, 3, .5)), row('Size', range(it, 'z', .6, 1.5, .1, x)), colour(0, 'Body colour'), colour(1, 'Trim colour'), colour(2, 'Light colour'));
    { const box = el('div', 'form sndF'); const put = () => { const q = it.snd ||= autoSnd({ id: 'x', ...it }); box.replaceChildren(row('Sound', choose(q, 'w', WAVES)), row('Pitch', range(q, 'f', 40, 3000, 10)), row('Slides to', range(q, 'to', 40, 3000, 10)), row('Length', range(q, 'd', .05, 1.5, .05, v => (+v).toFixed(2) + ' s')), row('Hiss', range(q, 'n', 0, 1, .05, v => Math.round(v * 100) + '%')), row('Repeats', range(q, 'r', 1, 6, 1)), row('Wobble', range(q, 'v', 0, 40, 1)), btn('Play the sound', () => SFX.play(cleanSnd(q)))); }; put(); form.append(box); }
    form.append(row('Cost to craft', choose(it, 'cost', COSTS.map(c => c[0]))), btn('Remove this', () => { wip.items.splice(pick1, 1); pick1 = Math.min(pick1, wip.items.length - 1); drawMods(); })); }
  else { const mo = el('input'); mo.type = 'checkbox'; mo.checked = !!wip.rules.morph; mo.onchange = () => { if (mo.checked) wip.rules.morph = 1; else delete wip.rules.morph; }; form.append(row('Players can take boss forms', mo)); for (const k in RULES) form.append(row(RULES[k][0], range(wip.rules, k, RULES[k][1], RULES[k][2], k === 'luck' ? 1 : .1, x))); }
  const keep = btn('Save and use', () => { try { const m = addMod({ ...wip, own: true }); wip = JSON.parse(JSON.stringify(m)); say(`${m.n} is saved and on. Find it in your bag in Build, or under Make in Journey.`); sound('make'); modTab = 'mine'; drawMods(); } catch (e) { say(e.message); } }, 'save');
  box.replaceChildren(el('div', 'form top', null, row('Mod name', text(wip, 'n', 30)), row('Made by', text(wip, 'by', 20)), row('About', text(wip, 'about', 140))), chips, el('div', it ? 'maker' : 'maker solo', null, ...(it ? [cv] : []), form), el('div', 'row', null, keep, btn('Start a new mod', () => { wip = null; say(''); drawMods(); })));
  if (it) { let t0 = 0; const spin = t => { if (!cv.isConnected || $('mods').hidden) return; requestAnimationFrame(spin); if (t - t0 < 45) return; t0 = t; const q = cleanMod({ items: [it] }).items[0], col = q.c.map(lin); if (q.t === 'v') paint(cv, capture(() => vehicle({ k: q.k, c: col, z: 1 }, O3, I3, t * .003, 1, LIT)), t * .0007, .38); else { const [, , like] = STYLES[q.s]; paint(cv, capture(() => modModel({ mod: 1, base: { ...BLOCKS[like], lc: col[1] }, col, size: 1 }, O3, rot(I3, 2, -.6), LIT)), t * .0009, .15); } }; requestAnimationFrame(spin); }
}
for (const b of $('modTabs').children) b.onclick = () => { modTab = b.dataset.t; asked = ''; say(''); drawMods(); }; $('openMods').onclick = () => { panel('mods', true); say(''); drawMods(); }; $('modsX').onclick = () => panel('mods', false);
useMods();

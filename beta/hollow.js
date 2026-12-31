// The Hollow: a second place, far away in the same world, reached with a key. It has its own sky and one very large problem.
// Also here: the small bosses that turn up by chance.
const HOL = { x: 8000.5, z: 8000.5, on: false, sky: 0 }, inHollow = p => Math.abs(p[0] - HOL.x) < 176 && Math.abs(p[2] - HOL.z) < 176;
let keyAt = -9;
function useKey() {
  if (now - keyAt < 1.5 || TUT) return; keyAt = now; if (guest()) return toast('Only the host can open the Hollow. Everybody goes together.', 3);
  const out = inHollow(P.pos), to = out ? (S.back && !inHollow(S.back) ? [...S.back] : [...spawn]) : [HOL.x, 40, HOL.z + 78]; if (!out) { S.back = [...P.pos]; S.hollow = 1; }
  if (P.ride) mount(0); mobs = mobs.filter(m => !LIFE[m.k] || waits(m)); bolts = []; HOL.on = HOL.won = false; P.pos = to; P.vel = [0, 0, 0]; if (!out) { P.yaw = 0; P.pitch = .08; }
  if (NET) NET.order(['here', ...to.map(v => v.toFixed(1))]); shake = 1; sound('slam'); sound('zap'); dirtySave = true; toast(out ? 'Home again' : 'You are in the Hollow. Walk to the lights in the middle when you are ready.', out ? 2 : 6);
}
function stepHollow() {
  if (!S || !inHollow(P.pos)) { HOL.on = HOL.won = false; return; }
  const dx = P.pos[0] - HOL.x, dz = P.pos[2] - HOL.z, d = Math.hypot(dx, dz); if (d > 122) { P.pos[0] = HOL.x + dx / d * 122; P.pos[2] = HOL.z + dz / d * 122; } if (P.pos[1] > CH - 5) { P.pos[1] = CH - 5; P.vel[1] = Math.min(0, P.vel[1]); }
  if (HOL.on && !HOL.won && !guest() && !mobs.some(m => m.k === 'all')) HOL.on = false;
  if (!guest() && !HOL.on && mobs.some(m => m.k === 'all')) HOL.on = true; if (guest() || HOL.on || !playing && !NET || mobs.some(m => MOBS[m.k].boss && inHollow(m.p))) return; const near = [P, ...(NET ? [...NET.players.values()].filter(r => r.live) : [])].some(q => Math.hypot(q.pos[0] - HOL.x, q.pos[2] - HOL.z) < 21); if (!near || ![[7990, 7984], [8010, 7984], [7990, 8001], [8010, 8001]].every(q => chunkAt(...q))) return;
  HOL.on = true; const y = groundY(HOL.x, 36, HOL.z - 6) ?? 32; summon('all', HOL.x, y, HOL.z - 6, { tough: true, stun: 2, yaw: 0 }); fx.push({ k: 'burst', p: [HOL.x, y + 3, HOL.z - 6], t: 0, l: 1, c: [.9, .45, 1], R: 12 }); puff([HOL.x, y + 1, HOL.z - 6], [.9, .45, 1], 4, 60); shake = 2.5; sound('slam'); sound('boom'); toast('Something with too many eyes stands up. It is the Allwrong.', 6);
}
function hollowSky() {
  HOL.sky = clamp(HOL.sky + (S && inHollow(P.pos) ? dt : -dt) * 1.4, 0, 1); const w = HOL.sky; if (!w) return; const p = .5 + .5 * Math.sin(now * .35);
  env.night = mix(env.night, 1, w); env.day = mix(env.day, .15, w); env.lc = mix3(env.lc, [.62, .42, .95], w); env.l = env.l.map((v, i) => mix(v, [.35, .85, .39][i], w)); env.zen = mix3(env.zen, [.018, .008, .04], w); env.hor = mix3(env.hor, [.17 + p * .06, .035, .2], w); env.glow = mix3(env.glow, [.5, .1, .55], w);
}
// ---------- small bosses ----------
// Every twenty seconds there is one chance in a hundred, the same by day and by night.
const MINIS = Object.keys(MOBS).filter(k => MOBS[k].mini && !MOBS[k].storm); let miniT = 20;
function miniNear() { const C = NET ? NET.someone() : P; for (let i = 0; i < 8; i++) { const a = Math.random() * 6.283, r = 18 + Math.random() * 10, x = C.pos[0] + Math.cos(a) * r, z = C.pos[2] + Math.sin(a) * r, y = chunkAt(Math.floor(x), Math.floor(z)) ? groundY(x, C.pos[1] + 3, z) : null; if (y === null || block(Math.floor(x), y, Math.floor(z)) === 12) continue; const k = MINIS[Math.random() * MINIS.length | 0]; summon(k, x, y, z, { tough: true }); puff([x, y, z], MOBS[k].lc, 2, 30); sound('chirp'); toast(`${/^Old/.test(MOBS[k].n) ? '' : 'A '}${MOBS[k].n} has found you. That is rare!`, 5); return k; } return ''; }
function stepMini() { if (!playing || TUT || S.mode !== 'wander' || !opt.foes || (miniT -= dt) > 0) return; miniT = 20; if (Math.random() < .01 && !inHollow(P.pos) && !inGarden(P.pos) && !mobs.some(m => MOBS[m.k].boss || MOBS[m.k].mini)) miniNear(); }
function miniDown(m) { S.minis = (S.minis || 0) + 1; if (S.mode === 'wander') { pay(15, true); toast(`${MOBS[m.k].n} is beaten! +${MOBS[m.k].glim} glimmer and 15 lumens`, 4); } shake = Math.max(shake, 1); }

// Night packs: groups that walk the dark together. Mostly a small boss with a few creatures behind it. On rare nights one of
// the big bosses walks at the front, with a small boss beside it and a bigger crowd. They have not seen you yet: hunt them, or stay away.
const PACK = { on: null, night: -1, at: 0, t: 0, gap: 0 };
const packOk = p => !inHollow(p) && !inGarden(p) && !(typeof inDelve === 'function' && (inDelve(p) || inParty(p))) && !(typeof RAID !== 'undefined' && (RAID.on || SQ.on));
const packWay = p => { const f = forward(), x = p[0] - P.pos[0], z = p[2] - P.pos[2], a = Math.atan2(f[0] * z - f[2] * x, f[0] * x + f[2] * z) * 57.3; return `about ${Math.round(Math.hypot(x, z) / 10) * 10} blocks ${Math.abs(a) < 40 ? 'ahead of you' : Math.abs(a) > 140 ? 'behind you' : a > 0 ? 'to your right' : 'to your left'}`; };
function callPack(big) {
  const day = env.night < .5, green = (S.kills || 0) < 15;
  const C = NET ? NET.someone() : P; for (let i = 0; i < 24; i++) {
    const a = Math.random() * 6.283, r = 30 + Math.random() * 12, x = C.pos[0] + Math.cos(a) * r, z = C.pos[2] + Math.sin(a) * r, y = chunkAt(Math.floor(x), Math.floor(z)) ? groundY(x, C.pos[1] + 14, z) : null; if (y === null || block(Math.floor(x), y, Math.floor(z)) === 12 || lightAt(x, y, z)[0] < .4) continue;
    const bio = (chunkAt(Math.floor(x), Math.floor(z)) || {}).bio, id = ++mobId, put = (k, o) => { for (let n = 0; n < 6; n++) { const b = Math.random() * 6.283, q = o ? 0 : 3 + Math.random() * 3, X = x + Math.cos(b) * q, Z = z + Math.sin(b) * q, Y = chunkAt(Math.floor(X), Math.floor(Z)) ? groundY(X, y + 3, Z) : null; if (Y !== null && block(Math.floor(X), Y, Math.floor(Z)) !== 12) return summon(k, X, Y, Z, { tough: true, pack: id, ...o }); } return null; };
    const pick = l => l[Math.random() * l.length | 0], mini = pick(MINIS), lead = put(big ? pick(['king', 'root', 'rime', 'wyrm', 'tide', 'loom', 'squall']) : mini, { lead: 1 }), men = [lead, ...(big ? [put(mini)] : [])]; for (let n = big ? 6 : green ? 2 : 4; n--;) men.push(put(n & 1 ? 'rot' : pickFoe(false, bio)));
    PACK.on = { id, big, day, lead, men: men.filter(Boolean), n: 0, yaw: Math.atan2(C.pos[0] - x, C.pos[2] - z) + (Math.random() - .5), seen: false, near: 0 }; PACK.on.n = PACK.on.men.length;
    const t = `${big ? 'One of the great ones walks tonight, and it is not alone' : `${/^Old/.test(MOBS[mini].n) ? '' : 'A '}${MOBS[mini].n} leads a pack ${day ? 'nearby' : 'tonight'}`}. It is ${packWay([x, y, z])}, marked red on the map.`; toast(t, 7); if (NET) NET.order(['say', big ? 'One of the great ones walks tonight. Look for the red mark on the map.' : day ? 'A pack is roaming nearby.' : 'A pack walks tonight.']); sound('chirp'); if (big) { shake = Math.max(shake, .8); sound('slam'); } return true;
  } return false;
}
function stepPack() {
  if (guest() || !S || TUT || !playing && !NET) return; if ((PACK.t -= dt) > 0) return; PACK.t = .5; if (PACK.S !== S) Object.assign(PACK, { S, on: null, night: -1 });
  const K = PACK.on; if (K) {
    const left = K.men.filter(m => !m.dead && mobs.includes(m)); if (!left.length) { PACK.on = null; if (K.men.some(m => m.hp <= 0)) { const n = K.big ? 25 : 6; if (S.mode === 'wander') pay(n, true); S.packs = (S.packs || 0) + 1; dirtySave = true; const t = K.big ? 'The night feels lighter.' : `${K.n} of them against you.`, u = S.mode === 'wander' ? ` +${n} lumens` : ''; if (typeof moment === 'function') moment('The pack is beaten', t + u, '#ffb45a'); else toast('The pack is beaten! ' + t + u, 5); } return; }
    const L = K.lead.dead || !mobs.includes(K.lead) ? left[0] : K.lead, C = NET ? NET.target(L) : P, d = Math.hypot(C.pos[0] - L.p[0], C.pos[2] - L.p[2]);
    // it goes away with the morning, or when you leave it far behind. Not while you are fighting it
    if (!K.day && env.night < .25 && (!K.seen || d > 34) || d > 130 || !packOk(C.pos)) { for (const m of left) { if (d < 80) puff(mid(m), [.5, .3, .9], .7); m.dead = true; } PACK.on = null; return; }
    if (!K.seen && (d < 23 || left.some(m => m.hp < MOBS[m.k].hp * .99 || Math.hypot(C.pos[0] - m.p[0], C.pos[2] - m.p[2]) < 15))) { K.seen = true; for (const m of left) { m.woke = 1; m.cd = m.t + .6 + Math.random() * .8; } toast(K.big ? 'They have seen you!' : 'The pack has seen you!', 2.5); sound('chirp'); } for (const m of left) if (K.seen) m.woke = 1;
    if (!K.seen) { K.yaw += (Math.random() - .5) * .5; const a = Math.atan2(C.pos[0] - L.p[0], C.pos[2] - L.p[2]) - K.yaw; if (d > 55) K.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * .5; L.yaw = K.yaw; L.wait = 2; for (const m of left) if (m !== L) { const x = L.p[0] - m.p[0], z = L.p[2] - m.p[2]; m.yaw = Math.hypot(x, z) > 4.5 ? Math.atan2(x, z) : K.yaw + (m.hue - .5) * .8; m.wait = 2; } }
    return;
  }
  // Most nights bring one, never two quiet nights in a row. By day one comes along after some minutes without any
  if (S.mode !== 'wander' || !opt.foes || (S.kills || 0) < 2) return; const f = clamp(opt.foes | 0, 1, 3), n = Math.floor(S.time + .3); if (playing) S.packT = (S.packT || 0) + .5;
  if (env.night > .5 && PACK.night !== n) { PACK.night = n; const come = PACK.dry || Math.random() < [0, .6, .85, 1][f]; PACK.dry = !come; PACK.at = come ? 5 + Math.random() * 25 : 0; PACK.big = (S.kills || 0) > 25 && Math.random() < .25; }
  if (!PACK.at && S.packT > [0, 420, 300, 200][f]) { PACK.at = 1; PACK.big = false; }
  if (PACK.at > 0 && (PACK.at -= .5) <= 0) { const C = NET ? NET.someone() : P; if (!packOk(C.pos) || mobs.some(m => MOBS[m.k].boss || MOBS[m.k].mini && Math.hypot(m.p[0] - C.pos[0], m.p[2] - C.pos[2]) < 70) || !callPack(PACK.big && env.night > .5)) PACK.at = 4; else { PACK.at = 0; S.packT = 0; } }
}

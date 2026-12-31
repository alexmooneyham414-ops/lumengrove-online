// The living world: gentle creatures with habits of their own, places where the rules bend, the memories buried in
// them, and the marks that beaten bosses leave behind.

// ---------- habits ----------
// returns where the creature wants to go, or nothing to let it wander as usual. Runs only in the host's game.
function wildStep(m, d, dx, dz, night) {
  if (m.k === 'glim') {      // drinks lamp light, then shares it with whoever is near
    if (m.scared > 0) return null; let b = null, bd = 24; for (const p of pl) if (p.w && !p.fx) { const q = Math.hypot(p.x - m.p[0], p.z - m.p[2]); if (q < bd) { bd = q; b = p; } }
    if (b && bd < 3.5) m.full = (m.full || 0) + dt; if (m.full > 25 && d < 5 && PREY === P && playing) { m.full = 0; puff([m.p[0], m.p[1] + 1, m.p[2]], [1, .9, .5], 2, 24); sound('make'); if (S.mode === 'wander') { gain(40, 1); toast('The Glimmer shares its light: +1 glimmer', 3); } }
    if (!b) return null; const x = b.x - m.p[0] + Math.sin(m.t * .9) * 2, z = b.z - m.p[2] + Math.cos(m.t * .9) * 2, l = Math.hypot(x, z) || 1; return [x / l * 1.4, z / l * 1.4];
  }
  if (m.k === 'walker') {    // a tree by day. At night it walks, and flowers grow where it has been
    if (night < .5 && !(m.scared > 0)) return [0, 0]; m.sow = (m.sow ?? 20) - dt; if (m.sow < 0 && (m.sown || 0) < 5) { m.sow = 30; const x = Math.floor(m.p[0] - Math.sin(m.yaw) * 1.6), z = Math.floor(m.p[2] - Math.cos(m.yaw) * 1.6), y = groundY(x, m.p[1], z); if (y !== null && !block(x, y, z) && [1, 2, 41, 42].includes(block(x, y - 1, z))) { m.sown = (m.sown || 0) + 1; setBlocks([[x, y, z, Math.random() < .6 ? 22 : 21]]); puff([x + .5, y, z + .5], [.5, 1, .6], 1, 12); } }
    return null;
  }
  if (m.k === 'whale') { m.yaw += Math.sin(m.t * .13) * dt * .12; if (Math.random() < dt * 6) sparks.push({ p: [m.p[0] + (Math.random() - .5) * 5, m.p[1] + 16.5, m.p[2] + (Math.random() - .5) * 5], v: [0, -1.5, 0], s: .13, l: 2.4, c: [.75, .85, 1], g: 2.4, L: [1, 0, 0, 0], w: .6, spin: 4 }); return [Math.sin(m.yaw) * 2.6, Math.cos(m.yaw) * 2.6]; }
  if (m.k === 'fin' || m.k === 'zap') return STORM.want(m, d, dx, dz);
  if (m.k === 'dandel') { m.sow = (m.sow ?? 25) - dt; if (m.sow < 0 && (m.sown || 0) < 3) { m.sow = 40; const x = Math.floor(m.p[0]), z = Math.floor(m.p[2]), y = groundY(x, m.p[1], z); if (y !== null && !block(x, y, z) && [1, 2, 41, 42].includes(block(x, y - 1, z))) { m.sown = (m.sown || 0) + 1; setBlocks([[x, y, z, 22]]); } } return m.scared > 0 ? null : [Math.sin(m.t * .2 + m.hue * 6) * .6, Math.cos(m.t * .17 + m.hue * 9) * .6]; }
  if (m.k === 'veil' && d < 6) return [-dx / (d || 1) * 4, -dz / (d || 1) * 4];
  return null;
}
let wildT = 6;
function stepWild(night) {
  if (guest() || TUT || !playing && !NET || (wildT -= dt) > 0) return; wildT = 5; const C = NET ? NET.someone() : P; if (inHollow(C.pos) || inGarden(C.pos) || lightAt(C.pos[0], C.pos[1] + 1.6, C.pos[2])[0] < .3) return;
  const bio = (chunkAt(Math.floor(C.pos[0]), Math.floor(C.pos[2])) || {}).bio, wet = ['rain', 'storm', 'snow'].includes(WXS.k), n = k => mobs.filter(m => m.k === k).length;
  const pick = WXS.k === 'stars' && !n('whale') ? 'whale' : roll([['glim', night > .4 && n('glim') < 4 ? 3 : 0], ['shard', n('shard') < 2 ? 1 : 0], ['veil', (wet || night > .3) && n('veil') < 2 ? 1.4 : 0], ['walker', n('walker') < 1 && [0, 1, 3].includes(bio) ? .8 : 0], ['dandel', night < .5 && !wet && n('dandel') < 3 ? [3, 4, 5, 6, 11].includes(bio) ? 2 : .5 : 0], ['snail', n('snail') < 2 ? wet || bio === 9 ? 2 : .7 : 0], ['', 4]]); if (!pick) return;
  const a = Math.random() * 6.283, r = pick === 'whale' ? 40 : 18 + Math.random() * 14, x = C.pos[0] + Math.cos(a) * r, z = C.pos[2] + Math.sin(a) * r, y = chunkAt(Math.floor(x), Math.floor(z)) ? groundY(x, C.pos[1] + 3, z) : null; if (y === null || block(Math.floor(x), y, Math.floor(z)) === 12) return;
  summon(pick, x, y, z, pick === 'whale' ? { yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) } : {}); if (pick === 'whale') toast('Look up. A Starwhale is following the falling stars.', 6);
}

// ---------- places where the rules bend ----------
// About two in three squares of 192 blocks hold one. The world's seed decides where, so friends find the same ones.
const ODD = [
  { n: 'The Lift', d: 'Nothing weighs much here. Jump!', c: [.55, .85, 1] },
  { n: 'The Turnabout', d: 'Here, day is night and night is day.', c: [1, .75, .35] },
  { n: 'The Hush', d: 'No creature of the dark can stay in here.', c: [.55, 1, .8] }], ODDR = 21, oddY = new Map();
const LORE = ['Before there was ground, there was one light, and it hummed.', 'The light grew lonely, so it broke itself into lumens and scattered them for company.', 'Where lumens fell on stone, crystals grew. Where they fell on seeds, the grove began.', 'The Dusk King was a lamp lighter once. He could not bear to see the last lamp go out, so he put out the rest first.', 'Rootmother only wanted the flowers to stay open. They have not been allowed to close since.', 'Rimehorn guards a frozen lake. Nobody remembers what is under it, and that includes Rimehorn.', 'The Cinder Wyrm swallowed a falling star. It has had a stomach ache for nine hundred years.', 'Mossbacks do not wander. They are walking the edges of the first garden, which was here.', 'The sun you see is the second one. The first was never lit.', 'Something was sewn together from what was left over. It was put in the Hollow, and the key was broken in two.', 'Starwhales follow falling stars to count them. One is missing.', 'If you can read this, the light still remembers you.'];
const oddHash = (x, z, s) => { let h = Math.imul(x + 911, 374761393) ^ Math.imul(z - 407, 668265263) ^ Math.imul(s, 1274126177) ^ (S.seed | 0); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function oddAt(cx, cz) { if (oddHash(cx, cz, 1) > .66) return null; const o = { id: cx + ',' + cz, x: cx * 192 + 36 + Math.floor(oddHash(cx, cz, 2) * 120) + .5, z: cz * 192 + 36 + Math.floor(oddHash(cx, cz, 3) * 120) + .5, k: Math.floor(oddHash(cx, cz, 4) * 3) }; return Math.hypot(o.x - spawn[0], o.z - spawn[2]) < 55 ? null : o; }
let odds = [], oddCell = '', oddW = 0, oddIn = null, oddSaid = '';
function oddGround(o) { const c = chunkAt(Math.floor(o.x), Math.floor(o.z)); if (!c || !c.B) return null; const q = oddY.get(o.id); if (q !== undefined && !solid(Math.floor(o.x), q, Math.floor(o.z))) return q; let y = CH - 2; while (y > 1 && !(solid(Math.floor(o.x), y, Math.floor(o.z)) || block(Math.floor(o.x), y, Math.floor(o.z)) === 12)) y--; oddY.set(o.id, y + 1); return y + 1; }
function stepOdd() {
  WXS.og = 1; if (!S || !spawn || TUT || inHollow(P.pos) || inGarden(P.pos) || inDelve(P.pos) || inParty(P.pos)) { odds = []; oddCell = ''; oddIn = null; oddW = Math.max(0, oddW - dt * 2); return; }
  const cx = Math.floor(P.pos[0] / 192), cz = Math.floor(P.pos[2] / 192), key = cx + ',' + cz + ',' + S.seed; if (key !== oddCell) { oddCell = key; oddY.clear(); odds = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const o = oddAt(cx + a, cz + b); if (o) odds.push(o); } }
  let near = null, nd = 1e9; for (const o of odds) { o.d = Math.hypot(o.x - P.pos[0], o.z - P.pos[2]); if (o.d < nd) { nd = o.d; near = o; } } odds.sort((a, b) => a.d - b.d); const inside = near && nd < ODDR; if (inside) oddIn = near; oddW = clamp(oddW + (inside ? dt : -dt) * 1.6, 0, 1); if (!oddW) oddIn = null;
  if (inside && playing && oddSaid !== near.id) { oddSaid = near.id; const o = ODD[near.k]; toast(`${o.n}. ${o.d}`, 5); sound('zap'); S.odd ||= {}; if (!S.odd[near.k]) { S.odd[near.k] = 1; dirtySave = true; } } if (!inside && nd > ODDR + 12) oddSaid = '';
  if (oddIn && oddIn.k === 0) WXS.og = mix(1, .22, oddW);
  if (!guest()) for (const m of mobs) if (LIFE[m.k] && !m.tough && !m.dead) for (const o of odds) if (o.k === 2 && Math.hypot(o.x - m.p[0], o.z - m.p[2]) < ODDR) { m.dead = true; puff(mid(m), ODD[2].c, 1.4, 20); }
  // the memory in the middle
  if (inside && playing && nd < 1.9) { const y = oddGround(near); if (y !== null && Math.abs(P.pos[1] - y) < 4 && !((S.echo ||= {})[near.id])) { const n = Object.keys(S.echo).length; S.echo[near.id] = 1; dirtySave = true; puff([near.x, y + 1, near.z], ODD[near.k].c, 3, 50); fx.push({ k: 'burst', p: [near.x, y + 1.4, near.z], t: 0, l: .7, c: ODD[near.k].c, R: 5 }); sound('make'); if (S.mode === 'wander') gain(40, 3); toast(`Memory ${n + 1}: ${LORE[n % LORE.length]}`, 11); } }
}
function oddSky() {
  if (!oddW || !oddIn) return; const w = oddW, o = ODD[oddIn.k];
  if (oddIn.k === 1) { if (env.night > .5) { env.lc = mix3(env.lc, [3.2, 2.5, 1.7], w); env.zen = mix3(env.zen, [.16, .3, .62], w); env.hor = mix3(env.hor, [.95, .72, .45], w); env.day = mix(env.day, 1, w); env.night = mix(env.night, 0, w); } else { env.lc = mix3(env.lc, [.3, .36, .75], w); env.zen = mix3(env.zen, [.008, .012, .05], w); env.hor = mix3(env.hor, [.05, .04, .16], w); env.day = mix(env.day, .1, w); env.night = mix(env.night, 1, w); env.glow = env.glow.map(v => v * (1 - w * .9)); } }
  else { const l = .15 + env.day * .7; env.hor = mix3(env.hor, o.c.map(v => v * l), w * .55); env.zen = mix3(env.zen, o.c.map(v => v * l * .5), w * .4); }
}
function drawOdd(A) {
  if (!started) return; for (const o of odds) { if (!(o.d < Math.min(radius * 16, 90))) continue; const y = oddGround(o); if (y === null) continue; const k = ODD[o.k], c = k.c, L = [.8, 0, 0, 0];
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + now * .05, x = o.x + Math.cos(a) * (ODDR - 1), z = o.z + Math.sin(a) * (ODDR - 1), g = groundY(x, y + 5, z) ?? y, B = A.B0(a + now * .2 * (i % 2 ? 1 : -1), .25), Y = g + 2.6 + Math.sin(now * .8 + i * 2) * .5; boxB([x, Y, z], B, [0, 0, 0], [.75, 2.1, .55], [.2, .17, .28], 0, L); boxB([x, Y, z], B, [0, 0, .24], [.16, 1.6, .16], c, 1.3, L); boxB([x, Y, z], B, [0, 1.35, 0], [.34, .34, .34], c, 1, L); }
    if (S.echo && S.echo[o.id]) continue; for (let i = 0; i < 3; i++) { const B = rot(A.B0(now * (.5 + i * .3) + i, now * .3 + i), 2, .78); boxB([o.x, y + 1.7 + Math.sin(now * 1.4) * .15, o.z], B, [0, 0, 0], [.95 - i * .28, .1 + i * .12, .95 - i * .28], i ? [1, 1, 1] : c, .8 + i * .7, L); } boxB([o.x, y + .12, o.z], A.B0(.78), [0, 0, 0], [1.6, .2, 1.6], [.2, .17, .28], 0, L); }
}
function oddMap(g) {   // lights on the map: the places near you, and the closest one at the rim
  odds.forEach((o, i) => { let x = o.x - P.pos[0], z = o.z - P.pos[2]; const d = Math.hypot(x, z); if (d > 38) { if (i || d > 300) return; x *= 38 / d; z *= 38 / d; } const c = ODD[o.k].c.map(v => v * 255 | 0); g.fillStyle = `rgb(${c})`; g.strokeStyle = '#1d1030'; g.lineWidth = .8; g.beginPath(); g.moveTo(x, z - 3.2); g.lineTo(x + 2.6, z); g.lineTo(x, z + 3.2); g.lineTo(x - 2.6, z); g.closePath(); g.fill(); g.stroke(); });
}

// ---------- what a boss leaves behind ----------
// [corner stone, middle stone, light on top]. Only empty space is filled, so nothing you built is ever replaced.
const MARKS = { king: [30, 28, 29], root: [BLOCKS.findIndex(b => b.n === 'Giant petal'), 7, 20], rime: [17, 13, 15], wyrm: [52, 19, 31], sun: [26, 28, 14], choir: [13, 54, 15], gnash: [53, 6, 14], tide: [19, 15, 20], loom: [11, 16, 32], all: [19, 30, 16] };
function landmark(m) {
  const M = MARKS[m.k]; if (!M || guest() || TUT || (S.marks ||= {})[m.k]) return; const X = Math.floor(m.p[0]), Z = Math.floor(m.p[2]), L = [], who = [P, ...(NET ? [...NET.players.values()].filter(r => r.live) : [])];
  const col = (dx, dz, h, b, top) => { const x = X + dx, z = Z + dz; if (who.some(q => Math.hypot(q.pos[0] - x - .5, q.pos[2] - z - .5) < 1.3)) return; const y = groundY(x, m.p[1] + 3, z); if (y === null) return; for (let i = 0; i <= h; i++) { const w = block(x, y + i, z); if (y + i > CH - 3 || w && BLOCKS[w].k !== 2) return; L.push([x, y + i, z, i === h ? top : b]); } };
  for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) col(a, b, 3, M[0], M[2]); for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) col(a, b, 1, M[1], M[0]); col(0, 0, 5, M[1], M[2]);
  if (L.length < 8) return; S.marks[m.k] = [X, Z]; setBlocks(L); dirtySave = true; puff([X + .5, m.p[1], Z + .5], MOBS[m.k].lc || [1, .8, .5], 4, 50); setTimeout(() => toast('A landmark rises where the boss fell. It will stay here.', 5), 9000);
}
ACH.push(['odd', 'Bent rules', 'Step into a strange place', 15, () => Object.keys(S.odd || {}).length, 1], ['odd3', 'All three', 'Find the Lift, the Turnabout and the Hush', 40, () => Object.keys(S.odd || {}).length, 3], ['echo', 'I remember', 'Find a memory', 20, () => Object.keys(S.echo || {}).length, 1], ['echo6', 'Old stories', 'Find 6 memories', 80, () => Object.keys(S.echo || {}).length, 6], ['whale', 'It counted you', 'See a Starwhale', 40, () => mobs.some(m => m.k === 'whale') ? 1 : 0, 1], ['mark', 'I was here', 'Leave a boss landmark', 20, () => Object.keys(S.marks || {}).length, 1]);

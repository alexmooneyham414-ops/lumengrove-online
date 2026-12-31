// The seventh story: a storm takes the town's lamp. Four chapters, one of each kind: on foot, by car, by boat, and a last
// stand by the lamp post. SQ is the one owner of the run. The host's game runs it, friends are told where the next light is.
const SQ = { on: false, ph: 0, far: null, thief: null };
{
  const W0 = [1, .84, .42], N = c => Math.min(12, 7 + (c >> 2)), glow = (p, big) => { puff(p, W0, big ? 2.4 : 1.4, big ? 34 : 16); };
  const lost = () => Array.isArray(S.lampOut) ? S.lampOut : [];
  // the light on top of the post goes dark, and is written down so it always comes back
  const dark = T => { const L = []; for (let y = 1; y <= 5; y++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = [T.x + a, T.y + y, T.z + b], k = block(...q); if (k && BLOCKS[k].e) L.push([...q, k]); } if (!L.length) return; S.lampOut = [...lost(), ...L].slice(-40); setBlocks(L.map(([x, y, z]) => [x, y, z, 0])); dirtySave = true; };
  const relight = () => { const L = lost(), here = L.filter(q => chunkAt(q[0], q[2])); if (!here.length) return; S.lampOut = L.filter(q => !here.includes(q)); setBlocks(here.filter(q => !block(q[0], q[1], q[2]))); dirtySave = true; };
  const tellAll = () => { if (NET) NET.order(['sq', ...(SQ.far ? SQ.far.map(v => v.toFixed(1)) : [SQ.on && SQ.part === 3 ? 'fight' : 'x'])]); };
  const stop = () => { SQ.on = false; SQ.far = SQ.thief = null; tellAll(); if (WX.k === 'storm') WX.end = now + 6; for (const m of SQ.men || []) if (!m.dead) { m.dead = true; puff(mid(m), [.6, .7, 1], 1.4, 12); } SQ.men = []; };
  const fail = (t, d) => { stop(); moment(t, d, '#ff8b9a'); };
  // the ground closest to a height, so a light never ends up on a roof or a treetop when there is a floor. Not in water
  const dry = (x, z, y0, up = 7) => { const a = Math.floor(x), c = Math.floor(z), b = Math.floor(y0); if (!chunkAt(a, c)) return null; for (let i = 0; i <= up * 2; i++) { const y = b + (i & 1 ? -1 : 1) * (i + 1 >> 1); if (y > 2 && solid(a, y - 1, c) && !solid(a, y, c) && !solid(a, y + 1, c)) return block(a, y, c) === 12 || block(a, y - 1, c) === 12 ? null : y; } return null; };
  // the next light lies on dry ground, about as far as you can see in the rain, and mostly straight on
  function next() {
    const f = SQ.far || SQ.last || [SQ.T.x + .5, SQ.T.y + 1, SQ.T.z + .5];
    if (!(SQ.idle > 1) && !chunkAt(Math.floor(f[0] + Math.sin(SQ.a) * 22), Math.floor(f[2] + Math.cos(SQ.a) * 22))) return false;      // the land ahead is still arriving
    for (const [n, up] of [[7, 7], [13, 9], [16, 15]]) for (const r of [22, 17, 13, 27]) for (let i = 0; i < n; i++) { const a = SQ.a + (i + 1 >> 1) * (i & 1 ? 1 : -1) * .39, x = f[0] + Math.sin(a) * r, z = f[2] + Math.cos(a) * r, y = dry(x, z, f[1], up); if (y === null || Math.hypot(x - SQ.T.x, z - SQ.T.z) < 12 || SQ.been.some(q => Math.hypot(x - q[0], z - q[1]) < 11)) continue; SQ.a = a; SQ.far = [x, y + 1, z]; SQ.last = SQ.far; SQ.been.push([x, z]); SQ.idle = 0; tellAll(); return true; }
    return false;
  }
  SQ.start = (T, c) => {
    Object.assign(SQ, { on: true, T, c, part: c % 4, n: 0, need: N(c), left: 1, men: [], a: Math.random() * 6.283, far: null, last: null, been: [], boss: null, rest: 3, idle: 0 }); if (P.ride) mount(0); S.time = .8; startWx('storm', 900, true); dark(T); mobs = mobs.filter(m => !LIFE[m.k] || MOBS[m.k].boss); sound('slam'); shake = 1;
    if (SQ.part === 0) { SQ.wait = 6; moment('The storm took the lamp', 'It is dropping light as it runs. Follow it before your own light runs out.', '#ffd98a'); if (NET) NET.order(['say', 'The storm took the lamp! Follow the lights it drops.']); }
    else { SQ.rest = 4; tellAll(); moment('It came back for more', 'Get ready. The lamp is burning inside its chest.', '#ffd98a'); if (NET) NET.order(['say', 'The Lampstorm is here. Fight it by the lamp post!']); }
  };
  SQ.home = list => { const q = lost()[0]; return q && list.find(t => t.t === 0 && Math.abs(t.x - q[0]) < 3 && Math.abs(t.z - q[2]) < 3); };
  // knocked down: you get up, but it costs something
  SQ.down = () => {
    if (!SQ.on || guest()) return false; S.glow = 100; P.vel = [0, 0, 0]; P.hook = null; P.inv = 3; if (P.ride) mount(0);
    if (SQ.part === 0) { SQ.left -= .3; toast('You were knocked down. Your light is weaker now, hurry!', 3); return true; }
    const T = SQ.T; for (const [a, b] of [[4.5, 4.5], [-4.5, 4.5], [4.5, -4.5], [-4.5, -4.5], [6, 0]]) { const y = dry(T.x + .5 + a, T.z + .5 + b, T.y + 1, 2); if (y === null) continue; P.pos = [T.x + .5 + a, y + .05, T.z + .5 + b]; if (!hits(P.pos)) break; }
    if (++SQ.n > 3) { fail('The storm won', 'You were knocked down four times. Rest, then try again.'); return true; } if (SQ.boss) SQ.boss.hp = Math.min(SQ.boss.max || SQ.boss.hp0, SQ.boss.hp + SQ.boss.hp0 * .12); toast(`You were knocked down. It took some of your light. ${4 - SQ.n} ${SQ.n === 3 ? 'chance' : 'chances'} left.`, 4); return true;
  };
  SQ.step = () => {
    if (!S) return; if (guest()) { SQ.on = false; return; } SQ.fight = false; if (!SQ.on) { if (lost().length && !STO.run && STO.p.storm >= 4) relight(); return; }
    if (!playing) return; if (!jr() || LINE.s !== S) return stop(); S.time = .8; if (WX.k !== 'storm') startWx('storm', 900, true); const p = P.pos;
    if (SQ.part === 0) {
      if (!SQ.far) { if (!next() && (SQ.wait -= dt) < 0) { if (SQ.idle > 1) SQ.a += 1; if ((SQ.idle += 1) > 9) return fail('The trail went cold', 'There is too much water here. Try again from another town.'); SQ.wait = 1.5; } return; }
      SQ.left -= dt / Math.max(17, 28 - (SQ.c >> 2) * 1.5); if (SQ.left <= 0) return fail('The light ran out', 'The storm got away in the dark. Try again, and run from light to light.');
      const near = [p, ...(NET ? [...NET.players.values()].filter(r => r.live && r.pos).map(r => r.pos) : [])].some(q => Math.hypot(q[0] - SQ.far[0], q[2] - SQ.far[2]) < 2.2 && Math.abs(q[1] + 1 - SQ.far[1]) < 5);
      if (Math.hypot(p[0] - SQ.far[0], p[2] - SQ.far[2]) > 90) return fail('You lost the trail', 'Try again and stay close to the lights.');
      if (!near) return; SQ.n++; SQ.left = 1; S.glow = Math.min(100, S.glow + 25); sound('make'); glow(SQ.far, SQ.n === SQ.need);
      if (SQ.n >= SQ.need) { STO.run && (STO.run.ok = true); stop(); addXp(60); return moment('You found where it went', 'Wheel tracks! It put the lamp in a car and drove off along the coast.', '#ffd98a'); }
      if (SQ.n % 2 === 0) for (let i = 0; i < 1 + (SQ.c > 3); i++) { const a = SQ.a + 1.6 + i * 2.2, x = p[0] + Math.sin(a) * 9, z = p[2] + Math.cos(a) * 9, y = dry(x, z, p[1]); if (y !== null) SQ.men.push(summon(SQ.n % 4 ? 'snuff' : 'skit', x, y, z, { stun: .8 })); }
      strikeAt(SQ.far[0], SQ.far[2], 0); if (!next()) SQ.far = null, SQ.wait = 3; return;
    }
    const T = SQ.T; if (!SQ.boss) { if ((SQ.rest -= dt) > 0) return; let q = null; for (let i = 0; i < 16 && !q; i++) { const a = i * .39 + P.yaw, x = T.x + .5 + Math.sin(a) * 9, z = T.z + .5 + Math.cos(a) * 9, y = dry(x, z, T.y + 1, 2); if (y !== null) q = [x, y, z]; } q ||= [T.x + .5, T.y + 6, T.z + .5]; strikeAt(q[0], q[2], 0); SQ.boss = summon('squall', ...q, { tough: true, stun: 1.6, tale: 1 }); SQ.boss.hp *= 1 + Math.max(0, (SQ.c >> 2) - 1) * .12; SQ.boss.hp0 = SQ.boss.hp; return; }
    const m = SQ.boss; if (m.dead && m.hp <= 0) { if (STO.run) STO.run.ok = true; const at = [T.x + .5, T.y + 3.5, T.z + .5]; stop(); relight(); glow(at, true); S.time = .02; sound('make'); addXp(140); S.wins = (S.wins || 0) + 1; return moment('The lamp is home', 'The storm is broken, and it is morning. The whole town is looking up.', '#ffd98a'); }
    if (m.dead || !mobs.includes(m)) { SQ.boss = null; SQ.rest = 2; return; } if (Math.hypot(p[0] - T.x, p[2] - T.z) > 80) return fail('You left the town', 'The storm kept the lamp. Come back and try again.'); const d = Math.hypot(m.p[0] - T.x, m.p[2] - T.z); if (d > 34) { const y = dry(T.x + 6, T.z + 6, T.y + 1) ?? T.y + 3; puff(mid(m), [.6, .7, 1], 2, 20); m.p = [T.x + 6, y, T.z + 6]; m.v = [0, 0, 0]; }
  };
  SQ.goal = () => !SQ.on ? SQ.far ? ['Follow the stolen light', `${Math.round(Math.hypot(SQ.far[0] - P.pos[0], SQ.far[2] - P.pos[2]))} blocks away. Any of you can pick it up`, 1] : ['Take the lamp back', 'Beat the Lampstorm together', 0] : SQ.part === 0 ? ['Follow the stolen light', `Light ${SQ.n + 1} of ${SQ.need}${SQ.far ? `, ${Math.round(Math.hypot(SQ.far[0] - P.pos[0], SQ.far[2] - P.pos[2]))} blocks away. ${Math.max(0, Math.round(SQ.left * 100))}% left` : ''}`, clamp(SQ.left, 0, 1)] : ['Take the lamp back', SQ.boss ? `Beat the Lampstorm, ${4 - SQ.n} ${SQ.n === 3 ? 'chance' : 'chances'} left` : 'It is coming', SQ.boss ? 1 - clamp(SQ.boss.hp / SQ.boss.hp0, 0, 1) : 0];
  SQ.way = () => SQ.far && (SQ.on || guest()) ? { k: 'lights', p: [SQ.far[0], SQ.far[1] - 1, SQ.far[2]], n: 'Stolen light', calm: 1 } : SQ.fight && guest() ? { k: 'eye', p: null, n: '', calm: 1 } : SQ.on && SQ.boss ? { k: 'eye', p: Math.hypot(SQ.boss.p[0] - P.pos[0], SQ.boss.p[2] - P.pos[2]) > 14 ? SQ.boss.p : null, n: 'The Lampstorm', calm: 1 } : null;
  SQ.told = (x, y, z) => { SQ.fight = x === 'fight'; const p = [+x, +y, +z]; SQ.far = p.every(Number.isFinite) && Math.abs(p[0]) < 3e4 && Math.abs(p[2]) < 3e4 ? p : null; };
  // a floating light with a slow ring, and further on the thief: a small dark cloud with the lamp in it
  SQ.draw = A => {
    const f = SQ.far; if (!f || !S) { SQ.thief = null; return; } const I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], L = [.8, 0, 0, 0], b = Math.sin(now * 2.4) * .12, s = Math.sin, c = Math.cos; boxB([f[0], f[1] + b, f[2]], A.B0(now * 1.4), [0, 0, 0], [.34, .34, .34], W0, 2.4, L); boxB([f[0], f[1] + b, f[2]], rot(A.B0(now * 1.4), 0, .785), [0, 0, 0], [.3, .3, .3], [1, .95, .75], 1.8, L); for (let i = 0; i < 7; i++) { const a = i * .898 + now * .8; boxB([f[0] + c(a) * .8, f[1] + b * .5, f[2] + s(a) * .8], I, [0, 0, 0], [.08, .08, .08], W0, 1.6, L); } boxB([f[0], f[1] + 7, f[2]], I, [0, 0, 0], [.07, 12, .07], W0, .7, L);
    const dx = f[0] - P.pos[0], dz = f[2] - P.pos[2], d = Math.hypot(dx, dz) || 1, to = [f[0] + dx / d * 11, f[1] + 2.6, f[2] + dz / d * 11], t = SQ.thief ||= [...to]; for (let i = 0; i < 3; i++) t[i] += (to[i] - t[i]) * Math.min(1, dt * 1.6); const k = [.2, .22, .32], B = A.B0(Math.atan2(dx, dz)), y = s(now * 3) * .15;
    for (const [x, h, z, w] of [[0, .3, 0, 1.3], [.55, .1, -.2, .9], [-.55, .15, -.15, .95], [0, .75, -.1, .8], [.1, -.1, -.6, .7]]) boxB([t[0], t[1] + y, t[2]], B, [x, h, z], [w, w * .62, w * .9], k, 0, L); boxB([t[0], t[1] + y, t[2]], B, [0, -.42, .1], [.36, .44, .36], W0, 2.2, L); boxB([t[0], t[1] + y, t[2]], B, [0, -.18, .1], [.44, .08, .44], [.3, .2, .14], 0, L);
  };
}

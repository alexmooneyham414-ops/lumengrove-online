// Bosses beyond the Dusk King, turning into a boss you have beaten (with the Boss Forms mod on), fighting other players,
// and mods shared between players.
const BOSSES = Object.keys(MOBS).filter(k => MOBS[k].boss), CALLS = {}, DROPS = { king: 60 };
{ const W = { root: ['Bramble Crescent', 3, 17, 1.1, 1.35, 5, ['#2f6b46', '#ff6fb0', '#3a2418']], rime: ['Rimehorn Maul', 1, 24, .95, 1.4, 2, ['#8fc6e6', '#e9fbff', '#2a3f66']], wyrm: ['Cinderwyrm Fang', 0, 15, 1.3, 1.45, 1, ['#6b1d1d', '#ffb347', '#1d0d12']],
    choir: ['Chorus Staff', 5, 18, 1.3, 1.35, 2, ['#8fe0d6', '#e9fffb', '#1d3a48']], gnash: ['Gnasher Maul', 1, 27, .95, 1.5, 1, ['#a8742c', '#ffcf7a', '#2a1a12']], all: ['Seamripper', 3, 55, 1.4, 1.75, 5, ['#8a3cc8', '#ffd98a', '#140a1e']] };
  Object.assign(W, { tide: ['Undertow Maul', 1, 27, 1, 1.45, 6, ['#4c8078', '#a8fff0', '#1c3338']], loom: ['Evening Needle', 2, 21, 1.35, 1.45, 5, ['#8a64c4', '#e8d2ff', '#33201c']], squall: ['Weathervane', 3, 24, 1.2, 1.5, 6, ['#4a5270', '#ffd98a', '#2a2436']] });
  const DAWN = { lan: ['Lamplighter', 5, 34, 1.6, 1.4, 5, ['#6b4a2c', '#ffd98a', '#fff3cf']], blade: ['Daybreaker', 0, 42, 1.5, 1.6, 4, ['#ffd45a', '#fffbe0', '#2a1650']], bow: ['Eclipse Bow', 4, 38, 1.6, 1.4, 3, ['#2a1650', '#ffd45a', '#fff3c8']], scythe: ['Corona Scythe', 3, 36, 1.3, 1.6, 5, ['#ffb43c', '#fff0b0', '#2a1650']], staff: ['Sunfall Staff', 5, 32, 1.6, 1.4, 1, ['#ffcf4a', '#ff7a3c', '#2a1650']], ownban: ['The Verdict', 1, 400, 2, 1.9, 4, ['#d4143c', '#ffd45a', '#2a0a18']], ownblade: ['Crown Edge', 0, 250, 2.4, 1.7, 3, ['#ff4f6d', '#fff3c8', '#5a0f24']], ownbow: ['Royal Comet', 4, 300, 2.4, 1.5, 4, ['#d4143c', '#ffd45a', '#5a0f24']], ownstaff: ['Decree', 5, 220, 2.4, 1.5, 1, ['#ffd45a', '#ff4f6d', '#2a0a18']] };
  BLOCKS.forEach((b, i) => { if (b.core) icons[i] = snap(() => coreModel(b, O3, I3, LIT), -.5, .3); else if (b.call) { CALLS[b.call] = i; icons[i] = orbPic(b.call); } if (b.call) CALLS[b.call] = i; if (b.won || b.dawn) { const [n, s, d, v, z, fx, c] = b.won ? W[b.won] : DAWN[b.dawn], [sn, w, like, base] = STYLES[s], col = c.map(lin); if (b.won) DROPS[b.won] = i;
    Object.assign(b, { n, w, like, kick: b.dawn === 'ownban', dmg: base, pow: d / base, spd: v, fx, size: z, col, lc: col[1].map(q => Math.min(1, q + .1)), base: { ...BLOCKS[like], lc: col[1] }, st: [Math.min(5, d / 4.5), v * 2.8, 4], d: `${sn} ${b.won ? 'won from ' + MOBS[b.won].n.replace('The', 'the') : b.own ? 'made for the owner' : b.dawn === 'lan' ? 'from the Lantern Garden, for lighting every land' : 'forged from Dawnhearts'}. ${b.dawn === 'ownban' ? 'Swing it at a player in your world to kick them out. ' : ''}Hits for about ${d}. ${EFFECTS[fx]}.` }); icons[i] = itemPic(b); } }); }
const theName = k => MOBS[k].n.replace('The ', 'the ');
function callBoss(id) {
  const k = BLOCKS[id].call; if (mobs.some(m => MOBS[m.k].boss && Math.hypot(m.p[0] - P.pos[0], m.p[2] - P.pos[2]) < 90)) return toast('One boss at a time'); const old = mobs.find(m => m.k === k && !m.dead); const x = P.pos[0] + aimV[0] * 11, z = P.pos[2] + aimV[2] * 11, y = groundY(x, P.pos[1] + 2, z) ?? P.pos[1];
  if (old) { old.p = [x, y, z]; old.v = [0, 0, 0]; old.stun = 1.5; } else { summon(k, x, y, z, { tough: true, stun: 1.5, called: id }); spend(id); } sound('slam'); shake = 1.5; toast(`${MOBS[k].n} has heard you`, 4);
}
// a boss that beats you leaves, and you get back what you called it with, so you can try again
function bossBack() { for (const m of mobs) { if (m.called && !m.dead) gain(m.called, 1); } }
let TRO = store.get('lumengrove.tro') || {};
// a core: a bright cut stone, or several turning together
function coreModel(W, o, B, L) { const T = now, n = W.core.length; W.core.forEach((c, i) => { const a = T + i / n * 6.283, p = n > 1 ? at0(o, B, [Math.cos(a) * .12, .02 + Math.sin(a) * .12, 0]) : at0(o, B, [0, .02, 0]), z = n > 1 ? .13 : .22, C = rot(rot(B, 1, T * 1.3 + i), 0, .8); boxB(p, C, [0, 0, 0], [z, z, z], c, .9, L); boxB(p, rot(C, 2, .785), [0, 0, 0], [z * .9, z * .9, z * .9], c.map(v => Math.min(1, v * 1.35)), .7, L); }); if (n === 1) for (const e of [-1, 1]) boxB(o, B, [0, .02 + e * .19, 0], [.12, .05, .12], [.85, .6, .28], .1, L); }
const dawnSet = () => S.worn.every(id => id && BLOCKS[id] && BLOCKS[id].tier === BLOCKS[S.worn[0]].tier && BLOCKS[id].tier > 6 && BLOCKS[id].wear !== undefined && has(id));
function stepCore() { if (!playing || !S) return; const on = dawnSet(); if (on !== stepCore.on) { if (stepCore.on !== undefined && on) toast('Full set: you heal and can fly. Press Space twice.', 5); if (!on && P.fly && !canFly()) P.fly = false; stepCore.on = on; } if (on && !pvp()) S.glow = Math.min(100, S.glow + dt * 4); }
const coreId = k => BLOCKS.findIndex(b => b && b.from === k), DAWNHEART = BLOCKS.findIndex(b => b && b.n === 'Dawnheart');
function trophy(k) {   // everyone who was there gets the prize
  if (k === 'sun') { (S.beat ||= {}).sun = 1; if (S.mode === 'wander') gain(DAWNHEART, 10); if (!TRO.sun) { TRO.sun = 1; store.set('lumengrove.tro', TRO); } sound('make'); return toast(S.mode === 'wander' ? 'The Unlit Sun is broken! Ten Dawnhearts are yours. Forge Dawncore gear in Make.' : 'The Unlit Sun is broken!', 8); }
  if (k === 'all') { HOL.won = true; (S.beat ||= {}).all = 1; if (S.mode === 'wander') { gain(DROPS.all); gain(DAWNHEART, 10); pay(60, true); } if (!TRO.all) { TRO.all = 1; store.set('lumengrove.tro', TRO); } sound('make'); return toast(S.mode === 'wander' ? 'The Allwrong comes apart at the seams! The Seamripper, ten Dawnhearts and 200 lumens are yours.' : 'The Allwrong comes apart at the seams!', 9); }
  if (S.mode === 'wander') { gain(DROPS[k]); gain(coreId(k)); if (['king', 'root', 'rime', 'wyrm'].every(q => S.inv[coreId(q)])) setTimeout(() => toast('You hold all four cores. Join them in Make.', 6), 6500); } (S.beat ||= {})[k] = 1; if (!TRO[k]) { TRO[k] = 1; store.set('lumengrove.tro', TRO); }
  toast(`${MOBS[k].n} has fallen. ${S.mode === 'wander' ? BLOCKS[DROPS[k]].n + ' and its core are yours. ' : ''}${RULE.morph ? 'Press M to take its form.' : ''}`, 6);
}
function bossDown(m) { landmark(m); boom([m.p[0], m.p[1] + 2, m.p[2]], 6, 0, MOBS[m.k].lc || [.8, .5, 1]); shake = 2; if (NET) NET.trophy(m.k); trophy(m.k); }
function bossStrike(m, D, d, dx, dz, near, fire) {
  if (m.k === 'sun') { const ph = m.hp < D.hp / 3 ? 2 : m.hp < D.hp * 2 / 3 ? 1 : 0; if (ph > (m.ph || 0)) { m.ph = ph; m.move = 'nova'; shake = 2; toast(ph === 1 ? 'The Unlit Sun cracks open' : 'The Unlit Sun burns with all it has left', 4); fx.push({ k: 'burst', p: mid(m), t: 0, l: .8, c: D.lc, R: 9 }); for (let i = 0; i < 3; i++) { const a = i * 2.1, x = m.p[0] + Math.cos(a) * 5, z = m.p[2] + Math.sin(a) * 5, y = groundY(x, m.p[1], z); if (y !== null) summon(D.pals[i], x, y, z, { tough: true }); } } }
  if (m.k === 'all') {
    const ph = 3 - Math.min(3, Math.floor(m.hp / D.hp * 4)), minis = () => mobs.filter(q => MOBS[q.k].mini && !q.dead).length, send = n => { for (let i = 0; i < n && minis() < 3; i++) { const a = Math.random() * 6.283, x = m.p[0] + Math.cos(a) * 6, z = m.p[2] + Math.sin(a) * 6, y = groundY(x, m.p[1] + 1, z); if (y !== null) { summon(D.pals[Math.random() * 4 | 0], x, y, z, { tough: true, stun: .8 }); puff([x, y, z], D.lc, 2, 30); } } sound('chirp'); };
    if (ph > (m.ph || 0)) { m.ph = ph; m.move = 'nova'; shake = 2; fx.push({ k: 'burst', p: mid(m), t: 0, l: .8, c: D.lc, R: 10 }); toast(['', 'A seam splits, and something climbs out', 'The Allwrong is coming undone', 'Every piece of it is angry now'][ph], 4); send(2); }
    else if (m.move === 'call') { send(1); return true; }
  }
  if (m.move === 'rain') { for (let i = 0; i < 11; i++) { const a = Math.random() * 6.283, r = i ? 1.5 + Math.random() * 6 : 0; bolts.push({ id: ++mobId, k: 'orb', p: [PREY.pos[0] + Math.cos(a) * r, PREY.pos[1] + 9 + i * .7, PREY.pos[2] + Math.sin(a) * r], v: [0, -9, 0], t: 0, d: D.dm * .55 }); } sound('zap'); return true; }
  if (m.move === 'spiral') { const o = mid(m); for (let i = 0; i < 26; i++) { const a = i * .55, v = 5 + i * .32; bolts.push({ id: ++mobId, k: 'orb', p: [o[0] + Math.cos(a) * 2, o[1], o[2] + Math.sin(a) * 2], v: [Math.cos(a) * v, -v * (o[1] - PREY.pos[1] - 1) / Math.max(4, d), Math.sin(a) * v], t: 0, d: D.dm * .5 }); } sound('zap'); return true; }   // the moves only the new bosses have. Returns false for the shared ones.
  if (m.move === 'charge') { m.v = [dx / (d || 1) * 19, 4, dz / (d || 1) * 19]; m.air = .7; m.leapt = 1; sound('slam'); return true; }
  if (m.move === 'nova') { const o = mid(m); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; bolts.push({ id: ++mobId, k: D.bolt || 'orb', p: [o[0] + Math.cos(a) * 1.6, o[1], o[2] + Math.sin(a) * 1.6], v: [Math.cos(a) * 9, D.fly ? -2.6 : 1, Math.sin(a) * 9], t: 0, d: D.dm * .6 }); } sound('zap'); return true; }
  return false;
}

// ---------- taking a boss's form ----------
const MORPH = { cd: 0, cd2: 0, body: null }, canMorph = k => !!(guest() ? TRO[k] : S && S.beat && S.beat[k]);   // no shortcuts, not even for the owner: beat it in this world first
function morph(k) {
  if (k && (!RULE.morph || !canMorph(k) || TUT)) return; if (P.ride) mount(0); if (!k && !P.morph) return; const was = P.morph; P.morph = k || ''; MORPH.body = k ? { id: 1, k, p: P.pos, v: [0, 0, 0], yaw: 0, t: 1, walk: 0, go: 0, hp: 1, hue: .3, atk: 0, dis: 0, sq: 0, air: 0 } : null;
  if (k) { if (!was) MORPH.cam = camMode; camMode = 1; } else { camMode = MORPH.cam || 0; if (!canFly()) P.fly = false; } mouse = [0, 0]; draw = 0; puff([P.pos[0], P.pos[1] + .6, P.pos[2]], k ? MOBS[k].lc : [.6, 1, .8], 2.4, 40); sound(k ? 'slam' : 'make'); shake = k ? .8 : 0; labelMorph();
  toast(k ? `You are ${theName(k)}. ${coarse ? 'Hold to strike, Dash for the special.' : 'Click to strike, right click for the special' + (MOBS[k].fly ? ', F to fly' : '') + ', M to turn back.'}` : 'You are yourself again', k ? 6 : 1.5);
}
function morphAct() {      // left button: a heavy blow. Right button: the special.
  const k = P.morph, D = MOBS[k], c = D.lc, B = MORPH.body, f = norm([Math.sin(P.yaw) * -1, 0, -Math.cos(P.yaw)]); MORPH.cd = Math.max(0, MORPH.cd - dt); MORPH.cd2 = Math.max(0, MORPH.cd2 - dt); if (camMode === 0) camMode = 1; lastW = null;
  if (mouse[0] && MORPH.cd <= 0) { MORPH.cd = .9; B.atk = 1; P.acts = (P.acts || 0) + 1; const p = [P.pos[0] + f[0] * 2.6, P.pos[1] + .2, P.pos[2] + f[2] * 2.6]; setTimeout(() => { if (!P.morph || !playing) return; lastW = null; sound('slam'); shake = Math.max(shake, .7); fx.push({ k: 'wave', p, t: 0, l: .6, c, R: 6 }); for (const m of foes()) { const d = sub(mid(m), p); if (Math.hypot(d[0], d[2]) < 5 + wide(m) && Math.abs(d[1]) < 5) { hit(m, 22, norm(d), 12); } } }, 260); }
  if (mouse[1] && MORPH.cd2 <= 0) { P.acts = (P.acts || 0) + 1; B.atk = 1;
    if (k === 'rime') { MORPH.cd2 = 3; P.vel[0] = f[0] * 46; P.vel[2] = f[2] * 46; P.vel[1] = Math.max(P.vel[1], 4); P.dash = .9; MORPH.ram = .55; MORPH.hit = new Set(); sound('swish'); }
    else { MORPH.cd2 = 2.2; sound('zap'); const a = forward(), s = [a[2], 0, -a[0]], o = [P.pos[0] + f[0] * 2, P.pos[1] + D.m, P.pos[2] + f[2] * 2], to = eyeP.map((v, i) => v + a[i] * 22), n = norm(sub(to, o)); for (let i = -2; i < 3; i++) shots.push({ k: 'comet', p: [...o], v: n.map((v, j) => (v + s[j] * i * .13) * 27 + (j === 1 ? 2 : 0)), t: 0, d: 9, z: .6, tint: c }); } }
  if (MORPH.ram > 0) { MORPH.ram -= dt; for (const m of foes()) if (!MORPH.hit.has(m) && len(sub(mid(m), [P.pos[0], P.pos[1] + 1.2, P.pos[2]])) < 3 + wide(m)) { MORPH.hit.add(m); hit(m, 26, f, 14); shake = 1; } }
}
MORPH.draw = A => { const B = MORPH.body, v = Math.hypot(P.vel[0], P.vel[2]); B.p = P.pos; B.t += dt; B.atk = Math.max(0, B.atk - dt * 1.8); B.yaw = P.yaw + Math.PI; B.go += (clamp(v / 3, 0, 1) - B.go) * Math.min(1, dt * 8); B.walk += Math.min(v, 7) * dt * 1.4; B.hp = S.glow; B.rage = S.glow < 35; A.mob(B, lightAt(...eyeP)); };
function morphMenu(o) {
  const X = $('morph'); if (o === !X.hidden) return; if (o) { if (!RULE.morph || TUT || !started) return; if (bagOpen) $('bag').hidden = true; bagOpen = true; playing = false; mouse = [0, 0]; for (const k in keys) keys[k] = false; X.hidden = false; if (document.pointerLockElement) document.exitPointerLock();
    $('morphBody').replaceChildren(...BOSSES.map(k => { const b = el('button', 'ownI foe', null, pic(CALLS[k] || BLOCKS.findIndex(q => q && q.orb === k)), el('strong', '', MOBS[k].n), el('span', '', canMorph(k) ? 'Take this form' : 'Beat it in this world first')); b.disabled = !canMorph(k); b.onclick = () => { morphMenu(false); morph(k); }; return b; })); }
  else { X.hidden = true; bagOpen = true; bag(false); }
}
const labelMorph = () => { $('tMorph').hidden = !RULE.morph; $('tMorph').textContent = P.morph ? 'Turn back' : 'Morph'; $('tSpec').hidden = !P.morph; };
$('morphX').onclick = () => morphMenu(false); $('tMorph').onclick = () => P.morph ? morph('') : morphMenu(true); $('tSpec').onpointerdown = e => { e.preventDefault(); mouse[1] = 1; }; $('tSpec').onpointerup = $('tSpec').onpointercancel = $('tSpec').onpointerleave = () => { mouse[1] = 0; };
addEventListener('keydown', e => { if (!$('morph').hidden) { e.stopImmediatePropagation(); if (/^(Escape|KeyM|KeyE)$/.test(e.code)) { e.preventDefault(); morphMenu(false); } return; } if (e.code === 'KeyM' && playing && !e.repeat && !e.ctrlKey && !e.metaKey) { e.stopImmediatePropagation(); if (P.morph) morph(''); else if (RULE.morph) morphMenu(true); else toast('Turn on the Boss Forms mod to take a boss\'s form', 3); } }, true);

// ---------- player against player ----------
const pvp = () => !!(NET && NET.pvp && NET.role !== 'joining'); let pvAt = 0;
function pvpHurt(n) {      // each player keeps their own light. True when it goes out.
  if (P.inv > 0 || !pvp() || !(n > 0)) return false; S.glow -= n * 1.4 * (1 - shieldOf() * .7) * (P.morph ? .5 : 1); P.hurt = 1; P.safe = 0; pvAt = now; sound('hurt'); shake = Math.max(shake, .6); if (S.glow > 0) return false;
  S.glow = 100; if (P.ride) mount(0); if (P.morph) morph(''); const a = Math.random() * 6.283, r = 10 + Math.random() * 10, x = spawn[0] + Math.cos(a) * r, z = spawn[2] + Math.sin(a) * r, y = chunkAt(Math.floor(x), Math.floor(z)) ? groundY(x, spawn[1] + 4, z) : null; P.pos = y === null || y < 27 ? [...spawn] : [x, y, z]; if (hits(P.pos)) P.pos = [...spawn]; P.vel = [0, 0, 0]; P.inv = 2.5; return true;
}
function stepPvp() {
  const on = pvp(); if (on !== stepPvp.on) { stepPvp.on = on; document.body.classList.toggle('pvp', on); $('score').hidden = !on; $('vital').hidden = S.mode === 'build' && !on; if (on) { S.glow = 100; toast('Players can hurt each other now. First to 10 knockouts wins.', 5); } }
  if (!on) return; if (P.fly && !canFly()) P.fly = false; if (now - pvAt > 5) S.glow = Math.min(100, S.glow + dt * 5);
  const t = NET.table.map(r => r.join()).join('|'); if (t !== stepPvp.t) { stepPvp.t = t; $('score').replaceChildren(el('small', '', 'Knockouts, first to 10'), ...[...NET.table].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([n, s, me]) => el('div', me ? 'me' : '', null, el('span', '', n), el('b', '', '' + s)))); }
}

// ---------- mods other players have published ----------
// Each person has one shelf of up to ten mods. On claude.ai it lives with the page; on the game's own site, with their account.
let shelf = null, hidden1 = new Set(store.get('lumengrove.hide') || []);
async function getShelf() {
  if (shelf) return shelf; if (window.lumenShelf) return shelf = window.lumenShelf;
  const c = window.claude, in1 = (p, ms) => Promise.race([p, nap(ms).then(() => null)]); if (!c || !c.use) return null; const [db, u] = await Promise.all([in1(c.use('db'), 20000), in1(c.use('user'), 20000)]); if (!db || !u) return null; const id = await u.id(); if (!id) return null;
  return shelf = { me: id, boss: OWN.real, all: async () => (await db.collection('mods').limit(200).get()).docs.map(d => ({ who: d.id, j: d.data().j })), put: (who, j) => db.doc('mods/' + who).set({ j }) };
}
const readShelf = j => { try { return JSON.parse(j).slice(0, 10).flatMap(m => { try { return [cleanMod({ ...m, own: false, on: true })]; } catch { return []; } }); } catch { return []; } };
const NOPUB = () => window.LUMEN_ACCOUNTS ? 'Sign in on the menu to publish. Until accounts are switched on, use Copy code to share your mod.' : 'Only people the owner has invited to this page can publish here. You can still use Copy code to share your mod.';
async function publish(m, off) {
  say(off ? 'Taking it down...' : 'Publishing...'); try { const s = await getShelf(); if (!s || !s.me) return say(NOPUB()); const mine = (await s.all()).find(q => q.who === s.me), l = readShelf(mine ? mine.j : '[]').filter(q => q.id !== m.id); if (!off) { if (l.length >= 10) return say('You have ten published mods, which is the most. Take one down first.'); const { id, n, by, about, snd, items, rules } = cleanMod(m); l.push({ id, n, by, about, snd, items, rules }); }
    await s.put(s.me, JSON.stringify(l.map(({ id, n, by, about, snd, items, rules }) => ({ id, n, by, about, snd, items, rules })))); say(off ? `${m.n} is no longer published.` : `${m.n} is published. Everyone can find it under From players.`); if (!off) sound('make'); } catch (e) { say(NOPUB()); }
}
async function drawShelf(box) {
  const wait1 = el('p', '', 'Looking for mods...'); box.replaceChildren(wait1); let list; const s = await getShelf().catch(() => null); if (modTab !== 'all') return; if (!s) { wait1.textContent = window.LUMEN_ACCOUNTS ? 'Mods from players show up here once accounts are switched on.' : 'Sign in to Claude to see mods other players have published.'; return; }
  try { list = await s.all(); } catch (e) { if (modTab === 'all') wait1.textContent = 'Could not load the list. Open this tab again to retry.'; return; } if (modTab !== 'all') return;
  const cards = list.flatMap(q => readShelf(q.j).map(m => ({ m, who: q.who }))).filter(q => !hidden1.has(q.who + q.m.id)).slice(0, 200); if (!cards.length) { wait1.textContent = 'Nobody has published a mod yet. Make one, then press Publish in My mods.'; return; }
  box.replaceChildren(...cards.map(({ m, who }) => { const own = who === s.me, have = MODS.some(q => q.id === m.id), get = btn(have ? 'Downloaded' : 'Download', () => { try { addMod(m); say(`${m.n} is ready. Find it in your bag in Build, or under Make in Journey.`); sound('make'); } catch (e) { say(e.message); } drawMods(); }); get.disabled = have;
    const x = own ? btn('Take down', async () => { await publish(m, true); drawMods(); }) : s.boss || OWN.is ? btn('Remove for everyone', async () => { try { const now1 = (await s.all()).find(q => q.who === who); await s.put(who, JSON.stringify(readShelf(now1.j).filter(q => q.id !== m.id))); say(`${m.n} is removed.`); } catch (e) { say('That did not work. Try again.'); } drawMods(); }) : btn('Hide', () => { hidden1.add(who + m.id); store.set('lumengrove.hide', [...hidden1].slice(-300)); drawMods(); });
    return el('article', '', null, el('h3', '', m.n), el('small', '', 'by ' + m.by + (own ? ' (you)' : '')), ...(m.about ? [el('p', '', m.about)] : []), el('p', 'kinds', modKinds(m)), el('div', 'row', null, get, x)); }));
}
const modKinds = m => [m.items.filter(i => i.t === 'w').map(i => i.n).join(', '), m.items.filter(i => i.t === 'v').map(i => i.n).join(', '), Object.entries(m.rules).map(([k, v]) => k === 'morph' ? 'Boss forms' : `${RULES[k][0]} ${+v.toFixed(1)}×`).join(', ')].filter(Boolean).join('. ');
window.MORPH1 = () => { if (P.morph && !RULE.morph) morph(''); labelMorph(); };
useMods(); labelMorph();

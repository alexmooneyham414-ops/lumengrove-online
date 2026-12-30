// Playing with friends. One player hosts: their world, creatures and clock are the real ones. Everybody shares
// only their own live state ("presence"), many times a second. Changes that must not get lost are numbered and
// repeated until the other side confirms them. Nothing that arrives is trusted: every number is checked.
const B36 = n => Math.round(n).toString(36), un = s => { const v = parseInt(s, 36); return Number.isFinite(v) ? v : 0; }, KINDS = Object.keys(MOBS), okBlock = b => b >= 0 && b < BLOCKS.length && b !== 24 && BLOCKS[b].k !== 8;
const cellS = ([x, y, z, b]) => `${B36(x)}.${B36(y)}.${B36(z)}.${B36(b)}`, cellP = s => { const c = s.split('.').map(un); return c.length === 4 && Math.abs(c[0]) < 3e4 && Math.abs(c[2]) < 3e4 && c[1] > 0 && c[1] < CH && okBlock(c[3]) ? c : null; };
const note = s => { $('netNote').textContent = s; }, tidy = s => String(s ?? '').replace(/[^\p{L}\p{N} _.'-]/gu, '').trim().slice(0, 16) || 'Player';
// one name belongs to the owner of the game. Look-alikes such as A1ex count as the same name.
const kept = s => /^(the|real|its|im)*(alex|owner)+(real|official|owner)*$/.test(String(s).normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '').replace(/[аɑα4@]/g, 'a').replace(/[еεё3]/g, 'e').replace(/[хχ]/g, 'x').replace(/[οо0]/g, 'o').replace(/[1|!ıіιӏ]/g, 'l').replace(/[^a-z]/g, '')), fair = (s, own) => { const n = tidy(s); return kept(n) && !own ? 'Player' : n; };
$('myName').value = store.get('lumengrove.name') || ''; $('myName').onchange = () => { if (kept(tidy($('myName').value)) && !OWN.is) { $('myName').value = ''; note('That name belongs to the owner of the game. Pick another one.'); } store.set('lumengrove.name', tidy($('myName').value)); if (NET) NET.me(); };
const HUES = ['#ffc766', '#6fe3d8', '#ff8a9c', '#a8b6ff', '#9be27a', '#ffa25c', '#e59bff', '#fff3e4'];

// The room service only connects people who are signed in and were invited to this page by name. So the panel checks
// that as soon as it opens, says plainly what is missing, and tries again by itself when the trouble is only a slow line.
const nap = ms => new Promise(r => setTimeout(r, ms)), ENDED = /revoked|not_granted|not_permitted|capability/;
const LOCKED = 'You are not connected for multiplayer yet. Sign in to Claude, ask the owner of this page to press Share and add your email, then open the page from that invitation and reload.';
let lobby = null, lobbyBad = false;
function getLobby() {
  if (lobby) return lobby; const c = window.lumenRooms || window.claude; if (!c || !c.use) return Promise.reject(Error('Playing with friends works when the game is opened on claude.ai.'));
  lobbyBad = false; lobby = Promise.race([c.use('room'), nap(65000)]).then(r => { if (!r) throw Error(window.lumenRooms ? 'This browser cannot connect to friends. Try Chrome, Edge, Firefox or Safari.' : LOCKED); r.onConnection(() => {}, e => { if (ENDED.test(e.code)) { lobbyBad = true; netState(); } }); return r; }); lobby.catch(() => { lobby = null; }); return lobby;
}
async function netState() {
  const s = $('netState'), say = (k, t) => { s.dataset.k = k; s.textContent = t; }; say('wait', 'Checking your connection...');
  try { const r = await getLobby(); for (let i = 0; i < 40 && !r.connected() && !lobbyBad; i++) await nap(250); if (lobbyBad) return say('bad', LOCKED); say(r.connected() ? 'ok' : 'wait', r.connected() ? 'Connected. You can host or join.' : 'The connection is slow. You can still try.'); } catch (e) { say('bad', e.message); }
}
async function openRoom(code, role) {
  const r = await getLobby(); if (lobbyBad) throw Error(LOCKED);
  for (let i = 0; ; i++) try { const n = 'ln-' + code.toLowerCase(); return await (window.lumenRooms ? r.join(n, role) : r.join(n)); } catch (e) { if (e && e.text) throw e; const c = e && e.code || ''; if (ENDED.test(c)) throw Error(LOCKED); if (i >= 5) throw Error(`Could not open the room (${c || 'no answer'}). Reload the page and try again.`); note('Still connecting...'); await nap(1000 + i * 800); }
}
// a clock that keeps ticking when the host looks at another tab, where normal page timers nearly stop
function ticker(ms, f) { try { const u = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`])), w = new Worker(u); w.onmessage = f; return () => { w.terminate(); URL.revokeObjectURL(u); }; } catch (e) { const t = setInterval(f, ms); return () => clearInterval(t); } }
async function startNet(role, code, mode) {
  if (NET) return; note(role === 'host' ? 'Opening a room...' : 'Looking for your friend...'); for (const b of ['hostW', 'hostB', 'hostP', 'joinGo']) $(b).disabled = true;
  try { const room = await openRoom(code, role); if (TUT) TUT.stop(); NET = makeNet(role, code, room, mode); note(role === 'host' ? '' : 'Room found. Waiting for the host...'); } catch (e) { note(e.message); }
  for (const b of ['hostW', 'hostB', 'hostP', 'joinGo']) $(b).disabled = false; drawNet();
}
function makeNet(role, code, room, mode) {
  const N = { role: role === 'host' ? 'host' : 'joining', code, players: new Map() }, home = slotNo, R = N.players, born = performance.now();
  let host = null, log = [], sent = [], sentAt = 1, ack = 0, cellSeq = new Map(), early = new Map(), wait = new Map(), row = null, boltSeen = 0, lastHeard = born, goal = 0;
  if (role === 'host') { S.mode = mode; for (const [id, e] of Object.entries(S.edits)) { const [cx, cz] = id.split(',').map(Number); for (const i in e) log.push([cx * 16 + (i & 15), i >> 8, cz * 16 + (i >> 4 & 15), e[i]]); } }
  const others = () => [...R.values()].filter(r => r.live), name = () => fair($('myName').value, OWN.is);
  // ---------- what the game calls ----------
  N.op = s => { sent.push(s); };
  N.edit = list => { for (const c of list) if (N.role === 'host') log.push(c.slice(0, 4)); else { wait.set(c.slice(0, 3).join(), sentAt + sent.length); N.op('e,' + cellS(c)); } };
  N.hit = (m, dmg, d, kb) => N.op(`h,${m.id},${dmg.toFixed(1)},${d[0].toFixed(2)},${d[2].toFixed(2)},${kb}`);
  N.hurt = (r, n) => { r.dmg += n; }; N.knock = (r, x, z, k) => { const l = Math.hypot(x, z) || 1; r.kx = x / l * k; r.kz = z / l * k; r.kn++; };
  N.credit = (r, k) => { r.kills++; r.glim += MOBS[k].glim || 1; };
  // a beaten boss is a prize for everyone in the room
  N.trophy = k => { const i = BOSSES.indexOf(k); for (const r of others()) r.tro[i]++; };
  // ---------- fighting each other: the host passes on blows and keeps the score, each player keeps their own light ----------
  N.pvp = false; N.score = 0; N.feed = [0, '', '']; N.table = [];
  N.rivals = () => { const l = []; for (const r of others()) if (r.on) { r.foe ||= { r, k: '_p', id: -1, v: [0, 0, 0], hp: 100, get p() { return r.pos; } }; l.push(r.foe); } return l; };
  N.strike = (r, dmg, d, kb) => { if (N.role === 'guest') N.op(`v,${r.id},${dmg.toFixed(1)},${d[0].toFixed(2)},${d[2].toFixed(2)},${kb}`); else blow(null, r, dmg, d[0], d[2], kb); };
  function blow(from, to, dmg, x, z, kb) {   // null is the host
    if (!N.pvp) return; dmg = clamp(dmg, 0, 40); if (to) { to.by = from; to.byT = now; to.pd += dmg; N.knock(to, x, z, Math.min(12, kb)); return; }
    if (!playing && !bagOpen || P.inv > 0) return; knock(x, z, Math.min(12, kb)); if (pvpHurt(dmg)) knockout(from, null);
  }
  function knockout(a, b) { if (a) a.score++; else N.score++; const nm = r => r ? r.name : name(), won = (a ? a.score : N.score) >= 10; if (won) { N.score = 0; for (const r of R.values()) r.score = 0; } N.feed = [N.feed[0] + 1, nm(a), won ? '' : nm(b)]; tell(); }
  const tell = () => { const [, a, b] = N.feed; toast(b ? `${a} knocked out ${b}` : `${a} wins the match! The score starts again.`, b ? 3 : 6); sound(b ? 'hit' : 'make'); };
  N.setPvp = on => { if (N.role !== 'host') return; N.pvp = !!on; N.score = 0; for (const r of R.values()) r.score = 0; drawNet(); };
  // ---------- the host's mods, sent in pieces until every friend has them all ----------
  N.keys = []; let pack = null, packN = 0; const keysOf = l => l.flatMap(m => m.items.map(i => m.id + '/' + i.id));
  N.modsNew = () => { if (N.role !== 'host') return; const l = []; let s = '[]'; for (const { id, n, by, about, items, rules, on } of MODS) { if (!on) continue; const t = JSON.stringify([...l, { id, n, by, about, items, rules }]); if (t.length > 16000) break; l.push({ id, n, by, about, items, rules }); s = t; } let b = ''; for (const v of new TextEncoder().encode(s)) b += String.fromCharCode(v); const c = btoa(b), v = (pack ? pack.v : 0) + 1; pack = { v, p: c.match(/.{1,480}/g) || [''] }; packN = 0; N.keys = keysOf(l); };
  let got = { v: 0, p: [] }; function takeMods(s) { const a = String(s).split('~'), v = +a[0], n = +a[1], i = +a[2]; if (!(v > 0) || !(n > 0 && n < 90) || !(i >= 0 && i < n) || v === N.modV) return; if (got.v !== v) got = { v, p: Array(n).fill(null) }; got.p[i] = String(a[3] || '').slice(0, 480); if (got.p.some(q => q === null)) return;
    try { const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(got.p.join('')), c => c.charCodeAt(0)))); N.mods = o.slice(0, 30).flatMap(m => { try { return [cleanMod({ ...m, on: true, own: false })]; } catch { return []; } }); N.keys = keysOf(N.mods); } catch (e) { N.mods = []; } N.modV = v; N.op('d,' + v); if (N.role === 'guest') modsIn(); }
  function modsIn() { useMods(); store.set('lumengrove.modids', modIds); if (P.morph && !RULE.morph) morph(''); if (N.mods && N.mods.length) toast(`This world uses ${N.mods.length === 1 ? 'a mod' : N.mods.length + ' mods'}: ${N.mods.map(m => m.n).join(', ')}`.slice(0, 120), 5); drawNet(); }
  const heldCode = () => { const id = S.bar[sel], b = inHand(); if (!b || P.morph) return 0; if (id < MOD0) return id; const i = N.keys.findIndex(k => modIds[k] === id); return i >= 0 ? 5000 + i : b.ride ? 0 : b.like || 0; };
  N.target = m => { let b = playing || !others().length ? P : null, bd = b ? Math.hypot(P.pos[0] - m.p[0], P.pos[2] - m.p[2]) : 1e9; for (const r of others()) if (r.on) { const d = Math.hypot(r.pos[0] - m.p[0], r.pos[2] - m.p[2]); if (d < bd) { b = r; bd = d; } } return b || P; };
  N.someone = () => { const l = others().filter(r => r.on && chunkAt(Math.floor(r.pos[0]), Math.floor(r.pos[2]))); if (playing || !l.length) l.push(P); return l[Math.random() * l.length | 0]; };
  N.saveBag = () => { if (S.mode === 'wander') { const o = {}; for (const k of ['inv', 'bar', 'made', 'dug', 'tool', 'goal', 'kills', 'glow', 'kit', 'kit2', 'friend', 'worn']) o[k] = S[k]; store.set('lumengrove.friendbag', o); } dirtySave = false; };
  N.me = () => room.presence({ o: OWN.is ? 1 : null, n: name(), l: wear.join('.'), g: wornTiers().map(v => v + 1).join('.') }).catch(() => {});
  N.stop = why => { N.over = true; N.timer(); room.leave().catch(() => {}); for (const r of R.values()) r.tag && r.tag.remove(); const g = N.role === 'guest'; if (g) N.saveBag(); else if (started) save(); NET = null; $('roomTag').hidden = true; if (g) { if (P.morph) morph(''); pause(); NET = null; useMods(); started = false; loadWorld(clamp(home, 1, 5)); } labels(); note(why || ''); if (why) toast(why, 6); drawNet(); };
  // ---------- sending ----------
  const mineS = () => [B36(P.pos[0] * 20), B36(P.pos[1] * 20), B36(P.pos[2] * 20), B36((P.yaw % 6.2832) * 50), B36(P.pitch * 50), B36((P.ground ? 1 : 0) + (P.fly ? 2 : 0) + (P.wave > 0 ? 4 : 0) + (mining ? 8 : 0) + (playing || bagOpen ? 16 : 0)), B36(heldCode()), B36(P.acts || 0), B36(rideCode()), B36(P.morph ? BOSSES.indexOf(P.morph) + 1 : 0), B36(clamp(S.glow, 0, 100))].join('.');
  function send() {
    const out = { p: mineS() };
    if (N.role === 'host') {
      const all = others(), near = m => Math.min(...[P, ...all].map(r => Math.hypot(r.pos[0] - m.p[0], r.pos[2] - m.p[2])));
      out.h = 1; out.w = [S.seed, S.type || 'normal', S.gen, S.mode, S.time.toFixed(4), log.length, N.pvp ? 1 : 0].join(',');
      out.s = N.pvp ? [N.feed.join(), 'host:' + N.score + ':' + name(), ...all.map(r => `${r.id}:${r.score}:${r.name}`)].join('|').slice(0, 480) : null; const need = pack && all.find(r => r.mv !== pack.v); if (need) { packN++; const i = (packN >> 2) % pack.p.length; out.d = `${pack.v}~${pack.p.length}~${i}~${pack.p[i]}`; } else out.d = null;
      out.m = mobs.filter(m => !m.dead).map(m => [m, near(m) - (LIFE[m.k] ? 20 : 0) - (MOBS[m.k].boss ? 99 : 0)]).sort((a, b) => a[1] - b[1]).slice(0, 22).map(([m]) => [B36(m.id), B36(KINDS.indexOf(m.k)), ...m.p.map(v => B36(v * 10)), B36((m.yaw % 6.2832) * 10), B36(Math.max(0, m.hp * 2)), B36((m.tame ? 1 : 0) + (m.ice > 0 ? 2 : 0) + (m.rage ? 4 : 0) + (m.air > 0 ? 8 : 0)), B36(m.atk * 20), B36(m.dis * 20)].join('.')).join('|');
      out.b = bolts.slice(-8).map(b => [B36(b.id), B36(['bone', 'glob', 'orb'].indexOf(b.k)), ...b.p.map(v => B36(v * 10)), ...b.v.map(v => B36(v * 10)), B36(b.d)].join('.')).join('|');
      out.a = [...R].map(([id, r]) => `${id}=${[r.got, r.dmg.toFixed(1), r.kx.toFixed(1), r.kz.toFixed(1), r.kn, r.kills, r.glim, r.pd.toFixed(1), ...r.tro].join(',')}`).join('|');
      const tail = Math.max(0, log.length - 36); out.e = tail + '|' + log.slice(tail).map(cellS).join('|'); let used = JSON.stringify(out).length + 160; const low = Math.min(...all.map(r => r.ack), tail); let c = '', i = low; while (i < tail && used + c.length < 3500) c += '|' + cellS(log[i++]); out.c = c ? low + c : null;
    } else { let q = '' + sentAt; for (const o of sent) { if (q.length > 2400) break; q += '|' + o; } out.q = q; out.k = ack; }
    room.presence(out).catch(e => { if (e && /revoked|not_granted|capability/.test(e.code) && !N.over) N.stop('The connection was closed'); });
  }
  // the room can end on its own when the line drops: go back in, and send everything again
  function listen() { room.onPeers(() => {}, async e => {
    if (N.over || N.re) return; if (ENDED.test(e.code)) return N.stop('The connection was closed'); N.re = true;
    for (let i = 0; i < 12 && !N.over; i++) { try { const r = await (await getLobby()).join('ln-' + code.toLowerCase()); if (N.over) return void r.leave().catch(() => {}); room = r; N.re = false; lastHeard = performance.now(); for (const q of R.values()) q.gone = 0; N.me(); listen(); return; } catch (x) { if (x && ENDED.test(x.code)) break; await nap(1500); } }
    if (!N.over) N.stop('The connection was lost, and could not be opened again.'); }); }
  // ---------- receiving ----------
  function pose(r, s, now1) {
    const v = String(s).split('.').map(un); if (v.length < 8) return; const to = [v[0] / 20, clamp(v[1] / 20, -20, 400), v[2] / 20]; if (to.some(q => Math.abs(q) > 3e4)) return;
    if (!r.live || Math.hypot(...sub(to, r.pos)) > 12) r.pos = [...to]; r.to = to; r.live = true; r.yawTo = v[3] / 50; r.pitch = clamp(v[4] / 50, -1.6, 1.6); const f = v[5]; r.ground = !!(f & 1); r.fly = !!(f & 2); r.wave = f & 4 ? 1 : 0; r.dig = !!(f & 8); r.on = !!(f & 16); r.ride = v[8] > 0 ? rideFrom(v[8]) : null; { const h = v[6] >= 5000 ? modIds[N.keys[v[6] - 5000]] || 0 : v[6]; r.held = h && BLOCKS[h] && !BLOCKS[h].ride && (okBlock(h) || BLOCKS[h].k === 8) ? h : 0; } r.morph = BOSSES[v[9] - 1] || ''; r.hp = clamp(v[10] ?? 100, 0, 100); if (r.acts !== undefined && v[7] !== r.acts) acted(r); r.acts = v[7];
  }
  function acted(r) {   // a friend used a weapon: show it here, without it doing any damage twice
    r.swing = 1; if (r.morph) { r.atk = 1; const f = dirOf(r.yawTo, 0); fx.push({ k: 'wave', p: [r.pos[0] + f[0] * 2.6, r.pos[1] + .2, r.pos[2] + f[2] * 2.6], t: 0, l: .6, c: MOBS[r.morph].lc, R: 6 }); return; } const W = BLOCKS[r.held]; if (!W || !W.w || !r.on) return; const f = dirOf(r.yawTo, r.pitch), p = [r.pos[0] + f[0] * .8, r.pos[1] + 1.4 + f[1] * .8, r.pos[2] + f[2] * .8], shot = (k, v, z) => shots.push({ k, p, v: f.map(q => q * v), t: 0, d: 0, z, ghost: 1, hit: new Map(), r: [Math.cos(r.yawTo), 0, -Math.sin(r.yawTo)], u: [0, 1, 0] });
    if (W.w === 'bow') shot('comet', 34, .6); else if (W.w === 'frost') shot('frost', 20, .6); else if (W.w === 'blade' && W.tier === 6) shot('star', 30); else if (W.w === 'staff') fx.push({ k: 'bolt', a: p, b: p.map((q, i) => q + f[i] * 12), t: 0, l: .25, c: W.lc }); else if (W.w === 'hammer') fx.push({ k: 'wave', p: [r.pos[0] + f[0] * 1.8, r.pos[1] + .15, r.pos[2] + f[2] * 1.8], t: 0, l: .6, c: W.lc, R: 6.5 }); else if (W.w === 'scythe') fx.push({ k: 'spin', t: 0, l: .45, p: [r.pos[0], r.pos[1] + 1.1, r.pos[2]], c: W.lc });
  }
  function doOp(r, s) {
    const a = s.split(','); if (a[0] === 'e') { const c = cellP(a[1] || ''); if (!c || Math.hypot(c[0] - r.pos[0], c[1] - r.pos[1], c[2] - r.pos[2]) > 26) return; if (log.length > 60000) return; const old = block(c[0], c[1], c[2]); if (chunkAt(c[0], c[2]) && old === 24) return; setBlocks([c], true); log.push(c); return; }
    if (a[0] === 'v') { const t = a[1] === host1() ? null : R.get(a[1]); if (t === undefined || t === r || t && !t.live || Math.hypot(...sub(t ? t.pos : P.pos, r.pos)) > 60) return; return blow(r, t, +a[2] || 0, clamp(+a[3] || 0, -1, 1), clamp(+a[4] || 0, -1, 1), clamp(+a[5] || 0, 0, 14)); }
    if (a[0] === 'x') { if (N.pvp && r.by !== undefined && now - r.byT < 12) { knockout(r.by, r); r.by = undefined; } return; } if (a[0] === 'd') { r.mv = +a[1]; return; }
    const m = mobs.find(q => q.id === +a[1]); if (a[0] === 'h' && m) hit(m, clamp(+a[2] || 0, 0, 45), [clamp(+a[3] || 0, -1, 1), 0, clamp(+a[4] || 0, -1, 1)], clamp(+a[5] || 0, 0, 12), r);
    else if (a[0] === 'f' && m) m.ice = MOBS[m.k].boss ? .8 : 3.5; else if (a[0] === 't' && m && m.k === 'tumble') m.tame = true;
    else if (a[0] === 's' && MOBS[a[1]] && foes().length < 30 && mobs.length < 60 && (S.mode === 'build' || MOBS[a[1]].boss) && !(MOBS[a[1]].boss && mobs.some(q => MOBS[q.k].boss))) { const p = a.slice(2, 5).map(Number); if (p.every(Number.isFinite) && Math.hypot(...sub(p, r.pos)) < 30) summon(a[1], ...p, { tough: true, stun: 1 }); }
  }
  function take(str) {   // a stretch of the host's list of changes: "start|cell|cell"
    if (!str) return []; const a = String(str).split('|'), from = +a[0]; if (!Number.isInteger(from) || from < 0) return []; const list = [];
    for (let i = 1; i < a.length; i++) { if (!a[i]) continue; const n = from + i - 1; if (n < ack || early.has(n)) continue; const c = cellP(a[i]); early.set(n, 1); if (!c) continue; const k = c.slice(0, 3).join(); if ((cellSeq.get(k) ?? -1) > n) continue; cellSeq.set(k, n); if (N.role === 'guest' && wait.has(k)) continue; list.push(c); }
    while (early.delete(ack)) ack++; return list;
  }
  function fromHost(q) {
    const w = String(q.w || '').split(','); if (w.length < 6) return; const len1 = +w[5] || 0, mode1 = w[3] === 'build' ? 'build' : 'wander'; goal = len1; N.pvp = w[6] === '1'; if (q.d) takeMods(q.d);
    if (N.pvp && q.s) { const a = String(q.s).split('|'), f = a[0].split(','); N.table = a.slice(1, 9).map(s => { const [id, n, ...m] = s.split(':'); return [tidy(m.join(' ')), clamp(+n | 0, 0, 99), id === me()]; }); if (+f[0] > N.feed[0]) { const old = N.feed[0]; N.feed = [+f[0], tidy(f[1]), f[2] ? tidy(f[2]) : '']; if (old || +f[0] === 1) tell(); } }
    const mine = String(q.a || '').split('|').map(s => s.split('=')).find(a => a[0] === me()); if (mine) { const v = (mine[1] || '').split(',').map(Number); while (sentAt <= v[0] && sent.length) { sent.shift(); sentAt++; } for (const [k, n] of wait) if (n <= v[0]) wait.delete(k);
      if (N.role === 'guest') { if (row) { if (v[1] > row[1]) hurt(Math.min(60, v[1] - row[1])); if (v[4] > row[4]) knock(clamp(v[2], -12, 12), clamp(v[3], -12, 12), Math.min(12, Math.hypot(v[2], v[3]))); if (v[5] > row[5]) S.kills += v[5] - row[5]; if (v[6] > row[6] && S.mode === 'wander') { gain(40, Math.min(60, v[6] - row[6])); toast(`+${v[6] - row[6]} glimmer`, 1.5); } if (v[7] > row[7] && pvpHurt(Math.min(80, v[7] - row[7]))) N.op('x'); BOSSES.forEach((k, i) => { if (v[8 + i] > row[8 + i]) trophy(k); }); } row = v; } }
    const list = [...take(q.c), ...take(q.e)];
    if (N.role === 'joining') { for (const [x, y, z, b] of list) (N.start[(x >> 4) + ',' + (z >> 4)] ||= {})[y << 8 | (z & 15) << 4 | x & 15] = b; note(`Getting the world... ${len1 ? Math.min(100, Math.round(ack / len1 * 100)) : 100}%`);
      if (ack >= len1) { if (started) save(); const h = [...R.values()].find(r => r.id === host); S = null; const s = Object.assign(fresh(), store.get('lumengrove.friendbag') || {}, { seed: +w[0] | 0, type: TYPES[w[1]] ? w[1] : 'normal', gen: clamp(+w[2] | 0, 1, 4), mode: mode1, time: +w[4] || 0, edits: N.start, pos: h && h.ground ? [...h.to] : null }); started = false; S = s; N.role = 'guest'; if (N.mods) modsIn(); loadWorld(-1, s); note(''); const t = setInterval(() => { if (NET !== N) return clearInterval(t); if (spawn && $('friends').hidden === false) { clearInterval(t); panel('friends', false); play(mode1); toast(`You joined ${h ? h.name : 'the host'}`, 3); } else if (spawn) clearInterval(t); }, 80); drawNet(); } return; }
    if (list.length) setBlocks(list, true); const t1 = +w[4]; if (Number.isFinite(t1)) S.time = Math.abs(t1 - S.time) > .02 ? t1 : S.time + (t1 - S.time) * .2; if (S.mode !== mode1) { S.mode = mode1; labels(); if (playing) play(mode1); }
    const old = new Map(mobs.map(m => [m.id, m])), next = []; for (const s of String(q.m || '').split('|')) { const v = s.split('.').map(un), k = KINDS[v[1]]; if (v.length < 10 || !k) continue; const to = [v[2] / 10, v[3] / 10, v[4] / 10]; let m = old.get(v[0]); if (!m || m.k !== k) m = { id: v[0], k, p: [...to], v: [0, 0, 0], yaw: v[5] / 10, t: v[0], walk: 0, go: 0, hue: v[0] * .618 % 1, wait: 1 }; old.delete(v[0]); const hp = v[6] / 2; if (hp < (m.hp ?? hp) - .1) m.flash = Math.max(m.flash || 0, .8); Object.assign(m, { to, yawTo: v[5] / 10, hp, tame: !!(v[7] & 1), ice: v[7] & 2 ? 1 : 0, rage: !!(v[7] & 4), air: v[7] & 8 ? .2 : 0, atk: v[8] / 20, dis: v[9] / 20 }); next.push(m); }
    for (const m of old.values()) { m.dead = true; if (LIFE[m.k] && Math.hypot(m.p[0] - P.pos[0], m.p[2] - P.pos[2]) < 50) puff(mid(m), [.7, .5, 1], 1.6, 24); } mobs = next;
    for (const s of String(q.b || '').split('|')) { const v = s.split('.').map(un); if (v.length < 9 || v[0] <= boltSeen) continue; boltSeen = v[0]; bolts.push({ id: v[0], k: ['bone', 'glob', 'orb'][v[1]] || 'orb', p: v.slice(2, 5).map(q => q / 10), v: v.slice(5, 8).map(q => clamp(q / 10, -30, 30)), t: 0, d: clamp(v[8], 0, 40) }); }
  }
  const host1 = () => me() ?? 'host', me = () => { const p = room.peers().find(p => p.sameTab); return p && p.peer; }; N.start = {};
  function hear() {
    if (!room.connected()) { const t = performance.now(); N.off = N.off || t; if (t - N.off > 60000) N.stop('The connection was lost.'); else if (t - N.off < 40000) lastHeard = Math.max(lastHeard, t - 4100); return; } if (N.off) { N.off = 0; for (const r of R.values()) r.gone = 0; }
    const here = new Set(), t = performance.now(), my = me();
    for (const p of room.peers()) { if (p.sameTab || p.peer === my || p.kind === 'agent' || R.size > 11 && !R.has(p.peer)) continue; const q = p.presence || {}; if (!q.p) continue; here.add(p.peer); let r = R.get(p.peer);
      if (!r) { r = { id: p.peer, pos: [0, 0, 0], vel: [0, 0, 0], yaw: 0, yawTo: 0, pitch: 0, face: 0, walk: 0, go: 0, swing: 0, got: 0, ack: 0, dmg: 0, kx: 0, kz: 0, kn: 0, kills: 0, glim: 0, pd: 0, score: 0, tro: BOSSES.map(() => 0), hue: HUES[(R.size + 1) % 8] }; R.set(p.peer, r); } r.gone = 0;
      if (r.last === p) continue; r.last = p; const was = r.live; r.own = q.o === 1; r.name = fair(q.n, r.own); if (r.ls !== q.l) { r.ls = q.l; r.look = makeLook(String(q.l || '').split('.').map(Number)); } r.worn = String(q.g || '').split('.').map(v => clamp((+v || 0) | 0, 0, 7) - 1).slice(0, 4); pose(r, q.p, t);
      if (N.role === 'host') { r.ack = clamp(+q.k || 0, 0, log.length); const a = String(q.q || '').split('|'), from = +a[0] || 1; if (!was) r.got = Math.max(r.got, from - 1); for (let i = 1, n = 0; i < a.length && n < 60; i++) if (from + i - 1 === r.got + 1) { r.got++; n++; doOp(r, a[i]); } if (!was) { toast(`${r.name} joined`, 3); sound('make'); } }
      else if (q.h && (!host || host === p.peer)) { host = p.peer; lastHeard = t; fromHost(q); } if (NET !== N) return; }
    for (const [id, r] of R) if (!here.has(id)) { r.gone = r.gone || t; if (t - r.gone > 5000) { if (r.tag) r.tag.remove(); R.delete(id); if (id === host) return N.stop('The host left, so the shared world closed.'); toast(`${r.name || 'A friend'} left`, 3); } }
    if (N.role === 'joining' && !host && t - born > 25000) return N.stop('No game found with that code. Check it with your friend, and make sure they are hosting now.');
    N.away = N.role === 'guest' && t - lastHeard > 4000; if (t - lastHeard > 45000 && N.role === 'guest') return N.stop('The host has been away too long, so the shared world closed.');
  }
  listen(); N.timer = ticker(66, () => { if (N.over || N.re) return; hear(); if (NET === N) send(); N.n = (N.n || 0) + 1; if (NET === N && N.n % 8 === 0) drawNet(); }); N.me(); N.stats = () => ({ role: N.role, ack, goal, log: log.length, unsent: sent.length, players: [...R.values()].map(r => ({ name: r.name, pos: r.pos.map(v => +v.toFixed(1)), ack: r.ack, held: r.held, kills: r.kills, dmg: r.dmg })) });
  // ---------- showing friends ----------
  N.stepMobs = () => { const k = 1 - Math.exp(-dt * 11); for (const m of mobs) { m.t += dt; const ox = m.p[0], oz = m.p[2]; for (let i = 0; i < 3; i++) m.p[i] += (m.to[i] - m.p[i]) * k; const a = m.yawTo - m.yaw; m.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * k; m.flash = Math.max(0, (m.flash || 0) - dt * 5); m.v = [0, 0, 0]; const mv = Math.hypot(m.p[0] - ox, m.p[2] - oz) / Math.max(dt, .001); m.go += (clamp(mv / (MOBS[m.k].sp || 1), 0, 1) - m.go) * Math.min(1, dt * 8); m.walk += Math.min(mv, 7) * dt * (m.k === 'moss' ? 3 : m.k === 'king' ? 1.4 : 3.4); } };
  N.room = () => room; N.draw = A => { const k = 1 - Math.exp(-dt * 13); for (const r of others()) { const was = [...r.pos]; for (let i = 0; i < 3; i++) r.pos[i] += (r.to[i] - r.pos[i]) * k; const turn1 = (a, b, q) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * q; r.yaw = turn1(r.yaw, r.yawTo, k); r.vel = r.pos.map((v, i) => (v - was[i]) / Math.max(dt, .001)); const v = Math.hypot(r.vel[0], r.vel[2]); r.go += (clamp(v / 4.5, 0, 1.25) * (r.ground ? 1 : .3) - r.go) * Math.min(1, dt * 9); r.walk += Math.min(v, 9) * dt * 1.7; r.face = turn1(r.face, r.yaw + Math.PI, Math.min(1, dt * 9)); r.swing = r.dig ? ((r.swing - dt * 2.9 + 1) % 1 || .99) : Math.max(0, r.swing - dt * 3.1); r.wv = r.wave ? (r.wv || 0) + dt : 0;
    if (Math.hypot(r.pos[0] - cam[0], r.pos[2] - cam[2]) > radius * 16) continue; if (r.morph) { const b = r.body && r.body.k === r.morph ? r.body : r.body = { id: 2, k: r.morph, v: [0, 0, 0], t: 1, hue: .3, dis: 0, sq: 0, air: 0 }; r.atk = Math.max(0, (r.atk || 0) - dt * 1.8); b.t += dt; Object.assign(b, { p: r.pos, yaw: r.yaw + Math.PI, walk: r.walk, go: Math.min(1, r.go), atk: r.atk, hp: r.hp, rage: r.hp < 35 }); A.mob(b, lightAt(r.pos[0], r.pos[1] + 1, r.pos[2])); continue; } const L = lightAt(r.pos[0], r.pos[1] + 1, r.pos[2]), W = r.held ? BLOCKS[r.held] : null, rd = r.ride && drawRide(A, r.pos, r.face, r.ride, r.walk * 3), h = A.keeper({ worn: r.worn, pos: r.ride ? [r.pos[0], r.pos[1] + SEAT[r.ride.k] * r.ride.z, r.pos[2]] : r.pos, face: r.face, look: r.yaw + Math.PI, pitch: r.pitch, walk: r.walk, go: r.ride ? 0 : r.go, sit: r.ride && r.ride.k !== 1, air: !r.ride && !r.ground && !r.fly, swing: r.swing, wave: r.wv }, L, W, r.look || LOOK0);
    if (W && W.k === 8) { const C = rot(h[1], 0, 2.15), o = A.at(h[0], h[1], [0, 0, 0]); if (W.w === 'ring') ringModel(o, rot(C, 2, 1.57), .22, L); else model(W, o, C, L); } else if (W && W.tex) boxB(h[0], h[1], [0, -.12, .06], [.24, .24, .24], art.avg[W.tex[0]].map(v => v ** .69), W.e ? .8 : 0, L); } };
  N.names = () => { for (const r of R.values()) { if (!r.tag) { r.tag = el('em', 'pal'); $('nums').append(r.tag); } const d = Math.hypot(...sub(r.pos, cam)), q = r.live && playing && !hideHud && d < 90 && project([r.pos[0], r.pos[1] + (r.morph ? MOBS[r.morph].H + .3 : 2.35), r.pos[2]]); r.tag.hidden = !q; if (q) { r.tag.classList.toggle('rival', N.pvp); r.tag.style.setProperty('--hp', (r.hp ?? 100) + '%'); if (r.tag.textContent !== r.name) r.tag.textContent = r.name; r.tag.classList.toggle('owner', !!r.own); r.tag.style.transform = `translate(${q[0] * innerWidth}px,${q[1] * innerHeight}px) translate(-50%,-100%)`; } } const n = others().length + 1; $('roomTag').hidden = !playing; const s = N.re || N.off ? 'Reconnecting...' : N.away ? 'The host is away...' : `Room ${code}, ${n} ${n === 1 ? 'player' : 'players'}`; if ($('roomTag').textContent !== s) $('roomTag').textContent = s; };
  N.modsNew(); { const n0 = N.names; N.names = () => { if (N.role === 'host') N.table = [[name(), N.score, true], ...others().map(r => [r.name, r.score, false])]; n0(); }; }
  N.map = g => { for (const r of others()) { const x = r.pos[0] - P.pos[0], z = r.pos[2] - P.pos[2], d = Math.hypot(x, z), k = d > 38 ? 38 / d : 1; g.fillStyle = r.hue; g.strokeStyle = '#1d1030'; g.lineWidth = .6; g.beginPath(); g.arc(x * k, z * k, 2.2, 0, 7); g.fill(); g.stroke(); } };
  return N;
}
function drawNet() {
  if ($('friends').hidden) return; const on = !!NET; $('netOff').hidden = on; $('netOn').hidden = !on; if (!on) return; const l = [...NET.players.values()].filter(r => r.live), host = NET.role === 'host'; if ($('codeBig').textContent !== NET.code) $('codeBig').textContent = NET.code; $('netPlay').hidden = NET.role === 'joining';
  $('netSay').textContent = host ? 'Send this code to your friends. Your world stays open while your game is open.' : NET.role === 'joining' ? 'Joining...' : 'You are in your friend\'s world. Your bag is kept for next time.';
  $('pvpB').hidden = !host; $('pvpB').textContent = 'PvP: ' + (NET.pvp ? 'on' : 'off'); $('pvpB').setAttribute('aria-pressed', !!NET.pvp); { const ms = host ? MODS.filter(m => m.on) : NET.mods || []; $('netMods').replaceChildren(...(ms.length ? [el('h3', '', 'Mods in this world'), el('p', '', host ? 'Your friends get these while they play here. Change them under Mods.' : 'You can use these here. Keep one to use it in your own worlds.'), ...ms.map(m => { const have = MODS.some(q => q.id === m.id), li = el('div', 'row', null, el('span', '', m.n)); if (!host) { const b = el('button', '', have ? 'Kept' : 'Keep'); b.disabled = have; b.onclick = () => { try { addMod({ ...m }); note(`${m.n} is in your mods now.`); } catch (e) { note(e.message); } drawNet(); }; li.append(b); } return li; })] : host ? [el('p', '', 'Turn on mods under Mods, and your friends can use them here too.')] : [])); }
  $('people').replaceChildren(...[{ name: fair($('myName').value, OWN.is) + ' (you)', hue: '#fff' }, ...l].map(r => { const i = el('i'); i.style.background = r.hue; return el('li', '', null, i, el('span', '', r.name)); }));
}
$('openFriends').onclick = () => { panel('friends', true); note(''); drawNet(); if (!NET) netState(); }; $('friendsX').onclick = () => panel('friends', false);
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), v => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[v % 31]).join('');
const hostAs = async (mode, fight) => { await startNet('host', newCode(), mode); if (NET && fight) NET.setPvp(true); }; $('hostW').onclick = () => hostAs('wander'); $('hostB').onclick = () => hostAs('build'); $('hostP').onclick = () => hostAs('build', true); $('pvpB').onclick = () => NET && NET.setPvp(!NET.pvp);
$('joinGo').onclick = () => { const c = $('code').value.trim().toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(c)) return note('A code is five letters and numbers.'); startNet('guest', c); }; $('code').onkeydown = e => { if (e.key === 'Enter') $('joinGo').click(); };
$('leave').onclick = () => NET && NET.stop(); $('netPlay').onclick = () => { panel('friends', false); play(S.mode || 'wander'); };
$('copyCode').onclick = () => navigator.clipboard.writeText(NET.code).then(() => note('Copied'), () => note('Select the code to copy it.'));
// a link that ends in #join-CODE fills the code in
{ const m = /^#join-([a-z0-9]{5})$/i.exec(location.hash); if (m && window.lumenRooms) addEventListener('load', () => { $('openFriends').click(); $('code').value = m[1].toUpperCase(); }); }
if (window.lumenRooms && $('copyLink')) $('copyLink').onclick = () => navigator.clipboard.writeText(location.href.split('#')[0] + '#join-' + NET.code).then(() => note('Link copied. Send it to your friends.'), () => note('Send your friends the code instead.'));

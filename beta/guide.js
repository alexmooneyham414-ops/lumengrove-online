// The guide: a marker you cannot miss, a word when you walk the wrong way, a picture card that shows how to do the thing
// in front of you, and help finding what you need. It watches; it never stops the game.
const GD = { t: null, key: '', best: 0, was: 0, warn: 0, near: 0, v: -1, card: '', cardT: 0, find: 0, spot: null, scanT: 0, tick: 0, shown: {}, off: false }, USE = coarse ? 'Tap' : 'Right click', KEYN = (d, t) => coarse ? t : d;
// where each thing comes from, in one line, and the blocks that give it
const FROM = { 7: ['Hold left click on a tree trunk.', [7]], 11: ['Make it from one log.'], 13: ['Melt sand in Make.'], 15: ['Glowing crystals, mostly in caves.', [15]], 16: ['Rose crystals, mostly in caves.', [16]], 20: ['Glowing pods that hang in trees.', [20]], 23: ['Glowing fruit. Look in the trees and break it.', [23]], 25: ['Bright ore in cave walls.'], 40: ['Beat creatures of the dark. Each one drops some.'], 55: ['Warm orange ore in the rock.'], 56: ['Melt two rustiron ore with one cinder in Make.'], 57: ['Very deep down, near the bottom of the world.'], 58: ['Finish a Delve, or dig deep with a tideglass pick.'] };
const srcOf = id => recipeOf(id) && !(FROM[id] && FROM[id][1]) ? [] : BLOCKS.map((b, i) => i).filter(i => i > 0 && i < 122 && BLOCKS[i] && BLOCKS[i].k !== 8 && (BLOCKS[i].drop === id || i === id));
const recipeOf = id => RECIPES.find(r => r.o === id), left1 = (id, n) => Math.max(0, n - (S.inv[id] || 0));
const callId = k => k === 'all' ? BLOCKS.findIndex(b => b && b.n === 'Hollow key') : CALLS[k], bossNeed = ks => Object.fromEntries(ks.filter(k => !(S.marks || {})[k] && callId(k) > 0).slice(0, 1).map(k => [callId(k), 1]));
// ---------- pictures ----------
let lampPic = {}; const mobPic = k => lampPic[k] ||= orbless(k); function orbless(k) { const A = mobArt(AM), m = { id: 1, k, p: [0, 0, 0], v: [0, 0, 0], yaw: 0, t: 1, walk: 0, go: 0, hp: MOBS[k].hp, hue: .3, atk: 0, dis: 0, wait: 1, sq: 0, air: 0 }; try { return snap(() => A.mob(m, LIT), -.6, .22); } catch (e) { return document.createElement('canvas'); } }
const copyPic = c => { const q = el('canvas'); q.width = q.height = 144; if (c.width) q.getContext('2d').drawImage(c, 0, 0, 144, 144); q.setAttribute('aria-hidden', 'true'); return q; };
function drawn(kind) {      // small drawings for things that are not a block or a creature
  const c = el('canvas'), g = c.getContext('2d'); c.width = c.height = 144; c.setAttribute('aria-hidden', 'true'); g.lineCap = g.lineJoin = 'round'; const R = (x, y, w, h, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  if (kind === 'mouseR' || kind === 'mouseL') { R(38, 16, 68, 112, 32, '#f4e6d2'); g.fillStyle = '#ffc766'; g.beginPath(); kind === 'mouseR' ? g.roundRect(74, 16, 32, 48, [0, 32, 0, 0]) : g.roundRect(38, 16, 32, 48, [32, 0, 0, 0]); g.fill(); g.strokeStyle = '#2a1540'; g.lineWidth = 5; g.beginPath(); g.moveTo(72, 16); g.lineTo(72, 64); g.moveTo(38, 66); g.lineTo(106, 66); g.stroke(); }
  else if (kind === 'tap') { g.strokeStyle = '#ffc766'; g.lineWidth = 7; for (const r of [20, 38]) { g.beginPath(); g.arc(72, 54, r, 0, 7); g.stroke(); } R(62, 50, 20, 76, 10, '#f4e6d2'); }
  else if (kind === 'door') { R(22, 18, 100, 112, 8, '#4a3d62'); R(40, 38, 64, 92, 6, '#1c0c3c'); for (let i = 0; i < 9; i++) { const a = i * .9, r = 8 + i * 3; g.fillStyle = i % 2 ? '#a98cff' : '#6ae6ff'; g.fillRect(70 + Math.cos(a) * r, 82 + Math.sin(a) * r * 1.3, 8, 8); } }
  else if (kind === 'gate') { R(18, 18, 108, 112, 6, '#4a3d62'); R(38, 38, 68, 92, 4, '#0f0820'); g.strokeStyle = '#ffc766'; g.lineWidth = 8; g.beginPath(); g.moveTo(72, 104); g.lineTo(72, 56); g.moveTo(54, 74); g.lineTo(72, 54); g.lineTo(90, 74); g.stroke(); }
  else if (kind === 'ring') { for (let i = 0; i < 10; i++) { const a = i * .628; R(64 + Math.cos(a) * 50, 74 + Math.sin(a) * 26 - 14, 14, 30, 4, i % 2 ? '#c8b8e8' : '#9a86c8'); } g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(72, 74, 11, 0, 7); g.fill(); }
  else if (kind === 'way') { g.fillStyle = '#ffd23e'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * .6283 - 1.57, r = i % 2 ? 24 : 54; g[i ? 'lineTo' : 'moveTo'](72 + Math.cos(a) * r, 74 + Math.sin(a) * r); } g.fill(); }
  else { const w = kind.length > 2 ? 112 : 84; R(72 - w / 2, 34, w, 82, 14, '#8f7aa8'); R(72 - w / 2, 28, w, 78, 14, '#f4e6d2'); g.fillStyle = '#2a1540'; g.font = `700 ${kind.length > 3 ? 28 : kind.length > 2 ? 34 : 50}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(kind, 72, 69); }
  return c;
}
const picOf = p => typeof p === 'number' ? pic(p) : MOBS[p] ? copyPic(mobPic(p)) : drawn(p), useP = coarse ? 'tap' : 'mouseR', hitP = coarse ? 'tap' : 'mouseL', key1 = (k, t) => coarse ? 'tap' : k;
// ---------- how to do each thing ----------
const callHow = ks => { const k = ks.find(k => !(S.marks || {})[k]) || ks[0], id = callId(k); return [[id, `Make ${/^[AEIO]/.test(BLOCKS[id].n) ? 'an' : 'a'} ${BLOCKS[id].n}. Open your bag with E, then Make.`], [useP, 'Put it in your bar, stand in an open place and use it.'], [k, `${MOBS[k].n} comes. When a ring shows on the ground, step out of it, then hit back.`]]; };
const HOW = {
  town: ['Find a town', () => [['way', 'Walk to the big yellow star. The number is how far it is.'], [14, 'Towns have lanterns. Walk in between the houses.']]],
  trade: ['How to trade', () => [['wick', 'Find a person in town and stand close.'], [useP, `${USE} the person.`], [40, 'Press a trade that is not grey. You give the left side and get the right side.']]],
  torch: ['How to put down torches', () => [[7, 'Chop a tree trunk. One log makes six torches.'], [key1('E'), 'Open your bag, press Make, and make Wick torches.'], [key1('L'), KEYN('Look at the ground and press L.', 'Look at the ground and press Torch.')]]],
  lost: ['Find the lost Tumble', () => [['way', 'Walk to the yellow star.'], ['tumble', 'Go right up to it. It follows you from then on.']]],
  pet: ['How to get a pet', () => [[23, 'Get 3 Glowfruit and hold them.'], ['stag', 'Walk slowly up to a gentle creature.'], [useP, `${USE} it. It is yours.`]]],
  guard: ['How to guard a town', () => [['wick', `${USE} a person in town and press Stand guard.`], [14, 'Stay by the lamp in the middle. If it goes out, you lose.'], ['snuff', 'Beat five waves. Then chase the ones who run.']]],
  raid: ['Protect the lamp', () => [[14, 'Stay close to the lamp in the middle of town.'], ['snuff', 'Hit the ones nearest to the lamp first.'], [62, 'Low on light? Drink a tonic.']]],
  tower: ['How to clear a tower', () => [['way', 'Go to the dark tower at the star.'], ['snuff', 'Beat every Snuffer in and around it.'], [27, 'Go up to the top. Look for stairs inside.']]],
  delve: ['How to start a Delve', () => [['door', 'Go to the glowing door at the star.'], [useP, `Look at the door and ${USE.toLowerCase()} it.`]]],
  lamp: ['How to light the lamps', () => [[19, 'Find the dark stone lamp. It has a small light turning over it.'], [useP, `Look right at the stone and ${USE.toLowerCase()} it. Nothing needs to be in your hand.`], [14, 'It lights up. Do this three times.']]],
  gate: ['The last room is open', () => [['gate', 'Follow the star through the open gate.'], ['marrow', 'Beat what waits inside.']]],
  out: ['How to leave', () => [['door', 'Go to the glowing door at the star.'], [useP, `Look at it and ${USE.toLowerCase()} it to go home.`]]],
  echo: ['How to find a memory', () => [['way', 'Go to the star. It leads to an old place.'], ['ring', 'Stand still in the middle and listen.']]],
  petlv: ['How to raise your pet', () => [['snuff', 'Go out at night and fight. Your pet fights with you.'], ['tumble', 'It gets stronger every time you win together.']]],
  root: ['How to call Rootmother', () => callHow(['root'])], three: ['How to call the next boss', () => callHow(['rime', 'wyrm', 'king'])],
  sun: ['How to call the Unlit Sun', () => [['king', 'Each of the four big bosses drops a core.'], [key1('E'), 'With all four in your bag, open Make and join them.'], [useP, 'Use what you made in an open place.']]],
  all: ['How to reach the Allwrong', () => [[key1('E'), 'Open your bag, press Make, and make the Hollow key.'], [useP, 'Hold the key and use it. It takes you to the Hollow.'], ['way', 'Walk to the end of the road there.']]],
  lights: ['Follow the lights', () => [['way', 'The star shows the next light it dropped.'], [14, 'Every light fills yours up again.'], ['snuff', 'Do not stop to fight. Keep running.']]],
  eye: ['The Lampstorm', () => [['squall', 'Hit it after it swings.'], [15, 'Golden circle? Run into it before the lightning.'], [62, 'Low on light? Drink a tonic.']]],
  chase: ['Chase them off', () => [['way', 'The star follows the closest one.'], [hitP, 'Hit them before they get away.']]],
  wicks: ['How to put down torches', () => HOW.torch[1]()], kills: ['Where the dark creatures are', () => [[27, 'They come out at night, and they live in caves by day.'], [hitP, 'Hit, step back, hit again.']]],
  cap: ['Capture the lamp', () => [['way', 'Run to their lamp at the star and touch it.'], [14, 'Bring it back to your own side.']]] };
const QKEY = ['town', 'trade', 'torch', 'lost', 'pet', 'guard', 'tower', 'delve', 'echo', 'petlv', 'root', 'guard', 'three', 'delve', 'sun', 'all', 'wicks', 'guard', 'delve', 'kills'];
// ---------- in a Delve, the marker leads from room to room, not through the walls ----------
function roomWay(goal) {
  const k = DEL.k, at = p => [clamp(Math.round((p[0] - DX - .5) / 14) + 2, 0, 9), clamp(Math.round((p[2] - k * 160 - 80.5) / 14) + 2, 0, 9)], [a, b] = at(P.pos), [c, d] = at(goal); if (a === c && b === d) return goal;
  const from = new Map([[a + ',' + b, null]]), q = [[a, b]]; while (q.length) { const [i, j] = q.shift(); if (i === c && j === d) break; const m = cellAt(k, i, j); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = i + x + ',' + (j + z); if (from.has(n) || !DEL.M.rooms.some(r => r.i === i + x && r.j === j + z)) continue; let open = true; for (let s = 5; s <= 9 && open; s++) open = !solid(Math.floor(m[0] + x * s), 32, Math.floor(m[2] + z * s)); if (open) { from.set(n, i + ',' + j); q.push([i + x, j + z]); } } }
  let n = c + ',' + d; if (!from.has(n)) return goal; while (from.get(n) && from.get(n) !== a + ',' + b) n = from.get(n); const [i, j] = n.split(',').map(Number), r = cellAt(k, i, j), dx = Math.sign(i - a), dz = Math.sign(j - b), m = cellAt(k, a, b), side = Math.abs(dx ? P.pos[2] - m[2] : P.pos[0] - m[0]);
  return side > 1.2 && Math.max(Math.abs(P.pos[0] - m[0]), Math.abs(P.pos[2] - m[2])) < 5.4 ? [m[0] + dx * 6, r[1] + 1, m[2] + dz * 6] : [r[0], r[1] + 1, r[2]];
}
const flat2 = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), gy = (x, z) => (chunkAt(Math.floor(x), Math.floor(z)) ? groundY(x, P.pos[1] + 12, z) : null) ?? P.pos[1];
function goalNow() {      // what you are doing: k which card, p where, n how it is called, maze if walls are in the way
  if (PAR.on) { if (PAR.k !== 'lamp' || PAR.ph !== 1) return null; const me = myRow(); if (!me) return null; const have = PAR.f[1 - me.tm] === me.id; return { k: 'cap', p: baseP(have ? me.tm : 1 - me.tm), n: have ? 'Your side' : 'Their lamp' }; }
  if (SQ.far || SQ.on || SQ.fight) { const w = SQ.way(); if (w) return w; }
  if (RAID.on) return { k: 'raid', p: LAMP.pos, n: 'The lamp', calm: 1 };
  if (CHASE.on && CHASE.men[0]) { const f = CHASE.men.reduce((a, b) => flat2(a.p, P.pos) < flat2(b.p, P.pos) ? a : b); return { k: 'chase', p: f.p, n: 'Snuffer', calm: 1 }; }
  if (DEL.on && inDelve(P.pos)) { if (DEL.won) { const d = doorSpots().reduce((a, b) => flat2(a, P.pos) < flat2(b, P.pos) ? a : b); return { k: 'out', p: d, n: 'The way out', maze: 1 }; } const l = DEL.lamps.filter(c => block(...c) === 19).map(c => [c[0] + .5, 32.5, c[2] + .5]).sort((a, b) => flat2(a, P.pos) - flat2(b, P.pos))[0]; if (l) return { k: 'lamp', p: l, n: 'Lamp', maze: 1 }; const e = cellAt(DEL.k, DEL.M.end[0], DEL.M.end[1]); return { k: 'gate', p: e, n: 'The last room', maze: 1 }; }
  if (LANT.way) { const w = LANT.way; return { k: '', p: [w[0], gy(w[0], w[1]), w[1]], n: 'Lost lantern' }; }
  if (!jr() || inHollow(P.pos)) return null; const q = quest(); if (!q) return null; const k = QKEY[S.q || 0] || 'kills'; let at = q.at ? q.at() : null, n = { town: 'A town', trade: 'People', lost: 'The lost Tumble', guard: 'A town', tower: 'The tower', delve: 'A Delve door', echo: 'An old place' }[k] || 'Here', p = at && [at[0], gy(at[0], at[1]), at[1]];
  if (k === 'delve' && doors[0]) p = doors.reduce((a, b) => flat2(a, P.pos) < flat2(b, P.pos) ? a : b); if (k === 'trade' || k === 'guard') { const m = mobs.filter(m => MOBS[m.k].folk && !MOBS[m.k].foe && !m.dead && flat2(m.p, P.pos) < 26).sort((a, b) => flat2(a.p, P.pos) - flat2(b.p, P.pos))[0]; if (m) { p = m.p; n = 'Talk to them'; } }
  return { k, p, n, need: { torch: { 27: Math.max(1, q.n - qv(q)) }, wicks: { 27: Math.min(12, Math.max(1, q.n - qv(q))) }, pet: S.pet ? {} : { 23: 3 }, root: bossNeed(['root']), three: bossNeed(['rime', 'wyrm', 'king']), sun: bossNeed(['sun']), all: bossNeed(['all']) }[k] };
}
// ---------- finding things ----------
function scanFor(id) { const want = new Uint8Array(256), ids = srcOf(id); if (!ids.length) return null; for (const i of ids) want[i] = 1; let b = null, bd = 60; const [px, py, pz] = P.pos; for (const c of chunks.values()) { if (!c.B || Math.hypot(c.x * 16 + 8 - px, c.z * 16 + 8 - pz) > 58) continue; const B = c.B; for (let i = 0; i < B.length; i++) if (want[B[i]]) { const x = c.x * 16 + (i & 15) + .5, z = c.z * 16 + (i >> 4 & 15) + .5, y = i >> 8, d = Math.hypot(x - px, (y - py) * 1.6, z - pz); if (d < bd && (y > SEA - 4 || d < 30)) { bd = d; b = [x, y + .5, z]; } } } return b; }
function lookFor(id) { GD.find = id; GD.scanT = 0; GD.spot = scanFor(id); if (!GD.spot) { GD.find = 0; toast((FROM[id] || [])[0] || `Not near here. Walk on a little and try again.`, 4); } else { toast(`The star shows the nearest ${BLOCKS[id].n}`, 3); showCard(''); } }
// everything a goal still asks for, down to things you can pick up
function wants(need, out = new Map(), deep = 0) { for (const [i, n] of Object.entries(need || {})) { const id = +i, miss = left1(id, n), r = recipeOf(id); out.set(id, Math.max(n, out.get(id) || 0)); if (miss && r && deep < 2 && !srcOf(id).length) wants(Object.fromEntries(Object.entries(r.i).map(([a, b]) => [a, b * Math.ceil(miss / r.n)])), out, deep + 1); } return out; }
// ---------- the card ----------
const cardE = el('aside', '', null); cardE.id = 'how'; cardE.hidden = true; $('hud').append(cardE);
function showCard(k, need, stay = 26) {
  GD.card = k; GD.cardT = stay; cardE.hidden = !k; if (!k) return; const [t, f] = HOW[k], list = [...wants(need)].slice(0, 6), short = list.filter(([i, n]) => left1(i, n));
  cardE.replaceChildren(el('header', '', null, el('strong', '', t), el('span', '', coarse ? 'Tap to close' : 'I to close')), el('ol', '', null, ...f().map(([p, s]) => el('li', '', null, picOf(p), el('span', '', s)))), ...(short.length ? [el('b', '', 'You need'), el('ul', '', null, ...list.map(([i, n]) => { const have = S.inv[i] || 0, ok = have >= n, r = recipeOf(i), li = el('li', ok ? 'ok' : '', null, pic(i), el('span', '', `${BLOCKS[i].n} ${Math.min(have, 999)}/${n}`, el('small', '', ok ? 'You have this' : r && !srcOf(i).length ? 'Make: ' + Object.entries(r.i).map(([a, b]) => `${b} ${BLOCKS[a].n}`).join(', ') : (FROM[i] || ['Dig for it.'])[0]))); return li; })), ...(short.some(([i]) => srcOf(i).length) ? [el('p', '', coarse ? 'Tap a thing below to be shown where it is.' : 'Press J and the star shows you where to get it.')] : [])] : []));
  if (coarse) for (const [i, n] of short) if (srcOf(i).length) { const b = el('button', '', `Find ${BLOCKS[i].n}`); b.onclick = e => { e.stopPropagation(); lookFor(i); }; cardE.append(b); }
}
cardE.onclick = () => showCard('');
const findNext = () => { if (GD.find) { GD.find = 0; GD.spot = null; return toast('Back to the goal', 1.5); } const g = goalNow(), s = [...wants(g && g.need)].filter(([i, n]) => left1(i, n) && srcOf(i).length)[0]; if (!s) return toast(g && g.need ? 'You have what you can dig for. Look at the card with I.' : 'You do not need to find anything for this goal', 2.5); lookFor(s[0]); };
addEventListener('keydown', e => { if (!playing || !jr() || e.repeat || e.ctrlKey || e.metaKey) return; if (e.code === 'KeyI') { const g = goalNow(); if (GD.card) showCard(''); else if (g) showCard(g.k, g.need, 60); } else if (e.code === 'KeyJ' && !P.ride) findNext(); });
$('goal').style.pointerEvents = 'auto'; $('goal').addEventListener('click', () => { if (!jr()) return; const g = goalNow(); if (GD.card) showCard(''); else if (g) showCard(g.k, g.need, 60); });
// ---------- the marker ----------
const wayE = el('div', '', null, drawn('way'), el('b'), el('i')); wayE.id = 'way'; wayE.hidden = true; $('hud').append(wayE); const actE = el('div'); actE.id = 'act'; actE.hidden = true; $('hud').append(actE);
const sideOf = p => { const f = forward(), x = p[0] - P.pos[0], z = p[2] - P.pos[2], a = Math.atan2(f[0] * z - f[2] * x, f[0] * x + f[2] * z) * 57.3; return Math.abs(a) < 35 ? 'straight ahead' : Math.abs(a) > 145 ? 'behind you' : a > 0 ? 'to your right' : 'to your left'; };
function placeWay() {
  const g = GD.t; if (!g || !g.go || hideHud) { wayE.hidden = true; return; } const p = g.go, d = flat2(p, P.pos), h = [p[0], p[1] + (g.maze ? 1.4 : d > 40 ? 5 : 2.6), p[2]], q = project(h); if (d < 2.2 && !g.maze) { wayE.hidden = true; return; } wayE.hidden = false; const W = innerWidth, H = innerHeight, m = coarse ? 54 : 64; let x, y, out = false;
  if (q && q[0] > .06 && q[0] < .94 && q[1] > .1 && q[1] < .84) { x = q[0] * W; y = q[1] * H; } else { out = true; const f = forward(), a = Math.atan2(f[0] * (p[2] - P.pos[2]) - f[2] * (p[0] - P.pos[0]), f[0] * (p[0] - P.pos[0]) + f[2] * (p[2] - P.pos[2])); x = clamp(W / 2 + Math.sin(a) * W, m, W - m); y = clamp(H * .46 - Math.cos(a) * H * .16, 120, H - 190); wayE.style.setProperty('--a', (Math.sin(a) > 0 ? 0 : 180) + 'deg'); }
  wayE.classList.toggle('out', out); wayE.classList.toggle('close', d < 9); const t = `${g.n} · ${Math.round(d)}`; if (wayE.children[1].textContent !== t) wayE.children[1].textContent = t; wayE.style.transform = `translate(${x | 0}px,${y | 0}px) translate(-50%,-50%)`;
}
function drawGuide(A) {      // a tall soft light over the goal, so it shows over hills and trees
  const g = GD.t; if (!g || !g.p || g.calm || g.maze) return; const d = flat2(g.go, P.pos); if (d < 5) return; const f = Math.min(1, 62 / d), x = P.pos[0] + (g.go[0] - P.pos[0]) * f, z = P.pos[2] + (g.go[2] - P.pos[2]) * f, y = f < 1 ? P.pos[1] - 4 : g.go[1]; for (let i = 0; i < 9; i++) { const w = .34 - i * .02 + Math.sin(now * 2 - i * .7) * .05; boxB([x, y + 3 + i * 5, z], A.B0(now * .4 + i * .2), [0, 0, 0], [w, 4.4, w], [1, .74, .24], 1.3 - i * .11, [1, 0, 0, 0]); }
}
function stepGuide() {
  if (!jr() && !LANT.way && !SQ.far || !playing) { if (!wayE.hidden) wayE.hidden = true; actE.hidden = true; if (GD.card && !jr()) showCard(''); return; }
  if ((GD.tick -= dt) <= 0) { GD.tick = .25; let g = goalNow();
    if (GD.find) { if ((GD.scanT -= .25) < 0) { GD.scanT = 2; GD.spot = scanFor(GD.find); } const g0 = g, s = [...wants(g0 && g0.need)].find(([i]) => i === GD.find); if (!GD.spot || s && !left1(s[0], s[1]) || !s) { if (s && !left1(s[0], s[1])) toast(`That is enough ${BLOCKS[GD.find].n}`, 2.5); GD.find = 0; } else g = { k: '', p: GD.spot, n: BLOCKS[GD.find].n + (GD.spot[1] < P.pos[1] - 4 ? ', below you' : GD.spot[1] > P.pos[1] + 4 ? ', above you' : ''), calm: 0, dig: 1 }; }
    GD.t = g && g.p ? g : g ? { ...g, p: null } : null; if (GD.t && GD.t.p) { GD.t.go = g.maze ? roomWay(g.p) : g.p; if (!inDelve(P.pos)) tgtNow = [g.p[0], g.p[2]]; } else if (GD.t) GD.t.go = null;
    const key = g ? g.k + (GD.find || '') + (g.k === 'lamp' ? DEL.lamps.filter(c => block(...c) === 14).length : S.q) : '', v = g ? S.q * 1000 + (quest() ? qv(quest()) : 0) + DEL.lamps.filter(c => DEL.on && block(...c) === 14).length * .1 : 0;
    if (key !== GD.key) { GD.key = key; GD.best = 1e9; GD.near = 0; GD.gone = 0; if (GD.card && GD.card !== (g && g.k)) showCard(''); if (g && g.k && !(S.how ||= {})[g.k]) GD.first = 3; } if (v !== GD.v) { GD.v = v; GD.near = 0; }
    if (GD.first > 0 && (GD.first -= .25) <= 0 && g && g.k && momT <= 0) { S.how[g.k] = 1; showCard(g.k, g.need, 16); }
    if (GD.t && GD.t.p) { const d = flat2(GD.t.p, P.pos); if (!g.calm && !g.maze) { GD.best = Math.min(GD.best, d); const away = d - (GD.last ?? d); GD.last = d; GD.gone = away > .3 ? (GD.gone || 0) + .25 : away < -.3 ? 0 : GD.gone; if (d > 16 && d > GD.best + 14 && GD.gone > 1.2 && now > GD.warn) { GD.warn = now + 14; GD.best = d; toast(`Wrong way. ${GD.t.n} is ${sideOf(GD.t.p)}.`, 3.5); sound('tick'); wayE.classList.add('hey'); setTimeout(() => wayE.classList.remove('hey'), 2500); } }
      // near it, half a minute gone, and nothing has happened: show how
      if (d < (g.k === 'lamp' ? 8 : 15) && g.k && !g.calm) { if ((GD.near += .25) > 30) { GD.near = 0; toast('Need a hand? Here is how.', 3); showCard(g.k, g.need, 30); } } }
    else if (g && g.need && ![...wants(g.need)].some(([i, n]) => left1(i, n))) { if ((GD.near += .25) > 45) { GD.near = 0; showCard(g.k, g.need, 24); } } else if (g) { if ((GD.near += .25) > 75) { GD.near = 0; showCard(g.k, g.need, 24); } }
    // what the thing in front of you does
    let a = ''; if (DEL.on && inDelve(P.pos)) { const l = DEL.lamps.find(c => block(...c) === 19 && aimed([c[0] + .5, 32.5, c[2] + .5])); if (l) { a = 'Light the lamp'; if (mining > 0 && now > (GD.bad || 0)) { GD.bad = now + 5; toast(`Do not dig it. ${USE} the lamp to light it.`, 3); } } } if (!a && doorSpots().some(d => aimed([d[0], d[1] + 1.3, d[2]], 1.3))) a = DEL.on && inDelve(P.pos) ? 'Go home' : 'Go down'; if (!a && folkAim()) a = 'Talk'; actE.hidden = !a; const s = `${USE}: ${a}`; if (a && actE.textContent !== s) actE.textContent = s;
    if (GD.card && (GD.cardT -= .25) <= 0) showCard(''); }
  placeWay();
}

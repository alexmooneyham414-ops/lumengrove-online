// The people of Lumengrove: who lives where, what they do all day, what they say and what they trade.
const FOLKS = ['wick', 'dune', 'rimek'], TOWN_N = [['Wickstead', 'Dune yard', 'Frost hall'], ['Packrattle camp'], ['Snuffed tower']];
const FNAMES = ['Tallow', 'Emberlyn', 'Moth', 'Pim', 'Sconce', 'Bristle', 'Oriel', 'Fennick', 'Dab', 'Wisp', 'Marrowby', 'Tansy', 'Cinnabel', 'Osk', 'Lull', 'Hobnail'];
const JOBS = {      // [what they do, [give, how many, get, how many]...]
  wick: [['Grower', [23, 3, 62, 1], [32, 4, 170, 2], [45, 3, 40, 1], [40, 4, 177, 1]], ['Smith', [55, 6, 56, 2], [48, 10, 56, 7], [56, 6, 26, 2], [40, 14, 57, 2]], ['Lampwright', [7, 4, 27, 6], [5, 8, 13, 8], [15, 4, 14, 4], [40, 6, 29, 4]], ['Storykeeper', [16, 3, 174, 1], [22, 10, 40, 1], [40, 8, 178, 1], [51, 1, 58, 2]]],
  dune: [['Glassblower', [5, 8, 13, 10], [6, 24, 40, 1], [40, 6, 29, 4]], ['Star digger', [47, 8, 56, 3], [40, 14, 57, 2], [26, 8, 51, 1]]], rimek: [['Ice carver', [17, 16, 40, 1], [15, 6, 57, 1], [40, 8, 176, 1]], ['Lake watcher', [31, 6, 62, 2], [57, 5, 58, 1], [40, 8, 175, 1]]],
  tinker: [['Travelling trader', [26, 7, 51, 1], [57, 4, 58, 1], [40, 30, 138, 1], [40, 30, 139, 1], [40, 30, 140, 1]]] };
const SAY = { wick: ['Mind the flame. It is my good hair.', 'Every house here leans. We agreed on it.', 'We leave one lamp lit in the middle, so nobody has to walk home in the dark.', 'Snuffers came once. We were very bright at them, and they left.', 'A Glimmer drank my reading lamp. I let it.', 'If the Dusk King takes the light, stand by a torch. Any torch.'],
  dune: ['Clay remembers the hand. Sand forgets everything.', 'We stack our rooms, because the dunes keep moving in downstairs.', 'Dig under the striped rock. The good things are deep.', 'My hat is a plate. After supper it is a hat again.'], rimek: ['Walk softly. The lake is asleep.', 'My beard is older than your house.', 'If Rimehorn freezes the ground, start turning before you need to.', 'Cold is only warmth being shy.'],
  tinker: ['Careful behind me. The kettle bites.', 'I sell bells, seeds, horns and eggs. I do not say what comes when you use them.', 'I have been everywhere twice. The second time was for the hat I forgot.', 'Those broken towers? Good loot. Terrible hosts.'] };
const jobOf = m => { const J = JOBS[m.k]; return J[(m.id | 0) % J.length]; }, nameOf = m => FNAMES[(m.id | 0) * 7 % FNAMES.length];
let folkT = 1, townIn = '', folkOn = null, folkHi = false, duckT = 0; const menAt = new Map();
// what the people in a town want: home to bed at night, and a walk between the houses by day
function folkStep(m, d, dx, dz, night) {
  if (d < 3.4) { m.yaw = Math.atan2(dx, dz); return [0, 0]; } if (!m.home) return null; const T = m.home, n = T.plots.length, spot = i => { const p = T.plots[i]; return [[p.x + .5, p.z + .5], [p.x + p.d[0] * 5 + .5, p.z + p.d[1] * 5 + .5]]; }, ring = i => { const [, o] = spot(i), a = Math.atan2(o[1] - T.z, o[0] - T.x), r = T.t ? 2.6 : 5.5; return [T.x + .5 + Math.cos(a) * r, T.z + .5 + Math.sin(a) * r]; };
  if (T.t === 0) { const late = night > .55 || WXS.k === 'storm'; if (late !== !!m.late) { m.late = late; m.way = late ? [ring(m.at ?? m.bed), ring(m.bed), spot(m.bed)[1], spot(m.bed)[0]] : [spot(m.bed)[1], ring(m.bed)]; if (late && m.inn) m.way = []; m.inn = late; m.rest = Math.random() * 3; } }
  m.way ||= []; if (!m.way.length) { if (m.inn) return [0, 0]; m.rest = (m.rest ?? 2) - dt; if (m.rest > 0) return [0, 0]; m.rest = 2 + Math.random() * 7; const j = Math.random() * n | 0; m.way = [ring(m.at ?? j), ring(j)]; if (Math.random() < .6 && !T.t) m.way.push(spot(j)[1], ring(j)); m.at = j; }
  const [x, z] = m.way[0], ex = x - m.p[0], ez = z - m.p[2], l = Math.hypot(ex, ez); m.long = (m.long || 0) + dt; if (l < .7 || m.long > 14) { m.way.shift(); m.long = 0; return [0, 0]; } const s = MOBS[m.k].sp; let vx = ex / l * s, vz = ez / l * s; if (m.dodge > 0) { m.dodge -= dt; [vx, vz] = m.id % 2 ? [vz, -vx] : [-vz, vx]; } return [vx, vz];
}
function stepFolk() {      // the host's game fills a town when someone comes near
  if (guest() || TUT || (folkT -= dt) > 0) return; folkT = 1; const C = NET ? NET.someone() : P;
  for (const T of towns) {
    const d = Math.hypot(T.x - C.pos[0], T.z - C.pos[2]); if (d > 52) continue; const G = i => { const p = T.plots[i], y = chunkAt(p.x, p.z) ? groundY(p.x + .5, p.y + 1, p.z + .5) : null; return y === null || Math.abs(y - p.y - 1) > 1 ? null : [p.x + .5, y, p.z + .5]; }, live = mobs.filter(m => m.town === T.id && !m.dead);
    if (T.t === 2) {
      if ((S.clear ||= {})[T.id] || S.mode !== 'wander' || !opt.foes) continue; let men = menAt.get(T.id); if (men && men.every(m => m.dead)) { if (men.every(m => m.hp <= 0)) { S.clear[T.id] = 1; dirtySave = true; menAt.delete(T.id); if (d < 40 && C === P) { gain(40, 8); toast('The tower is quiet. Whatever they left is yours. +8 glimmer', 5); sound('make'); } continue; } men = null; }
      if (!men && d < 42) { const o = []; for (let i = 0; i < 3; i++) { const a = i * 2.1 + 1, y = chunkAt(T.x, T.z) && groundY(T.x + Math.cos(a) * 2, T.y + 2, T.z + Math.sin(a) * 2); if (y !== null && y !== false) o.push(summon('snuff', T.x + .5 + Math.cos(a) * 2, y, T.z + .5 + Math.sin(a) * 2, { town: T.id })); } if (o.length) menAt.set(T.id, o); } continue; }
    const want = T.t ? 1 : Math.min(T.plots.length, NET ? 4 : 6); for (let i = 0; i < want; i++) if (!live.some(m => m.bed === i)) { const p = G(i); if (p) summon(T.t ? 'tinker' : FOLKS[T.f], ...p, { town: T.id, home: T, bed: i, inn: false, late: false, hp: 20 }); }
  }
}
function nearFolk() {      // which town you are in, and a hint the first time you meet someone
  if (!S || !spawn || TUT) return; const k = (P.pos[0] / 100 | 0) + ',' + (P.pos[2] / 100 | 0) + ',' + S.seed; if (k !== townKey) { townKey = k; worker.postMessage({ t: 'towns', x: P.pos[0], z: P.pos[2] }); }
  duckT -= dt; const T = towns.find(t => Math.hypot(t.x - P.pos[0], t.z - P.pos[2]) < t.R + 3); if (T && townIn !== T.id && playing) { townIn = T.id; toast(TOWN_N[T.t][T.t ? 0 : T.f] + (T.t === 2 ? S.clear && S.clear[T.id] ? '. It is empty now.' : '. Something in here hates the light.' : '. Right click someone to talk and trade.'), 5); (S.met ||= {})[T.id] = 1; dirtySave = true; } if (!T) townIn = '';
  if (!folkHi && playing && folkAim()) { folkHi = true; toast('Right click to talk', 2.5); }
}
function folkAim() { const f = forward(); let b = null, bd = 4.2; for (const m of mobs) { if (!MOBS[m.k].folk || m.dead) continue; const v = sub(mid(m), eyeP), t = dot(v, f); if (t > 0 && t < bd && len(v.map((q, i) => q - f[i] * t)) < .95) { b = m; bd = t; } } return b; }
function folkUse() { const m = playing && !TUT && folkAim(); if (!m) return false; folkTalk(m); return true; }
function folkDuck(m, by) { if (duckT > 0) return; duckT = 1.2; m.v = [0, 0, 0]; puff(mid(m), MOBS[m.k].lc, .8, 6); sound('chirp'); if (!by) toast(`${nameOf(m)} ducks. "Hey! Trade, not trouble."`, 2.5); }
function folkTalk(m) {
  if (m) { folkOn = m; mouse = [0, 0]; for (const k in keys) keys[k] = false; bagOpen = true; playing = false; $('bag').hidden = true; if (document.pointerLockElement) document.exitPointerLock(); $('folk').hidden = false; $('folkN').textContent = `${nameOf(m)}, ${jobOf(m)[0]}`; $('folkSay').textContent = '“' + SAY[m.k][Math.random() * SAY[m.k].length | 0] + '”'; sound('chirp'); drawFolk(); $('folkX').focus({ preventScroll: true }); sagaFolk(); }
  else { $('folk').hidden = true; folkOn = null; if (bagOpen) bag(false); }
}
function drawFolk() {
  const m = folkOn, w = S.mode === 'wander'; if (!m) return; $('folkBody').replaceChildren(...jobOf(m).slice(1).map(([a, n, b, k]) => { const have = S.inv[a] || 0, e = el('button', 'deal', null, pic(a), el('span', '', `${n} ${BLOCKS[a].n}`), el('b', '', '→'), pic(b), el('span', '', `${k} ${BLOCKS[b].n}`)); e.disabled = w && have < n; e.title = w ? `You have ${have}` : '';
    e.onclick = () => { if (w) { if ((S.inv[a] || 0) < n) return; spend(a, n); } gain(b, k); S.deals = (S.deals || 0) + 1; dirtySave = true; sound('make'); $('folkSay').textContent = `“Fair trade.” You got ${k} ${BLOCKS[b].n}.`; drawFolk(); }; return e; }), ...(typeof trader !== 'undefined' && w && jr() ? [el('h3', '', 'For marks'), el('p', 'fine', markSay()), el('div', 'marks', null, ...trader(t => { $('folkSay').textContent = `“Use it well.” ${t}`; }, drawFolk))] : []));
}
function folkWay() {      // point at the closest places, from where you are looking
  const f = forward(), L = [...odds.map(o => [ODD[o.k].n, o.x, o.z]), ...towns.filter(t => t.id !== townIn).map(t => [TOWN_N[t.t][t.t ? 0 : t.f], t.x, t.z])].map(([n, x, z]) => [n, x - P.pos[0], z - P.pos[2]]).sort((a, b) => Math.hypot(a[1], a[2]) - Math.hypot(b[1], b[2])).slice(0, 2);
  $('folkSay').textContent = L.length ? '“' + L.map(([n, x, z]) => { const a = Math.atan2(f[0] * z - f[2] * x, f[0] * x + f[2] * z) * 57.3; return `${n} is about ${Math.round(Math.hypot(x, z) / 10) * 10} blocks ${Math.abs(a) < 40 ? 'straight ahead of you' : Math.abs(a) > 140 ? 'behind you' : a > 0 ? 'to your right' : 'to your left'}.`; }).join(' ') + '”' : '“Nothing near here but us.”';
}
function townMap(g) { let far = false; for (const t of [...towns].map(t => [t, t.x - P.pos[0], t.z - P.pos[2]]).sort((a, b) => Math.hypot(a[1], a[2]) - Math.hypot(b[1], b[2]))) { let [T, x, z] = t; const d = Math.hypot(x, z); if (d > 38) { if (far) continue; far = true; x *= 38 / d; z *= 38 / d; } g.fillStyle = ['#ffd27a', '#9dff9a', '#b58cff'][T.t]; g.strokeStyle = '#1d1030'; g.lineWidth = .8; g.beginPath(); g.moveTo(x - 3, z); g.lineTo(x, z - 3.4); g.lineTo(x + 3, z); g.lineTo(x + 2.2, z + 2.8); g.lineTo(x - 2.2, z + 2.8); g.closePath(); g.fill(); g.stroke(); } }
addEventListener('keydown', e => { if ($('folk').hidden) return; e.stopImmediatePropagation(); if (e.code === 'Escape' || e.code === 'KeyE') { e.preventDefault(); folkTalk(null); } }, true);
$('folkX').onclick = () => folkTalk(null); $('folkWay').onclick = folkWay; $('folk').onclick = e => { if (e.target === $('folk')) folkTalk(null); };
ACH.push(['town', 'Hello, neighbour', 'Find a place where people live', 10, () => Object.keys(S.met || {}).length, 1], ['deals', 'Fair trade', 'Make 10 trades', 15, () => S.deals || 0, 10], ['tower', 'Lights back on', 'Clear a Snuffed tower', 25, () => Object.keys(S.clear || {}).length, 1]);

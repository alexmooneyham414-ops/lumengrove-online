// What happens when your light goes out, where you wake up, and putting things in the slot you want by dragging them.
const DEAD = { on: false }, lit = b => BLOCKS[b] && BLOCKS[b].e > 0, site = () => { const a = [...document.querySelectorAll('a')].find(a => /website\/?$|ReWpNPS6bdE34FKQJcPGhY/.test(a.href)); return a ? a.href : 'https://alexmooneyham414-ops.github.io/lumengrove-online/website/'; };
// the fight waits for you: whatever you were up against keeps its place and its wounds
function downed() {
  const quick = TUT || typeof inParty === 'function' && inParty(P.pos); if (quick) { S.glow = 100; P.pos = [...spawn]; P.vel = [0, 0, 0]; return toast('Your light went out. Up you get!', 3); }
  if (DEAD.on) return; DEAD.on = true; DEAD.p = [...P.pos]; S.glow = 100; P.vel = [0, 0, 0]; P.inv = 1e4; P.hook = null; if (P.ride) mount(0); if (P.morph && typeof MORPH !== 'undefined' && MORPH.set) try { MORPH.set(''); } catch {} sound('boom'); dirtySave = true;
  const B = mobs.find(m => !m.dead && MOBS[m.k].boss), far = p => Math.round(Math.hypot(p[0] - DEAD.p[0], p[2] - DEAD.p[2])), add = (t, s, f, c = '') => { const b = el('button', 'power ' + c, null, el('strong', '', t), el('span', '', s)); b.onclick = f; return b; };
  $('deadS').textContent = B ? `${MOBS[B.k].n} is still there, just as hurt as you left it. Your bag is safe.` : 'Everything in your bag is safe. Where do you want to wake up?';
  $('deadB').replaceChildren(add('Right here', B ? 'Straight back into the fight.' : 'Where your light went out.', () => rise(DEAD.p), 'many'), ...(S.home ? [add('My waking light', `${far(S.home)} blocks away.`, () => rise(S.home), 'one')] : []), add('The start', `Where this world began, ${far(spawn)} blocks away.`, () => rise(spawn), 'one'));
  openOver('dead'); setTimeout(() => { if (DEAD.on) $('deadB').firstChild.focus(); }, 500);
}
function rise(p, quiet) {
  if (!DEAD.on) return; DEAD.on = false; const y = chunkAt(Math.floor(p[0]), Math.floor(p[2])) ? groundY(p[0], p[1] + .5, p[2]) : null; P.pos = [p[0], y !== null && y > p[1] && y - p[1] < 3 ? y + .05 : p[1] + .05, p[2]]; P.vel = [0, 0, 0]; P.inv = 4; P.hurt = 0; S.glow = 100; for (const m of mobs) if (!MOBS[m.k].folk && Math.hypot(m.p[0] - p[0], m.p[2] - p[2]) < 9) m.stun = Math.max(m.stun || 0, 1.6); shutOver('dead'); if (!quiet) toast('Your light is back. Nothing can hurt you for a moment.', 3); dirtySave = true;
}
$('deadMenu').onclick = () => { rise(DEAD.p, true); pause(); }; $('deadWeb').onclick = () => { const u = site(); rise(DEAD.p, true); pause(); save(); const w = window.open(u, window.claude ? '_blank' : '_self'); if (!w && !window.claude) location.href = u; };
addEventListener('keydown', e => { if (!DEAD.on) return; if (!['Tab', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); } e.stopImmediatePropagation(); }, true);
{ const was = window.appBack; window.appBack = () => { if (DEAD.on) { $('deadMenu').click(); return true; } return was(); }; }
// any lamp or torch can be the light you wake up beside
function setHome(p) { if (typeof inParty === 'function' && inParty(p) || typeof inDelve === 'function' && inDelve(p) || inHollow(p) || inGarden(p) || TUT) return toast('You cannot wake up in a place like this', 2.5); S.home = [...p]; dirtySave = true; sound('make'); puff([p[0], p[1] + .4, p[2]], [1, .85, .45], 2, 24); toast('If your light goes out, you can wake up here now', 3); }
const homeUse = () => { if (!(keys.ShiftLeft || keys.ShiftRight) || !target || !lit(target.b)) return false; setHome(P.pos); return true; };
function drawHome(A) { const h = S.home; if (!h || Math.hypot(h[0] - cam[0], h[2] - cam[2]) > 50) return; for (let i = 0; i < 6; i++) { const a = i * 1.047 + now * .5; boxB([h[0] + Math.sin(a) * .7, h[1] + .12 + Math.sin(now * 2 + i) * .05, h[2] + Math.cos(a) * .7], A.B0(a), [0, 0, 0], [.16, .06, .16], [1, .82, .4], 1.3, [1, .5, .3, .2]); } }
$('bagHome').onclick = () => setHome(P.pos);

// ---------- the bag: drag a thing onto the slot you want ----------
const HAND = { id: 0, drag: null };
function putAt(id, i) { if (!id || i < 0 || i > 8) return; const o = S.bar.indexOf(id); if (o >= 0) S.bar[o] = S.bar[i]; else if (S.bar[i]) (S.away ||= {})[S.bar[i]] = 1; S.bar[i] = id; if (S.away) delete S.away[id]; sel = i; HAND.id = 0; sound('place'); dirtySave = true; drawBar(); drawBag(); }
// a plain press fills an empty slot. With no slot free, the next slot you press is the one it goes in
function chosen(id) { const o = S.bar.indexOf(id), e = S.bar.findIndex(b => !b); if (o >= 0) { sel = o; HAND.id = id; } else if (e >= 0) { S.bar[e] = id; if (S.away) delete S.away[id]; sel = e; HAND.id = id; dirtySave = true; } else HAND.id = id; drawBar(); drawBag(); }
function drawHand() {
  $('bagBar').replaceChildren(...S.bar.map((id, i) => { const b = slot(id, i === sel, () => { if (HAND.id && HAND.id !== S.bar[i]) return putAt(HAND.id, i); sel = i; HAND.id = S.bar[i] || 0; drawBar(); drawBag(); }, i + 1); b.dataset.i = i; if (id) hold(b, id, true); return b; }));
  if (typeof SENSE.draw === 'function') SENSE.draw(); if (tab !== 'make' && tab !== 'wear') $('bagTip').textContent = HAND.id && S.bar.indexOf(HAND.id) < 0 ? `Now press the slot for ${BLOCKS[HAND.id].n}, or drag it there.` : 'Drag a thing onto the slot you want. To take it out, drag it off the bar or right click it.';
}
function hold(b, id, bar) {
  b.addEventListener('pointerdown', e => { if (e.button) return; const d = { id, bar, x: e.clientX, y: e.clientY, g: null, b, p: e.pointerId }; HAND.drag = d; });
  b.draggable = false; b.addEventListener('dragstart', e => e.preventDefault());
}
const slotAt = e => { const t = document.elementFromPoint(e.clientX, e.clientY), b = t && t.closest('#bagBar .slot, #bar .slot'); return !b ? -1 : [...b.parentNode.children].indexOf(b); };
addEventListener('pointermove', e => { const d = HAND.drag; if (!d || e.pointerId !== d.p) return; if (!d.g) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) return; d.g = pic(d.id); d.g.id = 'ghost'; document.body.append(d.g); d.b.classList.add('held'); } d.g.style.transform = `translate(${e.clientX - 28}px,${e.clientY - 28}px)`; const i = slotAt(e); [...$('bagBar').children].forEach((s, j) => s.classList.toggle('drop', i === j)); });
const letGo = e => { const d = HAND.drag; if (!d || e.pointerId !== d.p) return; HAND.drag = null; if (!d.g) return; d.g.remove(); d.b.classList.remove('held'); const i = e.type === 'pointerup' ? slotAt(e) : -1; [...$('bagBar').children].forEach(s => s.classList.remove('drop')); const eat1 = c => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', eat1, { capture: true, once: true }); setTimeout(() => removeEventListener('click', eat1, true), 60); if (i >= 0) putAt(d.id, i); else if (d.bar && e.type === 'pointerup') SENSE.away(d.id); };
addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo);
addEventListener('keydown', e => { if ($('bag').hidden || !/^Digit[1-9]$/.test(e.code) || !HAND.id || /INPUT|TEXTAREA/.test(e.target.tagName)) return; e.preventDefault(); e.stopImmediatePropagation(); putAt(HAND.id, +e.code[5] - 1); }, true);

// ---------- bosses wait, slow healing, and the owner's trips ----------
const TRIP = { S: null, t: 0, fix: 0, say: '' };
const waits = m => MOBS[m.k].boss && !m.raid && !(typeof inParty === 'function' && inParty(m.p)) && !(typeof inDelve === 'function' && inDelve(m.p));
function stepTrip() {
  if (!S || !spawn) return; if (P.fly && !canFly()) P.fly = false;
  if (playing && S.mode === 'wander' && P.safe > 5 && S.glow < 100) S.glow = Math.min(100, S.glow + dt);   // about a minute and a half from nothing to full
  if (TRIP.fix > 0 && chunkAt(Math.floor(P.pos[0]), Math.floor(P.pos[2]))) { TRIP.fix = 0; const [x, , z] = P.pos.map(Math.floor); let y = Math.floor(P.pos[1]); while (y < CH - 3 && (solid(x, y, z) || solid(x, y + 1, z))) y++; if (y !== Math.floor(P.pos[1])) P.pos[1] = y + .05; }
  if (guest() || TUT) return;
  if (TRIP.S !== S) { TRIP.S = S; for (const w of S.bossW || []) if (MOBS[w.k] && !mobs.some(m => MOBS[m.k].boss)) { const m = summon(w.k, ...w.p, { tough: true, stun: 2, ...(w.c ? { called: w.c } : {}) }); m.hp = Math.min(m.hp, w.hp); } }
  if ((TRIP.t -= dt) < 0) { TRIP.t = 1; const b = mobs.filter(m => !m.dead && waits(m)).slice(0, 3).map(m => ({ k: m.k, p: m.p.map(v => +v.toFixed(1)), hp: Math.round(m.hp), c: m.called || 0 })); if (b.length || (S.bossW || []).length) { S.bossW = b; dirtySave = true; } }
}
function flyBtn() { if (!OWN.is || TUT) return; if (P.ride) return toast('Get out first', 1.5); OWN.fly = !OWN.fly; P.fly = OWN.fly; toast(OWN.fly ? 'Flying. Press F to stop.' : 'Walking', 1.6); $('flyB').setAttribute('aria-pressed', OWN.fly); $('flyB').textContent = OWN.fly ? 'Stop flying' : 'Fly'; }
$('flyB').onclick = () => { flyBtn(); if (!$('owner').hidden) drawOwner(); };
function goTo(p, name) { if (P.ride) mount(0); P.hook = null; P.vel = [0, 0, 0]; P.pos = [...p]; P.inv = 3; TRIP.fix = 1; sound('zap'); dirtySave = true; ownerPanel(false); toast(`You are at ${name.replace(/^(A|The) /, s => s.toLowerCase())}`, 2.5); }
function found(m) { if (!TRIP.say) return; const n = TRIP.say; TRIP.say = ''; if (!m.p) return ownSay(`Nothing like that near here in this world.`); const w = tripWho(); if (w) { for (const r of w) NET.send(r.dev, m.p); return ownSay(`${TRIP.who === 'all' ? 'Everyone is' : w[0].name + ' is'} at ${n.replace(/^(A|The) /, s => s.toLowerCase())} now.`); } goTo(m.p, n); }
// who the next trip is for: nobody chosen means the owner
const tripWho = () => { if (!TRIP.who || !NET) return null; const l = [...NET.players.values()].filter(r => r.live && r.dev && (TRIP.who === 'all' || r.dev === TRIP.who)); return l.length ? l : null; };
REALM.trip = (box, btn1) => {
  const all1 = NET ? [...NET.players.values()].filter(r => r.live && r.dev) : [], who1 = tripWho(), move = (p, n) => { if (!who1) return goTo(p, n); for (const r of who1) NET.send(r.dev, p); ownSay(`${TRIP.who === 'all' ? 'Everyone is' : who1[0].name + ' is'} at ${n} now.`); };
  const ask = (n, o) => btn1(n, () => { TRIP.say = n; ownSay(`Looking for ${n.replace(/^(A|The) /, s => s.toLowerCase())}...`); worker.postMessage({ t: 'find', x: P.pos[0], z: P.pos[2], ...o }); }), row = a => el('div', 'row', null, ...a), W = [el('h3', '', 'Lands'), row(BIOMES.map((n, i) => ask(n, { b: i })))];
  W.push(el('h3', '', 'Places'), row([...(who1 ? [btn1('Me', () => move(P.pos, 'your side'))] : []), btn1('The start', () => move(spawn, 'the start')), ...(S.home ? [btn1('My waking light', () => move(S.home, 'your waking light'))] : []), ...(who1 ? [] : [btn1(inHollow(P.pos) ? 'Home from the Hollow' : 'The Hollow', () => { ownerPanel(false); useKey(); })]),
    ...(typeof towns !== 'undefined' ? [ask('A town', { w: 0 }), ask('A camp', { w: 1 }), ask('A tower', { w: 2 })] : []), ...(typeof odds !== 'undefined' ? odds.filter((o, i) => odds.findIndex(q => q.k === o.k) === i).map(o => btn1(ODD[o.k].n, () => { TRIP.say = ODD[o.k].n; worker.postMessage({ t: 'find', at: [o.x, o.z] }); })) : [])]));
  const b = mobs.find(m => !m.dead && MOBS[m.k].boss), pals = NET ? [...NET.players.values()].filter(r => r.live && r.pos) : []; if (b || pals.length) W.push(el('h3', '', 'Who'), row([...(b ? [btn1(MOBS[b.k].n, () => move([b.p[0] + 6, b.p[1] + 1, b.p[2]], MOBS[b.k].n))] : []), ...pals.map(r => btn1(r.name || 'Friend', () => move(r.pos, r.name || 'your friend')))]));
  if (all1.length) W.unshift(el('h3', '', 'Who goes'), row([btn1('Me', () => { TRIP.who = null; drawOwner(); }, !who1), ...all1.map(r => btn1(r.name, () => { TRIP.who = r.dev; drawOwner(); }, TRIP.who === r.dev)), ...(all1.length > 1 ? [btn1('Everyone', () => { TRIP.who = 'all'; drawOwner(); }, TRIP.who === 'all')] : [])]));
  box.replaceChildren(el('div', 'ownW', null, ...W));
};

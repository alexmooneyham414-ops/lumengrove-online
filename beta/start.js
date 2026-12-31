// Starting a game: choose a mode, then alone or with friends. Journey also asks what you want to play. Pick several and
// they follow each other. A game that is only paused goes straight on.
const ACTS = [['quest', 'Quests', 'Follow the road, learn powers and raise a pet.'], ['raid', 'Guard a town', 'Keep the lamp lit through five waves, then chase them off.'], ['delve', 'Delve', 'A new maze every time, with a boss at the end.'], ['race', 'Racing', 'Real driving through the canyon, against the clock.'], ['rush', 'Boss rush', 'Eight bosses, one after the other.'], ['lamp', 'Capture the lamp', 'Steal their lamp. First to three.'], ['storm', 'The stolen lamp', 'Chase a storm on foot, by car and by boat.']];
const SM = { mode: '', multi: false, picks: [] }, hasSaga = !!$('goJourney'), LINE = { q: [], on: '', s: null, wait: 0, t: 0, T: null };
function startPick(mode) {
  if (guest() || TUT) return go1(mode); if (started && (mode === 'journey' ? S.mode === 'wander' : S.mode === mode)) return go1(mode); if (NET) return go1(mode);
  if (mode === 'journey' && !opt.quests) mode = 'wander'; SM.mode = mode; SM.multi = false; SM.step = 1; stepWas = 0; const old = store.get('lumengrove.picks'); SM.picks = Array.isArray(old) ? old.filter(k => ACTS.some(a => a[0] === k)) : []; if (!SM.picks.length) SM.picks = ['quest']; panel('start', true); drawStart();
}
function go1(mode) { if (hasSaga && !guest()) S.saga = mode !== 'build' && opt.quests && !TUT ? 1 : 0; play(mode === 'build' ? 'build' : 'wander'); }
const saga1 = () => { if (hasSaga) S.saga = SM.mode !== 'build' && opt.quests ? 1 : 0; }, big = (cls, t, d, f) => { const b = el('button', 'power ' + cls, null, el('strong', '', t), el('span', '', d)); b.onclick = f; return b; };
const lineUp = () => { LINE.q = SM.mode === 'journey' ? SM.picks.filter(k => k !== 'quest') : []; LINE.on = ''; LINE.s = S; LINE.wait = 2; };
let stepWas = 0; function drawStart() { drawStep(); if (SM.step !== stepWas) { if (stepWas) softly($('startBody'), 8); stepWas = SM.step; } }
function drawStep() {
  const J = SM.mode === 'journey', B = $('startBody'), name = { journey: 'Journey', wander: 'Journey', build: 'Build' }[SM.mode]; $('startN').textContent = name; $('startSay').textContent = ''; $('startBack').hidden = SM.step === 1; B.className = SM.step === 1 ? 'two' : J && SM.step === 2 ? 'six' : 'two';
  if (SM.step === 1) { const next = m => () => { SM.multi = m; SM.step = J ? 2 : 3; if (!J && !m) { panel('start', false); return go1(SM.mode); } drawStart(); }; return B.replaceChildren(big('one', 'Single player', 'Just you, in your own world.', next(false)), big('many', 'Multiplayer', 'Play with friends in one world.', next(true))); }
  if (SM.step === 2) {
    $('startSay').textContent = 'Pick one or more. They start in the order you pick them.';
    const line = SM.picks.filter(k => k !== 'quest'); return B.replaceChildren(...ACTS.map(([k, n, d]) => { const on = SM.picks.includes(k), i = line.indexOf(k), b = big('', n, d, () => { SM.picks = on ? SM.picks.filter(q => q !== k) : [...SM.picks, k]; store.set('lumengrove.picks', SM.picks); drawStart(); [...$('startBody').children][ACTS.findIndex(a => a[0] === k)].focus(); }); b.setAttribute('aria-pressed', on); if (typeof TALES !== 'undefined') b.append(el('em', '', chOf(k))); if (i >= 0 && line.length > 1) b.append(el('i', 'nth', String(i + 1))); return b; }),
      (() => { const b = el('button', 'save goOn', SM.multi ? 'Next' : 'Play'); b.disabled = !SM.picks.length; b.onclick = () => { if (SM.multi) { SM.step = 3; return drawStart(); } panel('start', false); saga1(); lineUp(); go1('journey'); }; return b; })()); }
  const host = fight => async () => { panel('start', false); saga1(); lineUp(); $('openFriends').click(); await hostAs(SM.mode === 'build' || fight ? 'build' : 'wander', fight); if (!NET) LINE.q = []; };
  B.replaceChildren(big('many', 'Host a game', 'You get a code. Send it to your friends.', host(false)), big('one', 'Join a friend', 'Type the code they sent you.', () => { panel('start', false); $('openFriends').click(); $('code').focus(); }), ...(J ? [] : [big('foe', 'Host a fight', 'Every weapon, friends against friends. First to 10 knockouts.', host(true))]));
}
$('startX').onclick = () => panel('start', false); $('startBack').onclick = () => { SM.step = SM.step === 3 && SM.mode === 'journey' ? 2 : 1; drawStart(); }; $('start').onclick = e => { if (e.target === $('start')) panel('start', false); };
addEventListener('keydown', e => { if ($('start').hidden) return; e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); panel('start', false); } }, true);
$('goWander').onclick = () => startPick('wander'); $('goBuild').onclick = () => startPick('build'); if (hasSaga) $('goJourney').onclick = () => startPick('journey');
{ const was = window.appBack; window.appBack = () => { if (!$('start').hidden) { panel('start', false); return true; } return was(); }; }

// ---------- one activity after another ----------
if (hasSaga) {
  const name = k => (ACTS.find(a => a[0] === k) || [])[1], busy = k => k === 'raid' ? RAID.on : k === 'delve' ? DEL.on : k === 'race' ? EMB.on : k === 'storm' ? SQ.on || EMB.on : PAR.on;
  // the way to a town: go there first, wait for the ground to arrive, then take everybody along
  const toTown = dt1 => {
    LINE.t += dt1; if (LINE.t > 25) { LINE.T = null; STO.run = null; LINE.on = ''; LINE.wait = 1; toast('No town could be found, so that one is skipped', 3); return; }
    if (!LINE.T) { const d = t => Math.hypot(t.x - P.pos[0], t.z - P.pos[2]); LINE.T = LINE.way === 'storm' && SQ.home(towns) || towns.filter(t => t.t === 0).sort((a, b) => d(a) - d(b))[0]; if (!LINE.T) { const i = LINE.look++; worker.postMessage({ t: 'towns', x: P.pos[0] + (i % 3 - 1) * 700, z: P.pos[2] + ((i / 3 | 0) % 3 - 1) * 700 }); return; } if (P.ride) mount(0); P.onPet = false; LINE.far = d(LINE.T) > 45; }
    const T = LINE.T, near = [[0, 0], [16, 0], [-16, 0], [0, 16], [0, -16]].every(([a, b]) => chunkAt(T.x + a, T.z + b)); if (LINE.far) { P.vel = [0, 0, 0]; P.inv = 2; P.pos = [T.x + 3.5, T.y + 9, T.z + 3.5]; } if (!near || !idle) return;
    if (LINE.far) { P.pos = [T.x + 3.5, (groundY(T.x + 3.5, T.y + 3, T.z + 3.5) ?? T.y + 1) + .1, T.z + 3.5]; if (NET) NET.order(['here', ...P.pos.map(v => v.toFixed(1))]); } LINE.T = null; LINE.on = LINE.way; if (LINE.way === 'storm') SQ.start(T, STO.run ? STO.run.c : 0); else startRaid(T);
  };
  setInterval(() => {
    if (NET && !$('friends').hidden) { const n = LINE.s === S && LINE.q.length && !guest(); const t = n ? 'Start ' + name(LINE.q[0]) : 'Play'; if ($('netPlay').textContent !== t) $('netPlay').textContent = t; }
    if (LINE.s !== S) { if (typeof STO !== 'undefined') STO.run = null; LINE.q = []; LINE.on = ''; return; } if (!playing || guest() || TUT || !jr()) return;
    watchCh(); if (LINE.on === 'way') return toTown(.25); if (LINE.on === 'tale') return;
    if (LINE.on) { if (busy(LINE.on)) return; const k = LINE.on, later = () => { LINE.on = ''; LINE.wait = 2; if (LINE.q.length) toast(`Next: ${name(LINE.q[0])}`, 4); }; if ((LINE.calm = (LINE.calm || 0) + .25) < 3) return; LINE.calm = 0; LINE.on = 'tale'; return closeCh(k, () => openCh(k, () => launch(k), later), () => openCh(k, () => launch(k), later), later); }
    if (!LINE.q.length && idle) return roadCh();
    if (EMB.on || !LINE.q.length || RAID.on || SQ.on || DEL.on || PAR.on || !idle) return; if ((LINE.wait -= .25) > 0) return; const k = LINE.q.shift(); LINE.on = 'tale'; openCh(k, () => launch(k), () => { LINE.on = ''; LINE.wait = 1; });
  }, 250);
  const launch = k => { LINE.on = k; LINE.calm = 0;
    if (k === 'storm' && STO.run && [1, 2].includes(STO.run.c % 4)) return EMB.chase(); if (k === 'raid' || k === 'storm') { LINE.way = k; LINE.on = 'way'; LINE.t = 0; LINE.look = 0; LINE.T = null; toast(k === 'storm' ? 'Going to the town with the storm above it...' : 'Finding a town that needs you...', 5); } else if (k === 'delve') goDelve(1); else startParty(k);
  };
  LINE.play = k => { if (guest()) return toast('Only the host can start a story. Ask them!', 2.5); if (RAID.on || SQ.on || DEL.on || PAR.on) return toast('Finish what you are doing first', 2.5); LINE.s = S; LINE.on = ''; LINE.q = [k]; LINE.wait = 0; };
}

// The racing is its own game inside the game. Nothing of it loads until you open it. The Journey's race is this one too,
// and friends who are in your world come along by themselves.
const EMB = { on: false }; { const ALL = ['ember', 'moss', 'skim', 'dusk', 'wisp', 'crag', 'salt', 'reed', 'barrel', 'tide', 'heron', 'fox', 'moth', 'hearth', 'dune', 'comet', 'glass', 'otter', 'eel', 'swan', 'gull', 'ray', 'pike'];
  // changes the saved garage, also while it is open
  EMB.save = f => { const live = typeof RACE !== 'undefined' && RACE.D, D = live || Object.assign({ car: 'ember', own: { ember: 1 }, up: {}, bits: 0 }, store.get('lumengrove.race') || {}); f(D); store.set('lumengrove.race', D); if (live) RACE.redraw(); return D; };
  EMB.parts = n => EMB.save(D => { D.bits = clamp((D.bits | 0) + n, 0, 99999); }).bits; EMB.cars = () => EMB.save(D => { for (const k of ALL) D.own[k] = 1; }); EMB.max = () => EMB.save(D => { for (const k of ALL) D.up[k] = { engine: 5, tyres: 5, springs: 5, brakes: 5, frame: 5, gears: 5, drift: 5, steer: 5, wing: 5, lamp: 5 }; });
  let ready = null; const stamp = (document.currentScript.src.match(/\?.*/) || [''])[0]; const need = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'race/' + f + '.js' + stamp; s.onload = ok; s.onerror = () => no(Error(f)); document.head.append(s); });
  EMB.open = async () => {
    const b = $('openRace'); if (EMB.busy || window.RACING) return window.RACING; EMB.busy = b.disabled = true; $('tRace').textContent = 'Loading...'; let ok = false; if (playing) pause();
    try { await (ready ||= (async () => { const have = { core: typeof RC !== 'undefined', shaders: typeof RS !== 'undefined', scene: typeof RG !== 'undefined', fx: typeof RFX !== 'undefined', sound: typeof RSND !== 'undefined', times: typeof TIMES !== 'undefined' }; for (const f of ['core', 'shaders', 'scene', 'fx', 'sound', 'times', 'friends', 'play']) if (!have[f]) await need(f); })()); await new Promise(r => setTimeout(r, 30)); RACE.open(); ok = true; } catch (e) { ready = null; console.error(e); toast('The racing could not load. Check your connection and try again.', 4); }
    EMB.busy = b.disabled = false; $('tRace').textContent = 'Racing'; return ok; };
  // everybody in your world gets the code by itself
  const invite = async () => { if (!NET || NET.role !== 'host') return; RACE.friends(); if (await RNET.host() && NET) NET.order(['race', RNET.code]); };
  // the same boards from the menu, with the story too. They need the list of places, so that part is fetched first
  $('openTimes').onclick = async () => { const b = $('openTimes'); b.disabled = true; try { for (const [f, on] of [['core', typeof RC !== 'undefined'], ['times', typeof TIMES !== 'undefined']]) if (!on) await need(f); RC.setDay(TIMES.today()); TIMES.V.kind ||= 'story'; openOver('times'); TIMES.draw($('timesB'), Object.keys(RC.MAPS).filter(k => k !== 'today').map(k => [k, RC.MAPS[k].n]), true); $('timesX').focus(); } catch (e) { console.error(e); toast('The boards could not load. Try again.', 3); } b.disabled = false; };
  $('timesX').onclick = () => { shutOver('times'); $('openTimes').focus(); };
  $('openRace').onclick = async () => { if (await EMB.open()) invite(); };
  EMB.join = async code => { if (/^[A-Z0-9]{5}$/.test(code) && !(window.RACING && RNET.on)) { toast('The host is starting a race', 2); if (await EMB.open()) { RACE.friends(); RNET.join(code); } } };
  EMB.saga = async () => {
    const r = STO.run && STO.run.k === 'race' ? STO.run : null, c = r ? r.c : 0, T = r ? raceT(c) : 0; EMB.on = true; if (!await EMB.open()) { EMB.on = false; return; }
    const end = () => { EMB.on = false; go1('journey'); }; if (r) RACE.goal = { t: T, short: `one lap in ${T} seconds`, say: `${taleOf('race', r.again ? 0 : c).n}: one lap in under ${T} seconds. Any car, any upgrades. You can try as often as you like.`, who: 'Marla', skill: c < 1 ? 'learn' : c < 3 ? 'ok' : c < 6 ? 'good' : 'pro', back: 'Back to the journey', won: t => { r.ok = true; }, end }; else { const cl = RACE.close, was = setInterval(() => { if (!window.RACING) { clearInterval(was); end(); } }, 200); }
    invite();
  };
  // chapters two and three of the stolen lamp: catch the Storm Runner before it finishes one lap
  EMB.chase = async () => {
    const r = STO.run, boat = r.c % 4 === 2, more = Math.min(.1, (r.c >> 2) * .02 - .02 * (r.c < 4 ? 0 : 1)); EMB.on = true; if (!await EMB.open()) { EMB.on = false; return; }
    RACE.goal = { chase: 1, map: boat ? 'gorge' : 'coast', head: 105, pace: (boat ? .66 : .68) + more, rain: 3, t: 0, short: 'catch the Storm Runner', say: `The Stolen Lamp: catch the Storm Runner before it finishes one lap. It has a head start. Drive right up behind it. Any ${boat ? 'boat' : 'car'}, any upgrades, and you can try as often as you like.`, who: 'Storm Runner', skill: 'ok', back: 'Back to the journey', won: () => { r.ok = true; }, end: () => { EMB.on = false; go1('journey'); } };
  };
  if (typeof startParty === 'function') { const p0 = startParty; startParty = k => { if (k !== 'race') return p0(k); if (guest()) return toast('Only the host can start a game. Ask them!', 2.5); if (RAID.on || SQ.on || DEL.on && inDelve(P.pos)) return toast('Finish what you are doing first', 2.5); EMB.saga(); }; }
  { const m = /^#race-([a-z0-9]{5})$/i.exec(location.hash); if (m && window.lumenRooms) addEventListener('load', () => EMB.join(m[1].toUpperCase())); } }

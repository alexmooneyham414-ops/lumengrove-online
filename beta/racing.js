// The racing is its own game inside the game. Nothing of it loads until you open it. The Journey's race is this one too,
// and friends who are in your world come along by themselves.
const EMB = { on: false }; { const ALL = ['ember', 'moss', 'skim', 'dusk', 'wisp', 'crag', 'salt', 'reed', 'barrel', 'tide', 'heron'];
  // changes the saved garage, also while it is open
  EMB.save = f => { const live = typeof RACE !== 'undefined' && RACE.D, D = live || Object.assign({ car: 'ember', own: { ember: 1 }, up: {}, bits: 0 }, store.get('lumengrove.race') || {}); f(D); store.set('lumengrove.race', D); if (live) RACE.redraw(); return D; };
  EMB.parts = n => EMB.save(D => { D.bits = clamp((D.bits | 0) + n, 0, 99999); }).bits; EMB.cars = () => EMB.save(D => { for (const k of ALL) D.own[k] = 1; }); EMB.max = () => EMB.save(D => { for (const k of ALL) D.up[k] = { engine: 5, tyres: 5, springs: 5, brakes: 5, frame: 5, gears: 5 }; });
  let ready = null; const stamp = (document.currentScript.src.match(/\?.*/) || [''])[0]; const need = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'race/' + f + '.js' + stamp; s.onload = ok; s.onerror = () => no(Error(f)); document.head.append(s); });
  EMB.open = async () => {
    const b = $('openRace'); if (EMB.busy || window.RACING) return window.RACING; EMB.busy = b.disabled = true; $('tRace').textContent = 'Loading...'; let ok = false; if (playing) pause();
    try { await (ready ||= (async () => { const have = { core: typeof RC !== 'undefined', shaders: typeof RS !== 'undefined', scene: typeof RG !== 'undefined', fx: typeof RFX !== 'undefined', sound: typeof RSND !== 'undefined' }; for (const f of ['core', 'shaders', 'scene', 'fx', 'sound', 'friends', 'play']) if (!have[f]) await need(f); })()); await new Promise(r => setTimeout(r, 30)); RACE.open(); ok = true; } catch (e) { ready = null; console.error(e); toast('The racing could not load. Check your connection and try again.', 4); }
    EMB.busy = b.disabled = false; $('tRace').textContent = 'Racing'; return ok; };
  // everybody in your world gets the code by itself
  const invite = async () => { if (!NET || NET.role !== 'host') return; RACE.friends(); if (await RNET.host() && NET) NET.order(['race', RNET.code]); };
  $('openRace').onclick = async () => { if (await EMB.open()) invite(); };
  EMB.join = async code => { if (/^[A-Z0-9]{5}$/.test(code) && !(window.RACING && RNET.on)) { toast('The host is starting a race', 2); if (await EMB.open()) { RACE.friends(); RNET.join(code); } } };
  EMB.saga = async () => {
    const r = STO.run && STO.run.k === 'race' ? STO.run : null, c = r ? r.c : 0, T = r ? raceT(c) : 0; EMB.on = true; if (!await EMB.open()) { EMB.on = false; return; }
    const end = () => { EMB.on = false; go1('journey'); }; if (r) RACE.goal = { t: T, short: `one lap in ${T} seconds`, say: `${taleOf('race', r.again ? 0 : c).n}: one lap in under ${T} seconds. Any car, any upgrades. You can try as often as you like.`, who: 'Marla', skill: c < 1 ? 'learn' : c < 3 ? 'ok' : c < 6 ? 'good' : 'pro', back: 'Back to the journey', won: t => { r.ok = true; }, end }; else { const cl = RACE.close, was = setInterval(() => { if (!window.RACING) { clearInterval(was); end(); } }, 200); }
    invite();
  };
  if (typeof startParty === 'function') { const p0 = startParty; startParty = k => { if (k !== 'race') return p0(k); if (guest()) return toast('Only the host can start a game. Ask them!', 2.5); if (RAID.on || DEL.on && inDelve(P.pos)) return toast('Finish what you are doing first', 2.5); EMB.saga(); }; }
  { const m = /^#race-([a-z0-9]{5})$/i.exec(location.hash); if (m && window.lumenRooms) addEventListener('load', () => EMB.join(m[1].toUpperCase())); } }

// Racing with friends. Every player drives their own car and tells the others where it is, about fifteen times a second.
// The room's host starts the races and drives the other rivals. Everything that arrives is checked.
const RNET = (() => {
  const N = { on: false, busy: false, role: '', code: '', note: '', who: [], race: 0, n: 0, sig: '' }, MOST = 8, B = v => Math.round(v).toString(36), { cl } = RC, KIND = Object.keys(RC.CARS), PK = Object.keys(RC.PARTS), hex = c => /^[0-9a-f]{6}$/.test(c || '');
  let room = null, stop = null, host = '', H = null, seen = new Map(), lost = 0, wasLast = 0;
  const myId = () => { const m = room && room.peers().find(p => p.isMe); return m ? m.peer : ''; }, busy = t => { N.note = t; RACE.redraw(); };
  N.host = c => enter('host', c || newCode()); N.join = c => { c = String(c || '').trim().toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(c)) return busy('A code is five letters and numbers.'); return enter('guest', c); };
  async function enter(role, code) {
    if (N.on || N.busy) return N.on; N.busy = true; busy(role === 'host' ? 'Opening a room...' : 'Looking for the race...');
    try { const l = await getLobby(), name = 'rc-' + code.toLowerCase(); room = await (window.lumenRooms ? l.join(name, role, { max: MOST - 1 }) : l.join(name)); } catch (e) { N.busy = false; busy(e && (e.text || e.message) || 'That did not work. Try again.'); return false; }
    Object.assign(N, { on: true, busy: false, role, code, note: '', race: 0, n: 0, who: [], sig: '' }); H = null; host = ''; seen = new Map(); lost = performance.now(); me1(); stop = ticker(66, tick); busy(''); return true;
  }
  N.leave = why => { if (!N.on) return; N.on = false; if (stop) stop(); const r = room; room = null; if (r) r.leave().catch(() => {}); if (why) toast(why, 4); N.note = why || ''; RACE.left(!!why); };
  const me1 = () => { const c = RACE.mine(); room.presence({ n: mild(fair($('myName').value, OWN.is)), u: JSON.stringify([KIND.indexOf(c.kind), PK.map(k => c.up[k] | 0).join(''), PK.map(k => Number.isFinite(c.tune[k]) ? c.tune[k] : '').join('.'), ...c.hex, String(cosWire() || '').slice(0, 900)]), l: wear.join('.') }).catch(() => {}); }; N.car = () => { if (N.on) me1(); };
  // a car as text: place, turn, speed, wheel and pedals, how far round, laps, time at the end, best lap
  const pack = c => [...c.p.map(v => B(v * 100)), ...c.q.map(v => B(v * 1000)), ...c.v.map(v => B(v * 50)), B(c.w[1] * 100), B(c.st * 100), B(c.gas * 10), B((c.brk > .2 ? 1 : 0) + (c.hand ? 2 : 0)), B(c.dist * 10), B(c.lap), B((c.fin || 0) * 100), B((c.best || 0) * 100)].join('.');
  function put(c, s) {
    const v = String(s).split('.').map(un); if (v.length < 18 || c.raw === s) return; c.raw = s; const p = v.slice(0, 3).map(q => q / 100), q = v.slice(3, 7).map(q => q / 1000), l = Math.hypot(...q); if (l < .5 || p.some(q => Math.abs(q) > RC.SIZE + 5) || v.slice(7, 10).some(q => Math.abs(q) > 6000)) return;
    c.net = { p, q: q.map(k => k / l), v: v.slice(7, 10).map(k => k / 50), wy: cl(v[10] / 100, -9, 9), age: 0 }; c.st = cl(v[11] / 100, -1, 1); c.gas = cl(v[12] / 10, 0, 1); c.brk = v[13] & 1; c.hand = v[13] & 2 ? 1 : 0; c.dist = cl(v[14] / 10, -200, 1e5); c.lap = cl(v[15], 0, 99); c.fin = cl(v[16] / 100, 0, 9e3); c.best = cl(v[17] / 100, 0, 9e3); c.seen = performance.now();
  }
  const lookOf = (l, u) => { try { return dress(makeLook(String(l || '').split('.').map(Number)), String(u || '')); } catch { return makeLook([]); } }, looks = new Map(), lookFor = p => { const l = p.presence.l || '', u = p.presence.u || '', o = looks.get(p.peer); if (o && o.s === l + u) return o.k; let w = ''; try { w = JSON.parse(u)[5] || ''; } catch { /* no clothes then */ } const k = lookOf(l, w); looks.set(p.peer, { s: l + u, k }); return k; };
  const carOf = u => { let a; try { a = JSON.parse(u); } catch { return null; } if (!Array.isArray(a)) return null; const up = {}, tune = {}, ts = String(a[2] || '').split('.'); PK.forEach((k, i) => { up[k] = cl(String(a[1] || '')[i] | 0, 0, 5); if (/^\d{1,3}$/.test(ts[i] || '')) tune[k] = cl(+ts[i], 0, 100); }); const c = a.slice(3, 5); return { kind: KIND[a[0] | 0] || 'ember', up, tune, hex: c.length === 2 && c.every(hex) ? c : ['c8321e', 'f0a63a'] }; };
  // ---------- the host ----------
  N.start = () => { if (N.role !== 'host') return; const D = RACE.D, ids = [myId(), ...N.who.filter(w => !w.me).map(w => w.id)].slice(0, MOST), G = RACE.goal; N.n++; H = { id: Date.now() % 1e6 | 0, laps: G ? 1 : D.laps, ids, n: Math.min(D.n, MOST - ids.length), skill: D.skill, size: D.size, g: G ? G.t : 0, riv: G ? '' : RACE.rivalText() }; begin(H, 3.6); };
  N.end = () => { H = null; };
  function begin(h, count) {
    const by = new Map(N.who.map(w => [w.id, w])), all = [...RACE.rivals(h.n, h.id, h.skill, h.size, RACE.rivalList(h.riv)).map((c, i) => ({ ...c, net0: N.role !== 'host', id: 'r' + i })), ...h.ids.filter(i => by.has(i)).map(i => { const w = by.get(i); return w.me ? { me: true, id: i } : { ...w.car, name: w.name, sk: w.sk, id: i, net0: true, real: 1 }; })];
    N.race = h.id; RACE.begin(all, h.laps, count);
  }
  function tick() {
    if (!N.on || !room) return; const t = performance.now(), P = room.peers(), W = RACE.W, inRace = N.race && W && W.net; const hs = P.find(p => (p.presence || {}).h);
    if (!room.connected()) { if (t - lost > 30000) return N.leave('The connection was lost.'); } else if (N.role === 'host' || hs) lost = t; else if (t - lost > (host ? 6000 : 15000)) return N.leave(host ? 'The host left, so the race is over.' : 'No race found with that code.');
    if (hs && !hs.isMe) host = hs.peer;
    N.who = P.filter(p => p.presence && p.presence.n && carOf(p.presence.u)).slice(0, MOST).map(p => ({ id: p.peer, me: p.isMe, name: p.isMe ? 'You' : mild(fair(p.presence.n, false)), car: carOf(p.presence.u), sk: p.isMe ? null : lookFor(p), host: !!p.presence.h, in: String(p.presence.p || '').split(';')[0] | 0 }));
    // where everybody is
    if (inRace) for (const c of W.cars) { if (c.me || !c.id) continue; if (c.id[0] === 'r') continue; const p = P.find(q => q.peer === c.id), a = p && String((p.presence || {}).p || '').split(';'); if (a && +a[0] === N.race) put(c, a[1]); else if (c.net && t - (c.seen || 0) > 2500 || !p) c.away = true; }
    if (N.role === 'guest' && hs) { const q = hs.presence, w = String(q.w || '').split(','); if (inRace && +w[1] === N.race) { String(q.m || '').split('|').forEach((s, i) => { const c = W.cars.find(c => c.id === 'r' + i); if (c && s) put(c, s); }); const left = +w[3]; if (left > 0 && W.count > 0 && wasLast !== left) W.count += cl(left - W.count, -.12, .12); wasLast = left; }
      if (w[9] && w[9] !== RC.id && RC.MAPS[w[9]] && !inRace) { RACE.goMap(w[9]); N.car(); RACE.redraw(); }
      if (w[0] === '1' && +w[1] !== N.race && Number.isFinite(+w[1]) && (!w[9] || w[9] === RC.id)) { const ids = String(w[7] || '').split('.').filter(Boolean).slice(0, MOST), left = +w[3] || 0, m = myId(); if (ids.includes(m) && left > -4 && N.who.some(k => k.me)) begin({ id: +w[1], laps: cl(+w[2] | 0, 1, 9), n: cl(+w[4] | 0, 0, 7), skill: String(w[5]), size: cl(+w[6] | 0, 40, 130), ids, riv: w[10] }, Math.max(left, .01)); else N.wait = +w[1]; } else if (w[0] !== '1') N.wait = 0;
      N.laps = cl(+w[2] | 0, 1, 9); N.rn = cl(+w[4] | 0, 0, 7); N.goalT = +w[8] || 0; }
    // what we tell the others. A hidden tab stops drawing, so the host's cars are kept moving from here
    if (inRace && document.hidden) { const d = Math.min(1, (t - (N.hid || t)) / 1000); for (let k = d; k > 0; k -= .05) RC.step(W, Math.min(k, .05)); N.hid = t; } else N.hid = 0;
    const mine = inRace && W.cars.find(c => c.me), out = { p: (mine ? N.race + ';' + pack(mine) : '0;' + B(t / 66)) };
    if (N.role === 'host') { const D = RACE.D; out.h = 1; out.w = H && inRace ? [1, H.id, H.laps, (W.count > 0 ? W.count : -(W.race || .01)).toFixed(2), H.n, H.skill, H.size, H.ids.join('.'), H.g, RC.id, H.riv].join() : [0, 0, RACE.goal ? 1 : D.laps, 0, Math.min(D.n, Math.max(0, MOST - N.who.length)), D.skill, D.size, '', RACE.goal ? RACE.goal.t : 0, RC.id].join(); out.m = inRace ? W.cars.filter(c => c.id && c.id[0] === 'r').map(pack).join('|') : null; }
    room.presence(out).catch(() => {}); const s = N.who.map(w => w.id + w.name + w.car.kind + w.in).join() + N.wait + N.laps + N.rn; if (s !== N.sig) { N.sig = s; if (!inRace) RACE.redraw(); }
  }
  N.stats = () => ({ who: N.who.length, race: N.race, host, cars: RACE.W && RACE.W.cars.map(c => [c.id || '', c.me ? 'me' : c.net ? 'net' : c.net0 ? 'wait' : 'here', ...c.p.map(v => +v.toFixed(1)), +c.dist.toFixed(1)]) }); N._room = () => room; return N;
})();

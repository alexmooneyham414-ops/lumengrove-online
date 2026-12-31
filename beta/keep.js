// What you earn stays yours: one bag goes with you into every Journey world.
const KEEP = (() => {
  const all = ME1.all().keep || {}, prize = new Set(Object.values(DROPS)); 
  const mine = id => { id = +id; const b = BLOCKS[id]; return !!b && id < MOD0 && !b.own && (b.w || b.tier !== undefined || b.wear !== undefined || b.from !== undefined || b.core || prize.has(id)) && !b.call; };
  const learn = inv => { let n = 0; for (const id in inv || {}) if (inv[id] > 0 && !all[id] && mine(id)) { all[id] = 1; n++; } return n; }, store1 = () => ME1.set('keep', all);
  // the first time, look through the worlds that are already here
  if (!ME1.all().keep) { for (let n = 1; n < 6; n++) { const w = refit(store.get(saveKey(n))); if (w && w.mode === 'wander') learn(w.inv); } store1(); }
  // One bag for everything: every Journey world, your own or a friend's, opens the same bag, and so does every version on this website.
  let rev = 0, from = null, text = ''; const on = () => !!(opt.carry && S && S.mode === 'wander' && !TUT && slotNo !== 0), read = () => { const a = ME1.all(), b = a.bag; return b && a.bag2 ? { ...b, inv: { ...b.inv, ...a.bag2 } } : b; };   // bag2: things older versions of the game do not know, kept apart so they cannot lose them
  const put = b => { b.r = Date.now() + Math.random(); const lo = {}, hi = {}; for (const id in b.inv) (+id < 200 ? lo : hi)[id] = b.inv[id]; try { localStorage.setItem('lumengrove.me', JSON.stringify({ ...ME1.all(), bag: { ...b, inv: lo }, bag2: hi })); } catch { return 0; } return b.r; };
  const single = id => { const b = BLOCKS[id]; return !!b && (b.k === 8 || b.w || b.tier !== undefined || b.wear !== undefined) && !b.eat && !b.mat; };
  // add what another bag holds. Piles are added up (or, for something pasted in, never made bigger than the biggest one); gear stays single
  function pour(o, more) {
    const b = read() || { inv: {}, bar: Array(9).fill(0), worn: [0, 0, 0, 0], away: {}, tool: 0 }; let n = 0;
    for (const k in o.inv || {}) { const id = +k, c = Math.floor(+o.inv[k]); if (!(id > 0 && id < MOD0) || !(c > 0)) continue; const was = b.inv[id] || 0, v = Math.min(9999, single(id) || !more ? Math.max(was, c) : was + c); if (v > was) { b.inv[id] = v; n++; } }
    if (Array.isArray(o.bar) && b.bar.every(v => !v)) b.bar = o.bar.slice(0, 9).map(v => v > 0 && v < MOD0 ? v : 0); if (Array.isArray(o.worn)) b.worn = b.worn.map((v, i) => v || (o.worn[i] > 0 && o.worn[i] < MOD0 ? o.worn[i] : 0)); b.tool = Math.max(b.tool || 0, +o.tool || 0); put(b); return n;
  }
  function pull() {
    const b = read(); if (!b) return; const inv = {}; for (const id in S.inv) if (+id >= MOD0) inv[id] = S.inv[id]; for (const id in b.inv) if (BLOCKS[id] && b.inv[id] > 0) inv[id] = b.inv[id];
    S.inv = inv; const own1 = v => v && inv[v] > 0 ? v : 0; S.bar = S.bar.map((v, i) => own1(b.bar[i]) || (v >= MOD0 ? own1(v) : 0)); S.worn = S.worn.map((v, i) => own1(b.worn[i]) || (v >= MOD0 ? own1(v) : 0)); S.away = { ...b.away }; S.tool = Math.max(S.tool || 0, b.tool || 0); rev = b.r; from = S; text = sign(); dirtySave = true;
  }
  const sign = () => JSON.stringify([S.inv, S.bar, S.worn, S.away, S.tool]);
  function push() {   // called whenever the world saves
    if (!S) return; if (!opt.carry) { if (S.one) { delete S.one; S.oned = 1; } from = null; return; } if (S.mode === 'build') from = null; if (!on() || !S.one || from !== S) return; const b = read(); if (b && b.r !== rev) return pull(); const t = sign(); if (t === text && b) return; text = t;
    const inv = {}; if (b) for (const id in b.inv) if (!BLOCKS[id]) inv[id] = b.inv[id];   // things only a newer version knows
    for (const id in S.inv) if (+id < MOD0 && S.inv[id] > 0) inv[id] = S.inv[id]; const low = v => v < MOD0 ? v : 0; rev = put({ k: 1, inv, bar: S.bar.map(low), worn: S.worn.map(low), away: { ...S.away }, tool: S.tool || 0 });
  }
  function enter() {   // on the way into a world
    if (!on()) return; const had = read(), n = S.one ? 0 : pour(S, !S.oned); S.one = 1; const b = read(); if (!b) { put({ k: 1, inv: {}, bar: Array(9).fill(0), worn: [0, 0, 0, 0], away: {}, tool: 0 }); } if (from !== S || read().r !== rev) { const c = Object.keys(S.inv).length; pull(); if (had && Object.keys(S.inv).length > c) toast('Your bag came along. Press E to see it.', 5); }
  }
  // the first time, gather up the bags of the worlds that are already here
  for (let n = 1; n < 6; n++) { const w = n === slotNo ? S : refit(store.get(saveKey(n))); if (w && w.mode === 'wander' && !w.one) { pour(w, true); w.one = 1; store.set(saveKey(n), w); } }
  { const f = refit(store.get('lumengrove.friendbag')); if (f && !f.one) { pour(f, true); f.one = 1; store.set('lumengrove.friendbag', f); } }
  if (!(ME1.all().bag || {}).k) { const o = {}; for (const id in all) if (mine(id)) o[id] = 1; pour({ inv: o }); const b = read(); b.k = 1; put(b); }
  function step() { if (playing && S && S.mode === 'wander' && !TUT && learn(S.inv)) store1(); }
  // a boss beaten in a quest leaves you what it would leave anywhere else, and glimmer when you have that already
  const won = k => { if (S.mode !== 'wander' || guest()) return; const L = MOBS[k].boss ? [DROPS[k], coreId(k)].filter(id => id > 0 && !(S.inv[id] > 0)) : []; for (const id of L) gain(id); if (!L.length) gain(40, MOBS[k].boss ? 12 : 5); toast(L.length ? `${L.map(id => BLOCKS[id].n).join(' and ')} ${L.length > 1 ? 'are' : 'is'} yours to keep` : `+${MOBS[k].boss ? 12 : 5} glimmer`, 4); step(); };
  setInterval(step, 1500); return { enter, push, pour, read, step, won, mine, all, gone: id => { if (all[id]) { delete all[id]; store1(); } } };
})();

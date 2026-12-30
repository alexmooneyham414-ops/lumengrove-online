// What you earn stays yours. Weapons, tools, armour, cores and boss prizes are remembered, and every Journey world you open
// hands you the ones it has not given you yet, once each. Blocks and food stay in the world they came from.
const KEEP = (() => {
  const all = ME1.all().keep || {}, prize = new Set(Object.values(DROPS)); let seen = null;
  const mine = id => { id = +id; const b = BLOCKS[id]; return !!b && id < MOD0 && !b.own && (b.w || b.tier !== undefined || b.wear !== undefined || b.from !== undefined || b.core || prize.has(id)) && !b.call; };
  const learn = inv => { let n = 0; for (const id in inv || {}) if (inv[id] > 0 && !all[id] && mine(id)) { all[id] = 1; n++; } return n; }, store1 = () => ME1.set('keep', all);
  // the first time, look through the worlds that are already here
  if (!ME1.all().keep) { for (let n = 1; n < 6; n++) { const w = store.get(saveKey(n)); if (w && w.mode === 'wander') learn(w.inv); } store1(); }
  function step() {
    if (!playing || !S || S.mode !== 'wander' || TUT || !opt.carry) return; if (guest()) { if (learn(S.inv)) store1(); return; }
    const got = S.got ||= {}; let fresh1 = 0; for (const id in S.inv) if (S.inv[id] > 0 && !got[id] && mine(id)) { got[id] = 1; fresh1 = 1; } if (learn(S.inv)) store1();
    if (seen !== S) { seen = S; const L = Object.keys(all).filter(id => !got[id] && mine(id)); for (const id of L) { got[id] = 1; if (BLOCKS[id].wear !== undefined) gain(+id); else S.inv[id] = (S.inv[id] || 0) + 1; }
      if (L.length) { fresh1 = 1; drawBar(); toast(`Your gear came along: ${L.length} thing${L.length > 1 ? 's' : ''}. Press E to see your bag.`, 6); } }
    if (fresh1) dirtySave = true;
  }
  // a boss beaten in a quest leaves you what it would leave anywhere else, and glimmer when you have that already
  const won = k => { if (S.mode !== 'wander' || guest()) return; const L = MOBS[k].boss ? [DROPS[k], coreId(k)].filter(id => id > 0 && !(S.inv[id] > 0)) : []; for (const id of L) gain(id); if (!L.length) gain(40, MOBS[k].boss ? 12 : 5); toast(L.length ? `${L.map(id => BLOCKS[id].n).join(' and ')} ${L.length > 1 ? 'are' : 'is'} yours to keep` : `+${MOBS[k].boss ? 12 : 5} glimmer`, 4); step(); };
  setInterval(step, 1500); return { step, won, mine, all };
})();

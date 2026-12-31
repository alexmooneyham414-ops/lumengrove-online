// Dropping things. What you drop lies on the ground, and whoever walks over it picks it up. With friends the host keeps the list
// and decides who was first, so nothing is lost and nothing is doubled.
const TOSS = (() => {
  const T = { far: [], had: new Set() }, MOST = 40, list = () => guest() ? T.far : S.toss ||= []; let was = null;
  const code = id => id < MOD0 ? id : NET ? 5000 + NET.keys.findIndex(k => modIds[k] === id) : id, real = c => c >= 5000 && NET ? modIds[NET.keys[c - 5000]] || 0 : c;
  const good = id => id > 0 && BLOCKS[id] && !BLOCKS[id].gone && !BLOCKS[id].own && icons[id];
  function add(id, c, p, v, by) { const L = S.toss ||= []; S.tossN = (S.tossN || 0) + 1; if (L.length >= MOST) L.splice(Math.max(0, L.findIndex(q => !q.to)), 1); L.push({ n: S.tossN, id, c, p: [...p], v: [...v], t: 0, by }); dirtySave = true; }
  // drop one, or the whole pile
  T.drop = (id, all) => {
    if (!id || !S || TUT || P.morph && !bagOpen) return; const b = BLOCKS[id], build = S.mode === 'build'; if (b.own) return toast('That one is only for you', 1.6); if (!good(id) || NET && code(id) === 4999) return toast('You cannot drop this', 1.6); if (!has(id)) return;
    if (NET && NET.role === 'joining') return; const c = build ? 1 : Math.min(99, all ? S.inv[id] : 1), d = forward(), p = [P.pos[0] + d[0] * .5, P.pos[1] + 1.2, P.pos[2] + d[2] * .5], v = [d[0] * 4.5, 2.2 + Math.max(0, d[1]) * 3, d[2] * 4.5];
    if (solid(Math.floor(p[0]), Math.floor(p[1]), Math.floor(p[2]))) { p[0] = P.pos[0]; p[2] = P.pos[2]; }
    if (!build) { spend(id, c); if (!(S.inv[id] > 0)) { const k = S.worn.indexOf(id); if (k >= 0) wearIt(0, k); if (S.mode === 'wander') KEEP.gone(id); } }
    if (guest()) NET.op(['o', code(id), c, ...p.map(q => q.toFixed(1)), v[0].toFixed(1), v[1].toFixed(1), v[2].toFixed(1)].join()); else add(id, c, p, v, 'me');
    P.swing = Math.max(P.swing, .7); sound('place'); toast(`Dropped ${c > 1 ? c + ' ' : ''}${b.n}`, 1.4); if (bagOpen) drawBag();
  };
  const take = (id, c) => { gain(id, c); sound('make'); toast(`Picked up ${c > 1 ? c + ' ' : ''}${BLOCKS[id].n}`, 1.6); if (bagOpen) drawBag(); };
  // ---------- friends ----------
  T.asked = (r, a) => { const id = real(+a[1] | 0), c = clamp(+a[2] | 0, 1, 99), q = a.slice(3, 9).map(Number); if (!good(id) || q.length < 6 || !q.every(Number.isFinite) || Math.hypot(...sub(q.slice(0, 3), r.pos)) > 8) return; add(id, c, q.slice(0, 3), q.slice(3).map(v => clamp(v, -8, 8)), r.id); };
  T.took = (r, n) => { const L = S.toss || [], i = L.findIndex(q => q.n === n && q.to === r.id); if (i >= 0) { L.splice(i, 1); dirtySave = true; } };
  // taken things stay on the list until that friend says they have them
  T.pack = () => (S.toss || []).filter(q => q.to || code(q.id) !== 4999).sort((a, b) => !a.to - !b.to).slice(0, 26).map(q => [q.n, code(q.id), q.c, ...q.p.map(v => Math.round(v * 10)), q.to || ''].join('_')).join('|') || null;
  T.hear = (s, me) => { const old = new Map(T.far.map(q => [q.n, q])); T.far = []; for (const x of String(s || '').split('|')) { const a = x.split('_'), n = +a[0], id = real(+a[1] | 0), at = a.slice(3, 6).map(v => +v / 10); if (!(n > 0) || !good(id) || at.length < 3 || !at.every(Number.isFinite)) continue; const c = clamp(+a[2] | 0, 1, 99); if (a[6]) { if (a[6] === me && !T.had.has(n)) { T.had.add(n); take(id, c); NET.op('g,' + n); } continue; } const o = old.get(n); T.far.push({ n, id, c, p: o ? o.p : at, at, v: [0, 0, 0], t: o ? o.t : 0 }); } };
  // ---------- falling, resting, and who is close enough ----------
  T.step = (dt, real1 = dt) => {
    if (!S || !started || !spawn) return; if (was !== S) { was = S; T.far = []; T.had.clear(); for (const q of S.toss || []) { q.to = ''; q.by = ''; } }
    if (guest()) { for (const q of T.far) { q.t += dt; if (q.at) q.p = q.p.map((v, i) => v + (q.at[i] - v) * Math.min(1, dt * 12)); } return; }
    const L = S.toss; if (!L || !L.length || !NET && !playing) return; const here = NET && NET.near ? NET.near() : [];
    for (let i = L.length - 1; i >= 0; i--) {
      const q = L[i]; q.t += real1; if (q.to) { if (!here.some(r => r.id === q.to)) { q.away = (q.away || 0) + dt; if (q.away > 6) { q.to = ''; q.away = 0; } } else q.away = 0; continue; }
      if (!chunkAt(Math.floor(q.p[0]), Math.floor(q.p[2]))) continue;
      const at = (x, y, z) => solid(Math.floor(x), Math.floor(y), Math.floor(z)), wet = BLOCKS[block(Math.floor(q.p[0]), Math.floor(q.p[1]), Math.floor(q.p[2]))].k === 3; q.v[1] = wet ? Math.min(1.2, q.v[1] + dt * 8) : Math.max(-22, q.v[1] - 20 * dt);
      for (const k of [0, 2]) { const w = [...q.p]; w[k] += q.v[k] * dt; if (at(w[0], w[1] + .1, w[2])) q.v[k] *= -.3; else q.p[k] = w[k]; }
      const y = q.p[1] + q.v[1] * dt; if (q.v[1] < 0 && at(q.p[0], y, q.p[2])) { q.p[1] = Math.floor(y) + 1.001; q.v[1] = q.v[1] < -4 ? -q.v[1] * .28 : 0; const s = Math.exp(-dt * 9); q.v[0] *= s; q.v[2] *= s; } else q.p[1] = y; if (at(...q.p)) q.p[1] = Math.floor(q.p[1]) + 1.001; if (q.p[1] < 1) { q.p[1] = 1; q.v[1] = 0; }
      const who = [...((playing || bagOpen) && !DEAD.on ? [{ id: 'me', pos: P.pos }] : []), ...here.filter(r => r.on && r.hp !== 0)]; let b = null, bd = 1.7;
      for (const r of who) { if (q.t < (r.id === q.by ? 2 : .5)) continue; const d = Math.hypot(r.pos[0] - q.p[0], (r.pos[1] + .6 - q.p[1]) * .7, r.pos[2] - q.p[2]); if (d < bd) { b = r; bd = d; } }
      if (!b) continue; dirtySave = true; if (b.id === 'me') { L.splice(i, 1); take(q.id, q.c); } else { q.to = b.id; q.away = 0; }
    }
  };
  T.draw = () => {
    if (!S) return; for (const q of list()) { if (q.to || Math.hypot(q.p[0] - cam[0], q.p[2] - cam[2]) > 48) continue; const W = BLOCKS[q.id]; if (!W) continue; const a = now * 1.4 + q.n, l = lightAt(...q.p), o = [q.p[0], q.p[1] + .3 + Math.sin(now * 2.2 + q.n) * .05, q.p[2]], B = [[Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)]], n = q.c > 9 ? 3 : q.c > 1 ? 2 : 1;
      if (W.k !== 8 && W.tex) for (let i = 0; i < n; i++) cubes.push([[o[0] + i * .09, o[1] + i * .13, o[2] - i * .07], B, W.k === 2 ? .42 : .3, q.id, l]);
      else if (W.wear !== undefined) { const c = (TIERS[W.tier] || TIERS[0]).v; boxB(o, B, [0, .05, 0], [.34, .3, .2], c, .15, l); boxB(o, B, [0, .22, 0], [.38, .07, .24], c.map(v => v * .55), 0, l); }
      else if (W.w || W.tier !== undefined) model(W, [o[0], o[1] - .06, o[2]], rot(B, 2, .7).map(v => v.map(k => k * .8)), l); else model(W, o, B, l);
      boxB([q.p[0], q.p[1] + .02, q.p[2]], B, [0, 0, 0], [.3, .012, .3], [1, .85, .5], .35, l); }
  };
  // ---------- buttons and keys ----------
  addEventListener('keydown', e => { if (e.code !== 'Backspace' && e.code !== 'Delete' || window.RACING || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return; if (!playing && !(bagOpen && !$('bag').hidden)) return; e.preventDefault(); if (e.repeat) return; T.drop(playing ? S.bar[sel] : look1, e.shiftKey); });
  const one = el('button', '', 'Drop one'), all = el('button', '', 'Drop all'), row = el('div'); row.id = 'bagDrop'; one.type = all.type = 'button'; row.append(one, all); one.onclick = () => T.drop(look1); all.onclick = () => T.drop(look1, true);
  T.tail = () => { if (!look1 || !has(look1) || BLOCKS[look1].own || TUT) return; all.hidden = S.mode === 'build' || !(S.inv[look1] > 1); $('info').append(row); };
  let t0 = performance.now(); setInterval(() => { const t = performance.now(), g = Math.min(2, (t - t0) / 1000); t0 = t; T.step(Math.min(.1, g), g); }, 40);
  return T;
})();

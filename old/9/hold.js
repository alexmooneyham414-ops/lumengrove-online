// Keeps your settings, your garage with its upgrades, and your Sandbox choices for good. They live next to your look, so
// every version of the game and your account share them. On claude.ai a private copy is also kept for you with the page.
const HOLD = (() => {
  const PART = { 'lumengrove.opt': 'opt', 'lumengrove.race': 'race', 'lumengrove.yard': 'yard' }, ME = 'lumengrove.me';
  const all = () => { try { return JSON.parse(localStorage.getItem(ME)) || {}; } catch { return {}; } }, obj = v => v && typeof v === 'object' && !Array.isArray(v);
  const here = () => { const h = all().hold; return obj(h) ? h : {}; }, put = h => { try { localStorage.setItem(ME, JSON.stringify({ ...all(), hold: h })); } catch { } };
  // graphics belong to one device: a phone must not get the picture settings of a big computer
  const DEV = (() => { let a = 5381; const s = [screen.width, screen.height, matchMedia('(pointer:coarse)').matches, navigator.platform].join(); for (let i = 0; i < s.length; i++) a = Math.imul(a, 33) ^ s.charCodeAt(i); return 'd' + (a >>> 0).toString(36); })();
  const isGfx = k => k in PRESETS.Beautiful || ['preset', 'scale', 'rec', 'cap', 'goalFps', 'auto', 'tv', 'an', 'rt'].includes(k), split = (o, g) => Object.fromEntries(Object.entries(o).filter(([k]) => isGfx(k) === g));
  const first = here(), isNew = p => !first[p]; let boot = true, cloud = null, timer = 0, busy = false, again = false, touched = false;
  const get = (key, local) => { const p = PART[key], h = here(); if (p === 'opt') { const o = h.opt && h.opt.v, g = h.gfx && h.gfx[DEV] && h.gfx[DEV].v; return obj(o) || obj(g) ? { ...(local || {}), ...(o || {}), ...(g || {}) } : local; } return h[p] && obj(h[p].v) ? h[p].v : local; };
  function set(key, v) {
    const p = PART[key], h = here(), t = boot && isNew(p) ? 1 : Date.now(), same = (a, b) => a && JSON.stringify(a.v) === JSON.stringify(b); let ch = false;
    if (p === 'opt') { const o = split(v, false), g = split(v, true); if (!same(h.opt, o)) { h.opt = { v: o, t }; ch = true; } h.gfx = obj(h.gfx) ? h.gfx : {}; if (!same(h.gfx[DEV], g)) { h.gfx[DEV] = { v: g, t }; ch = true; const l = Object.entries(h.gfx).sort((a, b) => b[1].t - a[1].t).slice(0, 8); h.gfx = Object.fromEntries(l); } }
    else if (!same(h[p], v)) { h[p] = { v, t }; ch = true; }
    if (ch) { put(h); touched = true; clearTimeout(timer); timer = setTimeout(push, 1500); }
  }
  // the private copy. Nothing is sent before the stored one has been read, so an empty browser can never wipe it
  async function push() { if (!cloud) return; if (busy) { again = true; return; } busy = true; try { await cloud.set({ j: JSON.stringify(here()) }); touched = false; } catch { } busy = false; if (again) { again = false; push(); } }
  function take(R, strict) {
    const h = here(), won = [], newer = (a, b, p) => obj(a) && obj(a.v) && (!b || first1(p) || a.t > b.t), first1 = p => !strict && isNew(p);
    for (const p of ['opt', 'race', 'yard']) if (newer(R[p], h[p], p)) { h[p] = R[p]; won.push(p); }
    const g = obj(R.gfx) ? R.gfx : {}; h.gfx = obj(h.gfx) ? h.gfx : {}; for (const d in g) if (obj(g[d]) && obj(g[d].v) && (!h.gfx[d] || !strict && !(first.gfx && first.gfx[d]) || g[d].t > h.gfx[d].t)) { h.gfx[d] = g[d]; if (d === DEV) won.push('gfx'); }
    if (!won.length) return; put(h); if (won.includes('opt') || won.includes('gfx')) { Object.assign(opt, get('lumengrove.opt', opt)); useOpt(won.includes('gfx')); if (!$('settings') || !$('settings').hidden) try { drawSettings(); } catch { } }
    if (won.includes('race') && typeof RACE !== 'undefined' && RACE.D) { Object.assign(RACE.D, h.race.v); if (RACE.mode === 'garage') try { RACE.redraw(); } catch { } }
    if (won.includes('yard') && typeof YARD !== 'undefined' && YARD.O) Object.assign(YARD.O, h.yard.v);
  }
  async function link(n = 0) {
    const c = window.claude; if (!c || !c.use) return; try { const [db, u] = await Promise.all([c.use('db'), c.use('user')]); if (!db || !u) return; const id = await u.id(); if (!id) return; const doc = db.doc(`data/users/${id}/hold`), s = await doc.get(); if (s.metadata && s.metadata.fromCache) throw Error('cached');
      let R = {}; if (s.exists) try { R = JSON.parse(s.data().j) || {}; } catch { } take(obj(R) ? R : {}); cloud = doc; if (JSON.stringify(here()) !== JSON.stringify(R)) push(); } catch { if (n < 4) setTimeout(() => link(n + 1), 8000 * (n + 1)); }
  }
  addEventListener('load', () => { setTimeout(() => { boot = false; }, 1500); link(); }); addEventListener('pagehide', () => { if (touched) push(); });
  return { PART, get, set, here, DEV, link, take };
})();

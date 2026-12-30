// Rooms without accounts, for the copy of the game on its own website. Players connect straight to the host with
// WebRTC. The free PeerJS meeting server only helps them find each other by code; the game itself never passes
// through it. This offers the same few calls as the room service on claude.ai, so net.js works with either.
(() => {
  const OPT = Object.assign({ debug: 0, config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }], sdpSemantics: 'unified-plan' } }, window.LUMEN_BROKER), MOST = 29, rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), v => v.toString(36)).join('');
  const oops = (code, text) => Object.assign(Error(text), { code, text }), T = () => performance.now(), wait = ms => new Promise(r => setTimeout(r, ms));
  const CANT = 'Could not reach the meeting server. Check your internet. Some school and work networks block it.', NONE = 'No game found with that code. Check it with your friend, and make sure they are hosting now.', FULL = 'That game is full.', DIRECT = 'Found the game, but could not connect to it. One of your networks is blocking direct connections. Try another network, such as a phone hotspot.';
  // only short text and numbers in known fields get through, whoever sends them
  const FIELDS = { i: 16, z: 120, x: 500, o: 0, p: 200, n: 40, l: 80, u: 1300, g: 20, j: 60, q: 2600, k: 0, h: 0, w: 600, m: 3800, b: 900, f: 1200, y: 900, a: 2800, s: 500, d: 520, e: 1500, c: 3800 }, FRIEND = ['i', 'z', 'o', 'p', 'n', 'l', 'u', 'g', 'j'];
  const clean = (o, keys) => { const r = {}; if (o && typeof o === 'object') for (const k of keys) { const v = o[k]; if (typeof v === 'number' && Number.isFinite(v) || typeof v === 'string' && FIELDS[k] && v.length <= FIELDS[k]) r[k] = v; } return r; };
  const broker = id => new Promise((ok, no) => { const p = new Peer(id, OPT), t = setTimeout(() => { p.destroy(); no(oops('offline', CANT)); }, 15000); p.once('open', () => { clearTimeout(t); ok(p); }); p.on('error', e => { if (p.open) return; clearTimeout(t); p.destroy(); no(oops(e.type, e.type === 'unavailable-id' ? 'That code is taken. Try again.' : CANT)); }); });
  const key = rnd();   // tells the host that a returning player is the same one

  async function join(name, role, opt = {}) {
    const MAX = opt.max || 7;
    const id = 'lumengrove-' + name, host = role === 'host', all = new Map(), links = new Map(); let mine = {}, my = host ? 'host' : '', up = false, over = false, peer, line = null, heard = 0, fatal = null, busy = false, tick = 0;
    const put = (n, p) => all.set(n, Object.freeze({ peer: n, sameTab: n === my, isMe: n === my, kind: 'viewer', guest: false, by: null, presence: Object.freeze(p), updatedAt: Date.now() }));
    const say = (c, m) => { const d = c.dataChannel; if (c.open && d && d.bufferedAmount < 9e4) try { c.send(m); } catch (e) {} };
    if (host) {
      peer = await broker(id); up = true; put(my, {}); peer.on('error', () => {}); let count = 0, asked = 0; const labels = new Map();
      peer.on('disconnected', () => { const again = () => { if (over || !peer.disconnected || peer.destroyed) return; try { peer.reconnect(); } catch (e) {} setTimeout(again, 5000); }; setTimeout(again, 1000); });
      peer.on('connection', c => {
        let me1 = null, budget = 60, last = T(); const k = String(c.metadata && c.metadata.key || '').slice(0, 40);
        if (c.metadata && c.metadata.ask) { const info = Object.assign({ c: links.size + 1, m: MAX + 1 }, opt.info ? opt.info() : {}), t = T(); c.on('open', () => { say(c, { info }); setTimeout(() => c.close(), 1500); }); setTimeout(() => c.close(), 9000);
          // the same answer again through the meeting server, for people whose network cannot reach this one directly
          if (t - asked > 120 && !peer.disconnected) { asked = t; try { const r = peer.connect(c.peer, { reliable: true, serialization: 'json', metadata: { of: name, info } }); if (r) { r.on('error', () => {}); setTimeout(() => r.close(), 4000); } } catch (e) {} } return; }
        c.on('open', () => { if (over || !k) return c.close(); let n = labels.get(k); const old = n && links.get(n); if (old) old.c.close(); if (!old && links.size >= MAX) { say(c, { full: 1 }); return void setTimeout(() => c.close(), 800); } if (!n) labels.set(k, n = 'g' + ++count); me1 = { c, t: T() }; links.set(n, me1); me1.n = n; c.send({ you: n }); });
        c.on('data', m => { if (!me1 || links.get(me1.n) !== me1) return; const t = T(); budget = Math.min(60, budget + (t - last) * .04); last = t; if (--budget < 0) return; me1.t = t; if (m && m.bye) return drop(me1); put(me1.n, clean(m && m.s, [...FRIEND, 'q', 'k'])); });
        c.on('close', () => me1 && drop(me1)); c.on('error', () => {});
      });
    } else {
      peer = await broker(undefined); peer.on('error', e => { if (e.type === 'peer-unavailable') fatal = oops('none', NONE); });
      if (!await dial()) { over = true; peer.destroy(); throw fatal || oops('direct', DIRECT); }
    }
    function drop(l) { if (links.get(l.n) !== l) return; links.delete(l.n); all.delete(l.n); l.c.close(); for (const o of links.values()) say(o.c, { gone: l.n }); }
    async function dial() {
      fatal = null; if (peer.disconnected && !peer.destroyed) { try { peer.reconnect(); } catch (e) {} await wait(1500); } if (peer.destroyed) return false;
      let c; try { c = peer.connect(id, { reliable: false, serialization: 'json', metadata: { key: opt.key || key } }); } catch (e) { return false; } if (!c) return false;
      return new Promise(ok => { const t0 = T(), t = setInterval(() => { if (fatal || over || T() - t0 > 14000) { clearInterval(t); c.close(); ok(false); } }, 100);
        c.on('data', m => { if (!m || typeof m !== 'object' || over) return; heard = T(); if (m.full) { fatal = oops('full', FULL); return; }
          if (typeof m.you === 'string' && line !== c) { line = c; my = m.you.slice(0, 8); up = true; put(my, { ...mine }); clearInterval(t); return ok(true); } if (line !== c) return;
          if (m.bye) { all.delete('host'); over = true; return; } if (typeof m.gone === 'string') return void all.delete(m.gone);
          if (m.s) put('host', clean(m.s, Object.keys(FIELDS))); if (Array.isArray(m.o)) for (const x of m.o.slice(0, MOST)) if (Array.isArray(x) && /^g\d{1,5}$/.test(x[0]) && x[0] !== my) { const was = all.get(x[0]); if (x[2] && !was) continue; put(x[0], x[2] ? { ...was.presence, ...clean(x[1], ['p', 'j']) } : clean(x[1], FRIEND)); } });
        c.on('close', () => { if (line === c) again(); }); c.on('error', () => {}); });
    }
    async function again() {   // the line to the host dropped: keep trying, then give up
      if (busy || over) return; busy = true; up = false; const old = line; line = null; if (old) old.close(); let none = 0;
      for (let i = 0; i < 9 && !over; i++) { if (await dial()) { busy = false; return; } if (fatal && ++none > 3) break; await wait(1200); }
      busy = false; if (!over) { over = true; up = true; all.delete('host'); }
    }
    const watch = setInterval(() => { const t = T(); if (host) { for (const l of [...links.values()]) if (t - l.t > 9000) drop(l); } else if (up && line && t - heard > 6000) again(); }, 1000);
    function flush() { put(my, { ...mine }); if (!host) { if (line) say(line, { s: mine }); return; } tick++;
      // a small room gets everything often. In a big one, names and looks go out about twice a second and only positions in between.
      const big = links.size > 9, gap = big ? 3 : 2, full = !big || tick % 30 < 3, due = tick % gap === 0, o = !due ? null : [...links.keys()].map(n => [n, all.get(n)]).filter(x => x[1]).map(([n, p]) => full ? [n, clean(p.presence, FRIEND)] : [n, clean(p.presence, ['p', 'j']), 1]); let i = 0;
      for (const l of links.values()) { if (big && (tick + i++) % 2 && !due) continue; say(l.c, { s: mine, o: o ? o.filter(x => x[0] !== l.n) : undefined }); } }
    const bye = () => { if (host) for (const l of links.values()) say(l.c, { bye: 1 }); else if (line) say(line, { bye: 1 }); }; addEventListener('pagehide', bye);
    return {
      name, connected: () => up, peers: () => [...all.values()], onPeers: () => () => {},
      presence: async p => { for (const k in p) p[k] === null ? delete mine[k] : mine[k] = p[k]; if ('p' in p) flush(); },
      leave: async () => { bye(); over = true; clearInterval(watch); removeEventListener('pagehide', bye); setTimeout(() => peer.destroy(), 400); },
      kick: n => { const l = links.get(n); if (l) drop(l); },
      _cut: () => { if (line) line.close(); },
    };
  }
  // asks each named room how busy it is, and tells each answer as it comes. null: nobody is hosting it. { busy }: no answer.
  async function peek(names, each) {
    const p = await broker(undefined), got = {}; let left = names.length;
    await new Promise(done => { const end = (n, v) => { if (n in got || !names.includes(n)) return; got[n] = v; if (each) each(n, v); if (!--left) done(); }, tidy1 = i => ({ c: Math.min(30, i.c | 0), m: Math.min(30, i.m | 0), n: String(i.n || '').slice(0, 16), w: i.w === 'wander' ? i.j ? 'Journey' : 'Wander' : 'Build', f: !!i.f }), stop = setTimeout(() => { for (const n of names) end(n, { busy: 1 }); done(); }, 12500);
      p.on('error', e => { for (const n of names) if (e.type === 'peer-unavailable' && String(e.message).endsWith('lumengrove-' + n)) end(n, null); });
      p.on('connection', c => { const m = c.metadata; if (m && typeof m.of === 'string' && m.info && c.peer === 'lumengrove-' + m.of) end(m.of, tidy1(m.info)); c.on('error', () => {}); });
      for (const n of names) { const c = p.connect('lumengrove-' + n, { reliable: true, serialization: 'json', metadata: { ask: 1 } }); if (c) { c.on('error', () => {}); c.on('data', m => { if (m && m.info) end(n, tidy1(m.info)); }); } } });
    p.destroy(); return got;
  }
  window.lumenRooms = { peek, use: async () => window.Peer && window.RTCPeerConnection ? { connected: () => navigator.onLine !== false, onConnection: () => () => {}, join } : null };
})();

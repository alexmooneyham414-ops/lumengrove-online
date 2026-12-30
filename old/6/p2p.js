// Rooms without accounts, for the copy of the game on its own website. Players connect straight to the host with
// WebRTC. The free PeerJS meeting server only helps them find each other by code; the game itself never passes
// through it. This offers the same few calls as the room service on claude.ai, so net.js works with either.
(() => {
  const OPT = Object.assign({ debug: 0 }, window.LUMEN_BROKER), MAX = 7, rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), v => v.toString(36)).join('');
  const oops = (code, text) => Object.assign(Error(text), { code, text }), T = () => performance.now(), wait = ms => new Promise(r => setTimeout(r, ms));
  const CANT = 'Could not reach the meeting server. Check your internet. Some school and work networks block it.', NONE = 'No game found with that code. Check it with your friend, and make sure they are hosting now.', FULL = 'That game is full.', DIRECT = 'Found the game, but could not connect to it. One of your networks is blocking direct connections. Try another network, such as a phone hotspot.';
  // only short text and numbers in known fields get through, whoever sends them
  const FIELDS = { o: 0, p: 200, n: 40, l: 80, g: 20, q: 2600, k: 0, h: 0, w: 120, m: 3800, b: 900, a: 1200, s: 500, d: 520, e: 1500, c: 3800 }, FRIEND = ['o', 'p', 'n', 'l', 'g'];
  const clean = (o, keys) => { const r = {}; if (o && typeof o === 'object') for (const k of keys) { const v = o[k]; if (typeof v === 'number' && Number.isFinite(v) || typeof v === 'string' && FIELDS[k] && v.length <= FIELDS[k]) r[k] = v; } return r; };
  const broker = id => new Promise((ok, no) => { const p = new Peer(id, OPT), t = setTimeout(() => { p.destroy(); no(oops('offline', CANT)); }, 15000); p.once('open', () => { clearTimeout(t); ok(p); }); p.on('error', e => { if (p.open) return; clearTimeout(t); p.destroy(); no(oops(e.type, e.type === 'unavailable-id' ? 'That code is taken. Try again.' : CANT)); }); });
  const key = rnd();   // tells the host that a returning player is the same one

  async function join(name, role) {
    const id = 'lumengrove-' + name, host = role === 'host', all = new Map(), links = new Map(); let mine = {}, my = host ? 'host' : '', up = false, over = false, peer, line = null, heard = 0, fatal = null, busy = false, tick = 0;
    const put = (n, p) => all.set(n, Object.freeze({ peer: n, sameTab: n === my, isMe: n === my, kind: 'viewer', guest: false, by: null, presence: Object.freeze(p), updatedAt: Date.now() }));
    const say = (c, m) => { const d = c.dataChannel; if (c.open && d && d.bufferedAmount < 9e4) try { c.send(m); } catch (e) {} };
    if (host) {
      peer = await broker(id); up = true; put(my, {}); let count = 0; const labels = new Map();
      peer.on('disconnected', () => { const again = () => { if (over || !peer.disconnected || peer.destroyed) return; try { peer.reconnect(); } catch (e) {} setTimeout(again, 5000); }; setTimeout(again, 1000); });
      peer.on('connection', c => {
        let me1 = null, budget = 60, last = T(); const k = String(c.metadata && c.metadata.key || '').slice(0, 40);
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
      let c; try { c = peer.connect(id, { reliable: false, serialization: 'json', metadata: { key } }); } catch (e) { return false; } if (!c) return false;
      return new Promise(ok => { const t0 = T(), t = setInterval(() => { if (fatal || over || T() - t0 > 14000) { clearInterval(t); c.close(); ok(false); } }, 100);
        c.on('data', m => { if (!m || typeof m !== 'object' || over) return; heard = T(); if (m.full) { fatal = oops('full', FULL); return; }
          if (typeof m.you === 'string' && line !== c) { line = c; my = m.you.slice(0, 8); up = true; put(my, { ...mine }); clearInterval(t); return ok(true); } if (line !== c) return;
          if (m.bye) { all.delete('host'); over = true; return; } if (typeof m.gone === 'string') return void all.delete(m.gone);
          if (m.s) put('host', clean(m.s, Object.keys(FIELDS))); if (Array.isArray(m.o)) for (const x of m.o.slice(0, MAX)) if (Array.isArray(x) && /^g\d{1,5}$/.test(x[0]) && x[0] !== my) put(x[0], clean(x[1], FRIEND)); });
        c.on('close', () => { if (line === c) again(); }); c.on('error', () => {}); });
    }
    async function again() {   // the line to the host dropped: keep trying, then give up
      if (busy || over) return; busy = true; up = false; const old = line; line = null; if (old) old.close(); let none = 0;
      for (let i = 0; i < 9 && !over; i++) { if (await dial()) { busy = false; return; } if (fatal && ++none > 3) break; await wait(1200); }
      busy = false; if (!over) { over = true; up = true; all.delete('host'); }
    }
    const watch = setInterval(() => { const t = T(); if (host) { for (const l of [...links.values()]) if (t - l.t > 9000) drop(l); } else if (up && line && t - heard > 6000) again(); }, 1000);
    function flush() { put(my, { ...mine }); if (!host) { if (line) say(line, { s: mine }); return; } tick++; const o = [...links.keys()].map(n => [n, all.get(n)]).filter(x => x[1]).map(([n, p]) => [n, clean(p.presence, FRIEND)]); for (const l of links.values()) say(l.c, { s: mine, o: tick % 2 ? undefined : o.filter(x => x[0] !== l.n) }); }
    const bye = () => { if (host) for (const l of links.values()) say(l.c, { bye: 1 }); else if (line) say(line, { bye: 1 }); }; addEventListener('pagehide', bye);
    return {
      name, connected: () => up, peers: () => [...all.values()], onPeers: () => () => {},
      presence: async p => { for (const k in p) p[k] === null ? delete mine[k] : mine[k] = p[k]; if ('p' in p) flush(); },
      leave: async () => { bye(); over = true; clearInterval(watch); removeEventListener('pagehide', bye); setTimeout(() => peer.destroy(), 400); },
      _cut: () => { if (line) line.close(); },
    };
  }
  window.lumenRooms = { use: async () => window.Peer && window.RTCPeerConnection ? { connected: () => navigator.onLine !== false, onConnection: () => () => {}, join } : null };
})();

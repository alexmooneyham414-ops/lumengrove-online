// The music. Nothing is recorded: it is written as you play, from a few chords and rules made for this game.
// Every place and every kind of trouble has two songs of its own, and they fade into each other.
const MUSIC = (() => {
  // Two songs for every place, written for this game. Each: beats a minute, root note, scale, chords (one a bar), the tune
  // (one letter an eighth note: 0-9 is a step of the scale, a dot is a rest), then how it is played.
  const MAJ = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16], PEN = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21], MIN = [0, 2, 3, 5, 7, 8, 10, 12, 14, 15], MPN = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22], DOR = [0, 2, 3, 5, 7, 9, 10, 12, 14, 15], DRK = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16];
  const A = [0, 7, 11, 16], SONG = {
    menu: [
      { b: 66, r: 50, s: PEN, c: [[0, 7, 14, 16], [-3, 4, 9, 16], [5, 9, 12, 19], [-5, 2, 11, 14]], t: '4...6.5. ..3..... 2...4.3. ........ 4...6.7. ..5...4. 3..2.... ........' },
      { b: 60, r: 53, s: MAJ, c: [[0, 4, 11, 14], [5, 9, 12, 16], [2, 9, 12, 17], [-5, 2, 7, 14]], t: '..7..6.4 5....... ..3..4.6 4....... ..7..8.6 5...3... ....2.3. 1.......', bell: 1 }],
    day: [
      { b: 76, r: 48, s: MAJ, c: [A, [5, 9, 12, 19], [-3, 7, 12, 16], [2, 9, 14, 17], [5, 12, 16, 21], [-5, 7, 11, 14]], t: '2..4..6. 5....... 4..3..5. ........ 6...7.4. ........ 2..1..4. 3....... ........ ........ ..5.6... 4.......' },
      { b: 70, r: 55, s: PEN, c: [[0, 7, 12, 16], [-5, 2, 7, 11], [-3, 4, 9, 12], [5, 9, 12, 14]], t: '3.4...1. ........ ..2.5... 4....... 3.4...6. ....5... ..1.2... ........', bell: 1 }],
    night: [
      { b: 60, r: 45, s: DOR, c: [[0, 7, 10, 15], [-4, 3, 8, 15], [3, 7, 10, 17], [-2, 5, 10, 14]], t: '4.....7. ........ ....6.4. 2....... ........ ..3...5. 4....... ........' },
      { b: 54, r: 50, s: MPN, c: [[0, 7, 12, 15], [5, 12, 15, 20], [-2, 5, 14, 17], [-4, 3, 7, 12]], t: '....5... 3.....4. ........ 2....... ....6... 5.....3. ..1..... ........', bell: 1 }],
    town: [
      { b: 88, r: 53, s: MAJ, c: [[0, 7, 12, 16], [5, 9, 12, 17], [0, 4, 9, 12], [-5, 2, 7, 11]], t: '4.2.3.5. 4...1... 3.3.5.4. 2....... 4.2.3.6. 5...4... 1.2.4.2. 0.......', pluck: 1 },
      { b: 80, r: 57, s: PEN, c: [[0, 4, 7, 14], [-3, 4, 9, 12], [2, 5, 9, 12], [-5, 2, 7, 14]], t: '2..3.1.. 4.3..... 2..3.5.. 4....... 6..5.3.. 4.2..... 1..2.4.. 3.......', pluck: 1 }],
    cave: [
      { b: 48, r: 40, s: DRK, c: [[0, 7, 12], [1, 8, 13], [-2, 5, 12]], t: '....4... ........ ......3. ........ 1....... ........' },
      { b: 44, r: 43, s: MPN, c: [[0, 7, 14], [-4, 3, 10], [0, 5, 12], [-5, 2, 8]], t: '........ ..5..... ........ ....3.2. ........ ........ ..6..... ........', bell: 1 }],
    hollow: [
      { b: 56, r: 42, s: DRK, c: [[0, 7, 13], [-1, 6, 12], [3, 8, 13], [1, 7, 12]], t: '7..5.... ........ ..4.1... ........ 8..5.... ........ ..2..... ........', bell: 1 },
      { b: 62, r: 46, s: MIN, c: [[0, 3, 10, 14], [-4, 3, 6, 11], [-2, 1, 8, 13], [-5, 2, 6, 11]], t: '..9...6. ........ 4..5.... ........ ..8...5. ........ 2..1.... ........' }],
    fight: [
      { b: 112, r: 45, s: MPN, c: [[0, 7, 12], [0, 7, 12], [-4, 3, 8], [-2, 5, 10]], t: '3..2.4.. ........ 5..4.1.. ......2. 3..2.6.. ....5... 4.3.1... ........', k: 'x..x..x.', n: '....x...', h: 'x.x.x.x.' },
      { b: 104, r: 48, s: DOR, c: [[0, 7, 12], [-2, 5, 10], [0, 7, 12], [3, 10, 15]], t: '..4.4.6. 5....... ..4.4.3. 1....... ..4.4.7. 8...6... 5.4.2... ........', k: 'x.....xx', n: '..x...x.', h: 'xxx.xxx.' }],
    boss: [
      { b: 128, r: 43, s: MIN, c: [[0, 7, 12], [0, 7, 12], [-4, 3, 8], [-2, 5, 10], [0, 7, 12], [5, 8, 12], [-4, 3, 8], [-5, 2, 11]], t: '7.7.6..4 ..5..... 5.5.4..2 ..3..... 7.7.8..9 ..8...7. 5.4.3.2. 6.......', k: 'x..x..x.', n: '....x..x', h: 'xxxxxxxx', hard: 1 },
      { b: 120, r: 40, s: MPN, c: [[0, 7, 12], [3, 10, 15], [-2, 5, 10], [0, 7, 12]], t: '0.3.5..4 ..3..... 0.3.6..5 ..4..... 8.7.5..3 ..5..... 4.3.1.2. 0.......', k: 'xx..x.x.', n: '....x...', h: 'x.xxx.xx', hard: 1 }],
    sun: [
      { b: 140, r: 38, s: DRK, c: [[0, 7, 12], [1, 8, 13], [-4, 3, 8], [-1, 6, 11]], t: '7.5.4.2. 8...7... 5.4.2.1. 4....... 7.5.8.7. 9...8... 5.7.4.5. 1.......', k: 'x..xx.x.', n: '....x..x', h: 'xxxxxxxx', hard: 1 },
      { b: 132, r: 41, s: MIN, c: [[0, 7, 12], [-4, 3, 8], [1, 8, 13], [-5, 2, 11]], t: '9..8..7. 5....... 8..7..5. 4....... 9..8..7. ..6.5... 3..4..6. 7.......', k: 'x.x...x.', n: '..x...x.', h: 'xxxxxxxx', hard: 1 }],
    race: [
      { b: 132, r: 45, s: MIN, c: [[0, 7, 12], [0, 7, 12], [-4, 3, 8], [-2, 5, 10]], t: '........ ..7.6.4. ........ ..5.4.2. ........ ..7.8.9. 7..6..4. ........', k: 'x...x...', n: '....x...', h: '..x...x.', arp: 1 },
      { b: 138, r: 42, s: DOR, c: [[0, 7, 12], [-2, 5, 10], [3, 7, 12], [-5, 2, 10]], t: '4..5.4.2 ........ 4..5.7.6 ........ 8..7.5.4 ........ 2.4.5... ........', k: 'x..x..x.', n: '....x...', h: 'xxx.xxx.', arp: 1 }],
    boat: [
      { b: 116, r: 47, s: DOR, c: [[0, 7, 10, 15], [5, 9, 12, 17], [-2, 5, 10, 14], [0, 3, 7, 12]], t: '4...5.7. ..6..... 5...4.2. ........ 4...5.8. ..7..... 6.5.4... ........', k: 'x.....x.', n: '....x...', h: '..x...x.', arp: 1 },
      { b: 122, r: 50, s: MPN, c: [[0, 7, 12], [-4, 3, 8], [3, 7, 10], [-2, 5, 10]], t: '5.4.3... ......2. 3...4... ........ 5.4.6... ......5. 4...3... ........', k: 'x..x....', n: '....x...', h: 'x.x.x.x.', arp: 1 }],
    garage: [
      { b: 84, r: 45, s: DOR, c: [[0, 7, 10, 14], [5, 9, 12, 15], [0, 3, 10, 14], [-2, 5, 9, 14]], t: '........ ..4.5... 2....... ........ ........ ..6.4... 3....... ........', k: 'x.....x.', n: '....x...', h: '..x...x.' },
      { b: 78, r: 48, s: PEN, c: [[0, 4, 11, 14], [-3, 4, 7, 12], [2, 5, 9, 16], [-5, 5, 9, 14]], t: '3...2... ........ 4..3.... ........ 5...4... ........ 1..2.... ........', k: 'x..x....', n: '....x...', h: 'x.x.x.x.' }],
    yard: [
      { b: 96, r: 52, s: PEN, c: [[0, 7, 12, 16], [5, 9, 12, 17], [-3, 4, 9, 12], [-5, 2, 7, 11]], t: '0.2.3.2. 4....... 3.2.1... ........ 0.2.3.5. 4....... 2.4.1... ........', k: 'x.....x.', n: '....x...', h: '..x...x.', pluck: 1 },
      { b: 90, r: 47, s: DOR, c: [[0, 7, 10, 15], [-2, 5, 10, 14], [5, 9, 12, 17], [0, 3, 10, 14]], t: '7..5..4. ........ 6..4..3. ........ 7..5..8. ........ 4..3..2. ........', k: 'x..x....', n: '....x...', h: 'x...x...', pluck: 1 }] };
  for (const k in SONG) for (const q of SONG[k]) { q.t = q.t.split(' '); q.beat = q.k ? 1 : 0; }
  const LOUD = { fight: 1, boss: 1, sun: 1, race: 1, boat: 1 }, TURN = {};
  let bus = null, wet = null, next = 0, beat = 0, mood = '', song = null, no = 0, cur = null, last = 0, calmAt = -99, vol = -1, hats = null; const hz = n => 440 * 2 ** ((n - 69) / 12), R = Math.random;
  function begin() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.connect(ac.destination); } bus = ac.createGain(); bus.gain.value = 0; bus.connect(ac.destination); const n = ac.sampleRate * 2.6 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (R() * 2 - 1) * (1 - i / n) ** 3; } const v = ac.createConvolver(); v.buffer = b; wet = ac.createGain(); wet.gain.value = .5; wet.connect(v).connect(bus); hats = ac.createBuffer(1, ac.sampleRate * .1 | 0, ac.sampleRate); const h = hats.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = R() * 2 - 1; }
  function note(f, t, len, v, type, cut, att = .01, pan = 0) { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createBiquadFilter(), p = ac.createStereoPanner(); o.type = type; o.frequency.value = f; o.detune.value = R() * 8 - 4; l.type = 'lowpass'; l.frequency.value = cut; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + len); p.pan.value = pan; o.connect(l).connect(g).connect(p); p.connect(cur); o.start(t); o.stop(t + len + .05); o.onended = () => p.disconnect(); }
  function drum(t, v) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(38, t + .16); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .3); o.connect(g).connect(cur); o.start(t); o.stop(t + .32); }
  function hat(t, v) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hats; f.type = 'highpass'; f.frequency.value = 6500; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .06); s.connect(f).connect(g).connect(cur); s.start(t); }
  // what is going on right now?
  function pickMood() {
    const rm = typeof RACE !== 'undefined' && RACE.mode; if (rm) return rm === 'race' ? RC.boat ? 'boat' : 'race' : 'garage'; if (typeof YARD !== 'undefined' && YARD.on) return 'yard';
    if (!started || !playing && !bagOpen) return 'menu'; const t = ac.currentTime, B = mobs.find(m => MOBS[m.k].boss && !m.dead); if (B) return B.k === 'sun' || B.k === 'all' ? 'sun' : 'boss';
    // a fight is on while something near you is hunting you, and a little after
    if (mobs.some(m => MOBS[m.k].foe && !m.dead && m.hunt > 0 && len(sub(m.p, P.pos)) < 18)) calmAt = t; if (t - calmAt < 6) return 'fight';
    if (inHollow(P.pos)) return 'hollow'; const l = lightAt(...eyeP); if (l[0] < .15 && P.pos[1] < SEA) return 'cave';
    if (nearTown()) return 'town'; return env.night > .5 ? 'night' : 'day';
  }
  let townT = 0, town = false; function nearTown() { const t = ac.currentTime; if (t > townT) { townT = t + 1.5; try { town = towns.some(q => Math.hypot(q.x - P.pos[0], q.z - P.pos[2]) < q.R + (town ? 22 : 10)); } catch { town = false; } } return town; }
  // the old song fades out while the new one comes in
  function swap(m, t) { const was = cur, quick = LOUD[m]; mood = m; TURN[m] = no = m in TURN ? 1 - TURN[m] : R() * 2 | 0; song = SONG[m][no]; last = t; beat = 0; cur = ac.createGain(); cur.gain.setValueAtTime(.0001, t); cur.gain.linearRampToValueAtTime(1, t + (was ? quick ? .7 : 2.6 : .8)); cur.connect(bus); cur.connect(wet); if (was) { was.gain.cancelScheduledValues(t); was.gain.setTargetAtTime(0, t, quick ? .3 : .9); setTimeout(() => was.disconnect(), 9000); next = t + (quick ? .15 : 1.1); } }
  function step(t, sp) {   // one eighth note
    const S1 = song, c = S1.c, bar = Math.floor(beat / 8), ch = c[bar % c.length], q = beat % 8, loud = LOUD[mood], turn = Math.floor(bar / S1.t.length), root = S1.r, hot = (mood === 'race' || mood === 'boat') && heat();
    if (q === 0) ch.forEach((n, i) => { note(hz(root + n + 12), t, sp * 9.5, loud ? .026 : .046, loud ? 'sawtooth' : 'triangle', loud ? 650 : 900, loud ? .05 : sp * 2.2, (i / (ch.length - 1) - .5) * .9); if (!loud) note(hz(root + n + 12) * 1.004, t, sp * 9, .022, 'sine', 1600, sp * 3, .4 - i * .25); });
    // the bass: long and soft when it is calm, a steady pulse when it is not
    if (loud ? S1.arp || q % 2 === 0 : q === 0 || S1.beat && q === 5) note(hz(root + ch[0] - (loud && root > 40 ? 12 : 0) + (S1.arp && q % 4 === 3 ? 12 : 0)), t, loud ? sp * (S1.arp ? .9 : 1.7) : sp * (S1.beat ? 3 : 7), loud ? q % 4 ? .085 : .13 : .095, loud ? 'sawtooth' : 'sine', loud ? 300 : 400, .012);
    if (S1.beat) { const v = loud ? 1 : .4; if (S1.k[q] === 'x' && (turn || bar > 1 || loud)) drum(t, .42 * v); if (S1.n[q] === 'x' && (turn || bar > 3 || S1.hard)) { hat(t, .15 * v); drum(t, .16 * v); } if (S1.h[q] === 'x' || hot) hat(t, (q % 2 ? .026 : .042) * v); if (hot && q % 2) drum(t, .16); }
    if (S1.arp && (turn % 2 || hot)) note(hz(root + 24 + ch[[0, 1, 2, 1][beat % 4]]), t, sp * 1.1, hot ? .034 : .022, 'square', hot ? 1900 : 1200, .006, q % 2 ? .4 : -.4);
    // the tune rests every third time round, so it never nags
    const k = S1.t[bar % S1.t.length][q]; if (k !== '.' && turn % 3 !== 2) { const f = hz(root + (S1.r > 49 ? 12 : 24) + S1.s[+k]), long = S1.pluck ? .7 : loud ? .34 : 1.7; note(f, t, long, loud ? .046 : .06, loud ? 'square' : S1.pluck ? 'triangle' : 'sine', loud ? 1500 : 3000, S1.pluck ? .004 : .01, R() * .5 - .25); if (!loud) note(f * 2, t, S1.bell ? 2.2 : .7, S1.bell ? .026 : .017, 'sine', 5000, .004, R() - .5); }
    beat++;
  }
  // a race gets hotter on the last lap and while you boost
  function heat() { try { const W = RACE.W, c = RACE.me(); return c && !c.fin && (c.burn > .3 || W.laps > 1 && c.lap >= W.laps - 1); } catch { return false; } }
  setInterval(() => {
    try { const want = document.hidden || !opt.mus ? 0 : opt.mus / 10 * (TUT ? .35 : bagOpen ? .7 : 1); if (!bus) { if (!want || !(navigator.userActivation || {}).hasBeenActive) return; begin(); } if (ac.state === 'suspended' && want) ac.resume(); if (want !== vol) { vol = want; bus.gain.setTargetAtTime(want, ac.currentTime, .5); } if (!want) { next = 0; return; }
      const t = ac.currentTime; if (next < t) next = t + .08; const m = pickMood(); if (m !== mood && (t - last > 5 || LOUD[m] || !mood || mood === 'menu')) swap(m, t); else if (beat >= song.t.length * 8 * (song.t.length > 6 ? 6 : 8) && beat % 8 === 0) swap(mood, t);
      while (next < t + .45) { const sp = 30 / song.b; step(next, sp); next += sp; } } catch (e) { MUSIC.err = e.message; }
  }, 130);
  return { err: '', SONG, get mood() { return mood; }, get no() { return no; }, get tap() { return bus; }, get beat() { return beat; }, get bus() { return bus; } };
})();

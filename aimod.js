// "Ask AI" in the Mods menu. The AI only fills in the same settings the sliders do, and cleanMod checks every one of
// them, so an answer can never put program code into the game. On claude.ai it asks Claude with the player's own
// account. Anywhere else the player copies the question to an AI they already use and pastes the answer back.
const AIM = (() => {
  let ask = null, busy = null, idea = ''; const ready = window.claude && claude.use ? claude.use('sample').then(s => { ask = s; if (shopTab === 'ai' && !$('shop').hidden) drawShop(); if (modTab === 'ai' && !$('mods').hidden) drawMods(); }).catch(() => {}) : null;
  const list = a => a.map((n, i) => `${i} ${n}`).join(', ');
  const question = (want, now) => `You design mods for Lumengrove, an original block-building adventure game. Turn the player's idea into ONE mod and answer with only a JSON object, no other words.

Shape: {"n": mod name up to 30 letters, "about": one friendly sentence up to 140 letters, "snd": SOUND for the whole mod, "items": [up to 8 things], "rules": {only the ones you want to change}}
A weapon: {"t":"w","n":name up to 24 letters,"s":type number,"d":damage 1-40,"v":speed 0.5-2.5,"z":size 0.6-1.8,"fx":hit effect number,"c":[main colour, glow colour, handle colour] as "#rrggbb","cost":0 cheap, 1 fair, 2 hard,"snd":SOUND when it is used}
Weapon types: ${list(STYLES.map(s => s[0]))}. Hit effects: ${list(EFFECTS)}.
A vehicle: {"t":"v","n":name,"k":type number,"sp":top speed 5-30,"j":hop 0-3,"z":size 0.6-1.5,"c":[body, trim, light],"cost":0-2,"snd":SOUND of its horn}
Vehicle types: ${list(RIDES)}.
SOUND is {"w":wave ${list(WAVES)},"f":start pitch 40-3000,"to":end pitch 40-3000,"d":seconds 0.05-1.5,"n":hiss 0-1,"r":repeats 1-6,"v":wobble 0-40}. Always give the mod and every thing its own SOUND that fits its look, size and effect: big and heavy is low and long, small and quick is high and short, ice is high and soft, fire and wind have much hiss, lightning is buzzy with wobble. If the player says how it should sound, follow that closely.
World rules, 1 is normal: ${Object.entries(RULES).map(([k, r]) => `"${k}" ${r[0]} ${r[1]}-${r[2]}`).join(', ')}. "morph":1 lets players take the shape of bosses they beat.

Make 1 to 4 things unless the player asks for more. Usual damage is 5 to 20. Use plain words and good-looking colours that fit together. Names must be your own: if the idea uses a character, brand or item from another game, film or show, make an original thing with the same feeling and a new name. Keep names and text fine for children. If part of the idea is not possible here, get as close as you can and say so in "about".${now ? `\n\nThis is the mod the player has now. Change it as they ask and keep the rest:\n${JSON.stringify({ n: now.n, about: now.about, snd: now.snd, items: now.items, rules: now.rules })}` : ''}

The player's idea: ${JSON.stringify(want)}`;
  // the same question in about a third of the words, for chats that only take short messages
  const brief = want => `Design ONE mod for my block game from my idea at the end. Answer with only JSON on one line, 1 to 4 things:
{"n":"name","about":"one sentence","items":[THINGS],"rules":{}}
Weapon: {"t":"w","n":"name","s":type,"d":damage 5-20,"v":speed 0.5-2.5,"z":size 0.6-1.8,"fx":effect,"c":["#main","#glow","#handle"],"cost":0-2,"snd":SOUND}
s: ${list(STYLES.map(s => s[0]))}. fx: ${list(EFFECTS)}.
Vehicle: {"t":"v","n":"name","k":type,"sp":speed 5-30,"j":hop 0-3,"z":size 0.6-1.5,"c":["#body","#trim","#light"],"cost":0-2,"snd":SOUND}
k: ${list(RIDES)}.
SOUND: {"w":wave 0-3,"f":start pitch 40-3000,"to":end pitch,"d":seconds 0.05-1.5,"n":hiss 0-1,"r":repeats 1-6,"v":wobble 0-40}
rules, 1 is normal: ${Object.entries(RULES).map(([k, r]) => `${k} ${r[1]}-${r[2]}`).join(', ')}.
Use names of your own, not from other games or films, and keep it fine for children.
My idea: ${JSON.stringify(want)}`;
  // reads an answer even if it has small slips (curly quotes, spare commas, notes) or stops early: what is whole is kept
  function loose(t) {
    let i = t.indexOf('{'), cut = false; if (i < 0) return null; const Q = { '"': '"', "'": "'", '\u201c': '\u201d', '\u201d': '\u201d', '\u201e': '\u201d', '\u2018': '\u2019' };
    const gap = () => { for (;;) { while (i < t.length && /[\s,\u200b\ufeff]/.test(t[i])) i++; if (t.startsWith('//', i)) { while (i < t.length && t[i] !== '\n') i++; } else if (t.startsWith('/*', i)) { const e = t.indexOf('*/', i); i = e < 0 ? t.length : e + 2; } else return; } };
    const str = () => { const end = Q[t[i++]]; let s = ''; while (i < t.length) { const c = t[i++]; if (c === '\\') { const n = t[i++]; if (n === 'u') { s += String.fromCharCode(parseInt(t.slice(i, i + 4), 16) || 32); i += 4; } else s += n === 'n' || n === 't' ? ' ' : n || ''; } else if (c === end || end === '\u201d' && c === '"') return s; else s += c; } cut = true; return s; };
    const val = deep => { gap(); if (i >= t.length || deep > 8) { cut = true; return undefined; } const c = t[i];
      if (c === '{') { i++; const o = {}; for (;;) { gap(); if (i >= t.length) { cut = true; return o; } if (t[i] === '}') { i++; return o; } let k; if (Q[t[i]]) k = str(); else { const m = /^[\w$]+/.exec(t.slice(i, i + 40)); if (!m) { i++; continue; } k = m[0]; i += k.length; } gap(); if (t[i] === ':') i++; else if (i >= t.length) { cut = true; return o; } const v = val(deep + 1); if (v !== undefined && k !== '__proto__') o[k] = v; } }
      if (c === '[') { i++; const a = []; for (;;) { gap(); if (i >= t.length) { cut = true; return a; } if (t[i] === ']') { i++; return a; } if (t[i] === '}') return a; const v = val(deep + 1); if (v !== undefined) a.push(v); } }
      if (Q[c]) return str(); const m = /^[^\s,\]}]+/.exec(t.slice(i, i + 60)); if (!m) { i++; return undefined; } i += m[0].length; return m[0] === 'true' ? true : m[0] === 'false' || m[0] === 'null' ? undefined : Number.isFinite(+m[0]) ? +m[0] : m[0]; };
    const o = val(0); if (o && !Array.isArray(o.items) && o.t) return { o: { n: o.n, items: [o] }, cut }; return { o, cut };
  }
  function take(o, base) {
    let cut = false;
    if (typeof o === 'string') { if (/^\s*(You design mods for Lumengrove|Design ONE mod for my block game)/.test(o)) throw Error('That is the question. Send it to the AI first, then paste what it answers here.'); const r = loose(o); if (!r) throw Error('There is no mod in that answer. Copy everything the AI said, then try again.'); o = r.o; cut = r.cut; const its = Array.isArray(o.items) ? o.items.filter(i => i && typeof i === 'object' && i.n && (i.t === 'w' || i.t === 'v')) : []; if (!its.length && !Object.keys(o.rules || {}).length) throw Error(cut ? 'The answer stopped before the first thing was finished. Ask again, or ask for fewer things.' : 'That answer had nothing to build. Try saying it another way.'); o = { ...o, items: its }; }
    const m = cleanMod({ ...o, id: base ? base.id : undefined, by: fair($('myName').value, OWN.real), own: true }); if (!m.items.length && !Object.keys(m.rules).length) throw Error('That answer was empty. Try saying it another way.');
    wip = m; pick1 = m.items.length ? 0 : -1; modTab = 'make'; drawMods(); say((cut ? 'The AI stopped early, so this has the parts it finished. ' : '') + `Here is ${m.n}. Change anything you like, then press Save and use.`); sound('make');
  }
  async function go(change) {
    if (busy) return; const want = idea.trim().slice(0, 2000); if (want.length < 3) return say('Tell it what you want first.'); const base = change ? wip : null; busy = new AbortController(); drawMods(); say('Making your mod...');
    try { const r = await ask(question(want, base), { signal: busy.signal }); busy = null; take(r.text, base); }
    catch (e) { busy = null; const c = e && e.code; if (c && e.text && e.name !== 'AbortError') try { return take(e.text, base); } catch { } if (c === 'not_granted') ask = null; drawMods(); say(c === 'not_granted' ? 'The game was not allowed to ask Claude. You can still use the copy and paste way below.' : c === 'rate_limited' ? 'You have asked a lot just now. Wait a while and try again.' : e && e.name === 'AbortError' ? 'Stopped.' : c ? 'That did not work this time. Try again.' : e.message || 'That did not work this time. Try again.'); }
  }
  function draw(box) {
    const t = el('textarea'); t.maxLength = 2000; t.rows = 4; t.value = idea; t.placeholder = 'A frozen hammer that explodes with a deep, icy boom'; t.setAttribute('aria-label', 'Your idea'); t.oninput = () => { idea = t.value; };
    const out = [el('h3', '', 'What should your mod be?'), t, el('div', 'row', null, ...['A lava sword and a flying machine', 'Moon gravity and giant ice weapons', 'A tiny kart with a silly squeaky horn'].map(q => btn(q, () => { idea = q; t.value = q; }))) ];
    if (ask) { const a = btn(busy ? 'Making it...' : 'Make my mod', () => go(false), 'save'), l = [a]; a.disabled = !!busy; if (busy) l.push(btn('Stop', () => busy && busy.abort())); else if (wip) l.push(btn('Change ' + (wip.n || 'my mod'), () => go(true))); out.push(el('div', 'row', null, ...l), el('p', 'fine', 'This asks Claude with your own account, so it counts toward your usage.')); }
    else {
      const p = el('textarea'); p.rows = 3; p.placeholder = 'Paste the answer here'; p.setAttribute('aria-label', "The AI's answer");
      out.push(el('p', '', '1. Copy the question. 2. Paste it into any AI chat you use. 3. Paste what it says below.'), el('div', 'row', null, btn('Copy the question', () => { if (idea.trim().length < 3) return say('Tell it what you want first.'); const q = brief(idea.trim()); navigator.clipboard.writeText(q).then(() => say('Copied. Paste it into an AI chat.'), () => { p.value = q; p.focus(); p.select(); say('Copy the question from the box below, then replace it with the answer.'); }); }, 'save')), p, el('div', 'row', null, btn('Make the mod', () => { try { take(p.value, null); } catch (e) { say(e.message); } })));
      if (!window.claude) { const a = el('a', '', 'Lumengrove beta on Claude'); a.href = 'https://claude.ai/artifact/H8JTjeCUCXAS2qcYYEfm1w'; a.target = '_blank'; a.rel = 'noopener'; const q = el('p', 'fine', 'The one-button way is in the '); q.append(a, '. Make it there, press Copy code under My mods, and paste the code here.'); out.push(q); }
    }
    box.replaceChildren(...out);
  }
  return { draw, take, question, ready, loose, asker: () => ask };
})();

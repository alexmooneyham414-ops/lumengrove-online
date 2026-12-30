// "Ask AI" in the Mods menu. The AI only fills in the same settings the sliders do, and cleanMod checks every one of
// them, so an answer can never put program code into the game. On claude.ai it asks Claude with the player's own
// account. Anywhere else the player copies the question to an AI they already use and pastes the answer back.
const AIM = (() => {
  let ask = null, busy = null, idea = ''; const ready = window.claude && claude.use ? claude.use('sample').then(s => { ask = s; if (modTab === 'ai' && !$('mods').hidden) drawMods(); }).catch(() => {}) : null;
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
  function take(o, base) {
    if (typeof o === 'string') { const a = o.indexOf('{'), b = o.lastIndexOf('}'); if (a < 0 || b < a) throw Error('There is no mod in that answer. Ask the AI again and copy all of what it says.'); try { o = JSON.parse(o.slice(a, b + 1)); } catch { throw Error('That answer is cut off or broken. Copy all of it, or ask again.'); } }
    const m = cleanMod({ ...o, id: base ? base.id : undefined, by: fair($('myName').value, OWN.is), own: true }); if (!m.items.length && !Object.keys(m.rules).length) throw Error('That answer was empty. Try saying it another way.');
    wip = m; pick1 = m.items.length ? 0 : -1; modTab = 'make'; drawMods(); say(`Here is ${m.n}. Change anything you like, then press Save and use.`); sound('make');
  }
  async function go(change) {
    if (busy) return; const want = idea.trim().slice(0, 500); if (want.length < 3) return say('Tell it what you want first.'); const base = change ? wip : null; busy = new AbortController(); drawMods(); say('Making your mod...');
    try { const o = await ask.json(question(want, base), { signal: busy.signal }); busy = null; take(o, base); }
    catch (e) { busy = null; const c = e && e.code; if (c === 'not_granted') ask = null; drawMods(); say(c === 'not_granted' ? 'The game was not allowed to ask Claude. You can still use the copy and paste way below.' : c === 'rate_limited' ? 'You have asked a lot just now. Wait a while and try again.' : e && e.name === 'AbortError' ? 'Stopped.' : c ? 'That did not work this time. Try again.' : e.message || 'That did not work this time. Try again.'); }
  }
  function draw(box) {
    const t = el('textarea'); t.maxLength = 500; t.rows = 3; t.value = idea; t.placeholder = 'A frozen hammer that explodes with a deep, icy boom'; t.setAttribute('aria-label', 'Your idea'); t.oninput = () => { idea = t.value; };
    const out = [el('h3', '', 'What should your mod be?'), t, el('div', 'row', null, ...['A lava sword and a flying machine', 'Moon gravity and giant ice weapons', 'A tiny kart with a silly squeaky horn'].map(q => btn(q, () => { idea = q; t.value = q; }))) ];
    if (ask) { const a = btn(busy ? 'Making it...' : 'Make my mod', () => go(false), 'save'), l = [a]; a.disabled = !!busy; if (busy) l.push(btn('Stop', () => busy && busy.abort())); else if (wip) l.push(btn('Change ' + (wip.n || 'my mod'), () => go(true))); out.push(el('div', 'row', null, ...l), el('p', 'fine', 'This asks Claude with your own account, so it counts toward your usage.')); }
    else {
      const p = el('textarea'); p.rows = 3; p.placeholder = 'Paste the answer here'; p.setAttribute('aria-label', "The AI's answer");
      out.push(el('p', '', '1. Copy the question. 2. Paste it into any AI chat you use. 3. Paste what it says below.'), el('div', 'row', null, btn('Copy the question', () => { if (idea.trim().length < 3) return say('Tell it what you want first.'); const q = question(idea.trim(), null); navigator.clipboard.writeText(q).then(() => say('Copied. Paste it into an AI chat.'), () => { p.value = q; p.focus(); p.select(); say('Copy the question from the box below, then replace it with the answer.'); }); }, 'save')), p, el('div', 'row', null, btn('Make the mod', () => { try { take(p.value, null); } catch (e) { say(e.message); } })));
      if (!window.claude) { const a = el('a', '', 'Lumengrove beta on Claude'); a.href = 'https://claude.ai/artifact/H8JTjeCUCXAS2qcYYEfm1w'; a.target = '_blank'; a.rel = 'noopener'; const q = el('p', 'fine', 'The one-button way is in the '); q.append(a, '. Make it there, press Copy code under My mods, and paste the code here.'); out.push(q); }
    }
    box.replaceChildren(...out);
  }
  return { draw, take, question, ready };
})();

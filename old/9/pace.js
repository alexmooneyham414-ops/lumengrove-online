// Why is it stuck at 30? When the frame rate sits on one number, the game stops drawing for a blink and only listens to the
// screen's own beat. If the beat itself is slow, the browser or the computer is holding it back and lower graphics cannot help.
const PACE = { lock: 0, on: null, t: 0, again: 0, said: 0, ask: null };
PACE.beat = g => { const o = PACE.on; if (!o) return false; if (g > 0 && g < 200) o.push(g); if (o.length >= 14 || (PACE.wait = (PACE.wait || 0) + 1) > 40) { PACE.on = null; PACE.wait = 0; const s = o.slice(3).sort((a, b) => a - b), ms = s[s.length >> 1] || 16; PACE.done(ms); } return true; };
PACE.start = ask => { if (PACE.on) return; PACE.ask = ask || null; PACE.was = 1000 / stats.ms; PACE.on = []; PACE.wait = 0; };
PACE.done = ms => {
  const hz = Math.round(1000 / ms), held = hz < 46, ask = PACE.ask; PACE.ask = null; PACE.again = now + 90;
  if (held) { if (!PACE.lock && (lowered || scale < 1)) { lowered = 0; cfg = { ...opt }; scale = ceilS = 1; applyGfx(); } PACE.lock = hz; } else PACE.lock = 0;
  const fix = `Your browser is only letting the game draw ${hz} times a second. Turn off battery saver or energy saver, in the browser and on the computer, and plug in the charger.`;
  if (ask) return ask(held ? fix : opt.cap !== 'screen' && opt.cap !== 'max' && opt.cap < 50 ? `The frame rate limit is set to ${opt.cap}. Change it to Match my screen.` : PACE.was < hz * .8 ? `Your screen can do about ${hz}, and the game reaches ${Math.round(PACE.was)}. The graphics are too heavy for this computer, so pick a lower preset above.` : `All good. Your screen does about ${hz} and the game keeps up.`, held ? 0 : opt.cap < 50 ? 1 : PACE.was < hz * .8 ? 2 : 0);
  if (held && !PACE.said) { PACE.said = 1; toast(fix, 9); }
};
setInterval(() => {      // a quiet look twice a second
  if (!started || !playing || document.hidden || !idle || PACE.on) { PACE.t = 0; return; } const f = 1000 / stats.ms; if (PACE.lock && f > PACE.lock * 1.25) PACE.lock = 0;
  if (opt.cap < 50 || opt.goalFps < 50 || cfg.rt || PACE.lock || now < PACE.again) { PACE.t = 0; return; } PACE.t = f > 26 && f < 33 ? PACE.t + .5 : 0; if (PACE.t > 4) { PACE.t = 0; PACE.start(); }
}, 500);
{ const d0 = drawSettings; drawSettings = function () { d0(); if (setTab !== 'Graphics') return; const say = el('small', '', PACE.lock ? `Right now your browser is holding it at ${PACE.lock}.` : 'Finds out what is holding the frame rate back.'), b = el('button', '', 'Check my frame rate'), l = el('div', 'paceR', null, b, say); b.type = 'button'; say.setAttribute('role', 'status');
  b.onclick = () => { say.textContent = 'Checking...'; b.disabled = true; PACE.start((t, k) => { b.disabled = false; say.textContent = t; if (k) { const f = el('button', 'save', k === 1 ? 'Match my screen' : 'Use a lighter preset'); f.type = 'button'; f.onclick = () => { if (k === 1) { opt.cap = 'screen'; useOpt(false); } else usePreset(ORDER[Math.max(0, ORDER.indexOf(base()) - 1)]); drawSettings(); }; l.append(f); } }); }; $('setBody').prepend(l); }; }

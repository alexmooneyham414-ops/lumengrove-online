// The Common Sense update, first half. This file loads before the game, so these keys are asked first.
// Tab: back out of whatever is open, or open and close the menu. F1 controls, F2 settings, F4 map.
const SENSE = { back: '', tip: false };
addEventListener('keydown', e => {
  if (!e.isTrusted && !window.SENSETEST || e.altKey || e.ctrlKey || e.metaKey || window.RACING || typeof S === 'undefined' || !S) return;
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || ''), shown = [...document.querySelectorAll('.over,#vers')].filter(x => !x.hidden && x.getClientRects().length), stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  const f1 = e.code === 'F1' || e.code === 'Slash', f2 = e.code === 'F2' || e.code === 'Comma';
  if (e.code === 'Tab') {
    if (e.shiftKey || typing || typeof DEAD !== 'undefined' && DEAD.on) return; if (!started && !shown.length) return;   // Shift and Tab still walks through the buttons
    stop(); if (e.repeat) return;
    if (shown.length) { const top = shown[shown.length - 1]; (top.id === 'vers' ? top : document.body).dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true, cancelable: true })); }
    else if (playing) pause(); else play(S.mode);
  } else if (!typing && (f1 || f2) && (playing || !$('set').hidden || !$('keys').hidden || /^F/.test(e.code))) {
    if (typeof DEAD !== 'undefined' && DEAD.on) return; stop(); if (e.repeat) return; const id = f1 ? 'keys' : 'set'; if (!$(id).hidden) return $(id + 'X').click(); if (shown.length) return;
    if (playing) { pause(); SENSE.back = id; } $(id === 'keys' ? 'openKeys' : 'openSet').click();
  }
}, true);

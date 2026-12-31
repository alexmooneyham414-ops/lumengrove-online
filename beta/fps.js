// One frame counter for every mode: the world, the garage, races and the Sandbox. Each of them calls FPS.tick() once per
// picture it really draws, so the number stays honest when a frame limit is on
const FPS = (() => {
  const box = document.createElement('div'); box.id = 'fpsAll'; box.setAttribute('aria-hidden', 'true'); box.hidden = true; let n = 0, t0 = 0, seen = 0, now1 = 0;
  const put = () => { document.body ? document.body.append(box) : addEventListener('DOMContentLoaded', () => document.body.append(box)); }; put();
  const show = () => { box.hidden = !opt.fps || !now1; };
  function tick() { const t = performance.now(); if (!n || t - seen > 900) { n = 1; t0 = seen = t; return; } n++; seen = t; if (t - t0 < 500) return; now1 = Math.round((n - 1) * 1000 / (t - t0)); n = 1; t0 = t; const s = now1 + ' FPS'; if (box.textContent !== s) box.textContent = s; show(); }
  // nothing is being drawn: a paused game has no frame rate
  setInterval(() => { if (now1 && performance.now() - seen > 1500) { now1 = 0; n = 0; show(); } }, 700);
  return { tick, show, get v() { return now1; } };
})();

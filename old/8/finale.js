// The finish: when somebody falls their light lifts out, winds upward and streams into whoever won.
let stopT = 0; const FIN = { n: 0, t: 0 };
function finale(p, H, W, c, big, mine, what) {
  // the light is a deep version of its own colour, with a second warmer one mixed in
  { const hi = Math.max(...c), lo = Math.min(...c); c = c.map(v => ((v - lo) / Math.max(.12, hi - lo) * .88 + .12) * .9); } const c2 = [1, .56, .13];
  const k = fxK(); if (k > 0) fx.push({ k: 'lift', p: [p[0], p[1], p[2]], H, W, t: 0, l: big ? 2.3 : 1.3, c, c2, n: Math.round((big ? 84 : 46) * Math.min(1.3, .35 + k)), mine, big, sd: Math.random() * 6.283 });
  if (mine) { FIN.n = now - FIN.t < 6 ? FIN.n + 1 : 1; FIN.t = now; if (!NET && !still1()) stopT = Math.max(stopT, big ? .42 : .11); const e = $('fell'); e.replaceChildren(el('b', '', what + ' down'), FIN.n > 1 ? el('span', '', FIN.n + ' in a row') : ''); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
  SFX.finish(p, big, mine ? FIN.n : 1);
}
const still1 = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function drawLift(f, q) {
  const e = f.t / f.l, T = [P.pos[0], P.pos[1] + 1.05, P.pos[2]], ez = x => x * x * (3 - 2 * x), N = [0, 0, 0, 0];
  // a thin ring of light runs out along the ground
  if (q < .5) { const u = q * 2, R = f.W * .6 + (f.big ? 7 : 2.4) * (1 - (1 - u) ** 3), w = (f.big ? .16 : .085) * (1 - u), n = f.big ? 44 : 26; for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283; seg([f.p[0] + Math.cos(a) * R, f.p[1] + .07, f.p[2] + Math.sin(a) * R], [f.p[0] + Math.cos(b) * R, f.p[1] + .07, f.p[2] + Math.sin(b) * R], w, f.c, .9 * (1 - u) + .2); } }
  // sparks of light wind up out of the body, gather above it, and then come to you
  for (let i = 0; i < f.n; i++) { const s = i / f.n, a = f.sd + s * 12.57 + q * (4.5 + s * 2), up = ez(clamp(q * 1.9 - s * .5, 0, 1)), go = f.mine ? ez(clamp((q - .42 - s * .2) / .36, 0, 1)) : 0, R = f.W * (1.15 - .5 * up) + .12 + .12 * Math.sin(s * 40), y = f.p[1] + s * f.H * .85 * (1 - up) + up * (f.H * .78 + .1 + Math.sin(a * 2 + s * 9) * .16), o = [f.p[0] + Math.cos(a) * R, y, f.p[2] + Math.sin(a) * R];
    const pt = g => o.map((v, j) => mix(v, T[j], g) + (j === 1 ? Math.sin(g * 3.1416) * .7 : 0)), z = (f.big ? .2 : .1) * (.6 + .8 * hsh(i, 5)) * Math.min(1, q * 9) * (f.mine ? Math.max(0, 1 - go * 1.12) : 1 - ez(clamp((q - .5) * 2, 0, 1))); if (z <= .002) continue; const h = pt(go), c = i % 4 ? f.c : f.c2; box(h, a * 2, [0, 0, 0], [z, z, z], c, 1.35, N, a); if (go > .03 && go < .8) seg(h, pt(Math.max(0, go - .07)), z * .4, c, .8); else if (up > .02 && up < .98) { let l = h; for (let j = 1; j < 5; j++) { const b = a - j * .17, g = [f.p[0] + Math.cos(b) * R, h[1] - j * .045, f.p[2] + Math.sin(b) * R]; seg(l, g, z * (.62 - j * .11), c, 1.1); l = g; } } }
  // a big one also sends up a column
  if (f.big && q < .55) { const u = q / .55, w = .28 * Math.sin(u * 3.1416) ** .6; for (let i = 0; i < 3; i++) { const a = i * 2.094 + q * 5, r = f.W * .5 * (1 - u * .6); seg([f.p[0] + Math.cos(a) * r, f.p[1], f.p[2] + Math.sin(a) * r], [f.p[0] + Math.cos(a + 1) * r * .3, f.p[1] + 6 + 16 * u, f.p[2] + Math.sin(a + 1) * r * .3], w * .35, f.c, .9); } }
}

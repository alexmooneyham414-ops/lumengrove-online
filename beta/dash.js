// A dash that swells and lets go, in place of one sudden shove.
const DASH = { t: 1, a: [0, 0], k: 0 };
function startDash(a) { DASH.t = 0; DASH.a = a; P.inv = .35; P.dash = .9; sound('swish'); }
function stepDash() {
  if (DASH.t >= 1) { DASH.k = Math.max(0, DASH.k - dt * 5); return; } const t0 = DASH.t; DASH.t = Math.min(1, t0 + dt / .34); if (P.ride || P.onPet || P.hook) { DASH.t = 1; return; }
  const q = (t0 + DASH.t) / 2, s = Math.sin(Math.PI * q ** .62) ** 1.25; DASH.k = s; const v = 23 * s, has = P.vel[0] * DASH.a[0] + P.vel[2] * DASH.a[1]; if (v > has) { P.vel[0] += DASH.a[0] * (v - has); P.vel[2] += DASH.a[1] * (v - has); }
  if (q > .7 && has > v) { const c = Math.exp(-dt * 9); P.vel[0] *= c; P.vel[2] *= c; }
  if (cfg.parts && Math.random() < dt * 46) { const r = Math.random() * 6.283; sparks.push({ p: [P.pos[0] - DASH.a[0] * .4 + Math.cos(r) * .35, P.pos[1] + .2 + Math.random() * 1.3, P.pos[2] - DASH.a[1] * .4 + Math.sin(r) * .35], v: [-DASH.a[0] * 1.5, .2, -DASH.a[1] * 1.5], s: .03 + Math.random() * .04, l: .45, c: [1, .74, .4], g: .7, L: [0, 0, 0, 0], w: 0 }); }
}

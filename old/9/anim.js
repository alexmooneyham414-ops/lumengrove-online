// How bodies move: the arm in first person, the walk, landings, and climbing in and out of things. All of it is worked out as you go.
const ANI = { e: 0, es: 0, eq: 0, id: -1, y: 0, vy: 0, x: 0, vx: 0, run: 0, lean: 0, bank: 0, duck: 0, ride: 0, pet: 0, from: null, out: 0, off: 0, grow: 1, last: null, pf: 0, was: 0, wpet: false, breath: 0 };
const ease3 = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, near1 = (a, b, k) => a + (b - a) * (1 - Math.exp(-dt * k));
// a hit in four parts: draw back a little, snap through, hang for a moment, settle
const swingAt = q => q >= 1 ? 0 : q < .1 ? -.14 * ease3(q / .1) : q < .34 ? -.14 + 1.2 * ease3((q - .1) / .24) : q < .46 ? 1.06 - .06 * ease3((q - .34) / .12) : 1 - ease3((q - .46) / .54);
function stepAnim() {
  if (!S) return; const g = P.ground && !P.fly, v = Math.hypot(P.vel[0], P.vel[2]), id = S.bar[sel];
  const p = mining ? chop : P.swing, t = p > 0 ? swingAt(1 - p) : 0, f = P.flip || 1; ANI.e = near1(ANI.e, t, 34); ANI.es = near1(ANI.es, t * f, 34);
  if (id !== ANI.id) { if (ANI.id >= 0) ANI.eq = 1; ANI.id = id; } ANI.eq = Math.max(0, ANI.eq - dt * 4.2);
  // the hands hang on a soft spring, so they lag behind jumps, landings and sudden turns
  const h = Math.min(dt, .033), ty = P.fly ? 0 : -DASH.k * .07 + clamp(-P.vel[1] * .008, -.05, .07) * (g ? 0 : 1) - (P.dip || 0) * .32, side = P.vel[0] * Math.cos(P.yaw) - P.vel[2] * Math.sin(P.yaw), tx = clamp(-side * .006, -.035, .035);
  ANI.vy += ((ty - ANI.y) * 150 - ANI.vy * 17) * h; ANI.y += ANI.vy * h; ANI.vx += ((tx - ANI.x) * 110 - ANI.vx * 17) * h; ANI.x += ANI.vx * h;
  ANI.run = near1(ANI.run, g && v > 5.4 && !P.ride && !P.onPet && !mining && P.swing <= 0 && !draw ? 1 : 0, 7);
  // the body leans into speed and banks into turns
  const face = P.face || 0, turn = Math.atan2(Math.sin(face - ANI.pf), Math.cos(face - ANI.pf)) / Math.max(dt, .004); ANI.pf = face; ANI.lean = near1(ANI.lean, P.ride || P.onPet ? 0 : P.fly ? clamp(v * .035, 0, .9) : clamp(v / 6.8, 0, 1.3) * .13 + DASH.k * .3, 9); ANI.bank = near1(ANI.bank, clamp(turn * .03 * Math.min(1, v / 4), -.14, .14), 6);
  ANI.duck = near1(ANI.duck, clamp((P.dip || 0) * 2.6, 0, .9), 22);
  // getting on, getting off
  const on = P.ride ? 1 : 0; if (on !== ANI.was) { ANI.was = on; if (on) { ANI.from = [P.pos[0] + Math.cos(P.yaw) * 1.25, P.pos[1], P.pos[2] - Math.sin(P.yaw) * 1.25]; ANI.ride = 0; ANI.grow = 0; } else if (!P.wet) { P.vel[1] = Math.max(P.vel[1], 4.6); P.vel[0] += Math.cos(P.yaw) * 3.4; P.vel[2] -= Math.sin(P.yaw) * 3.4; } }
  if (!!P.onPet !== ANI.wpet) { ANI.wpet = !!P.onPet; if (P.onPet) { ANI.from = [P.pos[0] + Math.cos(P.yaw) * .9, P.pos[1], P.pos[2] - Math.sin(P.yaw) * .9]; ANI.ride = 0; } else { P.vel[1] = Math.max(P.vel[1], 4); ANI.lift = 1; } }
  if (P.ride || P.onPet) ANI.ride = Math.min(1, ANI.ride + dt / .55); ANI.grow = Math.min(1, ANI.grow + dt / .32); ANI.pet = near1(ANI.pet, P.onPet ? 1 : 0, 9);
  // a jump to somewhere far away closes and opens like an eye
  if (ANI.last && ANI.sv === S && Math.hypot(P.pos[0] - ANI.last[0], P.pos[2] - ANI.last[2]) > 26 && !document.hidden) veil(); ANI.last = [...P.pos]; ANI.sv = S;
}
function veil() { const b = $('veil'); b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); }
// where the rider's body is while climbing in: up from beside it, over the edge and down into the seat
function boarded(seat) { const q = ANI.ride; if (q >= 1 || !ANI.from) return seat; const t = ease3(q), a = ANI.from; return [mix(a[0], seat[0], t), mix(a[1], seat[1], ease3(q * 1.5)) + Math.sin(Math.PI * q) * .42, mix(a[2], seat[2], t)]; }
const sitting = () => P.ride && BLOCKS[P.ride].ride.k === 1 ? 0 : P.ride || P.onPet ? ease3((ANI.ride - .4) / .6) : 0, popped = () => { const t = ANI.grow; return t >= 1 ? 1 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; };

// How the creatures of the dark, and the ones of the day, think. They notice you by sight, call the others, come from two
// sides, step back after a bite and run off when they are nearly beaten.
const CALLS2 = 9;
function notice(m, D, d) {
  if (m.raid || m.tough && !m.pack || m.show) return true; m.hunt = (m.hunt || 0) - dt;
  if ((m.look = (m.look || 0) - dt) < 0) {
    m.look = .3 + Math.random() * .2; const dx = PREY.pos[0] - m.p[0], dz = PREY.pos[2] - m.p[2], front = (Math.sin(m.yaw) * dx + Math.cos(m.yaw) * dz) / (d || 1) > -.25, on = m.hunt > 0;
    if ((m.flash > 0 || m.pack || d < (D.hide ? 7.5 : 8) || (on || front && !D.hide) && sight(mid(m), PREY === P ? eyeP : [PREY.pos[0], PREY.pos[1] + 1.6, PREY.pos[2]]))) { if (!on) for (const o of mobs) if (o !== m && MOBS[o.k].foe && !MOBS[o.k].hide && !(o.hunt > 0) && Math.hypot(o.p[0] - m.p[0], o.p[2] - m.p[2]) < CALLS2) o.hunt = 4; m.hunt = 6; }
  }
  return m.hunt > 0;
}
// nearly beaten: run for a moment, once. Quick ones also hop back after they bite
const shy = (m, D, d) => { if (m.tough || D.boss || D.mini || D.fly || D.shot) return false; if (!m.ran && m.hp < D.hp * .3) { m.ran = 1; m.run = m.t + 2.4; } return m.run > m.t || D.leap && d < 3.6 && (m.cd || 0) - m.t > .9; };
// with company, half go left and half go right. Clever ones step aside when you swing
function flank(m, D, d) {
  if (D.fly || D.keep || D.boss || d > 9) return 0; if (d < 3.8 && P.swing > .7 && PREY === P && m.t > (m.dg || 0) && (m.k === 'hound' || m.k === 'bram' || m.k === 'snuff' || m.k === 'bone')) { m.dg = m.t + 1.6; if (Math.random() < .4) m.dodge = .28; }
  if (d < 2.4) return 0; for (const o of mobs) if (o !== m && MOBS[o.k].foe && !o.dead && Math.hypot(o.p[0] - m.p[0], o.p[2] - m.p[2]) < 4) return D.sp * .6 * (m.id & 1 ? 1 : -1); return 0;
}
// ---------- who comes, when, and how often ----------
// Always out of sight first: at least 24 steps away. A few at a time, and long quiet stretches in between.
const DAYK = bio => roll([['bram', 3], ['kite', 2.2], ['pinch', bio === 2 || bio === 9 || bio === 12 ? 3 : 1.4], ['clod', bio === 2 || bio === 5 || bio === 10 ? 3 : 1.6]]), RATE = { night: [0, 34, 21, 12], cave: [0, 38, 27, 16], day: [0, 80, 48, 28] }, MANY = { night: [0, 2, 4, 6], cave: [0, 1, 2, 3], day: [0, 1, 2, 3] };
function foeWant(night, here, cave) {
  if (S.mode !== 'wander' || !opt.foes || foeT > 0) return null; const n = foes().length; if (cave) return Math.max(here[1], here[2], here[3]) <= .22 && n < MANY.cave[opt.foes] ? 'cave' : night > .6 && n < MANY.night[opt.foes] ? 'night' : null;
  return night > .6 ? n < MANY.night[opt.foes] ? 'night' : null : night < .2 && here[0] > .5 && n < MANY.day[opt.foes] && ((S.kills || 0) > 0 || S.time > 1) && WXS.k !== 'storm' ? 'day' : null;
}
function foeCome(kind, x, y, z, bio) {
  foeT = RATE[kind][opt.foes] * (.7 + Math.random() * .6); const k = kind === 'day' ? DAYK(bio) : pickFoe(kind === 'cave', bio); summon(k, x, y, z); if (kind === 'night' && Math.random() < .3 && foes().length < MANY.night[opt.foes]) { const X = x + 1.8, Y = groundY(X, y + 2, z); if (Y !== null) summon(k, X, Y, z); }
}
// the Clodback curls up, waits a moment, and rolls straight at where you were
function rollStep(m, d, dx, dz) {
  if (m.roll > 0) { m.roll -= dt; m.spin1 = (m.spin1 || 0) + dt * 11; if (m.leapt && d < 1.35 && Math.abs(PREY.pos[1] - m.p[1]) < 1.6) { m.leapt = 0; hurtT(MOBS.clod.dm); knockT(dx, dz, 9); m.roll = 0; } if (m.roll <= 0) { m.leapt = 0; m.stun = 1.1; m.v[0] *= .2; m.v[2] *= .2; } return true; }
  if (m.curl > 0) { m.curl -= dt; m.v[0] = m.v[2] = 0; if (m.curl <= 0) { m.roll = 1.05; m.air = 1.05; m.leapt = 1; m.v = [dx / d * 9.5, 0, dz / d * 9.5]; sound('slam'); } return true; }
  if (d > 3.5 && d < 11 && (m.cd || 0) < m.t && !(m.stun > 0) && Math.abs(PREY.pos[1] - m.p[1]) < 2.5) { m.cd = m.t + 4.5; m.curl = .7; sound('chirp'); return true; } return false;
}

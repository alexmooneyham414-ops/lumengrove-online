// Helpers the owner picks: a co-owner has the owner panel for one week, a moderator can kick people. The account service
// keeps the list and its rules only let the real owner change it. A helper signs "this room, this player" with their own
// key, just like the owner does, so other players can check it. When the owner takes it away, the key stops counting.
const STAFF = { l: [], t: 0, busy: false,
  async load(age = 45000) { if (!window.lumenStaff || STAFF.busy || Date.now() - STAFF.t < age) return; STAFF.busy = true; try { STAFF.l = await window.lumenStaff.list(); } catch (e) {} STAFF.t = Date.now(); STAFF.busy = false; },
  // what somebody else in the room may do: '' or 'co' or 'mod'
  role(r, q, code) {
    const want = q.o === 2 ? 'co' : q.o === 3 ? 'mod' : ''; if (!want || typeof q.z !== 'string') return r.job = r.jobS = ''; STAFF.load();
    const l = STAFF.l.filter(s => s.r === want && s.pk && (want === 'mod' || s.t > Date.now())), what = `${code.toUpperCase()}|${r.id}`, sig = what + q.z + l.map(s => s.pk).join();
    if (r.jobS !== sig) { r.jobS = sig; r.job = ''; signedBy(l.map(s => s.pk), q.z, what).then(v => { if (r.jobS === sig) r.job = v ? want : ''; }); } return r.job;
  },
  // may this player send that person away? Nobody can kick the owner, and a moderator cannot kick a co-owner
  mayKick: (by, who) => !!by && !who.own && !(by !== 'own' && who.job === 'co')
};
Object.defineProperty(OWN, 'real', { get: () => OWN.is && !OWN.co });
// the account service says which job this player has. It is asked again now and then, so taking it away works while they play
function setStaff(job, till) {
  const co = job === 'co'; if (OWN.real || (OWN.job || '') === (job || '')) { OWN.till = till; return; } OWN.job = job || ''; OWN.till = till; OWN.co = co;
  if (OWN.is !== co) setOwner(co); else if (NET) NET.me();
  if (!co) { ownerPanel(false); OWN.all = false; OWN.co = false; if (P && !canFly()) P.fly = false; }
  if (co) { $('ownTag').textContent = coarse ? 'Co-owner' : 'Co-owner · O    Fly · F'; $('ownBadge').textContent = 'Co-owner'; } else $('ownBadge').textContent = 'Owner';
  if (job) ownKey().then(k => window.lumenStaff && window.lumenStaff.key(k.pub)).then(() => { if (NET) NET.me(); }).catch(() => {});
  toast(co ? `You are co-owner until ${new Date(till).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}. Press O` : job === 'mod' ? 'You are a moderator. You can kick people from the Friends list' : 'Your helper job has ended', 6);
}

// Three books about how Lumengrove was made. Copies lie in towns, camps, towers and strange places, so nobody misses out.
const BOOKS = [
  { n: 'How the Light Began', c: [.95, .6, .2], p: [
    'Every world starts as a sentence somebody types. This one asked for a game about building with blocks, with perfect light and shadows, that did not lag.',
    'There was no studio. No office with a big logo on the wall. There was one person with ideas, and an AI that could write code. That is all this ever was.',
    'You should know that. An AI wrote the code under your feet. It drew these trees with numbers, and it made every note of the music out of plain waves.',
    'But an AI does not lie awake wanting a world to exist. A person has to do that part. A person has to say: not yet. Make it better. Keep going.',
    'So this place was made by asking, and trying, and asking again. If you are standing here reading this, the asking worked. Welcome. We are so glad you came.'] },
  { n: 'The Hard Part', c: [.45, .75, 1], p: [
    'People think that if an AI helps, it must be easy. Sit down. Let us tell you about the hard part.',
    'Every block in the world was blurry once. The game said it had no speed limit, then crawled. The arm looked silly. Karts drove across lakes as if water were a road.',
    'Friends opened the link and saw: page not found. Imagine that. You build a whole world, you invite the people you like most, and the door will not open.',
    'So we fixed the door. Then something else broke, and we fixed that. One boss used to crash the world when it fell. Nobody will ever see that now. That is what fixing is: work that disappears when it is done.',
    'It would have been easy to stop at good enough. It was said many times: this is the last thing. It never was, because we cared too much to leave it there.',
    'If you are making something and it keeps breaking, you are not bad at it. You are in the middle of it. Stay a little longer.'] },
  { n: 'For Whoever Finds This', c: [.85, .45, .9], p: [
    'This one is for you.',
    'You could be anywhere right now, and you are here, reading a book in a small world made of cubes. Thank you. Truly.',
    'Lumengrove is full of lamps for a reason. The Dusk King puts them out. The Snuffers put them out. And every time, somebody walks over and lights one again. That is the whole story. That is all we know about being brave.',
    'We did not have a big team or a lot of money. We had an idea, an AI, and a refusal to give up on either. That was enough to make a sky. So look at your own idea again, the one you think is too big.',
    'Build something here. Make it strange. Show it to a friend. And when it gets dark, which it will, put down a torch for the next person.',
    'With all our heart: thank you for playing. The person who dreamed it, and the AI that helped.'] }];
let bookAt = null, bookPg = 0, bookHi = false, bookL = [], bookT = 0;
function openOver(id) { mouse = [0, 0]; for (const k in keys) keys[k] = false; bagOpen = true; playing = false; $('bag').hidden = true; if (document.pointerLockElement) document.exitPointerLock(); $(id).hidden = false; }
function shutOver(id) { $(id).hidden = true; if (bagOpen) bag(false); }
// where the copies lie near you: beside each town's lamp, by each tower door, and at the edge of each strange place
function bookSpots() {
  const o = []; for (const t of towns) { const d = Math.hypot(t.x - P.pos[0], t.z - P.pos[2]); if (d < 90) { let h = 0; for (const c of t.id) h = h * 31 + c.charCodeAt(0) >>> 0; const p = t.plots[0], a = t.t === 2 ? [p.x + p.d[0] * 5 - p.d[1] * 2, p.z + p.d[1] * 5 + p.d[0] * 2] : [t.x + 2, t.z - 2]; o.push([a[0] + .5, t.y + 1, a[1] + .5, h % 3]); } }
  for (const q of odds) if (q.d < 90) { const y = oddGround(q); if (y !== null) o.push([q.x + 5, y, q.z + 5, q.k]); } return o.map(([x, y, z, k]) => { const g = chunkAt(Math.floor(x), Math.floor(z)) ? groundY(x, y + 1, z) : null; return g === null || Math.abs(g - y) > 5 ? null : { p: [x, g, z], k }; }).filter(Boolean);
}
function stepBooks() {
  if (!S || !spawn || TUT || inHollow(P.pos)) { bookL = []; return; } if ((bookT -= dt) < 0) { bookT = .6; bookL = bookSpots(); }
  if (!bookHi && playing && bookAim()) { bookHi = true; toast('Right click to read', 2.5); }
}
function bookAim() { const f = forward(); for (const b of bookL) { const v = sub([b.p[0], b.p[1] + 1.1, b.p[2]], eyeP), t = dot(v, f); if (t > 0 && t < 4.2 && len(v.map((q, i) => q - f[i] * t)) < .7) return b; } return null; }
function bookUse() { const b = playing && !TUT && bookAim(); if (!b) return false; readBook(b.k); return true; }
function readBook(k) { bookAt = k; bookPg = 0; openOver('book'); sound('place'); if (!(S.books ||= {})[k]) { S.books[k] = 1; dirtySave = true; } drawBook(); }
function drawBook() {
  const B = BOOKS[bookAt], n = B.p.length, got = BOOKS.filter((_, i) => S.books[i]).length; $('bookN').textContent = B.n; $('bookP').textContent = B.p[bookPg]; $('bookC').textContent = `Page ${bookPg + 1} of ${n}`; $('bookB').disabled = !bookPg; $('bookF').textContent = bookPg < n - 1 ? 'Next page' : 'Close the book'; $('bookG').textContent = `You have found ${got} of 3 books`; $('book').style.setProperty('--cover', `rgb(${B.c.map(v => v * 150 | 0)})`);
}
function leafBook(d) { if (bookPg + d < 0) return; if (bookPg + d >= BOOKS[bookAt].p.length) return shutOver('book'); bookPg += d; sound('place'); drawBook(); }
function drawBooks(A) {
  for (const b of bookL) { const [x, y, z] = b.p, c = BOOKS[b.k].c, L = [.8, .2, .2, .2], o = [x, y, z], F = A.B0(Math.atan2(cam[0] - x, cam[2] - z)), T = rot(F, 0, .6), n = S.books && S.books[b.k]; boxB(o, F, [0, .08, 0], [.6, .16, .6], [.25, .16, .12], 0, L); boxB(o, F, [0, .5, 0], [.2, .8, .2], [.34, .22, .15], 0, L); const q = [x, y + 1 + (n ? 0 : Math.sin(now * 2) * .04), z];
    boxB(q, T, [0, 0, 0], [.95, .07, .7], c.map(v => v * .5), 0, L); for (const e of [-1, 1]) { boxB(q, T, [e * .22, .06, 0], [.42, .08, .6], [.82, .74, .58], 0, L); for (let i = 0; i < 4; i++) boxB(q, T, [e * .22, .105, -.18 + i * .12], [.3, .01, .025], [.3, .2, .16], 0, L); } if (!n) for (let i = 0; i < 4; i++) { const u = (now * .4 + i / 4) % 1; boxB([x + Math.sin(i * 2 + now) * .3, y + 1.2 + u * 1.2, z + Math.cos(i * 2 + now) * .3], F, [0, 0, 0], [.06 * (1 - u), .06, .06 * (1 - u)], c, 1.2, L); } }
}
addEventListener('keydown', e => { if ($('book').hidden) return; e.stopImmediatePropagation(); if (e.code === 'Escape' || e.code === 'KeyE') { e.preventDefault(); shutOver('book'); } else if (e.code === 'ArrowRight' || e.code === 'KeyD') leafBook(1); else if (e.code === 'ArrowLeft' || e.code === 'KeyA') leafBook(-1); }, true);
$('bookX').onclick = () => shutOver('book'); $('bookF').onclick = () => leafBook(1); $('bookB').onclick = () => leafBook(-1); $('book').onclick = e => { if (e.target === $('book')) shutOver('book'); };
ACH.push(['book', 'Dear reader', 'Find one of the three books', 10, () => Object.keys(S.books || {}).length, 1], ['book3', 'The whole story', 'Find all three books', 30, () => Object.keys(S.books || {}).length, 3]);

// Your character's look. A look is saved and sent to friends as a short list of numbers, one per part.
const PAL = ['0c3d45', '7a2438', '2c3f8a', '5a2f86', '2f6b3c', 'c4652a', 'd9a33a', 'e8dccb', '3a3342', '17131c', 'c94f7c', '3fa7a0', '8a5a38', '9fb4c8', 'd8402f', 'b58ad8'];
const SKINS = ['9e5c42', 'f0c6a4', 'd99a72', 'b9764e', '7a4630', '4d2b20', '8fb8a0', '9a90c8'], HAIRS = ['33140f', '14100f', '6b3a1c', 'b5652a', 'e8c070', 'd8d4d0', 'a83a4c', '3f7f9a', '7a4aa8'], EYES = ['08050a', '2a5fa8', '2f7a4c', '7a4a1c', 'a83a8a', 'c8761c'];
const WEAR = [['Hat', ['Hood', 'None', 'Wide hat', 'Crystal crown', 'Horns', 'Eared hood']], ['Face', ['Calm', 'Sleepy', 'Grin', 'Mask', 'Freckles']], ['Back', ['Split cloak', 'Backpack', 'Nothing', 'Light wings', 'Spines']], ['Neck', ['Bare', 'Long scarf', 'Collar']],
  ['Skin', SKINS], ['Hair', HAIRS], ['Eyes', EYES], ['Coat and hat', PAL], ['Trim', PAL], ['Scarf', PAL], ['Trousers', PAL], ['Boots', PAL]];
const rgb = h => [0, 2, 4].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 1.35);
const cleanLook = a => WEAR.map(([, l], i) => Number.isInteger(a?.[i]) && a[i] >= 0 ? a[i] % l.length : [0, 0, 0, 1, 0, 0, 0, 0, 6, 14, 8, 9][i]);
function makeLook(a) { a = cleanLook(a); const c = i => rgb(WEAR[i][1][a[i]]); return { hat: a[0], face: a[1], back: a[2], neck: a[3], skin: c(4), hair: c(5), eye: c(6), cloak: c(7), trim: c(8), scarf: c(9), pant: c(10), boot: c(11) }; }
// Your look and your name are kept in one place, so every version of the game wears the same thing. The first time, the newest look you already made is taken.
const ME1 = { all() { try { return JSON.parse(localStorage.getItem('lumengrove.me')) || {}; } catch { return {}; } }, set(k, v) { try { localStorage.setItem('lumengrove.me', JSON.stringify({ ...ME1.all(), [k]: v })); } catch {} store.set('lumengrove.' + k, v); },
  get(k) { const a = ME1.all(); if (a[k]) return a[k]; let v = store.get('lumengrove.' + k); if (!v) for (const p of ['lumenbeta', 'lumentry', 'lumengrove', 'lumengrove-old8', 'lumengrove-old7', 'lumengrove-old6', 'lumengrove-old5', 'lumengrove-old4', 'lumengrove-old3', 'lumengrove-old2']) { try { v = JSON.parse(localStorage.getItem(p + '.' + k)); } catch {} if (v) break; } if (v) ME1.set(k, v); return v; } };
addEventListener('storage', e => { if (e.key !== 'lumengrove.me') return; const a = ME1.all(); if (a.look) { wear = cleanLook(a.look); myLook = dress(makeLook(wear)); } if (a.name && document.activeElement !== $('myName')) $('myName').value = a.name; if (NET) NET.me(); });
let wear = cleanLook(ME1.get('look')); myLook = makeLook(wear);      // what you bought goes on top: see wardrobe.js
const keepLook = () => { myLook = dress(makeLook(wear)); ME1.set('look', wear); if (NET) NET.me(); };
// the preview poses the very same character and paints its boxes on a flat canvas
let turn = .35, dollOn = false; const doll = $('doll');
function drawDoll(t) {
  if ($('look').hidden) { dollOn = false; return; } requestAnimationFrame(drawDoll); paintDoll(doll, myLook, turn, t * .002, wornTiers());
}
function paintDoll(doll, who, turn, walk, plates, trail) { const dg = doll.getContext('2d');
  const faces = [], R = (B, a, t) => { const c = Math.cos(t), s = Math.sin(t), b = B.map(v => [...v]), i = (a + 1) % 3, j = (a + 2) % 3; for (let k = 0; k < 3; k++) { b[i][k] = B[i][k] * c + B[j][k] * s; b[j][k] = B[j][k] * c - B[i][k] * s; } return b; };
  const boxB = (o, B, l, s, c, e) => { const p = o.map((v, k) => v + B[0][k] * l[0] + B[1][k] * l[1] + B[2][k] * l[2]); for (let a = 0; a < 3; a++) for (const d of [-1, 1]) { const n = B[a].map(v => v * d); if (n[2] <= .02) continue; const i = (a + 1) % 3, j = (a + 2) % 3, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => p.map((w, k) => w + n[k] * s[a] / 2 + B[i][k] * u * s[i] / 2 + B[j][k] * v * s[j] / 2)); const li = e > .3 ? 1.15 : .5 + .32 * Math.max(0, n[1]) + .38 * Math.max(0, n[2] * .7 - n[0] * .5); faces.push({ q, z: p[2] + n[2] * s[a] / 2, c: c.map(v => Math.min(255, (v * li) ** .74 * 255) | 0) }); } };
  const W = doll.width, H = doll.height, k = H / 2.5; mobArt({ boxB, rot, night: 0 }).keeper({ mo: doll.mo ||= {}, pos: [0, 0, 0], face: turn, look: turn, pitch: 0, walk, go: .12, swing: 0, wave: doll.id ? P.wave : 0, worn: plates }, [1, 0, 0, 0], null, who); if (trail) for (let i = 0; i < 16; i++) boxB([Math.sin(i * 2.4) * .62, .1 + (i * .37 % 1) * .9, Math.cos(i * 2.4) * .4], I3, [0, 0, 0], [.09, .09, .09], trail[0][i % trail[0].length], 1);
  dg.clearRect(0, 0, W, H); const g = dg.createRadialGradient(W / 2, H * .45, 20, W / 2, H * .45, H * .6); g.addColorStop(0, '#8a5aa8'); g.addColorStop(1, '#1d1030'); dg.fillStyle = g; dg.fillRect(0, 0, W, H); dg.fillStyle = '#0006'; dg.beginPath(); dg.ellipse(W / 2, H * .925, W / 3, H * .05, 0, 0, 7); dg.fill();
  // each face is filled dot by dot, keeping whichever is nearest, so nothing shows through
  const im = dg.getImageData(0, 0, W, H), px = im.data, Z = new Float32Array(W * H).fill(-99); for (const f of faces) {
    const q = f.q.map(p => [W / 2 + p[0] * k, H * .92 - p[1] * k, p[2]]), [a, b, , d] = q, ux = b[0] - a[0], uy = b[1] - a[1], vx = d[0] - a[0], vy = d[1] - a[1], D = ux * vy - uy * vx; if (Math.abs(D) < .01) continue;
    const xs = q.map(p => p[0]), ys = q.map(p => p[1]), x1 = Math.min(W - 1, Math.ceil(Math.max(...xs))), y1 = Math.min(H - 1, Math.ceil(Math.max(...ys))); for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= y1; y++) for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= x1; x++) { const X = x + .5 - a[0], Y = y + .5 - a[1], u = (X * vy - Y * vx) / D, v = (Y * ux - X * uy) / D; if (u < 0 || v < 0 || u > 1 || v > 1) continue; const z = a[2] + (b[2] - a[2]) * u + (d[2] - a[2]) * v, i = y * W + x; if (z <= Z[i]) continue; Z[i] = z; px[i * 4] = f.c[0]; px[i * 4 + 1] = f.c[1]; px[i * 4 + 2] = f.c[2]; px[i * 4 + 3] = 255; } } dg.putImageData(im, 0, 0);
}
function drawParts() {
  $('parts').replaceChildren(...WEAR.map(([n, l], i) => { const box = el('div', i > 3 ? 'sw' : 'pick', null, el('strong', '', n)), row = el('div'); l.forEach((v, j) => { const b = el('button', '', i > 3 ? '' : v); b.type = 'button'; if (i > 3) { b.style.setProperty('background', '#' + v, 'important'); b.setAttribute('aria-label', `${n} colour ${j + 1}`); } b.setAttribute('aria-pressed', wear[i] === j); b.onclick = () => { wear[i] = j; keepLook(); drawParts(); }; row.append(b); }); box.append(row); return box; }));
  $('parts').prepend(...wardParts());
}
$('openLook').onclick = () => { panel('look', true); drawParts(); if (!dollOn) { dollOn = true; requestAnimationFrame(drawDoll); } }; $('lookX').onclick = () => panel('look', false);
$('dice').onclick = () => { wear = WEAR.map(([, l]) => Math.random() * l.length | 0); keepLook(); drawParts(); };
{ let x = null; doll.onpointerdown = e => { x = e.clientX; doll.setPointerCapture(e.pointerId); }; doll.onpointermove = e => { if (x !== null) { turn += (e.clientX - x) * .012; x = e.clientX; } }; doll.onpointerup = doll.onpointercancel = () => { x = null; }; }

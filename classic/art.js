// Every block surface is painted here in code: colour, height (for bumps), gloss and glow.
function paintTiles() {
  const N = 64, n = TILES.length, alb = new Uint8Array(N * N * 4 * n), nrm = new Uint8Array(N * N * 4 * n), avg = [], cans = [];
  const h2 = (x, y, s) => { let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(s + 1, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const f = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, cl = x => Math.max(0, Math.min(1, x)), ss = (a, b, x) => f(cl((x - a) / (b - a)));
  const vn = (u, v, px, py, s) => { u *= px; v *= py; const x = Math.floor(u), y = Math.floor(v), a = f(u - x), b = f(v - y), g = (i, j) => h2((i % px + px) % px, (j % py + py) % py, s); return mix(mix(g(x, y), g(x + 1, y), a), mix(g(x, y + 1), g(x + 1, y + 1), a), b); };
  const fb = (u, v, p, s) => vn(u, v, p, p, s) * .5 + vn(u, v, p * 2, p * 2, s + 1) * .3 + vn(u, v, p * 4, p * 4, s + 2) * .2;
  const vor = (u, v, p, s, sq = 0) => { u *= p; v *= p; const X = Math.floor(u), Y = Math.floor(v); let a = 9, b = 9, id = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const x = ((X + i) % p + p) % p, y = ((Y + j) % p + p) % p, dx = X + i + .15 + h2(x, y, s) * .7 - u, dy = Y + j + .15 + h2(x, y, s + 9) * .7 - v, d = sq ? Math.max(Math.abs(dx), Math.abs(dy)) : Math.hypot(dx, dy); if (d < a) { b = a; a = d; id = h2(x, y, s + 5); } else if (d < b) b = d; } return [a, b, id]; };
  const C = h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4), 16)];
  const pal = (t, ...cs) => { t = cl(t) * (cs.length - 1); const i = Math.min(cs.length - 2, t | 0), a = C(cs[i]), b = C(cs[i + 1]); t -= i; return a.map((x, k) => mix(x, b[k], t)); };
  // returns [rgb, height, rough, glow, alpha]
  const turf = (u, v, s, cs) => { const [a, b, id] = vor(u, v, 7, s), t = fb(u, v, 8, s); return [pal(t * .55 + id * .35 + (b - a) * .15, ...cs), .4 + (b - a) * .5 + t * .3, .95, 0, 1]; };
  const loam = (u, v) => { const t = fb(u, v, 5, 20), [a, b, id] = vor(u, v, 5, 21), peb = ss(.2, .13, a) * (id > .62 ? 1 : 0); const c = pal(t, '4a3040', '6b4650', '8a5d5c'); return [c.map((x, i) => mix(x, [178, 150, 146][i], peb * .7)), t * .6 + peb * .3, .95, 0, 1]; };
  const side = (u, v, s, cs) => { const l = .74 - vn(u, .5, 9, 1, s) * .16 - vn(u, .5, 20, 1, s + 1) * .1; if (v > l) { const r = turf(u, v, s, cs); r[1] += .35; return r; } const r = loam(u, v), k = .62 + .38 * ss(0, .16, l - v); r[0] = r[0].map(x => x * k); return r; };
  const leaf = (u, v, s, cs) => { const [a, b, id] = vor(u, v, 6, s), [a2, b2, i2] = vor(u, v, 9, s + 3); const e = b - a, gap = e < .07 && i2 > .42; return [pal(.15 + id * .55 + e * .4 - a * .2, ...cs), .3 + e * .7 + id * .3, .8, 0, gap ? 0 : 1]; };
  const crys = (u, v, s, cs) => { const [a, b, id] = vor(u, v, 3, s, 1), e = b - a; return [pal(id * .6 + (1 - a) * .3, ...cs), .3 + id * .5 + ss(0, .1, e) * .2, .15, .3 + id * .35 + ss(.08, 0, e) * .4, 1]; };
  const moss = ['1f5a58', '2f7f6c', '56a37a', '8cc48a'], amb = ['a0642a', 'c98a35', 'e3ae4e', 'f0cd7a'];
  const P = {
    mossTop: (u, v) => turf(u, v, 1, moss), mossSide: (u, v) => side(u, v, 1, moss), amberTop: (u, v) => turf(u, v, 4, amb), amberSide: (u, v) => side(u, v, 4, amb), loam,
    slate: (u, v) => { const w = v + vn(u, v, 3, 3, 30) * .12, t = vn(u, w % 1, 2, 9, 31), g = fb(u, v, 6, 32), c = ss(.06, 0, Math.abs(vn(u, w % 1, 3, 5, 33) - .5)); return [pal(t * .6 + g * .4 - c * .25, '4d4660', '6c6484', '8b83a0', 'a9a1ba'), t * .6 + g * .25 - c * .3, .75, 0, 1]; },
    sand: (u, v) => { const r = Math.sin((v * 5 + vn(u, v, 3, 3, 40) * 1.1) * 6.283) * .5 + .5, g = fb(u, v, 12, 41); return [pal(r * .35 + g * .6, 'cfa98a', 'e8c9a4', 'f7e3c2'), r * .35 + g * .15, .9, 0, 1]; },
    sandstone: (u, v) => { const b = vn(u, (v + vn(u, v, 2, 2, 50) * .1) % 1, 1, 7, 51), g = fb(u, v, 8, 52); return [pal(b * .7 + g * .3, 'b9785f', 'd9a07c', 'eec79c', 'f3dcb8'), b * .7 + g * .15, .85, 0, 1]; },
    logSide: (u, v) => { const g = vn(u, v, 12, 2, 60), k = ss(.1, .04, Math.abs(vn(u, v, 4, 5, 61) - .72)); return [pal(g * .8, 'b59f9d', 'd8c8bd', 'efe5d8').map(x => x * (1 - k * .5)), g * .7 - k * .4, .85, 0, 1]; },
    logTop: (u, v) => { const d = Math.hypot(u - .5, v - .5) + vn(u, v, 4, 4, 62) * .04, r = Math.sin(d * 58) * .5 + .5, bark = ss(.44, .48, Math.max(Math.abs(u - .5), Math.abs(v - .5))); return [pal(mix(.4 + r * .5, 0, bark), 'a08886', 'd9a98c', 'f0cfae'), r * .25 + bark * .3, .85, 0, 1]; },
    leafCoral: (u, v) => leaf(u, v, 70, ['a83248', 'dc5558', 'f58268', 'ffb48c']), leafGold: (u, v) => leaf(u, v, 80, ['b8651c', 'e39a2c', 'f7c548', 'ffe48a']), leafIndigo: (u, v) => leaf(u, v, 90, ['2d2f7a', '4a51b0', '7480d8', 'a8b6f2']),
    plank: (u, v) => { const r = Math.floor(v * 4), y = v * 4 - r, s = (u + h2(r, 0, 100) * 1) % 1, g = vn(s, v, 3, 32, 101), e = Math.min(ss(0, .09, y), ss(0, .09, 1 - y), ss(0, .02, Math.abs(s - .5))); return [pal(g * .6 + h2(r, 1, 102) * .35, 'c08a6c', 'dba987', 'f0caa5').map(x => x * (.5 + .5 * e)), e * .6 + g * .15, .7, 0, 1]; },
    water: () => [[60, 150, 170], .5, .1, 0, 1],
    glass: (u, v) => { const e = Math.max(Math.abs(u - .5), Math.abs(v - .5)), fr = e > .455, st = Math.abs(u - v + .25) < .025 && e < .38 || Math.abs(u - v + .12) < .012 && e < .3; return [fr ? [225, 214, 236] : [255, 255, 255], fr ? 1 : .5, .1, 0, fr || st ? 1 : 0]; },
    lantern: (u, v) => { const x = Math.abs(u - .5), y = Math.abs(v - .5), e = Math.max(x, y), d = x + y, fr = e > .41 || Math.abs(d - .5) < .035; return fr ? [[92, 52, 74], 1, .4, 0, 1] : [pal(1 - d * 1.5, 'ff9b4a', 'ffd07a', 'fff3cc'), .3, .3, .75 + .25 * (1 - d * 2), 1]; },
    crysCyan: (u, v) => crys(u, v, 110, ['168a9e', '3cc6cf', 'a5f5ec']), crysRose: (u, v) => crys(u, v, 120, ['a3298a', 'e85db5', 'ffc0e6']),
    frost: (u, v) => { const g = fb(u, v, 4, 130); return [pal(g, 'cdd4f0', 'eceffb', 'ffffff'), g * .5, .45, 0, 1]; },
    frostSide: (u, v) => { const l = .66 - vn(u, .5, 6, 1, 131) * .22; if (v > l) { const g = fb(u, v, 4, 130); return [pal(g, 'cdd4f0', 'eceffb', 'ffffff'), .8 + g * .2, .45, 0, 1]; } return loam(u, v); },
    brick: (u, v) => { const r = Math.floor(v * 4), x = (u * 2 + (r & 1) * .5) % 2, c = Math.floor(x), y = v * 4 - r, xx = x - c, e = Math.min(ss(.02, .1, y), ss(.02, .1, 1 - y), ss(.01, .05, xx), ss(.01, .05, 1 - xx)), g = fb(u, v, 8, 140); return [pal(h2(c, r, 141) * .5 + g * .5, 'a04a54', 'c46862', 'dd8d78').map((q, i) => mix([214, 190, 184][i] * .8, q, e)), e * .8 + g * .2, .85, 0, 1]; },
    riven: (u, v) => { const [a, b, id] = vor(u, v, 4, 150, 1), e = ss(.02, .16, b - a), g = fb(u, v, 8, 151); return [pal(id * .55 + g * .4, '5a5272', '7b7393', 'a29ab4').map(x => x * (.4 + .6 * e)), e * .8 + g * .2, .75, 0, 1]; },
    pod: (u, v) => { const r = Math.abs(Math.sin(u * 12.566)), g = fb(u, v, 4, 160); return [pal(r * .6 + g * .4, 'e8782e', 'ffb648', 'ffe79a'), r * .7, .4, .5 + r * .4, 1]; },
    tuft: (u, v) => { let a = 0, t = 0; for (let i = 0; i < 9; i++) { const x = .12 + i * .095, h = .4 + h2(i, 0, 170) * .55, l = (h2(i, 1, 170) - .5) * .35, w = .034 * (1 - v / h); if (v < h && Math.abs(u - x - l * v * v) < w) { a = 1; t = h2(i, 2, 170); } } return [pal(v * .7 + t * .3, '27685e', '4d9c78', 'a6d49a'), .5, .9, 0, a]; },
    flower: (u, v) => { const dx = u - .5, dy = v - .68, r = Math.hypot(dx, dy), an = Math.atan2(dy, dx), pt = .13 + .12 * Math.abs(Math.cos(an * 2.5)); if (r < .07) return [[255, 236, 150], .8, .8, .25, 1]; if (r < pt) return [pal(r * 4, 'ffffff', 'c9b6ff', '8d74e8'), .7, .8, 0, 1]; const st = v < .6 && Math.abs(dx) < .022 || v < .32 && Math.abs(Math.abs(dx) - v * .5) < .04 && v > .05; return [[62, 130, 100], .5, .9, 0, st ? 1 : 0]; },
    fruit: (u, v) => { for (const [x, y] of [[.3, .5], [.68, .62], [.5, .28]]) { const r = Math.hypot(u - x, v - y); if (r < .125) return [pal(1 - r * 7, 'ff7a3c', 'ffb95a', 'fff0b8'), .9, .3, .75, 1]; } const [, , id] = vor(u, v, 7, 180), b = Math.hypot((u - .5) * 1.05, v - .4); return [pal(id, '2b5f6a', '3f8a7e', '74b592'), .4, .9, 0, b < .42 && id > .22 ? 1 : 0]; },
    deep: (u, v) => { const [a, b, id] = vor(u, v, 5, 190); return [pal(id * .5 + (b - a) * .4, '1c1828', '342d49', '4c4366'), b - a, .6, 0, 1]; },
    ore: (u, v) => { const r = P.slate(u, v), [a, , id] = vor(u, v, 5, 200, 1); if (id > .5 && a < .27) return [pal(1 - a * 3, 'c0683a', 'f2a65a', 'ffe0a0'), 1, .25, .06, 1]; return r; },
    metal: (u, v) => { const e = Math.max(Math.abs(u - .5), Math.abs(v - .5)), g = vn(u, v, 2, 40, 210), b = ss(.5, .43, e); return [pal(.4 + g * .35 + (e < .3 ? .15 : 0), 'b0603c', 'e09a5c', 'f9cf94').map(x => x * (.6 + .4 * b)), b * .7 + (e < .3 ? .3 : 0), .22, 0, 1]; },
    wick: (u, v) => { const x = Math.abs(u - .5), r = Math.hypot(x * 1.5, v - .66); if (v < .56 && x < .045) return [pal(v, '7d5560', 'd2a68c'), .6, .8, 0, 1]; return [pal(1 - r * 5, 'ff8a3c', 'ffd37a', 'fffbe6'), .8, .3, 1, r < .15 ? 1 : 0]; },
  };
  TILES.forEach((name, l) => {
    const H = new Float32Array(N * N), o = l * N * N * 4, sum = [0, 0, 0, 0], can = document.createElement('canvas'); can.width = can.height = N; const g = can.getContext('2d'), im = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const [c, h, r, e, a] = P[name]((x + .5) / N, (y + .5) / N), i = y * N + x, q = o + i * 4, j = ((N - 1 - y) * N + x) * 4;
      H[i] = h; for (let k = 0; k < 3; k++) { alb[q + k] = im.data[j + k] = c[k]; if (a) sum[k] += c[k]; } alb[q + 3] = im.data[j + 3] = a * 255; if (a) sum[3]++;
      nrm[q + 2] = r * 255; nrm[q + 3] = cl(e) * 255;
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const w = (a, b) => H[(b + N) % N * N + (a + N) % N], k = 1.5, dx = (w(x - 1, y) - w(x + 1, y)) * k, dy = (w(x, y - 1) - w(x, y + 1)) * k, m = 1 / Math.hypot(dx, dy, 1), q = o + (y * N + x) * 4; nrm[q] = dx * m * 127 + 128; nrm[q + 1] = dy * m * 127 + 128; }
    g.putImageData(im, 0, 0); cans.push(can); avg.push(sum.slice(0, 3).map(v => (v / (sum[3] || 1) / 255) ** 2.2));
  });
  return { N, n, alb, nrm, avg, cans };
}
// Little angled block pictures for the item bar.
function blockIcon(art, id) {
  const c = document.createElement('canvas'); c.width = c.height = 72; const g = c.getContext('2d'), b = BLOCKS[id];
  if (b.k === 2) { g.drawImage(art.cans[b.tex[0]], 6, 4, 60, 60); return c; }
  const face = (m, t, sh) => { g.setTransform(...m); g.drawImage(art.cans[t], 0, 0); g.fillStyle = `rgba(30,12,40,${sh})`; g.globalCompositeOperation = 'source-atop'; g.fillRect(0, 0, 64, 64); g.globalCompositeOperation = 'source-over'; };
  const s = 30 / 64;
  face([s, s * .5, -s, s * .5, 36, 5], b.tex[0], 0); face([s, s * .5, 0, s * 1.1, 6, 20], b.tex[1], .18); face([s, -s * .5, 0, s * 1.1, 36, 35], b.tex[1], .42);
  return c;
}

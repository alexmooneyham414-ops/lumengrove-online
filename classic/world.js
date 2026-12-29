// Block definitions + the background worker that generates, lights and meshes the world.
const CH = 96, SEA = 30;                     // world height, water level
const TILES = ['mossTop','mossSide','amberTop','amberSide','loam','slate','sand','sandstone','logSide','logTop',
  'leafCoral','leafGold','leafIndigo','plank','water','glass','lantern','crysCyan','crysRose','frost','frostSide',
  'brick','riven','pod','tuft','flower','fruit','deep','ore','metal','wick'];
// kind: 0 solid, 1 leaves, 2 plant, 3 water, 4 glass
const BLOCKS = [
  { n: 'Air', k: 9 },
  { n: 'Moss turf', t: ['mossTop','mossSide','loam'], k: 0, hard: .5, drop: 3 },
  { n: 'Amber turf', t: ['amberTop','amberSide','loam'], k: 0, hard: .5, drop: 3 },
  { n: 'Loam', t: ['loam'], k: 0, hard: .5 },
  { n: 'Slate', t: ['slate'], k: 0, hard: 1.8, drop: 19 },
  { n: 'Sand', t: ['sand'], k: 0, hard: .4 },
  { n: 'Banded sandstone', t: ['sand','sandstone','sand'], k: 0, hard: 1.2 },
  { n: 'Palewood log', t: ['logTop','logSide','logTop'], k: 0, hard: 1 },
  { n: 'Coral leaves', t: ['leafCoral'], k: 1, hard: .2 },
  { n: 'Gold leaves', t: ['leafGold'], k: 1, hard: .2 },
  { n: 'Indigo leaves', t: ['leafIndigo'], k: 1, hard: .2 },
  { n: 'Palewood planks', t: ['plank'], k: 0, hard: .8 },
  { n: 'Water', t: ['water'], k: 3, hard: 9 },
  { n: 'Glass', t: ['glass'], k: 4, hard: .3 },
  { n: 'Lantern', t: ['lantern'], k: 0, hard: .5, e: [15, 12, 7] },
  { n: 'Tide crystal', t: ['crysCyan'], k: 0, hard: 1, e: [6, 12, 13] },
  { n: 'Rose crystal', t: ['crysRose'], k: 0, hard: 1, e: [12, 7, 11] },
  { n: 'Frost', t: ['frost','frostSide','loam'], k: 0, hard: .5 },
  { n: 'Clay brick', t: ['brick'], k: 0, hard: 1.4 },
  { n: 'Riven slate', t: ['riven'], k: 0, hard: 1.5 },
  { n: 'Glow pod', t: ['pod'], k: 0, hard: .2, e: [14, 10, 4] },
  { n: 'Tuft', t: ['tuft'], k: 2, hard: .05, drop: 0 },
  { n: 'Starbell', t: ['flower'], k: 2, hard: .05 },
  { n: 'Glowfruit', t: ['fruit'], k: 2, hard: .05, e: [7, 4, 2] },
  { n: 'Deepstone', t: ['deep'], k: 0, hard: 1e9 },
  { n: 'Sunmetal ore', t: ['ore'], k: 0, hard: 2.4 },
  { n: 'Sunmetal', t: ['metal'], k: 0, hard: 2 },
  { n: 'Wick', t: ['wick'], k: 2, hard: .05, e: [14, 10, 5] },
];
BLOCKS.forEach(b => { if (b.t) { const T = b.t.map(x => TILES.indexOf(x)); b.tex = T.length === 1 ? [T[0], T[0], T[0]] : T; } });

// Runs inside a Worker (its source is turned into a blob, so it must not touch outside variables).
function worldWorker(BLOCKS, CH, SEA) {
  const S = 48, SS = S * S, NB = BLOCKS.length;
  const kind = new Uint8Array(NB), opaque = new Uint8Array(NB), cost = new Uint8Array(NB);
  BLOCKS.forEach((b, i) => { kind[i] = b.k; opaque[i] = b.k === 0 ? 1 : 0; cost[i] = b.k === 0 ? 255 : b.k === 1 || b.k === 3 ? 2 : 1; });
  let perm = new Uint8Array(512), seed = 1, edits = new Map(), seq = 0;
  const chunks = new Map(), meshed = new Set();
  let list = [], dirty = [], view = { x: 0, z: 0, r: 0 }, busy = false;
  const key = (x, z) => (x + 32768) * 65536 + z + 32768;

  // ---------- noise ----------
  function init(s) {
    seed = s; let a = s >>> 0;
    const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const p = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) { const j = rnd() * (i + 1) | 0;[p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  }
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  const g2 = (h, x, y) => { h &= 7; const u = h < 4 ? x : y, v = h < 4 ? y : x; return ((h & 1) ? -u : u) + ((h & 2) ? -v : v) * .5; };
  function n2(x, y) {
    const X = Math.floor(x), Y = Math.floor(y); x -= X; y -= Y; const a = X & 255, b = Y & 255, u = fade(x), v = fade(y);
    const A = perm[a] + b, B = perm[a + 1] + b;
    const p = g2(perm[A], x, y), q = g2(perm[B], x - 1, y), r = g2(perm[A + 1], x, y - 1), s = g2(perm[B + 1], x - 1, y - 1);
    const i = p + u * (q - p), j = r + u * (s - r); return i + v * (j - i);
  }
  const g3 = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); };
  function n3(x, y, z) {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z;
    const a = X & 255, b = Y & 255, c = Z & 255, u = fade(x), v = fade(y), w = fade(z);
    const A = perm[a] + b, AA = perm[A & 511] + c, AB = perm[A + 1 & 511] + c, B = perm[a + 1] + b, BA = perm[B & 511] + c, BB = perm[B + 1 & 511] + c;
    const L = (t, p, q) => p + t * (q - p), P = i => perm[i & 511];
    return L(w, L(v, L(u, g3(P(AA), x, y, z), g3(P(BA), x - 1, y, z)), L(u, g3(P(AB), x, y - 1, z), g3(P(BB), x - 1, y - 1, z))),
      L(v, L(u, g3(P(AA + 1), x, y, z - 1), g3(P(BA + 1), x - 1, y, z - 1)), L(u, g3(P(AB + 1), x, y - 1, z - 1), g3(P(BB + 1), x - 1, y - 1, z - 1))));
  }
  const fbm = (x, y) => n2(x, y) + n2(x * 2.03 + 7, y * 2.03) * .5 + n2(x * 4.1, y * 4.1 + 3) * .25;
  function hash(x, y, z) { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177) ^ seed; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
  const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  // ---------- terrain ----------
  function heightAt(x, z) {
    const c = fbm(x / 230 + 40, z / 230), hill = fbm(x / 75, z / 75 + 90), m = sm(.05, .45, n2(x / 310 - 20, z / 310 + 55));
    const r = 1 - Math.abs(n2(x / 120 + 9, z / 120)) * 1.6;
    let h = 34 + c * 17 + hill * 5 + m * Math.max(0, r) ** 2 * 36;
    const q = Math.round(h / 5) * 5;                       // stepped mesas in the highlands
    h += (q - h) * m * .75;
    return Math.max(8, Math.min(CH - 14, Math.round(h)));
  }
  function biomeAt(x, z) { const t = n2(x / 270 + 300, z / 270 - 70); if (t > .3) return 2; if (t < -.27) return 3; return n2(x / 190 - 210, z / 190) > .05 ? 1 : 0; }

  function gen(cx, cz) {
    const B = new Uint8Array(256 * CH), ox = cx * 16, oz = cz * 16, W = 26, Hs = new Uint8Array(W * W);
    for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) Hs[z * W + x] = heightAt(ox + x - 5, oz + z - 5);
    const H = (x, z) => Hs[(z + 5) * W + x + 5];
    // coarse cave noise, interpolated
    const gy = CH / 4 + 1, G = new Float32Array(5 * 5 * gy * 2);
    for (let y = 0, i = 0; y < gy; y++) for (let z = 0; z < 5; z++) for (let x = 0; x < 5; x++) {
      const X = ox + x * 4, Y = y * 4, Z = oz + z * 4;
      G[i++] = n3(X / 34, Y / 22, Z / 34); G[i++] = n3(X / 34 + 50, Y / 22 + 20, Z / 34 - 80);
    }
    const lerpG = (x, y, z, o) => {
      const X = x >> 2, Y = y >> 2, Z = z >> 2, u = (x & 3) / 4, v = (y & 3) / 4, w = (z & 3) / 4, i = (Y * 25 + Z * 5 + X) * 2 + o;
      const a = G[i] + (G[i + 2] - G[i]) * u, b = G[i + 10] + (G[i + 12] - G[i + 10]) * u, c = G[i + 50] + (G[i + 52] - G[i + 50]) * u, d = G[i + 60] + (G[i + 62] - G[i + 60]) * u;
      const e = a + (b - a) * w, f = c + (d - c) * w; return e + (f - e) * v;
    };
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const wx = ox + x, wz = oz + z, h = H(x, z), bio = biomeAt(wx, wz);
      const steep = Math.max(Math.abs(H(x + 1, z) - H(x - 1, z)), Math.abs(H(x, z + 1) - H(x, z - 1))) > 4;
      const snow = h > 64 + n2(wx / 18, wz / 18) * 5, beach = h <= SEA + 1;
      const carveTop = h > SEA + 3 ? h : h - 5;
      let under = false;
      for (let y = 0; y <= Math.max(h, SEA); y++) {
        let b;
        if (y > h) b = 12;
        else if (y < 2 || (y === 2 && hash(wx, y, wz) < .5)) b = 24;
        else if (beach || bio === 2) b = y > h - 4 ? 5 : y > h - 14 && bio === 2 ? 6 : 4;
        else if (steep) b = 4;
        else if (y === h) b = snow ? 17 : bio === 1 ? 2 : 1;
        else b = y > h - 4 ? 3 : 4;
        if (b !== 24 && b !== 12 && y <= carveTop) {
          const p = lerpG(x, y, z, 0), q = lerpG(x, y, z, 1);
          if (p * p + q * q < .011 + (y < 24 ? .008 : 0)) {
            b = 0;
            if (under && y < h - 6) { const r = hash(wx, y, wz); if (r < .014) b = r < .008 ? 15 : 16; }
          } else if (b === 4 && y < 50 && n3(wx / 4.5, y / 4.5, wz / 4.5) > .5) b = 25;
        }
        under = b > 0 && kind[b] === 0;
        B[y << 8 | z << 4 | x] = b;
      }
      if (h > SEA + 1 && h < CH - 3 && !steep && !snow && B[h << 8 | z << 4 | x]) {
        const r = hash(wx, 777, wz), i = (h + 1) << 8 | z << 4 | x, patch = n2(wx / 11, wz / 11);
        if (bio === 2) { if (r < .004) B[i] = 23; }
        else if (r < .16 + patch * .22) B[i] = 21; else if (r > .985 - Math.max(0, patch) * .04) B[i] = 22; else if (r > .955 && r < .9585) B[i] = 23;
      }
    }
    // trees: one jittered candidate per 6x6 cell, looked up from neighbouring cells too
    const put = (x, y, z, b, over) => { if (x < 0 || z < 0 || x > 15 || z > 15 || y >= CH) return; const i = y << 8 | z << 4 | x, o = B[i]; if (o === 0 || kind[o] === 2 || (over && kind[o] === 1)) B[i] = b; };
    for (let gz = Math.floor((oz - 4) / 6); gz <= Math.floor((oz + 19) / 6); gz++) for (let gx = Math.floor((ox - 4) / 6); gx <= Math.floor((ox + 19) / 6); gx++) {
      const wx = gx * 6 + (hash(gx, 1, gz) * 5 | 0), wz = gz * 6 + (hash(gx, 2, gz) * 5 | 0), x = wx - ox, z = wz - oz;
      if (x < -4 || z < -4 || x > 19 || z > 19) continue;
      const h = H(x, z), bio = biomeAt(wx, wz), r = hash(gx, 3, gz), v = hash(gx, 4, gz);
      if (h <= SEA + 1 || h > 62 || bio === 2 || r > [.55, .22, 0, .5][bio]) continue;
      if (Math.max(Math.abs(H(x + 1, z) - H(x - 1, z)), Math.abs(H(x, z + 1) - H(x, z - 1))) > 2) continue;
      if (x >= 0 && z >= 0 && x < 16 && z < 16 && !B[h << 8 | z << 4 | x]) continue;
      const disc = (y, R, b) => { for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) if (dx * dx + dz * dz <= R * R + .5) put(x + dx, y, z + dz, b); };
      let th;
      if (bio === 0) {                                     // parasol tree: flat stacked discs
        th = 6 + (v * 4 | 0); const y = h + th;
        for (let i = 1; i <= th; i++) put(x, h + i, z, 7, true);
        disc(y, 3.3, 8); disc(y + 1, 2.1, 8); if (v > .5) disc(y - 3, 1.5, 8);
        for (let i = 0; i < 4; i++) if (hash(wx, i, wz) < .15) put(x + [2, -2, 1, -1][i], y - 1, z + [1, -1, -2, 2][i], 20);
      } else if (bio === 1) {                              // flame tree: slim teardrop
        th = 4 + (v * 3 | 0);
        for (let i = 1; i <= th + 3; i++) put(x, h + i, z, 7, true);
        [1.2, 2.2, 2.3, 2.1, 1.6, 1.4, 1, .5].forEach((R, i) => disc(h + th - 1 + i, R, 9));
      } else {                                             // bell tree: drooping skirt with pods
        th = 8 + (v * 3 | 0); const y = h + th;
        for (let i = 1; i <= th; i++) put(x, h + i, z, 7, true);
        disc(y + 1, 1.5, 10); disc(y, 2.8, 10);
        for (let a = 0; a < 12; a++) {
          const dx = Math.round(Math.cos(a / 12 * 6.283) * 3), dz = Math.round(Math.sin(a / 12 * 6.283) * 3), l = 1 + (hash(wx + dx, 9, wz + dz) * 4 | 0);
          for (let i = 0; i < l; i++) put(x + dx, y - i, z + dz, 10);
          if (hash(wx + dx, 5, wz + dz) < .25) put(x + dx, y - l, z + dz, 20);
        }
      }
    }
    const e = edits.get(cx + ',' + cz); if (e) for (const i in e) B[i] = e[i];
    let top = 0; for (let i = B.length - 1; i >= 0; i--) if (B[i]) { top = i >> 8; break; }
    return { B, top };
  }
  function chunk(cx, cz) { const k = key(cx, cz); let c = chunks.get(k); if (!c) { c = gen(cx, cz); c.x = cx; c.z = cz; chunks.set(k, c); } return c; }

  // ---------- light: rebuilt from scratch over a 3x3 chunk area, so it can never go stale ----------
  const N = SS * (CH + 2), R = new Uint8Array(N), C = new Uint8Array(N);
  const L = [new Uint8Array(N), new Uint8Array(N), new Uint8Array(N), new Uint8Array(N)], QM = (1 << 19) - 1, Q = new Int32Array(QM + 1);
  const DIR = [1, -1, SS, -SS, S, -S];
  let topY = 0;
  function spread(A, tail) {
    let head = 0;
    while (head !== tail) {
      const i = Q[head]; head = head + 1 & QM; const l = A[i];
      for (let d = 0; d < 6; d++) { const j = i + DIR[d], c = C[j]; if (c >= l) continue; const v = l - c; if (v > A[j]) { A[j] = v; if (v > 1) { Q[tail] = j; tail = tail + 1 & QM; } } }
    }
  }
  function light(cx, cz) {
    topY = 0; const cs = [];
    for (let z = -1; z < 2; z++) for (let x = -1; x < 2; x++) { const c = chunk(cx + x, cz + z); cs.push(c); topY = Math.max(topY, c.top); }
    topY = Math.min(CH - 1, topY + 2);
    const lamps = [];
    for (let n = 0; n < 9; n++) {
      const B = cs[n].B, bx = n % 3 * 16, bz = (n / 3 | 0) * 16;
      for (let y = 0; y <= topY; y++) for (let z = 0; z < 16; z++) { const s = y << 8 | z << 4; R.set(B.subarray(s, s + 16), y * SS + (z + bz) * S + bx); }
    }
    const end = (topY + 2) * SS;
    R.fill(0, (topY + 1) * SS, end);
    for (let c = 0; c < 4; c++) L[c].fill(0, 0, end);
    for (let i = 0; i < end; i++) { const b = R[i]; C[i] = cost[b]; if (b && BLOCKS[b].e) lamps.push(i); }
    C.fill(255, (topY + 1) * SS, end);
    for (let y = 0; y <= topY; y++) { const o = y * SS; for (let i = 0; i < S; i++) C[o + i] = C[o + SS - S + i] = C[o + i * S] = C[o + i * S + S - 1] = 255; }
    C.fill(255, 0, SS);
    const A = L[0]; let tail = 0;
    for (let z = 1; z < S - 1; z++) for (let x = 1; x < S - 1; x++) {
      let l = 15; for (let y = topY; y > 0 && l > 0; y--) { const i = y * SS + z * S + x, c = C[i]; if (c === 255) break; if (c > 1) l = Math.max(0, l - 1); A[i] = l; }
    }
    for (let i = SS; i < (topY + 1) * SS; i++) {
      const l = A[i]; if (l < 2) continue;
      if ((C[i + 1] < l && A[i + 1] < l - C[i + 1]) || (C[i - 1] < l && A[i - 1] < l - C[i - 1]) || (C[i + S] < l && A[i + S] < l - C[i + S]) || (C[i - S] < l && A[i - S] < l - C[i - S])) { Q[tail] = i; tail = tail + 1 & QM; }
    }
    spread(A, tail);
    for (let c = 0; c < 3; c++) { const A = L[c + 1]; let t = 0; for (const i of lamps) { A[i] = BLOCKS[R[i]].e[c]; Q[t++] = i; } if (t) spread(A, t); }
  }

  // ---------- meshing ----------
  const MAXQ = 26000, cat = [0, 1, 2, 3].map(() => { const b = new ArrayBuffer(MAXQ * 64); return { b, i16: new Int16Array(b), u8: new Uint8Array(b), n: 0 }; });
  // face: normal, origin, U axis, V axis (U x V = normal)
  const F = [[[1, 0, 0], [1, 0, 1], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 1, 1], [1, 0, 0], [0, 0, -1]],
    [[0, -1, 0], [0, 0, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0]]];
  const off = v => v[1] * SS + v[2] * S + v[0], FO = F.map(f => ({ n: off(f[0]), u: off(f[2]), v: off(f[3]) }));
  const cu = [0, 1, 1, 0], cv = [0, 0, 1, 1], ao = [0, 0, 0, 0], lt = new Float32Array(16);
  function vert(c, x, y, z, n, layer, a, s, r, g, b, corner, wind) {
    const o = c.n++, h = o * 8, q = o * 16; c.i16[h] = x * 64; c.i16[h + 1] = y * 64; c.i16[h + 2] = z * 64; c.i16[h + 3] = n;
    const u = c.u8; u[q + 8] = layer; u[q + 9] = a; u[q + 10] = s; u[q + 11] = corner; u[q + 12] = r; u[q + 13] = g; u[q + 14] = b; u[q + 15] = wind;
  }
  function mesh(cx, cz) {
    light(cx, cz); for (const c of cat) c.n = 0;
    const [A, LR, LG, LB] = L; let lo = CH, hi = 0;
    for (let y = 0; y <= topY; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const i = y * SS + (z + 16) * S + x + 16, b = R[i]; if (!b) continue;
      const k = kind[b], tex = BLOCKS[b].tex;
      if (k === 2) {
        const s = A[i] * 17, r = LR[i] * 17, g = LG[i] * 17, bl = LB[i] * 17, w = b === 27 ? 0 : 255;
        const jx = b === 27 ? 0 : (hash(cx * 16 + x, 5, cz * 16 + z) - .5) * .4, jz = b === 27 ? 0 : (hash(cx * 16 + x, 6, cz * 16 + z) - .5) * .4;
        if (cat[2].n > MAXQ * 4 - 16) continue;
        for (const [x0, z0, x1, z1] of [[.1, .1, .9, .9], [.9, .9, .1, .1], [.1, .9, .9, .1], [.9, .1, .1, .9]])
          for (let q = 0; q < 4; q++) vert(cat[2], x + jx + (cu[q] ? x1 : x0), y + cv[q] * .95, z + jz + (cu[q] ? z1 : z0), 6, tex[0], 255, s, r, g, bl, q, cv[q] ? w : 0);
        lo = Math.min(lo, y); hi = Math.max(hi, y + 1); continue;
      }
      for (let f = 0; f < 6; f++) {
        const o = FO[f], ni = i + o.n; if (y === 0 && f === 3) continue;
        const nb = R[ni]; if (opaque[nb] || (nb === b && k)) continue;
        if (k === 3 && nb && kind[nb] !== 2 && kind[nb] !== 1 && f !== 2) continue;
        let dark = 0;
        for (let q = 0; q < 4; q++) {
          const du = cu[q] ? o.u : -o.u, dv = cv[q] ? o.v : -o.v, a = ni + du, c = ni + dv, d = a + dv;
          const oa = opaque[R[a]], oc = opaque[R[c]], od = oa && oc ? 1 : opaque[R[d]];
          ao[q] = oa && oc ? 0 : 3 - oa - oc - od;
          let n = 1, s = A[ni], r = LR[ni], g = LG[ni], bl = LB[ni];
          if (!oa) { n++; s += A[a]; r += LR[a]; g += LG[a]; bl += LB[a]; } if (!oc) { n++; s += A[c]; r += LR[c]; g += LG[c]; bl += LB[c]; }
          if (!od) { n++; s += A[d]; r += LR[d]; g += LG[d]; bl += LB[d]; }
          const m = 17 / n; lt[q * 4] = s * m; lt[q * 4 + 1] = r * m; lt[q * 4 + 2] = g * m; lt[q * 4 + 3] = bl * m; dark += s;
        }
        const c = cat[k === 3 ? 3 : k ? 2 : dark ? 1 : 0]; if (c.n > MAXQ * 4 - 8) continue;
        const layer = tex[f === 2 ? 0 : f === 3 ? 2 : 1], fl = ao[0] + ao[2] < ao[1] + ao[3] ? 1 : 0, [, O, U, V] = F[f];
        const drop = k === 3 && R[i + SS] !== 12 ? .12 : 0;
        for (let j = 0; j < 4; j++) {
          const q = j + fl & 3, vy = y + O[1] + U[1] * cu[q] + V[1] * cv[q];
          vert(c, x + O[0] + U[0] * cu[q] + V[0] * cv[q], vy > y ? vy - drop : vy, z + O[2] + U[2] * cu[q] + V[2] * cv[q], f, layer, [92, 150, 208, 255][ao[q]], lt[q * 4], lt[q * 4 + 1], lt[q * 4 + 2], lt[q * 4 + 3], q, k === 1 ? 110 : 0);
        }
        if (y < lo) lo = y; if (y + 1 > hi) hi = y + 1;
      }
    }
    const tot = cat.reduce((s, c) => s + c.n, 0), out = new Uint8Array(tot * 16); let p = 0;
    for (const c of cat) { out.set(c.u8.subarray(0, c.n * 16), p); p += c.n * 16; }
    const Lp = new Uint16Array(256 * CH).fill(0xf000);
    for (let y = 0; y <= topY; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) { const i = y * SS + (z + 16) * S + x + 16; Lp[y << 8 | z << 4 | x] = A[i] << 12 | LR[i] << 8 | LG[i] << 4 | LB[i]; }
    meshed.add(key(cx, cz));
    return { x: cx, z: cz, B: chunk(cx, cz).B.slice(), L: Lp, v: out.buffer, n: cat.map(c => c.n / 4 * 6), lo, hi };
  }
  const send = (ms, edit) => postMessage({ t: 'mesh', ms, seq, edit }, ms.flatMap(m => [m.B.buffer, m.L.buffer, m.v]));

  // ---------- scheduling: one small job at a time so edits always jump the queue ----------
  const ping = new MessageChannel(); ping.port1.onmessage = step;
  function kick() { if (!busy) { busy = true; ping.port2.postMessage(0); } }
  function step() {
    busy = false;
    while (dirty.length) { const [x, z] = dirty.shift(); if (meshed.has(key(x, z))) { send([mesh(x, z)], 1); return kick(); } }
    while (list.length) { const [x, z] = list.shift(); if (!meshed.has(key(x, z))) { send([mesh(x, z)]); return kick(); } }
    postMessage({ t: 'idle' });
  }
  onmessage = ({ data: m }) => {
    if (m.t === 'init') {
      init(m.seed); edits = new Map(Object.entries(m.edits || {})); chunks.clear(); meshed.clear(); list = []; dirty = [];
      let s = [8, 8];
      for (let i = 0; i < 4000; i++) { const a = i * .6, r = Math.sqrt(i) * 9, x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r), h = heightAt(x, z); if (h > SEA + 3 && h < 48 && biomeAt(x, z) === 0 && Math.abs(heightAt(x + 14, z) - h) < 5) { s = [x, z]; break; } }
      postMessage({ t: 'spawn', x: s[0] + .5, y: heightAt(s[0], s[1]) + 1, z: s[1] + .5 });
    } else if (m.t === 'view') {
      view = m; list = [];
      for (let z = -m.r; z <= m.r; z++) for (let x = -m.r; x <= m.r; x++) if (x * x + z * z <= m.r * m.r + 2 && !meshed.has(key(m.x + x, m.z + z))) list.push([m.x + x, m.z + z, x * x + z * z]);
      list.sort((a, b) => a[2] - b[2]);
      for (const [k, c] of chunks) { const d = Math.max(Math.abs(c.x - m.x), Math.abs(c.z - m.z)); if (d > m.r + 2) meshed.delete(k); if (d > m.r + 4) chunks.delete(k); }
      kick();
    } else if (m.t === 'set') {
      seq = m.seq; const now = new Map(), later = new Map();
      for (const [x, y, z, b] of m.e) {
        const cx = x >> 4, cz = z >> 4, lx = x & 15, lz = z & 15, c = chunk(cx, cz), i = y << 8 | lz << 4 | lx, id = cx + ',' + cz;
        c.B[i] = b; if (b && y > c.top) c.top = y;
        if (!edits.has(id)) edits.set(id, {}); edits.get(id)[i] = b;
        for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) {
          const near = (!dx || (dx < 0 ? lx === 0 : lx === 15)) && (!dz || (dz < 0 ? lz === 0 : lz === 15));
          (near ? now : later).set(key(cx + dx, cz + dz), [cx + dx, cz + dz]);
        }
      }
      send([...now.values()].filter(p => meshed.has(key(...p))).map(p => mesh(...p)), 1);
      const wait = new Set(dirty.map(p => key(...p)));
      for (const [k, p] of later) if (!now.has(k) && !wait.has(k)) dirty.push(p);
      kick();
    }
  };
}

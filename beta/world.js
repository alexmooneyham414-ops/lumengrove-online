// Block definitions + the background worker that generates, lights and meshes the world.
const CH = 96, SEA = 30;                     // world height, water level
const TILES = ['mossTop','mossSide','amberTop','amberSide','loam','slate','sand','sandstone','logSide','logTop',
  'leafCoral','leafGold','leafIndigo','plank','water','glass','lantern','crysCyan','crysRose','frost','frostSide',
  'brick','riven','pod','tuft','flower','fruit','deep','ore','metal','wick','moon','prism','gilded','crysEmber','glowcap','velvet','roseTop','roseSide','duskTop','duskSide','tuftAmber','tuftRose','puff','leafFrost','oreCinder','oreIron','oreTide','oreVoid','oreStar','meteor','plate','tideBlock','fenTop','fenSide','ashTop','ashSide','capSkin','petal','clay','reed','thorn'];
const BIOMES = ['Coral forest', 'Flame grove', 'Dunes', 'Bell glade', 'Breeze meadow', 'Amber prairie', 'Rose plains', 'Frostfell', 'Crystal barrens', 'Lantern fen', 'Cinder wastes', 'Giant bloom', 'Painted canyon'];
// kind: 0 solid, 1 leaves, 2 plant, 3 water, 4 glass, 8 carried item (never placed in the world)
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
  { n: 'Wick torch', t: ['wick'], k: 2, hard: .05, e: [14, 10, 5], d: 'Your torch. Lights caves and nights, and foes will not appear near it. Make it from one log. Press L to put one down.' },
  { n: 'Moon tile', t: ['moon'], k: 0, hard: 1.2 },
  { n: 'Prism lamp', t: ['prism'], k: 0, hard: .5, e: [9, 9, 15] },
  { n: 'Gilded slate', t: ['gilded'], k: 0, hard: 1.6 },
  { n: 'Ember crystal', t: ['crysEmber'], k: 0, hard: 1, e: [15, 7, 3] },
  { n: 'Glowcap', t: ['glowcap'], k: 2, hard: .05, e: [4, 8, 9] },
  { n: 'Velvet weave', t: ['velvet'], k: 0, hard: .4 },
  { n: 'Dawnblade', k: 8, w: 'blade', d: 'Sweeps through everything in front of you.', st: [3, 5, 2], lc: [1, .72, .36] },
  { n: 'Comet bow', k: 8, w: 'bow', d: 'Hold to draw, let go to loose a burning comet that bursts where it lands.', st: [4, 3, 5], lc: [1, .5, .22] },
  { n: 'Moon ring', k: 8, w: 'ring', d: 'Throw it. It cuts through foes and flies back to your hand.', st: [3, 4, 4], lc: [.45, .9, 1] },
  { n: 'Storm staff', k: 8, w: 'staff', d: 'Lightning that leaps between up to five foes.', st: [4, 3, 4], lc: [.75, .5, 1] },
  { n: 'Quake hammer', k: 8, w: 'hammer', d: 'A slam that sends a shockwave out in every direction.', st: [5, 1, 3], lc: [1, .4, .35] },
  { n: 'Sunlance', k: 8, w: 'lance', d: 'Hold for a ray of pure daylight. Let it cool before it overheats.', st: [5, 5, 5], lc: [1, .9, .55] },
  { n: 'Glimmer', k: 8, d: 'Light won back from the shades. Used to make weapons.' },
  { n: 'Rose turf', t: ['roseTop','roseSide','loam'], k: 0, hard: .5, drop: 3 },
  { n: 'Dusk turf', t: ['duskTop','duskSide','loam'], k: 0, hard: .5, drop: 3 },
  { n: 'Amber tuft', t: ['tuftAmber'], k: 2, hard: .05, drop: 0 },
  { n: 'Rose tuft', t: ['tuftRose'], k: 2, hard: .05, drop: 0 },
  { n: 'Emberpuff', t: ['puff'], k: 2, hard: .05 },
  { n: 'Frost needles', t: ['leafFrost'], k: 1, hard: .2 },
  { n: 'Cinder ore', t: ['oreCinder'], k: 0, hard: 2, drop: 55, lv: 1 },
  { n: 'Rustiron ore', t: ['oreIron'], k: 0, hard: 2.6, lv: 2 },
  { n: 'Tideglass ore', t: ['oreTide'], k: 0, hard: 3.6, drop: 57, lv: 3, e: [2, 5, 6] },
  { n: 'Duskheart ore', t: ['oreVoid'], k: 0, hard: 6, drop: 58, lv: 5, e: [5, 2, 7] },
  { n: 'Fallen star', t: ['oreStar'], k: 0, hard: 9, lv: 6, e: [13, 13, 15] },
  { n: 'Meteor rock', t: ['meteor'], k: 0, hard: 3, lv: 3 },
  { n: 'Rustiron plate', t: ['plate'], k: 0, hard: 2.4 },
  { n: 'Tideglass block', t: ['tideBlock'], k: 0, hard: 2, e: [3, 8, 9] },
  { n: 'Cinder', k: 8, mat: 1, d: 'Burns hot. Used to smelt bars and make wicks.' },
  { n: 'Rustiron bar', k: 8, mat: 1, d: 'Two rustiron ore melted down with a cinder.' },
  { n: 'Tideglass', k: 8, mat: 1, d: 'Found deep down, near the roots of the world.' },
  { n: 'Duskheart', k: 8, mat: 1, d: 'It hums. Only a tideglass pick can free it.' },
  { n: 'Starsteel', k: 8, mat: 1, d: 'Forged from a fallen star.' },
  { n: 'Dusk crown', k: 8, mat: 1, d: 'Taken from the Dusk King. The last piece of the starforged set.' },
  { n: 'Dusk bell', k: 8, mat: 1, d: 'Right click to ring it. The Dusk King will answer.' },
  { n: 'Glow tonic', k: 8, mat: 1, d: 'Right click to drink. Fills your light right up.' },
];
// Seven materials, three things to make from each. Ids 63 to 83.
const TIERS = [
  { n: 'Palewood', m: 11, c: ['#fff0d8', '#dcb490', '#8f6250'], v: [.72, .5, .36], g: 0 },
  { n: 'Slate', m: 19, c: ['#c9c2d8', '#8178a0', '#443b60'], v: [.24, .2, .36], g: 0 },
  { n: 'Rustiron', m: 56, c: ['#f3ece8', '#b9b0b4', '#8a4a38'], v: [.52, .48, .5], g: 0 },
  { n: 'Sunmetal', m: 26, c: ['#fff0b8', '#f5b04c', '#a8542c'], v: [.95, .5, .14], g: .08 },
  { n: 'Tideglass', m: 57, c: ['#f0ffff', '#5fe0dc', '#1b6f92'], v: [.12, .72, .72], g: .4 },
  { n: 'Duskheart', m: 58, c: ['#e6b8ff', '#6a2fb4', '#1a0c30'], v: [.12, .04, .24], g: .15 },
  { n: 'Starforged', m: 59, c: ['#ffffff', '#ffe9a0', '#ff7ab8'], v: [1, .62, .24], g: .3 } ];
TIERS.forEach((T, t) => {
  const lc = [[1, .8, .6], [.7, .65, 1], [1, .9, .85], [1, .7, .3], [.3, .95, 1], [.7, .3, 1], [1, .8, .9]][t], ex = ['', '', '', '', '', ' Each hit gives a little light back.', ' Every swing throws a blade of starlight.'][t];
  BLOCKS.push({ n: T.n + ' blade', k: 8, w: 'blade', tier: t, dmg: [3, 4, 6, 7, 10, 14, 21][t], d: 'Quick, wide cuts.' + ex, st: [1 + t * .66, 5, 2], lc },
    { n: T.n + ' axe', k: 8, axe: t + 1, tier: t, dmg: [4, 6, 8, 10, 14, 19, 28][t], d: 'Slow, heavy hits. Fells trees fast.', st: [1.4 + t * .6, 2, 2], lc },
    { n: T.n + ' pick', k: 8, pick: t + 1, tier: t, dmg: [2, 3, 4, 5, 7, 9, 13][t], d: ['Breaks stone and cinder ore.', 'Can also mine rustiron and sunmetal.', 'Can also mine tideglass and meteor rock.', 'Fast, and mines everything rustiron can.', 'Can also mine duskheart.', 'Can also mine fallen stars.', 'Cuts through anything almost at once.'][t], st: [1 + t * .4, 1 + t * .66, 2], lc });
});
BLOCKS.push(
  { n: 'Tide spear', k: 8, w: 'spear', dmg: 9, d: 'A long, fast thrust that runs through a whole line of foes.', st: [4, 4, 4], lc: [.3, .9, 1] },
  { n: 'Frost bloom', k: 8, w: 'frost', d: 'Throws a flower of ice that freezes everything near it.', st: [3, 3, 5], lc: [.6, .9, 1] },
  { n: 'Void scythe', k: 8, w: 'scythe', dmg: 15, d: 'Spins all the way around you and drinks light from each foe it cuts.', st: [5, 2, 3], lc: [.75, .3, 1] });
BLOCKS.push(   // ids 87 to 93, for the newer lands
  { n: 'Fen turf', t: ['fenTop','fenSide','loam'], k: 0, hard: .5, drop: 3 },
  { n: 'Ash turf', t: ['ashTop','ashSide','loam'], k: 0, hard: .5, drop: 3 },
  { n: 'Lantern cap', t: ['capSkin'], k: 0, hard: .4, e: [5, 11, 9] },
  { n: 'Giant petal', t: ['petal'], k: 0, hard: .3 },
  { n: 'Painted clay', t: ['clay'], k: 0, hard: 1.2 },
  { n: 'Fen reed', t: ['reed'], k: 2, hard: .05, drop: 0 },
  { n: 'Cinder thorn', t: ['thorn'], k: 2, hard: .05, drop: 0, e: [5, 2, 0] });
// ids 94 to 121: armour, four pieces in each of the seven materials
const WEARS = ['helm', 'chestplate', 'leg guards', 'boots'], WEAR_PART = [.2, .4, .25, .15], WEAR_TOTAL = [.12, .22, .32, .42, .52, .62, .72];
TIERS.forEach((T, t) => WEARS.forEach((w, k) => BLOCKS.push({ n: `${T.n} ${w}`, k: 8, wear: k, tier: t, def: WEAR_TOTAL[t] * WEAR_PART[k], d: `Blocks ${Math.round(WEAR_TOTAL[t] * WEAR_PART[k] * 100)}% of harm. A full set blocks ${Math.round(WEAR_TOTAL[t] * 100)}%.` })));
BLOCKS[25].lv = 2;
BLOCKS.forEach(b => { if (b.t) { const T = b.t.map(x => TILES.indexOf(x)); b.tex = T.length === 1 ? [T[0], T[0], T[0]] : T; } });

// The plan of one Delve: a 5 by 5 maze that depends on the world and the number of the Delve. Used by the game and the world builder.
function delveMap(seed, k) {
  let a = (seed ^ Math.imul(k + 11, 0x9E3779B1)) >>> 0; const R = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const D = [[1, 0], [-1, 0], [0, 1], [0, -1]], open = {}, seen = { '2,4': 0 }, from = {}, st = [[2, 4]]; while (st.length) { const [i, j] = st[st.length - 1], o = D.filter(([x, z]) => i + x >= 0 && i + x < 5 && j + z >= 0 && j + z < 5 && seen[(i + x) + ',' + (j + z)] === undefined); if (!o.length) { st.pop(); continue; } const [x, z] = o[R() * o.length | 0], n = [i + x, j + z]; seen[n.join()] = seen[i + ',' + j] + 1; from[n.join()] = [i, j]; open[[i, j, n[0], n[1]].join()] = open[[n[0], n[1], i, j].join()] = 1; st.push(n); }
  const all = Object.keys(seen).filter(c => c !== '2,4').sort((p, q) => seen[q] - seen[p]), kids = {}; for (const c in from) kids[from[c].join()] = 1; const end = all.find(c => !kids[c]), E = end.split(',').map(Number), F = from[end], rest = all.filter(c => c !== end), rooms = [{ i: 2, j: 4, t: 'start' }, { i: E[0], j: E[1], t: 'end' }]; for (let i = rest.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [rest[i], rest[j]] = [rest[j], rest[i]]; }
  rest.forEach((c, n) => { const [i, j] = c.split(',').map(Number); rooms.push({ i, j, t: n < 3 ? 'lamp' : n < 10 ? 'foe' : n < 14 ? 'spike' : n < 17 ? 'loot' : 'rest' }); }); return { open, rooms, end: E, gate: [F[0], F[1], E[0] - F[0], E[1] - F[1]] };
}
// Runs inside a Worker (its source is turned into a blob, so it must not touch outside variables).
function worldWorker(BLOCKS, CH, SEA) {
  const S = 48, SS = S * S, NB = BLOCKS.length;
  const kind = new Uint8Array(NB), opaque = new Uint8Array(NB), cost = new Uint8Array(NB);
  BLOCKS.forEach((b, i) => { kind[i] = b.k; opaque[i] = b.k === 0 ? 1 : 0; cost[i] = b.k === 0 ? 255 : b.k === 1 || b.k === 3 ? 2 : 1; });
  let ver = 2, type = 'normal', perm = new Uint8Array(512), seed = 1, edits = new Map(), seq = 0;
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
    if (type === 'flat') return 34;
    const flat = ver > 1 ? sm(.0, .16, n2(x / 330 + 500, z / 330 - 140)) : 0;
    const c = fbm(x / 230 + 40, z / 230), hill = fbm(x / 75, z / 75 + 90), m = type === 'peaks' ? 1 : sm(.05, .45, n2(x / 310 - 20, z / 310 + 55));
    const r = 1 - Math.abs(n2(x / 120 + 9, z / 120)) * 1.6;
    let h = 34 + c * 17 + hill * 5 + m * Math.max(0, r) ** 2 * 36;
    const q = Math.round(h / 5) * 5;                       // stepped mesas in the highlands
    h += (q - h) * m * .75;
    if (type === 'islands') h -= 9; else if (type !== 'peaks') h += (Math.max(33.6, 35.5 + c * 5 + hill * 1.3) - h) * flat;
    return Math.max(8, Math.min(CH - 14, Math.round(h)));
  }
  function biomeAt(x, z) {
    if (ver > 1) {
      const m = n2(x / 210 - 210, z / 210);
      if (type !== 'peaks' && type !== 'islands' && (type === 'flat' || n2(x / 330 + 500, z / 330 - 140) > .07)) return m < -.1 ? 5 : m > .13 ? 6 : 4;
      if (ver > 3) { const u = n2(x / 260 - 400, z / 260 + 220), w = n2(x / 300 + 610, z / 300 + 33); if (u > .17) return w > 0 ? 12 : 9; if (u < -.17) return w > 0 ? 10 : 11; }
      const t = n2(x / 270 + 300, z / 270 - 70), k = n2(x / 230 + 77, z / 230 + 31); if (t > .28) return 2; if (t < -.24) return 7; if (k < -.24) return 3; if (k > .27) return 8; return m > .05 ? 1 : 0;
    }
    const t = n2(x / 270 + 300, z / 270 - 70); if (t > .3) return 2; if (t < -.27) return 3; return n2(x / 190 - 210, z / 190) > .05 ? 1 : 0; }

  // ---------- towns, camps and ruins ----------
  // One square of 224 blocks holds at most one. The seed decides, so friends find the same ones.
  const towns = new Map(); let home = [0, 0], skip = new Set();
  function townAt(cx, cz) {
    const id = cx + ':' + cz; if (towns.has(id)) return towns.get(id); let out = null; const h1 = s => hash(cx * 7 + 3, 4000 + s, cz * 5 - 2);
    if (ver > 4 && !skip.has(id) && h1(1) < .85) for (let n = 0; n < 6 && !out; n++) {
      const x = cx * 224 + 34 + (h1(10 + n) * 156 | 0), z = cz * 224 + 34 + (h1(20 + n) * 156 | 0), y = heightAt(x, z), t = h1(2) < .6 ? 0 : h1(2) < .8 ? 1 : 2, bio = biomeAt(x, z), far = t ? 8 : 15; if (y < SEA + 4 || y > 60 || Math.hypot(x - home[0], z - home[1]) < 48 || Math.hypot(x - HOLX, z - HOLZ) < 420 || Math.hypot(x - 8000, z - 2600) < 220 || Math.abs(x + 12000) < 400 || Math.abs(x + 16000) < 400) continue;
      let ok = true; for (let i = 0; i < 8 && ok; i++) { const a = i * .785, h = heightAt(Math.round(x + Math.cos(a) * far), Math.round(z + Math.sin(a) * far)); if (Math.abs(h - y) > (t ? 4 : 5) || h < SEA + 2) ok = false; } if (!ok) continue;
      const plots = [], m = t === 0 ? 4 + (h1(3) * 3 | 0) : t === 1 ? 2 : 1, a0 = h1(4) * 6.283; for (let i = 0; i < m; i++) { const a = a0 + i / m * 6.283 + (h1(30 + i) - .5) * .3, r = t === 0 ? 14 + h1(40 + i) * 3 : t === 1 ? 7 : 0, px = Math.round(x + Math.cos(a) * r), pz = Math.round(z + Math.sin(a) * r), ex = x - px, ez = z - pz, d = Math.abs(ex) > Math.abs(ez) ? [Math.sign(ex), 0] : [0, Math.sign(ez) || 1]; plots.push({ x: px, z: pz, y: heightAt(px, pz), d }); }
      out = { id, x, z, y, t, f: bio === 2 || bio === 12 || bio === 10 ? 1 : bio === 7 ? 2 : 0, plots, R: t === 0 ? 23 : 13 };
    }
    towns.set(id, out); return out;
  }
  const townsBy = (x, z, r) => { const o = []; for (let a = Math.floor((x - r) / 224); a <= Math.floor((x + r) / 224); a++) for (let b = Math.floor((z - r) / 224); b <= Math.floor((z + r) / 224); b++) { const t = townAt(a, b); if (t) o.push(t); } return o; };
  function build(T, B, ox, oz) {
    const set = (x, y, z, b) => { x -= ox; z -= oz; if (x < 0 || z < 0 || x > 15 || z > 15 || y < 3 || y >= CH - 1) return; B[y << 8 | z << 4 | x] = b; }, mine = (x, z) => x >= ox && z >= oz && x < ox + 16 && z < oz + 16;
    const pad = (x, z, y, b, up) => { if (!mine(x, z)) return; for (let i = 1; i < 6; i++) { const q = y - i << 8 | (z - oz) << 4 | x - ox, o = B[q]; if (!o || kind[o]) B[q] = 4; } set(x, y, z, b); for (let i = 1; i <= up; i++) set(x, y + i, z, 0); }, disc = (x, z, R, f) => { const n = Math.ceil(R); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const d = Math.hypot(i, j); if (d <= R) f(x + i, z + j, d, i, j); } };
    const F = T.f, road = [19, 6, 30][F];
    if (T.t === 0) {
      for (const p of T.plots) { const n = Math.ceil(Math.hypot(p.x - T.x, p.z - T.z)), ex = p.x + p.d[0] * 5, ez = p.z + p.d[1] * 5; for (let i = 0; i <= n; i++) for (const w of [0, 1]) { const x = Math.round(T.x + (ex - T.x) * i / n) + (p.d[1] ? w : 0), z = Math.round(T.z + (ez - T.z) * i / n) + (p.d[0] ? w : 0); if (!mine(x, z)) continue; const y = heightAt(x, z); pad(x, z, y, road, 3); } }
      disc(T.x, T.z, 4.4, (x, z, d) => pad(x, z, T.y, d > 3.5 ? road : 28, 6)); const post = [[30, 7, 7, 29], [6, 91, 6, 14], [17, 7, 17, 15]][F]; post.forEach((b, i) => set(T.x, T.y + 1 + i, T.z, b)); if (!F) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(T.x + a, T.y + 3, T.z + b, 20);
      T.plots.forEach((p, i) => { const q = T.plots[(i + 1) % T.plots.length], x = Math.round((p.x + q.x) / 2 * .8 + T.x * .2), z = Math.round((p.z + q.z) / 2 * .8 + T.z * .2), y = heightAt(x, z); if (Math.hypot(x - T.x, z - T.z) < 7.5 || Math.hypot(p.x - q.x, p.z - q.z) < 11) return; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const e = Math.abs(a) === 2 || Math.abs(b) === 2; pad(x + a, z + b, y, e ? 7 : F === 1 ? 5 : 3, 3); if (!e) set(x + a, y + 1, z + b, F === 2 ? 22 : a ? 23 : 45); } });
    }
    if (T.t === 1) { disc(T.x, T.z, 3, (x, z) => pad(x, z, T.y, 19, 4)); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(T.x + a, T.y + 1, T.z + b, 52); set(T.x, T.y + 1, T.z, 31); }
    T.plots.forEach((p, k) => {
      const { x: hx, z: hz, y, d } = p, at = (a, b) => [hx - a * d[1] + b * d[0], hz + a * d[0] + b * d[1]], put = (a, h, b, id) => { const [x, z] = at(a, b); set(x, y + h, z, id); }, flat = (n, up, id) => { for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const [x, z] = at(a, b); pad(x, z, y, id, up); } }, door = b => { for (const a of [-1, 0, 1]) for (const e of [0, 1, 2]) { const [x, z] = at(a, b + e + 1); pad(x, z, y, road, 4); } for (let h = 1; h < 4; h++) put(0, h, b, 0); };
      if (T.t === 1) { flat(3, 5, 11); for (let b = -2; b <= 2; b++) for (let i = 0; i < 4; i++) for (const h of [1 + i, 2 + i]) { put(-3 + i, h, b, b % 2 ? 33 : 90); put(3 - i, h, b, b % 2 ? 33 : 90); } for (const a of [-2, -1, 0, 1, 2]) for (let h = 1; h < 5 - Math.abs(a); h++) put(a, h, -2, 33); put(-1, 1, -1, 14); return; }
      if (T.t === 2) {      // a watchtower that lost a fight, with something worth taking still inside
        disc(hx, hz, 5.3, (x, z, r) => pad(x, z, y, r > 4 ? 19 : 52, 16)); disc(hx, hz, 4.6, (x, z, r, i, j) => { if (r < 3.5) return; const top = 6 + (hash(x, 8, z) * 7 | 0) - (i > 1 ? 3 : 0); for (let h = 1; h <= top; h++) if (hash(x, h, z) > .07) set(x, y + h, z, h % 5 === 0 ? 30 : hash(z, h, x) < .3 ? 19 : 4); }); for (const a of [-1, 0, 1]) for (let b = 3; b < 6; b++) for (let h = 1; h < 5; h++) put(a, h, b, 0);
        put(0, 1, -1, 30); put(0, 2, -1, hash(hx, 77, hz) < .45 ? 51 : 26); put(-1, 1, -2, 26); put(1, 1, -2, 16); put(2, 1, -2, 26); put(-2, 1, 1, 52); return; }
      if (F === 0) {        // a round house under a tall crooked hat
        disc(hx, hz, 4.6, (x, z) => pad(x, z, y, 11, 12)); disc(hx, hz, 3.6, (x, z, r) => { if (r > 2.7) for (let h = 1; h < 5; h++) set(x, y + h, z, h === 1 ? 18 : 11); }); for (const [a, b] of [[3, 0], [-3, 0], [0, -3]]) put(a, 2, b, 13); const lean = hash(hx, 5, hz) < .5 ? 1 : -1, roof = [33, 9, 90][k % 3]; for (let i = 0; i < 6; i++) disc(hx + (i > 3 ? lean : 0), hz, [4.6, 3.6, 2.6, 1.6, 1, .4][i], (x, z) => set(x, y + 5 + i, z, roof)); set(hx + lean, y + 11, hz, 20); disc(hx, hz, 2.4, (x, z) => set(x, y + 5, z, 0)); put(0, 5, 0, 14); put(-2, 1, -1, 8); put(2, 1, -1, 7); door(3); return; }
      if (F === 1) {        // stacked clay rooms with a lamp on the roof
        flat(4, 11, 6); for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const e = Math.abs(a) === 3 || Math.abs(b) === 3; if (e) for (let h = 1; h < 5; h++) put(a, h, b, h === 3 ? 6 : 91); put(a, 5, b, 91); if (Math.abs(a) < 3 && b < 2 && b > -3 && (Math.abs(a) === 2 || b === 1 || b === -2)) for (let h = 6; h < 9; h++) put(a, h, b, h === 7 && !a ? 13 : 6); if (Math.abs(a) < 3 && b < 2 && b > -3) put(a, 9, b, 91); } for (const a of [-3, 3]) for (const b of [-3, 3]) put(a, 6, b, 14); for (const a of [-3, 3]) put(a, 2, 0, 13); put(0, 10, 0, 31); put(2, 4, 2, 14); door(3); return; }
      flat(4, 11, 7); for (let b = -4; b <= 4; b++) for (let i = 0; i < 5; i++) { put(-4 + i, 1 + i * 2, b, 17); put(-4 + i, 2 + i * 2, b, 17); put(4 - i, 1 + i * 2, b, 17); put(4 - i, 2 + i * 2, b, 17); }      // a steep frost hall
      for (const b of [-3, 3]) for (let a = -3; a <= 3; a++) for (let h = 1; h <= 8 - Math.abs(a) * 2; h++) put(a, h, b, h === 3 && Math.abs(a) === 2 ? 13 : b === 3 && h > 5 ? 15 : 11); put(0, 6, 0, 14); put(0, 10, 4, 15); put(0, 10, -4, 15); for (let h = 1; h < 4; h++) put(0, h, 4, 0); door(3);
    });
  }

  // The Hollow: a far-off bowl under a dead sky. Pale ribs lean in over it, broken land hangs above, and an altar waits in the middle.
  const HOLX = 8000, HOLZ = 8000;
  function hollow(cx, cz) {
    const B = new Uint8Array(256 * CH), ox = cx * 16, oz = cz * 16;
    const set = (x, y, z, b, soft) => { x = Math.round(x) - ox; z = Math.round(z) - oz; y = Math.round(y); if (x < 0 || z < 0 || x > 15 || z > 15 || y < 1 || y >= CH - 1) return; const i = y << 8 | z << 4 | x; if (!soft || !B[i]) B[i] = b; };
    const floor = (x, z) => { const d = Math.hypot(x - HOLX, z - HOLZ), calm = Math.max(1 - sm(14, 26, d), 1 - sm(8, 14, Math.hypot(x - HOLX, z - HOLZ - 78))); return Math.round(30 + fbm(x / 34, z / 34) * 5 * (1 - calm) + sm(114, 146, d) * 60); };
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const wx = ox + x, wz = oz + z, d = Math.hypot(wx - HOLX, wz - HOLZ), h = Math.min(CH - 6, floor(wx, wz)), rim = d > 113, crack = Math.abs(n2(wx / 21, wz / 21)) < .035 && d > 15 && !rim, r = hash(wx, 5, wz), p = n2(wx / 26 + 40, wz / 26);
      for (let y = 0; y <= h; y++) B[y << 8 | z << 4 | x] = y < 3 || rim ? 24 : y === h ? (crack ? (p > 0 ? 16 : 31) : d < 14 ? 28 : p > .12 ? 88 : p < -.18 ? 42 : 52) : 52;
      if (!rim && !crack && d > 16) { if (r < .012) B[h + 1 << 8 | z << 4 | x] = 32; else if (r > .97 && p > .12) B[h + 1 << 8 | z << 4 | x] = 93; }
    }
    for (let k = 0; k < 11; k++) {      // ribs
      const a = k / 11 * 6.283 + .3, l = .75 + hash(k, 1, 7) * .35; for (let t = 0; t < 1; t += .012) { const r = 66 - 44 * t ** 1.6 * l, y = 28 + Math.sin(t * 1.75) * 50 * l, R = 2.9 - t * 1.9, x = HOLX + Math.cos(a) * r, z = HOLZ + Math.sin(a) * r; if (x < ox - 4 || x > ox + 20 || z < oz - 4 || z > oz + 20) continue; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (let q = -3; q <= 3; q++) if (i * i + j * j + q * q <= R * R) set(x + i, y + j, z + q, (Math.round(y + j) % 9) ? 28 : 30); }
    }
    for (let k = 0; k < 26; k++) {      // land that broke off and never came down
      const a = hash(k, 2, 3) * 6.283, r = 30 + hash(k, 3, 3) * 76, x = Math.round(HOLX + Math.cos(a) * r), z = Math.round(HOLZ + Math.sin(a) * r), y = 56 + hash(k, 4, 3) * 24 | 0, R = 3 + hash(k, 5, 3) * 5; if (x < ox - 10 || x > ox + 26 || z < oz - 10 || z > oz + 26 || Math.hypot(x - HOLX, z - HOLZ - 78) < 18) continue;
      for (let i = -8; i <= 8; i++) for (let q = -8; q <= 8; q++) { const e = Math.hypot(i, q) + n2((x + i) / 4, (z + q) / 4) * 1.6; if (e > R) continue; const deep = Math.round((R - e) * 1.5); for (let j = -deep; j <= 0; j++) set(x + i, y + j, z + q, j === 0 ? 42 : j === -deep && hash(x + i, k, z + q) < .16 ? 20 : 52); }
      const c = [15, 16, 31][k % 3]; for (let j = 1; j < 3 + R; j++) { set(x, y + j, z, c); if (j < R * .5) { set(x + 1, y + j, z, c); set(x, y + j, z + 1, c); } }
    }
    for (let k = 0; k < 6; k++) { const a = k * 1.047, x = HOLX + Math.cos(a) * 11.5, z = HOLZ + Math.sin(a) * 11.5; for (let j = 1; j < 6; j++) set(x, 30 + j, z, 30); set(x, 36, z, 29); }     // the altar: one lamp for each core
    for (let i = -2; i <= 2; i++) for (let q = -2; q <= 2; q++) set(HOLX + i, 31, HOLZ + q, Math.abs(i) + Math.abs(q) < 2 ? 29 : 30);
    const e = edits.get(cx + ',' + cz); if (e) for (const i in e) B[i] = e[i];
    let top = 0; for (let i = B.length - 1; i >= 0; i--) if (B[i]) { top = i >> 8; break; }
    return { B, top };
  }
  function delve(cx, cz) {      // rooms cut out of deepstone, far away from everything
    const B = new Uint8Array(256 * CH), ox = cx * 16, oz = cz * 16, k = Math.floor((oz + 8) / 160), M = k >= 0 ? delveMap(seed, k) : null, set = (x, y, z, b) => { x -= ox; z -= oz; if (x >= 0 && z >= 0 && x < 16 && z < 16) B[y << 8 | z << 4 | x] = b; }; for (let y = 0; y < 46; y++) for (let i = 0; i < 256; i++) B[y << 8 | i] = 24;
    if (M) { const C = (i, j) => [-12000 + (i - 2) * 14, k * 160 + 80 + (j - 2) * 14]; for (const r of M.rooms) { const [x, z] = C(r.i, r.j); if (x < ox - 24 || x > ox + 40 || z < oz - 24 || z > oz + 40) continue; const h = r.t === 'end' ? 8 : 5;
      for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) { const w = Math.abs(a) === 5 || Math.abs(b) === 5; for (let y = 0; y < h; y++) set(x + a, 31 + y, z + b, w ? hash(x + a, y, z + b) < .25 ? 19 : 4 : 0); set(x + a, 30, z + b, r.t === 'spike' ? 52 : r.t === 'end' ? 28 : hash(x + a, 1, z + b) < .2 ? 30 : 19); set(x + a, 31 + h, z + b, 4); }
      for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (M.open[[r.i, r.j, r.i + dx, r.j + dz].join()]) for (let q = 5; q < 8; q++) for (let w = -1; w <= 1; w++) { const X = x + dx * q + (dz ? w : 0), Z = z + dz * q + (dx ? w : 0), g = q === 7 && (M.gate.join() === [r.i, r.j, dx, dz].join() || M.gate.join() === [r.i + dx, r.j + dz, -dx, -dz].join()); set(X, 30, Z, 19); for (let y = 0; y < 4; y++) set(X, 31 + y, Z, g ? 30 : 0); set(X, 35, Z, 4); }
      for (const [a, b] of [[4, 4], [-4, -4], [4, -4], [-4, 4]]) if (r.t !== 'foe' || a === b) set(x + a, 31 + h - 1, z + b, r.t === 'end' ? 29 : r.t === 'start' || r.t === 'rest' ? 14 : 20); if (r.t === 'lamp') { set(x, 31, z, 30); set(x, 32, z, 19); } if (r.t === 'loot') { set(x, 31, z, 30); set(x, 32, z, [26, 15, 31][hash(x, 3, z) * 3 | 0]); set(x + 2, 31, z, 26); set(x - 2, 31, z, 49); set(x, 31, z + 2, 49); } if (r.t === 'rest') { set(x + 2, 31, z, 23); set(x - 2, 31, z, 23); set(x + 2, 30, z, 3); set(x - 2, 30, z, 3); } } }
    const e = edits.get(cx + ',' + cz); if (e) for (const i in e) B[i] = e[i]; return { B, top: 46 };
  }
  function party(cx, cz) {      // a round track, a wall on each side, and a field in the middle
    const B = new Uint8Array(256 * CH), ox = cx * 16, oz = cz * 16; for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) { const X = ox + x + 16000, Z = oz + z, i = z << 4 | x, set = (y, b) => { B[y << 8 | i] = b; }, o = Math.hypot(X / 66, Z / 48), n = Math.hypot(X / 54, Z / 36), r = Math.hypot(X, Z); if (r > 92) continue; const lo = Math.max(2, 30 - Math.floor(18 * Math.max(0, 1 - (r / 92) ** 4)) - 2); for (let y = lo; y < 30; y++) set(y, 4); const track = o < 1 && n > 1, a = Math.floor((Math.atan2(Z / 42, X / 60) + 3.1416) * 14);
      set(30, track ? Math.abs(Z) < 2 && X > 0 ? (X + Z & 1) ? 28 : 24 : 19 : n < 1 ? (Math.floor(X / 6) + Math.floor(Z / 6) & 1 ? 41 : 1) : 1);
      const wall = o >= 1 && Math.hypot(X / 67.5, Z / 49.5) < 1 || n <= 1 && Math.hypot(X / 52.5, Z / 34.5) > 1; if (wall) { set(31, a & 1 ? 33 : 26); set(32, a & 1 ? 33 : 26); if (a % 7 === 0) set(33, 14); }
      if (n < 1 && !wall) { for (const [p, q, w, h] of [[14, 9, 1, 4], [14, -9, 1, 4], [24, 0, 1, 3], [6, 17, 4, 1], [6, -17, 4, 1]]) if (Math.abs(Math.abs(X) - p) <= w && Math.abs(Z - q) <= h) { set(31, 18); if (Math.abs(Z - q) === h) set(32, 14); } }
      if (o > 1.12 && r < 88 && hash(X, 5, Z) < .16) set(31, [21, 22, 45][hash(X, 6, Z) * 3 | 0]); }
    const e = edits.get(cx + ',' + cz); if (e) for (const i in e) B[i] = e[i]; return { B, top: 40 };
  }
  // The Lantern Garden: a small island in the clouds with three more around it. The bridges come with the lights you find
  function garden(cx, cz) {
    const B = new Uint8Array(256 * CH), ox = cx * 16, oz = cz * 16; for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) { const X = ox + x - 8000, Z = oz + z - 2600, i = z << 4 | x, set = (y, b) => { B[y << 8 | i] = b; };
      [[0, 0, 18], [44, 0, 12], [0, 44, 12], [-44, 0, 12]].forEach(([a, b, R], k) => { const d = Math.hypot(X - a, Z - b), e = d + n2(X / 6, Z / 6) * 1.8; if (e > R) return; const deep = Math.ceil((R - e) * .9 + 1.5); for (let y = 40 - deep; y < 40; y++) set(y, y > 37 ? 3 : 4); const ring = k ? d < 3.2 : d < 4.4; set(40, ring ? 28 : [1, 87, 42, 41][k]);
        if (d < 1.2) { set(41, 30); return; } if (ring) return; const r = hash(X, 7, Z), post = k ? Math.abs(d - 8.5) < .6 && Math.abs(Math.atan2(Z - b, X - a) * 8 / 6.283 % 1) < .09 : Math.abs(d - 13) < .6 && Math.abs(Math.atan2(Z, X) * 12 / 6.283 % 1) < .08; if (post) { set(41, 30); set(42, 14); return; }
        if (e < R - 1.5 && !(Math.abs(X - a) < 2 || Math.abs(Z - b) < 2)) { if (r < .2) set(41, k === 1 ? 92 : k === 2 ? 44 : 21); else if (r < .3) set(41, [22, 32, 32, 45][k]); else if (r > .985) set(41, 23); } }); }
    const e = edits.get(cx + ',' + cz); if (e) for (const i in e) B[i] = e[i]; return { B, top: 50 };
  }
  function gen(cx, cz) {
    if (Math.abs(cx - 500) < 8 && Math.abs(cz - 162) < 8) return garden(cx, cz);
    if (Math.abs(cx + 1000) < 8 && Math.abs(cz) < 8) return party(cx, cz);
    if (Math.abs(cx + 750) < 7 && cz > -3) return delve(cx, cz);
    if (Math.abs(cx - 500) < 11 && Math.abs(cz - 500) < 11) return hollow(cx, cz);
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
        else if (bio === 12) b = y > h - 18 ? ((y + (n2(wx / 40, wz / 40) * 4 | 0)) % 7 < 4 ? 91 : 6) : 4;
        else if (steep) b = 4;
        else if (y === h) b = snow || bio === 7 ? 17 : bio === 1 || bio === 5 ? 2 : bio === 6 ? 41 : bio === 8 ? 42 : bio === 9 ? 87 : bio === 10 ? 88 : 1;
        else b = y > h - 4 ? 3 : 4;
        if (b !== 24 && b !== 12 && y <= carveTop) {
          const p = lerpG(x, y, z, 0), q = lerpG(x, y, z, 1);
          if (p * p + q * q < .011 + (y < 24 ? .008 : 0)) {
            b = 0;
            if (under && y < h - 6) { const r = hash(wx, y, wz); if (r < .014) b = y < 20 && r > .004 ? 31 : r < .008 ? 15 : 16; }
          } else if (ver < 3 && b === 4 && y < 50 && n3(wx / 4.5, y / 4.5, wz / 4.5) > .5) b = 25;
        }
        under = b > 0 && kind[b] === 0;
        B[y << 8 | z << 4 | x] = b;
      }
      if (h > SEA + 1 && h < CH - 3 && !steep && !snow && B[h << 8 | z << 4 | x]) {
        const r = hash(wx, 777, wz), i = (h + 1) << 8 | z << 4 | x, patch = n2(wx / 11, wz / 11);
        if (bio > 8) {
          if (bio === 9) { const low = patch < -.12 && H(x + 1, z) >= h && H(x - 1, z) >= h && H(x, z + 1) >= h && H(x, z - 1) >= h; if (low) B[h << 8 | z << 4 | x] = 12; else if (r < .34) B[i] = 92; else if (r > .975) B[i] = 32; }
          else if (bio === 10) { if (r < .07) B[i] = 93; else if (r > .994) B[i] = 45; else if (r > .97) B[h << 8 | z << 4 | x] = r > .99 ? 47 : 52; }
          else if (bio === 11) { if (r < .3) B[i] = 21; else if (r > .8) B[i] = r > .93 ? 45 : 22; else if (r > .79) B[i] = 23; }
          else if (r < .02) B[i] = 43; else if (r > .996) B[i] = 23;
        } else if (bio === 2) { if (r < .004) B[i] = 23; } else if (bio === 3 && r > .93 && r < .95) B[i] = 32; else if (bio === 7) { if (r > .99) B[i] = 22; } else if (bio === 8) { if (r < .1) B[i] = 44; else if (r > .985) B[i] = 32; }
        else if (bio > 3) { const g = bio === 5 ? 43 : bio === 6 ? 44 : 21, d = patch > .1 ? .13 : .02; if (r < .34 + patch * .35) B[i] = g; else if (r > 1 - d) B[i] = bio === 5 ? 45 : bio === 6 ? (r > 1 - d * .3 ? 45 : 22) : patch > .32 ? 45 : 22; else if (r > .8 && r < .803) B[i] = 23; }
        else if (r < .16 + patch * .22) B[i] = 21; else if (r > .985 - Math.max(0, patch) * .04) B[i] = 22; else if (r > .955 && r < .9585) B[i] = 23;
      }
    }
    const by = townsBy(ox + 8, oz + 8, 46);
    // trees: one jittered candidate per 6x6 cell, looked up from neighbouring cells too
    const put = (x, y, z, b, over) => { if (x < 0 || z < 0 || x > 15 || z > 15 || y >= CH) return; const i = y << 8 | z << 4 | x, o = B[i]; if (o === 0 || kind[o] === 2 || (over && kind[o] === 1)) B[i] = b; };
    for (let gz = Math.floor((oz - 4) / 6); gz <= Math.floor((oz + 19) / 6); gz++) for (let gx = Math.floor((ox - 4) / 6); gx <= Math.floor((ox + 19) / 6); gx++) {
      const wx = gx * 6 + (hash(gx, 1, gz) * 5 | 0), wz = gz * 6 + (hash(gx, 2, gz) * 5 | 0), x = wx - ox, z = wz - oz;
      if (x < -4 || z < -4 || x > 19 || z > 19 || by.some(t => Math.hypot(wx - t.x, wz - t.z) < t.R + 2)) continue;
      const h = H(x, z), bio = biomeAt(wx, wz), r = hash(gx, 3, gz), v = hash(gx, 4, gz);
      if (h <= SEA + 1 || h > 62 || bio === 2 || r > [.55, .22, 0, .5, .035, .02, .05, .4, .16, .34, .2, .3, .1][bio]) continue;
      if (Math.max(Math.abs(H(x + 1, z) - H(x - 1, z)), Math.abs(H(x, z + 1) - H(x, z - 1))) > 2) continue;
      if (x >= 0 && z >= 0 && x < 16 && z < 16 && !B[h << 8 | z << 4 | x]) continue;
      const disc = (y, R, b) => { for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) if (dx * dx + dz * dz <= R * R + .5) put(x + dx, y, z + dz, b); };
      let th;
      if (bio === 9) {                                     // lantern tree: a tall stem under a wide glowing cap
        th = 5 + (v * 7 | 0); const y = h + th, R = 2 + v * 1.7; for (let i = 1; i <= th; i++) put(x, h + i, z, 7, true); disc(y + 1, R, 89); disc(y + 2, R - 1.2, 89);
        for (let a = 0; a < 8; a++) if (hash(wx, 30 + a, wz) < .5) put(x + Math.round(Math.cos(a * .785) * R), y, z + Math.round(Math.sin(a * .785) * R), 89); continue; }
      if (bio === 10) {                                    // burnt spikes with an ember heart
        const n = 3 + (v * 8 | 0); for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const d = Math.abs(dx) + Math.abs(dz), t = d ? Math.round((n - d * 2) * hash(wx + dx, 8, wz + dz)) : n; for (let i = -1; i < t; i++) put(x + dx, h + 1 + i, z + dz, !d && i > n - 3 ? 31 : 52, true); } continue; }
      if (bio === 11) {                                    // a flower as big as a tree
        th = 6 + (v * 5 | 0); const y = h + th; for (let i = 1; i <= th; i++) put(x, h + i, z, 7, true); put(x, y + 1, z, 20);
        for (let a = 0; a < 5; a++) { const c = Math.cos(a * 1.2566 + v * 6), s = Math.sin(a * 1.2566 + v * 6); for (let q = 1; q < 4.2; q += .5) for (const w of [-.8, 0, .8]) put(x + Math.round(c * q - s * w * (q < 3.4 ? 1 : 0)), y + (q > 3.2 ? 1 : 0), z + Math.round(s * q + c * w * (q < 3.4 ? 1 : 0)), 90); } continue; }
      if (bio === 12) {                                    // layered stone pillars
        const n = 7 + (v * 12 | 0); for (let i = -3; i < n; i++) { const R = 1.5 + v + Math.sin(i * .9 + v * 9) * .5; for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (dx * dx + dz * dz <= R * R) put(x + dx, h + 1 + i, z + dz, (h + i) % 5 < 3 ? 91 : 6, true); } continue; }
      if (bio === 8) {                                     // crystal spire
        const c = [15, 16, 31][v * 3 | 0], n = 4 + (hash(gx, 8, gz) * 6 | 0); for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const d = Math.abs(dx) + Math.abs(dz), t = d ? Math.round((n - d * 2.6) * (.6 + hash(wx + dx, 8, wz + dz) * .5)) : n; for (let i = -1; i < t; i++) put(x + dx, h + 1 + i, z + dz, c, true); } continue; }
      if (bio === 7) {                                     // needle tree: stacked cones
        th = 7 + (v * 5 | 0); for (let i = 1; i <= th; i++) put(x, h + i, z, 7, true); for (let i = 3; i <= th + 2; i++) disc(h + i, i > th ? .4 : (th + 2 - i) * .22 + ((th - i) % 3 + 3) % 3 * .75 + .3, 46); continue; }
      if (bio >= 4 && v < .4) {                            // lone boulder on the plains
        const R = 1.3 + v * 3; for (let dy = -1; dy < 3; dy++) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (dx * dx + dz * dz * 1.2 + dy * dy * 1.7 < R * R) put(x + dx, h + 1 + dy, z + dz, (dx * 7 + dz * 3 + dy) % 4 ? 4 : 19, true); continue; }
      if (bio === 0 || bio === 4 || bio === 6) {            // parasol tree: flat stacked discs
        th = 6 + (v * 4 | 0); const y = h + th;
        for (let i = 1; i <= th; i++) put(x, h + i, z, 7, true);
        disc(y, 3.3, 8); disc(y + 1, 2.1, 8); if (v > .5) disc(y - 3, 1.5, 8);
        for (let i = 0; i < 4; i++) if (hash(wx, i, wz) < .15) put(x + [2, -2, 1, -1][i], y - 1, z + [1, -1, -2, 2][i], 20);
      } else if (bio === 1 || bio === 5) {                              // flame tree: slim teardrop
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
    // ore veins: short random walks through the slate, richer things deeper down
    const vein = (id, tries, lo, hi, len, s) => { for (let i = 0; i < tries; i++) { let r = k => hash(ox + i * 7 + k, id * 31 + s, oz + i * 13), x = r(1) * 16 | 0, z = r(2) * 16 | 0, y = lo + r(3) * (hi - lo) | 0; for (let j = 0; j < len; j++) { const q = y << 8 | z << 4 | x; if (y > 1 && y < CH && (B[q] === 4 || (B[q] === 24 && y > 1 && id > 48))) B[q] = id; const d = r(10 + j) * 6 | 0; if (d < 2) x = Math.min(15, Math.max(0, x + d * 2 - 1)); else if (d < 4) z = Math.min(15, Math.max(0, z + d * 2 - 5)); else y += d * 2 - 9; } } };
    if (ver > 2) vein(25, 6, 4, 40, 6, 6); vein(47, 9, 6, 62, 7, 1); vein(48, 8, 4, 46, 6, 2); vein(49, 4, 3, 17, 5, 3); if (hash(cx, 91, cz) < .6) vein(50, 1, 2, 7, 4, 4); if (hash(cx, 92, cz) < .06) vein(51, 1, 2, 5, 2, 5);
    if (ver > 2 && type !== 'flat' && hash(cx, 93, cz) < .009) {     // a meteor crater with fallen stars at its heart
      const h = H(8, 8); if (h > SEA + 3 && h < CH - 14) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 8, z - 8); if (d > 6.6) continue; const f = h - 4 + Math.round(d * d * .1) + (d > 5.6 ? 1 : 0); for (let y = f + 1; y < CH; y++) B[y << 8 | z << 4 | x] = 0; for (let y = f - 2; y <= f; y++) B[y << 8 | z << 4 | x] = 52; if (d < 1.5) for (let y = f; y < f + 2 - d; y++) B[y << 8 | z << 4 | x] = 51; else if (hash(ox + x, 94, oz + z) < .08) B[f << 8 | z << 4 | x] = 31; }
    }
    for (const t of by) if (Math.abs(t.x - ox - 8) < t.R + 10 && Math.abs(t.z - oz - 8) < t.R + 10) build(t, B, ox, oz);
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
  const MAXQ = 26000, cat = [0, 1, 2, 3, 4].map(() => { const b = new ArrayBuffer(MAXQ * 64); return { b, i16: new Int16Array(b), u8: new Uint8Array(b), n: 0 }; });
  // face: normal, origin, U axis, V axis (U x V = normal)
  const F = [[[1, 0, 0], [1, 0, 1], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 1, 1], [1, 0, 0], [0, 0, -1]],
    [[0, -1, 0], [0, 0, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0]]];
  const off = v => v[1] * SS + v[2] * S + v[0], FO = F.map(f => ({ n: off(f[0]), u: off(f[2]), v: off(f[3]) }));
  const cu = [0, 1, 1, 0], cv = [0, 0, 1, 1], ao = [0, 0, 0, 0], lt = new Float32Array(16);
  function vert(c, x, y, z, n, layer, a, s, r, g, b, corner, wind) {
    const o = c.n++, h = o * 8, q = o * 16; c.i16[h] = x * 64; c.i16[h + 1] = y * 64; c.i16[h + 2] = z * 64; c.i16[h + 3] = n;
    const u = c.u8; u[q + 8] = layer; u[q + 9] = a; u[q + 10] = s; u[q + 11] = corner; u[q + 12] = r; u[q + 13] = g; u[q + 14] = b; u[q + 15] = wind;
  }
  const SLOT = [1, 0, 2, 5, 3, 4];      // the order they are stored in: -x, +x, top, +z, -z, bottom
  function mesh(cx, cz) {
    light(cx, cz); for (const c of cat) c.n = 0;
    const [A, LR, LG, LB] = L; let lo = CH, hi = 0;
    for (let y = 0; y <= topY; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
      const i = y * SS + (z + 16) * S + x + 16, b = R[i]; if (!b) continue;
      const k = kind[b], tex = BLOCKS[b].tex;
      if (k === 2) {
        const s = A[i] * 17, r = LR[i] * 17, g = LG[i] * 17, bl = LB[i] * 17, w = b === 27 ? 0 : 255;
        const jx = b === 27 ? 0 : (hash(cx * 16 + x, 5, cz * 16 + z) - .5) * .4, jz = b === 27 ? 0 : (hash(cx * 16 + x, 6, cz * 16 + z) - .5) * .4;
        if (cat[4].n > MAXQ * 4 - 16) continue;
        for (const [x0, z0, x1, z1] of [[.1, .1, .9, .9], [.9, .9, .1, .1], [.1, .9, .9, .1], [.9, .1, .1, .9]])
          for (let q = 0; q < 4; q++) vert(cat[4], x + jx + (cu[q] ? x1 : x0), y + cv[q] * .95, z + jz + (cu[q] ? z1 : z0), 6, tex[0], 255, s, r, g, bl, q, cv[q] ? w : 0);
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
    // solid blocks are grouped by which way each side faces, so whole groups that point away from the camera can be left out
    const nf = [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]]; let dlo = CH, dhi = 0;
    cat.forEach((c, k) => {
      if (k > 1) { out.set(c.u8.subarray(0, c.n * 16), p); p += c.n * 16; return; }
      const at = [0, 0, 0, 0, 0, 0], N = nf[k]; for (let v = 0; v < c.n; v += 4) { N[SLOT[c.i16[v * 8 + 3]]]++; if (!k) for (let j = 0; j < 4; j++) { const y = c.i16[(v + j) * 8 + 1] / 64; if (y < dlo) dlo = y; if (y > dhi) dhi = y; } }
      for (let i = 1; i < 6; i++) at[i] = at[i - 1] + N[i - 1]; for (let v = 0; v < c.n; v += 4) out.set(c.u8.subarray(v * 16, v * 16 + 64), p + at[SLOT[c.i16[v * 8 + 3]]]++ * 64); p += c.n * 16;
    });
    const Lp = new Uint16Array(256 * CH).fill(0xf000); let fl = topY + 1;     // fl: below this height the chunk is solid or pitch dark, so it hides what is behind it
    for (let y = 0; y <= topY; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) { const i = y * SS + (z + 16) * S + x + 16; if (y < fl && A[i] && !opaque[R[i]]) fl = y; Lp[y << 8 | z << 4 | x] = A[i] << 12 | LR[i] << 8 | LG[i] << 4 | LB[i]; }
    meshed.add(key(cx, cz));
    return { x: cx, z: cz, B: chunk(cx, cz).B.slice(), L: Lp, v: out.buffer, n: cat.map(c => c.n / 4 * 6), nf, dlo, dhi, lo, hi, fl, bio: biomeAt(cx * 16 + 8, cz * 16 + 8) };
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
      ver = m.gen || 1; type = m.type || 'normal'; init(m.seed); edits = new Map(Object.entries(m.edits || {})); chunks.clear(); meshed.clear(); list = []; dirty = [];
      let s = [8, 8];
      for (let i = 0; i < 4000; i++) { const a = i * .6, r = Math.sqrt(i) * 9, x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r), h = heightAt(x, z); if (h > SEA + 3 && h < 48 && [0, 4, 6].includes(biomeAt(x, z)) && Math.abs(heightAt(x + 14, z) - h) < 5) { s = [x, z]; break; } }
      home = s; towns.clear(); skip = new Set(m.skip || []);
      if (m.up) { const near = (x, z) => { for (const t of townsBy(x, z, 60)) if (Math.hypot(t.x - x, t.z - z) < t.R + 24) skip.add(t.id); }; for (const k of edits.keys()) { const [a, b] = k.split(','); near(a * 16 + 8, b * 16 + 8); } if (m.pos) near(m.pos[0], m.pos[2]); towns.clear(); postMessage({ t: 'skip', v: [...skip] }); }
      postMessage({ t: 'spawn', x: s[0] + .5, y: heightAt(s[0], s[1]) + 1, z: s[1] + .5 });
    } else if (m.t === 'find') {
      let p = null; const put = (x, z, up) => { x = Math.round(x); z = Math.round(z); p = [x + .5, heightAt(x, z) + 1.05, z + .5]; };
      if (m.at) put(...m.at); else if (m.w !== undefined) { for (let r = 400; r < 2500 && !p; r += 500) { const t = townsBy(m.x, m.z, r).filter(t => t.t === m.w).sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))[0]; if (t) { put(t.x + t.R - 3, t.z); } } }
      else for (let i = 0; i < 14000 && !p; i++) { const a = i * 2.4, r = Math.sqrt(i) * 26, x = Math.round(m.x + Math.cos(a) * r), z = Math.round(m.z + Math.sin(a) * r); if (biomeAt(x, z) === m.b && heightAt(x, z) > SEA + 1 && biomeAt(x + 22, z) === m.b && biomeAt(x - 22, z) === m.b && biomeAt(x, z + 22) === m.b && biomeAt(x, z - 22) === m.b) put(x, z); }
      postMessage({ t: 'found', p });
    } else if (m.t === 'lan') { const q = m.l.find(([x, z]) => biomeAt(x | 0, z | 0) === m.b && heightAt(x | 0, z | 0) > SEA + 1); postMessage({ t: 'lan', b: m.b, p: q || null });
    } else if (m.t === 'towns') { postMessage({ t: 'towns', v: townsBy(m.x, m.z, 420) });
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

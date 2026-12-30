// Tumbledown: everything that is not alive. Each thing knows how it is built, how heavy it is and how it breaks.
const YT = (() => {
  const { sin, cos, abs, min, max, hypot, sqrt, PI, random } = Math, WOOD = [.5, .3, .15], PALE = [.66, .45, .25], DARK = [.24, .14, .1], IRON = [.34, .31, .32], BRICK = [.5, .19, .12], STONE = [.36, .33, .33];
  // a piece: shape, middle, three axes, colour, glow, material, taper, seed
  const pc = (k, x, y, z, sx, sy, sz, c, m = 1, g = 0, t = 0, A) => ({ k, d: A ? [x, y, z, ...A[0].map(v => v * sx), ...A[1].map(v => v * sy), ...A[2].map(v => v * sz)] : [x, y, z, sx, 0, 0, 0, sy, 0, 0, 0, sz], c, g, m, t, s: random() }), up = (n, f) => Array.from({ length: n }, (_, i) => f(i)), shade = (c, k) => c.map(v => v * k), vary = c => { const k = .84 + random() * .3; return c.map(v => v * k); };
  const ax = [[0, 1, 0], [-1, 0, 0], [0, 0, 1]];      // turns a log so it lies along x
  const crate = (h, c = WOOD) => { const L = [pc('hard', 0, 0, 0, h * 1.88, h * 1.88, h * 1.88, shade(c, .8))], w = h * .3; for (const u of [-1, 1]) for (const v of [-1, 1]) { L.push(pc('hard', 0, u * (h - w / 2), v * (h - w / 2), h * 2, w, w, vary(c)), pc('hard', 0, u * (h - w / 2), v * (h - w / 2), h * 2 - w * 2, w, w, vary(c), 1, 0, 0, [[0, 0, 1], [0, 1, 0], [-1, 0, 0]].map(a => a)), pc('hard', u * (h - w / 2), 0, v * (h - w / 2), h * 2 - w * 2, w, w, vary(c), 1, 0, 0, [[0, 1, 0], [-1, 0, 0], [0, 0, 1]])); } L[2] && L.forEach(p => 0); return L; };
  const barrel = (r, h, c, m, hoop) => [pc('log', 0, 0, 0, r * 2, h * 2, r * 2, c, m), pc('log', 0, 0, 0, r * 2.1, h * .22, r * 2.1, hoop, 3), pc('log', 0, h * .74, 0, r * 2.06, h * .14, r * 2.06, hoop, 3), pc('log', 0, -h * .74, 0, r * 2.06, h * .14, r * 2.06, hoop, 3)];
  // one: how to make one body. Builds are several of them, put together
  const T = {
    crate: { n: 'Crate', half: [.45, .45, .45], den: 170, look: () => crate(.45), frail: 7.5, bits: 7, sn: 'wood' },
    bigbox: { n: 'Big crate', half: [.85, .85, .85], den: 130, look: () => crate(.85, PALE), frail: 7, bits: 10, sn: 'wood' },
    plank: { n: 'Plank', half: [1.5, .05, .2], den: 480, look: () => [pc('hard', 0, 0, 0, 3, .1, .4, vary(PALE))], cut: 1, sn: 'wood' },
    beam: { n: 'Beam', half: [2, .15, .15], den: 480, look: () => [pc('hard', 0, 0, 0, 4, .3, .3, vary(WOOD))], cut: 1, sn: 'wood' },
    log: { n: 'Log', shape: 2, half: [.3, 1.1, .3], den: 520, lie: 1, look: () => [pc('log', 0, 0, 0, .6, 2.2, .6, [.36, .28, .24], 2)], cut: 1, sn: 'wood' },
    barrel: { n: 'Barrel', shape: 2, half: [.36, .52, .36], den: 190, look: () => barrel(.36, .52, vary(WOOD), 1, IRON), frail: 9, bits: 8, sn: 'wood' },
    boom: { n: 'Kettle keg', shape: 2, half: [.34, .48, .34], den: 260, look: () => [...barrel(.34, .48, [.62, .1, .06], 8, [.7, .5, .2]), pc('log', 0, .55, 0, .16, .16, .16, [.7, .5, .2], 3), pc('ball', 0, .66, 0, .14, .14, .14, [1, .55, .15], 6, .6)], boom: 1, sn: 'metal' },
    ball: { n: 'Iron ball', shape: 1, half: [.45, .45, .45], den: 2600, re: .12, look: () => [pc('ball', 0, 0, 0, .9, .9, .9, IRON, 3), pc('log', 0, 0, 0, .93, .1, .93, [.5, .36, .2], 3)], sn: 'metal' },
    bounce: { n: 'Bouncy ball', shape: 1, half: [.38, .38, .38], den: 90, re: .84, look: () => [pc('ball', 0, 0, 0, .76, .76, .76, [.85, .2, .24], 8), pc('log', 0, 0, 0, .775, .16, .775, [.95, .78, .4], 8), pc('log', 0, 0, 0, .775, .16, .775, [.95, .78, .4], 8, 0, 0, ax)], sn: 'soft' },
    rock: { n: 'Boulder', shape: 1, half: [.75, .75, .75], den: 1500, fr: .85, look: () => [pc('soft', 0, 0, 0, 1.45, 1.4, 1.5, STONE, 7), pc('soft', .2, .15, -.1, 1.2, 1.2, 1.2, shade(STONE, .85), 7, 0, 0, [[.8, .6, 0], [-.6, .8, 0], [0, 0, 1]])], sn: 'stone' },
    brick: { n: 'Brick', half: [.3, .15, .15], den: 1300, fr: .75, look: () => [pc('hard', 0, 0, 0, .59, .295, .295, vary(BRICK), 7)], sn: 'stone' },
    slab: { n: 'Stone slab', half: [1, .12, .5], den: 1400, fr: .75, look: () => [pc('hard', 0, 0, 0, 2, .24, 1, vary(STONE), 7)], sn: 'stone' },
    float: { n: 'Lifting lantern', shape: 1, half: [.42, .42, .42], den: 22, grav: -1.5, drag: .8, look: () => [pc('ball', 0, 0, 0, .84, .95, .84, [1, .5, .16], 6, .1), pc('log', 0, .4, 0, .3, .12, .3, DARK, 1), pc('log', 0, -.42, 0, .4, .1, .4, DARK, 1)], sn: 'soft' },
    lamp: { n: 'Lamp post', half: [.09, 1.25, .09], den: 900, look: () => [pc('log', 0, -.1, 0, .13, 2.3, .13, WOOD, 1), pc('log', 0, -1.18, 0, .42, .14, .42, STONE, 7), pc('soft', 0, 1.1, 0, .32, .4, .32, [1, .62, .24], 6, .7), pc('log', 0, 1.32, 0, .4, .08, .4, IRON, 3)], frail: 11, bits: 3, sn: 'wood' },
    chair: { n: 'Chair', half: [.26, .45, .26], den: 260, look: () => [pc('hard', 0, 0, 0, .5, .07, .5, PALE), pc('hard', 0, .28, -.22, .5, .42, .06, WOOD), ...up(4, i => pc('hard', i & 1 ? .2 : -.2, -.22, i & 2 ? .2 : -.2, .07, .45, .07, WOOD))], frail: 8, bits: 5, sn: 'wood' },
    table: { n: 'Table', half: [.8, .38, .45], den: 120, look: () => [pc('hard', 0, .33, 0, 1.6, .09, .9, PALE), ...up(4, i => pc('hard', i & 1 ? .7 : -.7, -.04, i & 2 ? .36 : -.36, .1, .68, .1, WOOD))], frail: 8, bits: 6, sn: 'wood' },
    wheel: { n: 'Wheel', shape: 2, half: [.4, .1, .4], den: 420, fr: .95, re: .25, look: () => [pc('log', 0, 0, 0, .8, .2, .8, [.05, .045, .05], 5), pc('log', 0, 0, 0, .46, .22, .46, IRON, 3), pc('log', 0, 0, 0, .12, .28, .12, [.7, .5, .2], 3)], sn: 'soft' },
    ramp: { n: 'Ramp', ramp: [2, 1.4, 3], still: 1, sn: 'wood' }, jump: { n: 'Big jump', ramp: [2.6, 3, 5.5], still: 1, sn: 'wood' },
    deck: { n: 'Platform', half: [2.5, .15, 2.5], den: 300, still: 1, deck: 1, look: () => [...up(8, i => pc('hard', 0, 0, -2.19 + i * .625, 5, .3, .6, vary(PALE)))], sn: 'wood' } };
  return { T, pc, shade, vary, up, crate, WOOD, PALE, DARK, IRON, BRICK, STONE, ax };
})();

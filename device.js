// Looks at the device once and builds the graphics mix that should run smoothly on it.
const DEVICE = (() => {
  let g = ''; try { const c = document.createElement('canvas').getContext('webgl2'), e = c.getExtension('WEBGL_debug_renderer_info'); g = String(c.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : c.RENDERER)); const l = c.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); } catch { }
  const nav = navigator, touch = matchMedia('(pointer:coarse)').matches, cores = nav.hardwareConcurrency || 4, mem = nav.deviceMemory || 8, dpr = Math.min(devicePixelRatio || 1, 2), px = screen.width * screen.height * dpr * dpr / 1e6, num = r => +(g.match(r) || [0, 0])[1];
  const judge = g => {      // 0 weakest to 7 strongest
    const num = r => +(g.match(r) || [0, 0])[1];
    if (/swiftshader|llvmpipe|software|basic render/i.test(g)) return [0, 'no graphics chip was found'];
    if (/rtx/i.test(g)) { const n = num(/rtx\D*(\d{3,5})/i), lap = /laptop|max-q/i.test(g); return [(n >= 4070 ? 7 : n >= 3060 ? 6 : 5) - (lap ? 1 : 0), 'a strong graphics card']; }
    if (/gtx|geforce/i.test(g)) { const n = num(/(?:gtx|geforce)\D*(\d{3,4})/i); return [n >= 1660 || n === 1080 || n === 1070 ? 4 : n >= 1050 ? 3 : 2, 'a good graphics card']; }
    if (/\brx\b/i.test(g)) { const n = num(/rx\D*(\d{3,4})/i); return [n >= 6700 ? 6 : n >= 5600 ? 5 : 3, 'a strong graphics card']; }
    if (/arc/i.test(g) && /intel/i.test(g)) return [/\b[ab]\d{3}\b/i.test(g) ? 5 : 3, 'an Intel Arc chip'];
    if (/apple m\d/i.test(g)) { const n = num(/apple m(\d)/i); return [/max|ultra/i.test(g) ? 6 : /pro/i.test(g) ? 5 : n >= 3 ? 4 : 3, 'an Apple chip']; }
    if (/apple/i.test(g)) return [touch ? 2 : 3, 'an Apple chip'];
    if (/iris|\bxe\b/i.test(g)) return [2, 'a laptop graphics chip'];
    if (/intel/i.test(g)) return [1, 'a small built-in graphics chip'];
    if (/radeon|vega|amd/i.test(g)) return [2, 'a built-in Radeon chip'];
    if (/adreno/i.test(g)) { const n = num(/adreno\D*(\d{3})/i); return [n >= 730 ? 2 : n >= 610 ? 1 : 0, 'a phone chip']; }
    if (/mali|powervr|xclipse|immortalis/i.test(g)) return [/immortalis|xclipse|g7[1-9]\d|g7[7-9]/i.test(g) ? 2 : 1, 'a phone chip'];
    return [touch ? 1 : cores >= 8 ? 3 : 2, 'a device that keeps its chip private'];
  };
  const LADDER = ['Simple', 'Fast', 'Smooth', 'Balanced', 'Rich', 'Beautiful', 'Cinematic', 'Ultra'];
  function plan(gp = g, P = px, m = mem, c = cores, down = 0) {
    let [t, why] = judge(gp); const top = t; if (m <= 4 && t > 1 || c <= 4 && t > 3) t--; t = Math.max(0, t - down); const load = P / [1, 1.6, 2.4, 3.2, 4.2, 6, 8.5, 9][t], scale = Math.max(60, Math.min(100, Math.round(100 / Math.sqrt(Math.max(1, load)) / 5) * 5));
    return { preset: LADDER[t], scale, r: Math.max(4, [5, 6, 7, 8, 9, 9, 11, 12][t] - (m <= 4 ? 1 : 0) - (c <= 2 ? 1 : 0)), msaa: load > 1.4 && t < 6 ? 0 : undefined, why, big: P > 4, top };
  }
  // what this device had to come down to last time is kept with the device, not with the account
  const K = 'lumengrove.device', load = () => { try { const o = JSON.parse(localStorage.getItem(K)) || {}; return o.g === g ? o.down | 0 : 0; } catch { return 0; } }, learn = n => { try { localStorage.setItem(K, JSON.stringify({ g, down: Math.min(3, n) })); } catch { } };
  const best = () => plan(g, px, mem, cores, load());
  return { gpu: g, plan, best, learn, load, use(opt, PRESETS) { const b = best(); Object.assign(opt, PRESETS[b.preset], { preset: b.preset, scale: b.scale, r: b.r, rec: 1 }, b.msaa === 0 ? { msaa: 0 } : {}); return b; },
    say() { const b = best(); return `Made for this device: ${b.why}${b.big ? ' and a big screen' : ''}. It is ${b.preset}${b.scale < 100 ? ` at ${b.scale}% sharpness` : ''}, seeing ${b.r} chunks far.`; } };
})();

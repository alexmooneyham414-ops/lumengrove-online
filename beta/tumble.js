// Tumbledown, the sandbox on the racing map. Like the racing, nothing of it loads until you open it.
{ let ready = null, busy = false; const stamp = (document.currentScript.src.match(/\?.*/) || [''])[0]; const need = (f, css) => new Promise((ok, no) => { const s = document.createElement(css ? 'link' : 'script'); if (css) { s.rel = 'stylesheet'; s.href = f + stamp; } else s.src = f + stamp; s.onload = ok; s.onerror = () => no(Error(f)); document.head.append(s); });
  $('openYard').onclick = async () => {
    const b = $('openYard'); if (busy || window.RACING) return; busy = b.disabled = true; b.textContent = 'Loading...'; if (playing) pause();
    try { await (ready ||= (async () => { await need('yard/yard.css', 1); for (const f of ['core', 'shaders', 'scene']) if (f === 'core' ? typeof RC === 'undefined' : f === 'shaders' ? typeof RS === 'undefined' : typeof RG === 'undefined') await need(`race/${f}.js`); for (const f of ['phys', 'draw', 'doll', 'things', 'live', 'play']) await need(`yard/${f}.js`); })()); await new Promise(r => setTimeout(r, 30)); YARD.open(); }
    catch (e) { ready = null; console.error(e); toast('Tumbledown could not load. Check your connection and try again.', 4); }
    busy = b.disabled = false; b.textContent = 'Tumbledown'; }; }

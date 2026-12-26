// Measures a map of the zombie mode on a real card: what is served here against any pushed commit, nothing merged and nothing saved. Not part of the game.
// Open /package.json of the local server in a browser with the viewport 2560x1440, in its console await import("/tools/measure.js"), then: await go("tower", { game: "<sha>", engine: "<sha>", files: ["engine/3d/afar.js", ...] }) (no second argument = as it is served), wait for G.done
// F.style.visibility = 'hidden'; await views(0); await views(14); await passes([x, z, yaw], 14)
window.W2 = ms => new Promise(r => setTimeout(r, ms));
window.go = async (map, other = null, quality = 'high') => {
  document.body.innerHTML = ''; document.body.style.margin = 0;
  const base = location.origin + '/', imports = {}, ORDER = [];
  if (other) for (const f of other.files) {
    const inEngine = f.startsWith('engine/'), url = 'https://raw.githubusercontent.com/matejkrenek/' + (inEngine ? 'game-slopforge-engine/' + other.engine + f.slice(6) : 'game-makeitquick-slop/' + other.game + '/' + f);
    const text = (await (await fetch(url)).text()).replace(/(from\s*|import\s*\(?\s*)(['"])(\.\.?\/[^'"]+)\2/g, (_, a, q, p) => a + q + new URL(p, base + f).href + q);
    imports[base + f] = URL.createObjectURL(new Blob([text], { type: 'text/javascript' }));
  }
  const f = window.F = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:0;top:0;width:2560px;height:1440px;border:0'; document.body.append(f);
  const w = window.G = f.contentWindow, M = window.M = { frames: [], errors: [] };
  let html = await (await fetch('/')).text();
  html = html.replace(/<script type="module">[\s\S]*?<\/script>/, '<div id=h style="position:fixed;inset:0"></div>').replace('<head>', `<head><base href="${base}">`).replace(/<script type="importmap">([\s\S]*?)<\/script>/, (_, t) => { const m = JSON.parse(t); for (const k in m.imports) if (m.imports[k].startsWith('./')) m.imports[k] = base + m.imports[k].slice(2); for (const k in m.imports) m.imports[k] = imports[m.imports[k]] ?? m.imports[k]; Object.assign(m.imports, imports); return `<script type="importmap">${JSON.stringify(m)}<\/script>`; });
  const doc = f.contentDocument; doc.open();
  const keep = new Map([['quality3d', quality], ['settings', JSON.stringify({ undead: map, map: 'hall', level: 'normal' })]]);
  Object.assign(w.Storage.prototype, { getItem: k => keep.get(k) ?? null, setItem: (k, v) => void keep.set(k, String(v)), removeItem: k => void keep.delete(k), clear() {} });
  let dice = 7; w.Math.random = () => { dice = dice + 0x6D2B79F5 | 0; let t = Math.imul(dice ^ dice >>> 15, 1 | dice); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };   // the same floor every time
  w.addEventListener('error', e => M.errors.push(e.message)); 
  // Passes on the card by framebuffer
  const P = w.WebGL2RenderingContext.prototype, R = window.R = { on: false, wait: [], acc: new Map(), frames: 0 }; let fb = null, vp = [0, 0, 0, 0], cur = null, tri = 0, calls = 0, X = null; const ids = new Map();
  const close = () => { if (!cur) return; cur.g.endQuery(X.TIME_ELAPSED_EXT); cur.tri = tri; cur.calls = calls; R.wait.push(cur); cur = null; };
  const bf = P.bindFramebuffer; P.bindFramebuffer = function (t, x) { if (t !== this.READ_FRAMEBUFFER) { fb = x; if (R.on) close(); } return bf.call(this, t, x); };
  const v = P.viewport; P.viewport = function (...a) { vp = a; return v.apply(this, a); };
  const dr = (name, n) => { const o = P[name]; P[name] = function (...a) { if (R.on) { if (!cur) { X ??= this.getExtension('EXT_disjoint_timer_query_webgl2'); const q = this.createQuery(); this.beginQuery(X.TIME_ELAPSED_EXT, q); if (!ids.has(fb)) ids.set(fb, ids.size); cur = { g: this, q, key: ids.get(fb) + ':' + vp[2] + 'x' + vp[3] }; tri = calls = 0; } tri += n(a); calls++; } return o.apply(this, a); }; };
  dr('drawElements', a => a[1] / 3); dr('drawArrays', a => a[2] / 3); dr('drawElementsInstanced', a => a[1] / 3 * a[4]); dr('drawArraysInstanced', a => a[2] / 3 * a[3]);
  const ge = P.getExtension, WRAPPED = new WeakSet(); P.getExtension = function (n) { const e = ge.call(this, n); if (n === 'WEBGL_multi_draw' && e && !WRAPPED.has(e)) { WRAPPED.add(e); const o = e.multiDrawElementsWEBGL.bind(e); e.multiDrawElementsWEBGL = (m, c, co, ...r) => { if (R.on && cur) { for (let i = 0; i < r[r.length - 1]; i++) tri += c[co + i] / 3; calls++; } return o(m, c, co, ...r); }; } return e; };
  // Frames, two on their way, as fast as it goes
  let q = [], id = 0, last = 0, sets = [], gl = null; const gc = w.HTMLCanvasElement.prototype.getContext; w.HTMLCanvasElement.prototype.getContext = function (...a) { const g = gc.apply(this, a); if (g?.fenceSync) gl = g; return g; };
  w.requestAnimationFrame = cb => { q.push(cb); return ++id; }; w.cancelAnimationFrame = () => {}; M.pace = 0; M.deep = 2; let due = 0;
  const ch = new MessageChannel(); ch.port1.onmessage = () => { if (window.G !== w) return; const n = performance.now(); while (sets.length && gl.getSyncParameter(sets[0], gl.SYNC_STATUS) === gl.SIGNALED) gl.deleteSync(sets.shift());
    if (sets.length < M.deep && n >= due) { due = Math.max(due + M.pace, n); const r = q; q = []; M.before?.(); const c = performance.now(); for (const cb of r) try { cb(performance.now()); } catch (e) { M.errors.push(e.stack); } const cpu = performance.now() - c; close(); if (R.on) R.frames++; if (r.length) { M.frames.push([n, last ? n - last : 0, cpu]); last = n; } if (gl) { sets.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)); gl.flush(); } }
    ch.port2.postMessage(0); }; ch.port2.postMessage(0);
  doc.write(html); doc.close(); await W2(300);
  const project = (await (await fetch('/project.js')).text()).replace(/^start\(.*$/m, '').replace(/(from\s*|import\s*\(\s*)(['"])(\.\.?\/[^'"]+)\2/g, (_, a, k, p) => a + k + new URL(p, base).href + k).replace(/import\s*(['"])(\.\/[^'"]+)\1/g, (_, k, p) => `import ${k}${new URL(p, base).href}${k}`);
  const s = doc.createElement('script'); s.type = 'module'; w.done = null; const blob = URL.createObjectURL(new Blob([project], { type: 'text/javascript' }));
  s.textContent = `try{await import('${blob}');const quiet=new Proxy({},{get:()=>()=>{}});const s=window.s=(await import('${base}arena/view.js')).createArenaStage(document.getElementById('h'),{menu(){},loadout(){},crates(){},music:quiet});await s.start('arena-ready');await s.equip?.();s.reset();s.journey.start(false);s.journey.rest?.();s.data.begun=true;s.show('arena');window.done='ok '+s.map.map.plan.seed}catch(e){window.done=e.stack}`;
  const t = performance.now(); doc.body.append(s); window.took = () => performance.now() - t; return 'started';
};
window.put = ([x, z, yaw], n) => { const s = G.s, e = s.enemies, P = s.person.position, ids = ['walker', 'runner', 'walker', 'brute', 'spitter', 'walker']; e.clear(); const set = () => { s.data.hp = 100; P.set(x, 0, z); s.person.yaw = yaw; }; set(); M.before = set;
  for (let i = 0; i < n; i++) { const a = i * 2.4, d = 2.5 + i * 0.25; e.add(ids[i % 6], { at: [x + d * Math.cos(a), z - Math.abs(d * Math.sin(a))], way: [0, 1], wide: 0 }); } };
window.VIEWS = [[0, 10, 0], [-20, -14, -2.3], [20, -14, 2.3], [-20, 10, -0.8], [10, -8, 1.57]];
window.frame = async (ms = 1500) => { const t = performance.now(); await W2(ms); const x = M.frames.filter(z => z[0] >= t), p = (i, k) => { const s = x.map(z => z[i]).sort((a, b) => a - b); return +(s[Math.floor((s.length - 1) * k)] ?? 0).toFixed(2); }; return `n ${x.length} frame ${p(1, .5)} / ${p(1, .99)} cpu ${p(2, .5)} / ${p(2, .99)}`; };
window.views = async (n, ms = 1500) => { const out = []; for (const v of VIEWS) { put(v, n); await W2(700); out.push(await frame(ms)); } return { n, out, errors: M.errors.slice(0, 3) }; };
window.passes = async (v, n, ms = 1200) => { put(v, n); await W2(700); R.acc.clear(); R.frames = 0; R.on = true; await W2(ms); R.on = false; await W2(300); for (const c of R.wait) { const g = c.g, t = g.getQueryParameter(c.q, g.QUERY_RESULT) / 1e6; g.deleteQuery(c.q); const a = R.acc.get(c.key) ?? { t: 0, tri: 0, calls: 0 }; a.t += t; a.tri += c.tri; a.calls += c.calls; R.acc.set(c.key, a); } R.wait = []; const k = R.frames, l = [...R.acc].sort((a, b) => b[1].t - a[1].t); return [`${k} frames, card ${(l.reduce((a, b) => a + b[1].t, 0) / k).toFixed(2)} ms`, ...l.slice(0, 12).map(([key, a]) => `${key} ${(a.t / k).toFixed(2)} ms ${(a.tri / k / 1e3).toFixed(0)}k ${(a.calls / k).toFixed(0)} calls`)]; };

const { chromium } = require('playwright-core'), fs = require('fs'), http = require('http'), path = require('path');
const kind = process.argv[2], TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
http.createServer((q, r) => { const f = path.join('_site', decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' }); r.end(d); }); }).listen(8090);
fs.mkdirSync('_out', { recursive: true });
const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), ...a);
(async () => {
  const b = await chromium.launchPersistentContext(path.resolve('_profile'), { channel: 'chrome', headless: false, viewport: { width: 1280, height: 720 }, ignoreDefaultArgs: ['--disable-gpu', '--enable-unsafe-swiftshader'], args: ['--use-gl=angle', '--use-angle=d3d11-warp', '--ignore-gpu-blocklist', '--disable-gpu-compositing', '--enable-logging', `--log-file=${path.resolve('_out/chrome.log')}`, ...(kind === 'patient' ? ['--disable-gpu-watchdog'] : [])] });
  const p = await b.newPage();
  p.on('console', m => /error|warn/.test(m.type()) && say('>', m.text().slice(0, 300))); p.on('pageerror', e => say('!', e.stack.slice(0, 400)));
  await p.route('**/game/view.js*', async r => { const t = await (await r.fetch()).text(), to = t.replace('let places = null,', 'globalThis.__go = { get places() { return places; }, get opens() { return opens; } }; let places = null,'); if (to === t) say('view.js was not opened'); await r.fulfill({ contentType: 'text/javascript', body: to }); });
  await p.addInitScript(() => {
    localStorage.setItem('settings', JSON.stringify({ undead: 'hospital', asked: 'yes' })); localStorage.setItem('fullscreen', 'asked');
    window.__did = { link: 0, draw: 0, open: 0, most: 0 }; addEventListener('webglcontextlost', () => { __did.lost = (__did.lost ?? 0) + 1; }, true);
    const P = WebGL2RenderingContext.prototype, wrap = (n, f) => { const was = P[n]; P[n] = function (...a) { f(...a); return was.apply(this, a); }; };
    wrap('linkProgram', () => __did.link++); for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) wrap(n, () => __did.draw++);
  });
  await p.goto('http://localhost:8090/'); await p.waitForTimeout(20000);
  say(await p.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'), e = gl?.getExtension('WEBGL_debug_renderer_info'); return gl ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'no webgl'; }));
  say('menu', JSON.stringify(await p.evaluate(() => __did)));
  p.evaluate(() => { __go.opens.arena(); }).catch(e => say(e.message));
  for (let i = 0, on = 0; i < 80 && on < 8; i++) {
    await p.waitForTimeout(5000);
    const s = await Promise.race([p.evaluate(() => ({ ...__did, on: !!__go.places?.arena?.stage.loop.running })), new Promise(r => setTimeout(r, 20000, 'no answer'))]);
    say(JSON.stringify(s)); if (s.on) on++; if (s.lost) break;
  }
  await p.screenshot({ path: '_out/end.png', timeout: 60000 }).catch(e => say(e.message.slice(0, 200)));
  const g = await b.newPage(); await g.goto('chrome://gpu'); await g.waitForTimeout(6000);
  const text = await g.evaluate(() => { const all = n => (n.shadowRoot ? all(n.shadowRoot) : '') + [...n.childNodes].map(c => c.nodeType === 3 ? c.data : /STYLE|SCRIPT/.test(c.tagName) ? '' : all(c) + '\n').join(''); return all(document.body); });
  fs.writeFileSync('_out/gpu.txt', text); say('FELL', (text.match(/GPU process crashed[^\n]*/g) ?? []).join(' | ') || 'never'); say((text.match(/.*crash count.*\n?.*/gi) ?? []).join(' '));
  await b.close(); process.exit(0);
})().catch(e => { say(e.stack); process.exit(1); });

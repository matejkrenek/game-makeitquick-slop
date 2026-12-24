// The pictures of the loading page: the Glock of the game in a dark studio, `dim` with light only along its edges and `lit`. They are written right into index.html, as the variables --dim and --lit. Never published.
//   npm start                                                  in another terminal
//   node tools/ui/loading.mjs [--three=<folder>] [--look=<folder>]      needs Playwright. --three as in silhouettes.mjs, --look only leaves the pictures in a folder
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const option = name => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3), three = option('three'), look = option('look');
const HOME = 'http://localhost:8080/', SIZE = [1440, 810], QUALITY = 0.86;

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage();
if (three) await page.route('https://cdn.jsdelivr.net/npm/three@*/**', r => r.fulfill({ path: `${three}/${r.request().url().split(/three@[^/]+\//)[1]}`, contentType: 'text/javascript' }));
await page.route('**/loading.html', async r => {
  const html = await (await fetch(HOME)).text();
  await r.fulfill({ contentType: 'text/html', body: `<!DOCTYPE html>${html.match(/<script type="importmap">[^]*?<\/script>/)[0]}` });
});
await page.goto(HOME + 'loading.html');
const made = await page.evaluate(async ([[w, h], quality]) => {
  const T = await import('three'), { loadModel } = await import('engine'), { root } = await loadModel('/models/glock-19.gltf.json', { sharp: 16 });
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), camera = new T.PerspectiveCamera(9.4, w / h, 0.01, 20);
  renderer.setSize(w * 2, h * 2);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const box = new T.Box3().setFromObject(root), at = box.getCenter(new T.Vector3());
  camera.position.set(at.x - 1.02, at.y + 0.1, at.z - 0.42);   // the left side, a little from the front and from above
  camera.lookAt(at.x, at.y - 0.004, at.z);
  // Soft boxes in a black room: [place, size, brightness], they look at the weapon
  const studio = lights => {
    const room = new T.Scene();
    for (const [place, size, k] of lights) { const m = new T.Mesh(new T.PlaneGeometry(...size), new T.MeshBasicMaterial({ color: new T.Color(k * 1.0, k * 0.95, k * 0.87), side: T.DoubleSide })); m.position.set(...place); m.lookAt(0, 0, 0); room.add(m); }
    return new T.PMREMGenerator(renderer).fromScene(room, 0.015).texture;
  };
  const take = lights => {
    const scene = new T.Scene().add(root);
    scene.background = new T.Color(0); scene.environment = studio(lights);
    renderer.render(scene, camera);
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d');
    g.imageSmoothingQuality = 'high'; g.drawImage(renderer.domElement, 0, 0, w, h);
    return c.toDataURL('image/webp', quality);
  };
  const rim = [[0.6, 5, 0], [6, 1.2], 34], back = [[4, 2.5, 3], [1, 4], 20];
  return { dim: take([rim, back]), lit: take([rim, back, [[-4, 3.2, -1.5], [4, 1.1], 26], [[-3, 0.2, -5], [1.2, 4], 9], [[-5, -1.5, 3], [2, 2], 3]]) };
}, [SIZE, QUALITY]);
await browser.close();
for (const [name, url] of Object.entries(made)) console.log(name, Math.round(url.length / 1024), 'kB');
if (look) for (const [name, url] of Object.entries(made)) writeFileSync(join(look, name + '.webp'), Buffer.from(url.split(',')[1], 'base64'));
else {
  const path = new URL('../../index.html', import.meta.url);
  writeFileSync(path, readFileSync(path, 'utf8').replace(/--(dim|lit):url\([^)]*\)/g, (all, name) => `--${name}:url(${made[name]})`));
}

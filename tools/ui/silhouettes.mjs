// Side pictures of the weapons for the screens, made from their models: ui/pictures/<id>.png, white, muzzle to the left. Never published.
//   npm start                                                        in another terminal
//   node tools/ui/silhouettes.mjs [id ...] [--three=<folder>]        needs Playwright. --three = an unpacked npm package three, where its CDN cannot be reached
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), three = args.find(a => a.startsWith('--three='))?.slice(8), named = args.filter(a => !a.startsWith('--')), ids = named.length ? named : ['glock-19', 'cz-p10c', 'walther-pdp', 'pump-shotgun', 'ak-47', 'desert-eagle', 'colt-1911', 'r8-revolver', 'ssg10', 'svd', 'mac-10', 'm249', 'saiga-12', 'mp5', 'm4', 'm79'];
const HOME = 'http://localhost:8080/', WIDE = 640;

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage();
if (three) await page.route('https://cdn.jsdelivr.net/npm/three@*/**', r => r.fulfill({ path: `${three}/${r.request().url().split(/three@[^/]+\//)[1]}`, contentType: 'text/javascript' }));
await page.route('**/silhouettes.html', async r => {
  const html = await (await fetch(HOME)).text();
  await r.fulfill({ contentType: 'text/html', body: `<!DOCTYPE html>${html.match(/<script type="importmap">[^]*?<\/script>/)[0]}` });
});
await page.goto(HOME + 'silhouettes.html');
for (const id of ids) {
  const url = await page.evaluate(async ([id, wide]) => {
    const T = await import('three'), { loadModel } = await import('engine'), { root } = await loadModel(`/models/${id}.gltf.json`), scene = new T.Scene().add(root);
    // Sides are white, what turns away is darker, so that edges of the parts can be seen
    const flat = new T.ShaderMaterial({
      side: T.DoubleSide, vertexShader: 'varying vec3 n; void main() { n = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec3 n; void main() { vec3 m = normalize(n); gl_FragColor = vec4(vec3(abs(m.z) > .8 ? 1. : m.y > .3 ? .8 : .5), 1.); }'
    });
    root.traverse(o => { if (o.isMesh) o.material = flat; });
    root.traverse(o => { if (o.name.startsWith('markings')) o.visible = false; });
    const box = new T.Box3().setFromObject(root), size = box.getSize(new T.Vector3()).multiplyScalar(1.01), at = box.getCenter(new T.Vector3());
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), camera = new T.OrthographicCamera(-size.z / 2, size.z / 2, size.y / 2, -size.y / 2, 0.01, 20);
    renderer.setSize(wide, Math.round(wide * size.y / size.z));
    camera.position.set(at.x - 5, at.y, at.z); camera.lookAt(at);
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL();
  }, [id, WIDE]);
  writeFileSync(fileURLToPath(new URL(`../../ui/pictures/${id}.png`, import.meta.url)), Buffer.from(url.split(',')[1], 'base64'));
}
await browser.close();

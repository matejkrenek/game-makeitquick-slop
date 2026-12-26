// The row of trees that stands behind the wood of the Sawmill as a picture: duel/maps/surfaces/sawmill-behind.webp, 72 x 18 m, it repeats to the sides. Made of the trees of the map, so again after a change of them
//   npm start                                              in another terminal
//   node tools/sawmill/wood.mjs [--three=<folder>]         needs Playwright. --three = an unpacked npm package three, where its CDN cannot be reached
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright'), three = process.argv.find(a => a.startsWith('--three='))?.slice(8), HOME = 'http://localhost:8080/';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage();
page.on('pageerror', e => console.error(e.stack));
if (three) await page.route('https://cdn.jsdelivr.net/npm/three@*/**', r => r.fulfill({ path: `${three}/${r.request().url().split(/three@[^/]+\//)[1]}`, contentType: 'text/javascript' }));
await page.route('**/wood.html', async r => r.fulfill({ contentType: 'text/html', body: (await (await fetch(HOME)).text()).replace(/<script type="module">[^]*?<\/script>/, '') }));
await page.goto(HOME + 'wood.html');
const url = await page.evaluate(async () => {
  const T = await import('three'), { createKit, dice } = await import('/duel/maps/large/kit.js'), { tree } = await import('/duel/maps/large/trees.js'), { LOOKS } = await import('/duel/maps/sawmill/wood.js'), { BEHIND, foliage, loaded, picture } = await import('/duel/maps/sawmill/pictures.js');
  const [WIDE, HIGH, W, H] = BEHIND, scene = new T.Scene(), rnd = dice(1234), trunk = new T.MeshStandardMaterial({ color: '#4a3c30', vertexColors: true, roughness: 1 });
  const kit = createKit({ scene, person: { solid: o => o, walls: [] } }, { bark: trunk, birch: new T.MeshStandardMaterial({ color: '#c9c2b4', vertexColors: true }), leaf: foliage(picture('leaves'), { vertexColors: true, glow: 0.2 }) });
  await loaded();
  for (let i = 0; i < 96; i++) {
    const x = (i * 0.618 % 1) * WIDE, z = -i * 0.32, leafy = rnd() < 0.3, kind = leafy ? rnd.pick(['birch', 'maple', 'beech']) : 'spruce', high = leafy ? rnd.of(8, 12) : rnd.of(11, 17.4), wide = rnd.of(2.3, 3.2), seed = 900 + i, turn = rnd() * 6;
    // Whoever stands at the edge stands at the other one too
    for (const s of [-1, 0, 1]) if (x + s * WIDE > -5 && x + s * WIDE < WIDE + 5) kit.within([x + s * WIDE, -0.3 + i * 0.012, z], turn, () => tree(kit, { ...LOOKS[kind], high, wide, seed, thick: 0.2, from: leafy ? 0.2 : 0.05, n: leafy ? 110 : 90, size: 1.6, boughs: 3 }));
  }
  await kit.finish();
  const sun = new T.DirectionalLight('#fff2dc', 2.4); sun.position.set(-0.6, 0.9, 0.7); scene.add(sun, new T.HemisphereLight('#c3d2e6', '#4a4436', 2.1));
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), camera = new T.OrthographicCamera(0, WIDE, HIGH, 0, 0.1, 200);
  renderer.setSize(W, H, false); renderer.setClearColor('#2c3328', 0); camera.position.z = 60;
  for (const o of scene.children) o.frustumCulled = false;
  renderer.render(scene, camera);
  // Colours of the edges also where nothing is seen, so that small copies have no dark rims
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d');
  g.drawImage(renderer.domElement, 0, 0);
  return c.toDataURL('image/webp', 0.84);
});
writeFileSync(new URL('../../duel/maps/surfaces/sawmill-behind.webp', import.meta.url), Buffer.from(url.split(',')[1], 'base64'));
await browser.close();

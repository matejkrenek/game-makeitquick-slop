// The hospital corridor of the loading page as <folder>/corridor.png, for loading.py. Never published.
//   npm start                                                   in another terminal
//   node tools/ui/corridor.mjs <folder> [--three=<folder>]      needs Playwright. --three = an unpacked npm package three, where its CDN cannot be reached
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { SCREEN, sizes } from './sizes.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), three = args.find(a => a.startsWith('--three='))?.slice(8), folder = args.find(a => !a.startsWith('--'));
const HOME = 'http://localhost:8080/', SEED = 7;
// Metres from the place the map shows, and lamps that are only here
const SHOT = { eye: [-2.7, 0.95, 0.35], look: [0, 1.4, -0.25], fov: 52, lamps: [['#ffe9c8', 12, -2.4, 2.5, -1], ['#9fe0cc', 30, 2, 2.6, 1]], aim: [1, 1.3, 0] };

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage(SCREEN);
page.on('pageerror', e => console.error(e.message));
if (three) await page.route('https://cdn.jsdelivr.net/npm/three@*/**', r => r.fulfill({ path: `${three}/${r.request().url().split(/three@[^/]+\//)[1]}`, contentType: 'text/javascript' }));
await page.route('**/maps.html', async r => r.fulfill({ contentType: 'text/html', body: (await (await fetch(HOME)).text()).replace(/<script type="module">[^]*?<\/script>/, '') }));
await page.goto(HOME + 'maps.html');
const { big } = await page.evaluate(async ([shot, seed, sizes]) => {
  const [THREE, { createStage3d }, { makeMap }, { loadMap }] = await Promise.all(['three', '/engine/engine.js', '/duel/maps/make.js', '/arena/maps/list.js'].map(f => import(f)));
  const { map, place } = await makeMap('hospital', { load: id => loadMap(id, seed) }), [x, z] = map.show.at, host = document.body.appendChild(document.createElement('div'));
  host.style.cssText = 'position:fixed;inset:0';
  const stage = createStage3d(host, { quality: 'high', look: map.look, light: map.light, build: s => s.visit(place) }), made = stage.start(), c = stage.camera;
  stage.stop();   // it is made, but it does not run
  await made;
  await new Promise(done => setTimeout(done, 6000));   // pictures on the walls
  place.made?.update?.(0.5);
  for (const [color, power, a, b, d] of shot.lamps) {
    const lamp = new THREE.SpotLight(color, power, 14, 0.7, 0.7, 2);
    lamp.position.set(x + a, b, z + d);
    lamp.target.position.set(x + shot.aim[0], shot.aim[1], z + shot.aim[2]);
    place.scene.add(lamp, lamp.target);
  }
  c.position.set(x + shot.eye[0], shot.eye[1], z + shot.eye[2]);
  c.lookAt(x + shot.look[0], shot.look[1], z + shot.look[2]);
  c.fov = shot.fov; c.updateProjectionMatrix(); c.updateMatrixWorld(true); place.scene.updateMatrixWorld(true);
  stage.picture.look.grain = 0;
  for (let i = 0; i < 2; i++) stage.picture.render(stage.scene, c);
  return (0, eval)(sizes)(stage.canvas, [16, 9], 'image/png', 'image/png');
}, [SHOT, SEED, `(${sizes})`]);
writeFileSync(`${folder}/corridor.png`, Buffer.from(big.split(',')[1], 'base64'));
await browser.close();

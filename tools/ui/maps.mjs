// Pictures of the maps of the duel, shown in the menu until a map is ready: duel/maps/pictures/<id>.jpg, from the eyes of its `show`, without the fighter. Never published.
//   npm start                                                   in another terminal
//   node tools/ui/maps.mjs [id ...] [--three=<folder>]          needs Playwright. --three = an unpacked npm package three, where its CDN cannot be reached
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MAPS } from '../../duel/maps/list.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), three = args.find(a => a.startsWith('--three='))?.slice(8), named = args.filter(a => !a.startsWith('--')), ids = named.length ? named : Object.keys(MAPS);
const HOME = 'http://localhost:8080/', SIZE = { width: 1720, height: 736 };   // wider than most screens, sides are cut off on the others

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const take = async id => {
  const page = await browser.newPage({ viewport: SIZE });
  if (three) await page.route('https://cdn.jsdelivr.net/npm/three@*/**', r => r.fulfill({ path: `${three}/${r.request().url().split(/three@[^/]+\//)[1]}`, contentType: 'text/javascript' }));
  await page.route('**/maps.html', async r => {
    const html = await (await fetch(HOME)).text();
    await r.fulfill({ contentType: 'text/html', body: html.replace(/<script type="module">[^]*?<\/script>/, '') });
  });
  // The game without its start: only what it adds to the engine
  await page.route('**/only-project.js', async r => r.fulfill({ contentType: 'text/javascript', body: (await (await fetch(HOME + 'project.js')).text()).replace(/^start\(.*$/m, '') }));
  await page.addInitScript(map => { localStorage.setItem('quality3d', 'high'); localStorage.setItem('settings', JSON.stringify({ map })); }, id);
  await page.goto(HOME + 'maps.html');
  const url = await page.evaluate(async () => {
    await import('/only-project.js');
    const { createDuelStage } = await import('/duel/view.js'), host = document.body.appendChild(document.createElement('div'));
    host.style.cssText = 'position:fixed;inset:0';
    const stage = createDuelStage(host, { menu() {}, music: {} }), made = stage.start();
    stage.stop();   // it is made, but it does not run
    await made;
    for (const o of stage.scene.children) o.visible = o === stage.place.scene;
    const { camera, place: { show } } = stage;
    camera.position.set(...show.eye); camera.fov = show.fov; camera.lookAt(...show.look);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    stage.picture.look.grain = 0;
    stage.picture.render(stage.scene, camera);
    return stage.canvas.toDataURL('image/jpeg', 0.86);
  });
  writeFileSync(fileURLToPath(new URL(`../../duel/maps/pictures/${id}.jpg`, import.meta.url)), Buffer.from(url.split(',')[1], 'base64'));
  await page.close();
  console.log(id);
};
await Promise.all(ids.map(take));
await browser.close();

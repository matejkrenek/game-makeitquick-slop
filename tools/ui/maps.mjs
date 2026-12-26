// Pictures of the maps of the duel, shown until a map is ready: duel/maps/pictures/big/<id>.webp when a mode loads (menu/loading.js) and duel/maps/pictures/<id>.jpg, the same smaller one, in the menu, as the menu before a duel sees it (duel/lobby.js), without the fighters. Never published.
//   npm start                                                   in another terminal
//   node tools/ui/maps.mjs [id ...] [--three=<folder>]          needs Playwright. --three = an unpacked npm package three, where its CDN cannot be reached
import { createRequire } from 'node:module';
import { MAPS } from '../../duel/maps/list.js';
import { sizes, write } from './sizes.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), three = args.find(a => a.startsWith('--three='))?.slice(8), named = args.filter(a => !a.startsWith('--')), ids = named.length ? named : Object.keys(MAPS);
const HOME = 'http://localhost:8080/', SIZE = { width: 2560, height: 1440 }, SMALL = [1280, 720];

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
  const urls = await page.evaluate(async ([id, small, sizes]) => {
    (await import('/data/shown.js')).stateOf('maps', id).shown = true;   // also the hidden ones, otherwise another map opens
    await import('/only-project.js');
    const { createDuelStage } = await import('/duel/view.js'), host = document.body.appendChild(document.createElement('div'));
    host.style.cssText = 'position:fixed;inset:0';
    const stage = createDuelStage(host, { menu() {}, music: {} }), made = stage.start();
    stage.stop();   // it is made, but it does not run
    await made;
    for (const o of stage.scene.children) o.visible = o === stage.place.scene;
    stage.picture.look.grain = stage.picture.look.film = 0;
    stage.picture.render(stage.scene, stage.eyes);
    return (0, eval)(sizes)(stage.canvas, small, 'image/jpeg');
  }, [id, SMALL, `(${sizes})`]);
  write('duel/maps/pictures', id, urls);
  await page.close();
  console.log(id);
};
await Promise.all(ids.map(take));
await browser.close();

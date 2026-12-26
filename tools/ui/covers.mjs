// Pictures for the loading of a mode (menu/loading.js), one of every map from where it looks best, without anybody in it: <duel or arena>/maps/pictures/big/<id>.webp for the whole screen and big/<id>-soft.webp, a tiny one that is there at once. Never published.
//   npm start                                                    in another terminal
//   node tools/ui/covers.mjs [id ...] [--look=<folder>] [--three=<folder>]   needs Playwright. --look = all places that are tried (id/number.jpg, small and quick), nothing in the game changes. --three = an unpacked npm package three, where its CDN cannot be reached
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { MAPS as DUELS } from '../../duel/maps/list.js';
import { MAPS as DEAD } from '../../arena/maps/list.js';
import { SCREEN, sizes } from './sizes.mjs';

// From where: the first one is the picture, others behind it are only tried by --look. A map that is not here is taken from its `show`. seed = the number a map that is different every time is made from
const SHOTS = {
  hospital: { seed: 7, shots: [{ eye: [-15.8, 1.6, 5.1], look: [-2, 1.45, 5.1], fov: 50 }] },
  tower: { seed: 7, shots: [{ eye: [18, 1.75, -4], look: [34, 0.2, 16], fov: 62 }] },
  cemetery: { shots: [{ eye: [-12, 2.2, 12], look: [2, 2, -3], fov: 55 }] },
  station: { shots: [{ eye: [-14, 2, 12], look: [2, 2, -3], fov: 52 }] },
  sawmill: { shots: [{ eye: [-15.5, 2.4, 8], look: [0, 1, -3], fov: 55 }] },
  port: { shots: [{ eye: [8, 4, -1.5], look: [20, 2, -7] }] },
  rooftop: { shots: [{ eye: [-15, 4, 8], look: [2, 1.5, -3], fov: 52 }] },
  mall: { shots: [{ eye: [-15, 4.9, -5.5], look: [4, 0.8, 1], fov: 55 }] },
  sand: { shots: [{ eye: [-10.4, 4.4, -2.4], look: [-0.5, 2, 0.4], fov: 55 }] },
  christmas: { shots: [{ eye: [-9.6, 1.6, 2.6], look: [-4, 1.8, -7], fov: 52 }] },
  garage: { shots: [{ eye: [6, 0.8, -3.4], look: [-1, 0.9, -7], fov: 52 }] },
  hotel: { shots: [{ eye: [-5.2, 1.5, 5.6], look: [-0.5, 1.6, -2], fov: 52 }] },
  park: { shots: [{ eye: [14.2, 1.8, 3], look: [6, 1.6, -1], fov: 52 }] }
};

const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), option = name => args.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3), three = option('three'), look = option('look'), named = args.filter(a => !a.startsWith('--')), ids = named.length ? named : Object.keys({ ...DUELS, ...DEAD });
const HOME = 'http://localhost:8080/', SMALL = { viewport: { width: 960, height: 540 } }, SOFT = [640, 360];
const bytes = url => Buffer.from(url.split(',')[1], 'base64');

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const id of ids) {
  const page = await browser.newPage(look ? SMALL : SCREEN), { seed = null, shots = [] } = SHOTS[id] ?? {};
  page.on('pageerror', e => console.error(id, e.message));
  if (three) await page.route('https://cdn.jsdelivr.net/npm/three@*/**', r => r.fulfill({ path: `${three}/${r.request().url().split(/three@[^/]+\//)[1]}`, contentType: 'text/javascript' }));
  await page.route('**/maps.html', async r => r.fulfill({ contentType: 'text/html', body: (await (await fetch(HOME)).text()).replace(/<script type="module">[^]*?<\/script>/, '') }));
  await page.goto(HOME + 'maps.html');
  const urls = await page.evaluate(async ([id, list, seed, shots, look, soft, sizes]) => {
    const [{ createStage3d }, { makeMap }, { loadMap }, { LOOK }] = await Promise.all(['/engine/engine.js', '/duel/maps/make.js', list, '/game/look.js'].map(f => import(f)));
    const { map, place } = await makeMap(id, { load: id => loadMap(id, seed ?? undefined) }), host = document.body.appendChild(document.createElement('div'));
    document.getElementById('loading')?.remove();
    host.style.cssText = 'position:fixed;inset:0';
    const stage = createStage3d(host, { quality: 'high', look: { ...LOOK, ...map.look }, light: map.light, build: s => s.visit(place) }), made = stage.start(), c = stage.camera, out = [];
    stage.stop();   // it is made, but it does not run
    await made;
    await new Promise(done => setTimeout(done, 3000));   // pictures on the walls
    stage.picture.look.grain = stage.picture.look.film = 0;
    const all = shots.length ? shots : [map.show];
    for (const { eye, look: at, fov = 44 } of look ? all : all.slice(0, 1)) {
      c.position.set(...eye); c.lookAt(...at); c.fov = fov; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
      for (let i = 0; i < 2; i++) { place.made?.update?.(0.5, c); stage.picture.render(stage.scene, c); }
      out.push(look ? { big: stage.canvas.toDataURL('image/jpeg', 0.85) } : (0, eval)(sizes)(stage.canvas, soft, 'image/webp'));
    }
    return out;
  }, [id, DEAD[id] ? '/arena/maps/list.js' : '/duel/maps/list.js', seed, shots, !!look, SOFT, `(${sizes})`]);
  if (look) { mkdirSync(look, { recursive: true }); urls.forEach((u, i) => writeFileSync(`${look}/${id}-${i}.jpg`, bytes(u.big))); }
  else {
    const at = new URL(`../../${DEAD[id] ? 'arena' : 'duel'}/maps/pictures/big/`, import.meta.url);
    writeFileSync(new URL(`${id}.webp`, at), bytes(urls[0].big));
    writeFileSync(new URL(`${id}-soft.webp`, at), bytes(urls[0].small));
  }
  await page.close();
  console.log(id);
}
await browser.close();

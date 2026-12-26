// Maps with zombies: checks where they come from and takes the picture from `show` of the map: arena/maps/pictures/<id>.jpg for the menu. The loading of a mode has other ones, covers.mjs. Never published.
//   npm start                                                          in another terminal
//   node tools/ui/zombie-maps.mjs [id ...] [--check] [--three=<folder>]   needs Playwright. id@seed = a map that is different every time made from that number, --check = no pictures, --three = an unpacked npm package three, where its CDN cannot be reached
import { createRequire } from 'node:module';
import { MAPS } from '../../arena/maps/list.js';
import { SCREEN, sizes, write } from './sizes.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), three = args.find(a => a.startsWith('--three='))?.slice(8), named = args.filter(a => !a.startsWith('--')), ids = named.length ? named : Object.keys(MAPS), check = args.includes('--check');
const HOME = 'http://localhost:8080/', SMALL = [1280, 720];

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const take = async one => {
  const [id, seed] = one.split('@');
  const page = await browser.newPage(SCREEN);
  if (three) await page.route('https://cdn.jsdelivr.net/npm/three@*/**', r => r.fulfill({ path: `${three}/${r.request().url().split(/three@[^/]+\//)[1]}`, contentType: 'text/javascript' }));
  await page.route('**/maps.html', async r => r.fulfill({ contentType: 'text/html', body: (await (await fetch(HOME)).text()).replace(/<script type="module">[^]*?<\/script>/, '') }));
  await page.goto(HOME + 'maps.html');
  const { wrong, urls } = await page.evaluate(async ([id, seed, check, small, sizes]) => {
    const [{ createStage3d }, { createFlow }, { createGround }, { makeMap }, { loadMap }] = await Promise.all(['/engine/engine.js', '/engine/3d/flow.js', '/duel/ground.js', '/duel/maps/make.js', '/arena/maps/list.js'].map(f => import(f)));
    const { map, place, kit } = await makeMap(id, { load: id => loadMap(id, seed) }), { area, start, gates, show } = map, solids = place.walls, wrong = [], say = (ok, text) => ok || wrong.push(text);
    const land = createGround({ ...map, solids, veils: kit.veils }), wayOf = radius => { const f = createFlow({ ...area, solids, radius }); f.aim(...start); return f; }, slim = wayOf(0.34), wide = wayOf(0.6);
    wrong.push(...land.problems());
    say(gates.length >= 6 && gates.length <= 12, `${gates.length} gates`);
    gates.forEach((g, i) => {
      const { at: [a, b], way: [u, v], wide: w, into = 0 } = g, x = a + u * into, z = b + v * into, name = `gate ${i} at ${x.toFixed(1)} ${z.toFixed(1)}`;
      say(Math.abs(Math.hypot(u, v) - 1) < 1e-6 && ['door', 'ground', 'window'].includes(g.kind) && (g.kind === 'window' || typeof g.alarm === 'function'), `${name}: way, kind or alarm`);
      for (const s of [-w, 0, w]) say(slim.free(x - v * s, z + u * s) && slim.distance(x - v * s, z + u * s) < 80, `${name}: no way from there to the start`);
      say(wide.distance(x, z) < 80, `${name}: the way is narrow`);
    });
    for (const [x, z] of land.spots) say(gates.filter(g => Math.hypot(g.at[0] - x, g.at[1] - z) > 10).length >= 3, `${x} ${z}: fewer than three gates far from there`);
    if (check) return { wrong };
    const host = document.body.appendChild(document.createElement('div'));
    host.style.cssText = 'position:fixed;inset:0';
    const stage = createStage3d(host, { quality: 'high', look: map.look, light: map.light, build: s => s.visit(place) }), made = stage.start(), c = stage.camera;
    stage.stop();   // it is made, but it does not run
    await made;
    c.position.set(...show.eye); c.lookAt(...show.look); c.fov = show.fov; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    place.made?.update?.(0.5);
    stage.picture.look.grain = 0;
    stage.picture.render(stage.scene, c);
    return { wrong, urls: (0, eval)(sizes)(stage.canvas, small, 'image/jpeg') };
  }, [id, seed ? +seed : undefined, check, SMALL, `(${sizes})`]);
  if (urls) write('arena/maps/pictures', id, { small: urls.small });
  await page.close();
  console.log(id, wrong.length ? wrong : 'in order');
  if (wrong.length) process.exitCode = 1;
};
for (const id of ids) await take(id);
await browser.close();

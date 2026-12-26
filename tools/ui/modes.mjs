// Pictures of the modes, taken from the running game: ui/modes/big/<id>.webp for the loading of a mode (menu/loading.js) and ui/modes/<id>.webp, the same smaller one, for the menu. Never published.
//   npm start                                                    in another terminal
//   node tools/ui/modes.mjs [id ...] [--three=<folder>]          needs Playwright. --three = an unpacked npm package three, where its CDN cannot be reached
import { createRequire } from 'node:module';
import { SCREEN, sizes, write } from './sizes.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2), three = args.find(a => a.startsWith('--three='))?.slice(8), named = args.filter(a => !a.startsWith('--'));
const HOME = 'http://localhost:8080/', SMALL = [960, 540];

// What is seen in each of them. They run in the page: step(frames) moves the game without drawing it, look(x, y, z) turns the eyes there
const SHOTS = {
  // In the hospital, they are nearly there
  async arena({ step, look, open }) {
    const s = await open('/arena/view.js', 'createArenaStage', 'arena-ready'), { eye: [x, , z], look: [u, , v] } = s.map.map.show, way = Math.atan2(u - x, v - z), c = Math.cos(way), d = Math.sin(way);
    s.reset(); s.show('arena'); s.person.fov = 50;
    s.person.position.set(x, 0, z); look(x + d * 4, 1.35, z + c * 4); step(60);
    for (const [kind, far, aside] of [['walker', 2.5, -0.75], ['runner', 3.6, 0.35], ['walker', 4.6, -1.5], ['brute', 5.4, 1.5], ['walker', 7, 0.1], ['spitter', 6.4, 2.9]]) s.enemies.add(kind, { at: [x + d * far + c * aside, z + c * far - d * aside], way: [-d, -c], wide: 0 });
    for (let i = 0; i < 26; i++) { s.data.hp = 100; look(x + d * 4, 1.35, z + c * 4); step(1); }
  },
  // Two opponents before the player
  async free({ step, look, open }) {
    const s = await open('/duel/view.js', 'createDuelStage', 'duel-ready', s => s.among('free')), { eye: [x, , z], at: [u, v] } = s.map.show;
    s.show('duel');
    while (s.match.phase === 'idle') await new Promise(done => setTimeout(done, 50));
    step(110);
    s.foe.mortal = s.rival.mortal = false; s.person.fov = 44;
    const way = Math.atan2(u - x, v - z), c = Math.cos(way), d = Math.sin(way), put = (one, far, aside) => one.start({ x: x + d * far + c * aside, z: z + c * far - d * aside, yaw: way });
    s.person.position.set(x, 0, z); put(s.foe, 3.6, -0.55); put(s.rival, 4.6, 1.1);
    for (let i = 0; i < 34; i++) { s.data.hp = 100; look(x + d * 4 + c * 0.4, 1.25, z + c * 4 - d * 0.4); step(1); }
  },
  // Behind the teammate, one of the opponents comes
  async teams({ step, look, open }) {
    const s = await open('/duel/view.js', 'createDuelStage', 'duel-ready', s => s.among('teams')), { eye: [x, , z], at: [u, v] } = s.map.show;
    await new Promise(done => setTimeout(done, 9000));   // the clothes of all of them
    s.show('duel');
    while (s.match.phase === 'idle') await new Promise(done => setTimeout(done, 50));
    step(110);
    for (const f of [s.foe, s.rival, s.mate]) f.mortal = false;
    s.person.fov = 46;
    const way = Math.atan2(u - x, v - z), c = Math.cos(way), d = Math.sin(way), put = (one, far, aside, turn = 0) => one.start({ x: x + d * far + c * aside, z: z + c * far - d * aside, yaw: way + turn });
    s.person.position.set(x, 0, z); put(s.mate, 2.1, 0.75, Math.PI); put(s.foe, 4.6, -0.7); put(s.rival, 5.2, 0.2);
    for (let i = 0; i < 34; i++) { s.data.hp = 100; look(x + d * 4, 1.25, z + c * 4); step(1); }
  },
  async range({ step, look, open }) {
    const s = await open('/range/view.js', 'createRangeStage', 'range', s => s.arm());
    s.shooter.use('weapon-1'); step(90);
    s.person.position.set(0.1, 0, -6.6); look(0.25, 1.5, -10); step(40);
    s.input.press('Mouse0'); step(3); s.input.release('Mouse0');
  },
  // Everything is taken apart and the hands rest
  async assembly({ step, open }) {
    const s = await open('/assembly/view.js', 'createAssemblyStage', 'assembly'), { t } = s.work.score.chapters.find(c => !c.name);
    s.input.press('Space');
    while (s.work.t < t + 2) step(1);
  },
  // Before the block one gets onto from the yellow wall
  async tutorial({ step, look, open }) {
    const s = await open('/tutorial/view.js', 'createTutorialStage', 'tutorial');
    s.shooter.use('weapon-1');
    while (s.course.now.id !== 'wallvault') s.next();
    step(60); s.person.position.set(5.2, 0, -2.2); look(7.1, 1.35, 6); step(40);
  }
};

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const id of named.length ? named : Object.keys(SHOTS)) {
  const page = await browser.newPage(SCREEN);
  page.on('pageerror', e => console.error(e.message));
  if (three) await page.route('https://cdn.jsdelivr.net/npm/three@*/**', r => r.fulfill({ path: `${three}/${r.request().url().split(/three@[^/]+\//)[1]}`, contentType: 'text/javascript' }));
  await page.route('**/modes.html', async r => r.fulfill({ contentType: 'text/html', body: (await (await fetch(HOME)).text()).replace(/<script type="module">[^]*?<\/script>/, '') }));
  // The game without its start: only what it adds to the engine
  await page.route('**/only-project.js', async r => r.fulfill({ contentType: 'text/javascript', body: (await (await fetch(HOME + 'project.js')).text()).replace(/^start\(.*$/m, '') }));
  // Time goes only by tick()
  await page.addInitScript(() => {
    localStorage.setItem('quality3d', 'high'); localStorage.setItem('film3d', 'off'); localStorage.setItem('settings', JSON.stringify({ map: 'mall', players: '3' })); localStorage.setItem('collection', JSON.stringify({ own: ['weapon:pump-shotgun'] }));
    let asked = [], now = 1000;
    window.requestAnimationFrame = f => asked.push(f);
    window.cancelAnimationFrame = () => {};
    window.tick = ms => { now += ms; const list = asked; asked = []; for (const f of list) f(now); };
  });
  await page.goto(HOME + 'modes.html');
  const urls = await page.evaluate(async ([shot, small, sizes]) => {
    await import('/only-project.js');
    const host = document.body.appendChild(document.createElement('div'));
    host.style.cssText = 'position:fixed;left:0;top:0;width:640px;height:360px';   // small until the picture is taken, a mode draws itself while it opens
    document.getElementById('loading')?.remove();
    let stage = null, render = null;
    const step = n => { for (let i = 0; i < n; i++) tick(1000 / 60); };
    const look = (x, y, z) => { const { person } = stage, e = person.camera.position; person.yaw = Math.atan2(e.x - x, e.z - z); person.pitch = Math.atan2(y - e.y, Math.hypot(e.x - x, e.z - z)); };
    const open = async (file, name, screen, more) => {
      const quiet = new Proxy({}, { get: () => () => {} }), pump = setInterval(() => tick(0), 20);
      stage = (await import(file))[name](host, { menu() {}, music: quiet });
      await stage.start(screen);
      await more?.(stage);
      clearInterval(pump);
      render = stage.picture.render;
      stage.picture.render = () => {};
      stage.show(screen);
      return window.stage = stage;
    };
    await (0, eval)(`({ ${shot} })`)[/^async (\w+)/.exec(shot)[1]]({ step, look, open });
    host.style.width = '100%'; host.style.height = '100%';
    while (stage.canvas.width < innerWidth) await new Promise(done => setTimeout(done, 50));
    stage.picture.look.grain = stage.picture.look.film = 0;
    stage.picture.shock = null; stage.picture.rush = 0;   // a shot smears the edges
    for (let i = 0; i < 2; i++) render.call(stage.picture, stage.scene, stage.person.camera, stage.person.heldCamera);
    return (0, eval)(sizes)(stage.canvas, small, 'image/webp');
  }, [SHOTS[id].toString(), SMALL, `(${sizes})`]);
  write('ui/modes', id, urls);
  await page.close();
  console.log(id);
}
await browser.close();

// Pictures of weapons, of things for them of gloves, of masks, hats, tops, trousers and boots on the loadout screen, made from their models: one sheet ui/pictures/gear.webp and ui/pictures/gear.js, where each of them is. Never published.
// The second sheet, ui/pictures/colours.webp and colours.js, has every colour of clothes on the piece the player starts with, for the screen Crates.
// Run it after a change of a model or for a new weapon, sight, thing on the muzzle, laser or light, finish, gloves, mask, hat, top, trousers, boots or their colour, it takes all of them from range/weapons.js grips.js of the Glock and finishes.js:
//   npm start                                            in another terminal
//   node tools/ui/gear.mjs [--only=gear|colours] [--add] [--three=<folder>]   needs Playwright. --add = only pictures that are missing are made, the others are taken from the sheet as it is, quick and with little memory, --three = an unpacked npm package three, where its CDN cannot be reached
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const option = name => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3), three = option('three'), only = option('only'), add = process.argv.includes('--add'), HOME = 'http://localhost:8080/';

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage();
page.on('pageerror', e => console.error(e));
if (three) await page.route('https://cdn.jsdelivr.net/npm/three@*/**', r => r.fulfill({ path: `${three}/${r.request().url().split(/three@[^/]+\//)[1]}`, contentType: 'text/javascript' }));
await page.route('**/gear.html', async r => {
  const html = await (await fetch(HOME)).text();
  await r.fulfill({ contentType: 'text/html', body: `<!DOCTYPE html>${html.match(/<script type="importmap">[^]*?<\/script>/)[0]}` });
});
await page.goto(HOME + 'gear.html');
for (const sheet of ['gear', 'colours'].filter(s => !only || s === only)) {
const { url, cells } = await page.evaluate(async ([colours, add]) => {
  const T = await import('three'), { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'), { arsenal } = await import('/range/weapons.js'), { FITS } = await import('/range/loadout.js'), { assemble } = await import('/game/showcase.js'), { hands, skins } = await import('/weapons/glock-19/grips.js'), { masks } = await import('/duel/masks.js'), { hats } = await import('/duel/hats.js'), { tops } = await import('/duel/tops.js'), { trousers } = await import('/duel/trousers.js'), { bootColours, boots } = await import('/duel/boots.js'), { finishes } = await import('/weapons/finishes.js'), { box: block, createCoat, dye, loadModel, loadPicture } = await import('engine');
  // From where it is looked at: weapons and things on the muzzle from their left side, sights from behind, gloves from above, masks and hats from the front, boots from their outer side
  const FROM = { weapon: [-1, 0.16, -0.3], sight: [-0.55, 0.42, 1], muzzle: [-1, 0.3, -0.55], rail: [-1, 0.3, -0.75], grip: [-1, 0.12, 0.45], glove: [0.12, 1, 0.25], mask: [0.45, 0.1, -1], hat: [-0.7, 0.3, -1], top: [0.35, 0.1, -1], legs: [0.45, 0.1, -1], boots: [1, 0.42, -0.62], finish: [-1, 0.22, -0.2] }, SIZE = { weapon: [480, 200], sight: [180, 120], muzzle: [180, 120], rail: [180, 120], grip: [180, 120], glove: [120, 120], mask: [120, 120], hat: [120, 120], top: [120, 120], legs: [120, 120], boots: [120, 120], finish: [120, 90] }, WIDE = 1440, FINE = 2;
  const things = new Map();
  if (colours) {
    const { buildThing } = await import('/game/thing.js'), { LOOK } = await import('/duel/wardrobe.js');
    for (const [kind, shape] of [['hood', 'mask'], ['cap', 'hat'], ['shirt', 'top'], ['trousers', 'legs'], ['boots', 'boots']]) for (const value of Object.keys(LOOK[kind])) things.set(`${kind}-${value}`, [shape, async () => {
      const root = await buildThing({ kind, value });
      for (const o of root.children) o.rotation.y = 0;   // here all of them are looked at from the front, as FROM says
      await new Promise(done => setTimeout(done, 400));   // the picture of the spots
      return root;
    }]);
  } else await gear();
  async function gear() {
  for (const kind of arsenal) {   // show() waits for its pictures, without them it is white. A muzzle brake looks as on a pistol, which comes first
    things.set(kind.id, ['weapon', async () => { const made = await assemble(kind); await made.show(); return made.root; }]);
    for (const what in FITS) for (const option of kind[FITS[what]] ?? []) if (what !== 'muzzle' || !things.has(`muzzle-${option.id}`)) things.set(`${what}-${option.id}`, [what, option.build]);
  }
  // A finish on a small plate
  for (const finish of finishes) things.set('finish-' + finish.id, ['finish', async () => {
    const plain = new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1), root = new T.Group().add(new T.Mesh(block(0.012, 0.042, 0.058, 0.004, 4), new T.MeshStandardMaterial({ map: plain })));
    plain.needsUpdate = true;
    await createCoat(root).put(finish);
    return root;
  }]);
  // Gloves as the model has them: a hand with its back up, without the sleeve
  for (const { id, model, map } of skins) things.set('glove-' + id, ['glove', async () => { const { root } = await loadModel(model ?? hands.model), colours = map && await loadPicture(map); root.traverse(o => { if (o.isSkinnedMesh) o.frustumCulled = false; if (o.name === 'sleeve') o.visible = false; if (colours && o.name === 'glove') { o.material = o.material.clone(); o.material.map = colours; } }); return root; }]);
  for (const [kind, list] of [['mask', masks], ['hat', hats], ['legs', trousers]]) for (const { id, piece } of list) things.set(`${kind}-${id}`, [kind, async () => { const { root } = await loadModel(piece.model), map = await loadPicture(piece.map); root.traverse(o => { if (o.isSkinnedMesh) { o.frustumCulled = false; o.material = o.material.clone(); o.material.map = map; } }); return root; }]);
  for (const { id, piece, dyed } of tops) things.set('top-' + id, ['top', async () => {
    const { geometry, material } = (await loadModel(piece.model)).part('shirt'), mesh = new T.Mesh(geometry, material.clone());
    if (piece.map) mesh.material.map = await loadPicture(piece.map);
    if (dyed) dye(mesh.material, '#8f8d86');
    return new T.Group().add(mesh);
  }]);
  // The right one, without the shaft that is always under the trousers
  for (const pair of boots) things.set('boots-' + pair.id, ['boots', async () => {
    const { geometry, material } = (await loadModel(pair.piece.model)).part('boots'), one = geometry.clone(), mesh = new T.Mesh(one, Object.assign(material.clone(), { map: await loadPicture(pair.piece.map) })), at = one.attributes.position, corners = [...one.index.array], seen = [];
    for (let i = 0; i < corners.length; i += 3) { const c = corners.slice(i, i + 3); if (c.every(k => at.getX(k) > 0 && at.getY(k) < 0.19)) seen.push(...c); }
    one.setIndex(seen); dye(mesh.material, bootColours(pair, '#55585b'), pair.spots); mesh.material.side = T.DoubleSide;
    const own = one.toNonIndexed(); own.computeBoundingBox(); mesh.geometry = own;
    await new Promise(done => setTimeout(done, 400));   // the picture of the spots
    return new T.Group().add(mesh);
  }]);
  }
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), scene = new T.Scene(), sun = new T.DirectionalLight('#fff3e2', 3.2), camera = new T.PerspectiveCamera(14, 1, 0.01, 50);
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
  scene.environment = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
  scene.add(sun, sun.target);
  const sheet = document.createElement('canvas'), cells = {}, list = [...things].sort((a, b) => (a[1][0] !== 'weapon') - (b[1][0] !== 'weapon')), p = new T.Vector3();
  let x = 0, y = 0, row = 0;
  for (const [id, [what]] of list) { const [w, h] = SIZE[what]; if (x + w > WIDE || row && h !== row) { x = 0; y += row; } cells[id] = [x, y, w, h]; x += w; row = h; }
  sheet.width = WIDE; sheet.height = y + row;
  const g = sheet.getContext('2d');
  g.imageSmoothingQuality = 'high';
  const old = add ? (await import(`/ui/pictures/${colours ? 'colours' : 'gear'}.js`)).CELLS : {}, before = new Image();
  if (add) { before.src = `/ui/pictures/${colours ? 'colours' : 'gear'}.webp`; await before.decode(); }
  for (const [id, [what, build]] of list) {
    if (old[id]) { const [x, y, w, h] = old[id]; g.drawImage(before, x, y, w, h, ...cells[id]); continue; }
    const root = await build(), [w, h] = SIZE[what], from = new T.Vector3(...FROM[what]).normalize();
    scene.add(root); root.updateMatrixWorld(true);
    // Iron sights stand far apart on a weapon, here the front one comes to the rear one
    const all = name => { const list = []; root.traverse(o => { if (name.test(o.name) && !name.test(o.parent.name)) list.push(o); }); return list; }, reach = list => list.reduce((b, o) => b.expandByObject(o), new T.Box3());
    const front = all(/_front(_light)?$/), rear = all(/_rear(_light)?$/);
    if (rear.length) { const by = reach(rear).min.z - reach(front).max.z - 0.004; for (const o of front) o.position.z += by; root.updateMatrixWorld(true); }
    const corners = [];
    root.traverse(o => { if (!o.isMesh || !o.visible) return; o.geometry.computeBoundingBox(); const { min, max } = o.geometry.boundingBox; for (let i = 0; i < 8; i++) corners.push(new T.Vector3(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(o.matrixWorld)); });
    const box = new T.Box3().setFromPoints(corners), middle = box.getCenter(new T.Vector3()), long = box.getSize(new T.Vector3()).length();
    camera.aspect = w / h; camera.near = long; camera.far = long * 12;
    camera.position.copy(middle).addScaledVector(from, long * 5); camera.lookAt(middle); camera.zoom = 1; camera.clearViewOffset();
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    // It fills its cell: the part of the picture with the thing in it
    const seen = new T.Box2();
    for (const c of corners) { p.copy(c).project(camera); seen.expandByPoint(new T.Vector2(p.x, p.y)); }
    const size = seen.getSize(new T.Vector2()), at = seen.getCenter(new T.Vector2()), k = Math.max(size.x, size.y) / 2 * 1.06;
    camera.setViewOffset(w, h, (0.5 + at.x / 2 - k / 2) * w, (0.5 - at.y / 2 - k / 2) * h, k * w, k * h);
    sun.position.copy(middle).add(new T.Vector3(-1, 1.6, what === 'sight' ? 0.8 : -0.5)); sun.target.position.copy(middle);
    renderer.setSize(w * FINE, h * FINE, false);
    renderer.render(scene, camera);
    g.drawImage(renderer.domElement, cells[id][0], cells[id][1], w, h);
    root.removeFromParent();
  }
  return { url: sheet.toDataURL('image/webp', 0.9), cells };
}, [sheet === 'colours', add]);
const save = (name, data) => writeFileSync(fileURLToPath(new URL(`../../ui/pictures/${name}`, import.meta.url)), data);
save(`${sheet}.webp`, Buffer.from(url.split(',')[1], 'base64'));
save(`${sheet}.js`, `// Made by tools/ui/gear.mjs: where each picture is in ${sheet}.webp, [x, y, width, height]\nexport const CELLS = {\n${Object.entries(cells).map(([id, c]) => `  '${id}': [${c.join(', ')}]`).join(',\n')}\n};\n`);
console.log(Object.keys(cells).join(', '));
}
await browser.close();

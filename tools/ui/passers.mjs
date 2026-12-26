// Those who walk in the city outside of the hospital, models/passers.bin for arena/maps/passers.js: the zombies of the game with few triangles, a colour at every corner instead of pictures, and one round of their real walk and of standing. Run it again after zombies change. Never published.
//   npm start                                                    in another terminal
//   node tools/ui/passers.mjs [--three=<folder>] [--home=<url>]   needs Playwright and meshoptimizer (npm install --no-save meshoptimizer). --three = an unpacked npm package three, where its CDN cannot be reached
// The file: length of the text (uint32), text { bones, frames, bodies: [{ name, corners, index, clips: [{ time: s of a round, speed: m/s }] }] }, then for each body: position (int16, thousandths of a metre x 4), index (uint16), normal (int8), colour (uint8, sRGB), bones (uint8: first, second, share of the first / 255), then rows of clips (int16 / 8192): 12 numbers of a matrix for each bone
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';

const need = createRequire(import.meta.url), { chromium } = need('playwright'), { MeshoptSimplifier: simplifier } = await import(need.resolve('meshoptimizer').replace(/index\.\w+$/, 'meshopt_simplifier.js'));
const option = (name, or) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or, three = option('three'), HOME = option('home', 'http://localhost:8080/');
const TRIANGLES = 1500, FRAMES = 32;
// Which of them, m/s and how they carry themselves, see 3d/moves/undead.js of the engine
const BODIES = [
  ['man', 0.55, { gait: 'shamble', limp: 0.95, hunch: 0.34, reach: 0.45, stiff: 0.5, droop: 0.75, neck: 0.42, twist: 0.2 }], ['clerk', 0.5, { gait: 'shamble', limp: -0.45, hunch: 0.1, reach: 0.8, stiff: 1, droop: 0.1, neck: 0.5, sway: 0.7 }],
  ['woman', 0.5, { gait: 'shamble', limp: 0.4, hunch: 0.62, reach: 0, sway: 1, stiff: 0.2, droop: 1, neck: 0.25 }], ['patient', 0.45, { gait: 'shamble', limp: 0.6, hunch: 0.46, reach: 0.4, wide: 0.25, droop: 0.6, neck: 0.4 }],
  ['surgeon', 0.5, { gait: 'shamble', limp: 0, hunch: 0.3, reach: 0.2, wide: 0.15 }], ['runner', 0.6, { gait: 'shamble', limp: -0.7, hunch: 0.4, reach: 0.1, droop: 0.9, neck: 0.3 }]
];

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage();
page.on('pageerror', e => console.log(e));
if (three) await page.route('https://cdn.jsdelivr.net/npm/three@*/**', r => r.fulfill({ path: `${three}/${r.request().url().split(/three@[^/]+\//)[1]}`, contentType: 'text/javascript' }));
await page.route('**/passers.html', async r => r.fulfill({ contentType: 'text/html', body: (await (await fetch(HOME)).text()).replace(/<script type="module">[^]*?<\/script>/, '') }));
await page.goto(HOME + 'passers.html');
const raw = await page.evaluate(async ([BODIES, FRAMES]) => {
  const [THREE, { loadModel, createPuppets }, { PARTS }] = await Promise.all(['three', '/engine/engine.js', '/engine/3d/puppet.js'].map(f => import(f))), scene = new THREE.Scene(), url = name => new URL(`/models/${name}.gltf.json`, location.href);
  const puppets = createPuppets(scene, await loadModel(url('dummy')), { draw: false }), STEP = 1 / 60, list = [];
  for (const [name, speed, manner] of BODIES) {
    const { root } = await loadModel(url('zombie-' + name)), sheets = [];
    root.traverse(o => { if (o.isMesh) sheets.push(o); });
    const { geometry: { attributes: A, index }, material } = sheets[0], picture = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }), g = picture.getContext('2d');
    // The colour of a corner is that of a small piece around it
    g.imageSmoothingQuality = 'high'; g.drawImage(material.map.image, 0, 0, 512, 512);
    const pixels = g.getImageData(0, 0, 512, 512).data, take = (a, n) => Array.from({ length: a.count * n }, (_, i) => [a.getX, a.getY, a.getZ, a.getW][i % n].call(a, Math.floor(i / n)));
    const color = Array.from({ length: A.position.count }, (_, i) => { const x = Math.min(511, Math.max(0, Math.floor(A.uv.getX(i) * 512))), y = Math.min(511, Math.max(0, Math.floor(A.uv.getY(i) * 512))); return [...pixels.slice((y * 512 + x) * 4, (y * 512 + x) * 4 + 3)]; }).flat();
    const clips = [speed, 0].map(go => {
      const one = puppets.add({ x: 0, z: 0, yaw: 0 }), frames = [], home = new THREE.Matrix4(), m = new THREE.Matrix4();
      one.manner = manner; one.reach = go ? manner.reach : 0;
      for (let t = 0; t < 15; t += STEP) {
        one.move(0, -go, STEP); puppets.update(STEP);
        if (t < 4) continue;
        home.makeTranslation(one.position.x, 0, one.position.z).invert();
        frames.push(PARTS.flatMap(p => { const e = m.copy(home).multiply(one.frames[p]).multiply(new THREE.Matrix4().makeTranslation(puppets.rest[p].clone().negate())).elements; return [e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]]; }));
      }
      puppets.remove?.(one);
      // The round that ends the most like it began
      const apart = (a, b) => a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0), [low, high] = go ? [0.9, 3.4] : [3.5, 6];
      let best = { d: Infinity };
      for (let long = Math.round(low / STEP); long < high / STEP; long++) for (let s = 0; s + long + 8 < frames.length; s += 3) { const d = (apart(frames[s], frames[s + long]) + apart(frames[s + 6], frames[s + 6 + long])) * (1 + long * STEP * 0.1); if (d < best.d) best = { d, s, long }; }
      const { s, long, d } = best, rows = Array.from({ length: FRAMES }, (_, i) => { const u = s + i / FRAMES * long, a = Math.floor(u), k = u - a, late = i / FRAMES; return frames[a].map((x, j) => { const now = x + (frames[a + 1][j] - x) * k; return now + (frames[s][j] - frames[s + long][j]) * late; }); });
      return { time: long * STEP, speed: go, d, rows };
    });
    list.push({ name, clips, index: [...index.array], position: take(A.position, 3), normal: take(A.normal, 3), color, joints: take(A.skinIndex, 4), weights: take(A.skinWeight, 4) });
  }
  return { bones: PARTS.length, list };
}, [BODIES, FRAMES]);
await browser.close();

await simplifier.ready;
const chunks = [], bodies = [];
for (const { name, clips, index, position, normal, color, joints, weights } of raw.list) {
  // Corners at the same place are one, seams of the picture mean nothing here
  const at = new Map(), corners = [], same = position.length / 3 && Array.from({ length: position.length / 3 }, (_, i) => { const key = position.slice(i * 3, i * 3 + 3).map(x => Math.round(x * 5000)).join(); if (!at.has(key)) { at.set(key, corners.length); corners.push(i); } return at.get(key); });
  const P = new Float32Array(corners.flatMap(i => position.slice(i * 3, i * 3 + 3))), more = new Float32Array(corners.flatMap(i => [...normal.slice(i * 3, i * 3 + 3), ...color.slice(i * 3, i * 3 + 3).map(c => c / 255)]));
  const whole = new Uint32Array(index.map(i => same[i])).filter((_, i, a) => { const t = i - i % 3; return a[t] !== a[t + 1] && a[t + 1] !== a[t + 2] && a[t] !== a[t + 2]; });
  const [few] = simplifier.simplifyWithAttributes(whole, P, 3, more, 6, [0.25, 0.25, 0.25, 0.7, 0.7, 0.7], null, TRIANGLES * 3, 0.2, ['Prune']);
  const used = new Map(), order = [], idx = Uint16Array.from(few, i => { if (!used.has(i)) { used.set(i, order.length); order.push(corners[i]); } return used.get(i); });
  // Two bones are enough from far away. Bones past the parts of a figure, the jaw, go with the head
  const bones = Uint8Array.from(order.flatMap(i => { const all = [0, 1, 2, 3].map(k => [joints[i * 4 + k] < raw.bones ? joints[i * 4 + k] : 2, weights[i * 4 + k]]).sort((a, b) => b[1] - a[1]); return [all[0][0], all[1][0], Math.round(255 * all[0][1] / (all[0][1] + all[1][1]))]; }));
  const put = a => chunks.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength), Buffer.alloc((4 - a.byteLength % 4) % 4));
  put(Int16Array.from(order.flatMap(i => position.slice(i * 3, i * 3 + 3)), x => Math.round(x * 4000))); put(idx); put(Int8Array.from(order.flatMap(i => normal.slice(i * 3, i * 3 + 3)), x => Math.round(x * 127))); put(Uint8Array.from(order.flatMap(i => color.slice(i * 3, i * 3 + 3)))); put(bones);
  for (const c of clips) put(Int16Array.from(c.rows.flat(), x => Math.max(-32767, Math.min(32767, Math.round(x * 8192)))));
  bodies.push({ name, corners: order.length, index: idx.length, clips: clips.map(({ time, speed }) => ({ time: +time.toFixed(4), speed })) });
  console.log(name, order.length, 'corners', idx.length / 3, 'triangles', ...clips.map(c => `${c.time.toFixed(2)} s, off by ${c.d.toFixed(3)}`));
}
let text = Buffer.from(JSON.stringify({ bones: raw.bones, frames: FRAMES, bodies })); text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]);
const head = Buffer.alloc(4); head.writeUInt32LE(text.length);
writeFileSync(new URL('../../models/passers.bin', import.meta.url), Buffer.concat([head, text, ...chunks]));

// Map of the duel: a town park on a May morning, 34 x 24 m, made for chaining moves as the rooftop is. A stream runs through the middle with a stone bridge over it, on both sides of it a skatepark and a bandstand, a fountain and clipped hedges.
// Where everything stands, how high it is and which moves go over it is in park/plan.js, this file only draws it. Both halves are equal, turned around the middle.
// Bullets go through hedges, eyes do not. In the stream and in the fountains every step is heard
import * as THREE from 'three';
import { createMotes, makeSurface, pace, rough, tiled } from 'engine';
import { photo } from './surfaces/photo.js';
import { blend, canvasTexture, clamp, createKit, dice, evenly, layer, many, sky, soft, spotted, sunlight, upright } from './large/kit.js';
import { cells } from './large/build.js';
import { tree, twigs } from './large/trees.js';
import { APART, AREA, CROWNS, EDGES, LINES, SPAWNS, START, STREAM, SURFACES, THINGS, TOP, TREAD, WATER, X, Z } from './park/plan.js';

const { PI, sin, cos, abs, min, max, hypot, floor, sqrt, sign } = Math;
const SUN = [0.42, 0.72, -0.62], HAZE = '#c3d0d6';
const GREEN = '#2f5a48', IRON = '#2b3230';
const both = list => list.flatMap(({ at, r, min: a, max: b, ...o }) => at ? [{ ...o, at, r }, { ...o, at: at.map(v => -v), r }] : [{ ...o, min: a, max: b }, { ...o, min: b.map(v => -v), max: a.map(v => -v) }]);
const SKATE = { min: [-X, -Z], max: [-4, -5.7] }, SAND = { min: [12.7, -11], max: [16.7, -6.2] };
// Paths of fine gravel: around the fountains, to the bridge and along both ends. 1 = in the middle of it
const inside = ({ min: a, max: b }, x, z, edge) => 1 - soft(0, edge, max(a[0] - x, x - b[0], a[1] - z, z - b[1]));
const PATHS = both([{ min: [-15.6, -2.7], max: [-7, 2.7] }, { min: [-8, -1.3], max: [-2.2, 1.3] }, { min: [-16.6, -5.2], max: [-14.2, 11] }, { min: [7.4, -3.9], max: [13.4, -2.2] }]);
const PATH = (x, z) => max(...PATHS.map(p => inside(p, x, z, 0.9)));

export default {
  area: AREA, start: START, air: 7, spawns: SPAWNS, apart: APART, lines: LINES,
  light: [-8.6, 1.7, 3.2],
  show: { at: [-8.65, -2.33], yaw: 2.34, eye: [-5.5, 1.25, -2.4], look: [-8.34, 1.3, -1.43], fov: 38 },
  room: 'field', ground: 'grass',
  floors: [
    ...PATHS.map(({ min, max }) => ({ ground: 'gravel', min, max })),
    ...both([{ ground: 'concrete', ...SKATE }, { ground: 'sand', ...SAND }]),
    { ground: 'puddle', min: [-STREAM, -Z], max: [STREAM, Z] }
  ],
  look: { exposure: 1.05, bloom: 0.07, aoReach: [0.55, 0.02], air: { beams: 0.3, lamps: 0.3, thick: 0.0028, low: 0.05, reach: 34, tint: '#fff2dc' } },
  surfaces: createMaterials, build
};

async function build(stage, base, m) {
  const rest = pace(), { scene } = stage, kit = createKit(stage, m, base, { quiet: ['blade', 'water', 'sprig'] }), rnd = dice(611), time = { value: 0 };

  // ---- Ground
  kit.ground(2 * X + 4, 2 * Z + 4, 'sand');
  const dry = x => soft(STREAM + 0.1, STREAM + 0.2, abs(x)), strays = CROWNS.filter(c => PINK(c.n)).map(c => c.at);
  scene.add(
    layer(m.grass, [-64, -56, 64, 56], () => 1, 0, 4),
    layer(m.path, [-X, -Z, X, Z], (x, z) => PATH(x, z) * dry(x), 0.005),
    layer(m.sand, [-X, -Z, X, Z], (x, z) => max(inside(SAND, x, z, 0.02), inside(SAND, -x, -z, 0.02)), 0.02, 0.1)
  );
  kit.twice(() => {
    // Slabs of the skatepark
    const { min: [x0, z0], max: [x1, z1] } = SKATE, nx = 5, nz = 2, w = (x1 - x0) / nx, d = (z1 - z0) / nz;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) kit.box('smooth', w - 0.015, 0.03, d - 0.015, [x0 + (i + 0.5) * w, -0.018, z0 + (j + 0.5) * d], { edge: 0.004, tint: ['#dedad2', '#d2cec6', '#e4e0d8'][(i * 2 + j) % 3] });
    kit.box('stone', x1 - x0, 0.05, 0.1, [(x0 + x1) / 2, 0, z1 + 0.05], { edge: 0.01 }); kit.box('stone', 0.1, 0.05, z1 - z0 + 0.1, [x1 + 0.05, 0, (z0 + z1) / 2 + 0.05], { edge: 0.01 });
    // Frame of the sand pit, low enough to run over
    const { min: [a, b], max: [c, e] } = SAND;
    for (const z of [b, e]) kit.box('wood', c - a + 0.16, 0.1, 0.14, [(a + c) / 2, 0, z], { uv: 'grain', tint: '#b58c5e' }); for (const x of [a, c]) kit.box('wood', 0.14, 0.1, e - b - 0.14, [x, 0, (b + e) / 2], { uv: 'grain', tint: '#b58c5e' });
    // Stones along the stream
    for (let z = -Z; z < Z - 0.1;) { const long = min(rnd.of(0.5, 0.95), Z - z); kit.box('stone', 0.3, 0.1, long - 0.02, [STREAM + 0.15, 0, z + long / 2], { edge: 0.025, tint: rnd.pick(['#d9d4c8', '#c6c1b5', '#b7b3a8']) }); z += long; }
  });
  const water = (w, d, x, y, z) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), m.water), p = o.geometry.attributes.position, uv = o.geometry.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, p.getX(i) + x, p.getZ(i) + z); o.position.set(x, y, z); o.receiveShadow = true; o.raycast = () => {}; scene.add(o); };
  water(2 * STREAM, 2 * Z + 1, 0, 0.012, 0);
  await rest();

  // ---- What the plan says
  for (const o of THINGS) {
    const [w, h, d] = o.max.map((v, i) => v - o.min[i]), at = [(o.min[0] + o.max[0]) / 2, o.min[1], (o.min[2] + o.max[2]) / 2];
    kit.within([0, 0, 0], 0, () => DRAW[o.kind](kit, { ...o, w, h, d, at, water }));   // within: each is a thing of its own in the Objects view
    await rest();
  }
  for (const { min: a, max: b } of EDGES) kit.solid(b[0] - a[0], b[1], b[2] - a[2], [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2], SURFACES.edge, { shot: false });
  kit.twice(() => { fence(kit, 2 * X, Z); kit.within([0, 0, 0], PI / 2, () => fence(kit, 2 * Z, X)); lamps(kit); });
  await rest();
  // Crowns hide whoever is behind them
  for (const { at: [x, z], n } of CROWNS) { const { wide, high, from } = kindOf(n); kit.hide(wide * 1.45, high * 0.55, wide * 1.45, [x, high * from + 0.5, z]); }
  // ---- Around the park: bushes, trees and houses of the town
  for (let i = 0; i < 46; i++) {
    const a = (i + rnd.of(-0.2, 0.2)) / 46 * 2 * PI, deep = i % 2, k = 1 / max(abs(cos(a)) / (X + 4 + deep * 5), abs(sin(a)) / (Z + 4 + deep * 5));
    kit.within([cos(a) * k, 0, sin(a) * k], rnd() * 6, () => tree(kit, { names: { bark: 'bark', leaves: 'leaf' }, high: rnd.of(8, 12), thick: 0.22, from: 0.24, wide: rnd.of(2.7, 3.6), n: 170, size: 1.35, tints: rnd.pick(LEAFY), seed: 200 + i, boughs: 3, far: deep === 1 }));
    if (!(i % 6)) await rest();
  }
  await kit.finish();
  const far = createKit(stage, m, null, { cell: 400 });
  town(far);
  await far.finish();
  await rest();

  // ---- Grass, flowers and what fell from the trees
  const { walls } = stage.person, bare = (x, z) => PATH(x, z) > 0.3 || abs(x) < STREAM + 0.4 || [SKATE, SAND].some(q => inside(q, x, z, 0.2) > 0 || inside(q, -x, -z, 0.2) > 0) || walls.some(b => b.min.y < 0.3 && x > b.min.x - 0.08 && x < b.max.x + 0.08 && z > b.min.z - 0.08 && z < b.max.z + 0.08);
  const tufts = [], flowers = [], petals = [];
  for (let i = 0; i < 9000 && tufts.length < 3600; i++) { const x = rnd.of(-X, X), z = rnd.of(-Z, Z); if (rnd() < 0.55 + 0.45 * sin(x * 0.9 + 2 * sin(z * 0.5)) && !bare(x, z)) tufts.push([x, z]); }
  for (let i = 0; i < 5000 && flowers.length < 420; i++) { const x = rnd.of(-X, X), z = rnd.of(-Z, Z); if (sin(x * 1.3 + 1) * sin(z * 1.1 + x * 0.3) > 0.45 && !bare(x, z)) flowers.push([x, z]); }
  for (const [x, z] of strays) for (let k = 0; k < 260; k++) { const a = rnd() * 2 * PI, r = 3.7 * sqrt(rnd()), u = x + cos(a) * r, v = z + sin(a) * r; if (abs(u) < X - 0.1 && abs(v) < Z - 0.1 && !walls.some(b => b.max.y > 0.1 && b.min.y < 0.1 && u > b.min.x && u < b.max.x && v > b.min.z && v < b.max.z)) petals.push([u, v]); }
  many(scene, tuft(0.36, 0.17), m.blade, tufts.length, (o, i) => { o.position.set(tufts[i][0], 0, tufts[i][1]); o.rotation.y = i * 2.4; o.scale.set(1, 0.6 + (i * 7 % 10) * 0.08, 1); }, { color: i => ['#6f9440', '#7fa04a', '#5f8438', '#90a855'][i % 4] });
  many(scene, daisy(), m.flower, flowers.length, (o, i) => { o.position.set(flowers[i][0], 0.07 + (i % 5) * 0.012, flowers[i][1]); o.rotation.set((i * 0.37 % 1 - 0.5) * 0.7, i * 2.4, 0); o.scale.setScalar(0.75 + (i % 4) * 0.12); }, { color: i => ['#fff8ec', '#ffe14d', '#fff8ec', '#ffd23a', '#f3e6ff'][i % 5] });
  many(scene, petal(), m.petal, petals.length, (o, i) => { o.position.set(petals[i][0], abs(petals[i][0]) < STREAM ? 0.02 : 0.034 + (i % 4) * 0.003, petals[i][1]); o.rotation.set((i * 0.37 % 1 - 0.5) * 0.5, i * 2.4, 0); o.scale.setScalar(0.7 + (i % 6) * 0.1); }, { color: i => ['#ffd6e2', '#ffc2d4', '#fff0f4', '#f7adc4'][i % 4] });
  scene.add(falling(time, strays));

  // ---- Light
  const sun = sunlight(scene, '#fff0d6', 5.6, SUN, [X + 1, Z + 1], { high: 8 });
  sun.name = 'sun';
  scene.add(new THREE.HemisphereLight('#bcd6f2', '#7b7a66', 1.05));
  scene.fog = new THREE.FogExp2(HAZE, 0.0062);
  scene.environmentIntensity = 1;
  scene.add(sky({ low: [0.62, 0.74, 0.82], high: [0.1, 0.27, 0.6], sun: [1.5, 1.25, 0.9], way: SUN, clouds: 0.55, cloud: [0.92, 0.93, 0.95] }));
  const motes = createMotes(scene, { sun, count: 500, box: [14, 5, 12], size: 0.007, color: [1, 0.96, 0.82], drift: [0.1, 0.01, 0.05], power: 1.1 });   // pollen
  const { offset } = m.water.normalMap;
  return { surround: kit.surround, update(dt) { time.value += dt; offset.y = (offset.y + dt * 0.16) % 1; offset.x = 0.03 * sin(time.value * 0.7); motes.update(dt); } };
}

// ---- What the plan is made of. at = the middle of the bottom, w, h, d along x, y, z
const LEAFY = [['#7fa53f', '#8fb54a', '#6c9236'], ['#6b9440', '#7ca64a', '#5a8236'], ['#93ae45', '#a2bd55', '#7f9b3a']], BLOSSOM = ['#ffc4d6', '#ffd9e4', '#f7a9c2', '#fff0f3'];
const PINK = n => n === 1 || n === 4, kindOf = n => PINK(n) ? { high: 6.6, wide: 2.7, from: 0.42, thick: 0.17 } : { high: 9 + n * 0.3, wide: 3.1, from: 0.37, thick: 0.22 };
const EARTH = [0.42, 0.4, 0.37], coping = (kit, long, at, turn = 0) => kit.put('steel', new THREE.CylinderGeometry(0.03, 0.03, long, 10).rotateX(PI / 2), at, { turn, tint: '#c3c7c8' });
const railing = (kit, w, at, h, tint) => { kit.box('paint', w, 0.06, 0.1, [at[0], at[1] + h - 0.06, at[2]], { uv: 'grain', tint }); kit.box('paint', w, 0.05, 0.05, [at[0], at[1] + 0.1, at[2]], { uv: 'grain', tint }); const n = Math.round(w / 0.15); for (let i = 0; i < n; i++) kit.box('paint', 0.035, h - 0.2, 0.035, [at[0] - w / 2 + (i + 0.5) * w / n, at[1] + 0.14, at[2]], { edge: 0, tint }); };
const slabs = (kit, w, d, [x, y, z], size, tones) => { const nx = max(1, Math.round(w / size)), nz = max(1, Math.round(d / size)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) kit.box('stone', w / nx - 0.012, 0.012, d / nz - 0.012, [x - w / 2 + (i + 0.5) * w / nx, y - 0.004, z - d / 2 + (j + 0.5) * d / nz], { edge: 0, tint: tones[(i * 7 + j * 3) % tones.length] }); };
const DRAW = {
  platform(kit, { w, h, d, at: [x, , z], side }) {
    kit.block('smooth', w, h, d, [x, 0, z], 'concrete', { edge: 0.015, tint: '#d5d0c7', breaks: { color: EARTH, closed: side ? [true, false, true, false, false, false] : [false, true, true, false, false, false] } });
    const s = side ? -1 : 1; coping(kit, d, [x + s * w / 2, h - 0.012, z]);
    kit.put('mural', new THREE.PlaneGeometry(1.9, 1), [x, 0.6, z + s * (d / 2 + 0.004)], { turn: side ? PI : 0, uv: 'own', breaks: { shred: true } });
  },
  // Its steps are for the feet, bullets and eyes find a flat slope
  slope(kit, { w, h, d, at: [mx, , z], way: [a], first, long, high }) {
    const x = mx + a * (w - long) / 2;
    for (const wall of kit.solid(w, h, d, [mx, 0, z], 'concrete', { shot: false }).walls) wall.stair = true;
    if (!first) return;
    const g = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-a * long / 2, 0), new THREE.Vector2(a * long / 2, 0), new THREE.Vector2(a * long / 2, high)]), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
    kit.put('smooth', g, [x, 0, z], { tint: '#cfcac1' }); kit.shape(g, [x, 0, z], 'concrete');
    kit.put('steel', new THREE.BoxGeometry(0.3, 0.006, d - 0.02), [x - a * (long / 2 - 0.15), 0.3 / 2 * high / long + 0.003, z], { turn: [0, 0, a * Math.atan2(high, long)], tint: '#b9bdbd' });
  },
  table(kit, { w, h, d, at: [x, , z] }) {
    kit.block('smooth', w, h, d, [x, 0, z], 'concrete', { edge: 0.012, tint: '#d5d0c7', breaks: { color: EARTH, closed: [true, true, true, false, false, false] } });
    for (const s of [-1, 1]) { coping(kit, d, [x + s * w / 2, h - 0.012, z]); kit.box('paint', w, 0.16, 0.006, [x, 0.72, z + s * (d / 2 + 0.002)], { edge: 0, tint: '#e2643c' }); kit.box('paint', w, 0.16, 0.006, [x, 0.5, z + s * (d / 2 + 0.002)], { edge: 0, tint: '#f0b63c' }); kit.box('paint', w, 0.16, 0.006, [x, 0.28, z + s * (d / 2 + 0.002)], { edge: 0, tint: '#2f8f8a' }); }
  },
  ledge(kit, { w, h, d, at: [x, , z] }) {
    kit.block('smooth', w, h, d, [x, 0, z], 'concrete', { edge: 0.01, tint: '#c9c4ba', breaks: { color: EARTH } });
    for (const s of [-1, 1]) kit.box('steel', w, 0.04, 0.04, [x, h - 0.036, z + s * (d / 2 - 0.018)], { edge: 0.006, tint: '#b9bdbd' });
  },
  // Clipped hedges: a dark box of leaves with small twigs out of it. People stop, bullets fly through
  hedge(kit, { w, h, d, at: [x, , z] }) {
    kit.solid(w, h, d, [x, 0, z], 'leaves', { shot: false });
    kit.box('hedge', w - 0.08, h - 0.04, d - 0.08, [x, 0, z], { edge: 0.06 });
    const rnd = kit.rnd, put = (wide, tall, fn) => { const n = Math.round(wide * tall * 110); for (let i = 0; i < n; i++) { const [at, turn, out] = fn(rnd.of(-0.5, 0.5) * wide, rnd.of(-0.5, 0.5) * tall); sprig(kit, at, turn, rnd.of(0.13, 0.23), rnd.pick(['#6f9a42', '#7dab4c', '#5c883a', '#93bb58']), out); } };
    put(w, d, (u, v) => [[x + u, h - 0.07, z + v], [rnd.of(-1.1, 1.1), rnd() * 6, rnd.of(-0.5, 0.5)], [0, 1, 0]]);
    for (const s of [-1, 1]) { put(w, h, (u, v) => [[x + u, h / 2 + v, z + s * (d / 2 - 0.07)], [s * rnd.of(0.1, 1.2), rnd.of(-0.6, 0.6), rnd.of(-1.2, 1.2)], [0, 0.45, s * 0.9]]); put(d, h, (u, v) => [[x + s * (w / 2 - 0.07), h / 2 + v, z + u], [rnd.of(0.1, 1.2), s * PI / 2 + rnd.of(-0.6, 0.6), rnd.of(-1.2, 1.2)], [s * 0.9, 0.45, 0]]); }
  },
  stand(kit, { w, h, d, at: [x, , z] }) {
    kit.solid(w, h, d, [x, 0, z], 'wood');
    kit.box('stone', w + 0.06, 0.22, d + 0.06, [x, 0, z], { edge: 0.02, tint: '#c8c2b5' }); kit.box('dark', w - 0.12, h - 0.3, d - 0.12, [x, 0.2, z], { edge: 0 });
    const n = 28; for (let i = 0; i < n; i++) kit.box('wood', w / n - 0.008, 0.05, d + 0.06, [x - w / 2 + (i + 0.5) * w / n, h - 0.05, z], { edge: 0.004, uv: 'grain', tint: ['#a77c52', '#b48a5e', '#9a7049'][i * 5 % 3] });
    // White boards around it
    for (const s of [-1, 1]) {
      for (let i = 0; i < 31; i++) kit.box('paint', w / 31 - 0.012, h - 0.34, 0.03, [x - w / 2 + (i + 0.5) * w / 31, 0.22, z + s * (d / 2 - 0.02)], { edge: 0, uv: 'grain', tint: i % 3 ? '#ebe6da' : '#ddd7c9' });
      for (let i = 0; i < 31; i++) kit.box('paint', 0.03, h - 0.34, d / 31 - 0.012, [x + s * (w / 2 - 0.02), 0.22, z - d / 2 + (i + 0.5) * d / 31], { edge: 0, uv: 'grain', tint: i % 3 ? '#ebe6da' : '#ddd7c9' });
      kit.box('paint', w + 0.08, 0.1, 0.04, [x, h - 0.15, z + s * (d / 2 + 0.01)], { uv: 'grain', tint: GREEN }); kit.box('paint', 0.04, 0.1, d + 0.08, [x + s * (w / 2 + 0.01), h - 0.15, z], { uv: 'grain', tint: GREEN });
    }
    // The roof: beams, carved boards under the edge, four sides of copper that bend up to a point
    const y = 4, out = 0.45, W = w / 2 + out, D = d / 2 + out;
    for (const s of [-1, 1]) {
      kit.box('paint', w, 0.18, 0.14, [x, y - 0.18, z + s * (d / 2 - 0.1)], { uv: 'grain', tint: '#e6e0d2' }); kit.box('paint', 0.14, 0.18, d, [x + s * (w / 2 - 0.1), y - 0.18, z], { uv: 'grain', tint: '#e6e0d2' });
      for (let i = 0; i < 26; i++) { const u = (i + 0.5) / 26 * 2 - 1; for (const o of [[u * W, s * D, 0], [s * W, u * D, PI / 2]]) kit.put('paint', TOOTH, [x + o[0], y + 0.02, z + o[1]], { turn: o[2], tint: '#efe9db' }); }
    }
    kit.put('copper', roof(W, D, 1.7), [x, y, z]); kit.put('paint', new THREE.PlaneGeometry(2 * W, 2 * D).rotateX(PI / 2), [x, y + 0.01, z], { tint: '#d9d0bd' });
    kit.put('steel', upright([[0, 0.12], [0.1, 0.05], [0.2, 0.11], [0.32, 0.12], [0.44, 0.04], [0.9, 0.006]], 16), [x, y + 1.66, z], { tint: '#d2a945' });
    kit.shape(new THREE.BoxGeometry(2 * W, 0.2, 2 * D), [x, y + 0.1, z], 'wood');
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) kit.put('glow', BULB, [x + (i - 4) * w / 9, y - 0.24 - 0.04 * abs(cos(i * PI / 2)), z + s * (d / 2 - 0.1)], { uv: 'own' });
  },
  step(kit, { w, h, d, at: [x, , z], way: [, b] }) {
    for (const wall of kit.solid(w, h, d, [x, 0, z], 'wood').walls) wall.stair = true;
    const mz = z - b * (d / 2 - TREAD / 2);
    kit.box('wood', w, 0.045, TREAD + 0.03, [x, h - 0.045, mz - b * 0.015], { uv: 'grain', tint: '#a77c52', edge: 0.008 }); kit.box('paint', w - 0.06, h - 0.045, TREAD, [x, 0, mz], { edge: 0, uv: 'grain', tint: '#ddd7c9' });
  },
  post(kit, { h, at: [x, y, z] }) {
    kit.solid(0.16, h, 0.16, [x, y, z], 'wood'); kit.put('paint', upright([[0, 0.1], [0.12, 0.1], [0.16, 0.07], [0.9, 0.075], [0.95, 0.09], [1, 0.07], [h - 0.35, 0.06], [h - 0.3, 0.09], [h - 0.16, 0.1]], 14), [x, y, z], { tint: '#efe9db' });
    for (const turn of [0, PI / 2, PI, -PI / 2]) kit.put('paint', BRACKET, [x, y + h - 0.2, z], { turn, tint: GREEN });
  },
  rail(kit, { w, h, d, at }) { kit.solid(w, h, d, at, 'wood', { hollow: 0.03 }); railing(kit, w, at, h, '#efe9db'); },
  log(kit, { w, h, d, at: [x, y, z], side }) {
    const s = side ? -1 : 1, r = h / 2, g = new THREE.CylinderGeometry(r * 0.94, r * 1.04, w + 0.5, 20, 10, true), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), v = p.getY(i), k = 1 + 0.035 * sin(a * 3 + v * 1.7) + 0.02 * sin(a * 7 + v * 4); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); uv.setXY(i, uv.getX(i) * 2 * PI * r, uv.getY(i) * w); }
    g.computeVertexNormals(); g.rotateZ(-PI / 2);   // its thick end is where the roots are
    kit.put('bark', g, [x, y + r, z], { uv: 'own', turn: side ? PI : 0 });
    kit.put('rings', new THREE.CircleGeometry(r * 0.94, 20), [x + s * (w / 2 + 0.25), y + r, z], { turn: s * PI / 2, uv: 'own' });
    kit.put('moss', new THREE.CylinderGeometry(r * 1.07, r * 1.1, w * 0.62, 14, 3, true, -0.9, 1.8).rotateZ(-PI / 2).rotateX(-PI / 2 + 0.25), [x - s * w * 0.12, y + r, z], { turn: side ? PI : 0 });
    for (const [u, a, l] of [[0.3, 0.5, 0.5], [-0.15, -0.6, 0.7], [0.75, -0.4, 0.4]]) kit.put('bark', new THREE.CylinderGeometry(0.035, 0.075, l, 8).translate(0, l / 2 + r * 0.8, 0), [x + s * u * w / 2, y + r, z], { turn: [a, 0, 0] });
    kit.solid(w, h, d, [x, y, z], 'wood', { shot: false }); kit.shape(new THREE.CylinderGeometry(r, r, w + 0.5, 14).rotateZ(PI / 2), [x, y + r, z], 'wood');
  },
  roots(kit, { w, h, d, at: [x, , z], side }) {
    const s = side ? -1 : 1, rnd = kit.rnd;
    kit.put('earth', lump(0.42, 1.22, 0.78, 3), [x + s * 0.08, 0.8, z]);
    for (let i = 0; i < 13; i++) { const a = i / 13 * 2 * PI, l = rnd.of(0.5, 0.95), r = rnd.of(0.045, 0.1); kit.put('bark', new THREE.CylinderGeometry(r * 0.25, r, l, 7).translate(0, l / 2, 0), [x + s * 0.1, 1 + cos(a) * 0.3, z + sin(a) * 0.3], { turn: [a, 0, s * rnd.of(0.1, 0.7)] }); }
    kit.solid(w, h, d, [x, 0, z], 'sand', { shot: false }); kit.solid(w * 0.8, h - 0.15, d * 0.85, [x, 0, z], 'sand', { walk: false });
  },
  rock(kit, { w, h, d, at: [x, , z] }) {
    kit.put('stone', lump(w * 0.7, h * 0.85, d * 0.7, 8), [x, h * 0.3, z], { tint: '#b9b6ab' });
    kit.solid(w, h, d, [x, 0, z], 'concrete', { shot: false }); kit.solid(w * 0.86, h * 0.95, d * 0.86, [x, 0, z], 'concrete', { walk: false });
  },
  stone(kit, { w, h, d, at: [x, , z], way: [a] }) {
    for (const wall of kit.solid(w, h, d, [x, 0, z], 'concrete').walls) wall.stair = true;
    const mx = x - a * (w / 2 - TREAD / 2), tint = kit.rnd.pick(['#d6cfc0', '#cbc4b4', '#ded8ca']);
    kit.box('stone', TREAD + 0.03, 0.07, d + 0.04, [mx - a * 0.015, h - 0.07, z], { tint, edge: 0.012 }); kit.box('masonry', TREAD, h - 0.07, d - 0.04, [mx, 0, z], { edge: 0 });
  },
  pier(kit, { w, h, d, at: [x, , z] }) {
    kit.block('masonry', w, h - 0.1, d - 0.04, [x, 0, z], 'concrete', { edge: 0, breaks: { color: [0.5, 0.45, 0.36], closed: [true, true, true, true, false, false] } });
    kit.solid(w, 0.1, d, [x, h - 0.1, z], 'concrete'); kit.box('stone', w, 0.1, d + 0.1, [x, h - 0.1, z], { edge: 0.015, tint: '#d3ccbd' });
    slabs(kit, w, d - 0.4, [x, h, z], 0.6, ['#c9c2b2', '#bdb6a6', '#d5cfc0']);
    const s = sign(x); for (const v of [-1, 1]) lantern(kit, [x + s * (w / 2 - 0.16), h, z + v * (d / 2 - 0.14)]);
  },
  arch(kit, { w, d, max: [, top], at: [, , z] }) {
    const spring = 1.62, rise = 0.44, a = w / 2, curve = r => Array.from({ length: 25 }, (_, i) => { const t = PI * i / 24; return new THREE.Vector2(-cos(t) * (a + r), spring + sin(t) * (rise + r)); });
    const shape = new THREE.Shape([...curve(0), new THREE.Vector2(a, top - 0.1), new THREE.Vector2(-a, top - 0.1)]), g = new THREE.ExtrudeGeometry(shape, { depth: d - 0.04, bevelEnabled: false }).translate(0, 0, -d / 2 + 0.02);
    kit.put('masonry', g, [0, 0, z]); kit.shape(g, [0, 0, z], 'concrete');
    // Stones of the arch
    for (const s of [-1, 1]) for (let i = 0; i < 13; i++) { const t = PI * (i + 0.5) / 13, x = -cos(t) * (a - 0.02), y = spring + sin(t) * (rise + 0.1); if (y < top - 0.15) kit.put('stone', new THREE.BoxGeometry(0.4, 0.2, 0.06), [x, y, z + s * (d / 2 - 0.01)], { turn: [0, 0, Math.atan2(cos(t) * rise, sin(t) * a)], tint: i === 6 ? '#e6dfcf' : i % 2 ? '#cfc8b8' : '#c2bbab' }); }
    kit.solid(w, 0.3, d, [0, top - 0.3, z], 'concrete', { shot: false }); kit.box('stone', w, 0.1, d + 0.1, [0, top - 0.1, z], { edge: 0.015, tint: '#d3ccbd' }); kit.solid(w, 0.1, d, [0, top - 0.1, z], 'concrete', { walk: false });
    slabs(kit, w, d - 0.4, [0, top, z], 0.6, ['#c9c2b2', '#bdb6a6', '#d5cfc0']);
  },
  rim(kit, { w, h, d, at: [x, , z] }) {
    kit.block('stone', w, h - 0.08, d, [x, 0, z], 'concrete', { edge: 0.012, tint: '#d0c9ba', breaks: { color: [0.55, 0.5, 0.42], closed: [false, false, true, true, false, false] } });
    kit.box('stone', w + 0.06, 0.08, d + 0.06, [x, h - 0.08, z], { edge: 0.02, tint: '#e2dccd' }); kit.solid(w, 0.08, d, [x, h - 0.08, z], 'concrete');
  },
  water(kit, { w, h, d, at: [x, , z], water }) { kit.solid(w, h, d, [x, 0, z], 'puddle', { shot: false }); kit.solid(w, h, d, [x, 0, z], 'sand', { walk: false }); water(w, d, x, h, z); },
  basin(kit, { w, h, at: [x, y, z] }) {
    kit.solid(w, h, w, [x, y, z], 'concrete', { shot: false });
    kit.put('stone', upright([[-0.1, 0.46], [0.12, 0.45], [0.2, 0.3], [0.75, 0.2], [0.9, 0.26], [0.95, 0.42], [1.12, 0.78], [1.18, 0.8], [1.18, 0.72], [1.06, 0.4], [1.04, 0.16], [1.5, 0.12], [1.6, 0.2], [1.66, 0.38], [1.7, 0.38], [1.66, 0.14], [1.8, 0.1], [h, 0.02]], 32, 0.01), [x, y, z], { tint: '#dcd5c5' });
    for (const [r, a, b] of [[0.2, 0, 1.2], [0.42, 0.9, 0.8]]) kit.shape(new THREE.CylinderGeometry(r, r, b, 16), [x, y + a + b / 2, z], 'concrete');
    // Water that falls from the bowls, a thin skin of it
    for (const [r, top, bottom, wide] of [[0.38, 1.68, 1.14, 0.06], [0.8, 1.16, 0, 0.1]]) kit.put('fall', new THREE.CylinderGeometry(r, r + wide, top - bottom, 36, 1, true), [x, y + (top + bottom) / 2, z], { uv: 'own' });
  },
  bench(kit, { w, h, d, at: [x, , z], side }) {
    const s = side ? -1 : 1; kit.solid(w, h, d, [x, 0, z], 'wood', { shot: false }); kit.solid(w, 0.07, d - 0.12, [x, 0.42, z], 'wood', { walk: false }); kit.shape(new THREE.BoxGeometry(w, 0.4, 0.03).rotateX(-s * 0.18), [x, 0.75, z - s * (d / 2 - 0.113)], 'wood');
    for (let i = 0; i < 5; i++) kit.box('wood', w, 0.035, 0.085, [x, 0.44, z + s * (d / 2 - 0.06 - i * 0.1)], { uv: 'grain', tint: i % 2 ? '#a5713f' : '#b17c48' });
    for (let i = 0; i < 4; i++) kit.put('wood', new THREE.BoxGeometry(w, 0.08, 0.03), [x, 0.56 + i * 0.1, z - s * (d / 2 - 0.14 + i * 0.018)], { turn: [-s * 0.16, 0, 0], uv: 'grain', tint: i % 2 ? '#a5713f' : '#b17c48' });
    for (const u of [-w / 2 + 0.16, w / 2 - 0.16]) { for (const v of [-1, 1]) kit.box('steel', 0.05, 0.44, 0.05, [x + u, 0, z + v * (d / 2 - 0.09)], { tint: IRON }); kit.box('steel', 0.05, 0.05, d - 0.1, [x + u, 0.4, z], { tint: IRON }); kit.put('steel', new THREE.BoxGeometry(0.05, 0.5, 0.04), [x + u, 0.66, z - s * (d / 2 - 0.055)], { turn: [-s * 0.16, 0, 0], tint: IRON }); kit.box('steel', 0.05, 0.03, d - 0.14, [x + u, 0.66, z + s * 0.02], { tint: IRON }); }
  },
  tree(kit, { n, at: [x, , z], side }) {
    const kind = kindOf(n), pink = PINK(n);
    kit.solid(0.4, 6, 0.4, [x, 0, z], 'wood', { shot: false }); kit.shape(new THREE.CylinderGeometry(kind.thick * 0.7, kind.thick * 1.05, 6, 10), [x, 3, z], 'wood');
    kit.within([x, 0, z], n * 1.7 + side, () => tree(kit, { names: { bark: 'bark', leaves: 'leaf' }, ...kind, n: pink ? 430 : 480, size: pink ? 0.72 : 0.92, tints: pink ? BLOSSOM : LEAFY[n % 3], seed: 20 + n + side * 7, boughs: 7, bark: pink ? '#b89a92' : '#fff' }));
    // Bare earth and roots around it
    kit.put('earth', new THREE.CircleGeometry(0.75, 20).rotateX(-PI / 2), [x, 0.008, z]);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + n; kit.put('bark', new THREE.CylinderGeometry(0.02, 0.07, 0.55, 6).rotateZ(-PI / 2 - 0.16).translate(0.36, 0.03, 0), [x, 0, z], { turn: a }); }
  }
};
const TOOTH = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-0.095, 0), new THREE.Vector2(-0.095, -0.12), new THREE.Vector2(0, -0.2), new THREE.Vector2(0.095, -0.12), new THREE.Vector2(0.095, 0)]), { depth: 0.025, bevelEnabled: false });
const BRACKET = new THREE.ExtrudeGeometry(new THREE.Shape(Array.from({ length: 9 }, (_, i) => new THREE.Vector2(0.06 + 0.5 * (1 - cos(i / 8 * PI / 2)), -0.5 + 0.5 * sin(i / 8 * PI / 2))).concat([new THREE.Vector2(0.06, 0)])), { depth: 0.05, bevelEnabled: false }).translate(0, 0, -0.025);
const BULB = new THREE.SphereGeometry(0.035, 8, 6);
// A roof of four sides over 2W x 2D that bends up to its point
function roof(W, D, high) {
  const pos = [], N = 7, at = k => [1 - k, high * k ** 1.5 * 0.75 + high * 0.25 * k];
  for (let s = 0; s < 4; s++) for (let i = 0; i < N; i++) {
    const [a, ya] = at(i / N), [b, yb] = at((i + 1) / N), p = (u, k, y) => s === 0 ? [u * k * W, y, k * D] : s === 1 ? [k * W, y, -u * k * D] : s === 2 ? [-u * k * W, y, -k * D] : [-k * W, y, u * k * D];
    pos.push(...p(-1, a, ya), ...p(1, a, ya), ...p(1, b, yb), ...p(-1, a, ya), ...p(1, b, yb), ...p(-1, b, yb));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return g;
}
function lump(rx, ry, rz, seed) {
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new THREE.Vector3(), s = seed * 1.7;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const f = 1 + 0.13 * sin(v.x * 2.3 + s) * cos(v.z * 2.7 + s) + 0.09 * sin(v.y * 4.1 + v.x * 3 + s) + 0.04 * sin(v.x * 9 + v.z * 7 + s); const c = q => max(-0.84, min(0.84, q * f)); p.setXYZ(i, c(v.x) * rx, c(v.y) * ry, c(v.z) * rz); }
  g.computeVertexNormals();
  return g;
}
const card = new THREE.PlaneGeometry(1, 1).toNonIndexed();
function sprig(kit, at, turn, size, tint, out) { const g = card.clone().translate(0, 0.4, 0).scale(size, size, size), n = g.attributes.normal, way = new THREE.Vector3(...out).applyEuler(new THREE.Euler(...turn, 'YXZ').setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn, 'YXZ')).invert())); for (let i = 0; i < n.count; i++) n.setXYZ(i, way.x, way.y, way.z); kit.put('sprig', g, at, { turn, uv: 'own', tint }); }
function lantern(kit, [x, y, z]) {
  kit.block('stone', 0.24, 0.8, 0.24, [x, y, z], 'concrete', { edge: 0.02, tint: '#d9d2c3', walk: false }); kit.solid(0.24, 0.8, 0.24, [x, y, z], 'concrete', { shot: false });
  kit.box('stone', 0.3, 0.06, 0.3, [x, y + 0.8, z], { edge: 0.015, tint: '#e2dccd' }); kit.box('milk', 0.14, 0.22, 0.14, [x, y + 0.88, z], { edge: 0.01 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) kit.box('steel', 0.016, 0.24, 0.016, [x + a * 0.08, y + 0.86, z + b * 0.08], { edge: 0, tint: IRON }); kit.put('steel', new THREE.ConeGeometry(0.16, 0.13, 4).rotateY(PI / 4), [x, y + 1.165, z], { tint: IRON });
}

// ---- Around the park: a low wall with an iron fence, a side of it at z = -at
function fence(kit, long, at) {
  kit.within([0, 0, -at], 0, () => {
    const n = Math.round(long / 3.4), step = long / n;
    kit.block('masonry', long, 0.5, 0.36, [0, 0, -0.2], 'concrete', { walk: false, edge: 0, breaks: { color: [0.5, 0.45, 0.36], closed: [true, true, true, true, true, false] } });
    kit.box('stone', long, 0.07, 0.44, [0, 0.5, -0.2], { edge: 0.012, tint: '#d3ccbd' });
    for (let i = 0; i < n; i++) { const x = -long / 2 + i * step; kit.box('masonry', 0.42, 2.3, 0.42, [x, 0, -0.2], { edge: 0.01 }); kit.box('stone', 0.52, 0.1, 0.52, [x, 2.3, -0.2], { edge: 0.02, tint: '#dcd5c6' }); kit.put('stone', new THREE.SphereGeometry(0.17, 16, 10), [x, 2.55, -0.2], { tint: '#dcd5c6' }); kit.shape(new THREE.BoxGeometry(0.42, 2.3, 0.42), [x, 1.15, -0.2], 'concrete'); }
    for (const y of [0.68, 1.85]) kit.box('steel', long, 0.04, 0.03, [0, y, -0.2], { tint: IRON, edge: 0 });
    for (let x = -long / 2 + 0.3; x < long / 2; x += 0.16) if (abs((x + long / 2 + step / 2) % step - step / 2) > 0.24) { kit.box('steel', 0.022, 1.5, 0.022, [x, 0.57, -0.2], { tint: IRON, edge: 0 }); kit.put('steel', SPIKE, [x, 2.12, -0.2], { tint: '#b0913f' }); }
    // Bushes behind it
    const rnd = kit.rnd; for (let i = 0; i < long * 9; i++) { const u = rnd.of(-0.5, 0.5) * long, y = rnd.of(0.3, 1.7), g = card.clone().translate(0, 0.3, 0).scale(1, 1, 1), m = g.attributes.normal; for (let k = 0; k < m.count; k++) m.setXYZ(k, 0, 0.75, 0.66); kit.put('leaf', g, [u, y, -1.1 - rnd.of(0, 0.6)], { turn: [rnd.of(-0.7, 0.4), rnd.of(-0.7, 0.7), rnd.of(-0.5, 0.5)], scale: rnd.of(0.8, 1.3), uv: 'own', tint: new THREE.Color(rnd.pick(rnd.pick(LEAFY))).multiplyScalar(0.45 + 0.35 * y / 1.7) }); }
  });
}
const SPIKE = new THREE.ConeGeometry(0.022, 0.1, 4);
// Old street lamps right at the fence, where nobody runs into them
function lamps(kit) {
  for (const [x, z] of [[-4.6, -Z + 0.02], [9.8, -Z + 0.02], [-X + 0.02, 0.2]]) kit.within([x, 0, z], 0, () => {
    kit.put('steel', upright([[0, 0.13], [0.1, 0.13], [0.14, 0.09], [0.5, 0.075], [0.55, 0.095], [0.6, 0.05], [3.2, 0.036], [3.26, 0.06], [3.32, 0.03], [3.4, 0.1]], 14), [0, 0, 0], { tint: GREEN });
    kit.put('milk', upright([[0, 0.1], [0.36, 0.17]], 6), [0, 3.4, 0]); kit.put('steel', upright([[0, 0.2], [0.03, 0.2], [0.14, 0.09], [0.2, 0.03], [0.3, 0.004]], 6), [0, 3.76, 0], { tint: GREEN });
  });
}
// Houses of the town above the trees
function town(kit) {
  const rnd = dice(77), tones = ['#e8d3a4', '#d9b79a', '#c9cfc0', '#e6e0d2', '#c8a58c', '#d8c98f', '#b9c4cc'];
  for (const [long, at, turn] of [[130, 46, 0], [130, 46, PI], [104, 54, PI / 2], [104, 54, -PI / 2]]) kit.within([0, 0, 0], turn, () => {
    for (let x = -long / 2; x < long / 2;) {
      const w = rnd.pick([9.6, 12.8, 16]), h = rnd.pick([14, 17.5, 17.5, 21]), z = -at - 5, tint = rnd.pick(tones), up = rnd.of(3.4, 4.6);
      const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * w / 12.8, uv.getY(i) * h / 14);
      kit.put('facade', g, [x + w / 2, h / 2, z + 5], { uv: 'own', tint, far: true }); kit.box('smooth', w + 0.1, 0.6, 1, [x + w / 2, h - 0.1, z + 4.9], { edge: 0, tint: '#efe8da', far: true });
      kit.put('tiles', new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-5.5, 0), new THREE.Vector2(5.5, 0), new THREE.Vector2(0, up)]), { depth: w, bevelEnabled: false }).rotateY(-PI / 2).translate(w / 2, 0, 0), [x + w / 2, h + 0.4, z], { far: true, tint: rnd.pick(['#fff', '#e6d2c8', '#f2ddd0']) });
      for (let i = 0; i < 2; i++) kit.box('masonry', 0.9, 2.4, 0.7, [x + w * rnd.of(0.15, 0.85), h + up * 0.6, z + 1.2], { edge: 0, far: true, tint: '#d8b8a4' });
      x += w;
    }
  });
}

// ---- Small things, many of each ----
function tuft(w, h) {
  const pos = [], uv = [], nor = [], n = 3;
  for (let i = 0; i < n; i++) { const a = i * PI / n, x = cos(a) * w / 2, z = sin(a) * w / 2, q = [[-x, 0, -z, 0, 0], [x, 0, z, 1, 0], [x * 1.1, h, z * 1.1, 1, 1], [-x * 1.1, h, -z * 1.1, 0, 1]]; for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...q[k].slice(0, 3)); uv.push(...q[k].slice(3)); nor.push(0, 1, 0); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
const daisy = () => new THREE.ConeGeometry(0.026, 0.012, 7, 1, true).rotateX(PI);
function petal() { const g = new THREE.CircleGeometry(0.02, 6).rotateX(-PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { p.setY(i, 14 * p.getX(i) ** 2); p.setX(i, p.getX(i) * 0.7); } g.computeVertexNormals(); return g; }
// Petals that fall under the cherry trees
function falling(time, trees) {
  const n = 40 * trees.length, g = new THREE.InstancedBufferGeometry(), rnd = dice(5), seeds = new Float32Array(n * 4), roots = new Float32Array(n * 2);
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.022, 0.014, 0, 0, 0, 0, 0.022, 0, 0, -0.022, 0, 0, 0.022, -0.014, 0, 0], 3));
  for (let i = 0; i < seeds.length; i++) seeds[i] = rnd(); for (let i = 0; i < n; i++) roots.set(trees[i % trees.length], i * 2);
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4)); g.setAttribute('root', new THREE.InstancedBufferAttribute(roots, 2)); g.instanceCount = n;
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { time },
    vertexShader: `attribute vec4 seed; attribute vec2 root; uniform float time; varying vec3 tone;
      void main() {
        float t = time * (0.35 + 0.25 * seed.w) + seed.y * 40.0, a = t * 2.6 + seed.x * 40.0, b = t * 1.9 + seed.y * 40.0, y = mod(-t, 4.0), r = 2.6 * sqrt(seed.z);
        vec3 at = vec3(root.x + r * cos(seed.x * 6.283) + 0.35 * sin(a * 0.5) + 0.4 * (4.0 - y), y, root.y + r * sin(seed.x * 6.283) + 0.35 * cos(b * 0.5)), p = position;
        p.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.yz; p.xy = mat2(cos(b), sin(b), -sin(b), cos(b)) * p.xy;
        tone = mix(vec3(0.95, 0.5, 0.62), vec3(0.95, 0.78, 0.82), seed.w) * (0.6 + 0.4 * abs(sin(a)));
        gl_Position = projectionMatrix * viewMatrix * vec4(at + p, 1.0);
      }`,
    fragmentShader: 'varying vec3 tone; void main() { gl_FragColor = vec4(tone, 1.0); }' }));
  o.frustumCulled = false; o.raycast = () => {}; o.matrixAutoUpdate = false;
  return o;
}

// ---- Surfaces ----
function createMaterials() {
  const cloud = rough('park-cloud', 3, 3, 5), grit = rough('park-grit', 64, 64, 3), fine = tiled('park-fine', 256), wave = rough('park-wave', 5, 7, 4), pebble = cells(13, 34), stones = cells(37, 13);
  const plain = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), make = o => makeSurface({ size: 512, vertexColors: true, ...o });
  const grass = spotted(photo('grass', { tone: [0.35, 0.42, 0.2], sharp: 16, close: 0.4 }), { spots: 0.3, size: 6 });
  const path = spotted(make({ metres: 1.4, close: 0.7, sharp: 16, paint(p, x, y) { const a = pebble(x, y), k = 1 - soft(0.3, 0.6, a.near), g = grit(x, y); p.color = blend([0.62, 0.54, 0.42], blend([0.68, 0.61, 0.5], [0.84, 0.78, 0.67], a.id), k * 0.7).map(v => v * (0.86 + 0.24 * g)); p.height = k * 0.004 * a.id + g * 0.002; p.rough = 0.92; } }), { spots: 0.16, size: 5, edge: 0.8 });
  const sand = spotted(photo('sand', { tone: [0.8, 0.69, 0.5], sharp: 8, close: 0.6 }), { spots: 0.12, size: 3, edge: 0.05 });
  // Blocks of sandstone in rows
  const masonry = make({ metres: 1.6, close: 0.9, paint(p, x, y) {
    const row = floor(y * 5), v = y * 5 - row, u = x * 3 + (row % 2) * 0.5 + (row * 0.17 % 0.3), i = floor(u), a = u - i, joint = soft(0.055, 0.02, min(min(a, 1 - a) * 1.8, min(v, 1 - v))), t = ((((i % 3) + 3) % 3) * 5 + row * 7) % 11 / 11, g = grit(x, y), c = cloud(x, y);
    p.color = blend(blend([0.62, 0.55, 0.43], [0.78, 0.71, 0.58], t * 0.6 + c * 0.4), [0.5, 0.46, 0.39], joint).map(k => k * (0.86 + 0.2 * g)); p.height = (1 - joint) * 0.009 + c * 0.006 + g * 0.002; p.rough = 0.92;
  } });
  // Leaves over each other, the later the brighter
  const foliage = canvasTexture(1024, 1024, (g, n) => {
    const rnd = dice(17), N = 5200;
    g.fillStyle = '#16210e'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < N; i++) {
      const x = rnd() * n, y = rnd() * n, a = rnd() * 2 * PI, l = rnd.of(26, 46), k = 0.3 + 0.7 * (i / N) * rnd.of(0.7, 1), c = blend([74, 112, 44], [150, 186, 84], rnd()).map(v => v * k | 0);
      for (const u of x < 50 ? [x, x + n] : x > n - 50 ? [x, x - n] : [x]) for (const v of y < 50 ? [y, y + n] : y > n - 50 ? [y, y - n] : [y]) {
        g.save(); g.translate(u, v); g.rotate(a); g.fillStyle = `rgb(${c})`; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -l * 0.42, l, 0); g.quadraticCurveTo(l * 0.45, l * 0.42, 0, 0); g.fill();
        g.strokeStyle = 'rgba(190,215,130,.22)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * 0.9, 0); g.stroke(); g.restore();
      }
    }
  });
  foliage.wrapS = foliage.wrapT = THREE.RepeatWrapping; foliage.repeat.set(1 / 0.9, 1 / 0.9);
  const hedge = plain({ map: foliage, roughness: 0.75 });
  const steel = make({ metres: 1.8, close: 0.35, paint(p, x, y) { const g = grit(x, y); p.color = [0.95, 0.95, 0.95].map(v => v * (0.86 + 0.14 * cloud(x, y))); p.height = g * 0.0004; p.rough = 0.4 + g * 0.14; } });
  const copper = make({ metres: 1.1, close: 0.4, paint(p, x, y) { const u = x * 2, s = soft(0.06, 0.02, min(u % 1, 1 - u % 1)), c = cloud(x, y), g = grit(x, y); p.color = blend([0.3, 0.52, 0.45], [0.48, 0.68, 0.58], c * 0.7 + g * 0.3); p.height = s * 0.02; p.rough = 0.62 + g * 0.15; } });
  const earth = photo('mud', { vertexColors: true, tone: [0.33, 0.25, 0.17], close: 0.6 });
  const moss = make({ metres: 0.5, paint(p, x, y) { const g = grit(x, y), f = fine(x, y); p.color = blend([0.2, 0.28, 0.08], [0.42, 0.5, 0.18], g * 0.6 + f * 0.4); p.height = g * 0.01; p.rough = 1; } });
  const tiles = make({ metres: 2.4, paint(p, x, y) { const r = y * 10, j = floor(r), u = x * 12 + (j % 2) * 0.5, a = u % 1 - 0.5, t = (floor(u) * 5 + j * 3) % 7 / 7; p.color = blend([0.52, 0.24, 0.16], [0.7, 0.36, 0.24], t).map(v => v * (0.6 + 0.4 * soft(0, 0.25, r % 1))); p.height = (1 - 4 * a * a) * 0.02 + (r % 1) * 0.02; p.rough = 0.85; } });
  // Clear shallow water: the pebbles on its ground under a bright skin that moves
  const ripples = makeSurface({ metres: 1.6, size: 256, paint(p, x, y) { p.height = wave(x, y) * 0.05; } });
  const water = makeSurface({ metres: 1.7, size: 1024, sharp: 16, paint(p, x, y) { const a = stones(x + 0.02 * wave(x, y), y), k = 1 - soft(0.22, 0.62, a.near), g = grit(x, y), b = pebble(x, y); p.color = blend([0.24, 0.25, 0.19].map(v => v * (0.6 + 0.8 * b.id)), a.id > 0.25 ? blend([0.27, 0.3, 0.25], [0.5, 0.49, 0.4], a.id) : blend([0.2, 0.22, 0.17], [0.36, 0.36, 0.28], b.id), k).map(v => v * (0.75 + 0.35 * g)); } });
  water.normalMap = ripples.normalMap; water.normalMap.repeat.set(1 / 1.6, 1 / 1.6); water.roughnessMap = null; water.roughness = 0.05; water.normalScale.set(2.2, 2.2); water.onBeforeCompile = o => {   // the sky in it, the more the flatter one looks
    o.fragmentShader = o.fragmentShader.replace('#include <opaque_fragment>', `
      { vec3 eyes = normalize(vViewPosition), skin = normal, away = inverseTransformDirection(reflect(-eyes, skin), viewMatrix);
        float flat1 = pow(1.0 - clamp(dot(skin, eyes), 0.0, 1.0), 4.0), open = smoothstep(0.05, 0.75, away.y);
        outgoingLight = mix(outgoingLight * vec3(0.72, 0.9, 0.88), mix(vec3(0.16, 0.24, 0.17), vec3(0.42, 0.6, 0.8), open), clamp(0.1 + flat1, 0.0, 0.85)); }
      #include <opaque_fragment>`);
  };
  water.customProgramCacheKey = () => 'park-water';
  const facade = canvasTexture(1024, 1024, (g, n) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, n, n);
    const rows = 4, cols = 4, w = n / cols, h = n / rows;
    for (let j = 0; j < rows; j++) {
      g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, j * h + h - 8, n, 8); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(0, j * h + h - 18, n, 10);
      for (let i = 0; i < cols; i++) { const x = i * w + w * 0.3, y = j * h + h * 0.2, a = w * 0.4, b = h * 0.58, sky = g.createLinearGradient(x, y, x, y + b); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x - 16, y - 18, a + 40, b + 32); g.fillStyle = '#f4efe4'; g.fillRect(x - 18, y - 22, a + 36, b + 34); sky.addColorStop(0, '#6d8391'); sky.addColorStop(1, '#2c363c'); g.fillStyle = sky; g.fillRect(x, y, a, b); g.fillStyle = '#f7f3ea'; g.fillRect(x + a / 2 - 4, y, 8, b); g.fillRect(x, y + b * 0.3, a, 7); g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(x - 26, y - 34, a + 52, 14); }
    }
  });
  facade.wrapS = facade.wrapT = THREE.RepeatWrapping;
  const blades = canvasTexture(256, 128, (g, w, h) => { const rnd = dice(3); for (let i = 0; i < 64; i++) { const x = rnd() * w, l = rnd.of(0.35, 1) * h, b = rnd.of(-26, 26), k = rnd.of(140, 255), t = rnd.of(2, 4.4); g.fillStyle = `rgb(${k | 0},${k | 0},${k * 0.85 | 0})`; g.beginPath(); g.moveTo(x - t, h); g.quadraticCurveTo(x - t * 0.5 + b * 0.3, h - l * 0.6, x + b, h - l); g.quadraticCurveTo(x + t * 0.7 + b * 0.3, h - l * 0.6, x + t, h); g.fill(); } });
  const drops = canvasTexture(512, 128, (g, w, h) => { const rnd = dice(8); for (let i = 0; i < 190; i++) { const l = rnd.of(0.3, 1) * h; g.fillStyle = `rgba(255,255,255,${rnd.of(0.12, 0.5)})`; g.fillRect(rnd() * w, rnd() * (h - l), rnd.of(1, 4), l); } });
  const mural = canvasTexture(950, 500, (g, w, h) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = 'italic 900 270px "Barlow Condensed", "Arial Narrow", sans-serif'; g.translate(w / 2, h / 2); g.rotate(-0.06); g.lineWidth = 60; g.strokeStyle = '#17324a'; g.strokeText('RATOS', 0, 0); g.lineWidth = 26; g.strokeStyle = '#fff6e0'; g.strokeText('RATOS', 0, 0); const c = g.createLinearGradient(0, -120, 0, 120); c.addColorStop(0, '#ffb52e'); c.addColorStop(0.5, '#ff5b4a'); c.addColorStop(1, '#c02a7a'); g.fillStyle = c; g.fillText('RATOS', 0, 0); });
  const rings = canvasTexture(128, 128, (g, n) => { g.fillStyle = '#d9b98a'; g.fillRect(0, 0, n, n); g.lineWidth = 1.4; for (let r = 3; r < n * 0.5; r += 4) { g.strokeStyle = `rgba(110,72,36,${0.25 + (r % 3) * 0.12})`; g.beginPath(); g.ellipse(n / 2 + 3, n / 2 - 2, r, r * 0.95, 0.3, 0, 2 * PI); g.stroke(); } });
  const leaves = twigs('leaf');
  return {
    grass, path, sand, masonry, hedge, steel, copper, earth, moss, tiles, water,
    stone: photo('concrete', { vertexColors: true, tone: [0.78, 0.75, 0.68], close: 0.9 }), smooth: photo('concrete', { vertexColors: true, tone: [0.74, 0.73, 0.7], close: 0.7 }), wood: photo('timber', { vertexColors: true, tone: [0.92, 0.88, 0.82], close: 0.6, along: [0.12, 1] }), bark: photo('bark', { metres: 1.1, vertexColors: true, tone: [0.38, 0.32, 0.26], close: 0.5 }),
    leaf: leaves, sprig: leaves, facade: plain({ map: facade, roughness: 0.9 }), rings: plain({ map: rings, roughness: 0.9 }), dark: plain({ color: '#1b1d1c', roughness: 0.9 }), paint: plain({ roughness: 0.6 }), milk: plain({ color: '#fbf5e6', roughness: 0.35 }), glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.3, 1.4) }),
    mural: plain({ map: mural, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.7 }), fall: plain({ map: drops, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.2 }),
    blade: evenly(new THREE.MeshStandardMaterial({ map: blades, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.95 })), flower: new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }), petal: new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 })
  };
}

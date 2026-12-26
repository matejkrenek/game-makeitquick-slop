// Map of the duel: a sawmill in an autumn wood, 60 x 44 m, the low sun of a late afternoon. For long shots along the yard and for hunting between piles of logs.
// The shed with the saw stands in the middle, around it a gravel yard with stacks of timber, at the edges grass, leaves, trees and rocks. Everything has its twin turned half around the middle.
// What is under the feet is heard: gravel and leaves loudly, grass and mud hardly
import * as THREE from 'three';
import { createMotes, makeSurface, pace, rough, tiled } from 'engine';
import { photo } from './surfaces/photo.js';
import { clamp, createKit, dice, lamp, layer, sheltered, sky, soft, spotted, sunlight, upright, blend } from './large/kit.js';
import { frame, wall } from './large/build.js';
import { tree } from './large/trees.js';
import { weathered } from './rooftop/paint.js';
import { ENDS, foliage, loaded, onto, picture } from './sawmill/pictures.js';
import { LOOKS, createWood } from './sawmill/wood.js';

const X = 30, Z = 22, { PI, sin, cos, abs, min, max, hypot, floor } = Math;
const SUN = [-0.62, 0.5, 0.42], HAZE = '#b3bcc0';
const SHED = { x: 8.5, z: 4.8, high: 3.9 }, CABIN = { at: [-22.5, -14.6], w: 7.4, d: 5.6, high: 2.75 };
const STRAY = [[-13.5, -19.2, 0], [-28, -5.6, 1], [-16.8, -11.8, 2], [24.6, -19, 0], [27.6, -11.4, 1], [6.6, -19.8, 2], [-3.4, -20.4, 1], [14.2, -20.2, 0], [21.6, -9.2, 2]];   // trees inside: x, z, colour
const ROAD = (x, z) => max(1 - soft(0.7, 1.1, hypot(x / 19.5, z / 11.5)), 1 - soft(2.4, 4.4, abs(z)));   // where gravel lies
const MUD = [[-15.4, -3.6, 3.2, 2.2], [4.8, -9.9, 3.6, 1.7], [18.4, -8, 2.2, 3], [-8, -7.6, 1.8, 1.2]];

// Both a list for what is under the feet and the same turned half around
const both = list => list.flatMap(({ at, r, min: a, max: b, ...o }) => at ? [{ ...o, at, r }, { ...o, at: at.map(v => -v), r }] : [{ ...o, min: a, max: b }, { ...o, min: b.map(v => -v), max: a.map(v => -v) }]);

export default {
  area: { min: [0.5 - X, 0.5 - Z], max: [X - 0.5, Z - 0.5] }, start: [-12, 0], air: 7, apart: 22,
  light: [-11, 1.7, 7.5],
  show: { at: [-13.5, 1.2], yaw: 0.42, eye: [-14.52, 1.35, 4.3], look: [-14.45, 1.0, 1.2], fov: 38 },
  room: 'field', ground: 'grass',
  floors: [
    { ground: 'gravel', at: [0, 0], r: [17.5, 10.4] }, { ground: 'gravel', min: [-X, -3.4], max: [X, 3.4] },
    ...both([
      ...STRAY.map(([x, z]) => ({ ground: 'leaves', at: [x, z], r: 2.6 })),
      ...MUD.map(([x, z, a, b]) => ({ ground: 'mud', at: [x, z], r: [a * 0.85, b * 0.85] })),
      { ground: 'wood', min: [CABIN.at[0] - CABIN.w / 2, CABIN.at[1] - CABIN.d / 2], max: [CABIN.at[0] + CABIN.w / 2, CABIN.at[1] + CABIN.d / 2] }
    ]),
    { ground: 'wood', min: [-SHED.x, -SHED.z], max: [SHED.x, SHED.z] }
  ],
  look: { exposure: 1.12, bloom: 0.08, aoReach: [0.55, 0.02], air: { beams: 0.45, lamps: 0.6, thick: 0.0036, low: 0.12, reach: 40, tint: '#fff1df' } },
  surfaces: createMaterials, build
};

async function build(stage, base, m) {
  const rest = pace(), { scene } = stage, kit = createKit(stage, m, base), wood = createWood({ X, Z }), time = { value: 0 };
  await loaded();

  // ---- Ground
  kit.ground(2 * X + 4, 2 * Z + 4, 'sand');
  const strays = STRAY.flatMap(([x, z]) => [[x, z], [-x, -z]]), muds = MUD.flatMap(([x, z, a, b]) => [[x, z, a, b], [-x, -z, a, b]]);
  scene.add(
    layer(m.grass, [-X - 0.6, -Z - 0.6, X + 0.6, Z + 0.6], () => 1, 0, 4),
    layer(m.litter, [-X, -Z, X, Z], (x, z) => max(...strays.map(([u, v]) => 1 - hypot(x - u, z - v) / 5), 0.9 - 0.28 * min(X - abs(x), Z - abs(z))) * (1 - ROAD(x, z)), 0.003),
    layer(m.gravel, [-X - 0.6, -14, X + 0.6, 14], ROAD, 0.006),
    layer(m.mud, [-X, -14, X, 14], (x, z) => max(0, ...muds.map(([u, v, a, b]) => 1.15 - 0.75 * hypot((x - u) / a, (z - v) / b))), 0.009),
    layer(m.dust, [-13, -9, 13, 9], (x, z) => 1.1 - 0.7 * hypot(max(0, abs(x) - SHED.x) / 1.6, max(0, abs(z) - SHED.z) / 1.4) - (abs(x) < SHED.x - 0.1 && abs(z) < SHED.z - 0.1 ? 0.74 : 0), 0.034)
  );
  // Ruts of the lorry
  for (const z of [-1.1, 1.1]) scene.add(layer(m.mud, [-X, z - 0.5, X, z + 0.5], (x, v) => abs(x) < SHED.x + 0.6 ? 0 : 0.86 - 1.2 * abs(v - z), 0.011, 0.25));

  await rest();
  shed(kit);
  await rest();
  // ---- Everything around it, the north half and the same turned around
  for (const side of [0, 1]) {
    const at = async (x, z, turn, fn) => { kit.within([0, 0, 0], side * PI, () => kit.within([x, 0, z], turn, fn)); await rest(); };
    await at(...CABIN.at, 0, () => cabin(kit, side));
    // Logs as they came from the wood
    await at(-15.4, -7.6, PI / 2, () => logs(kit, { long: 6.4, rows: 5, wide: 6, seed: 3 + side }));
    await at(3.4, -12.6, 0, () => logs(kit, { long: 7.6, rows: 5, wide: 6, seed: 5 + side }));
    await at(24.4, -4.9, 0, () => logs(kit, { long: 4.6, rows: 3, wide: 5, seed: 8 + side }));
    // Sawn timber, stacked to dry: some to stand behind, some to jump over
    for (const [x, z, turn, w, high, seed] of [[-9.6, -11.6, 0, 3.6, 1.1, 1], [-9.4, -14.6, 0, 3.6, 2.2, 2], [11.4, -8.4, PI / 2, 4, 2.2, 3], [12.2, -3.2, 0, 3, 1.1, 4], [-25.4, -8.6, 0, 3, 1.1, 5], [-20.8, -5.6, PI / 2, 3, 1.1, 6], [0, -7.6, 0, 3.2, 1.1, 7]]) await at(x, z, turn, () => timber(kit, w, 1.15, high, seed + side));
    await at(0, 0, 0, () => rack(kit, side));
    await at(18.4, -4.2, 0, () => wagon(kit));
    await at(-3.6, -16.6, 0, () => heap(kit, 2.5, 1.5));
    await at(8.2, -16.2, 0.5, () => rock(kit, 1.25, 1.5, 4)); await at(26.6, -14.9, 0.3, () => rock(kit, 1.5, 1.7, 9)); await at(-18.2, -18.8, 1.1, () => rock(kit, 1, 1.05, 12)); await at(-26.6, -4.6, 0.2, () => rock(kit, 1.1, 1.2, 17));
    for (const [x, z] of [[-9.2, -6.0], [9.7, -5.9], [9.75, -6.6], [-18.2, -13.1]]) await at(x, z, x, () => barrel(kit));
    await at(-12.2, -5.2, 0.1, () => pallet(kit)); await at(6.4, -6.6, -0.08, () => pallet(kit, 5));
    // Stumps
    for (const [x, z, r] of [[-24.6, -18.6, 0.4], [18.2, -12.3, 0.34], [-6.6, -18.2, 0.36], [27.4, -7.6, 0.42]]) await at(x, z, x, () => stump(kit, r));
    // Lamp posts with a wire to the shed
    await at(-12.6, -8.8, 0, () => post(kit));
  }
  // ---- Trees: a few inside, a wood behind the fence
  for (const [i, [x, z]] of strays.entries()) {
    const kind = ['birch', 'maple', 'birch'][STRAY[floor(i / 2)][2]], broad = kind === 'maple';
    kit.within([x, 0, z], i * 1.7, () => tree(kit, { ...LOOKS[kind], high: 7.5 + (i * 37 % 10) * 0.25, thick: broad ? 0.2 : 0.15, from: 0.36, wide: broad ? 2.5 : 1.9, n: 150, size: 1.3, boughs: 6, seed: 30 + i, hit: 'wood' }));
    kit.within([x, 0, z], 0, () => { kit.solid(0.36, 5, 0.36, [0, 0, 0], 'wood', { shot: false }); });
    if (!(i % 3)) await rest();
  }
  wood.ground(scene, m);
  await wood.trees(kit, rest);
  wood.behind(scene, m);
  const rnd = dice(77);
  // ---- Fence of split timber, on both short sides a gate of pipes through which one sees the road
  kit.twice(() => {
    const rail = (long, fn) => { for (let u = -long / 2; u < long / 2; u += 0.17) fn(u + 0.085, 2.35 + rnd.of(-0.12, 0.16), rnd.pick(['#9a8a78', '#8d7c69', '#a89684', '#857462'])); };
    rail(2 * X, (u, h, tint) => kit.box('plank', 0.155, h, 0.035, [u, 0, -Z], { edge: 0, uv: 'grain', tint }));
    for (const y of [0.5, 1.9]) kit.box('plank', 2 * X, 0.12, 0.06, [0, y, -Z - 0.05], { edge: 0, uv: 'grain', tint: '#7d6b58' });
    kit.solid(2 * X + 1, 9, 0.6, [0, 0, -Z - 0.26], 'wood', { shot: false }); kit.shape(new THREE.BoxGeometry(2 * X, 2.4, 0.06), [0, 1.2, -Z], 'wood');
    rail(2 * Z, (u, h, tint) => { if (abs(u) > 3.1) kit.box('plank', 0.035, h, 0.155, [-X, 0, u], { edge: 0, uv: 'grain', tint }); });
    for (const y of [0.5, 1.9]) for (const s of [-1, 1]) kit.box('plank', 0.06, 0.12, Z - 3.1, [-X - 0.05, y, s * (Z + 3.1) / 2], { edge: 0, uv: 'grain', tint: '#7d6b58' });
    kit.solid(0.6, 9, 2 * Z + 1, [-X - 0.26, 0, 0], 'wood', { shot: false }); for (const s of [-1, 1]) kit.shape(new THREE.BoxGeometry(0.06, 2.4, Z - 3.1), [-X, 1.2, s * (Z + 3.1) / 2], 'wood');
    for (const s of [-1, 1]) { kit.put('bark', new THREE.CylinderGeometry(0.17, 0.2, 3.4, 12), [-X, 1.7, s * 3.2], { uv: 'own', hit: 'wood' }); gate(kit, s); }
  });
  await rest();
  await kit.finish();
  await rest();

  // ---- Grass and what lies on the ground
  const free = (x, z) => ROAD(x, z) < 0.5 && !muds.some(([u, v, a, b]) => hypot((x - u) / a, (z - v) / b) < 0.8) && !stage.person.walls.some(b => b.min.y < 0.3 && x > b.min.x - 0.05 && x < b.max.x + 0.05 && z > b.min.z - 0.05 && z < b.max.z + 0.05) && ![1, -1].some(k => abs(x - k * CABIN.at[0]) < CABIN.w / 2 + 0.1 && abs(z - k * CABIN.at[1]) < CABIN.d / 2 + 0.1);
  // It grows in clumps, more of it along the fence, where nobody walks
  wood.grass(scene, m, { free, under: strays, dense: (x, z) => clamp(0.3 + 0.5 * sin(x * 0.7 + 2 * sin(z * 0.4)) * sin(z * 0.8 + 1.4 * sin(x * 0.5)) + 0.55 * soft(3, 0.3, min(X - abs(x), Z - abs(z))) - 0.5 * ROAD(x, z)) });
  await rest();

  // ---- Light
  const sun = sunlight(scene, '#ffdcae', 6.2, SUN, [X + 1, Z + 1], { high: 7 });
  sun.name = 'sun';
  scene.add(new THREE.HemisphereLight('#a9c4e6', '#7d6f55', 1.05));
  scene.fog = new THREE.FogExp2(HAZE, 0.0085);
  scene.environmentIntensity = 0.95;
  scene.add(sky({ low: [0.62, 0.68, 0.74], high: [0.1, 0.22, 0.46], sun: [1.5, 1.1, 0.7], way: SUN, clouds: 0.5, cloud: [0.72, 0.72, 0.74] }));
  for (const s of [-1, 1]) lamp(scene, new THREE.Vector3(s * 4.2, 2.9, s * 1.4), '#ffbf7d', 13, 9);
  for (const s of [-1, 1]) lamp(scene, new THREE.Vector3(s * CABIN.at[0], 2.3, s * CABIN.at[1]), '#ffc890', 9, 6);
  scene.add(falling(time));
  const motes = createMotes(scene, { sun, count: 900, box: [15, 5, 15], size: 0.007, color: [1, 0.8, 0.52], drift: [0.1, -0.015, 0.05], power: 1.6 });   // sawdust and seeds
  return { surround: kit.surround, update(dt) { time.value += dt; motes.update(dt); } };
}

// ---- The shed: a roof on posts, half of both long sides boarded, the frame saw in the middle and a track for logs through it ----
function shed(kit) {
  const { x: W, z: D, high: H } = SHED, tint = '#b8a084';
  // Floor of thick boards
  for (let i = 0; i < 24; i++) kit.box('plank', 2 * W, 0.03, 2 * D / 24 - 0.008, [0, 0, -D + (i + 0.5) * 2 * D / 24], { edge: 0, uv: 'grain', tint: i % 3 ? '#a38f78' : '#93806a' });
  kit.twice(() => {
    for (let i = 0; i < 5; i++) { const x = -W + 0.15 + i * (2 * W - 0.3) / 4; kit.block('beam', 0.24, H, 0.24, [x, 0, -D + 0.12], 'wood', { uv: 'grain', tint: '#a08d76' }); if (i < 4) for (const s of [-1, 1]) kit.put('beam', new THREE.BoxGeometry(0.1, 1.1, 0.1), [x + (s > 0 ? 0.42 : (2 * W - 0.3) / 4 - 0.42), H - 0.45, -D + 0.12], { turn: [0, 0, -s * PI / 4], uv: 'grain', tint: '#a08d76', hit: 'wood' }); }
    kit.box('beam', 2 * W + 0.4, 0.28, 0.24, [0, H, -D + 0.12], { uv: 'grain', tint: '#a08d76', hit: 'wood' });
    // Boards on the western half of the north side, with a long window to shoot from, and on a part of the end
    const planks = (x0, x1, y0, y1, turn, z) => { for (let u = x0; u < x1 - 0.01; u += 0.2) { const w = min(0.2, x1 - u) - 0.008, t = kit.rnd.pick(['#a08a72', '#b19a80', '#8f7a63']); if (turn) kit.box('plank', 0.04, y1 - y0, w, [z, y0, u + w / 2], { edge: 0, uv: 'grain', tint: t }); else kit.box('plank', w, y1 - y0, 0.04, [u + w / 2, y0, z], { edge: 0, uv: 'grain', tint: t }); } };
    const side = -D + 0.03, end = -W + 0.03;
    wall(kit, 'plank', { x0: -W, x1: -1.4, z: side, high: H, thick: 0.1, surface: 'wood', holes: [{ at: -3.6, w: 2.4, y0: 1.05, y1: 1.95 }], skin: (a, b, c, d) => planks(a, b, c, d, false, side) });
    wall(kit, 'plank', { x0: -D, x1: -1.7, z: end, high: H, thick: 0.1, surface: 'wood', turn: true, skin: (a, b, c, d) => planks(a, b, c, d, true, end) });
    wall(kit, 'plank', { x0: 2.5, x1: D, z: end, high: 1.05, thick: 0.1, surface: 'wood', turn: true, skin: (a, b, c, d) => planks(a, b, c, d, true, end) });
    kit.box('plank', 2.6, 0.05, 0.22, [-3.6, 1.05, side], { uv: 'grain', tint });
    // Roof: rafters and sheets of iron
    const wide = D + 1.1, up = 1.7, slope = Math.atan2(up, wide), long = hypot(up, wide);
    for (let i = 0; i < 9; i++) kit.put('beam', new THREE.BoxGeometry(0.12, 0.18, long), [-W + 0.15 + i * (2 * W - 0.3) / 8, H + 0.28 + up / 2, -wide / 2], { turn: [-slope, 0, 0], uv: 'grain', tint: '#9a8062' });
    for (let i = 0; i < 18; i++) kit.put('sheet', new THREE.BoxGeometry(1.02, 0.03, long + 0.2), [-W + (i - 0.5) * 1.02 + 0.33, H + 0.42 + up / 2 + (i % 2) * 0.012, -wide / 2], { turn: [-slope, 0, 0], tint: kit.rnd.pick(['#9b8878', '#8a6a55', '#a59a90', '#7d5f4c']) });
    kit.shape(new THREE.BoxGeometry(2 * W + 1, 0.06, long + 0.2).rotateX(-slope), [0, H + 0.42 + up / 2, -wide / 2], 'metal');
    // Gable of the end
    kit.put('plank', new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-D, 0), new THREE.Vector2(D, 0), new THREE.Vector2(0, up * D / wide)]), { depth: 0.05, bevelEnabled: false }).rotateY(PI / 2), [-W + 0.02, H + 0.28, 0], { tint: '#94806a', hit: 'wood' });
    // The track: rails, rollers and a log on them, low enough to jump over
    for (const z of [-0.5, 0.5]) kit.box('steel', 4.6, 0.12, 0.09, [-5.1, 0.62, z], { tint: '#6b5a50', hit: 'metal' });
    for (let i = 0; i < 4; i++) for (const z of [-0.5, 0.5]) kit.box('beam', 0.14, 0.62, 0.14, [-7.1 + i * 1.35, 0, z], { uv: 'grain', tint: '#7e684f', hit: 'wood' });
    for (let i = 0; i < 8; i++) kit.put('steel', new THREE.CylinderGeometry(0.07, 0.07, 0.95, 12).rotateX(PI / 2), [-7.2 + i * 0.6, 0.74, 0], { uv: 'own', tint: '#8d8984', hit: 'metal' });
    oneLog(kit, 0.24, 3.6, [-4.6, 1.05, 0], 0, 3);
    kit.solid(4.7, 1.25, 1.15, [-5.1, 0, 0], 'wood', { shot: false, cases: true });
    // Tools and offcuts by the wall
    kit.block('plank', 2.2, 0.06, 0.7, [-6.2, 0.86, -D + 0.6], 'wood', { uv: 'grain', tint: '#a08468', walk: false }); for (const x of [-7.2, -5.2]) kit.box('beam', 0.09, 0.86, 0.6, [x, 0, -D + 0.6], { uv: 'grain', tint: '#7e684f', hit: 'wood' }); kit.solid(2.2, 0.92, 0.7, [-6.2, 0, -D + 0.6], 'wood', { shot: false });
    kit.box('steel', 0.34, 0.16, 0.2, [-6.7, 0.92, -D + 0.55], { tint: '#3c5a46', turn: 0.3 }); kit.put('blade2', new THREE.CylinderGeometry(0.34, 0.34, 0.006, 40).rotateX(PI / 2 - 0.12), [-5.5, 1.27, -D + 0.24], { uv: 'own' });
    for (let i = 0; i < 9; i++) kit.box('fresh', kit.rnd.of(0.5, 1.6), 0.035, 0.12, [5.6 + kit.rnd.of(-0.4, 0.4), 0.03 + i * 0.03, -D + 0.75 + kit.rnd.of(-0.25, 0.25)], { turn: kit.rnd.of(-0.4, 0.4), edge: 0, uv: 'grain' });
    kit.box('steel', 0.16, 0.05, 0.16, [-4.2, H - 0.62, -1.4], { tint: '#2d2d2b' }); kit.put('steel', upright([[0, 0.24], [0.02, 0.23], [0.16, 0.06], [0.2, 0.05]], 20), [-4.2, H - 0.86, -1.4], { tint: '#38483c' }); kit.put('glow', new THREE.SphereGeometry(0.06, 10, 8), [-4.2, H - 0.86, -1.4], { uv: 'own' }); kit.box('steel', 0.015, 0.9, 0.015, [-4.2, H - 0.62, -1.4], { edge: 0, tint: '#222' });
  });
  // The frame saw: two posts, the frame with blades, flywheels and the motor
  const green = '#3d6a52', dark = '#2c2c2a';
  for (const z of [-0.85, 0.85]) { kit.box('steel', 0.7, 2.9, 0.34, [0, 0, z], { tint: green, edge: 0.03, hit: 'metal' }); kit.box('steel', 0.9, 0.16, 0.5, [0, 0, z], { tint: dark, hit: 'metal' }); }
  kit.box('steel', 0.78, 0.42, 2.1, [0, 2.7, 0], { tint: green, edge: 0.04, hit: 'metal' }); kit.box('steel', 0.6, 0.5, 1.4, [0, 0, 0], { tint: green, edge: 0.03, hit: 'metal' });
  for (let i = 0; i < 9; i++) kit.box('blade2', 0.13, 2.1, 0.006, [0, 0.55, -0.4 + i * 0.1], { edge: 0, hit: 'metal' });
  for (const y of [0.62, 1.95]) kit.box('steel', 0.24, 0.14, 1.3, [0, y, 0], { tint: '#77736c', hit: 'metal' });
  for (const s of [-1, 1]) { kit.put('steel', new THREE.TorusGeometry(0.62, 0.07, 8, 36), [0, 0.95, s * 1.22], { tint: '#6d2a20', uv: 'own', hit: 'metal' }); for (let k = 0; k < 3; k++) kit.box('steel', 0.09, 1.2, 0.06, [0, 0.35, s * 1.22], { tint: '#6d2a20', turn: [0, 0, 0], edge: 0, hit: 'metal' }); }
  kit.block('steel', 1.1, 0.75, 0.8, [0, 0, 1.95], 'metal', { tint: green, edge: 0.05 }); kit.block('steel', 1.1, 0.75, 0.8, [0, 0, -1.95], 'metal', { tint: green, edge: 0.05 });
  kit.solid(0.9, 3.1, 2.7, [0, 0, 0], 'metal', { shot: false, cases: true });
}

// One wing of the gate: pipes with a chain in the middle, s = which side of the road
function gate(kit, s) {
  const pipe = (long, at, turn, r = 0.026) => kit.put('zinc', new THREE.CylinderGeometry(r, r, long, 8), at, { turn, hit: 'metal' });
  for (const y of [0.18, 0.62, 1.06, 1.5, 1.94]) pipe(2.96, [-X, y, s * 1.55], [PI / 2, 0, 0]);
  for (const z of [0.07, 1.55, 3.03]) pipe(1.82, [-X, 1.06, s * z], 0, 0.03);
  pipe(hypot(1.76, 2.96), [-X + 0.02, 1.06, s * 1.55], [s * Math.atan2(2.96, 1.76), 0, 0], 0.02);
  if (s > 0) kit.put('zinc', new THREE.TorusGeometry(0.11, 0.012, 6, 14), [-X, 1, 0], { turn: [0, 0.4, 0.3], tint: '#8a8a88' });
}

// ---- Things ----
const rings = ENDS.map(part => onto(new THREE.CircleGeometry(1, 20), part));
function oneLog(kit, r, long, at, turn = 0, seed = 1) {
  kit.within(at, turn, () => {
    const g = new THREE.CylinderGeometry(r * 0.94, r, long, 14, 1, true).rotateZ(PI / 2), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 * PI * r + seed * 0.37, uv.getY(i) * long + seed * 0.71);
    kit.put('bark', g, [0, 0, 0], { uv: 'own', turn: [seed * 1.3, 0, 0], tint: ['#fff', '#dcd6cc', '#eee8dc'][seed % 3], hit: 'wood' });
    for (const s of [-1, 1]) kit.put('rings', rings[(seed + (s > 0 ? 1 : 0)) % 4], [s * long / 2, 0, 0], { uv: 'own', turn: [0, s * PI / 2, seed * 1.9], scale: r * (s > 0 ? 0.95 : 1.01), tint: ['#fff', '#e6dccc', '#d9cbb6'][(seed + 1) % 3], hit: 'wood' });
  });
}
// A pile along x, `wide` logs at the bottom, held by stakes
function logs(kit, { long, rows, wide, seed }) {
  const rnd = dice(seed * 101), r = 0.235, h = (rows - 1) * r * 1.74 + 2 * r;
  for (let j = 0; j < rows; j++) for (let i = 0; i < wide - (j % 2); i++) { const q = r * rnd.of(0.86, 1.04); oneLog(kit, q, long + rnd.of(-0.35, 0.25), [rnd.of(-0.15, 0.15), r + j * r * 1.74, (i - (wide - 1 - (j % 2)) / 2) * r * 2], 0, seed + i * 3 + j * 7); }
  const W = wide * r * 2;
  for (const s of [-1, 1]) for (const x of [-long * 0.32, long * 0.32]) kit.put('beam', pole(0.06, 0.07, h + 0.35, 8), [x, (h + 0.35) / 2, s * (W / 2 + 0.05)], { uv: 'own', tint: '#8a745c', hit: 'wood' });
  kit.solid(long, h - 0.05, W, [0, 0, 0], 'wood', { shot: false, cases: true });
}
// Boards in layers with laths between them
function timber(kit, w, d, high, seed) {
  const rnd = dice(seed * 37 + 11), step = 0.075, n = floor((high - 0.12) / step), top = 0.095 + n * step;   // top of the last board
  for (const x of [-w * 0.36, 0, w * 0.36]) kit.box('beam', 0.12, 0.12, d, [x, 0, 0], { edge: 0, uv: 'grain', tint: '#8f7a60' });
  for (let j = 0; j < n; j++) {
    const y = 0.12 + j * step;
    kit.box('fresh', w + rnd.of(-0.06, 0.05), 0.05, d - 0.02, [rnd.of(-0.03, 0.03), y, 0], { edge: j === n - 1 ? 0.006 : 0, uv: 'grain', tint: rnd.pick(['#fff', '#f0dfc4', '#e2cba6', '#d8c4a4']) });
    if (j < n - 1) for (const x of [-w * 0.4, 0, w * 0.4]) kit.box('beam', 0.035, 0.025, d, [x, y + 0.05, 0], { edge: 0, uv: 'grain', tint: '#a98f70' });
  }
  if (high > 1.5) { for (const s of [-1, 1]) kit.box('sheet', w * 0.55, 0.012, d + 0.24, [s * w * 0.27, top + (s + 1) * 0.006, 0], { edge: 0, tint: '#a28f80' }); for (const x of [-w * 0.3, w * 0.34]) kit.box('stone', 0.3, 0.18, 0.24, [x, top + 0.015, 0.1], { turn: x, edge: 0.05, tint: '#8c8880' }); }
  kit.solid(w, top, d, [0, 0, 0], 'wood');
}
function rack(kit, side) {
  kit.within([18.9, 0, -17], 0, () => {
    const W = 8.4, D = 4.2, H = 2.9;
    for (const x of [-W / 2, 0, W / 2]) for (const [z, h] of [[-D / 2, H - 0.35], [D / 2, H]]) kit.block('beam', 0.18, h, 0.18, [x, 0, z], 'wood', { uv: 'grain', tint: '#a08d76' });
    for (const [z, h] of [[-D / 2, H - 0.35], [D / 2, H]]) kit.box('beam', W + 0.5, 0.2, 0.16, [0, h, z], { uv: 'grain', tint: '#a08d76', hit: 'wood' });
    const slope = Math.atan2(0.35, D);
    for (let i = 0; i < 9; i++) kit.put('sheet', new THREE.BoxGeometry(1.03, 0.03, D + 1), [-W / 2 + i * 1.05, H + 0.06 + (i % 2) * 0.012, 0], { turn: [-slope, 0, 0], tint: kit.rnd.pick(['#9b8878', '#8a6a55', '#a59a90']) });
    kit.shape(new THREE.BoxGeometry(W + 0.8, 0.05, D + 1).rotateX(-slope), [0, H + 0.06, 0], 'metal');
    kit.within([-2.1, 0, -1.1], 0, () => timber(kit, 3.4, 1.15, 2.2, 21 + side)); kit.within([2.3, 0, 0.9], 0, () => timber(kit, 3, 1.15, 1.1, 23 + side)); kit.within([2.3, 0, -1.25], 0, () => timber(kit, 3, 1, 1.75, 25 + side));
  });
}
// A trailer full of logs
function wagon(kit) {
  const tint = '#7c3a28';
  kit.within([0, 0, 0], PI / 2, () => {
    for (const z of [-0.5, 0.5]) kit.box('steel', 7, 0.2, 0.12, [0, 0.78, z], { tint, hit: 'metal' });
    for (const x of [-2.9, 0, 2.9]) { kit.box('steel', 0.16, 0.18, 2.3, [x, 0.96, 0], { tint, hit: 'metal' }); for (const s of [-1, 1]) kit.box('steel', 0.1, 1.5, 0.1, [x, 1.0, s * 1.12], { tint, hit: 'metal' }); }
    for (const x of [-2.6, -1.4, 2.5]) for (const s of [-1, 1]) { kit.put('rubber', new THREE.CylinderGeometry(0.46, 0.46, 0.28, 28).rotateX(PI / 2), [x, 0.46, s * 0.92], { uv: 'own', tint: '#2a2826', hit: 'rubber' }); kit.put('steel', new THREE.CylinderGeometry(0.25, 0.25, 0.3, 18).rotateX(PI / 2), [x, 0.46, s * 0.92], { uv: 'own', tint: '#8b8378' }); kit.put('steel', new THREE.CylinderGeometry(0.09, 0.09, 0.36, 12).rotateX(PI / 2), [x, 0.46, s * 0.92], { uv: 'own', tint }); }
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - (j % 2); i++) oneLog(kit, 0.26, 6.6 + (i * 7 % 3) * 0.15, [0.1 * (i - 1), 1.4 + j * 0.45, (i - (3 - (j % 2)) / 2) * 0.54], 0, i + j * 5);
    kit.box('steel', 1.3, 0.12, 0.12, [4.1, 0.6, 0], { tint, hit: 'metal' });
    // One can shoot under it
    kit.solid(7, 2.6, 2.3, [0, 0, 0], 'wood', { shot: false });
  });
}
function cabin(kit, side) {
  const { w: W, d: D, high: H } = CABIN, doors = { south: { at: 1.9, w: 1.5, y1: 2.15 }, west: { at: 0.9, w: 1.5, y1: 2.15 } }, panes = [{ at: -1.7, w: 1.5, y0: 1, y1: 1.95 }];
  for (let i = 0; i < 16; i++) kit.box('plank', W, 0.03, D / 16 - 0.008, [0, 0, -D / 2 + (i + 0.5) * D / 16], { edge: 0, uv: 'grain', tint: i % 3 ? '#a38f78' : '#8f7c66' });
  const skin = (turn, z) => (a, b, y0, y1) => { for (let y = y0; y < y1 - 0.01; y += 0.2) { const h = min(0.2, y1 - y) - 0.012, tint = ['#ffffff', '#ece4de', '#dcd2cc'][floor(y * 5) % 3], out = z > 0 ? 1 : -1; for (const [name, side, color] of [['falu', out, tint], ['plank', -out, '#cdb79c']]) kit.box(name, ...(turn ? [0.07, h, b - a] : [b - a, h, 0.07]), turn ? [z + side * 0.035, y, (a + b) / 2] : [(a + b) / 2, y, z + side * 0.035], { edge: 0.01, uv: 'grain', tint: color }); } };
  const put = (x0, x1, z, holes, turn) => { wall(kit, 'plank', { x0, x1, z, high: H, thick: 0.16, surface: 'wood', holes, turn, skin: skin(turn, z) }); for (const h of holes) frame(kit, 'beam', { ...h, y0: h.y0 ?? 0, z, thick: 0.16, turn, tint: '#d9cdb8', hit: 'wood' }); };
  put(-W / 2, W / 2, D / 2, [doors.south, ...panes], false);
  put(-W / 2, W / 2, -D / 2, [{ at: 1.2, w: 1.6, y0: 1, y1: 1.95 }], false);
  put(-D / 2, D / 2, W / 2, [{ at: 0.2, w: 1.5, y1: 2.15 }], true);
  put(-D / 2, D / 2, -W / 2, [{ at: -0.6, w: 1.4, y0: 1, y1: 1.95 }], true);
  // Roof of sheets with a wide edge
  const wide = D / 2 + 0.55, up = 1.25, slope = Math.atan2(up, wide), long = hypot(up, wide);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) kit.put('sheet', new THREE.BoxGeometry(1.06, 0.03, long + 0.1), [-W / 2 - 0.35 + (i + 0.5) * 1.02, H + 0.06 + up / 2 + (i % 2) * 0.012, s * wide / 2], { turn: [s * slope, 0, 0], tint: kit.rnd.pick(['#5d6a5e', '#667266', '#56614f']) });
    kit.shape(new THREE.BoxGeometry(W + 0.8, 0.05, long).rotateX(s * slope), [0, H + 0.06 + up / 2, s * wide / 2], 'metal');
    kit.put('falu', new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(0, up * D / 2 / wide)]), { depth: 0.08, bevelEnabled: false }).rotateY(PI / 2), [s * (W / 2 - 0.04) - 0.04, H, 0], { tint: '#ece4de', hit: 'wood' });
  }
  kit.put('steel', upright([[0, 0.2], [0.02, 0.19], [0.13, 0.05]], 18), [0, H - 0.3, 0], { tint: '#38483c' }); kit.put('glow', new THREE.SphereGeometry(0.055, 10, 8), [0, H - 0.3, 0], { uv: 'own' }); kit.box('steel', 0.012, 0.2, 0.012, [0, H - 0.2, 0], { edge: 0, tint: '#222' });
  kit.box('plank', W, 0.05, D, [0, H, 0], { edge: 0, tint: '#8a7864', hit: 'wood' });
  // A desk, a stove, a locker and papers
  kit.block('plank', 1.9, 0.06, 0.8, [-2.1, 0.72, 1.9], 'wood', { uv: 'grain', tint: '#9c7a55', walk: false }); for (const x of [-2.95, -1.25]) kit.box('plank', 0.06, 0.72, 0.7, [x, 0, 1.9], { uv: 'grain', tint: '#86684a', hit: 'wood' }); kit.solid(1.9, 0.78, 0.8, [-2.1, 0, 1.9], 'wood', { shot: false });
  kit.box('paper', 0.3, 0.004, 0.21, [-2.3, 0.781, 1.9], { edge: 0, turn: 0.2 }); kit.box('paper', 0.21, 0.02, 0.3, [-1.7, 0.781, 1.95], { edge: 0, turn: -0.3, tint: '#c9b48a' });
  kit.block('steel', 0.9, 1.95, 0.5, [-0.4, 0, -D / 2 + 0.36], 'metal', { tint: '#58695c' }); kit.box('steel', 0.01, 1.7, 0.02, [-0.4, 0.12, -D / 2 + 0.615], { edge: 0, tint: '#111' });
  kit.block('steel', 0.6, 0.85, 0.6, [-W / 2 + 0.62, 0.0, -D / 2 + 0.6], 'metal', { tint: '#2b2927', edge: 0.03 }); kit.put('steel', new THREE.CylinderGeometry(0.075, 0.075, 3.6, 12), [-W / 2 + 0.62, 2.6, -D / 2 + 0.6], { tint: '#2b2927', hit: 'metal' });
  kit.box('beam', 1.2, 0.05, 0.45, [2.2, 0.45, -D / 2 + 0.4], { uv: 'grain', hit: 'wood' }); for (const x of [1.7, 2.7]) kit.box('beam', 0.06, 0.45, 0.4, [x, 0, -D / 2 + 0.4], { uv: 'grain', hit: 'wood' });
}
function heap(kit, r, h) {
  const g = new THREE.CylinderGeometry(0.001, 1, 1, 40, 14, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = hypot(x, z), a = Math.atan2(z, x), q = r * (1 + 0.1 * sin(a * 3 + 1) + 0.05 * sin(a * 7)); p.setXYZ(i, x * q, h * (cos(min(1, k) * PI) * 0.5 + 0.5) ** 0.8 * (1 + 0.04 * sin(a * 5 + k * 9)) - (k > 0.98 ? 0.02 : 0), z * q); }
  g.computeVertexNormals();
  kit.shaped('dust2', g, [0, 0, 0], 'sand', { high: h, levels: [0, 0.33, 0.65, 0.95] });
}
function rock(kit, r, h, seed) {
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new THREE.Vector3(), s = seed * 1.7;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const f = 1 + 0.16 * sin(v.x * 2.3 + s) * cos(v.z * 2.7 + s) + 0.1 * sin(v.y * 4.1 + v.x * 3 + s) + 0.05 * sin(v.x * 9 + v.z * 7 + s), c = 0.86; const q = v.clone().multiplyScalar(f); q.x = max(-c, min(c, q.x)); q.z = max(-c, min(c, q.z)); q.y = min(0.9, q.y); p.setXYZ(i, q.x * r, q.y * h / 0.9, q.z * r); }
  g.computeVertexNormals();
  kit.shaped('stone', g, [0, 0, 0], 'concrete', { high: h, tint: ['#a7a49a', '#97968f', '#aca291'][seed % 3] });
}
function barrel(kit) {
  const tint = kit.rnd.pick(['#3d5f74', '#7a3324', '#4d5b3c']);
  kit.put('steel', upright([[0, 0], [0, 0.285], [0.02, 0.29], [0.29, 0.285], [0.3, 0.297], [0.32, 0.285], [0.58, 0.285], [0.6, 0.297], [0.62, 0.285], [0.86, 0.29], [0.88, 0.285], [0.88, 0.27], [0.865, 0.26], [0.865, 0]], 26), [0, 0, 0], { tint });
  kit.solid(0.52, 0.88, 0.52, [0, 0, 0], 'metal', { shot: false }); kit.shape(new THREE.CylinderGeometry(0.29, 0.29, 0.88, 16), [0, 0.44, 0], 'metal');
}
function pallet(kit, n = 3) {
  for (let i = 0; i < n; i++) { const y = i * 0.145; for (let k = 0; k < 7; k++) kit.box('fresh', 0.1, 0.022, 0.8, [-0.55 + k * 0.183, y + 0.12, 0], { edge: 0, uv: 'grain', tint: '#c2a887' }); for (const z of [-0.35, 0, 0.35]) kit.box('fresh', 1.2, 0.1, 0.09, [0, y + 0.02, z], { edge: 0, uv: 'grain', tint: '#b39a7a' }); }
  kit.solid(1.2, n * 0.145, 0.8, [0, 0, 0], 'wood');
}
function stump(kit, r) {
  const g = new THREE.CylinderGeometry(r, r * 1.3, 0.42, 18, 1, true), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6 * r, uv.getY(i) * 0.4);
  kit.put('bark', g, [0, 0.21, 0], { uv: 'own', hit: 'wood' }); kit.put('rings', rings[3], [0, 0.42, 0], { uv: 'own', turn: [-PI / 2, 0, 0], scale: r, tint: '#c9b79c', hit: 'wood' });
  kit.solid(r * 1.8, 0.42, r * 1.8, [0, 0, 0], 'wood', { shot: false, cases: true });
}
// A round pole that stands, its grain runs up
function pole(top, bottom, long, sides) {
  const g = new THREE.CylinderGeometry(top, bottom, long, sides), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * long / 2, uv.getX(i) * 6.3 * bottom / 2);
  return g;
}
function post(kit) {
  kit.put('beam', pole(0.09, 0.13, 5.6, 10), [0, 2.8, 0], { uv: 'own', tint: '#8a7660', hit: 'wood' }); kit.solid(0.24, 5, 0.24, [0, 0, 0], 'wood', { shot: false, cases: true });
  kit.box('steel', 0.7, 0.05, 0.05, [0.35, 5.2, 0], { tint: '#333' }); kit.put('steel', upright([[0, 0.2], [0.02, 0.19], [0.14, 0.05]], 18), [0.68, 5.05, 0], { tint: '#38483c' });
}

// Leaves in the air, a few at a time
function falling(time) {
  const n = 160, S = 24, g = new THREE.InstancedBufferGeometry(), rnd = dice(5), seeds = new Float32Array(n * 4);
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.045, 0.024, 0, 0, 0, 0, 0.045, 0, 0, -0.045, 0, 0, 0.045, -0.024, 0, 0], 3));
  for (let i = 0; i < seeds.length; i++) seeds[i] = rnd();
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4)); g.instanceCount = n;
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { time },
    vertexShader: `attribute vec4 seed; uniform float time; varying vec3 tone;
      void main() {
        float t = time * (0.5 + 0.4 * seed.w), a = t * 2.6 + seed.x * 40.0, b = t * 1.9 + seed.y * 40.0;
        vec3 at = seed.xyz * vec3(${S}.0, 9.0, ${S}.0) + vec3(time * 0.35 + 0.5 * sin(a * 0.6), -t * 0.8, 0.5 * cos(b * 0.6)), eyes = cameraPosition;
        at.xz = mod(at.xz - eyes.xz, ${S}.0) - ${S / 2}.0 + eyes.xz; at.y = mod(at.y, 9.0);
        vec3 p = position; p.yz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.yz; p.xy = mat2(cos(b), sin(b), -sin(b), cos(b)) * p.xy;
        vec4 v = viewMatrix * vec4(at + p * step(3.0, length(at - eyes)), 1.0);
        if (abs(at.x) < ${SHED.x + 0.6} && abs(at.z) < ${SHED.z + 1.1} || abs(abs(at.x) - ${-CABIN.at[0]}) < 4.2 && abs(abs(at.z) - ${-CABIN.at[1]}) < 3.4) v.w = 0.0;
        tone = mix(vec3(0.75, 0.42, 0.08), vec3(0.55, 0.17, 0.04), seed.w) * (0.55 + 0.45 * abs(sin(a)));
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: 'varying vec3 tone; void main() { gl_FragColor = vec4(tone, 1.0); }' }));
  o.frustumCulled = false; o.raycast = () => {}; o.matrixAutoUpdate = false;
  return o;
}

// ---- Surfaces ----
function createMaterials() {
  const lump = rough('mill-lump', 9, 9, 4), grit = rough('mill-grit', 48, 48, 3), slit = tiled('mill-slit', 5, 46), old = { vertexColors: true, along: [0.12, 1] };
  const grass = spotted(photo('grass', { tone: [0.375, 0.375, 0.22], sharp: 16, close: 0.4 }), { spots: 0.35, size: 7 });
  const gravel = spotted(photo('trail', { tone: [0.47, 0.435, 0.39], sharp: 16, close: 0.6, relief: 1.3 }), { spots: 0.28, size: 5, edge: 1.1 });
  const mud = spotted(photo('mud', { tone: [0.29, 0.235, 0.18], sharp: 16, close: 0.5 }), { spots: 0.2, edge: 0.9, wet: 0.2 });
  const leaves = o => photo('litter', { tone: [0.43, 0.33, 0.22], sharp: 16, close: 0.4, ...o });
  const chips = o => photo('chips', { metres: 1.1, tone: [0.72, 0.58, 0.41], close: 0.6, vertexColors: true, ...o });
  const wood = (tone, metres) => weathered(photo('timber', { metres, tone, close: 0.6, roughness: 1.4, ...old }), 'wood');
  const birch = makeSurface({ size: 512, vertexColors: true, metres: 0.8, paint(p, x, y) { const l = scars(x, y), g = grit(x, y); p.color = blend([0.84, 0.81, 0.76], [0.13, 0.11, 0.1], l).map(v => v * (0.88 + g * 0.16)); p.height = -l * 0.003 + g * 0.001; p.rough = 0.75; } });
  function scars(x, y) { return soft(0.8, 0.9, slit(x, y)) * soft(0.35, 0.6, lump(y, x)) + soft(0.7, 0.8, lump(x, y)) * 0.6; }
  const plain = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), green = picture('leaves'), far = picture('behind');
  far.wrapS = THREE.RepeatWrapping;
  const m = {
    grass, gravel, mud, litter: spotted(leaves(), { spots: 0.25, size: 4, edge: 1.3 }), floor: spotted(leaves({ metres: 2.6 }), { spots: 0.4, size: 9 }), dust: spotted(chips(), { spots: 0.12, edge: 1.2 }), dust2: chips(),
    plank: wood([0.56, 0.53, 0.49], 0.9), beam: wood([0.55, 0.5, 0.44], 0.8), fresh: photo('pine', { tone: [0.83, 0.68, 0.49], close: 0.5, roughness: 2.2, ...old }), falu: photo('falu', { tone: [0.36, 0.17, 0.14], close: 0.5, ...old }),
    bark: photo('bark', { metres: 1.1, vertexColors: true, tone: [0.36, 0.31, 0.265], close: 0.5, relief: 1.3 }), birch,
    sheet: weathered(photo('iron', { tone: [0.5, 0.5, 0.49], close: 0.4, vertexColors: true, metalness: 0.25 }), 'iron'), steel: weathered(photo('enamel', { tone: [0.8, 0.8, 0.8], close: 0.4, vertexColors: true }), 'tool'), zinc: weathered(plain({ color: '#a5aaad', metalness: 0.7, roughness: 0.45 }), 'zinc'),
    stone: photo('mossy', { tone: [0.5, 0.5, 0.44], close: 0.8, vertexColors: true, relief: 1.4 }),
    rings: plain({ map: picture('ends'), roughness: 0.9 }), rubber: plain({ roughness: 0.92 }), paper: plain({ roughness: 0.9 }), blade2: plain({ color: '#b9bcbd', metalness: 0.9, roughness: 0.38 }), glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(12, 7, 3) }),
    leaf: foliage(green, { vertexColors: true }), blade: foliage(green, { glow: 0.3 }), fallen: foliage(green, { glow: 0 }), behind: new THREE.MeshBasicMaterial({ map: far, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide, color: '#b9b6ac' })
  };
  const { x, z, high } = SHED, { at: [cx, cz], w, d, high: top } = CABIN, room = s => [s * cx - w / 2 + 0.1, s * cz - d / 2 + 0.1, s * cx + w / 2 - 0.1, s * cz + d / 2 - 0.1, top];
  return sheltered(m, [[-x, -z, x, z, high + 1.6], room(1), room(-1)], 0.36);
}

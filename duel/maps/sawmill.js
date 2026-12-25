// Map of the duel: a sawmill in an autumn wood, 60 x 44 m, the low sun of a late afternoon. For long shots along the yard and for hunting between piles of logs.
// The shed with the saw stands in the middle, around it a gravel yard with stacks of timber, at the edges grass, leaves, trees and rocks. Everything has its twin turned half around the middle.
// What is under the feet is heard: gravel and leaves loudly, grass and mud hardly
import * as THREE from 'three';
import { createMotes, makeSurface, pace, rough, tiled } from 'engine';
import { canvasTexture, clamp, createKit, dice, evenly, lamp, layer, many, sheltered, sky, soft, spotted, sunlight, upright, blend } from './large/kit.js';
import { boards, cells, frame, wall } from './large/build.js';
import { tree, twigs } from './large/trees.js';

const X = 30, Z = 22, { PI, sin, cos, abs, min, max, hypot, floor } = Math;
const SUN = [-0.62, 0.5, 0.42], HAZE = '#c9a987';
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
  look: { exposure: 1.12, bloom: 0.08, aoReach: [0.55, 0.02], air: { beams: 0.6, lamps: 0.6, thick: 0.0042, low: 0.1, reach: 34, tint: '#ffe9cf' } },
  surfaces: createMaterials, build
};

async function build(stage, base, m) {
  const rest = pace(), { scene } = stage, kit = createKit(stage, m, base, { quiet: ['blade'] }), time = { value: 0 };

  // ---- Ground
  kit.ground(2 * X + 4, 2 * Z + 4, 'sand');
  const strays = STRAY.flatMap(([x, z]) => [[x, z], [-x, -z]]), muds = MUD.flatMap(([x, z, a, b]) => [[x, z, a, b], [-x, -z, a, b]]);
  scene.add(
    layer(m.grass, [-44, -36, 44, 36], () => 1, 0, 4),
    layer(m.litter, [-X, -Z, X, Z], (x, z) => max(...strays.map(([u, v]) => 1 - hypot(x - u, z - v) / 5), 0.9 - 0.28 * min(X - abs(x), Z - abs(z))) * (1 - ROAD(x, z)), 0.003),
    layer(m.gravel, [-X, -14, X, 14], ROAD, 0.006),
    layer(m.mud, [-X, -14, X, 14], (x, z) => max(0, ...muds.map(([u, v, a, b]) => 1.15 - 0.75 * hypot((x - u) / a, (z - v) / b))), 0.009),
    layer(m.dust, [-13, -9, 13, 9], (x, z) => 1.1 - 0.7 * hypot(max(0, abs(x) - SHED.x) / 1.6, max(0, abs(z) - SHED.z) / 1.4) - (abs(x) < SHED.x - 0.1 && abs(z) < SHED.z - 0.1 ? 0.74 : 0), 0.034)
  );
  // Ruts of the lorry
  for (const z of [-1.1, 1.1]) scene.add(layer(m.mud, [-X, z - 0.5, X, z + 0.5], (x, v) => abs(x) < SHED.x + 0.6 ? 0 : 0.86 - 1.2 * abs(v - z), 0.011, 0.25));

  await rest();
  shed(kit);
  await rest();
  // ---- Everything around it, the north half and the same turned around
  const at = (x, z, turn, fn) => kit.within([x, 0, z], turn, fn);
  kit.twice(side => {
    at(...CABIN.at, 0, () => cabin(kit, side));
    // Logs as they came from the wood
    at(-15.4, -7.6, PI / 2, () => logs(kit, { long: 6.4, rows: 5, wide: 6, seed: 3 + side }));
    at(3.4, -12.6, 0, () => logs(kit, { long: 7.6, rows: 5, wide: 6, seed: 5 + side }));
    at(24.4, -4.9, 0, () => logs(kit, { long: 4.6, rows: 3, wide: 5, seed: 8 + side }));
    // Sawn timber, stacked to dry: some to stand behind, some to jump over
    for (const [x, z, turn, w, high, seed] of [[-9.6, -11.6, 0, 3.6, 1.1, 1], [-9.4, -14.6, 0, 3.6, 2.2, 2], [11.4, -8.4, PI / 2, 4, 2.2, 3], [12.2, -3.2, 0, 3, 1.1, 4], [-25.4, -8.6, 0, 3, 1.1, 5], [-20.8, -5.6, PI / 2, 3, 1.1, 6], [0, -7.6, 0, 3.2, 1.1, 7]]) at(x, z, turn, () => timber(kit, w, 1.15, high, seed + side));
    rack(kit, side);
    at(18.4, -4.2, 0, () => wagon(kit));
    at(-3.6, -16.6, 0, () => heap(kit, 2.5, 1.5));
    at(8.2, -16.2, 0.5, () => rock(kit, 1.25, 1.5, 4)); at(26.6, -14.9, 0.3, () => rock(kit, 1.5, 1.7, 9)); at(-18.2, -18.8, 1.1, () => rock(kit, 1, 1.05, 12)); at(-26.6, -4.6, 0.2, () => rock(kit, 1.1, 1.2, 17));
    for (const [x, z] of [[-9.2, -6.0], [9.7, -5.9], [9.75, -6.6], [-18.2, -13.1]]) at(x, z, x, () => barrel(kit));
    at(-12.2, -5.2, 0.1, () => pallet(kit)); at(6.4, -6.6, -0.08, () => pallet(kit, 5));
    // Stumps
    for (const [x, z, r] of [[-24.6, -18.6, 0.4], [18.2, -12.3, 0.34], [-6.6, -18.2, 0.36], [27.4, -7.6, 0.42]]) at(x, z, x, () => stump(kit, r));
    // Lamp posts with a wire to the shed
    at(-12.6, -8.8, 0, () => post(kit));
  });
  await rest();
  // ---- Trees: a few inside, a wood behind the fence
  const TINTS = [['#d9a52a', '#e3b93c', '#c98a1c'], ['#c4571b', '#d97a25', '#a83c14'], ['#b9a531', '#d0b63a', '#8f8f2c']], PINE = ['#54744a', '#5f8250', '#476a42'];
  for (const [i, [x, z, hue]] of strays.map(([x, z], i) => [i, [x, z, STRAY[floor(i / 2)][2]]])) {
    const birch = hue !== 1, high = 7.5 + (i * 37 % 10) * 0.25;
    kit.within([x, 0, z], i * 1.7, () => tree(kit, { names: { bark: birch ? 'birch' : 'bark', leaves: 'leaf' }, high, thick: birch ? 0.15 : 0.2, from: 0.36, wide: birch ? 1.9 : 2.5, n: 130, size: 1.25, tints: TINTS[hue], seed: 30 + i }));
    kit.within([x, 0, z], 0, () => { kit.solid(0.36, 5, 0.36, [0, 0, 0], 'wood', { shot: false }); kit.shape(new THREE.CylinderGeometry(0.13, birch ? 0.16 : 0.21, 6, 10), [0, 3, 0], 'wood'); });
    if (!(i % 3)) await rest();
  }
  const rnd = dice(77);
  for (let i = 0; i < 120; i++) {
    const a = i / 120 * 2 * PI + rnd.of(-0.02, 0.02), deep = i % 3, k = 1 / max(abs(cos(a)) / (X + 2.4 + deep * 4.2), abs(sin(a)) / (Z + 2.4 + deep * 4.2)), broad = rnd() < 0.34, s = rnd.of(0, 1);
    kit.within([cos(a) * k + s, 0, sin(a) * k - s], rnd() * 6, () => broad
      ? tree(kit, { names: { bark: 'bark', leaves: 'leaf' }, high: rnd.of(8, 11), thick: 0.2, from: 0.22, wide: rnd.of(2.4, 3.2), n: 70, size: 2, tints: rnd.pick(TINTS), seed: 90 + i, boughs: 3, far: deep === 2 })
      : tree(kit, { names: { bark: 'bark', leaves: 'needle' }, high: rnd.of(12, 17), thick: 0.24, from: 0.14, wide: rnd.of(2.3, 3.1), n: 92, tints: PINE, seed: 90 + i, kind: 'pine', far: deep === 2 }));
    if (!(i % 8)) await rest();
  }
  // ---- Fence of split timber with a gate on both short sides
  kit.twice(() => {
    const rail = (long, fn) => { for (let u = -long / 2; u < long / 2; u += 0.17) fn(u + 0.085, 2.35 + rnd.of(-0.12, 0.16), rnd.pick(['#9a8a78', '#8d7c69', '#a89684', '#857462'])); };
    rail(2 * X, (u, h, tint) => kit.box('plank', 0.155, h, 0.035, [u, 0, -Z], { edge: 0, uv: 'grain', tint }));
    for (const y of [0.5, 1.9]) kit.box('plank', 2 * X, 0.12, 0.06, [0, y, -Z - 0.05], { edge: 0, uv: 'grain', tint: '#7d6b58' });
    kit.solid(2 * X + 1, 5, 0.6, [0, 0, -Z - 0.26], 'wood', { shot: false }); kit.shape(new THREE.BoxGeometry(2 * X, 2.4, 0.06), [0, 1.2, -Z], 'wood');
    rail(2 * Z, (u, h, tint) => { if (abs(u) > 3.1) kit.box('plank', 0.035, h, 0.155, [-X, 0, u], { edge: 0, uv: 'grain', tint }); });
    for (const y of [0.5, 1.9]) kit.box('plank', 0.06, 0.12, 2 * Z, [-X - 0.05, y, 0], { edge: 0, uv: 'grain', tint: '#7d6b58' });
    kit.solid(0.6, 5, 2 * Z + 1, [-X - 0.26, 0, 0], 'wood', { shot: false }); kit.shape(new THREE.BoxGeometry(0.06, 2.4, 2 * Z), [-X, 1.2, 0], 'wood');
    for (const s of [-1, 1]) { kit.put('bark', new THREE.CylinderGeometry(0.17, 0.2, 3.4, 12), [-X, 1.7, s * 3.2], { uv: 'own' }); for (let k = 0; k < 9; k++) kit.box('plank', 0.05, 2.3, 0.33, [-X, 0.08, s * (0.2 + k * 0.345)], { edge: 0.006, uv: 'grain', tint: '#b09573' }); for (const y of [0.4, 1.9]) kit.box('plank', 0.05, 0.16, 3, [-X + 0.05, y, s * 1.6], { edge: 0.006, uv: 'grain', tint: '#a18563' }); }
  });
  await rest();
  await kit.finish();
  await rest();

  // ---- Grass and what lies on the ground
  const spots = [], cabins = [1, -1], free = (x, z) => ROAD(x, z) < 0.35 && !muds.some(([u, v, a, b]) => hypot((x - u) / a, (z - v) / b) < 1) && !stage.person.walls.some(b => b.min.y < 0.3 && x > b.min.x - 0.05 && x < b.max.x + 0.05 && z > b.min.z - 0.05 && z < b.max.z + 0.05) && !cabins.some(k => abs(x - k * CABIN.at[0]) < CABIN.w / 2 + 0.1 && abs(z - k * CABIN.at[1]) < CABIN.d / 2 + 0.1);
  for (let i = 0; i < 9000 && spots.length < 5200; i++) { const x = rnd.of(-X, X), z = rnd.of(-Z, Z), clump = sin(x * 0.7 + 2 * sin(z * 0.4)) * sin(z * 0.8 + 1.4 * sin(x * 0.5)); if (rnd() < 0.45 + 0.55 * clump && free(x, z)) spots.push([x, z]); }
  many(scene, tuft(), m.blade, spots.length, (o, i) => { o.position.set(spots[i][0], 0, spots[i][1]); o.rotation.y = i * 2.4; o.scale.set(1, 0.6 + (i * 7 % 10) * 0.08, 1); }, { color: i => ['#8f9a4a', '#a59a55', '#76853f', '#b8a763'][i % 4] });
  await rest();
  const fallen = [];
  for (const [x, z] of strays) for (let k = 0; k < 130; k++) { const a = rnd() * 2 * PI, r = 3.6 * Math.sqrt(rnd()); fallen.push([clamp((x + cos(a) * r + X) / (2 * X)) * 2 * X - X, clamp((z + sin(a) * r + Z) / (2 * Z)) * 2 * Z - Z]); }
  many(scene, curled(), m.fallen, fallen.length, (o, i) => { o.position.set(fallen[i][0], 0.014 + (i % 5) * 0.004, fallen[i][1]); o.rotation.set((i * 0.37 % 1 - 0.5) * 0.7, i * 2.4, 0); o.scale.setScalar(0.7 + (i % 7) * 0.1); }, { color: i => ['#d18a22', '#b9551a', '#d9b03a', '#8e4a1e', '#c4761f'][i * 7 % 5] });

  // ---- Light
  const sun = sunlight(scene, '#ffc68a', 6, SUN, [X + 1, Z + 1], { high: 7 });
  sun.name = 'sun';
  scene.add(new THREE.HemisphereLight('#b9cbe0', '#8a7350', 0.9));
  scene.fog = new THREE.FogExp2(HAZE, 0.0105);
  scene.environmentIntensity = 0.95;
  scene.add(sky({ low: [0.86, 0.6, 0.38], high: [0.16, 0.27, 0.46], sun: [1.6, 0.95, 0.5], way: SUN, clouds: 0.55, cloud: [0.62, 0.5, 0.42] }));
  for (const s of [-1, 1]) lamp(scene, new THREE.Vector3(s * 4.2, 2.9, s * 1.4), '#ffb469', 7, 7);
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
    for (let i = 0; i < 5; i++) { const x = -W + 0.15 + i * (2 * W - 0.3) / 4; kit.block('beam', 0.24, H, 0.24, [x, 0, -D + 0.12], 'wood', { uv: 'grain', tint: '#a08d76' }); if (i < 4) for (const s of [-1, 1]) kit.put('beam', new THREE.BoxGeometry(0.1, 1.1, 0.1), [x + (s > 0 ? 0.42 : (2 * W - 0.3) / 4 - 0.42), H - 0.45, -D + 0.12], { turn: [0, 0, -s * PI / 4], uv: 'grain', tint: '#a08d76' }); }
    kit.box('beam', 2 * W + 0.4, 0.28, 0.24, [0, H, -D + 0.12], { uv: 'grain', tint: '#a08d76' });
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
    kit.put('plank', new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-D, 0), new THREE.Vector2(D, 0), new THREE.Vector2(0, up * D / wide)]), { depth: 0.05, bevelEnabled: false }).rotateY(PI / 2), [-W + 0.02, H + 0.28, 0], { tint: '#94806a' });
    // The track: rails, rollers and a log on them, low enough to jump over
    for (const z of [-0.5, 0.5]) kit.box('steel', 4.6, 0.12, 0.09, [-5.1, 0.62, z], { tint: '#6b5a50' });
    for (let i = 0; i < 4; i++) for (const z of [-0.5, 0.5]) kit.box('beam', 0.14, 0.62, 0.14, [-7.1 + i * 1.35, 0, z], { uv: 'grain', tint: '#7e684f' });
    for (let i = 0; i < 8; i++) kit.put('steel', new THREE.CylinderGeometry(0.07, 0.07, 0.95, 12).rotateX(PI / 2), [-7.2 + i * 0.6, 0.74, 0], { uv: 'own', tint: '#8d8984' });
    oneLog(kit, 0.24, 3.6, [-4.6, 1.05, 0], 0, 3);
    kit.solid(4.7, 1.25, 1.15, [-5.1, 0, 0], 'wood', {});
    // Tools and offcuts by the wall
    kit.block('plank', 2.2, 0.06, 0.7, [-6.2, 0.86, -D + 0.6], 'wood', { uv: 'grain', tint: '#a08468', walk: false }); for (const x of [-7.2, -5.2]) kit.box('beam', 0.09, 0.86, 0.6, [x, 0, -D + 0.6], { uv: 'grain', tint: '#7e684f' }); kit.solid(2.2, 0.92, 0.7, [-6.2, 0, -D + 0.6], 'wood', { shot: false });
    kit.box('steel', 0.34, 0.16, 0.2, [-6.7, 0.92, -D + 0.55], { tint: '#3c5a46', turn: 0.3 }); kit.put('blade2', new THREE.CylinderGeometry(0.34, 0.34, 0.006, 40).rotateX(PI / 2 - 0.12), [-5.5, 1.27, -D + 0.24], { uv: 'own' });
    for (let i = 0; i < 9; i++) kit.box('fresh', kit.rnd.of(0.5, 1.6), 0.035, 0.12, [5.6 + kit.rnd.of(-0.4, 0.4), 0.03 + i * 0.03, -D + 0.75 + kit.rnd.of(-0.25, 0.25)], { turn: kit.rnd.of(-0.4, 0.4), edge: 0, uv: 'grain' });
    kit.box('steel', 0.16, 0.05, 0.16, [-4.2, H - 0.62, -1.4], { tint: '#2d2d2b' }); kit.put('steel', upright([[0, 0.24], [0.02, 0.23], [0.16, 0.06], [0.2, 0.05]], 20), [-4.2, H - 0.86, -1.4], { tint: '#38483c' }); kit.put('glow', new THREE.SphereGeometry(0.06, 10, 8), [-4.2, H - 0.86, -1.4], { uv: 'own' }); kit.box('steel', 0.015, 0.9, 0.015, [-4.2, H - 0.62, -1.4], { edge: 0, tint: '#222' });
  });
  // The frame saw: two posts, the frame with blades, flywheels and the motor
  const green = '#3d6a52', dark = '#2c2c2a';
  for (const z of [-0.85, 0.85]) { kit.box('steel', 0.7, 2.9, 0.34, [0, 0, z], { tint: green, edge: 0.03 }); kit.box('steel', 0.9, 0.16, 0.5, [0, 0, z], { tint: dark }); }
  kit.box('steel', 0.78, 0.42, 2.1, [0, 2.7, 0], { tint: green, edge: 0.04 }); kit.box('steel', 0.6, 0.5, 1.4, [0, 0, 0], { tint: green, edge: 0.03 });
  for (let i = 0; i < 9; i++) kit.box('blade2', 0.13, 2.1, 0.006, [0, 0.55, -0.4 + i * 0.1], { edge: 0 });
  for (const y of [0.62, 1.95]) kit.box('steel', 0.24, 0.14, 1.3, [0, y, 0], { tint: '#77736c' });
  for (const s of [-1, 1]) { kit.put('steel', new THREE.TorusGeometry(0.62, 0.07, 8, 36), [0, 0.95, s * 1.22], { tint: '#6d2a20', uv: 'own' }); for (let k = 0; k < 3; k++) kit.box('steel', 0.09, 1.2, 0.06, [0, 0.35, s * 1.22], { tint: '#6d2a20', turn: [0, 0, 0], edge: 0 }); }
  kit.block('steel', 1.1, 0.75, 0.8, [0, 0, 1.95], 'metal', { tint: green, edge: 0.05 }); kit.block('steel', 1.1, 0.75, 0.8, [0, 0, -1.95], 'metal', { tint: green, edge: 0.05 });
  kit.solid(0.9, 3.1, 2.7, [0, 0, 0], 'metal');
}

// ---- Things ----
const rings = new THREE.CircleGeometry(1, 20);
function oneLog(kit, r, long, at, turn = 0, seed = 1) {
  kit.within(at, turn, () => {
    const g = new THREE.CylinderGeometry(r * 0.94, r, long, 14, 1, true).rotateZ(PI / 2), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 * PI * r + seed * 0.37, uv.getY(i) * long + seed * 0.71);
    kit.put('bark', g, [0, 0, 0], { uv: 'own', turn: [seed * 1.3, 0, 0], tint: ['#fff', '#dcd2c6', '#f2e6d6'][seed % 3] });
    for (const s of [-1, 1]) kit.put('rings', rings, [s * long / 2, 0, 0], { uv: 'own', turn: [0, s * PI / 2, 0], scale: r * (s > 0 ? 0.94 : 1), tint: ['#fff', '#e6d8c4', '#f4e6d0'][(seed + 1) % 3] });
  });
}
// A pile along x, `wide` logs at the bottom, held by stakes
function logs(kit, { long, rows, wide, seed }) {
  const rnd = dice(seed * 101), r = 0.235, h = (rows - 1) * r * 1.74 + 2 * r;
  for (let j = 0; j < rows; j++) for (let i = 0; i < wide - (j % 2); i++) { const q = r * rnd.of(0.86, 1.04); oneLog(kit, q, long + rnd.of(-0.35, 0.25), [rnd.of(-0.15, 0.15), r + j * r * 1.74, (i - (wide - 1 - (j % 2)) / 2) * r * 2], 0, seed + i * 3 + j * 7); }
  const W = wide * r * 2;
  for (const s of [-1, 1]) for (const x of [-long * 0.32, long * 0.32]) kit.put('beam', new THREE.CylinderGeometry(0.06, 0.07, h + 0.35, 8), [x, (h + 0.35) / 2, s * (W / 2 + 0.05)], { tint: '#8a745c' });
  kit.solid(long, h - 0.05, W, [0, 0, 0], 'wood');
}
// Boards in layers with laths between them
function timber(kit, w, d, high, seed) {
  const rnd = dice(seed * 37 + 11), step = 0.075, n = floor((high - 0.12) / step);
  for (const x of [-w * 0.36, 0, w * 0.36]) kit.box('beam', 0.12, 0.12, d, [x, 0, 0], { edge: 0, uv: 'grain', tint: '#8f7a60' });
  for (let j = 0; j < n; j++) {
    const y = 0.12 + j * step;
    kit.box('fresh', w + rnd.of(-0.06, 0.05), 0.05, d - 0.02, [rnd.of(-0.03, 0.03), y, 0], { edge: j === n - 1 ? 0.006 : 0, uv: 'grain', tint: rnd.pick(['#fff', '#f0dfc4', '#e2cba6', '#d8c4a4']) });
    if (j < n - 1) for (const x of [-w * 0.4, 0, w * 0.4]) kit.box('beam', 0.035, 0.025, d, [x, y + 0.05, 0], { edge: 0, uv: 'grain', tint: '#a98f70' });
  }
  if (high > 1.5) { for (const s of [-1, 1]) kit.box('sheet', w * 0.55, 0.012, d + 0.24, [s * w * 0.27, high + 0.005 + (s + 1) * 0.006, 0], { edge: 0, tint: '#a28f80' }); for (const x of [-w * 0.3, w * 0.34]) kit.box('stone', 0.3, 0.18, 0.24, [x, high + 0.02, 0.1], { turn: x, edge: 0.05, tint: '#8c8880' }); }
  kit.solid(w, high, d, [0, 0, 0], 'wood');
}
function rack(kit, side) {
  kit.within([18.9, 0, -17], 0, () => {
    const W = 8.4, D = 4.2, H = 2.9;
    for (const x of [-W / 2, 0, W / 2]) for (const [z, h] of [[-D / 2, H - 0.35], [D / 2, H]]) kit.block('beam', 0.18, h, 0.18, [x, 0, z], 'wood', { uv: 'grain', tint: '#a08d76' });
    for (const [z, h] of [[-D / 2, H - 0.35], [D / 2, H]]) kit.box('beam', W + 0.5, 0.2, 0.16, [0, h, z], { uv: 'grain', tint: '#a08d76' });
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
    for (const z of [-0.5, 0.5]) kit.box('steel', 7, 0.2, 0.12, [0, 0.78, z], { tint });
    for (const x of [-2.9, 0, 2.9]) { kit.box('steel', 0.16, 0.18, 2.3, [x, 0.96, 0], { tint }); for (const s of [-1, 1]) kit.box('steel', 0.1, 1.5, 0.1, [x, 1.0, s * 1.12], { tint }); }
    for (const x of [-2.6, -1.4, 2.5]) for (const s of [-1, 1]) { kit.put('rubber', new THREE.CylinderGeometry(0.46, 0.46, 0.28, 28).rotateX(PI / 2), [x, 0.46, s * 0.92], { uv: 'own', tint: '#2a2826' }); kit.put('steel', new THREE.CylinderGeometry(0.25, 0.25, 0.3, 18).rotateX(PI / 2), [x, 0.46, s * 0.92], { uv: 'own', tint: '#8b8378' }); kit.put('steel', new THREE.CylinderGeometry(0.09, 0.09, 0.36, 12).rotateX(PI / 2), [x, 0.46, s * 0.92], { uv: 'own', tint }); }
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - (j % 2); i++) oneLog(kit, 0.26, 6.6 + (i * 7 % 3) * 0.15, [0.1 * (i - 1), 1.4 + j * 0.45, (i - (3 - (j % 2)) / 2) * 0.54], 0, i + j * 5);
    kit.box('steel', 1.3, 0.12, 0.12, [4.1, 0.6, 0], { tint });
    // One can shoot under it
    kit.solid(7, 2.6, 2.3, [0, 0, 0], 'wood', { shot: false }); kit.solid(7, 1.65, 2.2, [0, 0.95, 0], 'wood', { walk: false });
    for (const x of [-2.6, -1.4, 2.5]) kit.shape(new THREE.CylinderGeometry(0.46, 0.46, 2.1, 16).rotateX(PI / 2), [x, 0.46, 0], 'rubber');
  });
}
function cabin(kit, side) {
  const { w: W, d: D, high: H } = CABIN, doors = { south: { at: 1.9, w: 1.5, y1: 2.15 }, west: { at: 0.9, w: 1.5, y1: 2.15 } }, panes = [{ at: -1.7, w: 1.5, y0: 1, y1: 1.95 }];
  for (let i = 0; i < 16; i++) kit.box('plank', W, 0.03, D / 16 - 0.008, [0, 0, -D / 2 + (i + 0.5) * D / 16], { edge: 0, uv: 'grain', tint: i % 3 ? '#a38f78' : '#8f7c66' });
  const skin = (turn, z) => (a, b, y0, y1) => { for (let y = y0; y < y1 - 0.01; y += 0.2) { const h = min(0.2, y1 - y) - 0.012, tint = ['#b06c56', '#bb7760', '#a5634e'][floor(y * 5) % 3], size = turn ? [0.14, h, b - a] : [b - a, h, 0.14], at = turn ? [z, y, (a + b) / 2] : [(a + b) / 2, y, z]; kit.box('plank', ...size, at, { edge: 0.012, uv: 'grain', tint }); } };
  const put = (x0, x1, z, holes, turn) => { wall(kit, 'plank', { x0, x1, z, high: H, thick: 0.16, surface: 'wood', holes, turn, skin: skin(turn, z) }); for (const h of holes) frame(kit, 'beam', { ...h, y0: h.y0 ?? 0, z, thick: 0.16, turn, tint: '#d9cdb8' }); };
  put(-W / 2, W / 2, D / 2, [doors.south, ...panes], false);
  put(-W / 2, W / 2, -D / 2, [{ at: 1.2, w: 1.6, y0: 1, y1: 1.95 }], false);
  put(-D / 2, D / 2, W / 2, [{ at: 0.2, w: 1.5, y1: 2.15 }], true);
  put(-D / 2, D / 2, -W / 2, [{ at: -0.6, w: 1.4, y0: 1, y1: 1.95 }], true);
  // Roof of sheets with a wide edge
  const wide = D / 2 + 0.55, up = 1.25, slope = Math.atan2(up, wide), long = hypot(up, wide);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) kit.put('sheet', new THREE.BoxGeometry(1.06, 0.03, long + 0.1), [-W / 2 - 0.35 + (i + 0.5) * 1.02, H + 0.06 + up / 2 + (i % 2) * 0.012, s * wide / 2], { turn: [s * slope, 0, 0], tint: kit.rnd.pick(['#5d6a5e', '#667266', '#56614f']) });
    kit.shape(new THREE.BoxGeometry(W + 0.8, 0.05, long).rotateX(s * slope), [0, H + 0.06 + up / 2, s * wide / 2], 'metal');
    kit.put('plank', new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(0, up * D / 2 / wide)]), { depth: 0.08, bevelEnabled: false }).rotateY(PI / 2), [s * (W / 2 - 0.04) - 0.04, H, 0], { tint: '#b06c56' });
  }
  kit.put('steel', upright([[0, 0.2], [0.02, 0.19], [0.13, 0.05]], 18), [0, H - 0.3, 0], { tint: '#38483c' }); kit.put('glow', new THREE.SphereGeometry(0.055, 10, 8), [0, H - 0.3, 0], { uv: 'own' }); kit.box('steel', 0.012, 0.2, 0.012, [0, H - 0.2, 0], { edge: 0, tint: '#222' });
  kit.box('plank', W, 0.05, D, [0, H, 0], { edge: 0, tint: '#8a7864' });
  // A desk, a stove, a locker and papers
  kit.block('plank', 1.9, 0.06, 0.8, [-2.1, 0.72, 1.9], 'wood', { uv: 'grain', tint: '#9c7a55', walk: false }); for (const x of [-2.95, -1.25]) kit.box('plank', 0.06, 0.72, 0.7, [x, 0, 1.9], { uv: 'grain', tint: '#86684a' }); kit.solid(1.9, 0.78, 0.8, [-2.1, 0, 1.9], 'wood', { shot: false });
  kit.box('paper', 0.3, 0.004, 0.21, [-2.3, 0.781, 1.9], { edge: 0, turn: 0.2 }); kit.box('paper', 0.21, 0.02, 0.3, [-1.7, 0.781, 1.95], { edge: 0, turn: -0.3, tint: '#c9b48a' });
  kit.block('steel', 0.9, 1.95, 0.5, [-0.4, 0, -D / 2 + 0.36], 'metal', { tint: '#58695c' }); kit.box('steel', 0.01, 1.7, 0.02, [-0.4, 0.12, -D / 2 + 0.615], { edge: 0, tint: '#111' });
  kit.block('steel', 0.6, 0.85, 0.6, [-W / 2 + 0.62, 0.0, -D / 2 + 0.6], 'metal', { tint: '#2b2927', edge: 0.03 }); kit.put('steel', new THREE.CylinderGeometry(0.075, 0.075, 3.6, 12), [-W / 2 + 0.62, 2.6, -D / 2 + 0.6], { tint: '#2b2927' });
  kit.box('beam', 1.2, 0.05, 0.45, [2.2, 0.45, -D / 2 + 0.4], { uv: 'grain' }); for (const x of [1.7, 2.7]) kit.box('beam', 0.06, 0.45, 0.4, [x, 0, -D / 2 + 0.4], { uv: 'grain' });
}
function heap(kit, r, h) {
  const g = new THREE.CylinderGeometry(0.001, 1, 1, 40, 14, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = hypot(x, z), a = Math.atan2(z, x), q = r * (1 + 0.1 * sin(a * 3 + 1) + 0.05 * sin(a * 7)); p.setXYZ(i, x * q, h * (cos(min(1, k) * PI) * 0.5 + 0.5) ** 0.8 * (1 + 0.04 * sin(a * 5 + k * 9)) - (k > 0.98 ? 0.02 : 0), z * q); }
  g.computeVertexNormals();
  kit.put('dust2', g, [0, 0, 0]);
  kit.solid(2.6, 0.95, 2.6, [0, 0, 0], 'sand'); kit.solid(1.4, 0.5, 1.4, [0, 0.95, 0], 'sand'); kit.solid(3.7, 0.5, 3.7, [0, 0, 0], 'sand', { shot: false });
}
function rock(kit, r, h, seed) {
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new THREE.Vector3(), s = seed * 1.7;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const f = 1 + 0.16 * sin(v.x * 2.3 + s) * cos(v.z * 2.7 + s) + 0.1 * sin(v.y * 4.1 + v.x * 3 + s) + 0.05 * sin(v.x * 9 + v.z * 7 + s), c = 0.86; const q = v.clone().multiplyScalar(f); q.x = max(-c, min(c, q.x)); q.z = max(-c, min(c, q.z)); q.y = min(0.9, q.y); p.setXYZ(i, q.x * r, q.y * h / 0.9, q.z * r); }
  g.computeVertexNormals();
  kit.put('stone', g, [0, 0, 0], { tint: ['#a7a49a', '#97968f', '#aca291'][seed % 3] });
  kit.solid(r * 1.55, h * 0.93, r * 1.55, [0, 0, 0], 'concrete', { walk: false });
  kit.within([0, 0, 0], 0, () => kit.solid(r * 1.3, h * 0.93, r * 1.3, [0, 0, 0], 'concrete', { shot: false }));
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
  kit.put('bark', g, [0, 0.21, 0], { uv: 'own' }); kit.put('rings', rings, [0, 0.42, 0], { uv: 'own', turn: [-PI / 2, 0, 0], scale: r, tint: '#c9b79c' });
  kit.solid(r * 1.8, 0.42, r * 1.8, [0, 0, 0], 'wood');
}
function post(kit) {
  kit.put('beam', new THREE.CylinderGeometry(0.09, 0.13, 5.6, 10), [0, 2.8, 0], { tint: '#8a7660' }); kit.solid(0.24, 5, 0.24, [0, 0, 0], 'wood');
  kit.box('steel', 0.7, 0.05, 0.05, [0.35, 5.2, 0], { tint: '#333' }); kit.put('steel', upright([[0, 0.2], [0.02, 0.19], [0.14, 0.05]], 18), [0.68, 5.05, 0], { tint: '#38483c' });
}

// ---- Small things on the ground, many of each ----
function tuft() {
  const pos = [], uv = [], nor = [], n = 3, w = 0.42, h = 0.27;
  for (let i = 0; i < n; i++) { const a = i * PI / n, x = cos(a) * w / 2, z = sin(a) * w / 2, q = [[-x, 0, -z, 0, 0], [x, 0, z, 1, 0], [x * 1.1, h, z * 1.1, 1, 1], [-x * 1.1, h, -z * 1.1, 0, 1]]; for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...q[k].slice(0, 3)); uv.push(...q[k].slice(3)); nor.push(0, 1, 0); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
function curled() {
  const g = new THREE.PlaneGeometry(0.075, 0.1, 2, 2).rotateX(-PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.0375, z = p.getZ(i) / 0.05; p.setX(i, p.getX(i) * (abs(z) > 0.5 ? 0.25 : 1)); p.setY(i, 0.012 * x * x + 0.008 * z); }
  g.computeVertexNormals();
  return g;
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
  const cloud = rough('mill-cloud', 3, 3, 5), grit = rough('mill-grit', 48, 48, 3), fine = tiled('mill-fine', 256), hair = tiled('mill-hair', 7, 260), bend = rough('mill-bend', 2, 5, 3), lump = rough('mill-lump', 9, 9, 4), slit = tiled('mill-slit', 5, 46);
  const make = o => makeSurface({ size: 512, vertexColors: true, ...o });
  const pebble = cells(11, 26), small = cells(5, 58), leaf = cells(23, 15), chip = cells(31, 40), blade = cells(47, 74);
  const grass = spotted(makeSurface({ metres: 2.6, close: 0.5, size: 1024, sharp: 16, paint(p, x, y) {
    const c = cloud(x, y), l = lump(x, y), q = blade(x + (grit(x, y) - 0.5) * 0.012, y + (l - 0.5) * 0.02), t = q.id * 6.28, h = (1 - soft(0.05, 0.3, abs(q.dx * sin(t) - q.dy * cos(t)))) * (0.45 + 0.55 * ((q.id * 13) % 1)), bare = soft(0.58, 0.75, lump(y, x));
    p.color = blend(blend([0.24, 0.25, 0.11], [0.5, 0.47, 0.23], h * 0.7 + c * 0.3), [0.33, 0.25, 0.16], bare * 0.7);
    p.height = h * 0.012 * (1 - bare * 0.6) + l * 0.02; p.rough = 0.95;
  } }), { spots: 0.32, size: 7 });
  const gravel = spotted(makeSurface({ metres: 1.5, close: 0.7, size: 1024, sharp: 16, paint(p, x, y) {
    const a = pebble(x, y), ka = 1 - soft(0.32, 0.62, a.near), ida = a.id, sa = max(0, 1 - a.near * a.near * 2), b = small(x, y), kb = 1 - soft(0.35, 0.6, b.near), g = grit(x, y), big = ka > 0.3 && ida > 0.35;
    const tone = big ? ida : b.id, stone = big ? ka : kb;
    p.color = blend([0.23, 0.2, 0.17], blend([0.42, 0.4, 0.37], tone > 0.8 ? [0.66, 0.6, 0.53] : [0.56, 0.54, 0.5], (tone * 7) % 1), stone).map(v => v * (0.85 + g * 0.25));
    p.height = (big ? 0.008 + sa * 0.011 : kb * 0.006) + g * 0.0015; p.rough = 0.86 + g * 0.1;
  } }), { spots: 0.2, size: 5, edge: 1.1 });
  const mud = spotted(makeSurface({ metres: 1.9, close: 0.7, size: 512, sharp: 16, paint(p, x, y) {
    const c = cloud(x, y), l = lump(x, y), g = grit(x, y), wet = soft(0.52, 0.36, l);
    p.color = blend([0.3, 0.215, 0.14], [0.16, 0.11, 0.075], wet * 0.8 + c * 0.2); p.height = l * 0.05 * (1 - wet * 0.5) + g * 0.003 * (1 - wet); p.rough = 0.85 - wet * 0.68;
  } }), { spots: 0.15, edge: 0.9 });
  // Leaves over each other, each cell is one of them turned its own way
  const litter = spotted(makeSurface({ metres: 1.25, close: 0.5, size: 1024, sharp: 16, paint(p, x, y) {
    const one = (q, k) => { const a = q.id * 6.28 * k, u = q.dx * cos(a) + q.dy * sin(a), v = -q.dx * sin(a) + q.dy * cos(a), r = hypot(u * 0.75, v * 1.5); return [1 - soft(0.42, 0.5, r), abs(v), q.id, r]; };
    let [k, vein, id, r] = one(leaf(x, y), 5);
    let under = 1;
    if (k < 0.5) { [k, vein, id, r] = one(leaf(y + 0.37, x + 0.11), 3); under = 0.75; }
    const g = grit(x, y), tones = [[0.64, 0.39, 0.12], [0.5, 0.23, 0.08], [0.7, 0.52, 0.2], [0.38, 0.23, 0.12]], t = tones[floor(id * 3.999)];
    p.color = blend([0.17, 0.125, 0.075], t.map(v => v * (0.8 + 0.3 * g) * under * (vein < 0.02 ? 0.75 : 1)), k); p.height = k * (0.012 * under + 0.006 * (1 - r)) + g * 0.001; p.rough = 0.82 + g * 0.1;
  } }), { spots: 0.2, size: 4, edge: 1.3 });
  const saw = (metres, o) => makeSurface({ metres, size: 512, close: 0.7, vertexColors: true, paint(p, x, y) { const c = chip(x, y), g = grit(x, y), f = fine(x, y), k = 1 - soft(0.3, 0.6, c.near); p.color = blend([0.66, 0.5, 0.31], [0.86, 0.71, 0.49], clamp(k * c.id + g * 0.4)); p.height = k * 0.002 + g * 0.002 + cloud(x, y) * 0.01; p.rough = 0.95 + f * 0.05; }, ...o });
  const plank = boards({ metres: 0.9, rows: 3, low: [0.45, 0.39, 0.33], high: [0.78, 0.7, 0.61], gap: 0.0001, rise: 0, seed: 'mill-plank' });
  const beam = boards({ metres: 1.1, rows: 2, low: [0.5, 0.41, 0.32], high: [0.8, 0.7, 0.58], gap: 0.0001, rise: 0, seed: 'mill-beam' });
  const fresh = boards({ metres: 1, rows: 3, low: [0.72, 0.54, 0.34], high: [0.93, 0.78, 0.56], gap: 0.0001, rise: 0, seed: 'mill-fresh', size: 512 });
  const bark = make({ metres: 0.7, close: 0.6, paint(p, x, y) { const h = ridges(x, y), g = grit(x, y); p.color = blend([0.14, 0.1, 0.075], [0.45, 0.35, 0.26], h * 0.75 + g * 0.25); p.height = h * 0.014; p.rough = 0.95; } });
  function ridges(x, y) { return clamp(hair(y * 0.5 + 0.04 * bend(x, y), x) * 0.65 + lump(x, y) * 0.55 - 0.1); }
  const birch = make({ metres: 0.8, paint(p, x, y) { const l = scars(x, y), g = grit(x, y); p.color = blend([0.84, 0.8, 0.73], [0.13, 0.11, 0.1], l).map(v => v * (0.88 + g * 0.16)); p.height = -l * 0.003 + g * 0.001; p.rough = 0.75; } });
  function scars(x, y) { return soft(0.8, 0.9, slit(x, y)) * soft(0.35, 0.6, lump(y, x)) + soft(0.7, 0.8, lump(x, y)) * 0.6; }
  const sheet = make({ metres: 1.02, close: 0.4, paint(p, x, y) { const w = sin(x * 13 * 2 * PI) * 0.5 + 0.5, r = soft(0.45, 0.7, cloud(x, y) + grit(x, y) * 0.15), g = grit(x, y); p.color = blend([0.62, 0.62, 0.6], [0.55, 0.33, 0.2], r).map(v => v * (0.75 + 0.3 * w)); p.height = w * 0.016; p.rough = 0.5 + r * 0.4 + g * 0.1; p.metal = 0.6 * (1 - r); } });
  const steel = make({ metres: 0.9, paint(p, x, y) { const g = grit(x, y), r = soft(0.66, 0.8, lump(x, y)); p.color = blend([0.86, 0.86, 0.86], [0.6, 0.46, 0.36], r * 0.5).map(v => v * (0.86 + 0.14 * cloud(x, y))); p.height = g * 0.0004 - r * 0.0006; p.rough = 0.45 + r * 0.4 + g * 0.1; } });
  const stone = make({ metres: 1.7, close: 1, paint(p, x, y) { const c = cloud(x, y), g = grit(x, y), k = soft(0.012, 0, abs(lump(x, y) - 0.5)), moss = soft(0.56, 0.7, lump(y, x)); p.color = blend(blend([0.5, 0.49, 0.47], [0.8, 0.78, 0.74], c * 0.6 + g * 0.4), [0.34, 0.37, 0.18], moss * 0.6).map(v => v * (1 - k * 0.4)); p.height = c * 0.03 + g * 0.004 - k * 0.008; p.rough = 0.9; } });
  const ringsMap = canvasTexture(256, 256, (g, n) => { const d = g.createImageData(n, n); for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) { const u = i / n * 2 - 1, v = j / n * 2 - 1, a = Math.atan2(v, u), r = hypot(u + 0.06, v - 0.04) * (1 + 0.04 * sin(a * 3 + 1)), t = (sin(r * 70 + 2 * sin(a * 2)) * 0.5 + 0.5) * 0.35, crack = soft(0.03, 0, abs(sin(a * 2.5 + 0.7))) * soft(0.75, 0.2, r) * 0.5, c = blend(blend([0.86, 0.68, 0.45], [0.62, 0.42, 0.24], t + soft(0.5, 0.1, r) * 0.35), [0.25, 0.17, 0.1], max(crack, soft(0.9, 0.97, hypot(u, v)))); for (let q = 0; q < 3; q++) d.data[k + q] = c[q] * 255; d.data[k + 3] = 255; } g.putImageData(d, 0, 0); });
  const blades = canvasTexture(256, 128, (g, w, h) => { const rnd = dice(3); for (let i = 0; i < 64; i++) { const x = rnd() * w, l = rnd.of(0.35, 1) * h, b = rnd.of(-26, 26), k = rnd.of(140, 255), t = rnd.of(2, 4.4); g.fillStyle = `rgb(${k | 0},${k | 0},${k * 0.85 | 0})`; g.beginPath(); g.moveTo(x - t, h); g.quadraticCurveTo(x - t * 0.5 + b * 0.3, h - l * 0.6, x + b, h - l); g.quadraticCurveTo(x + t * 0.7 + b * 0.3, h - l * 0.6, x + t, h); g.fill(); } });
  const plain = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const m = {
    grass, gravel, mud, litter, dust: spotted(saw(0.9), { spots: 0.1, edge: 1.2 }), dust2: saw(1.1), plank, beam, fresh, bark, birch, sheet, steel, stone,
    rings: plain({ map: ringsMap, roughness: 0.9 }), rubber: plain({ roughness: 0.92 }), paper: plain({ roughness: 0.9 }), blade2: plain({ color: '#b9bcbd', metalness: 0.9, roughness: 0.38 }), glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(12, 7, 3) }),
    leaf: twigs('leaf'), needle: twigs('pine'), blade: evenly(new THREE.MeshStandardMaterial({ map: blades, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.95 })), fallen: new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 })
  };
  const { x, z, high } = SHED, { at: [cx, cz], w, d, high: top } = CABIN, room = s => [s * cx - w / 2 + 0.1, s * cz - d / 2 + 0.1, s * cx + w / 2 - 0.1, s * cz + d / 2 - 0.1, top];
  return sheltered(m, [[-x, -z, x, z, high + 1.6], room(1), room(-1)], 0.5);
}

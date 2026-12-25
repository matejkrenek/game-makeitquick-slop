// Map of the zombie mode: an old graveyard at night, 40 x 32 m. A chapel in the middle that one can run through, rows of graves around it, crypts and gates in the wall.
// They come out of the crypts and the gatehouses, and out of the ground where the earth is torn open
import * as THREE from 'three';
import { createMotes, makeSurface, pace, rough, tiled } from 'engine';
import { photo } from '../../duel/maps/surfaces/photo.js';
import { blend, canvasTexture, clamp, createKit, dice, lamp, layer, many, sheltered, sky, soft, spotted, sunlight, upright } from '../../duel/maps/large/kit.js';
import { cells, wall } from '../../duel/maps/large/build.js';
import { evenly } from '../../duel/maps/large/kit.js';
import { tree, twigs } from '../../duel/maps/large/trees.js';
import { ROOM, above, arc, bar, bareTree, darkRoom, doorGate, edges, flicker, fromPath, pointed, roomOf, signals, slab, stands } from './things.js';

const X = 20, Z = 16, WALL = 0.5, HOLE = { w: 1.9, y1: 2.35 }, { PI, sin, cos, abs, min, max, hypot, floor } = Math;
const MOON = [-0.52, 0.62, 0.46], HAZE = '#26344a';
const CHAPEL = { at: [0, -1], w: 7.4, d: 11, high: 4.2, up: 3.6, thick: 0.45 };
const CRYPTS = [{ at: [-12, -Z], turn: 0, side: 1 }, { at: [11.5, -Z], turn: 0, side: -1 }];
const GATEHOUSES = [{ at: [-X, 5], turn: PI / 2, side: 1 }, { at: [X, -4], turn: -PI / 2, side: 1 }, { at: [8, Z], turn: PI, side: -1 }];
const TORN = [[-14.6, 9.4], [14.2, 8.6], [-13.4, -6.2], [13.6, -9.4], [-1.6, 12.6]];   // graves they climb out of
const DOORS = [...CRYPTS, ...GATEHOUSES];
const PATHS = [
  [[-5.8, -8.6], [5.8, -8.6], [5.8, 6.6], [-5.8, 6.6], [-5.8, -8.6]], [[0, 4], [0, 6.6]], [[0, -6], [0, -8.6]], [[-X, 5], [-5.8, 5]], [[X, -4], [5.8, -4]], [[8, Z], [8, 9.6], [5.8, 6.6]],
  [[-12, -Z], [-12, -11.4], [-5.8, -8.6]], [[11.5, -Z], [11.5, -12], [5.8, -8.6]], [[-5.8, -1], [-3, -1]], [[5.8, -1], [3, -1]]
];
const onPath = (x, z) => min(...PATHS.map(p => fromPath(x, z, p)));
const TREES = [[-9.4, 11.8, 8.2], [9.2, -13.2, 7], [17, 3.2, 7.6], [-17.2, -2.2, 7.2], [2.9, 9.8, 6.4]];
const LAMPS = [[-7.5, 6.4], [7.5, 6.9], [-7.5, -9.4], [7.5, -8.2]];
const TOMBS = [[-9.6, 1.6, 0], [9.7, 0.4, 0], [10.6, 11.8, PI / 2], [-4.6, 10.2, PI / 2], [-6.6, -12.7, PI / 2], [17, -12.6, 0]];   // stone boxes to stand behind or to jump over
const ANGELS = [[-10.4, -3.4], [11.4, 4.4]];

const gates = [...DOORS.map(doorGate), ...TORN.map(([x, z]) => ({ kind: 'ground', at: [x, z], way: [0, 1], wide: 0.3 }))];

export default {
  area: { min: [-X - ROOM.deep - 0.6, -Z - ROOM.deep - 0.6], max: [X + ROOM.deep + 0.6, Z + ROOM.deep + 0.6] }, start: [-3.4, 8.2], yaw: 0, gates, air: 2,
  light: [-6, 2.2, 8],
  show: { at: [-1.7, 8.3], yaw: 0.42, eye: [-2.72, 1.5, 11.4], look: [-2.65, 1.45, 8.3], fov: 46 },
  room: 'field', ground: 'grass',
  floors: [
    ...PATHS.flatMap(p => p.slice(1).map((b, i) => ({ ground: 'gravel', min: [min(p[i][0], b[0]) - 1.1, min(p[i][1], b[1]) - 1.1], max: [max(p[i][0], b[0]) + 1.1, max(p[i][1], b[1]) + 1.1] }))).filter(f => f.max[0] - f.min[0] < 2.3 || f.max[1] - f.min[1] < 2.3),
    ...TORN.map(at => ({ ground: 'dirt', at, r: [1.1, 1.5] })),
    { ground: 'tile', min: [CHAPEL.at[0] - CHAPEL.w / 2, CHAPEL.at[1] - CHAPEL.d / 2], max: [CHAPEL.at[0] + CHAPEL.w / 2, CHAPEL.at[1] + CHAPEL.d / 2] },
    ...DOORS.map(roomOf).map(([a, b, c, d]) => ({ ground: 'concrete', min: [a, b], max: [c, d] }))
  ],
  look: { exposure: 1.2, bloom: 0.12, aoReach: [0.55, 0.02], air: { beams: 0.3, lamps: 0.6, thick: 0.0065, low: 0.16, reach: 34, tint: '#cfdcff' } },
  surfaces: createMaterials, build
};

async function build(stage, base, m) {
  const rest = pace(), { scene } = stage, kit = createKit(stage, m, base), rnd = dice(313);
  // ---- Ground
  kit.ground(2 * X + 9, 2 * Z + 9, 'sand');
  scene.add(
    layer(m.grass, [-48, -44, 48, 44], () => 1, 0, 4),
    layer(m.litter, [-X, -Z, X, Z], (x, z) => max(...TREES.map(([u, v]) => 1.05 - hypot(x - u, z - v) / 5.5), 0.85 - 0.3 * min(X - abs(x), Z - abs(z))), 0.003),
    layer(m.gravel, [-X, -Z, X, Z], (x, z) => 1.35 - onPath(x, z) * 0.72, 0.006),
    layer(m.earth, [-X, -Z, X, Z], (x, z) => max(0, ...TORN.map(([u, v]) => 1.4 - 0.85 * hypot((x - u) / 1.1, (z - v) / 1.45))), 0.009, 0.3)
  );
  await rest();
  border(kit, rnd);
  for (const at of DOORS) darkRoom(kit, at, 'ashlar', { thick: WALL });
  for (const c of CRYPTS) kit.within([c.at[0], 0, c.at[1]], c.turn, () => crypt(kit));
  for (const g of GATEHOUSES) kit.within([g.at[0], 0, g.at[1]], g.turn, () => gatehouse(kit));
  await rest();
  chapel(kit);
  await rest();

  // ---- Graves in rows, all look to the south
  const taken = (x, z) => onPath(x, z) < 1.75 || TORN.some(([u, v]) => abs(x - u) < 1.7 && abs(z - v) < 1.9) || TREES.some(([u, v]) => hypot(x - u, z - v) < 1.9) || [...TOMBS, ...ANGELS].some(([u, v]) => abs(x - u) < 2.3 && abs(z - v) < 2.3) || LAMPS.some(([u, v]) => hypot(x - u, z - v) < 1.7) || abs(x) < 6.2 && z > -8.6 && z < 6.6;
  let n = 0;
  for (const z of [-13.4, -10.2, -7, -3.8, -0.6, 2.6, 8.4, 11.4, 14.2]) for (let x = -17.9; x < 18.2; x += 2.75) {
    const u = x + rnd.of(-0.12, 0.12), v = z + rnd.of(-0.1, 0.1);
    if (taken(u, v) || taken(u, v + 1)) continue;
    if (rnd() < 0.1) continue;
    kit.within([u, 0, v], 0, () => grave(kit, n++, rnd));
  }
  // Where the ground is torn open: the stone has fallen over, clods and broken boards lie around
  for (const [x, z] of TORN) kit.within([x, 0, z], 0, () => torn(kit, rnd));
  for (const [x, z, turn] of TOMBS) kit.within([x, 0, z], turn, () => tomb(kit, x));
  for (const [x, z] of ANGELS) kit.within([x, 0, z], 0, () => angel(kit));
  for (const [x, z] of LAMPS) kit.within([x, 0, z], 0, () => lantern(kit));
  kit.within([15.6, 0, 13.4], PI / 2, () => cart(kit));
  await rest();
  // ---- Trees: bare ones inside, a wood behind the wall
  for (const [i, [x, z, high]] of TREES.entries()) { kit.within([x, 0, z], i * 1.9, () => bareTree(kit, 'bark', { high, thick: 0.25, seed: i + 3, tint: '#a39a92' })); stands(kit, 0.46, 5, 0.46, [x, 0, z], 'wood'); }
  await rest();
  for (let i = 0; i < 74; i++) {
    const a = i / 74 * 2 * PI, deep = i % 2, k = 1 / max(abs(cos(a)) / (X + 5.4 + deep * 5), abs(sin(a)) / (Z + 5.4 + deep * 5));
    kit.within([cos(a) * k + rnd(), 0, sin(a) * k + rnd()], rnd() * 6, () => i % 5 ? tree(kit, { names: { bark: 'bark', leaves: 'needle' }, high: rnd.of(10, 15), thick: 0.22, from: 0.12, wide: rnd.of(2.2, 3), n: 60, tints: ['#3f5c44', '#486a4e', '#37523c'], seed: 60 + i, kind: 'pine', far: true }) : bareTree(kit, 'bark', { high: 9, thick: 0.26, seed: 40 + i, far: true, tint: '#8d857e' }));
    if (!(i % 8)) await rest();
  }
  await kit.finish();
  await rest();

  // ---- Grass and leaves
  const spots = [], solid = (x, z) => stage.person.walls.some(b => b.min.y < 0.3 && x > b.min.x - 0.05 && x < b.max.x + 0.05 && z > b.min.z - 0.05 && z < b.max.z + 0.05), closed = (x, z) => abs(x - CHAPEL.at[0]) < CHAPEL.w / 2 && abs(z - CHAPEL.at[1]) < CHAPEL.d / 2 || solid(x, z);
  for (let i = 0; i < 9000 && spots.length < 3600; i++) { const x = rnd.of(-X, X), z = rnd.of(-Z, Z), clump = sin(x * 0.8 + 2 * sin(z * 0.5)) * sin(z * 0.9 + 1.4 * sin(x * 0.6)); if (rnd() < 0.5 + 0.5 * clump && onPath(x, z) > 1.25 && !TORN.some(([u, v]) => hypot(x - u, z - v) < 1.5) && !closed(x, z)) spots.push([x, z]); }
  many(scene, tuft(), m.blade, spots.length, (o, i) => { o.position.set(spots[i][0], 0, spots[i][1]); o.rotation.y = i * 2.4; o.scale.set(1, 0.6 + (i * 7 % 10) * 0.09, 1); }, { color: i => ['#6f7f4a', '#7f8450', '#5d713f', '#8b8a5c'][i % 4] });
  await rest();

  // ---- Light: the moon, lanterns on the paths and candles in the chapel
  const moon = sunlight(scene, '#a9c6ff', 3.6, MOON, [X + 1, Z + 1], { high: 8 });
  scene.add(new THREE.HemisphereLight('#7d97c4', '#3d4038', 0.62));
  const posts = LAMPS.map(([x, z]) => lamp(scene, new THREE.Vector3(x, 2.5, z), '#ffa24f', 20, 9));
  const candles = [lamp(scene, new THREE.Vector3(0, 1.9, -3.2), '#ffb06a', 8, 8), lamp(scene, new THREE.Vector3(0, 2.6, 2.4), '#ffa860', 5, 6.5)];
  scene.fog = new THREE.FogExp2(HAZE, 0.021);
  scene.environmentIntensity = 1;
  scene.add(sky({ low: [0.1, 0.145, 0.235], high: [0.012, 0.022, 0.06], sun: [0.75, 0.85, 1], way: [-0.62, 0.36, -0.7], disc: 0.9988, glow: 30, clouds: 0.62, cloud: [0.06, 0.08, 0.125], stars: 1.2 }));
  const warn = signals(scene, [
    ...DOORS.map((d, i) => { const [x, z] = turnOf([0, 0.62], d.turn); return { at: [d.at[0] + x, 2.95, d.at[1] + z], shape: new THREE.SphereGeometry(0.07, 12, 8).scale(1, 1.4, 1), gate: gates[i] }; }),
    ...TORN.map(([x, z], i) => ({ at: [x + 0.72, 0.13, z - 1.02], shape: new THREE.CylinderGeometry(0.045, 0.045, 0.13, 10), gate: gates[DOORS.length + i], calm: [2.2, 0.25, 0.08] }))
  ]);
  const motes = createMotes(scene, { sun: moon, count: 600, box: [15, 4, 15], size: 0.007, color: [0.7, 0.82, 1], drift: [0.12, 0.004, 0.05], power: 0.8 }), poor = flicker([posts[1]], { seed: 2 }), full = candles.map(c => c.intensity);
  let time = 0;
  return { surround: kit.surround, update(dt) { time += dt; motes.update(dt); warn.update(dt); poor(dt); candles.forEach((c, i) => { c.intensity = full[i] * (0.86 + 0.09 * sin(time * 9.1 + i) + 0.05 * sin(time * 23 + i * 3)); }); } };
}
const turnOf = ([x, z], t) => [x * cos(t) + z * sin(t), -x * sin(t) + z * cos(t)];

// ---- The wall around ----
function border(kit, rnd) {
  edges(kit, X, Z); above(kit, [CHAPEL.at[0] - CHAPEL.w / 2, CHAPEL.at[1] - CHAPEL.d / 2, CHAPEL.at[0] + CHAPEL.w / 2, CHAPEL.at[1] + CHAPEL.d / 2], CHAPEL.high);
  const sides = [[-Z, false, X, 0], [Z, false, X, 0], [-X, true, Z, PI / 2], [X, true, Z, -PI / 2]];
  for (const [z, turn, half] of sides) {
    const holes = DOORS.filter(d => abs(d.at[turn ? 0 : 1] - z) < 0.01).map(d => ({ at: d.at[turn ? 1 : 0], ...HOLE }));
    // Low between the gates, higher only around them
    const spans = [], edge = [-half - WALL / 2, ...holes.flatMap(h => [h.at - 2.9, h.at + 2.9]), half + WALL / 2];
    for (let i = 0; i < edge.length; i += 2) spans.push([edge[i], edge[i + 1]]);
    for (const [a, b] of spans) {
      const w = b - a, mid = (a + b) / 2, at = y => turn ? [z, y, mid] : [mid, y, z], size = (w, h, d) => turn ? [d, h, w] : [w, h, d];
      kit.block('ashlar', ...size(w, 2.1, WALL), at(0), 'concrete', { edge: 0 });
      kit.box('stone', ...size(w, 0.16, WALL + 0.16), at(2.1), { edge: 0.04, hit: 'concrete' });
      const n = Math.round(w / 0.24);
      for (let i = 0; i < n; i++) { const u = a + (i + 0.5) * w / n, p = turn ? [z, 2.2, u] : [u, 2.2, z]; kit.box('iron', 0.022, 0.9 + (i % 2) * 0.12, 0.022, p, { edge: 0 }); }
      for (const y of [2.35, 2.95]) kit.box('iron', ...size(w, 0.04, 0.03), at(y), { edge: 0 });
      kit.solid(...size(w, 3, WALL), at(2.2), 'concrete', { shot: false });   // nobody climbs over it
      for (const u of [a + 0.35, b - 0.35, ...(w > 14 ? [mid] : [])]) { const p = turn ? [z, 0, u] : [u, 0, z]; kit.block('ashlar', 0.74, 3, 0.74, p, 'concrete', { edge: 0.02 }); kit.box('stone', 0.92, 0.18, 0.92, [p[0], 3, p[2]], { edge: 0.05 }); kit.put('stone', new THREE.SphereGeometry(0.27, 16, 12), [p[0], 3.4, p[2]]); }
    }
    for (const h of holes) wall(kit, 'ashlar', { x0: h.at - 2.9, x1: h.at + 2.9, z, high: 3.3, thick: WALL, holes: [h], turn });
  }
}
// Front of a crypt: steps are only a line on the ground, pillars and a gable
function crypt(kit) {
  for (const s of [-1, 1]) {
    kit.put('stone', upright([[0, 0.25], [0.14, 0.25], [0.18, 0.18], [2.5, 0.16], [2.56, 0.24], [2.7, 0.24], [2.7, 0]], 20, 0.01), [s * 1.5, 0, 0.62], { hit: 'concrete' }); stands(kit, 0.36, 2.7, 0.36, [s * 1.5, 0, 0.62], 'concrete');
    kit.block('stone', 0.5, 2.7, 0.3, [s * 2.45, 0, 0.36], 'concrete', { edge: 0.02 });
    kit.box('bronze', 0.05, 2.25, 0.86, [s * 1.0, 0.02, -0.72], { tint: '#4d6b5d', hit: 'metal' });   // the leaves of its door stand open inside
  }
  kit.box('stone', 5.6, 0.34, 0.95, [0, 2.7, 0.42], { edge: 0.03, hit: 'concrete' });
  kit.put('stone', slab([[-2.8, 0], [2.8, 0], [0, 1.15]], 0.8), [0, 3.04, 0.36], { hit: 'concrete' });
  kit.box('stone', 0.16, 0.95, 0.16, [0, 4.15, 0.36]); kit.box('stone', 0.56, 0.15, 0.15, [0, 4.65, 0.36]);
  kit.box('stone', 5.2, 0.05, 1.4, [0, 0, 0.7], { edge: 0.02, tint: '#8f8c86' });
  bar(kit, 'iron', [0, 2.7, 0.62], [0, 3.02, 0.62], 0.01); cage(kit, [0, 2.95, 0.62]);
}
function gatehouse(kit) {
  for (const s of [-1, 1]) {
    kit.block('ashlar', 0.8, 3.7, 0.9, [s * 1.62, 0, 0.12], 'concrete', { edge: 0.02 }); kit.box('stone', 0.98, 0.16, 1.08, [s * 1.62, 3.7, 0.12], { edge: 0.04 });
    kit.put('stone', new THREE.ConeGeometry(0.62, 0.9, 4, 1).rotateY(PI / 4), [s * 1.62, 4.3, 0.12]);
    // Iron leaves, open to the inside of the gatehouse
    kit.within([s * 0.93, 0, -0.3], 0, () => { for (let i = 0; i < 6; i++) kit.box('iron', 0.025, 2.1, 0.025, [0, 0.08, -i * 0.15], { edge: 0 }); for (const y of [0.2, 1.1, 2.0]) kit.box('iron', 0.03, 0.05, 0.78, [0, y, -0.38], { edge: 0 }); });
  }
  kit.box('stone', 2.5, 0.35, 0.8, [0, 3.0, 0.12], { edge: 0.03, hit: 'concrete' }); cage(kit, [0, 2.95, 0.62]); kit.box('iron', 0.03, 0.03, 0.3, [0, 3.1, 0.5], { edge: 0 });
}
function cage(kit, [x, y, z]) { for (const a of [0, 1, 2, 3]) kit.box('iron', 0.012, 0.28, 0.012, [x + (a & 1 ? 0.075 : -0.075), y - 0.14, z + (a & 2 ? 0.075 : -0.075)], { edge: 0 }); kit.put('iron', new THREE.ConeGeometry(0.15, 0.12, 4).rotateY(PI / 4), [x, y + 0.2, z]); kit.box('iron', 0.18, 0.02, 0.18, [x, y - 0.16, z], { edge: 0 }); }

// ---- The chapel ----
function chapel(kit) {
  const { at: [cx, cz], w: W, d: D, high: H, up: U, thick: T } = CHAPEL, door = { w: 2.1, y1: 2.7 };
  kit.within([cx, 0, cz], 0, () => {
    kit.box('flags', W, 0.02, D, [0, 0, 0], { edge: 0 });
    wall(kit, 'ashlar', { x0: -W / 2, x1: W / 2, z: D / 2 - T / 2, high: H, thick: T, holes: [{ at: 0, ...door }] });
    wall(kit, 'ashlar', { x0: -W / 2, x1: W / 2, z: -D / 2 + T / 2, high: H, thick: T, holes: [{ at: 0, w: 1.9, y1: 2.5 }] });
    for (const s of [-1, 1]) {
      wall(kit, 'ashlar', { x0: -D / 2 + T, x1: D / 2 - T, z: s * (W / 2 - T / 2), high: H, thick: T, turn: true, holes: [{ at: 0, w: 1.8, y1: 2.5 }] });
      // Buttresses and windows of coloured glass with a light behind them
      for (const z of [-4.6, -1.55, 1.55, 4.6]) { kit.block('ashlar', 0.5, 2.9, 0.55, [s * (W / 2 + 0.25), 0, z], 'concrete', { edge: 0.02 }); kit.put('stone', slab([[-0.25, 0], [0.25, 0], [-0.25, 0.6]], 0.6), [s * (W / 2 + 0.25), 2.9, z], { turn: s > 0 ? 0 : PI, hit: 'concrete' }); }
      for (const z of [-3.05, 3.05]) for (const side of [-1, 1]) window_(kit, [s * (W / 2 - T / 2) + side * (T / 2), 1.25, z], side * PI / 2, 1);
    }
    // Gables
    const gable = [[-W / 2, 0], [W / 2, 0], [0, U * (W / 2) / (W / 2 + 0.35)]];
    for (const s of [-1, 1]) { kit.put('ashlar', slab(gable, T, 0), [0, H, s * (D / 2 - T / 2)], { hit: 'concrete' }); for (const side of [-1, 1]) rose(kit, [0, H + 0.85, s * (D / 2 - T / 2) + side * (T / 2 + 0.004)], side > 0 ? 0 : PI); }
    // Roof of slate, with rafters under it
    const wide = W / 2 + 0.35, long = hypot(wide, U + 0.1), slope = Math.atan2(U + 0.1, wide);
    for (const s of [-1, 1]) {
      kit.put('slate', new THREE.BoxGeometry(long + 0.1, 0.1, D + 0.6), [s * wide / 2, H + (U + 0.1) / 2 - 0.02, 0], { turn: [0, 0, -s * slope], hit: 'concrete' });
      for (let i = 0; i < 7; i++) kit.put('beam', new THREE.BoxGeometry(long, 0.18, 0.14), [s * (wide / 2 - 0.05), H + U / 2 - 0.16, -D / 2 + 0.8 + i * (D - 1.6) / 6], { turn: [0, 0, -s * slope], uv: 'grain', tint: '#6d5a48' });
    }
    for (let i = 0; i < 4; i++) kit.box('beam', W - T, 0.24, 0.22, [0, H - 0.12, -3.9 + i * 2.6], { uv: 'grain', tint: '#6d5a48', hit: 'wood' });
    kit.box('stone', 0.2, 0.16, D + 0.7, [0, H + U + 0.02, 0]);
    // A turret for the bell on the south gable
    for (const x of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) kit.box('stone', 0.22, 1.7, 0.22, [x, H + U - 0.3, D / 2 - 0.7 + z]);
    kit.box('stone', 1.4, 0.7, 1.3, [0, H + U - 0.9, D / 2 - 0.7]); kit.box('stone', 1.44, 0.16, 1.34, [0, H + U + 1.4, D / 2 - 0.7]); kit.put('slate', new THREE.ConeGeometry(1.0, 1.9, 4).rotateY(PI / 4), [0, H + U + 2.5, D / 2 - 0.7]);
    kit.box('iron', 0.06, 0.8, 0.06, [0, H + U + 3.3, D / 2 - 0.7]); kit.box('iron', 0.42, 0.06, 0.06, [0, H + U + 3.75, D / 2 - 0.7]);
    kit.put('bronze', upright([[0, 0.36], [0.06, 0.34], [0.25, 0.23], [0.45, 0.19], [0.52, 0.08], [0.55, 0]], 20), [0, H + U + 0.55, D / 2 - 0.7], { tint: '#9a7a4a' });
    // Doorways with a pointed frame
    for (const [z, h, w] of [[D / 2 + 0.04, 2.7, 2.1], [-D / 2 - 0.04, 2.5, 1.9]]) { for (const s of [-1, 1]) kit.box('stone', 0.24, h, 0.2, [s * (w / 2 + 0.12), 0, z], { edge: 0.03, hit: 'concrete' }); kit.box('stone', w + 0.7, 0.26, 0.24, [0, h, z], { edge: 0.03, hit: 'concrete' }); }
    for (const s of [-1, 1]) { kit.box('stone', 0.24, 0.24, 2.3, [s * (W / 2 + 0.02), 2.5, 0], { edge: 0.03, hit: 'concrete' }); for (const z of [-1, 1]) kit.box('stone', 0.2, 2.5, 0.2, [s * (W / 2 + 0.02), 0, z], { edge: 0.03, hit: 'concrete' }); }
    // Inside: an altar with candles, benches, one of them thrown over
    kit.block('stone', 1.9, 0.95, 0.8, [0, 0, -2.9], 'concrete', { edge: 0.03 }); kit.block('stone', 2.2, 0.1, 1.0, [0, 0.95, -2.9], 'concrete', { edge: 0.02, walk: false }); kit.box('cloth', 0.7, 0.012, 1.04, [0, 1.05, -2.9], { edge: 0, tint: '#5d1418' }); for (const s of [-1, 1]) kit.box('cloth', 0.7, 0.5, 0.012, [0, 0.56, -2.9 + s * 0.515], { edge: 0, tint: '#5d1418' });
    for (const [x, z, h] of [[-0.85, -2.9, 0.26], [-0.7, -3.1, 0.18], [0.82, -2.75, 0.3], [0.68, -3.05, 0.2], [0.9, -3.15, 0.13]]) candle(kit, [x, 1.05, z], h);
    for (const [x, z, h] of [[-2.9, -4.5, 0.3], [-2.75, -4.35, 0.2], [2.8, 4.6, 0.25], [2.95, 4.45, 0.14], [-2.9, 4.6, 0.2]]) candle(kit, [x, 0.02, z], h);
    for (const [x, z] of [[-1.95, 2.2], [1.95, 2.2], [-1.95, 3.95], [1.95, 3.95]]) kit.within([x, 0, z], 0, () => bench(kit));
    // A chandelier, a wheel of iron with candles
    bar(kit, 'iron', [0, 2.9, 2.4], [0, H + 1.5, 2.4], 0.012); kit.put('iron', new THREE.TorusGeometry(0.62, 0.025, 6, 28).rotateX(PI / 2), [0, 2.9, 2.4]); for (let i = 0; i < 6; i++) { const a = i * PI / 3; candle(kit, [cos(a) * 0.62, 2.92, 2.4 + sin(a) * 0.62], 0.13); } for (const t of [0, PI / 3, -PI / 3]) kit.box('iron', 1.24, 0.03, 0.03, [0, 2.88, 2.4], { turn: t, edge: 0 });
  });
}
function window_(kit, at, turn, size) {
  const w = 0.95 * size, h = 1.35 * size;
  kit.within(at, turn, () => {
    const outer = pointed(w + 0.26, h), inner = pointed(w, h).map(([x, y]) => [x, y + 0.08]), s = new THREE.Shape(outer.map(p => new THREE.Vector2(...p)));
    s.holes.push(new THREE.Path(inner.map(p => new THREE.Vector2(...p))));
    kit.put('stone', new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }), [0, -0.08, -0.03], { tint: '#d8d3c8' });
    const pane = new THREE.ShapeGeometry(new THREE.Shape(inner.map(p => new THREE.Vector2(...p)))), p = pane.attributes.position, uv = pane.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / (h + w * 0.95));
    kit.put('stained', pane, [0, -0.08, 0.012], { uv: 'own' });
  });
}
function rose(kit, at, turn) {
  kit.within(at, turn, () => { kit.put('stone', new THREE.TorusGeometry(0.62, 0.09, 8, 36), [0, 0, 0], { tint: '#d8d3c8' }); kit.put('stained', new THREE.CircleGeometry(0.6, 32), [0, 0, 0.01], { uv: 'own' }); for (let i = 0; i < 4; i++) kit.put('stone', new THREE.BoxGeometry(1.2, 0.05, 0.05), [0, 0, 0.02], { turn: [0, 0, i * PI / 4], tint: '#d8d3c8' }); });
}
function candle(kit, [x, y, z], h) { kit.put('wax', upright([[0, 0], [0, 0.034], [0.01, 0.03], [h, 0.027], [h - 0.012, 0]], 10, 0.002), [x, y, z]); kit.put('flame', new THREE.SphereGeometry(0.014, 8, 6).scale(1, 2.1, 1), [x, y + h + 0.03, z], { uv: 'own' }); }
function bench(kit) {
  const o = { uv: 'grain', tint: '#7a5f49', hit: 'wood' };
  kit.box('beam', 1.9, 0.05, 0.4, [0, 0.43, 0.02], o); kit.box('beam', 1.9, 0.42, 0.045, [0, 0.52, 0.22], o); for (const s of [-1, 1]) kit.box('beam', 0.06, 0.95, 0.52, [s * 0.93, 0, 0.02], o);
  stands(kit, 1.92, 0.95, 0.52, [0, 0, 0.02], 'wood');
}

// ---- Graves ----
const HEAD = { round: [[-0.38, 0], [0.38, 0], [0.38, 0.72], ...arc(0.38, 0, PI, 12, 0, 0.72)], gothic: pointed(0.7, 0.62), shoulder: [[-0.4, 0], [0.4, 0], [0.4, 0.72], [0.28, 0.72], ...arc(0.28, 0, PI, 10, 0, 0.76), [-0.28, 0.72], [-0.4, 0.72]] };
const TINTS = ['#b5b1a8', '#a3a29c', '#8f918f', '#c2bbad', '#7d807f'];
function grave(kit, i, rnd) {
  const tint = rnd.pick(TINTS), lean = [rnd.of(-0.05, 0.05), rnd.of(-0.05, 0.05), rnd.of(-0.05, 0.05)], kind = i * 5 % 7, o = { hit: 'concrete', tint };
  kit.box('stone', 0.98, 0.16, 0.36, [0, 0, 0], { edge: 0.02, ...o });
  if (kind < 4) {
    const shape = Object.values(HEAD)[kind % 3], deep = 0.15, tall = max(...shape.map(p => p[1]));
    kit.put('stone', slab(shape, deep, 0.015), [0, 0.14, 0], { turn: lean, ...o }); kit.put('sign', plate(i), [0, 0.14 + 0.52, deep / 2 + 0.004], { uv: 'own', tint: '#26241f', turn: [lean[0], lean[1], lean[2]] });
    stands(kit, 0.78, 0.12 + tall, 0.2, [0, 0, 0], 'concrete');
  } else if (kind < 6) {
    const h = kind === 4 ? 1.35 : 1.65;
    kit.box('stone', 0.6, 0.3, 0.3, [0, 0.16, 0], { edge: 0.03, ...o });
    kit.within([0, 0.44, 0], lean, () => { kit.box('stone', 0.17, h - 0.44, 0.14, [0, 0, 0], o); kit.box('stone', 0.68, 0.17, 0.135, [0, h - 0.95, 0], o); });
    stands(kit, 0.6, 0.5, 0.3, [0, 0, 0], 'concrete'); stands(kit, 0.66, h - 0.5, 0.18, [0, 0.5, 0], 'concrete');
  } else {
    kit.box('stone', 0.56, 0.5, 0.56, [0, 0.0, 0], { edge: 0.03, ...o }); kit.put('stone', new THREE.CylinderGeometry(0.15, 0.27, 1.5, 4).rotateY(PI / 4), [0, 1.25, 0], o); kit.put('stone', new THREE.ConeGeometry(0.15, 0.2, 4).rotateY(PI / 4), [0, 2.1, 0], o);
    stands(kit, 0.56, 0.5, 0.56, [0, 0, 0], 'concrete'); stands(kit, 0.32, 1.6, 0.32, [0, 0.5, 0], 'concrete');
  }
  // The frame of the grave, low enough to walk over
  for (const s of [-1, 1]) kit.box('stone', 0.09, 0.05, 1.75, [s * 0.44, 0, 1.0], { edge: 0.012, ...o });
  kit.box('stone', 0.97, 0.05, 0.09, [0, 0, 1.88], { edge: 0.012, ...o }); kit.box('earth2', 0.8, 0.028, 1.7, [0, 0, 1.0], { edge: 0 });
  if (rnd() < 0.35) { const [x, z] = [rnd.of(-0.3, 0.3), rnd.of(0.3, 0.6)]; kit.put('glass', new THREE.CylinderGeometry(0.045, 0.04, 0.12, 10), [x, 0.09, z], { tint: '#a01810' }); kit.put('flame', new THREE.SphereGeometry(0.016, 8, 6), [x, 0.17, z], { uv: 'own' }); }
}
function plate(i) { const g = new THREE.PlaneGeometry(0.5, 0.42), uv = g.attributes.uv, k = i % 8; for (let q = 0; q < 4; q++) uv.setXY(q, (uv.getX(q) + k % 4) / 4, 1 - (floor(k / 4) + 1 - uv.getY(q)) / 2); return g; }
function torn(kit, rnd) {
  const tint = '#97958e';
  kit.put('stone', slab(HEAD.round, 0.15, 0.015), [-1.35, 0.11, -0.7], { turn: [-PI / 2 + 0.05, 0.5, 0], tint });   // flat on the ground
  for (let i = 0; i < 26; i++) { const a = rnd() * 2 * PI, r = rnd.of(0.75, 1.45), s = rnd.of(0.05, 0.15); kit.put('earth2', new THREE.IcosahedronGeometry(s, 0), [cos(a) * r * 0.85, s * 0.25, sin(a) * r * 1.15], { turn: a }); }
  for (let i = 0; i < 5; i++) kit.box('beam', 0.14, 0.03, rnd.of(0.5, 1.1), [rnd.of(-0.9, 0.9), 0.02 + i * 0.012, rnd.of(0.4, 1.3)], { turn: rnd.of(-1.2, 1.2), uv: 'grain', tint: '#6a5644', edge: 0 });
}
function tomb(kit, seed) {
  const tint = TINTS[floor(abs(seed) * 7) % 4], o = { hit: 'concrete', tint };
  kit.box('stone', 1.24, 0.14, 2.34, [0, 0, 0], { edge: 0.03, ...o }); kit.box('stone', 0.98, 0.66, 2.08, [0, 0.14, 0], { edge: 0.02, ...o });
  for (const s of [-1, 1]) for (const z of [-0.62, 0, 0.62]) kit.box('stone', 0.03, 0.42, 0.44, [s * 0.495, 0.26, z], { tint: '#d0cabd' });
  kit.box('stone', 1.18, 0.16, 2.28, [0, 0.8, 0], { edge: 0.05, ...o }); kit.box('stone', 0.14, 0.05, 1.5, [0, 0.95, 0], { tint }); kit.box('stone', 0.62, 0.05, 0.14, [0, 0.95, -0.35], { tint });
  stands(kit, 1.18, 0.96, 2.28, [0, 0, 0], 'concrete');
}
// A mourning figure with wings on a high block, turned and bent shapes only
function angel(kit) {
  const o = { hit: 'concrete', tint: '#bdb9ae' };
  kit.box('stone', 1.3, 0.25, 1.3, [0, 0, 0], { edge: 0.04, ...o }); kit.box('stone', 0.96, 1.25, 0.96, [0, 0.25, 0], { edge: 0.03, ...o }); kit.box('stone', 1.16, 0.16, 1.16, [0, 1.5, 0], { edge: 0.05, ...o });
  stands(kit, 1.3, 0.25, 1.3, [0, 0, 0], 'concrete'); stands(kit, 1.1, 3, 1.1, [0, 0.25, 0], 'concrete');
  const robe = upright([[0, 0], [0, 0.4], [0.1, 0.38], [0.6, 0.27], [1.0, 0.2], [1.25, 0.23], [1.42, 0.17], [1.5, 0.07], [1.55, 0]], 26, 0.02), p = robe.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.07 * sin(a * 9) * clamp(1.1 - y); p.setXYZ(i, x * k, y, z * k * (0.8 + 0.2 * clamp(1 - y))); }
  robe.computeVertexNormals(); kit.put('stone', robe, [0, 1.66, 0], o);
  kit.put('stone', new THREE.SphereGeometry(0.135, 18, 14).scale(0.9, 1.15, 1), [0, 3.27, 0.09], o); kit.put('stone', new THREE.SphereGeometry(0.16, 16, 12).scale(1, 1.05, 0.95), [0, 3.3, 0.03], o);
  for (const s of [-1, 1]) {
    const arm = new THREE.CatmullRomCurve3([[s * 0.2, 2.98, 0], [s * 0.3, 2.68, 0.14], [s * 0.05, 2.78, 0.3]].map(q => new THREE.Vector3(...q))); kit.put('stone', new THREE.TubeGeometry(arm, 10, 0.06, 8), [0, 0, 0], o);
    const wing = [[0, 0], [0.16, 0.42], [0.5, 0.72], [0.62, 0.62], [0.6, 0.2], [0.5, -0.3], [0.36, -0.75], [0.2, -1.0], [0.1, -0.6]].map(([x, y]) => [s * x, y]); kit.put('stone', slab(s > 0 ? wing.reverse() : wing, 0.09, 0.02), [s * 0.08, 2.85, -0.2], { turn: [0, s * 0.45, 0], ...o });
    for (let i = 0; i < 4; i++) kit.put('stone', new THREE.BoxGeometry(0.03, 0.8 - i * 0.08, 0.02), [s * (0.22 + i * 0.1), 2.72 + i * 0.07, -0.3 - i * 0.045], { turn: [0, s * 0.45, s * 0.14], tint: '#a19d93' });
  }
}
function lantern(kit) {
  kit.put('iron', upright([[0, 0], [0, 0.17], [0.08, 0.15], [0.14, 0.07], [0.5, 0.05], [2.25, 0.04], [2.3, 0.08], [2.34, 0]], 14), [0, 0, 0], { hit: 'metal' }); stands(kit, 0.2, 2.3, 0.2, [0, 0, 0], 'metal');
  for (const a of [-1, 1]) for (const b of [-1, 1]) kit.put('iron', new THREE.BoxGeometry(0.02, 0.36, 0.02), [a * 0.11, 2.5, b * 0.11], { turn: [b * 0.12, 0, -a * 0.12] });
  kit.put('iron', new THREE.ConeGeometry(0.25, 0.2, 4).rotateY(PI / 4), [0, 2.78, 0]); kit.put('flame', new THREE.SphereGeometry(0.05, 10, 8).scale(1, 1.6, 1), [0, 2.48, 0], { uv: 'own' });
}
// The cart of the gravedigger with a coffin on it
function cart(kit) {
  const o = { uv: 'grain', tint: '#7d6650', hit: 'wood' };
  kit.box('beam', 2.1, 0.07, 1.0, [0, 0.62, 0], o); for (const z of [-0.36, 0.36]) kit.box('beam', 3.0, 0.08, 0.08, [0.45, 0.54, z], o);
  for (const z of [-0.62, 0.62]) { kit.put('beam', new THREE.TorusGeometry(0.44, 0.045, 8, 28), [-0.2, 0.48, z], { tint: '#5c4a3a', hit: 'wood' }); for (let i = 0; i < 4; i++) kit.put('beam', new THREE.BoxGeometry(0.86, 0.045, 0.04), [-0.2, 0.48, z], { turn: [0, 0, i * PI / 4], tint: '#5c4a3a', hit: 'wood' }); }
  const lid = [[-0.95, -0.2], [-0.45, -0.34], [0.95, -0.17], [0.95, 0.17], [-0.45, 0.34], [-0.95, 0.2]]; kit.put('beam', slab(lid, 0.4, 0.02).rotateX(-PI / 2), [-0.05, 0.89, 0], { ...o, tint: '#4d3527' });
  stands(kit, 2.1, 1.08, 1.3, [0, 0, 0], 'wood');
}
function tuft() {
  const pos = [], uv = [], nor = [], w = 0.42, h = 0.27;
  for (let i = 0; i < 2; i++) { const a = i * PI / 2, x = cos(a) * w / 2, z = sin(a) * w / 2, q = [[-x, 0, -z, 0, 0], [x, 0, z, 1, 0], [x * 1.1, h, z * 1.1, 1, 1], [-x * 1.1, h, -z * 1.1, 0, 1]]; for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...q[k].slice(0, 3)); uv.push(...q[k].slice(3)); nor.push(0, 1, 0); } }
  const g = new THREE.BufferGeometry();
  for (const [name, list, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
  return g;
}

// ---- Surfaces ----
function createMaterials() {
  const cloud = rough('grave-cloud', 3, 3, 5), grit = rough('grave-grit', 48, 48, 3), lump = rough('grave-lump', 9, 9, 4), run = rough('grave-run', 22, 3, 3), fine = tiled('grave-fine', 256), pebble = cells(17, 26);
  const make = o => makeSurface({ size: 512, vertexColors: true, ...o });
  // Blocks of stone in rows, each of its own tone, wet and mossy in the joints
  const blocks = (rows, cols, low, high, joint) => (p, x, y) => {
    const j = floor(y * rows), u = x * cols + (j % 2) * 0.5, i = floor(u), a = u - i, b = y * rows - j, e = min(a, 1 - a) / cols, f = min(b, 1 - b) / rows, open = 1 - soft(0.003, 0.012, min(e, f) + (lump(x, y) - 0.5) * 0.008), id = ((i % cols * 7 + j * 13) % 11) / 11, g = grit(x, y), wet = soft(0.5, 0.75, run(x, y)), moss = soft(0.52, 0.72, lump(y, x)) * 0.55;
    p.color = blend(blend(blend(low, high, id * 0.5 + cloud(x, y) * 0.35 + g * 0.2), [0.27, 0.3, 0.2], moss), [0.13, 0.13, 0.12], open * 0.8).map(v => v * (1 - wet * 0.22)); p.height = (1 - open) * 0.012 + id * 0.004 + g * 0.004; p.rough = clamp(0.88 - wet * 0.2 + g * 0.08);
  };
  const ashlar = make({ metres: 2, size: 1024, close: 0.9, paint: blocks(6, 3, [0.36, 0.355, 0.345], [0.56, 0.545, 0.52]) });
  const flags = make({ metres: 2.4, sharp: 16, paint: blocks(3, 3, [0.36, 0.35, 0.33], [0.54, 0.52, 0.48]) });
  const slate = make({ metres: 1.4, close: 0.6, paint(p, x, y) { const n = 7, j = floor(y * n), u = x * n + (j % 2) * 0.5, i = floor(u), a = u - i, b = y * n - j, id = ((i % n * 5 + j * 9) % 13) / 13, edge = 1 - soft(0.02, 0.07, min(a, 1 - a)), low = soft(0.12, 0, b); p.color = blend([0.17, 0.185, 0.21], [0.33, 0.34, 0.37], id * 0.7 + grit(x, y) * 0.3).map(v => v * (1 - 0.6 * max(edge, low))); p.height = b * 0.012 + id * 0.003 - edge * 0.006; p.rough = 0.5 + id * 0.2; } });
  const stone = make({ metres: 1.5, close: 1, paint(p, x, y) { const c = cloud(x, y), g = grit(x, y), wet = soft(0.45, 0.75, run(x, y)), moss = soft(0.56, 0.72, lump(y, x)); p.color = blend(blend([0.47, 0.465, 0.45], [0.72, 0.705, 0.67], c * 0.6 + g * 0.4), [0.38, 0.42, 0.25], moss * 0.65).map(v => v * (1 - wet * 0.35)); p.height = c * 0.014 + g * 0.004; p.rough = 0.88; } });
  const gravel = spotted(makeSurface({ metres: 1.5, close: 0.7, size: 1024, sharp: 16, paint(p, x, y) { const a = pebble(x, y), k = 1 - soft(0.32, 0.62, a.near), g = grit(x, y); p.color = blend([0.2, 0.19, 0.18], blend([0.42, 0.41, 0.4], [0.62, 0.6, 0.57], a.id), k).map(v => v * (0.85 + g * 0.25)); p.height = k * 0.012 + g * 0.0015; p.rough = 0.84 + g * 0.1; } }), { spots: 0.2, size: 5, edge: 1 });
  const plain = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), shine = (...c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) });
  const blades = canvasTexture(256, 128, (g, w, h) => { const rnd = dice(3); for (let i = 0; i < 64; i++) { const x = rnd() * w, l = rnd.of(0.35, 1) * h, b = rnd.of(-26, 26), k = rnd.of(140, 255), t = rnd.of(2, 4.4); g.fillStyle = `rgb(${k | 0},${k | 0},${k * 0.85 | 0})`; g.beginPath(); g.moveTo(x - t, h); g.quadraticCurveTo(x - t * 0.5 + b * 0.3, h - l * 0.6, x + b, h - l); g.quadraticCurveTo(x + t * 0.7 + b * 0.3, h - l * 0.6, x + t, h); g.fill(); } });
  // Glass in lead: pieces of a few deep colours, lit from behind
  const glass = canvasTexture(256, 512, (g, w, h) => { const rnd = dice(12), hues = ['#c2571c', '#e0a030', '#8e1f1a', '#2b4f8c', '#356b46', '#d9b566']; g.fillStyle = '#e0a030'; g.fillRect(0, 0, w, h); for (let j = 0; j < 12; j++) for (let i = 0; i < 6; i++) { g.fillStyle = rnd.pick(hues); g.globalAlpha = rnd.of(0.55, 1); g.fillRect(i * w / 6, j * h / 12, w / 6, h / 12); } g.globalAlpha = 1; g.fillStyle = '#ffe3a0'; g.beginPath(); g.ellipse(w / 2, h * 0.42, w * 0.2, h * 0.19, 0, 0, 7); g.fill(); g.strokeStyle = '#080604'; g.lineWidth = 7; g.stroke(); for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(i * w / 6, 0); g.lineTo(i * w / 6, h); g.stroke(); } for (let j = 0; j <= 12; j++) { g.beginPath(); g.moveTo(0, j * h / 12); g.lineTo(w, j * h / 12); g.stroke(); } });
  const words = canvasTexture(1024, 512, (g, w, h) => { g.fillStyle = '#fff'; g.textAlign = 'center'; const names = ['A. MORROW', 'E. HOLLIS', 'J. WARDEN', 'M. ASHBY', 'T. CROWE', 'R. ELDER', 'L. FENWICK', 'S. GRAVES']; names.forEach((n, i) => { const x = (i % 4 + 0.5) * w / 4, y = floor(i / 4) * h / 2; g.font = '600 40px Georgia, serif'; g.fillText(n, x, y + 96, 225); g.font = '32px Georgia, serif'; g.fillText(`${1781 + i * 13} – ${1840 + i * 11}`, x, y + 150, 210); g.font = 'italic 26px Georgia, serif'; g.fillText('rest in peace', x, y + 205, 210); g.fillRect(x - 50, y + 36, 100, 4); }); });
  const m = {
    grass: spotted(photo('grass', { tone: [0.33, 0.35, 0.2], sharp: 16, close: 0.4 }), { spots: 0.34, size: 7 }), litter: spotted(photo('leaves', { metres: 2.4, tone: [0.36, 0.26, 0.15], sharp: 16, close: 0.4 }), { spots: 0.2, size: 4, edge: 1.3 }), gravel, earth: spotted(photo('mud', { tone: [0.2, 0.145, 0.1], sharp: 16, close: 0.6 }), { spots: 0.15, edge: 0.8 }), earth2: photo('mud', { vertexColors: true, tone: [0.24, 0.175, 0.125], close: 0.6 }),
    ashlar, flags, slate, stone, beam: photo('timber', { metres: 0.8, vertexColors: true, tone: [0.65, 0.56, 0.45], close: 0.5, along: [0.12, 1], roughness: 1.4 }), bark: photo('bark', { metres: 1.1, vertexColors: true, tone: [0.34, 0.29, 0.25], close: 0.5 }), needle: twigs('pine'),
    blade: evenly(new THREE.MeshStandardMaterial({ map: blades, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.95 })),
    iron: plain({ color: '#1c1e21', metalness: 0.5, roughness: 0.55 }), bronze: plain({ metalness: 0.7, roughness: 0.5 }), cloth: plain({ roughness: 0.95 }), wax: plain({ color: '#d9cdb0', roughness: 0.5 }), glass: plain({ roughness: 0.15 }), flame: shine(14, 6.4, 1.8),
    stained: new THREE.MeshBasicMaterial({ map: glass, color: new THREE.Color(2.4, 1.9, 1.5) }), sign: plain({ map: words, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.9 })
  };
  const { at: [cx, cz], w, d, high, thick: t } = CHAPEL;
  return sheltered(m, [...DOORS.map(roomOf), [cx - w / 2 + t, cz - d / 2 + t, cx + w / 2 - t, cz + d / 2 - t, high + 3.4]], 0.72);
}

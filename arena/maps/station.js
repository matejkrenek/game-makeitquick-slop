// Map of the zombie mode: the last petrol station before the woods, 44 x 32 m, when the sun goes down. A roof with pumps in the middle, a shop and a workshop one can run through, a road with wrecks along the south.
// They come out of two trailers that close the road and out of the wood, where the fence is torn
import * as THREE from 'three';
import { createMotes, makeSurface, pace, rough, tiled } from 'engine';
import { photo } from '../../duel/maps/surfaces/photo.js';
import { carPaint, carShape } from '../../duel/maps/cars.js';
import { blend, canvasTexture, createKit, dice, lamp, layer, many, sheltered, sky, soft, spotted, sunlight, upright } from '../../duel/maps/large/kit.js';
import { frame, wall } from '../../duel/maps/large/build.js';
import { tree, twigs } from '../../duel/maps/large/trees.js';
import { ROOM, above, bar, barrel, darkRoom, doorGate, edges, flicker, pipe, roomOf, signals, stands } from './things.js';

const X = 22, Z = 16, { PI, sin, cos, abs, min, max, hypot, floor } = Math;
const SUN = [-0.78, 0.36, 0.5], HAZE = '#4d3230', RED = '#a3271d', WHITE = '#cfc9bb', STEEL = '#aeb2b2';
const HOUSE = { x0: -12, mid: 4, x1: 14, z0: -13, z1: -5, high: 3.4, t: 0.3 }, ROOF = { at: [-3, 2.2], w: 17, d: 8.4, y: 4.5 }, ROAD = [7.4, 13.6];
const TRAILERS = [{ at: [-X, 10.5], turn: PI / 2, side: 1 }, { at: [X, 10.5], turn: -PI / 2, side: 1 }];
const WOODS = [{ at: [-X, -6.5], turn: PI / 2, side: -1 }, { at: [X, -8], turn: -PI / 2, side: 1 }, { at: [-16.5, -Z], turn: 0, side: 1 }, { at: [17, -Z], turn: 0, side: -1 }, { at: [2, Z], turn: PI, side: 1 }];
const DOORS = [...TRAILERS, ...WOODS], gates = DOORS.map(doorGate);
const PINES = [[-18.8, -12.2], [18.6, -4.6], [-19.6, 3.4], [-12.4, 14.9]], FIRES = [[-14.6, 5.4], [16.4, 6.6]];
const paved = (x, z) => max(1.25 - max(0, ROAD[0] - z, z - ROAD[1]) * 0.9, 1.25 - max(0, abs(x + 1) - 14.5, z - 8, -5.5 - z) * 0.8);

export default {
  area: { min: [-X - ROOM.deep - 0.6, -Z - ROOM.deep - 0.6], max: [X + ROOM.deep + 0.6, Z + ROOM.deep + 0.6] }, start: [-3, 6.2], yaw: 0, gates, air: 12,
  light: [4, 1.8, 6.4],
  show: { at: [-10.4, 6.6], yaw: 0.42, eye: [-11.42, 1.35, 9.7], look: [-11.35, 1.3, 6.6], fov: 42 },
  room: 'yard', ground: 'grass',
  floors: [
    { ground: 'asphalt', min: [-X, ROAD[0] - 0.6], max: [X, ROAD[1] + 0.6] }, { ground: 'asphalt', min: [-16, -5], max: [14, 8] }, { ground: 'concrete', min: [ROOF.at[0] - ROOF.w / 2, ROOF.at[1] - ROOF.d / 2], max: [ROOF.at[0] + ROOF.w / 2, ROOF.at[1] + ROOF.d / 2] },
    { ground: 'tile', min: [HOUSE.x0, HOUSE.z0], max: [HOUSE.mid, HOUSE.z1] }, { ground: 'concrete', min: [HOUSE.mid, HOUSE.z0], max: [HOUSE.x1, HOUSE.z1] }, { ground: 'puddle', at: [7.4, 4.8], r: [1.4, 0.9] },
    ...TRAILERS.map(roomOf).map(([a, b, c, d]) => ({ ground: 'wood', min: [a, b], max: [c, d] })), ...WOODS.map(roomOf).map(([a, b, c, d]) => ({ ground: 'leaves', min: [a, b], max: [c, d] }))
  ],
  look: { exposure: 1.12, bloom: 0.12, aoReach: [0.55, 0.02], air: { beams: 0.36, lamps: 0.5, thick: 0.0032, low: 0.08, reach: 34, tint: '#ffe0c8' } },
  surfaces: createMaterials, build
};

async function build(stage, base, m) {
  const rest = pace(), { scene } = stage;
  for (const kind of ['sedan', 'van', 'hatch']) { carShape(kind); await rest(); }   // the longest part, they are kept
  Object.assign(m, { wine: carPaint(carShape('sedan'), '#4a1416', { metallic: 0.25 }), cream: carPaint(carShape('van'), '#b7ab8d', { metallic: 0 }), blue: carPaint(carShape('hatch'), '#2b4358', { metallic: 0.3 }) });
  const kit = createKit(stage, m, base, { quiet: ['tiles', 'slab'] }), rnd = dice(505);
  // ---- Ground
  kit.ground(2 * X + 9, 2 * Z + 9, 'concrete');
  scene.add(
    layer(m.grass, [-48, -44, 48, 44], () => 1, 0, 4),
    layer(m.litter, [-X - 4, -Z - 4, X + 4, Z + 4], (x, z) => max(0.95 - 0.26 * min(X - abs(x), Z - abs(z)), ...PINES.map(([u, v]) => 1 - hypot(x - u, z - v) / 4)), 0.003),
    layer(m.gravel, [-X, -Z, X, Z], (x, z) => 1.5 - max(0, abs(x) - 17.5, -14.8 - z, z - 14.6) * 0.8 - (sin(x * 0.5) * sin(z * 0.6) + 1) * 0.42, 0.005),
    layer(m.asphalt, [-X - 14, -Z, X + 14, Z], paved, 0.008),
    layer(m.oil, [-14, -5, 14, 8], (x, z) => max(...[[-7.4, 2.3, 1.2], [1.6, 2.2, 1.3], [7.4, 4.8, 1.7], [-1.8, 4.6, 0.7], [9, -3.4, 1.1]].map(([u, v, r]) => 1.1 - 0.7 * hypot(x - u, z - v) / r)), 0.012, 0.3)
  );
  for (let x = -20; x < 21; x += 4) kit.box('paint', 1.9, 0.004, 0.13, [x, 0.01, 10.5], { edge: 0, tint: '#c4bfae' }); for (const z of [ROAD[0] + 0.3, ROAD[1] - 0.3]) kit.box('paint', 2 * X, 0.004, 0.11, [0, 0.01, z], { edge: 0, tint: '#c4bfae' });
  await rest();
  border(kit);
  for (const [i, d] of TRAILERS.entries()) trailer(kit, d, i);
  for (const d of WOODS) thicket(kit, d, rnd);
  await rest();
  pumps(kit); await rest();
  house(kit); await rest();
  shop(kit, rnd); workshop(kit, rnd); await rest();
  // ---- Wrecks on the road and what else stands around
  car(kit, 'sedan', 'wine', [-9.2, 11.2], 1.15); car(kit, 'van', 'cream', [-15.8, -1.4], 0.35); await rest(); car(kit, 'hatch', 'blue', [1.4, 5.1], PI / 2);
  kit.within([10.6, 0, 10.4], 0, () => tanker(kit));
  kit.within([17.4, 0, 2.2], 0, () => totem(kit));
  for (const [x, z] of FIRES) kit.within([x, 0, z], 0, () => { barrel(kit, '#6b3a26', { open: true }); kit.put('fire', new THREE.CylinderGeometry(0.25, 0.25, 0.02, 14), [0, 0.8, 0], { uv: 'own' }); });
  for (const [x, z, t] of [[-3.2, 9.6, 0], [4.6, 12.9, 0], [-16.6, 8.6, PI / 2], [18, 12.4, PI / 2]]) kit.within([x, 0, z], t, () => barrier(kit));
  kit.within([-9.6, 0, -14.6], 0, () => dumpster(kit, '#33553f')); kit.within([8.4, 0, -13.65], 0, () => { barrel(kit, '#2f5670'); kit.within([0.64, 0, 0.02], 1, () => barrel(kit, '#84681f')); });
  kit.within([-13.2, 0, -9.6], PI / 2, () => icebox(kit)); kit.within([12.6, 0, 1.2], 0, () => picnic(kit)); kit.within([-18.6, 0, 7.2], 0, () => tyres(kit, 4)); kit.within([15.6, 0, -11.4], 0, () => tyres(kit, 5)); kit.within([15.55, 0, -10.6], 0, () => tyres(kit, 3)); kit.within([-10.6, 0, -4.2], 0, () => gasCage(kit)); kit.within([18.6, 0, -12.2], 0, () => tank(kit));
  await rest();
  // ---- Trees
  const GREEN = ['#42563a', '#4c6041', '#384c34'], pine = (high, wide, n, i, far = false) => tree(kit, { names: { bark: 'bark', leaves: 'needle' }, high, thick: 0.22, from: far ? 0.1 : 0.3, wide, n, tints: GREEN, seed: 200 + i, kind: 'pine', far, hit: far ? null : 'wood' });
  for (const [i, [x, z]] of PINES.entries()) { kit.within([x, 0, z], i, () => pine(11 + i, 2.6, 80, i)); stands(kit, 0.4, 5, 0.4, [x, 0, z], 'wood'); }
  for (let i = 0; i < 96; i++) {
    const a = i / 96 * 2 * PI, deep = i % 3, k = 1 / max(abs(cos(a)) / (X + 4.8 + deep * 4), abs(sin(a)) / (Z + 4.8 + deep * 4)), x = cos(a) * k + rnd(), z = sin(a) * k + rnd();
    if (abs(z - 10.5) < 3.6 && deep < 1) continue;
    kit.within([x, 0, z], rnd() * 6, () => pine(rnd.of(10, 16), rnd.of(2.2, 3.1), 60, i + 9, true));
    if (!(i % 8)) await rest();
  }
  await kit.finish();
  await rest();
  // ---- Grass in the cracks and along the fence
  const spots = [], busy = (x, z) => x > HOUSE.x0 - 0.1 && x < HOUSE.x1 + 0.1 && z > HOUSE.z0 - 0.1 && z < HOUSE.z1 + 0.1 || stage.person.walls.some(b => b.min.y < 0.3 && x > b.min.x - 0.05 && x < b.max.x + 0.05 && z > b.min.z - 0.05 && z < b.max.z + 0.05);
  for (let i = 0; i < 9000 && spots.length < 2600; i++) { const x = rnd.of(-X, X), z = rnd.of(-Z, Z), clump = sin(x * 0.8 + 2 * sin(z * 0.5)) * sin(z * 0.9 + 1.4 * sin(x * 0.6)); if (rnd() < 0.5 + 0.5 * clump && paved(x, z) < 0.45 && !busy(x, z)) spots.push([x, z]); }
  many(scene, tuft(), m.blade, spots.length, (o, i) => { o.position.set(spots[i][0], 0, spots[i][1]); o.rotation.y = i * 2.4; o.scale.set(1, 0.7 + (i * 7 % 10) * 0.12, 1); }, { color: i => ['#8f8a4c', '#a0935a', '#77793f', '#b39f68'][i % 4] });
  await rest();

  // ---- Light: the last sun through the trees, lamps under the roof, fires
  const sun = sunlight(scene, '#ff8a4e', 6.2, SUN, [X + 1, Z + 1], { high: 6 });
  scene.add(new THREE.HemisphereLight('#8f96bd', '#54483c', 0.9));
  const at = (x, y, z) => new THREE.Vector3(x, y, z), roof = [lamp(scene, at(-7.4, 3.9, 2.2), '#dff0ff', 30, 9.5), lamp(scene, at(1.4, 3.9, 2.2), '#dff0ff', 30, 9.5)];
  lamp(scene, at(-7, 2.9, -9), '#e6f6ec', 20, 8.5); lamp(scene, at(0.6, 2.9, -9), '#e6f6ec', 16, 7.5); lamp(scene, at(9, 2.9, -8.8), '#ffd091', 20, 8.5); lamp(scene, at(17.4, 4.4, 3.4), '#ff4a30', 14, 8);
  const fires = FIRES.map(([x, z]) => lamp(scene, at(x, 1.35, z), '#ff7a2a', 13, 7.5)), full = fires.map(l => l.intensity), poor = flicker([roof[1]], { seed: 3, glow: m.panel2 });
  scene.fog = new THREE.FogExp2(HAZE, 0.011);
  scene.environmentIntensity = 0.95;
  scene.add(sky({ low: [0.74, 0.29, 0.13], high: [0.05, 0.075, 0.2], sun: [1.7, 0.62, 0.22], way: SUN, disc: 0.9992, clouds: 0.72, cloud: [0.26, 0.13, 0.15] }));
  const warn = signals(scene, DOORS.map((d, i) => ({ at: [d.at[0] + 0.35 * sin(d.turn) + 1.2 * cos(d.turn), i < 2 ? 2.6 : 1.86, d.at[1] + 0.35 * cos(d.turn) - 1.2 * sin(d.turn)], shape: new THREE.SphereGeometry(0.075, 12, 8), gate: gates[i] })));
  for (const [x, z] of FIRES) flame(scene, m.flames, x, z);
  const motes = createMotes(scene, { sun, count: 700, box: [15, 5, 15], size: 0.0065, color: [1, 0.6, 0.35], drift: [0.16, 0.01, -0.06], power: 1.3 });
  let time = 0;
  return { surround: kit.surround, update(dt) { time += dt; m.flames.uniforms.time.value = time; motes.update(dt); warn.update(dt); poor(dt); fires.forEach((l, i) => { l.intensity = full[i] * (0.82 + 0.1 * sin(time * 11 + i * 2) + 0.08 * sin(time * 27 + i)); }); } };
}

// ---- What closes it ----
function border(kit) {
  edges(kit, X, Z);
  for (const [z, turn, half] of [[-Z, false, X], [Z, false, X], [-X, true, Z], [X, true, Z]]) {
    const holes = DOORS.filter(d => abs(d.at[turn ? 0 : 1] - z) < 0.01).map(d => ({ at: d.at[turn ? 1 : 0], w: 1.9 })).sort((a, b) => a.at - b.at), at = (u, y) => turn ? [z, y, u] : [u, y, z], size = (w, h, d) => turn ? [d, h, w] : [w, h, d];
    const edge = [-half, ...holes.flatMap(h => [h.at - h.w / 2, h.at + h.w / 2]), half];
    for (let i = 0; i < edge.length; i += 2) {
      const a = edge[i], b = edge[i + 1], w = b - a, g = new THREE.PlaneGeometry(w, 2.3), uv = g.attributes.uv;
      for (let k = 0; k < 4; k++) uv.setXY(k, uv.getX(k) * w, uv.getY(k) * 2.3);
      kit.put('fence', g, at((a + b) / 2, 1.2), { uv: 'own', turn: turn ? PI / 2 : 0, tint: '#8d8f8c' });
      const n = max(1, Math.round(w / 2.6)); for (let k = 0; k <= n; k++) { const [x, , v] = at(a + w * k / n, 0); kit.put('steel', new THREE.CylinderGeometry(0.035, 0.035, 2.5, 8), [x, 1.25, v], { tint: '#84878a', hit: 'metal' }); }
      kit.box('steel', ...size(w, 0.04, 0.04), at((a + b) / 2, 2.36), { edge: 0, tint: '#84878a' });
      kit.solid(...size(w, 5, 0.3), at((a + b) / 2, 0), 'metal', { shot: false });
    }
  }
}
// The box of a lorry across the road, open to the yard
function trailer(kit, d, i) {
  darkRoom(kit, d, 'ply', { thick: 0.3, surface: 'wood', tint: '#3d342b' });
  kit.within([d.at[0], 0, d.at[1]], d.turn, () => {
    const W = ROOM.wide + 0.7, H = 3.1, tint = i ? '#7d3b2c' : '#8e8a80';
    for (const s of [-1, 1]) { kit.block('sheet', (W - 1.9) / 2, H, 0.12, [s * (0.95 + (W - 1.9) / 4), 0, 0.06], 'metal', { tint, edge: 0.01 }); kit.box('steel', 0.1, 2.5, 0.16, [s * 0.97, 0, 0.08], { tint: '#6b6f70', hit: 'metal' }); kit.box('steel', 0.14, H + 0.1, 0.2, [s * W / 2, 0, 0.05], { tint: '#6b6f70' }); kit.box('sheet', 0.1, H, ROOM.deep + 0.5, [s * W / 2, 0, -ROOM.deep / 2 - 0.2], { tint, hit: 'metal' }); }
    kit.block('sheet', 1.9, H - 2.45, 0.12, [0, 2.45, 0.06], 'metal', { tint, edge: 0.01 }); kit.box('steel', W + 0.2, 0.14, 0.2, [0, H, 0.05], { tint: '#6b6f70', hit: 'metal' }); kit.box('sheet', W, 0.08, ROOM.deep + 0.5, [0, H, -ROOM.deep / 2 - 0.2], { tint, hit: 'metal' });
    kit.put('sign', board(5 + i, 1.5, 0.3), [-1.78, 1.9, 0.126], { uv: 'own', tint: i ? '#e2d6b8' : '#7d2a20' }); kit.put('sign', board(5 + i, 1.5, 0.3), [1.78, 1.9, 0.126], { uv: 'own', tint: i ? '#e2d6b8' : '#7d2a20' }); kit.box('stripes', W, 0.14, 0.02, [0, 0.35, 0.125], { edge: 0 });
  });
}
// A hole in the fence with bushes behind it, so thick that nobody sees who waits there
function thicket(kit, d, rnd) {
  const { wide: W, deep: D } = ROOM, LEAF = ['#3d4a2a', '#4a5630', '#5a5a34', '#34402a'];
  kit.within([d.at[0], 0, d.at[1]], d.turn, () => {
    for (const s of [-1, 1]) kit.solid(0.3, 5, D, [s * (W / 2 + 0.15), 0, -D / 2 - 0.15], 'wood', { shot: false }); kit.solid(W + 0.6, 5, 0.3, [0, 0, -D - 0.3], 'wood', { shot: false });
    const bush = (x, z, high, wide, n) => kit.within([x, 0, z], rnd() * 6, () => tree(kit, { names: { bark: 'bark', leaves: 'leaf' }, high, thick: 0.04, from: 0.02, wide, n, size: 0.85, tints: LEAF, seed: floor(rnd() * 900), boughs: 2 }));
    for (const s of [-1, 1]) { bush(s * 1.75, -0.4, 2.3, 0.75, 46); bush(s * 2.6, -0.5, 2.6, 0.8, 40); bush(s * 2.8, -1.8, 2.8, 0.9, 40); }
    for (const x of [-1.8, -0.6, 0.6, 1.8]) bush(x, -D - 0.55, 2.9, 0.95, 44);
    // The torn net, bent to the side
    for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(0.7, 2.1, 5, 6), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const k = p.getX(i) / 0.7 + 0.5; p.setZ(i, 0.45 * k * k); uv.setXY(i, uv.getX(i) * 0.8, uv.getY(i) * 2.1); } kit.put('fence', g, [s * 0.72, 1.1, 0.02], { uv: 'own', turn: s > 0 ? PI : 0, tint: '#8d8f8c' }); }
  });
}

// ---- The roof with the pumps ----
function pumps(kit) {
  const { at: [cx, cz], w: W, d: D, y: H } = ROOF;
  above(kit, [cx - W / 2, cz - D / 2, cx + W / 2, cz + D / 2], H - 0.04);
  kit.within([cx, 0, cz], 0, () => {
    kit.box('slab', W, 0.016, D, [0, 0.004, 0], { edge: 0 });
    kit.box('render', W, 0.55, D, [0, H, 0], { tint: WHITE, edge: 0.02, hit: 'metal' }); kit.box('steel', W - 0.1, 0.03, D - 0.1, [0, H - 0.02, 0], { tint: '#c2c4bf', edge: 0 }); for (let x = -8; x <= 8; x += 1) kit.box('steel', 0.03, 0.014, D - 0.1, [x, H - 0.034, 0], { tint: '#6f7371', edge: 0 }); kit.box('steel', W + 0.06, 0.2, D + 0.06, [0, H + 0.1, 0], { tint: RED, edge: 0.01 });
    for (const s of [-1, 1]) { kit.put('sign', board(0, 4.2, 0.42), [0, H + 0.32, s * (D / 2 + 0.036)], { uv: 'own', tint: '#f3e9d2', turn: s > 0 ? 0 : PI }); }
    for (const x of [-4.4, 4.4]) for (const z of [-2.2, 0, 2.2]) { kit.box('steel', 1.3, 0.04, 0.5, [x, H - 0.04, z], { tint: '#d5d8d6' }); kit.box(x < 0 ? 'panel' : 'panel2', 1.15, 0.012, 0.36, [x, H - 0.052, z], { edge: 0, uv: 'own' }); }
    for (const x of [-4.4, 4.4]) {
      kit.box('concrete', 5.2, 0.13, 1.15, [x, 0, 0], { edge: 0.03, tint: '#b6b0a4', hit: 'concrete' }); for (const s of [-1, 1]) kit.box('stripes', 5.22, 0.06, 0.02, [x, 0.06, s * 0.575], { edge: 0 });
      for (const u of [-2.1, 2.1]) { kit.block('steel', 0.34, H, 0.34, [x + u, 0, 0], 'metal', { tint: WHITE, edge: 0.03 }); kit.box('steel', 0.36, 0.5, 0.36, [x + u, 1.1, 0], { tint: RED, edge: 0.02 }); }
      for (const u of [-0.85, 0.85]) kit.within([x + u, 0.12, 0], 0, () => pump(kit));
    }
  });
}
function pump(kit) {
  kit.box('steel', 0.72, 1.62, 0.46, [0, 0, 0], { tint: WHITE, edge: 0.04, hit: 'metal' }); kit.box('steel', 0.74, 0.62, 0.48, [0, 0.06, 0], { tint: RED, edge: 0.03, hit: 'metal' }); stands(kit, 0.74, 1.62, 0.48, [0, 0, 0], 'metal');
  for (const s of [-1, 1]) kit.within([0, 0, 0], s > 0 ? 0 : PI, () => { kit.box('rubber', 0.52, 0.34, 0.012, [0, 1.12, 0.232], { tint: '#121414', edge: 0 }); kit.put('sign', board(4, 0.44, 0.15), [0, 1.31, 0.243], { uv: 'own', tint: '#ffb02e' }); kit.put('sign', board(4, 0.44, 0.15), [0, 1.19, 0.243], { uv: 'own', tint: '#ffb02e' }); kit.box('rubber', 0.12, 0.3, 0.08, [0.22, 0.74, 0.25], { tint: '#1b1d1e', edge: 0.02 }); });
  kit.put('rubber', pipe([[0.36, 1.35, 0.1], [0.52, 1.1, 0.16], [0.5, 0.25, 0.24], [0.36, 0.2, 0.28], [0.26, 0.76, 0.3]], 0.016, 6), [0, 0, 0], { tint: '#17191a' });
}

// ---- The house: a shop and a workshop ----
function house(kit) {
  const { x0, mid, x1, z0, z1, high: H, t: T } = HOUSE, tint = '#c9c1b0', walls = [
    { x0, x1: mid, z: z1, holes: [{ at: -4, w: 2.2, y1: 2.5 }, { at: -8.6, w: 4.2, y0: 0.65, y1: 2.5, pane: true }, { at: 0.6, w: 4.2, y0: 0.65, y1: 2.5, pane: true }] }, { x0: mid, x1, z: z1, holes: [{ at: 6.6, w: 3.2, y1: 2.75 }, { at: 11.2, w: 3.2, y1: 2.75 }] },
    { x0, x1: mid, z: z0, holes: [{ at: -1.2, w: 1.8, y1: 2.3 }] }, { x0: mid, x1, z: z0, holes: [{ at: 11.8, w: 1.8, y1: 2.3 }] },
    { x0: z0, x1: z1, z: x0, turn: true, holes: [{ at: -7.4, w: 1.8, y1: 2.3 }] }, { x0: z0, x1: z1, z: mid, turn: true, holes: [{ at: -7.2, w: 1.8, y1: 2.3 }] }, { x0: z0, x1: z1, z: x1, turn: true, holes: [{ at: -9.6, w: 1.8, y1: 2.3 }] }
  ];
  for (const w of walls) {
    const grow = w.turn ? -T / 2 : T / 2, at = (u, y, off = 0) => w.turn ? [w.z + off, y, u] : [u, y, w.z + off], size = (a, b, c) => w.turn ? [c, b, a] : [a, b, c];
    wall(kit, 'render', { ...w, x0: w.x0 - (w.x0 === mid ? 0 : grow), x1: w.x1 + (w.x1 === mid ? 0 : grow), high: H, thick: T, tint });
    for (const h of w.holes) {
      frame(kit, 'steel', { ...h, y0: h.y0 ?? 0, z: w.z, thick: T, turn: w.turn, wide: 0.08, tint: h.y1 > 2.6 ? '#7a7f80' : '#5a6163', hit: 'metal' });
      if (h.pane) { const n = 3, q = (h.w - 0.16) / n; for (let i = 0; i < n; i++) { const u = h.at - (h.w - 0.16) / 2 + (i + 0.5) * q; if (h.at < 0 && i === 1) kit.solid(q, 1.7, 0.1, [u, h.y0 + 0.06, w.z], 'metal', { shot: false }); else kit.pane('pane', q - 0.05, h.y1 - h.y0 - 0.16, 0.012, [u, h.y0 + 0.06, w.z]); if (i) kit.box('steel', 0.06, h.y1 - h.y0, 0.1, [h.at - (h.w - 0.16) / 2 + i * q, h.y0, w.z], { tint: '#5a6163', hit: 'metal' }); } }
      if (h.y1 > 2.6) { kit.box('steel', h.w, 0.34, 0.34, [h.at, h.y1, w.z - 0.3], { tint: '#7a7f80', edge: 0.05, hit: 'metal' }); for (let i = 0; i < 5; i++) kit.box('steel', h.w - 0.16, 0.08, 0.03, [h.at, h.y1 - 0.09 * (i + 1), w.z - 0.05], { tint: '#8d9293', edge: 0.006, hit: 'metal' }); }
    }
    // A red stripe outside, dirt at the foot
    if (w.z !== mid) { const out = (w.z === z1 || w.z === x1 ? 1 : -1) * (T / 2 + 0.008); kit.box('steel', ...size(w.x1 - w.x0 + T, 0.26, 0.016), at((w.x0 + w.x1) / 2, 2.86, out), { tint: RED, edge: 0 }); }
  }
  // Roof, with an edge around it
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0 + 0.7, D = z1 - z0 + 0.7;
  kit.box('panels', x1 - x0, 0.1, z1 - z0, [cx, H - 0.1, cz], { edge: 0 }); kit.box('concrete', W, 0.2, D, [cx, H, cz], { edge: 0.02, tint: '#6d6860' }); kit.solid(W, 0.3, D, [cx, H - 0.1, cz], 'concrete', { walk: false }); above(kit, [cx - W / 2, cz - D / 2, cx + W / 2, cz + D / 2], H - 0.1);
  for (const s of [-1, 1]) { kit.box('render', W, 0.45, 0.2, [cx, H, cz + s * (D / 2 - 0.1)], { tint: WHITE, edge: 0.02 }); kit.box('render', 0.2, 0.45, D, [cx + s * (W / 2 - 0.1), H, cz], { tint: WHITE, edge: 0.02 }); }
  kit.box('steel', 5.4, 0.95, 0.18, [-4, H + 0.35, z1 + 0.4], { tint: RED, edge: 0.03 }); kit.put('neon', board(1, 5, 0.72), [-4, H + 0.83, z1 + 0.496], { uv: 'own' }); kit.put('sign', board(2, 5.6, 0.56), [8.9, 3.02 + 0.55, z1 + 0.36], { uv: 'own', tint: '#7d2a20' });
  kit.box('steel', 1.6, 0.8, 1.2, [-8, H + 0.2, -10], { tint: '#8c9192', edge: 0.04 }); kit.put('steel', new THREE.CylinderGeometry(0.12, 0.12, 1.3, 12), [10, H + 0.8, -11], { tint: '#6b5a4c' });
  kit.put('tiles', new THREE.PlaneGeometry(mid - x0, z1 - z0).rotateX(-PI / 2), [(x0 + mid) / 2, 0.02, cz]); kit.box('slab', x1 - mid, 0.02, z1 - z0, [(mid + x1) / 2, 0, cz], { edge: 0, tint: '#8d8a84' });
  for (const [x, z] of [[-7, -9], [0.6, -9], [-7, -6.6], [0.6, -11.6], [9, -8.8]]) { kit.box('steel', 1.4, 0.05, 0.3, [x, H - 0.15, z], { tint: '#d5d8d6' }); kit.box('panel', 1.3, 0.012, 0.22, [x, H - 0.162, z], { edge: 0, uv: 'own' }); }
}
function shop(kit, rnd) {
  const GOODS = ['#a8321f', '#c98a1c', '#2f6a8c', '#3e7a45', '#c9c3b0', '#7a2f6b', '#d0b23a', '#8a4a2a'];
  // Shelves across the room, goods on both sides, a lot of it is on the floor
  for (const [x, z, w] of [[-9.3, -9.3, 2.9], [-9.3, -7.2, 2.9], [-0.7, -9.6, 2.7], [-4.7, -9.3, 2.4]]) kit.within([x, 0, z], 0, () => {
    const h = 1.5; kit.box('steel', w, h, 0.05, [0, 0, 0], { tint: '#c9ccc6', hit: 'metal' }); for (const s of [-1, 1]) kit.box('steel', 0.05, h + 0.04, 0.76, [s * w / 2, 0, 0], { tint: '#b3b7b2', hit: 'metal' });
    for (const y of [0.1, 0.55, 1.0]) for (const s of [-1, 1]) { kit.box('steel', w - 0.05, 0.03, 0.34, [0, y, s * 0.2], { tint: '#d6d8d2', edge: 0, hit: 'metal' }); for (let u = -w / 2 + 0.12; u < w / 2 - 0.1;) { const q = rnd.of(0.1, 0.24), tall = rnd.of(0.14, 0.34); if (rnd() < 0.66) kit.box('goods', q - 0.015, tall, rnd.of(0.12, 0.24), [u + q / 2, y + 0.03, s * rnd.of(0.18, 0.24)], { edge: 0, tint: rnd.pick(GOODS), hit: 'cardboard' }); u += q; } }
    stands(kit, w + 0.05, h, 0.76, [0, 0, 0], 'metal');
  });
  for (let i = 0; i < 40; i++) kit.box('goods', rnd.of(0.08, 0.2), rnd.of(0.04, 0.1), rnd.of(0.08, 0.2), [rnd.of(-11.6, 3.4), 0.02, rnd.of(-12.4, -5.6)], { edge: 0, turn: rnd() * 3, tint: rnd.pick(GOODS) });
  // Coolers along the back wall
  for (const [x, n] of [[-7.2, 5], [2.2, 3]]) kit.within([x, 0, HOUSE.z0 + 0.15 + 0.36], 0, () => { const w = n * 0.78; kit.block('steel', w, 2.1, 0.68, [0, 0, 0], 'metal', { tint: '#9aa0a0', edge: 0.02 }); for (let i = 0; i < n; i++) { const u = -w / 2 + (i + 0.5) * 0.78; kit.box('cooler', 0.68, 1.62, 0.012, [u, 0.24, 0.345], { edge: 0, uv: 'own' }); kit.box('steel', 0.03, 0.5, 0.04, [u + 0.3, 0.85, 0.365], { tint: '#dfe2e0' }); } });
  // The counter with a till
  kit.within([1.6, 0, -6.6], 0, () => { kit.block('ply', 2.6, 1.0, 0.6, [0, 0, 0], 'wood', { tint: '#8c6a4a', uv: 'grain', edge: 0.015 }); kit.box('steel', 2.7, 0.05, 0.7, [0, 1.0, 0], { tint: '#3a3d3e' }); kit.box('steel', 0.4, 0.2, 0.36, [0.4, 1.05, 0], { tint: '#2a2d2e', edge: 0.03 }); kit.put('steel', new THREE.BoxGeometry(0.32, 0.22, 0.02), [0.4, 1.36, 0.05], { turn: [-0.3, 0, 0], tint: '#1a1c1d' }); });
}
function workshop(kit, rnd) {
  // A lift with nothing on it, a bench, tools on the wall, tyres
  for (const x of [7.5, 10.3]) { kit.block('steel', 0.36, 2.9, 0.36, [x, 0, -9.2], 'metal', { tint: '#b7861d', edge: 0.03 }); kit.box('steel', 0.8, 0.04, 0.6, [x, 0.02, -9.2], { tint: '#7c5b17' }); for (const s of [-1, 1]) bar(kit, 'steel', [x, 1.7, -9.2], [x + (x < 9 ? 0.6 : -0.6), 1.7, -9.2 + s * 0.75], 0.05, { tint: '#b7861d', hit: 'metal' }); } kit.box('steel', 3.1, 0.16, 0.24, [8.9, 2.9, -9.2], { tint: '#b7861d', hit: 'metal' });
  kit.within([7.6, 0, -12.5], 0, () => { kit.box('ply', 3.6, 0.07, 0.7, [0, 0.86, 0], { tint: '#7d6248', uv: 'grain', hit: 'wood' }); for (const u of [-1.6, 0, 1.6]) kit.box('steel', 0.08, 0.86, 0.6, [u, 0, 0], { tint: '#4d5456', hit: 'metal' }); stands(kit, 3.6, 0.93, 0.7, [0, 0, 0], 'wood'); kit.box('steel', 0.5, 0.26, 0.24, [-1.1, 0.93, 0], { tint: RED, edge: 0.02 }); kit.box('steel', 0.22, 0.2, 0.16, [1.3, 0.93, 0.1], { tint: '#3d5a48', edge: 0.03 }); kit.box('ply', 3.2, 1.0, 0.03, [0, 1.3, -0.32], { tint: '#a08a6a', edge: 0 }); for (let i = 0; i < 13; i++) kit.box('steel', 0.03, rnd.of(0.2, 0.5), 0.02, [-1.4 + i * 0.23, 1.5, -0.29], { tint: rnd.pick(['#9aa0a1', '#5b6163', '#a3271d']), edge: 0.005 }); });
  kit.within([13.2, 0, -12.1], 0, () => tyres(kit, 5)); kit.within([13.25, 0, -6.1], 0, () => tyres(kit, 4)); kit.within([4.62, 0, -9.6], PI / 2, () => { kit.block('steel', 1.2, 1.1, 0.55, [0, 0, 0], 'metal', { tint: RED, edge: 0.025 }); for (let i = 0; i < 5; i++) { kit.box('steel', 1.1, 0.012, 0.01, [0, 0.2 + i * 0.18, 0.28], { tint: '#4a100c', edge: 0 }); kit.box('steel', 0.5, 0.02, 0.03, [0, 0.27 + i * 0.18, 0.285], { tint: '#c9ccc8', edge: 0 }); } });
  kit.within([13.1, 0, -7.9], 0, () => barrel(kit, '#2f5670'));
}

// ---- Things ----
function car(kit, kind, paint, [x, z], turn) {
  const c = carShape(kind);
  kit.within([x, 0, z], turn, () => { kit.shaped(paint, c.body, [0, 0, 0], 'metal', { high: c.high, levels: [0, 0.64, 1], rows: 10, uv: 'own' }); for (const [geo, name, u, v, w, t = 0] of c.parts) kit.put(name, geo, [u, v, w], { turn: t, uv: 'own', hit: name === 'tyre' ? 'rubber' : null }); });
}
function tyres(kit, n) { const ring = upright([[0, 0.19], [0.01, 0.29], [0.05, 0.325], [0.15, 0.325], [0.19, 0.29], [0.2, 0.19], [0.17, 0.18], [0.03, 0.18], [0, 0.19]], 28, 0.01); for (let i = 0; i < n; i++) kit.put('tyre', ring, [sin(i * 9.1) * 0.02, i * 0.205, sin(i * 5.3) * 0.02], { hit: 'rubber' }); stands(kit, 0.58, n * 0.205, 0.58, [0, 0, 0], 'rubber'); }
function tanker(kit) {
  const tint = '#b9b6ab', wheel = (x, z) => { kit.put('tyre', new THREE.CylinderGeometry(0.5, 0.5, 0.32, 26).rotateX(PI / 2), [x, 0.5, z], { hit: 'rubber' }); kit.put('steel', new THREE.CylinderGeometry(0.27, 0.27, 0.335, 18).rotateX(PI / 2), [x, 0.5, z], { tint: '#8e8a80' }); };
  kit.put('sheet', new THREE.CapsuleGeometry(1.12, 5.4, 6, 30).rotateZ(PI / 2), [1.6, 2.05, 0], { tint, hit: 'metal' }); kit.box('steel', 6.4, 0.24, 0.9, [1.4, 0.8, 0], { tint: '#33373a', hit: 'metal' }); for (const x of [-0.8, 1.6, 4.0]) { kit.put('steel', new THREE.TorusGeometry(1.135, 0.035, 6, 34).rotateY(PI / 2), [x, 2.05, 0], { tint: '#777a78' }); }
  for (const s of [-1, 1]) { kit.put('sheet', new THREE.CylinderGeometry(1.128, 1.128, 5.2, 24, 1, true, s > 0 ? -0.32 : PI - 0.32, 0.64).rotateX(0).rotateZ(PI / 2).rotateX(s > 0 ? PI / 2 : PI / 2), [1.6, 2.05, 0], { tint: RED }); kit.put('sign', board(3, 3.4, 0.5), [1.6, 2.05, s * 1.14], { uv: 'own', turn: s > 0 ? 0 : PI, tint: '#f1ead8' }); }
  kit.box('steel', 0.9, 0.12, 0.6, [1.6, 3.14, 0], { tint: '#8d8f8c' }); for (const x of [2.6, 3.8]) for (const z of [-0.95, 0.95]) wheel(x, z); for (const z of [-0.95, 0.95]) { wheel(-1.6, z); wheel(-3.9, z); }
  // The cab
  const cab = '#7a2c20'; kit.box('sheet', 1.9, 1.5, 2.3, [-3.4, 0.7, 0], { tint: cab, edge: 0.1, hit: 'metal' }); kit.box('sheet', 1.7, 1.1, 2.2, [-3.3, 2.1, 0], { tint: cab, edge: 0.14, hit: 'metal' }); kit.box('dark', 0.02, 0.72, 1.86, [-4.155, 2.25, 0], { edge: 0 }); for (const s of [-1, 1]) kit.box('dark', 0.95, 0.66, 0.02, [-3.4, 2.28, s * 1.105], { edge: 0 });
  kit.box('steel', 0.3, 0.45, 2.36, [-4.35, 0.42, 0], { tint: '#8e8f8c', edge: 0.05, hit: 'metal' }); kit.box('dark', 0.03, 0.55, 1.5, [-4.36, 1.1, 0]); for (const s of [-1, 1]) { kit.box('lens', 0.03, 0.18, 0.3, [-4.365, 1.15, s * 0.92]); kit.put('steel', new THREE.CylinderGeometry(0.08, 0.08, 2.4, 12), [-2.25, 2.3, s * 0.95], { tint: '#a9abaa', hit: 'metal' }); }
  stands(kit, 2.3, 9, 2.34, [-3.4, 0, 0], 'metal'); stands(kit, 7.6, 9, 2.26, [1.6, 0, 0], 'metal');   // so high that nobody gets on top of it
}
function totem(kit) {
  for (const x of [-0.75, 0.75]) kit.block('steel', 0.22, 7, 0.22, [x, 0, 0], 'metal', { tint: '#7f8485' }); kit.box('steel', 2.3, 2.0, 0.3, [0, 2.9, 0], { tint: '#2a2e30', edge: 0.03, hit: 'metal' }); kit.box('steel', 2.7, 1.5, 0.36, [0, 5.1, 0], { tint: RED, edge: 0.05, hit: 'metal' }); kit.box('concrete', 2.2, 0.16, 0.7, [0, 0, 0], { tint: '#9c968a', edge: 0.03 });
  for (const s of [-1, 1]) { const t = s > 0 ? 0 : PI; kit.put('neon', board(0, 2.5, 0.5), [0, 5.85, s * 0.19], { uv: 'own', turn: t }); for (let i = 0; i < 3; i++) kit.put('sign', board(4, 1.7, 0.5), [0, 4.5 - i * 0.6, s * 0.156], { uv: 'own', turn: t, tint: ['#ffb02e', '#ff6a2a', '#8fe06a'][i] }); }
}
function barrier(kit) { const side = [[-0.3, 0], [0.3, 0], [0.3, 0.09], [0.16, 0.34], [0.1, 0.92], [-0.1, 0.92], [-0.16, 0.34], [-0.3, 0.09]], s = new THREE.Shape(side.map(p => new THREE.Vector2(...p))); kit.put('concrete', new THREE.ExtrudeGeometry(s, { depth: 2.36, bevelEnabled: false }).translate(0, 0, -1.18), [0, 0, 0], { turn: PI / 2, tint: '#a7a196', hit: 'concrete' }); for (const z of [-1, 1]) kit.put('stripes', new THREE.PlaneGeometry(2.2, 0.14), [0, 0.74, z * 0.127], { turn: [z * -0.1, z > 0 ? 0 : PI, 0] }); stands(kit, 2.36, 0.34, 0.5, [0, 0, 0], 'concrete'); stands(kit, 2.36, 0.58, 0.26, [0, 0.34, 0], 'concrete'); }
function dumpster(kit, tint) { kit.box('sheet', 2.2, 1.1, 1.1, [0, 0.12, 0], { tint, edge: 0.03, hit: 'metal' }); kit.put('steel', new THREE.BoxGeometry(2.26, 0.06, 1.2), [0, 1.3, 0], { turn: [0.1, 0, 0], tint: '#22282a', hit: 'metal' }); for (const x of [-0.9, 0.9]) kit.box('steel', 0.12, 1.1, 0.06, [x, 0.12, 0.57], { tint, edge: 0.01 }); for (const x of [-0.9, 0.9]) for (const z of [-0.4, 0.4]) kit.put('rubber', new THREE.CylinderGeometry(0.07, 0.07, 0.05, 12).rotateX(PI / 2), [x, 0.07, z], { tint: '#191a1b' }); stands(kit, 2.24, 1.32, 1.16, [0, 0, 0], 'metal'); }
function icebox(kit) { kit.block('steel', 1.7, 1.55, 0.8, [0, 0, 0], 'metal', { tint: '#d3d7d6', edge: 0.03 }); kit.put('sign', board(7, 1.3, 0.5), [0, 1.2, 0.41], { uv: 'own', tint: '#1f5c8a' }); for (const x of [-0.42, 0.42]) { kit.box('steel', 0.76, 0.8, 0.02, [x, 0.15, 0.4], { tint: '#bcc2c1', edge: 0.008 }); kit.box('steel', 0.03, 0.3, 0.05, [x + 0.28, 0.4, 0.42], { tint: '#6b7072' }); } }
function gasCage(kit) { for (const x of [-0.7, 0.7]) for (const z of [-0.3, 0.3]) kit.box('steel', 0.04, 1.4, 0.04, [x, 0, z], { tint: STEEL, hit: 'metal' }); for (const y of [0.04, 1.38]) kit.box('steel', 1.44, 0.03, 0.64, [0, y, 0], { tint: STEEL, hit: 'metal' }); for (const x of [-0.45, 0, 0.45]) for (const y of [0.07, 0.72]) { kit.put('steel', upright([[0, 0], [0, 0.13], [0.03, 0.155], [0.4, 0.155], [0.48, 0.09], [0.5, 0.04], [0.56, 0.04], [0.56, 0]], 18, 0.008), [x, y, 0], { tint: y > 0.5 ? '#c76a1e' : '#8f9a9c', hit: 'metal' }); } stands(kit, 1.44, 1.42, 0.64, [0, 0, 0], 'metal'); }
function picnic(kit) { const o = { uv: 'grain', tint: '#8d765c', hit: 'wood' }; for (let i = 0; i < 4; i++) kit.box('ply', 1.8, 0.045, 0.18, [0, 0.72, -0.3 + i * 0.2], o); for (const z of [-0.72, 0.72]) kit.box('ply', 1.8, 0.045, 0.28, [0, 0.43, z], o); for (const x of [-0.7, 0.7]) { for (const s of [-1, 1]) bar(kit, 'ply', [x, 0, s * 0.6], [x, 0.72, s * 0.22], 0.04, { tint: '#7d684f', hit: 'wood' }); kit.box('ply', 0.07, 0.08, 1.6, [x, 0.35, 0], { tint: '#7d684f', hit: 'wood' }); } stands(kit, 1.8, 0.77, 0.8, [0, 0, 0], 'wood'); for (const z of [-0.72, 0.72]) stands(kit, 1.8, 0.48, 0.3, [0, 0, z], 'wood'); }
function tank(kit) { kit.put('sheet', new THREE.CapsuleGeometry(0.6, 2.0, 5, 24).rotateZ(PI / 2), [0, 1.05, 0], { tint: '#c9c9c0', hit: 'metal' }); for (const x of [-0.8, 0.8]) kit.box('concrete', 0.3, 0.6, 0.9, [x, 0, 0], { tint: '#958f84', hit: 'concrete' }); stands(kit, 2.9, 1.65, 1.2, [0, 0, 0], 'metal'); }
function board(i, w, h) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / 8); return g; }
// Fire over a barrel: two crossed cards, the picture is computed
function flame(scene, material, x, z) { for (const t of [0, PI / 2]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.95).translate(0, 0.4, 0), material); o.position.set(x, 0.82, z); o.rotation.y = t; o.raycast = () => {}; scene.add(o); } }
function tuft() {
  const pos = [], uv = [], nor = [], w = 0.42, h = 0.3;
  for (let i = 0; i < 2; i++) { const a = i * PI / 2, x = cos(a) * w / 2, z = sin(a) * w / 2, q = [[-x, 0, -z, 0, 0], [x, 0, z, 1, 0], [x * 1.1, h, z * 1.1, 1, 1], [-x * 1.1, h, -z * 1.1, 0, 1]]; for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...q[k].slice(0, 3)); uv.push(...q[k].slice(3)); nor.push(0, 1, 0); } }
  const g = new THREE.BufferGeometry();
  for (const [name, list, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
  return g;
}

// ---- Surfaces ----
function createMaterials() {
  const cloud = rough('fuel-cloud', 3, 3, 5), grit = rough('fuel-grit', 64, 64, 3), lump = rough('fuel-lump', 8, 8, 4), run = rough('fuel-run', 24, 3, 3), wide = rough('fuel-wide', 2, 2, 5), fine = tiled('fuel-fine', 256);
  const make = o => makeSurface({ size: 512, vertexColors: true, ...o }), plain = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), shine = (...c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) });
  const steel = make({ metres: 2.2, close: 0.4, paint(p, x, y) { const g = grit(x, y), r = soft(0.6, 0.78, lump(x, y) * 0.6 + run(x, y) * 0.3 + g * 0.1), w = soft(0.45, 0.75, run(x, y)) * 0.2; p.color = blend([0.93, 0.93, 0.93].map(v => v * (0.84 + 0.16 * cloud(x, y) - w)), [0.5, 0.31, 0.2], r * 0.7); p.height = g * 0.0004 - r * 0.0007; p.rough = 0.38 + r * 0.4 + g * 0.12; } });
  // Sheet of iron in flat waves
  const sheet = make({ metres: 1.8, close: 0.4, paint(p, x, y) { const g = grit(x, y), r = soft(0.58, 0.76, lump(x, y) * 0.55 + run(x, y) * 0.35 + g * 0.1); p.color = blend([0.92, 0.92, 0.92].map(v => v * (0.82 + 0.18 * cloud(x, y))), [0.45, 0.26, 0.16], r * 0.75); p.height = g * 0.0004 - r * 0.0008; p.rough = 0.42 + r * 0.4; } });
  const render = make({ metres: 2.6, size: 1024, close: 0.7, paint(p, x, y) { const g = grit(x, y), wet = soft(0.45, 0.78, run(x, y)), off = soft(0.69, 0.71, lump(x, y) * 0.55 + wide(y, x) * 0.4 + g * 0.05); p.color = blend(blend([0.8, 0.8, 0.78], [0.96, 0.96, 0.93], cloud(x, y)), [0.74, 0.66, 0.56], off).map(v => v * (1 - wet * 0.2) * (0.93 + g * 0.1)); p.height = g * 0.002 - off * 0.004; p.rough = 0.88; } });
  const tiles = make({ metres: 2.4, size: 1024, sharp: 16, paint(p, x, y) { const n = 6, i = floor(x * n), j = floor(y * n), u = x * n - i, v = y * n - j, joint = 1 - soft(0.01, 0.022, min(u, 1 - u, v, 1 - v)), id = ((i * 31 + j * 17) % 13) / 13, dirt = soft(0.42, 0.75, wide(x, y) * 0.6 + lump(x, y) * 0.4); p.color = blend(blend(blend([0.58, 0.57, 0.53], [0.7, 0.69, 0.64], id * 0.5 + cloud(x, y) * 0.5), [0.25, 0.23, 0.2], joint * 0.8), [0.22, 0.17, 0.12], dirt * 0.4); p.height = -joint * 0.001; p.rough = 0.24 + dirt * 0.4 + grit(x, y) * 0.08; } });
  const panels = make({ metres: 1.2, paint(p, x, y) { const u = x * 2 % 1, v = y * 2 % 1, line = 1 - soft(0.02, 0.028, min(u, 1 - u, v, 1 - v)), wet = soft(0.55, 0.75, wide(x, y)); p.color = blend(blend([0.62, 0.61, 0.57], [0.38, 0.3, 0.19], wet * 0.4), [0.42, 0.43, 0.41], line).map(c => c * (0.94 + 0.08 * fine(x, y))); p.height = line * 0.004; p.rough = 0.9; } });
  const striped = canvasTexture(256, 256, (g, n) => { g.fillStyle = '#b98f1c'; g.fillRect(0, 0, n, n); g.fillStyle = '#141414'; for (let k = -n; k < n; k += n / 2) { g.beginPath(); g.moveTo(k, n); g.lineTo(k + n / 4, n); g.lineTo(k + n * 1.25, 0); g.lineTo(k + n, 0); g.fill(); } }); striped.wrapS = striped.wrapT = THREE.RepeatWrapping; striped.repeat.set(2, 2);
  const net = canvasTexture(128, 128, (g, n) => { g.strokeStyle = '#fff'; g.lineWidth = 8; for (const [a, b, c, d] of [[0, 0, n, n], [n, 0, 0, n]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } }); net.wrapS = net.wrapT = THREE.RepeatWrapping; net.repeat.set(8, 8);
  const wearing = canvasTexture(512, 512, (g, n) => { const rnd = dice(8); g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1900; i++) { g.globalAlpha = rnd.of(0.2, 0.9); g.fillRect(rnd() * n, rnd() * n, rnd.of(1, 9), rnd.of(1, 6)); } }); wearing.wrapS = wearing.wrapT = THREE.RepeatWrapping;
  const words = ['LAST STOP', 'FOOD  &  FUEL', 'TYRES   OIL   REPAIRS', 'HOLLOW PINE OIL', '1.89', 'NORTHWAY', 'HAULAGE', 'ICE'], letters = canvasTexture(1024, 1536, (g, w, h) => { const row = h / 8; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${row * 0.88}px "Barlow Condensed", "Arial Narrow", sans-serif`; words.forEach((t, i) => g.fillText(t, w / 2, row * (i + 0.54), w * 0.96)); });
  // Bottles and cans behind lit glass
  const cooler = canvasTexture(256, 512, (g, w, h) => { const rnd = dice(17), s = g.createLinearGradient(0, 0, w, 0); s.addColorStop(0, '#8fb3b6'); s.addColorStop(0.5, '#c6dcdc'); s.addColorStop(1, '#8fb3b6'); g.fillStyle = s; g.fillRect(0, 0, w, h); for (let j = 0; j < 5; j++) { const y = (j + 1) * h / 5 - 8; for (let i = 0; i < 9; i++) if (rnd() < 0.68) { const q = rnd.of(40, 78); g.fillStyle = rnd.pick(['#7a1a14', '#b37a1c', '#1f4d6b', '#2f6135', '#40352b', '#a9a596']); g.fillRect(i * 28 + 6, y - q, 20, q); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(i * 28 + 8, y - q, 4, q); } g.fillStyle = '#5c6668'; g.fillRect(0, y, w, 7); } });
  const blades = canvasTexture(256, 128, (g, w, h) => { const rnd = dice(3); for (let i = 0; i < 64; i++) { const x = rnd() * w, l = rnd.of(0.35, 1) * h, b = rnd.of(-26, 26), k = rnd.of(140, 255), t = rnd.of(2, 4.4); g.fillStyle = `rgb(${k | 0},${k | 0},${k * 0.85 | 0})`; g.beginPath(); g.moveTo(x - t, h); g.quadraticCurveTo(x - t * 0.5 + b * 0.3, h - l * 0.6, x + b, h - l); g.quadraticCurveTo(x + t * 0.7 + b * 0.3, h - l * 0.6, x + t, h); g.fill(); } });
  const flames = new THREE.ShaderMaterial({ transparent: true, forceSinglePass: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 } }, vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 at; uniform float time;
      float dice1(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
      float cloud1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice1(i), dice1(i + vec2(1.0, 0.0)), f.x), mix(dice1(i + vec2(0.0, 1.0)), dice1(i + vec2(1.0)), f.x), f.y); }
      void main() { vec2 p = vec2(at.x * 4.0, at.y * 3.5 - time * 2.6); float n = cloud1(p) * 0.6 + cloud1(p * 2.1 + 5.0) * 0.4, x = abs(at.x - 0.5) * 2.0, k = smoothstep(0.0, 0.5, n * 1.25 - at.y * 0.95 - x * x * (0.55 + at.y) + 0.12) * smoothstep(1.0, 0.7, x); gl_FragColor = vec4(mix(vec3(3.2, 0.5, 0.05), vec3(7.0, 3.6, 0.9), k * (1.0 - at.y)) * k, 1.0); }` });
  const dull = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const m = {
    grass: spotted(photo('grass', { tone: [0.38, 0.35, 0.2], sharp: 16, close: 0.4 }), { spots: 0.32, size: 7 }), litter: spotted(photo('leaves', { metres: 2.4, tone: [0.36, 0.25, 0.14], sharp: 16, close: 0.4 }), { spots: 0.2, size: 4, edge: 1.3 }), gravel: spotted(photo('rough', { tone: [0.4, 0.36, 0.31], sharp: 16, close: 0.7 }), { spots: 0.22, size: 5, edge: 1 }),
    asphalt: spotted(photo('asphalt', { tone: [0.255, 0.25, 0.25], sharp: 16, close: 0.5, roughness: 0.85 }), { spots: 0.3, size: 6, edge: 0.5, wet: 0.22 }), oil: spotted(makeSurface({ metres: 1.6, size: 256, paint(p) { p.color = [0.07, 0.065, 0.065]; p.height = 0; p.rough = 0.16; } }), { spots: 0, edge: 0.5 }), slab: photo('concrete', { vertexColors: true, tone: [0.46, 0.44, 0.41], sharp: 16, close: 0.6 }), concrete: photo('concrete', { vertexColors: true, tone: [0.8, 0.78, 0.74], close: 0.6 }),
    steel, sheet, render, tiles, panels, ply: photo('planks', { vertexColors: true, tone: [0.85, 0.8, 0.72], close: 0.4, along: [0.12, 1] }), bark: photo('bark', { metres: 1.1, vertexColors: true, tone: [0.36, 0.28, 0.22], close: 0.5 }), needle: twigs('pine'), leaf: twigs('leaf'),
    blade: new THREE.MeshStandardMaterial({ map: blades, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.95 }), fence: plain({ map: net, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4 }), stripes: plain({ map: striped, roughness: 0.55 }), rubber: plain({ roughness: 0.8 }), goods: plain({ roughness: 0.5 }), dark: plain({ color: '#0a0c0e', roughness: 0.12 }), lens: plain({ color: '#b9bdb8', roughness: 0.15 }),
    paint: plain({ map: wearing, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, roughness: 0.7 }), sign: plain({ map: letters, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.6 }), neon: new THREE.MeshBasicMaterial({ map: letters, transparent: true, depthWrite: false, color: new THREE.Color(9, 2.6, 1.3), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    pane: new THREE.MeshStandardMaterial({ color: '#9fb4b4', transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.2, depthWrite: false }), cooler: new THREE.MeshBasicMaterial({ map: cooler, color: new THREE.Color(1.5, 1.6, 1.6) }), panel: shine(9, 10.5, 11.5), panel2: shine(9, 10.5, 11.5), fire: shine(9, 2.6, 0.5), flames,
    under: dull('#070707', 1), tyre: dull('#161616', 0.9), rim: dull('#6f7072', 0.45, 0.8), disc: dull('#4a4038', 0.7, 0.6), trim: dull('#141516', 0.6)
  };
  const { x0, x1, z0, z1, high } = HOUSE;
  return sheltered(m, [...TRAILERS.map(roomOf), [x0 + 0.15, z0 + 0.15, x1 - 0.15, z1 - 0.15, high]], 0.6);
}

// Map of the duel: the roof of a high house at sunrise, 32 x 22 m, made for chaining moves. Three heights: the roof, landings and terraces at 1.2 m, a catwalk over the lift house at 2.4 m.
// Where everything stands, how high it is and which moves go over it is in rooftop/plan.js, this file only draws it. Both halves are equal, turned around the middle
import * as THREE from 'three';
import { createMotes, makeSurface, pace, rough, tiled } from 'engine';
import { photo } from './surfaces/photo.js';
import { blend, canvasTexture, chamfer, createKit, dice, lamp, layer, sky, soft, spotted, sunlight, upright } from './large/kit.js';
import { APART, AREA, EDGES, LINES, SPAWNS, SURFACES, THINGS, TREAD, X, Z } from './rooftop/plan.js';

const { PI, sin, cos, abs, min, max, hypot, floor } = Math;
const SUN = [0.4, 0.4, -0.86];   // across the lanes, so it blinds nobody more than the other one
const HAZE = '#bfa3a0', RUST = '#7d3a2b', YELLOW = '#c99524';
const both = list => list.flatMap(({ at, r, min: a, max: b, ...o }) => at ? [{ ...o, at, r }, { ...o, at: at.map(v => -v), r }] : [{ ...o, min: a, max: b }, { ...o, min: b.map(v => -v), max: a.map(v => -v) }]);
const POOLS = [[-7, -8.6, 1.5, 1], [-12.4, -2.2, 1.7, 1.1], [3.2, -6.4, 1.2, 0.8], [9.6, -3.4, 1.4, 1]];   // rain of the night
const DECKING = { min: [-2.9, -4.3], max: [2.7, -1.5] }, BALLAST = 1.1;

export default {
  area: AREA, start: [-14, -3], air: 6, spawns: SPAWNS, apart: APART, lines: LINES,
  light: [-7.4, 1.7, -5],
  show: { at: [-11.63, -0.25], yaw: -1.33, eye: [-14.5, 1.2, -1.8], look: [-11.46, 1.22, -1.18], fov: 38 },
  room: 'field', ground: 'concrete',
  floors: both([
    { ground: 'gravel', min: [-X, -Z], max: [X, BALLAST - Z] },
    { ground: 'wood', ...DECKING },
    ...POOLS.map(([x, z, a, b]) => ({ ground: 'puddle', at: [x, z], r: [a * 0.85, b * 0.85] }))
  ]),
  look: { exposure: 1.0, bloom: 0.1, aoReach: [0.55, 0.02], air: { beams: 0.5, lamps: 0.4, thick: 0.0035, low: 0.05, reach: 34, tint: '#ffe3d2' } },
  surfaces: createMaterials, build
};

async function build(stage, base, m) {
  const rest = pace(), { scene } = stage, kit = createKit(stage, m, base, { quiet: ['wood2'] }), pools = POOLS.flatMap(([x, z, a, b]) => [[x, z, a, b], [-x, -z, a, b]]);
  // ---- The roof
  kit.ground(2 * X + 2, 2 * Z + 2, 'concrete');
  scene.add(
    layer(m.roof, [-X, -Z, X, Z], () => 1, 0, 4),
    layer(m.gravel, [-X, -Z, X, Z], (x, z) => 1.25 - (Z - abs(z)) / BALLAST * 0.75, 0.004),
    layer(m.pool, [-X, -Z, X, Z], (x, z) => max(0, ...pools.map(([u, v, a, b]) => 1.15 - 0.72 * hypot((x - u) / a, (z - v) / b))), 0.008)
  );
  await rest();
  for (const o of THINGS) {
    const [w, h, d] = o.max.map((v, i) => v - o.min[i]), at = [(o.min[0] + o.max[0]) / 2, o.min[1], (o.min[2] + o.max[2]) / 2];
    DRAW[o.kind](kit, { ...o, w, h, d, at });
    await rest();
  }
  for (const { min: a, max: b } of EDGES) kit.solid(b[0] - a[0], b[1], b[2] - a[2], [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2], SURFACES.edge, { shot: false });
  kit.twice(side => { edge(kit, side); clutter(kit); });
  await rest();
  tower(kit);
  await rest();
  await kit.finish();
  // ---- The city around, all of it one mesh or two
  const far = createKit(stage, m, null, { cell: 400 });
  await city(far, rest);
  await far.finish();

  // ---- Light
  const sun = sunlight(scene, '#ffc09a', 5.2, SUN, [X + 1, Z + 1], { high: 8 });
  sun.name = 'sun';
  scene.add(new THREE.HemisphereLight('#9dbcf0', '#6e6665', 0.95));
  scene.fog = new THREE.FogExp2(HAZE, 0.0068);
  scene.environmentIntensity = 0.75;
  scene.add(sky({ low: [0.76, 0.5, 0.43], high: [0.09, 0.17, 0.38], sun: [1.7, 0.95, 0.6], way: SUN, clouds: 0.5, cloud: [0.6, 0.38, 0.38] }));
  for (const s of [-1, 1]) { lamp(scene, new THREE.Vector3(s * 0.1, 1.5, s * -7.5), '#ffbe78', 9, 5); lamp(scene, new THREE.Vector3(0, 2.1, s * -1.9), '#ffb469', 6, 5); }
  const motes = createMotes(scene, { sun, count: 500, box: [14, 5, 12], size: 0.006, color: [1, 0.82, 0.68], drift: [0.12, -0.01, 0.06], power: 1.3 });
  return { surround: kit.surround, update(dt) { motes.update(dt); } };
}

// ---- What the plan is made of. at = the middle of the bottom, w, h, d along x, y, z
const BRICK = [0.36, 0.16, 0.1], yellowEdge = (kit, w, d, [x, , z], y) => { for (const s of [-1, 1]) { kit.box('paint', w, 0.012, 0.09, [x, y - 0.004, z + s * (d / 2 - 0.05)], { edge: 0, tint: YELLOW }); kit.box('paint', 0.09, 0.012, d - 0.2, [x + s * (w / 2 - 0.05), y - 0.004, z], { edge: 0, tint: YELLOW }); } };
const DRAW = {
  firewall(kit, { w, h, d, at: [x, , z] }) {
    kit.block('brick', w - 0.06, h - 0.07, d, [x, 0, z], 'concrete', { edge: 0.008, breaks: { color: BRICK, closed: [false, false, true, true, true, true] } });
    kit.box('concrete', w, 0.07, d + 0.04, [x, h - 0.07, z], { edge: 0.012 }); kit.solid(w, 0.07, d, [x, h - 0.07, z], 'concrete');
  },
  duct(kit, { w, h, d, at: [x, y, z] }) {
    kit.block('zinc', w, h, d, [x, y, z], 'metal', { edge: 0.012, hollow: 0.001 });
    const n = 4; for (let i = 0; i <= n; i++) kit.box('zinc', w + 0.07, h + 0.07, 0.045, [x, y - 0.035, z - d / 2 + 0.05 + i * (d - 0.1) / n], { edge: 0.006, tint: '#cfd4d8' });
    for (const s of [-1, 1]) kit.box('stripes', 0.012, 0.13, d - 0.12, [x + s * (w / 2 + 0.002), y + 0.03, z], { edge: 0 });   // mind the head
  },
  riser(kit, { w, h, d, at: [x, , z] }) {
    kit.block('zinc', w - 0.04, h, d, [x, 0, z], 'metal', { edge: 0.015, hollow: 0.001 });
    for (const y of [0.06, 0.95, h - 0.1]) kit.box('zinc', w, 0.05, d + 0.04, [x, y, z], { edge: 0.006, tint: '#cfd4d8' });
  },
  cooler(kit, { w, h, d, at: [x, , z] }) {
    kit.box('dark', w - 0.2, 0.12, d - 0.2, [x, 0, z], { edge: 0 }); kit.box('steel', w, h - 0.12, d - 0.03, [x, 0.12, z], { tint: '#c9cbc4', edge: 0.02 }); kit.solid(w, h, d, [x, 0, z], 'metal');
    for (const s of [-1, 1]) for (let i = 0; i < 11; i++) kit.box('steel', w - 0.3, 0.05, 0.02, [x, 0.25 + i * 0.085, z + s * (d / 2 - 0.012)], { edge: 0, tint: i % 2 ? '#8b8f8c' : '#5b5f5e' });
    for (const s of [-1, 1]) fan(kit, x + s * w / 4, h, z, 0.42);
  },
  skylight(kit, { w, h, d, at: [x, , z] }) {
    const foot = 0.3;
    kit.box('concrete', w, foot, d, [x, 0, z], { edge: 0.015 }); kit.box('lit', w - 0.12, h - foot - 0.06, d - 0.12, [x, foot, z], { edge: 0, uv: 'own' }); kit.solid(w, h, d, [x, 0, z], 'metal');
    const bars = 6; for (let i = 0; i <= bars; i++) { const v = z - d / 2 + 0.03 + i * (d - 0.06) / bars; kit.box('steel', w, 0.06, 0.05, [x, h - 0.06, v], { tint: '#3d4a4d', edge: 0.006 }); for (const s of [-1, 1]) kit.box('steel', 0.05, h - foot, 0.05, [x + s * (w / 2 - 0.03), foot, v], { tint: '#3d4a4d', edge: 0.006 }); }
    for (const s of [-1, 1]) { kit.box('steel', 0.07, 0.07, d, [x + s * (w / 2 - 0.035), h - 0.07, z], { tint: YELLOW, edge: 0.008 }); kit.box('steel', 0.05, 0.05, d, [x + s * (w / 2 - 0.03), foot, z], { tint: '#3d4a4d', edge: 0.006 }); }
  },
  landing(kit, { w, h, d, at: [x, , z] }) { platform(kit, x, z, w, d, h); },
  terrace(kit, { w, h, d, at: [x, , z] }) {
    kit.block('concrete', w, h, d, [x, 0, z], 'concrete', { edge: 0.02, tint: '#d8d2c8', breaks: true });
    // Tiles on it, with gaps
    const nx = Math.round(w / 0.8), nz = Math.round(d / 0.8); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) kit.box('concrete', w / nx - 0.02, 0.012, d / nz - 0.02, [x - w / 2 + (i + 0.5) * w / nx, h - 0.004, z - d / 2 + (j + 0.5) * d / nz], { edge: 0, tint: ['#c7bdb0', '#b9b0a6', '#d2c8ba'][(i * 7 + j * 3) % 3] });
    yellowEdge(kit, w, d, [x, 0, z], h + 0.008);
  },
  stair(kit, { w, h, d, at: [x, , z], way, first }) {
    for (const wall of kit.solid(w, h, d, [x, 0, z], 'metal').walls) wall.stair = true;
    // Each solid reaches to the end of the flight, only its first tread is seen
    const [a, b] = way, long = abs(a) ? w : d, side = abs(a) ? d : w, mx = x - a * (long / 2 - TREAD / 2), mz = z - b * (long / 2 - TREAD / 2), size = (l, hi, s) => abs(a) ? [l, hi, s] : [s, hi, l];
    kit.box('grate', ...size(TREAD + 0.02, 0.04, side - 0.1), [mx, h - 0.04, mz], { edge: 0.004 });
    kit.box('steel', ...size(0.045, 0.05, side - 0.08), [x - a * (long / 2 - 0.015), h - 0.05, z - b * (long / 2 - 0.015)], { tint: YELLOW, edge: 0.004 });
    for (const s of [-1, 1]) { const off = s * (side / 2 - 0.025); kit.box('steel', ...size(TREAD + 0.004, h, 0.05), abs(a) ? [mx, 0, mz + off] : [mx + off, 0, mz], { tint: RUST, edge: 0 }); }
    if (first) kit.box('concrete', ...size(0.4, 0.02, side + 0.2), [x - a * (long / 2 + 0.2), 0, z - b * (long / 2 + 0.2)], { edge: 0 });
  },
  deck(kit, { w, h, d, at: [x, y, z] }) {
    kit.box('grate', w, 0.04, d, [x, y + h - 0.04, z], { edge: 0 }); kit.solid(w, h, d, [x, y, z], 'metal');
    for (const s of [-1, 1]) { kit.box('steel', w, h - 0.01, 0.07, [x, y, z + s * (d / 2 - 0.035)], { tint: RUST, edge: 0.006 }); kit.box('steel', 0.07, h - 0.01, d, [x + s * (w / 2 - 0.035), y, z], { tint: RUST, edge: 0.006 }); }
    yellowEdge(kit, w, d, [x, 0, z], y + h);
    const n = Math.round(max(w, d) / 0.9); for (let i = 1; i < n; i++) w > d ? kit.box('steel', 0.05, h - 0.04, d - 0.1, [x - w / 2 + i * w / n, y, z], { tint: RUST, edge: 0 }) : kit.box('steel', w - 0.1, h - 0.04, 0.05, [x, y, z - d / 2 + i * d / n], { tint: RUST, edge: 0 });
  },
  chimney(kit, { w, h, d, at: [x, , z] }) {
    kit.block('brick', w - 0.1, h - 0.14, d - 0.1, [x, 0, z], 'concrete', { edge: 0.01, breaks: { color: BRICK, closed: [false, false, true, true, false, false] } });
    kit.box('concrete', w, 0.14, d, [x, h - 0.14, z], { edge: 0.02 });
    for (const s of [-1, 1]) { kit.put('clay', upright([[0, 0.12], [0.36, 0.1], [0.4, 0.13], [0.45, 0.13], [0.45, 0.08], [0.1, 0.08]], 18), [x + s * 0.17, h, z + s * 0.12]); }
  },
  bench(kit, { w, h, d, at: [x, , z] }) {   // a bar for summer evenings
    kit.box('wood', w, 0.06, d, [x, h - 0.06, z], { uv: 'grain', tint: '#c79a6c' }); kit.box('dark', w - 0.14, 0.08, d - 0.14, [x, 0, z], { edge: 0 }); kit.solid(w, h, d, [x, 0, z], 'wood');
    const n = 7; for (let i = 0; i < n; i++) for (const s of [-1, 1]) kit.box('wood', w - 0.08, (h - 0.2) / n - 0.012, 0.03, [x, 0.1 + i * (h - 0.16) / n, z + s * (d / 2 - 0.03)], { uv: 'grain', edge: 0.004, tint: i % 2 ? '#9a6f49' : '#a97b52' });
    for (const s of [-1, 1]) kit.box('wood', 0.04, h - 0.1, d - 0.06, [x + s * (w / 2 - 0.03), 0.04, z], { uv: 'grain', tint: '#8b6340' });
  },
  vent(kit, { w, h, d, at: [x, , z] }) {
    kit.box('concrete', w + 0.1, 0.1, d + 0.1, [x, 0, z]); kit.box('steel', w, h - 0.1, d - 0.02, [x, 0.1, z], { tint: '#b5b9b4', edge: 0.018 }); kit.solid(w, h, d, [x, 0, z], 'metal');
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) kit.box('dark', w - 0.24, 0.035, 0.012, [x, 0.3 + i * 0.1, z + s * (d / 2 - 0.008)], { edge: 0 });
    fan(kit, x, h, z, 0.34);
  },
  house(kit, { w, h, d, at: [x, , z] }) {
    kit.block('plaster', w - 0.1, h - 0.12, d - 0.1, [x, 0, z], 'concrete', { edge: 0.015, tint: '#e0d6c8', breaks: { closed: [false, false, true, true, false, false] } });
    kit.box('concrete', w, 0.12, d, [x, h - 0.12, z], { edge: 0.015 }); yellowEdge(kit, w, d, [x, 0, z], h);
    kit.twice(() => {
      const face = d / 2 - 0.05;
      kit.box('steel', 1.1, 2.08, 0.05, [-0.9, 0, -face], { tint: '#2f5f66', edge: 0.008 }); kit.box('steel', 1.24, 0.08, 0.09, [-0.9, 2.08, -face], { tint: '#4b5254' }); for (const s of [-1, 1]) kit.box('steel', 0.07, 2.1, 0.09, [-0.9 + s * 0.585, 0, -face], { tint: '#4b5254' });
      kit.box('steel', 0.12, 0.03, 0.06, [-0.5, 1.02, -face - 0.05], { tint: '#c8ccd0' });
      kit.put('sign', new THREE.PlaneGeometry(1.5, 0.75), [1.15, 1.45, -face - 0.004], { turn: PI, uv: 'own' });
      kit.box('steel', 0.3, 0.1, 0.16, [0, 2.12, -face - 0.08], { tint: '#3a3f42' }); kit.box('glow', 0.24, 0.02, 0.1, [0, 2.1, -face - 0.09], { edge: 0, uv: 'own' });
    });
  },
  leg(kit, { h, at: [x, y, z] }) { kit.box('steel', 0.16, h, 0.16, [x, y, z], { tint: '#6d4a3c', edge: 0.01 }); kit.solid(0.16, h, 0.16, [x, y, z], 'metal'); kit.box('steel', 0.3, 0.03, 0.3, [x, y, z], { tint: '#6d4a3c' }); }
};
// A landing on steel legs with sheets around, painted so that it is seen from afar where to go
function platform(kit, x, z, w, d, h) {
  kit.box('grate', w, 0.04, d, [x, h - 0.04, z], { edge: 0 }); kit.box('steel', w - 0.06, h - 0.05, d - 0.06, [x, 0, z], { tint: RUST, edge: 0.012 }); kit.solid(w, h, d, [x, 0, z], 'metal');
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) kit.box('steel', 0.07, h - 0.02, 0.07, [x + s * (w / 2 - 0.035), 0, z - d / 2 + 0.035 + i * (d - 0.07) / 3], { tint: '#642b20', edge: 0.006 }); kit.box('steel', w, 0.1, 0.05, [x, h - 0.11, z + s * (d / 2 - 0.025)], { tint: '#642b20', edge: 0.006 }); kit.box('steel', 0.05, 0.1, d, [x + s * (w / 2 - 0.025), h - 0.11, z], { tint: '#642b20', edge: 0.006 }); }
  yellowEdge(kit, w, d, [x, 0, z], h);
}
// A round grille with blades under it, flush with the top of a box
function fan(kit, x, y, z, r) {
  kit.put('dark', new THREE.CircleGeometry(r, 28).rotateX(-PI / 2), [x, y + 0.002, z]);
  for (let i = 0; i < 5; i++) kit.put('steel', new THREE.BoxGeometry(r * 0.82, 0.006, r * 0.3), [x + cos(i * 2 * PI / 5) * r * 0.48, y + 0.006, z - sin(i * 2 * PI / 5) * r * 0.48], { turn: i * 2 * PI / 5, tint: '#77807f' });
  for (const k of [1, 0.72, 0.44]) kit.put('steel', new THREE.TorusGeometry(r * k, 0.011, 5, 30).rotateX(PI / 2), [x, y + 0.014, z], { tint: '#a9afad' });
}

// ---- Around the roof: a parapet with a fence. Half of it
function edge(kit) {
  const high = 1.1, long = 2.75, run = (length, at, turn) => kit.within(at, turn, () => {
    kit.block('plaster', length, high - 0.08, 0.3, [0, 0, 0.15], 'concrete', { walk: false, edge: 0, tint: '#d9cfc2', breaks: { closed: [true, true, true, true, true, false] } });
    kit.box('concrete', length, 0.08, 0.42, [0, high - 0.08, 0.15], { edge: 0.012 }); kit.solid(length, 0.08, 0.42, [0, high - 0.08, 0.15], 'concrete', { walk: false });
    const n = Math.round(length / 2.6); for (let i = 0; i <= n; i++) kit.box('steel', 0.05, long - high, 0.05, [-length / 2 + 0.05 + i * (length - 0.1) / n, high, 0.18], { tint: '#58666b', edge: 0 });
    for (const y of [high + 0.08, long - 0.04]) kit.box('steel', length, 0.035, 0.035, [0, y, 0.18], { tint: '#58666b', edge: 0 });
    kit.put('fence', new THREE.PlaneGeometry(length, long - high - 0.1), [0, (long + high) / 2, 0.18]);
  });
  run(2 * X + 0.7, [0, 0, -Z], PI); run(2 * Z, [-X, 0, 0], -PI / 2);
  // The bars that hold a sign, seen from behind
  const signs = 7.5; for (let i = 0; i < 6; i++) { const x = 4 + i * 1.5; kit.box('steel', 0.09, 5.6, 0.09, [x, 0, -Z - 1], { tint: '#4b4f55', edge: 0 }); if (i < 5) kit.put('steel', new THREE.BoxGeometry(0.05, 2.4, 0.05), [x + 0.75, 4, -Z - 1], { turn: [0, 0, i % 2 ? 0.67 : -0.67], tint: '#4b4f55' }); }
  for (const y of [2.9, 4.1, 5.4]) kit.box('steel', signs + 0.6, 0.08, 0.08, [4 + signs / 2, y, -Z - 1], { tint: '#4b4f55', edge: 0 });
  for (const [i, word] of ['R', 'A', 'T', 'O', 'S'].entries()) kit.put('letters', letter(i), [4.7 + i * 1.53, 4.15, -Z - 1.1], { uv: 'own', turn: word ? PI : 0 });
}
// One letter of the sign, the last first: from the roof it is read from behind, so it is turned
function letter(i) { const g = new THREE.PlaneGeometry(1.5, 2), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setX(k, (i + 1 - uv.getX(k)) / 5); return g; }
// Small things that stop nobody
function clutter(kit) {
  const { min: [x0, z0], max: [x1, z1] } = DECKING, n = Math.round((z1 - z0) / 0.14);
  for (let i = 0; i < n; i++) kit.box('wood', x1 - x0, 0.02, (z1 - z0) / n - 0.008, [(x0 + x1) / 2, 0, z0 + (i + 0.5) * (z1 - z0) / n], { edge: 0, uv: 'grain', tint: i % 3 ? '#8f6b4c' : '#9c7655' });
  // Cables and pipes along the parapet, an aerial, a dish
  for (const [y, r, tint] of [[0.12, 0.05, '#a9a59c'], [0.26, 0.035, '#9a4b35']]) kit.put('steel', new THREE.CylinderGeometry(r, r, 2 * X - 8, 10).rotateZ(PI / 2), [-3.4, y, -Z + 0.1], { tint });
  kit.put('zinc', upright([[0, 0.05], [3.2, 0.03]], 10), [8.7, 2, -Z - 0.15]); for (let i = 0; i < 5; i++) kit.box('zinc', 0.9 - i * 0.12, 0.016, 0.016, [8.7, 4 + i * 0.24, -Z - 0.15], { edge: 0 });
  const dish = upright([[0, 0], [0.02, 0.2], [0.09, 0.4], [0.1, 0.4], [0.03, 0.2], [0.012, 0]], 26); kit.put('steel', dish, [-13.4, 1.9, -Z - 0.05], { turn: [1.1, 0.5, 0], tint: '#dcdcd6' }); kit.box('steel', 0.05, 0.8, 0.05, [-13.4, 1.1, -Z - 0.15], { tint: '#58666b', edge: 0 });
}
// The water tower on the lift house, seen from everywhere: where it is, is the middle
function tower(kit) {
  const y = 5, r = 1.75, high = 2.7;
  for (const z of [-1.3, 1.3]) kit.box('steel', 4.4, 0.2, 0.14, [0, y - 0.2, z], { tint: '#6d4a3c' }); for (const x of [-2, 0, 2]) kit.box('steel', 0.14, 0.16, 3, [x, y - 0.04, 0], { tint: '#6d4a3c' });
  for (const z of [-1.3, 1.3]) for (const s of [-1, 1]) kit.put('steel', new THREE.BoxGeometry(0.05, 1.5, 0.05), [s * 1.5, y - 0.65, z], { turn: [0, 0, s * PI / 4], tint: '#6d4a3c' });
  kit.put('wood', new THREE.CylinderGeometry(r + 0.12, r + 0.12, 0.1, 30), [0, y + 0.16, 0], { tint: '#7b5c44' });
  const n = 40; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; kit.put('wood', chamfer(2 * PI * r / n - 0.012, high, 0.06, 0.01), [sin(a) * r, y + 0.21 + high / 2, cos(a) * r], { turn: a, uv: 'grain', tint: ['#8e6c50', '#7d5d44', '#9a7759'][i * 5 % 3] }); }
  kit.put('dark', new THREE.CylinderGeometry(r - 0.02, r - 0.02, high - 0.05, 24), [0, y + 0.21 + high / 2, 0]);
  for (let i = 0; i < 6; i++) kit.put('steel', new THREE.TorusGeometry(r + 0.04, 0.014, 5, 44).rotateX(PI / 2), [0, y + 0.4 + i * 0.46, 0], { tint: '#4b4642' });
  kit.put('zinc', new THREE.ConeGeometry(r + 0.24, 1.05, 32, 1, true), [0, y + 0.21 + high + 0.52, 0], { tint: '#8f8a86' }); kit.put('beacon', new THREE.SphereGeometry(0.09, 12, 8), [0, y + high + 1.36, 0], { uv: 'own' });
  kit.solid(3, 3, 3, [0, y, 0], 'wood', { walk: false });
}

// ---- The city: houses with lit windows, lower near the sun, so that it shines on the roof
async function city(kit, rest) {
  const rnd = dice(2024), tones = ['#8a776a', '#6f7a85', '#93826f', '#5d6976', '#80604f', '#57626d', '#a3917d'], [sx, , sz] = SUN, long = hypot(sx, sz), deep = -70;
  for (let ring = 0; ring < 4; ring++) {
    const n = [15, 22, 28, 34][ring];
    for (let i = 0; i < n; i++) {
      const a = (i + rnd.of(-0.25, 0.25)) / n * 2 * PI, r = [31, 52, 78, 112][ring] + rnd.of(-4, 6), x = cos(a) * r * 1.12, z = sin(a) * r, w = rnd.of(11, 19), d = rnd.of(11, 19), sunny = soft(0.55, 0.9, (x * sx + z * sz) / long / hypot(x, z));
      const top = blend([[-14, 1], [-6, 14], [2, 34], [10, 52]][ring], [[-24, -12], [-20, -8], [-12, 5], [-4, 16]][ring], sunny), high = rnd.of(...top), tint = rnd.pick(tones), put = (w, d, y0, y1) => { kit.put('windows', new THREE.BoxGeometry(w, y1 - y0, d), [x, (y0 + y1) / 2, z], { tint, far: true }); kit.box('concrete', w + 0.4, 0.7, d + 0.4, [x, y1, z], { tint, edge: 0, far: true }); };
      put(w, d, deep, high);
      if (high > 12 && rnd() < 0.6) put(w * 0.62, d * 0.62, high, high + rnd.of(6, 16));
      else { kit.box('concrete', 3, 2.4, 3, [x + 2, high + 0.7, z - 1], { tint: '#8d8983', edge: 0, far: true }); if (rnd() < 0.3) { kit.put('wood', new THREE.CylinderGeometry(1.3, 1.3, 2.6, 12), [x - 3, high + 4.2, z], { tint: '#7d5d44', far: true }); kit.put('dark', new THREE.ConeGeometry(1.5, 0.9, 12), [x - 3, high + 5.9, z], { far: true }); for (const q of [-1, 1]) for (const k of [-1, 1]) kit.box('dark', 0.15, 2.4, 0.15, [x - 3 + q, high + 0.7, z + k], { edge: 0, far: true }); } }
    }
    await rest();
  }
  kit.put('dark', new THREE.PlaneGeometry(420, 420).rotateX(-PI / 2), [0, deep, 0], { far: true });
}

// ---- Surfaces ----
function createMaterials() {
  const cloud = rough('roof-cloud', 3, 3, 5), grit = rough('roof-grit', 64, 64, 3), fine = tiled('roof-fine', 256), run = rough('roof-run', 24, 3, 3);
  const plain = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), shine = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) }), make = o => makeSurface({ size: 512, vertexColors: true, ...o });
  // Sheets of bitumen with their seams, still wet in places
  const roof = spotted(makeSurface({ metres: 2, size: 1024, sharp: 16, close: 0.7, paint(p, x, y) {
    const seam = min(abs(y - 0.5), 0.5 - abs(y - 0.5)) * 2, s = soft(0.03, 0.012, seam), g = grit(x, y), f = fine(x, y), c = cloud(x, y), v = 0.40 + 0.09 * c + 0.1 * g + 0.05 * f - s * 0.13;
    p.color = [v * 1.0, v * 0.985, v * 0.97]; p.height = s * 0.004 + g * 0.0012 + f * 0.0006; p.rough = 0.78 + 0.14 * g - s * 0.3;
  } }), { spots: 0.28, size: 5, wet: 0.32 });
  const gravel = spotted(photo('cobble', { tone: [0.6, 0.57, 0.54], sharp: 8, close: 0.8 }), { spots: 0.2, size: 4, edge: 0.4 });
  gravel.map.repeat.multiplyScalar(4); gravel.normalMap.repeat.multiplyScalar(4); gravel.roughnessMap.repeat.multiplyScalar(4);
  const pool = spotted(makeSurface({ metres: 2, size: 64, paint(p) { p.color = [0.2, 0.2, 0.21]; p.height = 0; p.rough = 0.06; } }), { spots: 0, edge: 0.35 });
  const brick = make({ metres: 1.04, close: 0.8, paint(p, x, y) {
    const row = floor(y * 13), u = x * 4 + (row % 2) * 0.5, i = floor(u), a = u - i, b = y * 13 - row, joint = soft(0.09, 0.04, min(min(a, 1 - a) * 3.2, min(b, 1 - b))), t = ((((i % 4) + 4) % 4) * 7 + row * 5) % 11 / 11, g = grit(x, y);
    p.color = blend(blend([0.56, 0.3, 0.22], [0.7, 0.41, 0.3], t * 0.8 + g * 0.2), [0.66, 0.63, 0.58], joint); p.height = (1 - joint) * 0.007 + g * 0.0014; p.rough = 0.86;
  } });
  const zinc = make({ metres: 1.4, close: 0.3, metalness: 1, paint(p, x, y) { const c = cloud(x, y), r = run(x, y); p.color = [0.72, 0.745, 0.765].map(v => v * (0.82 + 0.2 * c - 0.1 * r)); p.height = c * 0.0008; p.rough = 0.36 + 0.2 * c + 0.1 * r; p.metal = 0.75; } });
  const steel = make({ metres: 1.8, close: 0.35, paint(p, x, y) { const g = grit(x, y), w = soft(0.55, 0.85, run(x, y)) * 0.18; p.color = [0.95, 0.95, 0.95].map(v => v * (0.86 + 0.14 * cloud(x, y) - w)); p.height = g * 0.0004; p.rough = 0.42 + g * 0.14 + w; } });
  // Raised drops against slipping
  const grate = make({ metres: 0.32, paint(p, x, y) { const u = x * 8, v = y * 8, i = floor(u), j = floor(v), a = u - i - 0.5, b = v - j - 0.5, t = (i + j) % 2 ? PI / 4 : -PI / 4, q = a * cos(t) + b * sin(t), r = -a * sin(t) + b * cos(t), h = soft(1, 0.7, hypot(q / 0.42, r / 0.13)); p.color = blend([0.4, 0.4, 0.4], [0.7, 0.7, 0.69], h * 0.7 + grit(x, y) * 0.2); p.height = h * 0.0022; p.rough = 0.5 - h * 0.15; } });
  // Windows of the city, 32 x 32 of them, a few lit, those have a picture of their own
  const facade = bright => canvasTexture(2048, 2048, (g, n) => {
    const rnd = dice(91), N = 32, s = n / N;
    g.fillStyle = bright ? '#000' : '#fff'; g.fillRect(0, 0, n, n);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const on = rnd() < 0.09, k = rnd(), x = i * s + s * 0.27, y = j * s + s * 0.16, w = s * 0.46, h = s * 0.6, blind = rnd() < 0.4 ? rnd.of(0.15, 0.6) : 0;
      if (bright) { if (on) { g.fillStyle = ['#c27a35', '#d39a5c', '#b98d63'][floor(k * 3)]; g.fillRect(x, y + h * blind, w, h * (1 - blind)); } continue; }
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 2, y - 3, w + 4, h + 3);
      const sheen = g.createLinearGradient(x, y, x, y + h), dark = 28 + k * 34; sheen.addColorStop(0, `rgb(${dark + 34},${dark + 36},${dark + 46})`); sheen.addColorStop(1, `rgb(${dark},${dark + 5},${dark + 13})`);
      g.fillStyle = on ? '#8a6a48' : sheen; g.fillRect(x, y, w, h);
      if (blind) { g.fillStyle = 'rgba(205,196,182,.75)'; g.fillRect(x, y, w, h * blind); }
      g.fillStyle = 'rgba(25,25,28,.8)'; g.fillRect(x + w / 2 - 1.5, y, 3, h); g.fillRect(x, y + h / 2 - 1.5, w, 3);
      g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x - 5, y + h, w + 10, 5); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x - 5, y + h + 5, w + 10, 4);
    }
    // Rows of stone, and rain that ran down from the windows
    if (!bright) { g.fillStyle = 'rgba(0,0,0,.13)'; for (let j = 0; j < N; j += 4) g.fillRect(0, j * s + s * 0.92, n, s * 0.1); for (let i = 0; i < 700; i++) { g.globalAlpha = rnd.of(0.02, 0.08); g.fillStyle = '#000'; g.fillRect(rnd() * n, rnd() * n, rnd.of(3, 14), rnd.of(30, 190)); } }
  });
  const wide = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 58, 1 / 106); return t; };
  const windows = plain({ map: wide(facade(false)), emissiveMap: wide(facade(true)), emissive: '#ffffff', emissiveIntensity: 0.7, roughness: 0.75 });
  const striped = canvasTexture(256, 256, (g, n) => { g.fillStyle = '#d8a61c'; g.fillRect(0, 0, n, n); g.fillStyle = '#151515'; for (let k = -n; k < n; k += n / 2) { g.beginPath(); g.moveTo(k, n); g.lineTo(k + n / 4, n); g.lineTo(k + n * 1.25, 0); g.lineTo(k + n, 0); g.fill(); } });
  striped.wrapS = striped.wrapT = THREE.RepeatWrapping; striped.repeat.set(2.4, 2.4);
  const net = canvasTexture(128, 128, (g, n) => { g.strokeStyle = '#fff'; g.lineWidth = 8; for (const [a, b, c, d] of [[0, 0, n, n], [n, 0, 0, n]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } });
  net.wrapS = net.wrapT = THREE.RepeatWrapping; net.repeat.set(9, 9);
  const type = (w, h, draw) => canvasTexture(w, h, (g, a, b) => { g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, a, b); });
  return {
    roof, gravel, pool, brick, zinc, steel, grate, windows,
    concrete: photo('concrete', { vertexColors: true, tone: [0.7, 0.68, 0.65], close: 0.8 }), plaster: photo('plaster', { vertexColors: true, tone: [0.86, 0.83, 0.79], close: 0.8 }), wood: photo('timber', { vertexColors: true, tone: [0.92, 0.88, 0.82], close: 0.6, along: [0.12, 1] }),
    clay: plain({ color: '#a65a3c', roughness: 0.85 }), dark: plain({ color: '#1b1d1f', roughness: 0.8 }), paint: plain({ roughness: 0.55 }), stripes: plain({ map: striped, roughness: 0.5 }),
    fence: plain({ map: net, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4, color: '#8d979a' }),
    letters: plain({ side: THREE.DoubleSide, alphaTest: 0.5, roughness: 0.5, map: type(1280, 340, (g, w, h) => { g.fillStyle = '#d8584a'; g.font = '700 330px "Barlow Condensed", "Arial Narrow", sans-serif'; [...'RATOS'].forEach((c, i) => g.fillText(c, (i + 0.5) * w / 5, h * 0.54)); }) }),
    sign: plain({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.7, map: type(1024, 512, (g, w, h) => { g.fillStyle = '#a8432f'; g.font = '700 400px "Barlow Condensed", "Arial Narrow", sans-serif'; g.fillText('42 F', w / 2, h * 0.54); }) }),
    lit: shine(1.0, 0.6, 0.3), glow: shine(9, 5.4, 2.4), beacon: shine(8, 0.8, 0.4)
  };
}

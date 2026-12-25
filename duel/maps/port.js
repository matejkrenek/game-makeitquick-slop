// Map of the duel: a container port at night in the rain, 64 x 40 m. Long lanes between containers, some of them open to walk through, under a portal crane.
// Everything has its twin turned half around the middle. Steps on steel plates and in puddles are heard far, on wet asphalt hardly
import * as THREE from 'three';
import { makeSurface, pace, rough, tiled } from 'engine';
import { blend, canvasTexture, clamp, createKit, dice, lamp, layer, sheltered, sky, soft, spotted, sunlight, upright } from './large/kit.js';
import { boards, cells } from './large/build.js';

const X = 32, Z = 20, { PI, sin, cos, abs, min, max, hypot, floor } = Math;
const MAST = [0.42, 0.78, -0.36];   // the floodlight of the crane, the only one with a shadow
const TALL = 2.59, WIDE = 2.44, SHORT = 6.06, LONG = 12.19;
const HUES = { red: '#a1392b', blue: '#2b5f8a', green: '#3b7257', orange: '#c56a26', grey: '#8b9296', white: '#c8cac4', teal: '#2d7f85', wine: '#6c2a35' };
// Containers of the north half: x, z, turn (0 = along x), length, colours from the ground up, open = one can walk through the lowest
const BOXES = [
  { at: [-13.4, -4.6], turn: 0, long: LONG, hues: ['blue', 'red'] },
  { at: [-4.2, -9.4], turn: 0, long: SHORT, hues: ['orange'], open: true },
  { at: [-22.6, -11.4], turn: PI / 2, long: SHORT, hues: ['green'], open: true },
  { at: [-15.2, -14.8], turn: 0, long: SHORT, hues: ['white', 'teal'] },
  { at: [6.6, -7.2], turn: PI / 2, long: SHORT, hues: ['grey', 'wine'] },
  { at: [9.4, -15.4], turn: 0, long: LONG, hues: ['teal', 'orange', 'blue'] },
  { at: [16.2, -8.2], turn: PI / 2, long: SHORT, hues: ['red'], open: true },
  { at: [25.4, -12.4], turn: PI / 2, long: LONG, hues: ['blue', 'white'] },
  { at: [-28.2, -4.4], turn: PI / 2, long: SHORT, hues: ['wine', 'grey'] }
];
const PLATES = [[-9, -12, 3, 2], [1.2, -14, 2.4, 3], [21, -3.4, 4, 2], [-20.4, -5.4, 2, 3], [11.6, -10.6, 3, 1.5]];   // steel on the ground: x, z, size
const POOLS = [[-7.6, -6.4, 2.2, 1.3], [12.2, -5, 1.9, 2.4], [-19, -9.4, 1.6, 2.6], [3, -11.2, 1.8, 1.4], [20.6, -14.6, 1.7, 2.6], [-26.2, -14.6, 2.6, 1.7], [-1.6, -17.2, 2.6, 1.1], [24.8, -3.2, 2, 1.2]];
const both = list => list.flatMap(({ at, r, min: a, max: b, ...o }) => at ? [{ ...o, at, r }, { ...o, at: at.map(v => -v), r }] : [{ ...o, min: a, max: b }, { ...o, min: b.map(v => -v), max: a.map(v => -v) }]);
const spread = ([x, z], w, d) => ({ min: [x - w / 2, z - d / 2], max: [x + w / 2, z + d / 2] });
const inside = ({ at, turn, long }) => spread(at, turn ? WIDE : long, turn ? long : WIDE);

export default {
  area: { min: [0.5 - X, 0.5 - Z], max: [X - 0.5, Z - 0.5] }, start: [-20, 0], air: 5, apart: 22,
  light: [-21, 2.4, 0.4],
  show: { at: [-21.1, 1.65], yaw: -0.38, eye: [-24, 1.35, 3], look: [-21.7, 1.05, 0.77], fov: 38 },
  room: 'yard', ground: 'asphalt',
  floors: both([
    ...POOLS.map(([x, z, a, b]) => ({ ground: 'puddle', at: [x, z], r: [a * 0.85, b * 0.85] })),
    ...PLATES.map(([x, z, w, d]) => ({ ground: 'metal', ...spread([x, z], w, d) })),
    ...BOXES.filter(b => b.open).map(b => ({ ground: 'wood', ...inside(b) }))
  ]),
  look: { exposure: 1.2, bloom: 0.14, aoReach: [0.55, 0.02], air: { beams: 0.05, lamps: 0.55, thick: 0.0055, low: 0.08, reach: 40 } },
  surfaces: createMaterials, build
};

async function build(stage, base, m) {
  const rest = pace(), { scene } = stage, kit = createKit(stage, m, base), time = { value: 0 };

  // ---- Ground
  kit.ground(2 * X + 4, 2 * Z + 4, 'concrete');
  const pools = POOLS.flatMap(([x, z, a, b]) => [[x, z, a, b], [-x, -z, a, b]]);
  scene.add(
    layer(m.asphalt, [-44, -34, 44, 34], () => 1, 0, 4),
    layer(m.pool, [-X, -Z, X, Z], (x, z) => max(0, ...pools.map(([u, v, a, b]) => 1.15 - 0.72 * hypot((x - u) / a, (z - v) / b))), 0.004)
  );
  // Painted lanes and the numbers of places
  const line = (w, d, x, z, tint = '#c9c7bb') => kit.box('paint', w, 0.004, d, [x, 0, z], { edge: 0, tint });
  for (const z of [-1.9, 1.9]) line(2 * X - 2, 0.14, 0, z, '#c79a2a');

  await rest();
  // The stack in the middle that nobody sees over
  kit.within([0, 0, 0], PI / 2, () => { container(kit, LONG, 'red', 0); container(kit, LONG, 'grey', TALL); });
  kit.twice(side => {
    for (const [i, { at: [x, z], turn, long, hues, open }] of BOXES.entries()) kit.within([x, 0, z], turn, () => hues.forEach((hue, j) => container(kit, long, side ? { red: 'teal', blue: 'orange', green: 'red', orange: 'green', grey: 'white', white: 'grey', teal: 'wine', wine: 'blue' }[hue] : hue, j * TALL, { open: open && !j, seed: i * 3 + j + side })));
    for (const [x, z, w, d] of PLATES) plate(kit, w, d, x, z);
    for (const [x, z, turn] of [[-7.3, -2.9, 0], [3.6, -4.2, PI / 2], [18.9, -1.9, PI / 2], [-24.6, -1.6, 0], [28.2, -4.8, 0]]) kit.within([x, 0, z], turn, () => barrier(kit));
    for (const [x, z, n, turn] of [[-17.6, -8.6, 2, 0.04], [0.8, -17.2, 2, -0.05], [11.4, -2.9, 1, 0.06], [20.4, -16.6, 2, 0], [-9.8, -17.4, 2, 0.03], [-28.6, -10.8, 1, -0.03]]) kit.within([x, 0, z], turn, () => crates(kit, n, side));
    for (const [x, z] of [[-9.9, -7.0], [14.2, -12.2], [-19.4, -17.6]]) kit.within([x, 0, z], x, () => spool(kit));
    for (const [x, z] of [[-6.4, -14.6], [-5.75, -14.9], [-6.2, -15.3], [21.7, -7.6], [22.3, -7.9], [-25.6, -7.4]]) kit.within([x, 0, z], z, () => drum(kit));
    kit.within([-24.8, 0, -17.2], 0.2, () => coils(kit)); kit.within([2.6, 0, -2.3], 0, () => coils(kit));
    kit.within([-12.2, 0, -10.6], 0.35, () => forklift(kit));
    for (const [x, z] of [[-26, -17.9], [-1.2, -18.6]]) kit.within([x, 0, z], 0, () => bollard(kit));
    crane(kit);
    edge(kit, side);
  });
  await rest();
  await kit.finish();

  // ---- Light: cold floodlights from the crane, warm lamps between the containers
  sunlight(scene, '#c6dcff', 2.5, MAST, [X + 1, Z + 1], { high: 8 });
  scene.add(new THREE.HemisphereLight('#6b88b2', '#55555d', 0.7));
  for (const [x, z] of [[-18.6, -1.9], [-8.4, -12.6], [12.6, -13], [1.4, -6.4], [21, -9.6]]) for (const s of [-1, 1]) lamp(scene, new THREE.Vector3(s * x, 3.6, s * z), '#ff9a3c', 34, 11);
  for (const s of [-1, 1]) lamp(scene, new THREE.Vector3(s * -22.4, 3, s * 3.2), '#cfe0ff', 16, 7);
  for (const { at: [x, z], open } of BOXES) if (open) for (const s of [-1, 1]) lamp(scene, new THREE.Vector3(s * x, 2.2, s * z), '#bfe0ff', 5, 5);
  scene.fog = new THREE.FogExp2('#1c2738', 0.013);
  scene.environmentIntensity = 1.1;
  scene.add(sky({ low: [0.075, 0.095, 0.14], high: [0.012, 0.02, 0.045], sun: [0.1, 0.12, 0.17], way: [-0.5, 0.35, 0.6], disc: 2, clouds: 0.9, cloud: [0.055, 0.062, 0.08] }));
  const covers = BOXES.flatMap(b => { const { min: a, max: c } = inside(b), h = b.hues.length * TALL; return [[a[0], a[1], c[0], c[1], h], [-c[0], -c[1], -a[0], -a[1], h]]; }).concat([[-WIDE / 2, -LONG / 2, WIDE / 2, LONG / 2, 2 * TALL]]);
  scene.add(rain(time, covers));
  return { surround: kit.surround, update(dt) { time.value += dt; } };
}

// ---- Things ----
// A container along x. y = where it stands, open = without its doors and with a floor to walk on
function container(kit, long, hue, y = 0, { open = false, seed = 1 } = {}) {
  const tint = HUES[hue], L = long / 2, W = WIDE / 2, H = TALL, put = (w, h, d, x, v, z, o = {}) => kit.box('steel', w, h, d, [x, y + v, z], { tint, edge: 0.012, ...o });
  // Frame
  for (const x of [-1, 1]) for (const z of [-1, 1]) put(0.16, H, 0.16, x * (L - 0.08), 0, z * (W - 0.08));
  for (const z of [-1, 1]) { put(long - 0.3, 0.16, 0.1, 0, 0, z * (W - 0.06)); put(long - 0.3, 0.1, 0.08, 0, H - 0.1, z * (W - 0.05)); }
  for (const x of [-1, 1]) { put(0.12, 0.16, WIDE - 0.3, x * (L - 0.07), open ? -0.12 : 0, 0); put(0.12, 0.12, WIDE - 0.3, x * (L - 0.07), H - 0.12, 0); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) for (const v of [0, H - 0.118]) kit.box('steel', 0.18, 0.118, 0.165, [x * (L - 0.088), y + v, z * (W - 0.08)], { tint: '#6d7072', edge: 0.008 });
  // Walls with ribs, drawn from both sides
  for (const z of [-1, 1]) kit.put('steel', ribs(long - 0.3, H - 0.24), [0, y + 0.15, z * (W - 0.06)], { tint, turn: z > 0 ? 0 : PI });
  kit.put('steel', ribs(WIDE - 0.28, long - 0.24, 0.02).rotateX(-PI / 2).rotateY(PI / 2), [L - 0.12, y + H - 0.045, 0], { tint });
  // Its number and a stripe of the company
  for (const z of [-1, 1]) { kit.put('sign', kit.materials.sign.userData.board(seed % 5), [z * (long > 7 ? 2.6 : open ? 0 : 0.9), y + 1.75, z * (W + 0.004)], { uv: 'own', turn: z > 0 ? 0 : PI, tint: hue === 'white' || hue === 'grey' ? '#27374a' : '#e8e6dc' }); }
  if (open) {
    kit.box('plywood', long - 0.1, 0.035, WIDE - 0.14, [0, y, 0], { edge: 0, uv: 'grain' });
    for (const z of [-1, 1]) kit.solid(long, H - 0.02, 0.12, [0, y, z * (W - 0.06)], 'metal');
    kit.solid(long, 0.1, WIDE, [0, y + H - 0.1, 0], 'metal');
    // Doors turned to the sides
    for (const x of [-1, 1]) for (const z of [-1, 1]) { kit.box('steel', 1.14, H - 0.24, 0.05, [x * (L - 0.6), y + 0.12, z * (W + 0.05)], { tint }); for (const u of [-0.25, 0.25]) kit.put('steel', new THREE.CylinderGeometry(0.017, 0.017, H - 0.3, 8), [x * (L - 0.6) + u, y + H / 2, z * (W + 0.1)], { tint: '#9a9da0' }); }
    kit.box('glow', 1.1, 0.03, 0.06, [0, y + H - 0.13, 0], { edge: 0, uv: 'own' });
    return;
  }
  // Doors on one end, a plain wall on the other
  kit.put('steel', ribs(WIDE - 0.3, H - 0.26), [-L + 0.05, y + 0.14, 0], { tint, turn: -PI / 2 });
  for (const z of [-1, 1]) {
    kit.box('steel', 0.05, H - 0.28, WIDE / 2 - 0.18, [L - 0.05, y + 0.15, z * (WIDE / 4 - 0.08)], { tint });
    for (const u of [0.24, 0.78]) { kit.put('steel', new THREE.CylinderGeometry(0.018, 0.018, H - 0.2, 8), [L + 0.0, y + H / 2, z * u], { tint: '#a9acae' }); kit.box('steel', 0.03, 0.03, 0.3, [L + 0.02, y + 1.05, z * u - 0.1], { edge: 0, tint: '#a9acae' }); for (const v of [0.35, H - 0.45]) kit.box('steel', 0.03, 0.05, 0.1, [L + 0.0, y + v, z * u], { edge: 0, tint: '#777' }); }
  }
  kit.solid(long, H, WIDE, [0, y, 0], 'metal');
}
// A wall of bent sheet, w along x from the middle, h up from zero, looks to +z
const made = new Map();
function ribs(w, h, deep = 0.034) {
  const key = [w, h, deep].join();
  if (!made.has(key)) {
    const n = Math.round(w / 0.28), step = w / n, points = [];
    for (let i = 0; i < n; i++) for (const [u, v] of [[0, 1], [0.26, 1], [0.5, 0], [0.76, 0]]) points.push([-w / 2 + (i + u) * step, v * deep]);
    points.push([w / 2, deep]);
    const pos = [], nor = [];
    for (let i = 0; i + 1 < points.length; i++) { const [a, c] = points[i], [b, d] = points[i + 1], l = hypot(b - a, d - c), nx = -(d - c) / l, nz = (b - a) / l; for (const [x, y, z] of [[a, 0, c], [b, 0, d], [b, h, d], [a, 0, c], [b, h, d], [a, h, c]]) { pos.push(x, y, z); nor.push(nx, 0, nz); } }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    made.set(key, g);
  }
  return made.get(key).clone();
}
function plate(kit, w, d, x, z) {
  kit.box('tread', w, 0.018, d, [x, 0, z], { edge: 0.006, tint: '#9b9a96' });
  for (const a of [-1, 1]) for (const b of [-1, 1]) kit.put('steel', upright([[0, 0.03], [0.012, 0.026], [0.012, 0]], 10), [x + a * (w / 2 - 0.12), 0.016, z + b * (d / 2 - 0.12)], { tint: '#777' });
  // Its edge is painted so that nobody trips
  for (const a of [-1, 1]) kit.box('stripes', w, 0.005, 0.09, [x, 0.016, z + a * (d / 2 - 0.05)], { edge: 0 });
}
function barrier(kit) {
  const s = new THREE.Shape([[-0.3, 0], [0.3, 0], [0.3, 0.09], [0.16, 0.34], [0.1, 0.92], [-0.1, 0.92], [-0.16, 0.34], [-0.3, 0.09]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: 2.36, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelOffset: -0.015, bevelSegments: 1 }).translate(0, 0, -1.18).rotateY(PI / 2);
  kit.put('concrete', g, [0, 0, 0]); for (const z of [-1, 1]) kit.put('stripes', new THREE.PlaneGeometry(2.2, 0.14), [0, 0.74, z * 0.127], { turn: [z * -0.1, z > 0 ? 0 : PI, 0] });
  kit.solid(2.4, 0.92, 0.34, [0, 0, 0], 'concrete'); kit.solid(2.4, 0.2, 0.6, [0, 0, 0], 'concrete', { walk: false });
}
// Wooden crates on pallets, 1.1 m each
function crates(kit, n, side) {
  const one = (x, y, z, w, h, turn, tint) => kit.within([x, y, z], turn, () => {
    kit.box('fresh', w, h, w, [0, 0, 0], { uv: 'grain', tint, edge: 0.008 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) kit.box('fresh', 0.09, h + 0.01, 0.09, [a * (w / 2 - 0.03), 0, b * (w / 2 - 0.03)], { uv: 'grain', tint: '#9c8467', edge: 0.006 });
    for (const a of [-1, 1]) for (const v of [0.02, h - 0.1]) { kit.box('fresh', w, 0.09, 0.03, [0, v, a * (w / 2 + 0.008)], { uv: 'grain', tint: '#9c8467', edge: 0.004 }); kit.box('fresh', 0.03, 0.09, w, [a * (w / 2 + 0.008), v, 0], { uv: 'grain', tint: '#9c8467', edge: 0.004 }); }
  });
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 1.24; for (const z of [-0.4, 0, 0.4]) kit.box('fresh', 1.15, 0.12, 0.1, [x, 0, z], { edge: 0, uv: 'grain', tint: '#8d775c' }); one(x, 0.12, 0, 1.1, 1.0, 0, i ? '#d3b48a' : '#c0a27c'); }
  if (n > 1) { one(-0.6 + 0.1 * side, 1.12, 0, 0.8, 0.72, 0.12, '#cbb08a'); kit.solid(0.86, 0.74, 0.86, [-0.6, 1.12, 0], 'wood'); }
  kit.solid(n * 1.24 - 0.1, 1.12, 1.14, [0, 0, 0], 'wood');
}
function spool(kit) {
  for (const z of [-0.42, 0.42]) kit.put('fresh', new THREE.CylinderGeometry(0.72, 0.72, 0.09, 30).rotateX(PI / 2), [0, 0.72, z], { tint: '#b3956c' });
  kit.put('rubber', new THREE.CylinderGeometry(0.52, 0.52, 0.76, 28).rotateX(PI / 2), [0, 0.72, 0], { tint: '#25282b' });
  for (let i = 0; i < 9; i++) kit.put('rubber', new THREE.TorusGeometry(0.52, 0.04, 6, 26), [0, 0.72, -0.34 + i * 0.085], { tint: '#1d2022' });
  kit.solid(1.2, 1.38, 0.95, [0, 0, 0], 'wood', { shot: false }); kit.shape(new THREE.CylinderGeometry(0.7, 0.7, 0.94, 18).rotateX(PI / 2), [0, 0.72, 0], 'wood');
}
function drum(kit) {
  const tint = kit.rnd.pick(['#2f5b80', '#9a4a22', '#5a6a3c', '#a5882f']);
  kit.put('steel', upright([[0, 0], [0, 0.285], [0.02, 0.29], [0.29, 0.285], [0.3, 0.297], [0.32, 0.285], [0.58, 0.285], [0.6, 0.297], [0.62, 0.285], [0.86, 0.29], [0.88, 0.285], [0.88, 0.27], [0.865, 0.26], [0.865, 0]], 24), [0, 0, 0], { tint });
  kit.solid(0.52, 0.88, 0.52, [0, 0, 0], 'metal', { shot: false }); kit.shape(new THREE.CylinderGeometry(0.29, 0.29, 0.88, 16), [0, 0.44, 0], 'metal');
}
// Thick rope, coiled, low enough to step over
function coils(kit) { for (let i = 0; i < 4; i++) kit.put('rope', new THREE.TorusGeometry(0.42 - i * 0.012, 0.045, 7, 30).rotateX(PI / 2), [0.02 * sin(i * 3), 0.045 + i * 0.08, 0.02 * cos(i * 5)], { tint: '#a08a62' }); kit.put('rope', new THREE.TorusGeometry(0.29, 0.045, 7, 26).rotateX(PI / 2), [0, 0.05, 0], { tint: '#93805c' }); }
function bollard(kit) { kit.put('steel', upright([[0, 0.3], [0.04, 0.3], [0.08, 0.18], [0.42, 0.17], [0.5, 0.27], [0.6, 0.25], [0.64, 0]], 24, 0.02), [0, 0, 0], { tint: '#4a4a48' }); kit.solid(0.44, 0.62, 0.44, [0, 0, 0], 'metal'); }
function forklift(kit) {
  const tint = '#d29a1c', dark = '#26282a', wheel = (x, z, r) => { kit.put('rubber', new THREE.CylinderGeometry(r, r, 0.22, 24).rotateX(PI / 2), [x, r, z], { tint: '#1a1b1c' }); kit.put('steel', new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.23, 16).rotateX(PI / 2), [x, r, z], { tint: '#b9b5a6' }); };
  kit.box('steel', 1.9, 0.5, 1.0, [-0.1, 0.24, 0], { tint, edge: 0.06 }); kit.box('steel', 0.62, 0.62, 1.04, [-0.8, 0.5, 0], { tint, edge: 0.12 }); kit.box('steel', 0.7, 0.06, 0.8, [0.35, 0.74, 0], { tint: dark });
  kit.box('rubber', 0.5, 0.12, 0.5, [-0.28, 0.86, 0], { tint: dark, edge: 0.04 }); kit.box('rubber', 0.1, 0.5, 0.48, [-0.52, 0.95, 0], { tint: dark, edge: 0.04 });
  for (const [x, z] of [[-0.62, -0.46], [-0.62, 0.46], [0.62, -0.46], [0.62, 0.46]]) kit.box('steel', 0.06, 1.35, 0.06, [x, 0.74, z], { tint: dark }); kit.box('steel', 1.36, 0.05, 1.0, [0, 2.08, 0], { tint: dark });
  for (const z of [-0.3, 0.3]) { kit.box('steel', 0.12, 2.1, 0.1, [0.98, 0.1, z], { tint: dark }); kit.box('steel', 1.1, 0.04, 0.12, [1.6, 0.12, z * 0.8], { tint: '#8c8c88' }); }
  for (const y of [0.3, 1.1, 2.0]) kit.box('steel', 0.08, 0.1, 0.7, [0.98, y, 0], { tint: dark });
  kit.put('steel', new THREE.TorusGeometry(0.16, 0.016, 6, 22), [0.36, 1.2, 0], { tint: dark, turn: [0, PI / 2, 0] }); kit.put('beacon', new THREE.SphereGeometry(0.06, 12, 8), [-0.5, 2.18, 0], { uv: 'own' });
  wheel(0.62, -0.52, 0.32); wheel(0.62, 0.52, 0.32); wheel(-0.72, -0.5, 0.27); wheel(-0.72, 0.5, 0.27);
  kit.solid(2.1, 1.05, 1.1, [-0.02, 0, 0], 'metal'); kit.solid(0.14, 2.1, 0.74, [0.98, 0.1, 0], 'metal', { walk: false }); kit.solid(1.36, 0.06, 1, [0, 2.08, 0], 'metal', { walk: false });
}
// Half of the portal crane: one pair of legs. Its girders go over the whole yard
function crane(kit) {
  const tint = '#c7801f';
  for (const z of [-17.4, 17.4]) {
    kit.block('steel', 1.1, 0.9, 2.6, [-19.6, 0.12, z], 'metal', { tint, edge: 0.04 });
    for (const s of [-1, 1]) kit.put('rubber', new THREE.CylinderGeometry(0.4, 0.4, 0.3, 20).rotateZ(PI / 2), [-19.6, 0.4, z + s * 0.9], { tint: '#1a1b1c' });
    kit.box('steel', 0.7, 13, 0.7, [-19.6, 1.0, z], { tint, edge: 0.03 }); kit.solid(0.7, 9, 0.7, [-19.6, 1, z], 'metal', { walk: false });
    kit.box('stripes', 0.72, 0.9, 0.72, [-19.6, 1.2, z], { edge: 0.01 });
    for (let i = 0; i < 22; i++) kit.box('steel', 0.04, 0.03, 0.4, [-19.6 + 0.45, 2.4 + i * 0.5, z], { edge: 0, tint: '#d8b13a' });
  }
  kit.box('steel', 0.9, 1.3, 36, [-19.6, 13.8, 0], { tint, edge: 0.03 });
  kit.box('steel', 39, 0.9, 0.7, [0, 14.4, -4.2], { tint, edge: 0.03 });
  for (let i = 0; i < 26; i++) kit.put('steel', new THREE.BoxGeometry(0.09, 1.7, 0.09), [-18.5 + i * 1.5, 15.9, -4.2], { tint, turn: [0, 0, i % 2 ? 0.75 : -0.75] }); kit.box('steel', 39, 0.12, 0.12, [0, 16.5, -4.2], { tint });
  for (const x of [-14, -6, 6]) { kit.box('steel', 0.9, 0.3, 0.5, [x, 13.95, -4.2], { tint: '#2a2c2e' }); kit.box('flood', 0.8, 0.02, 0.4, [x, 13.93, -4.2], { edge: 0, uv: 'own' }); }
}
// What closes the yard: a warehouse along the north, containers behind a wall on the short sides
function edge(kit, side) {
  const wallTint = side ? '#6d7f8a' : '#8a6f62';
  kit.put('steel', ribs(2 * X, 7.2, 0.05), [0, 0.9, -Z], { tint: wallTint }); kit.box('concrete', 2 * X, 0.9, 0.24, [0, 0, -Z - 0.06], { edge: 0.01 });
  kit.solid(2 * X + 2, 8, 1, [0, 0, -Z - 0.5], 'metal');
  for (const x of [-24, -8, 8, 24]) {
    // Rolling gates with a lamp over them
    kit.box('steel', 4.6, 3.6, 0.1, [x, 0, -Z + 0.07], { tint: '#5c6469' }); for (let i = 0; i < 17; i++) kit.box('steel', 4.4, 0.03, 0.04, [x, 0.15 + i * 0.2, -Z + 0.13], { edge: 0, tint: '#474e53' });
    for (const s of [-1, 1]) kit.box('stripes', 0.16, 3.6, 0.16, [x + s * 2.36, 0, -Z + 0.1], { edge: 0.01 });
    kit.box('steel', 0.5, 0.14, 0.3, [x, 4.0, -Z + 0.18], { tint: '#222' }); kit.box('glow2', 0.42, 0.02, 0.22, [x, 3.98, -Z + 0.18], { edge: 0, uv: 'own' });
    kit.put('sign', kit.materials.sign.userData.board(5 + (x + 24) / 16 + side * 4), [x + 3.6, 2.7, -Z + 0.07], { uv: 'own', tint: '#d9d5c4' });
  }
  for (const x of [-16, 0, 16]) for (let i = 0; i < 5; i++) kit.box('steel', 1.2, 0.9, 0.04, [x - 2.8 + i * 1.4, 5.6, -Z + 0.05], { edge: 0, tint: i % 2 ? '#1a2530' : '#223140' });
  // Short side: wall of concrete, a fence on it, piles of containers behind
  kit.box('concrete', 0.3, 1.2, 2 * Z, [-X, 0, 0], { edge: 0.02 }); kit.solid(0.8, 8, 2 * Z + 1, [-X - 0.24, 0, 0], 'metal', { shot: false }); kit.shape(new THREE.BoxGeometry(0.3, 1.2, 2 * Z), [-X, 0.6, 0], 'concrete');
  for (let i = 0; i <= 13; i++) kit.put('steel', new THREE.CylinderGeometry(0.03, 0.03, 2, 8), [-X, 2.1, -Z + i * 2 * Z / 13], { tint: '#8d9294' });
  const mesh = new THREE.PlaneGeometry(2 * Z, 1.8), uv = mesh.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * 2 * Z, uv.getY(i) * 1.8);
  kit.put('fence', mesh, [-X, 2.1, 0], { uv: 'own', turn: PI / 2, tint: '#a3a8aa' });
  const names = Object.keys(HUES);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - (i % 2); j++) kit.within([-X - 2.3, j * TALL, -13 + i * 13], PI / 2, () => { kit.box('steel', LONG, TALL - 0.04, WIDE, [0, 0, 0], { tint: HUES[names[(i * 3 + j + side * 2) % 8]], far: true, edge: 0 }); kit.put('steel', ribs(LONG - 0.3, TALL - 0.2), [0, 0.1, WIDE / 2], { tint: HUES[names[(i * 3 + j + side * 2) % 8]], far: true }); });
}

// Drops as short lines that fall around the eyes, none of them under a roof
function rain(time, covers) {
  const n = 2600, S = 22, H = 11, rnd = dice(17), g = new THREE.InstancedBufferGeometry(), seeds = new Float32Array(n * 4);
  for (let i = 0; i < seeds.length; i++) seeds[i] = rnd();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4)); g.instanceCount = n;
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { time, covers: { value: covers.map(([a, b, c, d]) => new THREE.Vector4(a, b, c, d)) }, tops: { value: covers.map(c => c[4]) } },
    vertexShader: `attribute vec4 seed; uniform float time; uniform vec4 covers[${covers.length}]; uniform float tops[${covers.length}]; varying float seen;
      void main() {
        vec3 at = seed.xyz * vec3(${S}.0, ${H}.0, ${S}.0) + vec3(time * 0.9, -time * (8.5 + seed.w * 2.5), 0.0);
        at.xz = mod(at.xz - cameraPosition.xz, ${S}.0) - ${S / 2}.0 + cameraPosition.xz; at.y = mod(at.y, ${H}.0);
        seen = 1.0;
        for (int i = 0; i < ${covers.length}; i++) if (at.x > covers[i].x && at.x < covers[i].z && at.z > covers[i].y && at.z < covers[i].w && at.y < tops[i]) seen = 0.0;
        vec4 low = viewMatrix * vec4(at, 1.0), high = viewMatrix * vec4(at + vec3(-0.035, 0.34, 0.0), 1.0), v = mix(low, high, position.y);
        float far = -v.z; seen *= smoothstep(0.7, 1.6, far) * smoothstep(11.0, 6.0, far);
        v.x += position.x * (0.0016 + 0.0006 * far);
        gl_Position = seen > 0.0 ? projectionMatrix * v : vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: 'varying float seen; void main() { gl_FragColor = vec4(0.5, 0.6, 0.78, 0.2 * seen); }' }));
  o.frustumCulled = false; o.raycast = () => {}; o.matrixAutoUpdate = false;
  return o;
}

// ---- Surfaces ----
function createMaterials() {
  const cloud = rough('port-cloud', 3, 3, 5), grit = rough('port-grit', 64, 64, 3), lump = rough('port-lump', 8, 8, 4), fine = tiled('port-fine', 256), run = rough('port-run', 24, 3, 3), stone = cells(61, 90), drops = cells(71, 9);
  const make = o => makeSurface({ size: 512, vertexColors: true, ...o });
  const asphalt = spotted(makeSurface({ metres: 1.8, close: 0.8, size: 1024, sharp: 16, paint(p, x, y) {
    const s = stone(x, y), k = 1 - soft(0.25, 0.6, s.near), g = grit(x, y), crack = soft(0.008, 0.002, abs(cloud(x, y) - 0.5)) * soft(0.5, 0.65, lump(y, x));
    p.color = blend([0.17, 0.175, 0.185], blend([0.27, 0.275, 0.28], [0.44, 0.43, 0.41], s.id), k * 0.8).map(v => v * (1 - crack * 0.6)); p.height = k * 0.0028 + g * 0.001 - crack * 0.004; p.rough = 0.5 - k * 0.16 + g * 0.1;
  } }), { spots: 0.3, size: 6, wet: 0.55 });
  // Water over the asphalt, still and dark, broken only by drops
  const pool = spotted(makeSurface({ metres: 1.6, size: 512, sharp: 16, paint(p, x, y) { const c = drops(x, y), r = c.near; p.color = [0.11, 0.12, 0.135]; p.height = c.id > 0.45 ? sin(min(r * 5, 3) * 2 * PI) * 0.0007 * max(0, 1 - r * 1.6) : 0; p.rough = 0.12; } }), { spots: 0, edge: 0.35 });
  const steel = make({ metres: 2.2, close: 0.4, paint(p, x, y) { const g = grit(x, y), r = soft(0.62, 0.8, lump(x, y) * 0.6 + run(x, y) * 0.3 + g * 0.1), w = soft(0.45, 0.75, run(x, y)) * 0.2; p.color = blend([0.92, 0.92, 0.92].map(v => v * (0.84 + 0.16 * cloud(x, y) - w)), [0.56, 0.38, 0.27], r * 0.6); p.height = g * 0.0005 - r * 0.0007; p.rough = 0.36 + r * 0.4 + g * 0.12; } });
  const concrete = make({ metres: 2.4, close: 1, paint(p, x, y) { const c = cloud(x, y), g = grit(x, y), w = soft(0.45, 0.7, run(x, y)); p.color = blend([0.42, 0.42, 0.41], [0.62, 0.61, 0.59], c * 0.6 + g * 0.4).map(v => v * (1 - 0.3 * w)); p.height = g * 0.0014 + c * 0.003; p.rough = 0.62 + g * 0.2; } });
  // Steel with raised drops against slipping
  const tread = make({ metres: 0.32, paint(p, x, y) { const u = x * 8, v = y * 8, i = floor(u), j = floor(v), a = u - i - 0.5, b = v - j - 0.5, t = (i + j) % 2 ? PI / 4 : -PI / 4, q = a * cos(t) + b * sin(t), r = -a * sin(t) + b * cos(t), h = soft(1, 0.7, hypot(q / 0.42, r / 0.13)), g = grit(x, y); p.color = blend([0.46, 0.44, 0.42], [0.8, 0.79, 0.77], h * 0.7 + g * 0.2); p.height = h * 0.0022; p.rough = 0.42 - h * 0.12 + g * 0.1; p.metal = 0.75; } });
  const plywood = boards({ metres: 2.4, rows: 4, low: [0.42, 0.3, 0.19], high: [0.66, 0.5, 0.34], gap: 0.006, rise: 0.002, seed: 'port-ply', shine: 0.55 });
  const fresh = boards({ metres: 1, rows: 7, low: [0.6, 0.46, 0.31], high: [0.92, 0.77, 0.57], gap: 0.03, seed: 'port-crate' });
  const plain = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const wearing = canvasTexture(512, 512, (g, n) => { const rnd = dice(8); g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { g.globalAlpha = rnd.of(0.2, 0.9); g.fillRect(rnd() * n, rnd() * n, rnd.of(1, 9), rnd.of(1, 6)); } });
  wearing.wrapS = wearing.wrapT = THREE.RepeatWrapping;
  const striped = canvasTexture(256, 256, (g, n) => { g.fillStyle = '#c99a12'; g.fillRect(0, 0, n, n); g.fillStyle = '#121212'; for (let k = -n; k < n; k += n / 2) { g.beginPath(); g.moveTo(k, n); g.lineTo(k + n / 4, n); g.lineTo(k + n * 1.25, 0); g.lineTo(k + n, 0); g.fill(); } });
  striped.wrapS = striped.wrapT = THREE.RepeatWrapping; striped.repeat.set(2, 2);
  const net = canvasTexture(128, 128, (g, n) => { g.strokeStyle = '#fff'; g.lineWidth = 9; for (const [a, b, c, d] of [[0, 0, n, n], [n, 0, 0, n]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } });
  net.wrapS = net.wrapT = THREE.RepeatWrapping; net.repeat.set(9, 9);
  const words = ['NORDWIND', 'BALTICA', 'OCEANIC', 'MERIDIAN', 'KORMORAN', 'A 1', 'A 2', 'A 3', 'A 4', 'B 1', 'B 2', 'B 3', 'B 4'];
  const sign = plain({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.6, map: canvasTexture(1024, 2048, (g, w, h) => { const rnd = dice(6), row = h / 13; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${row * 0.86}px "Barlow Condensed", "Arial Narrow", sans-serif`; words.forEach((t, i) => g.fillText(t, w / 2, row * (i + 0.54), w * 0.96)); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2600; i++) { g.globalAlpha = rnd.of(0.1, 0.7); g.fillRect(rnd() * w, rnd() * h, rnd.of(1, 6), rnd.of(1, 9)); } }) });
  sign.userData.board = i => { const g = new THREE.PlaneGeometry(i < 5 ? 3.2 : 2.6, i < 5 ? 0.5 : 0.4), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / 13); return g; };
  const shine = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
  const m = {
    asphalt, pool, steel, concrete, tread, plywood, fresh, sign,
    paint: plain({ map: wearing, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.45 }),
    stripes: plain({ map: striped, roughness: 0.5 }), rubber: plain({ roughness: 0.75 }), rope: plain({ roughness: 0.95 }), fence: plain({ map: net, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4 }),
    glow: shine(5, 6.6, 8), glow2: shine(9, 5, 2), flood: shine(22, 26, 32), beacon: shine(9, 3, 0.4)
  };
  steel.side = THREE.DoubleSide;
  return sheltered(m, BOXES.filter(b => b.open).flatMap(b => { const { min: a, max: c } = inside(b); return [[a[0] + 0.05, a[1] + 0.05, c[0] - 0.05, c[1] - 0.05, TALL - 0.02], [0.05 - c[0], 0.05 - c[1], -a[0] - 0.05, -a[1] - 0.05, TALL - 0.02]]; }), 0.6);
}

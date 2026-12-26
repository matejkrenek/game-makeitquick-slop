// The lifting platform on scissors: a small electric machine that carries whoever stands on it up and down. It is as wide up as it is down and nobody gets under it, so ways along the ground stay the same.
//   const lifter = await createLifter(stage, materials, kit, { at, turn }, { top, rnd });   while the map is built, kit has what never moves
//   It is one of the `uses` of a map, see arena/uses.js: state 0 = down, 1 = up;   lifter.update(dt, say) in every picture;   lifter.onMove = (box, by) => {} its deck `box` has moved so many metres;   lifter.surround(gun);   lifter.root = what moves, for a replay
// How high it goes is in plan.js, highestOf()
import * as THREE from 'three';
import { createKit } from '../../../duel/maps/large/kit.js';
import { bar, pipe } from '../things.js';
import { board, sign } from './signs.js';
import { PIECES } from './plan.js';
import { cyl, wheel } from './site.js';

const { PI, asin, atan2, cos, sin, min, abs } = Math;
const SPEED = 0.42, HUM = 0.85, BEEP = 0.9;   // m/s, s between two sounds of the motor and of the horn
const [[W, LOW, D], [, FENCE]] = PIECES.lifter, BASE = 0.42, UNDER = 0.1, STAGES = 3, LONG = 1.5, PIN = -0.74;   // m: the deck and how high it is folded, the rails, top of the chassis, thickness of the deck, pairs of arms over each other, length of an arm, where their fixed ends are
const YELLOW = '#d39a16', BLACK = '#1d2022', GREY = '#7f878a', PALE = '#c4c8c5', STEEL = '#9aa1a3';
const smooth = k => k * k * (3 - 2 * k);

// ---- What stays on the ground ----
function chassis(kit, tint) {
  const paint = { tint, edge: 0.015 }, dark = { tint: BLACK, edge: 0.008 };
  kit.box('painted', W - 0.12, 0.2, 0.58, [0, 0.15, 0], paint); kit.box('painted', W - 0.3, 0.05, 0.66, [0, BASE - 0.07, 0], dark);
  // Doors over the batteries and the pump: a rim, hinges, a latch, slots for the air
  for (const s of [-1, 1]) kit.within([0, 0, 0], s > 0 ? 0 : PI, () => {
    kit.box('painted', 0.86, 0.29, 0.14, [0, 0.12, 0.37], { ...paint, edge: 0.03 }); kit.box('painted', 0.78, 0.21, 0.012, [0, 0.16, 0.442], { ...paint, edge: 0.004 });
    for (const x of [-0.28, 0.28]) kit.box('iron', 0.09, 0.022, 0.02, [x, 0.375, 0.442], { tint: GREY, edge: 0.004 }); kit.box('iron', 0.07, 0.035, 0.014, [0, 0.18, 0.452], { tint: BLACK, edge: 0.004 }); kit.box('iron', 0.018, 0.03, 0.012, [0.012, 0.182, 0.461], { tint: PALE, edge: 0.003 });
    for (let i = 0; i < 6; i++) kit.box('dark', 0.15, 0.009, 0.004, [s * 0.27, 0.2 + i * 0.022, 0.448], { edge: 0 });
    for (const x of [-0.36, 0.36]) for (const y of [0.18, 0.35]) kit.put('iron', new THREE.CylinderGeometry(0.008, 0.008, 0.008, 6).rotateX(PI / 2), [x, y, 0.45], { tint: PALE });
    // The bar that comes down so that it cannot tip over a hole, and a shoe to tie it down
    kit.box('iron', 1.02, 0.045, 0.025, [0, 0.055, 0.4], { tint: GREY, edge: 0.005 }); for (const x of [-0.42, 0.42]) kit.box('iron', 0.03, 0.09, 0.02, [x, 0.07, 0.395], { tint: GREY, edge: 0.003 });
  });
  for (const a of [-1, 1]) for (const b of [-1, 1]) { wheel(kit, 0.165, 0.115, [a * 0.66, 0.165, b * 0.405], a > 0 ? PALE : tint); kit.box('painted', 0.4, 0.03, 0.15, [a * 0.68, 0.345, b * 0.395], paint); }
  // The steps at the end where one gets on, lamps and a hook at the other one
  for (const s of [-1, 1]) kit.box('painted', 0.03, 0.42, 0.035, [-W / 2 + 0.03, 0.14, s * 0.2], { tint: YELLOW, edge: 0.004 }); for (const y of [0.2, 0.5]) { kit.box('painted', 0.075, 0.025, 0.4, [-W / 2 + 0.045, y, 0], { tint: YELLOW, edge: 0.004 }); for (let i = 0; i < 7; i++) kit.box('iron', 0.05, 0.006, 0.012, [-W / 2 + 0.045, y + 0.025, (i - 3) * 0.055], { tint: STEEL, edge: 0 }); }
  kit.box('stripes', 0.006, 0.09, 0.5, [W / 2 - 0.056, 0.2, 0], { edge: 0 }); for (const s of [-1, 1]) { cyl(kit, 'iron', 0.032, 0.02, [W / 2 - 0.055, 0.31, s * 0.2], { lie: 'x', seg: 18, tint: BLACK }); cyl(kit, 'lit', 0.024, 0.006, [W / 2 - 0.044, 0.31, s * 0.2], { lie: 'x', seg: 16, tint: '#8f1d12' }); } kit.put('iron', new THREE.TorusGeometry(0.035, 0.009, 7, 16), [W / 2 - 0.05, 0.16, 0], { tint: GREY });
  // Rails in which the loose ends of the arms slide, their feet, the lower controls with a key and a red button
  for (const s of [-1, 1]) { kit.box('iron', 0.62, 0.05, 0.02, [0.44, BASE - 0.02, s * 0.335], { tint: STEEL, edge: 0.004 }); kit.box('iron', 0.62, 0.012, 0.06, [0.44, BASE - 0.02, s * 0.315], { tint: GREY, edge: 0 }); kit.box('iron', 0.1, 0.09, 0.02, [PIN, BASE - 0.02, s * 0.335], { tint: STEEL, edge: 0.006 }); }
  kit.within([-0.67, 0.38, 0.472], [-0.25, 0, 0], () => { kit.box('painted', 0.2, 0.15, 0.03, [0, 0, 0], { tint: '#31383b', edge: 0.008 }); cyl(kit, 'plastic', 0.021, 0.022, [0.055, 0.075, 0.024], { lie: 'z', seg: 18, tint: '#b3231a' }); cyl(kit, 'iron', 0.013, 0.012, [0, 0.075, 0.02], { lie: 'z', seg: 14, tint: PALE }); for (const [y, c] of [[0.1, '#2f8f45'], [0.05, PALE]]) cyl(kit, 'plastic', 0.011, 0.012, [-0.055, y, 0.02], { lie: 'z', seg: 14, tint: c }); });
  kit.put('rubber', pipe([[-0.6, 0.4, 0.45], [-0.5, 0.43, 0.38], [-0.45, 0.42, 0.25], [-0.36, 0.44, 0.06]], 0.01, 6, 14), [0, 0, 0], { tint: '#17181a' });
  cyl(kit, 'iron', 0.04, 0.12, [-0.4, BASE + 0.03, 0], { lie: 'z', seg: 16, tint: GREY });
  sign(kit, 0.17, 'load', [0.27, 0.355, -0.449], PI, { bolts: 0 }); sign(kit, 0.15, 'doors', [-0.29, 0.35, -0.449], PI, { bolts: 0 });
  // Oil under the pump
  kit.put('grime', new THREE.CircleGeometry(0.4, 18).rotateX(-PI / 2), [0.2, 0.0045, 0.3], { uv: 'own', tint: '#5a4c3a' });
}

// ---- What goes up ----
// Its deck, y = 0 is where one stands. Both ends are open, or whoever stands in the middle could not be reached
function deck(kit, tint) {
  const paint = { tint, edge: 0.008 }, rail = { tint: YELLOW }, z = D / 2 - 0.03, x = W / 2 - 0.03;
  for (const s of [-1, 1]) { kit.box('painted', W, UNDER - 0.012, 0.05, [0, -UNDER, s * (D / 2 - 0.025)], paint); kit.box('painted', 0.05, UNDER - 0.012, D - 0.1, [s * (W / 2 - 0.025), -UNDER, 0], paint); kit.box('iron', 0.72, 0.05, 0.02, [0.39, -UNDER - 0.01, s * 0.335], { tint: STEEL, edge: 0.004 }); kit.box('iron', 0.1, 0.09, 0.02, [PIN, -UNDER - 0.05, s * 0.335], { tint: STEEL, edge: 0.006 }); }
  for (const u of [-0.6, -0.2, 0.2, 0.6]) kit.box('iron', 0.05, 0.05, D - 0.1, [u, -UNDER + 0.03, 0], { tint: GREY, edge: 0 });
  // Checker plate, worn where people stood
  kit.box('iron', W - 0.01, 0.012, D - 0.01, [0, -0.012, 0], { tint: '#6d7477', edge: 0.003 });
  for (let i = 0; i < 24; i++) for (let j = 0; j < 11; j++) kit.put('iron', new THREE.BoxGeometry(0.045, 0.004, 0.01), [(i - 11.5) * 0.077, 0.001, (j - 5) * 0.078], { turn: (i + j) % 2 ? PI / 4 : -PI / 4, tint: abs(i - 11) < 6 && abs(j - 5) < 3 ? '#a3a9ab' : '#7f878a' });
  for (const s of [-1, 1]) kit.box('stripes', W - 0.16, 0.06, 0.004, [0, -0.085, s * (D / 2 + 0.001)], { edge: 0 }); for (const s of [-1, 1]) kit.box('stripes', 0.004, 0.06, D - 0.16, [s * (W / 2 + 0.001), -0.085, 0], { edge: 0 });
  for (const s of [-1, 1]) {
    // Rails: one bent tube from end to end, one lower, posts in sockets with pins, a board at the feet
    kit.put('painted', pipe([[-x, 0.02, s * z], [-x, FENCE - 0.12, s * z], [-x + 0.03, FENCE - 0.04, s * z], [-x + 0.12, FENCE - 0.02, s * z], [0, FENCE - 0.02, s * z], [x - 0.12, FENCE - 0.02, s * z], [x - 0.03, FENCE - 0.04, s * z], [x, FENCE - 0.12, s * z], [x, 0.02, s * z]], 0.02, 10, 70), [0, 0, 0], rail);
    cyl(kit, 'painted', 0.016, 2 * x, [0, 0.52, s * z], { lie: 'x', seg: 10, ...rail }); for (const u of [-0.32, 0.32]) cyl(kit, 'painted', 0.018, FENCE - 0.04, [u, FENCE / 2 - 0.01, s * z], { seg: 10, ...rail });
    for (const u of [-x, -0.32, 0.32, x]) { kit.box('iron', 0.055, 0.13, 0.055, [u, 0, s * z], { tint: GREY, edge: 0.006 }); cyl(kit, 'iron', 0.007, 0.085, [u, 0.09, s * z], { lie: 'z', seg: 8, tint: PALE }); }
    kit.box('painted', 2 * x, 0.14, 0.012, [0, 0.005, s * (z - 0.012)], { tint: '#b98a12', edge: 0.003 });
  }
  // The gate, thrown open against the rail, and the chain of the other end that hangs from its post
  kit.within([x + 0.012, 0, z + 0.035], PI - 0.06, () => { const top = FENCE - 0.1; kit.put('painted', pipe([[0, 0.3, 0], [0, top - 0.05, 0], [0.05, top, 0], [0.72, top, 0], [0.77, top - 0.05, 0], [0.77, 0.35, 0], [0.72, 0.3, 0], [0.03, 0.3, 0]], 0.014, 8, 50), [0, 0, 0], rail); cyl(kit, 'painted', 0.011, 0.75, [0.385, 0.6, 0], { lie: 'x', seg: 8, ...rail }); for (const y of [0.42, top - 0.14]) cyl(kit, 'iron', 0.022, 0.06, [0, y, 0], { seg: 12, tint: GREY }); kit.box('iron', 0.07, 0.05, 0.03, [0.76, 0.62, 0], { tint: BLACK, edge: 0.006 }); });
  for (let i = 0; i < 17; i++) kit.put('iron', new THREE.TorusGeometry(0.014, 0.0035, 5, 10).scale(0.75, 1.25, 1), [-x - 0.012, FENCE - 0.13 - i * 0.026, -z + 0.03 + 0.012 * sin(i * 0.7)], { tint: PALE, turn: i % 2 ? PI / 2 : 0 }); kit.put('iron', new THREE.TorusGeometry(0.02, 0.005, 6, 14, 4.6), [-x - 0.012, FENCE - 0.59, -z + 0.03], { tint: '#b3231a' });
  // The controls on the rail: a box with a stick under a guard, a red button, lamps, a plate, its cable
  kit.within([0.56, FENCE - 0.3, -z + 0.085], 0, () => {
    kit.box('painted', 0.26, 0.2, 0.12, [0, 0, 0], { tint: '#31383b', edge: 0.014 }); kit.box('painted', 0.28, 0.02, 0.15, [0, 0.2, 0.006], { tint: YELLOW, edge: 0.006 }); for (const u of [-0.09, 0.09]) kit.box('iron', 0.03, 0.05, 0.09, [u, 0.17, -0.07], { tint: GREY, edge: 0.004 });
    cyl(kit, 'rubber', 0.026, 0.03, [-0.05, 0.235, 0.01], { r2: 0.014, seg: 16, tint: '#17181a' }); bar(kit, 'iron', [-0.05, 0.24, 0.01], [-0.045, 0.31, 0.022], 0.007, { tint: PALE }); kit.put('plastic', new THREE.SphereGeometry(0.021, 16, 12).scale(1, 1.25, 1), [-0.044, 0.325, 0.025], { tint: BLACK }); kit.put('painted', pipe([[-0.11, 0.22, 0.05], [-0.11, 0.3, 0.06], [-0.09, 0.325, 0.062], [-0.01, 0.325, 0.062], [0.01, 0.3, 0.06], [0.01, 0.22, 0.05]], 0.006, 7, 26), [0, 0, 0], { tint: YELLOW });
    cyl(kit, 'plastic', 0.03, 0.012, [0.075, 0.226, 0.01], { seg: 20, tint: YELLOW }); cyl(kit, 'plastic', 0.022, 0.026, [0.075, 0.244, 0.01], { r2: 0.02, seg: 18, tint: '#b3231a' });
    for (const [u, c] of [[-0.08, '#79ff9a'], [-0.045, '#d9a514']]) cyl(kit, 'lit', 0.008, 0.006, [u, 0.165, 0.061], { lie: 'z', seg: 12, tint: c }); kit.put('boards', board(0.12, 0.12, 'load'), [0.05, 0.1, 0.0615], { uv: 'own' }); cyl(kit, 'iron', 0.012, 0.01, [-0.075, 0.09, 0.062], { lie: 'z', seg: 14, tint: PALE });
  });
  kit.put('rubber', pipe([[0.5, FENCE - 0.3, -z + 0.06], [0.48, FENCE - 0.45, -z + 0.05], [0.36, 0.4, -z + 0.035], [0.35, 0.15, -z + 0.04], [0.4, 0.02, -z + 0.03]], 0.009, 6, 20), [0, 0, 0], { tint: '#17181a' });
  kit.within([0, 0.6, z + 0.024], 0, () => kit.put('boards', board(0.24, 0.24, 'hats'), [-0.02, 0.1, 0], { uv: 'own' })); kit.box('iron', 0.25, 0.25, 0.005, [-0.02, 0.575, z + 0.019], { tint: GREY, edge: 0.002 }); kit.box('iron', 0.25, 0.25, 0.005, [0.02, 0.575, -z - 0.022], { tint: GREY, edge: 0.002 }); kit.put('boards', board(0.24, 0.24, 'edge'), [0.02, 0.7, -z - 0.026], { uv: 'own', turn: PI });
  // Somebody was working here: a bucket hangs outside, a glove and a few screws lie there
  cyl(kit, 'plastic', 0.085, 0.17, [-0.62, 0.66, z + 0.13], { r2: 0.105, seg: 18, tint: '#c9cbc6' }); kit.put('iron', new THREE.TorusGeometry(0.1, 0.004, 5, 18, PI), [-0.62, 0.745, z + 0.13], { tint: PALE, turn: [0.45, 0, 0] }); kit.put('iron', pipe([[-0.62, 0.84, z + 0.09], [-0.62, FENCE + 0.01, z + 0.03], [-0.62, FENCE + 0.005, z - 0.02]], 0.004, 5, 10), [0, 0, 0], { tint: PALE });
  kit.box('rubber', 0.09, 0.018, 0.11, [-0.72, 0.004, 0.27], { tint: '#a5552a', edge: 0.008, turn: 0.5 }); for (let i = 0; i < 4; i++) kit.box('rubber', 0.016, 0.014, 0.07, [-0.705 + i * 0.022, 0.004, 0.345 - i * 0.012], { tint: '#a5552a', edge: 0.005, turn: 0.4 + i * 0.12 });
  for (let i = 0; i < 6; i++) cyl(kit, 'iron', 0.004, 0.03, [0.7 + 0.03 * sin(i * 9), 0.006, 0.3 + 0.03 * cos(i * 5)], { lie: 'x', seg: 6, tint: PALE, turn: i * 1.9 });
}
// A pair of arms with what holds them together. outer = the pair outside of the other one, with tubes across
function arms(kit, outer) {
  const z = outer ? 0.3 : 0.255, o = { tint: outer ? '#a9afb0' : '#8e9597', edge: 0.008 };
  for (const s of [-1, 1]) {
    kit.box('iron', LONG, 0.075, 0.032, [0, -0.0375, s * z], o); for (const x of [-LONG / 2, 0, LONG / 2]) { cyl(kit, 'iron', 0.05, 0.036, [x, 0, s * z], { lie: 'z', seg: 18, tint: o.tint }); if (outer) { cyl(kit, 'iron', 0.026, 0.05, [x, 0, s * z], { lie: 'z', seg: 14, tint: PALE }); cyl(kit, 'iron', 0.011, 0.058, [x, 0, s * z], { lie: 'z', seg: 6, tint: BLACK }); } }
    if (outer) kit.box('stripes', 0.22, 0.045, 0.002, [0.36, -0.0225, s * (z + 0.017)], { edge: 0 });
  }
  for (const x of outer ? [-LONG / 2, 0, 0.3, LONG / 2] : [-0.42, 0.52]) cyl(kit, 'iron', outer ? 0.022 : 0.018, 2 * z, [x, 0, 0], { lie: 'z', seg: 10, tint: GREY });
}

const UNSEEN = new THREE.MeshBasicMaterial({ visible: false });
export async function createLifter({ scene, person }, m, kit, { at, turn }, { top, rnd }) {
  const tint = rnd.pick(['#2f6a9a', '#c4581a', '#3f7a52']), root = new THREE.Group(), upper = new THREE.Group();
  root.position.set(at[0], 0, at[1]); root.rotation.y = turn; root.add(upper); scene.add(root);
  const here = fn => kit.within([at[0], 0, at[1]], turn, fn);
  here(() => chassis(kit, tint));
  const make = async (parent, draw) => { const own = createKit({ scene: parent, person }, m, null, { cell: Infinity, quiet: ['stripes', 'boards', 'lit'] }); draw(own); await own.finish(); };
  await make(upper, own => deck(own, tint));
  // One pair of arms of each kind is made, the others have the same shapes
  const pairs = [], first = [new THREE.Group(), new THREE.Group()];
  await make(first[0], own => arms(own, true)); await make(first[1], own => arms(own, false));
  for (let i = 0; i < STAGES; i++) for (const k of [0, 1]) { const o = i ? first[k].clone() : first[k]; root.add(o); pairs.push({ o, i, way: k ? -1 : 1 }); }
  // Drawn as one, each arm stays there for the bullets
  const many = first.flatMap((group, k) => group.children.map(({ geometry, material, name, castShadow, receiveShadow }) => { const all = Object.assign(new THREE.InstancedMesh(geometry, material, STAGES), { name, castShadow, receiveShadow, raycast() {} }); root.add(all); return { all, k }; }));
  for (const { o } of pairs) for (const child of o.children) child.material = UNSEEN;
  const piston = [new THREE.Group(), new THREE.Group()];
  await make(piston[0], own => { cyl(own, 'painted', 0.042, 0.64, [0.32, 0, 0], { lie: 'x', seg: 20, tint: BLACK }); cyl(own, 'iron', 0.048, 0.05, [0.62, 0, 0], { lie: 'x', seg: 20, tint: GREY }); own.put('rubber', pipe([[0.08, 0.04, 0.02], [0.14, 0.075, 0.03], [0.4, 0.06, 0.03], [0.56, 0.04, 0.02]], 0.008, 6, 14), [0, 0, 0], { tint: '#17181a' }); });
  await make(piston[1], own => { cyl(own, 'iron', 0.026, 0.66, [-0.33, 0, 0], { lie: 'x', seg: 18, tint: '#d9dee0' }); cyl(own, 'iron', 0.036, 0.08, [0, 0, 0], { lie: 'z', seg: 16, tint: GREY }); });
  root.add(...piston);
  // The lamp that turns yellow while it moves
  const glow = m.warn.clone(), lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.034, 0.055, 14), glow);
  lamp.position.set(W / 2 - 0.12, FENCE + 0.028, D / 2 - 0.03); lamp.raycast = () => {}; upper.add(lamp);
  root.traverse(o => { o.userData.map = true; });

  // What stops people: all under the deck, and the rails on it
  const solid = ([w, h, d, x, y, z]) => kit.solid(w, h, d, [x, y, z], 'metal', { shot: false, cases: false }).walls[0];
  let body, fences;
  here(() => { [body, ...fences] = PIECES.lifter.map(b => solid(b)); kit.solid(W - 0.1, BASE - 0.12, D - 0.1, [0, 0.1, 0], 'metal', { walk: false }); });
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(W, UNDER, D), new THREE.MeshBasicMaterial({ visible: false }));
  sheet.position.y = -UNDER / 2; upper.add(sheet);

  let state = 0, high = LOW, seen = null, hum = 0, beep = 0, time = 0;
  const pose = () => {
    if (seen === high) return;
    seen = high; upper.position.y = high;
    const step = (high - UNDER - BASE) / STAGES, a = asin(min(0.95, step / LONG)), x = PIN + LONG / 2 * cos(a);
    for (const { o, i, way } of pairs) { o.position.set(x, BASE + 0.02 + step * (i + 0.5), 0); o.rotation.z = way * a; o.updateMatrix(); for (const { all, k } of many) if (k === (way < 0 ? 1 : 0)) all.setMatrixAt(i, o.matrix); }
    for (const { all } of many) { all.instanceMatrix.needsUpdate = true; all.computeBoundingSphere(); }
    const from = [-0.4, BASE + 0.03], to = [PIN + cos(a) * (LONG / 2 + 0.3), BASE + 0.02 + step + sin(a) * (LONG / 2 + 0.3)], lean = atan2(to[1] - from[1], to[0] - from[0]);
    piston[0].position.set(...from, 0); piston[1].position.set(...to, 0); for (const o of piston) o.rotation.z = lean;
    root.updateMatrixWorld(true);
  };
  const goes = to => { const by = to - high, box = { min: { ...body.min }, max: { ...body.max } }; if (!by) return; high = to; body.max.y = high; for (const f of fences) { f.min.y = high; f.max.y = high + FENCE; } pose(); lifter.onMove?.(box, by); };
  const lifter = {
    root, top, onMove: null, at, reach: 1.9, says: () => state ? 'Lower the platform' : 'Raise the platform',
    get state() { return state; }, get moving() { return high !== (state ? top : LOW); }, get high() { return high; },
    set(to, quick = false) { state = to ? 1 : 0; if (quick) goes(state ? top : LOW); else if (lifter.moving) hum = beep = 0; },
    // Bullets meet the deck and every arm. All of it moves, so holes go with it
    surround(gun) { for (const o of [sheet, ...pairs.flatMap(p => p.o.children)]) gun.target(o, 'metal', { still: false }); },
    update(dt, say = () => {}) {
      const { moving } = lifter;
      time = moving ? time + dt : 0; const k = moving ? 0.5 + 0.5 * sin(time * 9) : 0; glow.color.setRGB(0.35 + 7 * k, 0.16 + 3.4 * k, 0.02 + 0.2 * k);
      if (!moving) { pose(); return; }
      const end = state ? top : LOW, left = abs(end - high), pace = SPEED * (0.25 + 0.75 * smooth(min(1, left / 0.25, time / 0.3 + 0.1))), step = min(left, pace * dt), place = { x: at[0], y: BASE, z: at[1] };
      if ((hum -= dt) <= 0) { hum = HUM; say('platform-motor', { way: state ? 'up' : 'down' }, place); } if ((beep -= dt) <= 0) { beep = BEEP; say('platform-beep', {}, { ...place, y: high }); }
      goes(left - step < 1e-4 ? end : high + (state ? step : -step));
      if (!lifter.moving) say('platform-stop', { force: 0.6 }, place);
    }
  };
  pose();
  return lifter;
}

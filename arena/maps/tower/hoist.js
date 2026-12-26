// The hoist on the facade of the skyscraper, in the place of the lift: an open cage that goes up along a tarpaulin while the city sinks. Who rides in it is up to ../../journey.js, which asks for the same as of the lift in ../lift.js
//   cage(kit) while the map is built;   const hoist = await createHoist(stage, materials, kit, city, storey, around);   hoist.update() in every picture
// Its front is shut during a ride, so the floor behind it can be changed. What goes by outside repeats every storey (STOREY) and the ride ends at a whole number of them, so nothing jumps when the next floor is there
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createKit } from '../../../duel/maps/large/kit.js';
import { LIFT, SOUTH, T } from '../plan.js';
import { mark } from '../hospital-surfaces.js';
import { bar, pipe } from '../things.js';
import { board } from './materials.js';

const AWAY = -60, { PI, abs, exp, sin, cos } = Math, IN = SOUTH + T / 2, FRONT = SOUTH - T / 2, H = 2.55;
export const STOREY = 3.6;   // m, the same as SHAFT in ../lift.js
const FIRST = 34, BENDS = 44, MOST = 78;   // m over the city on the first floor, from where on it sinks slower and slower, how high it looks at most: from higher up one would see where the city ends
const seen = h => h < BENDS ? h : BENDS + (MOST - BENDS) * (1 - exp((BENDS - h) / (MOST - BENDS)));
// How high all of it is, one for the page: the next floor goes on where the ride has ended
const level = { at: FIRST, now: FIRST, rides: false };
export const heightNow = () => seen(level.now);

// ---- What never moves ----
export function cage(kit) {
  const { wide: W, deep: D, door } = LIFT, z = IN + D / 2, far = IN + D, iron = { tint: '#c9a227', edge: 0.006 }, grey = { tint: '#7e868a', edge: 0.004 }, dark = { tint: '#23272a', edge: 0 };
  // A steel floor with a pattern, frames, wire in them up to the roof, a sheet at the feet
  kit.box('iron', W, 0.03, D, [0, -0.012, z], { tint: '#565d60', edge: 0 });
  for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) kit.put('iron', new THREE.BoxGeometry(0.11, 0.006, 0.02), [-W / 2 + 0.1 + i * 0.2, 0.02, IN + 0.1 + j * 0.2], { turn: (i + j) % 2 ? PI / 4 : -PI / 4, tint: '#6d7578' });
  for (const s of [-1, 1]) for (const v of [IN + 0.04, z, far - 0.04]) kit.box('painted', 0.08, H, 0.08, [s * (W / 2 - 0.04), 0, v], iron);
  for (const u of [-W / 6, W / 6]) kit.box('painted', 0.06, H, 0.06, [u, 0, far - 0.03], iron);
  for (const y of [0.32, 1.1, H - 0.08]) { for (const s of [-1, 1]) kit.box('painted', 0.05, 0.06, D, [s * (W / 2 - 0.03), y, z], iron); kit.box('painted', W, 0.06, 0.05, [0, y, far - 0.03], iron); }
  for (const s of [-1, 1]) { kit.box('iron', 0.012, 0.32, D, [s * (W / 2 - 0.02), 0.01, z], grey); kit.put('wire', new THREE.PlaneGeometry(D, H - 0.36), [s * (W / 2 - 0.02), 0.34 + (H - 0.36) / 2, z], { turn: s * PI / 2 }); }
  kit.box('iron', W, 0.32, 0.012, [0, 0.01, far - 0.02], grey); kit.put('wire', new THREE.PlaneGeometry(W, H - 0.36), [0, 0.34 + (H - 0.36) / 2, far - 0.02]);
  // The roof with the motor, a lamp in a basket
  kit.box('iron', W + 0.1, 0.05, D + 0.1, [0, H, z], grey); kit.box('painted', 0.9, 0.5, 0.7, [0.6, H + 0.05, z + 0.4], iron); kit.box('dark', W, 0.004, D, [0, H - 0.004, z], { edge: 0 });
  for (const v of [-0.8, 0, 0.8]) kit.box('iron', W, 0.07, 0.05, [0, H - 0.07, z + v], grey);
  kit.box('iron', 0.9, 0.05, 0.2, [0, H - 0.12, z + 0.35], dark); kit.box('cagelight', 0.8, 0.02, 0.13, [0, H - 0.135, z + 0.35], { edge: 0, uv: 'own' });
  // The front beside the door: sheets, the box with buttons, what may ride
  const side = (W - door) / 2, x = door / 2 + side / 2;
  for (const s of [-1, 1]) { kit.box('iron', side, H, 0.05, [s * x, 0, IN + 0.04], { ...grey, tint: '#8d9598' }); kit.box('stripes', 0.07, LIFT.high, 0.02, [s * (door / 2 + 0.035), 0, IN + 0.072], { edge: 0 }); }
  kit.box('iron', door, H - LIFT.high, 0.05, [0, LIFT.high, IN + 0.04], { ...grey, tint: '#8d9598' }); kit.box('stripes', door, 0.08, 0.02, [0, LIFT.high, IN + 0.066], { edge: 0 });
  kit.box('painted', 0.2, 0.36, 0.1, [-x - 0.04, 1.05, IN + 0.115], { tint: '#d9a514', edge: 0.012 });
  for (const [i, c] of ['#2c8a3f', '#a32618', '#1b1d1e'].entries()) kit.put('painted', new THREE.CylinderGeometry(0.026, 0.03, 0.03, 18).rotateX(PI / 2), [-x - 0.04, 1.33 - i * 0.1, IN + 0.178], { tint: c });
  kit.put('rubber', pipe([[-x - 0.04, 1.05, IN + 0.12], [-x - 0.02, 0.7, IN + 0.14], [-x - 0.06, 0.3, IN + 0.12], [-x - 0.1, 0.04, IN + 0.16]], 0.014, 6), [0, 0, 0], { tint: '#17181a' });
  kit.put('boards', board(0.27, 0.27, 'hoist'), [x, 1.5, IN + 0.068], { uv: 'own' });
  dress(kit, { W, D, z, far, iron, grey });
  portal(kit, { door, iron, grey });
  kit.box('iron', door, 0.012, T + 0.1, [0, 0.002, SOUTH], { tint: '#4c5356', edge: 0 });
}

// What years of loads and a few last rides have left in the cage
function dress(kit, { W, D, z, far, iron, grey }) {
  const side = W / 2 - 0.1, red = { tint: '#9c1f14', edge: 0.006 }, black = { tint: '#17181a', edge: 0.004 };
  // The roof from below: corrugated, a hatch in a yellow frame with a ladder rung, cables along it
  for (let i = 0; i < 19; i++) kit.box('iron', 0.07, 0.028, D - 0.1, [(i - 9) * 0.135, H - 0.032, z], { tint: i % 3 ? '#6d7578' : '#7e868a', edge: 0.006 });
  kit.within([-0.72, H - 0.062, z - 0.45], 0, () => { for (const s of [-1, 1]) { kit.box('painted', 0.7, 0.035, 0.06, [0, 0, s * 0.32], iron); kit.box('painted', 0.06, 0.035, 0.58, [s * 0.32, 0, 0], iron); } kit.box('iron', 0.56, 0.012, 0.56, [0, 0.012, 0], { tint: '#3a4042', edge: 0 }); kit.box('iron', 0.18, 0.03, 0.04, [0, -0.025, 0.1], { tint: '#c9ced0', edge: 0.004 }); });
  kit.put('rubber', pipe([[-W / 2 + 0.08, 1.4, IN + 0.12], [-W / 2 + 0.09, H - 0.12, IN + 0.14], [-W / 2 + 0.2, H - 0.08, z], [-0.3, H - 0.09, z + 0.35]], 0.014, 6, 24), [0, 0, 0], { tint: '#17181a' });
  for (const x of [-0.46, 0, 0.46]) for (const v of [-0.12, 0.12]) kit.box('iron', 0.012, 0.09, 0.012, [x, H - 0.19, z + 0.35 + v], { tint: '#2a2e30', edge: 0 }); for (const v of [-0.12, 0, 0.12]) kit.box('iron', 0.96, 0.012, 0.012, [0, H - 0.19, z + 0.35 + v], { tint: '#2a2e30', edge: 0 });
  // A rail to hold on to, a plank at the knees, worn yellow where people leaned
  for (const s of [-1, 1]) { kit.put('painted', new THREE.CylinderGeometry(0.02, 0.02, D - 0.36, 10).rotateX(PI / 2), [s * side, 1, z + 0.08], { tint: '#d9b53a' }); for (const v of [-0.9, 0.1, 1]) bar(kit, 'iron', [s * side, 1, z + v], [s * (side + 0.06), 1, z + v], 0.012, { tint: '#8d9598' }); }
  kit.put('painted', new THREE.CylinderGeometry(0.02, 0.02, W - 0.4, 10).rotateZ(PI / 2), [0, 1, far - 0.11], { tint: '#d9b53a' });
  kit.box('stripes', W - 0.1, 0.1, 0.008, [0, 0.33, far - 0.033], { edge: 0 }); for (const s of [-1, 1]) kit.box('stripes', 0.008, 0.1, D - 0.1, [s * (W / 2 - 0.035), 0.33, z], { edge: 0 });
  // The driver's place: a panel with a lever, dials, a button to stop it all
  kit.within([W / 2 - 0.1, 0, z - 0.35], -PI / 2, () => {
    kit.box('painted', 0.5, 0.62, 0.12, [0, 1.06, 0], { tint: '#4b5458', edge: 0.014 }); kit.box('iron', 0.42, 0.22, 0.012, [0, 1.41, 0.062], { tint: '#262b2e', edge: 0.004 });
    for (const [x, c] of [[-0.12, '#6fd08a'], [0, '#d9dbd6'], [0.12, '#d9dbd6']]) { kit.put('trim', new THREE.CylinderGeometry(0.044, 0.044, 0.014, 20).rotateX(PI / 2), [x, 1.53, 0.072], { tint: c }); kit.box('dark', 0.006, 0.034, 0.004, [x, 1.53, 0.081], { edge: 0, turn: [0, 0, x * 7 + 0.4] }); }
    kit.put('painted', new THREE.CylinderGeometry(0.052, 0.052, 0.02, 20).rotateX(PI / 2), [0.15, 1.2, 0.07], { tint: '#d9a514' }); kit.put('painted', new THREE.CylinderGeometry(0.036, 0.03, 0.04, 20).rotateX(PI / 2), [0.15, 1.2, 0.095], red);
    kit.box('dark', 0.05, 0.24, 0.006, [-0.08, 1.12, 0.062], { edge: 0 }); bar(kit, 'iron', [-0.08, 1.2, 0.05], [-0.08, 1.31, 0.2], 0.011, { tint: '#c9ced0' }); kit.put('painted', new THREE.SphereGeometry(0.028, 14, 10), [-0.08, 1.32, 0.21], red);
    for (let i = 0; i < 3; i++) kit.put('trim', new THREE.CylinderGeometry(0.014, 0.014, 0.012, 12).rotateX(PI / 2), [0.06, 1.12 + i * 0.05, 0.066], { tint: ['#2c8a3f', '#d9a514', '#d9dbd6'][i] });
    kit.put('boards', board(0.3, 0.3, 'hats'), [0.5, 1.5, 0.03], { uv: 'own' });
  });
  // An extinguisher in the corner, a helmet on a hook, a bag of tools, what is written on the back
  const [ex, ez] = [-W / 2 + 0.19, far - 0.2]; kit.put('painted', new THREE.LatheGeometry([[0, 0], [0.075, 0], [0.08, 0.02], [0.08, 0.42], [0.05, 0.49], [0.025, 0.51], [0, 0.51]].map(p => new THREE.Vector2(...p)), 20), [ex, 0.36, ez], { tint: '#a3261a' }); kit.box('dark', 0.05, 0.07, 0.09, [ex, 0.86, ez], { edge: 0.01 }); kit.put('rubber', pipe([[ex + 0.03, 0.9, ez], [ex + 0.13, 0.8, ez], [ex + 0.1, 0.5, ez - 0.01]], 0.011, 6, 12), [0, 0, 0], black); kit.box('iron', 0.2, 0.02, 0.2, [ex, 0.34, ez], grey);
  kit.put('plastic', new THREE.SphereGeometry(0.13, 20, 10, 0, 2 * PI, 0, PI / 2).scale(1, 0.95, 1.2), [0.75, 1.42, far - 0.17], { tint: '#d9a514', turn: [0.5, 0, 0] }); kit.put('plastic', new THREE.CylinderGeometry(0.142, 0.142, 0.01, 20).scale(1, 1, 1.24), [0.75, 1.42, far - 0.17], { tint: '#d9a514', turn: [0.5, 0, 0] });
  kit.put('boards', board(0.42, 0.42, 'gap'), [0.02, 1.62, far - 0.07], { uv: 'own', turn: PI }); kit.put('boards', board(0.34, 0.34, 'crew'), [-0.55, 1.6, far - 0.07], { uv: 'own', turn: [0, PI, 0.05] });
  kit.put('blood', mark(new THREE.PlaneGeometry(1.5, 1.1).rotateX(-PI / 2), 'splash'), [0.5, 0.034, z + 0.6], { uv: 'own' }); kit.put('grime', mark(new THREE.PlaneGeometry(2.3, 2.3).rotateX(-PI / 2), 'dirt'), [0, 0.033, z], { uv: 'own' });
}
// Seen from the floor: a gate of tubes with a roof against what falls, lamps on both sides, the pillar to call it
function portal(kit, { door, iron, grey }) {
  const top = LIFT.high + 0.55, out = FRONT - 0.03, half = door / 2;
  kit.box('iron', door, 0.55, 0.025, [0, LIFT.high, FRONT - 0.012], { tint: '#525a5d', edge: 0.004, hit: 'metal' }); kit.box('stripes', door + 0.3, 0.12, 0.05, [0, LIFT.high - 0.005, out - 0.02], { edge: 0.004 });
  for (const s of [-1, 1]) {
    kit.box('iron', 1.16, top, 0.025, [s * (half + 0.58), 0, FRONT - 0.012], { tint: '#3d4548', edge: 0.004, hit: 'metal' });
    // Corrugated sheets below, a grille above it, an upright with bolts
    for (let i = 0; i < 9; i++) kit.box('iron', 0.066, 0.96, 0.03, [s * (half + 0.24 + i * 0.105), 0.1, out - 0.008], { tint: i % 2 ? '#7b8487' : '#6d7578', edge: 0.01 });
    for (const y of [0.06, 1.06, top - 0.1]) kit.box('painted', 1.1, 0.07, 0.07, [s * (half + 0.62), y, out - 0.03], iron);
    for (let i = 0; i < 8; i++) kit.box('iron', 0.018, top - 1.2, 0.02, [s * (half + 0.27 + i * 0.115), 1.12, out - 0.03], { tint: '#97a0a3', edge: 0 }); for (const y of [1.55, 1.98, 2.4]) kit.box('iron', 0.98, 0.02, 0.026, [s * (half + 0.64), y, out - 0.032], { tint: '#97a0a3', edge: 0 });
    kit.box('stripes', 0.14, LIFT.high, 0.06, [s * (half + 0.075), 0, out - 0.02], { edge: 0.006 });
    kit.box('painted', 0.12, top + 0.1, 0.15, [s * (half + 1.18), 0, out - 0.03], iron); kit.box('iron', 0.26, 0.02, 0.24, [s * (half + 1.18), 0, out - 0.06], grey); for (const a of [-1, 1]) kit.put('iron', new THREE.CylinderGeometry(0.018, 0.018, 0.03, 6), [s * (half + 1.18) + a * 0.09, 0.03, out - 0.14], { tint: '#9aa1a3' });
    // A lamp in a cage and a horn over it
    kit.box('dark', 0.16, 0.1, 0.12, [s * (half + 0.62), LIFT.high + 0.32, out - 0.06], { edge: 0.01 }); kit.put('cagelight', new THREE.CylinderGeometry(0.045, 0.045, 0.16, 12), [s * (half + 0.62), LIFT.high + 0.23, out - 0.08], { uv: 'own' }); for (let i = 0; i < 5; i++) kit.box('iron', 0.008, 0.2, 0.008, [s * (half + 0.62) + 0.065 * cos(i * 1.2566), LIFT.high + 0.13, out - 0.08 + 0.065 * sin(i * 1.2566)], { tint: '#2a2e30', edge: 0 });
  }
  // The roof over the way in: boards on brackets
  kit.box('painted', door + 2.6, 0.1, 0.16, [0, top, out - 0.03], iron); for (let i = 0; i < 4; i++) kit.box('ply', door + 2.5, 0.04, 0.19, [0, top + 0.12 - i * 0.012, out - 0.1 - i * 0.2], { tint: i % 2 ? '#a58c62' : '#b39a6c', edge: 0.004, uv: 'grain' });
  for (const x of [-half - 1.18, half + 1.18]) { bar(kit, 'painted', [x, top - 0.45, out - 0.02], [x, top + 0.07, out - 0.72], 0.022, iron); kit.box('painted', 0.05, 0.05, 0.76, [x, top + 0.06, out - 0.4], iron); }
  // The number and the arrows are on this
  kit.box('dark', 0.86, 0.3, 0.05, [0, LIFT.high + 0.16, FRONT - 0.04], { edge: 0.008, tint: '#fff' }); for (const s of [-1, 1]) kit.box('painted', 0.03, 0.34, 0.07, [s * 0.445, LIFT.high + 0.14, FRONT - 0.045], iron);
  kit.put('boards', board(0.52, 0.52, 'hoist'), [-half - 0.6, 1.72, out - 0.05], { uv: 'own', turn: PI }); kit.box('iron', 0.56, 0.56, 0.012, [-half - 0.6, 1.44, out - 0.042], { ...grey, edge: 0 });
  // The box to call it, its cable
  kit.box('painted', 0.24, 0.42, 0.12, [half + 0.5, 1.12, out - 0.09], { tint: '#d9a514', edge: 0.014 }); for (const [y, c] of [[1.42, '#2c8a3f'], [1.31, '#a32618']]) kit.put('painted', new THREE.CylinderGeometry(0.03, 0.034, 0.035, 18).rotateX(PI / 2), [half + 0.5, y, out - 0.162], { tint: c }); kit.box('trim', 0.14, 0.06, 0.006, [half + 0.5, 1.18, out - 0.152], { tint: '#d9dbd6', edge: 0 });
  kit.put('rubber', pipe([[half + 0.5, 1.13, out - 0.09], [half + 0.52, 0.7, out - 0.1], [half + 0.42, 0.25, out - 0.12], [half + 0.6, 0.02, out - 0.2], [half + 1.5, 0.02, out - 0.15]], 0.014, 6, 18), [0, 0, 0], { tint: '#17181a' });
  // A plate on the way in, worn stripes before it
  kit.box('iron', door + 0.2, 0.012, 0.5, [0, 0, out - 0.24], { tint: '#6d7578', edge: 0.004 }); kit.box('stripes', door + 0.2, 0.004, 0.12, [0, 0.012, out - 0.42], { edge: 0 });
  kit.put('grime', mark(new THREE.PlaneGeometry(1.1, 1.9), 'run'), [half + 0.62, top - 1, out - 0.06], { uv: 'own', turn: PI }); kit.put('blood', mark(new THREE.PlaneGeometry(0.24, 0.24), 'hand'), [-half - 0.35, 1.15, out - 0.05], { uv: 'own', turn: [0, PI, 0.3] });
}

// ---- What moves ----
function leafOf(m, s) {
  const w = LIFT.door / 2, parts = new Map(), add = (name, x0, x1, y0, y1, deep, tint, z = 0) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, deep).translate(s * (x0 + x1) / 2, (y0 + y1) / 2, z).toNonIndexed(), p = g.attributes.position, uv = g.attributes.uv, c = new THREE.Color(tint); for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getY(i)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).map((_, i) => c.toArray()[i % 3]), 3)); if (!parts.has(name)) parts.set(name, []); parts.get(name).push(g); };
  add('iron', 0.001, w, 0.012, LIFT.high, 0.03, '#7f878a');
  for (let i = 0; i < 6; i++) add('iron', 0.09 + i * 0.145, 0.15 + i * 0.145, 0.42, LIFT.high - 0.1, 0.05, '#949c9f');   // ribs
  add('stripes', 0.03, w - 0.03, 0.1, 0.34, 0.044, '#fff'); add('painted', 0.03, 0.07, 0.4, LIFT.high - 0.06, 0.056, '#c9a227'); add('painted', w - 0.07, w - 0.03, 0.4, LIFT.high - 0.06, 0.056, '#c9a227'); add('rubber', 0, 0.02, 0.012, LIFT.high, 0.05, '#17181a');
  add('iron', 0.1, 0.14, 0.95, 1.3, 0.12, '#c9ced0');
  let first = null;
  for (const [name, list] of parts) { const g = mergeGeometries(list), mesh = new THREE.Mesh(g, m[name]); mesh.castShadow = mesh.receiveShadow = true; if (first) { mesh.raycast = () => {}; first.add(mesh); } else first = mesh; }
  first.position.z = SOUTH; first.userData.side = s;
  return first;
}
// The facade beside the cage, more storeys of it than one can see: the tarpaulin, pipes of the scaffolding with planks, the mast on which the cage climbs, a lamp on every storey
async function facade(scene, m, person) {
  const moving = new THREE.Group(), kit = createKit({ scene: moving, person }, m, null, { cell: 60 }), z = IN + 0.02, from = -14, to = 8, high = (to - from) * STOREY, iron = { tint: '#8d9598', far: true }, X0 = LIFT.wide / 2 + 0.02, X1 = 17.5;
  for (const s of [-1, 1]) kit.put('tarp', new THREE.PlaneGeometry(X1 - X0, high), [s * (X0 + X1) / 2, (from + to) / 2 * STOREY, z], { far: true });
  for (const s of [-1, 1]) for (let x = 2.7; x < X1; x += 2.6) for (const d of [0.3, 1.15]) if (d < 1 || x > 3) kit.put('iron', new THREE.CylinderGeometry(0.03, 0.03, high, 7), [s * x, (from + to) / 2 * STOREY, z + d], iron);
  for (let i = from; i < to; i++) for (const s of [-1, 1]) {
    const y = i * STOREY;
    for (const [v, d] of [[0.02, 0.3], [0.02, 1.15], [1.02, 1.15], [1.9, 0.3]]) kit.put('iron', new THREE.CylinderGeometry(0.026, 0.026, X1 - 2.6, 6).rotateZ(PI / 2), [s * (X1 + 2.6) / 2, y + v, z + d], iron);
    for (const d of [0.45, 0.72, 0.99]) kit.box('ply', X1 - 2.7, 0.04, 0.25, [s * (X1 + 2.7) / 2, y + 0.05, z + d], { far: true, edge: 0, uv: 'grain', tint: d === 0.72 ? '#b3a68c' : '#a3977f' });
    bar(kit, 'iron', [s * 2.7, y, z + 1.17], [s * 5.3, y + STOREY, z + 1.17], 0.024, { ...iron, seg: 6 });
    if (s > 0) { kit.box('painted', 0.24, 0.16, 0.1, [2.72, y + 2.5, z + 0.36], { far: true, edge: 0, tint: '#2a2e30' }); kit.box('flood', 0.2, 0.12, 0.01, [2.72, y + 2.52, z + 0.42], { far: true, edge: 0, uv: 'own' }); }
  }
  // Behind torn sheets one sees the floors go by: light, a net, a window without a pane. Buckets, boards and barrels on the planks, pipes and cables up the house
  for (let i = from; i < to; i++) {
    const y = i * STOREY, o = { far: true, edge: 0 };
    for (const [x, w, h, c] of [[-4.1, 1.5, 1.9, '#c98a45'], [3.95, 1.1, 1.5, '#5f7486'], [7.6, 1.7, 2, '#b8763a'], [-9.4, 1.2, 1.4, '#47525c']]) {
      kit.box('dark', w + 0.24, h + 0.24, 0.02, [x, y + 0.75, z + 0.006], o); kit.box('lit', w, h, 0.012, [x, y + 0.87, z + 0.02], { ...o, tint: c }); kit.box('dark', 0.13, h, 0.02, [x + w * 0.24, y + 0.87, z + 0.022], o); kit.box('dark', w, 0.4, 0.02, [x, y + 0.87, z + 0.022], o); kit.box('dark', w * 0.3, 0.62, 0.02, [x - w * 0.26, y + 1.2, z + 0.022], o);
      kit.put('tarp', new THREE.PlaneGeometry(w * 0.55, h * 0.8), [x - w * 0.6, y + 0.9 + h * 0.62, z + 0.09], { far: true, turn: [0.1, 0.5, 0.35], tint: '#d5dee0' });
    }
    for (const [x, d, c] of [[3.4, 0.62, '#7d3a26'], [-3.5, 0.6, '#2e5a78'], [6, 0.8, '#8f7a26']]) { kit.put('painted', new THREE.CylinderGeometry(0.2, 0.2, 0.6, 12), [x, y + 0.4, z + d], { far: true, tint: c }); kit.put('plastic', new THREE.CylinderGeometry(0.15, 0.12, 0.26, 12), [x + 0.55, y + 0.22, z + d], { far: true, tint: '#23272a' }); }
    kit.box('ply', 1.5, 0.3, 0.4, [-5.4, y + 0.1, z + 0.6], { ...o, uv: 'grain' }); kit.put('concrete', new THREE.BoxGeometry(0.8, 0.32, 0.4), [4.8, y + 0.26, z + 0.6], { far: true, tint: '#8f8b80' });
    kit.put('boards', board(0.9, 0.9, 'edge'), [2.35, y + 2.2, z + 0.05], { uv: 'own', far: true }); kit.box('painted', 0.5, 0.5, 0.03, [-1.75 - 0.9, y + 2.55, z + 1.2], { ...o, tint: '#1d4f8a' });
  }
  for (const [x, r, c] of [[1.62, 0.07, '#8a4a2a'], [1.82, 0.045, '#3f474a'], [1.94, 0.045, '#3f474a']]) kit.put('painted', new THREE.CylinderGeometry(r, r, high, 10), [x, (from + to) / 2 * STOREY, z + 0.12], { far: true, tint: c });
  for (let i = from; i < to; i++) kit.box('iron', 0.55, 0.06, 0.05, [1.78, i * STOREY + 1.8, z + 0.16], { ...iron, edge: 0 });
  // The mast stands between the cage and the scaffolding, tied to every floor
  kit.within([-LIFT.wide / 2 - 0.42, 0, IN + 1.5], 0, () => {
    for (const [x, d, turn] of [[0, 0.3, 0], [0, -0.3, 0], [0.3, 0, PI / 2], [-0.3, 0, PI / 2]]) kit.put('lattice', new THREE.PlaneGeometry(0.6, high), [x, (from + to) / 2 * STOREY, d], { turn, far: true, uv: 'own', tint: '#c9a227' });
    for (let i = from; i < to; i++) bar(kit, 'iron', [0, i * STOREY + 0.2, -0.3], [0, i * STOREY + 0.2, -1.4], 0.04, iron);
  });
  await kit.finish();
  for (const o of moving.children) if (o.name === 'lattice') { const { uv } = o.geometry.attributes; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * high / 0.6); }
  moving.traverse(o => { o.raycast = () => {}; });
  scene.add(moving);
  return moving;
}
export async function createHoist({ scene, person }, m, kit, city, storey, around) {
  const w = LIFT.door / 2, light = new THREE.PointLight('#ffe9c4', 1, 6, 2), wall = kit.solid(LIFT.door, LIFT.high, 0.1, [0, 0, SOUTH], 'metal', { shot: false, cases: false }).walls[0];
  const mesh = (geo, material, x, y, z) => { const o = new THREE.Mesh(geo, material); o.position.set(x, y, z); o.updateMatrix(); o.matrixAutoUpdate = false; o.raycast = () => {}; scene.add(o); return o; };
  const leaves = [-1, 1].map(s => leafOf(m, s)), moving = await facade(scene, m, person);
  scene.add(...leaves);
  light.position.set(0, 2.1, IN + LIFT.deep / 2 + 0.3); scene.add(light);
  if (!level.rides) level.at = level.now = FIRST + (storey - 1) * 4 * STOREY;   // whoever comes into the middle of a game
  const sign = [-0.36, 0.36].map(x => mesh(new THREE.CircleGeometry(0.05, 18).rotateY(PI), m.lampRed, x, LIFT.high + 0.31, FRONT - 0.068));
  mesh(new THREE.PlaneGeometry(0.38, 0.22).rotateY(PI), m.number, 0, LIFT.high + 0.31, FRONT - 0.068); mesh(new THREE.PlaneGeometry(0.3, 0.17), m.number, 0, LIFT.high + 0.16, IN + 0.08);
  const { y: low } = wall.min, { y: high } = wall.max;
  let open = 1;
  const hoist = {
    wall, leaves, light, dim: 6,
    get open() { return open; },
    set open(k) {
      open = k;
      for (const o of leaves) { o.position.x = o.userData.side * w * 0.985 * k; o.updateMatrixWorld(); }
      const shut = k < 0.75; wall.min.y = shut ? low : AWAY - 1; wall.max.y = shut ? high : AWAY;
      hoist.shine(1);
    },
    call(go) { for (const o of sign) o.material = go ? m.lampGreen : m.lampRed; },
    // It went so many metres up, null = it stands at a floor
    ride(gone) {
      if (gone === null) { if (level.rides) level.at = level.now; level.rides = false; } else { level.rides = true; level.now = level.at + gone; }
      moving.position.y = -((gone ?? 0) % STOREY); moving.updateMatrixWorld();
      hoist.update();
    },
    shine(k) { light.intensity = (7 + 4 * open) * k; m.cagelight.color.setRGB(9, 7.8, 5.6).multiplyScalar(0.03 + 0.97 * k); },
    // Somebody who stands well in it, and somebody where the doors would hit
    inside: ({ x, z }) => abs(x) < LIFT.wide / 2 + 0.1 && z > SOUTH + 0.5,
    between: ({ x, z }) => abs(x) < LIFT.door / 2 + 0.3 && abs(z - SOUTH) < 0.55,
    surround(gun) { for (const o of leaves) gun.target(o, 'metal', { still: false }); },
    update() { city.rise(seen(level.now)); around.rise(level.now); }
  };
  hoist.open = 1; hoist.update();
  return hoist;
}

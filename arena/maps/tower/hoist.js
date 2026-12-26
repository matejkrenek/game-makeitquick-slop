// The hoist on the facade of the skyscraper, in the place of the lift: an open cage that goes up along a tarpaulin while the city sinks. Who rides in it is up to ../../journey.js, which asks for the same as of the lift in ../lift.js
//   cage(kit) while the map is built;   const hoist = await createHoist(stage, materials, kit, base, city, storey);   hoist.update() in every picture
// Its front is shut during a ride, so the floor behind it can be changed. What goes by outside repeats every storey (STOREY) and the ride ends at a whole number of them, so nothing jumps when the next floor is there
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createKit } from '../../../duel/maps/large/kit.js';
import { LIFT, SOUTH, T } from '../plan.js';
import { bar, pipe } from '../things.js';
import { board } from './materials.js';

const AWAY = -60, { PI, abs, exp } = Math, IN = SOUTH + T / 2, FRONT = SOUTH - T / 2, H = 2.55;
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
  // Seen from the floor: a portal of boards and steel around the door, as thick as the leaves need
  for (const s of [-1, 1]) { kit.box('iron', 1.16, LIFT.high + 0.55, 0.025, [s * (door / 2 + 0.58), 0, FRONT - 0.012], { tint: '#6f7779', edge: 0.004, hit: 'metal' }); kit.box('stripes', 0.12, LIFT.high, 0.02, [s * (door / 2 + 0.06), 0, FRONT - 0.03], { edge: 0 }); kit.box('painted', 0.09, LIFT.high + 0.62, 0.12, [s * (door / 2 + 1.18), 0, FRONT - 0.02], iron); }
  kit.box('iron', door, 0.55, 0.025, [0, LIFT.high, FRONT - 0.012], { tint: '#6f7779', edge: 0.004, hit: 'metal' }); kit.box('stripes', door + 0.24, 0.1, 0.02, [0, LIFT.high, FRONT - 0.03], { edge: 0 }); kit.box('painted', door + 2.45, 0.09, 0.14, [0, LIFT.high + 0.55, FRONT - 0.02], iron);
  kit.box('dark', 0.86, 0.3, 0.05, [0, LIFT.high + 0.16, FRONT - 0.04], { edge: 0.008, tint: '#fff' }); kit.put('boards', board(0.5, 0.5, 'hoist'), [-door / 2 - 0.58, 1.72, FRONT - 0.028], { uv: 'own', turn: PI }); kit.put('boards', board(0.5, 0.5, 'gap'), [door / 2 + 0.58, 1.72, FRONT - 0.028], { uv: 'own', turn: PI });
  kit.box('iron', door, 0.012, T + 0.1, [0, 0.002, SOUTH], { tint: '#4c5356', edge: 0 });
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
export async function createHoist({ scene, person }, m, kit, city, storey) {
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
    update() { city.rise(seen(level.now)); }
  };
  hoist.open = 1; hoist.update();
  return hoist;
}

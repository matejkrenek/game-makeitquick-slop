// The skip: a tub of pressed steel that has been thrown off a lorry too often, full of what was broken down. Its walls are dented and rusty where they were hit, a chain hangs from its pins, two pockets for a fork at the bottom.
//   skip(kit, rnd);   as DRAW in things.js. Bullets meet what is drawn (`hit`), people the box in PIECES: whoever jumps on it stands on the rubble, so that is as high as the rim
//   What is written on it is in machines.js
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { bend, form, ring as circle, sweep } from '../shapes.js';
import { plate, tag, turned } from './machines.js';
import { clouds, dirty } from './mixer.js';
import { PIECES } from './plan.js';
import { cyl, shade } from './site.js';
import { hollow, lumber } from './supplies.js';

const { PI, sin, cos, max, min, abs } = Math, STEEL = 'metal', IRON = '#7f878a', DUST = '#a19d92';
const [[W, H, D]] = PIECES.skip, LEAN = 0.13, LOW = 0.09, RIM = H - 0.1;   // m: how far the ends lean in at the bottom, where the walls begin, where the tube around the top does
const inward = y => LEAN * (1 - (y - LOW) / (H - LOW));   // of the ends at a height

export function skip(kit, rnd) {
  const tint = rnd.pick(['#a8841c', '#3e6a4c', '#7d3a26', '#2f5674']), seed = rnd() * 50;
  tub(kit, tint, seed);
  for (const s of [0, 1]) kit.within([0, 0, 0], s * PI, () => { long(kit, rnd, tint, s); end(kit, rnd, tint, s); });
  under(kit); rubble(kit, rnd, seed);
}

// ---- The tub ----
// One sheet up its outside, over the tube at the rim and down its inside, dented between the ribs
function tub(kit, tint, seed) {
  const x = W / 2 - 0.045, z = D / 2 - 0.045, side = 26, across = 13, r = 0.05, line = [];
  // Around it: [x, z, which way is out]
  const add = (a, b, n, nx, nz) => { for (let i = 0; i < n; i++) line.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, nx, nz]); };
  add([-x + r, z], [x - r, z], side, 0, 1); add([x - r, z], [x, z - r], 1, 0.4, 0.9); add([x, z - r], [x, -z + r], across, 1, 0); add([x, -z + r], [x - r, -z], 1, 0.9, -0.4); add([x - r, -z], [-x + r, -z], side, 0, -1); add([-x + r, -z], [-x, -z + r], 1, -0.4, -0.9); add([-x, -z + r], [-x, z - r], across, -1, 0); add([-x, z - r], [-x + r, z], 1, -0.9, 0.4);
  const n = line.length, up = [...Array.from({ length: 9 }, (_, i) => [0, LOW + (RIM - LOW) * i / 8]), [0.045, RIM + 0.004], [0.045, H - 0.012], [0.033, H], [-0.043, H], [-0.055, H - 0.012], [-0.055, RIM - 0.01], [-0.006, RIM - 0.02], [-0.006, 0.7], [-0.006, LOW]];
  const g = form((u, v) => {
    const i = Math.round(u * n) % n, [a, b, nx, nz] = line[i], [out, y] = up[Math.round(v * (up.length - 1))], wall = y > LOW + 0.05 && y < RIM - 0.05, k = clouds(a + seed, y, b, 2.6);
    const e = out - (wall ? 0.05 * max(0, k - 0.52) + 0.004 * clouds(a, y + seed, b, 9) : 0) - (y >= RIM ? 0.012 * max(0, clouds(a + seed, 1, b, 1.7) - 0.6) : 0);
    return [a + nx * e - Math.sign(a) * inward(y) * min(1, abs(a) / x) ** 6, y, b + nz * e];
  }, n, up.length - 1, { round: true });
  kit.put('painted', dirty(toCreasedNormals(g, 0.75), tint, seed, (a, y, b) => max(0, y - 0.95) * 3.4 * clouds(a * 0.8 + seed, 0, b, 5) ** 1.5 + 0.32 * clouds(a * 1.7, 0, b * 1.7 + seed, 3) * (y > 0.4), 0.75), [0, 0, 0], { hit: STEEL });
  kit.box('painted', W - 2 * LEAN - 0.08, 0.02, D - 0.1, [0, LOW, 0], { tint: '#3a3531', edge: 0, hit: STEEL });
}
// Ribs out of folded sheet, the pins that a chain takes hold of, stripes, the name. s = which of the two sides
function long(kit, rnd, tint, s) {
  const z = D / 2 - 0.045, ribs = [-1.36, -0.82, -0.27, 0.27, 0.82, 1.36], rib = form((u, v) => { const [a, b] = [[-0.052, 0], [-0.034, 0.038], [0.034, 0.038], [0.052, 0]][Math.round(u * 3)], y = LOW + (RIM - LOW) * v; return [a, y, b * min(1, 0.3 + v * 12, 0.3 + (1 - v) * 12)]; }, 3, 8);
  for (const x of ribs) kit.put('painted', dirty(toCreasedNormals(rib, 0.4), tint, x * 7 + s, (a, y) => max(0, y - 0.95), 0.75), [x, 0, z - 0.004], {});
  for (const a of [-1, 1]) {
    // A plate, a thick pin with a head, a ring of the weld
    const x = a * 1.09; kit.put('painted', plate([[-0.13, -0.16], [0.13, -0.16], [0.13, 0.08], [0.08, 0.16], [-0.08, 0.16], [-0.13, 0.08]], 0.016, { cut: 0.004 }), [x, 0.74, z + 0.012], { tint: shade(rnd, tint, 0.06), hit: STEEL });
    turned(kit, 'iron', [[0.062, 0], [0.056, 0.008], [0.044, 0.012], [0.04, 0.014], [0.04, 0.05], [0.058, 0.054], [0.058, 0.066], [0.052, 0.07], [0, 0.07]], [x, 0.74, z + 0.018], { lie: 'z', seg: 20, tint: '#8a8078', hit: STEEL });
  }
  for (const a of [-1, 1]) for (const h of [0, 1]) kit.put('stripes', new THREE.PlaneGeometry(0.62, 0.075), [a * 1.27, H - 0.055, D / 2 + 0.0015], {});
  // Its name between the ribs, dirt over everything
  if (s) { kit.put('machines', tag(0.44, 0.147, 'number'), [0, 0.72, z + 0.004], { uv: 'own' }); kit.put('machines', tag(0.26, 0.195, 'full'), [-0.54, 0.7, z + 0.004], { uv: 'own', turn: [0, 0, 0.04] }); }
  else { const g = tag(1.36, 0.34, 'waste'); kit.box('painted', 1.44, 0.42, 0.012, [0, 0.46, z + 0.034], { tint: shade(rnd, tint, 0.05), edge: 0.004, hit: STEEL }); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(kit, 'iron', 0.009, 0.006, [a * 0.69, 0.67 + b * 0.18, z + 0.048], { lie: 'z', seg: 6, tint: IRON }); kit.put('machines', g, [0, 0.67, z + 0.0465], { uv: 'own' }); }
  for (const x of [-1.09, -0.545, 0.545, 1.09]) kit.put('machines', tag(0.43, 0.62, 'dirt'), [x + rnd.of(-0.01, 0.01), 0.42, z + 0.006], { uv: 'own' });
  // A chain that nobody has taken off: from one pin down and up again
  if (!s) chain(kit, [[1.09, 0.795, z + 0.05], [1.03, 0.62, z + 0.055], [0.98, 0.3, z + 0.06], [0.95, 0.06, z + 0.06], [1.02, 0.014, z + 0.05], [1.2, 0.014, z + 0.055], [1.38, 0.014, z + 0.05]]);
}
// Links along a line, each a quarter turned from the last one
function chain(kit, points) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.4), n = Math.round(curve.getLength() / 0.043), q = new THREE.Quaternion(), e = new THREE.Euler(), x = new THREE.Vector3(1, 0, 0), link = new THREE.TorusGeometry(0.0165, 0.0062, 6, 12).scale(1.75, 1, 1);
  for (let i = 0; i <= n; i++) { q.setFromUnitVectors(x, curve.getTangentAt(i / n)).multiply(new THREE.Quaternion().setFromAxisAngle(x, i % 2 ? PI / 2 : 0.15)); e.setFromQuaternion(q, 'YXZ'); kit.put('iron', link, curve.getPointAt(i / n).toArray(), { tint: i % 5 ? '#6f665c' : '#8a7a68', turn: [e.x, e.y, e.z] }); }
}
// An end: two ribs that lean with it, a bar to hook on, reflectors, steps to climb up and look in
function end(kit, rnd, tint, s) {
  const x = W / 2 - 0.045, lean = Math.atan2(LEAN, H - LOW), foot = x - LEAN;
  kit.within([foot, LOW, 0], [0, 0, -lean], () => {
    for (const z of [-0.62, 0, 0.62]) if (z || s) kit.box('painted', 0.036, RIM - LOW - 0.01, 0.08, [0.012, 0, z], { tint: shade(rnd, tint, 0.1), edge: 0.01 });
    if (s) for (const z of [-0.31, 0.31]) { kit.put('machines', tag(0.5, 0.62, 'dirt'), [0.003, 0.35, z], { uv: 'own', turn: PI / 2 }); }
    else {
      // The hook bar in its two cheeks
      for (const z of [-0.16, 0.16]) kit.put('painted', plate([[0, 0.5], [0.05, 0.56], [0.062, 0.66], [0.05, 0.76], [0, 0.82]], 0.02, { cut: 0.004 }), [0, 0, z], { tint: shade(rnd, tint, 0.08), hit: STEEL }); cyl(kit, 'iron', 0.021, 0.34, [0.036, 0.66, 0], { lie: 'z', seg: 14, tint: '#a39a90', hit: STEEL });
      for (const [i, y] of [0.2, 0.42].entries()) kit.put('iron', sweep(bend([[0, y, 0.31], [0.05, y, 0.31], [0.05, y, 0.55], [0, y, 0.55]], 0.03, 3), circle(0.011, 8)), [0, 0, 0], { tint: i ? IRON : '#8a7a68' });
      kit.put('machines', tag(0.42, 0.62, 'dirt'), [0.003, 0.35, -0.32], { uv: 'own', turn: PI / 2 });
    }
    for (const z of [-0.74, 0.74]) for (let i = 0; i < 2; i++) kit.box('painted', 0.003, 0.11, 0.05, [0.0025, 0.6 + i * 0.112, z], { tint: i ? '#a3201a' : '#d9dbd6', edge: 0 });
  });
}
// It stands on two beams with pockets, on boards that have been squashed
function under(kit) {
  for (const x of [-0.62, 0.62]) { for (const z of [-1, 1]) for (const y of [0.004, 0.082]) kit.box('painted', 0.26, 0.01, 0.1, [x, y, z * (D / 2 - 0.13)], { tint: '#3a3531', edge: 0 }); for (const q of [-1, 1]) kit.box('painted', 0.012, 0.085, D - 0.16, [x + q * 0.13, 0.004, 0], { tint: '#3a3531', edge: 0, hit: STEEL }); }
  for (const z of [-0.45, 0.45]) kit.box('rust', W - 2 * LEAN - 0.1, 0.09, 0.09, [0, 0, z], { edge: 0.006, hit: STEEL }); kit.box('dark', W - 2 * LEAN - 0.2, 0.07, 0.8, [0, 0.01, 0], { edge: 0 });
}

// ---- What is in it ----
const heap = (x, z) => H - 0.13 + 0.115 * (1 - (x / W * 2) ** 2) * (1 - (z / D * 2) ** 4);   // how high it lies
function rubble(kit, rnd, seed) {
  const X = W / 2 - 0.07, Z = D / 2 - 0.09, top = (x, z) => heap(x, z) + 0.05 * (clouds(x + seed, 0, z, 5) - 0.5);
  // Dust and gravel between everything
  const bed = form((u, v) => { const x = (u * 2 - 1) * X, z = (1 - v * 2) * Z; return [x, top(x, z), z]; }, 34, 16, { shade: (u, v) => 0.55 + 0.75 * clouds(u * 3 + seed, 0, v * 1.6, 7) });
  kit.put('concrete', bed, [0, 0, 0], { tint: DUST }); kit.box('concrete', 2 * (X - LEAN), 0.6, 2 * Z - 0.02, [0, 0.3, 0], { tint: DUST, edge: 0, hit: 'concrete' });
  const spot = (e = 0.2) => { const x = rnd.of(-X + e, X - e), z = rnd.of(-Z + e * 0.7, Z - e * 0.7); return [x, top(x, z), z]; };
  // Lumps of concrete with flat faces where they broke
  for (let i = 0; i < 44; i++) {
    const r = i < 9 ? rnd.of(0.12, 0.17) : rnd.of(0.035, 0.09), g = new THREE.IcosahedronGeometry(r, i < 9 ? 1 : 0), p = g.attributes.position, cut = Array.from({ length: 4 }, () => { const a = rnd() * 7, y = rnd.of(-0.8, 1), q = Math.sqrt(1 - y * y); return [q * cos(a), y, q * sin(a), r * rnd.of(0.45, 0.8)]; });
    for (let k = 0; k < p.count; k++) { let v = [p.getX(k), p.getY(k), p.getZ(k)]; for (const [a, b, c, d] of cut) { const o = v[0] * a + v[1] * b + v[2] * c - d; if (o > 0) v = [v[0] - a * o, v[1] - b * o, v[2] - c * o]; } p.setXYZ(k, ...v); }
    g.computeVertexNormals();
    const [x, y, z] = spot(r + 0.04), turn = rnd() * 6; kit.put('concrete', g.scale(1.25, 0.8, 1), [x, y + r * 0.06, z], { tint: shade(rnd, i % 6 === 1 ? '#8d5a45' : '#aaa69b', 0.16), turn, hit: i < 9 ? 'concrete' : null });
    // Bars stick out of the large ones, bent
    if (i < 5) for (let k = 0; k < 2; k++) { const a = rnd() * 7, l = rnd.of(0.16, 0.34); kit.put('rust', sweep(bend([[x, y, z + k * 0.04], [x + cos(a) * r, y + r * 0.5, z + sin(a) * r * 0.6], [x + cos(a) * (r + l * 0.4), y + r * 0.5 + l * 0.3, z + sin(a) * (r + l * 0.4) * 0.6]], 0.06, 3), circle(0.0065, 6)), [0, 0, 0], { tint: '#c9a894' }); }
  }
  // Bricks, some of them in halves, with mortar on them
  for (let i = 0; i < 16; i++) { const [x, y, z] = spot(0.16), long = i % 3 ? 0.21 : rnd.of(0.08, 0.13), turn = [rnd.of(-0.4, 0.4), rnd() * 6, rnd.of(-0.35, 0.35)]; kit.within([x, y + 0.01, z], turn, () => { kit.box('concrete', long, 0.065, 0.1, [0, -0.025, 0], { tint: shade(rnd, '#8a4a34', 0.16), edge: 0.005 }); if (i % 2) kit.box('concrete', long * 0.8, 0.01, 0.085, [0, 0.038, 0], { tint: '#b9b5a8', edge: 0.004 }); }); }
  { const [x, y, z] = spot(0.4); hollow(kit, rnd, [x, y - 0.07, z], rnd() * 6, { broken: true }); }
  // Boards that lean over the rim, with nails, pieces of dry walls, paper still on them
  for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + rnd() * 0.5, x = cos(a) * X * 0.55, z = sin(a) * Z * 0.35; lumber(kit, rnd, [rnd.of(0.6, 1.25), rnd.of(0.08, 0.13), 0.024], [x, top(x, z) + 0.05 + i * 0.006, z], { turn: [-PI / 2 + rnd.of(-0.12, 0.12), rnd.of(-0.09, 0.09), rnd.of(-0.7, 0.7)], tint: '#a58c62', much: 0.22, nails: i % 2 }); }
  for (let i = 0; i < 6; i++) { const [x, y, z] = spot(0.24), w = rnd.of(0.18, 0.34), d = rnd.of(0.14, 0.28), line = [[-w / 2, -d / 2], [w * rnd.of(0.1, 0.5), -d / 2], [w / 2, d * rnd.of(-0.3, 0.1)], [w * rnd.of(0.2, 0.45), d / 2], [-w * rnd.of(0, 0.4), d * rnd.of(0.3, 0.5)]]; kit.within([x, y + 0.03, z], [-PI / 2 + rnd.of(-0.3, 0.3), 0, rnd() * 6], () => { kit.put('plaster', plate(line, 0.0125, { cut: 0 }), [0, 0, 0], { tint: '#dcdacb' }); kit.put('plaster', plate(line, 0.0015, { cut: 0 }), [0, 0, 0.0068], { tint: i % 2 ? '#93a596' : '#b9b49f' }); }); }
  // A torn sack, a tube, a tin that was flattened, a boot nobody came back for
  { const [x, y, z] = spot(0.3); kit.put('cement', form((u, v) => { const a = u * 2 * PI, q = 1 - v; return [0.23 * q * cos(a) * (1 + 0.3 * sin(a * 3)), 0.075 * Math.sqrt(1 - q * q) * (0.6 + clouds(u * 4, v * 3, seed, 4)), -0.17 * q * sin(a) * (1 + 0.2 * cos(a * 5))]; }, 26, 6, { round: true }), [x, y + 0.004, z], { tint: '#c3bba9', uv: 'own', turn: rnd() * 6 }); }
  for (let i = 0; i < 2; i++) { const [x, y, z] = spot(0.45); kit.put('plastic', new THREE.CylinderGeometry(0.025, 0.025, rnd.of(0.5, 0.8), 12, 1, true).rotateZ(PI / 2 + 0.12), [x, y + 0.04, z], { tint: i ? '#c25a17' : '#8f9698', turn: rnd() * 6 }); }
  boot(kit, spot(0.35), rnd() * 6);
}
function boot(kit, [x, y, z], turn) {
  kit.within([x, y + 0.045, z], [0, turn, 1.35], () => {
    kit.put('rubber', plate([[-0.09, 0], [0.19, 0], [0.2, 0.016], [0.19, 0.026], [-0.09, 0.03], [-0.095, 0.015]], 0.088, { cut: 0.004 }), [0, 0, 0], { tint: '#1c1c1d' });
    kit.put('rubber', form((u, v) => { const a = u * 2 * PI, k = [[0.14, 0.041, 0.05, 0.026], [0.14, 0.043, 0.05, 0.05], [0.115, 0.041, 0.03, 0.085], [0.065, 0.038, -0.02, 0.12], [0.056, 0.039, -0.028, 0.17], [0.06, 0.042, -0.03, 0.2], [0.05, 0.033, -0.03, 0.196], [0.045, 0.03, -0.028, 0.12]][Math.round(v * 7)]; return [k[2] + k[0] * cos(a), k[3] + (v > 0.6 && v < 0.9 ? 0.012 * cos(a) : 0), -k[1] * sin(a)]; }, 20, 7, { round: true }), [0, 0, 0], { tint: '#6d4a2c' });
    for (let i = 0; i < 4; i++) kit.box('rubber', 0.006, 0.006, 0.05, [0.045 - i * 0.013, 0.108 + i * 0.024, 0], { tint: '#c9a227', edge: 0 });
  });
}

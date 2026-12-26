// What belongs to the building and is seen from near: radiators, clocks, fans and air ducts. In a drawing x goes along the wall and z out of it, y is over the floor.
// Small parts are put in one by one, never joined with a large one: then the kit can leave them out from afar
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { upright } from '../../duel/maps/large/kit.js';
import { printed } from './hospital-litter.js';
import { HIGH } from './plan.js';
import { corners, mould, rod, sweep } from './shapes.js';
import { bar } from './things.js';

const { PI, sin, cos } = Math, v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const disc = (r, h, lie, seg = 12, top = r) => { const g = new THREE.CylinderGeometry(top, r, h, seg); return lie === 'x' ? g.rotateZ(PI / 2) : lie === 'z' ? g.rotateX(PI / 2) : g; };

// ---- Radiator: cast iron columns on two feet, a valve on the left. Its middle is 7 cm before the wall
const IRON = '#b9bdb0', BRASS = '#a08a52', PIPE = '#a3a79b';
export function radiator(kit) {
  const n = 11, step = 0.074, x0 = -(n - 1) * step / 2, y0 = 0.11, high = 0.54, deep = 0.118, paint = { tint: IRON, hit: 'metal' };
  // Each column is two pipes that are one at the top and at the bottom
  const column = toCreasedNormals(mould(deep, high, 0.05, { r: 0.05, soft: 0.016, n: 2, holes: [[0, 0, 0.014, 0.33]] }), 1.1);
  for (let i = 0; i < n; i++) kit.put('steel', column, [x0 + i * step, y0 + high / 2, 0], { turn: [0, PI / 2, 0], ...paint });
  for (const y of [0.055, high - 0.055]) {
    kit.put('steel', disc(0.024, n * step - 0.03, 'x', 10), [0, y0 + y, 0], paint);   // hubs between them
    for (const s of [-1, 1]) kit.put('steel', disc(0.028, 0.022, 'x', 6), [s * (-x0 + 0.034), y0 + y, 0], { tint: '#a9ad9f' });
  }
  for (const s of [-1, 1]) for (const z of [-0.036, 0.036]) kit.put('steel', disc(0.022, 0.125, null, 8, 0.013), [s * (-x0 - step), 0.062, z], paint);
  // Water comes up out of the floor, through a valve with a wheel
  const v = x0 - 0.115, low = y0 + 0.055;
  rod(kit, [[v, 0, 0], [v, low, 0], [x0 - 0.03, low, 0]], 0.0125, { tint: PIPE, r: 0.03, n: 3, seg: 8, hit: 'metal' });
  rod(kit, [[-v, 0, 0], [-v, low, 0], [-x0 + 0.03, low, 0]], 0.0125, { tint: PIPE, r: 0.03, n: 3, seg: 8, hit: 'metal' });
  for (const s of [-1, 1]) { kit.put('steel', upright([[0, 0], [0, 0.034], [0.008, 0.03], [0.014, 0.014]], 14, 0.001), [s * v, 0, 0], { tint: '#8f938a' }); for (const x of [0.052, 0.084]) kit.put('chrome', disc(0.021, 0.02, 'x', 6), [s * (x0 - x), low, 0], { tint: BRASS }); }
  kit.put('chrome', disc(0.021, 0.055), [v, low + 0.004, 0], { tint: BRASS }); kit.put('chrome', disc(0.017, 0.022, null, 6), [v, low + 0.042, 0], { tint: BRASS }); kit.put('chrome', disc(0.021, 0.04), [-v, low, 0], { tint: BRASS }); kit.put('chrome', disc(0.015, 0.02, null, 6), [-v, low + 0.03, 0], { tint: BRASS });
  kit.put('plastic', upright([[0, 0.018], [0.006, 0.027], [0.03, 0.025], [0.036, 0.018], [0.036, 0]], 12, 0.001), [v, low + 0.052, 0], { tint: '#d3d1c2' });
  for (let i = 0; i < 6; i++) kit.put('plastic', new THREE.BoxGeometry(0.006, 0.024, 0.006), [v + 0.026 * cos(i * PI / 3), low + 0.07, 0.026 * sin(i * PI / 3)], { turn: -i * PI / 3, tint: '#bdbbab' });
  // Two hooks hold it on the wall, a small key lets the air out
  for (const s of [-1, 1]) kit.box('steel', 0.022, 0.03, 0.075, [s * step * 3.5, y0 + high - 0.075, -0.045], { tint: '#8f938a', edge: 0.004 });
  kit.put('chrome', disc(0.006, 0.022, 'z', 6), [-x0 + 0.034, y0 + high - 0.055, 0.032], { tint: BRASS });
}

// ---- Clock of a corridor. All of them stopped at 2:39
export function clock(kit) {
  const R = 0.17, y = 2.35, hour = (2 + 39 / 60) / 12 * 2 * PI, minute = 39 / 60 * 2 * PI, second = 0.29 * 2 * PI;
  const turned = (profile, seg) => upright(profile, seg, 0.0015).rotateX(PI / 2);
  kit.put('trim', turned([[0, 0], [0, R - 0.012], [0.03, R], [0.05, R], [0.058, R - 0.008], [0.056, R - 0.02], [0.034, R - 0.024]], 40), [0, y, -0.008], { tint: '#3b3f3e' });
  kit.put('chrome', turned([[0, R - 0.021], [0.004, R - 0.019], [0.004, R - 0.0245], [0, R - 0.026]], 40), [0, y, 0.047], { tint: '#b9bdb6' });
  kit.put('litter', printed('clock', new THREE.CircleGeometry(R - 0.02, 40)), [0, y, 0.027], { uv: 'own' });
  // A hand is a long blade with a short tail
  const hand = (name, long, tail, wide, z, a, tint) => {
    const s = new THREE.Shape(); s.moveTo(-wide / 2, -tail); s.lineTo(wide / 2, -tail); s.lineTo(wide * 0.62, long * 0.55); s.lineTo(wide * 0.12, long); s.lineTo(-wide * 0.12, long); s.lineTo(-wide * 0.62, long * 0.55); s.closePath();
    kit.put(name, new THREE.ExtrudeGeometry(s, { depth: 0.0016, bevelEnabled: false }), [0, y, z], { turn: [0, 0, -a], tint });
  };
  hand('dark', 0.083, 0.02, 0.013, 0.0305, hour, '#fff'); hand('dark', 0.126, 0.026, 0.0095, 0.034, minute, '#fff'); hand('plastic', 0.132, 0.042, 0.003, 0.0375, second, '#a3261a');
  kit.put('plastic', disc(0.0075, 0.003, 'z', 14), [-0.034 * sin(second), y - 0.034 * cos(second), 0.0385], { tint: '#a3261a' }); kit.put('dark', disc(0.011, 0.014, 'z', 14), [0, y, 0.035]);
  // Its glass has a dirty shine, and a cable goes up to the ceiling
  kit.put('pane', new THREE.CircleGeometry(R - 0.022, 32), [0, y, 0.0485], { uv: 'own' });
  for (const s of [-1, 1]) kit.put('steel', disc(0.005, 0.004, 'z', 6), [s * (R - 0.008) * cos(0.7), y - (R - 0.008) * sin(0.7), 0.05], { tint: '#8d9896' });
}

// ---- Fan under the ceiling
export function fan(kit, rnd) {
  const at = (y, x = 0, z = 0) => [x, HIGH - y, z], cream = '#b5ad93', bronze = { tint: '#6a5539' };
  kit.put('trim', upright([[0, 0.022], [0.012, 0.04], [0.05, 0.068], [0.064, 0.07]], 18), at(0.064), { tint: cream });   // the bell over its hook
  kit.put('steel', disc(0.013, 0.24, null, 8), at(0.17), bronze); for (const y of [0.075, 0.262]) kit.put('steel', disc(0.021, 0.036, null, 8), at(y), bronze);
  // The motor: a round body with slots for air and a ring that turns with the blades
  kit.put('trim', upright([[0, 0], [0, 0.042], [0.018, 0.062], [0.03, 0.104], [0.036, 0.112], [0.088, 0.112], [0.104, 0.098], [0.13, 0.05], [0.142, 0.02], [0.142, 0]], 24), at(0.42), { tint: cream, hit: 'metal' });
  kit.put('chrome', upright([[0, 0.112], [0.002, 0.1165], [0.012, 0.1165], [0.014, 0.112]], 24, 0.001), at(0.365), { tint: '#a08a52' });
  for (let i = 0; i < 12; i++) { const a = i * PI / 6; kit.put('dark', new THREE.BoxGeometry(0.012, 0.022, 0.004), at(0.304, 0.079 * sin(a), 0.079 * cos(a)), { turn: [-1.02, a, 0] }); }
  kit.put('trim', upright([[0, 0], [0.004, 0.026], [0.024, 0.044], [0.03, 0.044]], 16), at(0.446), { tint: '#8f8871' });
  // A chain to switch it on, somebody pulled it often
  const long = rnd.of(0.12, 0.2); bar(kit, 'steel', at(0.43, 0.03), at(0.43 + long, 0.036, 0.004), 0.0016, { tint: '#a08a52', seg: 4 }); kit.put('trim', upright([[0, 0], [0.004, 0.008], [0.022, 0.006], [0.03, 0]], 8, 0.001), at(0.46 + long, 0.036, 0.004), { tint: '#5c4530' });
  const turn = rnd() * 6, droops = rnd() < 0.5 ? Math.floor(rnd() * 4) : -1, gone = rnd() < 0.3 ? Math.floor(rnd() * 4) : -1;
  for (let i = 0; i < 4; i++) kit.within([0, HIGH - 0.378, 0], turn + i * PI / 2, () => {
    // An arm of iron and the blade screwed onto it
    kit.put('steel', sweep([v3(0.09, 0, 0), v3(0.13, -0.004, 0), v3(0.17, -0.012, 0), v3(0.25, -0.012, 0)], corners(0.042, 0.006, 0.0025, 1), { size: (k, n) => [0.8, 0.62, 1.5, 1.7][k] }), [0, 0, 0], bronze);
    if (i === gone) return;
    const g = mould(0.5, 0.135, 0.011, { r: 0.045, soft: 0.002, n: 4 }).clone().rotateX(-PI / 2).translate(0.45, 0, 0), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k) * (0.84 + 0.42 * (x - 0.2)), a = 0.23; p.setXYZ(k, x, y * cos(a) - z * sin(a) - (i === droops ? 0.9 * (x - 0.2) ** 2 : 0.02 * (x - 0.2)), y * sin(a) + z * cos(a)); }
    g.computeVertexNormals(); kit.put('wood', g, [0, 0, 0], { uv: 'grain', tint: '#a88257', hit: 'wood' });
    for (const [x, z] of [[0.215, 0.022], [0.215, -0.022], [0.245, 0]]) kit.put('chrome', disc(0.0065, 0.005, null, 7), [x, -0.0205 - z * 0.23, z], { tint: '#a08a52' });
  });
}

// ---- Air duct along x, `long` m: boxes of zinc sheet with a flange at each end, hung on rods. z = where it runs
const ZINC = '#a9b1ae', EDGE = '#7f8886';
export function duct(kit, long, z) {
  const w = 0.42, h = 0.3, y = HIGH - 0.24, n = Math.max(1, Math.round(long / 1.25)), step = long / n, zinc = { tint: ZINC, hit: 'metal' };
  // A sheet is bent a little along its diagonals, so it does not drum: each side is a very flat pyramid
  const sheet = (l, a, out) => { const g = new THREE.PlaneGeometry(l, a, 2, 2), p = g.attributes.position; p.setZ(4, out); g.setIndex([0, 3, 4, 0, 4, 1, 1, 4, 2, 2, 4, 5, 5, 4, 8, 8, 4, 7, 7, 4, 6, 6, 4, 3]); const flat = g.toNonIndexed(); flat.computeVertexNormals(); return flat; };
  // A frame around it, a band of an iron angle
  const frame = (x, wide, more, tint) => { for (const s of [-1, 1]) { kit.put('steel', new THREE.BoxGeometry(wide, 0.03, w + 2 * more), [x, y + s * (h / 2 + more - 0.015), z], { tint }); kit.put('steel', new THREE.BoxGeometry(wide, h + 2 * more - 0.06, 0.03), [x, y, z + s * (w / 2 + more - 0.015)], { tint }); } };
  for (let i = 0; i < n; i++) {
    const x = -long / 2 + (i + 0.5) * step, l = step, dent = i % 4 === 2 ? -0.03 : 0.012;
    kit.put('steel', sheet(l, w, 0.006).rotateX(PI / 2), [x, y - h / 2, z], zinc);
    for (const s of [-1, 1]) kit.put('steel', sheet(l, h, s > 0 ? dent : 0.012).rotateY(s > 0 ? 0 : PI), [x, y, z + s * w / 2], zinc);
    if (i) {
      frame(x - l / 2, 0.034, 0.022, EDGE); kit.box('rubber', 0.006, 0.004, w + 0.046, [x - l / 2, y - h / 2 - 0.0245, z], { tint: '#2a2e2f', edge: 0 });
      for (const a of [-1, 1]) for (const b of [-1, 1]) kit.put('steel', disc(0.009, 0.05, 'x', 6), [x - l / 2, y + a * (h / 2 + 0.003), z + b * (w / 2 + 0.004)], { tint: '#c3cac7' });
      // It lies on a rail between two rods with nuts
      const u = x - l / 2 + 0.16;
      kit.box('steel', 0.036, 0.026, w + 0.17, [u, y - h / 2 - 0.028, z], { tint: '#8d9693', edge: 0.003 });
      for (const s of [-1, 1]) { bar(kit, 'steel', [u, y - h / 2 - 0.05, z + s * (w / 2 + 0.055)], [u, HIGH, z + s * (w / 2 + 0.055)], 0.0055, { tint: '#8d9693', seg: 5 }); kit.put('steel', disc(0.012, 0.011, null, 6), [u, y - h / 2 - 0.034, z + s * (w / 2 + 0.055)], { tint: '#c3cac7' }); }
    } else kit.put('steel', new THREE.BoxGeometry(l * 0.2, 0.004, w * 0.5), [x + l * 0.2, y - h / 2 - 0.004, z], { tint: '#8f8a78', turn: [0, 0.1, 0] });   // somebody mended it with a plate
    if (i % 2 === 0) grille(kit, x + l * 0.08, y - h / 2, z, i % 4 === 0);
    else for (const s of [-0.24, 0.24]) kit.put('steel', new THREE.BoxGeometry(0.008, 0.008, w), [x + s * l, y - h / 2 - 0.004, z], { tint: '#9aa29f' });
  }
  // Both ends go into the wall through a collar
  for (const s of [-1, 1]) frame(s * (long / 2 - 0.012), 0.024, 0.05, EDGE);
}
// Air comes down through its blades. hangs = one of its screws is gone
function grille(kit, x, y, z, hangs) {
  const w = 0.36, d = 0.24;
  kit.put('dark', new THREE.PlaneGeometry(w, d).rotateX(PI / 2), [x, y - 0.009, z]);
  kit.within([x, y - 0.012, z - d / 2], 0, () => {
    const a = hangs ? 0.42 : 0, put = (g, u, v, turn, tint) => kit.put('steel', g, [u, -v * sin(a) - 0.004, v * cos(a)], { turn: [a + turn, 0, 0], tint });
    for (const v of [0, d]) put(new THREE.BoxGeometry(w + 0.03, 0.01, 0.03), 0, v, 0, '#c9cec6');
    for (const s of [-1, 1]) put(new THREE.BoxGeometry(0.03, 0.01, d), s * w / 2, d / 2, 0, '#c9cec6');
    for (let i = 0; i < 8; i++) put(new THREE.BoxGeometry(w - 0.03, 0.003, 0.03), 0, 0.03 + i * 0.026, 0.75, '#b4bab3');
    for (const s of [-1, 1]) put(disc(0.006, 0.006, null, 6), s * w / 2, 0, 0, '#6f7776');
  });
}

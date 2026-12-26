// The cement mixer of the skyscraper: a drum on a yoke that a wheel tips, driven by a ring of teeth, on a frame with two wheels, everything with years of cement on it. mixer(kit, rnd) draws it around its middle, its mouth looks to z. Its size is in PIECES of plan.js.
// Bullets meet what is drawn (`hit`), people the box: see stop() in things.js
import * as THREE from 'three';
import { canvasTexture, dice, soft } from '../../../duel/maps/large/kit.js';
import { corners, bend, form, mould, ring, rod, sweep, tyre } from '../shapes.js';
import { bar, pipe } from '../things.js';

const { PI, sin, cos, floor, max, min, abs, atan2, hypot } = Math, PIVOT = 0.79, TIP = 0.62;   // m the drum turns over, how far it is tipped
const PAINTS = ['#c25a17', '#cf9414', '#2b6796', '#3c7650'], BLACK = '#24282a', STEEL = '#8b9396', DRY = '#a3a096', CRUST = '#d2cec1', WET = '#67655e';

// ---- Dirt: clouds of 0 to 1, and paint with cement and rust on it ----
const lot = (x, y, z) => { const v = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - floor(v); }, ease = v => v * v * (3 - 2 * v), mix = (a, b, k) => a + (b - a) * k;
export function cloud(x, y, z) { const i = floor(x), j = floor(y), k = floor(z), a = ease(x - i), b = ease(y - j), c = ease(z - k), row = (v, w) => mix(lot(i, j + v, k + w), lot(i + 1, j + v, k + w), a); return mix(mix(row(0, 0), row(1, 0), b), mix(row(0, 1), row(1, 1), b), c); }
export const clouds = (x, y, z, s) => 0.6 * cloud(x * s, y * s, z * s) + 0.28 * cloud(x * s * 2.3 + 9, y * s * 2.3, z * s * 2.3) + 0.12 * cloud(x * s * 5.1, y * s * 5.1 + 5, z * s * 5.1);
// much(x, y, z) = how much cement is there, 0 to 1
export function dirty(geo, paint, seed, much = () => 0.2, rusty = 0.45) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(), p = g.attributes.position, col = new Float32Array(p.count * 3), base = new THREE.Color(paint), dry = new THREE.Color(DRY), rust = new THREE.Color('#5d3018'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = clouds(x + seed, y, z, 11), q = clouds(x, y + seed, z, 26);
    c.copy(base).multiplyScalar(0.72 + 0.5 * n).lerp(rust, soft(0.6, 0.78, q) * rusty).lerp(dry, soft(0.5, 0.62, n * 0.5 + q * 0.2 + much(x, y, z) * 0.55) * 0.9);
    c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// ---- The drum: r at a height, around y, 0 = where it hangs ----
const SIDE = [[-0.345, 0], [-0.345, 0.1], [-0.335, 0.175], [-0.305, 0.235], [-0.255, 0.28], [-0.19, 0.303], [-0.12, 0.31], [0.06, 0.31], [0.09, 0.303], [0.33, 0.212], [0.36, 0.205]];
const along = v => { const t = v * (SIDE.length - 1), i = min(SIDE.length - 2, floor(t)), k = t - i; return SIDE[i].map((a, j) => mix(a, SIDE[i + 1][j], k)); };
const wide = y => { for (let i = 1; i < SIDE.length - 1; i++) if (y <= SIDE[i + 1][0]) return mix(SIDE[i][1], SIDE[i + 1][1], (y - SIDE[i][0]) / (SIDE[i + 1][0] - SIDE[i][0])); return SIDE.at(-1)[1]; };
const round = (r, y, a) => [r * sin(a), y, r * cos(a)];

function drum(kit, paint, seed) {
  const metal = { hit: 'metal' };
  // How much cement sticks outside: around the mouth, and where it has run down the front
  const stuck = (x, y, z) => { const a = atan2(x, z), run = max(0, cos(a)) ** 3 * (0.45 + 0.75 * cloud(a * 5 + seed, 1, 2)); return max(soft(0.215, 0.36, y), run * soft(0, 0.3, y) * 0.75, run * 0.42); };
  kit.put('painted', dirty(form((u, v) => { const [y, r] = along(v); return round(r, y, u * 2 * PI); }, 56, 30, { round: true }), paint, seed, stuck), [0, 0, 0], metal);
  // Crusts: where there is none, the shape hides under the paint
  kit.put('concrete', form((u, v) => { const a = u * 2 * PI, y = mix(0.1, 0.372, v), r = wide(y), [x, , z] = round(r, y, a), n = clouds(x + seed, y * 0.6, z, 13); return round(r + max(-0.006, (n * 0.75 + stuck(x, y, z) * 0.62 - 0.79) * 0.07), y, a); }, 84, 22, { round: true }), [0, 0, 0], { tint: CRUST });
  // Inside everything is covered, more where it lies
  kit.put('concrete', form((u, v) => { const [y, r] = along(v), a = -u * 2 * PI, n = clouds(sin(a) * r + seed, y, cos(a) * r, 15); return round(max(0, r - 0.007 - (r > 0.05 ? n * 0.018 : 0)), y + (v < 0.2 ? 0.012 : 0), a); }, 54, 30, { round: true }), [0, 0, 0], { tint: '#a5a195', ...metal });
  kit.put('painted', dirty(new THREE.TorusGeometry(0.207, 0.0115, 10, 54).rotateX(PI / 2), paint, seed, (x, y, z) => 0.55 + 0.4 * (z > 0)), [0, 0.362, 0], metal);
  // Its two halves are bolted together
  kit.put('painted', dirty(new THREE.LatheGeometry([[0.3, -0.112], [0.33, -0.112], [0.333, -0.109], [0.333, -0.091], [0.33, -0.088], [0.3, -0.088]].map(p => new THREE.Vector2(...p)), 60), paint, seed + 3), [0, 0, 0]);
  for (let i = 0; i < 18; i++) kit.within([0, -0.1, 0], (i + 0.5) / 18 * 2 * PI, () => { for (const s of [-1, 1]) kit.put('iron', new THREE.CylinderGeometry(0.0085, 0.0085, 0.008, 6), [0, s * 0.0155, 0.3225], { tint: STEEL }); kit.put('iron', new THREE.CylinderGeometry(0.0045, 0.0045, 0.012, 6), [0, -0.024, 0.3225], { tint: '#6b5140' }); });
  // The ring of teeth, cast in four pieces that are bolted on
  kit.put('iron', dirty(new THREE.LatheGeometry([[0.308, 0.04], [0.351, 0.04], [0.351, 0.056], [0.322, 0.058], [0.318, 0.085], [0.308, 0.085]].map(p => new THREE.Vector2(...p)), 72), '#4b4f51', seed + 5, () => 0.12), [0, 0, 0], metal);
  const tooth = new THREE.CylinderGeometry(0.0085, 0.0045, 0.024, 4, 1).rotateY(PI / 4).scale(1, 1, 2.6), N = 64;
  for (let i = 0; i < N; i++) { const a = i / N * 2 * PI; kit.put('iron', tooth, round(0.334, 0.03, a), { turn: a, tint: i % 9 ? '#5b6062' : '#777064' }); }
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * PI / 2; kit.within([0, 0, 0], a, () => { kit.box('iron', 0.004, 0.047, 0.045, [0, 0.0395, 0.332], { tint: '#1a1c1d', edge: 0 }); for (const s of [-1, 1]) { kit.box('iron', 0.034, 0.034, 0.012, [s * 0.028, 0.053, 0.322], { tint: '#565b5d', edge: 0.003 }); kit.put('iron', new THREE.CylinderGeometry(0.008, 0.008, 0.01, 6).rotateX(PI / 2), [s * 0.028, 0.071, 0.331], { tint: STEEL }); } }); }
  // Blades that mix, held from outside by two bolts each
  for (let i = 0; i < 3; i++) kit.within([0, 0, 0], i * 2 * PI / 3 + 0.5, () => {
    const g = form((u, v) => { const y = mix(-0.2, 0.25, v), r = wide(y) - 0.012, t = (v - 0.5) * 0.9, k = r - mix(0, 0.105 + 0.012 * sin(v * 9), u); return round(k, y, t + u * 0.2); }, 5, 14), back = form((u, v) => { const y = mix(-0.2, 0.25, v), r = wide(y) - 0.012, w = 1 - u, t = (v - 0.5) * 0.9, k = r - mix(0, 0.105 + 0.012 * sin(v * 9), w); return round(k, y, t + w * 0.2 + 0.045); }, 5, 14);
    const edge = form((u, v) => { const y = mix(-0.2, 0.25, v), r = wide(y) - 0.012 - 0.105 - 0.012 * sin(v * 9), t = (v - 0.5) * 0.9; return round(r, y, t + 0.2 + u * 0.045); }, 1, 14);
    for (const o of [g, back, edge]) kit.put('concrete', o, [0, 0, 0], { tint: '#b5b1a4' });
    for (const y of [-0.17, 0.16]) { const t = ((y + 0.2) / 0.45 - 0.5) * 0.9; kit.put('iron', new THREE.CylinderGeometry(0.011, 0.011, 0.012, 6).rotateX(PI / 2), round(wide(y) + 0.004, y, t), { turn: t, tint: STEEL }); }
  });
  // Its name on the front and on the back
  for (const a0 of [0, PI]) name(kit, form((u, v) => { const y = mix(0.105, 0.205, v), a = a0 + (u - 0.5) * 1.5; return round(wide(y) + 0.0022, y, a); }, 20, 3));
  // Paint has come off, mostly where stones hit it, and drops have dried there
  const chips = dice(floor(seed * 997) + 3);
  for (let i = 0; i < 90; i++) { const y = i % 3 ? chips.of(-0.3, 0.02) : chips.of(0.1, 0.3), a = chips() * 2 * PI, drop = i % 4 === 0, k = drop ? chips.of(0.004, 0.012) : chips.of(0.004, 0.017), long = chips.of(0.6, 1.8), n = 9, edge = Array.from({ length: n }, () => chips.of(0.55, 1.1)); kit.put(drop ? 'concrete' : 'rust', form((u, v) => { const t = u * 2 * PI, q = (1 - v) * k * edge[Math.round(u * n) % n], h = y + q * sin(t) * (drop ? 2 : 1); return round(wide(h) + (drop ? 0.0012 + 0.003 * v : 0.0012), h, a + q * cos(t) * long / wide(h)); }, n, 1, { round: true }), [0, 0, 0], { tint: drop ? DRY : i % 5 ? '#a08a7c' : '#d9d4cc' }); }
}
// The upper half of the sheet
function name(kit, g) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 0.5 + uv.getY(i) / 2); kit.put('mixer', g, [0, 0, 0], { uv: 'own' }); }
// What is still in it, level although the drum is tipped
function porridge(kit, seed) {
  const s = sin(TIP), c = cos(TIP), level = 0.055;
  const reach = a => { let r = 0; for (; r < 0.5; r += 0.004) { const x = r * cos(a), z = -r * sin(a), y = level * c + (z + 0.03) * s; if (y > 0.35 || hypot(x, -level * s + (z + 0.03) * c) > wide(y) - 0.012) break; } return r; }, far = Array.from({ length: 48 }, (_, i) => reach(i / 48 * 2 * PI));
  kit.put('painted', dirty(form((u, v) => { const a = u * 2 * PI, r = far[Math.round(u * 48) % 48] * (1 - v), x = r * cos(a), z = -r * sin(a), swirl = sin(a * 2 + r * 42 + 3 * cloud(x * 9 + seed, 3, z * 9)); return [x, level + 0.007 * swirl * (1 - v) + 0.03 * (clouds(x + seed, 0, z, 17) - 0.45), z + 0.03]; }, 48, 16, { round: true }), WET, seed, () => 0, 0), [0, 0, 0]);
}

// ---- What carries it ----
function frame(kit, paint, seed) {
  const o = { name: 'painted', tint: BLACK, hit: 'metal' }, foot = 0.34, X = 0.43;
  for (const s of [-1, 1]) {
    const low = s < 0 ? 0.13 : 0.012, x = s * X, z = y => mix(foot, 0.07, y / PIVOT);
    rod(kit, [[x, low, z(low)], [x, PIVOT - 0.05, z(PIVOT - 0.05)], [x, PIVOT - 0.05, -z(PIVOT - 0.05)], [x, low, -z(low)]], 0.019, { ...o, r: 0.06, seg: 12 });
    for (const y of [0.25]) bar(kit, 'painted', [x, y, z(y)], [x, y, -z(y)], 0.015, { ...o, seg: 10 });
    // A bearing on top, with a nipple for grease
    kit.box('iron', 0.05, 0.022, 0.17, [x, PIVOT - 0.052, 0], { tint: '#3a3f41', edge: 0.004 }); kit.put('iron', new THREE.CylinderGeometry(0.043, 0.043, 0.046, 20).rotateZ(PI / 2), [x, PIVOT, 0], { tint: '#3a3f41', hit: 'metal' }); kit.box('iron', 0.046, 0.04, 0.086, [x, PIVOT - 0.04, 0], { tint: '#3a3f41', edge: 0.004 });
    for (const v of [-1, 1]) { kit.put('iron', new THREE.CylinderGeometry(0.011, 0.011, 0.01, 6), [x, PIVOT - 0.025, v * 0.066], { tint: STEEL }); kit.put('iron', new THREE.CylinderGeometry(0.006, 0.006, 0.02, 6), [x, PIVOT - 0.018, v * 0.066], { tint: STEEL }); }
    kit.put('iron', new THREE.CylinderGeometry(0.003, 0.005, 0.016, 6), [x, PIVOT + 0.049, 0], { tint: '#b9a24c' });
    for (const v of [-1, 1]) if (s > 0) { kit.box('iron', 0.1, 0.008, 0.09, [x, 0, v * z(0)], { tint: '#4a4f51', edge: 0.002 }); for (const u of [-0.036, 0.036]) kit.put('iron', new THREE.CylinderGeometry(0.007, 0.007, 0.006, 6), [x + u, 0.011, v * z(0)], { tint: '#6b5140' }); }
  }
  kit.put('painted', sweep([new THREE.Vector3(-X, 0.25, 0), new THREE.Vector3(X, 0.25, 0)], corners(0.045, 0.045, 0.006)), [0, 0, 0], { tint: BLACK, hit: 'metal' });
  for (const s of [-1, 1]) { bar(kit, 'painted', [s * X, 0.52, 0], [s * 0.2, 0.26, 0], 0.012, o); kit.box('painted', 0.035, 0.006, 0.19, [s * X, 0.518, 0], { tint: BLACK, edge: 0 }); }
  // Wheels of hard rubber on an axle, one has lost some of its tread to cement
  bar(kit, 'iron', [-X, 0.135, -0.39], [-X, 0.135, 0.39], 0.0105, { tint: STEEL });
  const tread = new THREE.BoxGeometry(0.02, 0.008, 0.024);
  for (const s of [-1, 1]) kit.within([-X, 0.135, s * 0.355], s < 0 ? PI : 0, () => {
    kit.put('rubber', tyre(0.13, 0.058, 30).rotateY(PI / 2), [0, 0, 0], { tint: '#1c1d1e', hit: 'metal' });
    for (let i = 0; i < 22; i++) for (const v of [-1, 1]) { const a = (i + (v > 0 ? 0.5 : 0)) / 22 * 2 * PI; kit.put('rubber', tread, [cos(a) * 0.1285, sin(a) * 0.1285, v * 0.013], { turn: [0, 0, a - PI / 2], tint: '#222425' }); }
    kit.put('painted', dirty(new THREE.LatheGeometry([[0.066, -0.024], [0.08, -0.026], [0.08, 0.026], [0.066, 0.024], [0.066, -0.024]].map(p => new THREE.Vector2(...p)), 26).rotateX(PI / 2), paint, seed + s), [0, 0, 0]);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; kit.put('painted', new THREE.BoxGeometry(0.056, 0.019, 0.026), [cos(a) * 0.045, sin(a) * 0.045, 0], { turn: [0, 0, a], tint: paint }); }
    kit.put('painted', new THREE.CylinderGeometry(0.023, 0.026, 0.062, 16).rotateX(PI / 2), [0, 0, 0.002], { tint: paint }); kit.put('iron', new THREE.CylinderGeometry(0.018, 0.018, 0.003, 14).rotateX(PI / 2), [0, 0, 0.0345], { tint: STEEL }); bar(kit, 'iron', [-0.017, 0.012, 0.039], [0.015, -0.014, 0.039], 0.0024, { tint: '#6b5140', seg: 5 });
    kit.put('concrete', form((u, v) => { const a = 0.4 + u * 1.7, r = mix(0.075, 0.128, v), n = clouds(cos(a) * r + seed * s, sin(a) * r, 0, 34); return [r * cos(-a), r * sin(-a), 0.02 + max(0, n - 0.36) * 0.05 * sin(u * PI)]; }, 18, 5), [0, 0, 0], { tint: DRY });
  });
  // The yoke under the drum, tipped with it, and what the drum turns on
  kit.within([0, PIVOT, 0], [TIP, 0, 0], () => {
    kit.put('painted', dirty(sweep(bend([[-0.378, 0.05, 0], [-0.378, -0.22, 0], [-0.25, -0.415, 0], [0.25, -0.415, 0], [0.378, -0.22, 0], [0.378, 0.05, 0]], 0.09, 7), corners(0.075, 0.022, 0.005), { up: [1, 0, 0] }), paint, seed + 7, () => 0.45), [0, 0, 0], { hit: 'metal' });
    kit.put('iron', new THREE.CylinderGeometry(0.045, 0.052, 0.05, 18), [0, -0.38, 0], { tint: '#3a3f41' }); kit.put('iron', new THREE.CylinderGeometry(0.03, 0.03, 0.02, 6), [0, -0.435, 0], { tint: STEEL }); kit.put('iron', new THREE.CylinderGeometry(0.095, 0.095, 0.01, 24), [0, -0.351, 0], { tint: '#4a4f51' });
    for (let i = 0; i < 6; i++) kit.put('iron', new THREE.CylinderGeometry(0.009, 0.009, 0.01, 6), round(0.076, -0.36, i * PI / 3), { tint: STEEL });
    for (const s of [-1, 1]) { kit.put('iron', new THREE.CylinderGeometry(0.036, 0.036, 0.02, 20).rotateZ(PI / 2), [s * 0.394, 0, 0], { tint: '#4a4f51' }); for (const [y, z] of [[0.035, 0], [-0.045, 0.022], [-0.045, -0.022]]) kit.put('iron', new THREE.CylinderGeometry(0.007, 0.007, 0.008, 6).rotateZ(PI / 2), [s * 0.392, y, z], { tint: STEEL }); }
    // The small wheel that drives the ring, under a guard
    bar(kit, 'iron', [-0.47, 0, 0], [-0.315, 0, 0], 0.014, { tint: STEEL }); kit.put('iron', new THREE.CylinderGeometry(0.024, 0.024, 0.036, 14).rotateZ(PI / 2), [-0.336, -0.006, 0], { tint: '#5b6062' });
    for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI; kit.put('iron', new THREE.BoxGeometry(0.036, 0.013, 0.008), [-0.336, -0.006 + sin(a) * 0.028, cos(a) * 0.028], { turn: [-a, 0, 0].map((v, k) => k ? v : v + PI / 2), tint: '#5b6062' }); }
    kit.put('painted', dirty(sweep([[-1.15, 0], [-0.75, 0], [-0.38, 0], [0, 0], [0.38, 0], [0.75, 0], [1.15, 0]].map(([a]) => new THREE.Vector3(-0.363 * cos(a * 0.24), 0.077, 0.363 * sin(a * 0.24))), corners(0.05, 0.004, 0.001, 1)), paint, seed + 9), [0, 0, 0]);
    bar(kit, 'iron', [0.378, 0, 0], [0.505, 0, 0], 0.017, { tint: STEEL });
  });
}
// The wheel that tips the drum, with a plate of notches and a pedal that locks it
function tipper(kit, paint, seed) {
  kit.within([0.5, PIVOT, 0], [TIP, 0, 0], () => {
    kit.put('painted', dirty(new THREE.TorusGeometry(0.185, 0.0125, 10, 48).rotateY(PI / 2), paint, seed + 11, () => 0.25), [0, 0, 0], { hit: 'metal' });
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; bar(kit, 'painted', [0, 0, 0], [0, cos(a) * 0.182, sin(a) * 0.182], 0.009, { tint: paint, hit: 'metal' }); }
    kit.put('iron', new THREE.CylinderGeometry(0.03, 0.03, 0.042, 18).rotateZ(PI / 2), [0, 0, 0], { tint: '#3a3f41' }); kit.put('iron', new THREE.CylinderGeometry(0.014, 0.014, 0.01, 6).rotateZ(PI / 2), [0.024, 0, 0], { tint: STEEL });
    const plate = new THREE.Shape(), n = 14; for (let i = 0; i < n; i++) for (const [t, r] of [[0, 0.1], [0.58, 0.1], [0.62, 0.083], [0.95, 0.083]]) { const a = (i + t) / n * 2 * PI; plate[i || t ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); }
    kit.put('iron', new THREE.ExtrudeGeometry(plate, { depth: 0.007, bevelEnabled: false }).rotateY(PI / 2), [-0.036, 0, 0], { tint: '#565b5d' });
  });
  rod(kit, [[0.468, PIVOT - 0.078, 0.02], [0.468, 0.5, 0.06], [0.468, 0.16, 0.06], [0.468, 0.13, 0.2]], 0.0085, { name: 'iron', tint: STEEL, r: 0.03 }); kit.box('rubber', 0.07, 0.014, 0.075, [0.468, 0.125, 0.2], { tint: '#1c1d1e', edge: 0.004 }); for (let i = 0; i < 4; i++) kit.box('rubber', 0.064, 0.005, 0.006, [0.468, 0.138, 0.176 + i * 0.016], { tint: '#2a2c2d', edge: 0 });
  // Its spring
  kit.put('iron', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 73 }, (_, i) => new THREE.Vector3(0.468 + 0.013 * cos(i * PI / 4), 0.3 + i * 0.0017, 0.06 + 0.013 * sin(i * PI / 4)))), 110, 0.0022, 5), [0, 0, 0], { tint: STEEL });
}
// The motor in its box: a lid with a grille, buttons, a plug
function motor(kit, paint, seed) {
  const X = -0.512, Y = 0.76;
  kit.within([X, Y, -0.01], -PI / 2, () => {
    kit.put('painted', mould(0.38, 0.42, 0.124, { r: 0.035, soft: 0.008 }), [0, 0, 0], { tint: paint, hit: 'metal' }); kit.put('painted', mould(0.35, 0.39, 0.016, { r: 0.028, soft: 0.005 }), [0, 0, 0.062], { tint: '#' + new THREE.Color(paint).multiplyScalar(0.86).getHexString() });
    for (const a of [-1, 1]) for (const b of [-1, 1]) { kit.put('iron', new THREE.CylinderGeometry(0.008, 0.008, 0.005, 12).rotateX(PI / 2), [a * 0.158, b * 0.178, 0.0715], { tint: STEEL }); kit.box('dark', 0.011, 0.0016, 0.001, [a * 0.158, b * 0.178 - 0.0008, 0.0739], { edge: 0 }); }
    // Where it breathes
    kit.put('dark', new THREE.CircleGeometry(0.078, 30), [-0.06, 0.08, 0.0708]); for (let i = 1; i < 5; i++) kit.put('iron', new THREE.TorusGeometry(0.019 * i, 0.0024, 5, 30), [-0.06, 0.08, 0.0725], { tint: BLACK }); for (let i = 0; i < 3; i++) kit.put('iron', new THREE.BoxGeometry(0.156, 0.004, 0.004), [-0.06, 0.08, 0.073], { tint: BLACK, turn: [0, 0, i * PI / 3] });
    for (let i = 0; i < 6; i++) { kit.put('painted', new THREE.CylinderGeometry(0.0085, 0.0085, 0.15, 8, 1, false, 0, PI).rotateZ(PI / 2).rotateX(-PI / 2), [-0.06, -0.055 - i * 0.021, 0.069], { tint: paint }); kit.box('dark', 0.146, 0.004, 0.002, [-0.06, -0.067 - i * 0.021, 0.0695], { edge: 0 }); }
    kit.put('mixer', plate(0.095, 0.095, 0), [0.095, 0.105, 0.0712], { uv: 'own' }); kit.put('mixer', plate(0.1, 0.1, 1), [0.095, -0.02, 0.0712], { uv: 'own' }); for (const a of [-1, 1]) for (const b of [-1, 1]) kit.put('iron', new THREE.SphereGeometry(0.0032, 6, 4), [0.095 + a * 0.041, 0.105 + b * 0.041, 0.0715], { tint: STEEL });
    // It hangs on hinges
    for (const y of [-0.12, 0.12]) { kit.put('iron', new THREE.CylinderGeometry(0.007, 0.007, 0.055, 10), [-0.182, y, 0.066], { tint: STEEL }); }
  });
  kit.within([X, Y, 0.1815], 0, () => {
    kit.put('plastic', mould(0.098, 0.18, 0.02, { r: 0.014, soft: 0.004 }), [0, 0.07, 0.006], { tint: '#b9bbb4' }); kit.put('mixer', plate(0.082, 0.164, 2), [0, 0.07, 0.0166], { uv: 'own' });
    for (const [y, tint, deep] of [[0.107, '#2f8a44', 0.008], [0.047, '#b3261a', 0.02]]) { kit.put('iron', new THREE.CylinderGeometry(0.017, 0.018, 0.007, 20).rotateX(PI / 2), [0, y, 0.019], { tint: STEEL }); kit.put('plastic', new THREE.CylinderGeometry(deep > 0.01 ? 0.021 : 0.0125, 0.0125, deep, 20).rotateX(PI / 2), [0, y, 0.022 + deep / 2], { tint }); }
    // The plug and its cable, that lies in rings under the mixer
    kit.put('plastic', new THREE.CylinderGeometry(0.03, 0.03, 0.03, 18).rotateX(PI / 2), [0, -0.09, 0.012], { tint: '#d2d4cd' }); kit.put('plastic', new THREE.CylinderGeometry(0.024, 0.028, 0.055, 18).rotateX(PI / 2 + 0.35), [0, -0.1, 0.045], { tint: '#1f5fa5' }); kit.put('rubber', new THREE.CylinderGeometry(0.009, 0.014, 0.03, 10).rotateX(PI / 2 + 0.8), [0, -0.121, 0.079], { tint: '#1c1d1e' });
  });
  const turns = Array.from({ length: 34 }, (_, i) => { const a = 2.2 - i * PI / 6, r = 0.125 + 0.022 * sin(i * 1.3); return [-0.16 + r * cos(a) * 1.25, 0.009 + 0.011 * floor(i / 12) + (i % 5 ? 0 : 0.003), -0.17 + r * sin(a)]; });
  kit.put('rubber', pipe([[X, Y - 0.126, 0.266], [X, Y - 0.2, 0.3], [X - 0.02, 0.3, 0.285], [X + 0.01, 0.03, 0.265], [-0.36, 0.01, 0.17], [-0.29, 0.009, 0.05], ...turns], 0.0065, 5, 170), [0, 0, 0], { tint: '#c0561b' });
  // Cement that fell on the lid of the box and stayed
  kit.put('concrete', form((u, v) => { const x = (u - 0.5) * 0.118, z = (0.5 - v) * 0.36, e = min(u, 1 - u, v, 1 - v) * 9; return [X + x, Y + 0.206 + min(1, e) * max(0, clouds(x + seed, 0, z, 15) - 0.36) * 0.09, z - 0.01]; }, 8, 22), [0, 0, 0], { tint: CRUST });
}

// ---- What lies around ----
const SPLAT = new THREE.SphereGeometry(1, 8, 4);
function around(kit, rnd, seed) {
  // It ran out under the mouth
  const spill = (x0, z0, wide_, deep, high) => kit.put('concrete', form((u, v) => { const a = u * 2 * PI, r = (1 - v) * (0.62 + 0.62 * cloud(cos(a) * 1.7 + seed, sin(a) * 1.7 + 4, x0)), x = r * cos(a) * wide_, z = -r * sin(a) * deep; return [x0 + x, 0.002 + high * soft(0, 0.35, v) * (0.35 + clouds(x + seed, 0, z, 12)), z0 + z]; }, 40, 9, { round: true }), [0, 0, 0], { tint: '#94918a' });
  spill(0.1, 0.36, 0.5, 0.3, 0.022); spill(-0.12, -0.05, 0.2, 0.15, 0.01);
  for (let i = 0; i < 26; i++) { const a = rnd() * 2 * PI, r = rnd.of(0.3, 0.85), k = rnd.of(0.008, 0.034); kit.put('concrete', SPLAT, [0.1 + cos(a) * r * 0.9, 0.001, 0.3 + abs(sin(a)) * r * 0.6 - 0.12], { scale: [k * rnd.of(1, 1.7), k * 0.28, k], turn: rnd() * 6, tint: DRY }); }
  // And on the frame
  for (const x of [-0.43, 0.43]) for (let i = 0; i < 11; i++) { const y = rnd.of(0.16, 0.66), k = rnd.of(0.006, 0.015); kit.put('concrete', SPLAT, [x + rnd.of(-0.012, 0.012), y, (rnd() < 0.7 ? 1 : -1) * mix(0.34, 0.07, y / PIVOT) + 0.012], { scale: [k, k * rnd.of(1.2, 2.6), k * 0.8], tint: DRY }); }
  for (let i = 0; i < 12; i++) { const k = rnd.of(0.008, 0.02); kit.put('concrete', SPLAT, [rnd.of(-0.38, 0.38), 0.274, rnd.of(-0.014, 0.014)], { scale: [k * 1.6, k * 0.5, k], tint: DRY }); }
  // A bucket with what is left, its trowel stands in it
  kit.within([0.13, 0.012, 0.255], rnd.of(-0.4, 0.4), () => {
    const wall = [[0, 0], [0.09, 0], [0.095, 0.006], [0.118, 0.19], [0.126, 0.192], [0.127, 0.202], [0.12, 0.225], [0.131, 0.228], [0.131, 0.236], [0.117, 0.236], [0.112, 0.16], [0, 0.16]].map(p => new THREE.Vector2(...p));
    kit.put('plastic', dirty(new THREE.LatheGeometry(wall, 34), '#2a2d2f', seed + 13, (x, y) => 0.08 + y * 1.5, 0), [0, 0, 0], { hit: 'wood' });
    kit.put('painted', dirty(form((u, v) => { const a = u * 2 * PI, r = 0.114 * (1 - v), x = r * cos(a), z = -r * sin(a); return [x, 0.176 + 0.035 * (clouds(x + seed, 1, z, 20) - 0.4), z]; }, 26, 7, { round: true }), WET, seed + 4, () => 0.1, 0), [0, 0, 0]);
    kit.put('iron', new THREE.TorusGeometry(0.133, 0.0028, 6, 28, PI).rotateX(PI / 2 - 0.12), [0, 0.214, 0], { tint: STEEL }); for (const s of [-1, 1]) kit.box('plastic', 0.012, 0.03, 0.03, [s * 0.13, 0.2, 0], { tint: '#2a2d2f', edge: 0.003 });
    kit.within([-0.03, 0.17, -0.02], [0.35, 0.7, 0.25], () => { kit.put('iron', new THREE.CylinderGeometry(0.0055, 0.0055, 0.075, 8), [0, 0.03, 0], { tint: STEEL }); kit.put('ply', new THREE.LatheGeometry([[0, 0.066], [0.011, 0.066], [0.013, 0.085], [0.0165, 0.125], [0.0145, 0.165], [0.008, 0.178], [0, 0.18]].map(p => new THREE.Vector2(...p)), 14), [0, 0, 0], { tint: '#a5713a', uv: 'grain' }); });
  });
  // A shovel leans on the wheel
  const from = new THREE.Vector3(0.545, 0.2, 0.295), to = new THREE.Vector3(0.54, 1.27, -0.09), way = to.clone().sub(from).normalize();
  kit.put('ply', sweep([from, from.clone().lerp(to, 0.5), to], ring(0.0165, 12)), [0, 0, 0], { tint: '#b08a55', uv: 'grain' }); kit.put('ply', new THREE.SphereGeometry(0.0168, 12, 8), to.toArray(), { tint: '#a27c49' });
  kit.put('iron', sweep([from.clone().addScaledVector(way, -0.05), from.clone().addScaledVector(way, 0.05), from.clone().addScaledVector(way, 0.15)], ring(0.0205, 12), { size: i => i > 1 ? 0.94 : 1 }), [0, 0, 0], { tint: '#4a4f51' });
  const blade = back => dirty(form((u, v) => { const p = back ? 1 - u : u, q = (p - 0.5) * 2, w = 0.115 * min(1, 0.35 + v * 1.9) * (v > 0.9 ? 0.94 : 1), len = mix(-0.26 + 0.04 * q * q, -0.02, v); const at = from.clone().addScaledVector(way, len); return [at.x + (0.022 * (1 - q * q) + (back ? -0.0022 : 0)) - 0.012, at.y, at.z + q * w * 0.94]; }, 12, 12), '#5d6466', seed + 17, (x, y) => 0.75 - y * 2);
  for (const back of [false, true]) kit.put('iron', blade(back));
}

export function mixer(kit, rnd) {
  const paint = rnd.pick(PAINTS), seed = rnd.of(1, 40);
  kit.within([0, PIVOT, 0], [TIP, 0, 0], () => drum(kit, paint, seed)); kit.within([0, PIVOT, 0], 0, () => porridge(kit, seed));
  frame(kit, paint, seed); tipper(kit, paint, seed); motor(kit, paint, seed); around(kit, rnd, seed);
}

// ---- What is written on it: its name over the upper half of the sheet, under it plates 0 to 2 (rating, warning, buttons) ----
function plate(w, h, i) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, [x, wide_] = [[0, 256], [256, 256], [512, 128]][i]; for (let k = 0; k < 4; k++) uv.setXY(k, (x + uv.getX(k) * wide_) / 1024, uv.getY(k) / 2); return g; }
export const mixerSheet = () => canvasTexture(1024, 512, g => {
  const rnd = dice(91), INK = '#15140f', text = (t, x, y, px, color, wide_, align = 'center') => { g.font = `700 ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(t, x, y, wide_); };
  g.clearRect(0, 0, 1024, 512);
  text('RATOS', 40, 134, 236, '#ece6d6', 500, 'left'); g.fillStyle = '#ece6d6'; g.beginPath(); g.roundRect(580, 44, 404, 168, 20); g.fill(); g.globalCompositeOperation = 'destination-out'; text('M 140', 782, 134, 180, '#000', 350);
  // Worn off
  for (let i = 0; i < 150; i++) { g.beginPath(); g.ellipse(rnd() * 1024, rnd() * 256, rnd.of(1, 15), rnd.of(1, 6), rnd() * 3, 0, 7); g.fillStyle = '#000'; g.fill(); }
  g.globalCompositeOperation = 'source-over';
  const at = (x, w, back, fn) => { g.save(); g.translate(x, 256); g.beginPath(); g.rect(0, 0, w, 256); g.clip(); g.fillStyle = back; g.fillRect(0, 0, w, 256); fn(); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(90,84,72,${rnd.of(0.04, 0.22)})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * 256, rnd.of(3, 34), rnd.of(2, 16), rnd() * 3, 0, 7); g.fill(); } g.restore(); };
  at(0, 256, '#b9bdb8', () => { g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(8, 8, 240, 240); g.fillStyle = INK; g.fillRect(8, 8, 240, 48); text('RATOS M 140', 128, 34, 40, '#d5d8d2', 220); for (const [i, [a, b]] of [['DRUM', '140 l'], ['MOTOR', '0.7 kW'], ['SPEED', '28 / min'], ['WEIGHT', '58 kg'], ['BUILT', '1998']].entries()) { const y = 80 + i * 35; text(a, 20, y, 28, INK, 100, 'left'); text(b, 236, y, 30, INK, 120, 'right'); if (i) { g.fillStyle = 'rgba(20,20,16,0.4)'; g.fillRect(18, y - 18, 220, 2); } } });
  at(256, 256, '#d9a514', () => {
    g.lineJoin = 'round'; g.beginPath(); g.moveTo(128, 18); g.lineTo(226, 178); g.lineTo(30, 178); g.closePath(); g.strokeStyle = INK; g.lineWidth = 13; g.stroke();
    // Teeth that take a hand
    g.fillStyle = INK; g.beginPath(); for (let i = 0; i < 20; i++) for (const [t, r] of [[0, 33], [0.5, 33], [0.5, 25], [1, 25]]) { const a = (i + t) / 20 * 4 * PI; if (i < 10) g.lineTo(150 + cos(a) * r, 136 + sin(a) * r); } g.fill(); g.fillStyle = '#d9a514'; g.beginPath(); g.arc(150, 136, 9, 0, 7); g.fill();
    g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 9; for (const [a, b] of [[104, 112], [114, 122], [124, 134]]) { g.beginPath(); g.moveTo(86, b + 8); g.lineTo(116, a); g.stroke(); } g.lineWidth = 22; g.beginPath(); g.moveTo(68, 160); g.lineTo(88, 136); g.stroke();
    text('KEEP YOUR HANDS', 128, 204, 36, INK, 226); text('YOU NEED BOTH', 128, 236, 28, INK, 226);
  });
  at(512, 128, '#d5d6cf', () => { text('ON', 64, 34, 34, INK, 100); text('OFF', 64, 236, 34, '#9c1c12', 100); });
});

// What lies around on the building site in detail: boards, bags of cement, hollow blocks, crates, a barrow, tubes of the scaffolding. The stairs are shut with it, see stairs.js, and it lies on the floors, see LITTER in site.js
import * as THREE from 'three';
import { canvasTexture, dice } from '../../../duel/maps/large/kit.js';
import { pipe } from '../things.js';
import { cyl, shade } from './site.js';

const { PI, atan2, hypot, abs, sin, cos, min, max, ceil, floor, sign: way } = Math, IRON = '#8d9598', WOOD = '#b0946a';
export const dim = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();

// Rows of the photo of planks that are one board, as [v0, v1] in m. A plank that is drawn over more of them looks like a stack
export const ROWS = [[485, 528], [528, 570], [570, 609], [100, 145], [146, 190], [692, 734], [735, 774]].map(r => r.map(p => 1.87 * (1 - p / 800)));
// A board: long x wide x thick along x, y, z around its middle, bent a little, its ends are cut rough. nails = on which faces, 0 = none
export function lumber(kit, rnd, [long, wide, thick], at = [0, 0, 0], { turn = 0, tint = WOOD, nails = 1, much = 0.16 } = {}) {
  const n = max(2, min(8, ceil(long / 0.25))), g = new THREE.BoxGeometry(long, wide, thick, n, 1, 1), { position: p, normal, uv } = g.attributes, [v0, v1] = rnd.pick(ROWS), far = rnd() * 7, bow = rnd.of(-0.006, 0.006) * long, twist = rnd.of(-0.02, 0.02), tips = [0, 0, 0, 0].map(() => rnd.of(-0.012, 0.004));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 2 * x / long, end = abs(normal.getX(i)) > 0.5, edge = abs(normal.getY(i)) > 0.5;
    uv.setXY(i, end ? far + z * 3 : far + x, v1 + (v0 - v1) * (edge ? 0.45 + 0.5 * z / thick * 0.3 : 0.08 + 0.84 * (y / wide + 0.5)));
    if (abs(k) > 0.99) p.setX(i, x + way(k) * tips[(y > 0 ? 1 : 0) + (k > 0 ? 2 : 0)]);
    p.setZ(i, z + bow * (1 - k * k) + twist * k * y);
  }
  g.computeVertexNormals();
  kit.within(at, turn, () => {
    kit.put('ply', g, [0, 0, 0], { tint: shade(rnd, tint, much), uv: 'own', hit: 'wood' });
    if (nails) for (const s of [-1, 1]) for (const v of [-0.28, 0.25]) for (const f of nails > 1 ? [-1, 1] : [1]) cyl(kit, 'iron', 0.0055, 0.004, [s * (long / 2 - rnd.of(0.03, 0.07)), v * wide, f * (thick / 2 + 0.001)], { lie: 'z', seg: 6, tint: '#4b4038' });
  });
}
// A bag of cement, 0.42 long along z, sewn at both ends. It lies on y 0
export const BAG = { long: 0.42, wide: 0.32, high: 0.12 };
export function bag(kit, rnd, { dirty = 0.1, long = BAG.long, wide = BAG.wide, high = BAG.high, fine = 18 } = {}) {
  const g = new THREE.SphereGeometry(1, fine, ceil(fine * 0.55)), { position: p, uv } = g.attributes, soft = (v, k) => way(v) * abs(v) ** k, a = rnd() * 9;
  for (let i = 0; i < p.count; i++) {
    const x = soft(p.getX(i), 0.38), y = soft(p.getY(i), 0.6), z = soft(p.getZ(i), 0.38), flat = 1 - 0.93 * abs(z) ** 5, dent = 1 + 0.09 * sin(z * 5 + a) + 0.07 * sin(x * 4 + z * 3 + a * 2);
    p.setXYZ(i, x * wide / 2 * (1 - 0.05 * abs(z) ** 5), high * (0.5 + 0.54 * y * flat * dent), z * long / 2); uv.setXY(i, 0.5 + 0.485 * z, 0.5 + 0.48 * x);
  }
  g.computeVertexNormals();
  const tint = shade(rnd, '#cfc9ba', dirty);
  kit.put('cement', g, [0, 0, 0], { tint, uv: 'own', hit: 'sand' });
  for (const s of [-1, 1]) { kit.box('card', wide * 0.87, 0.006, 0.024, [0, high * 0.48, s * (long / 2 + 0.004)], { tint: dim(tint, 0.72), edge: 0 }); kit.box('card', wide * 0.86, 0.008, 0.003, [0, high * 0.48 - 0.001, s * (long / 2 + 0.006)], { tint: '#8d4a34', edge: 0 }); }
}
// Cement that ran out of a torn bag, around 0, 0
export function powder(kit, rnd, size = 1) {
  const g = new THREE.SphereGeometry(0.3 * size, 20, 8, 0, 2 * PI, 0, PI / 2).scale(1, 0.22, 1.25), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 + 0.25 * sin(p.getX(i) * 23 + p.getZ(i) * 17))); g.computeVertexNormals();
  kit.put('concrete', g, [0, 0, 0], { tint: '#b5b1a5' }); for (let i = 0; i < 8; i++) kit.put('concrete', new THREE.DodecahedronGeometry(rnd.of(0.008, 0.022), 0), [rnd.of(-0.34, 0.34) * size, 0.008, rnd.of(-0.42, 0.42) * size], { tint: '#aaa699' });
}
// A pallet of them, w x h x d: three across and two along, the next layer the other way round. One on top is torn
export function bags(kit, rnd, [w, h, d]) {
  for (const z of [-d / 2 + 0.06, 0, d / 2 - 0.06]) { lumber(kit, rnd, [w - 0.02, 0.1, 0.022], [0, 0.011, z], { turn: [-PI / 2, 0, 0], tint: '#8f7a5a', nails: 0 }); for (const x of [-w / 2 + 0.08, 0, w / 2 - 0.08]) kit.box('ply', 0.14, 0.075, 0.1, [x, 0.022, z], { tint: shade(rnd, '#8f7a5a'), edge: 0.004, uv: 'grain' }); }
  for (let i = 0; i < 7; i++) lumber(kit, rnd, [d - 0.02, 0.12, 0.02], [(i - 3) * (w - 0.14) / 6, 0.107, 0], { turn: [-PI / 2, 0, PI / 2], tint: '#a18a66' });
  const layers = 7, high = (h - 0.118) / layers, long = 0.6, wide = 0.415, one = (x, z, turn, j, lean = 0) => kit.within([x + rnd.of(-0.012, 0.012), 0.118 + j * high, z + rnd.of(-0.012, 0.012)], [lean, turn + (rnd() < 0.5 ? PI : 0) + rnd.of(-0.03, 0.03), 0], () => bag(kit, rnd, { long, wide, high: high * 1.06, fine: 14, dirty: 0.13 }));
  for (let j = 0; j < layers; j++) { const s = j % 2 ? 1 : -1, last = j === layers - 1; for (const x of [-0.31, 0.31]) one(x, s * 0.31, PI / 2, j); for (const x of [-0.425, 0, 0.425]) if (!last || x > -0.4) one(x, -s * 0.21, 0, j); }
  kit.within([-0.36, 0.118 + (layers - 1) * high - 0.005, 0.2], 0.4, () => powder(kit, rnd, 0.6)); kit.within([-0.45, 0.004, d / 2 + 0.02], PI / 2, () => powder(kit, rnd, 0.55));
}
// A block of concrete with two holes through it, it stands on y 0 with the holes up, 0.39 x 0.19 x 0.19
const BLOCK = [0.39, 0.19, 0.19];
export function hollow(kit, rnd, at, turn = 0, { broken = false, size = BLOCK, open = true } = {}) {
  const [w, h, d] = size, e = 0.006, chip = () => rnd() < 0.3 ? rnd.of(0.012, 0.035) : e, x0 = -w / 2, x1 = broken ? w * rnd.of(0.02, 0.2) : w / 2, c = [chip(), chip(), chip(), chip()];
  const s = new THREE.Shape([[x0 + c[0], -d / 2], [x1 - c[1], -d / 2], ...broken ? [[x1 + 0.03, -d * 0.2], [x1 - 0.02, d * 0.1], [x1 + 0.02, d * 0.3]] : [[x1, -d / 2 + c[1]], [x1, d / 2 - c[2]]], [x1 - c[2], d / 2], [x0 + c[3], d / 2], [x0, d / 2 - c[3]], [x0, -d / 2 + c[0]]].map(q => new THREE.Vector2(...q)));
  if (open) for (const [a, b] of broken ? [[x0 + 0.032, -0.02]] : [[x0 + 0.032, -0.016], [0.016, x1 - 0.032]]) { const v = d / 2 - 0.032, r = 0.018; s.holes.push(new THREE.Path([[a + r, -v], [a, -v + r], [a, v - r], [a + r, v], [b - r, v], [b, v - r], [b, -v + r], [b - r, -v]].map(q => new THREE.Vector2(...q)))); }
  kit.put('concrete', new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-PI / 2), at, { turn, tint: shade(rnd, '#a9a69c', 0.12), hit: 'concrete' });
}
// A wall of them that somebody has begun, w x h x d: mortar that ran out of the joints, holes in the last course, what fell at its foot
export function masonry(kit, rnd, [w, h, d]) {
  const n = 5, high = h / n, long = w / floor(w / 0.46), size = high - 0.012, mortar = { tint: '#c0bcb0' };
  for (let j = 0; j < n; j++) {
    for (let u = -w / 2 - (j % 2) * long / 2; u < w / 2 - 0.03; u += long) { const a = max(u, -w / 2), b = min(u + long, w / 2); hollow(kit, rnd, [(a + b) / 2, j * high + 0.01, rnd.of(-0.004, 0.004)], rnd.of(-0.006, 0.006), { size: [b - a - 0.013, size, d - 0.012], open: j === n - 1 && b - a > 0.3 }); if (b < w / 2 - 0.03) for (const s of [-1, 1]) kit.box('concrete', 0.016, size, 0.05, [b, j * high + 0.01, s * (d / 2 - 0.036)], { ...mortar, edge: 0 }); }
    if (j) kit.box('concrete', w - 0.02, 0.014, d - 0.024, [0, j * high - 0.003, 0], { ...mortar, edge: 0 });
    if (j) for (let i = 0; i < w * 5; i++) { const s = rnd.pick([-1, 1]); kit.put('concrete', new THREE.SphereGeometry(1, 6, 4).scale(rnd.of(0.02, 0.09), rnd.of(0.006, 0.016), 0.009), [rnd.of(-0.47, 0.47) * w, j * high + rnd.of(-0.008, 0.002), s * (d / 2 - 0.008)], mortar); }
  }
  for (const s of [-1, 1]) for (let i = 0; i < w * 4; i++) kit.put('concrete', rnd() < 0.4 ? new THREE.DodecahedronGeometry(rnd.of(0.01, 0.03), 0) : new THREE.CircleGeometry(1, 9).rotateX(-PI / 2).scale(rnd.of(0.02, 0.07), 1, rnd.of(0.02, 0.05)), [rnd.of(-0.5, 0.5) * w, 0.007, s * (d / 2 + rnd.of(0.02, 0.2))], { tint: rnd.pick(['#a9a59a', '#c0bcb0']) });
  // A trowel in the mortar on top, and the string they lay the blocks along
  const x = rnd.of(-0.3, 0.3) * w; kit.within([x, h - 0.004, 0.02], rnd() * 3, () => { kit.put('concrete', new THREE.SphereGeometry(1, 9, 5).scale(0.1, 0.018, 0.07), [0, 0, 0], mortar); kit.put('iron', new THREE.CylinderGeometry(0.085, 0.085, 0.003, 3).scale(0.75, 1, 1.25), [0, 0.02, 0], { tint: '#aab1b3' }); kit.put('iron', pipe([[0, 0.02, -0.05], [0, 0.045, -0.09], [0, 0.045, -0.12]], 0.005, 6), [0, 0, 0], { tint: '#aab1b3' }); cyl(kit, 'ply', 0.014, 0.11, [0, 0.045, -0.17], { lie: 'z', seg: 9, tint: '#8a5a30' }); });
  kit.put('plastic', pipe([[-w / 2, h - high - 0.004, d / 2 + 0.006], [0, h - high - 0.007, d / 2 + 0.006], [w / 2, h - high - 0.004, d / 2 + 0.006]], 0.0016, 4), [0, 0, 0], { tint: '#d8431f' });
}
// A crate out of boards with gaps between them, w x h x w, on y 0
export function crate(kit, rnd, w, h) {
  const tint = shade(rnd, '#a88b60', 0.12), n = 4, slat = (h - 0.02) / n;
  kit.box('dark', w - 0.09, h - 0.04, w - 0.09, [0, 0.02, 0], { edge: 0 });
  for (const t of [0, PI / 2, PI, -PI / 2]) kit.within([0, 0, 0], t, () => {
    for (let i = 0; i < n; i++) lumber(kit, rnd, [w - 0.04, slat - 0.014, 0.018], [0, 0.01 + (i + 0.5) * slat, w / 2 - 0.03], { tint });
    for (const s of [-1, 1]) lumber(kit, rnd, [h, 0.075, 0.02], [s * (w / 2 - 0.045), h / 2, w / 2 - 0.01], { turn: [0, 0, PI / 2], tint: dim(tint, 0.86) });
    lumber(kit, rnd, [hypot(w - 0.2, h - 0.04), 0.065, 0.016], [0, h / 2, w / 2 - 0.012], { turn: [0, 0, atan2(h - 0.14, w - 0.16)], tint: dim(tint, 0.9), nails: 0 });
  });
  for (let i = 0; i < 5; i++) lumber(kit, rnd, [w - 0.01, (w - 0.02) / 5 - 0.012, 0.018], [0, h + 0.005, (i - 2) * (w - 0.02) / 5], { turn: [-PI / 2, 0, 0], tint });
}
// A barrow: a pressed tray with a rolled lip, one tube from handle to handle, a tyre with a profile. It stands on y 0 and its wheel looks to +x
export function barrow(kit, rnd, tint = rnd.pick(['#2f6a45', '#b8411f', '#2f5f86'])) {
  const N = 32, rings = [[0.27, 0.15, 0.3, 0], [0.31, 0.18, 0.315, 0], [0.4, 0.25, 0.45, -0.02], [0.47, 0.31, 0.6, -0.05], [0.485, 0.325, 0.605, -0.05]];   // half its length and width, height, how far it leans back
  const at = ([a, b, y, x], i, inset = 0) => { const q = i / N * 2 * PI, s = v => way(v) * abs(v) ** 0.45; return [x + (a - inset) * s(cos(q)), y + inset * 0.6 + (cos(q) > 0 ? 0.06 * (y - 0.3) * cos(q) : 0), (b - inset) * s(sin(q)) * (1 - 0.1 * cos(q))]; };
  const skin = (inset, out) => { const pos = [], tri = [];
    for (const r of rings) for (let i = 0; i <= N; i++) pos.push(...at(r, i, inset)); const m = N + 1, last = rings.length - 1;
    for (let j = 0; j < last; j++) for (let i = 0; i < N; i++) { const a = j * m + i, q = [a, a + m, a + 1, a + 1, a + m, a + m + 1]; tri.push(...out ? q : q.reverse()); }
    const mid = pos.length / 3; pos.push(0, rings[0][2] + inset * 0.6, 0); for (let i = 0; i < N; i++) tri.push(...out ? [mid, i, i + 1] : [mid, i + 1, i]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); g.setIndex(tri); g.computeVertexNormals(); return g; };
  kit.put('painted', skin(0, true), [0, 0, 0], { tint, hit: 'metal' }); kit.put('painted', skin(0.008, false), [0, 0, 0], { tint: dim(tint, 0.72) });
  const lip = Array.from({ length: N }, (_, i) => new THREE.Vector3(...at(rings[4], i))); kit.put('painted', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lip, true), 64, 0.011, 7, true), [0, 0, 0], { tint: dim(tint, 0.9) });
  // Dry cement in it: a crust on the bottom, runs on its sides, lumps
  kit.put('concrete', new THREE.CircleGeometry(1, 24).rotateX(-PI / 2).scale(0.29, 1, 0.17), [0, 0.335, 0], { tint: '#99958b' });
  for (let i = 0; i < 9; i++) kit.put('concrete', new THREE.DodecahedronGeometry(rnd.of(0.014, 0.04), 0), [rnd.of(-0.22, 0.22), 0.34, rnd.of(-0.11, 0.11)], { tint: '#a5a196', turn: [rnd() * 3, rnd() * 3, 0] });
  for (let i = 0; i < 12; i++) { const j = floor(rnd() * N), a = new THREE.Vector3(...at(rings[2], j)), b = new THREE.Vector3(...at(rings[3], j)), p = a.lerp(b, rnd()); kit.put('concrete', new THREE.SphereGeometry(1, 7, 5).scale(rnd.of(0.012, 0.035), rnd.of(0.02, 0.06), rnd.of(0.012, 0.03)), p.toArray(), { tint: '#a09c91' }); }
  // The frame: a tube on each side from the wheel under the tray to its handle, legs, a stay
  const black = { tint: '#24282a', hit: 'metal' }, line = (points, r = 0.016, o = black) => kit.put('painted', pipe(points, r, 9, points.length * 5), [0, 0, 0], o);
  for (const s of [-1, 1]) {
    line([[0.66, 0.19, s * 0.075], [0.45, 0.25, s * 0.11], [0.2, 0.285, s * 0.19], [-0.3, 0.31, s * 0.24], [-0.62, 0.47, s * 0.27], [-0.98, 0.56, s * 0.28]]);
    kit.put('rubber', pipe([[-0.84, 0.527, s * 0.278], [-1.0, 0.565, s * 0.28]], 0.021, 10, 4), [0, 0, 0], { tint: '#15171a' }); for (let i = 0; i < 5; i++) kit.put('rubber', new THREE.TorusGeometry(0.021, 0.0035, 5, 12), [-0.86 - i * 0.03, 0.532 + i * 0.007, s * 0.279], { turn: [0, PI / 2, 0], tint: '#15171a' });
    line([[-0.12, 0.3, s * 0.21], [-0.27, 0.05, s * 0.24], [-0.33, 0.012, s * 0.245], [-0.42, 0.012, s * 0.245], [-0.5, 0.06, s * 0.25], [-0.56, 0.44, s * 0.262]], 0.013);
    kit.box('painted', 0.13, 0.05, 0.006, [0.66, 0.165, s * 0.07], black); cyl(kit, 'iron', 0.016, 0.014, [0.66, 0.19, s * 0.08], { lie: 'z', seg: 6, tint: '#c4c8c5' });
    for (const [x, y] of [[0.2, 0.3], [-0.2, 0.312]]) cyl(kit, 'iron', 0.011, 0.01, [x, y + 0.014, s * 0.14], { seg: 6, tint: '#c4c8c5' });
    line([[0.6, 0.22, s * 0.08], [0.5, 0.44, s * 0.14]], 0.011);
  }
  line([[-0.225, 0.13, -0.231], [-0.225, 0.13, 0.231]], 0.011); line([[0.1, 0.29, -0.2], [0.1, 0.29, 0.2]], 0.012);
  // The wheel
  kit.within([0.66, 0.19, 0], 0, () => {
    kit.put('rubber', new THREE.TorusGeometry(0.142, 0.047, 12, 34), [0, 0, 0], { tint: '#17191a', hit: 'rubber' });
    for (let i = 0; i < 26; i++) { const q = i / 26 * 2 * PI; for (const s of [-1, 1]) kit.put('rubber', new THREE.BoxGeometry(0.017, 0.012, 0.036), [cos(q + s * 0.06) * 0.187, sin(q + s * 0.06) * 0.187, s * 0.02], { turn: [0, 0, q - PI / 2], tint: '#101213' }); }
    kit.put('iron', new THREE.LatheGeometry([[0.03, -0.045], [0.036, -0.018], [0.09, -0.012], [0.105, -0.034], [0.116, -0.036], [0.116, 0.036], [0.105, 0.034], [0.09, 0.012], [0.036, 0.018], [0.03, 0.045]].map(q => new THREE.Vector2(...q)), 26).rotateX(PI / 2), [0, 0, 0], { tint: '#c9b48a' });
    cyl(kit, 'iron', 0.011, 0.17, [0, 0, 0], { lie: 'z', seg: 10, tint: IRON });
  });
}
// A tube of the scaffolding with a coupler on it
export function tube(kit, rnd, long, at, turn) {
  kit.within(at, turn, () => {
    cyl(kit, 'iron', 0.0242, long, [0, 0, 0], { lie: 'x', seg: 12, tint: shade(rnd, '#a9b0b2', 0.1), hit: 'metal' }); for (const s of [-1, 1]) cyl(kit, 'dark', 0.02, 0.002, [s * (long / 2 + 0.0008), 0, 0], { lie: 'x', seg: 12 });
    const u = rnd.of(-0.35, 0.35) * long; kit.box('rust', 0.06, 0.07, 0.066, [u, -0.035, 0], { tint: '#b9a08c', edge: 0.012 }); cyl(kit, 'iron', 0.008, 0.075, [u, 0, 0.045], { seg: 6, tint: '#c4c8c5' }); kit.box('iron', 0.022, 0.016, 0.022, [u, 0.03, 0.045], { tint: IRON, edge: 0.003 });
  });
}

// ---- Materials ----
let made = null;
// What is printed on a bag: u along it
export const supplyMaterials = () => made ??= { cement: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, map: canvasTexture(512, 384, (g, w, h) => {
  const rnd = dice(41), say = (t, y, px, color, weight = 700) => { g.fillStyle = color; g.font = `${weight} ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.fillText(t, w / 2, y, w - 90); };
  g.fillStyle = '#d9d2c0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f5f7c'; g.fillRect(0, 62, w, 92); g.fillStyle = '#b2482a'; g.fillRect(0, 160, w, 12); g.textAlign = 'center'; g.textBaseline = 'middle';
  say('PORTLAND', 110, 92, '#ece7da'); say('CEMENT', 232, 104, '#2a3338'); say('25 KG   CEM II 42.5', 304, 40, '#2a3338', 600); g.fillStyle = '#b2482a'; g.fillRect(0, 340, w, 10);
  for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(${rnd() < 0.6 ? '196,190,176' : '92,84,70'},${rnd.of(0.04, 0.2)})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rnd.of(3, 46), rnd.of(2, 18), rnd() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(80,72,60,${rnd.of(0.12, 0.3)})`; g.lineWidth = rnd.of(0.6, 1.8); g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += rnd.of(-34, 34), y += rnd.of(-22, 22)); g.stroke(); }
}) }) };

// The stairs in the core of the skyscraper. A flight to a landing, a second one back over it, and there the next floor: a slab around the hole for the stairs, rails, a ceiling, a door nailed shut. Nobody gets up, the first flight is shut with what was at hand
//   coreStairs(kit, { side, front, rnd, block })   inside of the frame of a door, side = the one where nobody comes, front = z of the inner face of the wall with the door, block = one of BLOCKS
// What stops people is `stepsOf` in ../gate.js. stairMaterials() = what only is used here
import * as THREE from 'three';
import { canvasTexture, dice } from '../../../duel/maps/large/kit.js';
import { ROOM, STEPS } from '../gate.js';
import { coat } from '../stairwell.js';
import { bar, pipe } from '../things.js';
import { sign } from './signs.js';
import { cyl, shade } from './site.js';

const { PI, atan2, hypot, abs, sin, cos, min, max, ceil, sign: way } = Math, HALF = ROOM.wide / 2, UP = 0.2, RUN = 0.23, FIRST = 7, SECOND = 14, THICK = 0.22;   // m: a step; how many of them to the landing and from there to the next floor
const TURN = STEPS.from + (FIRST - 1) * RUN, LAND = FIRST * UP, END = TURN - (SECOND - 1) * RUN, TOP = LAND + SECOND * UP, SLOPE = atan2(UP, RUN);   // x where the first landing begins and its height, the same of the next floor, how steep
export const UPWARD = 6.7;   // m, the ceiling of the next floor
const GREY = '#8b8880', IRON = '#8d9598', YELLOW = '#b98f1e', WOOD = '#b0946a';
const dim = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();

// ---- Wood, cement, a barrow ----
// Rows of the photo of planks that are one board, as [v0, v1] in m. A plank that is drawn over more of them looks like a stack
const ROWS = [[485, 528], [528, 570], [570, 609], [100, 145], [146, 190], [692, 734], [735, 774]].map(r => r.map(p => 1.87 * (1 - p / 800)));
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
// A bag of cement, 0.5 long along z, sewn at both ends. It lies on y 0
const BAG = { long: 0.48, wide: 0.35, high: 0.125 };
function bag(kit, rnd, { dirty = 0.1 } = {}) {
  const g = new THREE.SphereGeometry(1, 18, 10), { position: p, uv } = g.attributes, soft = (v, k) => way(v) * abs(v) ** k, a = rnd() * 9;
  for (let i = 0; i < p.count; i++) {
    const x = soft(p.getX(i), 0.38), y = soft(p.getY(i), 0.6), z = soft(p.getZ(i), 0.38), flat = 1 - 0.72 * abs(z) ** 7, dent = 1 + 0.09 * sin(z * 5 + a) + 0.07 * sin(x * 4 + z * 3 + a * 2);
    p.setXYZ(i, x * BAG.wide / 2 * (1 - 0.05 * abs(z) ** 5), BAG.high * (0.5 + 0.54 * y * flat * dent), z * BAG.long / 2); uv.setXY(i, 0.5 + 0.485 * z, 0.5 + 0.48 * x);
  }
  g.computeVertexNormals();
  const tint = shade(rnd, '#cfc9ba', dirty);
  kit.put('cement', g, [0, 0, 0], { tint, uv: 'own', hit: 'sand' });
  for (const s of [-1, 1]) { kit.box('card', BAG.wide * 0.86, 0.007, 0.03, [0, BAG.high * 0.48, s * (BAG.long / 2 + 0.008)], { tint, edge: 0 }); kit.box('card', BAG.wide * 0.8, 0.01, 0.004, [0, BAG.high * 0.48 - 0.0015, s * (BAG.long / 2 + 0.006)], { tint: '#a9482c', edge: 0 }); }
}
// A block of concrete with two holes through it, it stands on y 0 with the holes up, 0.39 x 0.19 x 0.19
const BLOCK = [0.39, 0.19, 0.19];
function hollow(kit, rnd, at, turn = 0, { broken = false } = {}) {
  const [w, h, d] = BLOCK, e = 0.006, chip = () => rnd() < 0.3 ? rnd.of(0.012, 0.035) : e, x0 = -w / 2, x1 = broken ? w * rnd.of(0.02, 0.2) : w / 2, c = [chip(), chip(), chip(), chip()];
  const s = new THREE.Shape([[x0 + c[0], -d / 2], [x1 - c[1], -d / 2], ...broken ? [[x1 + 0.03, -d * 0.2], [x1 - 0.02, d * 0.1], [x1 + 0.02, d * 0.3]] : [[x1, -d / 2 + c[1]], [x1, d / 2 - c[2]]], [x1 - c[2], d / 2], [x0 + c[3], d / 2], [x0, d / 2 - c[3]], [x0, -d / 2 + c[0]]].map(q => new THREE.Vector2(...q)));
  for (const [a, b] of broken ? [[x0 + 0.032, -0.02]] : [[x0 + 0.032, -0.016], [0.016, x1 - 0.032]]) { const v = d / 2 - 0.032, r = 0.018; s.holes.push(new THREE.Path([[a + r, -v], [a, -v + r], [a, v - r], [a + r, v], [b - r, v], [b, v - r], [b, -v + r], [b - r, -v]].map(q => new THREE.Vector2(...q)))); }
  kit.put('concrete', new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-PI / 2), at, { turn, tint: shade(rnd, '#a9a69c', 0.12), hit: 'concrete' });
}
// A crate out of boards with gaps between them, w x h x w, on y 0
function crate(kit, rnd, w, h) {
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
  for (let i = 0; i < 12; i++) { const j = floorOf(rnd() * N), a = new THREE.Vector3(...at(rings[2], j)), b = new THREE.Vector3(...at(rings[3], j)), p = a.lerp(b, rnd()); kit.put('concrete', new THREE.SphereGeometry(1, 7, 5).scale(rnd.of(0.012, 0.035), rnd.of(0.02, 0.06), rnd.of(0.012, 0.03)), p.toArray(), { tint: '#a09c91' }); }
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
  line([[-0.33, 0.13, -0.243], [-0.33, 0.13, 0.243]], 0.011); line([[0.1, 0.29, -0.2], [0.1, 0.29, 0.2]], 0.012);
  // The wheel
  kit.within([0.66, 0.19, 0], 0, () => {
    kit.put('rubber', new THREE.TorusGeometry(0.142, 0.047, 12, 34), [0, 0, 0], { tint: '#17191a', hit: 'rubber' });
    for (let i = 0; i < 26; i++) { const q = i / 26 * 2 * PI; for (const s of [-1, 1]) kit.put('rubber', new THREE.BoxGeometry(0.017, 0.012, 0.036), [cos(q + s * 0.06) * 0.187, sin(q + s * 0.06) * 0.187, s * 0.02], { turn: [0, 0, q - PI / 2], tint: '#101213' }); }
    kit.put('iron', new THREE.LatheGeometry([[0.03, -0.045], [0.036, -0.018], [0.09, -0.012], [0.105, -0.034], [0.116, -0.036], [0.116, 0.036], [0.105, 0.034], [0.09, 0.012], [0.036, 0.018], [0.03, 0.045]].map(q => new THREE.Vector2(...q)), 26).rotateX(PI / 2), [0, 0, 0], { tint: '#c9b48a' });
    cyl(kit, 'iron', 0.011, 0.17, [0, 0, 0], { lie: 'z', seg: 10, tint: IRON });
  });
}
const floorOf = Math.floor;
// A tube of the scaffolding with a coupler on it
function tube(kit, rnd, long, at, turn) {
  kit.within(at, turn, () => {
    cyl(kit, 'iron', 0.0242, long, [0, 0, 0], { lie: 'x', seg: 12, tint: shade(rnd, '#a9b0b2', 0.1), hit: 'metal' }); for (const s of [-1, 1]) cyl(kit, 'dark', 0.02, 0.002, [s * (long / 2 + 0.0008), 0, 0], { lie: 'x', seg: 12 });
    const u = rnd.of(-0.35, 0.35) * long; kit.box('rust', 0.06, 0.07, 0.066, [u, -0.035, 0], { tint: '#b9a08c', edge: 0.012 }); cyl(kit, 'iron', 0.008, 0.075, [u, 0, 0.045], { seg: 6, tint: '#c4c8c5' }); kit.box('iron', 0.022, 0.016, 0.022, [u, 0.03, 0.045], { tint: IRON, edge: 0.003 });
  });
}

// ---- The stairs ----
export function coreStairs(kit, { side: o, front, rnd, block }) {
  const near = front - STEPS.front, back = front - ROOM.deep, wide = (near - back) / 2, middle = near - wide, lanes = [near - wide / 2, back + wide / 2], stone = { hit: 'concrete' }, X = x => o * x;
  walls(kit, { o, front, back, rnd });
  // A flight: n steps from x, y on the way `s`. Under it a slab with the marks of its boards, or it stands on the ground. Every step has an edge of iron and is worn differently
  const flight = (x, y, s, n, lane, k, solid = false) => {
    const points = [[x, y]], end = x + s * (n - 1) * RUN, top = y + n * UP, tint = dim(GREY, k);
    for (let i = 0; i < n; i++) { points.push([x + s * i * RUN, y + (i + 1) * UP - 0.012]); if (i < n - 1) points.push([x + s * (i + 1) * RUN, y + (i + 1) * UP - 0.012]); }
    if (solid) points.push([end, 0]); else points.push([end, top - THICK - 0.08], [x, y - THICK]);
    kit.put('concrete', new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(X(x), y))), { depth: wide, bevelEnabled: false }), [0, 0, lane - wide / 2], { tint, ...stone });
    for (let i = 0; i < n; i++) {
      const u = x + s * i * RUN, v = y + (i + 1) * UP, last = i === n - 1;
      if (!last) kit.box('concrete', RUN + 0.012, 0.03, wide - 0.004, [X(u + s * (RUN / 2 - 0.012)), v - 0.03, lane], { tint: shade(rnd, dim(GREY, k * 1.08), 0.07), edge: 0.005 });
      kit.box('iron', 0.034, 0.005, wide - 0.05, [X(u + s * 0.006), v - 0.0015, lane], { tint: dim(YELLOW, k * rnd.of(0.75, 1)), edge: 0 }); kit.box('iron', 0.005, 0.03, wide - 0.05, [X(u - s * 0.0125), v - 0.03, lane], { tint: dim(YELLOW, k * 0.75), edge: 0 });
      for (const w of [-0.3, 0, 0.3]) cyl(kit, 'iron', 0.005, 0.003, [X(u + s * 0.012), v + 0.004, lane + w], { seg: 6, tint: dim(IRON, k) });
      // What the shoes have left, and where the concrete ran out between the boards
      if (rnd() < 0.55) kit.put('concrete', new THREE.CircleGeometry(1, 9).rotateX(-PI / 2).scale(rnd.of(0.04, 0.09), 1, rnd.of(0.05, 0.14)), [X(u + s * rnd.of(0.12, 0.15)), v + 0.0015, lane + rnd.of(-0.3, 0.3)], { tint: dim('#b9b5a8', k), turn: 0 });
      if (rnd() < 0.7) kit.put('concrete', new THREE.DodecahedronGeometry(rnd.of(0.008, 0.024), 0), [X(u + s * 0.2), v + 0.006, lane + rnd.of(-0.4, 0.4)], { tint: dim('#a5a196', k), turn: [rnd() * 3, 0, 0] });
      if (rnd() < 0.5) kit.box('concrete', 0.012, 0.012, rnd.of(0.15, 0.5), [X(u - s * 0.004), v - UP + 0.001, lane + rnd.of(-0.15, 0.15)], { tint: dim('#aaa699', k), edge: 0.004 });
    }
    if (!solid) kit.within([X((x + end) / 2), (y - THICK + top - THICK - 0.08) / 2, lane], [0, 0, o * s * atan2(top - 0.08 - y, abs(end - x))], () => { const long = hypot(end - x, top - y - 0.08); for (const w of [-0.3, -0.1, 0.12, 0.31]) kit.box('dark', long, 0.003, 0.006, [0, -0.002, w], { edge: 0 }); for (let u = -long / 2 + 0.5; u < long / 2; u += 1.05) kit.box('dark', 0.006, 0.003, wide, [u, -0.002, 0], { edge: 0 }); });
  };
  // A slab from x0 to x1 and z0 to z1, its top at y
  const slab = (x0, x1, z0, z1, y, k, thick = THICK) => kit.box('concrete', x1 - x0, thick, z1 - z0, [X((x0 + x1) / 2), y - thick, (z0 + z1) / 2], { tint: dim(GREY, k), edge: 0.008, ...stone });
  flight(STEPS.from, 0, 1, FIRST, lanes[0], 0.86, true); slab(TURN, HALF, back, near, LAND, 0.86, LAND);
  flight(TURN, LAND, -1, SECOND, lanes[1], 0.82);
  // The next floor lies around the hole, seen from below
  slab(-HALF, HALF, near, front, TOP, 0.8); slab(-HALF, END, back, near, TOP, 0.8); slab(TURN, HALF, back, near, TOP, 0.8);
  for (let x = -2.1; x < 2.3; x += 0.6) kit.box('dark', 0.006, 0.003, STEPS.front, [x, TOP - THICK - 0.002, (near + front) / 2], { edge: 0 }); kit.box('dark', ROOM.wide, 0.003, 0.006, [0, TOP - THICK - 0.002, (near + front) / 2], { edge: 0 });
  for (let i = 0; i < 9; i++) { const x = END + 0.2 + i * 0.33, l = rnd.of(0.1, 0.24); bar(kit, 'rust', [X(x), TOP - 0.1, near], [X(x + rnd.of(-0.03, 0.03)), TOP - 0.1 + rnd.of(-0.05, 0.02), near - l], 0.006, { seg: 5 }); }
  // Rails: posts screwed to the steps, two tubes with couplers, a board at the feet
  const rail = (a, b, z, k, posts) => {
    const at = (q, v) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q + v, a[2] + (b[2] - a[2]) * q], paint = { tint: dim(YELLOW, k), hit: 'metal' };
    for (let i = 0; i < posts; i++) { const q = (i + 0.5) / posts, [x, y, v] = at(q, 0); kit.box('painted', 0.034, 0.98, 0.034, [x, y, v], { ...paint, edge: 0.004 }); kit.box('iron', 0.11, 0.008, 0.08, [x, y, v], { tint: dim(IRON, k), edge: 0.002 }); for (const s of [-1, 1]) cyl(kit, 'iron', 0.008, 0.012, [x + s * 0.038, y + 0.012, v], { seg: 6, tint: dim('#c4c8c5', k) }); for (const u of [0.5, 0.94]) kit.box('iron', 0.05, 0.05, 0.05, [x, y + u - 0.025, v], { tint: dim(IRON, k), edge: 0.01 }); }
    for (const [v, r] of [[0.5, 0.017], [0.94, 0.021]]) bar(kit, 'painted', at(0, v), at(1, v), r, { ...paint, seg: 10 });
  };
  const line = (x, y, s, i) => [X(x + s * (i + 0.5) * RUN), y + (i + 1) * UP];
  rail([...line(STEPS.from, 0, 1, 0), near - 0.05], [...line(STEPS.from, 0, 1, FIRST - 1), near - 0.05], 0, 0.95, 3);
  rail([...line(TURN, LAND, -1, 0), middle - 0.04], [...line(TURN, LAND, -1, SECOND - 1), middle - 0.04], 0, 0.9, 6);
  rail([X(END), TOP, near + 0.06], [X(TURN), TOP, near + 0.06], 0, 0.85, 4); rail([X(TURN + 0.06), TOP, near], [X(TURN + 0.06), TOP, back], 0, 0.85, 3); rail([X(END - 0.06), TOP, near], [X(END - 0.06), TOP, middle], 0, 0.85, 2);
  // The hole is half covered with boards that lie over it, and whoever was up there has shut the end of the stairs too
  for (let i = 0; i < 3; i++) lumber(kit, rnd, [TURN - END + rnd.of(0.25, 0.4), 0.21, 0.038], [X((TURN + END) / 2 + rnd.of(-0.05, 0.05)), TOP + 0.02 + (i === 1 ? 0.004 : 0), near - 0.14 - i * 0.235], { turn: [-PI / 2 + rnd.of(-0.01, 0.01), 0, rnd.of(-0.025, 0.025)], nails: 2, tint: '#a08a66' });
  kit.within([X(END + 0.1), TOP - 0.1, lanes[1]], o * PI / 2, () => { for (const s of [-1, 1]) lumber(kit, rnd, [1.75, 0.09, 0.06], [s * 0.38, 0.85, 0], { turn: [0, 0, PI / 2], nails: 0, tint: '#8f7a58' }); for (let i = 0; i < 6; i++) lumber(kit, rnd, [rnd.of(0.86, 0.94), rnd.of(0.17, 0.22), 0.028], [rnd.of(-0.02, 0.02), 0.22 + i * 0.27, 0.045], { turn: [0, 0, rnd.of(-0.1, 0.1)], nails: 1 }); });
  kit.within([X(TURN + 0.5), TOP, back + 0.45], 0.1, () => crate(kit, rnd, 0.62, 0.55)); for (let i = 0; i < 5; i++) kit.within([X(-0.6 + i * 0.37), TOP + (i % 2 ? 0 : 0.0), front - 0.45], [0, PI / 2 + rnd.of(-0.1, 0.1), 0], () => bag(kit, rnd));
  // What shuts the way below. Only bullets meet it, the steps are shut for people as they are. slope(at, up, across) = over the first flight, `at` m up along it
  const { solid } = kit, long = hypot((FIRST - 1) * RUN, LAND - UP), on = {
    slope: (at, up, across, turn, fn) => kit.within([X(STEPS.from), UP, lanes[0]], [0, 0, o * SLOPE], () => kit.within([X(at * long), up, across], turn, fn)),
    step: (i, across, turn, fn) => kit.within([X(STEPS.from + (i + 0.5) * RUN), (i + 1) * UP, lanes[0] + across], turn, fn),
    land: (x, z, turn, fn) => kit.within([X(TURN + x), LAND, middle + z], turn, fn),
    foot: (x, z, turn, fn) => kit.within([X(STEPS.from + x), 0, near + z], turn, fn)
  };
  kit.solid = (w, h, d, at, surface, how) => solid(w, h, d, at, surface, { ...how, walk: false });
  try { BLOCKS[block](kit, rnd, on, o); } finally { kit.solid = solid; }
}
// Walls of the shaft from the ground to the ceiling of the next floor, with marks of the formwork. Up there a door that is nailed shut, beams, a lamp nobody has connected
function walls(kit, { o, front, back, rnd }) {
  const D = ROOM.deep, mid = front - D / 2, t = 0.1, wall = '#6b6962';
  for (const [y0, y1, k] of [[0, 2.7, 1], [2.7, TOP - 0.1, 0.92], [TOP - 0.1, UPWARD, 1.12]]) {
    const tint = dim(wall, k), h = y1 - y0, low = max(y0, 2.3);
    for (const s of [-1, 1]) kit.box('concrete', t, h, D + 0.1, [s * (HALF + t / 2 - 0.01), y0, mid], { tint, edge: 0 });
    kit.box('concrete', ROOM.wide + 0.1, h, t, [0, y0, back - t / 2 + 0.01], { tint, edge: 0 });
    if (y1 > low) kit.box('concrete', ROOM.wide + 0.1, y1 - low, t, [0, low, front + t / 2 - 0.01], { tint, edge: 0 });
  }
  const zb = back + 0.011, xs = HALF - 0.011;
  for (const y of [1.25, 2.5, 3.75, 5.45]) { kit.box('dark', ROOM.wide, 0.008, 0.003, [0, y, zb], { edge: 0 }); for (const s of [-1, 1]) kit.box('dark', 0.003, 0.008, D, [s * xs, y, mid], { edge: 0 }); }
  for (const x of [-1.2, 0, 1.2]) kit.box('dark', 0.008, UPWARD, 0.003, [x, 0, zb], { edge: 0 });
  for (const x of [-1.8, -0.6, 0.6, 1.8]) for (const y of [0.5, 1.8, 3.1, 4.8, 6]) { cyl(kit, 'dark', 0.016, 0.004, [x, y, zb], { lie: 'z', seg: 10 }); kit.put('concrete', new THREE.TorusGeometry(0.02, 0.005, 5, 12), [x, y, zb], { tint: '#8d8a82' }); }
  // The ceiling of that floor
  kit.box('concrete', ROOM.wide + 0.3, 0.2, D + 0.4, [0, UPWARD, mid], { tint: '#7d7a72', edge: 0 }); for (const x of [-1.2, 1.2]) kit.box('concrete', 0.26, 0.26, D, [x, UPWARD - 0.26, mid], { tint: '#77746c', edge: 0.01 });
  coat(kit, { front, high: UPWARD + 0.1, out: 0.1 });
  kit.put('rubber', pipe([[-0.1, UPWARD, mid], [-0.08, UPWARD - 0.3, mid], [-0.12, UPWARD - 0.62, mid + 0.02]], 0.007, 6), [0, 0, 0], { tint: '#1a1c1e' }); cyl(kit, 'plastic', 0.024, 0.07, [-0.12, UPWARD - 0.65, mid + 0.02], { seg: 10, tint: '#1a1c1e' }); kit.put('sheen', new THREE.SphereGeometry(0.036, 12, 9), [-0.12, UPWARD - 0.71, mid + 0.02], { tint: '#c9c6b4' });
  // The door: over the landing on the side of the stairs, it goes to the floor that is not finished
  kit.within([o * (HALF - 0.01), TOP, mid + 0.35], -o * PI / 2, () => {
    kit.box('dark', 0.95, 2.05, 0.01, [0, 0, 0.004], { edge: 0 }); for (const s of [-1, 1]) kit.box('iron', 0.07, 2.12, 0.06, [s * 0.5, 0, 0.02], { tint: '#6d7477', edge: 0.005 }); kit.box('iron', 1.07, 0.07, 0.06, [0, 2.05, 0.02], { tint: '#6d7477', edge: 0.005 });
    for (let i = 0; i < 6; i++) lumber(kit, rnd, [rnd.of(1.08, 1.3), rnd.of(0.17, 0.22), 0.03], [rnd.of(-0.05, 0.05), 0.25 + i * 0.32, 0.075], { turn: [0, 0, rnd.of(-0.13, 0.13)] });
    sign(kit, 0.4, 'gap', [0.05, 1.4, 0.098], 0);
  });
  // Pipes of the house go up in the corner, with clamps
  for (const [u, r, c] of [[2.16, 0.045, '#8a4a2a'], [2.29, 0.032, '#4c5558']]) { cyl(kit, 'painted', r, UPWARD, [-o * u, UPWARD / 2, back + 0.09], { seg: 12, tint: c, hit: 'metal' }); for (const y of [0.6, 2.2, 3.6, 5.2]) { cyl(kit, 'iron', r + 0.008, 0.035, [-o * u, y, back + 0.09], { seg: 12, tint: IRON }); kit.box('iron', 0.03, 0.03, 0.09, [-o * u, y - 0.015, back + 0.045], { tint: IRON, edge: 0 }); } }
}

// ---- What the way is shut with ----
export const BLOCKS = {
  // A pile of bags of cement up to the landing, sheets lean on it, a barrow fell on top. Behind it somebody has walled up the landing
  cement(kit, rnd, on, o) {
    const layers = 12, high = BAG.high * 0.94;
    for (let j = 0; j < layers; j++) {
      const y = j * high, free = ceil((y + 0.02) / UP) * RUN, from = -0.02 + y * 0.62;
      for (let x = free - BAG.wide / 2 - 0.005; x > from + 0.08; x -= BAG.wide + 0.01) for (const s of [-1, 1]) if (j < layers - 2 || rnd() < 0.6) on.foot(x + rnd.of(-0.02, 0.015), -0.45 + s * 0.225 + (j % 2 ? 0.02 : -0.02), rnd.of(-0.07, 0.07), () => kit.within([0, y, 0], [0, rnd() < 0.5 ? PI : 0, 0], () => bag(kit, rnd)));
    }
    on.foot(-0.2, -0.75, [0, 0.5, 0], () => bag(kit, rnd)); heap(kit, rnd, on, -0.12, -0.3);
    on.slope(0.66, 0.98, 0.0, [PI, o > 0 ? 0.3 : PI - 0.3, 0.12], () => kit.within([0, -0.35, 0], 0, () => barrow(kit, rnd)));
    for (let i = 0; i < 3; i++) on.foot(-0.1 - i * 0.045, -0.45 + i * 0.04, [0, o * -PI / 2, 0], () => kit.within([0, 0, 0], [-0.24 - i * 0.02, rnd.of(-0.04, 0.04), 0], () => { const h = 1.05 - i * 0.2; lumber(kit, rnd, [h, 0.8, 0.02], [0, h / 2, 0], { turn: [0, 0, PI / 2], nails: 0, tint: '#c0a171', much: 0.08 }); kit.box('dark', 0.802, h - 0.006, 0.004, [0, 0.003, 0], { edge: 0, tint: '#5b4630' }); }));
    courses(kit, rnd, on, 8);
    on.land(0.55, -0.45, 0.1, () => crate(kit, rnd, 0.72, 0.62)); on.land(0.55, -0.45, -0.1, () => kit.within([0, 0.66, 0], 0, () => crate(kit, rnd, 0.6, 0.5)));
  },
  // Boards nailed across two posts with a sign, tubes of the scaffolding pushed in behind them, blocks and boards on the steps
  closed(kit, rnd, on, o) {
    for (const z of [-0.05, -0.86]) on.foot(0.0, z, 0, () => { kit.box('ply', 0.001, 0.001, 0.001, [0, 0, 0], { edge: 0 }); lumber(kit, rnd, [2.05, 0.09, 0.09], [0, 1.025, 0], { turn: [0, 0, PI / 2], nails: 0, tint: '#8f7a58' }); bar(kit, 'ply', [0.02 * o, 1.1, 0], [0.42 * o, 0.42, 0], 0.028, { tint: '#8f7a58', seg: 4 }); });
    on.foot(-0.065, -0.45, o * -PI / 2, () => {
      for (let i = 0; i < 6; i++) lumber(kit, rnd, [rnd.of(0.98, 1.16), rnd.of(0.17, 0.23), 0.03], [rnd.of(-0.03, 0.03), 0.17 + i * 0.335, 0], { turn: [0, 0, rnd.of(-0.09, 0.09)], nails: 1 });
      lumber(kit, rnd, [1.5, 0.13, 0.026], [0, 1.0, 0.032], { turn: [0, 0, 0.93], tint: '#8a7350' }); sign(kit, 0.44, 'stairs', [0.02, 1.36, 0.05], 0.0);
    });
    for (let i = 0; i < 6; i++) on.slope(0.56, 0.42 + (i % 3) * 0.062, -0.26 + i * 0.1, 0, () => tube(kit, rnd, rnd.of(1.3, 1.75), [0, 0, 0], [0, rnd.of(-0.1, 0.1), rnd.of(-0.05, 0.05)]));
    for (let i = 0; i < 7; i++) on.slope(0.55, 0.09 + (i > 3 ? 0.05 : 0) + (i > 5 ? 0.05 : 0), -0.3 + (i % 4) * 0.2, 0, () => lumber(kit, rnd, [rnd.of(1.2, 1.6), 0.19, 0.045], [0, 0, 0], { turn: [-PI / 2, 0, rnd.of(-0.07, 0.07)], nails: 0 }));
    for (const [i, z, q, broken] of [[0, 0.24, 0.3], [0, -0.22, -0.5, true], [1, 0.32, 1.4]]) on.step(i, z, 0, () => hollow(kit, rnd, [0, 0, 0], q, { broken }));
    on.foot(-0.3, -0.62, 0, () => hollow(kit, rnd, [0, 0, 0], 0.7)); on.foot(-0.26, -0.18, 0, () => hollow(kit, rnd, [0, 0.095, 0.095], [PI / 2, 0, 0.0], { broken: true })); heap(kit, rnd, on, -0.2, -0.4, 0.6);
    on.land(0.5, 0.45, 0.08, () => crate(kit, rnd, 0.78, 0.62)); on.land(0.5, 0.45, -0.12, () => kit.within([0, 0.66, 0], 0, () => crate(kit, rnd, 0.64, 0.52)));
    for (let j = 0; j < 5; j++) for (let i = 0; i < (j < 4 ? 4 : 2); i++) on.land(0.3 + (i % 2) * 0.2, -0.24 - floorOf(i / 2) * 0.4 + (j % 2) * 0.03, 0, () => hollow(kit, rnd, [0, j * 0.193, 0], PI / 2 + rnd.of(-0.05, 0.05)));
  }
};
// A wall of blocks across the landing, laid by somebody in a hurry: mortar runs out of the joints, the last course is missing in part
function courses(kit, rnd, on, n) {
  for (let j = 0; j < n; j++) for (let i = 0; i < 3; i++) {
    const z = 0.86 - (j % 2 ? 0 : 0.2) - i * 0.4; if (z < 0.12 || (j === n - 1 && i !== 0)) continue;
    on.land(0.16, 0, 0, () => { hollow(kit, rnd, [rnd.of(-0.008, 0.008), j * 0.204, z - 0.2 + 0.03], PI / 2 + rnd.of(-0.03, 0.03)); if (j < n - 1) kit.box('concrete', 0.17, 0.018, 0.39, [0, j * 0.204 + 0.188, z - 0.17], { tint: '#c2beb2', edge: 0.006 }); for (let q = 0; q < 3; q++) kit.put('concrete', new THREE.SphereGeometry(1, 6, 5).scale(0.014, rnd.of(0.012, 0.03), rnd.of(0.02, 0.05)), [rnd.pick([-1, 1]) * 0.094, j * 0.204 + 0.19, z - 0.17 + rnd.of(-0.17, 0.17)], { tint: '#c2beb2' }); });
  }
  on.land(0.17, 0.25, 0, () => hollow(kit, rnd, [0, n * 0.204 - 0.2, 0], 0.5));
}
// Cement that ran out of a torn bag
function heap(kit, rnd, on, x, z, size = 1) {
  const g = new THREE.SphereGeometry(0.3 * size, 20, 8, 0, 2 * PI, 0, PI / 2).scale(1, 0.22, 1.25), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 + 0.25 * sin(p.getX(i) * 23 + p.getZ(i) * 17))); g.computeVertexNormals();
  on.foot(x, z, 0, () => { kit.put('concrete', g, [0, 0, 0], { tint: '#b5b1a5' }); for (let i = 0; i < 8; i++) kit.put('concrete', new THREE.DodecahedronGeometry(rnd.of(0.008, 0.022), 0), [rnd.of(-0.34, 0.34) * size, 0.008, rnd.of(-0.42, 0.42) * size], { tint: '#aaa699' }); });
}

// ---- Materials ----
let made = null;
// What is printed on a bag: u along it
export const stairMaterials = () => made ??= { cement: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, map: canvasTexture(512, 384, (g, w, h) => {
  const rnd = dice(41), say = (t, y, px, color, weight = 700) => { g.fillStyle = color; g.font = `${weight} ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.fillText(t, w / 2, y, w - 90); };
  g.fillStyle = '#d9d2c0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f5f7c'; g.fillRect(0, 62, w, 92); g.fillStyle = '#b2482a'; g.fillRect(0, 160, w, 12); g.textAlign = 'center'; g.textBaseline = 'middle';
  say('PORTLAND', 110, 92, '#ece7da'); say('CEMENT', 232, 104, '#2a3338'); say('25 KG   CEM II 42.5', 304, 40, '#2a3338', 600); g.fillStyle = '#b2482a'; g.fillRect(0, 340, w, 10);
  for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(${rnd() < 0.6 ? '196,190,176' : '92,84,70'},${rnd.of(0.04, 0.2)})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rnd.of(3, 46), rnd.of(2, 18), rnd() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(80,72,60,${rnd.of(0.12, 0.3)})`; g.lineWidth = rnd.of(0.6, 1.8); g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += rnd.of(-34, 34), y += rnd.of(-22, 22)); g.stroke(); }
}) }) };

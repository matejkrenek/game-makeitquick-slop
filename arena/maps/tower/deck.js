// The deck one jumps on and runs over: planks on beams of timber, those on heads that a thread sets high, on posts of a scaffold with rings and wedges. deck(kit, rnd) draws it around its middle, its top is on y 1 as PIECES in plan.js says and stays flat, so nobody trips on it.
// People meet the box, bullets what is drawn (`hit`): they fly between the posts under it
import * as THREE from 'three';
import { mark } from '../hospital-surfaces.js';
import { bar, pipe, slab } from '../things.js';
import { marked } from './cement.js';
import { PIECES } from './plan.js';
import { print } from './shaft.js';
import { sign } from './signs.js';
import { cyl, shade } from './site.js';
import { ROWS, bag, hollow } from './supplies.js';

const { PI, sin, cos } = Math, [[W, H, D]] = PIECES.deck, X = [-W / 2 + 0.2, 0, W / 2 - 0.2], Z = [-D / 2 + 0.2, 0, D / 2 - 0.2];   // where its posts stand
const THICK = 0.045, JOIST = 0.16, LOW = H - THICK - 2 * JOIST, R = 0.0242, ZINC = '#a9b0b2', LACQUER = '#d9a93c', CAP = '#b5381f';   // m: a plank, a beam, the bottom of the lower beams, a tube
const JOISTS = 9, PLANKS = 13;

export function deck(kit, rnd) {
  for (const x of X) for (const z of Z) post(kit, rnd, x, z);
  frame(kit, rnd);
  // Beams: three along, nine across on them, their ends stick out a bit
  for (const z of Z) kit.within([0, LOW, z], 0, () => beam(kit, rnd, W - 0.05));
  const at = i => (i / (JOISTS - 1) - 0.5) * (W - 0.2);
  for (let i = 0; i < JOISTS; i++) kit.within([at(i), LOW + JOIST, 0], PI / 2 + rnd.of(-0.006, 0.006), () => beam(kit, rnd, D - 0.03));
  for (let i = 0; i < JOISTS; i += 2) for (const z of Z) clip(kit, at(i), LOW + JOIST, z, i % 4 ? 1 : -1);
  const wide = W / PLANKS; for (let i = 0; i < PLANKS; i++) kit.within([(i - (PLANKS - 1) / 2) * wide, H - THICK, 0], PI / 2, () => plank(kit, rnd, D - 0.012, wide - rnd.of(0.006, 0.014), { fresh: i % 6 === 4, mended: i === 8, joists: Array.from({ length: 4 }, (_, k) => Z[0] + k * (Z[2] - Z[0]) / 3) }));
  edges(kit, rnd);
  used(kit, rnd);
  under(kit, rnd);
}

// ---- What carries it ----
// From the ground up: a board, a foot, a thread with a nut to turn, a tube with two rings, a thread and a fork in which the beam lies
function post(kit, rnd, x, z) {
  const zinc = { tint: shade(rnd, ZINC, 0.07), hit: 'metal' }, nut = (y, turn) => { cyl(kit, 'iron', 0.031, 0.026, [x, y, z], { seg: 14, tint: '#7d7466' }); for (const q of [0, PI]) kit.within([x, y, z], turn + q, () => bar(kit, 'iron', [0.026, 0, 0], [0.078, 0.014, 0], 0.0085, { tint: '#7d7466', seg: 6 })); };
  const thread = (y0, y1) => { const n = Math.round((y1 - y0) / 0.011), line = [[0.0165, 0]]; for (let i = 0; i < n; i++) line.push([0.0195, (i + 0.5) * (y1 - y0) / n], [0.016, (i + 1) * (y1 - y0) / n]); kit.put('iron', new THREE.LatheGeometry(line.map(p => new THREE.Vector2(...p)), 9), [x, y0, z], { tint: '#8a9193' }); };
  kit.box('ply', 0.3, 0.04, 0.22, [x + rnd.of(-0.02, 0.02), 0, z + rnd.of(-0.02, 0.02)], { tint: shade(rnd, '#97794e'), edge: 0.005, uv: 'grain', turn: rnd.of(-0.12, 0.12) }); kit.box('iron', 0.15, 0.007, 0.15, [x, 0.04, z], { tint: '#8a9092', edge: 0.002 });
  for (const a of [-1, 1]) cyl(kit, 'iron', 0.0065, 0.005, [x + a * 0.058, 0.049, z - a * 0.058], { seg: 8, tint: '#4d4a44' });
  thread(0.047, 0.13); nut(0.135, rnd() * 3); cyl(kit, 'iron', R, LOW - 0.26, [x, 0.148 + (LOW - 0.26) / 2, z], { ...zinc, seg: 14 }); nut(LOW - 0.1, rnd() * 3); thread(LOW - 0.088, LOW - 0.008);
  // The fork: a plate, two sides that hold the beam, a bolt through them
  kit.box('iron', 0.13, 0.008, 0.12, [x, LOW - 0.009, z], { ...zinc, edge: 0.002 }); for (const s of [-1, 1]) { kit.box('iron', 0.09, 0.1, 0.007, [x, LOW - 0.005, z + s * 0.051], { ...zinc, edge: 0.002 }); cyl(kit, 'iron', 0.009, 0.01, [x, LOW + 0.066, z + s * 0.058], { lie: 'z', seg: 6, tint: '#c2c6c4' }); }
  for (const y of RINGS) { cyl(kit, 'iron', 0.058, 0.009, [x, y, z], { ...zinc, seg: 16 }); for (let i = 0; i < 8; i++) { const a = i * PI / 4; kit.put('dark', new THREE.CircleGeometry(i % 2 ? 0.0105 : 0.008, 7).rotateX(-PI / 2), [x + cos(a) * 0.041, y + 0.0049, z + sin(a) * 0.041], { uv: 'own' }); } cyl(kit, 'iron', R + 0.005, 0.03, [x, y, z], { ...zinc, seg: 14 }); }
}
const RINGS = [0.25, 0.47];
// A head that grips a ring, with its wedge knocked through. It looks along x
function head(kit, rnd, at, turn, slant = 0) {
  kit.within(at, turn, () => { kit.put('iron', slab([[0.03, -0.032], [0.075, -0.026], [0.105, -0.021], [0.105, 0.021], [0.075, 0.026], [0.03, 0.032]], 0.036, 0.004), [0, 0, 0], { tint: '#8d8578', hit: 'metal' }); kit.box('iron', 0.019, 0.105, 0.006, [0.052, -0.062 + rnd.of(-0.008, 0.012), 0], { tint: '#6f6a60', edge: 0.0015, turn: [0, 0, 0.06] }); if (slant) cyl(kit, 'iron', 0.01, 0.048, [0.085, 0, 0], { lie: 'z', seg: 8, tint: '#c2c6c4' }); });
}
// Tubes from ring to ring, two crosses on the long sides, one on each end
function frame(kit, rnd) {
  const tube = (a, b, o = {}) => bar(kit, 'iron', a, b, R - 0.003, { tint: shade(rnd, ZINC, 0.09), seg: 12, hit: 'metal', ...o });
  for (const [j, y] of RINGS.entries()) {
    for (const z of Z) for (const i of [0, 1]) if (!j || z) { tube([X[i] + 0.1, y, z], [X[i + 1] - 0.1, y, z]); head(kit, rnd, [X[i], y, z], 0); head(kit, rnd, [X[i + 1], y, z], PI); }
    for (const x of X) for (const i of [0, 1]) if (!j || x) { tube([x, y, Z[i] + 0.1], [x, y, Z[i + 1] - 0.1]); head(kit, rnd, [x, y, Z[i]], -PI / 2); head(kit, rnd, [x, y, Z[i + 1]], PI / 2); }
  }
  // Braces in paint that has come off, bolted by a clamp to the posts
  const brace = (a, b) => { const paint = rnd.pick(['#c9a227', '#c9a227', '#96482b']); tube(a, b, { tint: paint, name: 'painted' }); for (const p of [a, b]) kit.put('iron', new THREE.SphereGeometry(0.029, 8, 6), p, { tint: '#7d7466' }); };
  for (const s of [-1, 1]) for (const q of [-1, 1]) brace([q * (X[2] - 0.02), 0.19, s * (Z[2] + 0.052)], [q * 0.06, LOW - 0.14, s * (Z[2] + 0.052)]);
  for (const s of [-1, 1]) brace([s * (X[2] + 0.052), 0.19, -s * (Z[2] - 0.02)], [s * (X[2] + 0.052), LOW - 0.14, s * 0.06]);
}
// A beam of glued timber along x, 80 mm wide: two flanges around a thin web, lacquered, a cap of plastic at each end. It lies on y 0
function beam(kit, rnd, long) {
  const tint = shade(rnd, LACQUER, 0.09), o = { tint, uv: 'grain', hit: 'wood' };
  for (const y of [0, JOIST - 0.036]) kit.box('ply', long - 0.02, 0.036, 0.08, [0, y, 0], { ...o, edge: 0.005 }); kit.box('ply', long - 0.02, JOIST - 0.07, 0.027, [0, 0.035, 0], { ...o, tint: shade(rnd, '#c79a44', 0.06), edge: 0 });
  for (const s of [-1, 1]) { for (const y of [0, JOIST - 0.037]) kit.box('plastic', 0.026, 0.037, 0.082, [s * (long / 2 - 0.013), y, 0], { tint: CAP, edge: 0.005 }); kit.box('plastic', 0.022, JOIST - 0.06, 0.03, [s * (long / 2 - 0.013), 0.03, 0], { tint: CAP, edge: 0 }); }
}
// Bent iron that keeps a beam on the one under it
function clip(kit, x, y, z, s) {
  kit.box('iron', 0.034, 0.006, 0.11, [x + s * 0.052, y - 0.003, z], { tint: '#8d9598', edge: 0 }); kit.box('iron', 0.006, 0.07, 0.034, [x + s * 0.044, y, z], { tint: '#8d9598', edge: 0 });
  for (const q of [-1, 1]) { kit.box('iron', 0.034, 0.06, 0.006, [x + s * 0.052, y - 0.06, z + q * 0.046], { tint: '#8d9598', edge: 0 }); cyl(kit, 'iron', 0.007, 0.01, [x + s * 0.052, y + 0.006, z + q * 0.03], { seg: 6, tint: '#c2c6c4' }); }
}

// ---- What one runs over ----
// A plank along x whose edges are round, on y 0. Its ends are held together by iron, screws where it lies on something
function plank(kit, rnd, long, wide, { fresh, mended, joists }) {
  const e = 0.006, a = wide / 2, s = new THREE.Shape([[-a + e, 0], [a - e, 0], [a, e], [a, THICK - e], [a - e, THICK], [-a + e, THICK], [-a, THICK - e], [-a, e]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: long, steps: 1, bevelEnabled: false }).translate(0, 0, -long / 2).rotateY(PI / 2), { position: p, normal: n, uv } = g.attributes, [v0, v1] = rnd.pick(ROWS), far = rnd() * 7;
  for (let i = 0; i < p.count; i++) { const end = Math.abs(n.getX(i)) > 0.5; uv.setXY(i, far + (end ? p.getY(i) * 3 : p.getX(i)), v1 + (v0 - v1) * (0.08 + 0.84 * (p.getZ(i) / wide + 0.5))); }
  kit.put('ply', g, [0, 0, 0], { uv: 'own', tint: shade(rnd, fresh ? '#cdb184' : '#a08a66', fresh ? 0.05 : 0.15), hit: 'wood' });
  for (const q of [-1, 1]) {
    const x = q * (long / 2 - 0.06); kit.box('iron', 0.028, 0.0016, wide - 0.01, [x, THICK - 0.0002, 0], { tint: '#8d9598', edge: 0 }); for (const z of [-0.3, 0.3]) cyl(kit, 'iron', 0.006, 0.0016, [x, THICK + 0.0018, z * wide], { seg: 7, tint: '#5b5650' });
    if (rnd() < 0.5) kit.box('dark', rnd.of(0.08, 0.3), 0.0004, 0.0022, [q * (long / 2 - 0.2), THICK + 0.0002, rnd.of(-0.3, 0.3) * wide], { edge: 0, turn: rnd.of(-0.05, 0.05) });   // it splits from the end
  }
  for (const x of joists) for (const z of [-0.32, 0.32]) { const at = [-x + rnd.of(-0.012, 0.012), THICK + 0.0006, z * wide + rnd.of(-0.01, 0.01)]; kit.put('iron', new THREE.CircleGeometry(0.0062, 7).rotateX(-PI / 2), at, { tint: '#6d6a62' }); kit.put('dark', new THREE.PlaneGeometry(0.008, 0.0018).rotateX(-PI / 2), [at[0], at[1] + 0.0004, at[2]], { turn: rnd() * 3 }); }
  // A hole somebody put a sheet of steel over
  if (mended) kit.within([rnd.of(0.2, 0.6), THICK, 0], rnd.of(-0.04, 0.04), () => { kit.box('iron', 0.44, 0.003, wide - 0.03, [0, 0, 0], { tint: '#7f8688', edge: 0.001 }); for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) kit.box('iron', 0.026, 0.0012, 0.006, [(i - 4) * 0.045, 0.0026, (j - 2) * 0.05], { tint: '#99a0a2', edge: 0, turn: (i + j) % 2 ? PI / 4 : -PI / 4 }); for (const x of [-0.2, 0.2]) for (const z of [-0.11, 0.11]) cyl(kit, 'iron', 0.008, 0.002, [x, 0.0038, z], { seg: 8, tint: '#c2c6c4' }); });
}
// Angles of steel along both edges one jumps at, painted so that they are seen, and what hangs there
function edges(kit, rnd) {
  for (const s of [-1, 1]) {
    const z = s * (D / 2 + 0.001); kit.box('stripes', W, 0.062, 0.005, [0, H - 0.0605, z], { edge: 0, hit: 'metal' }); kit.box('stripes', W, 0.003, 0.04, [0, H - 0.0012, z - s * 0.0175], { edge: 0 });
    for (let i = 0; i < 10; i++) { const x = (i - 4.5) * W / 10.4; cyl(kit, 'iron', 0.0075, 0.005, [x, H - 0.03, z + s * 0.005], { lie: 'z', seg: 6, tint: '#b4babc' }); }
    for (let i = 0; i < 7; i++) kit.box('rust', rnd.of(0.03, 0.13), rnd.of(0.006, 0.02), 0.0006, [rnd.of(-2, 2), H - rnd.of(0.03, 0.06), z + s * 0.0028], { tint: '#c79a80', edge: 0 });
  }
  const f = D / 2 + 0.06; sign(kit, 0.3, 'edge', [1.42, H - 0.24, f]); kit.box('iron', 0.03, 0.02, 0.07, [1.42, H - 0.095, f - 0.035], { tint: '#8d9598', edge: 0 });
  // The plate of the maker, the tag of the one who checked it on its tie
  kit.within([-0.7, LOW + 0.08, Z[2] + 0.0145], 0, () => { kit.put('fitted', print(0.2, 0.09, 'made'), [0, 0, 0.0012], { uv: 'own' }); });
  kit.within([X[0] + 0.03, 0.42, Z[2] + 0.03], 0.3, () => { kit.put('rubber', pipe([[-0.03, 0.02, -0.01], [0, 0.02, 0.006], [0.008, 0, 0.008]], 0.002, 4, 8), [0, 0, 0], { tint: '#d8d8d0' }); for (const t of [0, PI]) kit.put('fitted', print(0.075, 0.13, 'tag'), [0.008, -0.068, 0.009 + (t ? -0.001 : 0)], { uv: 'own', turn: [0, t, t ? 0.08 : -0.08] }); });
  // A rope on a hook
  kit.within([-1.52, 0.72, -D / 2 - 0.02], PI, () => { kit.put('iron', pipe([[0, 0.12, -0.03], [0, 0.13, 0.02], [0, 0.08, 0.055], [0, 0.05, 0.03]], 0.006, 7, 14), [0, 0, 0], { tint: '#8d9598' }); for (let i = 0; i < 6; i++) kit.put('plastic', new THREE.TorusGeometry(0.105 + i % 3 * 0.008, 0.0075, 5, 22).scale(0.8, 1.35, 1), [rnd.of(-0.008, 0.008), -0.055, 0.012 + i * 0.008], { turn: [0, 0, rnd.of(-0.1, 0.1)], tint: i % 2 ? '#3f78a8' : '#d9d3c0' }); });
}
// Years of boots, cement and worse, all of it flat
function used(kit, rnd) {
  const y = H + 0.0008, lay = (name, g, x, z, o) => kit.put(name, g.rotateX(-PI / 2), [x, y + 0.0004 * (lay.n = (lay.n ?? 0) + 1), z], { uv: 'own', turn: rnd() * 6, ...o }); lay.n = 0;
  kit.put('fitted', print(1.5, 0.28, 'load').rotateX(-PI / 2), [-0.55, H + 0.0012, D / 2 - 0.26], { uv: 'own' });
  for (let i = 0; i < 3; i++) lay('grime', mark(new THREE.PlaneGeometry(1.4, 1.1), i % 2 ? 'dirt' : 'dirt2'), rnd.of(-1.2, 1.2), rnd.of(-0.6, 0.6)); for (let i = 0; i < 3; i++) lay('marks', marked('splash', 0.6), rnd.of(-1.7, 1.7), rnd.of(-1, 1), { tint: '#c9c5b9' });
  lay('blood', mark(new THREE.PlaneGeometry(0.8, 0.8), 'splash'), rnd.of(-1.4, 1.4), rnd.of(-0.7, 0.7)); kit.put('dried', mark(new THREE.PlaneGeometry(1.3, 0.6).rotateX(-PI / 2), 'wiped'), [rnd.of(0.2, 1.2), H + 0.0045, D / 2 - 0.66], { uv: 'own', turn: PI / 2 + rnd.of(-0.2, 0.2) });
  for (let i = 0; i < 14; i++) kit.put('concrete', new THREE.SphereGeometry(1, 7, 3, 0, 2 * PI, 0, PI / 2).scale(rnd.of(0.008, 0.026), 0.003, rnd.of(0.008, 0.02)), [rnd.of(-2, 2), H, rnd.of(-1.3, 1.3)], { tint: '#c0bcb0' });
}
// Nobody fits under it, so what is not needed lies there: more beams, bags, blocks that hold it down
function under(kit, rnd) {
  const spare = rnd.pick([-1, 1]);
  kit.within([spare * 1, 0, -0.48], 0, () => { for (const x of [-0.55, 0.55]) kit.box('ply', 0.08, 0.05, 0.62, [x, 0, 0], { tint: '#8a7350', edge: 0.004, uv: 'grain' }); for (let i = 0; i < 5; i++) kit.within([rnd.of(-0.04, 0.04), 0.05 + (i > 2 ? 0.081 : 0), (i > 2 ? i - 3.5 : i - 1) * 0.17], [PI / 2, 0, 0], () => kit.within([0, -0.08, 0], 0, () => beam(kit, rnd, 1.5))); });
  kit.within([-spare * 0.95, 0, 0.55], 0.4, () => { bag(kit, rnd, { long: 0.6, wide: 0.4, high: 0.13 }); kit.within([0.1, 0.12, 0.05], 0.7, () => bag(kit, rnd, { long: 0.6, wide: 0.4, high: 0.13 })); });
  for (let i = 0; i < 3; i++) hollow(kit, rnd, [-spare * 1.2 + i * 0.24, 0, -0.62 + rnd.of(-0.04, 0.04)], PI / 2 + rnd.of(-0.15, 0.15), { broken: i === 2 });
  kit.put('grime', mark(new THREE.PlaneGeometry(2.6, 2).rotateX(-PI / 2), 'dirt'), [0, 0.0045, 0], { uv: 'own' });
}

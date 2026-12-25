// Things on the Christmas square, each one put together from simple shapes by the kit. Metres, every thing stands on its own zero and looks to +Z
import * as THREE from 'three';
import { box, turned } from 'engine';
import { dice } from './kit.js';

const { PI, sin, cos, hypot } = Math, UP = -PI / 2;
const round = (profile, seg = 20, bevel = 0.004) => turned(profile, { bevel, seg }).rotateX(UP);   // turned parts stand
const slabs = new Map();
// Snow that lies on something: soft edges, uneven top
export function drift(w, d, h) {
  const key = [w, d, h].join();
  if (slabs.has(key)) return slabs.get(key);
  const n = size => Math.max(5, Math.round(Math.min(size / 0.1, 10 + size * 2.2))), nx = n(w), nz = n(d), geo = new THREE.PlaneGeometry(w, d, nx, nz).rotateX(UP), p = geo.attributes.position, uv = geo.attributes.uv, soft = Math.min(0.16, w / 2.5, d / 2.5);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), edge = Math.max(0, Math.min(1, Math.min(w / 2 - Math.abs(x), d / 2 - Math.abs(z)) / soft)), bump = sin(x * 1.7 + w * 9 + 1.4 * sin(z * 1.1 + d)) * cos(z * 1.9 + d * 7 + sin(x * 0.8)) * 0.13;
    p.setY(i, h * Math.sqrt(1 - (1 - edge) ** 2) * (0.86 + bump) - (edge < 0.01 ? 0.012 : 0));
    uv.setXY(i, x, z);
  }
  geo.computeVertexNormals();
  slabs.set(key, geo);
  return geo;
}
const COLORS = { red: '#a3161a', green: '#1c5a34', gold: '#c99a3a', cream: '#e9dcc2', blue: '#27466e', silver: '#c3c9d2', wine: '#5e1426' };
const quad = (w, h) => new THREE.PlaneGeometry(w, h);

// ---- Presents ----
export function present(kit, w, h, d, at, turn, paper, ribbon) {
  kit.within(at, turn, () => {
    kit.box('paper', w, h, d, [0, h / 2, 0], { edge: 0.012, tint: COLORS[paper] });
    const r = Math.min(w, d) * 0.13, e = 0.006;
    kit.box('paper', r, h + e * 2, d + e * 2, [0, h / 2, 0], { edge: 0.004, tint: COLORS[ribbon] });
    kit.box('paper', w + e * 2, h + e * 2, r, [0, h / 2, 0], { edge: 0.004, tint: COLORS[ribbon] });
    for (const [a, s] of [[0.5, 1], [2.6, 1], [1.4, 0.7], [-0.9, 0.7]]) kit.put('paper', new THREE.TorusGeometry(r * 0.75 * s, r * 0.24, 5, 10).scale(1, 0.7, 1.7), [cos(a) * r * 0.75, h + r * 0.45, sin(a) * r * 0.75], { turn: [0, -a, 0.35], tint: COLORS[ribbon] });
  });
}
const PAIRS = [['red', 'gold'], ['green', 'red'], ['cream', 'red'], ['blue', 'silver'], ['gold', 'wine'], ['wine', 'cream'], ['silver', 'blue'], ['green', 'gold']];
// A pile high enough to stand behind
export function presents(kit) {
  const put = (w, h, d, x, y, z, turn, i) => { present(kit, w, h, d, [x, y, z], turn, ...PAIRS[i]); kit.within([x, y, z], turn, () => kit.solid(w, h, d, [0, 0, 0], 'paper', { walk: false, hollow: 0.005 })); };
  put(0.82, 0.8, 0.82, -0.44, 0, -0.42, 0.04, 0); put(0.8, 0.62, 0.84, 0.44, 0, -0.42, -0.05, 1); put(0.84, 0.7, 0.8, 0.42, 0, 0.44, 0.03, 4); put(0.8, 0.86, 0.8, -0.44, 0, 0.44, -0.03, 3);
  put(0.7, 0.62, 0.7, -0.4, 0.8, -0.4, 0.14, 2); put(0.72, 0.72, 0.68, 0.38, 0.62, -0.4, -0.1, 5); put(0.7, 0.6, 0.66, 0.4, 0.7, 0.4, 0.2, 7); put(0.62, 0.5, 0.64, -0.42, 0.86, 0.42, -0.16, 0);
  put(0.55, 0.42, 0.55, -0.05, 1.42, -0.05, 0.4, 6);
  put(0.34, 0.26, 0.3, 1.1, 0, 0.5, 0.5, 2); put(0.26, 0.3, 0.26, -1.08, 0, -0.25, 0.9, 1);
  kit.solid(1.68, 1.32, 1.68, [0, 0, 0], 'paper', { shot: false }); kit.solid(1.3, 0.35, 1.3, [0, 1.32, 0], 'paper', { shot: false });
}

// ---- Firs ----
let branch = null;
function branches() {
  if (branch) return branch;
  // Two cards like a low roof, bent down and up again at the tip
  const cards = [-1, 1].map(side => {
    const g = new THREE.PlaneGeometry(1, 0.62, 5, 1).translate(0.5, 0, 0).rotateX(UP).rotateX(side * 0.42), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) - 0.34 * x + 0.24 * x * x); }
    return g;
  });
  return branch = cards;
}
// low = height of the lowest branches, wide = their length. Returns how far the surface is from the trunk at a height
export function fir(kit, { high, low, wide, seed = 1, step = 0.24, gap = 0.34 }) {
  const rnd = dice(seed * 7919), cards = branches(), reach = y => wide * Math.max(0, 1 - (y - low) / (high - low)) ** 0.88 + 0.06, normal = new THREE.Vector3();
  kit.put('bark', round([[0, wide * 0.085], [high * 0.96, 0.02]], 10), [0, 0, 0]);
  kit.put('cloth', new THREE.ConeGeometry(wide * 0.5, (high - low) * 0.86, 14), [0, low + (high - low) * 0.5, 0], { tint: '#0a140d' });
  for (let y = low, row = 0; y < high - 0.12; y += step * (0.55 + 0.45 * reach(y) / wide), row++) {
    const r = reach(y), n = Math.max(4, Math.round(2 * PI * r * 0.72 / gap));
    for (let i = 0; i < n; i++) {
      const a = (i + (row % 2) * 0.5 + rnd.of(-0.2, 0.2)) / n * 2 * PI, l = r * rnd.of(0.88, 1.1), tone = rnd.of(0.72, 1.1), tilt = rnd.of(-0.1, 0.12) + 0.5 * Math.max(0, (y - low) / (high - low) - 0.6);
      for (const card of cards) {
        const g = card.clone().scale(Math.max(0.24, l), Math.max(0.24, l) * 0.85, Math.min(1.15, 0.5 + l * 0.55)).rotateZ(tilt).rotateY(-a), p = g.attributes.position, m = g.attributes.normal, c = new Float32Array(p.count * 3);
        for (let k = 0; k < p.count; k++) {
          const x = p.getX(k), z = p.getZ(k), out = hypot(x, z) / l;
          normal.set(x, l * 0.55, z).normalize(); m.setXYZ(k, normal.x, normal.y, normal.z);   // lit as one round thing, not as cards
          const v = tone * (0.35 + 0.7 * out); c[k * 3] = v; c[k * 3 + 1] = v; c[k * 3 + 2] = v;
        }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
        kit.put('needles', g, [0, y, 0]);
      }
    }
  }
  return reach;
}
export function star(kit, at, r, turn = 0) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = i * PI / 5, k = i % 2 ? r * 0.42 : r; s[i ? 'lineTo' : 'moveTo'](sin(a) * k, cos(a) * k); }
  kit.put('lit', new THREE.ExtrudeGeometry(s, { depth: r * 0.12, bevelThickness: r * 0.12, bevelSize: r * 0.06, bevelSegments: 1 }).translate(0, 0, -r * 0.06), at, { turn: [0, turn, 0] });
}

// ---- A market stall 3.2 x 2.2 m. One can walk in from the back and shoot over the counter ----
export function stall(kit, i) {
  const W = 3.2, D = 2.2, H = 2.25, rnd = dice(i * 77 + 5), tint = ['#cbb69e', '#bca78f', '#d3bfa8', '#b69e85'][i], stripe = [COLORS.red, COLORS.green, COLORS.wine, COLORS.blue][i], T = 0.07;
  const post = (x, z) => kit.box('boards', 0.11, H, 0.11, [x, H / 2, z], { tint: '#9b836b' });
  for (const x of [-1, 1]) for (const z of [-1, 1]) post(x * (W / 2 - 0.055), z * (D / 2 - 0.055));
  for (const s of [-1, 1]) { kit.box('boards', T, H, D - 0.2, [s * (W / 2 - 0.05), H / 2, 0], { tint }); kit.solid(0.12, H, D, [s * (W / 2 - 0.06), 0, 0], 'wood'); }
  // Back with a doorway, wide enough for the map of ways of the opponent
  kit.box('boards', 1.6, H, T, [-0.8, H / 2, -D / 2 + 0.05], { tint }); kit.solid(1.6, H, 0.12, [-0.8, 0, -D / 2 + 0.06], 'wood');
  kit.box('boards', 1.52, 0.2, T, [0.76, H - 0.1, -D / 2 + 0.05], { tint });
  // Counter with goods on it
  kit.box('boards', W - 0.2, 0.96, T, [0, 0.48, D / 2 - 0.08], { tint }); kit.box('boards', W + 0.06, 0.055, 0.5, [0, 1.0, D / 2 - 0.12], { tint: '#a99075' });
  kit.solid(W, 1.03, 0.42, [0, 0, D / 2 - 0.13], 'wood');
  for (let k = 0; k < 5; k++) kit.box('boards', 0.06, 0.86, 0.03, [-1.3 + k * 0.65, 0.5, D / 2 - 0.03], { tint: '#806852' });
  // Two sides of the roof and the snow on them
  const wide = D / 2 + 0.42, up = 0.62, slope = Math.atan2(up, wide), long = hypot(up, wide);
  for (const s of [-1, 1]) {
    kit.within([0, H + up / 2 + 0.02, s * wide / 2], s < 0 ? PI : 0, () => {
      kit.put('boards', box(W + 0.5, 0.05, long + 0.04, 0.01), [0, 0, 0], { turn: [slope, 0, 0], tint: '#806852' });
      kit.put('snow', drift(W + 0.54, long + 0.1, 0.17), [0, 0.02, 0], { turn: [slope, 0, 0] });
    });
    const gable = new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(0, up * D / 2 / wide + 0.12)]);
    kit.put('boards', new THREE.ExtrudeGeometry(gable, { depth: T, bevelEnabled: false }), [s * (W / 2 - 0.05) - (s > 0 ? T / 2 : -T / 2), H, 0], { turn: [0, s * PI / 2, 0], tint });
  }
  kit.solid(W + 0.5, 0.5, D + 0.7, [0, H + 0.1, 0], 'snow');
  // Scalloped cloth over the counter
  for (let k = 0; k < 14; k++) { const w = (W + 0.4) / 14, g = new THREE.CylinderGeometry(w / 2, w / 2, 0.012, 10, 1, false, 0, PI).rotateX(PI / 2).rotateZ(-PI / 2); const x = -(W + 0.4) / 2 + w * (k + 0.5), c = k % 2 ? COLORS.cream : stripe; kit.box('cloth', w, 0.17, 0.012, [x, H - 0.04, D / 2 + 0.38], { edge: 0, tint: c }); kit.put('cloth', g, [x, H - 0.125, D / 2 + 0.38], { tint: c }); }
  // Shelves on one side and what is sold here
  for (const y of [1.15, 1.6]) kit.box('boards', 1.46, 0.03, 0.26, [-0.8, y, -D / 2 + 0.22], { tint: '#8f765e' });
  const jar = (x, y, z, c) => { kit.put('gloss', round([[0, 0.05], [0.13, 0.055], [0.15, 0.04]], 12), [x, y, z], { tint: c }); kit.put('painted', round([[0, 0.045], [0.03, 0.045]], 12), [x, y + 0.15, z], { tint: COLORS.gold }); };
  const ball = (x, y, z, c, r = 0.05) => kit.put('gloss', new THREE.SphereGeometry(r, 10, 7), [x, y + r, z], { tint: c });
  const loaf = (x, y, z) => kit.put('painted', new THREE.SphereGeometry(0.08, 10, 8).scale(1.35, 0.7, 0.8), [x, y + 0.05, z], { tint: '#7a4320', turn: [0, rnd.of(-0.5, 0.5), 0] });
  for (const y of [1.165, 1.615]) for (let k = 0; k < 8; k++) { const x = -1.42 + k * 0.176, z = -D / 2 + 0.22, c = rnd.pick([COLORS.red, COLORS.gold, COLORS.green, COLORS.silver]); if (i % 2) jar(x, y, z, c); else ball(x, y, z, c, 0.07); }
  // Crates on the counter, low enough to look over
  for (const [k, x] of [-1.15, -0.55, 0.6, 1.2].entries()) {
    kit.within([x, 1.03, D / 2 - 0.13], rnd.of(-0.08, 0.08), () => {
      for (const s of [-1, 1]) { kit.box('boards', 0.46, 0.09, 0.015, [0, 0.045, s * 0.15], { edge: 0.002 }); kit.box('boards', 0.015, 0.09, 0.3, [s * 0.225, 0.045, 0], { edge: 0.002 }); }
      for (let u = 0; u < 4; u++) for (let v = 0; v < 2; v++) (i + k) % 3 === 0 ? loaf(-0.15 + u * 0.1, 0.03, -0.07 + v * 0.14) : ball(-0.16 + u * 0.105, 0.03, -0.07 + v * 0.13, (i + k) % 3 === 1 ? '#c8641c' : rnd.pick([COLORS.red, COLORS.gold, COLORS.silver]), 0.052);
    });
  }
  // Gingerbread hearts and a lantern under the roof
  for (let k = 0; k < 6; k++) {
    if (k === 3) continue;
    const s = new THREE.Shape(); s.moveTo(0, -0.09); s.bezierCurveTo(-0.15, 0.02, -0.07, 0.11, 0, 0.045); s.bezierCurveTo(0.07, 0.11, 0.15, 0.02, 0, -0.09);
    const x = -1.25 + k * 0.5, y = 1.86 + (k % 2) * 0.06;
    kit.put('painted', new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 }), [x, y, D / 2 - 0.02], { tint: '#6f3a17' });
    kit.put('painted', new THREE.TorusGeometry(0.035, 0.006, 5, 14), [x, y, D / 2 + 0.006], { tint: '#f3ece0' });
    kit.box('cloth', 0.008, H - y - 0.05, 0.004, [x, (H + y + 0.05) / 2, D / 2 - 0.01], { edge: 0, tint: COLORS.red });
  }
  lantern(kit, [0.25, 1.86, 0.35]);
  kit.box('metal', 0.008, 0.6, 0.008, [0.25, 2.42, 0.35], { edge: 0 });
}
function lantern(kit, [x, y, z], k = 1) {
  kit.put('metal', round([[0, 0.085], [0.02, 0.085], [0.025, 0.07]], 6).scale(k, k, k), [x, y, z]);
  kit.put('lit', round([[0, 0.052], [0.17, 0.062]], 6).scale(k, k, k), [x, y + 0.025 * k, z], { tint: '#ffb765' });
  kit.put('metal', round([[0, 0.095], [0.02, 0.095], [0.1, 0.02], [0.14, 0.015]], 6).scale(k, k, k), [x, y + 0.195 * k, z]);
  for (let i = 0; i < 6; i++) { const a = i * PI / 3; kit.box('metal', 0.009 * k, 0.18 * k, 0.009 * k, [x + cos(a) * 0.068 * k, y + 0.11 * k, z + sin(a) * 0.068 * k], { edge: 0 }); }
}

// ---- Smaller things ----
export function lamp(kit) {
  kit.put('metal', round([[0, 0.15], [0.08, 0.15], [0.12, 0.09], [0.5, 0.075], [0.55, 0.095], [0.6, 0.05], [2.7, 0.036], [2.74, 0.06], [2.8, 0.06]], 16));
  lantern(kit, [0, 2.8, 0], 2.1);
  kit.put('snow', new THREE.SphereGeometry(0.17, 14, 8, 0, 7, 0, PI / 2).scale(1, 0.75, 1), [0, 3.25, 0]);
  // Tied with twigs and a red bow
  for (let i = 0; i < 9; i++) for (const card of branches()) kit.put('needles', card.clone().scale(0.34, 0.34, 0.5), [0, 2.3 - i * 0.045, 0], { turn: [0, i * 2.4, -0.9], tint: '#cfd6cf' });
  for (const s of [-1, 1]) { kit.put('cloth', new THREE.TorusGeometry(0.075, 0.022, 6, 14).scale(1.3, 0.8, 1), [s * 0.09, 2.2, 0.14], { turn: [0, 0, s * 0.35], tint: COLORS.red }); kit.box('cloth', 0.045, 0.26, 0.012, [s * 0.05, 2.06, 0.14], { turn: [0, 0, s * 0.25], tint: COLORS.red }); }
  kit.solid(0.18, 3.3, 0.18, [0, 0, 0], 'metal');
}
export function snowman(kit) {
  const ball = (r, y) => kit.put('snow', new THREE.SphereGeometry(r, 26, 18), [0, y, 0]);
  ball(0.5, 0.4); ball(0.36, 1.05); ball(0.25, 1.55);
  kit.put('painted', new THREE.ConeGeometry(0.035, 0.26, 10).rotateX(PI / 2), [0, 1.55, 0.35], { tint: '#d8641a' });
  for (const s of [-1, 1]) {
    kit.put('painted', new THREE.SphereGeometry(0.026, 8, 6), [s * 0.085, 1.63, 0.225], { tint: '#15151a' });
    kit.put('bark', round([[0, 0.018], [0.62, 0.008]], 6), [s * 0.3, 1.12, 0], { turn: [0, 0, -s * 1.05] });
    for (const a of [-0.5, 0.45]) kit.put('bark', round([[0, 0.009], [0.16, 0.004]], 5), [s * 0.74, 1.37, 0], { turn: [0, 0, -s * (1.05 + a)] });
  }
  for (let i = 0; i < 5; i++) kit.put('painted', new THREE.SphereGeometry(0.014, 6, 5), [-0.07 + i * 0.035, 1.46 + Math.abs(i - 2) * 0.011, 0.24], { tint: '#15151a' });
  for (const y of [0.95, 1.1, 1.24]) kit.put('painted', new THREE.SphereGeometry(0.026, 8, 6), [0, y, y > 1.2 ? 0.31 : 0.35], { tint: '#15151a' });
  kit.put('cloth', new THREE.TorusGeometry(0.21, 0.06, 8, 22).rotateX(PI / 2).scale(1, 0.85, 1), [0, 1.36, 0], { tint: COLORS.red });
  kit.box('cloth', 0.12, 0.42, 0.035, [0.13, 1.16, 0.3], { turn: [-0.12, 0.2, 0.1], tint: COLORS.red });
  kit.put('painted', round([[0, 0.3], [0.025, 0.3], [0.03, 0.19], [0.3, 0.2]], 24), [0, 1.74, -0.02], { turn: [-0.1, 0, 0.08], tint: '#1a1a20' });
  kit.put('cloth', round([[0, 0.197], [0.055, 0.199]], 24), [0, 1.78, -0.02], { turn: [-0.1, 0, 0.08], tint: COLORS.red });
  kit.solid(0.8, 0.85, 0.8, [0, 0, 0], 'snow'); kit.solid(0.62, 0.55, 0.62, [0, 0.85, 0], 'snow'); kit.solid(0.44, 0.62, 0.44, [0, 1.4, 0], 'snow');
}
// A pile of logs 2.4 m long, along X
export function logs(kit) {
  const rnd = dice(31), r = 0.125, L = 0.95;
  for (let row = 0; row < 5; row++) for (let i = 0; i < 9 - (row % 2); i++) {
    const x = -1.06 + i * 0.265 + (row % 2) * 0.13, y = r + row * 0.222, k = rnd.of(0.92, 1.07), z = rnd.of(-0.03, 0.03);
    kit.put('bark', round([[0, r * k], [L, r * k]], 12, 0.012), [x, y, z - L / 2], { turn: [PI / 2, rnd.of(0, 0) , 0] });
    for (const s of [-1, 1]) kit.put('boards', new THREE.CircleGeometry(r * k * 0.88, 14), [x, y, z + s * (L / 2 + 0.002)], { turn: [0, s > 0 ? 0 : PI, 0], tint: '#f0d2a4' });
  }
  for (const s of [-1, 1]) for (const z of [-0.33, 0.33]) kit.box('boards', 0.08, 1.35, 0.08, [s * 1.27, 0.675, z], { tint: '#806852' });
  kit.put('snow', drift(2.5, 1.08, 0.17), [0, 1.1, 0]);
  kit.solid(2.62, 1.22, 1.0, [0, 0, 0], 'wood');
}
// A sleigh full of presents, 2.6 m long, along X
export function sleigh(kit) {
  const side = new THREE.Shape();
  side.moveTo(-1.1, 0.42); side.bezierCurveTo(-0.6, 0.3, 0.5, 0.3, 0.85, 0.42); side.bezierCurveTo(1.15, 0.5, 1.3, 0.85, 1.12, 1.06); side.bezierCurveTo(1.05, 0.86, 0.7, 0.78, 0.35, 0.84); side.bezierCurveTo(-0.2, 0.92, -0.6, 0.9, -0.85, 1.36); side.bezierCurveTo(-1.02, 1.52, -1.32, 1.45, -1.27, 1.2); side.bezierCurveTo(-1.18, 1.18, -1.1, 0.8, -1.1, 0.42);
  for (const s of [-1, 1]) {
    kit.put('painted', new THREE.ExtrudeGeometry(side, { depth: 0.04, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 14 }), [0, 0, s * 0.48 - 0.02], { tint: '#8e1216' });
    const rail = new THREE.CatmullRomCurve3([[-1.35, 0.06], [-0.4, 0.045], [0.8, 0.045], [1.25, 0.12], [1.5, 0.4], [1.42, 0.66], [1.24, 0.62]].map(([x, y]) => new THREE.Vector3(x, y, s * 0.46)));
    kit.put('gloss', new THREE.TubeGeometry(rail, 40, 0.022, 8), [0, 0, 0], { tint: '#c79a3c' });
    const trim = new THREE.CatmullRomCurve3([[1.12, 1.07], [0.98, 0.9], [0.35, 0.86], [-0.3, 0.92], [-0.66, 1.08], [-0.86, 1.38], [-1.08, 1.49], [-1.28, 1.34]].map(([x, y]) => new THREE.Vector3(x, y, s * 0.48)));
    kit.put('gloss', new THREE.TubeGeometry(trim, 40, 0.026, 8), [0, 0, 0], { tint: '#c79a3c' });
    for (const x of [-0.75, 0.05, 0.75]) kit.put('metal', round([[0, 0.02], [0.36, 0.02]], 8), [x, 0.05, s * 0.46]);
  }
  kit.box('painted', 1.95, 0.05, 0.94, [-0.1, 0.4, 0], { tint: '#6d0e12' });
  kit.box('painted', 0.05, 0.95, 0.94, [-1.08, 0.9, 0], { turn: [0, 0, 0.14], tint: '#8e1216' }); kit.box('painted', 0.05, 0.5, 0.94, [1.02, 0.66, 0], { turn: [0, 0, -0.35], tint: '#8e1216' });
  const put = (w, h, d, x, y, z, turn, i) => present(kit, w, h, d, [x, y, z], turn, ...PAIRS[i]);
  put(0.55, 0.5, 0.42, -0.65, 0.43, -0.2, 0.1, 1); put(0.5, 0.62, 0.4, -0.68, 0.43, 0.24, -0.1, 4); put(0.5, 0.55, 0.8, -0.1, 0.43, 0, 0.05, 2); put(0.44, 0.4, 0.4, 0.42, 0.43, -0.2, 0.2, 3); put(0.4, 0.46, 0.36, 0.45, 0.43, 0.22, -0.15, 0);
  put(0.4, 0.34, 0.4, -0.55, 0.98, -0.12, 0.5, 5); put(0.36, 0.3, 0.36, 0.0, 0.98, 0.1, 0.8, 7);
  kit.put('snow', drift(0.5, 0.8, 0.07), [0.82, 0.62, 0]);
  kit.solid(2.35, 1.28, 1.02, [-0.08, 0, 0], 'wood');
}
// A barrel as a table for hot wine
export function barrel(kit) {
  kit.put('boards', round([[0, 0.27], [0.18, 0.32], [0.48, 0.345], [0.78, 0.32], [0.98, 0.27]], 26, 0.05), [0, 0, 0], { tint: '#9a7f64' });
  for (const [y, r] of [[0.1, 0.3], [0.33, 0.343], [0.6, 0.345], [0.85, 0.304]]) kit.put('metal', round([[0, r], [0.05, r]], 26), [0, y, 0]);
  kit.put('boards', round([[0, 0], [0, 0.42], [0.04, 0.42], [0.04, 0]], 30), [0, 0.98, 0], { tint: '#a99075' });
  for (const [x, z, c] of [[0.17, 0.1, COLORS.red], [-0.16, 0.14, COLORS.green], [0.02, -0.2, COLORS.red]]) { kit.put('painted', round([[0, 0], [0, 0.036], [0.09, 0.04], [0.09, 0.034], [0.07, 0.03], [0.07, 0]], 16, 0.002), [x, 1.02, z], { tint: c }); kit.put('painted', new THREE.TorusGeometry(0.025, 0.006, 5, 12), [x + 0.045, 1.065, z], { tint: c }); }
  kit.put('snow', new THREE.TorusGeometry(0.36, 0.035, 6, 26).rotateX(PI / 2).scale(1, 0.6, 1), [0, 1.022, 0]);
  kit.solid(0.62, 1.02, 0.62, [0, 0, 0], 'wood');
}
// A stone wall to crouch behind, along X
export function wall(kit, long) {
  const wall = kit.solid(long + 0.06, 1.0, 0.46, [0, 0, 0], 'concrete', { shot: false });
  kit.hard('stone', long, 0.86, 0.42, [0, 0.43, 0], { walls: [wall] }); kit.hard('stone', long + 0.08, 0.09, 0.5, [0, 0.9, 0], { core: false, tint: '#d9d9de' });
  kit.put('snow', drift(long + 0.06, 0.48, 0.13), [0, 0.945, 0], { breaks: { shred: true } });
  for (const s of [-1, 1]) kit.put('snow', drift(long + 0.5, 0.5, 0.2), [0, -0.02, s * 0.33]);
}

// ---- Houses ----
const WINDOW = [1.05, 1.35];
function pane(kit, x, y, z, i, [w, h] = WINDOW, shutters = '#2c4a3a') {
  const g = quad(w, h), uv = g.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) + i) / 4);
  kit.put('window', g, [x, y, z + 0.012]);
  for (const s of [-1, 1]) { kit.box('painted', 0.08, h + 0.14, 0.11, [x + s * (w / 2 + 0.03), y, z + 0.03], { edge: 0, tint: '#ece7dc' }); kit.box('painted', w + 0.14, 0.08, 0.11, [x, y + s * (h / 2 + 0.03), z + 0.03], { edge: 0, tint: '#ece7dc' }); }
  kit.box('painted', 0.045, h, 0.05, [x, y, z + 0.03], { edge: 0, tint: '#ece7dc' }); kit.box('painted', w, 0.045, 0.05, [x, y + h * 0.16, z + 0.03], { edge: 0, tint: '#ece7dc' });
  kit.box('stone', w + 0.36, 0.07, 0.24, [x, y - h / 2 - 0.1, z + 0.08]); kit.put('snow', drift(w + 0.36, 0.24, 0.09), [x, y - h / 2 - 0.065, z + 0.08]);
  if (shutters) for (const s of [-1, 1]) { const sx = x + s * (w / 2 + 0.33); kit.box('painted', 0.46, h + 0.06, 0.045, [sx, y, z + 0.03], { edge: 0, tint: shutters }); for (let k = 0; k < 7; k++) kit.box('painted', 0.36, 0.05, 0.03, [sx, y - h / 2 + 0.16 + k * (h - 0.3) / 6, z + 0.055], { turn: [0.5, 0, 0], edge: 0, tint: shutters }); }
}
export function wreath(kit, at, r = 0.3) {
  kit.within(at, 0, () => {
    for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI; for (const card of branches()) kit.put('needles', card.clone().rotateX(PI / 2).scale(r * 0.95, r * 0.95, r * 0.8), [cos(a) * r, sin(a) * r, 0.03], { turn: [0, 0, a + 1.9], tint: '#e2e6e0' }); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI + 0.3; kit.put('gloss', new THREE.SphereGeometry(r * 0.13, 10, 8), [cos(a) * r, sin(a) * r, 0.1], { tint: i % 2 ? COLORS.gold : COLORS.red }); }
    for (const s of [-1, 1]) kit.put('cloth', new THREE.TorusGeometry(r * 0.24, r * 0.08, 6, 12).scale(1.3, 0.8, 1), [s * r * 0.28, -r, 0.12], { turn: [0, 0, s * 0.3], tint: COLORS.red });
  });
}
// The front is at zero and looks to +Z. gable = the roof shows its triangle, otherwise its long side
export function house(kit, { w, h, tint, gable = false, timber = false, door = 0, shutters, seed = 1 }) {
  const rnd = dice(seed * 131 + 7), D = 7, floors = Math.round(h / 2.9), tall = h / floors, fit = Math.max(1, Math.floor((w - 0.5) / 2.35));
  kit.box('plaster', w, h, D, [0, h / 2, -D / 2], { edge: 0, tint });
  kit.box('stone', w + 0.02, 0.55, 0.12, [0, 0.27, 0.02]);
  for (const s of [-1, 1]) kit.box('stone', 0.32, h, 0.1, [s * (w / 2 - 0.16), h / 2, 0.01], { tint: '#cfcbc4' });
  const cols = Array.from({ length: fit }, (_, i) => (i - (fit - 1) / 2) * (w - 0.7) / fit);
  for (let f = 0; f < floors; f++) {
    const y = f * tall + (f ? 1.45 : 1.75);
    cols.forEach((x, i) => {
      if (!f && i === door % fit) {
        const dw = 1.15, dh = 2.3;
        kit.box('boards', dw, dh, 0.08, [x, dh / 2 + 0.12, 0.05], { turn: [0, 0, 0], tint: rnd.pick(['#7e2a22', '#2f5a45', '#37506e']) });
        for (const s of [-1, 1]) kit.box('stone', 0.18, dh + 0.2, 0.2, [x + s * (dw / 2 + 0.09), dh / 2 + 0.12, 0.05]);
        kit.box('stone', dw + 0.6, 0.2, 0.34, [x, dh + 0.25, 0.1]); kit.put('snow', drift(dw + 0.6, 0.36, 0.13), [x, dh + 0.345, 0.1]);
        kit.box('stone', dw + 0.5, 0.12, 0.42, [x, 0.06, 0.2]); kit.put('gloss', new THREE.SphereGeometry(0.035, 10, 8), [x + 0.42, 1.15, 0.13], { tint: COLORS.gold });
        wreath(kit, [x, 1.72, 0.1], 0.24);
        lantern(kit, [x + dw / 2 + 0.42, 1.95, 0.2], 1.3); kit.box('metal', 0.03, 0.03, 0.22, [x + dw / 2 + 0.42, 2.42, 0.1], { edge: 0 });
      } else pane(kit, x, y, 0, rnd() < 0.26 ? 3 : Math.floor(rnd() * 3), WINDOW, shutters);
    });
    if (f && !timber) kit.box('stone', w, 0.14, 0.09, [0, f * tall, 0.02], { tint: '#d9d5cd' });
  }
  if (timber) {
    const beam = (x0, y0, x1, y1) => kit.box('boards', hypot(x1 - x0, y1 - y0), 0.17, 0.07, [(x0 + x1) / 2, (y0 + y1) / 2, 0.02], { turn: [0, 0, Math.atan2(y1 - y0, x1 - x0)], tint: '#5b4230' });
    for (let f = 1; f < floors; f++) {
      const a = f * tall, b = a + tall, edges = [-w / 2 + 0.1, ...cols.slice(1).map((x, i) => (x + cols[i]) / 2), w / 2 - 0.1];
      beam(-w / 2, a, w / 2, a); beam(-w / 2, b - 0.09, w / 2, b - 0.09);
      for (const x of edges) beam(x, a, x, b);
      beam(-w / 2 + 0.15, a + 0.9, -w / 2 + 0.55, a); beam(w / 2 - 0.15, a + 0.9, w / 2 - 0.55, a);
    }
  }
  // Roof under a thick cover of snow
  const over = 0.45;
  if (gable) {
    const up = w * 0.62, slope = Math.atan2(up, w / 2), long = hypot(up, w / 2) + over;
    kit.put('plaster', new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, up)]), { depth: D, bevelEnabled: false }), [0, h, -D], { tint });
    pane(kit, 0, h + 1.15, 0, 2, [0.9, 1.1], shutters);
    for (const s of [-1, 1]) {
      const mx = s * (w / 4 + cos(slope) * over / 2), my = h + up / 2 - sin(slope) * over / 2;
      kit.box('boards', long, 0.12, D + over, [mx, my + 0.05, -D / 2 + over / 2], { turn: [0, 0, -s * slope], tint: '#5b4230' });
      kit.put('snow', drift(long + 0.06, D + over + 0.12, 0.34), [mx, my + 0.12, -D / 2 + over / 2], { turn: [0, 0, -s * slope] });
    }
  } else {
    const up = D * 0.42, slope = Math.atan2(up, D / 2), long = hypot(up, D / 2) + over;
    kit.box('boards', w + 0.1, 0.12, long, [0, h + up / 2 - sin(slope) * over / 2 + 0.05, -D / 4 + cos(slope) * over / 2], { turn: [slope, 0, 0], tint: '#5b4230' });
    kit.put('snow', drift(w + 0.16, long + 0.08, 0.36), [0, h + up / 2 - sin(slope) * over / 2 + 0.12, -D / 4 + cos(slope) * over / 2], { turn: [slope, 0, 0] });
    // Icicles
    for (let x = -w / 2 + 0.1; x < w / 2; x += rnd.of(0.07, 0.3)) { const l = rnd.of(0.08, 0.5); kit.put('ice', new THREE.ConeGeometry(0.014 + l * 0.035, l, 6).rotateX(PI), [x, h - over * 0.62 - l / 2, over * 0.92]); }
    if (w > 5) for (const x of [-w / 4, w / 4]) {   // dormers
      kit.box('plaster', 1.4, 1.5, 2, [x, h + 0.85, -1.35], { edge: 0, tint }); pane(kit, x, h + 0.9, -0.35, x < 0 ? 0 : 1, [0.8, 0.95], null);
      kit.put('snow', drift(1.8, 2.3, 0.28), [x, h + 1.58, -1.25]);
    }
  }
  kit.box('stone', 0.75, 2.2, 0.75, [w * 0.28, h + (gable ? w * 0.42 : 2.9), -D * 0.45], { tint: '#a2705c' }); kit.put('snow', drift(0.85, 0.85, 0.2), [w * 0.28, h + (gable ? w * 0.42 : 2.9) + 1.1, -D * 0.45]);
}
// The church behind the houses
export function church(kit) {
  kit.box('plaster', 5, 17, 5, [0, 8.5, 0], { edge: 0, tint: '#d8d3c8' });
  for (const s of [-1, 1]) for (const z of [-1, 1]) kit.box('stone', 0.6, 17, 0.6, [s * 2.4, 8.5, z * 2.4], { edge: 0 });
  for (const y of [8.4, 17]) { kit.box('stone', 5.7, 0.35, 5.7, [0, y, 0]); kit.put('snow', drift(5.8, 5.8, 0.25), [0, y + 0.17, 0]); }
  kit.put('snow', new THREE.ConeGeometry(4, 8.5, 4, 1).rotateY(PI / 4), [0, 21.4, 0]);
  kit.put('gloss', new THREE.SphereGeometry(0.32, 14, 10), [0, 25.8, 0], { tint: COLORS.gold }); star(kit, [0, 26.7, 0], 0.75);
  kit.put('lit', new THREE.CircleGeometry(1.15, 36), [0, 14.2, 2.52], { tint: '#ffd9a0' }); kit.put('metal', new THREE.TorusGeometry(1.2, 0.1, 8, 40), [0, 14.2, 2.53]);
  for (let i = 0; i < 12; i++) { const a = i * PI / 6; kit.box('metal', 0.07, i % 3 ? 0.16 : 0.3, 0.03, [sin(a) * 0.95, 14.2 + cos(a) * 0.95, 2.54], { turn: [0, 0, -a], edge: 0 }); }
  kit.box('metal', 0.09, 0.95, 0.03, [0.2, 14.62, 2.55], { turn: [0, 0, -0.44], edge: 0 }); kit.box('metal', 0.11, 0.65, 0.03, [-0.26, 14.36, 2.55], { turn: [0, 0, 1.05], edge: 0 });
  for (const x of [-0.9, 0.9]) { const g = quad(0.9, 2.2), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, 0.62 + uv.getX(k) * 0.01); kit.put('window', g, [x, 10.7, 2.52]); }
}

// The shaft for lifts nobody has hung in yet. Two of its sides are the doors of a lift as wide as the side itself: a portal of steel, two leaves behind it, a sill with grooves, a box for the number. One pair is shut and still in its blue film, the other one stands ajar, is held by a chain, and one looks through it into a real shaft without a floor.
//   shaft(kit, rnd, { high }) draws it around its middle, the doors look to z and -z. People meet the box in PIECES of plan.js, bullets what is drawn (`hit`), so they fly through the gap
import * as THREE from 'three';
import { canvasTexture, dice } from '../../../duel/maps/large/kit.js';
import { mark } from '../hospital-surfaces.js';
import { form } from '../shapes.js';
import { pipe } from '../things.js';
import { cast, worn } from './cement.js';
import { PIECES } from './plan.js';
import { board, sign } from './signs.js';
import { cyl, shade } from './site.js';
import { lumber } from './supplies.js';

const { PI, sin, cos, max, min } = Math, [[W, , D]] = PIECES.shaft, F = D / 2, WALL = 0.26;   // m: its outside, where a side with doors is, how thick its walls are
const HALF = 0.9, TALL = 2.4, FACE = 1.115, TOP = 2.92, LEAF = F - WALL - 0.035;   // half of the opening and its height, how far the portal reaches beside it and up, where the leaves run: behind the wall
const STEEL = '#eef1ee', DIM = '#a9b0ac', DARK = '#1c1f20', BOLT = '#b9bfc0';

export function shaft(kit, rnd, { high }) {
  const tall = high > 6 ? 5.4 : high, tint = '#bcb8ae', inner = W - 2 * WALL, side = (inner / 2 - HALF), o = { tint, rnd, hit: 'concrete' };
  // Four walls around nothing
  for (const s of [-1, 1]) {
    const x = s * (W - WALL) / 2, z = s * (D - WALL) / 2;
    cast(kit, WALL, tall, D, [x, 0, 0], { ...o, free: s > 0 ? [1, 1, 0, 0] : [0, 0, 1, 1], from: [x, 0] });
    for (const q of [-1, 1]) cast(kit, side, TALL, WALL, [q * (HALF + side / 2), 0, z], { ...o, free: [0, 0, 0, 0], from: [q * (HALF + side / 2), z] });
    cast(kit, inner, tall - TALL, WALL, [0, TALL, z], { ...o, free: [0, 0, 0, 0], from: [0, z] });
    kit.box('soffit', 0.035, 0.035, D + 0.05, [s * (W / 2 + 0.01), 0, 0], { tint, edge: 0.016 });   // what ran out under the formwork
  }
  if (high > 6) { kit.box('soffit', inner, 0.12, inner, [0, tall - 0.12, 0], { tint: '#8d8a82', edge: 0 }); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) cyl(kit, 'rust', 0.01, rnd.of(0.5, 0.9), [(i - 4) * W / 9, tall + 0.3, s * (F - 0.1)], { seg: 5 }); }
  for (const t of [0, PI / 2, PI, -PI / 2]) kit.within([0, 0, 0], t, () => worn(kit, rnd, W, tall, F, { keep: t % PI ? [] : [[-FACE - 0.2, 0, FACE + 0.2, TOP + 0.05]] }));
  inside(kit, rnd, inner, tall);
  const first = rnd() < 0.5 ? 0 : PI;
  kit.within([0, 0, 0], first, () => doorway(kit, rnd, false)); kit.within([0, 0, 0], first + PI, () => doorway(kit, rnd, true));
}

// ---- What is behind the doors ----
function inside(kit, rnd, w, tall) {
  // No floor. The material works out how deep it is, it counts with a hole of 2.6 m
  const pit = new THREE.PlaneGeometry(w, D - 2 * WALL).rotateX(-PI / 2), { position: p, uv } = pit.attributes; for (let i = 0; i < 4; i++) uv.setXY(i, p.getX(i) * 2.6 / w, p.getZ(i) * 2.6 / w);
  kit.put('pit', pit, [0, 0.006, 0], { uv: 'own' });
  const grey = { tint: '#6d7477' };
  for (const s of [-1, 1]) {
    // A rail for the cage on its brackets, a joint in it
    const x = s * (w / 2 - 0.11); kit.box('iron', 0.012, tall - 0.12, 0.09, [x + s * 0.03, 0, 0], { ...grey, edge: 0 }); kit.box('iron', 0.062, tall - 0.12, 0.014, [x - s * 0.005, 0, 0], { tint: '#9aa1a3', edge: 0 });
    for (let y = 0.55; y < tall - 0.3; y += 1.25) { kit.box('iron', 0.075, 0.09, 0.2, [s * (w / 2 - 0.0375), y, 0], { tint: '#7d3423', edge: 0.004 }); for (const z of [-0.07, 0.07]) cyl(kit, 'iron', 0.011, 0.012, [s * (w / 2 - 0.08), y + 0.045, z], { lie: 'x', seg: 6, tint: BOLT }); }
    kit.box('iron', 0.014, 0.26, 0.09, [x + s * 0.042, 1.72, 0], { ...grey, edge: 0.003 });
  }
  // Ropes that wait for a cage, a loop of cable, a ladder down
  for (let i = 0; i < 4; i++) cyl(kit, 'iron', 0.0065, tall - 0.12, [-0.12 + i * 0.05, (tall - 0.12) / 2, 0.1], { seg: 5, tint: '#4d5153' });
  kit.put('rubber', pipe([[0.42, tall - 0.14, -0.2], [0.42, 1.5, -0.2], [0.46, 0.95, -0.2], [0.56, 0.85, -0.2], [0.66, 0.95, -0.2], [0.7, 1.5, -0.16], [0.72, tall - 0.14, -0.14]], 0.012, 6, 30), [0, 0, 0], { tint: '#17181a' });
  for (const z of [0.36, 0.7]) kit.box('iron', 0.012, tall - 0.4, 0.045, [w / 2 - 0.13, 0.01, z], { tint: '#c9a227', edge: 0 }); for (let y = 0.24; y < tall - 0.4; y += 0.28) cyl(kit, 'iron', 0.011, 0.34, [w / 2 - 0.13, y, 0.53], { lie: 'z', seg: 7, tint: '#c9a227' });
  // A lamp of the builders still burns in there
  kit.box('dark', 0.06, 0.24, 0.1, [-w / 2 + 0.03, 2, 0.45], { edge: 0.01 }); kit.box('lit', 0.03, 0.18, 0.06, [-w / 2 + 0.072, 2.03, 0.45], { edge: 0.01, tint: '#ffcf8a' }); for (const y of [2.06, 2.12, 2.18]) kit.box('iron', 0.05, 0.005, 0.085, [-w / 2 + 0.075, y, 0.45], { tint: '#2a2e30', edge: 0 });
}

// ---- One side of it ----
// A flat outline [[x, z], ...] drawn up from y0 to y1
const drawn = (kit, name, points, y0, y1, o) => kit.put(name, new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: y1 - y0, bevelEnabled: false }).rotateX(-PI / 2), [0, y0, 0], o);
const HEAD = new THREE.CylinderGeometry(0.7, 1, 0.004, 8, 1, true).rotateX(PI / 2), FLAT = new THREE.CircleGeometry(0.7, 8), SLOT = new THREE.PlaneGeometry(1.2, 0.24);
function screw(kit, x, y, z, r = 0.007) { kit.put('iron', HEAD, [x, y, z + 0.002], { scale: [r, r, 1], tint: BOLT }); kit.put('iron', FLAT, [x, y, z + 0.004], { scale: r, tint: BOLT }); kit.put('dark', SLOT, [x, y, z + 0.0043], { scale: r, turn: [0, 0, x * 37 + y * 91], uv: 'own' }); }

function doorway(kit, rnd, ajar) {
  const steel = { tint: STEEL, hit: 'metal' }, dim = { tint: DIM, hit: 'metal' }, out = F + 0.05;
  // The portal: posts of bent sheet that line the wall and turn around its edge, a lintel between them
  const bent = s => { const p = [[HALF, F - WALL + 0.01], [HALF, out - 0.018], [HALF + 0.018, out], [FACE - 0.012, out], [FACE, out - 0.012], [FACE, F - 0.004], [HALF + 0.014, F - 0.004], [HALF + 0.014, F - WALL + 0.01]]; return s > 0 ? p : p.map(([x, z]) => [-x, z]).reverse(); };
  for (const s of [-1, 1]) {
    drawn(kit, 'panel', bent(s), 0.012, TOP, steel);
    kit.box('panel', 0.15, 0.34, 0.006, [s * (HALF + 0.108), 0.03, out], { ...dim, edge: 0.002 }); for (const u of [-0.062, 0.062]) for (const y of [0.05, 0.35]) screw(kit, s * (HALF + 0.108) + u, y, out + 0.006);
    kit.box('dark', 0.004, TOP - 0.42, 0.002, [s * (HALF + 0.036), 0.4, out], { edge: 0 });
    // Foam that swelled out between steel and wall, cut off here and there
    kit.put('plastic', pipe(Array.from({ length: 22 }, (_, i) => [s * (FACE + rnd.of(-0.004, 0.012)), 0.03 + i * (TOP - 0.03) / 21, F + rnd.of(0.001, 0.012)]), 0.017, 5, 44), [0, 0, 0], { tint: '#d3a24a' });
    for (let i = 0; i < 12; i++) kit.put('plastic', new THREE.SphereGeometry(1, 7, 5).scale(rnd.of(0.015, 0.034), rnd.of(0.03, 0.09), rnd.of(0.014, 0.027)), [s * (FACE + rnd.of(0.004, 0.02)), rnd.of(0.1, TOP - 0.1), F + 0.004], { tint: shade(rnd, '#d9ad58', 0.08) });
  }
  kit.put('plastic', pipe(Array.from({ length: 18 }, (_, i) => [-FACE + i * 2 * FACE / 17, TOP + rnd.of(-0.004, 0.012), F + rnd.of(0.001, 0.012)]), 0.016, 5, 34), [0, 0, 0], { tint: '#d3a24a' });
  kit.box('panel', 2 * HALF, 0.014, WALL + 0.03, [0, TALL, F - WALL / 2 + 0.015], { ...steel, edge: 0 });
  // Over the opening: a step, a sheet, a cap, the box with the number and two arrows
  kit.box('panel', 2 * HALF + 0.036, 0.05, 0.04, [0, TALL, out - 0.036], { ...dim, edge: 0.004 }); kit.box('panel', 2 * HALF + 0.036, TOP - TALL - 0.09, 0.05, [0, TALL + 0.05, out - 0.06], { ...steel, edge: 0.004 }); kit.box('panel', 2 * FACE + 0.02, 0.045, 0.1, [0, TOP - 0.04, out - 0.04], { ...steel, edge: 0.01 });
  for (const s of [-1, 1]) for (const y of [TALL + 0.085, TOP - 0.08]) screw(kit, s * (HALF - 0.05), y, out - 0.01);
  number(kit, ajar, out - 0.01);
  sill(kit, rnd);
  for (const s of [-1, 1]) kit.within([ajar ? s * 0.17 + (s > 0 ? 0.02 : 0) : 0, 0, LEAF], 0, () => leaf(kit, rnd, s, ajar));
  caller(kit, rnd, ajar, out);
  (ajar ? held : wrapped)(kit, rnd, out);
}
// The box over the doors. The shut pair has power, the other one is dead and its glass is cracked
function number(kit, dead, z) {
  const y = (TALL + TOP) / 2 + 0.02; kit.box('panel', 0.78, 0.26, 0.022, [0, y - 0.13, z], { tint: DIM, edge: 0.005 }); kit.box('dark', 0.7, 0.2, 0.012, [0, y - 0.1, z + 0.016], { edge: 0.004 }); kit.box('sheen', 0.68, 0.18, 0.003, [0, y - 0.09, z + 0.028], { tint: '#0c0f11', edge: 0 });
  for (const a of [-1, 1]) for (const b of [-1, 1]) screw(kit, a * 0.37, y + b * 0.115, z + 0.011, 0.006);
  const lamp = dead ? ['plastic', { tint: '#2b1a17' }] : ['lit', { tint: '#ff3a1c' }], flat = (g, at) => kit.put(lamp[0], g, at, { ...lamp[1], uv: 'own' });
  // Seven bars make a figure: 1 and 3
  const bars = [[0, 0.056, 0], [0.027, 0.028, 1], [0.027, -0.028, 1], [0, -0.056, 0], [-0.027, -0.028, 1], [-0.027, 0.028, 1], [0, 0, 0]];
  for (const [i, on] of [[0, [1, 2]], [1, [0, 1, 2, 3, 6]]]) for (const k of on) { const [u, v, up] = bars[k]; flat(new THREE.PlaneGeometry(up ? 0.012 : 0.044, up ? 0.046 : 0.012), [(i - 0.5) * 0.1 + u, y + v, z + 0.0325]); }
  for (const s of [-1, 1]) flat(new THREE.CircleGeometry(0.05, 3).rotateZ(s * PI / 2), [s * 0.24, y, z + 0.0325]);
  if (dead) for (const [a, long] of [[0.5, 0.17], [1.4, 0.12], [2.5, 0.2], [3.7, 0.1], [4.6, 0.13], [5.6, 0.15]]) kit.box('iron', long, 0.0015, 0.0006, [0.13 + cos(a) * long / 2, y + 0.02 + sin(a) * long / 2, z + 0.033], { tint: '#9aa4a6', edge: 0, turn: [0, 0, a] });
}
// The sill: grooves for the feet of the leaves, full of dust and stones, cement that ran over it
function sill(kit, rnd) {
  const from = F - WALL - 0.08, deep = WALL + 0.17, mid = from + deep / 2; kit.box('panel', 2 * HALF, 0.016, deep, [0, 0.001, mid], { tint: '#c4c9c6', edge: 0.003, hit: 'metal' });
  for (const z of [LEAF - 0.014, LEAF + 0.014]) kit.box('dark', 2 * HALF, 0.001, 0.009, [0, 0.0168, z], { edge: 0 }); for (let i = 0; i < 9; i++) kit.box('iron', 2 * HALF - 0.04, 0.002, 0.005, [0, 0.0165, F - 0.19 + i * 0.026], { tint: '#7f8688', edge: 0 });
  for (const x of [-0.82, -0.28, 0.28, 0.82]) cyl(kit, 'dark', 0.007, 0.001, [x, 0.0178, F + 0.06], { seg: 8 });
  for (let i = 0; i < 16; i++) kit.put('concrete', new THREE.DodecahedronGeometry(rnd.of(0.004, 0.014), 0), [rnd.of(-HALF, HALF) * 0.95, 0.02, rnd.of(F - WALL + 0.02, F + 0.05)], { tint: shade(rnd, '#a8a498') });
  const x = rnd.pick([-1, 1]) * 0.62; for (let i = 0; i < 4; i++) kit.put('concrete', new THREE.SphereGeometry(1, 12, 5, 0, 2 * PI, 0, PI / 2).scale(rnd.of(0.05, 0.11), 0.008, rnd.of(0.03, 0.07)), [x + rnd.of(-0.12, 0.12), 0.016, F - 0.06 + rnd.of(-0.05, 0.06)], { tint: '#b5b1a5' });
}

// ---- A leaf ----
// s = which side it goes to. Its middle edge is on x 0, z 0 is its middle, both of its faces are seen
const PANE = { x: 0.3, wide: 0.16, y0: 1.12, y1: 1.86 };
function leaf(kit, rnd, s, ajar) {
  const w = HALF + 0.03, y0 = 0.02, y1 = TALL + 0.05, f = 0.02, box = (name, u0, u1, v0, v1, z0, z1, tint, edge = 0.003, o = {}) => kit.box(name, u1 - u0, v1 - v0, z1 - z0, [s * (u0 + u1) / 2, v0, (z0 + z1) / 2], { tint, edge, ...o }), { x, wide, y0: a, y1: b } = PANE, l = x - wide / 2, r = x + wide / 2, body = shade(rnd, '#c3c9c6', 0.04), hit = { hit: 'metal' };
  for (const [u0, u1, v0, v1] of [[0.012, l, y0, y1], [r, w, y0, y1], [l, r, y0, a], [l, r, b, y1]]) box('panel', u0, u1, v0, v1, -f, f, body, 0, hit);
  // Where they meet: a bar of aluminium with a lip of rubber
  box('panel', 0.008, 0.034, y0, y1, -f - 0.005, f + 0.005, '#e6eae7', 0.004); box('rubber', 0, 0.012, y0, y1, -0.011, 0.011, '#17181a', 0.003, hit);
  // Fields pressed out of it with sloping sides, one under the pane, one over it, a narrow one beside it
  const pressed = (u0, u1, v0, v1, k = 0.022, deep = 0.009) => { const c = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], d = [[u0 + k, v0 + k], [u1 - k, v0 + k], [u1 - k, v1 - k], [u0 + k, v1 - k]], pos = [], tri = (...q) => pos.push(...(s > 0 ? q : q.reverse()).flatMap(([x, y, z]) => [s * x, y, z])), up = (p, z) => [...p, z]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tri(up(c[i], f), up(c[j], f), up(d[j], f + deep)); tri(up(c[i], f), up(d[j], f + deep), up(d[i], f + deep)); } tri(up(d[0], f + deep), up(d[1], f + deep), up(d[2], f + deep)); tri(up(d[0], f + deep), up(d[2], f + deep), up(d[3], f + deep)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); kit.put('panel', g, [0, 0, 0], { tint: shade(rnd, '#d5dad7', 0.03) }); };
  pressed(0.08, w - 0.09, 0.44, 0.98); pressed(0.08, w - 0.09, 1.99, 2.32); pressed(0.46, w - 0.09, a - 0.04, b + 0.04); for (let i = 0; i < 5; i++) box('dark', 0.51 + i * 0.052, 0.516 + i * 0.052, a + 0.04, b - 0.04, f + 0.0085, f + 0.0095, '#fff', 0);
  // The pane: wired glass in rubber behind a frame with screws, from both sides
  box('sheen', l, r, a, b, -0.004, 0.004, '#26343a', 0, hit); kit.put('wire', new THREE.PlaneGeometry(wide, b - a), [s * x, (a + b) / 2, 0.005]);
  for (const q of [-1, 1]) { const face = (z0, z1) => q > 0 ? [z0, z1] : [-z1, -z0]; for (const [u0, u1, v0, v1] of [[l - 0.034, l, a - 0.034, b + 0.034], [r, r + 0.034, a - 0.034, b + 0.034], [l, r, a - 0.034, a], [l, r, b, b + 0.034]]) box('panel', u0, u1, v0, v1, ...face(f - 0.002, f + 0.009), '#8f9693', 0.003); for (const [u0, u1, v0, v1] of [[l, l + 0.007, a, b], [r - 0.007, r, a, b], [l, r, a, a + 0.007], [l, r, b - 0.007, b]]) box('rubber', u0, u1, v0, v1, ...face(0.004, f), '#17181a', 0); }
  for (const u of [l - 0.017, r + 0.017]) for (let i = 0; i < 4; i++) screw(kit, s * u, a - 0.018 + i * (b - a + 0.036) / 3, f + 0.009, 0.0055);
  // A sheet against kicks, scratched, the hole for the key of the fitters
  box('panel', 0.05, w - 0.05, 0.045, 0.36, f, f + 0.0045, '#8a918e', 0.0015); for (let i = 0; i < 5; i++) for (const v of [0.062, 0.343]) screw(kit, s * (0.075 + i * (w - 0.15) / 4), v, f + 0.0045, 0.0055);
  if (s > 0) { cyl(kit, 'iron', 0.017, 0.006, [0.4, 2.352, f + 0.003], { lie: 'z', seg: 18, tint: '#d9dddb' }); kit.put('dark', new THREE.CircleGeometry(0.009, 3), [0.4, 2.352, f + 0.0065]); }
  // Behind: ribs that make it stiff, one more bar where it hangs
  for (const u of [0.1, 0.62, w - 0.08]) box('iron', u - 0.025, u + 0.025, 0.06, y1 - 0.06, -f - 0.022, -f, '#7f8688', 0); box('iron', 0.04, w, y1 - 0.12, y1, -f - 0.03, -f, '#6d7477', 0); box('iron', 0.04, w, 0.62, 0.68, -f - 0.02, -f, '#7f8688', 0);
  // Dirt runs down, hands were on it
  kit.put('grime', mark(new THREE.PlaneGeometry(0.8, 1.3), 'run'), [s * 0.46, 1.7, f + 0.0102], { uv: 'own' });
  if (ajar) { kit.put('blood', mark(new THREE.PlaneGeometry(0.22, 0.22), 'hand'), [s * 0.15, 1.02 + 0.07 * s, f + 0.0106], { uv: 'own', turn: [0, 0, s * 0.5] }); if (s > 0) kit.put('blood', mark(new THREE.PlaneGeometry(0.9, 0.34), 'wiped'), [0.46, 0.76, f + 0.0104], { uv: 'own', turn: [0, 0, -0.25] }); claws(kit, rnd, [s * 0.27, 0.86, f + 0.0098], s * 0.3); }
}
// Four nails went through the paint
function claws(kit, rnd, [x, y, z], lean) { for (let i = 0; i < 4; i++) { const h = rnd.of(0.17, 0.3), g = new THREE.BufferGeometry(), n = 6, pos = []; for (let k = 0; k < n; k++) { const [p, q] = [k / n, (k + 1) / n].map(t => [t * h - h / 2, 0.0024 * sin(t * PI) + 0.0002, 0.006 * sin(t * 4 + i)]); pos.push(p[2] - p[1], p[0], 0, p[2] + p[1], p[0], 0, q[2] + q[1], q[0], 0, p[2] - p[1], p[0], 0, q[2] + q[1], q[0], 0, q[2] - q[1], q[0], 0); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); kit.put('dark', g, [x + (i - 1.5) * 0.026, y - (i % 2) * 0.02, z], { turn: [0, 0, lean] }); } }

// The plate with the buttons on the right post. On the open side it hangs on its wires
function caller(kit, rnd, broken, z) {
  const x = HALF + 0.108, y = 1.2, w = 0.125, h = 0.32;
  if (broken) { kit.box('dark', 0.092, 0.27, 0.002, [x, y - 0.135, z], { edge: 0 }); for (const [i, c] of ['#a3261a', '#2f5f86', '#c9a227', '#1b1d1e'].entries()) kit.put('plastic', pipe([[x - 0.03 + i * 0.018, y + 0.05, z], [x - 0.04 + i * 0.022, y + 0.03, z + 0.05], [x - 0.02 + i * 0.012, y - 0.06, z + 0.06], [x - 0.01 + i * 0.008, y - 0.12, z + 0.035]], 0.0028, 5, 14), [0, 0, 0], { tint: c }); }
  kit.within(broken ? [x + 0.012, y - 0.2, z + 0.03] : [x, y, z], broken ? [0.12, 0.12, -0.32] : 0, () => {
    kit.box('panel', w, h, 0.009, [0, -h / 2, 0.0045], { tint: '#dfe3e0', edge: 0.003, hit: 'metal' }); kit.put('fitted', print(w - 0.014, h - 0.014, 'call'), [0, 0, 0.0096], { uv: 'own' });
    for (const [i, v] of [0.052, -0.034].entries()) { cyl(kit, 'iron', 0.024, 0.008, [0, v, 0.013], { lie: 'z', seg: 18, tint: '#8d9598' }); cyl(kit, 'iron', 0.0185, 0.012, [0, v, 0.0155], { lie: 'z', seg: 18, tint: '#d9dddb' }); kit.put(broken || i ? 'dark' : 'lit', new THREE.CircleGeometry(0.008, 3).rotateZ(i ? -PI / 2 : PI / 2), [0, v, 0.0222], { uv: 'own', tint: broken || i ? '#fff' : '#ffb347' }); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) screw(kit, a * (w / 2 - 0.012), b * (h / 2 - 0.012), 0.009, 0.005); cyl(kit, 'iron', 0.0095, 0.006, [0, -0.106, 0.012], { lie: 'z', seg: 16, tint: '#b99a4a' }); kit.box('dark', 0.002, 0.011, 0.001, [0, -0.1115, 0.015], { edge: 0 });
  });
}

// ---- The pair that stands ajar ----
// A chain through two eyes with a lock, a piece of timber that keeps the leaves apart, tape before it all
function held(kit, rnd, out) {
  const z = LEAF + 0.045, eyes = [-0.29, 0.34], links = 23, sag = 0.16, at = t => { const u = eyes[0] + (eyes[1] - eyes[0]) * t; return [u, 1.06 - sag * 4 * t * (1 - t), z + 0.03 + 0.05 * sin(t * PI)]; };
  for (const u of eyes) { kit.box('iron', 0.07, 0.09, 0.006, [u, 1.015, LEAF + 0.029], { tint: '#6b5140', edge: 0.002 }); kit.put('iron', new THREE.TorusGeometry(0.02, 0.0055, 7, 16), [u, 1.06, z + 0.006], { turn: [0, PI / 2, 0], tint: '#8d9598' }); for (const v of [-0.03, 0.03]) screw(kit, u, 1.06 + v * 1.1, LEAF + 0.035, 0.006); }
  const link = new THREE.TorusGeometry(0.0125, 0.0036, 6, 12).scale(1.45, 1, 1);
  for (let i = 0; i < links; i++) { const a = at(i / links), b = at((i + 1) / links); kit.put('iron', link, a.map((v, k) => (v + b[k]) / 2), { turn: [i % 2 ? PI / 2 : 0.3, 0, Math.atan2(b[1] - a[1], b[0] - a[0])], tint: i % 5 ? '#9aa1a3' : '#8a7462' }); }
  const [x, y, v] = at(0.5); kit.within([x, y - 0.052, v + 0.004], [0.05, 0.12, 0.1], () => { kit.box('iron', 0.056, 0.05, 0.022, [0, -0.03, 0], { tint: '#b99a4a', edge: 0.005 }); kit.put('iron', new THREE.TorusGeometry(0.018, 0.0045, 7, 16, PI), [0, 0.022, 0], { tint: '#c9ced0' }); cyl(kit, 'dark', 0.004, 0.001, [0, -0.012, 0.0112], { lie: 'z', seg: 8 }); });
  // The timber across the gap, two wedges
  lumber(kit, rnd, [0.62, 0.095, 0.045], [0.02, 0.066, LEAF + 0.075], { turn: [0, 0, 0.04], tint: '#a58c62' });
  // Tape from post to post, one has come off and hangs
  const strip = (from, to, drop, twist) => { const ribbon = back => { const g = form((u, v) => { const t = back ? 1 - u : u, x = from[0] + (to[0] - from[0]) * t, a = twist * sin(t * PI * 2); return [x, from[1] + (to[1] - from[1]) * t - drop * 4 * t * (1 - t) + (v - 0.5) * 0.07 * cos(a), out + 0.012 + (v - 0.5) * 0.07 * sin(a) + 0.02 * sin(t * PI)]; }, 34, 1); return g; }; for (const back of [false, true]) kit.put('stripes', ribbon(back), [0, 0, 0], {}); };
  strip([-FACE + 0.03, 1.5], [FACE - 0.03, 1.36], 0.09, 1.1); strip([-FACE + 0.03, 0.62], [FACE - 0.03, 0.78], 0.07, -0.9);
  for (const [s, y] of [[-1, 1.5], [1, 1.36], [-1, 0.62], [1, 0.78]]) kit.box('plastic', 0.05, 0.09, 0.0016, [s * (FACE - 0.045), y - 0.045, out + 0.014], { tint: '#c9c4a8', edge: 0, turn: [0, 0, rnd.of(-0.3, 0.3)] });
  sign(kit, 0.34, 'gap', [-0.72, 1.62, LEAF + 0.031]);
  kit.put('blood', mark(new THREE.PlaneGeometry(1, 0.7).rotateX(-PI / 2), 'wiped'), [0.05, 0.0186, F - 0.02], { uv: 'own', turn: PI / 2 });
}
// ---- The pair that is shut ----
// Film that keeps the steel clean, torn at one edge, a corner of it rolls off. A notice, a plate, a seal nobody has broken
function wrapped(kit, rnd, out) {
  for (const s of [-1, 1]) {
    const w = HALF - 0.09, y0 = rnd.of(0.4, 0.52), h = s > 0 ? 0.62 : 1.98, a = rnd() * 9, R = 0.045, fold = s > 0 ? 0.2 : 0.34, z = LEAF + 0.0315;
    for (const back of [false, true]) kit.put('fitted', wrap((u, v) => {
      const t = back ? 1 - u : u, rag = 0.022 * sin(t * 23 + a) + 0.014 * sin(t * 61 + a * 2); let x = 0.05 + t * w, y = y0 + v * h + (v > 0.5 ? rag * (v * 2 - 1) : 0), lift = 0.0014 + 0.0013 * (1 + sin(t * 9 + v * 13 + a) * sin(v * 21 + t * 5));
      // Behind this line, across the upper corner away from the middle, it rolls up
      const d = ((x - 0.05 - w) + (y - y0 - h)) * Math.SQRT1_2 + fold; if (d > 0) { const q = d / R, off = R * sin(min(q, 4)) - d; x += off * Math.SQRT1_2; y += off * Math.SQRT1_2; lift += R * (1 - cos(min(q, 4))); }
      return [s * x, y, z + lift];
    }, 16, s > 0 ? 14 : 26, 'film', back !== s < 0), [0, 0, 0], { uv: 'own' });
  }
  kit.within([-0.44, 1.5, LEAF + 0.036], [0, 0, 0.03], () => { kit.put('fitted', print(0.3, 0.42, 'notice'), [0, 0, 0], { uv: 'own' }); for (const [x, y, t] of [[-0.14, 0.2, 0.8], [0.14, 0.2, -0.7], [-0.14, -0.2, -0.8]]) kit.box('plastic', 0.09, 0.032, 0.0008, [x, y - 0.016, 0.0006], { tint: '#c9c08e', edge: 0, turn: [0, 0, t] }); });
  kit.box('card', 0.1, 0.062, 0.0015, [0.012, 1.0, LEAF + 0.034], { tint: '#fff', edge: 0 }); kit.put('fitted', print(0.1, 0.062, 'seal'), [0.012, 1.031, LEAF + 0.0365], { uv: 'own' });
  kit.put('blood', mark(new THREE.PlaneGeometry(0.24, 0.24), 'hand'), [-HALF - 0.1, 1.28, out + 0.0012], { uv: 'own', turn: [0, 0, 0.35] });
}
function wrap(at, nu, nv, name, flip) {
  const g = form(at, nu, nv), { position: p } = g.attributes, [u0, v0, u1, v1] = CELLS[name], uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = u0 + (u1 - u0) * max(0.01, min(0.99, p.getX(i) / HALF + (p.getX(i) < 0 ? 1 : 0))); uv[i * 2 + 1] = v0 + (v1 - v0) * max(0.01, min(0.99, p.getY(i) / 2.6)); }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}

// ---- What is written on it, and on the deck: one sheet ----
const CELLS = { film: [0, 0, 0.5, 1], call: [0.5, 0.5, 0.6875, 1], notice: [0.6875, 0.5, 1, 1], seal: [0.5, 0.375, 0.75, 0.5], load: [0.5, 0, 1, 0.1875], tag: [0.75, 0.1875, 0.875, 0.5], made: [0.5, 0.1875, 0.75, 0.375] };   // [u0, v0, u1, v1]
export function print(w, h, name) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, [u0, v0, u1, v1] = CELLS[name]; for (let i = 0; i < 4; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i)); return g; }
export const fittedSheet = () => canvasTexture(1024, 1024, (g, n) => {
  const rnd = dice(83), text = (t, x, y, px, color, wide = 400, weight = 700) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.font = `${weight} ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.fillText(t, x, y, wide); };
  const cell = (name, fn) => { const [u0, v0, u1, v1] = CELLS[name], w = (u1 - u0) * n, h = (v1 - v0) * n; g.save(); g.translate(u0 * n, (1 - v1) * n); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fn(w, h); g.restore(); };
  const dirt = (w, h, much, c = '60,48,30') => { for (let i = 0; i < much; i++) { g.fillStyle = `rgba(${c},${rnd.of(0.02, 0.11)})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rnd.of(3, 44), rnd.of(2, 22), rnd() * 3, 0, 7); g.fill(); } };
  g.clearRect(0, 0, n, n);
  cell('film', (w, h) => {
    g.fillStyle = '#3f78a8'; g.fillRect(0, 0, w, h); for (let y = 40, k = 0; y < h; y += 92, k++) for (let x = k % 2 ? -60 : 60; x < w + 100; x += 250) { g.save(); g.translate(x, y); g.rotate(-0.3); text('RATOS LIFTS', 0, 0, 38, 'rgba(226,236,242,0.75)'); text('REMOVE FILM BEFORE USE', 0, 28, 17, 'rgba(226,236,242,0.6)', 220, 600); g.restore(); }
    for (let i = 0; i < 150; i++) { g.strokeStyle = `rgba(${rnd() < 0.6 ? '200,222,236' : '18,40,62'},${rnd.of(0.08, 0.3)})`; g.lineWidth = rnd.of(0.6, 2.4); g.beginPath(); let x = rnd() * w, y = rnd() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += rnd.of(-40, 40), y += rnd.of(-46, 46)); g.stroke(); } dirt(w, h, 70, '190,184,168');
  });
  cell('call', (w, h) => { g.fillStyle = '#b9bfbc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6b7270'; g.lineWidth = 3; g.strokeRect(8, 8, w - 16, h - 16); text('LIFT 13', w / 2, 62, 50, '#22282a', w - 30); text('UP', 34, 178, 26, '#22282a', 40); text('DOWN', 34, 330, 24, '#22282a', 48); text('FIRE KEY', w / 2, 482, 22, '#8f1710', w - 30); dirt(w, h, 26); });
  cell('notice', (w, h) => {
    g.fillStyle = '#ddd9c8'; g.fillRect(0, 0, w, h); g.fillStyle = '#a3170f'; g.fillRect(0, 0, w, 92); text('NOT IN SERVICE', w / 2, 50, 56, '#ece6d6', w - 24); text('THE CAR COMES', w / 2, 150, 46, '#25211a', w - 40); text('IN MARCH.', w / 2, 202, 46, '#25211a', w - 40); text('THE SHAFT IS', w / 2, 278, 46, '#25211a', w - 40); text('ALREADY HERE.', w / 2, 330, 46, '#25211a', w - 40);
    g.fillStyle = '#25211a'; g.fillRect(40, 372, w - 80, 3); text('If somebody knocks from', w / 2, 408, 30, '#4a4436', w - 40, 600); text('inside, do not open.', w / 2, 444, 30, '#4a4436', w - 40, 600); dirt(w, h, 34); g.strokeStyle = 'rgba(90,82,60,0.25)'; g.lineWidth = 2; for (const y of [170, 342]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 2); g.stroke(); }
  });
  cell('seal', (w, h) => { g.fillStyle = '#c4581a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ece6d6'; g.lineWidth = 5; g.strokeRect(9, 9, w - 18, h - 18); text('SEALED', w / 2, 48, 60, '#ece6d6', w - 40); text('FITTERS ONLY', w / 2, 98, 32, '#ece6d6', w - 40, 600); dirt(w, h, 16); });
  cell('made', (w, h) => { g.fillStyle = '#aeb4b1'; g.fillRect(0, 0, w, h); text('RATOS SCAFFOLDS', w / 2, 40, 38, '#22282a', w - 30); g.fillStyle = '#22282a'; g.fillRect(16, 64, w - 32, 3); text('BAY 4.2 x 2.8 m', w / 2, 98, 34, '#22282a', w - 30, 600); text('CLASS 3', w / 2, 148, 46, '#22282a', w - 30); dirt(w, h, 20); });
  cell('tag', (w, h) => { g.fillStyle = '#2f7a46'; g.fillRect(0, 0, w, h); g.fillStyle = '#e4e6de'; g.fillRect(8, 84, w - 16, h - 94); g.fillStyle = '#10130f'; g.beginPath(); g.arc(w / 2, 18, 8, 0, 7); g.fill(); text('DECK', w / 2, 54, 44, '#e4e6de', w - 16); for (const [i, t] of ['1 OCT', '8 OCT', '15 OCT', ''].entries()) { text(t, w / 2, 118 + i * 48, 32, '#1d3f8a', w - 26); g.fillStyle = '#7b7f78'; g.fillRect(14, 138 + i * 48, w - 28, 2); } text('SAFE', w / 2, 298, 28, '#2f7a46', w - 16); dirt(w, h, 14); });
  // Paint through a stencil, there is nothing between the letters
  cell('load', (w, h) => { text('MAX 300 KG/M²', w / 2, 62, 104, '#e6dfc8', w - 20); text('NO DANCING', w / 2, 146, 70, '#e6dfc8', w - 20); g.globalCompositeOperation = 'destination-out'; for (const x of [96, 176, 262, 342, 430]) g.fillRect(x, 0, 5, h); for (let i = 0; i < 170; i++) { g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rnd.of(1, 9), rnd.of(1, 4), rnd() * 3, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; });
});

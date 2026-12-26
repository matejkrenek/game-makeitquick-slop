// The forklift: a gas truck that somebody has left in a hurry, its forks on the ground to x, its weight at the back. One looks right into it, so it has pedals, levers, belts, chains on the mast and a key that is still in.
//   forklift(kit, rnd);   as DRAW in things.js. Bullets meet what is drawn (`hit`), people the boxes in PIECES. What is written on it is in machines.js
import * as THREE from 'three';
import { bend, mould, sweep, tub, ring as circle } from '../shapes.js';
import { bar, pipe } from '../things.js';
import { mark } from '../hospital-surfaces.js';
import { arc, beam, nut, plate, tag, turned } from './machines.js';
import { cyl, shade } from './site.js';

const { PI, sin, cos } = Math, BLACK = '#1d2022', DARK = '#2a2f32', MAST = '#383d40', GREY = '#7f878a', PALE = '#c4c8c5', CHROME = '#d3d8d8', RUBBER = '#1a1b1c', METAL = 'metal';
const FRONT = { x: 0.42, z: 0.455, r: 0.3, wide: 0.19 }, REAR = { x: -0.87, z: 0.43, r: 0.225, wide: 0.15 }, FLOOR = 0.45, MX = 0.78;   // m: wheels, the floor one stands on, the mast

export function forklift(kit, rnd) {
  const tint = rnd.pick(['#d39a16', '#c4581a', '#b8371f']);
  body(kit, rnd, tint); weight(kit, tint);
  for (const s of [-1, 1]) { wheel(kit, FRONT, s, tint, 22); wheel(kit, REAR, s, tint, 18); }
  place(kit); front(kit, tint); roof(kit); bottle(kit);
  mast(kit); carriage(kit);
  kit.put('grime', mark(new THREE.PlaneGeometry(0.8, 0.6).rotateX(-PI / 2), 'dirt'), [-0.35, 0.0045, 0.12], { uv: 'own', tint: '#4a3d2e' });   // oil
}

// ---- Wheels ----
// Rubber with thick bars across, a rim out of two halves, nuts, a hub with a cap for grease
function wheel(kit, { x, z, r, wide }, s, tint, bars) {
  const h = wide / 2;
  kit.within([x, r, s * z], s > 0 ? 0 : PI, () => {
    turned(kit, 'rubber', [[r * 0.58, -h * 0.8], [r * 0.62, -h * 0.96], [r * 0.82, -h], [r * 0.93, -h * 0.86], [r * 0.945, -h * 0.5], [r * 0.945, h * 0.5], [r * 0.93, h * 0.86], [r * 0.82, h], [r * 0.62, h * 0.96], [r * 0.58, h * 0.8]], [0, 0, 0], { lie: 'z', seg: 32, tint: RUBBER, hit: METAL });
    for (let i = 0; i < bars; i++) for (const q of [-1, 1]) { const a = (i + (q > 0 ? 0.5 : 0)) / bars * 2 * PI; kit.within([0, 0, 0], [0, 0, a], () => { kit.put('rubber', new THREE.BoxGeometry(r * 0.13, r * 0.07, h * 1.02), [0, r * 0.965, q * h * 0.46], { tint: '#212223', turn: [0, q * 0.42, 0] }); kit.put('rubber', new THREE.BoxGeometry(r * 0.12, r * 0.14, 0.008), [q * 0.02, r * 0.9, q * h * 0.93], { tint: '#212223' }); }); }
    turned(kit, 'rubber', [[r * 0.7, h * 0.99], [r * 0.715, h * 1.03], [r * 0.73, h * 1.0]], [0, 0, 0], { lie: 'z', seg: 32, tint: '#2b2c2d' });
    // The rim is as the truck, only dirtier
    turned(kit, 'painted', [[0, h * 0.34], [r * 0.24, h * 0.34], [r * 0.42, h * 0.2], [r * 0.5, h * 0.24], [r * 0.52, h * 0.78], [r * 0.57, h * 0.88], [r * 0.61, h * 0.84], [r * 0.6, h * 0.74]].reverse(), [0, 0, 0], { lie: 'z', dish: true, seg: 30, tint: '#' + new THREE.Color(tint).multiplyScalar(0.72).getHexString(), hit: METAL });
    turned(kit, 'iron', [[0, -h * 0.4], [r * 0.56, -h * 0.4], [r * 0.58, -h * 0.8]].reverse(), [0, 0, 0], { lie: 'z', seg: 18, tint: BLACK });
    for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + 0.3; nut(kit, [cos(a) * r * 0.36, sin(a) * r * 0.36, h * 0.34], r * 0.045, 'z', '#8f7d6c'); cyl(kit, 'dark', r * 0.045, 0.004, [cos(a + 0.52) * r * 0.42, sin(a + 0.52) * r * 0.42, h * 0.23], { lie: 'z', seg: 10 }); }
    turned(kit, 'iron', [[0, h * 0.72], [r * 0.09, h * 0.7], [r * 0.15, h * 0.6], [r * 0.16, h * 0.3]], [0, 0, 0], { lie: 'z', seg: 16, tint: GREY });
    bar(kit, 'rubber', [r * 0.5, 0.01, h * 0.5], [r * 0.45, 0.01, h * 0.95], 0.004, { tint: BLACK, seg: 6 });
  });
}

// ---- The body ----
function body(kit, rnd, tint) {
  const paint = { tint, hit: METAL }, dirt = (w, h, at, turn) => kit.put('machines', tag(w, h, 'dirt'), at, { uv: 'own', turn });
  // What holds it all, black, with axles across
  kit.box('painted', 1.62, 0.2, 0.58, [-0.24, 0.18, 0], { tint: BLACK, edge: 0.012, hit: METAL });
  for (const { x, r, wide, z } of [FRONT, REAR]) { cyl(kit, 'iron', 0.055, 2 * z - wide, [x, r, 0], { lie: 'z', seg: 14, tint: DARK }); turned(kit, 'iron', [[0, -0.09], [0.08, -0.09], [0.115, -0.04], [0.115, 0.04], [0.08, 0.09], [0, 0.09]], [x, r, 0.04], { seg: 14, lie: 'z', tint: MAST }); }
  // Sides: over the wheel in front, down to the step, up again to the bonnet
  const side = [[-0.56, 0.2], [-0.02, 0.2], [0.06, 0.24], ...arc(FRONT.x, FRONT.r, 0.345, PI * 0.96, PI * 0.12, 12), [0.785, 0.44], [0.62, 0.62], [0.52, 0.665], [0.2, 0.665], [0.13, 0.63], [0.09, 0.5], [0.05, FLOOR], [-0.1, FLOOR], [-0.12, 0.66], [-0.56, 0.66]];
  for (const s of [-1, 1]) {
    kit.put('painted', plate(side, 0.2, { cut: 0.012, n: 2 }), [0, 0, s * 0.45], paint);
    // The step: a hole in the side with a grating in it, an edge that shines where boots were
    kit.box('dark', 0.28, 0.15, 0.004, [-0.1, 0.235, s * 0.5505], { edge: 0 }); kit.box('iron', 0.29, 0.016, 0.06, [-0.1, 0.232, s * 0.535], { tint: '#9aa1a3', edge: 0.004 }); for (let i = 0; i < 9; i++) kit.box('iron', 0.012, 0.01, 0.05, [-0.22 + i * 0.03, 0.246, s * 0.535], { tint: PALE, edge: 0 });
    kit.box('iron', 0.3, 0.012, 0.03, [-0.1, 0.388, s * 0.545], { tint: GREY, edge: 0.003 });
    // A cover with four screws and a latch, vents behind it
    kit.put('painted', mould(0.3, 0.2, 0.012, { r: 0.02, soft: 0.003, n: 2 }), [-0.42, 0.36, s * 0.553], { tint: shade(rnd, tint, 0.05), turn: s > 0 ? 0 : PI }); for (const a of [-1, 1]) for (const b of [-1, 1]) nut(kit, [-0.42 + a * 0.128, 0.36 + b * 0.078, s * 0.561], 0.0065);
    for (let i = 0; i < 6; i++) kit.box('dark', 0.13, 0.008, 0.003, [-0.45, 0.51 + i * 0.02, s * 0.5505], { edge: 0 });
    dirt(0.29, 0.42, [-0.42, 0.42, s * 0.5615], s > 0 ? 0 : PI);
    // A handle to pull oneself up, on the post
    kit.put('rubber', sweep(bend([[0.47, 0.98, s * 0.44], [0.45, 0.98, s * 0.5], [0.36, 1.42, s * 0.485], [0.38, 1.42, s * 0.43]], 0.03, 3), circle(0.013, 8)), [0, 0, 0], { tint: BLACK });
  }
  // The caps for oil on one side, a hose that goes nowhere good
  turned(kit, 'plastic', [[0, 0.03], [0.036, 0.03], [0.04, 0.024], [0.04, 0]], [-0.3, 0.56, 0.55], { lie: 'z', seg: 14, tint: BLACK });
  // The floor: rubber with ribs
  kit.box('painted', 0.66, 0.03, 0.72, [0.2, FLOOR - 0.03, 0], { tint: BLACK, edge: 0, hit: METAL }); kit.box('rubber', 0.42, 0.012, 0.7, [0.12, FLOOR, 0], { tint: '#222425', edge: 0.003 }); for (let i = 0; i < 13; i++) kit.box('rubber', 0.012, 0.005, 0.64, [-0.05 + i * 0.027, FLOOR + 0.012, 0], { tint: '#303335', edge: 0 });
  // The bonnet under the seat, with its slots and the latch
  kit.put('painted', tub(0.66, 0.86, 0.05, [[0, 0.44], [0, 0.78], [0.012, 0.815], [0.045, 0.83]], { n: 3 }), [-0.43, 0, 0], { tint: DARK, hit: METAL });
  for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) kit.box('dark', 0.02, 0.07, 0.003, [-0.62 + i * 0.034, 0.7, s * 0.4305], { edge: 0 }); kit.box('iron', 0.06, 0.03, 0.014, [-0.2, 0.7, s * 0.434], { tint: PALE, edge: 0.004 }); kit.box('dark', 0.64, 0.004, 0.003, [-0.43, 0.675, s * 0.4305], { edge: 0 }); }
}
// The weight that keeps it from tipping over: one piece of iron, round at the back, lamps and the name on it
function weight(kit, tint) {
  const paint = { tint, hit: METAL }, back = -1.232;
  kit.put('painted', tub(0.52, 0.6, 0.06, [[0.03, 0.13], [0, 0.17], [0, 0.46]], { n: 3 }), [-0.95, 0, 0], paint);
  kit.put('painted', tub(0.56, 1.1, 0.17, [[0.05, 0.46], [0.012, 0.475], [0, 0.51], [0, 0.88], [0.012, 0.93], [0.04, 0.965], [0.09, 0.98]], { n: 7 }), [-0.95, 0, 0], paint);
  // Air for the cooler: a grille in a frame, dust in it
  kit.put('painted', mould(0.5, 0.16, 0.02, { r: 0.025, holes: [[0, 0, 0.45, 0.11]], soft: 0.004, n: 3 }), [back + 0.004, 0.8, 0], { tint: BLACK, turn: -PI / 2 }); kit.box('dark', 0.004, 0.12, 0.46, [back, 0.74, 0], { edge: 0 }); for (let i = 0; i < 5; i++) kit.put('iron', new THREE.BoxGeometry(0.014, 0.006, 0.45), [back - 0.004, 0.756 + i * 0.022, 0], { tint: GREY, turn: [0, 0, 0.5] });
  kit.put('machines', tag(0.5, 0.125, 'lift'), [back - 0.0015, 0.645, 0], { uv: 'own', turn: -PI / 2 }); kit.box('stripes', 0.004, 0.06, 0.66, [back - 0.0005, 0.5, 0], { edge: 0 });
  for (const s of [-1, 1]) {
    kit.put('machines', tag(0.22, 0.11, 'ton'), [-0.98, 0.76, s * 0.5515], { uv: 'own', turn: s > 0 ? 0 : PI }); kit.put('machines', tag(0.3, 0.3, 'dirt'), [-0.94, 0.68, s * 0.5525], { uv: 'own', turn: s > 0 ? 0 : PI });
    // Lamps in rubber: red, orange, white
    kit.put('rubber', mould(0.085, 0.17, 0.03, { r: 0.015, soft: 0.004, n: 2 }), [back + 0.02, 0.86, s * 0.37], { tint: BLACK, turn: -PI / 2 + s * 0.32 }); for (const [y, c] of [[0.05, '#8f1d12'], [0, '#b8661a'], [-0.05, '#b9bab0']]) kit.put('plastic', mould(0.066, 0.044, 0.014, { r: 0.008, soft: 0.004, n: 2 }), [back + 0.004 + 0.002, 0.86 + y, s * 0.375], { tint: c, turn: -PI / 2 + s * 0.32 });
    cyl(kit, 'dark', 0.026, 0.004, [-0.95, 0.981, s * 0.4], { seg: 16 });   // where a crane takes hold of it
  }
  // The pin to tow with, on a chain
  kit.box('iron', 0.05, 0.12, 0.14, [back + 0.045, 0.24, 0], { tint: MAST, edge: 0.01 }); for (const y of [0.25, 0.32]) kit.box('iron', 0.09, 0.02, 0.12, [back + 0.02, y, 0], { tint: MAST, edge: 0.006 }); cyl(kit, 'iron', 0.014, 0.16, [back - 0.002, 0.31, 0], { seg: 10, tint: PALE }); kit.put('iron', new THREE.TorusGeometry(0.02, 0.005, 6, 14), [back - 0.002, 0.407, 0], { tint: PALE });
  // The exhaust
  kit.put('rust', pipe([[-0.78, 0.17, 0.2], [-1.0, 0.14, 0.24], [-1.18, 0.15, 0.27], [-1.27, 0.19, 0.27]], 0.026, 10, 16), [0, 0, 0], { tint: '#b59a8c' });
}

// ---- Where one sits ----
function place(kit) {
  const black = { tint: '#1f2123' }, x = -0.4, y = 0.86;
  for (const s of [-1, 1]) { kit.box('iron', 0.42, 0.022, 0.03, [x, 0.832, s * 0.15], { tint: GREY, edge: 0.004 }); }
  kit.box('rubber', 0.4, 0.05, 0.38, [x, y - 0.012, 0], { tint: BLACK, edge: 0.012 }); bar(kit, 'iron', [x + 0.2, y, 0.12], [x + 0.27, y - 0.01, 0.12], 0.007, { tint: PALE }); cyl(kit, 'plastic', 0.012, 0.04, [x + 0.28, y - 0.01, 0.12], { lie: 'x', seg: 8, tint: BLACK });
  // Cushions: the middle and two sides that hold one in, sewn, one of them has burst
  const soft = (w, h, d, at, turn = 0) => kit.put('rubber', mould(w, h, d, { r: 0.045, soft: 0.022, n: 4 }), at, { ...black, turn, hit: 'cardboard' });
  soft(0.27, 0.42, 0.09, [x + 0.01, y + 0.085, 0], [-PI / 2, 0, PI / 2]); kit.within([x + 0.01, y + 0.1, 0], 0, () => { for (const s of [-1, 1]) kit.put('rubber', mould(0.42, 0.1, 0.11, { r: 0.045, soft: 0.02, n: 4 }), [0, 0.012, s * 0.19], { ...black, turn: [s * PI / 2 - s * 0.3, 0, 0] }); });
  kit.within([x - 0.2, y + 0.1, 0], [0, 0, 0.16], () => {
    kit.put('rubber', mould(0.27, 0.46, 0.09, { r: 0.05, soft: 0.022, n: 4 }), [0, 0.23, 0], { ...black, turn: PI / 2, hit: 'cardboard' }); for (const s of [-1, 1]) kit.put('rubber', mould(0.11, 0.44, 0.11, { r: 0.045, soft: 0.02, n: 4 }), [0.018, 0.22, s * 0.18], { ...black, turn: [0, PI / 2 + s * 0.35, 0] }); kit.put('rubber', mould(0.4, 0.44, 0.02, { r: 0.06, soft: 0.006, n: 4 }), [-0.054, 0.22, 0], { tint: '#2b2e30', turn: PI / 2 });
    for (const v of [0.12, 0.2, 0.28, 0.36]) kit.box('rubber', 0.004, 0.004, 0.25, [0.0455, v, 0], { tint: '#0f1011', edge: 0 });
  });
  kit.put('cement', new THREE.SphereGeometry(0.03, 8, 5).scale(1.5, 0.4, 0.7), [x + 0.09, y + 0.13, 0.07], { tint: '#d8b56a' }); kit.box('dark', 0.1, 0.002, 0.012, [x + 0.08, y + 0.1305, 0.085], { edge: 0, turn: 0.4 });
  // The belt hangs out, its buckle is orange
  kit.put('plastic', beam(bend([[x - 0.12, y + 0.1, 0.235], [x - 0.02, y + 0.13, 0.262], [x + 0.06, y + 0.04, 0.262], [x + 0.1, y - 0.1, 0.275], [x + 0.1, y - 0.24, 0.45]], 0.05, 4), 0.045, 0.003, 0.001), [0, 0, 0], { tint: '#a34a1c' }); kit.box('iron', 0.05, 0.07, 0.008, [x + 0.1, y - 0.32, 0.452], { tint: PALE, edge: 0.003 }); kit.box('rubber', 0.04, 0.09, 0.035, [x - 0.1, y + 0.03, -0.24], { tint: BLACK, edge: 0.006 }); kit.box('plastic', 0.026, 0.012, 0.022, [x - 0.1, y + 0.114, -0.24], { tint: '#b3231a', edge: 0.003 });
}
// The dashboard, the column with the wheel, what one steps on and pulls at
function front(kit, tint) {
  const cowl = [[0.36, FLOOR], [0.6, FLOOR], [0.6, 0.78], [0.54, 0.96], [0.42, 1.0], [0.36, 0.93], [0.42, 0.72]];
  kit.put('painted', plate(cowl, 0.86, { cut: 0.012, n: 2 }), [0, 0, 0], { tint: BLACK, hit: METAL }); kit.box('painted', 0.02, 0.26, 0.8, [0.606, 0.52, 0], { tint, edge: 0.006 });
  // On its slope: a display, the key with a label on it, buttons
  kit.within([0.39, 0.968, 0], [0, -PI / 2, 0], () => kit.within([0, 0, 0], [-0.87, 0, 0], () => {
    kit.box('plastic', 0.17, 0.086, 0.014, [-0.24, -0.042, 0.002], { tint: '#101213', edge: 0.004 }); kit.put('machines', tag(0.152, 0.076, 'display'), [-0.24, 0.001, 0.0172], { uv: 'own' });
    turned(kit, 'iron', [[0, 0.012], [0.014, 0.012], [0.017, 0.008], [0.017, 0]], [-0.11, 0, 0.004], { lie: 'z', seg: 14, tint: PALE }); kit.box('iron', 0.004, 0.02, 0.03, [-0.11, -0.01, 0.016], { tint: '#b99a4a', edge: 0 });
    for (const [i, c] of ['#b3231a', '#2f8f45', '#d9a514'].entries()) { cyl(kit, 'iron', 0.0135, 0.006, [0.3 + i * 0.038, 0.012, 0.006], { lie: 'z', seg: 12, tint: PALE }); cyl(kit, 'plastic', 0.0105, 0.012, [0.3 + i * 0.038, 0.012, 0.01], { lie: 'z', seg: 12, tint: c }); }
  }));
  kit.put('machines', tag(0.1, 0.0375, 'keys'), [0.353, 0.9, -0.12], { uv: 'own', turn: [0, -PI / 2, 0.12] }); kit.put('machines', tag(0.17, 0.1275, 'chart'), [0.3975, 0.78, 0.29], { uv: 'own', turn: [0, -PI / 2 - 0, 0] });
  // The column and the wheel with a knob, for one hand
  const from = [0.42, 0.9, 0], to = [0.2, 1.115, 0], lean = [0, 0, 0.8];
  bar(kit, 'iron', from, to, 0.02, { tint: BLACK, seg: 12 }); kit.put('rubber', new THREE.CylinderGeometry(0.034, 0.05, 0.09, 14), [0.385, 0.935, 0], { tint: '#17181a', turn: lean });
  kit.within([0.2, 1.12, 0], lean, () => {
    kit.put('rubber', new THREE.TorusGeometry(0.155, 0.0145, 9, 34).rotateX(PI / 2), [0, 0.012, 0], { tint: RUBBER }); for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI + 0.5; bar(kit, 'iron', [0, 0, 0], [cos(a) * 0.15, 0.01, sin(a) * 0.15], 0.008, { tint: GREY, seg: 7 }); }
    turned(kit, 'plastic', [[0, 0.03], [0.028, 0.026], [0.036, 0.012], [0.036, -0.012]], [0, 0, 0], { seg: 16, tint: BLACK }); turned(kit, 'plastic', [[0, 0.062], [0.016, 0.058], [0.022, 0.044], [0.017, 0.03], [0.008, 0.024], [0.008, 0]], [-0.1, 0.018, 0.118], { seg: 12, tint: '#2a2c2e' });
  });
  bar(kit, 'iron', [0.31, 1.0, 0.02], [0.27, 1.05, 0.15], 0.005, { tint: PALE, seg: 6 }); kit.put('plastic', new THREE.SphereGeometry(0.014, 8, 6), [0.268, 1.053, 0.155], { tint: BLACK });   // forwards or back
  // Three levers for the mast in a rubber bellows each, worn knobs
  for (let i = 0; i < 3; i++) { const z = 0.2 + i * 0.055, lean = [-0.07, 0.02, -0.05][i], k = [0.41 + lean, 1.17, z]; turned(kit, 'rubber', [[0.008, 0.06], [0.014, 0.048], [0.012, 0.042], [0.02, 0.03], [0.018, 0.024], [0.026, 0.01], [0.026, 0]], [0.42, 0.99, z], { seg: 12, tint: '#17181a' }); bar(kit, 'iron', [0.42, 1.0, z], k, 0.0055, { tint: PALE, seg: 6 }); kit.put('plastic', new THREE.SphereGeometry(0.018, 10, 7).scale(1, 1.25, 1), k, { tint: ['#1a1b1c', '#1a1b1c', '#7e1d14'][i] }); }
  // The brake: pulled, a long handle on the left
  kit.box('iron', 0.09, 0.05, 0.03, [0.4, 0.985, -0.34], { tint: GREY, edge: 0.004 }); bar(kit, 'iron', [0.42, 1.0, -0.34], [0.3, 1.14, -0.34], 0.009, { tint: PALE }); bar(kit, 'rubber', [0.33, 1.105, -0.34], [0.26, 1.187, -0.34], 0.015, { tint: BLACK, seg: 10 });
  // Pedals with ribs
  for (const [z, w, h] of [[-0.2, 0.07, 0.07], [0.02, 0.09, 0.07], [0.19, 0.055, 0.15]]) { bar(kit, 'iron', [0.4, FLOOR + 0.1, z], [0.31, FLOOR + 0.07, z], 0.008, { tint: GREY, seg: 6 }); kit.within([0.3, FLOOR + 0.07, z], [0, 0, 0.75], () => { kit.box('rubber', h, 0.012, w, [0, 0, 0], { tint: RUBBER, edge: 0.004 }); for (let i = 0; i < 4; i++) kit.box('rubber', 0.006, 0.005, w - 0.014, [(i - 1.5) * h * 0.22, 0.012, 0], { tint: '#3a3d3f', edge: 0 }); }); }
  kit.put('rubber', pipe([[0.45, 0.6, 0.1], [0.3, 0.5, 0.2], [0.05, 0.475, 0.3]], 0.007, 6, 12), [0, 0, 0], { tint: BLACK });
}
// The roof: two bent frames, bars that let one see the forks, lamps, a mirror, a horn for backwards, an extinguisher
function roof(kit) {
  const o = { tint: BLACK, hit: METAL };
  for (const s of [-1, 1]) {
    kit.put('painted', beam(bend([[0.56, 0.6, s * 0.46], [0.33, 2.05, s * 0.43], [-0.79, 2.05, s * 0.43], [-1.06, 0.95, s * 0.44]], 0.13, 6), 0.05, 0.062, 0.012), [0, 0, 0], o); for (const [x, y] of [[0.555, 0.665], [-1.05, 0.985]]) { kit.box('painted', 0.12, 0.016, 0.1, [x, y - 0.008, s * 0.455], { tint: BLACK, edge: 0.004 }); for (const q of [-1, 1]) nut(kit, [x + q * 0.045, y + 0.014, s * 0.485], 0.009, 'y'); }
    // A lamp on each front post, in a cage
    kit.within([0.5, 1.72, s * 0.45], [0, PI / 2, 0], () => { kit.put('painted', mould(0.12, 0.1, 0.05, { r: 0.018, soft: 0.01, n: 3 }), [0, 0, 0], { tint: BLACK }); turned(kit, 'iron', [[0.012, -0.012], [0.036, 0.004], [0.04, 0.008], [0.043, 0.008], [0.043, 0]].reverse(), [0, 0, 0.021], { lie: 'z', dish: true, seg: 18, tint: CHROME }); cyl(kit, 'lit', 0.034, 0.003, [0, 0, 0.0255], { lie: 'z', seg: 16, tint: '#8f8a7c' }); for (const q of [-0.022, 0, 0.022]) { kit.box('iron', 0.003, 0.092, 0.004, [q, -0.046, 0.031], { tint: GREY, edge: 0 }); } kit.box('iron', 0.02, 0.05, 0.09, [0, -0.02, -0.06], { tint: GREY, edge: 0.004 }); });
  }
  for (const x of [0.27, -0.74]) kit.box('painted', 0.05, 0.05, 0.83, [x, 2.025, 0], { ...o, edge: 0.008 }); for (let i = 0; i < 8; i++) kit.put('painted', new THREE.BoxGeometry(0.012, 0.05, 0.83), [-0.63 + i * 0.112, 2.05, 0], { ...o, turn: [0, 0, 0.32] });
  // A lamp that would turn
  kit.box('painted', 0.12, 0.012, 0.12, [-0.7, 2.078, 0.3], { tint: BLACK, edge: 0.003 }); turned(kit, 'rubber', [[0, 0.022], [0.052, 0.022], [0.058, 0.012], [0.058, 0]], [-0.7, 2.09, 0.3], { seg: 18, tint: BLACK }); turned(kit, 'plastic', [[0, 0.125], [0.03, 0.12], [0.044, 0.1], [0.05, 0.02], [0.05, 0]], [-0.7, 2.11, 0.3], { seg: 18, tint: '#d97a12' }); for (const y of [0.03, 0.055, 0.08]) turned(kit, 'plastic', [[0.044, y + 0.004], [0.0525, y], [0.044, y - 0.004]], [-0.7, 2.11, 0.3], { seg: 18, tint: '#e2922c' });
  // The mirror
  kit.put('iron', sweep(bend([[0.3, 1.99, -0.45], [0.33, 1.97, -0.53], [0.37, 1.86, -0.53]], 0.03, 3), circle(0.006, 7)), [0, 0, 0], { tint: BLACK }); kit.within([0.375, 1.81, -0.53], [0.1, -PI / 2 + 0.3, 0], () => { kit.put('plastic', mould(0.16, 0.1, 0.03, { r: 0.03, soft: 0.01, n: 4 }), [0, 0, 0], { tint: BLACK }); kit.put('sheen', mould(0.14, 0.082, 0.004, { r: 0.024, soft: 0.001, n: 4 }), [0, 0, 0.0155], { tint: '#9fb0b8' }); });
  // The horn, and wires that go down the post
  turned(kit, 'plastic', [[0, 0.05], [0.035, 0.05], [0.042, 0.04], [0.042, 0]], [-0.8, 1.96, -0.2], { lie: 'x', seg: 14, tint: '#2a2c2e' }); kit.put('rubber', pipe([[-0.79, 1.98, -0.2], [-0.81, 1.99, -0.4], [-0.86, 1.7, -0.41], [-0.99, 1.2, -0.41], [-1.02, 0.98, -0.4]], 0.006, 5, 22), [0, 0, 0], { tint: BLACK });
  // The extinguisher on the back post: checked till Monday
  kit.within([-0.89, 1.32, 0.38], [0, 0, 0.235], () => { turned(kit, 'painted', [[0, 0.33], [0.018, 0.325], [0.02, 0.3], [0.045, 0.27], [0.05, 0.25], [0.05, 0.01], [0.044, 0]], [0, 0, 0], { seg: 18, tint: '#a3201a', hit: METAL }); for (const y of [0.07, 0.2]) turned(kit, 'iron', [[0.0525, 0.02], [0.0525, 0]], [0, y, 0], { seg: 18, tint: BLACK }); kit.box('iron', 0.022, 0.03, 0.05, [0, 0.33, 0], { tint: '#b99a4a', edge: 0.004 }); kit.box('iron', 0.012, 0.008, 0.1, [0, 0.372, 0.03], { tint: BLACK, edge: 0.002, turn: [-0.2, 0, 0] }); kit.box('iron', 0.012, 0.008, 0.09, [0, 0.345, 0.035], { tint: BLACK, edge: 0.002 }); kit.put('rubber', pipe([[0, 0.34, -0.02], [0.02, 0.3, -0.06], [0.03, 0.16, -0.062], [0.03, 0.05, -0.055]], 0.008, 7, 14), [0, 0, 0], { tint: BLACK }); kit.put('machines', tag(0.07, 0.07, 'check'), [0, 0.15, 0.0515], { uv: 'own' }); });
}
// Gas for the engine: a bottle that lies across the weight in two straps
function bottle(kit) {
  const x = -1.0, y = 1.135, r = 0.135;
  turned(kit, 'painted', [[0, -0.36], [0.05, -0.352], [0.1, -0.325], [r - 0.006, -0.28], [r, -0.25], [r, -0.012], [r + 0.003, -0.008], [r + 0.003, 0.008], [r, 0.012], [r, 0.25], [r - 0.006, 0.28], [0.1, 0.325], [0.05, 0.352], [0, 0.36]], [x, y, 0], { lie: 'z', seg: 26, tint: '#b9bdb8', hit: METAL });
  kit.put('painted', plate([[-0.14, 0], [0.14, 0], [0.12, 0.06], ...arc(0, 0.155, 0.137, -0.6, PI + 0.6 - 2 * PI, 8).slice(1, -1), [-0.12, 0.06]], 0.44, { cut: 0.004 }), [x, 0.98, 0], { tint: BLACK });
  for (const z of [-0.17, 0.17]) { turned(kit, 'iron', [[r + 0.004, -0.02], [r + 0.007, -0.018], [r + 0.007, 0.018], [r + 0.004, 0.02]], [x, y, z], { lie: 'z', seg: 26, tint: DARK }); kit.box('iron', 0.03, 0.07, 0.034, [x - r - 0.014, y - 0.04, z], { tint: PALE, edge: 0.004 }); kit.box('iron', 0.012, 0.09, 0.02, [x - r - 0.034, y - 0.06, z], { tint: GREY, edge: 0.003 }); }
  // A collar around the valve, the hose to the engine
  turned(kit, 'painted', [[0.088, 0], [0.092, 0], [0.092, 0.08], [0.086, 0.08], [0.086, 0]], [x, y, 0.325], { lie: 'z', seg: 20, tint: '#a3a8a4' }); cyl(kit, 'iron', 0.018, 0.06, [x, y, 0.375], { lie: 'z', seg: 10, tint: '#b99a4a' }); turned(kit, 'plastic', [[0, 0.02], [0.03, 0.018], [0.034, 0.01], [0.03, 0]], [x, y + 0.028, 0.385], { seg: 12, tint: '#2f6a45' }); cyl(kit, 'iron', 0.006, 0.05, [x, y + 0.02, 0.385], { seg: 7, tint: PALE });
  kit.put('rubber', pipe([[x, y, 0.4], [x + 0.03, y - 0.01, 0.46], [x + 0.16, y - 0.05, 0.44], [x + 0.25, 0.95, 0.36], [x + 0.28, 0.82, 0.33]], 0.011, 8, 22), [0, 0, 0], { tint: BLACK });
  const g = tag(0.24, 0.06, 'gas', 1, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getY(i) / r + 0.35, u = p.getX(i); p.setXYZ(i, -(r + 0.0015) * cos(a), (r + 0.0015) * sin(a), u); } g.computeVertexNormals(); kit.put('machines', g, [x, y, 0], { uv: 'own' });
}

// ---- The mast ----
// A rail that is open to one side, seen from above
const channel = (w, d, t, high) => new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [w, 0], [w, t], [t, t], [t, d - t], [w, d - t], [w, d], [0, d]].map(p => new THREE.Vector2(p[0], p[1] - d / 2))), { depth: high, bevelEnabled: false }).rotateX(-PI / 2);
function mast(kit) {
  const o = { tint: MAST, hit: METAL };
  for (const s of [-1, 1]) {
    // Outer and inner rails, both open to the middle, grease where the rollers run
    kit.within([MX, 0, s * 0.35], s > 0 ? PI / 2 : -PI / 2, () => kit.put('iron', channel(0.075, 0.13, 0.014, 2.05), [0, 0.08, 0], o)); kit.within([MX + 0.012, 0, s * 0.27], s > 0 ? PI / 2 : -PI / 2, () => kit.put('iron', channel(0.06, 0.1, 0.012, 1.98), [0, 0.1, 0], { tint: '#4d5458', hit: METAL }));
    kit.box('dark', 0.05, 1.7, 0.002, [MX, 0.3, s * 0.3355], { edge: 0 }); kit.box('iron', 0.012, 1.7, 0.008, [MX + 0.056, 0.3, s * 0.262], { tint: '#aab0b1', edge: 0 });
    // A cylinder on each side: the rod shines, its seal is wet with oil
    cyl(kit, 'iron', 0.032, 1.3, [MX - 0.055, 0.78, s * 0.19], { seg: 14, tint: DARK, hit: METAL }); turned(kit, 'iron', [[0.02, 0.03], [0.036, 0.026], [0.038, 0], [0.036, -0.03]], [MX - 0.055, 1.43, s * 0.19], { seg: 14, tint: BLACK }); cyl(kit, 'iron', 0.019, 0.58, [MX - 0.055, 1.74, s * 0.19], { seg: 12, tint: CHROME });
    // The chain over its wheel, plate by plate
    const cx = MX + 0.03, z = s * 0.115, top = 1.93, R = 0.045; turned(kit, 'iron', [[0, -0.016], [R + 0.012, -0.016], [R + 0.012, -0.011], [R, -0.009], [R, 0.009], [R + 0.012, 0.011], [R + 0.012, 0.016], [0, 0.016]], [cx, top, z], { lie: 'z', seg: 20, tint: '#6c7376' }); nut(kit, [cx, top, z + 0.02], 0.014);
    const line = [...Array.from({ length: 42 }, (_, i) => [cx + R + 0.008, 0.62 + i * 0.0312, 0]), ...arc(cx, top, R + 0.008, 0, PI, 6).map(([x, y], i) => [x, y, i / 6 * PI]), ...Array.from({ length: 14 }, (_, i) => [cx - R - 0.008, top - 0.031 * (i + 1), PI])];
    line.forEach(([x, y, a], i) => { for (const q of i % 2 ? [-0.0075, 0, 0.0075] : [-0.0038, 0.0038]) kit.put('iron', new THREE.BoxGeometry(0.013, 0.036, 0.003), [x, y, z + q], { tint: i % 2 ? '#6b5a42' : '#7a6a50', turn: [0, 0, a] }); kit.put('iron', new THREE.CylinderGeometry(0.0035, 0.0035, 0.021, 5, 1, true).rotateX(PI / 2), [x + 0.0156 * sin(a), y + 0.0156 * cos(a), z], { tint: '#8d7c60' }); }); kit.box('iron', 0.024, 0.07, 0.03, [cx + R + 0.008, 0.56, z], { tint: GREY, edge: 0.004 });
    // Tilts the mast: a cylinder from the floor
    bar(kit, 'iron', [0.5, 0.5, s * 0.3], [0.66, 0.6, s * 0.31], 0.03, { tint: DARK, seg: 12 }); bar(kit, 'iron', [0.64, 0.588, s * 0.31], [0.76, 0.66, s * 0.31], 0.015, { tint: CHROME, seg: 10 }); kit.box('iron', 0.06, 0.09, 0.05, [MX - 0.05, 0.62, s * 0.315], { tint: MAST, edge: 0.01 });
  }
  // What holds the rails together
  for (const [y, h] of [[0.1, 0.09], [0.98, 0.07], [2.05, 0.08]]) kit.box('iron', 0.035, h, 0.7, [MX - 0.065 - (y > 1 && y < 2 ? 0.03 : 0), y, 0], { ...o, edge: 0.006 }); kit.box('iron', 0.05, 0.07, 0.5, [MX + 0.01, 2.0, 0], { tint: '#4d5458', edge: 0.006 });
  // Hoses in the middle over a wheel of their own
  for (const z of [-0.018, 0.018]) kit.put('rubber', pipe([[MX - 0.09, 0.3, z], [MX - 0.09, 1.2, z], [MX - 0.03, 1.86, z], [MX + 0.03, 1.93, z], [MX + 0.09, 1.86, z], [MX + 0.1, 1.3, z], [MX + 0.09, 0.6, z * 3]], 0.011, 8, 40), [0, 0, 0], { tint: RUBBER }); turned(kit, 'plastic', [[0, -0.035], [0.05, -0.035], [0.05, 0.035], [0, 0.035]], [MX + 0.03, 1.87, 0], { lie: 'z', seg: 18, tint: BLACK });
  kit.put('machines', tag(0.14, 0.105, 'mast'), [MX - 0.0705, 1.6, 0.345], { uv: 'own', turn: -PI / 2 }); kit.put('machines', tag(0.13, 0.0975, 'riders'), [MX + 0.0555, 1.62, 0.0], { uv: 'own', turn: PI / 2, tint: '#fff' });
}
// What goes up on it: two bars with notches, the guard over them, the forks, the wood that was last on them
function carriage(kit) {
  const x = MX + 0.115, o = { tint: '#4d5458', hit: METAL };
  for (const [y, h] of [[0.14, 0.09], [0.5, 0.09]]) { kit.box('iron', 0.036, h, 0.88, [x, y, 0], { ...o, edge: 0.006 }); for (let i = 0; i < 9; i++) kit.box('dark', 0.004, 0.018, 0.012, [x + 0.018, y > 0.3 ? y + h - 0.017 : y, (i - 4) * 0.1], { edge: 0 }); }
  for (const s of [-1, 1]) { kit.box('iron', 0.03, 0.42, 0.06, [x - 0.012, 0.15, s * 0.2], { ...o, edge: 0.005 }); for (const y of [0.2, 0.52]) cyl(kit, 'iron', 0.034, 0.03, [MX + 0.03, y, s * 0.24], { lie: 'z', seg: 14, tint: GREY }); }
  // The guard, so that nothing falls on the driver
  kit.put('iron', beam(bend([[x, 0.56, -0.42], [x, 1.16, -0.42], [x, 1.16, 0.42], [x, 0.56, 0.42]], 0.05, 4), 0.03, 0.036, 0.004, [1, 0, 0]), [0, 0, 0], { tint: MAST, hit: METAL }); for (let i = 0; i < 6; i++) kit.box('iron', 0.014, 0.57, 0.026, [x, 0.58, (i - 2.5) * 0.135], { tint: MAST, edge: 0, hit: METAL }); kit.box('stripes', 0.003, 0.03, 0.7, [x + 0.0165, 1.145, 0], { edge: 0 });
  for (const s of [-1, 1]) {
    const z = s * 0.25, f = x + 0.018, side = [[f, 0.62], [f + 0.036, 0.62], [f + 0.04, 0.14], ...arc(f + 0.095, 0.127, 0.055, PI, PI * 1.5, 5), [f + 0.4, 0.066], [f + 0.93, 0.05], [f + 0.95, 0.044], [f + 0.95, 0.036], [f + 0.09, 0.03], ...arc(f + 0.09, 0.12, 0.09, PI * 1.5, PI, 5)];
    kit.put('iron', plate(side, 0.115, { cut: 0.004 }), [0, 0, z], { tint: '#41474a', hit: METAL });
    // Bare metal where loads have slid, and hooks that hold the fork
    kit.put('iron', new THREE.BoxGeometry(0.5, 0.0014, 0.088), [f + 0.68, 0.0588, z], { tint: '#a4abad', turn: [0, 0, -0.03] }); kit.box('iron', 0.001, 0.3, 0.07, [f + 0.0392, 0.18, z], { tint: '#8d9496', edge: 0 }); kit.box('stripes', 0.05, 0.02, 0.117, [f + 0.915, 0.0335, z], { edge: 0 });
    kit.box('iron', 0.05, 0.03, 0.115, [f - 0.006, 0.59, z], { tint: '#41474a', edge: 0.005 }); cyl(kit, 'iron', 0.012, 0.05, [f + 0.01, 0.63, z], { seg: 10, tint: PALE }); kit.put('iron', new THREE.TorusGeometry(0.016, 0.004, 5, 12), [f + 0.01, 0.664, z], { tint: PALE });
  }
}

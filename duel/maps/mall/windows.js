// What is shown in the lit windows upstairs. Each one is a room W wide, 2.25 high and DEEP deep behind the glass: x = 0 is its middle, y = 0 its floor, the glass is at z = 0 and the room lies behind it, to -z
import * as THREE from 'three';
import { dice, upright } from '../large/kit.js';
import { barberChair } from './furniture.js';
import { ball, can, carrot, cheese, mouse, specs } from './goods.js';
import { flat } from './pictures.js';

export const DEEP = 0.95, HIGH = 2.25;
const { PI, floor, cos, sin } = Math, OAK = '#c9a273', CHROME = '#c9cdcd', wooden = (tint, o) => ({ uv: 'grain', tint, ...o }), own = { uv: 'own' };
const lathe = (kit, name, profile, at, { seg = 18, ...o } = {}) => kit.put(name, upright(profile, seg, 0.002), at, o), plinth = (kit, w, h, d, at, tint = '#f1ece1') => kit.box('trim', w, h, d, at, { tint, edge: 0.006 });
const shelf = (kit, w, y, z, d = 0.26, tint = OAK) => { kit.box('veneer', w, 0.028, d, [0, y - 0.028, z], { ...wooden(tint), edge: 0.004 }); for (const s of [-1, 0, 1]) kit.box('steel', 0.02, 0.09, d * 0.8, [s * (w / 2 - 0.08), y - 0.1, z - 0.02], { edge: 0, tint: '#3c4144' }); };

export const WINDOWS = {
  // Wheels and wedges, and the expert who tastes them
  ratosgames(kit, W, rnd) {
    for (const [y, z] of [[1.0, -0.76], [1.5, -0.78]]) { shelf(kit, W - 0.3, y, z, 0.3, '#8c6644'); for (let x = -W / 2 + 0.38; x < W / 2 - 0.3; x += rnd.of(0.34, 0.44)) { const wax = rnd.pick(['#d9a227', '#b3261e', '#e8c25a', '#3c3a36', '#d9a227']); if (rnd() < 0.6) { const n = 1 + floor(rnd() * 2); for (let i = 0; i < n; i++) cheese(kit, rnd, 0.14 - i * 0.015, 0.09, [x, y + i * 0.092, z], 0, { wax, whole: true }); } else cheese(kit, rnd, 0.24, 0.11, [x - 0.1, y, z], -1.1, { wax }); } }
    for (const [x, w, h] of [[-1.05, 0.62, 0.52], [0, 0.9, 0.36], [1.05, 0.62, 0.6]]) { kit.box('veneer', w, h, 0.46, [x, 0, -0.34], { ...wooden('#7a5636'), edge: 0.006 }); lathe(kit, 'veneer', [[0, 0], [0, 0.2], [0.02, 0.2], [0.02, 0]], [x, h, -0.33], { seg: 26, tint: OAK }); }
    cheese(kit, rnd, 0.3, 0.17, [-0.16, 0.38, -0.3], -0.75); cheese(kit, rnd, 0.17, 0.12, [-1.05, 0.54, -0.33], 0, { wax: '#b3261e', whole: true }); cheese(kit, rnd, 0.27, 0.13, [0.92, 0.62, -0.32], -0.9);
    mouse(kit, [0.33, 0.36, -0.22], -1.9, 1.5); mouse(kit, [-1.0, 0.66, -0.3], 0.5, 1.3); mouse(kit, [0.62, 1.5, -0.68], 0.3, 1.3);
  },
  // Glasses in rows, a chart to try them on and an eye that looks back
  lexiik(kit, W, rnd) {
    for (const y of [0.72, 1.05, 1.38, 1.71]) { for (const s of [-1, 1]) { kit.box('lit', 0.98, 0.012, 0.16, [s * (W / 2 - 0.72), y - 0.02, -0.8], { edge: 0, uv: 'own' }); kit.box('trim', 0.98, 0.012, 0.18, [s * (W / 2 - 0.72), y - 0.008, -0.8], { edge: 0, tint: '#f6f8fa' }); for (let i = 0; i < 5; i++) specs(kit, floor(rnd() * 3), [s * (W / 2 - 0.72) - 0.38 + i * 0.19, y + 0.03, -0.74], rnd.of(-0.25, 0.25), rnd.pick(['#1c1c1e', '#7a3a22', '#b98a3a', '#c9252b', '#2a5a8a', '#e9e2d4']), rnd() < 0.35); } }
    kit.put('art', flat('signs', 'chart', 0.72, 1.08), [0, 1.3, -DEEP + 0.03], own); kit.box('steel', 0.76, 1.12, 0.02, [0, 0.74, -DEEP + 0.014], { tint: '#3c4144', edge: 0.004 });
    plinth(kit, 0.5, 0.5, 0.42, [0, 0, -0.34], '#0f2740'); ball(kit, 'china', 0.17, [0, 0.67, -0.34], { seg: 24, tint: '#f6f3ee' }); kit.put('trim', new THREE.SphereGeometry(0.172, 20, 8, 0, 2 * PI, 0, 0.42).rotateX(PI / 2 - 0.06), [0, 0.67, -0.34], { tint: '#3d8fc4' }); kit.put('dark', new THREE.SphereGeometry(0.1735, 16, 5, 0, 2 * PI, 0, 0.19).rotateX(PI / 2 - 0.06), [0, 0.67, -0.34]);
    kit.within([0, 0.72, -0.13], 0, () => { for (const s of [-1, 1]) kit.put('trim', new THREE.TorusGeometry(0.115, 0.011, 7, 26), [s * 0.135, 0, 0], { tint: '#1c1c1e' }); kit.put('trim', new THREE.TorusGeometry(0.03, 0.008, 5, 10, PI), [0, 0.01, 0], { tint: '#1c1c1e' }); });
  },
  // Two chairs, a mirror that lost, bottles
  honzig(kit, W, rnd) {
    for (const s of [-1, 1]) {
      const x = s * W / 4; kit.box('veneer', 1.05, 1.3, 0.03, [x, 0.8, -DEEP + 0.02], { ...wooden('#8c6644'), edge: 0.01 }); kit.box('mirror', 0.93, 1.18, 0.008, [x, 0.86, -DEEP + 0.038], { edge: 0 }); barberChair(kit, [x, 0, -0.45], s * -0.35, s < 0 ? '#8f2f24' : '#1f5b4c');
      kit.box('veneer', 1.1, 0.03, 0.16, [x, 0.74, -0.86], { ...wooden(OAK), edge: 0.004 }); for (let i = 0; i < 6; i++) lathe(kit, 'china', [[0, 0], [0, 0.024], [0.1, 0.024], [0.12, 0.01], [0.15, 0.01], [0.15, 0]], [x - 0.44 + i * 0.17 + rnd.of(-0.02, 0.02), 0.77, -0.86], { seg: 12, tint: rnd.pick(['#2f7f8a', '#b9862f', '#8f2f24', '#e9e2d4', '#3a5a3c']) });
    }
    // Where the bullet went in, in both of them
    for (const [x, y] of [[-W / 4 + 0.2, 1.62], [W / 4 - 0.24, 1.5]]) { kit.put('dark', new THREE.CircleGeometry(0.012, 10), [x, y, -DEEP + 0.045]); for (let i = 0; i < 9; i++) { const a = i * 0.7 + rnd() * 0.3, l = rnd.of(0.08, 0.3); kit.box('paper', l, 0.0022, 0.001, [x + cos(a) * l / 2, y + sin(a) * l / 2, -DEEP + 0.0445], { edge: 0, turn: [0, 0, a], tint: '#f4f6f6' }); } }
    kit.within([0, 1.25, -0.16], 0, () => { const g = new THREE.CylinderGeometry(0.06, 0.06, 0.62, 20, 1, true); kit.put('pole', g, [0, 0, 0], own); for (const s of [-1, 1]) { lathe(kit, 'steel', [[0, 0], [0, 0.075], [0.05, 0.075], [0.07, 0.05], [0.09, 0]], [0, s > 0 ? 0.31 : -0.31, 0], { tint: CHROME, turn: [s > 0 ? 0 : PI, 0, 0] }); } });
    kit.box('steel', 0.02, HIGH - 1.62, 0.02, [0, 1.64, -0.16], { edge: 0, tint: CHROME });
  },
  // Carrots in every form one can sell
  mrkvicka(kit, W, rnd) {
    for (const y of [1.0, 1.45]) { shelf(kit, W - 0.3, y, -0.78, 0.28); for (let x = -W / 2 + 0.3; x < W / 2 - 0.25; x += 0.082) if (rnd() < 0.93) can(kit, 2, [x, y, -0.72 - rnd() * 0.02], rnd.of(-0.3, 0.3) - 0.8); }
    for (const [x, w] of [[-1.0, 0.8], [0.95, 0.9]]) {
      kit.box('veneer', w, 0.36, 0.5, [x, 0, -0.36], { ...wooden('#a87c52'), edge: 0.006 }); for (const [a, b, c, e] of [[w, 0.05, 0, 0.23], [w, 0.05, 0, -0.23], [0.05, 0.4, -w / 2 + 0.025, 0], [0.05, 0.4, w / 2 - 0.025, 0]]) kit.box('veneer', a, 0.16, b, [x + c, 0.36, -0.36 + e], { ...wooden('#b98a5a'), edge: 0.004 });
      for (let i = 0; i < 26; i++) carrot(kit, rnd, rnd.of(0.17, 0.24), [x + rnd.of(-w / 2 + 0.12, w / 2 - 0.12), 0.45 + rnd() * 0.12, -0.36 + rnd.of(-0.14, 0.1)], [rnd.of(1.0, 1.9), rnd.of(-0.7, 0.7), 0]);
    }
    // The large one that nobody may touch
    plinth(kit, 0.44, 0.5, 0.4, [0, 0, -0.42], '#256b2a'); kit.within([0, 0.52, -0.42], 0, () => { kit.put('trim', upright([[0, 0], [0.02, 0.02], [0.3, 0.075], [0.62, 0.13], [0.74, 0.12], [0.78, 0.04], [0.78, 0]], 18, 0.004), [0, 0, 0], { tint: '#ee7a1d' }); for (let i = 0; i < 9; i++) kit.put('trim', new THREE.ConeGeometry(0.03, 0.42, 5).translate(0, 0.2, 0), [0, 0.77, 0], { tint: i % 2 ? '#3a9a3e' : '#5aad48', turn: [0.35 * cos(i * 2.4), i, 0.35 * sin(i * 2.4)] }); for (const s of [-1, 1]) { ball(kit, 'china', 0.03, [s * 0.05, 0.56, 0.115], { tint: '#ffffff' }); ball(kit, 'dark', 0.014, [s * 0.047, 0.56, 0.139], { seg: 8 }); } kit.put('dark', new THREE.TorusGeometry(0.045, 0.006, 5, 12, PI).rotateZ(PI), [0, 0.5, 0.12]); });
  }
};
// The room itself: warm walls, a floor, a line of light over the glass
export function room(kit, id, W, tint, seed) {
  const T = 0.02, H = HIGH;
  kit.box('lit', W, H, T, [0, 0, -DEEP - T / 2], { edge: 0, uv: 'own', tint }); for (const s of [-1, 1]) kit.box('lit', T, H, DEEP, [s * (W / 2 + T / 2), 0, -DEEP / 2], { edge: 0, uv: 'own', tint: new THREE.Color(tint).multiplyScalar(0.8).getStyle() });
  kit.box('veneer', W, T, DEEP, [0, -T + 0.004, -DEEP / 2], { ...wooden('#a8825c'), edge: 0 }); kit.box('white', W, T, DEEP, [0, H, -DEEP / 2], { edge: 0 });
  for (const s of [-1, 0, 1]) kit.put('glow', new THREE.CircleGeometry(0.06, 16).rotateX(PI / 2), [s * W / 3.2, H - 0.004, -0.35], own);
  WINDOWS[id](kit, W, dice(90 + seed));
}

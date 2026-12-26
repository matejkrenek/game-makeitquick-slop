// What the merchant between two floors has: his counter behind bars and glass, and the wall with weapons behind it. Pieces as those in hospital-rooms.js, the room is planShop() in plan.js
// The weapons on the wall are their pictures from the loadout, ui/pictures/gear.webp, a new weapon hangs there when it is named in WALL. From the counter nobody can tell
import * as THREE from 'three';
import { CELLS } from '../../ui/pictures/gear.js';
import { lettering } from './hospital-signs.js';
import { HIGH, PIECES } from './plan.js';
import { bar } from './things.js';

const SHEET = [0, 1].map(k => Math.max(...Object.values(CELLS).map(c => c[k] + c[k + 2]))), WOOD = '#6a4a30', IRON = '#2f3638', { PI } = Math, grain = (tint = WOOD, o) => ({ tint, uv: 'grain', hit: 'wood', ...o });
// [picture, u, y, width of its cell in m]
const WALL = [['ak-47', -1.72, 2.3, 1.6], ['svd', 0, 2.38, 1.7], ['ssg10', 1.72, 2.3, 1.6], ['pump-shotgun', -1.68, 1.72, 1.6], ['mac-10', -0.35, 1.84, 0.85], ['desert-eagle', 0.55, 1.84, 0.72], ['r8-revolver', 1.35, 1.72, 0.74], ['glock-19', 2.1, 1.72, 0.7], ['m4', -1.94, 1.36, 1.15], ['muzzle-suppressor', -0.55, 1.3, 0.42], ['sight-micro', 0, 1.3, 0.34], ['sight-round', 0.5, 1.3, 0.34], ['rail-laser', 1.05, 1.28, 0.34], ['grip-vertical', 1.6, 1.28, 0.34], ['muzzle-compensator', -1.2, 1.28, 0.34], ['sight-ring', 2.1, 1.28, 0.34]];
// A picture of the loadout on a plane w m wide, for the material `wares`
export function wareOf(id, w) {
  const [x, y, sw, sh] = CELLS[id], g = new THREE.PlaneGeometry(w, w * sh / sw), uv = g.attributes.uv;
  for (let k = 0; k < 4; k++) uv.setXY(k, (x + uv.getX(k) * sw) / SHEET[0], 1 - (y + (1 - uv.getY(k)) * sh) / SHEET[1]);
  return g;
}
export function createWares() {
  const map = new THREE.TextureLoader().load(new URL('../../ui/pictures/gear.webp', import.meta.url).href);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ vertexColors: true, map, alphaTest: 0.4, roughness: 0.5, emissive: '#fff', emissiveMap: map, emissiveIntensity: 0.25 });
}
const carton = (kit, tint, w, h, d, at, turn = 0) => { kit.box('card', w, h, d, at, { tint, turn, edge: 0.005, hit: 'cardboard' }); kit.within(at, turn, () => kit.box('trim', w * 0.6, h * 0.45, 0.002, [0, h * 0.28, d / 2 + 0.001], { tint: '#d8cba6', edge: 0 })); };

export function armoury(kit, rnd) {
  const W = PIECES.armoury[0], back = -0.14;
  kit.box('trim', W, 1.72, 0.03, [0, 0.95, back], { tint: '#d9d4c2', edge: 0, hit: 'wood' });
  for (let i = 0; i < 6; i++) kit.box('trim', W, 0.008, 0.004, [0, 1.2 + i * 0.25, back + 0.016], { tint: '#a9a491', edge: 0 });
  for (const u of [-W / 2 + 0.03, 0, W / 2 - 0.03]) kit.box('steel', 0.05, 2.62, 0.05, [u, 0, back + 0.02], { tint: IRON });
  for (const [id, u, y, w] of WALL) {
    kit.put('wares', wareOf(id, w), [u, y, back + 0.075], { uv: 'own', turn: [0, 0, rnd.of(-0.02, 0.02)] });
    for (const s of [-1, 1]) bar(kit, 'steel', [u + s * w * 0.22, y - 0.03, back], [u + s * w * 0.22, y - 0.03, back + 0.07], 0.006, { tint: IRON, seg: 6 });
  }
  // A shelf with boxes of rounds under them
  kit.block('wood', W, 0.05, 0.32, [0, 0.9, 0], 'wood', grain()); kit.box('wood', W, 0.05, 0.32, [0, 0.42, 0], grain());
  for (const u of [-W / 2 + 0.03, -W / 4, 0, W / 4, W / 2 - 0.03]) kit.box('wood', 0.05, 0.9, 0.3, [u, 0, 0], grain());
  for (const y of [0.47, 0.95]) for (let u = -W / 2 + 0.2; u < W / 2 - 0.15;) { const w = rnd.of(0.12, 0.22), n = 1 + Math.floor(rnd() * (y > 0.9 ? 2 : 3)); if (rnd() < 0.8) for (let i = 0; i < n; i++) carton(kit, rnd.pick(['#7a3a26', '#3f5a48', '#8a7a4a', '#39495a']), w, 0.09, 0.14, [u + w / 2, y + i * 0.092, 0.02], rnd.of(-0.08, 0.08)); u += w + rnd.of(0.02, 0.1); }
}
// The counter from wall to wall: in the middle one sees and talks through thick glass, beside it are bars
export function stall(kit, rnd) {
  const W = PIECES.stall[0], M = 5, top = 1.02, end = 2.42;
  kit.block('wood', W, top - 0.06, 0.52, [0, 0, 0], 'wood', grain('#5a4030'));
  for (let u = -W / 2 + 0.3; u < W / 2; u += 0.6) kit.box('wood', 0.52, 0.74, 0.02, [u, 0.12, 0.265], grain(rnd.pick(['#6d4e36', '#64472f', '#755639'])));
  kit.block('wood', W, 0.06, 0.7, [0, top - 0.06, 0], 'wood', grain('#7d5a3a'));
  // Nobody gets over it
  kit.solid(W, HIGH - top, 0.12, [0, top, 0], 'metal', { shot: false, cases: true });
  kit.box('steel', W, 0.1, 0.12, [0, end, 0], { tint: IRON, hit: 'metal' }); kit.box('wood', W, HIGH - end - 0.1, 0.06, [0, end + 0.1, 0], grain('#4a3526'));
  for (const u of [-W / 2 + 0.04, -M / 2, -M / 6, M / 6, M / 2, W / 2 - 0.04]) kit.box('steel', 0.07, end - top, 0.1, [u, top, 0], { tint: IRON, hit: 'metal' });
  for (const s of [-1, 1]) for (let u = M / 2 + 0.14; u < W / 2 - 0.06; u += 0.13) bar(kit, 'steel', [s * u, top, 0], [s * u, end, 0], 0.011, { tint: '#4a5254', seg: 7, hit: 'metal' });
  // The glass ends over the counter, money and weapons go under it
  for (const u of [-M / 3, 0, M / 3]) { kit.box('pane', M / 3 - 0.07, end - top - 0.24, 0.03, [u, top + 0.24, 0], { edge: 0, uv: 'own' }); kit.box('steel', M / 3 - 0.07, 0.03, 0.06, [u, top + 0.22, 0], { tint: IRON }); }
  kit.shape(new THREE.BoxGeometry(M, end - top - 0.24, 0.04), [0, (top + end + 0.24) / 2, 0], 'tile');
  // Who he is, in light
  kit.box('steel', 2.3, 0.4, 0.05, [0, end + 0.13, 0.06], { tint: '#1f2425', edge: 0.01 }); kit.put('sign', lettering('MERCHANT', 0.33), [0, end + 0.33, 0.09], { uv: 'own', tint: '#ffcf7a' });
  for (const s of [-1, 1]) kit.box('tube2', 0.03, 0.34, 0.02, [s * 1.1, end + 0.16, 0.09], { edge: 0, uv: 'own' });
  // On the counter: a mat, a till, rounds that stand there and a lamp
  kit.box('rubber', 1.1, 0.008, 0.42, [0, top, 0.1], { tint: '#2f4a3c', edge: 0 });
  kit.within([-1.35, top, -0.12], 0.15, () => { kit.box('steel', 0.36, 0.13, 0.3, [0, 0, 0], { tint: '#6b7272', edge: 0.015 }); kit.box('steel', 0.3, 0.16, 0.12, [0, 0.12, -0.06], { tint: '#5a6162', edge: 0.015 }); for (let i = 0; i < 9; i++) kit.box('plastic', 0.035, 0.015, 0.03, [-0.07 + i % 3 * 0.07, 0.13, 0.04 + Math.floor(i / 3) * 0.035], { tint: '#d6d2c0', edge: 0 }); });
  for (let i = 0; i < 6; i++) carton(kit, rnd.pick(['#7a3a26', '#8a7a4a', '#39495a']), 0.15, 0.08, 0.11, [1.25 + (i % 3) * 0.17, top + Math.floor(i / 3) * 0.082, -0.14], rnd.of(-0.1, 0.1));
  for (let i = 0; i < 5; i++) kit.put('steel', new THREE.CylinderGeometry(0.006, 0.006, 0.045, 10), [0.72 + i * 0.03, top + 0.0225, 0.12 + (i % 2) * 0.02], { tint: '#c79a3a' });
  // What one stands on before it
  kit.box('rubber', 2.4, 0.012, 0.8, [0, 0, 0.8], { tint: '#3a2f28', edge: 0 });
}

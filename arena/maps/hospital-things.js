// Everything that stands in the hospital, drawn around its middle with the back to -z. PIECES in plan.js says how large each is, DRAW has the same names. Everything goes into a kit of duel/maps/large/kit.js
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { soft, upright } from '../../duel/maps/large/kit.js';
import { GOODS, fitting, lining, ware } from './hospital-pictures.js';
import { mark } from './hospital-surfaces.js';
import { HIGH, LIFT, SOUTH, T } from './plan.js';
import { bar, pipe, stands } from './things.js';

const { PI, sin, cos, abs, max, min, floor } = Math;
export const STEEL = '#c3cac7', FRAME = '#d8ddd6';
export const tube = (kit, points, r = 0.017, tint = STEEL, hit = 'metal') => kit.put('steel', pipe(points, r, 6), [0, 0, 0], { tint, hit });
export const legs = (kit, w, d, h, r = 0.02, tint = STEEL) => { for (const a of [-1, 1]) for (const b of [-1, 1]) kit.put('steel', new THREE.CylinderGeometry(r, r, h, 8), [a * w / 2, h / 2, b * d / 2], { tint, hit: 'metal' }); };
export const wheels = (kit, w, d) => { for (const a of [-1, 1]) for (const b of [-1, 1]) kit.put('rubber', new THREE.CylinderGeometry(0.06, 0.06, 0.03, 12).rotateZ(PI / 2), [a * w / 2, 0.06, b * d / 2], { tint: '#1c1e1f' }); };
// ---- Finer shapes, for things one stands right in front of
// A line [[x, y, z], ...] with round corners, r = how far from a corner it begins to turn
export function bend(points, r = 0.04, n = 4) {
  const p = points.map(q => new THREE.Vector3(...q)), out = [p[0]];
  for (let i = 1; i < p.length - 1; i++) { const a = p[i - 1].clone().sub(p[i]), b = p[i + 1].clone().sub(p[i]), d = Math.min(r, a.length() * 0.48, b.length() * 0.48), from = a.setLength(d).add(p[i]), to = b.setLength(d).add(p[i]); for (let k = 0; k <= n; k++) { const t = k / n; out.push(from.clone().multiplyScalar((1 - t) ** 2).addScaledVector(p[i], 2 * t * (1 - t)).addScaledVector(to, t * t)); } }
  return [...out, p.at(-1)];
}
export const ring = (r, seg = 10) => Array.from({ length: seg }, (_, i) => [r * cos(i * 2 * PI / seg), r * sin(i * 2 * PI / seg)]);
// Corners of a rectangle w x h, cut round by r
export const rounded = (w, h, r, n = 3) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([a, b], q) => Array.from({ length: n + 1 }, (_, i) => { const t = (q + i / n) * PI / 2; return [a * (w / 2 - r) + r * cos(t), b * (h / 2 - r) + r * sin(t)]; }));
// A closed shape: `section` [[across, up], ...] drawn along `points` (vectors). size(i, n) = how large it is there
export function sweep(points, section, { up = [0, 1, 0], size = () => 1 } = {}) {
  const n = points.length, m = section.length, pos = [], index = [], N = new THREE.Vector3(...up), dir = i => points[Math.min(n - 1, i + 1)].clone().sub(points[Math.max(0, i - 1)]).normalize();
  if (abs(N.dot(dir(0))) > 0.95) N.set(0, 0, 1);
  points.forEach((p, i) => { const t = dir(i), k = size(i, n); N.addScaledVector(t, -N.dot(t)).normalize(); const B = t.clone().cross(N); for (const [u, v] of section) pos.push(...p.clone().addScaledVector(B, u * k).addScaledVector(N, v * k).toArray()); });
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; index.push(a, a + m, b, b, a + m, b + m); }
  // Ends have corners of their own, so they stay flat
  for (const [i, turn] of [[0, 0], [n - 1, 1]]) { const c = pos.length / 3; pos.push(...points[i].toArray(), ...pos.slice(i * m * 3, (i + 1) * m * 3)); for (let j = 0; j < m; j++) { const a = c + 1 + j, b = c + 1 + (j + 1) % m; index.push(c, turn ? b : a, turn ? a : b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}
export const rod = (kit, points, r = 0.012, { r: turn = 0.045, seg = 10, name = 'steel', n = 4, ...o } = {}) => kit.put(name, sweep(bend(points, turn, n), ring(r, seg)), [0, 0, 0], { tint: STEEL, ...o });
// A moulded sheet w x h, d thick, with round corners r and holes [x, y, w, h], around its middle and facing z. Made once for the page
const moulds = new Map();
export function mould(w, h, d, { r = 0.04, holes = [], soft: cut = 0.006, n = 5 } = {}) {
  const key = JSON.stringify([w, h, d, r, holes, cut, n]);
  if (!moulds.has(key)) {
    const e = cut * 0.999, line = (what, a, b, c, q, x = 0, y = 0) => { what.setFromPoints(rounded(a, b, q, n).map(([u, v]) => new THREE.Vector2(u + x, v + y))); what.closePath(); return what; };
    const shape = line(new THREE.Shape(), w - 2 * e, h - 2 * e, 0, Math.max(0.002, r - e)); for (const [x, y, a, b] of holes) shape.holes.push(line(new THREE.Path(), a + 2 * e, b + 2 * e, 0, Math.min(a, b) * 0.49 + e, x, y));
    moulds.set(key, toCreasedNormals(new THREE.ExtrudeGeometry(shape, { depth: d - 2 * cut, bevelEnabled: true, bevelSize: cut, bevelThickness: cut, bevelSegments: n > 3 ? 2 : 1, curveSegments: n }).translate(0, 0, cut - d / 2), 0.7));
  }
  return moulds.get(key);
}
// A wheel around x, r large and w wide, with a round tread
export const tyre = (r, w, seg = 18) => new THREE.LatheGeometry([[r * 0.55, -w / 2], [r * 0.9, -w / 2], [r, -w * 0.22], [r, w * 0.22], [r * 0.9, w / 2], [r * 0.55, w / 2]].map(([a, b]) => new THREE.Vector2(a, b)), seg).rotateZ(-PI / 2);
// The head of the bed looks to -z
export function bed(kit, rnd, { sheet = true } = {}) {
  const o = { tint: FRAME, hit: 'metal' };
  legs(kit, 0.82, 1.9, 0.5, 0.022, FRAME); wheels(kit, 0.82, 1.9);
  for (const s of [-1, 1]) kit.box('steel', 0.05, 0.07, 2.0, [s * 0.44, 0.42, 0], o); kit.box('steel', 0.88, 0.04, 1.96, [0, 0.44, 0], { tint: '#8b9390' });
  for (const [z, h] of [[-1.0, 1.08], [1.0, 0.86]]) { tube(kit, [[-0.44, 0.2, z], [-0.44, h - 0.06, z], [-0.38, h, z], [0.38, h, z], [0.44, h - 0.06, z], [0.44, 0.2, z]], 0.02, FRAME); for (const u of [-0.22, 0, 0.22]) kit.put('steel', new THREE.CylinderGeometry(0.01, 0.01, h - 0.45, 6), [u, (h + 0.45) / 2, z], o); }
  kit.box('cloth', 0.86, 0.15, 1.9, [0, 0.48, 0], { tint: '#b7b7a5', edge: 0.04, hit: 'cloth' }); kit.box('cloth', 0.56, 0.1, 0.34, [rnd.of(-0.08, 0.08), 0.63, -0.72], { tint: '#d3d3c6', edge: 0.045, turn: rnd.of(-0.2, 0.2) });
  if (sheet) { const g = new THREE.PlaneGeometry(1.04, 1.2, 14, 14).rotateX(-PI / 2), p = g.attributes.position, k = rnd() * 9; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.672 + 0.02 * sin(x * 13 + z * 7 + k) + 0.014 * sin(z * 19 + k) - 0.55 * max(0, abs(x) - 0.42)); } g.computeVertexNormals(); kit.put('cloth', g, [0, 0, 0.35], { tint: rnd.pick(['#8fae9f', '#9fb1bd', '#c3c1ae']) }); }
  stands(kit, 0.94, 0.66, 2.06, [0, 0, 0], 'cloth');
}
export function gurney(kit) {
  legs(kit, 0.5, 1.4, 0.75); wheels(kit, 0.5, 1.4);
  kit.box('steel', 0.62, 0.05, 1.95, [0, 0.72, 0], { tint: STEEL, hit: 'metal' }); kit.box('leather', 0.58, 0.09, 1.9, [0, 0.77, 0], { tint: '#28323a', edge: 0.03, hit: 'cloth' });
  for (const s of [-1, 1]) tube(kit, [[s * 0.33, 0.74, -0.6], [s * 0.33, 0.98, -0.55], [s * 0.33, 0.98, 0.35], [s * 0.33, 0.74, 0.4]], 0.012);
  for (const s of [-1, 1]) bar(kit, 'steel', [s * 0.25, 0.2, -0.7], [s * 0.25, 0.7, 0.7], 0.014, { tint: STEEL, hit: 'metal' });
  stands(kit, 0.68, 0.9, 1.98, [0, 0, 0], 'metal');
}
export function drip(kit) { for (let i = 0; i < 5; i++) { const a = i * 2 * PI / 5; bar(kit, 'steel', [0, 0.1, 0], [cos(a) * 0.26, 0.04, sin(a) * 0.26], 0.012, { tint: STEEL }); } kit.put('steel', new THREE.CylinderGeometry(0.012, 0.012, 1.85, 8), [0, 1.02, 0], { tint: STEEL, hit: 'metal' }); kit.box('steel', 0.34, 0.015, 0.015, [0, 1.94, 0], { tint: STEEL }); kit.box('plastic', 0.12, 0.2, 0.035, [0.13, 1.68, 0], { edge: 0.015, tint: '#cfd8d2' }); kit.put('plastic', pipe([[0.13, 1.68, 0], [0.16, 1.2, 0.04], [0.04, 0.95, 0.1]], 0.004, 4), [0, 0, 0], { tint: '#cfd8d2' }); }
// A curtain on a rail along x
export function curtain(kit, w, tint) {
  const n = 40, g = new THREE.PlaneGeometry(w, 1.75, n, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.045 * sin(p.getX(i) * 31) + 0.015 * sin(p.getX(i) * 11)); g.computeVertexNormals();
  kit.put('cloth', g, [0, 1.23, 0], { tint }); kit.shape(new THREE.BoxGeometry(w, 1.75, 0.05), [0, 1.23, 0], 'cloth');
  for (const s of [-1, 1]) kit.put('steel', new THREE.CylinderGeometry(0.018, 0.018, 2.12, 8), [s * (w / 2 + 0.04), 1.06, 0], { tint: STEEL, hit: 'metal' }); kit.put('steel', new THREE.CylinderGeometry(0.014, 0.014, w + 0.1, 8).rotateZ(PI / 2), [0, 2.12, 0], { tint: STEEL });
  kit.solid(w + 0.1, 2.1, 0.12, [0, 0, 0], 'cloth', { shot: false });
}
export function locker(kit, w, h, d, tint = '#8fa09a', doors = 2) {
  kit.block('steel', w, h, d, [0, 0, 0], 'metal', { tint, edge: 0.012 });
  for (let i = 0; i < doors; i++) { const u = -w / 2 + (i + 0.5) * w / doors; kit.box('steel', w / doors - 0.03, h - 0.1, 0.012, [u, 0.05, d / 2 + 0.004], { tint, edge: 0.004 }); kit.box('steel', 0.02, 0.12, 0.02, [u + w / doors * 0.35, h * 0.52, d / 2 + 0.02], { tint: '#e0e4e0', edge: 0 }); }
}
// It folds: two slings between two frames of tubes and a cross under the seat. Whoever sits in it looks to +z
function wheelchair(kit, rnd) {
  const skin = rnd.pick(['#20262a', '#1f2d40', '#46201f']), frame = { tint: rnd.pick(['#c3cac7', '#c3cac7', '#5f7686']), hit: 'metal' }, chrome = { tint: '#e4e9e6' }, black = { tint: '#17191a', hit: 'rubber' }, dark = { tint: '#2a2f31' }, X = 0.225, HUB = 0.305, up = rnd() < 0.4 ? rnd.pick([-1, 1]) : 0;
  const disc = (name, r, w, at, o, seg = 14) => kit.put(name, new THREE.CylinderGeometry(r, r, w, seg).rotateZ(PI / 2), at, o), across = (y, z, bulge, n = 7) => Array.from({ length: n }, (_, i) => { const u = i / (n - 1) * 2 - 1, k = 1 - u * u; return new THREE.Vector3(u * (X - 0.006), y + (bulge[0] ?? 0) * k, z + (bulge[1] ?? 0) * k); });
  kit.within([0, 0, -0.035], 0, () => {
    for (const s of [-1, 1]) {
      const x = s * X, w = s * 0.274, z = -0.12;
      // The large wheel: a tyre, a rim, crossed spokes, a hub and a ring for the hands
      kit.put('rubber', new THREE.TorusGeometry(0.288, 0.017, 7, 36).rotateY(PI / 2), [w, HUB, z], black);
      kit.put('steel', new THREE.TorusGeometry(0.269, 0.009, 5, 36).rotateY(PI / 2), [w, HUB, z], { ...chrome, hit: 'metal' });
      kit.put('steel', new THREE.TorusGeometry(0.247, 0.0075, 5, 32).rotateY(PI / 2), [w + s * 0.036, HUB, z], chrome);
      const at = (a, r, u) => [w + u, HUB + r * sin(a), z + r * cos(a)], turn = rnd() * 2;
      for (let i = 0; i < 20; i++) { const a = turn + i * PI / 10, side = i % 2 ? 0.02 : -0.02; bar(kit, 'steel', at(a + (i % 4 < 2 ? 0.9 : -0.9), 0.024, side), at(a, 0.266, 0), 0.0016, { ...chrome, seg: 3 }); }
      for (let i = 0; i < 6; i++) { const a = turn + i * PI / 3; bar(kit, 'steel', at(a, 0.266, 0), at(a, 0.248, s * 0.036), 0.004, { ...chrome, seg: 5 }); }
      disc('steel', 0.027, 0.006, [w - 0.02, HUB, z], chrome); disc('steel', 0.027, 0.006, [w + 0.02, HUB, z], chrome); disc('steel', 0.015, 0.075, [w - s * 0.008, HUB, z], { tint: '#8b9390' }); disc('plastic', 0.018, 0.012, [w + s * 0.032, HUB, z], dark);
      // The frame: the post with a handle, the rail of the seat that goes down to the feet, the lower rail, the arm
      rod(kit, [[x, 0.14, -0.2], [x, 0.9, -0.265], [x, 0.915, -0.39]], 0.0125, { ...frame, r: 0.05, n: 5 });
      kit.put('rubber', sweep(Array.from({ length: 10 }, (_, i) => new THREE.Vector3(x, 0.9025 + i * 0.0012, -0.3 - i * 0.0105)), ring(0.018, 10), { size: i => i === 9 ? 0.8 : i % 2 ? 0.9 : 1 }), [0, 0, 0], black);
      rod(kit, [[x, 0.465, -0.225], [x, 0.465, 0.24], [x, 0.13, 0.375]], 0.0125, { ...frame, r: 0.07, n: 6 });
      rod(kit, [[x, 0.2, -0.2], [x, 0.2, 0.18], [x, 0.462, 0.18]], 0.0115, { ...frame, r: 0.05 });
      rod(kit, [[x, 0.66, -0.245], [x, 0.685, -0.2], [x, 0.685, 0.1], [x, 0.47, 0.13]], 0.011, { ...frame, r: 0.05 });
      kit.put('leather', sweep([-0.19, -0.18, 0.06, 0.07].map(v => new THREE.Vector3(x, 0.71, v)), rounded(0.052, 0.034, 0.014), { size: i => i % 3 ? 1 : 0.78 }), [0, 0, 0], { tint: skin, hit: 'cloth' });
      kit.put('plastic', mould(0.29, 0.17, 0.007, { r: 0.03, soft: 0.002, n: 4 }), [x + s * 0.006, 0.582, -0.05], { turn: [0, PI / 2, 0], ...dark });
      for (const [y, v] of [[0.465, -0.222], [0.2, -0.205], [0.465, 0.18], [0.2, 0.17], [0.68, -0.246]]) disc('steel', 0.017, 0.031, [x, y, v], { tint: '#7d8886' }, 10);   // where tubes are joined
      kit.put('steel', mould(0.075, 0.15, 0.012, { r: 0.02, soft: 0.002, n: 3 }), [x + s * 0.014, 0.29, -0.155], { turn: [0, PI / 2, 0], tint: '#7d8886' });
      // The brake: a clamp, a lever and its grip
      kit.put('steel', mould(0.05, 0.04, 0.014, { r: 0.01, soft: 0.002, n: 2 }), [x + s * 0.02, 0.45, 0.14], { turn: [0, PI / 2, 0], tint: '#7d8886' }); rod(kit, [[x + s * 0.026, 0.44, 0.14], [x + s * 0.03, 0.52, 0.17], [x + s * 0.03, 0.585, 0.165]], 0.006, { ...chrome, seg: 7 }); rod(kit, [[x + s * 0.03, 0.56, 0.166], [x + s * 0.03, 0.605, 0.164]], 0.011, { ...black, name: 'rubber', seg: 8 }); rod(kit, [[x + s * 0.02, 0.44, 0.135], [x + s * 0.062, 0.435, 0.128]], 0.007, { ...chrome, seg: 6 });
      // The small wheel in its fork turns where it wants
      kit.within([x, 0, 0.185], rnd.of(-0.7, 0.7), () => { kit.put('steel', new THREE.CylinderGeometry(0.015, 0.015, 0.07, 10), [0, 0.2, 0], { tint: '#7d8886' }); kit.put('steel', mould(0.05, 0.045, 0.014, { r: 0.012, soft: 0.003, n: 3 }), [0, 0.163, -0.012], { turn: [PI / 2, 0, 0], ...frame }); for (const q of [-1, 1]) kit.put('steel', mould(0.026, 0.11, 0.005, { r: 0.012, soft: 0.001, n: 3 }), [q * 0.02, 0.118, -0.024], { turn: [0, PI / 2, 0.22], ...frame }); kit.put('rubber', tyre(0.074, 0.026, 18), [0, 0.074, -0.036], black); disc('plastic', 0.043, 0.02, [0, 0.074, -0.036], { tint: '#8b9390' }); disc('steel', 0.008, 0.05, [0, 0.074, -0.036], chrome, 8); });
      // A plate for the foot, somebody may have folded one up, and a strap behind the heel
      kit.within([x, 0.118, 0.378], 0, () => { const folded = up === s; kit.put('plastic', mould(0.15, 0.17, 0.014, { r: 0.022, soft: 0.004, n: 4 }), folded ? [-s * 0.03, 0.085, 0.01] : [-s * 0.085, 0, 0.015], { turn: folded ? [0, PI / 2 - s * 0.1, 0] : [PI / 2 - 0.14, 0, 0], ...dark, hit: 'metal' }); if (!folded) for (let i = 0; i < 4; i++) kit.put('rubber', new THREE.BoxGeometry(0.11, 0.004, 0.008), [-s * 0.085, 0.0105 - (i - 1.5) * 0.004, 0.015 + (i - 1.5) * 0.034], { turn: [0.14, 0, 0], tint: '#17191a' }); rod(kit, [[0, -0.004, -0.07], [0, -0.004, 0.08]], 0.009, { ...frame, seg: 8 }); if (!folded) kit.put('leather', sweep(bend([[-s * 0.015, 0.03, -0.055], [-s * 0.05, 0.04, -0.085], [-s * 0.12, 0.04, -0.085], [-s * 0.155, 0.01, -0.04]], 0.04, 3), rounded(0.003, 0.028, 0.0014, 1)), [0, 0, 0], { tint: skin }); });
      // Its cross under the seat
      for (const v of [-0.1, 0.1]) bar(kit, 'steel', [-x, 0.215, v + s * 0.012], [x, 0.445, v + s * 0.012], 0.0095, { ...frame, seg: 8 });
    }
    for (const v of [-0.1, 0.1]) kit.put('steel', new THREE.CylinderGeometry(0.014, 0.014, 0.046, 10).rotateX(PI / 2), [0, 0.33, v], { tint: '#7d8886' });
    // The slings give way in the middle
    kit.put('leather', sweep(across(0.482, 0, [-0.028]), rounded(0.42, 0.026, 0.011)), [0, 0, 0], { tint: skin, hit: 'cloth' }); for (const v of [-0.19, 0.19]) kit.put('leather', sweep(across(0.4955, v, [-0.028]), ring(0.0045, 5)), [0, 0, 0], { tint: skin });
    kit.within([0, 0.68, -0.243], 0, () => { const turn = [-0.086, 0, 0]; kit.put('leather', sweep(across(0, 0, [0, -0.035]), rounded(0.024, 0.41, 0.01)), [0, 0, 0], { turn, tint: skin, hit: 'cloth' }); for (const y of [-0.19, -0.065, 0.065, 0.19]) kit.put('leather', sweep(across(y, 0.0125, [0, -0.035]), ring(0.0035, 5)), [0, 0, 0], { turn, tint: skin }); kit.put('leather', mould(0.3, 0.2, 0.012, { r: 0.02, n: 3 }), [0, -0.06, -0.046], { turn, tint: skin }); });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) kit.put('steel', new THREE.CylinderGeometry(0.007, 0.007, 0.005, 8), [s * (X - 0.01), 0.4965, -0.15 + i * 0.1], chrome);
  });
  stands(kit, 0.62, 0.72, 0.9, [0, 0, 0], 'metal');
}
function table(kit, w, d, h = 0.76, tint = '#cfd3ca') { kit.box('plastic', w, 0.035, d, [0, h - 0.035, 0], { tint, hit: 'wood' }); legs(kit, w - 0.12, d - 0.12, h - 0.035, 0.018); stands(kit, w, h, d, [0, 0, 0], 'wood'); }
export function stool(kit) { kit.box('plastic', 0.4, 0.03, 0.4, [0, 0.44, 0], { tint: '#b3693c', edge: 0.012 }); kit.put('plastic', new THREE.BoxGeometry(0.4, 0.34, 0.025), [0, 0.68, 0.2], { turn: [0.12, 0, 0], tint: '#b3693c' }); legs(kit, 0.34, 0.34, 0.44, 0.012); }
// A row of chairs that are joined, their backs to -z
function chairs(kit, n) { const w = n * 0.56; kit.box('steel', w, 0.05, 0.06, [0, 0.36, 0], { tint: '#5a6361', hit: 'metal' }); for (const s of [-1, 1]) { kit.box('steel', 0.05, 0.36, 0.06, [s * (w / 2 - 0.3), 0, 0], { tint: '#5a6361', hit: 'metal' }); kit.box('steel', 0.05, 0.04, 0.5, [s * (w / 2 - 0.3), 0, 0], { tint: '#5a6361' }); } for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * 0.56; kit.box('plastic', 0.48, 0.05, 0.44, [x, 0.41, 0.04], { tint: '#3f6e7c', edge: 0.02, hit: 'wood' }); kit.put('plastic', new THREE.BoxGeometry(0.48, 0.42, 0.035), [x, 0.68, -0.2], { turn: [-0.14, 0, 0], tint: '#3f6e7c', hit: 'wood' }); } stands(kit, w, 0.46, 0.5, [0, 0, 0.02], 'wood'); stands(kit, w, 0.42, 0.14, [0, 0.46, -0.2], 'wood'); }
export function basin(kit) { kit.box('white2', 0.55, 0.16, 0.42, [0, 0.74, 0.2], { edge: 0.04, hit: 'tile' }); kit.box('dark', 0.4, 0.005, 0.27, [0, 0.9, 0.22], { edge: 0 }); tube(kit, [[0, 0.9, 0.04], [0, 1.1, 0.05], [0, 1.12, 0.18]], 0.012); kit.box('mirror', 0.5, 0.7, 0.012, [0, 1.35, 0.008], { edge: 0, uv: 'own' }); }
function plant(kit) { kit.put('plastic', upright([[0, 0], [0, 0.2], [0.5, 0.28], [0.5, 0.24], [0.44, 0]], 20), [0, 0, 0], { tint: '#77847d', hit: 'tile' }); stands(kit, 0.5, 0.5, 0.5, [0, 0, 0], 'tile'); for (let i = 0; i < 9; i++) { const a = i * 2.4; kit.put('bark', pipe([[0, 0.4, 0], [cos(a) * 0.12, 0.9, sin(a) * 0.12], [cos(a) * 0.4, 1.1 + (i % 4) * 0.13, sin(a) * 0.4]], 0.009, 5), [0, 0, 0], { uv: 'own' }); } }
// Somebody under a sheet, along z. under() = how high the sheet lies x to the side and v from the middle, the head at -0.75
export const under = (x, v) => { const u = x / 0.3, w = v < -0.62 ? 0.42 : v < -0.45 ? 0.6 : v < 0.1 ? 0.95 : 0.7, high = v < -0.62 ? 0.21 * Math.sqrt(max(0, 1 - ((v + 0.75) / 0.17) ** 2)) : v > 0.72 ? 0.2 : 0.22 - 0.08 * soft(-0.1, 0.6, v); return max(0.012, high * Math.sqrt(max(0, 1 - (u / w) ** 2)) * Math.sqrt(max(0, 1 - (v / 0.93) ** 10))) + 0.006 * sin(v * 23 + u * 5); };
export function body(kit, [x, y, z]) { const g = new THREE.PlaneGeometry(0.74, 1.86, 18, 36).rotateX(-PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, under(p.getX(i), p.getZ(i))); g.computeVertexNormals(); kit.put('cloth', g, [x, y, z], { tint: '#c4c8bd' }); kit.shape(new THREE.BoxGeometry(0.42, 0.17, 1.6), [x, y + 0.085, z], 'cloth'); }
// A bag with somebody in it. k = any number, no two lie the same
export function bag(kit, k, tint = '#2b3431') {
  const g = new THREE.PlaneGeometry(0.8, 2.04, 22, 44).rotateX(-PI / 2), p = g.attributes.position;
  // A head, a chest and feet under it, folds across and a flat hem around
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 0.36, v = p.getZ(i) / 0.96, side = max(0, 1 - u * u), end = max(0, 1 - v ** 6), high = 0.17 + 0.05 * Math.exp(-(((v + 0.76) / 0.13) ** 2)) + 0.07 * Math.exp(-(((v + 0.28) / 0.3) ** 2)) + 0.05 * Math.exp(-(((v - 0.82) / 0.1) ** 2)); p.setY(i, 0.012 + high * side ** 0.55 * end ** 0.5 + 0.011 * side * (sin(v * 31 + u * 4 + k) + sin(v * 17 - u * 7 + k * 2))); }
  g.computeVertexNormals(); kit.put('leather', g, [0, 0, 0], { tint, hit: 'cloth' });
  const zip = Array.from({ length: 15 }, (_, i) => { const v = -0.9 + i * 0.125; return [0.05 * sin(v * 3), 0.03 + (0.17 + 0.05 * Math.exp(-(((v + 0.76) / 0.13) ** 2)) + 0.07 * Math.exp(-(((v + 0.28) / 0.3) ** 2)) + 0.05 * Math.exp(-(((v - 0.82) / 0.1) ** 2))) * max(0, 1 - v ** 6) ** 0.5, v * 0.96]; });
  kit.put('steel', pipe(zip, 0.007, 5), [0, 0, 0], { tint: '#b9a24a' });
}
export const cupboard = (kit, w, tint = '#92a59e') => { kit.block('steel', w, 0.85, 0.57, [0, 0, 0], 'metal', { tint }); kit.box('dark', w + 0.06, 0.04, 0.63, [0, 0.85, 0]); for (let i = 0, n = Math.round(w / 0.45); i < n; i++) kit.box('steel', 0.12, 0.015, 0.02, [-w / 2 + (i + 0.5) * w / n, 0.7, 0.295], { tint: '#e0e4e0', edge: 0 }); };
export const monitor = (kit, x, y, z, turn = 0) => kit.within([x, y, z], turn, () => { kit.box('steel', 0.46, 0.34, 0.04, [0, 0.1, 0], { tint: '#2a2f30' }); kit.box('steel', 0.05, 0.12, 0.05, [0, 0, 0], { tint: '#2a2f30' }); kit.box('screen', 0.42, 0.29, 0.01, [0, 0.125, 0.021], { edge: 0, uv: 'own' }); });
export const bottle = (kit, rnd, at) => { const h = rnd.of(0.09, 0.2), r = rnd.of(0.025, 0.045); kit.put('glass', upright([[0, 0], [0, r], [h * 0.65, r], [h * 0.8, r * 0.4], [h, r * 0.4], [h, 0]], 10, 0.002), at, { tint: rnd.pick(['#4a2a12', '#7c8f86', '#2f6b52', '#b7a44a']) }); };
function shelf(kit, rnd, w, small) {
  for (const a of [-1, 1]) for (const b of [-1, 1]) kit.box('steel', 0.045, 2.1, 0.045, [a * (w / 2 - 0.025), 0, b * 0.25], { tint: '#6f7c86', edge: 0, hit: 'metal' });
  for (const y of [0.14, 0.76, 1.38, 2.0]) {
    kit.box('steel', w, 0.03, 0.55, [0, y, 0], { tint: '#8d99a1', edge: 0, hit: 'metal' });
    if (y > 1.9) continue;
    if (small) { for (let u = -w / 2 + 0.15; u < w / 2 - 0.1; u += 0.2) if (rnd() < 0.66) { if (rnd() < 0.6) bottle(kit, rnd, [u, y + 0.03, rnd.of(-0.12, 0.12)]); else kit.box('card', rnd.of(0.1, 0.17), rnd.of(0.08, 0.2), 0.2, [u, y + 0.03, rnd.of(-0.1, 0.1)], { turn: rnd.of(-0.2, 0.2), tint: rnd.pick(['#c9d4d2', '#a8c0c9', '#c7a59a']), hit: 'cardboard' }); } } else for (let u = -w / 2 + 0.3; u < w / 2 - 0.2; u += 0.56) if (rnd() < 0.75) { const h = rnd.of(0.22, 0.46); kit.box(rnd() < 0.7 ? 'card' : 'plastic', rnd.of(0.36, 0.5), h, 0.42, [u, y + 0.03, rnd.of(-0.04, 0.04)], { turn: rnd.of(-0.08, 0.08), tint: rnd.pick(['#a78a63', '#b89a70', '#8c7350']), hit: 'cardboard' }); }
  }
  stands(kit, w, 2.1, 0.57, [0, 0, 0], 'metal');
}
// Goods behind glass, each kind in a wire that turns it out. Somebody has bought most of it already
function vending(kit, rnd) {
  const tint = rnd.pick(['#8f2a22', '#27566e']), X = -0.1, W = 0.6, Y0 = 0.5, H = 1.18, FRONT = 0.388, BACK = 0.07, D = FRONT - BACK, put = (g, at, o) => kit.put('goods', g, at, { uv: 'own', ...o });
  const front = new THREE.Shape(), hole = (x0, y0, x1, y1) => { const p = new THREE.Path(); p.moveTo(x0, y0); p.lineTo(x0, y1); p.lineTo(x1, y1); p.lineTo(x1, y0); p.closePath(); front.holes.push(p); };
  front.moveTo(-0.43, 0.01); front.lineTo(0.43, 0.01); front.lineTo(0.43, 1.84); front.lineTo(-0.43, 1.84); front.closePath(); hole(X - W / 2 - 0.016, Y0 - 0.016, X + W / 2 + 0.016, Y0 + H + 0.016); hole(X - 0.23, 0.17, X + 0.23, 0.37);
  kit.box('steel', 0.88, 1.85, 0.46, [0, 0, -0.16], { tint, edge: 0.01 }); kit.put('steel', new THREE.ExtrudeGeometry(front, { depth: D - 0.01, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 }), [0, 0, BACK], { tint });
  kit.solid(0.88, 1.85, 0.78, [0, 0, 0], 'metal');
  // Inside: white walls, a lamp behind the upper edge
  put(lining(new THREE.PlaneGeometry(W, H), 0.62), [X, Y0 + H / 2, BACK + 0.003], { tint: '#aab0ac' });
  for (const s of [-1, 1]) put(lining(new THREE.PlaneGeometry(D, H).rotateY(-s * PI / 2), 1.3), [X + s * W / 2, Y0 + H / 2, BACK + D / 2], { tint: '#aab0ac' });
  put(lining(new THREE.PlaneGeometry(W, D).rotateX(-PI / 2), 0.6), [X, Y0, BACK + D / 2], { tint: '#6a706c' }); kit.box('glow', W - 0.04, 0.018, 0.02, [X, Y0 + H - 0.02, FRONT - 0.03], { edge: 0, uv: 'own' });
  // From the top: [height of the shelf over the window's bottom, its kinds, how many in a row]
  for (const [y, kinds, n] of [[0.94, [0, 1, 2, 3], 4], [0.71, [3, 2, 0, 1], 4], [0.525, [4, 5, 6], 8], [0.35, [7, 8, 9], 6], [0.09, [10, 11, 12, 13, 14], 7]]) {
    const step = W / n, drinks = n === 7, deep = drinks ? 0.075 : n === 4 ? 0.09 : 0.07;
    put(lining(new THREE.BoxGeometry(W, 0.008, D - 0.05), 0.8), [X, Y0 + y - 0.004, BACK + (D - 0.05) / 2], { tint: '#b9c0bc' });
    put(fitting('strip', W, 0.026), [X, Y0 + y - 0.006, FRONT - 0.047]);
    let kind = 0;
    for (let i = 0; i < n; i++) {
      // Two wires next to each other often have the same
      if (!i || rnd() < 0.72) kind = kinds[floor(rnd() * kinds.length)];
      const x = X - W / 2 + (i + 0.5) * step, left = rnd() < 0.18 ? 0 : 1 + floor(rnd() * 3), first = FRONT - 0.085, { w, h } = GOODS[kind];
      put(fitting('price' + kind % 4, 0.043, 0.025), [x, Y0 + y - 0.006, FRONT - 0.046]);
      for (let k = 0; k < left; k++) put(ware(kind, 1 - k * 0.26, rnd() * 9), [x + rnd.of(-0.003, 0.003), Y0 + y + 0.002, first - k * deep], { turn: [n === 4 ? rnd.of(-0.09, 0.02) : 0, rnd.of(-0.1, 0.1), rnd.of(-0.03, 0.03)] });
      if (drinks) { put(lining(new THREE.BoxGeometry(0.003, 0.05, D - 0.06), 0.8), [x + step / 2, Y0 + y + 0.025, BACK + (D - 0.05) / 2], { tint: '#8d9592' }); continue; }
      const r = min(step * 0.42, 0.045), turns = D / 0.07, from = first + 0.03;
      put(lining(pipe(Array.from({ length: 34 }, (_, q) => { const a = q / 33 * turns * 2 * PI - PI / 2; return [x + r * cos(a), Y0 + y + r + 0.006 + r * sin(a), from - q / 33 * (from - BACK - 0.01)]; }), 0.0026, 3, 40), 1.1), [0, 0, 0], { tint: '#9fa6a3' });
    }
  }
  // One bag did not fall all the way, it leans on the glass
  if (rnd() < 0.5) put(ware(floor(rnd() * 4), 0.9, 3), [X + rnd.of(-0.16, 0.16), Y0 + 0.36, FRONT - 0.045], { turn: [0.12, 0, rnd.of(0.5, 1) * rnd.pick([-1, 1])] });
  kit.box('pane', W + 0.02, H + 0.02, 0.004, [X, Y0 - 0.01, FRONT - 0.012], { edge: 0 });
  put(fitting('name', 0.5, 0.117), [X, 1.762, 0.3985], { tint: '#9a9a9a' }); put(fitting('keys', 0.13, 0.264), [0.32, 1.3, 0.3985], { tint: '#a8a8a8' }); put(fitting('coin', 0.13, 0.3), [0.32, 0.98, 0.3985], { tint: '#8a8a8a' });
  // Where it falls out: a flap that is pushed in, sometimes there is something behind it
  kit.box('dark', 0.47, 0.21, 0.004, [X, 0.165, BACK + 0.004], { edge: 0 }); kit.box('dark', 0.47, 0.004, D - 0.012, [X, 0.179, BACK + D / 2 - 0.006], { edge: 0 }); kit.put('steel', new THREE.BoxGeometry(0.455, 0.1, 0.006), [X, 0.318, FRONT - 0.025], { turn: [0.25, 0, 0], tint: '#3a4042' });
  if (rnd() < 0.4) put(ware(rnd.pick([4, 5, 9, 12]), 0.55, 1), [X + rnd.of(0, 0.12), 0.19, FRONT - 0.06], { turn: [-0.9, 0, 1.4] });
}
// Drawers for the dead, out = one of them is pulled out
function drawers(kit, rnd, out) {
  const n = 4, w = n * 0.82, z = out ? -0.83 : 0, open = out ? rnd.pick([1, 2]) : -1;
  kit.block('steel', w, 2.25, 0.78, [0, 0, z], 'metal', { tint: '#a5b1ae', edge: 0.01 });
  for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) {
    const u = -w / 2 + (i + 0.5) * 0.82, y = 0.1 + j * 0.71;
    if (open === i && j === 0) { kit.box('dark', 0.7, 0.58, 0.01, [u, y, z + 0.392], { edge: 0 }); kit.box('steel', 0.62, 0.06, 1.66, [u, y + 0.3, z + 1.2], { tint: STEEL, hit: 'metal' }); body(kit, [u, y + 0.36, z + 1.12]); stands(kit, 0.62, 0.72, 1.66, [u, 0, z + 1.2], 'metal'); continue; }
    kit.box('steel', 0.76, 0.64, 0.03, [u, y, z + 0.4], { tint: '#c0cac7', edge: 0.012 }); kit.box('steel', 0.2, 0.03, 0.05, [u, y + 0.4, z + 0.43], { tint: '#6b7674' });
  }
}
// A round tube with a bed that goes into it
function scanner(kit) {
  const white = '#c3cbc8', z = -1.15, ring = new THREE.Shape(), hole = new THREE.Path();
  ring.moveTo(-0.8, 0); ring.lineTo(0.8, 0); ring.quadraticCurveTo(1.05, 0.2, 1.05, 1); ring.absarc(0, 1, 1.05, 0, PI); ring.quadraticCurveTo(-1.05, 0.2, -0.8, 0); hole.absarc(0, 1.08, 0.42, 0, 2 * PI, true); ring.holes.push(hole);
  kit.put('plastic', new THREE.ExtrudeGeometry(ring, { depth: 0.74, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.08, bevelOffset: -0.05, bevelSegments: 3, curveSegments: 28 }), [0, 0, z - 0.37], { tint: white, hit: 'metal' });
  kit.put('glow', new THREE.TorusGeometry(0.47, 0.012, 6, 40), [0, 1.08, z + 0.455], { uv: 'own' }); kit.box('screen', 0.3, 0.2, 0.01, [0.78, 1.25, z + 0.452], { edge: 0, uv: 'own' });
  kit.box('steel', 0.5, 0.62, 1.7, [0, 0, 0.62], { tint: '#8f9a98', edge: 0.03, hit: 'metal' }); kit.box('plastic', 0.56, 0.08, 2.6, [0, 0.7, 0.3], { tint: white, edge: 0.03, hit: 'metal' }); kit.box('leather', 0.5, 0.05, 1.5, [0, 0.78, 0.75], { tint: '#28323a', edge: 0.02, hit: 'cloth' });
  stands(kit, 2.1, 2.04, 0.9, [0, 0, z], 'metal'); stands(kit, 0.58, 0.83, 2.3, [0, 0, 0.48], 'metal');
}
function desk(kit, rnd) {
  for (const s of [-1, 1]) kit.box('wood', 0.42, 0.7, 0.66, [s * 0.6, 0, 0], { uv: 'grain', tint: '#7b6a54', hit: 'wood' });
  kit.box('wood', 1.7, 0.045, 0.8, [0, 0.7, 0], { uv: 'grain', tint: '#94826a', hit: 'wood' }); stands(kit, 1.7, 0.745, 0.8, [0, 0, 0], 'wood');
  monitor(kit, rnd.of(-0.4, 0.4), 0.745, -0.12, rnd.of(-0.3, 0.3)); kit.box('plastic', 0.42, 0.02, 0.15, [0, 0.745, 0.18], { tint: '#33393a', edge: 0.005 }); kit.box('paper', 0.3, 0.05, 0.22, [0.6, 0.745, 0.1], { edge: 0, turn: 0.3 });
}
// The desk where people were received: a horseshoe open to the north
function reception(kit) {
  const part = (w, d, x, z) => { kit.box('wood', w, 1.05, d, [x, 0, z], { uv: 'grain', tint: '#8a7a62', hit: 'wood', edge: 0.015 }); kit.box('white2', w + 0.1, 0.05, d + 0.1, [x, 1.05, z], { tint: '#c9cec6', hit: 'wood' }); kit.box('steel', w + 0.02, 0.1, d + 0.02, [x, 0, z], { tint: '#39413f' }); stands(kit, w + 0.1, 1.1, d + 0.1, [x, 0, z], 'wood'); };
  part(4.4, 0.55, 0, 0.72); part(0.55, 1.5, -1.92, -0.3); part(0.55, 1.5, 1.92, -0.3);
  monitor(kit, -0.8, 1.1, 0.66, PI); kit.box('paper', 0.3, 0.05, 0.22, [0.9, 1.1, 0.72], { edge: 0, turn: 0.3 });
}
// A bed on its side, somebody hid behind it
function thrown(kit) {
  const o = { tint: FRAME, hit: 'metal' };
  for (const y of [0.08, 0.92]) kit.box('steel', 2, 0.05, 0.06, [0, y, 0], o); for (const u of [-1, 1]) tube(kit, [[u, 0.02, -0.4], [u, 0.02, 0.45], [u, 0.98, 0.45], [u, 0.98, -0.4]], 0.02, FRAME); for (const u of [-0.6, 0, 0.6]) kit.box('steel', 0.03, 0.84, 0.03, [u, 0.08, 0], { tint: '#8b9390' });
  kit.put('cloth', new THREE.BoxGeometry(1.85, 0.8, 0.13), [0.05, 0.48, -0.16], { turn: [-0.1, 0, 0], tint: '#a3a28f', hit: 'cloth' }); stands(kit, 2.06, 0.98, 0.5, [0, 0, 0], 'cloth');
}
function operating(kit) {
  kit.box('steel', 0.7, 0.12, 0.9, [0, 0, 0], { tint: '#7e8a87', edge: 0.03, hit: 'metal' }); kit.box('steel', 0.34, 0.6, 0.4, [0, 0.1, 0], { tint: STEEL, hit: 'metal' }); kit.box('steel', 0.62, 0.06, 2.0, [0, 0.72, 0], { tint: STEEL, hit: 'metal' });
  for (const [z, d] of [[-0.72, 0.5], [0, 0.88], [0.76, 0.56]]) kit.box('leather', 0.6, 0.09, d, [0, 0.78, z], { tint: '#1f3a3a', edge: 0.03, hit: 'cloth' }); for (const s of [-1, 1]) kit.box('leather', 0.55, 0.05, 0.14, [s * 0.56, 0.78, -0.4], { tint: '#1f3a3a', edge: 0.02 });
  stands(kit, 0.72, 0.87, 2.04, [0, 0, 0], 'metal');
  // The lamp over the table
  kit.put('steel', new THREE.CylinderGeometry(0.03, 0.03, 0.8, 10), [0.5, HIGH - 0.4, 0], { tint: FRAME }); bar(kit, 'steel', [0.5, HIGH - 0.75, 0], [0, 2.3, 0], 0.025, { tint: FRAME }); kit.put('steel', upright([[0, 0.44], [0.05, 0.42], [0.14, 0.2], [0.2, 0]], 28), [0, 2.14, 0], { tint: FRAME, hit: 'metal' });
  for (let i = 0; i < 6; i++) { const a = i * PI / 3; kit.put('tube', new THREE.CylinderGeometry(0.075, 0.075, 0.012, 14), [cos(a) * 0.27, 2.135, sin(a) * 0.27], { uv: 'own' }); }
}
export const DRAW = {
  bed: (kit, rnd) => { kit.within([-0.31, 0, 0], 0, () => bed(kit, rnd)); kit.within([0.55, 0, -0.75], 0, () => locker(kit, 0.45, 0.72, 0.42, '#c9cbbd', 1)); },
  bedside: (kit, rnd) => { kit.within([0.33, 0, 0], 0, () => bed(kit, rnd, { sheet: rnd() < 0.6 })); kit.within([-0.5, 0, -0.55], 0, () => drip(kit)); },
  curtain: (kit, rnd) => curtain(kit, 2, rnd.pick(['#7fa08d', '#87a0b0', '#5f8f86'])),
  locker: kit => locker(kit, 1.1, 1.95, 0.42), wide: kit => locker(kit, 1.5, 1.95, 0.45, '#b4bcb6'), files: kit => locker(kit, 0.9, 1.9, 0.4, '#8aa39b'),
  basin: kit => { kit.within([0, 0, -0.23], 0, () => basin(kit)); stands(kit, 0.56, 0.9, 0.44, [0, 0, 0], 'tile'); },
  wheelchair, gurney, along: kit => kit.within([0, 0, 0], PI / 2, () => gurney(kit)),
  island(kit, rnd) {
    kit.box('steel', 3.2, 0.84, 0.72, [0, 0, 0], { tint: '#92a59e', hit: 'metal' }); kit.box('dark', 3.3, 0.05, 0.86, [0, 0.84, 0], { hit: 'tile' }); stands(kit, 3.3, 0.89, 0.86, [0, 0, 0], 'tile');
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { kit.box('steel', 0.74, 0.72, 0.012, [-1.2 + i * 0.8, 0.06, s * 0.363], { tint: '#a7b8b1', edge: 0.004 }); kit.box('steel', 0.14, 0.015, 0.02, [-1.2 + i * 0.8, 0.68, s * 0.375], { tint: '#e0e4e0', edge: 0 }); }
    for (const u of [-1.45, 1.45]) kit.box('steel', 0.04, 0.7, 0.2, [u, 0.89, 0], { tint: STEEL, hit: 'metal' }); for (const y of [1.22, 1.56]) kit.box('steel', 2.94, 0.025, 0.24, [0, y, 0], { tint: STEEL, hit: 'metal' });
    for (const y of [0.89, 1.245, 1.585]) for (let i = 0; i < 11; i++) if (rnd() < 0.62) bottle(kit, rnd, [-1.3 + i * 0.26, y, rnd.of(-0.06, 0.06)]);
  },
  bench: (kit, rnd) => { cupboard(kit, 1.8); if (rnd() < 0.6) monitor(kit, rnd.of(-0.5, 0.5), 0.89, -0.1); for (let i = 0; i < 3; i++) bottle(kit, rnd, [rnd.of(-0.8, 0.8), 0.89, rnd.of(-0.2, 0.2)]); },
  counter: kit => { kit.block('steel', 1.8, 0.85, 0.55, [0, 0, 0], 'metal', { tint: '#92a59e' }); kit.box('white2', 1.86, 0.05, 0.6, [0, 0.85, 0]); },
  operating,
  trolley: (kit, rnd) => { legs(kit, 0.6, 0.4, 0.85, 0.014); wheels(kit, 0.6, 0.4); for (const y of [0.25, 0.84]) kit.box('steel', 0.68, 0.025, 0.46, [0, y, 0], { tint: STEEL, hit: 'metal' }); for (let i = 0; i < 7; i++) kit.box('steel', 0.012, 0.006, 0.16, [-0.24 + i * 0.075, 0.866, rnd.of(-0.06, 0.06)], { edge: 0, turn: rnd.of(-0.2, 0.2), tint: '#eef2f0' }); stands(kit, 0.68, 0.87, 0.46, [0, 0, 0], 'metal'); },
  monitor: kit => { kit.block('steel', 0.62, 1.25, 0.56, [0, 0.08, 0], 'metal', { tint: '#aeb9b4', edge: 0.03 }); kit.box('screen', 0.42, 0.28, 0.01, [0, 0.95, 0.285], { edge: 0, uv: 'own' }); kit.box('steel', 0.03, 0.6, 0.03, [0, 1.33, 0], { tint: STEEL }); kit.put('plastic', new THREE.CylinderGeometry(0.08, 0.08, 0.22, 14), [0.18, 1.45, 0], { tint: '#40504c' }); },
  shelf: (kit, rnd, room) => shelf(kit, rnd, 2.8, room === 'pharmacy'), long: (kit, rnd, room) => shelf(kit, rnd, 3.8, room === 'pharmacy'),
  washer: kit => { kit.block('white2', 0.85, 1.0, 0.75, [0, 0, 0], 'metal', { edge: 0.03, tint: '#b9c0ba' }); kit.put('steel', new THREE.TorusGeometry(0.22, 0.04, 8, 26), [0, 0.52, 0.38], { tint: '#80898a' }); kit.put('dark', new THREE.CircleGeometry(0.2, 22), [0, 0.52, 0.381], { uv: 'own' }); },
  cart: (kit, rnd) => { kit.block('steel', 1.8, 0.5, 1.0, [0, 0.12, 0], 'metal', { tint: '#6d7d86', edge: 0.02 }); legs(kit, 1.6, 0.8, 0.12, 0.03); for (let i = 0; i < 6; i++) kit.box('cloth', rnd.of(0.4, 0.7), rnd.of(0.1, 0.2), rnd.of(0.3, 0.5), [rnd.of(-0.5, 0.5), 0.58, rnd.of(-0.2, 0.2)], { turn: rnd() * 3, tint: rnd.pick(['#b9beb0', '#8fae9f', '#7a2a26']), edge: 0.05 }); },
  table: (kit, rnd) => { table(kit, 1.5, 0.8); for (const [u, v, q] of [[-0.4, 0.68, 0.1], [0.45, -0.68, PI - 0.2]]) if (rnd() < 0.8) kit.within([u, 0, v], q, () => stool(kit)); if (rnd() < 0.7) kit.box('plastic', 0.42, 0.015, 0.3, [0.2, 0.76, 0.1], { tint: '#8a5a3c', edge: 0.005, turn: 0.2 }); },
  drawers: (kit, rnd) => drawers(kit, rnd, false), tray: (kit, rnd) => drawers(kit, rnd, true),
  autopsy: (kit, rnd) => kit.within([0, 0, 0], PI / 2, () => { kit.box('steel', 0.5, 0.8, 0.5, [0, 0, 0], { tint: '#8d9896', hit: 'metal' }); kit.box('steel', 0.82, 0.08, 2.1, [0, 0.8, 0], { tint: STEEL, hit: 'metal', edge: 0.02 }); for (const s of [-1, 1]) kit.box('steel', 0.03, 0.06, 2.1, [s * 0.39, 0.86, 0], { tint: STEEL }); stands(kit, 0.82, 0.9, 2.1, [0, 0, 0], 'metal'); if (rnd() < 0.6) body(kit, [0, 0.88, 0]); }),
  desk, vending, scanner, reception, thrown, chairs: kit => chairs(kit, 3), chairs4: kit => chairs(kit, 4), plant,
  // Glass with lead in it, people stood behind while the pictures were taken
  screen: kit => { kit.block('steel', 1.8, 0.95, 0.1, [0, 0, 0], 'metal', { tint: '#8f9c96' }); for (const s of [-1, 0, 1]) kit.box('steel', 0.05, 1, 0.1, [s * 0.875, 0.95, 0], { tint: '#8f9c96', hit: 'metal' }); kit.box('steel', 1.8, 0.05, 0.1, [0, 1.95, 0], { tint: '#8f9c96', hit: 'metal' }); kit.solid(1.8, 1.05, 0.1, [0, 0.95, 0], 'metal', { shot: false }); },
  pillar: kit => kit.block('tiles', 0.6, HIGH, 0.6, [0, 0, 0], 'tile', { edge: 0.015, tint: '#8fb0a4' })
};


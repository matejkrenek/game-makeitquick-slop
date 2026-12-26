// Finer shapes, for things one stands right in front of
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const { PI, sin, cos, abs } = Math;
// A line [[x, y, z], ...] with round corners, r = how far from a corner it begins to turn
export function bend(points, r = 0.04, n = 4) {
  const p = points.map(q => new THREE.Vector3(...q)), out = [p[0]];
  for (let i = 1; i < p.length - 1; i++) { const a = p[i - 1].clone().sub(p[i]), b = p[i + 1].clone().sub(p[i]), d = Math.min(r, a.length() * 0.48, b.length() * 0.48), from = a.setLength(d).add(p[i]), to = b.setLength(d).add(p[i]); for (let k = 0; k <= n; k++) { const t = k / n; out.push(from.clone().multiplyScalar((1 - t) ** 2).addScaledVector(p[i], 2 * t * (1 - t)).addScaledVector(to, t * t)); } }
  return [...out, p.at(-1)];
}
export const ring = (r, seg = 10) => Array.from({ length: seg }, (_, i) => [r * cos(i * 2 * PI / seg), r * sin(i * 2 * PI / seg)]);
// Corners of a rectangle w x h, cut round by r
export const corners = (w, h, r, n = 3) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([a, b], q) => Array.from({ length: n + 1 }, (_, i) => { const t = (q + i / n) * PI / 2; return [a * (w / 2 - r) + r * cos(t), b * (h / 2 - r) + r * sin(t)]; }));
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
export const rod = (kit, points, r = 0.012, { r: turn = 0.045, seg = 10, name = 'steel', n = 4, ...o } = {}) => kit.put(name, sweep(bend(points, turn, n), ring(r, seg)), [0, 0, 0], { tint: '#c3cac7', ...o });
// A moulded sheet w x h, d thick, with round corners r and holes [x, y, w, h], around its middle and facing z. Made once for the page
const moulds = new Map();
export function mould(w, h, d, { r = 0.04, holes = [], soft: cut = 0.006, n = 5 } = {}) {
  const key = JSON.stringify([w, h, d, r, holes, cut, n]);
  if (!moulds.has(key)) {
    const e = cut * 0.999, line = (what, a, b, c, q, x = 0, y = 0) => { what.setFromPoints(corners(a, b, q, n).map(([u, v]) => new THREE.Vector2(u + x, v + y))); what.closePath(); return what; };
    const shape = line(new THREE.Shape(), w - 2 * e, h - 2 * e, 0, Math.max(0.002, r - e)); for (const [x, y, a, b] of holes) shape.holes.push(line(new THREE.Path(), a + 2 * e, b + 2 * e, 0, Math.min(a, b) * 0.49 + e, x, y));
    moulds.set(key, toCreasedNormals(new THREE.ExtrudeGeometry(shape, { depth: d - 2 * cut, bevelEnabled: true, bevelSize: cut, bevelThickness: cut, bevelSegments: n > 3 ? 2 : 1, curveSegments: n }).translate(0, 0, cut - d / 2), 0.7));
  }
  return moulds.get(key);
}
// A wheel around x, r large and w wide, with a round tread
export const tyre = (r, w, seg = 18) => new THREE.LatheGeometry([[r * 0.55, -w / 2], [r * 0.9, -w / 2], [r, -w * 0.22], [r, w * 0.22], [r * 0.9, w / 2], [r * 0.55, w / 2]].map(([a, b]) => new THREE.Vector2(a, b)), seg).rotateZ(-PI / 2);
// An open tub of sheet metal around y, w x d with round corners r: `levels` [[m it is pressed in from the side, height, how bright], ...] go up its outside, over the rim and down its inside. Both ends are closed, or it is only a band around when `band`
export function tub(w, d, r, levels, { n = 5, band = false } = {}) {
  const pos = [], col = [], index = [], m = 4 * (n + 1), add = (x, y, z, k) => { pos.push(x, y, z); col.push(k, k, k); return pos.length / 3 - 1; };
  for (const [e, y, k = 1] of levels) for (const [u, v] of corners(w - 2 * e, d - 2 * e, Math.max(0.001, r - e), n)) add(u, y, -v, k);
  for (let i = 0; i < levels.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; index.push(a, b, b + m, a, b + m, a + m); }
  if (!band) for (const i of [0, levels.length - 1]) { const [, y, k] = levels[i], c = add(0, y, 0, k ?? 1); for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; index.push(c, ...i ? [a, b] : [b, a]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index);
  return toCreasedNormals(g, 0.6);
}
// A grid bent into any form: at(u, v) = [x, y, z] for u and v of 0 to 1, shade(u, v) = how bright it is there. Its front is where u goes to the right and v up. round = u of 0 and of 1 is the same place
export function form(at, nu, nv, { shade, round = false } = {}) {
  const pos = [], uv = [], col = [], index = [], m = round ? nu : nu + 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i < m; i++) { const u = i / nu, v = j / nv, k = shade?.(u, v) ?? 1; pos.push(...at(u, v)); uv.push(u, v); col.push(k, k, k); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * m + i, b = j * m + (i + 1) % m; index.push(a, b, b + m, a, b + m, a + m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index); g.computeVertexNormals();
  return g;
}

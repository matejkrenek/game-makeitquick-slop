// Things of the hospital one looks at from near: the laundry basket and cart, coats on hooks, padded walls, wall bars and the board with tools. All of it is drawn from numbers, no pictures but those the hospital has.
// Those that stand are drawn as in hospital-things.js, around the middle with the back to -z. Those on walls as HANG of hospital-walls.js: x goes along the wall, z out of it
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { soft, upright } from '../../duel/maps/large/kit.js';
import { WORDS, board, mark } from './hospital-surfaces.js';
import { corners, mould, ring, rod, sweep, tub, tyre } from './shapes.js';
import { arc, bar, stands } from './things.js';

const { PI, sin, cos, abs, max, min, floor, hypot } = Math, STEEL = '#c3cac7', DARK = '#23282b', LINEN = ['#d3d6cb', '#c9ccc0', '#c3cbc4', '#9db4a8', '#a9b7c4'];
const M = (tint = STEEL, o) => ({ tint, hit: 'metal', ...o }), wooden = (tint, o) => ({ tint, uv: 'grain', ...o }), V = p => new THREE.Vector3(...p);
const cyl = (kit, name, r, long, at, { seg = 12, lie, top = r, ...o } = {}) => { const g = new THREE.CylinderGeometry(top, r, long, seg); kit.put(name, lie === 'x' ? g.rotateZ(PI / 2) : lie === 'z' ? g.rotateX(PI / 2) : g, at, o); };   // `at` = its middle
// A value between points [[at, value], ...]
const between = list => v => { let i = 0; while (i < list.length - 2 && v > list[i + 1][0]) i++; const [a, p] = list[i], [b, q] = list[i + 1]; return p + (q - p) * soft(a, b, v); };
// A grid bent into any form: at(u, v) = [x, y, z] for u and v of 0 to 1, shade(u, v) = how bright it is there. Its front is where u goes to the right and v up. round = u of 0 and of 1 is the same place
function form(at, nu, nv, { shade, round = false } = {}) {
  const pos = [], uv = [], col = [], index = [], m = round ? nu : nu + 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i < m; i++) { const u = i / nu, v = j / nv, k = shade?.(u, v) ?? 1; pos.push(...at(u, v)); uv.push(u, v); col.push(k, k, k); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * m + i, b = j * m + (i + 1) % m; index.push(a, b, b + m, a, b + m, a + m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index); g.computeVertexNormals();
  return g;
}
// The word `text` of the signs on a form
function print(g, text) { const from = board(WORDS.indexOf(text), 1, 1).attributes.uv, uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, from.getX(0) + (from.getX(1) - from.getX(0)) * uv.getX(k), from.getY(2) + (from.getY(0) - from.getY(2)) * uv.getY(k)); return g; }
// An outline [[x, y], ...] cut out of a sheet `deep` thick, its front on +z, `e` is taken off its edges. holes = more outlines
function cut(outline, deep, { e = min(0.002, deep * 0.3), holes = [] } = {}) {
  const s = new THREE.Shape(outline.map(p => new THREE.Vector2(...p))); for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p))));
  return toCreasedNormals(new THREE.ExtrudeGeometry(s, { depth: deep - 2 * e, bevelSize: e, bevelOffset: -e, bevelThickness: e, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, e), 0.6);
}

// ---- Laundry
// Linen thrown on a heap: a crumpled lump with half sizes `size`, dark in its folds
function crumpled(kit, rnd, at, [a, b, c], tint, { nu = 28, nv = 12 } = {}) {
  const waves = Array.from({ length: 5 }, (_, i) => ({ way: new THREE.Vector3(rnd.of(-1, 1), rnd.of(-1, 1), rnd.of(-1, 1)).normalize().multiplyScalar(2.4 + i * 1.9), from: rnd() * 6, k: 0.36 / (1 + i * 0.3) })), d = new THREE.Vector3();
  const fold = () => { const bent = 0.9 * sin(d.x * 3 + waves[0].from) + 0.7 * sin(d.z * 4 + waves[1].from); return waves.reduce((s, w) => s + w.k * (2 * abs(sin(d.dot(w.way) + w.from + bent)) - 1.1), 0); };
  const way = (u, v) => d.set(cos(u * 2 * PI) * sin(v * PI), cos(v * PI), sin(u * 2 * PI) * sin(v * PI));
  kit.put('cloth', form((u, v) => { way(u, v); const k = 1 + 0.24 * fold(); return [d.x * a * k, d.y * b * (d.y < 0 ? 0.5 : k), d.z * c * k]; }, nu, nv, { round: true, shade: (u, v) => { way(u, v); return max(0.36, 0.86 + 0.36 * fold()); } }), at, { tint, turn: rnd() * 6 });
}
// Something of cloth that hangs over an edge, along points [[y, z], ...], w wide
function over(kit, rnd, points, w, tint, { x = 0, nv = 18 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(([y, z]) => new THREE.Vector3(0, y, z)), false, 'centripetal'), k = rnd() * 6;
  const wave = (u, v) => sin(u * 17 + k + sin(v * 4 + k)) * 0.6 + sin(u * 31 + k * 2 - v * 3) * 0.4;
  kit.put('cloth', form((u, v) => { const c = curve.getPointAt(1 - v), t = curve.getTangentAt(1 - v), fall = soft(0.25, 1, 1 - v), f = 0.004 + 0.017 * wave(u, v) * fall; return [x + (u - 0.5) * w * (1 - 0.14 * fall) + 0.012 * sin((1 - v) * 7 + k), c.y - t.z * f + 0.022 * fall * (sin(u * 5 + k) - 1), c.z - t.y * f + 0.014 * fall]; }, 22, nv, { shade: (u, v) => 0.86 + 0.16 * wave(u, v) * soft(0.25, 1, 1 - v) }), [0, 0, 0], { tint });
}
// A wheel in a fork that turns where it wants, r = of the wheel, under `y`
function caster(kit, rnd, x, z, r, y) {
  kit.within([x, 0, z], rnd() * 6, () => {
    kit.put('rubber', tyre(r, r * 0.42, 16), [0, r, -r * 0.4], { tint: '#1c1e1f' }); cyl(kit, 'plastic', r * 0.6, r * 0.3, [0, r, -r * 0.4], { lie: 'x', tint: '#8b9390' }); cyl(kit, 'steel', r * 0.17, r * 0.78, [0, r, -r * 0.4], { lie: 'x', tint: STEEL, seg: 6 });
    for (const s of [-1, 1]) kit.put('steel', mould(r * 0.44, r * 1.35, 0.004, { r: r * 0.2, soft: 0.001, n: 2 }), [s * r * 0.3, r * 1.45, -r * 0.2], { turn: [0.3, PI / 2, 0], tint: '#7d8886' });
    cyl(kit, 'steel', r * 0.4, 0.014, [0, y - 0.02, 0], { tint: '#7d8886' }); cyl(kit, 'steel', r * 0.2, y - r * 2, [0, r + y / 2, 0], { tint: STEEL, seg: 8 });
  });
}
// The way around a rectangle with round corners: walk(t) = [x, z, the way out in x, in z], t of 0 to 1 from the right side to the front
function around(w, d, r) {
  const p = corners(w, d, r, 4), at = [0]; p.push(p[0]);
  for (let i = 1; i < p.length; i++) at.push(at[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const long = at.at(-1), walk = t => { const s = (t % 1 + 1) % 1 * long; let i = 1; while (at[i] < s) i++; const k = (s - at[i - 1]) / (at[i] - at[i - 1] || 1), [ax, az] = p[i - 1], [bx, bz] = p[i], x = ax + (bx - ax) * k, z = az + (bz - az) * k, nx = x - max(-w / 2 + r, min(w / 2 - r, x)), nz = z - max(-d / 2 + r, min(d / 2 - r, z)), n = hypot(nx, nz) || 1; return [x, z, nx / n, nz / n]; };
  return Object.assign(walk, { long, front: x => (PI * r / 2 + w / 2 - r - x) / long });   // front(x) = t of a place on the front
}
// A bag of canvas on a frame of tubes that drives on four wheels
export function basket(kit, rnd) {
  const W = 0.8, D = 0.54, TOP = 0.8, LOW = 0.17, tint = rnd.pick(['#9a9c86', '#8296a4', '#a8987a']), frame = M(rnd.pick(['#c3cac7', '#7f8f98'])), walk = around(W - 0.05, D - 0.05, 0.07), k = rnd() * 6, TIES = 14;
  // The frame: a ring above and one below, posts, a handle at one end, and a tray with bars under the bag
  const loop = (w, d, r, y, o) => { const p = corners(w, d, r, 4).map(([x, z]) => V([x, y, z])); kit.put('steel', sweep([...p, p[0]], ring(0.012, 7)), [0, 0, 0], o); };
  loop(W, D, 0.08, TOP, frame); loop(W, D, 0.08, LOW - 0.03, frame);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { rod(kit, [[a * (W / 2 - 0.022), LOW - 0.04, b * (D / 2 - 0.022)], [a * (W / 2 - 0.022), TOP, b * (D / 2 - 0.022)]], 0.012, { ...frame, seg: 7 }); caster(kit, rnd, a * 0.35, b * 0.22, 0.05, LOW - 0.02); cyl(kit, 'rubber', 0.02, 0.035, [a * (W / 2 - 0.015), TOP - 0.17, b * (D / 2 - 0.015)], { tint: '#33383a', seg: 9 }); }
  rod(kit, [[W / 2 - 0.01, TOP - 0.1, -0.2], [W / 2 + 0.045, TOP + 0.09, -0.2], [W / 2 + 0.045, TOP + 0.09, 0.2], [W / 2 - 0.01, TOP - 0.1, 0.2]], 0.011, { ...frame, seg: 7, r: 0.05 }); kit.put('rubber', sweep([-0.13, 0.13].map(z => V([W / 2 + 0.045, TOP + 0.09, z])), ring(0.0165, 8)), [0, 0, 0], { tint: '#2b2f31' });
  for (const z of [-0.14, 0, 0.14]) bar(kit, 'steel', [-W / 2, LOW - 0.03, z], [W / 2, LOW - 0.03, z], 0.008, { ...frame, seg: 6 });
  // The bag: pleats where it is gathered above, a belly from what is in it, creases across
  const wave = (t, v) => 0.6 * cos(2 * PI * TIES * t) * (1 - v) ** 1.5 + 0.55 * sin(v * 19 + 2.2 * sin(6 * PI * t + k)) * v * (1 - v) * 2.4 + 0.3 * sin(10 * PI * t + k + v * 5);
  const skin = (t, v, lift = 0) => { const [x, z, a, b] = walk(t), out = lift - 0.012 + 0.03 * sin(PI * min(1, v) ** 0.8) + 0.0085 * wave(t, v) - 0.09 * soft(0.9, 1, v); return [x + a * out, TOP - 0.02 - v * (TOP - LOW - 0.02), z + b * out]; };
  kit.put('cloth', form((u, v) => skin(-u, 1 - v), 56, 16, { round: true, shade: (u, v) => (0.83 + 0.2 * wave(-u, 1 - v)) * (0.72 + 0.28 * soft(0, 0.35, v)) }), [0, 0, 0], { tint });
  kit.box('cloth', W - 0.2, 0.012, D - 0.2, [0, LOW, 0], { tint: '#5f6056', edge: 0 }); kit.shape(new THREE.BoxGeometry(W, TOP - LOW, D), [0, (TOP + LOW) / 2, 0], 'cloth');
  // It is folded over the upper ring and tied to it
  const hem = around(W, D, 0.08), way = [[-0.03, -0.12], [-0.02, 0.0], [-0.014, 0.012], [0, 0.0175], [0.014, 0.012], [0.02, -0.005], [0.022, -0.04], [0.024, -0.075]];
  kit.put('cloth', form((u, v) => { const [x, z, a, b] = hem(-u), [out, up] = way[Math.round((1 - v) * 7)], low = max(0, 0.6 - v) * 1.6, f = out + 0.006 * low * sin(2 * PI * TIES * u + k) + 0.004 * low; return [x + a * f, TOP + up - 0.012 * low * (1 + sin(8 * PI * u + k)), z + b * f]; }, 56, 7, { round: true, shade: (u, v) => v > 0.85 ? 0.5 : 1 - 0.1 * max(0, 0.6 - v) * (1 + sin(2 * PI * TIES * u + k)) }), [0, 0, 0], { tint });
  for (let i = 0; i < 8; i++) { const [x, z, a, b] = hem((i + 0.5) / 8), at = (out, y) => [x + a * out, TOP + y, z + b * out]; kit.put('steel', new THREE.TorusGeometry(0.009, 0.003, 4, 9), at(0.031, -0.048), { turn: [0, Math.atan2(a, b), 0], tint: '#b9a468' }); }
  kit.put('sign', print(form((u, v) => skin(walk.front((u - 0.5) * 0.44), 0.52 - v * 0.17, 0.004), 14, 4), 'LAUNDRY'), [0, 0, 0], { uv: 'own', tint: '#26333c' });
  kit.put('grime', mark(form((u, v) => skin(walk.front((u - 0.5) * 0.6 + rnd.of(-0.002, 0.002)), 0.95 - v * 0.4, 0.003), 12, 6), 'dirt'), [0, 0, 0], { uv: 'own' });
  // What is in it, and what hangs out
  for (let i = 0; i < 5; i++) crumpled(kit, rnd, [(i % 3 - 1) * 0.22 + rnd.of(-0.03, 0.03), TOP - 0.035 + (i > 2 ? 0.05 : 0), (i % 2 ? 1 : -1) * 0.1], [rnd.of(0.15, 0.2), rnd.of(0.08, 0.12), rnd.of(0.12, 0.15)], i === 1 ? '#6f2b26' : rnd.pick(LINEN));
  if (rnd() < 0.75) { const side = rnd.pick([-1, 1]), low = rnd.of(0.3, 0.5); kit.within([0, 0, 0], side > 0 ? 0 : PI, () => over(kit, rnd, [[TOP + 0.03, 0.02], [TOP + 0.045, 0.16], [TOP + 0.03, D / 2 - 0.005], [TOP - 0.03, D / 2 + 0.036], [TOP - low * 0.6, D / 2 + 0.034], [TOP - low, D / 2 + 0.032]], rnd.of(0.26, 0.36), rnd.pick(LINEN), { x: rnd.of(-0.14, 0.14) })); }
  stands(kit, 0.9, 0.86, 0.64, [0, 0, 0], 'cloth');
}
// A sack tied with a cord
function sack(kit, rnd, at, r, tint, turn) {
  const wide = between([[0, 0.2], [0.05, 0.75], [0.3, 1], [0.6, 0.82], [0.8, 0.24], [0.84, 0.2], [0.92, 0.4], [1, 0.5]]), k = rnd() * 6, fold = (u, v) => (0.75 * cos(2 * PI * 9 * u + k) + 0.35 * cos(2 * PI * 14 * u + k * 3 + v * 2)) * (0.04 + 0.17 * soft(0.5, 0.82, v)) + 0.08 * sin(4 * PI * u + k + v * 7) * (1 - v);
  kit.within(at, turn, () => {
    kit.put('cloth', form((u, v) => { const q = r * wide(v) * (1 + fold(u, v)); return [cos(-2 * PI * u) * q, r * 1.75 * v * (1 + 0.05 * soft(0.9, 1, v) * sin(6 * PI * u + k)), sin(-2 * PI * u) * q]; }, 44, 18, { round: true, shade: (u, v) => 0.86 + 0.9 * fold(u, v) - 0.3 * soft(0.93, 1, v) }), [0, 0, 0], { tint });
    kit.put('cloth', new THREE.TorusGeometry(r * 0.23, 0.008, 5, 14).rotateX(PI / 2), [0, r * 1.44, 0], { tint: '#6b5a3c' }); for (const s of [-1, 1]) kit.put('cloth', sweep([[s * 0.2, 1.44, 0.12], [s * 0.42, 1.36, 0.3], [s * 0.6, 1.0, 0.62], [s * 0.66, 0.72, 0.84]].map(p => V(p).multiplyScalar(r)), ring(0.0045, 5)), [0, 0, 0], { tint: '#6b5a3c' });
  });
}
// A large tub on wheels, full of what comes from the wards
export function cart(kit, rnd) {
  const W = 1.66, D = 0.92, LOW = 0.24, TOP = 0.74, tint = rnd.pick(['#4f7488', '#6d8a7c', '#8a8f88']), o = M(tint);
  kit.put('plastic', tub(W, D, 0.13, [[0.1, LOW], [0.075, LOW + 0.015], [0.02, TOP - 0.05], [0.018, TOP - 0.045], [0, TOP - 0.04], [-0.006, TOP - 0.02], [0, TOP], [0.02, TOP + 0.004], [0.034, TOP - 0.01, 0.8], [0.036, TOP - 0.06, 0.6], [0.075, LOW + 0.1, 0.25]], { n: 6 }), [0, 0, 0], { ...o, hit: 'wood' });
  // Ribs pressed into its sides, they lean as the sides do
  const lean = Math.atan2(0.055, TOP - LOW - 0.065), y = (LOW + TOP) / 2 - 0.02;
  for (const s of [-1, 1]) { for (const u of [-0.62, -0.42, 0.42, 0.62]) kit.put('plastic', mould(0.07, 0.36, 0.022, { r: 0.024, soft: 0.008, n: 3 }), [u, y, s * (D / 2 - 0.05)], { turn: [s * lean, 0, 0], ...o }); for (const v of [-0.22, 0.22]) kit.put('plastic', mould(0.07, 0.36, 0.022, { r: 0.024, soft: 0.008, n: 3 }), [s * (W / 2 - 0.05), y, v], { turn: [0, PI / 2, -s * lean], ...o }); }
  // Under it a frame with bumpers, two large wheels in the middle and small ones that turn
  const p = corners(W - 0.17, D - 0.17, 0.05, 2).map(([x, z]) => V([x, LOW - 0.03, z])); kit.put('steel', sweep([...p, p[0]], corners(0.03, 0.055, 0.006, 1)), [0, 0, 0], M('#6b7478')); for (const u of [-0.45, 0.45]) kit.box('steel', 0.07, 0.03, D - 0.18, [u, LOW - 0.055, 0], M('#6b7478', { edge: 0.004 }));
  for (const a of [-1, 1]) for (const b of [-1, 1]) { caster(kit, rnd, a * 0.64, b * 0.3, 0.066, LOW - 0.055); cyl(kit, 'rubber', 0.045, 0.06, [a * (W / 2 - 0.075), LOW - 0.03, b * (D / 2 - 0.075)], { tint: '#2b2f31', seg: 14 }); }
  // A handle at each end, and its name on both sides
  for (const s of [-1, 1]) {
    rod(kit, [[s * (W / 2 - 0.03), TOP - 0.13, -0.24], [s * (W / 2 + 0.05), TOP - 0.1, -0.24], [s * (W / 2 + 0.05), TOP - 0.1, 0.24], [s * (W / 2 - 0.03), TOP - 0.13, 0.24]], 0.013, { r: 0.04, seg: 8, ...M() });
    for (const v of [-0.24, 0.24]) { kit.put('steel', mould(0.05, 0.07, 0.008, { r: 0.012, soft: 0.002, n: 2 }), [s * (W / 2 - 0.024), TOP - 0.13, v], { turn: [0, PI / 2, -s * lean], tint: '#8b9390' }); }
    kit.within([0, 0, 0], s > 0 ? 0 : PI, () => { const g = new THREE.PlaneGeometry(0.62, 0.62 * 0.19); kit.put('sign', print(g, 'LAUNDRY'), [0, y + 0.03, D / 2 - 0.0425], { turn: [lean, 0, 0], uv: 'own', tint: '#dfe4dc' }); kit.put('grime', mark(new THREE.PlaneGeometry(0.8, 0.34), 'dirt2'), [rnd.of(-0.3, 0.3), y - 0.05, D / 2 - 0.049], { turn: [lean, 0, 0], uv: 'own' }); });
  }
  if (rnd() < 0.5) kit.put('dried', mark(new THREE.PlaneGeometry(0.3, 0.42), 'run'), [rnd.of(-0.3, 0.3), y, D / 2 - 0.046], { turn: [lean, 0, 0], uv: 'own' });
  // Sheets, two tied sacks and something that hangs out
  const k = rnd() * 6, heap = (x, z) => 0.03 * sin(x * 9 + k + 2 * sin(z * 7)) - 0.035 * abs(sin(x * 13 - z * 9 + k)) - 0.03 * abs(sin(z * 17 + x * 5 + k * 2)); kit.put('cloth', form((u, v) => { const x = (u - 0.5) * (W - 0.13), z = (0.5 - v) * (D - 0.13); return [x, TOP - 0.1 + heap(x, z), z]; }, 30, 16, { shade: (u, v) => 0.85 + 5 * heap((u - 0.5) * (W - 0.13), (0.5 - v) * (D - 0.13)) }), [0, 0, 0], { tint: LINEN[1] });
  for (let i = 0; i < 6; i++) crumpled(kit, rnd, [(i % 3 - 1) * 0.42 + rnd.of(-0.05, 0.05), TOP - 0.08 + rnd.of(0, 0.03), (i < 3 ? -1 : 1) * 0.16], [rnd.of(0.2, 0.26), rnd.of(0.11, 0.15), rnd.of(0.16, 0.19)], i === 4 ? '#6f2b26' : rnd.pick(LINEN));
  const end = rnd.pick([-1, 1]); sack(kit, rnd, [end * 0.52, TOP - 0.06, -0.12], 0.2, rnd.pick(['#b9b39a', '#7f9f90', '#8a6a5a']), [rnd.of(-0.25, 0), 0, end * 0.35]); sack(kit, rnd, [end * 0.2, TOP - 0.03, 0.12], 0.17, rnd.pick(['#b9b39a', '#8d9fb0']), [0.4, rnd.of(-0.5, 0.5), 0]);
  kit.within([0, 0, 0], rnd() < 0.5 ? 0 : PI, () => over(kit, rnd, [[TOP + 0.03, 0.02], [TOP + 0.07, 0.24], [TOP + 0.02, D / 2 - 0.01], [TOP - 0.035, D / 2 + 0.02], [TOP - 0.2, D / 2 + 0.012], [TOP - rnd.of(0.3, 0.44), D / 2 + 0.008]], rnd.of(0.4, 0.55), rnd.pick(LINEN), { x: rnd.of(-0.35, 0.35), nv: 20 }));
  stands(kit, 1.8, 0.8, 1, [0, 0, 0], 'cloth');
}

// ---- Coats on hooks
// Seen from the front, hung by the loop at its neck: the shoulders fall, the front is open. style = { tint, inside, long, wide, collar: 'lapels' or 'hood', buttons, flaps, pen, belt }
const HALF = between([[0, 0.046], [0.05, 0.075], [0.15, 0.15], [0.24, 0.166], [0.5, 0.156], [1, 0.19]]), DEEP = between([[0, 0.036], [0.14, 0.05], [0.4, 0.062], [1, 0.078]]);
function coat(kit, rnd, { tint, inside = '#2a2826', long = 0.92, wide = 1, collar = 'lapels', buttons = '#e4e4da', flaps = false, pen = false, belt = false, blood = 0 }) {
  const k = rnd() * 6, open = v => 0.045 + 0.5 * (1 - soft(0, 0.34, v)) + 0.16 * soft(0.45, 1, v), fold = (a, v) => 0.6 * cos(7 * a + k + v * 1.4) + 0.4 * cos(12 * a + k * 2 - v);
  // A place on it: a = 0 to 1 around from one edge of the front over the back to the other, v = 0 at the neck to 1 below
  const on = (a, v, lift = 0) => { const w = PI / 2 + open(v) + a * 2 * (PI - open(v)), out = lift + (0.0025 + 0.0125 * v) * fold(w, v); return [cos(w) * (HALF(v) * wide + out), -v * long + 0.012 * v * sin(3 * w + k), max(0.012, 0.09 + sin(w) * (DEEP(v) + out))]; };
  const patch = (a0, a1, v0, v1, lift, n = 6, m = 6) => form((u, v) => { const e = min(u, 1 - u, v, 1 - v); return on(a1 + (a0 - a1) * u, v1 + (v0 - v1) * v, lift * soft(0, 0.12, e) + 0.0005); }, n, m, { shade: (u, v) => 0.72 + 0.28 * soft(0, 0.2, min(u, 1 - u, 1 - v)) });
  kit.put('cloth', form((u, v) => on(1 - u, 1 - v), 40, 22, { shade: (u, v) => { const w = PI / 2 + open(1 - v) + (1 - u) * 2 * (PI - open(1 - v)); return 0.9 + 0.17 * fold(w, 1 - v) * (0.3 + 0.7 * (1 - v)); } }), [0, 0, 0], { tint });
  kit.put('cloth', form((u, v) => { const w = -u * 2 * PI, q = 0.05 + (1 - v) * 0.94; return [cos(w) * (HALF(q) * wide - 0.016), -q * long, 0.086 + sin(w) * (DEEP(q) - 0.02)]; }, 14, 5, { round: true }), [0, 0, 0], { tint: inside });
  for (const s of [0, 1]) {
    const side = a => s ? 1 - a : a, x = s ? 1 : -1;
    if (collar === 'lapels') kit.put('cloth', form((u, v) => { const q = 0.085 + v * 0.28, w = 0.115 * between([[0, 0.72], [0.3, 1], [0.32, 0.82], [1, 0.02]])(v); const t = s ? 1 - u : u; return on(side(w * t), q, 0.006 + 0.011 * sin(t * PI * 0.8)); }, 5, 12, { shade: u => 1.05 - 0.2 * (s ? 1 - u : u) }), [0, 0, 0], { tint });
    // The sleeve, empty, with creases at the elbow
    const line = new THREE.CatmullRomCurve3([[0.1, -0.075, 0.09], [0.158, -0.17, 0.09], [0.187, -0.36, 0.094], [0.182, -0.54, 0.112], [0.17, -0.66, 0.122]].map(([a, b, c]) => new THREE.Vector3(x * a * wide, b, c))), thick = between([[0, 0.034], [0.22, 0.058], [0.55, 0.049], [0.93, 0.045], [1, 0.047]]), bend = rnd() * 6;
    const crease = (w, v) => sin(v * 46 + 1.7 * cos(w) + bend) * Math.exp(-(((v - 0.52) / 0.2) ** 2)) + 0.5 * cos(3 * w + bend);
    kit.put('cloth', form((u, v) => { const q = 1 - v, w = -u * 2 * PI, c = line.getPointAt(q), r = thick(q) * (1 + 0.085 * crease(w, q)) + (q > 0.88 ? 0.002 : 0); return [c.x + cos(w) * r * 0.78, c.y + 0.25 * r * sin(w) * q, c.z + sin(w) * r]; }, 14, 22, { round: true, shade: (u, v) => 0.92 + 0.13 * crease(-u * 2 * PI, 1 - v) - (abs(v - 0.12) < 0.02 ? 0.25 : 0) }), [0, 0, 0], { tint, hit: 'cloth' });
    { const c = line.getPointAt(0.985); kit.put('cloth', new THREE.CircleGeometry(0.043, 10).rotateX(PI / 2), [c.x, c.y, c.z], { scale: [0.8, 1, 1], tint: '#0c0c0c' }); cyl(kit, 'plastic', 0.006, 0.005, [c.x + x * 0.012, c.y + 0.03, c.z + 0.044], { lie: 'z', tint: buttons, seg: 7 }); }
    // Pockets below, one more on the chest
    kit.put('cloth', patch(...s ? [0.8, 0.94] : [0.06, 0.2], 0.55, 0.74, 0.007), [0, 0, 0], { tint }); if (flaps) kit.put('cloth', patch(...s ? [0.795, 0.945] : [0.055, 0.205], 0.535, 0.59, 0.013, 6, 3), [0, 0, 0], { tint });
  }
  if (pen) {
    kit.put('cloth', patch(0.84, 0.93, 0.3, 0.4, 0.006, 5, 5), [0, 0, 0], { tint });
    for (const [i, t] of ['#2f4f8a', '#a3261a', '#22282a'].entries()) if (rnd() < 0.75) { const [x, y, z] = on(0.87 + i * 0.018, 0.3, 0.007); cyl(kit, 'plastic', 0.0035, 0.05, [x, y, z], { tint: t, seg: 6 }); kit.box('chrome', 0.002, 0.025, 0.002, [x, y - 0.008, z + 0.005], { edge: 0, tint: STEEL }); }
    const [x, y, z] = on(0.1, 0.36, 0.01); kit.put('plastic', mould(0.056, 0.036, 0.003, { r: 0.004, soft: 0.001, n: 1 }), [x, y, z], { turn: [0, -0.35, 0.08], tint: '#e8ebe6' }); kit.put('plastic', new THREE.BoxGeometry(0.05, 0.008, 0.004), [x, y + 0.011, z + 0.0003], { turn: [0, -0.35, 0.08], tint: '#2f6b8c' });
  }
  for (let i = 0; i < 4; i++) { const [x, y, z] = on(0.022, 0.4 + i * 0.125, 0.004); cyl(kit, 'plastic', 0.0095, 0.006, [x, y, z], { lie: 'z', tint: buttons, seg: 9 }); if (collar === 'hood') cyl(kit, 'plastic', 0.006, 0.03, [x + 0.008, y, z + 0.006], { lie: 'x', tint: '#7a5a34', seg: 6 }); }
  if (belt) { kit.put('cloth', form((u, v) => on(1 - u, 0.5 - v * 0.055, 0.008), 36, 1), [0, 0, 0], { tint }); const [, , z] = on(0.01, 0.5); kit.put('cloth', new THREE.SphereGeometry(0.026, 9, 7), [0, -0.525 * long, z + 0.016], { tint, scale: [1.1, 0.9, 0.6] }); for (const s of [-1, 1]) kit.put('cloth', sweep([[0, -0.525 * long, z + 0.018], [s * 0.022, -0.58 * long, z + 0.03], [s * 0.03, -0.68 * long, z + 0.036], [s * 0.024, -(0.78 + s * 0.03) * long, z + 0.034]].map(V), corners(0.042, 0.006, 0.0025, 1), { up: [0, 0, 1] }), [0, 0, 0], { tint }); }
  // The collar stands around the neck and falls over itself; a hood hangs down in front of the hook
  if (collar === 'lapels') kit.put('cloth', form((u, v) => { const a = 0.965 - u * 0.93, side = abs(u - 0.5) * 2, [x, y, z] = on(a, 0.012, 0.004 + 0.012 * sin((1 - v) * PI)), q = 1 - v; const [fx, fy, fz] = on(a, 0.085 + 0.045 * side, 0.024); return q < 0.4 ? [x, y + q / 0.4 * 0.03 * (1 - 0.4 * side), z] : [x + (fx - x) * (q - 0.4) / 0.6, y + 0.03 * (1 - 0.4 * side) + (fy - y - 0.03 * (1 - 0.4 * side)) * ((q - 0.4) / 0.6) ** 1.3, z + (fz - z) * (q - 0.4) / 0.6]; }, 22, 8, { shade: (u, v) => 1.02 - 0.22 * v }), [0, 0, 0], { tint });
  else {
    // Its edge goes around where a face would be
    const hem = 0.62, high = between([[0, 0.07], [0.35, 0.082], [0.7, 0.074], [0.9, 0.044], [1, 0.006]]), shell = (grow, dark) => form((u, v) => { const w = PI / 2 + hem * (1 - 0.9 * soft(0.72, 1, v)) + (1 - u) * 2 * (PI - hem * (1 - 0.9 * soft(0.72, 1, v))), r = high(v) + grow, rim = max(0, 1 - min(u, 1 - u) * 9); return [cos(w) * r * (1 + 0.03 * sin(w * 4 + k)), -0.115 + 0.165 * (1 - (1 - v) ** 1.7) + 0.006 * sin(w * 3 + k), max(0.014, 0.1 + 0.03 * v + sin(w) * r * 0.82 + 0.008 * rim)]; }, 20, 12, { shade: (u, v) => dark ? 0.5 : 0.94 + 0.1 * sin(u * 16 + v * 6) - (min(u, 1 - u) < 0.06 ? 0.15 : 0) });
    kit.put('cloth', shell(0, false), [0, 0, 0], { tint }); kit.put('cloth', shell(-0.006, true), [0, 0, 0], { tint: inside }); for (const s of [-1, 1]) rod(kit, [[s * 0.045, -0.115, 0.165], [s * 0.052, -0.2, 0.175], [s * 0.048, -0.29, 0.18]], 0.0028, { name: 'cloth', tint: '#c9c2a8', seg: 5 });
  }
  if (blood) kit.put('dried', mark(form((u, v) => on(0.3 - u * 0.27, 0.86 - v * 0.4, 0.013), 10, 10), blood > 0.5 ? 'splash' : 'wiped'), [0, 0, 0], { uv: 'own' });
  kit.put('cloth', new THREE.TorusGeometry(0.014, 0.0025, 4, 10, PI), [0, 0.006, 0.055], { tint: '#1c1c1c' });   // the loop it hangs by
}
const COATS = [
  rnd => ({ tint: '#d9dcd2', inside: '#8f938b', long: 0.96, pen: true, blood: rnd() < 0.5 ? rnd() : 0 }), rnd => ({ tint: '#ced4cb', inside: '#8b918c', long: 0.9, pen: true, blood: rnd() < 0.3 ? 0.9 : 0 }),
  rnd => ({ tint: rnd.pick(['#4c4a47', '#5f4a38', '#2f3c50']), inside: '#6b3f34', long: 1, wide: 1.06, buttons: '#191512', flaps: true }), rnd => ({ tint: rnd.pick(['#8a7450', '#7f785f']), inside: '#4a4030', long: 1, wide: 1.04, buttons: '#4a3522', flaps: true, belt: true }),
  rnd => ({ tint: rnd.pick(['#a8842a', '#4d6350', '#7a3a34']), inside: '#262a2a', long: 0.82, wide: 1.06, collar: 'hood', buttons: '#23201c', flaps: true })
];
// What hangs between them, from the hook down
const BETWEEN = {
  umbrella(kit, rnd) {
    const tint = rnd.pick(['#23262b', '#23262b', '#3f2430', '#2c3f38']), folds = (u, v) => abs(cos(4 * 2 * PI * u + v * 2.2)), wide = between([[0, 0.012], [0.08, 0.02], [0.75, 0.036], [0.93, 0.03], [1, 0.013]]);
    kit.within([0, 0, 0.055], [0, 0.5, 0.04], () => {
      kit.put('wood', sweep([[0.05, -0.035, 0], ...arc(0.0275, 0, PI, 8, 0.0225, -0.012).map(([x, y]) => [x, y, 0]), [-0.005, -0.06, 0], [-0.005, -0.15, 0]].map(V), ring(0.0085, 8)), [0, 0, 0], wooden('#6b4226')); cyl(kit, 'chrome', 0.0095, 0.012, [-0.005, -0.152, 0], { tint: '#c9b476' }); cyl(kit, 'steel', 0.0045, 0.62, [-0.005, -0.46, 0], { tint: '#9aa39f', seg: 6 });
      kit.put('cloth', form((u, v) => { const r = wide(v) * (0.62 + 0.38 * folds(u, v)); return [cos(-2 * PI * u) * r - 0.005, -0.78 + v * 0.58, sin(-2 * PI * u) * r]; }, 40, 12, { round: true, shade: (u, v) => 0.5 + 0.6 * folds(u, v) }), [0, 0, 0], { tint });
      cyl(kit, 'cloth', 0.034, 0.02, [-0.005, -0.42, 0], { tint, seg: 14 }); cyl(kit, 'plastic', 0.006, 0.006, [-0.005, -0.42, 0.036], { lie: 'z', tint: '#c9b476', seg: 7 });
    });
  },
  stethoscope(kit) {
    const o = { name: 'rubber', tint: '#2b4a52', seg: 7, n: 5, r: 0.05 };
    for (const s of [-1, 1]) { rod(kit, [[s * 0.012, 0.0, 0.04], [s * 0.034, -0.07, 0.045], [s * 0.034, -0.22, 0.05], [0, -0.32, 0.055]], 0.0055, o); rod(kit, [[s * 0.012, 0.004, 0.04], [s * 0.03, 0.022, 0.05], [s * 0.05, -0.03, 0.075], [s * 0.045, -0.13, 0.085], [s * 0.026, -0.15, 0.085]], 0.004, { seg: 7, r: 0.02, name: 'chrome', tint: '#d6dcda' }); kit.put('rubber', new THREE.SphereGeometry(0.0075, 8, 6), [s * 0.024, -0.151, 0.085], { tint: '#1c1e1f' }); }
    rod(kit, [[0, -0.31, 0.055], [0, -0.42, 0.055], [0.03, -0.5, 0.05], [0.01, -0.57, 0.05]], 0.0065, o);
    kit.within([0.008, -0.592, 0.05], [0.2, 0.3, 0], () => { cyl(kit, 'chrome', 0.024, 0.008, [0, 0, 0.006], { lie: 'z', tint: '#d6dcda', seg: 18 }); cyl(kit, 'plastic', 0.0205, 0.002, [0, 0, 0.011], { lie: 'z', tint: '#e8ebe6', seg: 18 }); cyl(kit, 'chrome', 0.015, 0.012, [0, 0, -0.006], { lie: 'z', tint: '#d6dcda', seg: 12 }); });
  },
  scarf(kit, rnd) {
    const [a, b] = rnd.pick([['#7a2f2a', '#c9b98f'], ['#3f5a4a', '#a3a88f'], ['#33415c', '#8f9aa8']]), knit = (u, v) => 0.86 + 0.14 * sin(u * 70);
    for (const [s, long, z] of [[-1, 0.62, 0.05], [1, 0.46, 0.075]]) { const k = rnd() * 6, at = (u, q) => [s * 0.024 + (u - 0.5) * (0.045 + 0.08 * soft(0, 0.35, q)) + 0.008 * sin(q * 6 + k), 0.012 * (1 - q * 6 > 0 ? 1 - q * 6 : 0) - q * long, z + 0.014 * sin(u * 9 + k + q) * soft(0, 0.3, q)]; for (let i = 0; i < 6; i++) kit.put('cloth', form((u, v) => at(u, (i + 1 - v) / 6), 10, 3, { shade: knit }), [0, 0, 0], { tint: i % 2 ? b : a }); for (let i = 0; i < 9; i++) { const [x, y, w] = at((i + 0.5) / 9, 1); bar(kit, 'cloth', [x, y + 0.004, w], [x + rnd.of(-0.006, 0.006), y - 0.045, w], 0.0028, { tint: i % 2 ? a : b, seg: 4 }); } }
  },
  bag(kit, rnd) {
    const tint = rnd.pick(['#5a3a26', '#3a2f2a', '#6b3029']); kit.within([0, 0, 0], [0, 0, rnd.of(-0.05, 0.05)], () => {
      kit.put('leather', sweep([[-0.115, -0.44, 0.07], [-0.1, -0.3, 0.068], [-0.018, -0.02, 0.05], [0, 0.004, 0.048], [0.018, -0.02, 0.05], [0.1, -0.3, 0.068], [0.115, -0.44, 0.07]].map(V), corners(0.022, 0.005, 0.002, 1), { up: [0, 0, 1] }), [0, 0, 0], { tint });
      kit.put('leather', mould(0.26, 0.21, 0.085, { r: 0.035, soft: 0.02, n: 5 }), [0, -0.48, 0.068], { tint, hit: 'cloth' }); kit.put('leather', mould(0.268, 0.135, 0.012, { r: 0.045, soft: 0.004, n: 5 }), [0, -0.435, 0.113], { turn: [-0.03, 0, 0], tint }); kit.put('leather', mould(0.03, 0.1, 0.006, { r: 0.008, soft: 0.002, n: 2 }), [0, -0.49, 0.123], { tint: '#2a1c14' }); kit.put('chrome', mould(0.042, 0.032, 0.006, { r: 0.006, soft: 0.001, n: 2, holes: [[0, 0, 0.026, 0.016]] }), [0, -0.505, 0.127], { tint: '#c9b476' }); for (const s of [-1, 1]) kit.put('chrome', new THREE.TorusGeometry(0.013, 0.0028, 5, 12), [s * 0.114, -0.425, 0.074], { tint: '#c9b476' });
    });
  }
};
// A board with four double hooks. Every other one has a coat, they need the room, and what is wide hangs at an end
export function hooks(kit, rnd) {
  const tint = rnd.pick(['#6b4d33', '#5a4632', '#7f7a68']), first = rnd() < 0.5 ? 0 : 1;
  kit.put('wood', mould(1.24, 0.12, 0.024, { r: 0.012, soft: 0.006, n: 2 }), [0, 1.68, 0.014], wooden(tint)); for (const s of [-1, 1]) for (const y of [1.65, 1.71]) cyl(kit, 'steel', 0.007, 0.004, [s * 0.59, y, 0.027], { lie: 'z', tint: '#9aa39f', seg: 8 });
  for (let i = 0; i < 4; i++) kit.within([-0.45 + i * 0.3, 1.64, 0], 0, () => {
    const o = { name: 'steel', tint: '#a08f62', seg: 7, n: 4 };
    kit.put('steel', mould(0.03, 0.095, 0.006, { r: 0.014, soft: 0.002, n: 3 }), [0, 0.04, 0.029], { tint: '#a08f62' }); for (const y of [0.01, 0.072]) cyl(kit, 'steel', 0.0045, 0.003, [0, y, 0.0325], { lie: 'z', tint: '#4a4536', seg: 6 });
    rod(kit, [[0, 0.055, 0.03], [0, 0.05, 0.075], [0, 0.095, 0.09]], 0.006, { ...o, r: 0.03 }); kit.put('steel', new THREE.SphereGeometry(0.0105, 9, 7), [0, 0.1, 0.092], { tint: '#a08f62' }); rod(kit, [[0, 0.02, 0.03], [0, -0.012, 0.045], [0, -0.006, 0.066], [0, 0.018, 0.066]], 0.005, { ...o, r: 0.018 });
    if (i % 2 === first) { if (rnd() < 0.95) coat(kit, rnd, rnd.pick(COATS)(rnd)); } else if (rnd() < 0.72) kit.within([0, 0.002, 0], 0, () => BETWEEN[rnd.pick(i % 3 ? ['umbrella', 'stethoscope', 'stethoscope'] : ['umbrella', 'scarf', 'scarf', 'bag', 'bag'])](kit, rnd));
  });
}

// ---- A cell with padded walls
// Cushions sewn down with buttons in diamonds. The grid follows the seams, so creases stay sharp with few triangles
const PAD = { w: 0.624, h: 1.036, nu: 16, nv: 32, step: 8 }, { nu, nv, step } = PAD;
const deep = (i, j) => { const near = v => { const m = ((v % step) + step) % step; return min(m, step - m); }, edge = min(i, nu - i, j, nv - j), d = min(near(i + j) * 0.7, near(i - j) * 0.7, edge * 1.2), k = min(1, d / 2.4), pin = Math.exp(-((hypot(((i + 4) % step) - 4, ((j + 4) % step) - 4) / 1.1) ** 2)) * ((floor((i + 4) / step) + floor((j + 4) / step)) % 2 ? 0 : 1); return edge <= 0 ? 0.012 : 0.034 + 0.052 * Math.sqrt(1 - (1 - k) ** 2) - 0.008 * pin; };
function cushion(kit, rnd, tint, k) {
  const { w, h } = PAD, pos = [], col = [], index = [], n = nu + 1, soiled = rnd() * 6, dirt = (i, j) => 0.93 + 0.07 * sin(i * 0.5 + soiled) * sin(j * 0.33 + soiled * 2) - 0.12 * k * soft(10, 0, j);
  const at = (x, y) => { const i = max(0, min(nu, (x / w + 0.5) * nu)), j = max(0, min(nv, (y / h + 0.5) * nv)), a = min(nu - 1, floor(i)), b = min(nv - 1, floor(j)), u = i - a, v = j - b; return (deep(a, b) * (1 - u) + deep(a + 1, b) * u) * (1 - v) + (deep(a, b + 1) * (1 - u) + deep(a + 1, b + 1) * u) * v; };
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const z = deep(i, j), s = dirt(i, j) * (0.5 + 0.5 * soft(0.015, 0.075, z)); pos.push((i / nu - 0.5) * w, (j / nv - 0.5) * h, z); col.push(s, s * 0.985, s * 0.95); }
  const cell = (list, i, j, a, m) => { const b = a + 1, c = a + m, d = c + 1; if ((i - j + 8 * step) % step === 0 || ((i + j + 1) % step && (i + j) % 2)) list.push(a, b, d, a, d, c); else list.push(a, b, c, b, d, c); };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) cell(index, i, j, j * n + i, n);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index); g.computeVertexNormals(); kit.put('leather', g, [0, 0, 0], { tint });
  for (let j = 4; j < nv; j += 4) for (let i = 4; i < nu; i += 4) if ((i % step === 0) === (j % step === 0) && rnd() < 0.94) kit.put('leather', new THREE.ConeGeometry(0.0125, 0.007, 7, 1, true).rotateX(PI / 2), [(i / nu - 0.5) * w, (j / nv - 0.5) * h, deep(i, j) + 0.0035], { tint: '#6f654e' });
  // A stain over a x b cells of the grid, it is cut into the same triangles, so nothing of the cover comes through
  const stain = (i0, j0, a, b, what, name) => { const p = [], uv = [], list = []; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { p.push(((i0 + i) / nu - 0.5) * w, ((j0 + j) / nv - 0.5) * h, deep(i0 + i, j0 + j) + 0.002); uv.push(i / a, j / b); } for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) cell(list, i0 + i, j0 + j, j * (a + 1) + i, a + 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(list); g.computeVertexNormals(); kit.put(name, mark(g, what), [0, 0, 0], { uv: 'own' }); };
  return { at, stain };
}
// One column of it, two cushions high, or only the upper one over something that stands there
export const COLUMN = 0.63, padded = { full: [0.07, 2.25], upper: [1.12, 2.25] };
export function column(kit, rnd, upper = false) {
  const tint = '#bdb296', Y = 0.12, { w, h } = PAD, tall = 2 * h + 0.012, low = upper ? Y + h + 0.006 : Y;
  kit.shape(new THREE.BoxGeometry(COLUMN, Y + tall - low, 0.08), [0, (Y + tall + low) / 2, 0.04], 'cloth');
  for (let j = upper ? 1 : 0; j < 2; j++) kit.within([0, Y + h / 2 + j * (h + 0.012), 0], 0, () => {
    const { at, stain } = cushion(kit, rnd, tint, 1 - j);
    if (rnd() < 0.22) stain(1 + floor(rnd() * 5), 2 + floor(rnd() * 16), 10, 13, ...rnd.pick([['dirt', 'grime'], ['dirt2', 'grime'], ['splash', 'dried'], ['wiped', 'dried']]));
    else if (rnd() < 0.12) stain(2 + floor(rnd() * 8), 6 + floor(rnd() * 16), 5, 6, 'hand', 'dried');
    if (rnd() < 0.14) {
      // Torn open: the lips of the cover stand up around the foam
      const x = rnd.of(-0.1, 0.1), y = rnd.of(-0.3, 0.3), a = rnd.of(0.1, 0.15), lean = rnd.of(-0.5, 0.5), rim = t => { const u = cos(t) * a, v = sin(t) * a * 0.34 * (1 + 0.28 * sin(t * 5 + y * 30)); return [x + u * cos(lean) - v * sin(lean), y + u * sin(lean) + v * cos(lean)]; };
      kit.put('cloth', form((u, v) => { const [px, py] = rim(u * 2 * PI), q = 1 - v, ax = x + (px - x) * q, ay = y + (py - y) * q; return [ax, ay, at(px, py) + 0.004 + 0.03 * dome(q) + 0.007 * sin(ax * 170 + ay * 90) * sin(ay * 210) * (1 - q)]; }, 20, 6, { round: true, shade: (u, v) => 0.62 + 0.38 * v }), [0, 0, 0], { tint: '#b39c66' });
      kit.put('leather', form((u, v) => { const t = u * 2 * PI, [px, py] = rim(t), q = 1 + 0.32 * (1 - v) + 0.05 * sin(t * 9), ax = x + (px - x) * q, ay = y + (py - y) * q; return [ax, ay, at(ax, ay) + (v < 0.3 ? 0.001 : 0.018 + 0.008 * sin(t * 4 + x * 40))]; }, 26, 3, { round: true, shade: (u, v) => 0.8 - 0.3 * v }), [0, 0, 0], { tint });
    } else if (rnd() < 0.16) {
      // Days somebody counted
      const x = rnd.of(-0.2, 0.02), y = rnd.of(-0.2, 0.3); for (let q = 0, m = 4 + floor(rnd() * 11); q < m; q++) { const five = q % 5 === 4, u = x + floor(q / 5) * 0.085 + (five ? 0.022 : q % 5 * 0.0145), lean = five ? 1.1 : rnd.of(-0.1, 0.1); kit.put('gloom', form((a, b) => { const l = (b - 0.5) * (five ? 0.075 : 0.062), px = u + sin(lean) * l + (a - 0.5) * 0.0042 * (1.3 - b * 0.6), py = y + cos(lean) * l; return [px, py, at(px, py) + 0.0025]; }, 1, 5), [0, 0, 0], { tint: '#6a5a48' }); }
    }
  });
  // Piping at its sides and between the two, and boards with nails
  for (const x of [-1, 1]) kit.put('leather', sweep([low, Y + tall].map(y => V([x * COLUMN / 2, y, 0.014])), ring(0.008, 4)), [0, 0, 0], { tint: '#8a7f66' }); if (!upper) kit.put('leather', sweep([-1, 1].map(x => V([x * COLUMN / 2, Y + tall / 2, 0.014])), ring(0.008, 5)), [0, 0, 0], { tint: '#8a7f66' });
  for (const y of [low - 0.022, Y + tall + 0.022]) { kit.box('trim', COLUMN + 0.002, 0.044, 0.03, [0, y - 0.022, 0.015], wooden('#5a4a38', { edge: 0 })); for (let i = 0; i < 4; i++) kit.put('steel', new THREE.CircleGeometry(0.0065, 6), [(i - 1.5) * 0.16, y, 0.0306], { tint: '#8f8a7a' }); }
}
export function padding(kit, rnd) { for (const s of [-1, 1]) kit.within([s * COLUMN / 2, 0, 0], 0, () => column(kit, rnd)); }
const dome = q => Math.sqrt(max(0, 1 - q * q));

// ---- Wall bars
export function wallBars(kit, rnd) {
  const LOW = 0.1, HIGH = 2.42, X = 0.44, N = 14, wood = '#b08a56', rung = i => i === N - 1 ? [HIGH - 0.1, 0.165] : [LOW + 0.17 + i * 0.152, 0.098];
  // The sides are cut from one plank, above they reach out for the highest bar
  const side = [[0.028, LOW], [0.118, LOW], [0.124, LOW + 0.02], [0.124, HIGH - 0.34], [0.135, HIGH - 0.26], [0.19, HIGH - 0.17], ...arc(0.034, -0.4, PI / 2, 5, 0.162, HIGH - 0.034), [0.028, HIGH]];
  for (const s of [-1, 1]) {
    kit.put('wood', cut(side, 0.042, { e: 0.005 }).rotateY(-PI / 2).translate(s * X + 0.021, 0, 0), [0, 0, 0], wooden(wood, { hit: 'wood' }));
    for (let i = 0; i < N; i++) { const [y, z] = rung(i); cyl(kit, 'wood', 0.0125, 0.004, [s * (X + 0.0215), y, z], { lie: 'x', tint: '#6f4d2c', seg: 9 }); }
    // Irons that hold it on the wall
    for (const y of [0.42, 1.25, 2.12]) { kit.box('steel', 0.06, 0.05, 0.005, [s * (X + 0.05), y - 0.025, 0.003], { tint: '#59615f', edge: 0 }); kit.box('steel', 0.004, 0.05, 0.075, [s * (X + 0.0225), y - 0.025, 0.038], { tint: '#59615f', edge: 0 }); cyl(kit, 'steel', 0.0085, 0.006, [s * (X + 0.062), y, 0.0085], { lie: 'z', tint: '#a9b1ae', seg: 6 }); for (const z of [0.045, 0.063]) cyl(kit, 'steel', 0.006, 0.004, [s * (X + 0.026), y, z], { lie: 'x', tint: '#a9b1ae', seg: 6 }); }
  }
  // Oval bars, worn pale where hands held them. One may be broken, one may be gone
  const broken = rnd() < 0.55 ? 3 + floor(rnd() * 7) : -1, gone = rnd() < 0.3 ? 2 + floor(rnd() * 9) : -1, oval = ring(1, 10).map(([a, b]) => [a * 0.0145, b * 0.02]), pale = new THREE.Color();
  for (let i = 0; i < N; i++) {
    if (i === gone && i !== broken) continue;
    const [y, z] = rung(i), tint = '#' + pale.set('#a67c45').multiplyScalar(rnd.of(0.86, 1.1)).getHexString(), stick = points => { const g = sweep(points.map(V), oval), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let k = 0; k < p.count; k++) c.fill(0.8 + 0.26 * soft(0.4, 0.12, abs(p.getX(k))), k * 3, k * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); kit.put('trim', g, [0, 0, 0], { tint, hit: 'wood' }); };
    if (i !== broken) { stick([-X, -0.36, -0.14, 0.14, 0.36, X].map(x => [x, y - 0.003 * (1 - (x / X) ** 2), z])); continue; }
    const at = rnd.of(-0.15, 0.15);
    for (const s of [-1, 1]) { const end = [at + s * 0.02, y - (s < 0 ? 0.075 : 0.045), z + 0.03]; stick([[s * X, y, z], [(s * X + at) / 2, (y + end[1]) / 2 + 0.006, z + 0.012], end]); for (let k = 0; k < 5; k++) { const a = k * 1.3; kit.put('wood', new THREE.ConeGeometry(0.0055, rnd.of(0.03, 0.075), 4).rotateZ(s * PI / 2), [end[0] - s * 0.016, end[1] + 0.012 * cos(a), end[2] + 0.009 * sin(a)], { turn: [0, 0, rnd.of(-0.15, 0.15)], tint: '#d3b07a' }); } }
  }
  // Somebody left a towel on it, a rubber band, or a strap with a buckle
  const u = rnd.of(-0.2, 0.2), bars = [5, 6, 7, 8].filter(i => abs(i - broken) > 1 && i !== gone), i = rnd.pick(bars), [y, z] = rung(i), what = rnd();
  if (what < 0.4) over(kit, rnd, [[y - 0.3, z - 0.034], [y - 0.05, z - 0.03], [y + 0.022, z - 0.012], [y + 0.022, z + 0.014], [y - 0.05, z + 0.031], [y - 0.42, z + 0.034]], 0.3, rnd.pick(['#c9ccc0', '#8fae9f', '#a9b7c4']), { x: u });
  else if (what < 0.65) for (const s of [-1, 1]) rod(kit, [[u, y + 0.021, z - 0.018 * s], [u + s * 0.012, y - 0.02, z + 0.022], [u + s * 0.05, y - 0.35, z + 0.03], [u + s * 0.02, y - 0.62, z + 0.034], [u - 0.004 * s, y - 0.64, z + 0.034]], 0.0065, { name: 'rubber', tint: '#a3432f', seg: 7, r: 0.08 });
  else { kit.put('leather', sweep([[u, y - 0.44, z + 0.026], [u, y - 0.03, z + 0.026], [u, y + 0.021, z + 0.012], [u, y + 0.022, z - 0.012], [u, y - 0.04, z - 0.024], [u + 0.01, y - 0.36, z - 0.022]].map(V), corners(0.04, 0.004, 0.0015, 1), { up: [0, 0, 1] }), [0, 0, 0], { tint: '#5a3a22' }); kit.put('chrome', mould(0.056, 0.046, 0.006, { r: 0.008, soft: 0.001, n: 2, holes: [[0, 0, 0.04, 0.028]] }), [u, y - 0.44, z + 0.03], { tint: STEEL }); for (let q = 0; q < 5; q++) cyl(kit, 'dark', 0.003, 0.0015, [u, y - 0.12 - q * 0.035, z + 0.029], { lie: 'z', seg: 6 }); }
}

// ---- The board with tools
// Every tool: { at: [x, y] on the board, shape: its outline there, which is painted on the board and stays when it is gone, draw(kit, rnd) } around `at`, what hangs goes down
const turned = (kit, name, profile, at, { seg = 10, ...o } = {}) => kit.put(name, upright(profile, seg, 0.001), at, o), TOOL = '#8f9896', GRIPS = ['#a3261a', '#c79a22', '#2f5f8a', '#2f6b46', '#26292b'];
const spanner = k => [...arc(0.017 * k, 0.32, PI - 0.32, 7), [-0.0065 * k, -0.034 * k], [-0.006 * k, -0.145 * k], [-0.013 * k, -0.158 * k], [-0.016 * k, -0.175 * k], [-0.0085 * k, -0.187 * k], [-0.0085 * k, -0.171 * k], [0.0065 * k, -0.169 * k], [0.0075 * k, -0.184 * k], [0.016 * k, -0.17 * k], [0.013 * k, -0.156 * k], [0.006 * k, -0.145 * k], [0.0065 * k, -0.034 * k]];
const SAW = [[0, 0.012], [0.02, 0.05], [0.4, 0.028], [0.4, -0.012], [0, -0.075]], HEAD = [[-0.062, 0.018], [-0.062, -0.016], [-0.04, -0.016], [-0.032, -0.009], [-0.016, -0.014], [0.016, -0.014], [0.05, -0.012], [0.082, -0.03], [0.07, -0.002], [0.045, 0.014], [0.016, 0.018], [-0.032, 0.013], [-0.04, 0.018]];
const AXE = [[-0.014, 0.024], [0.016, 0.024], [0.03, 0.022], [0.09, 0.048], ...arc(0.105, 0.42, -0.62, 6, -0.006, 0.004), [0.034, -0.02], [0.016, -0.022], [-0.014, -0.022]], ADJUST = [[-0.026, 0.03], [-0.012, 0.036], [-0.01, 0.012], [0.012, 0.012], [0.014, 0.034], [0.028, 0.024], [0.03, -0.004], [0.014, -0.032], [0.009, -0.05], [0.012, -0.2], [0.006, -0.212], [-0.006, -0.212], [-0.012, -0.2], [-0.009, -0.05], [-0.022, -0.03], [-0.032, 0]];
const handle = (kit, name, from, to, w, o) => kit.put(name, sweep(Array.from({ length: 9 }, (_, i) => V([0, from + (to - from) * i / 8, 0.03])), ring(1, 9).map(([a, b]) => [a * w, b * w * 0.72]), { up: [0, 0, 1], size: i => [0.78, 0.8, 0.78, 0.8, 0.9, 1.02, 1.08, 1.05, 0.9][i] }), [0, 0, 0], o);
const TOOLS = [
  { at: [-0.44, 1.8], shape: [HEAD, [[-0.012, -0.012], [0.012, -0.012], [0.016, -0.3], [-0.016, -0.3]]], draw(kit) { kit.put('chrome', cut(HEAD, 0.022, { e: 0.003 }), [0, 0, 0.019], { tint: TOOL }); cyl(kit, 'chrome', 0.0175, 0.02, [-0.062, 0.001, 0.03], { lie: 'x', tint: TOOL, seg: 14 }); handle(kit, 'wood', 0.02, -0.3, 0.016, wooden('#a87a48')); } },
  { at: [-0.29, 1.8], shape: [AXE, [[-0.012, -0.02], [0.012, -0.02], [0.016, -0.34], [-0.016, -0.34]]], draw(kit, rnd) { kit.put('steel', cut(AXE, 0.022, { e: 0.007 }), [0, 0, 0.019], { tint: '#7f8886' }); kit.put('chrome', cut([[0.082, 0.045], ...AXE.slice(4, 11), [0.082, -0.05], [0.088, 0]], 0.008, { e: 0.002 }), [0.0015, 0, 0.026], { tint: '#c3cbc8' }); handle(kit, 'wood', 0.028, -0.34, 0.0165, wooden('#8f3226')); if (rnd() < 0.7) kit.put('dried', mark(new THREE.PlaneGeometry(0.1, 0.1), 'splash'), [0.052, 0.0, 0.0425], { uv: 'own' }); } },
  // A saw with teeth, its handle has a hole for the hand
  { at: [-0.03, 1.83], shape: [SAW, [[-0.1, 0.03], [0.01, 0.05], [0.02, -0.08], [-0.05, -0.1], [-0.1, -0.05]]], draw(kit) {
    const n = 34, teeth = Array.from({ length: n * 2 }, (_, i) => { const t = i / (n * 2); return [0.4 - t * 0.38, -0.012 - t * 0.061 - (i % 2 ? 0.007 : 0)]; }); kit.put('chrome', cut([[0, 0.02], [0.02, 0.05], [0.4, 0.028], ...teeth, [0, -0.07]], 0.0016, { e: 0 }), [0, 0, 0.026], { tint: '#a9b1ae' });
    kit.put('wood', cut([[0.035, 0.045], [0.02, 0.058], [-0.03, 0.05], [-0.062, 0.062], [-0.08, 0.05], [-0.078, 0.03], [-0.092, -0.03], [-0.108, -0.06], [-0.1, -0.075], [-0.075, -0.072], [-0.05, -0.088], [0.0, -0.082], [0.022, -0.06], [0.04, -0.03]], 0.021, { e: 0.005, holes: [[[-0.012, 0.024], [-0.045, 0.022], [-0.056, 0.008], [-0.066, -0.032], [-0.058, -0.046], [-0.02, -0.05], [-0.006, -0.036]]] }), [0, 0, 0.0165], wooden('#9a6a3a')); for (const [x, y] of [[0.018, 0.03], [0.024, -0.005], [0.012, -0.045]]) cyl(kit, 'chrome', 0.0065, 0.004, [x, y, 0.039], { lie: 'z', tint: '#c9b476', seg: 9 });
  } },
  { at: [0.46, 1.82], shape: [ADJUST], draw(kit) { kit.put('chrome', cut(ADJUST, 0.012, { e: 0.003, holes: [arc(0.0055, 0, 2 * PI * 0.9, 8, 0, -0.193)] }), [0, 0, 0.022], { tint: TOOL }); cyl(kit, 'chrome', 0.0075, 0.016, [0.004, -0.004, 0.034], { lie: 'x', tint: '#6f7876', seg: 9 }); } },
  // Spanners from the largest to the smallest
  ...[1.25, 1.08, 0.94, 0.8, 0.68].map((k, i) => ({ at: [0.03 + i * 0.058, 1.66], shape: [spanner(k)], draw(kit) { kit.put('chrome', cut(spanner(k), 0.007, { e: 0.0015, holes: [arc(0.0098 * k, 0, 2 * PI * 0.9, 9)] }), [0, 0, 0.022], { turn: [0, 0, (i % 3 - 1) * 0.03], tint: '#b9c1be' }); } })),
  // A large wrench for pipes
  { at: [0.46, 1.52], shape: [[[-0.03, 0.05], [0.04, 0.05], [0.03, -0.03], [0.014, -0.06], [0.018, -0.3], [-0.018, -0.3], [-0.014, -0.06], [-0.03, -0.02]]], draw(kit) {
    kit.put('steel', cut([[0.024, 0.014], [0.03, -0.028], [0.013, -0.062], [0.012, -0.24], [0.018, -0.285], [0.01, -0.3], [-0.01, -0.3], [-0.018, -0.285], [-0.012, -0.24], [-0.013, -0.062], [-0.026, -0.03], [-0.026, -0.002], [0.002, -0.002], [0.002, 0.014]], 0.02, { e: 0.004 }), [0, 0, 0.018], { tint: '#a02a1e' });
    kit.put('chrome', cut([[-0.022, -0.06], [-0.008, -0.06], [-0.008, 0.03], [0.03, 0.03], [0.036, 0.046], [0.022, 0.058], [-0.012, 0.058], [-0.022, 0.044]], 0.013, { e: 0.002 }), [0, 0, 0.0215], { tint: '#7f8886' }); cyl(kit, 'chrome', 0.0125, 0.017, [-0.014, -0.036, 0.029], { tint: '#6f7876', seg: 12 }); for (let i = 0; i < 6; i++) for (const y of [0.0145, 0.028]) kit.box('chrome', 0.0022, 0.004, 0.012, [0.004 + i * 0.0045, y - 0.002, 0.028], { edge: 0, tint: '#5f6866' });
  } },
  // Pliers with red handles
  { at: [-0.44, 1.38], shape: [[[-0.012, 0.045], [0.012, 0.045], [0.018, 0], [0.034, -0.06], [0.026, -0.15], [-0.026, -0.15], [-0.034, -0.06], [-0.018, 0]]], draw(kit) { for (const s of [-1, 1]) { kit.put('chrome', cut([[s * 0.0008, 0.046], [s * 0.008, 0.046], [s * 0.017, 0.012], [s * 0.016, -0.008], [s * 0.008, -0.018], [-s * 0.01, -0.012], [-s * 0.006, 0.006], [s * 0.0008, 0.012]], 0.011, { e: 0.002 }), [0, 0, 0.02 + (s > 0 ? 0.0015 : 0)], { tint: TOOL }); rod(kit, [[s * 0.006, -0.008, 0.026], [s * 0.027, -0.05, 0.026], [s * 0.028, -0.1, 0.026], [s * 0.021, -0.15, 0.026]], 0.0075, { name: 'plastic', tint: '#a3261a', seg: 8, r: 0.03 }); } cyl(kit, 'chrome', 0.0075, 0.016, [0, -0.002, 0.027], { lie: 'z', tint: '#6f7876', seg: 10 }); } },
  // A saw for metal
  { at: [-0.2, 1.41], shape: [[[-0.1, 0.02], [0.17, 0.02], [0.17, -0.09], [-0.13, -0.09], [-0.17, -0.03], [-0.1, 0]]], draw(kit) {
    rod(kit, [[-0.1, -0.078, 0.028], [-0.1, 0.012, 0.028], [0.165, 0.012, 0.028], [0.165, -0.078, 0.028]], 0.0065, { tint: '#2f5f8a', seg: 8, r: 0.03 }); kit.box('chrome', 0.27, 0.013, 0.0014, [0.032, -0.082, 0.028], { edge: 0, tint: '#5f6866' }); for (const x of [-0.1, 0.165]) cyl(kit, 'chrome', 0.007, 0.012, [x, -0.077, 0.028], { lie: 'z', tint: TOOL, seg: 8 });
    kit.put('plastic', sweep([[-0.105, 0.005, 0.028], [-0.128, -0.02, 0.028], [-0.142, -0.06, 0.028], [-0.138, -0.105, 0.028]].map(V), corners(0.022, 0.03, 0.009, 2), { up: [0, 0, 1], size: i => [0.8, 1, 1.05, 0.95][i] }), [0, 0, 0], { tint: '#23282b' });
  } },
  // A cable rolled up
  { at: [0.23, 1.36], shape: [arc(0.105, 0, 2 * PI * 0.97, 18, 0, -0.075)], draw(kit, rnd) { const tint = rnd.pick(['#b35a1e', '#23282b', '#a3432f']); kit.put('rubber', sweep(Array.from({ length: 81 }, (_, i) => { const t = i / 80, a = t * 2 * PI * 5 + PI / 2, r = 0.083 + 0.011 * sin(i * 0.9) + 0.006 * sin(i * 2.3); return V([cos(a) * r, -0.075 + sin(a) * r * 1.08, 0.022 + t * 0.03]); }), ring(0.0058, 6)), [0, 0, 0], { tint }); for (const y of [-0.165, 0.015]) kit.box('plastic', 0.03, 0.012, 0.05, [0.012, y - 0.006, 0.038], { edge: 0.003, tint: DARK }); rod(kit, [[0.09, -0.08, 0.05], [0.108, -0.14, 0.05], [0.115, -0.175, 0.045]], 0.0058, { name: 'rubber', tint, seg: 6 }); kit.box('plastic', 0.03, 0.045, 0.028, [0.115, -0.218, 0.031], { edge: 0.007, tint: DARK }); for (const s of [-1, 1]) cyl(kit, 'chrome', 0.0025, 0.02, [0.115 + s * 0.008, -0.228, 0.045], { tint: '#c9b476', seg: 6 }); } }
];
export function tools(kit, rnd) {
  const LOW = 1.06, W = 1.2, H = 0.86;
  kit.box('trim', W - 0.04, H - 0.04, 0.012, [0, LOW + 0.02, 0.006], { tint: '#93754c', edge: 0 }); for (const s of [-1, 1]) { kit.box('wood', 0.035, H, 0.03, [s * (W / 2 - 0.0175), LOW, 0.015], wooden('#5f452e', { edge: 0.004 })); kit.box('wood', W, 0.035, 0.03, [0, LOW + (s > 0 ? H - 0.035 : 0), 0.0155], wooden('#5f452e', { edge: 0.004 })); for (const y of [0.06, H - 0.06]) cyl(kit, 'steel', 0.006, 0.003, [s * (W / 2 - 0.0175), LOW + y, 0.031], { lie: 'z', tint: '#9aa39f', seg: 7 }); }
  // Holes all over it, one shape for all
  { const pos = [], six = arc(0.0048, 0, 2 * PI, 5); for (let j = 0; j < 15; j++) for (let i = 0; i < 22; i++) { const x = (i - 10.5) * 0.05, y = LOW + 0.08 + j * 0.05; for (let k = 1; k < 4; k++) for (const [a, b] of [six[0], six[k], six[k + 1]]) pos.push(x + a, y + b, 0.0125); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); kit.put('gloom', g, [0, 0, 0], {}); }
  const peg = (x, y) => rod(kit, [[x, y, 0.01], [x, y, 0.046], [x, y + 0.012, 0.05]], 0.003, { tint: '#a9b1ae', seg: 6, r: 0.01, n: 2 });
  for (const { at: [x, y], shape, draw } of TOOLS) kit.within([x, y, 0], 0, () => {
    for (const s of shape) { const mid = s.reduce(([a, b], [c, d]) => [a + c / s.length, b + d / s.length], [0, 0]), g = new THREE.ShapeGeometry(new THREE.Shape(s.map(([a, b]) => { const l = hypot(a - mid[0], b - mid[1]) || 1; return new THREE.Vector2(a + (a - mid[0]) / l * 0.006, b + (b - mid[1]) / l * 0.006); }))); kit.put('paper', g, [0, 0, 0.0129], { tint: '#3a3228' }); }
    if (rnd() < 0.86) draw(kit, rnd);
  });
  for (const [x, y] of [[-0.462, 1.774], [-0.418, 1.774], [-0.312, 1.77], [-0.268, 1.77], [0.01, 1.885], [0.27, 1.875], [0.46, 1.625], [0.438, 1.45], [0.482, 1.45], [-0.44, 1.36], [-0.17, 1.425], [0.23, 1.375]]) peg(x, y);
  // Screwdrivers in a rack, and a ledge with small things
  kit.put('wood', mould(0.36, 0.022, 0.05, { r: 0.004, soft: 0.002, n: 1 }), [-0.13, 1.205, 0.037], wooden('#7a5a38'));
  for (let i = 0; i < 6; i++) if (rnd() < 0.86) { const x = -0.28 + i * 0.06, k = 1 - i * 0.07, tint = GRIPS[i % 5]; turned(kit, 'plastic', [[0, 0.006], [0.004, 0.011], [0.05 * k, 0.0125], [0.075 * k, 0.0115], [0.088 * k, 0.006], [0.09 * k, 0]], [x, 1.216, 0.04], { tint, seg: 7 }); cyl(kit, 'chrome', 0.0032 * k, 0.1 * k, [x, 1.216 - 0.05 * k, 0.04], { tint: '#b9c1be', seg: 7 }); }
  kit.put('wood', mould(1.12, 0.016, 0.09, { r: 0.004, soft: 0.002, n: 1 }), [0, 1.1, 0.055], wooden('#7a5a38'));
  const y = 1.108, small = [
    x => { turned(kit, 'plastic', [[0, 0], [0, 0.031], [0.028, 0.031], [0.03, 0.028], [0.03, 0]], [x, y, 0.055], { tint: '#c79a22', seg: 14 }); turned(kit, 'dark', [[0.0301, 0], [0.0301, 0.014], [0.0305, 0]], [x, y, 0.055], {}); },
    x => { turned(kit, 'steel', [[0, 0], [0, 0.024], [0.1, 0.024], [0.108, 0.018], [0.112, 0.01], [0.128, 0.01], [0.13, 0]], [x, y, 0.055], { tint: '#8f2a20', seg: 14 }); turned(kit, 'plastic', [[0.02, 0.0243], [0.085, 0.0243]], [x, y, 0.055], { tint: '#d6d0ba', seg: 14 }); },
    x => { turned(kit, 'steel', [[0, 0], [0, 0.032], [0.052, 0.032], [0.052, 0.029], [0.034, 0.028], [0.034, 0]], [x, y, 0.055], { tint: '#9aa39f', seg: 14 }); for (let i = 0; i < 8; i++) { const a = rnd() * 6; bar(kit, 'chrome', [x + cos(a) * 0.012, y + 0.03, 0.055 + sin(a) * 0.012], [x + cos(a) * 0.027, y + rnd.of(0.05, 0.064), 0.055 + sin(a) * 0.027], 0.0018, { tint: '#7f8886', seg: 4 }); } },
    x => { kit.put('cloth', new THREE.TorusGeometry(0.026, 0.0125, 8, 18).rotateX(PI / 2), [x, y + 0.013, 0.055], { tint: '#6f7674' }); },
    x => { kit.box('plastic', 0.11, 0.042, 0.05, [x, y, 0.055], { tint: '#2f5f8a', edge: 0.006 }); kit.box('steel', 0.04, 0.006, 0.02, [x, y + 0.042, 0.055], { tint: '#9aa39f', edge: 0 }); }
  ];
  [-0.44, -0.3, 0.0, 0.16, 0.44].forEach(x => { if (rnd() < 0.85) small.splice(floor(rnd() * small.length), 1)[0](x); });
}

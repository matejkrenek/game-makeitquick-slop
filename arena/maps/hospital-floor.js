// Small things that lie on the floor of the hospital, each around the middle of its place: only seen, nobody is stopped by them. What lies in which room is FLOOR in hospital-walls.js.
// Every part is put in by itself, never joined with a large one: then the kit can leave the small ones out from afar
import * as THREE from 'three';
import { upright } from '../../duel/maps/large/kit.js';
import { LETTERS, PAGES, ROUND, printed } from './hospital-litter.js';
import { SHEETS as S, sheet } from './hospital-pictures.js';
import { mark } from './hospital-surfaces.js';
import { corners, mould, ring, rod, sweep, tub } from './shapes.js';
import { bar } from './things.js';

const { PI, sin, cos, abs, max, min, sqrt, floor, hypot } = Math, v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const CHROME = '#d5dad7', BLACK = '#1c1f20', RED = '#a3261a';
const around = (rnd, r, k = 0.5) => { const a = rnd() * 2 * PI, d = r * rnd() ** k; return [cos(a) * d, sin(a) * d]; };
const facets = g => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; };
const flat = (w, d, nx = 1, nz = 1) => new THREE.PlaneGeometry(w, d, nx, nz).rotateX(-PI / 2);
// The same place always moves the same way, so corners of neighbours stay together
const shaken = (g, by, k) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = q => by * sin(q * 7.1 + x * 91 + y * 57 * q + z * 73 + k); p.setXYZ(i, x + n(1), y + n(2), z + n(3)); } return g; };
const smooth = (points, n) => new THREE.CatmullRomCurve3(points.map(p => v3(...p)), false, 'centripetal').getPoints(n);
const cord = (kit, points, r, { n = 40, seg = 5, name = 'rubber', ...o } = {}) => kit.put(name, sweep(smooth(points, n), ring(r, seg)), [0, 0, 0], o);
// A round thing [[height, radius], ...], standing at `at` or lying with its axis along `way`
const turned = (kit, name, profile, at, { lies = false, way = 0, seg = 14, bevel = 0.0015, high = 0, ...o } = {}) => kit.put(name, lies ? upright(profile, seg, bevel).translate(0, -high / 2, 0).rotateZ(PI / 2) : upright(profile, seg, bevel), at, { turn: way, ...o });

// ---- Papers
// A sheet that does not lie flat: one corner rises, all of it is a little wavy
function sheetOf(w, d, rnd, curl = 0.02) {
  const g = flat(w, d, 4, 5), p = g.attributes.position, a = rnd() * 2 * PI, k = rnd() * 9, r = hypot(w, d) / 2;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), t = max(0, (x * cos(a) + z * sin(a)) / r - 0.25) / 0.75; p.setY(i, curl * t * t + 0.0016 * (1 + sin(x * 31 + z * 17 + k))); }
  g.computeVertexNormals(); return g;
}
const paper = (kit, rnd, what, at, turn = rnd() * 2 * PI, curl = rnd() < 0.4 ? rnd.of(0.02, 0.05) : 0.006, tint = rnd.pick(['#d8d6ca', '#c6c3b2', '#e2e0d6'])) => kit.put('litter', printed(what, sheetOf(0.21, 0.297, rnd, curl)), at, { uv: 'own', turn, tint });
export const page = (kit, at, turn, rnd) => paper(kit, rnd, rnd.pick(PAGES), at, turn);
const crumpled = (kit, rnd, [x, z]) => { const r = rnd.of(0.028, 0.04); kit.put('litter', printed('notes', facets(shaken(new THREE.IcosahedronGeometry(r, 1), r * 0.2, rnd() * 9))), [x, r * 0.8, z], { uv: 'own', tint: '#d8d6ca', turn: rnd() * 6 }); };
// A folder of card, `open` = how far its cover stands up, with sheets that slipped out
function folder(kit, rnd, [x, z], tint, open = 0) {
  kit.within([x, 0, z], rnd() * 2 * PI, () => {
    const w = 0.235, d = 0.31; kit.box('card', w, 0.0025, d, [0, 0.001, 0], { edge: 0, tint }); kit.put('card', new THREE.BoxGeometry(0.012, 0.0025, 0.085), [w / 2 + 0.005, 0.002, rnd.of(-0.09, 0.09)], { tint });
    for (let i = 0; i < 3; i++) paper(kit, rnd, rnd.pick(PAGES), [0.004 + rnd() * 0.02 * i, 0.004 + i * 0.0022, rnd.of(-0.012, 0.012) - i * 0.012], rnd.of(-0.05, 0.05), 0.003);
    kit.within([-w / 2, 0.012, 0], 0, () => { const g = printed('cover', flat(w, d, 5, 1)), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + w / 2, a = open * (1 + u); p.setXY(i, u * cos(a), u * sin(a)); } g.computeVertexNormals(); kit.put('litter', g, [0, 0, 0], { uv: 'own', tint }); });
  });
}
function clipboard(kit, rnd, [x, z]) {
  kit.within([x, 0, z], rnd() * 2 * PI, () => {
    kit.put('wood', mould(0.235, 0.32, 0.005, { r: 0.018, soft: 0.001, n: 2 }), [0, 0.0035, 0], { turn: [-PI / 2, 0, 0], uv: 'grain', tint: '#8f6a44' }); paper(kit, rnd, 'chart', [0, 0.0065, 0.008], 0, 0.012);
    kit.put('chrome', mould(0.11, 0.036, 0.006, { r: 0.008, soft: 0.002, n: 2 }), [0, 0.0115, -0.142], { turn: [-PI / 2 + 0.1, 0, 0], tint: CHROME }); kit.put('chrome', new THREE.CylinderGeometry(0.006, 0.006, 0.09, 8).rotateZ(PI / 2), [0, 0.016, -0.154], { tint: '#9aa19e' }); kit.put('chrome', new THREE.TorusGeometry(0.011, 0.002, 5, 10), [0, 0.018, -0.168], { turn: [-1.2, 0, 0], tint: CHROME });
  });
}
const pen = (kit, rnd, [x, z], tint) => kit.within([x, 0.0055, z], rnd() * 2 * PI, () => { kit.put('plastic', new THREE.CylinderGeometry(0.0045, 0.0045, 0.1, 7).rotateZ(PI / 2), [0, 0, 0], { tint: '#d8d6ca' }); kit.put('plastic', new THREE.CylinderGeometry(0.0055, 0.005, 0.045, 7).rotateZ(PI / 2), [0.045, 0, 0], { tint }); kit.put('chrome', new THREE.CylinderGeometry(0.004, 0.001, 0.014, 6).rotateZ(PI / 2), [-0.057, 0, 0], { tint: CHROME }); });

// ---- Rubble and glass
export const stone = (kit, rnd, r, [x, z], tint, name = 'plaster') => kit.put(name, facets(shaken(r > 0.03 ? new THREE.IcosahedronGeometry(r, 1) : new THREE.OctahedronGeometry(r, 0), r * 0.17, rnd() * 9)), [x, r * 0.42, z], { turn: [rnd() * 0.5, rnd() * 6, 0], tint, scale: [1, rnd.of(0.55, 0.8), rnd.of(0.7, 1)] });
// Half of a brick, one end is broken off
const brick = (kit, rnd, [x, z], long, y = 0) => { const g = new THREE.BoxGeometry(long, 0.065, 0.105, 4, 2, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / long + 0.5; if (u > 0.6) p.setX(i, p.getX(i) - long * 0.22 * (u - 0.6) * (1 + sin(p.getY(i) * 140 + p.getZ(i) * 90 + long * 99))); } kit.put('plaster', facets(shaken(g, 0.0018, long * 40)), [x, 0.034 + y, z], { turn: [0, rnd() * 6, y ? 0.35 : 0], tint: rnd.pick(['#8f4e38', '#7d4231']) }); };
// A flat piece with a broken edge: `n` corners about r from the middle
const broken = (rnd, r, n, long = 1) => { const s = new THREE.Shape(); for (let i = 0; i < n; i++) { const a = (i + rnd.of(-0.3, 0.3)) / n * 2 * PI, q = r * rnd.of(0.6, 1.15); s[i ? 'lineTo' : 'moveTo'](cos(a) * q * long, sin(a) * q); } s.closePath(); return s; };
const slab = (shape, thick) => new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).rotateX(-PI / 2);
const splinter = (kit, rnd, r, [x, z], y = 0.001) => kit.put('shard', slab(broken(rnd, r, r > 0.03 ? 4 + floor(rnd() * 3) : 3, rnd.of(1, 1.9)), 0.004), [x, y, z], { uv: 'own', turn: [r > 0.05 ? rnd.of(-0.06, 0.06) : 0, rnd() * 6, 0], tint: rnd.pick(['#ffffff', '#cfe6de', '#e6f2ee']) });

// ---- Bottles, tins, boxes
const JAR = {
  syrup: { h: 0.125, r: 0.032, side: [[0, 0], [0, 1], [0.66, 1], [0.76, 0.8], [0.8, 0.48], [0.88, 0.46], [0.88, 0]], glass: '#4a2208', cap: '#d9d8cc', from: 0.1, to: 0.6 },
  spirit: { h: 0.19, r: 0.038, side: [[0, 0], [0, 1], [0.7, 1], [0.8, 0.72], [0.84, 0.36], [0.91, 0.36], [0.91, 0]], glass: '#2b5f49', cap: '#23272a', from: 0.12, to: 0.55 },
  saline: { h: 0.21, r: 0.043, side: [[0, 0], [0, 1], [0.78, 1], [0.86, 0.72], [0.88, 0.42], [0.95, 0.42], [0.95, 0]], glass: '#93aaa4', cap: '#a5402c', from: 0.2, to: 0.62 }
};
// lies = on its side, way = where its neck points
function jar(kit, id, [x, z], { lies = true, way = 0, open = false } = {}) {
  const { h, r, side, glass, cap, from, to } = JAR[id], put = (name, profile, o) => turned(kit, name, profile, [x, lies ? r : 0, z], { lies, way, high: h, ...o });
  put('glass', side.map(([a, b]) => [a * h, b * r]), { tint: glass, seg: 16, bevel: 0.004, hit: 'glass' });
  const g = printed(id, new THREE.CylinderGeometry(r + 0.0006, r + 0.0006, h * (to - from), 16, 1, true).rotateY(way * 3)), up = h * (from + to) / 2;
  kit.put('litter', lies ? g.translate(0, up - h / 2, 0).rotateZ(PI / 2) : g.translate(0, up, 0), [x, lies ? r : 0, z], { uv: 'own', turn: way });
  if (open) { turned(kit, 'plastic', [[0, 0], [0, r * 0.56], [0.018, r * 0.52], [0.018, 0]], [x + 0.09, 0, z + 0.06], { tint: cap, seg: 12 }); return; }
  put('plastic', [[h * 0.87, 0], [h * 0.87, r * 0.56], [h, r * 0.53], [h, 0]], { tint: cap, seg: 12 });
  if (id === 'saline') put('chrome', [[h * 0.855, r * 0.5], [h * 0.87, r * 0.62], [h * 0.93, r * 0.62], [h * 0.93, r * 0.4]], { tint: CHROME, seg: 12 });
}
// open = its lid is bent up, flat = somebody stepped on it
export function can(kit, rnd, id, [x, z], { lies = false, open = false, crushed = 0 } = {}) {
  const drink = id === 'kola', r = drink ? 0.031 : 0.037, h = drink ? 0.115 : 0.105, way = rnd() * 2 * PI, y = lies ? r * (1 - crushed * 0.4) : 0, o = { turn: way, hit: 'metal' };
  const lay = g => { if (crushed) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = crushed * (1 - (2 * p.getY(i) / h - 1) ** 2 * 0.55); p.setX(i, p.getX(i) * (1 - k * 0.5) + 0.004 * sin(p.getY(i) * 170)); p.setZ(i, p.getZ(i) * (1 + k * 0.2)); } g.computeVertexNormals(); } return lies ? g.translate(0, -h / 2, 0).rotateZ(PI / 2) : g; };
  kit.put('chrome', lay(upright(drink ? [[0, 0], [0, r * 0.8], [0.007, r]] : [[0, 0], [0.002, r * 0.88], [0, r], [0.004, r * 1.02], [0.006, r]], 16, 0.0008)), [x, y, z], { tint: '#b4bab7', ...o });
  kit.put('chrome', lay(upright(open ? [[h - 0.006, r], [h - 0.002, r * 1.02], [h, r], [h, r * 0.95], [0.02, r * 0.95], [0.02, 0]] : drink ? [[h - 0.012, r], [h - 0.001, r * 0.84], [h, r * 0.8], [h - 0.004, r * 0.75], [h - 0.004, 0]] : [[h - 0.006, r], [h - 0.004, r * 1.02], [h, r], [h - 0.003, r * 0.88], [h - 0.003, 0]], 16, 0.0008)), [x, y, z], { tint: open ? '#8f9592' : '#b4bab7', ...o });
  kit.put('litter', lay(printed(id, new THREE.CylinderGeometry(r, r, h - 0.012, 16, crushed ? 6 : 1, true).translate(0, h / 2, 0))), [x, y, z], { uv: 'own', turn: way });
  if (drink) kit.put('chrome', lay(mould(0.024, 0.014, 0.0012, { r: 0.006, soft: 0.0003, n: 2 }).clone().rotateX(-PI / 2).translate(0, h - 0.0025, 0)), [x, y, z], { tint: '#8f9592', turn: way });
  if (open && !lies) kit.within([x, h, z], way, () => { kit.put('chrome', new THREE.CylinderGeometry(r * 0.93, r * 0.93, 0.0012, 16).translate(r * 0.93, 0, 0), [-r * 0.95, 0.001, 0], { turn: [0, 0, 1.15], tint: '#c3c9c6' }); });
}
const box = (kit, id, w, h, d, [x, z], turn, y = 0) => kit.within([x, y, z], turn, () => { kit.put('card', new THREE.BoxGeometry(w, h, d), [0, h / 2, 0], { tint: '#d8d9cf' }); kit.put('litter', printed(id, flat(w, d)), [0, h + 0.0006, 0], { uv: 'own' }); });
const TABLET = [[0, 0], [0.0008, 0.0042], [0.0032, 0.0042], [0.004, 0]];
function pill(kit, rnd, [x, z]) {
  if (rnd() < 0.5) { turned(kit, 'white2', TABLET, [x, 0.0002, z], { seg: 8, bevel: 0.0006, tint: rnd.pick(['#e4e3da', '#e4e3da', '#9fb8c9', '#d8b7b0']) }); return; }
  const way = rnd() * 2 * PI, a = rnd.pick([RED, '#2f5f8a', '#c98a1c']);
  for (const s of [-1, 1]) turned(kit, 'plastic', s < 0 ? [[0, 0], [0.0014, 0.0032], [0.0088, 0.0036]] : [[0.0084, 0.0033], [0.0158, 0.003], [0.0172, 0]], [x, 0.0037, z], { lies: true, high: 0.0172, way, seg: 7, bevel: 0.0008, tint: s < 0 ? a : '#e4e3da' });
}

// ---- Cloth
// A sheet somebody dropped: folds run across it, its edge comes in where they are high. stain = how much of it is bloody
function heap(kit, rnd, w, d, { high = 0.15, tint, stain = 0, at = [0, 0, 0], turn = 0, n = 24 } = {}) {
  const g = flat(w, d, n, Math.round(n * d / w)), p = g.attributes.position, color = new Float32Array(p.count * 3), k = rnd() * 40, sx = rnd.of(-0.5, 0.5), sz = rnd.of(-0.4, 0.4);
  const wave = (x, z, f, s) => 1.06 - sqrt(sin(x * f + 1.7 * sin(z * f * 0.55 + s) + s) ** 2 + 0.12), fold = (u, v) => 0.62 * wave(u + 0.35 * v, v, 3.6, k) ** 1.7 + 0.42 * wave(v - 0.5 * u, u, 5.6, k * 1.7) ** 1.9 + 0.12 * wave(u - v, v, 7.5, k * 0.6) ** 1.5;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w * 2, v = p.getZ(i) / d * 2, e = max(0, 1 - max(abs(u), abs(v)) ** 5), mid = max(0, 1 - (u * u + v * v) * 0.62), f = fold(u, v), rim = 1 - 0.1 * wave(u * 1.3, v * 1.3, 4, k + 2) - 0.12 * mid;
    p.setXYZ(i, w / 2 * u * rim + 0.03 * w * sin(v * 5 + k), 0.004 + high * (0.25 * e + 0.75 * mid) * (0.06 + 0.94 * f) * min(1, e * 3), d / 2 * v * rim + 0.03 * d * sin(u * 4 + k));
    const q = hypot(u - sx, v - sz) + 0.06 * sin(u * 7 + k) + 0.05 * sin(v * 9 + u * 4), b = stain * (1 - 0.35 * THREE.MathUtils.smoothstep(q, 0.1, 0.3)) * (1 - THREE.MathUtils.smoothstep(q, 0.28, 0.46)), hem = max(abs(u), abs(v)) > 0.985 ? 0.8 : 1, shade = (0.5 + 0.5 * min(1, 0.15 + 1.5 * f)) * hem;
    color.set([shade * (1 - 0.6 * b), shade * (1 - 0.93 * b), shade * (1 - 0.94 * b)], i * 3);
  }
  // Cloth has no peaks: each point goes halfway to its neighbours
  const y = Float32Array.from({ length: p.count }, (_, i) => p.getY(i)), row = n + 1; for (let i = row; i < p.count - row; i++) if (i % row && i % row < n) p.setY(i, y[i] * 0.4 + (y[i - 1] + y[i + 1] + y[i - row] + y[i + row]) * 0.15);
  g.setAttribute('color', new THREE.BufferAttribute(color, 3)); g.computeVertexNormals(); kit.put('cloth', g, at, { tint, turn });
}

// ---- Shoes: a sole and an upper of rings from the heel to the toe
const FOOT = [[-0.137, 0.015, 0.05, 0], [-0.128, 0.03, 0.062, 0.15], [-0.108, 0.036, 0.064, 1], [-0.07, 0.036, 0.06, 1], [-0.03, 0.035, 0.06, 1], [-0.005, 0.036, 0.065, 0.45], [0.02, 0.04, 0.062, 0], [0.06, 0.046, 0.05, 0], [0.095, 0.045, 0.043, 0], [0.12, 0.037, 0.038, 0], [0.134, 0.026, 0.033, 0], [0.141, 0.012, 0.027, 0]];   // z, half of the width, height, how open it is
function shoe(kit, rnd, side, { tint, sole = '#d8d6ca', laces = true, loose = true } = {}) {
  const pos = [], col = [], index = [], push = (x, y, z, k) => { pos.push(x, y, z); col.push(k, k, k); }, half = [[0.96, 0], [1, 0.4], [0.86, 0.82], [0.7, 1], [0.56, 0.97]], bow = z => side * 0.012 * sin((z + 0.13) * 11);
  for (const [z, w, h, o] of FOOT) { const line = [...half.map(([x, y], i) => [x * w, i === 4 ? h * (0.97 - 0.62 * o) + (1 - o) * h * 0.06 : y * h, i === 4 ? 1 - 0.85 * o : 1]), [0, h * (1.05 - 0.75 * o), 1 - 0.9 * o]]; for (const [x, y, k] of [...line, ...line.slice(0, 5).reverse().map(([x, y, k]) => [-x, y, k])]) push(x + bow(z), 0.02 + y, z, k); }
  const m = 11, n = FOOT.length; for (let i = 0; i + 1 < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; index.push(a, b, a + m, b, b + m, a + m); }
  for (const i of [0, n - 1]) { const c = pos.length / 3, [z, , h] = FOOT[i]; push(bow(z), 0.02 + h * 0.45, z + (i ? 0.004 : -0.004), 1); for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; index.push(c, ...i ? [a, b] : [b, a]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index); g.computeVertexNormals(); kit.put('leather', g, [0, 0, 0], { tint });
  const s = new THREE.Shape([1, -1].flatMap(q => (q > 0 ? FOOT : [...FOOT].reverse()).map(([z, w]) => new THREE.Vector2(q * (w + 0.004) + bow(z), -z)))); kit.put('rubber', new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1 }).rotateX(-PI / 2), [0, 0.002, 0], { tint: sole });
  if (!laces) return;
  for (let i = 0; i < 4; i++) { const z = 0.004 + i * 0.016, y = 0.0875 - i * 0.0045, x = bow(z); kit.put('cloth', sweep([v3(x - 0.026, y - 0.012, z), v3(x - 0.012, y, z + 0.003), v3(x + 0.012, y, z + 0.007), v3(x + 0.026, y - 0.012, z + 0.01)], corners(0.006, 0.003, 0.001, 1)), [0, 0, 0], { tint: '#cfcdbf' }); }
  if (loose) for (const q of [-1, 1]) cord(kit, [[q * 0.008, 0.088, 0.004], [q * 0.04, 0.09, 0.02], [q * 0.058, 0.04, 0.03], [q * rnd.of(0.06, 0.09), 0.004, rnd.of(0, 0.07)]], 0.0016, { n: 9, seg: 4, name: 'cloth', tint: '#cfcdbf' });
}

// ---- Toys
const PASTEL = ['#d8c096', '#c9a878'];
function block(kit, rnd, at, y = 0, tilt = 0) {
  const s = 0.075; kit.within([at[0], y, at[1]], rnd() * 2 * PI, () => {
    kit.box('wood', s, s, s, [0, 0, 0], { edge: 0.006, uv: 'grain', tint: rnd.pick(PASTEL), hit: 'wood' }); const from = floor(rnd() * 6), put = (i, turn, at) => kit.put('litter', printed(LETTERS[(from + i) % 6], new THREE.PlaneGeometry(s - 0.013, s - 0.013)), at, { uv: 'own', turn });
    put(0, [-PI / 2, 0, 0], [0, s + 0.0006, 0]); for (let i = 0; i < 4; i++) { const a = i * PI / 2; put(i + 1, a, [sin(a) * (s / 2 + 0.0006), s / 2, cos(a) * (s / 2 + 0.0006)]); }
  });
}
// It fell on its back. One eye is gone, its belly was sewn
function bear(kit, rnd, [x, z], tint) {
  const o = { tint }, light = { tint: '#c7a986' }, ball = (r, at, c = o, seg = 10, scale = 1) => kit.put('cloth', new THREE.SphereGeometry(r, seg, max(6, floor(seg * 0.7))), at, { ...c, scale });
  kit.within([x, 0.054, z], [-1.42, rnd() * 6, 0], () => {
    ball(0.088, [0, 0.085, 0], o, 16, [1, 1.1, 0.86]); ball(0.052, [0, 0.084, 0.043], light, 14, [1, 1.12, 0.82]);
    ball(0.07, [0, 0.228, 0.012], o, 14, [1.06, 0.95, 0.95]); ball(0.034, [0, 0.212, 0.066], light, 10, [1.1, 0.85, 0.9]); kit.put('dark', new THREE.SphereGeometry(0.0105, 7, 5), [0, 0.224, 0.0955], { scale: [1.3, 0.85, 0.8] });
    for (const s of [-1, 1]) {
      ball(0.028, [s * 0.058, 0.284, 0.004], o, 9, [1, 1, 0.55]); ball(0.017, [s * 0.057, 0.283, 0.013], light, 8, [1, 1, 0.5]);
      kit.put('cloth', new THREE.CapsuleGeometry(0.029, 0.066, 3, 9), [s * 0.103, 0.13, 0.022], { turn: [0.5, 0, s * 0.75], ...o }); kit.put('cloth', new THREE.CapsuleGeometry(0.035, 0.062, 3, 10), [s * 0.062, 0.03, 0.07], { turn: [1.35, 0, s * 0.3], ...o });
      kit.put('cloth', new THREE.CylinderGeometry(0.026, 0.028, 0.006, 12), [s * 0.08, 0.037, 0.134], { turn: [1.35, 0, s * 0.3], ...light });
      if (s > 0) { kit.put('plastic', new THREE.CylinderGeometry(0.0095, 0.0095, 0.004, 10).rotateX(PI / 2), [0.028, 0.246, 0.0735], { turn: [-0.15, 0.35, 0], tint: '#15171a' }); } else for (const t of [-1, 1]) bar(kit, 'dark', [-0.036, 0.246 + t * 0.008, 0.071], [-0.02, 0.246 - t * 0.008, 0.0775], 0.0013, { seg: 4 });
    }
    bar(kit, 'dark', [0, 0.05, 0.0795], [0, 0.122, 0.0785], 0.0013, { seg: 4 }); for (let i = 0; i < 4; i++) bar(kit, 'dark', [-0.009, 0.06 + i * 0.017, 0.0815], [0.009, 0.063 + i * 0.017, 0.0815], 0.0012, { seg: 4 });
    kit.put('cloth', new THREE.TorusGeometry(0.043, 0.008, 5, 16).rotateX(PI / 2), [0, 0.166, 0.008], { tint: RED }); for (const s of [-1, 1]) ball(0.017, [s * 0.021, 0.163, 0.06], { tint: RED }, 7, [1.2, 0.8, 0.5]);
  });
}
function car(kit, rnd, [x, z]) {
  const tint = rnd.pick([RED, '#2f5f8a', '#c98a1c']); kit.within([x, 0, z], rnd() * 6, () => {
    const s = new THREE.Shape(); [[-0.075, 0.018], [-0.075, 0.042], [-0.05, 0.048], [-0.032, 0.074], [0.02, 0.074], [0.04, 0.048], [0.072, 0.042], [0.078, 0.018]].forEach(([a, b], i) => s[i ? 'lineTo' : 'moveTo'](a, b)); s.closePath();
    kit.put('plastic', new THREE.ExtrudeGeometry(s, { depth: 0.052, bevelSize: 0.004, bevelThickness: 0.005, bevelSegments: 2 }), [0, 0, -0.026], { tint });
    for (const q of [-1, 1]) { kit.put('dark', new THREE.PlaneGeometry(0.042, 0.016), [-0.006, 0.061, q * 0.0315], { turn: q > 0 ? 0 : PI }); for (const u of [-0.045, 0.045]) { kit.put('rubber', new THREE.CylinderGeometry(0.0165, 0.0165, 0.012, 12).rotateX(PI / 2), [u, 0.0165, q * 0.031], { tint: BLACK }); kit.put('chrome', new THREE.CylinderGeometry(0.008, 0.008, 0.014, 8).rotateX(PI / 2), [u, 0.0165, q * 0.031], { tint: CHROME }); } }
  });
}
const crayon = (kit, rnd, [x, z], tint) => kit.within([x, 0.0045, z], rnd() * 6, () => { kit.put('plastic', new THREE.CylinderGeometry(0.0045, 0.0045, 0.062, 7).rotateZ(PI / 2), [0, 0, 0], { tint }); kit.put('plastic', new THREE.CylinderGeometry(0.0012, 0.0042, 0.012, 7).rotateZ(PI / 2), [-0.037, 0, 0], { tint }); });

// ---- Tools of a surgeon, all of them along x
const TOOLS = {
  scalpel(kit) { kit.put('chrome', mould(0.115, 0.009, 0.003, { r: 0.003, soft: 0.0008, n: 1 }), [0.02, 0.003, 0], { turn: [-PI / 2, 0, 0], tint: CHROME }); const s = new THREE.Shape(); s.moveTo(0, -0.0035); s.lineTo(-0.022, -0.0045); s.quadraticCurveTo(-0.037, -0.003, -0.041, 0.0045); s.lineTo(0, 0.0035); kit.put('chrome', slab(s, 0.0008), [-0.036, 0.003, 0], { tint: '#eef2ef' }); for (let i = 0; i < 5; i++) kit.put('chrome', new THREE.BoxGeometry(0.0012, 0.0012, 0.0085), [0.004 + i * 0.006, 0.0048, 0], { tint: '#8d9592' }); },
  scissors(kit, rnd) { const a = rnd.of(0.12, 0.3); for (const s of [-1, 1]) kit.within([0, 0.004 + (s > 0 ? 0.0025 : 0), 0], s * a, () => { const b = new THREE.Shape(); b.moveTo(0.012, -0.004); b.lineTo(-0.066, s * 0.001); b.lineTo(0.012, 0.0045); kit.put('chrome', slab(b, 0.0022), [0, -0.001, 0], { tint: CHROME }); rod(kit, [[0.008, 0, 0], [0.05, 0, s * 0.002], [0.066, 0, -s * 0.004]], 0.0025, { r: 0.02, n: 2, seg: 5, name: 'chrome', tint: CHROME }); kit.put('chrome', new THREE.TorusGeometry(0.0125, 0.0026, 5, 14).rotateX(PI / 2), [0.077, 0, -s * 0.004], { tint: CHROME }); }); kit.put('chrome', new THREE.CylinderGeometry(0.004, 0.004, 0.008, 8), [0, 0.0055, 0], { tint: '#8d9592' }); },
  tweezers(kit) { for (const s of [-1, 1]) kit.put('chrome', sweep([v3(0.062, 0.005, 0), v3(0.03, 0.005, s * 0.006), v3(-0.02, 0.005, s * 0.0075), v3(-0.066, 0.005, s * 0.0022)], corners(0.0018, 0.008, 0.0006, 1), { size: i => [1, 1.1, 0.9, 0.35][i] }), [0, 0, 0], { tint: CHROME }); },
  syringe(kit) { const y = 0.009; kit.put('glass', new THREE.CylinderGeometry(0.0078, 0.0078, 0.066, 10).rotateZ(PI / 2), [0, y, 0], { tint: '#b9cbc4' }); kit.put('plastic', new THREE.CylinderGeometry(0.0082, 0.0082, 0.02, 10).rotateZ(PI / 2), [-0.02, y, 0], { tint: '#6a1712' }); kit.put('plastic', new THREE.BoxGeometry(0.0025, 0.012, 0.03), [0.034, y, 0], { tint: '#d8dcd6' }); kit.put('plastic', new THREE.CylinderGeometry(0.004, 0.004, 0.04, 7).rotateZ(PI / 2), [0.054, y, 0], { tint: '#d8dcd6' }); kit.put('plastic', new THREE.CylinderGeometry(0.009, 0.009, 0.003, 10).rotateZ(PI / 2), [0.075, y, 0], { tint: '#d8dcd6' }); kit.put('plastic', new THREE.CylinderGeometry(0.0045, 0.0025, 0.012, 7).rotateZ(PI / 2), [-0.039, y, 0], { tint: '#3f7a4f' }); bar(kit, 'chrome', [-0.044, y, 0], [-0.08, y - 0.004, 0], 0.0007, { seg: 4, tint: CHROME }); },
  saw(kit) { const s = new THREE.Shape(); s.moveTo(0.02, 0.016); s.lineTo(-0.15, 0.012); s.lineTo(-0.15, -0.012); for (let i = 0; i < 17; i++) { s.lineTo(-0.145 + i * 0.0095, -0.0185); s.lineTo(-0.1405 + i * 0.0095, -0.0125); } s.lineTo(0.02, -0.0125); kit.put('chrome', slab(s, 0.0014), [0, 0.006, 0], { tint: '#b9bfbb' }); kit.put('plastic', mould(0.1, 0.05, 0.014, { r: 0.018, soft: 0.003, n: 3, holes: [[0.004, 0, 0.055, 0.02]] }), [0.066, 0.008, 0], { turn: [-PI / 2, 0, 0], tint: '#3a2a20' }); }
};
const pool = (kit, w, d, at, turn = 0) => kit.put('wet', flat(w, d), at, { uv: 'own', turn });

// ---- What may lie there
export const LIE = {
  rubble(kit, rnd) {
    const tint = () => rnd.pick(['#c9cabb', '#b3b5a6', '#9fa195']); kit.put('grime', mark(flat(1.25, 1.25), 'dirt'), [0, 0.003, 0], { uv: 'own', turn: rnd() * 6, tint: '#ffffff' });
    for (let i = 0; i < 5; i++) stone(kit, rnd, rnd.of(0.035, 0.075), around(rnd, 0.42), tint()); for (let i = 0; i < 26; i++) stone(kit, rnd, rnd.of(0.006, 0.024), around(rnd, 0.62), tint());
    // A panel of the ceiling that broke in two, with its core, and a brick or two
    const a = rnd() * 6; for (const s of [-1, 1]) { const g = slab(broken(rnd, 0.2, 9, 1.15), 0.018); kit.put('panels', g, [s * 0.17, s > 0 ? 0.045 : 0.012, s * 0.06], { turn: [s > 0 ? 0.16 : 0.05, a + s * 0.4, 0], tint: '#c3c5b8' }); }
    brick(kit, rnd, around(rnd, 0.4), rnd.of(0.12, 0.2)); if (rnd() < 0.6) brick(kit, rnd, around(rnd, 0.4), rnd.of(0.08, 0.16));
    const x = rnd.of(-0.2, 0.2); rod(kit, [[x - 0.4, 0.012, 0.2], [x, 0.05, 0.05], [x + 0.25, 0.09, -0.16], [x + 0.36, 0.02, -0.3]], 0.006, { r: 0.12, n: 4, seg: 5, tint: '#6b4a36' });
  },
  shards(kit, rnd) {
    for (let i = 0; i < 6; i++) splinter(kit, rnd, rnd.of(0.055, 0.13), around(rnd, 0.34), 0.001 + i * 0.0045); for (let i = 0; i < 16; i++) splinter(kit, rnd, rnd.of(0.014, 0.04), around(rnd, 0.52)); for (let i = 0; i < 34; i++) splinter(kit, rnd, rnd.of(0.004, 0.011), around(rnd, 0.62, 0.7));
    // The strip of the frame it fell out of
    kit.within([rnd.of(-0.1, 0.1), 0, rnd.of(-0.1, 0.1)], rnd() * 6, () => { kit.box('steel', 0.62, 0.022, 0.03, [0, 0, 0.3], { tint: '#7d857e', edge: 0.004 }); kit.box('steel', 0.03, 0.02, 0.26, [0.3, 0.001, 0.18], { tint: '#7d857e', edge: 0.004 }); for (let i = 0; i < 3; i++) splinter(kit, rnd, 0.05, [-0.2 + i * 0.17, 0.27], 0.01); });
  },
  bottles(kit, rnd) {
    const ids = ['syrup', 'spirit', 'saline', 'syrup']; ids.forEach((id, i) => jar(kit, id, [(i % 2 ? 0.17 : -0.17) + rnd.of(-0.08, 0.08), (i > 1 ? 0.17 : -0.17) + rnd.of(-0.08, 0.08)], { lies: i !== 1 || rnd() < 0.4, way: rnd() * 2 * PI, open: i === 3 }));
    pool(kit, 0.5, 0.34, [0.2, 0.004, 0.24], rnd() * 6); for (let i = 0; i < 5; i++) splinter(kit, rnd, rnd.of(0.01, 0.028), [-0.02 + rnd.of(-0.09, 0.09), 0.02 + rnd.of(-0.09, 0.09)]);
  },
  pills(kit, rnd) {
    const r = 0.021, h = 0.07, orange = '#b8621c', label = () => printed('pills', new THREE.CylinderGeometry(r + 0.0006, r + 0.0006, 0.042, 14, 1, true)), cap = (at, o = {}) => { turned(kit, 'white2', [[0, 0], [0, 0.0235], [0.015, 0.0225], [0.015, 0]], at, { tint: '#dcdcd2', seg: 14, ...o }); };
    // One stands, one was emptied over the floor
    turned(kit, 'glass', [[0, 0], [0, r], [h, r], [h, 0]], [-0.15, 0, -0.1], { tint: orange }); kit.put('litter', label(), [-0.15, 0.034, -0.1], { uv: 'own', turn: rnd() * 6 }); cap([-0.15, h - 0.002, -0.1]);
    const way = rnd.of(-0.5, 0.5) + PI; turned(kit, 'glass', [[0, 0], [0, r], [h, r], [h, r * 0.88], [0.004, r * 0.88], [0.004, 0]], [-0.02, r, 0.04], { lies: true, high: h, way, tint: orange }); kit.put('litter', label().rotateZ(PI / 2), [-0.02, r, 0.04], { uv: 'own', turn: way }); cap([0.05, 0, -0.09]);
    for (let i = 0; i < 24; i++) { const a = way + PI + rnd.of(-0.75, 0.75), d = 0.05 + 0.26 * rnd() ** 1.3; pill(kit, rnd, [-0.02 + cos(a) * d, 0.04 - sin(a) * d]); }
    // Sheets of tablets, some pressed out, and their box
    for (let k = 0; k < 2; k++) kit.within([rnd.of(-0.22, -0.02), 0, 0.17 + k * 0.1], rnd() * 6, () => { kit.put('litter', printed('blister', flat(0.092, 0.056)), [0, 0.0024, 0], { uv: 'own', tint: '#eef2f0' }); kit.put('chrome', new THREE.BoxGeometry(0.092, 0.002, 0.056), [0, 0.0012, 0], { tint: '#a9b0b2' }); for (let i = 0; i < 10; i++) { const at = [-0.034 + (i % 5) * 0.017, 0.0025, i > 4 ? 0.012 : -0.012]; if (rnd() < 0.4) kit.put('dark', new THREE.CircleGeometry(0.0055, 7).rotateX(-PI / 2), [at[0], 0.003, at[2]]); else turned(kit, 'white2', [[0, 0.0066], [0.003, 0.0052], [0.0038, 0]], at, { seg: 8, bevel: 0.0006, tint: '#e4e3da' }); } });
    box(kit, 'carton', 0.12, 0.024, 0.06, [0.12, -0.17], rnd.of(-0.6, 0.6));
  },
  linen(kit, rnd) {
    const tint = rnd.pick(['#c9ccc0', '#b9beb0', '#8fae9f', '#c9ccc0']), stain = rnd() < 0.55 ? 1 : 0; heap(kit, rnd, 0.94, 0.78, { high: rnd.of(0.16, 0.21), tint, stain, n: 28 });
    heap(kit, rnd, 0.46, 0.34, { high: 0.09, tint: rnd.pick(['#d3d3c6', '#8f9fae', '#b9beb0']), at: [rnd.pick([-1, 1]) * 0.5, 0, 0.36], turn: rnd() * 6, n: 16 });
  },
  files(kit, rnd) {
    for (let i = 0; i < 9; i++) { const [x, z] = around(rnd, 0.52); paper(kit, rnd, PAGES[i % 5], [x, 0.001 + i * 0.0016, z]); }
    folder(kit, rnd, [rnd.of(-0.36, -0.14), rnd.of(-0.2, 0.2)], '#c9a878', 0.02); folder(kit, rnd, [rnd.of(0.14, 0.34), rnd.of(-0.25, 0.25)], rnd.pick(['#8f9da6', '#b98a72', '#a3ab86']), rnd.pick([0.05, 2.35]));
    clipboard(kit, rnd, [rnd.of(-0.12, 0.12), rnd.pick([-1, 1]) * 0.36]); crumpled(kit, rnd, around(rnd, 0.5)); if (rnd() < 0.6) crumpled(kit, rnd, around(rnd, 0.5)); pen(kit, rnd, [rnd.of(-0.2, 0.2), rnd.of(-0.1, 0.1)], '#2f4f8a');
    if (rnd() < 0.5) kit.put('litter', printed('card', flat(0.0856, 0.054)), [0.1, 0.018, 0.2], { uv: 'own', turn: rnd() * 6 });
  },
  toys(kit, rnd) {
    for (let i = 0; i < 6; i++) { const a = i * PI / 3 + rnd.of(-0.3, 0.3), d = rnd.of(0.26, 0.46); block(kit, rnd, [cos(a) * d, sin(a) * d]); if (i === 1) block(kit, rnd, [cos(a) * d + 0.006, sin(a) * d - 0.004], 0.075); }
    bear(kit, rnd, [rnd.of(-0.06, 0.06), rnd.of(-0.06, 0.06)], rnd.pick(['#8a5f38', '#a5876e', '#6f6a66'])); car(kit, rnd, [rnd.of(0.12, 0.2), rnd.of(-0.44, -0.34)]);
  },
  ball(kit, rnd) {
    const r = 0.11, g = new THREE.SphereGeometry(r, 24, 14).toNonIndexed(), p = g.attributes.position, c = new Float32Array(p.count * 3), q = new THREE.Color(), tones = rnd.pick([[RED, '#d8d4c4'], ['#2f5f8a', '#c98a1c'], ['#3a7a4a', '#d8d4c4']]);
    for (let i = 0; i < p.count; i += 3) { let x = 0, y = 0, z = 0; for (let k = i; k < i + 3; k++) { x += p.getX(k) / 3; y += p.getY(k) / 3; z += p.getZ(k) / 3; } q.set(abs(y) > r * 0.955 ? '#d8d4c4' : tones[floor((Math.atan2(z, x) / (2 * PI) + 1) * 6) % 2]); for (let k = i; k < i + 3; k++) c.set([q.r, q.g, q.b], k * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); kit.put('rubber', g, [-0.12, r - 0.002, -0.05], { turn: [0.9, rnd() * 6, 0.4] });
    kit.put('posters', sheet(rnd.pick([S.house, S.family, S.monster]), 0.24, 0.32).rotateX(-PI / 2), [0.24, 0.004, 0.08], { uv: 'own', turn: rnd.of(-0.7, 0.7) });
    for (const tint of [RED, '#2f5f8a', '#c9a21c', '#3a7a4a', '#17191a']) crayon(kit, rnd, [rnd.of(0, 0.42), rnd.of(-0.2, 0.34)], tint);
  },
  shoes(kit, rnd) {
    const o = rnd.pick([{ tint: '#cfcec2' }, { tint: '#3a4a5a' }, { tint: '#6a3a2a', sole: '#2a2522' }, { tint: '#7fa39a', laces: false }]);
    kit.within([-0.1, 0, rnd.of(-0.05, 0.05)], rnd.of(-0.5, 0.3), () => shoe(kit, rnd, 1, o)); const over = rnd() < 0.6; kit.within([0.13, over ? 0.047 : 0, rnd.of(-0.12, 0.12)], [0, rnd.of(0.2, 2.4), over ? 1.5 : 0], () => shoe(kit, rnd, -1, { ...o, loose: !over }));
    heap(kit, rnd, 0.2, 0.12, { high: 0.03, tint: '#c9ccc0', at: [0.02, 0, 0.24], turn: rnd() * 6, n: 12 });
  },
  crutches(kit, rnd) {
    for (const s of [0, 1]) kit.within([s * 0.27 - 0.13, 0.014, s * 0.1], rnd.of(-0.45, 0.45), () => {
      const wood = { name: 'wood', tint: '#a5814f', seg: 8, r: 0.16, n: 4, uv: 'grain' };
      // Two bows from the pad to the lower tube, the grip between them
      for (const q of [-1, 1]) { rod(kit, [[q * 0.062, 0, -0.58], [q * 0.058, 0, -0.08], [q * 0.017, 0, 0.3], [q * 0.017, 0, 0.42]], 0.0105, wood); for (const z of [-0.2, 0.33]) kit.put('chrome', new THREE.CylinderGeometry(0.009, 0.009, 0.012, 6).rotateZ(PI / 2), [q * (z < 0 ? 0.074 : 0.032), 0, z], { tint: '#b4bab7' }); }
      kit.put('leather', sweep([-0.1, -0.09, -0.04, 0.04, 0.09, 0.1].map((x, i) => v3(x, 0, -0.602 + 0.012 * (1 - (x / 0.1) ** 2))), corners(0.034, 0.03, 0.012, 2), { size: i => i % 5 ? 1 : 0.7 }), [0, 0, 0], { tint: '#3a3029' });
      kit.put('rubber', new THREE.CylinderGeometry(0.0155, 0.0155, 0.094, 10).rotateZ(PI / 2), [0, 0, -0.2], { tint: '#6a5a48' }); bar(kit, 'chrome', [-0.072, 0, -0.2], [0.072, 0, -0.2], 0.004, { tint: CHROME, seg: 5 }); bar(kit, 'chrome', [-0.032, 0, 0.33], [0.032, 0, 0.33], 0.004, { tint: CHROME, seg: 5 });
      rod(kit, [[0, 0, 0.27], [0, 0, 0.62]], 0.0125, { name: 'steel', tint: '#c3cac7', seg: 9 }); for (let i = 0; i < 4; i++) kit.put('dark', new THREE.CircleGeometry(0.0032, 6).rotateX(-PI / 2), [0, 0.0128, 0.44 + i * 0.03]);
      kit.put('rubber', upright([[0, 0], [0, 0.021], [0.01, 0.023], [0.022, 0.018], [0.05, 0.016]], 12, 0.002).rotateX(-PI / 2), [0, 0.004, 0.65], { tint: BLACK });
    });
  },
  fallen(kit, rnd) {
    // A stand for a drip: two of its five feet and its hooks touch the floor
    const y = 0.25, z = 0.86, steel = { name: 'chrome', tint: CHROME, seg: 9 }, slope = [0, 0.035, -1]; rod(kit, [[0, y, z], [0, 0.135, -0.1]], 0.0125, steel); rod(kit, [[0, 0.137, -0.08], slope], 0.0085, steel);
    kit.put('plastic', new THREE.CylinderGeometry(0.02, 0.02, 0.05, 10).rotateX(PI / 2 - 0.12), [0, 0.135, -0.1], { tint: BLACK }); kit.put('plastic', new THREE.CylinderGeometry(0.007, 0.007, 0.05, 6).rotateZ(PI / 2), [0.032, 0.135, -0.1], { tint: BLACK }); kit.put('plastic', mould(0.012, 0.032, 0.01, { r: 0.005, soft: 0.002, n: 2 }), [0.06, 0.135, -0.1], { tint: BLACK });
    for (const s of [-1, 1]) for (const t of [0, 1]) if (t || s > 0) rod(kit, t ? [slope, [s * 0.075, 0.03, -1.01], [s * 0.085, 0.03, -1.045], [s * 0.1, 0.045, -1.03]] : [slope, [0, 0.1, -1.01], [0, 0.11, -1.045]], 0.0045, { ...steel, seg: 5, r: 0.02, n: 2 });
    kit.put('steel', new THREE.CylinderGeometry(0.036, 0.036, 0.06, 14).rotateX(PI / 2), [0, y, z], { tint: '#8d9592' });
    for (let i = 0; i < 5; i++) { const a = PI / 2 + PI / 5 + i * 2 * PI / 5, c = cos(a), s = sin(a), out = 0.27; kit.put('chrome', sweep([v3(c * 0.02, y + s * 0.02, z), v3(c * 0.16, y + s * 0.16, z + 0.018), v3(c * out, y + s * out, z + 0.045)], corners(0.02, 0.028, 0.006, 1), { size: k => 1 - k * 0.18 }), [0, 0, 0], { tint: CHROME }); kit.within([c * out, y + s * out, z + 0.078], [0, 0, rnd() * 6], () => { kit.put('rubber', new THREE.CylinderGeometry(0.024, 0.024, 0.018, 10).rotateX(PI / 2), [0.008, 0, 0.012], { tint: BLACK }); kit.put('steel', new THREE.BoxGeometry(0.02, 0.026, 0.03), [0, 0, -0.012], { tint: '#6f7776' }); }); }
    // The bag burst beside it, its tube still leads somewhere
    pool(kit, 1, 0.75, [0.26, 0.004, -0.74], rnd() * 6);
    kit.within([0.21, 0, -0.76], rnd.of(-0.5, 0.2), () => {
      const g = flat(0.125, 0.2, 6, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 0.0625, v = p.getZ(i) / 0.1; p.setY(i, 0.003 + 0.017 * sqrt(max(0, 1 - u * u)) * max(0, 1 - (v * 0.95) ** 6) * (0.75 + 0.25 * sin(v * 6 + u * 2)) * (v > 0 ? 1.15 : 0.7)); } g.computeVertexNormals(); kit.put('litter', printed('bag', g), [0, 0, 0], { uv: 'own', tint: '#e4ece8' });
      for (const s of [-1, 1]) kit.put('plastic', new THREE.CylinderGeometry(0.005, 0.005, 0.03, 7).rotateX(PI / 2), [s * 0.018, 0.006, 0.112], { tint: s < 0 ? '#2f5f8a' : '#d8dcd6' });
      cord(kit, [[-0.018, 0.007, 0.13], [-0.03, 0.007, 0.21], [0.12, 0.004, 0.32], [0.16, 0.004, 0.5], [-0.05, 0.004, 0.56], [-0.02, 0.005, 0.38], [0.18, 0.004, 0.66]], 0.0026, { n: 36, seg: 4, name: 'plastic', tint: '#c3d0ca' });
      kit.put('glass', new THREE.CylinderGeometry(0.009, 0.007, 0.055, 9).rotateX(PI / 2), [-0.024, 0.01, 0.18], { tint: '#b9cbc4', turn: 0.1 }); kit.put('plastic', mould(0.016, 0.034, 0.012, { r: 0.005, soft: 0.002, n: 2 }), [0.15, 0.008, 0.42], { turn: [-PI / 2, 0, 0.3], tint: '#2f5f8a' });
    });
  },
  cable(kit, rnd) {
    // An extension cord: three loops around each other, then its two ends
    const tint = rnd.pick([BLACK, '#7a2a20', '#b0801c']), loops = Array.from({ length: 22 }, (_, i) => { const a = i * 0.88, r = 0.17 + 0.045 * sin(i * 0.61 + 1) + i * 0.002; return [cos(a) * r * 1.15, 0.007 + 0.009 * (i % 3), sin(a) * r]; }), last = loops.at(-1);
    const path = [[-0.86, 0.007, rnd.of(-0.2, 0.2)], [-0.6, 0.007, rnd.of(-0.2, 0.2)], [-0.3, 0.007, 0.16], ...loops, [last[0] + 0.24, 0.008, last[2] + 0.1], [0.5, 0.007, rnd.of(-0.2, 0.2)], [0.72, 0.012, 0]]; cord(kit, path, 0.0055, { n: 150, seg: 4, tint });
    kit.within([-0.88, 0, path[0][2]], 0, () => { kit.put('rubber', sweep([v3(0.035, 0.012, 0), v3(0.005, 0.015, 0), v3(-0.012, 0.017, 0), v3(-0.03, 0.017, 0)], ring(0.017, 10), { size: i => [0.45, 0.6, 1, 1][i] }), [0, 0, 0], { tint: BLACK }); for (const s of [-1, 1]) kit.put('chrome', new THREE.CylinderGeometry(0.0024, 0.0024, 0.02, 6).rotateZ(PI / 2), [-0.04, 0.017, s * 0.0095], { tint: CHROME }); });
    // The block with sockets and a red switch
    kit.within([0.84, 0, 0], 0, () => { kit.put('plastic', mould(0.24, 0.058, 0.036, { r: 0.012, soft: 0.004, n: 3 }), [0, 0.018, 0], { turn: [-PI / 2, 0, 0], tint: '#c9c8ba' }); for (const x of [-0.045, 0.012, 0.069]) { kit.put('plastic', new THREE.RingGeometry(0.0165, 0.021, 16).rotateX(-PI / 2), [x, 0.0366, 0], { tint: '#a9a89a' }); kit.put('dark', new THREE.CircleGeometry(0.0165, 16).rotateX(-PI / 2), [x, 0.0364, 0], { tint: '#fff' }); for (const s of [-1, 1]) kit.put('chrome', new THREE.CircleGeometry(0.0026, 6).rotateX(-PI / 2), [x, 0.0369, s * 0.0085], { tint: '#8d9592' }); } kit.put('plastic', new THREE.BoxGeometry(0.022, 0.008, 0.015), [-0.093, 0.038, 0], { turn: [0, 0, 0.14], tint: RED }); });
  },
  cans(kit, rnd) {
    kit.within([0.1, 0, 0.06], rnd.of(-0.5, 0.5), () => {
      kit.put('plastic', tub(0.42, 0.3, 0.035, [[0.012, 0.002], [0, 0.018], [-0.006, 0.019], [-0.004, 0.021], [0.005, 0.02], [0.016, 0.0055]], { n: 3 }), [0, 0, 0], { tint: '#8a5a3c' });
      turned(kit, 'white2', [[0, 0], [0, 0.06], [0.006, 0.07], [0.017, 0.105], [0.019, 0.103], [0.009, 0.066], [0.006, 0]], [-0.07, 0.006, 0.02], { tint: '#d5d6cc', seg: 26 }); const s = facets(shaken(new THREE.IcosahedronGeometry(0.03, 1), 0.005, rnd() * 9)); kit.put('plaster', s, [-0.085, 0.015, 0.03], { scale: [1.2, 0.35, 1], tint: '#6a4a24' });
      // A spoon and a fork
      kit.put('chrome', sweep([v3(0.09, 0.009, -0.1), v3(0.09, 0.012, -0.02), v3(0.09, 0.009, 0.03)], corners(0.009, 0.0022, 0.0008, 1), { size: i => [1.2, 0.7, 0.6][i] }), [0, 0, 0], { tint: CHROME }); kit.put('chrome', new THREE.SphereGeometry(0.017, 9, 6), [0.09, 0.011, 0.055], { scale: [0.85, 0.25, 1.4], tint: CHROME });
      kit.put('chrome', sweep([v3(0.125, 0.009, -0.09), v3(0.125, 0.012, -0.01), v3(0.125, 0.009, 0.034), v3(0.125, 0.009, 0.042)], corners(0.012, 0.0022, 0.0008, 1), { size: i => [0.9, 0.55, 0.9, 1.6][i] }), [0, 0, 0], { tint: CHROME }); for (let i = 0; i < 4; i++) kit.put('chrome', new THREE.BoxGeometry(0.0024, 0.0018, 0.034), [0.117 + i * 0.0053, 0.0095, 0.058], { tint: CHROME });
    });
    const ids = [...ROUND]; ids.forEach((id, i) => { const lies = rnd() < 0.55; can(kit, rnd, id, [[-0.3, -0.24, 0.02, -0.12][i] + rnd.of(-0.05, 0.05), [-0.2, 0.18, -0.33, 0.36][i] + rnd.of(-0.04, 0.04)], { lies, open: !lies && id !== 'kola', crushed: id === 'kola' && lies ? rnd.pick([0, 1]) : 0 }); }); can(kit, rnd, 'kola', [0.4, -0.2], { lies: true, crushed: 1 });
  },
  bucket(kit, rnd) {
    const tint = rnd.pick(['#2f5f7a', '#8f2f26', '#b0a02c']); kit.within([0.16, 0.139, 0], [0, 0, 0], () => {
      // It lies on its rim, the open end to -x
      kit.put('plastic', upright([[0, 0], [0, 0.098], [0.012, 0.104], [0.24, 0.132], [0.246, 0.142], [0.262, 0.143], [0.264, 0.133], [0.02, 0.098], [0.014, 0]], 26, 0.002).rotateZ(PI / 2 + 0.075), [0.12, -0.01, 0], { tint }); kit.put('plastic', upright([[0, 0.127], [0.003, 0.131], [0.009, 0.132], [0.012, 0.13]], 26, 0.001).rotateZ(PI / 2 + 0.075), [-0.08, 0.0045, 0], { tint });
      rod(kit, [[-0.12, 0.006, 0.145], [-0.24, -0.07, 0.13], [-0.27, -0.128, 0.06], [-0.27, -0.13, -0.06], [-0.24, -0.07, -0.13], [-0.12, 0.006, -0.145]], 0.0028, { r: 0.07, n: 3, seg: 5, name: 'chrome' }); kit.put('plastic', new THREE.CylinderGeometry(0.0085, 0.0085, 0.09, 8).rotateX(PI / 2), [-0.27, -0.128, 0], { tint: '#d3d1c2' }); for (const s of [-1, 1]) kit.put('plastic', new THREE.CylinderGeometry(0.014, 0.014, 0.008, 10).rotateX(PI / 2), [-0.12, 0.006, s * 0.145], { tint });
    });
    pool(kit, 1.35, 1, [-0.45, 0.004, 0.02], rnd.of(-0.4, 0.4));
    // A mop: its strings lie in the water
    kit.within([-0.42, 0, 0.12], rnd.of(-0.4, 0.4), () => { rod(kit, [[0.06, 0.03, 0.02], [1.02, 0.016, 0.42]], 0.0115, { name: 'wood', uv: 'grain', tint: '#a5814f', seg: 8 }); kit.put('plastic', new THREE.CylinderGeometry(0.022, 0.03, 0.07, 10).rotateZ(PI / 2), [0.045, 0.034, 0.012], { turn: -0.39, tint: '#2f5f7a' }); for (let i = 0; i < 20; i++) { const a = PI + (i / 19 - 0.5) * 2.7 + rnd.of(-0.1, 0.1), l = rnd.of(0.15, 0.25), b = a + rnd.of(-0.5, 0.5); cord(kit, [[0.02, 0.034, 0.005], [cos(a) * l * 0.4, 0.026, sin(a) * l * 0.4], [cos(a) * l * 0.75, 0.008, sin(a) * l * 0.75], [cos(b) * l, 0.006, sin(b) * l]], 0.0062, { n: 6, seg: 4, name: 'cloth', tint: rnd.pick(['#b9b6a4', '#a19d8a', '#8f8b78']) }); } });
  },
  bones(kit, rnd) {
    // A dish like a kidney with something red in it, around it what was in it
    kit.within([0.1, 0, 0.1], rnd() * 6, () => {
      const outline = r => Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 2 * PI, x = cos(a), z = sin(a); return [x * 0.125 * r, z * 0.062 * r + 0.034 * (1 - x * x) - 0.017]; }), rings = [[0.8, 0], [0.98, 0.034], [1.03, 0.036], [1.03, 0.038], [0.96, 0.036], [0.77, 0.004]], pos = [], index = [], m = 24;
      for (const [r, y] of rings) for (const [x, z] of outline(r)) pos.push(x, y, -z); for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; index.push(a, b, b + m, a, b + m, a + m); } const c = pos.length / 3, l = (rings.length - 1) * m; pos.push(0, 0.004, -0.004); for (let j = 0; j < m; j++) index.push(c, l + j, l + (j + 1) % m);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); kit.put('chrome', g, [0, 0, 0], { tint: CHROME });
      const p = new THREE.Shape(outline(0.84).map(([x, z]) => new THREE.Vector2(x, z))); kit.put('glass', new THREE.ShapeGeometry(p).rotateX(-PI / 2), [0, 0.0105, 0], { tint: '#3d0604' }); heap(kit, rnd, 0.09, 0.06, { high: 0.02, tint: '#c9b9b0', stain: 1, at: [0.03, 0.01, 0], n: 7 });
    });
    kit.put('blood', mark(flat(0.62, 0.62), 'splash'), [-0.04, 0.0045, 0.02], { uv: 'own', turn: rnd() * 6 });
    const ids = ['scalpel', 'scissors', 'tweezers', 'syringe', 'saw', 'scalpel']; ids.forEach((id, i) => { const a = i * PI / 3 + rnd.of(-0.25, 0.25), d = rnd.of(0.22, 0.36); kit.within([cos(a) * d - 0.03, 0.001, sin(a) * d], rnd() * 6, () => TOOLS[id](kit, rnd)); });
    heap(kit, rnd, 0.24, 0.17, { high: 0.045, tint: '#d3d3c6', stain: 1, at: [-0.14, 0.004, 0.13], turn: rnd() * 6, n: 12 });
  }
};

// Buckets of the building site. BUCKETS[name](kit, rnd): the middle of its bottom is at 0, what belongs to it lies before it along z.
// bucket(kit, rnd) draws the next one: all of them have their turn before one comes again on the same floor. pail() is a shut one of filler, for whoever wants to put it somewhere
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTexture, dice, soft } from '../../../duel/maps/large/kit.js';
import { handTool } from '../hospital-fine.js';
import { corners, form, mould, ring, rod, sweep } from '../shapes.js';
import { bar } from '../things.js';
import { cloud, clouds, dirty } from './mixer.js';

const { PI, sin, cos, atan2, floor, hypot, max, min } = Math, BLACK = '#24272a', STEEL = '#8b9396', ZINC = '#a9b0b2', WET = '#67655e', CRUST = '#c4c0b3', mix = (a, b, k) => a + (b - a) * k;
const V = p => new THREE.Vector3(...p), cyl = (kit, name, r, long, at, { lie = '', seg = 12, ...o } = {}) => { const g = new THREE.CylinderGeometry(r, r, long, seg); kit.put(name, lie === 'x' ? g.rotateZ(PI / 2) : lie === 'z' ? g.rotateX(PI / 2) : g, at, o); };
// Turned around y from [[r, y], ...], in steps small enough to be painted by dirty()
function turned(profile, seg = 36, step = 0.024) {
  const p = [profile[0]]; for (let i = 1; i < profile.length; i++) { const [a, b] = [profile[i - 1], profile[i]], n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / step); for (let k = 1; k <= n; k++) p.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]); }
  return toCreasedNormals(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), seg), 0.6);
}

// ---- The bucket itself ----
// r0 at its bottom, r1 at its top, h high. rings = [[y, how far out, how high], ...] around it, lip = m it is pulled out where one pours, from = only what looks out of another one, from this height.
// much(a, y) = how much cement sticks there. Returns r(y), its outside
function body(kit, { r0, r1, h, name = 'plastic', tint, seed, rings = [], rim = 0.006, thick = 0.003, lip = 0, from = 0, hollow = true, much = () => 0.1, rusty = 0, hit = 'wood', seg = 36 }) {
  const r = y => mix(r0, r1, y / h), out = [];
  if (from) out.push([r(from), from]); else out.push([0, 0.006], [r0 - 0.012, 0.006], [r0 - 0.01, 0], [r0 - 0.002, 0], [r0, 0.003]);
  for (const [y, e, high] of rings) if (y - high / 2 > from) out.push([r(y - high / 2), y - high / 2], [r(y) + e, y - high / 2 + 0.002], [r(y) + e, y + high / 2 - 0.002], [r(y + high / 2), y + high / 2]);
  out.push([r(h - rim * 1.6), h - rim * 1.6], [r1 + rim * 0.8, h - rim * 1.4], [r1 + rim, h - rim * 0.7], [r1 + rim * 0.7, h], [r1 - thick * 0.6, h], [r1 - thick, h - 0.004]);
  if (hollow) out.push([r(0.012) - thick, 0.012], [0, 0.012]);
  const g = turned(out, seg), p = g.attributes.position;
  if (lip) for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = 1 + lip / r1 * Math.exp(-((atan2(x, z) / 0.2) ** 2)) * soft(h * 0.74, h, y); p.setXYZ(i, x * k, y, z * k); }
  kit.put(name, dirty(g, tint, seed, (x, y, z) => much(atan2(x, z), y), rusty), [0, 0, 0], { hit });
  return r;
}
// The bar one carries it by, it hangs down on the side of z as far as the wall lets it. y = where it is held
function bail(kit, r, r1, y, { wire = 0.0026, tint = STEEL, grip = BLACK, wood = false, ears = 'plastic', earTint = tint, up = null } = {}) {
  const R = r1 + 0.0125, flat = 0.052, top = sin(Math.acos(flat / R)), arc = a => min(sin(a), top);
  let t = up ?? 0.05; if (up === null) while (t < 1.45 && R * top * cos(t) > r(y - R * top * sin(t)) + 0.013) t += 0.02;
  const at = (a, k = R) => V([k * cos(a), y - arc(a) * R * sin(t), arc(a) * R * cos(t)]);
  kit.put('chrome', sweep(Array.from({ length: 33 }, (_, i) => at(i / 32 * PI)), ring(wire, 7)), [0, 0, 0], { tint });
  const m = at(PI / 2);
  if (wood) kit.put('ply', turned([[0, -0.052], [0.008, -0.052], [0.0105, -0.046], [0.0125, -0.02], [0.013, 0], [0.0125, 0.02], [0.0105, 0.046], [0.008, 0.052], [0, 0.052]], 12, 0.05).rotateZ(PI / 2), m.toArray(), { tint: '#a0743f', uv: 'grain' });
  else if (grip) kit.put('plastic', sweep(Array.from({ length: 11 }, (_, i) => V([(i - 5) * 0.0098, m.y, m.z])), ring(0.0095, 10), { size: i => i % 2 ? 1 : 0.88 }), [0, 0, 0], { tint: grip });
  // What holds it: an ear with a hole and the end of the wire bent through it
  for (const s of [-1, 1]) {
    const x = s * (r(y) + 0.0058);
    if (ears === 'plastic') { kit.put('plastic', mould(0.036, 0.034, 0.011, { r: 0.013, soft: 0.002, n: 4 }), [x, y, 0], { tint: earTint, turn: PI / 2 }); for (const z of [-0.022, 0.022]) kit.put('plastic', mould(0.004, 0.03, 0.009, { r: 0.0015, soft: 0.0005, n: 1 }), [x - s * 0.002, y - 0.006, z], { tint: earTint, turn: PI / 2 }); }
    else { kit.put('steel', mould(0.034, 0.062, 0.003, { r: 0.012, soft: 0.0008, n: 4 }), [x - s * 0.001, y - 0.012, 0], { tint: earTint, turn: [0, PI / 2, 0] }); for (const [v, z] of [[-0.034, -0.008], [-0.034, 0.008]]) kit.put('steel', new THREE.SphereGeometry(0.0038, 7, 5), [x + s * 0.001, y + v, z], { tint: '#7d8587' }); }
    cyl(kit, 'dark', 0.0052, 0.0012, [x + s * 0.0056, y, 0], { lie: 'x', seg: 10 }); cyl(kit, 'chrome', wire * 1.15, 0.016, [x + s * 0.006, y, 0], { lie: 'x', seg: 7, tint }); kit.put('chrome', new THREE.SphereGeometry(wire * 1.6, 7, 5), [s * R, y, 0], { tint });
  }
}
// Gussets below the rim
const gussets = (kit, r, y, high, n, tint) => { for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 2 * PI; kit.within([0, y, 0], a, () => kit.put('plastic', new THREE.BoxGeometry(0.0025, high, 0.005), [0, 0, r(y) + 0.002], { turn: [Math.atan(r(1) - r(0)), 0, 0], tint })); } };
// Marks for litres on its inside
const litres = (kit, r, h, tint, thick = 0.003) => { for (let i = 1; i < 7; i++) { const y = h * (0.12 + i * 0.12), a = PI + 0.5, long = i % 2 ? 0.014 : 0.026, k = r(y) - thick - 0.0004; kit.put('plastic', new THREE.BoxGeometry(long, 0.002, 0.0016), [sin(a) * k, y, cos(a) * k], { turn: a, tint }); } };
// What is in it: up to y, `wild` = m it is uneven, `climb` = m it sticks to the wall
function filled(kit, r, y, tint, seed, { wild = 0.02, climb = 0.012, name = 'concrete', far = 0.0035, swirl = 0 } = {}) {
  const R = r(y) - far, g = form((u, v) => { const a = u * 2 * PI, k = 1 - v, x = R * k * cos(a), z = -R * k * sin(a); return [x, y + (clouds(x + seed, 1, z, 19) - 0.45) * wild * (1 - k ** 6) + climb * soft(0.86, 1, k) * (0.4 + cloud(cos(a) * 3 + seed, 2, sin(a) * 3)) + swirl * sin(k * 34 + a) * k * (1 - k), z]; }, 36, 12, { round: true });
  kit.put(name, name === 'painted' ? dirty(g, tint, seed + 4, () => 0.02, 0) : g, [0, 0, 0], name === 'painted' ? {} : { tint });
}
// Runs of something down its outside: from the rim at angle a, `long` m, with a drop at the end
function run(kit, r, h, a, long, wide, tint, name = 'plastic', out = 0.006) {
  kit.put(name, form((u, v) => { const q = (u - 0.5) * 2, t = 1 - v, w = wide * (0.55 + 0.45 * (1 - t) ** 3 + 0.3 * soft(0.75, 0.95, t)) * Math.sqrt(max(0, 1 - max(0, (t - 0.9) / 0.1) ** 2)), y = h + 0.0015 - t * long, thick = 0.0035 * (1 - q * q) * (0.6 + 0.7 * soft(0.7, 0.95, t)), b = a + q * w / r(y), k = r(min(y, h)) + out * (1 - soft(0.008, 0.02, h - y)) + thick - 0.0006; return [sin(b) * k, y, cos(b) * k]; }, 6, 14), [0, 0, 0], { tint });
}
// Crusts around the rim and drips below it, they hide under the wall where there is none
const crusted = (kit, r, h, seed, { low = 0.4, heavy = 0.62, tint = CRUST } = {}) => kit.put('concrete', form((u, v) => { const a = u * 2 * PI, y = mix(h * low, h - 0.003, v), n = 0.65 * cloud(cos(a) * 3.2 + seed, y * 9, sin(a) * 3.2) + 0.35 * cloud(cos(a) * 9 + seed, y * 40, sin(a) * 9), k = r(y) + max(-0.0015, (n * 0.8 + v * 0.42 - heavy) * 0.022) + 0.004 * soft(0.93, 1, v); return [sin(a) * k, y, cos(a) * k]; }, 60, 12, { round: true }), [0, 0, 0], { tint });
const SPLAT = new THREE.SphereGeometry(1, 8, 4);
// Drops on the ground around it
function drops(kit, rnd, n, tint, { from = 0.17, to = 0.34, name = 'concrete', big = 0.018 } = {}) { for (let i = 0; i < n; i++) { const a = rnd() * 2 * PI, q = mix(from, to, rnd() ** 1.6), k = rnd.of(0.003, big); kit.put(name, SPLAT, [sin(a) * q, 0.0008, cos(a) * q], { scale: [k * rnd.of(1, 1.7), k * 0.2, k], turn: rnd() * 6, tint }); } }

// ---- What is with them ----
// A bricklayer's trowel: its blade points along -z from 0, its handle rises behind it
function trowel(kit, at, turn, seed) {
  kit.within(at, turn, () => {
    const s = new THREE.Shape(); s.moveTo(-0.018, 0); s.quadraticCurveTo(-0.062, 0.006, -0.056, 0.032); s.quadraticCurveTo(-0.03, 0.12, 0, 0.168); s.quadraticCurveTo(0.03, 0.12, 0.056, 0.032); s.quadraticCurveTo(0.062, 0.006, 0.018, 0); s.closePath();
    kit.put('iron', dirty(new THREE.ExtrudeGeometry(s, { depth: 0.0016, bevelEnabled: false, curveSegments: 8 }).rotateX(-PI / 2), '#8d9598', seed, (x, y, z) => 0.35 + 0.4 * (z < -0.07), 0.6), [0, 0, 0]);
    kit.put('concrete', form((u, v) => { const a = u * 2 * PI, k = 1 - v; return [cos(a) * 0.034 * k, 0.001 + 0.011 * (1 - k * k) * (0.6 + cloud(cos(a) * k * 3 + seed, 1, sin(a) * k * 3)), -0.082 - sin(a) * 0.058 * k]; }, 16, 5, { round: true }), [0, 0, 0], { tint: '#97938a' });
    rod(kit, [[0, 0.003, -0.022], [0, 0.005, 0.012], [0, 0.044, 0.018], [0, 0.047, 0.05]], 0.0042, { name: 'iron', tint: STEEL, r: 0.016, seg: 8 });
    kit.put('ply', turned([[0, 0], [0.0105, 0], [0.0115, 0.012], [0.0135, 0.03], [0.0155, 0.07], [0.0145, 0.1], [0.0125, 0.114], [0.007, 0.122], [0, 0.123]], 14, 0.05).rotateX(PI / 2 - 0.05), [0, 0.047, 0.048], { tint: '#9c6d38', uv: 'grain' }); cyl(kit, 'chrome', 0.0122, 0.011, [0, 0.047, 0.054], { lie: 'z', seg: 14, tint: '#b39a54' });
  });
}
// A flat brush, its bristles point along -z
function brush(kit, at, turn, paint) {
  kit.within(at, turn, () => {
    kit.put('ply', mould(0.026, 0.13, 0.014, { r: 0.012, soft: 0.005, n: 4 }), [0, 0, 0.105], { turn: [-PI / 2, 0, 0], tint: '#b98d50', uv: 'grain' }); kit.put('ply', mould(0.056, 0.036, 0.016, { r: 0.012, soft: 0.005, n: 4 }), [0, 0, 0.034], { turn: [-PI / 2, 0, 0], tint: '#b98d50', uv: 'grain' });
    kit.box('chrome', 0.062, 0.018, 0.03, [0, -0.009, 0.006], { tint: ZINC, edge: 0.003 }); for (const x of [-0.022, 0, 0.022]) kit.put('chrome', new THREE.SphereGeometry(0.002, 6, 4), [x, 0.009, 0.012], { tint: '#6b7274' });
    kit.put('plastic', sweep([[0, 0, -0.007], [0, 0, -0.035], [0, -0.001, -0.058]].map(V), corners(0.058, 0.015, 0.005, 2), { size: i => [1, 1.02, 0.86][i] }), [0, 0, 0], { tint: paint }); for (let i = 0; i < 9; i++) kit.box('plastic', 0.004, 0.0165, 0.028, [(i - 4) * 0.0064, -0.0082, -0.02], { tint: i % 2 ? '#3b3128' : '#4d4033', edge: 0 });
  });
}
const sheetUv = (g, [x, y, w, h]) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / 1024, 1 - (y + (1 - uv.getY(i)) * h) / 512); return g; };
const LABELS = { paint: [0, 0, 1024, 256], filler: [0, 256, 768, 256], warn: [768, 256, 256, 256] };
// A paper of LABELS around it, `wide` rad, between two heights
const wrapped = (kit, r, id, a0, wide, y0, y1) => kit.put('pails', sheetUv(form((u, v) => { const y = mix(y0, y1, v), a = a0 + (u - 0.5) * wide, k = r(y) + 0.0009; return [sin(a) * k, y, cos(a) * k]; }, max(4, Math.round(wide * 7)), 2), LABELS[id]), [0, 0, 0], { uv: 'own' });
// A lid with a rim that grips over the pail, ribs on it. paint = what stuck to its inside
function lid(kit, R, tint, seed, paint) {
  const p = [[0, 0.001], [R - 0.022, 0.001], [R - 0.018, -0.005], [R - 0.009, -0.005], [R - 0.006, 0.004], [R + 0.003, 0.004], [R + 0.0055, 0.001], [R + 0.006, -0.014], [R + 0.003, -0.015], [R + 0.002, -0.002], [R - 0.004, 0], [R - 0.007, -0.009], [R - 0.021, -0.009], [R - 0.025, -0.002], [0, -0.002]].reverse();
  kit.put('plastic', dirty(turned(p, 36), tint, seed, () => 0.16, 0), [0, 0, 0], { hit: 'wood' });
  for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; kit.put('plastic', new THREE.BoxGeometry(0.003, 0.011, 0.004), [sin(a) * (R + 0.006), -0.007, cos(a) * (R + 0.006)], { turn: a, tint }); }
  for (const q of [0.35, 0.62]) kit.put('plastic', new THREE.TorusGeometry(R * q, 0.0012, 4, 30).rotateX(PI / 2), [0, 0.0012, 0], { tint });
  if (paint) kit.put('plastic', form((u, v) => { const a = -u * 2 * PI, k = (1 - v) * (R - 0.028) * (0.72 + 0.28 * cloud(cos(a) * 2 + seed, 3, sin(a) * 2)); return [cos(a) * k, -0.0032 - 0.0012 * cloud(cos(a) * k * 40, seed, sin(a) * k * 40), -sin(a) * k]; }, 30, 4, { round: true }), [0, 0, 0], { tint: paint });
}

// ---- Buckets ----
// Shut, 18 l of filler or 10 l of paint
const PAIL = { r0: 0.118, r1: 0.137, h: 0.27, rings: [[0.206, 0.006, 0.006], [0.236, 0.007, 0.012]] };
function shell(kit, rnd, seed, label, tint = '#d3d5cf') {
  const r = body(kit, { ...PAIL, tint, seed, rim: 0.004, much: (a, y) => 0.14 + 0.18 * soft(0.05, 0, y) }); gussets(kit, r, 0.219, 0.02, 28, tint);
  wrapped(kit, r, label, 0, label === 'paint' ? 3.6 : 2.9, 0.022, 0.192); wrapped(kit, r, 'warn', PI, 0.75, 0.05, 0.15);
  return r;
}
export function pail(kit, rnd, label = 'filler') {
  const seed = rnd.of(1, 40), r = shell(kit, rnd, seed, label); kit.within([0, PAIL.h + 0.001, 0], rnd() * 6, () => lid(kit, PAIL.r1, label === 'paint' ? '#31506e' : '#d3d5cf', seed + 2)); bail(kit, r, PAIL.r1, 0.221, { earTint: '#d3d5cf' });
}
// The black one of a bricklayer with mortar and a trowel
function mortar(kit, rnd) {
  const seed = rnd.of(1, 40), h = 0.27, r1 = 0.15, tint = rnd.pick([BLACK, BLACK, '#2b3b4c']), stuck = (a, y) => 0.1 + soft(0.05, h, y) * 0.55 * cloud(cos(a) * 2.6 + seed, 1, sin(a) * 2.6) + 0.6 * soft(0.9 * h, h, y) * cloud(cos(a) * 3.4 + seed, 7, sin(a) * 3.4);
  const r = body(kit, { r0: 0.108, r1, h, tint, seed, lip: 0.02, rim: 0.007, much: stuck, rings: [[0.03, 0.002, 0.006], [0.205, 0.005, 0.008], [0.243, 0.004, 0.006]] }); gussets(kit, r, 0.224, 0.032, 20, tint); litres(kit, r, h, '#53585b'); crusted(kit, r, h, seed);
  filled(kit, r, 0.205, WET, seed, { wild: 0.045, climb: 0.03, name: 'painted' });
  if (rnd() < 0.5) { kit.within([0, 0.232, 0], rnd() * 6, () => trowel(kit, [0.01, 0, 0.03], [-1.05, 0, 0.12], seed)); bail(kit, r, r1, 0.224, { earTint: tint }); }
  else { bail(kit, r, r1, 0.224, { earTint: tint }); trowel(kit, [0.2, 0.003, 0.24], [0, rnd.of(0.6, 1.4), 0], seed); }
  drops(kit, rnd, 16, '#a3a096'); kit.put('concrete', form((u, v) => { const a = u * 2 * PI, k = (1 - v) * (0.65 + 0.6 * cloud(cos(a) * 2 + seed, 5, sin(a) * 2)); return [0.03 + cos(a) * k * 0.13, 0.001 + 0.014 * soft(0, 0.5, v) * (0.4 + cloud(cos(a) * k * 5, seed, sin(a) * k * 5)), 0.17 - sin(a) * k * 0.08]; }, 26, 5, { round: true }), [0, 0, 0], { tint: '#94918a' });
}
// An open one of paint: it ran down over the label, a stick to stir it, a brush over the rim, its lid leans on it
function paint(kit, rnd) {
  const seed = rnd.of(1, 40), color = rnd.pick(['#dcdad0', '#b98a34', '#7f9a8c', '#a8492c']), r = shell(kit, rnd, seed, 'paint'), { h, r1 } = PAIL;
  filled(kit, r, 0.2, color, seed, { name: 'plastic', wild: 0.004, climb: 0.006, swirl: 0.004 });
  kit.put('plastic', form((u, v) => { const a = -u * 2 * PI, y = mix(0.198, h - 0.012 + 0.012 * sin(a * 3 + seed), v), k = r(y) - 0.0042 - 0.001 * cloud(cos(a) * 6, y * 60, sin(a) * 6); return [sin(a) * k, y, cos(a) * k]; }, 40, 3, { round: true }), [0, 0, 0], { tint: color });
  const a0 = rnd.of(-0.7, 0.5); kit.put('plastic', form((u, v) => { const a = a0 + (u - 0.5) * 1.25, q = sin(u * PI) ** 0.5, t = v * PI; return [sin(a) * (r1 + 0.001 + 0.0068 * cos(t)), h + 0.0035 * sin(t) * q - (v < 0.1 ? 0.006 * q : 0), cos(a) * (r1 + 0.001 + 0.0068 * cos(t))]; }, 24, 6), [0, 0, 0], { tint: color });
  for (let i = 0; i < 7; i++) run(kit, r, h, a0 + (i - 3) * 0.17 + rnd.of(-0.04, 0.04), rnd.of(0.05, 0.215) * (1 - Math.abs(i - 3) * 0.12), rnd.of(0.007, 0.013), color);
  kit.within([0, 0, 0], PI, () => bail(kit, r, r1, 0.221, { earTint: '#d3d5cf' }));
  bar(kit, 'ply', [-0.05, 0.03, -0.04], [-0.135, 0.42, -0.075], 0.0085, { tint: '#b99b68', seg: 6 }); bar(kit, 'plastic', [-0.085, 0.19, -0.0545], [-0.107, 0.29, -0.0635], 0.0095, { tint: color, seg: 8 });
  brush(kit, [0.098, h + 0.0085, -0.056], [0, rnd.of(-0.08, 0.08), 0], color);
  // The lid stands on its edge, one sees its inside
  const lean = 0.42, R = r1 + 0.006; kit.within([-0.03, R * cos(lean) + 0.004, r1 + 0.022 + R * sin(lean)], [PI / 2 + PI - lean, 0, 0], () => lid(kit, r1, '#31506e', seed + 3, color));
  drops(kit, rnd, 15, color, { name: 'plastic', big: 0.013, to: 0.38 });
}
// The old one of zinc, for nails, a hammer stands in it
function zinc(kit, rnd) {
  const seed = rnd.of(1, 40), h = 0.285, r1 = 0.15, r = body(kit, { r0: 0.104, r1, h, name: 'steel', tint: ZINC, seed, rim: 0.0075, thick: 0.002, hit: 'metal', rusty: 0.75, much: (a, y) => 0.05 + 0.2 * soft(0.05, 0, y), rings: [[0.014, 0.003, 0.022], [0.09, 0.0032, 0.009], [0.105, 0.0032, 0.009], [0.215, 0.0032, 0.009], [0.23, 0.0032, 0.009]], seg: 40 });
  // Its seam, folded and pressed flat
  kit.put('steel', sweep([[0, 0.026, r(0.026) + 0.001], [0, h - 0.014, r(h - 0.014) + 0.001]].map(V), corners(0.012, 0.0035, 0.0012, 1)), [0, 0, 0], { tint: '#969d9f', turn: 2.5 });
  filled(kit, r, 0.17, '#4e4a45', seed, { wild: 0.02, climb: 0 });
  const nail = [new THREE.CylinderGeometry(0.0017, 0.0017, 0.075, 5).rotateZ(PI / 2), new THREE.CylinderGeometry(0.0046, 0.0046, 0.0018, 7).rotateZ(PI / 2).translate(-0.0375, 0, 0)], one = (at, turn, tint) => { for (const g of nail) kit.put('chrome', g, at, { turn, tint }); };
  for (let i = 0; i < 105; i++) { const a = rnd() * 2 * PI, q = 0.092 * Math.sqrt(rnd()); one([cos(a) * q, 0.177 + rnd.of(0, 0.024) + 0.02 * (1 - q / 0.092), sin(a) * q], [rnd() * 6, rnd() * 6, rnd.of(-0.4, 0.4)], rnd.pick([STEEL, '#9aa1a3', '#74583f', '#b4babc'])); }
  for (let i = 0; i < 7; i++) one([rnd.of(-0.2, 0.2), 0.0046, rnd.of(0.18, 0.32)], [0, rnd() * 6, 0], i % 3 ? STEEL : '#74583f');
  kit.within([-0.05, 0.4, -0.05], [-0.22, 0.6, 0.14], () => kit.within([0, 0, -0.03], 0, () => handTool(kit, rnd, 'hammer')));
  bail(kit, r, r1, 0.262, { wire: 0.0034, wood: true, ears: 'steel', earTint: '#8d9597', tint: '#7d8587' });
}
// Empty ones in each other, one fell over with cement that went hard in it
function stack(kit, rnd) {
  const seed = rnd.of(1, 40), h = 0.265, r1 = 0.148, n = 4, tints = [BLACK, '#a84a1c', BLACK, '#2c5679', '#b98a1e'], shift = floor(rnd() * 5), o = i => ({ r0: 0.106, r1, h, tint: tints[(i + shift) % 5], seed: seed + i * 3, rim: 0.007, rings: [[0.205, 0.005, 0.008], [0.24, 0.004, 0.006]], much: (a, y) => 0.12 + 0.32 * soft(0.12, h, y) * cloud(cos(a) * 2.4 + seed + i, 1, sin(a) * 2.4) });
  let y = 0; for (let i = 0; i < n; i++) { kit.within([0, y, 0], [rnd.of(-0.012, 0.012) * i, rnd() * 6, rnd.of(-0.012, 0.012) * i], () => { const all = o(i), r = body(kit, { ...all, from: i ? 0.17 : 0, hollow: i === n - 1 }); gussets(kit, r, 0.223, 0.03, 16, all.tint); crusted(kit, r, h, seed + i, { low: 0.7, heavy: 0.72 }); bail(kit, r, r1, 0.222, { earTint: all.tint, grip: i % 2 ? '#c9cbc6' : BLACK }); if (i === n - 1) litres(kit, r, h, '#6d7376'); }); y += 0.058; }
  // It lies on its rim and on the edge of its bottom
  const tip = Math.atan2(r1 + 0.007 - 0.106, h), turn = rnd.of(0.5, 1.1);
  kit.within([0.2, 0, 0.13], turn, () => kit.within([0, 0.1075, 0], [PI / 2 - tip, 0, 0], () => {
    const all = o(n), r = body(kit, { ...all, lip: 0 }); crusted(kit, r, h, seed + 9, { low: 0.55, heavy: 0.68 }); gussets(kit, r, 0.223, 0.03, 16, all.tint);
    filled(kit, r, 0.14, '#9b978c', seed, { wild: 0.03, climb: 0.02 }); bail(kit, r, r1, 0.222, { earTint: all.tint, up: -1.45 });
  }));
  for (let i = 0; i < 9; i++) { const k = rnd.of(0.006, 0.02); kit.put('concrete', new THREE.IcosahedronGeometry(k, 0), [0.24 + rnd.of(-0.1, 0.14), k * 0.5, 0.43 + rnd.of(-0.06, 0.05)], { turn: [rnd() * 6, rnd() * 6, 0], tint: '#a3a096', scale: [1.3, 0.8, 1] }); }
}
// A soft tub with two handles, full of rubble
function tub(kit, rnd) {
  const seed = rnd.of(1, 40), h = 0.3, r1 = 0.215, tint = rnd.pick(['#c0561b', '#c79a22', '#3f7d4a', '#2f6a9a']), r = body(kit, { r0: 0.165, r1, h, tint, seed, rim: 0.008, thick: 0.005, seg: 44, much: (a, y) => 0.08 + 0.3 * soft(0.09, 0, y) + 0.16 * cloud(cos(a) * 2 + seed, y * 8, sin(a) * 2), rings: [[0.02, 0.0025, 0.008], [0.272, 0.003, 0.02]] });
  for (const s of [-1, 1]) {
    // A handle grows out of the rim, soft, bent a little outwards
    const e = rnd.of(0.012, 0.035), at = q => V([q * 0.075, h - 0.006 + 0.068 * (1 - q ** 4), s * (Math.sqrt((r1 + 0.004) ** 2 - (q * 0.075) ** 2) + e * (1 - q * q))]);
    kit.put('plastic', dirty(sweep(Array.from({ length: 21 }, (_, i) => at(i / 10 - 1)), corners(0.013, 0.024, 0.006, 2), { up: [0, 0, 1], size: i => 1 + 0.35 * Math.abs(i / 10 - 1) ** 5 }), tint, seed + s, () => 0.25, 0), [0, 0, 0]);
    for (const x of [-0.075, 0.075]) kit.put('plastic', mould(0.036, 0.06, 0.008, { r: 0.012, soft: 0.003, n: 3 }), [x, h - 0.032, s * Math.sqrt((r1 + 0.003) ** 2 - x * x)], { tint, turn: [0, s > 0 ? x / r1 : PI - x / r1, 0] });
  }
  filled(kit, r, 0.225, '#8a8478', seed, { wild: 0.05, climb: 0, far: 0.006 });
  rubble(kit, rnd, 34, 0.135, 0.235, 0.05); for (let i = 0; i < 5; i++) kit.within([(i - 2) * 0.11 + rnd.of(-0.03, 0.03), 0, rnd.of(0.27, 0.36)], 0, () => rubble(kit, rnd, 1, 0.01, 0.012, 0));
  drops(kit, rnd, 16, '#8f8a80', { from: 0.18, to: 0.38, big: 0.014 });
}
// Broken bricks, concrete and tiles, a heap r wide
function rubble(kit, rnd, n, r, y, high) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * 2 * PI, q = Math.sqrt((i + 0.5) / n) * r, what = rnd(), at = [cos(a) * q, y + high * (1 - (q / r) ** 2) + rnd.of(-0.006, 0.01), sin(a) * q], turn = [rnd.of(-0.7, 0.7), rnd() * 6, rnd.of(-0.7, 0.7)];
    if (what < 0.8) { const brick = what < 0.42, g = new THREE.BoxGeometry(rnd.of(0.04, 0.1), rnd.of(0.03, 0.055), rnd.of(0.035, 0.07), 2, 1, 2).toNonIndexed(), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const [x, v, z] = [p.getX(k), p.getY(k), p.getZ(k)], e = 1 + (cloud(x * 60 + i * 7, v * 60, z * 60) - 0.6) * 0.75; p.setXYZ(k, x * e, v * e, z * e); } g.computeVertexNormals(); kit.put('concrete', g, at, { turn, tint: brick ? rnd.pick(['#9a4a30', '#8a3f2a', '#a85a3c']) : rnd.pick(['#a5a196', '#8d8a80']) }); }
    else kit.box('plastic', rnd.of(0.03, 0.07), 0.007, rnd.of(0.03, 0.06), at, { turn, tint: rnd.pick(['#d5d7d0', '#5f8796']), edge: 0.0008 });
  }
}
// Water that a tiler washes with: a sponge on a float, two rollers over the rim
function wash(kit, rnd) {
  const seed = rnd.of(1, 40), h = 0.275, r1 = 0.158, tint = rnd.pick(['#2f6a9a', '#b8411f', '#c79a22']), r = body(kit, { r0: 0.118, r1, h, tint, seed, lip: 0.018, rim: 0.007, much: (a, y) => 0.06 + 0.35 * soft(0.13, 0, y) * cloud(cos(a) * 3 + seed, 1, sin(a) * 3), rings: [[0.21, 0.005, 0.008], [0.248, 0.004, 0.006]] });
  gussets(kit, r, 0.229, 0.03, 20, tint); litres(kit, r, h, '#e2e4df'); kit.put('sheen', new THREE.CircleGeometry(r(0.19) - 0.003, 36).rotateX(-PI / 2), [0, 0.19, 0], { tint: '#77766a' });
  // Foam and dust at its edge
  for (let i = 0; i < 26; i++) { const a = rnd() * 2 * PI, k = rnd.of(0.003, 0.009), q = r(0.19) - 0.004 - k - rnd() ** 3 * 0.05; kit.put('plastic', SPLAT, [cos(a) * q, 0.19, sin(a) * q], { scale: [k * 1.4, k * 0.35, k], turn: rnd() * 6, tint: '#aaa89c' }); }
  bail(kit, r, r1, 0.23, { earTint: tint, grip: '#d3d5cf' });
  for (const z of [-0.045, 0.005]) { cyl(kit, 'chrome', 0.0035, 2 * r1 + 0.03, [0, h + 0.004, z], { lie: 'x', seg: 7, tint: STEEL }); cyl(kit, 'plastic', 0.0165, 0.2, [0, h + 0.004, z], { lie: 'x', seg: 16, tint: '#d3d5cf' }); for (const s of [-1, 1]) { cyl(kit, 'plastic', 0.0195, 0.006, [s * 0.103, h + 0.004, z], { lie: 'x', seg: 16, tint: BLACK }); kit.box('plastic', 0.012, 0.03, 0.03, [s * (r1 - 0.006), h - 0.01, z], { tint: BLACK, edge: 0.004 }); } }
  // The float lies beside it, sponge down
  kit.within([rnd.of(-0.05, 0.05), 0, 0.285], rnd.of(-0.5, 0.5), () => {
    const g = new THREE.BoxGeometry(0.23, 0.032, 0.11, 18, 3, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], e = 1 - 0.05 * cloud(x * 90, y * 90, z * 90) - 0.03 * soft(0.1, 0.115, Math.abs(x)); p.setXYZ(i, x * e, y * (1 - 0.12 * cloud(x * 70, 2, z * 70)), z * e); } g.computeVertexNormals();
    kit.put('plastic', dirty(g, '#c9a640', seed, (x, y) => 0.5 - y * 14, 0), [0, 0.016, 0]); kit.put('plastic', mould(0.235, 0.112, 0.006, { r: 0.008, soft: 0.002, n: 3 }), [0, 0.035, 0], { turn: [-PI / 2, 0, 0], tint: '#2b3b4c' });
    for (const s of [-1, 1]) kit.put('plastic', mould(0.03, 0.036, 0.022, { r: 0.007, soft: 0.003, n: 3 }), [s * 0.055, 0.054, 0], { tint: '#2b3b4c' }); kit.put('plastic', sweep(Array.from({ length: 9 }, (_, i) => V([(i - 4) * 0.02, 0.077 + 0.004 * cos((i - 4) * 0.5), 0])), corners(0.028, 0.022, 0.01, 3), { size: i => i === 0 || i === 8 ? 0.7 : 1 }), [0, 0, 0], { tint: '#2b3b4c' });
  });
  kit.put('wet', new THREE.PlaneGeometry(0.75, 0.5).rotateX(-PI / 2), [0.03, 0.002, 0.14], { uv: 'own', turn: rnd.of(-0.4, 0.4) });
}
export const BUCKETS = { mortar, paint, zinc, stack, tub, wash, shut(kit, rnd) { pail(kit, rnd); kit.within([rnd.of(-0.012, 0.012), PAIL.h + 0.005, rnd.of(-0.012, 0.012)], rnd.of(-0.7, 0.7), () => pail(kit, rnd)); kit.within([0.31, 0, 0.09], rnd.of(-0.5, 0.5), () => pail(kit, rnd, 'paint')); } };
const turns = new WeakMap();
export function bucket(kit, rnd) {
  if (!turns.get(kit)?.length) turns.set(kit, Object.keys(BUCKETS).map(n => [rnd(), n]).sort((a, b) => a[0] - b[0]).map(q => q[1]));
  BUCKETS[turns.get(kit).pop()](kit, rnd);
}

// ---- The papers on the pails, where they are is in LABELS ----
export const pailSheet = () => canvasTexture(1024, 512, g => {
  const rnd = dice(57), INK = '#1b2024', text = (t, x, y, px, color, wide, align = 'left') => { g.font = `700 ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(t, x, y, wide); };
  const at = ([x, y, w, h], back, fn) => { g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.fillStyle = back; g.fillRect(0, 0, w, h); fn(w, h); for (let i = 0; i < w / 22; i++) { g.fillStyle = `rgba(80,72,58,${rnd.of(0.03, 0.16)})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rnd.of(2, 36), rnd.of(2, 14), rnd() * 3, 0, 7); g.fill(); } g.restore(); };
  const lines = (x, y, w, n) => { g.fillStyle = 'rgba(27,32,36,0.65)'; for (let i = 0; i < n; i++) g.fillRect(x, y + i * 13, w * rnd.of(0.7, 1), 5); };
  const bars = (x, y, w, h) => { g.fillStyle = '#fff'; g.fillRect(x, y, w, h); g.fillStyle = INK; for (let q = x + 6; q < x + w - 8;) { const b = rnd.of(2, 6); g.fillRect(q, y + 6, b, h - 12); q += b + rnd.of(2, 5); } };
  at(LABELS.paint, '#e4e5df', (w, h) => {
    g.fillStyle = '#31506e'; g.fillRect(0, 0, w, 40); g.fillRect(0, h - 26, w, 26); g.fillStyle = '#c4581a'; g.beginPath(); g.moveTo(330, 40); g.lineTo(720, 40); g.lineTo(660, h - 26); g.lineTo(270, h - 26); g.fill();
    text('RATOS', 492, 98, 88, '#f2f0e8', 300, 'center'); text('WALL PAINT', 484, 162, 52, '#f2f0e8', 300, 'center'); text('COVERS EVERYTHING', 476, 204, 26, '#f2f0e8', 300, 'center');
    text('10 l', 838, 108, 104, '#31506e', 200, 'center'); text('about 70 m² in one coat', 850, 182, 24, INK, 250, 'center'); text('HOW TO USE', 28, 66, 28, INK); lines(28, 88, 200, 5); bars(28, 160, 130, 56);
  });
  at(LABELS.filler, '#d6d3c4', (w, h) => { g.fillStyle = '#2f6b46'; g.fillRect(0, 0, w, 96); g.fillRect(0, h - 18, w, 18); text('RATOS', 26, 52, 76, '#f0eee4', 220); text('JOINT FILLER', 260, 52, 66, '#f0eee4', 480); text('READY MIXED', 28, 132, 44, INK); text('18 kg', 560, 160, 92, '#2f6b46', 190, 'left'); lines(28, 166, 270, 5); bars(350, 122, 150, 96); });
  // A child that looks into a bucket: it is on every large pail
  at(LABELS.warn, '#e2e3dd', (w, h) => { g.fillStyle = '#d9a514'; g.fillRect(8, 8, w - 16, 52); text('WARNING', w / 2, 36, 44, INK, 220, 'center'); g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(92, 132); g.lineTo(164, 132); g.lineTo(156, 208); g.lineTo(100, 208); g.fill(); g.lineWidth = 20; g.beginPath(); g.moveTo(140, 126); g.lineTo(172, 92); g.lineTo(204, 128); g.lineTo(206, 172); g.stroke(); g.strokeStyle = '#a3261a'; g.lineWidth = 11; g.beginPath(); g.arc(142, 146, 78, 0, 7); g.moveTo(88, 92); g.lineTo(196, 200); g.stroke(); text('NOT A HELMET', w / 2, 238, 26, INK, 230, 'center'); });
});

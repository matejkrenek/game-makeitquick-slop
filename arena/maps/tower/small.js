// Small things of the building site in detail: cones, tins of paint, shovels, what weighs the tarpaulins down and their eyelets.
// cone(kit, rnd), cans(kit, rnd) and shovel(kit, rnd) draw the next kind: all of CONES, CANS and SHOVELS have their turn before one comes again on the same floor. The middle of what lies there is at 0, on y 0
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTexture, dice, soft } from '../../../duel/maps/large/kit.js';
import { bend, corners, form, mould, ring as round, sweep } from '../shapes.js';
import { cloud, clouds, dirty } from './mixer.js';
import { cyl, shade } from './site.js';
import { ROWS, lumber } from './supplies.js';

const { PI, abs, atan2, cos, floor, hypot, max, min, sign, sin, sqrt } = Math, mix = (a, b, k) => a + (b - a) * k, V = p => new THREE.Vector3(...p);
const BLACK = '#1d1f20', ZINC = '#a9b0b2', STEEL = '#8b9396', CRUST = '#b9b5a8';
// Turned around y from [[r, y], ...], in steps small enough to be painted by dirty()
export function turned(profile, seg = 24, step = 0.05, crease = 0.6) {
  const p = [profile[0]]; for (let i = 1; i < profile.length; i++) { const [a, b] = [profile[i - 1], profile[i]], n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / step); for (let k = 1; k <= n; k++) p.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]); }
  return toCreasedNormals(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), seg), crease);
}
// Draws the next of `kinds`: every one has its turn in a mixed order, then again. Each floor has an order of its own
const turns = new WeakMap();
function next(kinds, kit, rnd) {
  if (!turns.has(kit)) turns.set(kit, new Map()); const left = turns.get(kit);
  if (!left.get(kinds)?.length) left.set(kinds, Object.keys(kinds).map(n => [rnd(), n]).sort((a, b) => a[0] - b[0]).map(q => q[1]));
  kinds[left.get(kinds).pop()](kit, rnd);
}

// ---- What is printed: places on one sheet, [x, y, w, h] from its top. gas.js and barrier.js have theirs here too ----
const SHEET = 1024;
const PRINT = {
  wall: [0, 0, 640, 160], floor: [0, 160, 640, 160], rust: [0, 320, 640, 160], varnish: [0, 480, 640, 160], spray: [0, 640, 320, 192], thinner: [320, 640, 192, 256], band: [0, 832, 256, 64], chevron: [0, 896, 512, 64], stencil: [0, 960, 512, 64],
  cage: [640, 0, 384, 256], burns: [640, 256, 192, 192], calm: [832, 256, 192, 192], feeds: [640, 448, 192, 192], bottle: [832, 448, 192, 192], tag: [512, 640, 128, 192], water: [640, 640, 384, 192], brand: [512, 896, 512, 128], left: [640, 832, 384, 64]
};
export function printed(g, id) { const [x, y, w, h] = PRINT[id], uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 1 + uv.getX(i) * (w - 2)) / SHEET, 1 - (y + 1 + (1 - uv.getY(i)) * (h - 2)) / SHEET); return g; }
export const print = (kit, id, w, h, at, turn = 0) => kit.put('bits', printed(new THREE.PlaneGeometry(w, h), id), at, { uv: 'own', turn });
// Around something turned: r(y), its middle at angle a0, `wide` rad, between two heights
export const wrapped = (kit, id, r, a0, wide, y0, y1, { out = 0.0008, rows = 1, tint } = {}) => kit.put('bits', printed(form((u, v) => { const y = mix(y0, y1, v), a = a0 + (u - 0.5) * wide, k = r(y) + out; return [sin(a) * k, y, cos(a) * k]; }, max(3, Math.round(wide * 4.5)), rows), id), [0, 0, 0], { uv: 'own', tint });

// ---- Cones ----
// s = half of its foot, high = to its tip, bands = [[from, to], ...], lean = m its tip is pushed aside.
function one(kit, rnd, { s = 0.18, high = 0.5, bands = [[0.17, 0.31]], lean = rnd.of(-0.012, 0.012), tint = rnd.pick(['#d2491b', '#c8451a', '#cf5a22']), foot = BLACK } = {}) {
  const seed = rnd.of(1, 40), R = s * 0.7, tip = 0.027, r = y => mix(R, tip, (y - 0.03) / (high - 0.03)), seg = 22;
  const dirt = (x, y, z) => 0.02 + 0.26 * soft(0.12, 0.03, y) + 0.12 * cloud(atan2(x, z) * 2 + seed, y * 9, 3), bent = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getY(i) / high; p.setX(i, p.getX(i) + lean * k * k); } return g; };
  const step = y => [[r(y), y], [r(y) + 0.004, y + 0.002]];
  kit.put('plastic', dirty(bent(turned([[R + 0.016, 0.028], [R + 0.014, 0.034], [R + 0.003, 0.038], [r(0.05), 0.05], ...bands.flatMap(([a, b]) => [[r(a - 0.004) + 0.004, a - 0.004], [r(a - 0.001), a - 0.001], [r(b), b], ...step(b + 0.002)]), [r(high - 0.03) + 0.0005, high - 0.03], [tip + 0.003, high - 0.026], [tip + 0.003, high - 0.004], [tip, high], [tip - 0.005, high], [tip - 0.004, high - 0.03], [r(0.04) - 0.004, 0.04], [r(0.04) - 0.004, 0]], seg, 0.045)), tint, seed, dirt, 0), [0, 0, 0]);
  for (const [a, b] of bands) kit.put('bits', printed(bent(form((u, v) => { const y = mix(a, b, v), k = r(y) + 0.003, t = u * 2 * PI; return [sin(t) * k, y, cos(t) * k]; }, seg, 2)), 'band'), [0, 0, 0], { uv: 'own', turn: seed });
  // The foot: a heavy plate with feet at its corners and a round hole under the cone
  const plate = new THREE.Shape(corners(2 * s - 0.008, 2 * s - 0.008, 0.035, 4).map(p => new THREE.Vector2(...p))); plate.holes.push(new THREE.Path(round(R - 0.004, seg).map(p => new THREE.Vector2(...p))));
  kit.put('rubber', dirty(toCreasedNormals(new THREE.ExtrudeGeometry(plate, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 }).rotateX(-PI / 2), 0.6), foot, seed + 3, () => 0.16, 0), [0, 0.012, 0]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { kit.put('rubber', mould(0.075, 0.075, 0.012, { r: 0.028, soft: 0.002, n: 3 }), [a * (s - 0.045), 0.006, b * (s - 0.045)], { turn: [-PI / 2, 0, 0], tint: foot }); kit.box('rubber', 0.05, 0.006, 0.008, [a * (s - 0.055), 0.028, b * (s - 0.055)], { tint: '#2a2c2d', edge: 0, turn: a * b * PI / 4 }); }
}
// It lies on its tip and on an edge of its foot
const fallen = (kit, rnd, o) => { const { s, high } = o, a = Math.atan((s - 0.03) / high); kit.within([-high / 2, s * cos(a), 0], [0, 0, -(PI / 2 + a)], () => one(kit, rnd, o)); };
const TALL = { s: 0.21, high: 0.75, bands: [[0.27, 0.41], [0.5, 0.6]] }, LOW = { s: 0.18, high: 0.5 };
export const CONES = {
  stands: (kit, rnd) => one(kit, rnd, LOW), tall: (kit, rnd) => one(kit, rnd, TALL), fell: (kit, rnd) => fallen(kit, rnd, LOW),
  // Three in each other
  stack(kit, rnd) { one(kit, rnd, { ...LOW, lean: 0 }); for (const i of [1, 2]) kit.within([rnd.of(-0.006, 0.006), i * 0.075, 0], [rnd.of(-0.03, 0.03), rnd.of(-0.2, 0.2), 0], () => one(kit, rnd, { ...LOW, lean: 0 })); },
  // Somebody drove over it
  crushed(kit, rnd) { kit.within([0, 0, 0], 0, () => fallen(squeezed(kit), rnd, { ...TALL, lean: 0.05 })); print(kit, 'left', 0.42, 0.07, [0.02, 0.0015, 0.26], [-PI / 2, 0, rnd.of(-0.3, 0.3)]); }
};
// A kit that presses what is drawn with it down to the ground, more towards +x of the thing itself
function squeezed(kit) {
  const back = kit.place(0, 0, 0), way = kit.place(1, 0, 0).sub(back);
  return { ...kit, put(...a) { const g = kit.put(...a), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = (p.getX(i) - back.x) * way.x + (p.getZ(i) - back.z) * way.z, k = soft(-0.16, 0.12, x); p.setY(i, back.y + (p.getY(i) - back.y) * (1 - 0.72 * k) + 0.004 * k); } const smooth = toCreasedNormals(g, 0.9).attributes.normal; g.attributes.normal.copy(smooth); return g; } };
}
export function cone(kit, rnd) { next(CONES, kit, rnd); }

// ---- Tins ----
const PAINTS = { wall: '#d8d4c6', floor: '#6d7a80', rust: '#8f2f1f', varnish: '#a8722c' };
const blob = (kit, rnd, r, at, tint, { long = 1, name = 'plastic' } = {}) => { const seed = rnd.of(1, 60); kit.put(name, form((u, v) => { const a = u * 2 * PI, k = (1 - v) * r * (0.6 + 0.65 * cloud(cos(a) * 2 + seed, 3, sin(a) * 2)); return [cos(a) * k * long, 0.0008 + 0.0035 * soft(0, 0.3, v), -sin(a) * k]; }, 24, 4, { round: true }), at, { tint, turn: seed }); };
const lidOf = r => [[0, 0], [r - 0.017, 0], [r - 0.014, -0.004], [r - 0.009, -0.004], [r - 0.006, 0.002], [r - 0.002, 0.002], [r - 0.002, -0.001], [r - 0.006, -0.001], [r - 0.009, -0.0055], [r - 0.015, -0.0055], [0, -0.0015]].reverse();
// open = m from the bottom to what is left in it
function tin(kit, rnd, { r = 0.092, h = 0.19, label = 'wall', open = 0, runs = open ? 6 : 2 } = {}) {
  const seed = rnd.of(1, 40), color = PAINTS[label], wall = () => r;
  const side = [[0, 0.005], [r - 0.005, 0.005], [r - 0.004, 0], [r + 0.001, 0], [r + 0.0022, 0.003], [r, 0.007], [r, h * 0.5], [r, h - 0.008], [r + 0.0022, h - 0.004], [r + 0.001, h], [r - 0.004, h], [r - 0.004, h - 0.004], [r - 0.016, h - 0.004]];
  kit.put('steel', dirty(turned(open ? [...side, [r - 0.016, h - 0.007], [r - 0.002, h - 0.009], [r - 0.002, open - 0.004]] : side, 26, 0.09), '#b9bfc0', seed, () => 0.04, 0.5), [0, 0, 0], { hit: 'metal' });
  wrapped(kit, label, wall, 0, 5.9, 0.014, h - 0.017); cyl(kit, 'steel', 0.0022, h - 0.02, [0, h / 2, -r], { seg: 5, tint: ZINC });
  if (open) kit.put('sheen', form((u, v) => { const a = u * 2 * PI, k = (r - 0.0025) * (1 - v); return [cos(a) * k, open + 0.002 * sin(k * 90 + a) * (1 - v), -sin(a) * k]; }, 24, 4, { round: true }), [0, 0, 0], { tint: color });
  else kit.put('steel', dirty(turned(lidOf(r - 0.002), 26, 0.06), '#b2b8b9', seed + 2, () => 0.12, 0.4), [0, h - 0.001, 0]);
  // Paint over the rim and down its side
  const a0 = rnd.of(-0.9, 0.9);
  if (open || rnd() < 0.7) for (let i = 0; i < runs; i++) { const a = a0 + (i - runs / 2) * 0.16, long = h * rnd.of(0.15, open ? 0.95 : 0.4), w = rnd.of(0.006, 0.011); kit.put('plastic', form((u, v) => { const q = (u - 0.5) * 2, t = 1 - v, wide = w * (0.6 + 0.5 * soft(0.7, 0.95, t) + 0.9 * soft(0.18, 0, t)) * sqrt(max(0, 1 - max(0, (t - 0.92) / 0.08) ** 2)), b = a + q * wide / r, y = h + 0.001 - t * long, k = r + 0.0004 + 0.0032 * (1 - q * q) * (0.7 + 0.5 * soft(0.7, 0.95, t)) + 0.002 * soft(0.012, 0.004, h - y); return [sin(b) * k, y, cos(b) * k]; }, 4, 8), [0, 0, 0], { tint: color }); }
  if (open) kit.put('plastic', form((u, v) => { const a = a0 - 0.1 + (u - 0.5) * 1.3, q = sin(u * PI) ** 0.5, t = v * PI, k = r - 0.0015 + 0.0055 * cos(t); return [sin(a) * k, h - 0.001 + 0.0045 * sin(t) * q, cos(a) * k]; }, 14, 4), [0, 0, 0], { tint: color });
  // The wire one carries it by and its ears. It hangs down as far as the wall lets it
  const R = r + 0.007, y0 = h * 0.8; for (const s of [-1, 1]) { cyl(kit, 'steel', 0.0095, 0.004, [s * (r + 0.001), y0, 0], { lie: 'x', seg: 12, tint: ZINC }); cyl(kit, 'chrome', 0.003, 0.01, [s * (r + 0.004), y0, 0], { lie: 'x', seg: 6, tint: STEEL }); }
  kit.put('chrome', sweep(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * PI, x = R * cos(a); return V([x, y0 - sin(a) * R * 0.92, max(sin(a) * R * 0.22, sqrt(max(0, (r + 0.004) ** 2 - x * x)))]); }), round(0.0019, 5)), [0, 0, 0], { tint: STEEL });
}
function brush(kit, at, turn, paint, wood = '#b98d50') {
  kit.within(at, turn, () => {
    kit.put('ply', sweep([0.028, 0.045, 0.07, 0.1, 0.14, 0.165, 0.18].map(z => V([0, 0, z])), corners(0.028, 0.014, 0.0065, 2), { size: i => [1.75, 1.6, 0.8, 0.72, 0.95, 0.85, 0.45][i] }), [0, 0, 0], { tint: wood, uv: 'grain' });
    kit.box('chrome', 0.053, 0.018, 0.028, [0, -0.009, 0.014], { tint: ZINC, edge: 0.002 }); for (const x of [-0.018, 0, 0.018]) kit.put('chrome', new THREE.SphereGeometry(0.0018, 5, 3), [x, 0.0092, 0.018], { tint: '#6b7274' });
    kit.put('plastic', sweep([[0, 0, 0], [0, 0, -0.03], [0, -0.0015, -0.052]].map(V), corners(0.05, 0.015, 0.005, 1), { size: i => [1, 1.04, 0.82][i] }), [0, 0, 0], { tint: paint });
    for (let i = 0; i < 7; i++) kit.box('plastic', 0.0045, 0.0168, 0.018, [(i - 3) * 0.0066, -0.0084, -0.008], { tint: i % 2 ? '#3b3128' : '#4d4033', edge: 0 });
  });
}
// A can of spray, it stands. cap = its lid is on
function spray(kit, rnd, tint, cap = true) {
  const r = 0.0325; kit.put('chrome', turned([[0, 0.004], [0.026, 0.002], [r - 0.001, 0], [r + 0.0008, 0.003], [r, 0.006], [r, 0.158], [r + 0.0008, 0.161], [r - 0.002, 0.164], [0.025, 0.173], [0.017, 0.178], [0.0165, 0.182], [0.012, 0.182], [0.011, 0.179], [0, 0.179]], 20, 0.2), [0, 0, 0], { tint: '#b4babc' });
  wrapped(kit, 'spray', () => r, 0, 2 * PI - 0.02, 0.008, 0.156, { tint });
  if (cap) kit.put('plastic', turned([[0.0325, 0.163], [0.0322, 0.2], [0.0305, 0.204], [0, 0.2045]], 20, 0.2), [0, 0, 0], { tint });
  else { cyl(kit, 'plastic', 0.0065, 0.013, [0, 0.188, 0], { seg: 10, tint: '#dcdcd4' }); cyl(kit, 'dark', 0.0012, 0.001, [0, 0.19, 0.0066], { lie: 'z', seg: 6 }); }
}
// A rag that somebody dropped, around 0
function rag(kit, rnd, tint, size = 0.15) { const seed = rnd.of(1, 50); kit.put('canvas', form((u, v) => { const x = (u - 0.5) * 2, z = (0.5 - v) * 2, k = 1 - 0.3 * cloud(x * 1.4 + seed, 1, z * 1.4), e = max(abs(x), abs(z)); return [x * k * size, 0.004 + 0.05 * clouds(x + seed, 2, z, 1.7) * soft(1.02, 0.45, e) + 0.007 * cloud(x * 5, seed, z * 5), z * k * size * 0.8]; }, 14, 12, { shade: (u, v) => 0.65 + 0.5 * cloud(u * 7 + seed, 2, v * 7) }), [0, 0, 0], { tint, turn: seed }); }
export const CANS = {
  // Two shut ones on each other and an open one with a brush, its lid beside it
  paint(kit, rnd) {
    const [a, b, c] = Object.keys(PAINTS).map(n => [rnd(), n]).sort((p, q) => p[0] - q[0]).map(q => q[1]), color = PAINTS[a];
    kit.within([-0.13, 0, -0.06], rnd.of(-0.5, 0.5), () => tin(kit, rnd, { r: 0.1, h: 0.21, label: b })); kit.within([-0.125, 0.2115, -0.055], rnd.of(-0.6, 0.6), () => tin(kit, rnd, { r: 0.072, h: 0.13, label: c }));
    kit.within([0.11, 0, 0.02], rnd.of(-0.4, 0.4), () => { tin(kit, rnd, { label: a, open: 0.13 }); brush(kit, [0.045, 0.197, -0.055], [0, -0.7, 0], color); });
    const p = [0.05, 0, 0.23]; blob(kit, rnd, 0.075, p, color); kit.within([p[0], 0.006, p[2]], [0, rnd() * 6, 0.02], () => { kit.put('steel', turned(lidOf(0.09).map(([r, y]) => [r, -y]).reverse(), 26, 0.06), [0, 0, 0], { tint: '#b2b8b9' }); blob(kit, rnd, 0.075, [0, 0.0012, 0], color); });
    for (let i = 0; i < 9; i++) blob(kit, rnd, rnd.of(0.004, 0.014), [rnd.of(-0.1, 0.3), 0, rnd.of(0.12, 0.34)], color);
    // What one opens tins with
    kit.within([0.2, 0.012, 0.24], rnd.of(0.3, 1.2), () => { cyl(kit, 'chrome', 0.003, 0.11, [-0.09, 0, 0], { lie: 'x', seg: 6, tint: ZINC }); kit.put('plastic', sweep([-0.04, -0.034, 0, 0.034, 0.045].map(x => V([x, 0, 0])), round(0.0125, 8), { size: i => [0.6, 1, 0.82, 1, 0.6][i] }), [0, 0, 0], { tint: '#b3261a' }); });
  },
  // Cans for marks on the floor and one of the marks
  spray(kit, rnd) {
    const [a, b] = rnd.pick([['#d8531c', '#2f6a9a'], ['#c9321f', '#d2a015'], ['#d2a015', '#3f7d4a']]);
    kit.within([-0.1, 0, -0.05], rnd() * 6, () => spray(kit, rnd, a)); kit.within([-0.02, 0, -0.085], rnd() * 6, () => spray(kit, rnd, b)); kit.within([0.055, 0, -0.03], rnd.of(-0.5, 0.5), () => spray(kit, rnd, a, false));
    kit.within([0.1, 0.0335, 0.13], [0, rnd.of(-0.4, 0.4), PI / 2], () => spray(kit, rnd, b, false)); kit.within([-0.09, 0, 0.09], 0, () => kit.put('plastic', turned([[0.0305, 0], [0.0325, 0], [0.0322, 0.037], [0.0305, 0.041], [0, 0.0415]], 20, 0.2), [0, 0, 0], { tint: a }));
    kit.within([-0.02, 0.0012, 0.26], rnd.of(-0.2, 0.2), () => { const line = (x, z, l, t) => kit.put('painted', form((u, v) => [(u - 0.5) * l, 0, (0.5 - v) * 0.024 * (0.75 + 0.5 * cloud(u * 9 + x * 50, 1, v * 3))], 8, 2), [x, 0, z], { turn: t, tint: a }); line(0, 0, 0.36, 0); line(0.15, 0.028, 0.09, 0.7); line(0.15, -0.028, 0.09, -0.7); });
  },
  // Thinner in a square can, a tin that was wiped, a rag
  thinner(kit, rnd) {
    const seed = rnd.of(1, 40), w = 0.17, h = 0.235, d = 0.105, tint = '#a9afb0';
    kit.within([-0.1, 0, -0.04], rnd.of(-0.3, 0.3), () => {
      const skin = Array.from({ length: 9 }, (_, i) => [0.004, 0.004 + i / 8 * (h - 0.012)]); kit.put('steel', dirty(sweep([[0, 0, 0], ...skin.map(([, y]) => [0, y, 0]), [0, h, 0]].map(V), corners(w, d, 0.014, 3), { up: [0, 0, 1], size: i => i === 0 || i === 10 ? 0.985 : 1 }), tint, seed, () => 0.05, 0.6), [0, 0, 0], { hit: 'metal' });
      for (const y of [0.002, h - 0.002]) kit.put('steel', sweep([...corners(w + 0.003, d + 0.003, 0.015, 3), corners(w + 0.003, d + 0.003, 0.015, 3)[0]].map(([x, z]) => V([x, y, z])), round(0.0024, 5)), [0, 0, 0], { tint: ZINC });
      print(kit, 'thinner', w - 0.03, h - 0.03, [0, h / 2, d / 2 + 0.0009]); print(kit, 'burns', 0.07, 0.07, [0, h * 0.55, -d / 2 - 0.0009], PI);
      cyl(kit, 'plastic', 0.019, 0.018, [-0.052, h + 0.011, 0], { seg: 16, tint: '#a3261a' }); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; kit.box('plastic', 0.0025, 0.014, 0.0025, [-0.052 + cos(a) * 0.019, h + 0.004, sin(a) * 0.019], { tint: '#8f1f16', edge: 0, turn: -a }); }
      kit.put('steel', sweep(bend([[-0.018, h, 0], [-0.012, h + 0.028, 0], [0.058, h + 0.028, 0], [0.066, h, 0]], 0.014, 3), corners(0.016, 0.0025, 0.001, 1)), [0, 0, 0], { tint: ZINC });
    });
    const label = rnd.pick(['rust', 'varnish']); kit.within([0.12, 0, -0.01], rnd.of(-0.5, 0.5), () => tin(kit, rnd, { r: 0.078, h: 0.145, label, runs: 4 }));
    kit.within([0.0, 0, 0.17], 0, () => rag(kit, rnd, rnd.pick(['#8c3a30', '#7d8a93', '#b3ab97']))); brush(kit, [0.17, 0.009, 0.17], [0, rnd.of(1.8, 2.8), 0], PAINTS[label], '#8f3b26'); for (let i = 0; i < 5; i++) blob(kit, rnd, rnd.of(0.004, 0.012), [rnd.of(-0.1, 0.25), 0, rnd.of(0.1, 0.26)], PAINTS[label]);
  }
};
export function cans(kit, rnd) { next(CANS, kit, rnd); }

// The grain of one board along what lies along x, `wide` m across. The photo has more of them side by side
function grained(g, rnd, wide) { const p = g.attributes.position, [v0, v1] = rnd.pick(ROWS), far = rnd() * 7, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = far + p.getX(i); uv[i * 2 + 1] = v1 + (v0 - v1) * (0.5 + 0.7 * p.getZ(i) / wide); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }

// ---- Shovels ----
// It lies along x, the blade points to +x, hollow side up. square = a flat blade with sides, else a pointed one. short = with a handle like a D
function spade(kit, rnd, { square = false, short = square, paint = rnd.pick(['#3b4a52', '#7a2a1e', '#2f4a38', '#33373a']), wood = rnd.pick(['#b08a55', '#a07a48', '#b99a68']), crusted = true } = {}) {
  const seed = rnd.of(1, 40), W = square ? 0.125 : 0.112, L = square ? 0.3 : 0.285, x0 = 0.38, thick = 0.0022;
  const half = v => square ? W * (0.9 + 0.1 * soft(0, 0.2, v)) : W * min(1, 0.82 + v * 1.2) * sqrt(max(0, 1 - max(0, (v - 0.42) / 0.58) ** 2.3));
  // Where the socket runs into it there is a ridge
  const blade = (u, v) => { const q = u * 2 - 1, w = half(v), side = square ? 0.03 * soft(0.78, 1, abs(q)) * soft(1.02, 0.5, v) : 0.03 * q * q * (1 - v * 0.75), back = 0.026 * (1 - v) ** 2.2, ridge = 0.021 * Math.exp(-((q * w / 0.017) ** 2)) * soft(0.52, 0.02, v); return [x0 + v * L, 0.0025 + side + back + ridge + (square ? 0 : 0.006 * soft(0.6, 1, v)), -q * w]; };
  const face = (flip, much) => { const g = dirty(form((u, v) => { const p = blade(flip ? 1 - u : u, v); return [p[0], p[1] + (flip ? 0 : thick), p[2]]; }, 14, 12), paint, seed, (x, y, z) => much + 0.35 * cloud(x * 22 + seed, 2, z * 22) * soft(x0, x0 + L * 0.6, x), 0.8), { position: p, color: c } = g.attributes, shine = new THREE.Color('#aab0b0'), k = new THREE.Color(); for (let i = 0; i < p.count; i++) { const v = (p.getX(i) - x0) / L, worn = soft(0.3, 0.75, v + 0.5 * (clouds(p.getX(i), seed, p.getZ(i), 24) - 0.5)); k.fromBufferAttribute(c, i).lerp(shine, worn * 0.7).toArray(c.array, i * 3); } return g; };
  // u runs to -z and v to +x, that is face up
  kit.put('iron', face(false, crusted ? 0.2 : 0.02), [0, 0, 0]); kit.put('iron', face(true, 0.1), [0, 0, 0]);
  // The step for a foot: its upper edge is rolled over
  for (const s of [-1, 1]) kit.put('iron', sweep([0.2, 0.45, 0.7, 0.96].map(q => V(blade((s * q + 1) / 2, 0)).add(V([-0.002, 0.003, 0]))), round(0.0058, 6)), [0, 0, 0], { tint: paint });
  // The socket, two rivets, the shaft
  const neck = [[x0 + 0.075, 0.018, 0], [x0 + 0.01, 0.043, 0], [x0 - 0.06, 0.058, 0], [x0 - 0.21, 0.067, 0]].map(V); kit.put('iron', dirty(sweep(neck, round(0.0205, 10), { size: i => [0.45, 0.85, 1, 0.94][i] }), paint, seed + 5, () => 0.12, 0.6), [0, 0, 0]);
  for (const x of [x0 - 0.09, x0 - 0.17]) cyl(kit, 'chrome', 0.004, 0.042, [x, 0.063, 0], { lie: 'z', seg: 7, tint: STEEL });
  const end = short ? -0.42 : -0.8, low = short ? 0.021 : 0.017, line = [[x0 - 0.2, 0.066], [mix(x0, end, 0.4), 0.062], [mix(x0, end, 0.7), 0.042], [end, low]].map(([x, y]) => V([x, y, 0]));
  kit.put('ply', grained(dirty(sweep(line, round(0.0168, 10), { size: i => [0.97, 1, 1.02, 0.98][i] }), wood, seed, x => x > 0 ? 0.12 : 0, 0), rnd, 0.034), [0, 0, 0], { uv: 'own' });
  if (short) {
    for (const s of [-1, 1]) kit.put('iron', sweep(bend([[end + 0.07, low + 0.002, s * 0.012], [end + 0.01, low, s * 0.019], [end - 0.05, low, s * 0.052], [end - 0.085, low, s * 0.055]], 0.02, 3), corners(0.005, 0.024, 0.002, 1), { up: [0, 1, 0] }), [0, 0, 0], { tint: paint });
    kit.put('ply', sweep([-0.05, -0.02, 0, 0.02, 0.05].map(z => V([end - 0.075, low, z])), round(0.0155, 10), { size: i => [0.85, 1, 1.05, 1, 0.85][i] }), [0, 0, 0], { tint: wood, uv: 'grain' }); for (const s of [-1, 1]) cyl(kit, 'chrome', 0.005, 0.004, [end - 0.075, low, s * 0.0585], { lie: 'z', seg: 7, tint: STEEL });
    cyl(kit, 'chrome', 0.0035, 0.04, [end + 0.035, low, 0], { lie: 'z', seg: 6, tint: STEEL });
  } else kit.put('ply', new THREE.SphereGeometry(0.0166, 10, 6), [end, low, 0], { tint: wood, uv: 'grain' });
  // Cement that went hard on it
  if (crusted) kit.put('concrete', form((u, v) => { const a = mix(0.06, 0.94, u), b = mix(0.03, 0.8, v), p = blade(a, b), n = clouds(p[0] + seed, 3, p[2], 15), edge = soft(0, 0.12, u) * soft(1, 0.88, u) * soft(0, 0.1, v) * soft(1, 0.7, v); return [p[0], p[1] + thick - 0.004 + max(0, (n - 0.47) * 0.075 * edge), p[2]]; }, 22, 20), [0, 0, 0], { tint: CRUST });
}
function spill(kit, rnd, at, size, tint = '#a8a498') { const seed = rnd.of(1, 60); kit.put('concrete', form((u, v) => { const a = u * 2 * PI, k = (1 - v) * size * (0.65 + 0.6 * cloud(cos(a) * 2 + seed, 5, sin(a) * 2)); return [cos(a) * k * 1.3, 0.001 + size * 0.2 * soft(0, 0.8, v) * (0.35 + clouds(cos(a) * k + seed, 1, sin(a) * k, 20)), -sin(a) * k]; }, 22, 7, { round: true }), at, { tint }); for (let i = 0; i < 9; i++) { const r = rnd.of(0.005, 0.016); kit.put('concrete', new THREE.IcosahedronGeometry(r, 0), [at[0] + rnd.of(-2, 2) * size, r * 0.5, at[2] + rnd.of(-1.5, 1.5) * size], { turn: rnd() * 6, tint, scale: [1.2, 0.8, 1] }); } }
export const SHOVELS = {
  pointed(kit, rnd) { kit.within([0.05, 0, 0], 0, () => spade(kit, rnd)); spill(kit, rnd, [0.5, 0, 0.2], 0.1); },
  square(kit, rnd) { kit.within([-0.1, 0, 0], 0, () => spade(kit, rnd, { square: true })); spill(kit, rnd, [0.62, 0, 0.02], 0.12, '#a39373'); },
  // Two of them, one lies over the other
  two(kit, rnd) { kit.within([0.02, 0, -0.06], 0.06, () => spade(kit, rnd, { square: true, crusted: false })); kit.within([0, 0.0, 0.2], [0, 0.04, 0], () => spade(kit, rnd, { short: true })); spill(kit, rnd, [0.55, 0, 0.36], 0.07); }
};
export function shovel(kit, rnd) { next(SHOVELS, kit, rnd); }

// ---- What lies on the end of a tarpaulin ----
// A bag of sand along x, tied at its end. It lies on y 0
function sandbag(kit, rnd, tint) {
  const a = rnd() * 9, long = 0.23, wide = s => 0.128 * (1 - abs(s) ** 5) ** 0.45, high = s => 0.112 * (1 - abs(s) ** 4) ** 0.6, fold = (s, t) => 0.05 * sin(t * 9 + a) * soft(0.45, 1, s) + 0.05 * (cloud(s * 4 + a, sin(t) * 2, cos(t) * 2) - 0.5);
  kit.put('canvas', form((u, v) => { const s = v * 2 - 1, t = u * 2 * PI, neck = s > 0 ? 0.022 : 0.006, k = 1 + fold(s, t), w = max(neck, wide(s) * k), h = max(neck * 1.4, high(s) * k * (1 - 0.12 * sin(s * 5 + a))), c = cos(t), y = sin(t); return [s * long, 0.004 + h * (0.42 + 0.5 * sign(y) * abs(y) ** (y < 0 ? 0.35 : 0.85)) + soft(0.85, 1, s) * 0.012, -sign(c) * abs(c) ** 0.8 * w]; }, 22, 13, { round: true, shade: (u, v) => (0.72 + 0.4 * cloud(u * 6, v * 9 + a, 2)) * (0.62 + 0.38 * soft(-0.9, 0.2, sin(u * 2 * PI))) * (1 - 0.35 * soft(0.8, 0.98, v)) }), [0, 0, 0], { tint });
  // The neck: string around it and the frill behind
  kit.put('canvas', form((u, v) => { const t = u * 2 * PI, r = mix(0.017, 0.043, v ** 0.7) * (1 + 0.28 * v * sin(t * 6 + a)); return [long - 0.004 + v * 0.062, 0.036 - v * 0.012 + sin(t) * r * 0.62, -cos(t) * r]; }, 24, 3, { round: true, shade: (u, v) => 0.6 + 0.35 * (0.5 + 0.5 * sin(u * 12 * PI + a)) * v }), [0, 0, 0], { tint }); kit.put('canvas', form((u, v) => { const t = -u * 2 * PI, r = mix(0.014, 0.041, v ** 0.7) * (1 + 0.28 * v * sin(t * 6 + a)); return [long - 0.004 + v * 0.0615, 0.036 - v * 0.012 + sin(t) * r * 0.62, -cos(t) * r]; }, 24, 1, { round: true }), [0, 0, 0], { tint: '#4a4436' });
  for (const x of [0, 0.006]) kit.put('rubber', new THREE.TorusGeometry(0.0185, 0.0032, 4, 12).rotateY(PI / 2).scale(1, 0.72, 1), [long + x, 0.036, 0], { tint: '#c9bd98' }); kit.put('rubber', sweep([[0, 0.05, 0], [0.012, 0.045, 0.02], [0.02, 0.018, 0.04], [0.045, 0.004, 0.06]].map(([x, y, z]) => V([long + x, y, z])), round(0.0024, 4)), [0, 0, 0], { tint: '#c9bd98' });
  // The seam at its other end
  kit.put('rubber', sweep(Array.from({ length: 9 }, (_, i) => V([-long + 0.004 + 0.012 * abs(i / 4 - 1) ** 2, 0.05 + 0.005 * sin(i * 2.6), (i / 4 - 1) * 0.075])), round(0.0028, 4)), [0, 0, 0], { tint: '#8d8264' });
}
// A brick with ten holes, its corners are chipped, some have mortar on them
function brick(kit, rnd, at, turn) {
  const w = 0.24, d = 0.115, chip = () => rnd() < 0.3 ? rnd.of(0.008, 0.022) : 0.002, c = [chip(), chip(), chip(), chip()], s = new THREE.Shape([[-w / 2 + c[0], -d / 2], [w / 2 - c[1], -d / 2], [w / 2, -d / 2 + c[1]], [w / 2, d / 2 - c[2]], [w / 2 - c[2], d / 2], [-w / 2 + c[3], d / 2], [-w / 2, d / 2 - c[3]], [-w / 2, -d / 2 + c[0]]].map(p => new THREE.Vector2(...p)));
  for (let i = 0; i < 5; i++) for (const z of [-0.026, 0.026]) s.holes.push(new THREE.Path(corners(0.024, 0.031, 0.006, 1).map(([x, y]) => new THREE.Vector2(x + (i - 2) * 0.042, y + z))));
  kit.within(at, turn, () => { kit.put('concrete', new THREE.ExtrudeGeometry(s, { depth: 0.071, bevelEnabled: false }).rotateX(-PI / 2), [0, 0, 0], { tint: shade(rnd, '#9a5138', 0.16) }); if (rnd() < 0.6) for (let i = 0; i < 4; i++) { const r = rnd.of(0.012, 0.034); kit.put('concrete', new THREE.SphereGeometry(1, 7, 4), [rnd.of(-0.09, 0.09), 0.071, rnd.pick([-1, 1]) * rnd.of(0.04, 0.05)], { scale: [r * 1.5, 0.006, 0.012], tint: CRUST }); } });
}
// A bag of sand or two, bricks or a piece of timber on the end of the cloth, x along it, z from it
export function weight(kit, rnd, x, z) {
  const k = rnd(), turn = rnd.of(-0.2, 0.2), tint = () => shade(rnd, rnd.pick(['#a8966f', '#b3ab93', '#8f9079']), 0.08);
  if (k < 0.5) kit.within([x, 0.01, z + 0.02], turn + (rnd() < 0.5 ? PI : 0), () => { sandbag(kit, rnd, tint()); if (k < 0.18) kit.within([0.03, 0.082, 0.01], [0.04, rnd.of(0.2, 0.5), 0], () => sandbag(kit, rnd, tint())); });
  else if (k < 0.75) { for (const q of [0, 1]) brick(kit, rnd, [x + q * 0.27, 0.014, z + 0.03 + q * 0.02], turn + q * 0.3); if (k < 0.62) brick(kit, rnd, [x + 0.12, 0.086, z + 0.04], turn + 0.12); }
  else { const long = rnd.of(0.9, 1.3); lumber(kit, rnd, [long, 0.1, 0.07], [x, 0.049, z + 0.03], { turn: [-PI / 2, 0, turn * 0.4], tint: '#a58c62' }); if (k > 0.88) lumber(kit, rnd, [long * 0.7, 0.1, 0.045], [x + 0.05, 0.106, z + 0.035], { turn: [-PI / 2, 0, turn * 0.4 + 0.07], tint: '#97794e' }); }
}

// ---- An eyelet ----
// Of brass, pressed into the hem, it looks along z. The cloth is drawn in around it
const EYE = [[0.0092, -0.002], [0.0088, 0.0015], [0.0104, 0.0042], [0.0148, 0.0048], [0.0172, 0.0008]].reverse().map(p => new THREE.Vector2(...p)), eye = new THREE.LatheGeometry(EYE, 11).rotateX(PI / 2);
export function eyelet(kit, rnd, at, cloth) {
  const old = rnd(), g = dirty(eye, old < 0.2 ? '#7d8587' : '#b99a52', old * 40, () => 0.05, old < 0.35 ? 0.9 : 0.25);
  kit.put('iron', g, at); kit.put('dark', new THREE.CircleGeometry(0.0094, 10), [at[0], at[1], at[2] + 0.0004]);
  // A patch sewn under it, the thread goes around
  const seed = old * 9; kit.put('canvas', form((u, v) => { const a = u * 2 * PI, r = mix(0.0262, 0.015, v); return [cos(a) * r, sin(a) * r, 0.0008 + 0.0022 * v + 0.0009 * sin(a * 5 + seed) * (1 - v)]; }, 14, 1, { round: true, shade: u => 0.8 + 0.2 * sin(u * 10 * PI + seed) }), at, { tint: cloth });
}

// ---- The sheet ----
export const smallSheet = () => canvasTexture(SHEET, SHEET, g => {
  const rnd = dice(733), INK = '#1b2024', PALE = '#ece9dd'; g.clearRect(0, 0, SHEET, SHEET);
  const text = (t, x, y, px, color, wide, align = 'center') => { g.font = `700 ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(t, x, y, wide); };
  const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, disc = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const lines = (x, y, w, n) => { for (let i = 0; i < n; i++) rect('rgba(27,32,36,0.6)', x, y + i * 9, w * rnd.of(0.7, 1), 3); }, bars = (x, y, w, h) => { rect('#fff', x, y, w, h); for (let q = x + 5; q < x + w - 6;) { const b = rnd.of(1.5, 4); rect(INK, q, y + 4, b, h - 8); q += b + rnd.of(1.5, 4); } };
  // used = how much dirt, torn = how much is gone
  const at = (id, back, fn, { used = 1, torn = 14 } = {}) => {
    const [x, y, w, h] = PRINT[id]; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); if (back) rect(back, 0, 0, w, h); fn(w, h);
    g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < w * h / 2600 * used; i++) { g.fillStyle = `rgba(74,64,48,${rnd.of(0.03, 0.17)})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rnd.of(1, 30), rnd.of(1, 11), rnd() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 14 * used; i++) { g.strokeStyle = `rgba(${rnd() < 0.5 ? '250,250,244' : '40,36,30'},${rnd.of(0.15, 0.5)})`; g.lineWidth = rnd.of(0.5, 1.6); const a = rnd() * w, b = rnd() * h; g.beginPath(); g.moveTo(a, b); g.lineTo(a + rnd.of(-34, 34), b + rnd.of(-14, 14)); g.stroke(); }
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < torn; i++) { const up = i % 2, a = up ? rnd() * w : rnd.pick([0, w]), b = up ? rnd.pick([0, h]) : rnd() * h; g.fillStyle = '#000'; g.beginPath(); g.ellipse(a, b, rnd.of(1, 11), rnd.of(1, 7), rnd() * 3, 0, 7); g.fill(); } g.restore();
  };
  const paint = (id, back, main, name, says, size) => at(id, back, (w, h) => {
    rect(main, 0, 0, w, 20); rect(main, 0, h - 14, w, 14); g.fillStyle = main; g.beginPath(); g.moveTo(206, 20); g.lineTo(452, 20); g.lineTo(430, h - 14); g.lineTo(184, h - 14); g.fill();
    text('RATOS', 320, 52, 50, PALE, 190); text(name, 318, 93, 36, PALE, 210); text(says, 314, 125, 19, PALE, 208); text(size, 512, 74, 58, main, 90); lines(470, 110, 84, 3); text('USE', 24, 36, 18, INK, 60, 'left'); lines(24, 50, 130, 7); bars(576, 34, 54, 96); lines(24, 118, 90, 2);
  }, { torn: 8 });
  paint('wall', '#dcdcd4', '#2f5f86', 'WALL WHITE', 'WAS WHITE WHEN WE SOLD IT', '5 l'); paint('floor', '#d2d5d3', '#3d474c', 'FLOOR GREY', 'YOU WILL NOT NOTICE IT', '5 l'); paint('rust', '#ddd5c6', '#8f2f1f', 'RUST STOP', 'RUST DISAGREES', '2.5 l'); paint('varnish', '#dcd2b8', '#7a4e1c', 'VARNISH', 'DO NOT LICK THE FLOOR', '2.5 l');
  // White where the can has its colour
  at('spray', '#f2f2ee', (w, h) => { rect(INK, 0, h - 74, w, 74); text('MARK IT', w / 2, 52, 66, INK, 190); text('SITE MARKER', w / 2, 96, 28, INK, 190); text('WORKS UPSIDE DOWN', w / 2, 142, 26, PALE, 190); text('500 ml', w / 2, 172, 22, PALE, 120); for (const s of [22, w - 74]) { lines(s, 20, 52, 9); } }, { torn: 0, used: 0.6 });
  at('thinner', '#d9d5c4', (w, h) => { rect('#2a5d49', 0, 0, w, 92); text('RATOS', w / 2, 34, 50, PALE, 170); text('THINNER', w / 2, 74, 34, PALE, 170); text('MAKES EVERYTHING', w / 2, 116, 20, INK, 170); text('THINNER. NOT YOU.', w / 2, 138, 20, INK, 170); lines(18, 158, 70, 6); text('3 l', 140, 182, 46, '#2a5d49', 70); rect('#b3261a', 0, 218, w, 38); text('HIGHLY FLAMMABLE', w / 2, 238, 24, PALE, 170); });
  // Glass beads under a honeycomb
  const comb = (w, h, color, line) => { rect(color, 0, 0, w, h); g.strokeStyle = line; g.lineWidth = 1.1; const s = 8; g.beginPath(); for (let j = 0; j * s * 1.5 < h + s; j++) for (let i = 0; i * s * 1.732 < w + s; i++) { const x = i * s * 1.732 + (j % 2) * s * 0.866, y = j * s * 1.5; g.moveTo(x, y - s); g.lineTo(x + s * 0.866, y - s / 2); g.lineTo(x + s * 0.866, y + s / 2); g.lineTo(x, y + s); } g.stroke(); };
  at('band', null, (w, h) => { comb(w, h, '#dcdfdc', 'rgba(110,120,124,0.5)'); rect('rgba(90,96,98,0.6)', 0, 0, w, 2); rect('rgba(90,96,98,0.6)', 0, h - 2, w, 2); }, { used: 2, torn: 0 });
  at('chevron', null, (w, h) => { comb(w, h, '#dcdfdc', 'rgba(110,120,124,0.45)'); g.fillStyle = 'rgba(178,34,24,0.93)'; for (let x = -h; x < w; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, h); g.lineTo(x + 32 + h, 0); g.lineTo(x + h, 0); g.fill(); } }, { used: 1.6, torn: 24 });
  at('stencil', null, (w, h) => { text('RATOS SITE HIRE   0451', w / 2, h / 2 + 3, 58, INK, w - 24); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) disc('rgba(0,0,0,0.8)', rnd() * w, rnd() * h, rnd.of(0.6, 3.2)); g.globalCompositeOperation = 'source-over'; }, { torn: 0, used: 0 });
  at('brand', null, (w, h) => { text('NO WAY', w / 2, h / 2 + 6, 132, '#e9e6da', w - 30); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 420; i++) disc('rgba(0,0,0,0.85)', rnd() * w, rnd() * h, rnd.of(0.6, 4)); g.globalCompositeOperation = 'source-over'; }, { torn: 0, used: 0.5 });
  at('water', '#d8d8ce', (w, h) => { rect('#2f5f86', 0, 0, 92, h); g.fillStyle = PALE; g.beginPath(); g.moveTo(46, 34); g.bezierCurveTo(56, 66, 80, 88, 80, 116); g.arc(46, 116, 34, 0, PI); g.bezierCurveTo(12, 88, 36, 66, 46, 34); g.fill(); text('FILL WITH WATER', 238, 36, 40, INK, 270); text('EMPTY 28 kg   FULL 480 kg', 238, 78, 28, INK, 270); text('BEER WORKS TOO', 238, 112, 28, '#2f5f86', 270); bars(112, 136, 130, 42); lines(260, 138, 104, 5); });
  // Black marks of a tyre
  at('left', null, (w, h) => { for (let x = 6; x < w - 10; x += 13) for (let j = 0; j < 4; j++) if (rnd() < 0.82) { g.save(); g.translate(x + (j % 2) * 6, 9 + j * 15); g.rotate(j % 2 ? 0.4 : -0.4); rect(`rgba(24,24,24,${rnd.of(0.25, 0.6) * sin(x / w * PI)})`, 0, 0, 8, 11); g.restore(); } }, { torn: 0, used: 0 });
  // Gas
  at('cage', '#d8d6cb', (w, h) => { rect('#b3261a', 0, 0, w, 74); text('DANGER: GAS', w / 2, 40, 62, PALE, 350); for (const [x, t] of [[72, 'fire'], [192, 'smoke'], [312, 'phone']]) { g.save(); g.translate(x, 138); g.fillStyle = g.strokeStyle = INK; if (t === 'fire') { g.beginPath(); g.moveTo(0, -32); g.bezierCurveTo(8, -12, 24, 0, 18, 18); g.arc(0, 14, 18, 0, PI); g.bezierCurveTo(-24, 0, -4, -8, 0, -32); g.fill(); } if (t === 'smoke') { g.fillRect(-30, 0, 44, 9); g.fillRect(17, 0, 5, 9); g.lineWidth = 4; g.beginPath(); g.moveTo(22, -6); g.bezierCurveTo(30, -16, 14, -20, 22, -30); g.stroke(); } if (t === 'phone') { g.beginPath(); g.roundRect(-14, -28, 28, 56, 5); g.fill(); rect('#d8d6cb', -10, -20, 20, 34); } g.strokeStyle = '#b3261a'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 44, 0, 7); g.moveTo(-31, -31); g.lineTo(31, 31); g.stroke(); g.restore(); } text('ZOMBIES: PLEASE STAND CLOSER', w / 2, 220, 34, INK, 350); });
  const diamond = (id, color, ink, fn, word, n) => at(id, null, w => { g.save(); g.translate(w / 2, w / 2); g.rotate(PI / 4); const s = w * 0.68; rect(color, -s / 2, -s / 2, s, s); g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(-s / 2 + 6, -s / 2 + 6, s - 12, s - 12); g.restore(); g.save(); g.translate(w / 2, 66); fn(ink); g.restore(); text(word, w / 2, 112, 21, ink, 112); text(n, w / 2, 146, 28, ink, 40); }, { torn: 0 });
  const flame = c => { g.fillStyle = c; g.beginPath(); g.moveTo(-2, -36); g.bezierCurveTo(8, -14, 28, -4, 22, 14); g.bezierCurveTo(18, 28, -16, 28, -20, 12); g.bezierCurveTo(-24, -2, -8, -10, -2, -36); g.fill(); g.fillRect(-26, 28, 52, 4); };
  diamond('burns', '#b3261c', PALE, flame, 'FLAMMABLE', '2'); diamond('feeds', '#d2a015', INK, c => { g.strokeStyle = c; g.lineWidth = 6; g.beginPath(); g.arc(0, 12, 14, 0, 7); g.stroke(); g.save(); g.scale(0.7, 0.62); g.translate(0, -14); flame(c); g.restore(); }, 'OXIDIZER', '5.1'); diamond('calm', '#2f7a48', PALE, c => { g.save(); g.rotate(-0.5); g.fillStyle = c; g.beginPath(); g.roundRect(-34, -8, 54, 20, 8); g.fill(); g.fillRect(20, -3, 14, 10); g.restore(); }, 'COMPRESSED GAS', '2');
  at('bottle', '#dcdad0', (w, h) => { rect('#23303a', 0, 0, w, 48); text('RATOS GAS', w / 2, 26, 40, PALE, 176); text('KEEP UPRIGHT', w / 2, 72, 30, INK, 170); text('LIKE YOURSELF', w / 2, 100, 26, INK, 170); lines(14, 122, 100, 6); text('UN', 152, 132, 22, INK, 50); text('1013', 152, 156, 26, INK, 56); });
  at('tag', '#e0d9b8', (w, h) => { disc('#2a2a26', w / 2, 20, 8); text('FULL', w / 2, 58, 40, '#8b8878', 100); rect('#8f1f16', 18, 56, w - 36, 5); text('EMPTY?', w / 2, 104, 38, INK, 104); text('KICK TO', w / 2, 142, 26, INK, 104); text('CHECK', w / 2, 168, 26, INK, 104); });
});

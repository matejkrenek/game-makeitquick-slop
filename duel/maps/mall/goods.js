// What the shops of the mall sell. Everything stands on y = 0 around its middle and looks to +z, `print` is the material with the sheet of goods, the others are surfaces tinted by the thing
import * as THREE from 'three';
import { form, sweep } from '../../../arena/maps/shapes.js';
import { upright } from '../large/kit.js';
import { CASES, COVERS, SPINES, TOYS, onto, printed, tall } from './pictures.js';

const { PI, sin, cos, abs, max, min, floor, sqrt } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z), OWN = { uv: 'own' };
export const TONES = [['#e4dccb', '#3d5b66', '#7e8f7a', '#c09a6b', '#27374a', '#a9b7ba', '#8b4a3c'], ['#e3873f', '#2d2f36', '#efe0c4', '#a6402e', '#51688a', '#d9b15a', '#3f6f63']];
export const ball = (kit, name, r, at, { scale = [1, 1, 1], seg = 12, ...o } = {}) => kit.put(name, new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.65)), at, { scale, ...o });
const print = (kit, id, w, d, at, o = {}) => kit.put('print', printed('goods', id, w, w * tall('goods', id), d, o), [at[0], at[1] + w * tall('goods', id) / 2, at[2]], { ...o, uv: 'own' });

// ---- Clothes ----
// A jumper folded in a shop: its layers go round at the front and one sees them from the side
const FOLDED = [1, 2].map(kind => {
  const layers = kind + 1, n = 3, line = [];
  for (let l = 0; l < layers; l++) for (let i = 0; i <= n; i++) { const a = -PI / 2 + PI * i / n; line.push([(l + 0.5 + sin(a) * 0.5) / layers, 0.5 - (l % 2 ? 0.05 : 0) - 0.13 * (1 - cos(a))]); }
  line.push([1, -0.46], [0.5, -0.5], [0, -0.46]);
  return sweep([-0.5, -0.47, 0, 0.47, 0.5].map(x => V(x, 0, 0)), line.map(([y, z]) => [-z, y]), { size: i => [0.93, 1, 1.02, 1, 0.93][i] });
});
export function folded(kit, name, w, h, d, at, o) { kit.put(name, FOLDED[h > 0.06 ? 1 : 0], at, { scale: [w, h, d], ...o }); }
// The one on top shows its collar and a label
export function onTop(kit, name, w, h, d, [x, y, z], { turn = 0, tint }) {
  folded(kit, name, w, h, d, [x, y, z], { turn, tint });
  kit.within([x, y + h, z], turn, () => {
    kit.put(name, new THREE.TorusGeometry(0.062, 0.011, 6, 18).rotateX(PI / 2).scale(1.15, 0.8, 0.8), [0, 0.003, -d * 0.24], { tint }); kit.put('dark', new THREE.CircleGeometry(0.052, 16).rotateX(-PI / 2).scale(1.15, 1, 0.8), [0, 0.004, -d * 0.24]);
    kit.put('paper', new THREE.PlaneGeometry(0.034, 0.02).rotateX(-PI / 2), [0, 0.006, -d * 0.24 - 0.026], { tint: '#f6f1e6' });
  });
}
// Hangs with its side to who looks, so one sees many of them. high = m, `rail` is over it
export function hung(kit, rnd, name, [x, y, z], high, tint) {
  const wave = rnd() * 6, deep = rnd.of(0.17, 0.195), thick = rnd.of(0.018, 0.028);
  const g = form((u, v) => {
    const a = u * 2 * PI, t = 1 - v, shoulder = min(1, t / 0.1), r = 0.25 + 0.75 * sqrt(shoulder) + 0.06 * t, fold = 1 + 0.35 * t * sin(a * 5 + wave) + 0.2 * t * sin(a * 9 - wave);
    return [sin(a) * thick * (0.7 + 0.6 * t) * fold, -t * high - (1 - shoulder) * -0.02, cos(a) * deep * r];
  }, 13, 5, { round: true, shade: (u, v) => 0.82 + 0.18 * abs(cos(u * 2 * PI * 2.5 + wave / 2)) });
  kit.put(name, g, [x, y - 0.07, z], { tint, turn: rnd.of(-0.12, 0.12) });
  kit.put('steel', new THREE.TorusGeometry(0.02, 0.0025, 4, 10, PI * 1.4).rotateY(PI / 2), [x, y - 0.02, z], { tint: '#c4c8c8' }); kit.put('steel', new THREE.CylinderGeometry(0.0025, 0.0025, 0.05, 4), [x, y - 0.06, z], { tint: '#c4c8c8' });
  if (rnd() < 0.5) kit.box('paper', 0.002, 0.05, 0.03, [x + 0.02, y - 0.3, z + deep - 0.01], { edge: 0, tint: rnd() < 0.3 ? '#c9252b' : '#f4efe4' });
}
// ---- Shoes ----
const step = (list, t) => { let i = 0; while (i < list.length - 2 && t > list[i + 1][0]) i++; const [a, p] = list[i], [b, q] = list[i + 1], k = max(0, min(1, (t - a) / (b - a))), s = k * k * (3 - 2 * k); return p + (q - p) * s; };
const LONG = 0.285, WIDE = t => step([[0, 0.028], [0.06, 0.034], [0.3, 0.033], [0.45, 0.036], [0.7, 0.048], [0.88, 0.042], [1, 0.012]], t), HIGH = t => step([[0, 0.092], [0.08, 0.1], [0.36, 0.098], [0.5, 0.08], [0.72, 0.052], [0.92, 0.04], [1, 0.02]], t);
const UPPER = form((u, v) => { const a = PI * (1 - u), t = v, r = WIDE(t); return [cos(a) * r * (1 - 0.32 * max(0, sin(a)) * (t < 0.45 ? 1 : 0.35)) * (1 + 0.05 * sin(a)), 0.026 + max(0, sin(a)) ** 0.62 * (HIGH(t) - 0.026), (t - 0.5) * LONG]; }, 10, 12);
{ const p = UPPER.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getZ(i) / LONG + 0.5, x = p.getX(i); if (t < 0.4 && abs(x) < 0.02 && p.getY(i) > 0.07) p.setY(i, p.getY(i) - 0.022 * (1 - (x / 0.02) ** 2) * min(1, (0.4 - t) / 0.1) * min(1, t / 0.08)); } UPPER.computeVertexNormals(); }
const SOLE = (() => { const n = 14, s = new THREE.Shape(), at = i => { const k = i / n, right = k <= 0.5, t = right ? k * 2 : 2 - k * 2; return [(right ? 1 : -1) * (WIDE(t) + 0.005), (t - 0.5) * (LONG + 0.014)]; }; for (let i = 0; i <= n; i++) i ? s.lineTo(...at(i)) : s.moveTo(...at(i)); return new THREE.ExtrudeGeometry(s, { depth: 0.024, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.004, bevelSegments: 1 }).rotateX(PI / 2).translate(0, 0.028, 0); })();
const BOLT = (() => { const s = new THREE.Shape(); [[-0.06, 0], [0.05, 0.034], [0.022, 0.014], [0.06, 0.012], [-0.03, -0.018], [-0.008, 0.004]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return new THREE.ShapeGeometry(s).rotateY(PI / 2); })();
export function shoe(kit, at, turn, tint, mark = '#ffffff', sole = '#f4f1ea') {
  kit.within(at, turn, () => {
    kit.put('trim', SOLE, [0, 0, 0], { tint: sole }); kit.put('linen', UPPER, [0, 0, 0], { tint });
    kit.put('trim', new THREE.TorusGeometry(0.03, 0.007, 4, 11).rotateX(PI / 2).scale(0.75, 1, 1.35), [0, 0.095, -0.072], { tint: mark, turn: [0.05, 0, 0] });
    for (const s of [-1, 1]) kit.put('trim', BOLT, [s * 0.0345, 0.052, -0.004], { tint: mark, turn: [0, s < 0 ? PI : 0, 0.18] });
    kit.box('linen', 0.03, 0.005, 0.085, [0, 0.083, 0.018], { edge: 0, tint: mark, turn: [0.42, 0, 0] });
    for (let i = 0; i < 4; i++) kit.box('trim', 0.05 - i * 0.002, 0.004, 0.006, [0, 0.1 - i * 0.0095, -0.012 + i * 0.019], { edge: 0, tint: sole, turn: [0.4, i % 2 ? 0.2 : -0.2, 0] });
  });
}
const lids = [0, 1, 2, 3].map(i => onto(new THREE.BoxGeometry(0.318, 0.03, 0.208), 'goods', 'shoe' + i, [0.5, 0.5, 0.505, 0.505]));
export const shoeBox = (kit, i, at, turn = 0) => { kit.put('print', printed('goods', 'shoe' + i, 0.31, 0.116, 0.2, { side: [0.5, 0.5] }), [at[0], at[1] + 0.058, at[2]], { uv: 'own', turn }); kit.within(at, turn, () => kit.put('print', lids[i].clone(), [0, 0.105, 0], { uv: 'own' })); };
// ---- Books ----
export function book(kit, i, h, d, [x, y, z], lean = 0) { const w = h / 6; kit.put('print', printed('goods', 'spine' + i, w - 0.001, h, d, { side: [0.5, 0.9] }), [x, y + h / 2, z - d / 2], { ...OWN, turn: [0, 0, lean] }); return w; }
export const cover = (kit, i, w, at, turn = 0) => print(kit, 'cover' + i, w, 0.028, at, { turn, side: [0.03, 0.97] });
// ---- Toys ----
export const toy = (kit, i, w, at, turn = 0) => print(kit, 'toy' + i, w, w * 0.42, at, { turn, side: [0.03, 0.72], both: true });
export function duck(kit, at, turn, k = 1, { armed = false } = {}) {
  kit.within(at, turn, () => {
    const o = { tint: armed ? '#6d7a45' : '#ffc928' };
    ball(kit, 'trim', 0.075 * k, [0, 0.055 * k, 0], { ...o, scale: [0.95, 0.75, 1.2] }); ball(kit, 'trim', 0.03 * k, [0, 0.085 * k, -0.085 * k], { ...o, seg: 8, scale: [0.8, 0.8, 1.2] }); ball(kit, 'trim', 0.05 * k, [0, 0.135 * k, 0.035 * k], o);
    kit.put('trim', new THREE.ConeGeometry(0.022 * k, 0.05 * k, 8).rotateX(PI / 2).scale(1.3, 0.6, 1), [0, 0.13 * k, 0.095 * k], { tint: '#ee7a1d' });
    for (const s of [-1, 1]) { ball(kit, 'trim', 0.034 * k, [s * 0.062 * k, 0.065 * k, -0.01 * k], { ...o, seg: 8, scale: [0.45, 0.8, 1.3] }); ball(kit, 'dark', 0.008 * k, [s * 0.026 * k, 0.15 * k, 0.074 * k], { seg: 6 }); }
    if (armed) { ball(kit, 'trim', 0.054 * k, [0, 0.146 * k, 0.03 * k], { tint: '#3c4429', scale: [1.05, 0.85, 1.05] }); kit.box('dark', 0.08 * k, 0.022 * k, 0.03 * k, [0, 0.146 * k, 0.07 * k], { edge: 0.004 }); }
    else if (k > 1.5) { kit.box('dark', 0.095 * k, 0.018 * k, 0.012 * k, [0, 0.142 * k, 0.08 * k], { edge: 0.003 }); }
  });
}
export function bear(kit, at, turn, k, tint) {
  kit.within(at, turn, () => {
    const o = { tint }; ball(kit, 'knit', 0.09 * k, [0, 0.09 * k, 0], { ...o, scale: [1, 1.08, 0.9] }); ball(kit, 'knit', 0.066 * k, [0, 0.225 * k, 0.01 * k], o); ball(kit, 'knit', 0.03 * k, [0, 0.21 * k, 0.062 * k], { tint: '#ead8bb', seg: 8 }); ball(kit, 'dark', 0.009 * k, [0, 0.222 * k, 0.09 * k], { seg: 6 });
    for (const s of [-1, 1]) { ball(kit, 'knit', 0.025 * k, [s * 0.052 * k, 0.28 * k, 0], { ...o, seg: 8, scale: [1, 1, 0.5] }); ball(kit, 'dark', 0.0075 * k, [s * 0.025 * k, 0.242 * k, 0.066 * k], { seg: 6 }); ball(kit, 'knit', 0.036 * k, [s * 0.095 * k, 0.12 * k, 0.03 * k], { ...o, seg: 8, scale: [0.9, 1.7, 0.9], turn: [0.6, 0, s * 0.5] }); ball(kit, 'knit', 0.042 * k, [s * 0.062 * k, 0.03 * k, 0.085 * k], { ...o, seg: 8, scale: [0.9, 0.85, 1.6], turn: [0, s * 0.3, 0] }); }
    kit.box('trim', 0.05 * k, 0.018 * k, 0.012 * k, [0, 0.158 * k, 0.074 * k], { edge: 0.003, tint: '#c9252b' });
  });
}
// ---- Drinks, cheese, carrots, glasses ----
const CAN = [[0, 0.0], [0, 0.024], [0.008, 0.032], [0.1, 0.032], [0.112, 0.027], [0.117, 0.028], [0.114, 0.0]];   // [height, radius]
const bodyOf = new THREE.CylinderGeometry(0.0325, 0.0325, 0.092, 16, 1, true).translate(0, 0.054, 0), topOf = upright(CAN, 14, 0.001);
export function can(kit, i, at, turn = 0) { kit.put('print', onto(bodyOf.clone(), 'goods', 'can' + i), at, { ...OWN, turn }); kit.put('steel', topOf, at, { tint: '#d9dcde' }); }
// Only what one sees of it from the front, for a full machine
const halfOf = new THREE.CylinderGeometry(0.0325, 0.0325, 0.092, 8, 1, true, -PI / 2, PI).translate(0, 0.054, 0), ends = new THREE.CylinderGeometry(0.026, 0.032, 0.012, 8, 1, false).translate(0, 0.106, 0);
export function canFront(kit, i, at, k = 0) { kit.put('print', onto(halfOf.clone(), 'goods', 'can' + i, [k, 0, k + 0.5, 1]), at, OWN); kit.put('steel', ends, at, { tint: '#d9dcde' }); }
const wedgeOf = (r, h, a) => { const s = new THREE.Shape(); s.moveTo(0, 0); for (let i = 0; i <= 8; i++) s.lineTo(r * cos(a * (i / 8 - 0.5)), r * sin(a * (i / 8 - 0.5))); return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1 }).rotateX(-PI / 2); };
export function cheese(kit, rnd, r, h, [x, y, z], turn, { wax = '#d9a227', whole = false } = {}) {
  kit.within([x, y, z], turn, () => {
    if (whole) { kit.put('trim', upright([[0, 0], [0, r - 0.012], [0.012, r], [h - 0.012, r], [h, r - 0.012], [h, 0]], 28, 0.004), [0, 0, 0], { tint: wax }); kit.put('paper', new THREE.CircleGeometry(r * 0.55, 24).rotateX(-PI / 2), [0, h + 0.002, 0], { tint: '#f6e6c4' }); return; }
    const a = 0.85; kit.put('trim', wedgeOf(r, h, a), [0, 0, 0], { tint: '#f1c54e' }); kit.put('trim', new THREE.CylinderGeometry(r + 0.004, r + 0.004, h + 0.004, 12, 1, true, PI / 2 - a / 2, a), [0, h / 2, 0], { tint: wax });
    for (const s of [-1, 1]) kit.within([0, 0, 0], s * a / 2, () => { for (let i = 0; i < 5; i++) kit.put('trim', new THREE.CircleGeometry(rnd.of(0.012, 0.028), 12), [r * (0.25 + i * 0.15) + rnd.of(-0.01, 0.01), h * rnd.of(0.3, 0.72), -s * 0.0045], { turn: s > 0 ? PI : 0, tint: '#b8791c' }); });
    for (let i = 0; i < 4; i++) kit.put('trim', new THREE.CircleGeometry(rnd.of(0.01, 0.02), 12).rotateX(-PI / 2), [r * rnd.of(0.45, 0.85), h + 0.0045, r * rnd.of(-0.14, 0.14)], { tint: '#c98a24' });
  });
}
// Looks after the cheese
export function mouse(kit, at, turn, k = 1) {
  kit.within(at, turn, () => {
    const o = { tint: '#8d8783' }; ball(kit, 'linen', 0.028 * k, [0, 0.026 * k, 0], { ...o, scale: [0.85, 0.9, 1.35] }); ball(kit, 'linen', 0.018 * k, [0, 0.042 * k, 0.038 * k], { ...o, scale: [0.9, 0.9, 1.25] }); ball(kit, 'trim', 0.004 * k, [0, 0.041 * k, 0.062 * k], { tint: '#d98a8a', seg: 6 });
    for (const s of [-1, 1]) { ball(kit, 'trim', 0.013 * k, [s * 0.014 * k, 0.06 * k, 0.03 * k], { tint: '#c99a94', seg: 8, scale: [1, 1, 0.3] }); ball(kit, 'dark', 0.0032 * k, [s * 0.009 * k, 0.05 * k, 0.053 * k], { seg: 5 }); }
    kit.put('trim', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.012, -0.03), V(0.02, 0.004, -0.06), V(-0.01, 0.004, -0.09), V(0.02, 0.012, -0.12)].map(p => p.multiplyScalar(k))), 14, 0.0025 * k, 4), [0, 0, 0], { tint: '#c99a94' });
  });
}
export function carrot(kit, rnd, long, at, turn) {
  kit.within(at, turn, () => {
    kit.put('trim', upright([[0, 0], [0.004, 0.004], [long * 0.35, 0.013], [long * 0.8, 0.021], [long * 0.95, 0.02], [long, 0.008], [long, 0]], 9, 0.001), [0, 0, 0], { tint: rnd.pick(['#ee7a1d', '#e56a12', '#f28a30']) });
    for (let i = 0; i < 5; i++) kit.put('trim', new THREE.ConeGeometry(0.007, rnd.of(0.07, 0.12), 4).translate(0, 0.045, 0), [0, long, 0], { tint: rnd.pick(['#3a9a3e', '#5aad48']), turn: [rnd.of(-0.5, 0.5), i, rnd.of(-0.5, 0.5)] });
  });
}
const RIM = [new THREE.TorusGeometry(0.024, 0.0026, 4, 12), new THREE.TorusGeometry(0.024, 0.0026, 4, 12).scale(1.15, 0.82, 1), new THREE.TorusGeometry(0.027, 0.0034, 4, 6)];
export function specs(kit, i, at, turn, tint, dark = false) {
  kit.within(at, turn, () => {
    for (const s of [-1, 1]) { kit.put('trim', RIM[i % 3], [s * 0.031, 0, 0], { tint }); kit.put(dark ? 'dark' : 'lens', new THREE.CircleGeometry(0.024, 14), [s * 0.031, 0, 0]); kit.put('trim', new THREE.CylinderGeometry(0.0016, 0.0016, 0.12, 4).rotateX(PI / 2), [s * 0.059, 0.006, -0.06], { tint }); }
    kit.put('trim', new THREE.TorusGeometry(0.008, 0.0018, 4, 8, PI), [0, 0.002, 0], { tint });
  });
}

// ---- Shelves ----
// What lies between x0 and x1 on a shelf at y whose front edge is at z + 0.2, `high` is free over it. shelf = which one from below
export const SHELVES = [
  (kit, rnd, x0, x1, y, z, high) => { for (let u = x0 + 0.17; u < x1 - 0.1; u += 0.345) { const n = 2 + floor(rnd() * 3), tint = rnd.pick(TONES[0]), name = rnd() < 0.5 ? 'knit' : 'linen', h = 0.074; for (let i = 0; i < n; i++) { const o = { tint: rnd() < 0.75 ? tint : rnd.pick(TONES[0]), turn: rnd.of(-0.035, 0.035) }; folded(kit, name, rnd.of(0.285, 0.3), h, 0.29, [u, y + i * (h - 0.002), z + 0.04], o); if (rnd() < 0.4) kit.box('paper', 0.03, 0.022, 0.002, [u + rnd.of(-0.08, 0.08), y + i * h + 0.024, z + 0.188], { edge: 0, tint: '#f4efe4' }); } } },
  (kit, rnd, x0, x1, y, z, high, j) => {
    for (let u = x0 + 0.17; u < x1 - 0.1; u += 0.36) {
      if (j === 0 || (j < 4 && rnd() < 0.34)) { const n = j === 0 ? 3 : 2; for (let i = 0; i < n; i++) shoeBox(kit, floor(rnd() * 4), [u, y + i * 0.12, z + 0.07], rnd.of(-0.04, 0.04)); if (n === 2) shoe(kit, [u, y + 0.24, z + 0.05], 1.2 + rnd.of(-0.2, 0.2), rnd.pick(TONES[1]), rnd.pick(['#ffffff', '#1c1c1e', '#ffcf33'])); }
      else { const tint = rnd.pick(TONES[1]), mark = tint === '#efe0c4' ? '#d2432a' : rnd.pick(['#ffffff', '#ffffff', '#ffcf33']), way = rnd() < 0.5 ? 0.45 : -0.45; for (const s of [-1, 1]) shoe(kit, [u + s * 0.068, y, z + 0.04], way, tint, mark); }
    }
  },
  (kit, rnd, x0, x1, y, z, high) => {
    let u = x0, lean = 0;
    while (u < x1 - 0.07) {
      const what = rnd();
      if (what < 0.05 && u < x1 - 0.3) { cover(kit, floor(rnd() * COVERS), 0.21, [u + 0.12, y, z + 0.12], [-0.16, rnd.of(-0.1, 0.1), 0]); u += 0.25; continue; }
      if (what < 0.09 && u < x1 - 0.32) { for (let i = 0, up = 0; i < 4; i++) { const h = rnd.of(0.24, 0.27), w = h / 6; kit.put('print', printed('goods', 'spine' + floor(rnd() * SPINES), w - 0.001, h, 0.19, { side: [0.5, 0.9] }), [u + 0.14, y + up + w / 2, z + 0.08], { ...OWN, turn: [0, 0, PI / 2] }); up += w; } u += 0.29; continue; }
      const h = high * rnd.of(0.72, 0.95) * 0.92, w = h / 6; if (u + w > x1) break;
      lean = what > 0.965 ? -0.12 : 0; book(kit, floor(rnd() * SPINES), h, rnd.of(0.17, 0.22), [u + w / 2 + (lean ? 0.03 : 0), y, z + 0.17 - rnd.of(0, 0.015)], lean); u += w + (lean ? 0.06 : 0);
    }
  },
  (kit, rnd, x0, x1, y, z, high, j) => {
    let u = x0 + 0.02;
    while (u < x1 - 0.14) {
      const what = rnd();
      if (what < 0.16 && u < x1 - 0.18) { duck(kit, [u + 0.09, y, z + 0.08], rnd.of(-0.5, 0.5), 1, { armed: rnd() < 0.3 }); u += 0.19; }
      else if (what < 0.32 && u < x1 - 0.26) { bear(kit, [u + 0.12, y, z + 0.04], rnd.of(-0.3, 0.3), 1, rnd.pick(['#a9764a', '#7d5a3c', '#d2b48a', '#8c96a0'])); u += 0.26; }
      else { const w = rnd.of(0.2, 0.27); if (u + w > x1) break; toy(kit, floor(rnd() * TOYS), w - 0.008, [u + w / 2, y, z + 0.1 - w * 0.12], rnd.of(-0.05, 0.05)); u += w; }
    }
  }
];
export const caseOf = (kit, rnd, at, turn) => kit.put('print', printed('goods', 'case' + floor(rnd() * CASES), 0.076, 0.152, 0.011), at, { ...OWN, turn });

// The compressor on two wheels that gives air to the site. Its front with the bar to tow it, the gauges and the outlets looks along x. The door of its engine is folded back along its side (z), so one sees the diesel, the screw that makes the air and the vessel where oil is taken out of it. The breaker on its hose leans beside it. Its other side stands at a railing, so nothing may stick out there more than PIECES says
//   compressor(kit, rnd);   as DRAW in things.js. Bullets meet what is drawn (`hit`), people the box in PIECES
//   what is written on it is in energy.js
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { bar, pipe } from '../things.js';
import { PANEL, sticker } from './energy.js';
import { decal } from './generator.js';
import { cable } from './lines.js';
import { PIECES } from './plan.js';
import { cyl, shade } from './site.js';

const { PI, sin, cos, hypot, atan2 } = Math, BLACK = '#1d2022', DARK = '#2b3033', GREY = '#7f878a', PALE = '#c4c8c5', YELLOW = '#d9a514', BRASS = '#b99a4a', HOSE = '#b7401f', METAL = 'metal';
const Z = 0.38, LOW = 0.36, HIGH = 1.1, BACK = -0.85, NOSE = 0.65;   // m: half of the canopy across, its bottom and top, its ends
const SLOPE = { from: [NOSE, 0.68], to: [0.55, 1.05] }, LEAN = atan2(SLOPE.from[0] - SLOPE.to[0], SLOPE.to[1] - SLOPE.from[1]);   // the front leans back over the outlets
const BAY = [-0.74, 0.64, -0.13, 1.0], WHEEL = { x: -0.15, z: 0.465, r: 0.28, wide: 0.145 };   // [x0, y0, x1, y1] of the open door

export function compressor(kit, rnd) {
  const tint = rnd.pick(['#c8931a', '#96301f', '#3a6a87']), paint = { tint, edge: 0.008 };
  chassis(kit);
  for (const s of [-1, 1]) wheel(kit, s);
  canopy(kit, rnd, tint);
  works(kit);
  door(kit, rnd, tint);
  front(kit, paint);
  rear(kit, paint);
  blind(kit, tint);
  roof(kit, rnd, tint);
  loose(kit, rnd);
}

// ---- Shapes ----
// A line around the canopy seen from its side, `e` inside of it, corners [x, y, how round]
function outline(what, e = 0) {
  const p = [[BACK + e, LOW + e, 0.03], [NOSE - e, LOW + e, 0.03], [SLOPE.from[0] - e, SLOPE.from[1], 0.05], [SLOPE.to[0] - e, HIGH - e, 0.075], [BACK + e, HIGH - e, 0.09]], n = p.length;
  p.forEach(([x, y, r], i) => { const to = q => { const d = hypot(q[0] - x, q[1] - y); return [x + (q[0] - x) / d * r, y + (q[1] - y) / d * r]; }, a = to(p[(i + n - 1) % n]), b = to(p[(i + 1) % n]); i ? what.lineTo(...a) : what.moveTo(...a); what.quadraticCurveTo(x, y, ...b); });
  what.closePath(); return what;
}
const box2 = (what, [x0, y0, x1, y1]) => { what.moveTo(x0, y0); what.lineTo(x1, y0); what.lineTo(x1, y1); what.lineTo(x0, y1); what.closePath(); return what; };
const thick = (shape, depth, cut = 0) => toCreasedNormals(new THREE.ExtrudeGeometry(shape, { depth, curveSegments: 5, bevelEnabled: !!cut, bevelSize: cut, bevelThickness: cut, bevelSegments: 2 }), 0.6);
const turned = (kit, name, profile, at, { lie = '', seg = 20, ...o } = {}) => { const g = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), seg); if (lie === 'x') g.rotateZ(-PI / 2); if (lie === 'z') g.rotateX(PI / 2); kit.put(name, g, at, o); };
const hose = (kit, points, r, tint = BLACK, name = 'rubber', seg = 7) => kit.put(name, pipe(points, r, seg, points.length * 5), [0, 0, 0], { tint });
// Dirt on something long: the same piece three times, each one turned the other way round, so that nothing is stretched and no seam is seen
function mirrored(w, h) { const g = decal(w, h, 'dirt'), { uv } = g.attributes, [a, b, c, d] = [uv.getX(0), uv.getX(1), uv.getY(0), uv.getY(2)], long = new THREE.PlaneGeometry(w, h, 3, 1), to = long.attributes.uv; for (let k = 0; k < to.count; k++) to.setXY(k, k % 2 ? b : a, k < 4 ? c : d); return long; }
const bolt = (kit, x, y, z, r = 0.008, lie = 'z') => cyl(kit, 'iron', r, r * 1.1, [x, y, z], { lie, seg: 6, tint: PALE });
const clamp = (kit, at, r, lie) => { cyl(kit, 'iron', r + 0.003, 0.013, at, { lie, seg: 12, tint: PALE }); kit.box('iron', 0.012, 0.014, 0.012, [at[0], at[1] + r, at[2]], { tint: GREY, edge: 0 }); };
// Two claws that lock into each other when turned by a quarter, looks along z
function claw(kit, at, turn, tint = BRASS) {
  kit.within(at, turn, () => {
    turned(kit, 'iron', [[0.012, -0.03], [0.019, -0.03], [0.019, -0.008], [0.026, -0.004], [0.026, 0.008], [0.012, 0.008]], [0, 0, 0], { lie: 'z', seg: 14, tint });
    for (const s of [-1, 1]) { kit.box('iron', 0.014, 0.022, 0.024, [s * 0.023, -0.011, 0.012], { tint, edge: 0.003 }); kit.box('iron', 0.02, 0.018, 0.007, [s * 0.017, -0.009, 0.0235], { tint, edge: 0.002 }); }
    cyl(kit, 'rubber', 0.015, 0.008, [0, 0, 0.01], { lie: 'z', seg: 12, tint: BLACK });
  });
}

// ---- What it stands on ----
function chassis(kit) {
  const o = { tint: DARK, edge: 0.005, hit: METAL };
  for (const s of [-1, 1]) {
    // Beams of folded steel, open to the outside
    kit.box('painted', 1.56, 0.1, 0.01, [-0.08, 0.255, s * 0.3], o); for (const y of [0.25, 0.348]) kit.box('painted', 1.56, 0.01, 0.055, [-0.08, y, s * 0.322], { tint: DARK, edge: 0 });
    for (const x of [-0.72, -0.5, 0.2, 0.44, 0.62]) bolt(kit, x, 0.3, s * 0.308);
    // The arm of the wheel and its rubber spring
    kit.box('iron', 0.24, 0.05, 0.03, [WHEEL.x + 0.09, 0.262, s * 0.372], { tint: BLACK, turn: [0, 0, -0.06], edge: 0.008 }); cyl(kit, 'iron', 0.042, 0.07, [WHEEL.x + 0.2, 0.28, s * 0.35], { lie: 'z', seg: 14, tint: BLACK });
    // Legs at the back, let down
    kit.box('iron', 0.045, 0.27, 0.045, [-0.79, 0.09, s * 0.29], { tint: GREY, edge: 0.004 }); kit.box('iron', 0.032, 0.12, 0.032, [-0.79, 0.008, s * 0.29], { tint: PALE, edge: 0.002 }); kit.box('iron', 0.1, 0.008, 0.09, [-0.79, 0, s * 0.29], { tint: GREY, edge: 0 }); cyl(kit, 'iron', 0.006, 0.075, [-0.79, 0.15, s * 0.29], { lie: 'z', seg: 7, tint: PALE }); kit.put('iron', new THREE.TorusGeometry(0.018, 0.0025, 5, 14), [-0.79, 0.132, s * 0.33], { tint: PALE });
    // From the beams to the hitch
    bar(kit, 'painted', [0.6, 0.31, s * 0.28], [0.9, 0.33, s * 0.035], 0.028, { ...o, seg: 10 }); kit.box('iron', 0.13, 0.006, 0.09, [0.63, 0.342, s * 0.25], { tint: BLACK, turn: s * 0.68, edge: 0 });
  }
  kit.box('iron', 0.07, 0.07, 0.66, [WHEEL.x + 0.2, 0.245, 0], { tint: BLACK, edge: 0.006 }); for (const x of [-0.84, 0.66]) kit.box('painted', 0.045, 0.1, 0.66, [x, 0.25, 0], o);
  kit.box('painted', 1.44, 0.03, 0.6, [-0.1, 0.335, 0], { tint: '#232729', edge: 0, hit: METAL });
  // The hitch: a cup for a ball, its handle, a chain in case it lets go
  const hx = 0.94, hy = 0.33;
  kit.box('iron', 0.2, 0.055, 0.055, [hx - 0.02, hy - 0.027, 0], { tint: '#4a5053', edge: 0.008, hit: METAL }); turned(kit, 'iron', [[0, 0.034], [0.024, 0.031], [0.04, 0.016], [0.042, -0.032], [0.035, -0.032], [0.033, 0.01], [0, 0.02]].reverse(), [hx + 0.105, hy, 0], { seg: 18, tint: '#8d9598' });
  bar(kit, 'iron', [hx + 0.085, hy + 0.032, 0], [hx - 0.045, hy + 0.085, 0], 0.01, { tint: '#9aa1a3' }); bar(kit, 'rubber', [hx - 0.02, hy + 0.075, 0], [hx - 0.1, hy + 0.107, 0], 0.014, { tint: '#8f1f16' }); for (const x of [-0.08, -0.03, 0.02]) bolt(kit, hx + x, hy + 0.004, 0.032, 0.009);
  for (let i = 0; i < 15; i++) { const k = i / 14, x = 0.72 + 0.3 * k, y = 0.29 - 0.17 * 4 * k * (1 - k) + 0.02 * k; kit.put('iron', new THREE.TorusGeometry(0.0125, 0.0032, 5, 10).scale(1.35, 1, 1), [x, y, 0.062 - 0.03 * k], { tint: '#8d9598', turn: [i % 2 ? PI / 2 : 0, 0, 0] }); }
  // A small wheel under it with a crank
  const jx = 0.8, jz = -0.115;
  kit.box('iron', 0.075, 0.075, 0.05, [jx, 0.29, jz + 0.02], { tint: '#4a5053', edge: 0.006 }); bar(kit, 'iron', [jx + 0.05, 0.33, jz + 0.02], [jx + 0.11, 0.36, jz - 0.03], 0.006, { tint: PALE }); cyl(kit, 'iron', 0.026, 0.42, [jx, 0.37, jz], { seg: 14, tint: PALE, hit: METAL }); cyl(kit, 'iron', 0.02, 0.14, [jx, 0.17, jz], { seg: 12, tint: '#8d9598' });
  for (const s of [-1, 1]) kit.box('iron', 0.045, 0.1, 0.005, [jx, 0.062, jz + s * 0.032], { tint: GREY, edge: 0 }); kit.box('iron', 0.05, 0.006, 0.07, [jx, 0.158, jz], { tint: GREY, edge: 0 }); turned(kit, 'rubber', [[0.02, -0.024], [0.066, -0.024], [0.074, -0.014], [0.074, 0.014], [0.066, 0.024], [0.02, 0.024]], [jx, 0.074, jz], { lie: 'z', seg: 24, tint: BLACK, hit: METAL }); cyl(kit, 'iron', 0.034, 0.052, [jx, 0.074, jz], { lie: 'z', seg: 14, tint: PALE });
  cyl(kit, 'iron', 0.028, 0.014, [jx, 0.584, jz], { seg: 14, tint: GREY }); hose(kit, [[jx, 0.585, jz], [jx, 0.62, jz], [jx + 0.02, 0.63, jz], [jx + 0.1, 0.63, jz]], 0.007, PALE, 'iron'); cyl(kit, 'plastic', 0.012, 0.075, [jx + 0.1, 0.665, jz], { seg: 10, tint: BLACK });
  // The brake is pulled
  kit.box('iron', 0.07, 0.05, 0.02, [0.73, 0.35, 0.09], { tint: '#4a5053', edge: 0.004 }); bar(kit, 'iron', [0.73, 0.38, 0.09], [0.79, 0.57, 0.09], 0.01, { tint: PALE }); bar(kit, 'rubber', [0.775, 0.52, 0.09], [0.805, 0.62, 0.09], 0.016, { tint: BLACK }); hose(kit, [[0.72, 0.36, 0.1], [0.62, 0.3, 0.12], [0.3, 0.24, 0.1], [0.05, 0.25, 0.1]], 0.004, GREY, 'iron', 5);
}
// Rubber with grooves and blocks, a pressed rim with holes, five nuts, a mudguard over it and a wedge before it
function wheel(kit, s) {
  const { x, z, r, wide } = WHEEL, h = wide / 2, g = 0.011;
  kit.within([x, r, s * z], s > 0 ? 0 : PI, () => {
    const tread = [-0.75, -0.62, -0.2, -0.07, 0.07, 0.2, 0.62, 0.75], side = [];
    side.push([r * 0.6, -h * 0.72], [r * 0.64, -h * 0.94], [r * 0.8, -h], [r * 0.93, -h * 0.94], [r - 0.004, -h * 0.8]);
    for (let i = 0; i < tread.length; i += 2) { if (i) side.push([r - g, tread[i - 1] * h + 0.002], [r - g, tread[i] * h - 0.002]); side.push([r, tread[i] * h], [r, tread[i + 1] * h]); }
    side.push([r - 0.004, h * 0.8], [r * 0.93, h * 0.94], [r * 0.8, h], [r * 0.64, h * 0.94], [r * 0.6, h * 0.72]);
    kit.put('rubber', toCreasedNormals(new THREE.LatheGeometry(side.map(p => new THREE.Vector2(...p)), 40).rotateX(PI / 2), 0.5), [0, 0, 0], { tint: '#1b1c1d', hit: METAL });
    for (let i = 0; i < 34; i++) for (const q of [-1, 1]) { const a = (i + (q > 0 ? 0.5 : 0)) / 34 * 2 * PI; kit.box('rubber', 0.026, 0.02, h * 0.3, [-sin(a) * (r - 0.012), cos(a) * (r - 0.012) - 0.01, q * h * 0.83], { tint: '#232425', edge: 0, turn: [0, 0, a] }); }
    for (const q of [0.7, 0.88]) kit.put('rubber', new THREE.TorusGeometry(r * q, 0.0025, 4, 40), [0, 0, h * 0.985], { tint: '#2a2b2c' });
    // The rim
    turned(kit, 'iron', [[r * 0.62, h * 0.8], [r * 0.6, h * 0.84], [r * 0.57, h * 0.8], [r * 0.55, h * 0.4], [r * 0.5, h * 0.16], [r * 0.34, h * 0.42], [r * 0.24, h * 0.46], [r * 0.22, h * 0.3], [0, h * 0.3]].reverse(), [0, 0, 0], { lie: 'z', seg: 34, tint: '#b9beba', hit: METAL });
    turned(kit, 'iron', [[r * 0.6, -h * 0.8], [r * 0.5, -h * 0.5], [r * 0.3, -h * 0.3], [0, -h * 0.3]], [0, 0, 0], { lie: 'z', seg: 24, tint: GREY });
    for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * 2 * PI; kit.put('dark', new THREE.CircleGeometry(0.0125, 10).scale(1, 1.35, 1).rotateX(0.42), [-sin(a) * r * 0.425, cos(a) * r * 0.425, h * 0.33], { turn: [0, 0, a] }); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + 0.2; cyl(kit, 'iron', 0.0105, 0.02, [sin(a) * r * 0.28, cos(a) * r * 0.28, h * 0.5], { lie: 'z', seg: 6, tint: '#8f7d6c' }); cyl(kit, 'iron', 0.0055, 0.034, [sin(a) * r * 0.28, cos(a) * r * 0.28, h * 0.5], { lie: 'z', seg: 7, tint: GREY }); }
    turned(kit, 'iron', [[0, 0.052], [0.02, 0.05], [0.032, 0.04], [0.034, 0]].reverse(), [0, 0, h * 0.28], { lie: 'z', seg: 18, tint: '#9aa1a3' }); bar(kit, 'rubber', [r * 0.5, 0.02, h * 0.5], [r * 0.46, 0.02, h * 0.86], 0.004, { tint: BLACK });
  });
  // The mudguard: a sheet with a folded edge, held by two struts
  const R = r + 0.045, from = -0.12, to = PI + 0.12, w = 0.185, arc = (a, b, d) => { const f = new THREE.Shape(); f.absarc(0, 0, a, from, to, false); f.absarc(0, 0, b, to, from, true); f.closePath(); return new THREE.ExtrudeGeometry(f, { depth: d, bevelEnabled: false, curveSegments: 22 }); };
  kit.put('painted', toCreasedNormals(arc(R + 0.006, R, w), 0.5), [x, r, s * z - w / 2], { tint: BLACK, hit: METAL }); kit.put('painted', toCreasedNormals(arc(R + 0.006, R - 0.022, 0.006), 0.5), [x, r, s * (z + w / 2) - 0.003], { tint: BLACK });
  for (const q of [-1, 1]) { bolt(kit, x + q * 0.12, r + Math.sqrt(R * R - 0.0144) + 0.009, s * (z - 0.05), 0.009, ''); kit.box('rubber', 0.006, 0.11, w - 0.01, [x + q * (R + 0.002), r - 0.14, s * z], { tint: '#17181a', edge: 0 }); }
  kit.box('plastic', 0.004, 0.035, 0.075, [x - R - 0.007, r - 0.02, s * z], { tint: '#a3261a', edge: 0.001 });
  if (s > 0) for (const q of [-1, 1]) { const f = new THREE.Shape([[0, 0], [0.17, 0], [0.17, 0.025], [0.035, 0.13], [0, 0.13]].map(([a, b]) => new THREE.Vector2(-a, b))); kit.within([x + q * (r * 0.62), 0, s * z], q > 0 ? PI : 0, () => { kit.put('plastic', thick(f, 0.09, 0.004), [-0.04, 0.004, -0.045], { tint: YELLOW }); for (const u of [-0.08, -0.13]) kit.box('dark', 0.03, 0.03, 0.105, [u, 0.02, 0], { edge: 0 }); }); }
}

// ---- The canopy ----
function canopy(kit, rnd, tint) {
  // A sheet around the ends and the top, two sides with a folded edge
  const skin = outline(new THREE.Shape()); skin.holes.push(outline(new THREE.Path(), 0.022));
  kit.put('painted', thick(skin, 2 * Z - 0.03), [0, 0, 0.015 - Z], { tint: shade(rnd, tint, 0.03), hit: METAL });
  const open = outline(new THREE.Shape(), 0.004); open.holes.push(box2(new THREE.Path(), BAY));
  kit.put('painted', thick(open, 0.014, 0.004), [0, 0, Z - 0.018], { tint, hit: METAL }); kit.put('painted', thick(outline(new THREE.Shape(), 0.004), 0.014, 0.004), [0, 0, 0.004 - Z], { tint, hit: METAL });
  // Rubber along the edges of the opening, and a seam in the canopy where the bonnet begins
  const [x0, y0, x1, y1] = BAY, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  for (const y of [y0, y1]) kit.box('rubber', x1 - x0 + 0.02, 0.014, 0.018, [mx, y - 0.007, Z + 0.002], { tint: BLACK, edge: 0.004 }); for (const x of [x0, x1]) kit.box('rubber', 0.014, y1 - y0, 0.018, [x, y0, Z + 0.002], { tint: BLACK, edge: 0.004 });
  for (const s of [-1, 1]) { kit.box('dark', 1.38, 0.004, 0.002, [-0.11, 0.615, s * (Z + 0.0002)], { edge: 0 }); kit.put('genset', mirrored(1.38, 0.24), [-0.1, 0.49, s * (Z + 0.001)], { uv: 'own', turn: s > 0 ? 0 : PI }); for (let i = 0; i < 6; i++) bolt(kit, -0.78 + i * 0.27, 0.39, s * (Z + 0.003), 0.007); }
  // Behind the opening: walls lined with foam in waves
  kit.box('rubber', 0.8, 0.56, 0.015, [-0.45, 0.4, -Z + 0.03], { tint: '#33373a', edge: 0 }); for (let i = 0; i < 13; i++) kit.box('rubber', 0.05, 0.42, 0.02, [-0.8 + i * 0.06, 0.62, -Z + 0.045], { tint: '#42474a', edge: 0.009 });
  kit.box('rubber', 0.02, 0.62, 0.7, [0.0, 0.4, 0], { tint: '#33373a', edge: 0, hit: METAL }); kit.box('rubber', 0.78, 0.012, 0.7, [-0.42, 1.062, 0], { tint: '#3a3e41', edge: 0 });
  // A lamp for whoever repairs it
  kit.box('painted', 0.3, 0.02, 0.04, [mx, 1.035, Z - 0.1], { tint: BLACK, edge: 0.003 }); kit.box('lit', 0.27, 0.007, 0.024, [mx, 1.03, Z - 0.1], { edge: 0, tint: '#ffe2b0' });
}
// What is in it, from the back: a cooler, the fan, three cylinders, the screw, the vessel with a gauge
function works(kit) {
  const green = { tint: '#4c6e60', edge: 0.01 }, cast = { tint: '#858c8c', edge: 0.008 }, y0 = 0.42;
  kit.box('iron', 0.05, 0.6, 0.62, [-0.78, 0.4, 0], { tint: '#3b4144', edge: 0, hit: METAL }); for (let i = 0; i < 11; i++) kit.box('iron', 0.006, 0.52, 0.01, [-0.752, 0.44, (i - 5) * 0.055], { tint: '#6b7376', edge: 0 });
  kit.put('plastic', new THREE.TorusGeometry(0.245, 0.016, 7, 30), [-0.7, 0.73, 0], { tint: BLACK, turn: PI / 2 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; kit.box('plastic', 0.008, 0.18, 0.09, [-0.7, 0.73 + cos(a) * 0.13 - 0.09, sin(a) * 0.13], { tint: '#b8761c', edge: 0, turn: [a, 0.55, 0] }); } cyl(kit, 'iron', 0.045, 0.05, [-0.69, 0.73, 0], { lie: 'x', seg: 14, tint: GREY });
  // The diesel: block, head, covers one for each cylinder, pipes to the injectors
  const ex = -0.52, long = 0.3;
  kit.box('painted', long, 0.27, 0.3, [ex, y0 + 0.05, 0], { ...green, hit: METAL }); kit.box('iron', long + 0.004, 0.01, 0.304, [ex, y0 + 0.32, 0], { tint: '#8d8f8a', edge: 0 }); kit.box('painted', long, 0.08, 0.27, [ex, y0 + 0.33, 0], { ...green, hit: METAL }); kit.box('painted', long - 0.02, 0.07, 0.2, [ex, y0 - 0.02, 0], { tint: BLACK, edge: 0.02 });
  for (let i = 0; i < 3; i++) {
    const x = ex + (i - 1) * 0.098;
    kit.box('painted', 0.078, 0.055, 0.14, [x, y0 + 0.41, -0.03], { ...cast, edge: 0.016 }); bolt(kit, x, y0 + 0.468, -0.03, 0.009, ''); kit.box('painted', 0.016, 0.2, 0.014, [x + 0.049, y0 + 0.09, 0.154], green);
    cyl(kit, 'iron', 0.011, 0.045, [x, y0 + 0.43, 0.095], { seg: 8, tint: PALE }); hose(kit, [[x, y0 + 0.45, 0.095], [x + 0.015, y0 + 0.475, 0.125], [ex + 0.06 + i * 0.013, y0 + 0.4, 0.185], [ex + 0.06 + i * 0.013, y0 + 0.24, 0.19]], 0.0045, '#c9b06a', 'iron', 5);
    hose(kit, [[x - 0.02, y0 + 0.37, -0.13], [x - 0.02, y0 + 0.4, -0.2], [x - 0.02, y0 + 0.44, -0.23]], 0.02, '#c39a80', 'rust');
  }
  cyl(kit, 'rust', 0.032, 0.36, [ex - 0.02, y0 + 0.45, -0.235], { lie: 'x', seg: 12, tint: '#b99480' });
  kit.box('iron', 0.09, 0.08, 0.07, [ex + 0.075, y0 + 0.17, 0.185], { tint: '#9aa1a3', edge: 0.01 }); cyl(kit, 'painted', 0.042, 0.12, [ex - 0.08, y0 + 0.17, 0.21], { seg: 18, tint: '#c9551d' }); cyl(kit, 'iron', 0.045, 0.026, [ex - 0.08, y0 + 0.243, 0.21], { seg: 18, tint: GREY });
  hose(kit, [[ex + 0.13, y0 + 0.2, 0.16], [ex + 0.14, y0 + 0.36, 0.19], [ex + 0.135, y0 + 0.46, 0.18]], 0.004, YELLOW, 'painted', 5); kit.put('painted', new THREE.TorusGeometry(0.016, 0.004, 5, 12), [ex + 0.135, y0 + 0.478, 0.18], { tint: YELLOW });
  // Belt to the fan
  for (const [y, r] of [[0.73, 0.06], [0.53, 0.085]]) { cyl(kit, 'iron', r, 0.026, [-0.67, y, 0.05], { lie: 'x', seg: 20, tint: '#565d60' }); cyl(kit, 'iron', r * 0.3, 0.04, [-0.66, y, 0.05], { lie: 'x', seg: 8, tint: PALE }); } for (const s of [-1, 1]) bar(kit, 'rubber', [-0.67, 0.73, 0.05 + s * 0.06], [-0.67, 0.53, 0.05 + s * 0.085], 0.007, { tint: BLACK, seg: 5 });
  // The screw in its casting with ribs, its valve on top and the air filter
  cyl(kit, 'iron', 0.15, 0.035, [-0.352, 0.62, 0], { lie: 'x', seg: 24, tint: '#6d7577', hit: METAL }); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; bolt(kit, -0.33, 0.62 + sin(a) * 0.135, cos(a) * 0.135, 0.009, 'x'); }
  cyl(kit, 'painted', 0.115, 0.13, [-0.27, 0.62, 0], { lie: 'x', seg: 22, tint: '#3a6a87', hit: METAL }); for (let i = 0; i < 4; i++) cyl(kit, 'painted', 0.123, 0.009, [-0.32 + i * 0.033, 0.62, 0], { lie: 'x', seg: 22, tint: '#3a6a87' });
  cyl(kit, 'iron', 0.045, 0.1, [-0.27, 0.77, 0], { seg: 16, tint: '#9aa1a3' }); cyl(kit, 'plastic', 0.08, 0.2, [-0.27, 0.9, -0.02], { lie: 'z', seg: 22, tint: BLACK }); cyl(kit, 'plastic', 0.084, 0.026, [-0.27, 0.9, 0.075], { lie: 'z', seg: 22, tint: '#8f1f16' }); for (const s of [-1, 1]) kit.box('iron', 0.012, 0.035, 0.016, [-0.27 + s * 0.084, 0.885, 0.07], { tint: PALE, edge: 0 }); kit.put('energy', sticker(0.09, 0.045, 'filter'), [-0.27, 0.9, 0.0895], { uv: 'own' });
  // The vessel where oil leaves the air: welded, with a gauge, a glass for the oil and a valve that lets go
  const vx = -0.255, vz = 0.225, r = 0.085;
  turned(kit, 'painted', [[0, 0.43], [0.05, 0.435], [r - 0.012, 0.45], [r, 0.48], [r, 0.7], [r - 0.012, 0.73], [0.05, 0.747], [0, 0.752]], [vx, 0, vz], { seg: 26, tint: '#b8b3a2', hit: METAL }); for (const y of [0.488, 0.692]) kit.put('painted', new THREE.TorusGeometry(r, 0.004, 5, 26).rotateX(PI / 2), [vx, y, vz], { tint: '#8f8a7a' });
  kit.put('energy', bent(r + 0.001, 0.13, 0.065, 'vessel'), [vx, 0.6, vz], { uv: 'own' }); cyl(kit, 'iron', 0.03, 0.02, [vx, 0.757, vz], { seg: 8, tint: GREY }); cyl(kit, 'iron', 0.012, 0.045, [vx - 0.045, 0.765, vz + 0.02], { seg: 8, tint: BRASS }); kit.put('iron', new THREE.TorusGeometry(0.012, 0.002, 4, 12), [vx - 0.045, 0.798, vz + 0.02], { tint: PALE });
  cyl(kit, 'iron', 0.006, 0.035, [vx + 0.045, 0.765, vz + 0.02], { seg: 8, tint: BRASS }); gauge(kit, [vx + 0.045, 0.808, vz + 0.03], 0, 0.028);
  // Hoses with clamps: air to the vessel, oil to the cooler and back
  hose(kit, [[-0.27, 0.52, 0.08], [-0.33, 0.5, 0.2], [-0.36, 0.62, 0.27], [-0.32, 0.76, 0.24], [vx, 0.775, vz]], 0.017); clamp(kit, [-0.362, 0.62, 0.269], 0.017, '');
  hose(kit, [[-0.18, 0.7, 0.05], [-0.16, 0.86, 0.14], [-0.3, 0.955, 0.22], [-0.55, 0.96, 0.24], [-0.72, 0.93, 0.25], [-0.76, 0.86, 0.25]], 0.018); clamp(kit, [-0.55, 0.96, 0.24], 0.018, 'x'); clamp(kit, [-0.7, 0.936, 0.249], 0.018, 'x');
  hose(kit, [[-0.76, 0.52, 0.27], [-0.68, 0.47, 0.28], [-0.5, 0.455, 0.27], [vx - 0.06, 0.47, vz]], 0.018); hose(kit, [[vx + 0.02, 0.76, vz], [-0.18, 0.84, 0.2], [-0.12, 0.8, 0.1], [0, 0.72, 0.05]], 0.014, '#8f1f16');
}
const bent = (r, w, h, name) => { const g = sticker(w, h, name, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / r; p.setXYZ(i, sin(a) * r, p.getY(i), cos(a) * r); } g.computeVertexNormals(); return g; };
// A round one with a needle, looks along z of its turn
function gauge(kit, at, turn, r, name = 'bar', k = 0.62) {
  kit.within(at, turn, () => {
    turned(kit, 'iron', [[0, -0.012], [r * 0.94, -0.012], [r, -0.006], [r, 0.008], [r * 0.93, 0.011], [r * 0.88, 0.004], [0, 0.003]].reverse(), [0, 0, 0], { lie: 'z', seg: 24, tint: PALE });
    kit.put('energy', sticker(r * 1.78, r * 1.78, name), [0, 0, 0.0045], { uv: 'own' }); const a = 0.75 * PI * (1 - 2 * k), l = r * 0.66;
    kit.put('painted', new THREE.BoxGeometry(r * 0.05, l, 0.001).translate(0, l * 0.36, 0), [0, 0, 0.0062], { tint: '#b3261a', turn: [0, 0, a] }); cyl(kit, 'dark', r * 0.1, 0.003, [0, 0, 0.0065], { lie: 'z', seg: 10 });
  });
}
// The door hangs on two hinges and is folded back along the side, one sees what is inside of it
function door(kit, rnd, tint) {
  const [x0, y0, x1, y1] = BAY, w = x1 - x0 - 0.012, h = y1 - y0 - 0.01;
  for (const y of [y0 + 0.07, y1 - 0.07]) { cyl(kit, 'iron', 0.01, 0.075, [x1 + 0.018, y, Z + 0.018], { seg: 9, tint: PALE }); kit.box('iron', 0.045, 0.06, 0.006, [x1 - 0.004, y - 0.03, Z + 0.004], { tint: GREY, edge: 0 }); }
  kit.within([x1 + 0.02, y0 + 0.005, Z + 0.02], -0.1, () => {
    kit.box('painted', w, h, 0.014, [w / 2 + 0.01, 0, 0], { tint: shade(rnd, tint, 0.05), edge: 0.004, hit: METAL });
    for (const y of [0, h - 0.018]) kit.box('painted', w, 0.018, 0.024, [w / 2 + 0.01, y, 0.012], { tint, edge: 0.003 }); for (const x of [0.02, w]) kit.box('painted', 0.018, h, 0.024, [x, 0, 0.012], { tint, edge: 0.003 });
    // Foam in squares, a sheet with the service plan, the lock from behind, a strut that has let go
    kit.box('rubber', w - 0.05, h - 0.05, 0.012, [w / 2 + 0.01, 0.025, 0.01], { tint: '#33373a', edge: 0 }); for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) if (i > 3 || j > 2) kit.box('rubber', 0.07, 0.068, 0.012, [0.063 + i * 0.079, 0.033 + j * 0.078, 0.019], { tint: '#42474a', edge: 0.005 });
    kit.put('energy', sticker(0.29, 0.218, 'service'), [0.18, 0.145, 0.0175], { uv: 'own' }); kit.box('iron', 0.03, 0.09, 0.012, [w - 0.03, h / 2 - 0.045, 0.026], { tint: PALE, edge: 0.002 }); cyl(kit, 'iron', 0.012, 0.022, [w - 0.03, h / 2, 0.034], { lie: 'z', seg: 8, tint: GREY });
  });
}

// ---- Its ends and the other side ----
function front(kit, paint) {
  // The panel in a frame on the leaning part
  const W = 0.54, H = 0.27, [ax, ay] = SLOPE.from, [bx, by] = SLOPE.to;
  kit.within([(ax + bx) / 2 + 0.004, (ay + by) / 2 + 0.004, 0], [-LEAN, PI / 2, 0], () => {
    kit.box('dark', W + 0.02, H + 0.02, 0.004, [0, -H / 2 - 0.01, 0], { edge: 0 }); kit.put('energy', sticker(W, H, 'panel'), [0, 0, 0.004], { uv: 'own' });
    for (const s of [-1, 1]) { kit.box('painted', 0.02, H + 0.055, 0.034, [s * (W / 2 + 0.017), -H / 2 - 0.027, 0.011], paint); kit.box('painted', W + 0.03, 0.02, 0.034, [0, s * (H / 2 + 0.017) - 0.01, 0.011], paint); }
    const on = ([u, v]) => [(u - 0.5) * W, (0.5 - v) * H];
    { const [x, y] = on(PANEL.bar); gauge(kit, [x, y, 0.014], 0, 0.062); } { const [x, y] = on(PANEL.heat); gauge(kit, [x, y, 0.014], 0, 0.044, 'heat', 0.86); }
    for (const [i, c] of ['#ff3a14', '#1c0b08', '#ffb01c', '#0f1c10'].entries()) { const [x, y] = on([PANEL.lamps[0] + i * 0.075, PANEL.lamps[1]]); cyl(kit, 'iron', 0.0095, 0.008, [x, y, 0.006], { lie: 'z', seg: 12, tint: PALE }); kit.put('lit', new THREE.SphereGeometry(0.0068, 10, 5), [x, y, 0.0095], { tint: c }); }
    { const [x, y] = on(PANEL.key); cyl(kit, 'iron', 0.016, 0.012, [x, y, 0.009], { lie: 'z', seg: 16, tint: PALE }); kit.box('iron', 0.004, 0.032, 0.024, [x, y - 0.026, 0.021], { tint: BRASS, edge: 0, turn: [0, 0, 0.5] }); kit.put('iron', new THREE.TorusGeometry(0.014, 0.0016, 4, 14), [x + 0.012, y - 0.045, 0.026], { tint: PALE }); kit.box('plastic', 0.026, 0.045, 0.004, [x + 0.018, y - 0.1, 0.016], { tint: '#d9a514', edge: 0.001, turn: [0, 0, 0.1] }); }
    { const [x, y] = on(PANEL.start); cyl(kit, 'iron', 0.017, 0.01, [x, y, 0.008], { lie: 'z', seg: 16, tint: PALE }); cyl(kit, 'plastic', 0.0125, 0.016, [x, y, 0.012], { lie: 'z', seg: 16, tint: '#2c8a3f' }); }
    { const [x, y] = on(PANEL.stop); cyl(kit, 'plastic', 0.012, 0.026, [x, y, 0.016], { lie: 'z', seg: 12, tint: BLACK }); cyl(kit, 'plastic', 0.025, 0.014, [x, y, 0.034], { lie: 'z', seg: 20, tint: '#b3261a' }); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) bolt(kit, a * (W / 2 - 0.011), b * (H / 2 - 0.011), 0.006, 0.006);
  });
  // Three outlets with taps, two of them have a hose
  kit.within([NOSE, 0.53, 0], PI / 2, () => {
    kit.box('painted', 0.5, 0.15, 0.012, [0, -0.075, 0.004], { tint: DARK, edge: 0.004 }); for (const a of [-1, 1]) for (const b of [-1, 1]) bolt(kit, a * 0.235, b * 0.06, 0.013);
    for (let i = 0; i < 3; i++) {
      const x = OUT[i]; cyl(kit, 'iron', 0.027, 0.014, [x, 0, 0.016], { lie: 'z', seg: 6, tint: BRASS }); cyl(kit, 'iron', 0.017, 0.06, [x, 0, 0.045], { lie: 'z', seg: 14, tint: BRASS }); cyl(kit, 'iron', 0.024, 0.03, [x, 0, 0.05], { lie: 'z', seg: 12, tint: PALE }); cyl(kit, 'iron', 0.007, 0.03, [x, 0.03, 0.05], { seg: 8, tint: GREY });
      const shut = i === 1; kit.box('painted', 0.018, 0.005, 0.085, [x + (shut ? 0.036 : 0), 0.043, shut ? 0.05 : 0.085], { tint: '#a3261a', edge: 0.001, turn: shut ? PI / 2 : 0 }); claw(kit, [x, 0, 0.1], 0); if (!shut) claw(kit, [x, 0, 0.127], [0, PI, 0], PALE);
    }
    kit.put('energy', sticker(0.13, 0.065, 'air'), [0.0, -0.122, 0.002], { uv: 'own' }); kit.put('genset', decal(0.075, 0.075, 'hot'), [0.225, -0.12, 0.002], { uv: 'own' });
  });
}
const OUT = [-0.15, 0, 0.15];   // where the outlets are across, seen from the front
function rear(kit, paint) {
  kit.within([BACK, 0, 0], -PI / 2, () => {
    // Slats the cooler blows through, in a frame
    kit.box('dark', 0.58, 0.42, 0.004, [0, 0.56, 0], { edge: 0 }); for (let i = 0; i < 13; i++) kit.box('painted', 0.58, 0.006, 0.03, [0, 0.578 + i * 0.032, 0.008], { tint: '#4a5053', edge: 0, turn: [0.7, 0, 0] }); for (const x of [-0.15, 0.15]) kit.box('painted', 0.012, 0.42, 0.012, [x, 0.56, 0.02], { tint: '#4a5053', edge: 0 });
    for (const s of [-1, 1]) { kit.box('painted', 0.022, 0.464, 0.028, [s * 0.3, 0.538, 0.01], paint); kit.box('painted', 0.62, 0.022, 0.028, [0, 0.77 + s * 0.221 - 0.011, 0.01], paint); for (const y of [0.56, 0.96]) bolt(kit, s * 0.3, y, 0.026); }
    // Lamps, triangles, its number
    kit.box('painted', 0.94, 0.085, 0.03, [0, 0.4, 0.022], { tint: BLACK, edge: 0.006, hit: METAL });
    for (const s of [-1, 1]) {
      kit.box('plastic', 0.17, 0.065, 0.02, [s * 0.375, 0.41, 0.042], { tint: BLACK, edge: 0.004 }); for (const [u, w, c] of [[0.052, 0.045, '#b86a12'], [0.0, 0.05, '#8f1a12'], [-0.052, 0.045, '#a3221a']]) { kit.box('plastic', w, 0.052, 0.014, [s * (0.375 + u), 0.4165, 0.053], { tint: c, edge: 0.004 }); for (let i = 0; i < 4; i++) kit.box('plastic', w - 0.008, 0.002, 0.002, [s * (0.375 + u), 0.424 + i * 0.011, 0.0602], { tint: '#d9a08a', edge: 0 }); }
      const t = new THREE.Shape(); for (const [x, y] of [[-0.05, 0], [0.05, 0], [0, 0.085]]) t.lineTo(x, y); t.closePath(); const q = new THREE.Path(); for (const [x, y] of [[-0.024, 0.014], [0, 0.056], [0.024, 0.014]]) q.lineTo(x, y); q.closePath(); t.holes.push(q); kit.put('plastic', thick(t, 0.005), [s * 0.22, 0.4, 0.037], { tint: '#b3261a' });
    }
    kit.put('energy', sticker(0.27, 0.06, 'number'), [0, 0.442, 0.0385], { uv: 'own' });
    hose(kit, [[0.3, 0.42, 0.03], [0.28, 0.35, 0.0], [0.29, 0.3, -0.08]], 0.006, BLACK, 'rubber', 5);
    kit.put('genset', decal(0.7, 0.2, 'dirt'), [0, 0.47, 0.0015], { uv: 'own' });
  });
}
// The side nobody opens: two doors with slats, handles, its name
function blind(kit, tint) {
  kit.within([0, 0, 0], PI, () => {
    // Seen from there x is turned: the front is on the left
    for (const [x, w] of [[-0.2, 0.62], [0.45, 0.62]]) { kit.box('painted', w, 0.38, 0.012, [x, 0.64, Z + 0.004], { tint, edge: 0.004 }); for (const y of [0.7, 0.95]) cyl(kit, 'iron', 0.008, 0.06, [x - 0.31, y, Z + 0.012], { seg: 8, tint: GREY }); }
    for (const x of [0.07, 0.72]) { kit.box('dark', 0.05, 0.1, 0.004, [x, 0.78, Z + 0.0105], { edge: 0 }); for (const s of [-1, 1]) { kit.box('iron', 0.006, 0.112, 0.008, [x + s * 0.027, 0.774, Z + 0.012], { tint: GREY, edge: 0 }); kit.box('iron', 0.06, 0.006, 0.008, [x, 0.83 + s * 0.053 - 0.003, Z + 0.012], { tint: GREY, edge: 0 }); } kit.box('iron', 0.02, 0.07, 0.01, [x, 0.8, Z + 0.014], { tint: PALE, edge: 0.003 }); cyl(kit, 'iron', 0.008, 0.012, [x, 0.79, Z + 0.016], { lie: 'z', seg: 10, tint: BRASS }); }
    kit.box('dark', 0.42, 0.22, 0.004, [0.41, 0.72, Z + 0.009], { edge: 0 }); for (let i = 0; i < 9; i++) kit.box('painted', 0.42, 0.006, 0.02, [0.41, 0.73 + i * 0.0245, Z + 0.016], { tint, edge: 0, turn: [0.8, 0, 0] }); for (const s of [-1, 1]) { kit.box('painted', 0.012, 0.24, 0.022, [0.41 + s * 0.214, 0.71, Z + 0.015], { tint, edge: 0.003 }); kit.box('painted', 0.44, 0.012, 0.022, [0.41, 0.83 + s * 0.115 - 0.006, Z + 0.015], { tint, edge: 0.003 }); }
    kit.put('energy', sticker(0.46, 0.23, 'name'), [-0.23, 0.845, Z + 0.0115], { uv: 'own' }); kit.put('energy', sticker(0.14, 0.07, 'plate'), [-0.42, 0.685, Z + 0.0115], { uv: 'own' });
    kit.put('genset', decal(1.3, 0.4, 'dirt'), [0.12, 0.83, Z + 0.0125], { uv: 'own' });
    for (let i = 0; i < 2; i++) kit.box('plastic', 0.08, 0.03, 0.006, [-0.5 + i * 1.28, 0.53, Z + 0.002], { tint: '#c8781c', edge: 0.002 });
  });
  for (const x of [0.52, -0.76]) kit.box('plastic', 0.08, 0.03, 0.006, [x, 0.53, Z + 0.002], { tint: '#c8781c', edge: 0.002 });
}
function roof(kit, rnd, tint) {
  const y = HIGH;
  kit.put('genset', decal(1.2, 0.72, 'worn').rotateX(-PI / 2), [-0.15, y + 0.001, 0], { uv: 'own' });
  // The seam of the bonnet with a strip over it, the eye for the crane in a dish
  kit.box('painted', 0.03, 0.006, 0.72, [0.0, y, 0], { tint, edge: 0.002 }); for (let i = 0; i < 6; i++) bolt(kit, 0, y + 0.008, (i - 2.5) * 0.13, 0.006, '');
  for (const s of [-1, 1]) { kit.box('iron', 0.05, 0.008, 0.06, [-0.12, y, s * 0.075], { tint: GREY, edge: 0.002 }); bolt(kit, -0.12, y + 0.012, s * 0.085, 0.009, ''); } kit.put('iron', pipe([[-0.12, y, -0.062], [-0.12, y + 0.03, -0.055], [-0.12, y + 0.045, 0], [-0.12, y + 0.03, 0.055], [-0.12, y, 0.062]], 0.01, 8, 18), [0, 0, 0], { tint: YELLOW });
  // Exhaust with a flap, bent to the side
  const ex = -0.63, ez = -0.2; cyl(kit, 'iron', 0.055, 0.01, [ex, y + 0.005, ez], { seg: 18, tint: '#565d60' }); for (let i = 0; i < 4; i++) bolt(kit, ex + cos(i * PI / 2) * 0.043, y + 0.013, ez + sin(i * PI / 2) * 0.043, 0.006, '');
  kit.put('rust', pipe([[ex, y, ez], [ex, y + 0.09, ez], [ex - 0.02, y + 0.13, ez], [ex - 0.09, y + 0.15, ez]], 0.028, 12, 14), [0, 0, 0], { tint: '#c7a694' }); cyl(kit, 'dark', 0.024, 0.003, [ex - 0.09, y + 0.15, ez], { lie: 'x', seg: 12 }); cyl(kit, 'iron', 0.031, 0.014, [ex, y + 0.05, ez], { seg: 14, tint: PALE });
  kit.put('genset', decal(0.42, 0.42, 'soot').rotateX(-PI / 2), [ex - 0.05, y + 0.0018, ez], { uv: 'own' });
  cyl(kit, 'iron', 0.05, 0.008, [-0.62, y + 0.004, 0.2], { seg: 20, tint: '#565d60' }); cyl(kit, 'plastic', 0.036, 0.026, [-0.62, y + 0.02, 0.2], { seg: 12, tint: BLACK }); kit.box('plastic', 0.06, 0.01, 0.014, [-0.62, y + 0.033, 0.2], { tint: BLACK, edge: 0.002 }); kit.put('genset', decal(0.16, 0.08, 'diesel').rotateX(-PI / 2), [-0.45, y + 0.0022, 0.2], { uv: 'own', turn: 0.04 });
  // A spare hose, wound flat in two layers and tied
  const line = [], cx = 0.28, r = 0.0135, turns = 6; for (let i = 0; i <= turns * 22; i++) { const a = i / 22 * 2 * PI, k = i / 22, up = k > 3 ? 1 : 0, ring = up ? 0.155 + (k - 3) * 0.028 : 0.235 - k * 0.028, step = Math.min(1, Math.max(0, (k - 2.8) / 0.4)); line.push([cx + cos(a) * ring, y + r + step * 0.024, sin(a) * ring]); }
  const last = line.at(-1); line.push([last[0] + 0.02, y + r + 0.02, last[2] + 0.06], [last[0] + 0.04, y + r, last[2] + 0.13]); cable(kit, line, r, { tint: HOSE, soft: false, seg: 7 }); claw(kit, [last[0] + 0.05, y + 0.024, last[2] + 0.165], 0.25, PALE);
  for (const a of [0.7, 2.8, 4.9]) kit.box('plastic', 0.115, 0.05, 0.016, [cx + cos(a) * 0.195, y + 0.004, -sin(a) * 0.195], { tint: BLACK, edge: 0.007, turn: a });
}
// Around it: a hose over the floor, the breaker, a chisel, a drop of oil
function loose(kit, rnd) {
  const x = NOSE + 0.155, y = 0.53;
  cable(kit, [[x, y, -OUT[2]], [x + 0.06, y - 0.03, -OUT[2] - 0.04], [x + 0.13, 0.28, -0.25], [x + 0.21, 0.04, -0.14], [x + 0.33, 0.018, 0.2], [x + 0.1, 0.018, 0.86], [x - 0.6, 0.018, 0.92], [x - 1.05, 0.018, 1.12]], 0.0165, { tint: HOSE, n: 50, seg: 8 }); claw(kit, [x - 1.07, 0.027, 1.135], -0.95, PALE);
  // The breaker: a chisel, its collar with a spring, the barrel with ribs, a head with two grips and the trigger
  kit.within([0.47, 0.004, 0.7], [0.4, PI, 0.05], () => {
    const steel = { tint: '#6d7476' }, dark = { tint: '#3a4043' };
    turned(kit, 'iron', [[0, 0], [0.004, 0.004], [0.016, 0.055], [0.016, 0.24], [0, 0.24]], [0, 0, 0], { seg: 6, tint: '#9aa1a3' }); turned(kit, 'iron', [[0.017, 0.21], [0.03, 0.215], [0.034, 0.235], [0.034, 0.27], [0.044, 0.285], [0.047, 0.3], [0.047, 0.34], [0.038, 0.35], [0.038, 0.5], [0.05, 0.51], [0.052, 0.56], [0.045, 0.6], [0, 0.605]], [0, 0, 0], { seg: 20, ...steel, hit: METAL });
    for (let i = 0; i < 6; i++) kit.put('iron', new THREE.TorusGeometry(0.0405, 0.0035, 5, 18).rotateX(PI / 2), [0, 0.37 + i * 0.022, 0], dark); hose(kit, [[-0.05, 0.31, 0], [-0.052, 0.25, 0.012], [-0.03, 0.205, 0.034], [0.03, 0.205, 0.034], [0.052, 0.25, 0.012], [0.05, 0.31, 0]], 0.006, '#c9551d', 'painted');
    for (const s of [-1, 1]) { cyl(kit, 'iron', 0.007, 0.2, [s * 0.053, 0.45, 0], { seg: 8, tint: PALE }); for (const v of [0.34, 0.555]) bolt(kit, s * 0.053, v, 0, 0.012, ''); bar(kit, 'painted', [s * 0.03, 0.585, 0], [s * 0.08, 0.63, 0], 0.017, { tint: '#c9551d', seg: 10 }); bar(kit, 'rubber', [s * 0.075, 0.628, 0], [s * 0.2, 0.632, 0], 0.0185, { tint: BLACK, seg: 12 }); for (let i = 0; i < 5; i++) cyl(kit, 'rubber', 0.021, 0.005, [s * (0.095 + i * 0.022), 0.629, 0], { lie: 'x', seg: 12, tint: '#2a2c2e' }); cyl(kit, 'rubber', 0.025, 0.01, [s * 0.202, 0.632, 0], { lie: 'x', seg: 12, tint: BLACK }); }
    kit.box('painted', 0.12, 0.05, 0.06, [0, 0.595, 0], { tint: '#c9551d', edge: 0.012, hit: METAL }); kit.box('iron', 0.1, 0.008, 0.018, [0.12, 0.658, 0], { tint: PALE, edge: 0.002, turn: [0, 0, 0.12] }); kit.put('energy', bent(0.0385, 0.075, 0.0375, 'plate'), [0, 0.545, 0], { uv: 'own', scale: [1.38, 1, 1.38] });
    cyl(kit, 'iron', 0.014, 0.05, [-0.02, 0.59, -0.05], { lie: 'z', seg: 10, tint: BRASS });
  });
  // Its hose goes around the corner
  cable(kit, [[x, y, -OUT[0]], [x + 0.06, y - 0.03, -OUT[0] + 0.02], [x + 0.09, 0.24, 0.3], [x + 0.03, 0.03, 0.48], [x - 0.1, 0.018, 0.74], [0.6, 0.12, 0.84], [0.52, 0.42, 0.74], [0.492, 0.555, 0.6], [0.49, 0.572, 0.55]], 0.0165, { tint: HOSE, n: 46, seg: 8 });
  kit.box('iron', 0.34, 0.026, 0.026, [-0.12, 0, 0.72], { tint: '#8d9598', edge: 0.006, turn: 0.35 });
  kit.put('genset', decal(0.5, 0.32, 'oil').rotateX(-PI / 2), [-0.5, 0.0066, 0.26], { uv: 'own', turn: rnd.of(-0.4, 0.4) });
}

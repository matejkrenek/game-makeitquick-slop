// Ducts for the air in the skyscraper, made of zinc sheet that is folded, screwed together and sealed. Shapes and materials are in sheets.js
//   ducts(kit, rnd)                       what is stacked on the floor and waits, a thing of DRAW, its size is in PIECES of plan.js. Bullets meet what is drawn, one looks into the open ends
//   overhead(kit, rnd, x, y, from, to)    one that hangs along z under a ceiling, y = its middle, with branches to both sides
import * as THREE from 'three';
import { bar } from '../things.js';
import { curve, sweep } from './lines.js';
import { PIECES } from './plan.js';
import { around, hollow, skins, slip, slipRound, square } from './sheets.js';
import { cyl, shade } from './site.js';

const { PI, cos, sin, round, max } = Math, ZINC = '#c9cfd1', DULL = '#9aa2a5', BLACK = '#1a1c1e', RIM = 0.03;   // m the flanges stand out
const V = (x, y, z) => new THREE.Vector3(x, y, z), metal = tint => ({ uv: 'own', tint, hit: 'metal' });

// ---- Parts ----
// The flange at the end of a duct a x b, folded from its own sheet, with corners that are pressed in and bolted. s = the way it looks along x, far = nobody gets close to it
function rim(kit, x, a, b, y, z, s, { bolts = true, far = false } = {}) {
  const line = far ? [[0, 0], [0, RIM], [0.011, RIM], [0.011, 0]] : [[0, 0], [0, RIM], [0.011, RIM], [0.011, RIM - 0.005], [0.004, RIM - 0.006], [0.004, 0]];
  kit.put('zincked', skins(line.map(([u, out]) => square(x - s * u, a + 2 * out, b + 2 * out, y, z))[s > 0 ? 'reverse' : 'slice'](), { closed: false }), [0, 0, 0], { uv: 'own', tint: DULL });
  if (!far) for (const u of [-1, 1]) for (const v of [-1, 1]) {
    kit.box('iron', 0.003, 0.075, RIM - 0.002, [x + s * 0.001, y + v * (b / 2 + RIM - 0.038) - 0.0375, z + u * (a / 2 + RIM / 2)], { tint: '#b4babb', edge: 0 }); kit.box('iron', 0.003, RIM - 0.002, 0.075, [x + s * 0.001, y + v * (b / 2 + RIM / 2) - RIM / 2 + 0.001, z + u * (a / 2 + RIM - 0.038)], { tint: '#b4babb', edge: 0 });
    if (bolts) cyl(kit, 'iron', 0.0085, 0.024, [x, y + v * (b / 2 + RIM / 2), z + u * (a / 2 + RIM / 2)], { lie: 'x', seg: 6, tint: '#7d8486' }); else cyl(kit, 'dark', 0.006, 0.004, [x + s * 0.002, y + v * (b / 2 + RIM / 2), z + u * (a / 2 + RIM / 2)], { lie: 'x', seg: 8 });
  }
}
// A straight one along x, a wide (z) and b high (y). ends = which of both have a flange
function box(kit, rnd, x0, x1, a, b, y, z, { tint = shade(rnd, ZINC, 0.05), ends = [1, 1], bolts = [false, false] } = {}) {
  const long = x1 - x0, n = max(1, round(long / 0.62)), xs = Array.from({ length: n + 1 }, (_, i) => x0 + long * i / n);
  kit.put('zincked', skins(xs.map(x => square(x, a, b, y, z)), { cross: rnd.of(0.009, 0.014) }), [0, 0, 0], metal(tint));
  // Its seam runs along two edges, folded over and hammered flat
  for (const s of [-1, 1]) kit.box('zincked', long - 0.03, 0.013, 0.004, [(x0 + x1) / 2, y + s * (b / 2 - 0.012) - 0.0065, z + s * (a / 2 + 0.001)], { tint: DULL, edge: 0 });
  // Every second metre a rod inside holds the sides apart, its washers are seen outside
  if (a > 0.4) for (const x of xs.slice(1, -1)) { cyl(kit, 'iron', 0.006, a, [x, y, z], { lie: 'z', seg: 6, tint: DULL }); for (const s of [-1, 1]) { cyl(kit, 'iron', 0.02, 0.004, [x, y, z + s * (a / 2 + 0.002)], { lie: 'z', seg: 12, tint: '#7d8486' }); cyl(kit, 'iron', 0.009, 0.012, [x, y, z + s * (a / 2 + 0.006)], { lie: 'z', seg: 6, tint: '#a9b0b2' }); } }
  for (const [i, x] of [x0, x1].entries()) if (ends[i]) rim(kit, x, a, b, y, z, i ? 1 : -1, { bolts: bolts[i] });
}
// Clamps that hold two flanges together, and what seals them
function joined(kit, x, a, b, y, z) {
  kit.put('rubber', skins([square(x - 0.0025, a + 0.054, b + 0.054, y, z), square(x + 0.0025, a + 0.054, b + 0.054, y, z)], { closed: false }), [0, 0, 0], { tint: BLACK });
  for (const u of [-1, 1]) for (const k of [-0.5, 0.5]) { kit.box('iron', 0.03, 0.045, 0.014, [x, y + k * b * 0.6 - 0.022, z + u * (a / 2 + RIM + 0.004)], { tint: '#878f92', edge: 0.003 }); kit.box('iron', 0.03, 0.014, 0.045, [x, y + u * (b / 2 + RIM + 0.004) - 0.007, z + k * a * 0.6], { tint: '#878f92', edge: 0.003 }); }
}
// Turns in the plane of x and z around a point `near` m beside its side, with vanes that lead the air around
function elbow(kit, rnd, a, b, near) {
  const tint = shade(rnd, ZINC, 0.05), n = 7, R = near + a / 2, at = (t, u, v) => [sin(t) * (R + u), v, cos(t) * (R + u) - R], rings = Array.from({ length: n + 1 }, (_, i) => square(0, a, b).map(([, y, z]) => at(i / n * PI / 2, z, y)));
  const straight = 0.05, before = square(-straight, a, b), after = square(0, a, b).map(([, y, z]) => { const [p, q, r] = at(PI / 2, z, y); return [p, q, r - straight]; });
  kit.put('zincked', skins([before, ...rings, after]), [0, 0, 0], metal(tint)); rim(kit, -straight, a, b, 0, 0, -1, { bolts: false }); kit.within([R, 0, -R - straight], PI / 2, () => rim(kit, 0, a, b, 0, 0, 1, { bolts: false }));
  for (const k of [-0.22, 0.1]) { const vane = [1, -1].map(s => Array.from({ length: n + 1 }, (_, i) => at(i / n * PI / 2, k * a + s * 0.002, 0))); const pos = []; for (const [s, line] of vane.entries()) for (let i = 0; i < n; i++) { const [p, q] = [line[i], line[i + 1]], quad = [[p, -1], [q, -1], [q, 1], [p, -1], [q, 1], [p, 1]]; for (const [c, h] of s ? quad.reverse() : quad) pos.push(c[0], h * b / 2, c[2]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); kit.put('iron', g, [0, 0, 0], { tint: '#6d7578' }); }
  for (const s of [-1, 1]) kit.put('iron', sweep(rings.map(r => { const [x, y, z] = r[s > 0 ? 2 : 3]; return [x, y - 0.006, z]; }), 0.005, { seg: 5 }), [0, 0, 0], { tint: DULL });
}
// From a rectangle to a circle, then the collar for a round one. Along x from 0
function reducer(kit, rnd, a, b, r, long) {
  const n = 24, S = Array.from({ length: 6 }, (_, i) => i / 5), from = around(0, n, 0, a, b), to = around(long, n, r), mix = k => from.map((p, i) => p.map((v, q) => v + (to[i][q] - v) * k));
  kit.put('zincked', skins([...S.map(mix), around(long + 0.09, n, r)]), [0, 0, 0], metal(shade(rnd, ZINC, 0.05))); rim(kit, 0, a, b, 0, 0, -1, { bolts: false });
  for (const [x, k] of [[long + 0.02, 0.004], [long + 0.06, 0.003]]) kit.put('zincked', new THREE.TorusGeometry(r, k, 4, n).rotateY(PI / 2), [x, 0, 0], { tint: DULL });
}
// A round one wound from a strip, its seam goes around it like a thread. cap = colour of the lid at its end
function spiral(kit, rnd, long, r, { cap = null, seg = 24 } = {}) {
  const tint = shade(rnd, ZINC, 0.05), turns = long / 0.115, n = Math.ceil(turns * 18), h = long / 2;
  kit.put('zincked', hollow([[-h, 0, 0], [h, 0, 0]], r, { thick: 0.003, seg, metres: 0.5 }), [0, 0, 0], metal(tint));
  kit.put('zincked', sweep(Array.from({ length: n + 1 }, (_, i) => { const t = i / 18 * 2 * PI; return [-h + long * i / n, cos(t) * (r + 0.0005), sin(t) * (r + 0.0005)]; }), 0.0036, { seg: 4, metres: 0.5 }), [0, 0, 0], { uv: 'own', tint: DULL });
  if (cap) { const lid = [[0, 0.012], [r * 0.82, 0.012], [r * 0.86, 0.018], [r + 0.007, 0.018], [r + 0.009, 0.012], [r + 0.007, -0.05], [r + 0.001, -0.052]].reverse().map(p => new THREE.Vector2(...p)); kit.put('plastic', new THREE.LatheGeometry(lid, seg).rotateZ(-PI / 2), [h, 0, 0], { tint: cap }); }
}
// A soft one of foil over a spring, along a line
function flexible(kit, line, r, { tint = '#d9dddf', step = 0.015, seg = 12 } = {}) {
  const c = new THREE.CatmullRomCurve3(line.map(p => V(...p)), false, 'catmullrom', 0.5), n = round(c.getLength() / step), points = c.getSpacedPoints(n);
  kit.put('zincked', hollow(points, points.map((_, i) => r - (i % 2) * step * 0.55), { thick: 0.003, seg, metres: 0.5 }), [0, 0, 0], metal(tint));
}
// Foil that keeps the dust out of an open end which looks to -x: drawn tight, stuck around the flange, slit by somebody
function cover(kit, x, a, b, y, z, seed) {
  const n = 12, pos = [], uv = [], index = [], w = a + 0.05, h = b + 0.05;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n - 0.5, v = j / n - 0.5, k = (1 - 4 * u * u) * (1 - 4 * v * v), fold = 0.006 * sin(u * 21 + v * 9 + seed) + 0.005 * sin(v * 27 - u * 13 + seed * 2); pos.push(x + k * 0.035 + fold * Math.min(1, k * 4) - 0.002, y + v * h, z + u * w); uv.push(i / n, j / n); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * (n + 1) + i, q = o + n + 1; if (i + j > 15 && i > 7) continue; index.push(o, o + 1, q + 1, o, q + 1, q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); kit.put('plastic', g, [0, 0, 0], { tint: '#5f8fae' });
  for (const s of [-1, 1]) { kit.box('plastic', 0.04, 0.003, w + 0.012, [x + 0.012, y + s * (h / 2 + 0.006) - 0.0015, z], { tint: '#b9a56a', edge: 0 }); kit.box('plastic', 0.04, h + 0.01, 0.003, [x + 0.012, y - h / 2 - 0.005, z + s * (w / 2 + 0.006)], { tint: '#b9a56a', edge: 0 }); }
}
// What the air comes out of: frames one in the other, face up
function diffuser(kit, size) {
  for (const [i, k] of [1, 0.74, 0.5, 0.27].entries()) { const s = size * k, y = 0.028 - i * 0.004, line = [[0, y - 0.022], [0, y], [0.016, y], [0.05, y - 0.024]]; kit.put('painted', skins(line.map(([e, h]) => [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([u, v]) => [u * (s / 2 - e), h, v * (s / 2 - e)])), { closed: false }), [0, 0, 0], { tint: '#d7dad6' }); }
  kit.box('dark', size - 0.05, 0.004, size - 0.05, [0, 0, 0], { edge: 0 }); kit.box('painted', size * 0.13, 0.006, size * 0.13, [0, 0.014, 0], { tint: '#d7dad6', edge: 0.002 });
}

// ---- The stack ----
export function ducts(kit, rnd) {
  const [[w, , d]] = PIECES.ducts, A = 0.5, B = 0.44, y1 = 0.1 + RIM + B / 2, y2 = 0.1 + 2 * RIM + B, pen = rnd.pick(['up', 'crawl']);
  kit.within([0, 0, 0], rnd() < 0.5 ? 0 : PI, () => {   // either end first
    for (const x of [-0.95, 0, 0.95]) kit.box('ply', 0.1, 0.1, d - 0.02, [x, 0, 0], { tint: shade(rnd, '#8a7350'), edge: 0.005, uv: 'grain', hit: 'wood' });
    // Below: two that are joined already, one with foil over its end, one that turns round
    box(kit, rnd, -w / 2 + 0.005, 0.0, A, B, y1, -0.31, { bolts: [false, true] }); box(kit, rnd, 0.005, w / 2 - 0.005, A, B, y1, -0.31, { bolts: [true, false] }); joined(kit, 0.0025, A, B, y1, -0.31);
    box(kit, rnd, -w / 2 + 0.005, -0.06, A, B, y1, 0.31); cover(kit, -w / 2 + 0.003, A, B, y1, 0.31, rnd() * 9);
    kit.within([0.09, y1, 0.31], 0, () => reducer(kit, rnd, A, B, 0.17, 0.3));
    kit.within([0.76, 0.1 + RIM + 0.15, 0.37], 0, () => elbow(kit, rnd, 0.32, 0.3, 0.1));
    // Above: a smaller one, a round one between wedges, a soft one that somebody has thrown there
    const y3 = y2 + RIM + 0.15, x0 = rnd.of(-1.2, -1.05); box(kit, rnd, x0, x0 + 1.35, 0.34, 0.3, y3, -0.33);
    kit.within([rnd.of(-0.42, -0.3), y2 + 0.155, 0.3], rnd.of(-0.03, 0.03), () => { spiral(kit, rnd, 1.62, 0.15, { cap: rnd.pick(['#a3261a', '#c9a227', '#2b5f9a']) }); });
    for (const x of [-0.95, -0.25]) for (const s of [-1, 1]) kit.put('ply', new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [0.09, 0], [0.09, 0.06]].map(p => new THREE.Vector2(...p))), { depth: 0.05, bevelEnabled: false }), [x, y2, 0.3], { turn: s > 0 ? -PI / 2 : PI / 2, tint: '#a58c62', uv: 'grain' });
    const r = 0.08, y = y2 + r + 0.002; flexible(kit, [[0.34, y, -0.44], [0.6, y, -0.47], [0.92, y, -0.46], [1.1, y, -0.31], [0.93, y + 0.005, -0.17], [0.62, y, -0.17], [0.4, y + 0.03, -0.24]].map(([x, v, z]) => [x + 0.06, v, z]), r);
    kit.within([x0 + 0.42, y3 + 0.15 + RIM - 0.02, -0.33], rnd.of(-0.3, 0.3), () => diffuser(kit, 0.32));
    // Screws in a lid, a tube of what seals it
    kit.within([x0 + 0.95, y3 + 0.158, -0.3], 0.5, () => { cyl(kit, 'plastic', 0.025, 0.2, [0, 0.025, 0], { lie: 'x', seg: 14, tint: '#d7dad8' }); cyl(kit, 'plastic', 0.0255, 0.05, [-0.02, 0.025, 0], { lie: 'x', seg: 14, tint: '#a3261a' }); cyl(kit, 'plastic', 0.004, 0.08, [0.14, 0.025, 0], { r2: 0.009, lie: 'x', seg: 8, tint: '#d7dad8' }); });
    for (const [x, turn, z] of [[-0.95, 0, 0.31 + A / 2 + 0.009], [0.7, PI, -0.31 - A / 2 - 0.009]]) kit.put('slips', slip(0.2, 0.1, 'duct'), [x, y1 + 0.04, z], { uv: 'own', turn });
    kit.put('slips', slip(0.34, 0.17, pen), [-0.36, y1 - 0.02, 0.31 + A / 2 + 0.0095], { uv: 'own', turn: [0, 0, rnd.of(-0.08, 0.08)] }); kit.put('slips', slip(0.3, 0.15, 'up'), [-0.5, y1, -0.31 - A / 2 - 0.0095], { uv: 'own', turn: [0, PI, 0.1] });
    kit.put('slips', slipRound(0.1512, 0.17, 0.085, 'duct').rotateX(-PI / 2 + 0.7), [rnd.of(0, 0.1), y2 + 0.155, 0.3], { uv: 'own' });
  });
}

// ---- Under the ceiling ----
export function overhead(kit, rnd, x, y, from, to, top) {
  const A = 0.6, B = 0.36, long = to - from, n = max(1, round(long / 1.3)), step = long / n;
  kit.within([x, y, (from + to) / 2], -PI / 2, () => {   // its x runs along z of the house
    for (let i = 0; i < n; i++) {
      const a = -long / 2 + i * step, b = a + step, last = i === n - 1;
      kit.put('zincked', skins([a, (a + b) / 2, b].map(u => square(u, A, B)), { cross: 0.008, closed: false }), [0, 0, 0], { uv: 'own', tint: shade(rnd, ZINC, 0.06) });
      rim(kit, a, A, B, 0, 0, -1, { far: true }); rim(kit, b, A, B, 0, 0, 1, { far: true }); if (!last) for (const s of [-1, 1]) for (const k of [-0.5, 0.5]) kit.box('iron', 0.03, 0.045, 0.014, [b, k * B * 0.6 - 0.022, s * (A / 2 + RIM + 0.004)], { tint: '#878f92', edge: 0 });
      // It lies on a rail between two rods
      if (i % 2 === 0) { const u = a + step * 0.3; kit.box('iron', 0.04, 0.022, A + 0.2, [u, -B / 2 - 0.024, 0], { tint: DULL, edge: 0 }); for (const s of [-1, 1]) { cyl(kit, 'iron', 0.005, top - y + B / 2 + 0.04, [u, (top - y - B / 2 - 0.04) / 2, s * (A / 2 + 0.06)], { seg: 5, tint: DULL }); cyl(kit, 'iron', 0.011, 0.012, [u, -B / 2 - 0.03, s * (A / 2 + 0.06)], { seg: 6, tint: '#7d8486' }); } }
      if (i % 5 === 2) for (const s of [-1, 1]) kit.put('slips', slip(0.4, 0.2, i % 2 ? 'duct' : 'crawl'), [(a + b) / 2, 0, s * (A / 2 + 0.0095)], { uv: 'own', turn: s > 0 ? 0 : PI });
      // A branch: a round collar, a soft pipe, and what the air would come out of
      if (i % 6 === 2 && step > 0.9) { const s = rnd() < 0.5 ? -1 : 1, u = (a + b) / 2; kit.put('zincked', hollow([[u, 0, s * (A / 2 - 0.01)], [u, 0, s * (A / 2 + 0.11)]], 0.1, { thick: 0.003, seg: 14, metres: 0.5 }), [0, 0, 0], { uv: 'own', tint: DULL });
        flexible(kit, [[u, 0, s * (A / 2 + 0.07)], [u, 0.02, s * (A / 2 + 0.28)], [u + 0.06, 0, s * (A / 2 + 0.5)], [u + 0.05, 0, s * (A / 2 + 0.7)]], 0.104, { step: 0.03, seg: 10 }); kit.put('iron', new THREE.CylinderGeometry(0.108, 0.108, 0.014, 14, 1, true).rotateX(PI / 2), [u, 0, s * (A / 2 + 0.095)], { tint: '#7d8486' });
        kit.within([u + 0.05, -B / 2 + 0.1, s * (A / 2 + 0.86)], 0, () => { kit.box('zincked', 0.36, 0.17, 0.36, [0, 0, 0], { tint: DULL, edge: 0.004 }); kit.within([0, 0, 0], [PI, 0, 0], () => diffuser(kit, 0.42)); for (const q of [-1, 1]) bar(kit, 'iron', [q * 0.15, 0.17, 0], [q * 0.15, top - y + B / 2 - 0.05, 0], 0.004, { tint: DULL, seg: 5 }); }); }
    }
    for (const s of [-1, 1]) kit.put('dark', new THREE.PlaneGeometry(A - 0.01, B - 0.01), [s * (long / 2 - 0.03), 0, 0], { turn: s * PI / 2 });
    kit.shape(new THREE.BoxGeometry(long, B, A), [0, 0, 0], 'metal', 0, { hollow: 0.002 });
  });
}

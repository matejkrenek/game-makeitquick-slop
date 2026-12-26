// What electricians and plumbers have left on the floor: coils of cable, wire and conduit that are really wound, and pipe fittings, some in their box. Things of LITTER in site.js, nobody bumps into them
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { tub } from '../shapes.js';
import { curve, lathe, plug, rod, sweep } from './lines.js';
import { hollow, slip, slipRound } from './sheets.js';
import { cyl, shade } from './site.js';

const { PI, cos, sin, floor, max, min } = Math, V = (x, y, z) => new THREE.Vector3(x, y, z);
const STEEL = '#8f979a', BLACK = '#1b1d1f', RED = '#a3261a', COPPER = '#c07a4c', BLUE = '#2b5f9a', ORANGE = '#c0561b', BRASS = '#b99a4a', PALE = '#d9dbd6', ROW = 0.88;

// ---- Winding ----
// Where the turns lie in a bundle, [out, up] in thicknesses: `wide` beside each other and `high` over each other, every second row half a one further. They are laid there and back
const rows = (wide, high) => Array.from({ length: high }, (_, j) => Array.from({ length: wide - j % 2 }, (_, i) => [i + j % 2 / 2 - (wide - 1) / 2, j * ROW])).flatMap((row, j) => j % 2 ? row.reverse() : row);
// A line r thick wound R wide into these places, each turn a little beside where it should be. n = points a turn, round = how far the whole coil is from a circle
function wound(rnd, R, r, places, { n = 26, loose = 0.5, round = 1 } = {}) {
  const a0 = rnd() * 6, b0 = rnd() * 6, own = places.map(() => [rnd.of(-1, 1), rnd() * 6]), ease = v => v * v * (3 - 2 * v);
  return Array.from({ length: places.length * n + 1 }, (_, i) => {
    const t = i / n, k = min(floor(t), places.length - 1), f = t - k, a = t * 2 * PI, next = min(k + 1, places.length - 1), step = ease(max(0, f - 0.78) / 0.22), mix = (p, q) => p + (q - p) * step, [u, v] = places[k].map((p, j) => mix(p, places[next][j])), off = mix(own[k][0] * sin(a + own[k][1]), own[next][0] * sin(a + own[next][1]));
    const q = R + u * 2 * r + loose * r * off + round * R * (0.03 * sin(2 * a + a0) + 0.016 * sin(3 * a + b0));
    return V(cos(a) * q, r + v * 2 * r + (v ? loose * r * 0.35 * (1 + off) : 0), sin(a) * q);
  });
}
// It goes on from the last turn over the floor for `long` m and bends as it likes
function tail(rnd, line, r, long) {
  const [p, q] = line.slice(-2), way = q.clone().sub(p).setY(0).normalize(), side = V(way.z, 0, -way.x).multiplyScalar(q.dot(V(way.z, 0, -way.x)) > 0 ? 1 : -1), s = rnd.of(0.15, 0.3) * long, at = (d, o) => q.clone().addScaledVector(way, d * long).addScaledVector(side, o).setY(r);
  return [...line, ...curve([q, at(0.22, 0.02), at(0.5, s), at(0.78, s * 0.7), at(1, s * rnd.of(1, 1.6))], 26).slice(1)];
}
const jacket = (kit, line, r, tint, { seg = 7, name = 'jacket', metres = 0.6 } = {}) => kit.put(name, sweep(line, r, { seg, metres }), [0, 0, 0], { uv: 'own', tint });
// A band around the bundle at the angle a: `w` wide and `h` high inside it, `long` m of the bundle are under it
function tie(kit, a, R, w, h, { long = 0.02, name = 'plastic', tint = PALE, y = 0 } = {}) { kit.within([cos(a) * R, y + h / 2, -sin(a) * R], a, () => kit.put(name, tub(w, h, min(w, h) * 0.42, [[0, -long / 2], [-0.0015, -long / 2 + 0.001], [-0.0015, long / 2 - 0.001], [0, long / 2]], { n: 3, band: true }).rotateX(PI / 2), [0, 0, 0], { tint })); }
// A cable tie with its head and the end that nobody has cut off
function zip(kit, rnd, a, R, w, h, tint) { tie(kit, a, R, w, h, { long: 0.005, tint }); kit.within([cos(a) * R, h, -sin(a) * R], a, () => { kit.box('plastic', 0.009, 0.007, 0.008, [w * 0.1, 0, 0], { tint, edge: 0.0015 }); kit.put('plastic', sweep(curve([[w * 0.1, 0.004, 0], [w * 0.1 + 0.03, 0.014, rnd.of(-0.01, 0.01)], [w * 0.1 + 0.055, 0.01 + rnd.of(0, 0.012), rnd.of(-0.02, 0.02)]], 5), 0.0018, { seg: 4 }), [0, 0, 0], { tint }); }); }
// Where a thick cable was cut: its cores in their colours, bare at the tips
function cut(kit, rnd, line, r) {
  const e = line.at(-1), way = e.clone().sub(line.at(-2)).normalize(), side = V(way.z, 0, -way.x), up = V(0, 1, 0), to = (d, a, q) => e.clone().addScaledVector(way, d).addScaledVector(side, cos(a) * q).addScaledVector(up, sin(a) * q);
  lathe(kit, 'rubber', [[r, 0], [r * 0.82, 0.001], [0, 0.001]], e, way, { seg: 10, tint: '#55585a' });
  for (const [i, tint] of ['#6b4a2a', BLUE, '#6d8a2a', '#2a2c2e'].entries()) { const a = i * PI / 2 + 0.6, far = rnd.of(1, 1.7), line = [to(-0.01, a, r * 0.45), to(0.03, a, r * 0.5), to(0.075, a, r * 0.6 * far)]; kit.put('jacket', sweep(curve(line, 5), r * 0.33, { seg: 7, metres: 9, caps: true }), [0, 0, 0], { uv: 'own', tint }); const p = curve(line, 5); rod(kit, 'iron', r * 0.23, p.at(-1), p.at(-1).clone().add(p.at(-1).clone().sub(p.at(-2)).setLength(0.022)), { seg: 7, tint: COPPER }); }
}
// The other half of a plug, with its flap
function socket(kit, at, way, tint) {
  lathe(kit, 'rubber', [[0.012, -0.05], [0.018, -0.046], [0.018, -0.03], [0.022, -0.026], [0.024, 0]], at, way, { seg: 12, tint: BLACK }); lathe(kit, 'plastic', [[0.022, -0.002], [0.03, 0.008], [0.031, 0.06], [0.037, 0.064], [0.038, 0.1], [0.034, 0.102], [0.032, 0.085], [0, 0.085]], at, way, { seg: 16, tint });
  const t = way.clone().normalize(), up = V(0, 1, 0); up.addScaledVector(t, -up.dot(t)).normalize(); const q = at.clone().addScaledVector(t, 0.104).addScaledVector(up, 0.05); lathe(kit, 'plastic', [[0, -0.003], [0.037, -0.003], [0.038, 0], [0.036, 0.004], [0, 0.005]], q, t.clone().multiplyScalar(0.75).addScaledVector(up, 0.66), { seg: 16, tint });
}

const COILS = {
  // A lead with a plug at one end and a socket at the other, which lies inside
  lead(kit, rnd) {
    const r = 0.0085, R = 0.21, w = 0.074, tint = rnd.pick([ORANGE, ORANGE, '#b98a1e', '#2f4f74', BLACK]), ends = rnd.pick([BLUE, RED, BLACK]), line = wound(rnd, R, r, [...rows(4, 3), ...rows(3, 1).map(([u]) => [u, 3 * ROW])], { loose: 0.8 }), first = line[0], out = tail(rnd, line, r, rnd.of(0.7, 1));
    const inside = curve([[0.0, r + 0.022, 0.07], [0.03, r + 0.016, -0.03], [0.1, r + 0.004, -0.12], [first.x * 0.86, r, -0.09], first, line[1]], 18).slice(0, -3);
    jacket(kit, [...inside, ...out], r, tint, { seg: 6 }); socket(kit, V(0, r + 0.024, 0.075), V(-0.25, 0.02, 1), ends); plug(kit, out.at(-1).clone().setY(0.026), out.at(-1).clone().sub(out.at(-2)), ends, 0.011);
    for (const a of [0.9, 2.9, 4.7]) zip(kit, rnd, a, R, w, 0.066, a > 4 ? BLACK : PALE);
  },
  // Thick cable for the machines, tied with tape
  power(kit, rnd) {
    const r = 0.0165, R = 0.31, w = 0.106, line = wound(rnd, R, r, rows(3, 3), { n: 36, loose: 0.3, round: 0.2 }), out = tail(rnd, line, r, rnd.of(0.45, 0.65)), first = line[0].clone().sub(line[1]);
    jacket(kit, out, r, BLACK, { seg: 9 }); cut(kit, rnd, out, r); lathe(kit, 'plastic', [[r + 0.003, -0.05], [r + 0.0035, 0.006], [r * 0.6, 0.016], [0, 0.017]], line[0], first, { seg: 10, tint: RED });
    for (const a of [0.8, 2.5, 4.1, 5.6]) tie(kit, a, R, w + 0.003, 0.101, { long: 0.05, tint: rnd() < 0.75 ? '#c9a227' : RED });
    // Its tag on a wire
    kit.put('iron', sweep(curve([[R + 0.05, 0.08, 0.02], [R + 0.075, 0.05, 0.03], [R + 0.1, 0.012, 0.04]], 6), 0.0012, { seg: 4 }), [0, 0, 0], { tint: STEEL }); kit.within([R + 0.17, 0.006, 0.06], rnd.of(-0.4, 0.4), () => { kit.box('plastic', 0.16, 0.0025, 0.08, [0, -0.002, 0], { tint: '#d9a514', edge: 0 }); kit.put('slips', slip(0.16, 0.08, 'cable').rotateX(-PI / 2), [0, 0.001, 0], { uv: 'own' }); });
  },
  // Rings of wire for sockets in their film, one on the other, the last one is in use
  wire(kit, rnd) {
    const r = 0.0042, tints = ['#6b4a2a', '#2b5f9a', '#6d8a2a', '#2a2c2e'].map(c => [rnd(), c]).sort((a, b) => a[0] - b[0]).slice(1).map(p => p[1]);
    for (const [i, tint] of tints.entries()) kit.within([rnd.of(-0.02, 0.02) + (i === 2 ? 0.19 : 0), i === 2 ? 0 : i * 0.075, i === 2 ? 0.17 : rnd.of(-0.02, 0.02)], rnd() * 6, () => {
      // Its windings are ridges of one body
      const near = 0.062, high = 8, wide = 6, out = near + wide * 2 * r, up = high * 2 * r, edge = [];
      for (let k = 0; k < high; k++) edge.push([out - r, k * 2 * r], [out, (k * 2 + 1) * r]); for (let k = 0; k < wide; k++) edge.push([out - k * 2 * r, up - r], [out - (k * 2 + 1) * r, up]); for (let k = high; k-- > 0;) edge.push([near + r, (k * 2 + 2) * r], [near, (k * 2 + 1) * r]); edge.push([out - r, 0]);
      kit.put('plastic', toCreasedNormals(new THREE.LatheGeometry(edge.map(p => new THREE.Vector2(...p)), 28), 0.5), [0, 0, 0], { tint: shade(rnd, tint, 0.06) });
      for (const a of i === 2 ? [2.2] : [0.3, 1.87, 3.44, 5.01]) tie(kit, a, (near + out) / 2, out - near + 0.001, up + 0.001, { long: i === 2 ? 0.014 : 0.03, tint: PALE });
      if (i === 1) kit.put('slips', slip(0.15, 0.075, 'wire').rotateX(-PI / 2), [0, up + 0.004, near + 0.01], { uv: 'own' });
      if (i === 2) { const line = curve([[out - r, 0.03, 0], [out, 0.022, -0.08], [out + 0.05, r, -0.18], [out + 0.17, r, -0.2], [out + 0.21, r, -0.05], [out + 0.31, r + 0.03, 0.02]], 22); kit.put('plastic', sweep(line, r, { seg: 5, caps: true }), [0, 0, 0], { tint }); const e = line.at(-1); rod(kit, 'iron', r * 0.55, e, e.clone().add(e.clone().sub(line.at(-2)).setLength(0.02)), { seg: 5, tint: COPPER }); }
    });
  }
};
export function coil(kit, rnd) { COILS[rnd.pick(['lead', 'lead', 'power', 'wire'])](kit, rnd); }

// Conduit in rings of 50 m, held by film. A wire to pull the cables through looks out of its end
export function conduit(kit, rnd) {
  const r = 0.0125, R = 0.27, used = rnd() < 0.5, high = used ? 4 : 6, wide = 4, w = wide * 2 * r + 0.006, h = ((high - 1) * ROW + 1) * 2 * r + 0.008, tint = rnd.pick([ORANGE, '#b9bcb7', '#3a4a5a', '#3d6b45']), line = wound(rnd, R, r, rows(wide, high), { n: 24, loose: 0.25, round: 0.25 }), last = line.at(-1).y;
  const [p, q] = line.slice(-2), way = q.clone().sub(p).setY(0).normalize(), out = V(q.x, 0, q.z).normalize(), at = (d, o, y) => q.clone().addScaledVector(way, d).addScaledVector(out, o).setY(y);
  const end = curve([q, at(0.12, 0.03, last + 0.004), at(0.27, 0.13, last * 0.55), at(0.38, 0.26, r + 0.01), at(0.46, 0.42, r), at(0.45, 0.6, r)], 30);
  jacket(kit, [...line, ...end.slice(1, -4)], r, tint, { name: 'ribbed', metres: 0.036, seg: 6 });
  // The last piece has real rings, one stands right over it
  const tip = new THREE.CatmullRomCurve3(end.slice(-6)).getSpacedPoints(36); kit.put('plastic', hollow(tip, tip.map((_, i) => r - (i % 2) * 0.0022), { thick: 0.0016, seg: 10, inner: 0.25 }), [0, 0, 0], { tint: shade(rnd, tint, 0.02) });
  const e = tip.at(-1), on = e.clone().sub(tip.at(-4)).normalize(), aside = V(on.z, 0, -on.x); kit.put('iron', sweep(curve([e.clone().addScaledVector(on, -0.05), e.clone().addScaledVector(on, 0.05), e.clone().addScaledVector(on, 0.12).addScaledVector(aside, 0.03).setY(0.035), e.clone().addScaledVector(on, 0.13).addScaledVector(aside, 0.07).setY(0.02), e.clone().addScaledVector(on, 0.09).addScaledVector(aside, 0.08).setY(0.004)], 16), 0.0013, { seg: 4 }), [0, 0, 0], { tint: '#b4babc' });
  for (const [i, a] of [0.5, 2.1, 3.6, 5.2].entries()) if (!used || i !== 2) tie(kit, a, R, w + 0.004, h, { long: 0.055, tint: '#d3d6d1' });
  kit.within([cos(2.1) * R, 0, -sin(2.1) * R], 2.1 + PI / 2, () => kit.put('slips', slip(0.17, 0.085, 'conduit').rotateX(-PI / 2), [0, h + 0.011, 0], { uv: 'own', turn: PI }));
}

// ---- Fittings ----
// r = of the pipe, rim(out) makes the end of a socket: [m from the end, m thicker] from the inside to the outside
const KINDS = {
  drain: { r: 0.05, name: 'plastic', tint: '#b5602c', wall: 0.004, turn: 0.055, arm: 0.075, rim: [[0.062, 0], [0.058, 0.005], [0.032, 0.005], [0.03, 0.0105], [0.014, 0.0105], [0.012, 0.005], [0, 0.005]] },
  iron: { r: 0.029, name: 'zincked', tint: '#8f9799', wall: 0.006, turn: 0.036, arm: 0.046, rim: [[0.024, 0], [0.021, 0.004], [0.013, 0.005], [0.011, 0.0085], [0.002, 0.0085], [0, 0.006]] },
  copper: { r: 0.0215, name: 'tube', tint: COPPER, wall: 0.0025, turn: 0.034, arm: 0.05, rim: [[0.03, 0], [0.028, 0.0025], [0.013, 0.0025], [0.011, 0.006], [0.004, 0.006], [0.002, 0.0025], [0, 0.0025]] }
};
// A pipe between two ends that both have a rim, or only the second one
function part(kit, k, line, { both = true, tint = k.tint, seg = k.r > 0.04 ? 14 : 10 } = {}) {
  const pts = [], out = [], a = line[0], b = line.at(-1), inA = line[1].clone().sub(a).normalize(), inB = line.at(-2).clone().sub(b).normalize(), deep = k.rim[0][0];
  if (both) for (const [d, t] of k.rim.slice().reverse()) { pts.push(a.clone().addScaledVector(inA, d)); out.push(k.r + t); } else { pts.push(a); out.push(k.r); }
  for (const p of line.slice(1, -1)) if ((!both || p.distanceTo(a) > deep + 1e-4) && p.distanceTo(b) > deep + 1e-4) { pts.push(p); out.push(k.r); }
  for (const [d, t] of k.rim) { pts.push(b.clone().addScaledVector(inB, d)); out.push(k.r + t); }
  kit.put(k.name, hollow(pts, out, { thick: k.wall, seg, inner: 0.35 }), [0, 0, 0], { uv: 'own', tint });
}
const PARTS = {
  // They lie in the plane of x and z
  elbow(kit, k, tint, angle = PI / 2) { const n = 4, line = [V(-k.arm - k.turn, 0, 0)]; for (let i = 0; i <= n; i++) { const a = i / n * angle; line.push(V(-k.turn + sin(a) * k.turn, 0, k.turn - cos(a) * k.turn)); } const e = line.at(-1); line.push(V(e.x + cos(angle) * k.arm, 0, e.z + sin(angle) * k.arm)); part(kit, k, line, { tint }); },
  bend(kit, k, tint) { PARTS.elbow(kit, k, tint, PI / 4); },
  tee(kit, k, tint) { const h = k.arm + k.r; part(kit, k, [V(-h, 0, 0), V(0, 0, 0), V(h, 0, 0)], { tint }); part(kit, k, [V(0, 0, k.r * 0.9), V(0, 0, k.r * 0.95), V(0, 0, h + k.r * 0.4)], { tint, both: false }); kit.put('dark', new THREE.CircleGeometry(k.r * 0.8, 12), [0, 0, k.r * 1.05], {}); },
  sleeve(kit, k, tint) { part(kit, k, [V(-k.arm, 0, 0), V(0, 0, 0), V(k.arm, 0, 0)], { tint }); },
  lid(kit, k, tint) { const r = k.r; lathe(kit, k.name, [[r * 0.9, 0], [r + 0.004, 0], [r + 0.004, 0.012], [r + 0.001, 0.016], [r, 0.018], [r * 0.66, 0.012], [0, 0.012]], [0, -r, 0], [0, 1, 0], { seg: 18, tint }); }
};
// Between two sockets of iron: thread, a hexagon, thread
function nipple(kit, r) { const thread = s => Array.from({ length: 13 }, (_, i) => [r - 0.004 - i % 2 * 0.002, s * (0.011 + i * 0.0016)]).sort((a, b) => a[1] - b[1]); for (const s of [-1, 1]) kit.put('iron', toCreasedNormals(new THREE.LatheGeometry(thread(s).map(p => new THREE.Vector2(...p)), 14).rotateZ(PI / 2), 0.5), [0, 0, 0], { tint: BRASS }); cyl(kit, 'iron', r + 0.004, 0.022, [0, 0, 0], { lie: 'x', seg: 6, tint: BRASS }); cyl(kit, 'dark', r * 0.6, 0.061, [0, 0, 0], { lie: 'x', seg: 12 }); }
// What was left over: a piece of pipe, a box of them, some beside it
export function fittings(kit, rnd) {
  const id = rnd.pick(['drain', 'iron', 'copper']), k = KINDS[id], tint = id === 'drain' ? rnd.pick(['#b5602c', '#8f9698']) : k.tint, names = Object.keys(PARTS), one = (name, at, turn) => kit.within(at, turn, () => PARTS[name](kit, k, shade(rnd, tint, 0.08))), low = k.r + k.rim.reduce((a, [, t]) => max(a, t), 0);
  // The box, the flap at its front is torn off
  const big = id === 'drain', w = big ? 0.54 : 0.4, d = big ? 0.42 : 0.3, h = big ? 0.27 : 0.21, card = shade(rnd, '#a8855a', 0.08), wall = { tint: card, edge: 0 };
  kit.within([big ? -0.36 : -0.3, 0, 0.1], rnd.of(-0.25, 0.25), () => {
    for (const s of [-1, 1]) { kit.box('card', w, h, 0.005, [0, 0, s * d / 2], wall); kit.box('card', 0.005, h, d, [s * w / 2, 0, 0], wall); }
    kit.box('card', w, 0.004, d, [0, 0.001, 0], { tint: '#6d5638', edge: 0 }); kit.box('dark', w - 0.02, 0.03, d - 0.02, [0, 0.004, 0], { edge: 0 });
    for (const [turn, long, z, lean] of [[PI, w, d / 2, rnd.of(1.7, 2.3)], [PI / 2, d, w / 2, rnd.of(1.9, 2.7)], [-PI / 2, d, w / 2, rnd.of(0.7, 1.4)]]) kit.within([0, 0, 0], turn, () => kit.within([0, h, z], [lean, 0, 0], () => { kit.box('card', long - 0.006, 0.145, 0.004, [0, 0, 0], { tint: shade(rnd, card, 0.06), edge: 0 }); kit.box('card', long - 0.03, 0.003, 0.0048, [0, 0.004, 0], { tint: '#7d6341', edge: 0 }); }));
    kit.put('slips', slip(0.3, 0.15, 'box'), [0, h * 0.5, d / 2 + 0.0032], { uv: 'own' }); kit.put('slips', slip(0.3, 0.15, 'box'), [0, h * 0.5, -d / 2 - 0.0032], { uv: 'own', turn: PI });
    kit.box('plastic', 0.05, 0.001, d + 0.006, [0.02, 0, 0], { tint: '#b9a56a', edge: 0 }); for (const s of [-1, 1]) kit.box('plastic', 0.05, 0.06, 0.001, [0.02, 0, s * (d / 2 + 0.003)], { tint: '#b9a56a', edge: 0 });
    const n = big ? 4 : 7; for (let i = 0; i < n; i++) one(rnd.pick(big ? ['elbow', 'bend', 'sleeve', 'lid'] : names), big ? [(i % 3 - 1) * 0.14, 0.1 + (i > 2) * 0.09, (i % 2 - 0.5) * 0.09] : [(i % 3 - 1) * 0.115, 0.06 + floor(i / 3) % 3 * 0.045 + rnd.of(0, 0.02), (floor(i / 3) % 3 - 1) * 0.075 + rnd.of(-0.02, 0.02)], [rnd.of(-0.5, 0.5), rnd() * 6, rnd.of(-0.35, 0.35)]);
  });
  // A piece that was sawn off, its edge is bright
  const long = rnd.of(0.55, 0.8); kit.within([0.32, k.r, 0.44], rnd.of(-0.2, 0.2), () => { kit.put(k.name, hollow([[-long / 2, 0, 0], [long / 2, 0, 0]], k.r, { thick: k.wall, seg: 18, inner: 0.35 }), [0, 0, 0], { uv: 'own', tint }); for (const s of [-1, 1]) lathe(kit, 'iron', [[k.r - k.wall, 0.0006], [k.r + 0.0004, 0.0006], [k.r + 0.0004, -0.002]].reverse(), [s * long / 2, 0, 0], [s, 0, 0], { seg: 18, tint: '#' + new THREE.Color(tint).lerp(new THREE.Color('#fff'), 0.45).getHexString() }); });
  for (const [name, x, z] of [['elbow', 0.14, 0.08], ['tee', 0.42, 0.16], [rnd.pick(names), 0.62, -0.05], ['sleeve', 0.2, -0.14]]) one(name, [x + rnd.of(-0.03, 0.03), low, z + rnd.of(-0.03, 0.03)], rnd() * 6);
  if (id === 'iron') for (const [x, z] of [[0.36, -0.08], [0.52, 0.3], [0.05, 0.3]]) kit.within([x, 0.029, z], rnd() * 6, () => nipple(kit, 0.029));
  // Rings of rubber, a roll of tape for threads, a tin of glue with its lid beside it
  for (let i = 0; i < 4; i++) kit.put('rubber', new THREE.TorusGeometry(k.r * 0.9, 0.0035, 5, 18).rotateX(PI / 2), [rnd.of(0, 0.6), 0.0035, rnd.of(-0.25, 0.35)], { tint: BLACK });
  if (id === 'drain') kit.within([0.02, 0, -0.2], rnd() * 6, () => { cyl(kit, 'iron', 0.044, 0.1, [0, 0.05, 0], { seg: 20, tint: STEEL }); kit.put('slips', slipRound(0.0446, 0.2, 0.09, 'glue', 14), [0, 0.05, 0], { uv: 'own' }); kit.put('iron', new THREE.TorusGeometry(0.043, 0.003, 5, 20).rotateX(PI / 2), [0, 0.1, 0], { tint: PALE }); cyl(kit, 'dark', 0.04, 0.002, [0, 0.1, 0], { seg: 16 }); cyl(kit, 'iron', 0.034, 0.012, [0.11, 0.006, 0.03], { seg: 18, tint: PALE }); rod(kit, 'iron', 0.0025, [0.11, 0.01, 0.03], [0.16, 0.02, 0.08], { tint: STEEL, seg: 5 }); cyl(kit, 'rubber', 0.008, 0.028, [0.165, 0.021, 0.085], { lie: 'x', seg: 8, tint: '#4a4238', turn: -0.8 }); });
  else kit.within([0.04, 0, -0.18], rnd() * 6, () => { lathe(kit, 'plastic', [[0.012, 0], [0.032, 0], [0.032, 0.003], [0.027, 0.003], [0.027, 0.016], [0.032, 0.016], [0.032, 0.019], [0.012, 0.019], [0.012, 0]], [0, 0, 0], [0, 1, 0], { seg: 20, tint: BLUE }); lathe(kit, 'paper', [[0.0275, 0.003], [0.0275, 0.016]], [0, 0, 0], [0, 1, 0], { seg: 20, tint: '#e4e4de' }); kit.put('paper', new THREE.PlaneGeometry(0.13, 0.013, 8, 1).rotateX(-PI / 2), [0.085, 0.002, 0.02], { tint: '#e4e4de' }); });
}

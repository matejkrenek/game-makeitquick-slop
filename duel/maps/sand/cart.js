// The carts of the sand map: two tall wheels, a body of old boards on two long shafts and something to sell on it. One of them has lost its wheel.
//   cart(kit, rnd, { kind });   kind = one of CARTS, by chance when it is left out. kit = createKit() of ../large/kit.js, drawn around the middle of the body, the shafts to +x
// Stops are here too: bullets meet what is drawn (`hit`), people the box of the body and a low one over the shafts. A cart needs 3.4 x 1.5 m.
// It has no materials of its own, all of them are of the map and take the colour of a vertex on top, so a cart costs no draws. About 6 000 triangles is the most (tools/tests/carts.test.js), whoever adds something takes something else away. From a distance the kit makes simpler shapes of it (`afar`)
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { corners, form, ring, sweep } from '../../../arena/maps/shapes.js';

const { PI, sin, cos, abs, max, min, sign } = Math;
const BED = 0.74, AXLE = [-0.12, 0.5, 0.69], R = 0.5;   // m: how high the boards lie, where a wheel is, how large
const v3 = p => new THREE.Vector3(...p), flat = g => toCreasedNormals(g, 0.6);
const LOADS = { sacks, jars, rugs, fruit };
export const CARTS = [...Object.keys(LOADS), 'broken'];

export function cart(kit, rnd, { kind = rnd.pick(CARTS) } = {}) {
  const broken = kind === 'broken', paint = { sacks: null, jars: [0.86, 1.02, 1.04], rugs: [1.12, 0.86, 0.72], fruit: [0.8, 0.95, 0.76] }[kind] ?? null;
  // Without a wheel it lies on the end of its axle, on the other wheel and on its shafts. The wheel and what was left are on it
  kit.within([0, broken ? -0.207 : 0, 0], broken ? [0.305, 0, -0.085] : 0, () => {
    body(kit, rnd, paint, broken); gear(kit, rnd);
    for (const s of broken ? [-1] : [-1, 1]) kit.within([AXLE[0], AXLE[1], s * AXLE[2]], [0, s < 0 ? PI : 0, 0], () => wheel(kit, rnd));
    if (broken) { kit.within([-0.38, BED + 0.118, 0], [-PI / 2 + 0.05, 0.05, 0], () => wheel(kit, rnd, 3)); kit.within([0.6, BED + 0.016, 0.14], PI / 2 + 0.3, () => sack(kit, rnd)); }
    else { prop(kit, rnd); LOADS[kind](kit, rnd); }
  });
  if (broken) kit.within([1.62, 0, 0.02], 0.4, () => sack(kit, rnd));
  kit.solid(2.1, { sacks: 1.16, jars: 1.15, rugs: 1.16, fruit: 1.12, broken: 1 }[kind], broken ? 1.6 : 1.5, [0, 0, broken ? 0.13 : 0], 'wood', { shot: false, cases: true, cut: 4 });
  kit.solid(1.3, 0.65, 0.84, [1.7, 0, 0], 'wood', { shot: false, cut: 3 });
}

// ---- Wood and iron ----
const tone = (rnd, k = 0.16, [r, g, b] = [1, 1, 1]) => { const v = 1 + (rnd() - 0.5) * 2 * k, w = (rnd() - 0.5) * 0.06; return new THREE.Color(r * v * (1 + w), g * v, b * v * (1 - w)); };
const RUST = [2.7, 1.55, 1.05], DARK = [1.2, 1.1, 1];
// A beam through points, w across and h up, thinner at its ends when `size` says so. r = its edges are cut off
function beam(kit, rnd, points, w, h, { size, color, up = [0, 1, 0], r = 0, much = 0.16, name = 'wood', hit = 'wood' } = {}) {
  const section = r ? corners(w, h, r, 1) : [[w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2], [w / 2, -h / 2]];
  kit.put(name, flat(sweep(points.map(p => p.isVector3 ? p : v3(p)), section, { up, size })), [0, 0, 0], { tint: tone(rnd, much, color), uv: 'grain', hit });
}
// An old board from a to b: never quite straight, its ends not in one line with the others
function board(kit, rnd, a, b, w, h, o = {}) {
  const A = v3(a), B = v3(b), way = B.clone().sub(A).normalize(), up = v3(o.up ?? [0, 1, 0]), side = up.clone().cross(way).normalize(), slip = (e = 0.018) => (rnd() - 0.5) * e;
  for (const p of [A, B]) p.addScaledVector(way, slip()).addScaledVector(side, slip(0.007)).addScaledVector(up, slip(0.008));
  beam(kit, rnd, [A, B], w, h, o);
}
// Turned: [[radius, how far along], ...] along z
const lathe = (kit, name, profile, at, { seg = 16, ...o } = {}) => { const line = profile.map(p => new THREE.Vector2(...p)); kit.put(name, flat(new THREE.LatheGeometry(line[0].y > line.at(-1).y ? line.reverse() : line, seg).rotateX(PI / 2)), at, o); };
// The head of a forged nail with four faces, looking along `turn`
const HEAD = new THREE.ConeGeometry(0.014, 0.007, 4, 1, true).toNonIndexed().rotateX(PI / 2).translate(0, 0, 0.0035); HEAD.computeVertexNormals();
const nail = (kit, rnd, at, turn = 0) => kit.put('iron', HEAD, at, { turn, tint: tone(rnd, 0.3, RUST) });
const strap = (kit, rnd, w, h, d, at, turn = 0) => kit.box('iron', w, h, d, at, { turn, edge: 0, tint: tone(rnd, 0.25, RUST) });

// Rope wound n times around something of radius r, along z: one shape with waves, not a ring for each turn
function wound(kit, rnd, r, n, at, { turn = 0, scale = 1, thick = 0.014, seg = 9, color } = {}) {
  const line = [[r - 0.004, 0]]; for (let i = 0; i < n; i++) line.push([r + 0.007, (i + 0.5) * thick], [r - 0.001, (i + 1) * thick]);
  kit.put('rope', new THREE.LatheGeometry(line.map(p => new THREE.Vector2(...p)), seg).rotateX(PI / 2).translate(0, 0, -n * thick / 2), at, { turn, scale, tint: tone(rnd, 0.1, color) });
}

// ---- The wheel ----
// Around z, its outer side to +z: a rim out of six pieces, two spokes in each, all held by a hot tyre. lost = how many spokes are broken off
function wheel(kit, rnd, lost = 0) {
  const from = rnd() * PI, SEG = 28;
  const rim = new THREE.LatheGeometry([[0.483, 0.031], [0.413, 0.029], [0.413, -0.029], [0.483, -0.031]].map(p => new THREE.Vector2(...p)), SEG).rotateX(PI / 2), { uv } = rim.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.8 + from, uv.getY(i) * 0.2 + from);   // the grain goes around
  kit.put('wood', flat(rim), [0, 0, 0], { uv: 'own', tint: tone(rnd, 0.1), hit: 'wood' });
  // Iron over the joints
  for (let i = 0; i < 6; i++) kit.within([0, 0, 0], [0, 0, from + i * PI / 3], () => kit.put('iron', new THREE.PlaneGeometry(0.062, 0.03), [0.449, 0, 0.0325], { tint: tone(rnd, 0.25, RUST) }));
  lathe(kit, 'iron', [[0.48, -0.032], [R - 0.001, -0.029], [R - 0.001, 0.029], [0.48, 0.032]], [0, 0, 0], { seg: SEG, tint: tone(rnd, 0.1, [2.1, 1.6, 1.3]) });
  for (let i = 0; i < 12; i++) {
    const a = from + (i + 0.5) * PI / 6, off = i < lost, end = off ? 0.17 + rnd() * 0.12 : 0.418;
    // Both ends are in other wood, only a broken one is closed
    const g = off ? new THREE.ConeGeometry(0.026, end - 0.02, 5, 1) : new THREE.CylinderGeometry(0.0175, 0.0255, end - 0.08, 6, 1, true);
    kit.within([0, 0, 0], [0, 0, a - PI / 2], () => kit.put('wood', g, [0, off ? 0.03 + end / 2 : (end + 0.08) / 2, 0.01], { turn: [-0.06, 0, 0], uv: 'grain', tint: tone(rnd, 0.12, off ? [1.25, 1.12, 0.95] : undefined), hit: 'wood' }));
  }
  // The hub with its bands, the pin that holds it on the axle
  lathe(kit, 'wood', [[0, -0.1], [0.066, -0.1], [0.074, -0.045], [0.1, -0.026], [0.1, 0.034], [0.072, 0.06], [0.06, 0.122], [0, 0.122]], [0, 0, 0], { seg: 12, tint: tone(rnd, 0.08, [0.82, 0.8, 0.78]), hit: 'wood' });
  for (const [r, z] of [[0.0745, -0.075], [0.0685, 0.094]]) lathe(kit, 'iron', [[r + 0.003, z - 0.014], [r + 0.002, z + 0.014]], [0, 0, 0], { seg: 12, tint: tone(rnd, 0.2, RUST) });
  lathe(kit, 'iron', [[0.034, 0.121], [0.025, 0.134], [0.022, 0.168], [0, 0.17]], [0, 0, 0], { seg: 8, tint: tone(rnd, 0.1, DARK) });
  strap(kit, rnd, 0.009, 0.082, 0.009, [0, -0.041, 0.15], [0, 0, 0.3]);
}

// ---- The body ----
function body(kit, rnd, paint, broken) {
  // Two long beams from the back to where the donkey goes, bent and thinner there
  for (const s of [-1, 1]) {
    const y = BED - 0.075, line = [[-1.04, y, s * 0.37], [-0.2, y, s * 0.37], [0.6, y, s * 0.37], [1.05, y - 0.012, s * 0.375], [1.4, y - 0.05, s * 0.39], [1.75, y - 0.1, s * 0.385], [2.08, y - 0.13, s * 0.36], [2.34, y - 0.125, s * 0.325]].map(v3);
    beam(kit, rnd, new THREE.CatmullRomCurve3(line).getPoints(6), 0.07, 0.095, { r: 0.014, size: i => 1 - 0.42 * max(0, i / 6 - 0.55) / 0.45, much: 0.1, color: [0.9, 0.88, 0.86] });
    // A ring for the harness, leather wound around the grip
    kit.put('iron', new THREE.TorusGeometry(0.03, 0.006, 3, 9), [1.72, y - 0.14, s * 0.385 + s * 0.03], { turn: [0.2, 0.3, 0], tint: tone(rnd, 0.2, RUST) });
    wound(kit, rnd, 0.032, 4, [2.13, y - 0.129, s * 0.352], { turn: PI / 2, seg: 8, thick: 0.02, scale: [0.93, 1.12, 1], color: [0.75, 0.62, 0.5] });
  }
  for (const x of [-0.93, 0.42, 0.93]) board(kit, rnd, [x, BED - 0.075, -0.52], [x, BED - 0.075, 0.52], 0.075, 0.06);
  board(kit, rnd, [1.36, BED - 0.12, -0.4], [1.36, BED - 0.12, 0.4], 0.05, 0.045);   // between the shafts
  // The boards it is laid with, one has been replaced and one is too short
  const fresh = Math.floor(rnd() * 6), short = (fresh + 2 + Math.floor(rnd() * 3)) % 6;
  for (let i = 0; i < 6; i++) {
    const z = -0.45 + i * 0.18, e = i === short ? 0.9 : 1.015;
    board(kit, rnd, [-1.015, BED, z], [e, BED, z], 0.168 + rnd() * 0.007, 0.032, { much: 0.2, color: i === fresh ? [1.3, 1.2, 1.05] : undefined });
    for (const x of [-0.93, 0.93]) if (x < e) for (const q of [-0.04, 0.045]) nail(kit, rnd, [x + (rnd() - 0.5) * 0.02, BED + 0.0165, z + q], [-PI / 2, 0, 0]);
  }
  // Sides: posts in iron shoes, two boards, a rail worn by hands
  const coat = paint ?? undefined, high = BED + 0.38;
  for (const s of [-1, 1]) {
    const z = s * 0.545, out = s > 0 ? 0 : PI, off = broken && s > 0;
    for (const x of [-0.94, 0, 0.94]) {
      beam(kit, rnd, [[x, BED - 0.12, z + s * 0.032], [x, high - 0.015, z + s * 0.04]], 0.052, 0.044, { up: [0, 0, 1], size: i => i ? 0.94 : 1, r: 0.009 });
      strap(kit, rnd, 0.075, 0.03, 0.012, [x, BED - 0.055, z + s * 0.056]);
      for (const y of [0.105, 0.255]) nail(kit, rnd, [x + (rnd() - 0.5) * 0.02, BED + y + (rnd() - 0.5) * 0.03, z + s * 0.061], [0, out, 0]);
    }
    for (const [i, y] of [0.105, 0.255].entries()) {
      if (off && i) { board(kit, rnd, [-1, BED + y, z], [0.12, BED + y, z], 0.026, 0.135, { color: coat }); board(kit, rnd, [0.9, BED + y - 0.02, z + 0.01], [0.42, BED + y - 0.13, z + 0.05], 0.026, 0.135, { color: coat }); continue; }   // broken in two
      board(kit, rnd, [-1.01, BED + y, z], [1.01, BED + y, z], 0.026, 0.138 + rnd() * 0.006, { color: coat, much: 0.14 });
    }
    board(kit, rnd, [-1.03, high, z + s * 0.012], [1.03, high, z + s * 0.012], 0.066, 0.042, { r: 0.013, much: 0.1, color: [1.1, 1.04, 0.98] });
    for (const x of [-0.99, 0.99]) for (const y of [0.075, 0.225]) strap(kit, rnd, 0.05, 0.032, 0.005, [x, BED + y, z + s * 0.0155]);
  }
  // The front is fixed, the back opens down: hinges, a hook on a chain at each side
  for (const y of [0.105, 0.255]) board(kit, rnd, [1.0, BED + y, -0.525], [1.0, BED + y, 0.525], 0.026, 0.14, { color: coat });
  for (const z of [-0.3, 0.3]) board(kit, rnd, [1.028, BED + 0.02, z], [1.028, BED + 0.34, z], 0.026, 0.055, { up: [1, 0, 0] });
  kit.within([-1.012, BED + 0.022, 0], [0, 0, 0.03], () => {
    for (const y of [0.075, 0.222]) board(kit, rnd, [0, y, -0.52], [0, y, 0.52], 0.026, 0.142, { color: coat });
    for (const z of [-0.33, 0.33]) { strap(kit, rnd, 0.005, 0.27, 0.034, [-0.0155, 0.012, z]); for (const y of [0.06, 0.24]) nail(kit, rnd, [-0.018, y, z], -PI / 2); kit.put('iron', new THREE.CylinderGeometry(0.011, 0.011, 0.05, 5, 1, true).rotateX(PI / 2), [-0.016, -0.006, z], { tint: tone(rnd, 0.2, RUST) }); }
  });
  const link = new THREE.TorusGeometry(0.022, 0.006, 3, 4).rotateZ(PI / 4).scale(0.9, 1.6, 1);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) kit.put('iron', link, [-1.045 - 0.012 * sin(i / 4 * PI), high - 0.035 - i * 0.052, s * (0.53 - i * 0.01)], { turn: i % 2 ? 0.2 : PI / 2, tint: tone(rnd, 0.2, RUST) });
}
// Under it: the axle in its block, iron around both
function gear(kit, rnd) {
  const [x, y, z] = AXLE;
  beam(kit, rnd, [[x, y, -z + 0.07], [x, y, z - 0.07]], 0.1, 0.1, { much: 0.08, color: [0.85, 0.82, 0.8] });
  kit.put('iron', new THREE.CylinderGeometry(0.026, 0.026, 2 * z + 0.2, 7).rotateX(PI / 2), [x, y, 0], { tint: tone(rnd, 0.1, DARK), hit: 'metal' });
  for (const s of [-1, 1]) {
    beam(kit, rnd, [[x - 0.17, y + 0.082, s * 0.37], [x + 0.17, y + 0.082, s * 0.37]], 0.085, 0.07);
    for (const q of [-1, 1]) kit.put('iron', new THREE.CylinderGeometry(0.009, 0.009, 0.26, 4, 1, true), [x + q * 0.062, y + 0.05, s * 0.37], { tint: tone(rnd, 0.2, RUST) });
    strap(kit, rnd, 0.15, 0.01, 0.045, [x, y - 0.066, s * 0.37]);
    // Stays from the axle to the front
    kit.put('iron', sweep([[x + 0.05, y, s * 0.3], [x + 0.54, y + 0.15, s * 0.33]].map(v3), ring(0.009, 4)), [0, 0, 0], { tint: tone(rnd, 0.2, RUST) });
  }
}
// A forked stick holds the shafts up, tied on
function prop(kit, rnd) {
  const y = BED - 0.17;
  beam(kit, rnd, [[1.5, 0, 0.06], [1.46, 0.28, 0.01], [1.39, y + 0.02, -0.01]], 0.05, 0.05, { up: [0, 0, 1], r: 0.016, size: i => [0.85, 1, 1.05][i], color: [0.8, 0.74, 0.68] });
  wound(kit, rnd, 0.041, 2, [1.372, y + 0.045, -0.012], { seg: 8, thick: 0.018 });
}

// ---- What is on it ----
// Lies along x: a gathered neck with a rope around it at one end, sewn with two ears at the other. under = others lie on it, so it is simpler
function sack(kit, rnd, { long = 0.64, fat = 1, under = false } = {}) {
  const seed = rnd() * 9, neck = 0.83, wide = v => v < neck ? 0.175 * fat * (1 - abs(v / neck * 2 - 0.92) ** 3.2 * 0.76) : 0.043 + 0.05 * ((v - neck) / (1 - neck)) ** 0.7;
  const g = form((u, v) => {
    const a = u * 2 * PI, last = v === 1 || v === 0, w = last ? 0.0005 : wide(v), near = max(0, 1 - abs(v - neck) / 0.24), fold = 1 + (0.1 * near + (v > neck ? 0.14 : 0)) * sin(a * 6 + seed) + 0.035 * sin(a * 3 + v * 7 + seed) + 0.025 * sin(v * 17 + a + seed);
    const flatEnd = max(0, 1 - v / 0.12), y = sin(a) * w * fold * (0.74 - 0.45 * flatEnd), z = -cos(a) * w * fold * (1.12 + 0.35 * flatEnd), low = v < neck ? 0.118 * fat : 0.1 * fat;
    return [(v - 0.5) * long - (v === 1 ? 0.03 : 0), max(0.002, low + y), z];
  }, under ? 9 : 16, under ? 6 : 12, { round: true, shade: (u, v) => 1 - 0.32 * max(0, 1 - abs(v - neck) / 0.07) - 0.12 * (0.5 + 0.5 * sin(u * 2 * PI * 6 + seed)) * max(0, 1 - abs(v - neck) / 0.3) });
  kit.put('sack', g, [0, 0, 0], { tint: tone(rnd, 0.13, rnd.pick([[1, 1, 1], [1.12, 1.06, 0.98], [0.9, 0.84, 0.76]])), hit: 'sand' });
  if (!under) wound(kit, rnd, 0.042, 2, [(neck - 0.5) * long, 0.1 * fat, 0], { turn: PI / 2, scale: [1.1, 0.8, 1], thick: 0.012 });
}
// A rope over the load from side to side, tied under the rails. over = [[z, y], ...]
function lash(kit, rnd, x, over) {
  const line = [[0.6, BED + 0.33], [0.6, BED + 0.41], ...over, [-0.6, BED + 0.41], [-0.6, BED + 0.33]].map(([z, y]) => new THREE.Vector3(x + (rnd() - 0.5) * 0.02, y, z));
  kit.put('rope', sweep(new THREE.CatmullRomCurve3(line, false, 'centripetal').getPoints(15), ring(0.0095, 4)), [0, 0, 0], { tint: tone(rnd, 0.1) });
  for (const s of [-1, 1]) wound(kit, rnd, 0.034, 2, [x, BED + 0.38, s * 0.557], { turn: PI / 2, scale: [1.24, 0.96, 1], seg: 8 });
}
function coil(kit, rnd, at, turn) { kit.within(at, turn, () => { for (let i = 0; i < 3; i++) kit.put('rope', new THREE.TorusGeometry(0.1 + rnd() * 0.012, 0.0115, 3, 12), [(rnd() - 0.5) * 0.02, -0.1 + (rnd() - 0.5) * 0.02, 0.01 + i * 0.009], { turn: [(rnd() - 0.5) * 0.1, (rnd() - 0.5) * 0.1, 0], scale: [0.85, 1.15, 1], tint: tone(rnd, 0.12) }); }); }

function sacks(kit, rnd) {
  const y = BED + 0.016;
  for (const [x, z] of [[-0.62, 0.26], [-0.62, -0.26], [0.06, 0.26], [0.7, 0.05]]) kit.within([x, y - 0.02, z], x > 0.5 ? PI / 2 : 0, () => sack(kit, rnd, { under: true, fat: 1.05 }));
  for (const [x, up, z, turn] of [[-0.6, 0.185, 0.2, 0.06], [-0.55, 0.185, -0.22, PI - 0.1], [0.16, 0.185, 0.12, 0.2]]) kit.within([x, y + up, z], [0, turn, (rnd() - 0.5) * 0.05], () => sack(kit, rnd));
  lash(kit, rnd, -0.42, [[0.36, BED + 0.4], [0.2, BED + 0.435], [0, BED + 0.4], [-0.22, BED + 0.435], [-0.38, BED + 0.4]]);
  coil(kit, rnd, [0.5, BED + 0.36, 0.605], 0);
  // Grain that has run out of a hole, on the boards and under them
  for (const [x, h, z, r] of [[0.32, y, -0.32, 0.17], [0.35, 0, -0.33, 0.18]]) kit.put('dry', form((u, v) => { const a = u * 2 * PI, q = 1 - v, e = 1 + 0.18 * sin(a * 3 + x * 9) + 0.08 * sin(a * 7); return [cos(a) * r * q * e, 0.06 * (1 - q) ** 1.3 + 0.001, -sin(a) * r * q * e]; }, 11, 3, { round: true }), [x, h, z], { tint: tone(rnd, 0.05, [1.5, 1.35, 1.25]) });
}
// Tall ones stand in straw, tied to each other
const JAR = [[0, 0.06], [0.115, 0.06], [0.158, 0.17], [0.163, 0.27], [0.125, 0.36], [0.073, 0.415], [0.064, 0.455], [0.088, 0.485], [0.086, 0.498], [0.052, 0.47], [0, 0.4]];   // their feet are in the straw
function pot(kit, rnd, size, lid) {
  kit.put('jar', new THREE.LatheGeometry(JAR.slice(0, lid ? 9 : 11).map(p => new THREE.Vector2(p[0] * size, p[1] * size)), 12), [0, 0, 0], { tint: tone(rnd, 0.18), hit: 'clay' });
  const turn = rnd() * 6;
  for (const s of [0, PI]) kit.within([0, 0, 0], turn + s, () => kit.put('jar', sweep([[0.06, 0.445, 0], [0.12, 0.46, 0], [0.145, 0.41, 0], [0.12, 0.34, 0]].map(p => v3(p.map(v => v * size))), ring(0.015 * size, 3), { up: [0, 0, 1] }), [0, 0, 0], { tint: tone(rnd, 0.1) }));
  // Cloth over its mouth, or a stopper
  if (lid) {
    kit.put(lid, form((u, v) => { const i = 3 - Math.round(v * 3), a = u * 2 * PI, q = [0.001, 0.09, 0.093, 0.114][i], y = [0.514, 0.503, 0.468, 0.425][i], w = i > 2 ? 1 + 0.1 * sin(a * 5) : 1; return [cos(a) * q * w * size, y * size, -sin(a) * q * w * size]; }, 14, 3, { round: true }), [0, 0, 0], { uv: 'metres' });
    wound(kit, rnd, 0.092 * size, 1, [0, 0.468 * size, 0], { turn: [PI / 2, 0, 0], seg: 10 });
  }
}
function straw(kit, rnd, high, count) {
  const X = 0.97, Z = 0.5, seed = rnd() * 9, top = (x, z) => high * (0.72 + 0.2 * sin(x * 6 + seed) * cos(z * 8) + 0.14 * sin(x * 17 + z * 11 + seed));
  kit.put('dry', form((u, v) => { const x = (u * 2 - 1) * X, z = (1 - v * 2) * Z; return [x, top(x, z), z]; }, 11, 5, { shade: (u, v) => 0.62 + 0.3 * abs(sin(u * 37 + v * 21)) }), [0, BED + 0.016, 0], { tint: tone(rnd, 0.05, [1.75, 1.42, 1.25]) });
  // Stalks: a thin triangle each
  const pos = [], col = [];
  for (let i = 0; i < count; i++) {
    const over = i % 9 === 0, x = (rnd() * 2 - 1) * X * 0.95, z = over ? sign(rnd() - 0.5) * 0.5 : (rnd() * 2 - 1) * Z * 0.95, a = rnd() * 7, l = 0.07 + rnd() * 0.13, y = top(x, z) + 0.002, up = rnd() * 0.07, k = 0.8 + rnd() * 0.75, w = 0.0035;
    pos.push(x + sin(a) * w, y, z - cos(a) * w, x - sin(a) * w, y, z + cos(a) * w, x + cos(a) * l, y + up, min(0.525, max(-0.525, z + sin(a) * l)));
    for (let j = 0; j < 3; j++) col.push(1.9 * k, 1.55 * k, 1.25 * k);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  kit.put('dry', g, [0, BED + 0.016, 0]);
}
function jars(kit, rnd) {
  straw(kit, rnd, 0.11, 135);
  const lids = [null, 'red', null, 'blue', 'sack'];
  [[-0.74, 0.25, 1.02], [-0.7, -0.25, 0.92], [-0.24, 0.2, 0.95], [-0.2, -0.27, 1.02], [0.3, 0.22, 1]].forEach(([x, z, k], i) => kit.within([x, BED + 0.02, z], [(rnd() - 0.5) * 0.1, rnd() * 6, (rnd() - 0.5) * 0.1], () => pot(kit, rnd, k, lids[i])));
  // One has tipped over
  kit.within([0.42, BED + 0.25, -0.24], [0.1, 0.2, -PI / 2 + 0.1], () => pot(kit, rnd, 0.82, null));
  coil(kit, rnd, [-0.45, BED + 0.36, 0.605], 0);
}
// A carpet that is rolled up, along x: its end shows how it is wound
function roll(kit, rnd, name, long, r, color, tied) {
  const turns = 3, thick = 0.02;
  kit.put(name, form((u, v) => { const a = u * 2 * PI, w = r * (1 + 0.03 * sin(v * 9 + r * 50) + (u === 1 ? 0.07 : 0)); return [(v - 0.5) * long, sin(a) * w * 0.95, -cos(a) * w]; }, 14, 2), [0, 0, 0], { uv: 'own', tint: color, hit: 'cloth' });
  for (const s of [-1, 1]) {
    // From the outside to the middle, dark between the turns
    kit.put('rope', form((u, v) => { const k = u * turns, a = -k * 2 * PI * s, w = r * 0.99 - (k + v * 0.75) * thick; return [s * (long / 2 - 0.003 - 0.014 * v), sin(a) * w * 0.95, cos(a) * w]; }, 28, 1, { shade: (u, v) => v ? 0.4 : 1 }), [0, 0, 0], { tint: tone(rnd, 0.08, [1.25, 1.1, 0.95]) });
    kit.put('rope', new THREE.CircleGeometry(r * 0.97, 10).rotateY(s * PI / 2), [s * (long / 2 - 0.019), 0, 0], { tint: new THREE.Color(0.22, 0.17, 0.13) });
    // Fringe
    const pos = []; for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI, l = 0.022 + rnd() * 0.022; for (const [d, x] of [[-0.09, 0], [0.09, 0], [0, l]]) pos.push(s * (long / 2 + x), sin(a + d) * r * 0.95 - x * 0.35, cos(a + d) * r); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); kit.put('dry', g, [0, 0, 0], { tint: new THREE.Color(1.7, 1.65, 1.6) });
  }
  if (tied) for (const x of [-0.3, 0.3]) wound(kit, rnd, r + 0.004, 1, [x * long, 0, 0], { turn: PI / 2, scale: [1, 0.96, 1], seg: 12 });
}
function rugs(kit, rnd) {
  const y = BED + 0.016, white = new THREE.Color(1, 1, 1);
  for (const [name, x, up, z, long, r, color] of [['carpet', -0.2, 0.115, 0.38, 1.75, 0.115, white], ['blue', -0.06, 0.1, 0.16, 1.6, 0.1, white], ['carpet', -0.24, 0.12, -0.07, 1.8, 0.12, new THREE.Color(1.15, 0.95, 0.7)], ['red', 0, 0.105, -0.31, 1.7, 0.105, white], ['red', -0.1, 0.285, 0.27, 1.6, 0.095, new THREE.Color(1, 0.9, 0.6)], ['carpet', -0.16, 0.305, 0.05, 1.7, 0.11, new THREE.Color(0.8, 0.95, 1.2)], ['blue', -0.05, 0.285, -0.18, 1.55, 0.095, new THREE.Color(1.1, 1, 0.8)]])
    kit.within([x, y + up, z], [rnd() * 6, 0, 0], () => kit.within([0, 0, 0], [0, (rnd() - 0.5) * 0.03, 0], () => roll(kit, rnd, name, long, r, color, up > 0.2)));
  for (const x of [-0.5, 0.38]) lash(kit, rnd, x, [[0.4, BED + 0.4], [0.24, BED + 0.415], [0.05, BED + 0.45], [-0.2, BED + 0.415], [-0.4, BED + 0.36]]);
}
// Baskets sewn out of coils of palm leaves, full of oranges
function basket(kit, rnd, r, high) {
  const rows = 4, line = [[r * 0.76, 0]];
  for (let i = 0; i < rows; i++) for (const [k, out] of [[0.5, 0.016], [1, -0.006]]) { const v = (i + k) / rows; line.push([r * (0.78 + 0.22 * sin(v * 1.5)) + out, high * v]); }
  kit.put('rope', new THREE.LatheGeometry([...line, [r - 0.03, high - 0.03]].map(p => new THREE.Vector2(...p)), 12), [0, 0, 0], { tint: tone(rnd, 0.12, [1.25, 1.08, 0.8]), hit: 'wood' });
  // Those that are deeper in the heap
  kit.put('fruit', form((u, v) => { const a = u * 2 * PI, q = (1 - v) * r * 0.97, i = Math.round(u * 12) + Math.round(v * 3); return [cos(a) * q, high - 0.035 + 0.105 * v ** 0.8 + (i % 2) * 0.012, -sin(a) * q]; }, 12, 3, { round: true, shade: (u, v) => (Math.round(u * 12) + Math.round(v * 3)) % 2 ? 0.75 : 0.25 }), [0, 0, 0], { hit: 'wood' });
}
// The lower side of one that lies in a heap is not there
const ORANGE = new THREE.SphereGeometry(0.052, 7, 3, 0, 2 * PI, 0, PI * 0.6);
function orange(kit, rnd, [x, y, z], k = 1) {
  kit.put('fruit', ORANGE, [x, y, z], { turn: rnd() * 6, scale: [k, 0.94 * k, k], tint: tone(rnd, 0.14, rnd() < 0.18 ? [0.92, 1.25, 0.8] : [1, 1, 1]), uv: 'own' });
}
function fruit(kit, rnd) {
  const y = BED + 0.016;
  for (const [x, z, r, high] of [[-0.67, 0.16, 0.31, 0.27], [-0.02, -0.17, 0.315, 0.29], [0.64, 0.14, 0.31, 0.26]]) kit.within([x, y, z], rnd() * 6, () => {
    basket(kit, rnd, r, high);
    // One in the middle, rings around it, the heap falls to the rim
    for (const [n, q, up] of [[1, 0, 0.085], [5, 0.34, 0.066], [9, 0.75, 0.022]]) for (let i = 0; i < n; i++) { const a = (i + rnd() * 0.25) / n * 2 * PI, w = q * r; orange(kit, rnd, [cos(a) * w, high + up + (rnd() - 0.5) * 0.012, sin(a) * w], 0.98 + rnd() * 0.14); }
  });
  orange(kit, rnd, [1.2, 0.03, 0.6]);   // one has fallen down
}

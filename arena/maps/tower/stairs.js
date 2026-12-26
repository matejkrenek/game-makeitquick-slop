// The stairs in the core of the skyscraper. A flight to a landing, a second one back over it, and there the next floor: a slab around the hole for the stairs, rails, a ceiling, a door nailed shut. Nobody gets up, the first flight is shut with what was at hand
//   coreStairs(kit, { side, front, rnd, block })   inside of the frame of a door, side = the one where nobody comes, front = z of the inner face of the wall with the door, block = one of BLOCKS
// What stops people is `stepsOf` in ../gate.js
import * as THREE from 'three';
import { ROOM, STEPS } from '../gate.js';
import { coat } from '../stairwell.js';
import { bar, pipe } from '../things.js';
import { sign } from './signs.js';
import { cyl, shade } from './site.js';
import { BAG, bag, barrow, crate, dim, hollow, lumber, tube } from './supplies.js';

const { PI, atan2, hypot, abs, max, ceil, floor, sin } = Math, HALF = ROOM.wide / 2, UP = 0.2, RUN = 0.23, FIRST = 7, SECOND = 14, THICK = 0.22;   // m: a step; how many of them to the landing and from there to the next floor
const TURN = STEPS.from + (FIRST - 1) * RUN, LAND = FIRST * UP, END = TURN - (SECOND - 1) * RUN, TOP = LAND + SECOND * UP, SLOPE = atan2(UP, RUN);   // x where the first landing begins and its height, the same of the next floor, how steep
export const UPWARD = 6.7;   // m, the ceiling of the next floor
const GREY = '#8b8880', IRON = '#8d9598', YELLOW = '#b98f1e';

// ---- The stairs ----
export function coreStairs(kit, { side: o, front, rnd, block }) {
  const near = front - STEPS.front, back = front - ROOM.deep, wide = (near - back) / 2, middle = near - wide, lanes = [near - wide / 2, back + wide / 2], stone = { hit: 'concrete' }, X = x => o * x;
  walls(kit, { o, front, back, rnd });
  // A flight: n steps from x, y on the way `s`. Under it a slab with the marks of its boards, or it stands on the ground. Every step has an edge of iron and is worn differently
  const flight = (x, y, s, n, lane, k, solid = false) => {
    const points = [[x, y]], end = x + s * (n - 1) * RUN, top = y + n * UP, tint = dim(GREY, k);
    for (let i = 0; i < n; i++) { points.push([x + s * i * RUN, y + (i + 1) * UP - 0.012]); if (i < n - 1) points.push([x + s * (i + 1) * RUN, y + (i + 1) * UP - 0.012]); }
    if (solid) points.push([end, 0]); else points.push([end, top - THICK - 0.08], [x, y - THICK]);
    kit.put('concrete', new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(X(x), y))), { depth: wide, bevelEnabled: false }), [0, 0, lane - wide / 2], { tint, ...stone });
    for (let i = 0; i < n; i++) {
      const u = x + s * i * RUN, v = y + (i + 1) * UP, last = i === n - 1;
      if (!last) kit.box('concrete', RUN + 0.012, 0.03, wide - 0.004, [X(u + s * (RUN / 2 - 0.012)), v - 0.03, lane], { tint: shade(rnd, dim(GREY, k * 1.08), 0.07), edge: 0.005 });
      kit.box('iron', 0.034, 0.005, wide - 0.05, [X(u + s * 0.006), v - 0.0015, lane], { tint: dim(YELLOW, k * rnd.of(0.75, 1)), edge: 0 }); kit.box('iron', 0.005, 0.03, wide - 0.05, [X(u - s * 0.0125), v - 0.03, lane], { tint: dim(YELLOW, k * 0.75), edge: 0 });
      for (const w of [-0.3, 0, 0.3]) cyl(kit, 'iron', 0.005, 0.003, [X(u + s * 0.012), v + 0.004, lane + w], { seg: 6, tint: dim(IRON, k) });
      // What the shoes have left, and where the concrete ran out between the boards
      if (rnd() < 0.55) kit.put('concrete', new THREE.CircleGeometry(1, 9).rotateX(-PI / 2).scale(rnd.of(0.04, 0.09), 1, rnd.of(0.05, 0.14)), [X(u + s * rnd.of(0.12, 0.15)), v + 0.0015, lane + rnd.of(-0.3, 0.3)], { tint: dim('#b9b5a8', k), turn: 0 });
      if (rnd() < 0.7) kit.put('concrete', new THREE.DodecahedronGeometry(rnd.of(0.008, 0.024), 0), [X(u + s * 0.2), v + 0.006, lane + rnd.of(-0.4, 0.4)], { tint: dim('#a5a196', k), turn: [rnd() * 3, 0, 0] });
      if (rnd() < 0.5) kit.box('concrete', 0.012, 0.012, rnd.of(0.15, 0.5), [X(u - s * 0.004), v - UP + 0.001, lane + rnd.of(-0.15, 0.15)], { tint: dim('#aaa699', k), edge: 0.004 });
    }
    if (!solid) kit.within([X((x + end) / 2), (y - THICK + top - THICK - 0.08) / 2, lane], [0, 0, o * s * atan2(top - 0.08 - y, abs(end - x))], () => { const long = hypot(end - x, top - y - 0.08); for (const w of [-0.3, -0.1, 0.12, 0.31]) kit.box('dark', long, 0.003, 0.006, [0, -0.002, w], { edge: 0 }); for (let u = -long / 2 + 0.5; u < long / 2; u += 1.05) kit.box('dark', 0.006, 0.003, wide, [u, -0.002, 0], { edge: 0 }); });
  };
  // A slab from x0 to x1 and z0 to z1, its top at y
  const slab = (x0, x1, z0, z1, y, k, thick = THICK) => kit.box('concrete', x1 - x0, thick, z1 - z0, [X((x0 + x1) / 2), y - thick, (z0 + z1) / 2], { tint: dim(GREY, k), edge: 0.008, ...stone });
  flight(STEPS.from, 0, 1, FIRST, lanes[0], 0.86, true); slab(TURN, HALF, back, near, LAND, 0.86, LAND);
  flight(TURN, LAND, -1, SECOND, lanes[1], 0.82);
  // The next floor lies around the hole, seen from below
  slab(-HALF, HALF, near, front, TOP, 0.8); slab(-HALF, END, back, near, TOP, 0.8); slab(TURN, HALF, back, near, TOP, 0.8);
  for (let x = -2.1; x < 2.3; x += 0.6) kit.box('dark', 0.006, 0.003, STEPS.front, [x, TOP - THICK - 0.002, (near + front) / 2], { edge: 0 }); kit.box('dark', ROOM.wide, 0.003, 0.006, [0, TOP - THICK - 0.002, (near + front) / 2], { edge: 0 });
  for (let i = 0; i < 9; i++) { const x = END + 0.2 + i * 0.33, l = rnd.of(0.1, 0.24); bar(kit, 'rust', [X(x), TOP - 0.1, near], [X(x + rnd.of(-0.03, 0.03)), TOP - 0.1 + rnd.of(-0.05, 0.02), near - l], 0.006, { seg: 5 }); }
  // Rails: posts screwed to the steps, two tubes with couplers, a board at the feet
  const rail = (a, b, z, k, posts) => {
    const at = (q, v) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q + v, a[2] + (b[2] - a[2]) * q], paint = { tint: dim(YELLOW, k), hit: 'metal' };
    for (let i = 0; i < posts; i++) { const q = (i + 0.5) / posts, [x, y, v] = at(q, 0); kit.box('painted', 0.034, 0.98, 0.034, [x, y, v], { ...paint, edge: 0.004 }); kit.box('iron', 0.11, 0.008, 0.08, [x, y, v], { tint: dim(IRON, k), edge: 0.002 }); for (const s of [-1, 1]) cyl(kit, 'iron', 0.008, 0.012, [x + s * 0.038, y + 0.012, v], { seg: 6, tint: dim('#c4c8c5', k) }); for (const u of [0.5, 0.94]) kit.box('iron', 0.05, 0.05, 0.05, [x, y + u - 0.025, v], { tint: dim(IRON, k), edge: 0.01 }); }
    for (const [v, r] of [[0.5, 0.017], [0.94, 0.021]]) bar(kit, 'painted', at(0, v), at(1, v), r, { ...paint, seg: 10 });
  };
  const line = (x, y, s, i) => [X(x + s * (i + 0.5) * RUN), y + (i + 1) * UP];
  rail([...line(STEPS.from, 0, 1, 0), near - 0.05], [...line(STEPS.from, 0, 1, FIRST - 1), near - 0.05], 0, 0.95, 3);
  rail([...line(TURN, LAND, -1, 0), middle - 0.04], [...line(TURN, LAND, -1, SECOND - 1), middle - 0.04], 0, 0.9, 6);
  rail([X(END), TOP, near + 0.06], [X(TURN), TOP, near + 0.06], 0, 0.85, 4); rail([X(TURN + 0.06), TOP, near], [X(TURN + 0.06), TOP, back], 0, 0.85, 3); rail([X(END - 0.06), TOP, near], [X(END - 0.06), TOP, middle], 0, 0.85, 2);
  // The hole is half covered with boards that lie over it, and whoever was up there has shut the end of the stairs too
  for (let i = 0; i < 3; i++) lumber(kit, rnd, [TURN - END + rnd.of(0.25, 0.4), 0.21, 0.038], [X((TURN + END) / 2 + rnd.of(-0.05, 0.05)), TOP + 0.02 + (i === 1 ? 0.004 : 0), near - 0.14 - i * 0.235], { turn: [-PI / 2 + rnd.of(-0.01, 0.01), 0, rnd.of(-0.025, 0.025)], nails: 2, tint: '#a08a66' });
  kit.within([X(END + 0.1), TOP - 0.1, lanes[1]], o * PI / 2, () => { for (const s of [-1, 1]) lumber(kit, rnd, [1.75, 0.09, 0.06], [s * 0.38, 0.85, 0], { turn: [0, 0, PI / 2], nails: 0, tint: '#8f7a58' }); for (let i = 0; i < 6; i++) lumber(kit, rnd, [rnd.of(0.86, 0.94), rnd.of(0.17, 0.22), 0.028], [rnd.of(-0.02, 0.02), 0.22 + i * 0.27, 0.045], { turn: [0, 0, rnd.of(-0.1, 0.1)], nails: 1 }); });
  kit.within([X(TURN + 0.5), TOP, back + 0.45], 0.1, () => crate(kit, rnd, 0.62, 0.55)); for (let i = 0; i < 5; i++) kit.within([X(-0.6 + i * 0.37), TOP + (i % 2 ? 0 : 0.0), front - 0.45], [0, PI / 2 + rnd.of(-0.1, 0.1), 0], () => bag(kit, rnd));
  // What shuts the way below. Only bullets meet it, the steps are shut for people as they are. slope(at, up, across) = over the first flight, `at` m up along it
  const { solid } = kit, long = hypot((FIRST - 1) * RUN, LAND - UP), on = {
    slope: (at, up, across, turn, fn) => kit.within([X(STEPS.from), UP, lanes[0]], [0, 0, o * SLOPE], () => kit.within([X(at * long), up, across], turn, fn)),
    step: (i, across, turn, fn) => kit.within([X(STEPS.from + (i + 0.5) * RUN), (i + 1) * UP, lanes[0] + across], turn, fn),
    land: (x, z, turn, fn) => kit.within([X(TURN + x), LAND, middle + z], turn, fn),
    foot: (x, z, turn, fn) => kit.within([X(STEPS.from + x), 0, near + z], turn, fn)
  };
  kit.solid = (w, h, d, at, surface, how) => solid(w, h, d, at, surface, { ...how, walk: false });
  try { BLOCKS[block](kit, rnd, on, o); } finally { kit.solid = solid; }
}
// Walls of the shaft from the ground to the ceiling of the next floor, with marks of the formwork. Up there a door that is nailed shut, beams, a lamp nobody has connected
function walls(kit, { o, front, back, rnd }) {
  const D = ROOM.deep, mid = front - D / 2, t = 0.1, wall = '#6b6962';
  for (const [y0, y1, k] of [[0, 2.7, 1], [2.7, TOP - 0.1, 0.92], [TOP - 0.1, UPWARD, 1.5]]) {
    const tint = dim(wall, k), h = y1 - y0, low = max(y0, 2.3);
    for (const s of [-1, 1]) kit.box('concrete', t, h, D + 0.1, [s * (HALF + t / 2 - 0.01), y0, mid], { tint, edge: 0 });
    kit.box('concrete', ROOM.wide + 0.1, h, t, [0, y0, back - t / 2 + 0.01], { tint, edge: 0 });
    if (y1 > low) kit.box('concrete', ROOM.wide + 0.1, y1 - low, t, [0, low, front + t / 2 - 0.01], { tint, edge: 0 });
  }
  const zb = back + 0.011, xs = HALF - 0.011, groove = (w, h, at, turn = 0) => kit.put('dark', new THREE.PlaneGeometry(w, h), at, { turn });
  for (const y of [1.25, 2.5, 3.75, 5.45]) { groove(ROOM.wide, 0.008, [0, y, zb + 0.002]); for (const s of [-1, 1]) groove(D, 0.008, [s * (xs - 0.002), y, mid], -s * PI / 2); }
  for (const x of [-1.2, 0, 1.2]) groove(0.008, UPWARD, [x, UPWARD / 2, zb + 0.002]);
  for (const x of [-1.8, -0.6, 0.6, 1.8]) for (const y of [0.5, 1.8, 3.1, 4.8, 6]) { cyl(kit, 'dark', 0.016, 0.004, [x, y, zb], { lie: 'z', seg: 10 }); kit.put('concrete', new THREE.TorusGeometry(0.02, 0.005, 5, 12), [x, y, zb], { tint: '#8d8a82' }); }
  // The ceiling of that floor
  kit.box('concrete', ROOM.wide + 0.3, 0.2, D + 0.4, [0, UPWARD, mid], { tint: '#7d7a72', edge: 0 }); for (const x of [-1.2, 1.2]) kit.box('concrete', 0.26, 0.26, D, [x, UPWARD - 0.26, mid], { tint: '#77746c', edge: 0.01 });
  coat(kit, { front, high: UPWARD + 0.1, out: 0.1 });
  kit.put('rubber', pipe([[-0.1, UPWARD, mid], [-0.08, UPWARD - 0.3, mid], [-0.12, UPWARD - 0.62, mid + 0.02]], 0.007, 6), [0, 0, 0], { tint: '#1a1c1e' }); cyl(kit, 'plastic', 0.024, 0.07, [-0.12, UPWARD - 0.65, mid + 0.02], { seg: 10, tint: '#1a1c1e' }); kit.put('sheen', new THREE.SphereGeometry(0.036, 12, 9), [-0.12, UPWARD - 0.71, mid + 0.02], { tint: '#c9c6b4' });
  // The door: over the landing on the side of the stairs, it goes to the floor that is not finished
  kit.within([o * (HALF - 0.01), TOP, mid + 0.35], -o * PI / 2, () => {
    kit.box('dark', 0.95, 2.05, 0.01, [0, 0, 0.004], { edge: 0 }); for (const s of [-1, 1]) kit.box('iron', 0.07, 2.12, 0.06, [s * 0.5, 0, 0.02], { tint: '#6d7477', edge: 0.005 }); kit.box('iron', 1.07, 0.07, 0.06, [0, 2.05, 0.02], { tint: '#6d7477', edge: 0.005 });
    for (let i = 0; i < 6; i++) lumber(kit, rnd, [rnd.of(1.08, 1.3), rnd.of(0.17, 0.22), 0.03], [rnd.of(-0.05, 0.05), 0.25 + i * 0.32, 0.075], { turn: [0, 0, rnd.of(-0.13, 0.13)] });
    sign(kit, 0.4, 'gap', [0.05, 1.4, 0.098], 0);
  });
  // Pipes of the house go up in the corner, with clamps
  for (const [u, r, c] of [[2.16, 0.045, '#8a4a2a'], [2.29, 0.032, '#4c5558']]) { cyl(kit, 'painted', r, UPWARD, [-o * u, UPWARD / 2, back + 0.09], { seg: 12, tint: c, hit: 'metal' }); for (const y of [0.6, 2.2, 3.6, 5.2]) { cyl(kit, 'iron', r + 0.008, 0.035, [-o * u, y, back + 0.09], { seg: 12, tint: IRON }); kit.box('iron', 0.03, 0.03, 0.09, [-o * u, y - 0.015, back + 0.045], { tint: IRON, edge: 0 }); } }
}

// ---- What the way is shut with ----
export const BLOCKS = {
  // A pile of bags of cement up to the landing, sheets lean on it, a barrow fell on top. Behind it somebody has walled up the landing
  cement(kit, rnd, on, o) {
    const layers = 12, high = BAG.high * 0.94;
    for (let j = 0; j < layers; j++) {
      const y = j * high, free = ceil((y + 0.02) / UP) * RUN, from = -0.02 + y * 0.62;
      for (let x = free - BAG.wide / 2 - 0.005; x > from + 0.08; x -= BAG.wide + 0.01) for (const s of [-1, 1]) if (j < layers - 2 || rnd() < 0.6) on.foot(x + rnd.of(-0.02, 0.015), -0.51 + s * 0.213 + (j % 2 ? 0.012 : -0.012), rnd.of(-0.07, 0.07), () => kit.within([0, y, 0], [0, rnd() < 0.5 ? PI : 0, 0], () => bag(kit, rnd)));
    }
    on.foot(-0.2, -0.75, [0, 0.5, 0], () => bag(kit, rnd)); heap(kit, rnd, on, -0.12, -0.3);
    on.slope(0.62, 0.62, -0.04, [PI, o > 0 ? 0.1 : PI - 0.1, 0.1], () => kit.within([0, -0.35, 0], 0, () => barrow(kit, rnd)));
    for (let i = 0; i < 3; i++) on.foot(-0.1 - i * 0.045, -0.45 + i * 0.04, [0, o * -PI / 2, 0], () => kit.within([0, 0, 0], [-0.24 - i * 0.02, rnd.of(-0.04, 0.04), 0], () => { const h = 1.05 - i * 0.2; lumber(kit, rnd, [h, 0.8, 0.02], [0, h / 2, 0], { turn: [0, 0, PI / 2], nails: 0, tint: '#c0a171', much: 0.08 }); kit.box('dark', 0.802, h - 0.006, 0.004, [0, 0.003, 0], { edge: 0, tint: '#5b4630' }); }));
    courses(kit, rnd, on, 8);
    on.land(0.55, -0.45, 0.1, () => crate(kit, rnd, 0.72, 0.62)); on.land(0.55, -0.45, -0.1, () => kit.within([0, 0.66, 0], 0, () => crate(kit, rnd, 0.6, 0.5)));
  },
  // Boards nailed across two posts with a sign, tubes of the scaffolding pushed in behind them, blocks and boards on the steps
  closed(kit, rnd, on, o) {
    for (const z of [-0.05, -0.86]) on.foot(0.0, z, 0, () => { lumber(kit, rnd, [2.05, 0.09, 0.09], [0, 1.025, 0], { turn: [0, 0, PI / 2], nails: 0, tint: '#8f7a58' }); lumber(kit, rnd, [0.8, 0.075, 0.045], [0.22 * o, 0.76, 0.03], { turn: [0, 0, -o * 1.04], tint: '#8a7350' }); });
    on.foot(-0.065, -0.45, o * -PI / 2, () => {
      for (let i = 0; i < 6; i++) lumber(kit, rnd, [rnd.of(0.98, 1.16), rnd.of(0.17, 0.23), 0.03], [rnd.of(-0.03, 0.03), 0.17 + i * 0.335, 0], { turn: [0, 0, rnd.of(-0.09, 0.09)], nails: 1 });
      lumber(kit, rnd, [1.5, 0.13, 0.026], [0, 1.0, 0.032], { turn: [0, 0, 0.93], tint: '#8a7350' }); sign(kit, 0.44, 'stairs', [0.02, 1.36, 0.05], 0.0);
    });
    for (let i = 0; i < 6; i++) on.slope(0.68, 0.42 + (i % 3) * 0.062, -0.26 + i * 0.1, 0, () => tube(kit, rnd, rnd.of(1.3, 1.75), [0, 0, 0], [0, rnd.of(-0.1, 0.1), rnd.of(-0.05, 0.05)]));
    for (let i = 0; i < 7; i++) on.slope(0.55, 0.09 + (i > 3 ? 0.05 : 0) + (i > 5 ? 0.05 : 0), -0.3 + (i % 4) * 0.2, 0, () => lumber(kit, rnd, [rnd.of(1.2, 1.6), 0.19, 0.045], [0, 0, 0], { turn: [-PI / 2, 0, rnd.of(-0.07, 0.07)], nails: 0 }));
    for (const [i, z, q, broken] of [[0, 0.06, 0.2], [0, -0.3, -0.5, true], [1, -0.2, 0.1]]) on.step(i, z, 0, () => hollow(kit, rnd, [0, 0, 0], q, { broken }));
    on.foot(-0.3, -0.62, 0, () => hollow(kit, rnd, [0, 0, 0], 0.7)); on.foot(-0.26, -0.18, 0, () => hollow(kit, rnd, [0, 0.095, 0.095], [PI / 2, 0, 0.0], { broken: true })); heap(kit, rnd, on, -0.2, -0.4, 0.6);
    on.land(0.5, 0.45, 0.08, () => crate(kit, rnd, 0.78, 0.62)); on.land(0.5, 0.45, -0.12, () => kit.within([0, 0.66, 0], 0, () => crate(kit, rnd, 0.64, 0.52)));
    for (let j = 0; j < 5; j++) for (let i = 0; i < (j < 4 ? 4 : 2); i++) on.land(0.3 + (i % 2) * 0.2, -0.24 - floor(i / 2) * 0.4 + (j % 2) * 0.03, 0, () => hollow(kit, rnd, [0, j * 0.193, 0], PI / 2 + rnd.of(-0.05, 0.05)));
  }
};
// A wall of blocks across the landing, laid by somebody in a hurry: mortar runs out of the joints, the last course is missing in part
function courses(kit, rnd, on, n) {
  for (let j = 0; j < n; j++) for (let i = 0; i < 3; i++) {
    const z = 0.86 - (j % 2 ? 0 : 0.2) - i * 0.4; if (z < 0.12 || (j === n - 1 && i !== 0)) continue;
    on.land(0.16, 0, 0, () => { hollow(kit, rnd, [rnd.of(-0.008, 0.008), j * 0.204, z - 0.2 + 0.03], PI / 2 + rnd.of(-0.03, 0.03)); if (j < n - 1) kit.box('concrete', 0.17, 0.018, 0.39, [0, j * 0.204 + 0.188, z - 0.17], { tint: '#c2beb2', edge: 0.006 }); for (let q = 0; q < 3; q++) kit.put('concrete', new THREE.SphereGeometry(1, 6, 5).scale(0.014, rnd.of(0.012, 0.03), rnd.of(0.02, 0.05)), [rnd.pick([-1, 1]) * 0.094, j * 0.204 + 0.19, z - 0.17 + rnd.of(-0.17, 0.17)], { tint: '#c2beb2' }); });
  }
  on.land(0.17, 0.25, 0, () => hollow(kit, rnd, [0, n * 0.204 - 0.2, 0], 0.5));
}
// Cement that ran out of a torn bag
function heap(kit, rnd, on, x, z, size = 1) {
  const g = new THREE.SphereGeometry(0.3 * size, 20, 8, 0, 2 * PI, 0, PI / 2).scale(1, 0.22, 1.25), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 + 0.25 * sin(p.getX(i) * 23 + p.getZ(i) * 17))); g.computeVertexNormals();
  on.foot(x, z, 0, () => { kit.put('concrete', g, [0, 0, 0], { tint: '#b5b1a5' }); for (let i = 0; i < 8; i++) kit.put('concrete', new THREE.DodecahedronGeometry(rnd.of(0.008, 0.022), 0), [rnd.of(-0.34, 0.34) * size, 0.008, rnd.of(-0.42, 0.42) * size], { tint: '#aaa699' }); });
}

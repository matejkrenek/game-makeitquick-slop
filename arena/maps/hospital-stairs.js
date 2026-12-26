// The service stairs of the hospital behind a gate: a flight to a landing, another one back over it to the floor above. That floor covers everything but the hole of the second flight, so whoever looks up sees concrete, a lamp and through the hole the next floor, never an end. The first flight is packed with whatever was at hand, the top of the second one is nailed up
//   hospitalStairs(kit, { side, front, rnd, block })   inside of kit.within(gate), side = the one where nobody comes, front = z of the inner face of the wall with the hole, block = one of BLOCKS. STOREY = height of the floor above, HOUSE = of its ceiling, the walls up to there are of gates.js
// What stops people is `stepsOf` in gate.js
import * as THREE from 'three';
import { LIE, page, stone } from './hospital-floor.js';
import { mark } from './hospital-surfaces.js';
import { DRAW, FRAME, bottle, drip } from './hospital-things.js';
import { ROOM, STEPS } from './gate.js';
import { corners, mould, ring, rod, sweep, tyre } from './shapes.js';
import { bar } from './things.js';

const { PI, atan2, hypot, abs, min, max, cos, sin, floor } = Math, v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const HALF = ROOM.wide / 2, UP = 0.2, RUN = 0.23, FIRST = 7, SECOND = 11, TREAD = 0.036, NOSE = 0.022;   // m: a step, how many of them to the landing and from there to the floor above, how thick what one steps on is and how far it stands out
const TURN = STEPS.from + (FIRST - 1) * RUN, LAND = FIRST * UP, END = TURN - (SECOND - 1) * RUN, SLOPE = atan2(UP, RUN), RAIL = 0.92;
export const STOREY = LAND + SECOND * UP, HOUSE = STOREY + 2.3;
const SLAB = 0.2, LOW = STOREY - SLAB;   // how thick the floor above is, its underside
const STONE = '#7d7f75', STEP = '#a3a499', PAINT = '#4c6156', LINE = '#26322c', IRON = '#46534d', RUST = '#5f3a24';

// ---- The stairs ----
export function hospitalStairs(kit, { side: o, front, rnd, block }) {
  const near = front - STEPS.front, back = front - ROOM.deep, wide = (near - back) / 2, gap = near - wide, lanes = [near - wide / 2, back + wide / 2], stoneOf = { tint: STONE, hit: 'concrete' };
  const shape = (name, points, depth, z, how) => kit.put(name, new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(o * x, y))), { depth, bevelEnabled: false }), [0, 0, z], how);
  const box = (name, x0, x1, y0, y1, z0, z1, how) => kit.box(name, x1 - x0, y1 - y0, z1 - z0, [o * (x0 + x1) / 2, y0, (z0 + z1) / 2], { edge: 0, ...how });
  // What one steps on: terrazzo that stands out over the riser, a strip against slipping, here and there a corner is knocked off
  const tread = (x, y, s, lane, k) => {
    const a = min(x - s * NOSE, x + s * RUN), b = max(x - s * NOSE, x + s * RUN), z0 = lane - wide / 2 + 0.004, z1 = lane + wide / 2 - 0.004, how = { tint: dim(STEP, k * rnd.of(0.92, 1.04)), hit: 'concrete', edge: 0.007 }, u = x - s * NOSE;
    const broken = rnd() < 0.28 ? rnd.of(z0 + 0.2, z1 - 0.2) : null, w = rnd.of(0.05, 0.12);
    if (broken === null) box('white', a, b, y - TREAD, y, z0, z1, how);
    else {
      box('white', a, b, y - TREAD, y, z0, broken - w, how); box('white', a, b, y - TREAD, y, broken + w, z1, how); box('white', min(x + s * 0.05, x + s * RUN), max(x + s * 0.05, x + s * RUN), y - TREAD, y - 0.001, broken - w, broken + w, { ...how, edge: 0 });
      for (let i = 0; i < 5; i++) kit.within([o * (u + s * rnd.of(0.01, 0.12)), y - (i < 3 ? TREAD : 0), broken + rnd.of(-w, w)], 0, () => stone(kit, rnd, rnd.of(0.008, 0.022), [0, 0], dim(STEP, k)));
    }
    for (const [c, d] of broken === null ? [[z0, z1]] : [[z0, broken - w], [broken + w, z1]]) {
      box('rubber', min(u + s * 0.018, u + s * 0.062), max(u + s * 0.018, u + s * 0.062), y, y + 0.003, c + 0.02, d - 0.02, { tint: '#1d2020' });
      for (const q of [0.024, 0.038, 0.052]) box('stripes', min(u + s * q, u + s * (q + 0.006)), max(u + s * q, u + s * (q + 0.006)), y + 0.003, y + 0.0055, c + 0.025, d - 0.025, { tint: dim('#d0cdbd', k) });
    }
  };
  // n steps from x, y on the way `s`. Its body ends a bit under what one steps on, below it is a slab or it stands on the ground
  const flight = (x, y, s, n, lane, k, solid = false) => {
    const points = [[x, y]], end = x + s * (n - 1) * RUN, top = y + n * UP, side = lane + wide / 2;
    for (let i = 0; i < n; i++) { const h = y + (i + 1) * UP - TREAD; points.push([x + s * i * RUN, h]); if (i < n - 1) points.push([x + s * (i + 1) * RUN, h]); }
    if (solid) points.push([end, 0]); else points.push([end, top - SLAB - 0.08], [x, y - SLAB]);
    shape('plaster', points, wide - 0.012, lane - wide / 2 + 0.006, { ...stoneOf, tint: dim(STONE, k) });
    for (let i = 0; i < n - 1; i++) tread(x + s * i * RUN, y + (i + 1) * UP, s, lane, k);
    // A board of steel along the open side, the steps end at it
    const l = i => y + (i + 1) * UP + 0.03, u = i => x + s * i * RUN;
    shape('steel', [[u(-0.1), l(-0.1) - 0.02], [u(n - 1), l(n - 1) - 0.02], [u(n - 1), l(n - 1) - 0.27], [u(-0.1), max(solid ? 0 : -9, l(-0.1) - 0.27)]], 0.014, side - 0.004, { tint: dim(IRON, k), hit: 'metal' });
  };
  const deck = (x0, x1, y, z0, z1, k, thick) => { box('plaster', x0, x1, y - thick, y - TREAD, z0, z1, { ...stoneOf, tint: dim(STONE, k) }); box('white', x0, x1, y - TREAD, y, z0, z1, { tint: dim(STEP, k), hit: 'concrete', edge: 0.007 }); };
  flight(STEPS.from, 0, 1, FIRST, lanes[0], 1, true); deck(TURN - NOSE, HALF, LAND, back, near, 0.95, LAND); flight(TURN, LAND, -1, SECOND, lanes[1], 0.85);

  // ---- The floor above: over all of it but the second flight
  const over = { tint: '#85877c', hit: 'concrete' };
  box('plaster', -HALF, HALF, LOW, STOREY, gap, front, over); box('plaster', -HALF, END, LOW, STOREY, back, gap, over); box('white', -HALF, END - 0.01, STOREY, STOREY + 0.01, back, gap, { tint: dim(STEP, 0.7) });
  // Beams under it, a border around the hole, plaster on its edge is painted
  box('plaster', -HALF, HALF, LOW - 0.16, LOW, near - 0.03, near + 0.13, { ...over, tint: '#7a7c72', edge: 0.012 }); box('plaster', END - 0.18, END - 0.02, LOW - 0.12, LOW, back, gap, { ...over, tint: '#7a7c72', edge: 0.012 });
  box('steel', END, HALF, LOW - 0.02, STOREY + 0.05, gap - 0.016, gap - 0.002, { tint: IRON, hit: 'metal' });
  // Concrete that came off, the iron in it rusts and one end hangs down
  const bare = (x, z, r) => {
    const n = 46, k = rnd() * 9, out = new THREE.Shape(Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, d = r * (0.84 + 0.1 * sin(a * 2 + k) + 0.07 * sin(a * 5 + k * 2) + 0.05 * sin(a * 11 + k * 3) + rnd.of(-0.03, 0.03)); return new THREE.Vector2(cos(a) * d * 1.35, sin(a) * d * 0.72); }));
    kit.put('card', new THREE.ExtrudeGeometry(out, { depth: 0.004, bevelEnabled: false }).rotateX(PI / 2), [x, LOW - 0.001, z], { tint: '#3d3a33' });
    for (let i = -2; i <= 2; i++) { const l = r * 1.05 * (1 - abs(i) * 0.13), sag = rnd.of(0.004, 0.03); rod(kit, [[x - l, LOW - 0.004, z + i * r * 0.24], [x, LOW - 0.012 - sag, z + i * r * 0.24], [x + l, LOW - 0.004, z + i * r * 0.24]], 0.006, { r: 0.3, seg: 6, tint: RUST }); }
    for (const q of [-0.55, 0.1, 0.6]) rod(kit, [[x + q * r, LOW - 0.014, z - r * 0.55], [x + q * r, LOW - 0.014, z + r * 0.55]], 0.005, { seg: 6, tint: RUST });
    rod(kit, [[x + r * 0.5, LOW - 0.01, z], [x + r * 0.62, LOW - 0.06, z + 0.02], [x + r * 0.6, LOW - 0.2, z + 0.05], [x + r * 0.72, LOW - 0.31, z + 0.03]], 0.006, { r: 0.06, seg: 6, tint: RUST });
  };
  bare(o * rnd.of(0.75, 1), front - 0.46, 0.34);
  // A lamp in a cage under it, one more on the wall of the next floor
  const caged = () => {
    kit.put('steel', mould(0.34, 0.17, 0.03, { r: 0.07, soft: 0.006, n: 5 }), [0, 0, 0.015], { tint: '#3d4643' }); kit.put('tube', mould(0.27, 0.105, 0.05, { r: 0.05, soft: 0.016, n: 5 }), [0, 0, 0.05], { uv: 'own' });
    for (const x of [-0.08, 0, 0.08]) rod(kit, [[x, -0.075, 0.02], [x, -0.066, 0.088], [x, 0.066, 0.088], [x, 0.075, 0.02]], 0.0045, { r: 0.03, seg: 6, tint: '#2d3432' }); rod(kit, [[-0.155, 0, 0.02], [-0.14, 0, 0.09], [0.14, 0, 0.09], [0.155, 0, 0.02]], 0.0045, { r: 0.03, seg: 6, tint: '#2d3432' });
  };
  kit.within([-o * 0.75, LOW, front - 0.52], [PI / 2, 0, 0], caged); kit.within([o * 0.15, STOREY + 0.62, back + 0.01], 0, caged);
  // Pipes under it, held by clamps, one leads down through the wall
  for (const [z, r, tint] of [[front - 0.11, 0.034, '#6b7173'], [front - 0.21, 0.024, '#7a3a2c']]) { rod(kit, [[-HALF, LOW - 0.075, z], [HALF, LOW - 0.075, z]], r, { seg: 12, tint, hit: 'metal' }); for (const x of [-1.5, 0.35, 1.8]) { kit.put('steel', new THREE.TorusGeometry(r + 0.005, 0.005, 5, 14).rotateY(PI / 2), [o * x, LOW - 0.075, z], { tint: '#2f3634' }); box('steel', x - 0.006, x + 0.006, LOW - 0.075 + r, LOW, z - 0.006, z + 0.006, { tint: '#2f3634' }); } }
  // Damp that came through
  for (const [x, z, w] of [[-1.5, front - 0.6, 0.95], [1.7, front - 0.5, 0.8], [0.6, near - 0.45, 0.8]]) kit.put('grime', mark(new THREE.PlaneGeometry(w, w).rotateX(PI / 2), rnd.pick(['dirt', 'dirt2'])), [o * x, LOW - 0.002, z], { uv: 'own', turn: rnd() * 6 });

  // ---- Paint on the walls up to a line, it climbs with the steps
  const paint = { tint: PAINT, edge: 0 }, line = { tint: LINE, edge: 0 }, t = 0.006, HIGH = 1.2;
  box('plaster', -HALF, TURN - 0.35, 0, HIGH, back, back + t, paint); box('plaster', -HALF, TURN - 0.62, HIGH, HIGH + 0.03, back, back + t + 0.001, line);
  box('plaster', -HALF, -HALF + t, 0, HIGH, back, front, paint); box('plaster', -HALF, -HALF + t + 0.001, HIGH, HIGH + 0.03, back, front, line);
  box('plaster', HALF - t, HALF, LAND, LAND + HIGH, back, near, paint); box('plaster', HALF - t - 0.001, HALF, LAND + HIGH, LAND + HIGH + 0.03, back, near, line); box('plaster', TURN, HALF, LAND, LAND + HIGH, back, back + t, paint); box('plaster', TURN, HALF, LAND + HIGH, LAND + HIGH + 0.03, back, back + t + 0.001, line);
  const band = (a, b, z, how) => shape('plaster', [[TURN, LAND + a], [END, STOREY - UP + a], [END, STOREY - UP + b], [TURN, LAND + b]], z, back, how); band(0, HIGH, t, paint); band(HIGH, HIGH + 0.03, t + 0.001, line);
  box('plaster', -HALF, HALF, STOREY, STOREY + HIGH, back, back + t, { tint: dim(PAINT, 1.25), edge: 0 }); box('plaster', -HALF, HALF, STOREY + HIGH, STOREY + HIGH + 0.03, back, back + t + 0.001, line);
  for (const [x, y, w, what] of [[-1.9, 1.75, 1.1, 'run'], [-0.9, 2.45, 1.2, 'run2'], [0.9, STOREY + 0.4, 1.1, 'run'], [1.9, 2.5, 1, 'pipe']]) kit.put('grime', mark(new THREE.PlaneGeometry(w, w), what), [o * x, y, back + 0.01], { uv: 'own' });

  // ---- Rails: square bars, a flat one below, a round-edged one of dark plastic on top. foot(x) = where a bar stands, high(x) = the line of the rail
  const railing = (x0, x1, z, foot, high, k = 1, posts = [x0, x1]) => {
    const iron = { tint: dim(IRON, k), hit: 'metal', edge: 0 }, n = Math.round(abs(x1 - x0) / 0.115), top = x => high(x) + RAIL;
    for (let i = 1; i < n; i++) {
      const x = x0 + (x1 - x0) * i / n, luck = rnd(), y = foot(x), h = top(x) - y - 0.02;
      if (luck < 0.07) continue;   // some were torn out, some are bent
      if (luck < 0.15) { const s = rnd.of(-0.07, 0.07); rod(kit, [[o * x, y, z], [o * x + s * 0.4, y + h * 0.4, z + abs(s)], [o * x, y + h, z]], 0.008, { r: 0.2, seg: 4, tint: iron.tint }); } else kit.box('steel', 0.014, h, 0.014, [o * x, y, z], iron);
    }
    for (const x of posts) { const y = foot(x), h = top(x) - y; kit.box('steel', 0.042, h + 0.02, 0.042, [o * x, y, z], { ...iron, edge: 0.004 }); kit.box('steel', 0.1, 0.01, 0.1, [o * x, y, z], { ...iron, edge: 0.002 }); for (const a of [-1, 1]) for (const b of [-1, 1]) kit.put('steel', new THREE.CylinderGeometry(0.007, 0.007, 0.008, 6), [o * x + a * 0.036, y + 0.013, z + b * 0.036], { tint: '#8b9390' }); }
    const along = (h, name, section, a, b, how) => kit.put(name, sweep([a, b].map(x => v3(o * x, high(x) + h, z)), section), [0, 0, 0], how), d = Math.sign(x1 - x0);
    along(RAIL - 0.012, 'steel', corners(0.034, 0.008, 0.001, 1), x0, x1, iron); along(RAIL + 0.016, 'plastic', corners(0.056, 0.044, 0.016, 3), x0 - d * 0.07, x1 + d * 0.05, { tint: dim('#5a3a26', k), hit: 'wood' });
  };
  const up1 = x => UP * ((x - STEPS.from) / RUN + 1), up2 = x => LAND + UP * ((TURN - x) / RUN + 1), on1 = x => UP * min(FIRST, floor((x - STEPS.from) / RUN + 1e-6) + 1), on2 = x => LAND + UP * min(SECOND, floor((TURN - x) / RUN + 1e-6) + 1);
  railing(STEPS.from + 0.09, TURN + 0.05, near - 0.045, on1, x => min(LAND, up1(x))); railing(TURN + 0.05, HALF - 0.03, near - 0.045, () => LAND, () => LAND, 0.95, [HALF - 0.03]);
  railing(TURN - 0.09, END + 0.02, gap - 0.05, on2, x => min(STOREY, up2(x)), 0.85); railing(END + 0.02, HALF - 0.03, gap + 0.03, () => STOREY, () => STOREY, 0.8, [HALF - 0.03, 1]);
  // A rail on the wall too, on brackets
  { const at = x => [o * x, up2(x) + RAIL - 0.02, back + 0.075]; rod(kit, [at(TURN + 0.05), at(END + 0.1)], 0.021, { name: 'plastic', seg: 10, tint: '#5a3a26', hit: 'wood' }); for (const x of [1.2, 0.4, -0.4]) { const [u, v, z] = at(x); rod(kit, [[u, v - 0.015, z], [u, v - 0.07, z - 0.02], [u, v - 0.075, back]], 0.007, { r: 0.03, seg: 6, tint: IRON }); kit.put('steel', new THREE.CylinderGeometry(0.028, 0.028, 0.008, 12).rotateX(PI / 2), [u, v - 0.075, back + 0.01], { tint: IRON }); } }

  // ---- What shuts the way. Only bullets meet it, the steps are shut for people as they are. slope(at, up, across, turn, fn) = lying on the first flight, `at` = share of the way up it
  const { solid } = kit;
  kit.solid = (w, h, d, at, surface, how) => solid(w, h, d, at, surface, { ...how, walk: false });
  const long = hypot((FIRST - 1) * RUN, LAND - UP), on = {
    slope: (at, up, across, turn, fn) => kit.within([o * STEPS.from, UP, lanes[0]], [0, 0, o * SLOPE], () => kit.within([o * at * long, up, across], turn, fn)),
    step: (i, across, turn, fn) => kit.within([o * (STEPS.from + (i + 0.55) * RUN), (i + 1) * UP + 0.006, lanes[0] + across], turn, fn),
    land: (x, z, turn, fn) => kit.within([o * (TURN + x), LAND, gap + z], turn, fn),
    foot: (x, z, turn, fn) => kit.within([o * (STEPS.from + x), 0, near + z], turn, fn),
    top: (x, z, turn, fn) => kit.within([o * (END + x), STOREY, back + z], turn, fn)
  };
  try {
    BLOCKS[block](kit, rnd, on, o);
    // The end of the second flight is nailed up from above, a cabinet was pushed against it
    for (let i = 0; i < 5; i++) on.top(0.03, wide / 2, PI / 2, () => plank(kit, rnd, 1.0, [rnd.of(-0.02, 0.02), 0.02 + i * 0.27, 0], [0, 0, rnd.of(-0.12, 0.12)])); on.top(-0.32, wide / 2, o * PI / 2, () => cabinet(kit, rnd, 0.86, 1.5, 0.42, { tint: '#6f7d78' }));
  } finally { kit.solid = solid; }
  // Papers and crumbs on the steps, more of them under the place where concrete came off
  for (let i = 0; i < 5; i++) on.step(floor(rnd() * 6), rnd.of(-0.3, 0.3), 0, () => page(kit, [0, 0, 0], rnd() * 6, rnd)); for (let i = 0; i < 16; i++) on.step(floor(rnd() * 6), rnd.of(-0.42, 0.42), 0, () => stone(kit, rnd, rnd.of(0.006, 0.02), [rnd.of(-0.07, 0.07), 0], '#9fa195'));
  on.foot(0.85, 0.45, 0, () => LIE.rubble(kit, rnd));
}
const dim = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();

// ---- Things ----
// Boards in the photograph of planks: [from, to] along and [from, to] across, as shares of the picture
const ROWS = [[0, 0.59, 0.027, 0.073], [0.07, 0.68, 0.08, 0.122], [0.165, 0.775, 0.13, 0.177], [0.33, 0.935, 0.185, 0.234], [0.06, 0.705, 0.242, 0.291], [0, 0.51, 0.298, 0.346], [0.125, 0.735, 0.353, 0.396], [0.49, 1, 0.457, 0.499], [0.1, 0.7, 0.61, 0.657], [0.155, 0.765, 0.716, 0.757], [0.345, 0.905, 0.816, 0.863], [0.13, 0.74, 0.87, 0.915]], PICTURE = 1.87;
// A board of its own out of that picture, around its middle, its bottom at `at`: ends are sawn or broken off, nails in them, some are split
export function plank(kit, rnd, long, at, turn = 0, { w = rnd.of(0.12, 0.17), thick = 0.026, nails = true } = {}) {
  const [a, b, c, d] = rnd.pick(ROWS), end = s => { const off = rnd() < 0.3, n = off ? 9 : 4, slant = rnd.of(-0.012, 0.012), all = []; for (let i = 0; i <= n; i++) all.push([s * (long / 2 - (off ? rnd.of(0, 0.05) * (i % 2) + 0.03 * rnd() : rnd.of(0, 0.003) + slant * (i / n - 0.5))), s * (i / n - 0.5) * w]); return all; };
  const g = new THREE.ExtrudeGeometry(new THREE.Shape([...end(1), ...end(-1)].map(([x, y]) => new THREE.Vector2(x, y))), { depth: thick - 0.004, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1 }).toNonIndexed(), p = g.attributes.position, uv = g.attributes.uv, out = g.attributes.normal, half = min((b - a) / 2, long / PICTURE / 2), m = (a + b) / 2;
  const bow = rnd.of(-0.012, 0.012);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) * (abs(out.getY(i)) > 0.9 ? 1 - 2 * p.getZ(i) / w : 1); uv.setXY(i, (m + x / long * 2 * half) * PICTURE, (1 - (c + d) / 2 + y / w * (d - c) * 0.9) * PICTURE); p.setZ(i, p.getZ(i) - thick / 2 + bow * (1 - (2 * x / long) ** 2)); }
  kit.within([at[0], at[1] + w / 2, at[2]], turn, () => {
    kit.put('wood', g, [0, 0, 0], { uv: 'own', tint: dim('#a8977a', rnd.of(0.5, 0.9)), hit: 'wood' });
    if (nails) for (const s of [-1, 1]) for (const v of [-0.27, 0.27]) for (const f of [-1, 1]) kit.put('steel', new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 8).rotateX(PI / 2), [s * (long / 2 - rnd.of(0.05, 0.075)), v * w, f * (thick / 2 + 0.001)], { tint: RUST });
    if (rnd() < 0.5) for (const f of [-1, 1]) kit.put('dark', new THREE.BoxGeometry(rnd.of(0.15, 0.35), 0.0025, 0.001), [long * 0.28, rnd.of(-0.03, 0.03), f * (thick / 2 + 0.0008) + bow * 0.6], { turn: [0, 0, 0.03] });
  });
}
// A cabinet of sheet metal, its back to -z: a box one can look into, doors with slots for air, hinges, a lever and a name. open = [angle of every door], top = a worktop on it
export function cabinet(kit, rnd, w, h, d, { tint = '#8fa09a', doors = 2, open = [], top = false } = {}) {
  const t = 0.016, metal = { tint, hit: 'metal', edge: 0.005 }, foot = 0.06, inner = { tint: dim(tint, 0.55), edge: 0 }, z = d / 2, one = (w - 0.02) / doors, high = h - foot - 0.03;
  for (const s of [-1, 1]) kit.box('steel', t, h, d, [s * (w - t) / 2, 0, 0], metal); kit.box('steel', w, t, d, [0, h - t, 0], metal); kit.box('steel', w - 2 * t, t, d - 0.01, [0, foot, 0], inner); kit.box('steel', w - 2 * t, h - foot, t, [0, foot, -z + t / 2], metal); kit.box('steel', w - 2 * t, foot, 0.012, [0, 0, z - 0.03], { tint: '#2a302e', edge: 0 });
  if (doors === 2) kit.box('steel', 0.02, high, 0.03, [0, foot, z - 0.03], inner);
  for (const s of [-1, 1]) for (const y of [h * 0.12, h * 0.88]) kit.put('steel', mould(d - 0.07, 0.022, 0.008, { r: 0.009, soft: 0.002, n: 2 }), [s * w / 2, y, 0], { turn: [0, PI / 2, 0], tint });
  // Its back and bottom are pressed into frames, so are its sides
  kit.put('steel', mould(w - 0.14, h - foot - 0.16, 0.012, { r: 0.03, soft: 0.004, n: 2 }), [0, (h + foot) / 2, -z - 0.002], { tint }); for (const q of [-1, 1]) kit.put('steel', mould(w - 0.3, 0.016, 0.01, { r: 0.007, soft: 0.003, n: 2 }), [0, (h + foot) / 2 + q * h * 0.17, -z - 0.01], { tint });
  if (h > 1) for (const s of [-1, 1]) kit.put('steel', mould(d - 0.12, h * 0.62, 0.008, { r: 0.02, soft: 0.003, n: 2 }), [s * w / 2, h / 2, 0], { turn: [0, PI / 2, 0], tint });
  const shown = open.some(a => a), rows = max(1, Math.round(h / 0.45));
  if (shown) for (let i = 1; i <= rows; i++) { const y = foot + (i - 1) * high / rows; if (i > 1) kit.box('steel', w - 2 * t, 0.012, d - 0.05, [0, y, -0.01], inner); for (let u = -w / 2 + 0.07; u < w / 2 - 0.07; u += rnd.of(0.05, 0.13)) { const luck = rnd(); if (luck < 0.25) bottle(kit, rnd, [u, y + 0.014, rnd.of(-0.05, 0.06)]); else if (luck < 0.6) kit.box('card', 0.04, min(0.28, high / rows - 0.06), 0.22, [u, y + 0.014, 0], { tint: rnd.pick(['#6d3a30', '#8a7a52', '#3f5a4a', '#b3aa92', '#54616b']), edge: 0.003, turn: [0, 0, rnd.of(-0.05, 0.12)] }); } }
  for (let i = 0; i < doors; i++) {
    const s = i ? 1 : -1, hinge = s * (w / 2 - 0.01), a = open[i] ?? 0;
    kit.within([hinge, foot, z + 0.002], -s * -a, () => {
      const x = -s * one / 2, face = { tint: dim(tint, 1.08), hit: 'metal' };
      kit.put('steel', mould(one - 0.008, high, 0.018, { r: 0.008, soft: 0.004, n: 2 }), [x, high / 2, 0.008], face); if (h > 1) kit.put('steel', mould(one - 0.09, high * 0.52, 0.006, { r: 0.014, soft: 0.0025, n: 2 }), [x, high * 0.46, 0.019], face);
      for (const y of h > 1 ? [high - 0.09, 0.09] : [high - 0.07]) for (let k = 0; k < (h > 1 ? 5 : 3); k++) { kit.box('dark', one * 0.46, 0.005, 0.002, [x, y + (k - 2) * 0.02, 0.0175], { edge: 0 }); kit.put('steel', new THREE.BoxGeometry(one * 0.46, 0.011, 0.002), [x, y + (k - 2) * 0.02 + 0.009, 0.021], { turn: [0.5, 0, 0], tint }); }
      for (const y of [0.12, high - 0.12]) kit.put('steel', new THREE.CylinderGeometry(0.007, 0.007, 0.07, 8), [0, y, 0.016], { tint: '#c9cecb' });
      const u = -s * (one - 0.05), y = high * (h > 1 ? 0.54 : 0.7); kit.put('panel', mould(0.03, 0.13, 0.008, { r: 0.012, soft: 0.002, n: 3 }), [u, y, 0.021], { tint: '#d3d8d4' }); rod(kit, [[u, y + 0.03, 0.02], [u, y + 0.03, 0.045], [u + s * 0.075, y + 0.022, 0.047]], 0.0065, { r: 0.015, seg: 8, name: 'panel', tint: '#e0e4e0' }); kit.put('dark', new THREE.CylinderGeometry(0.006, 0.006, 0.003, 8).rotateX(PI / 2), [u, y - 0.035, 0.026]);
      kit.put('panel', mould(0.1, 0.045, 0.004, { r: 0.004, soft: 0.001, n: 2 }), [x, high * (h > 1 ? 0.8 : 0.5), 0.0195], { tint: '#aab0ac' }); if (rnd() < 0.8) kit.box('paper', 0.084, 0.031, 0.001, [x, high * (h > 1 ? 0.8 : 0.5) - 0.0155, 0.0222], { edge: 0, tint: '#d2cdb6' });
    });
  }
  if (top) { kit.put('plastic', mould(w + 0.05, d + 0.05, 0.036, { r: 0.012, soft: 0.006, n: 2 }), [0, h + 0.018, 0], { turn: [PI / 2, 0, 0], tint: '#3b4442', hit: 'wood' }); }
}
// A chair of one bent sheet on tubes, it looks to +z
function chair(kit, tint = '#b3693c') {
  const line = [[0.225, 0.425], [0.205, 0.442], [0.1, 0.435], [-0.08, 0.425], [-0.16, 0.437], [-0.195, 0.48], [-0.212, 0.6], [-0.232, 0.74], [-0.25, 0.83], [-0.262, 0.845]], curve = new THREE.CatmullRomCurve3(line.map(([z, y]) => v3(0, y, z))).getPoints(26);
  kit.put('plastic', sweep(curve, corners(0.42, 0.011, 0.005, 2), { size: i => i === 0 || i === 26 ? 0.86 : i === 1 || i === 25 ? 0.96 : 1 }), [0, 0, 0], { tint, hit: 'wood' });
  for (const s of [-1, 1]) { rod(kit, [[s * 0.2, 0.012, 0.21], [s * 0.165, 0.418, 0.16], [s * 0.165, 0.418, -0.15], [s * 0.2, 0.012, -0.24]], 0.0105, { r: 0.05, seg: 9, tint: '#b9c0bd', hit: 'metal' }); for (const z of [0.21, -0.24]) kit.put('rubber', new THREE.CylinderGeometry(0.014, 0.016, 0.026, 9), [s * 0.2, 0.013, z], { tint: '#1a1c1d' }); }
  for (const z of [0.12, -0.12]) rod(kit, [[-0.165, 0.418, z], [0.165, 0.418, z]], 0.008, { seg: 7, tint: '#b9c0bd' });
  for (const s of [-1, 1]) for (const y of [0.6, 0.66]) kit.put('steel', new THREE.CylinderGeometry(0.007, 0.007, 0.018, 8).rotateX(PI / 2), [s * 0.12, y, -0.215], { tint: '#d5dad7' });
}
// An old bed around its middle, 0.88 x 2 m, its head to -z: bent tubes, a net of wire on springs, wheels, a mattress that slipped off by `slip` m
function oldBed(kit, rnd, { mattress = true, slip = 0 } = {}) {
  const o = { tint: FRAME, hit: 'metal', seg: 10 };
  for (const [z, h] of [[-1, 1.08], [1, 0.86]]) {
    rod(kit, [[-0.44, 0.1, z], [-0.44, h, z], [0.44, h, z], [0.44, 0.1, z]], 0.019, { ...o, r: 0.13, n: 6 }); rod(kit, [[-0.44, 0.34, z], [0.44, 0.34, z]], 0.012, o); rod(kit, [[-0.44, h - 0.2, z], [0.44, h - 0.2, z]], 0.011, o); for (let i = 0; i < 7; i++) { const x = -0.33 + i * 0.11; if (rnd() < 0.9) rod(kit, [[x, 0.34, z], [x, h - 0.2, z]], 0.0065, { ...o, seg: 7 }); }
    for (const s of [-1, 1]) { kit.put('rubber', tyre(0.05, 0.024, 16), [s * 0.44, 0.05, z], { tint: '#1a1c1d', hit: 'rubber' }); kit.put('steel', new THREE.CylinderGeometry(0.026, 0.026, 0.028, 10).rotateZ(PI / 2), [s * 0.44, 0.05, z], { tint: '#8b9390' }); for (const q of [-1, 1]) kit.box('steel', 0.004, 0.08, 0.03, [s * 0.44 + q * 0.018, 0.04, z], { tint: '#7d8886', edge: 0 }); }
  }
  // An angle on each side, between them wires and rows of springs at both ends
  for (const s of [-1, 1]) { kit.box('steel', 0.006, 0.055, 1.98, [s * 0.425, 0.42, 0], o); kit.box('steel', 0.036, 0.006, 1.98, [s * 0.408, 0.42, 0], o); } for (const z of [-0.94, 0.94]) kit.box('steel', 0.84, 0.05, 0.006, [0, 0.42, z], o);
  for (let i = 0; i < 9; i++) { const x = -0.36 + i * 0.09; bar(kit, 'steel', [x, 0.445, -0.87], [x, 0.445, 0.87], 0.0022, { tint: '#7d8582', seg: 4 }); for (const z of [-0.905, 0.905]) kit.put('steel', new THREE.CylinderGeometry(0.0075, 0.0075, 0.07, 7).rotateX(PI / 2), [x, 0.445, z], { tint: '#5f6664' }); } for (let i = 0; i < 17; i++) bar(kit, 'steel', [-0.4, 0.445, -0.8 + i * 0.1], [0.4, 0.445, -0.8 + i * 0.1], 0.0022, { tint: '#7d8582', seg: 4 });
  for (const z of [-0.35, 0.35]) kit.box('steel', 0.82, 0.03, 0.024, [0, 0.4, z], { ...o, tint: '#a9b0ad' });
  if (mattress) kit.within([slip, 0.455, 0], [0, slip * 0.5, 0], () => mattressOf(kit, rnd));
}
// A mattress with piping and buttons that pull it in, on y = 0
function mattressOf(kit, rnd, tint = '#aba78f') {
  const nx = 16, nz = 34, W = 0.84, L = 1.86, H = 0.13, k = rnd() * 9, pos = [], index = [], dent = (x, z) => { const a = ((x / W + 0.5) * 3) % 1 - 0.5, b = ((z / L + 0.5) * 6) % 1 - 0.5; return 0.026 * Math.exp(-(a * a + b * b) / 0.02); };
  for (const s of [1, -1]) for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, v = j / nz * 2 - 1, e = (1 - abs(u) ** 9) * (1 - abs(v) ** 16), x = u * W / 2, z = v * L / 2; pos.push(x, H / 2 + s * (H / 2 * (0.72 + 0.28 * e ** 0.5) - dent(x + W, z + L) + 0.004 * sin(x * 23 + z * 11 + k)), z); }
  const row = nx + 1, n = row * (nz + 1), quad = (a, b, c, d) => index.push(a, b, c, a, c, d);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * row + i; quad(a, a + row, a + row + 1, a + 1); quad(n + a, n + a + 1, n + a + row + 1, n + a + row); }
  const edge = [...Array.from({ length: nx }, (_, i) => i), ...Array.from({ length: nz }, (_, j) => j * row + nx), ...Array.from({ length: nx }, (_, i) => nz * row + nx - i), ...Array.from({ length: nz }, (_, j) => (nz - j) * row)]; edge.forEach((a, i) => { const b = edge[(i + 1) % edge.length]; quad(a, b, n + b, n + a); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  kit.put('cloth', g, [0, 0, 0], { tint, hit: 'cloth' });
  for (const y of [0.018, H - 0.018]) { const c = corners(W + 0.004, L + 0.004, 0.02, 2).map(([x, z]) => v3(x, y, z)); kit.put('cloth', sweep([...c, c[0]], ring(0.007, 6)), [0, 0, 0], { tint: '#7f7b68' }); }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) for (const y of [H - 0.024, 0.024]) kit.put('cloth', new THREE.SphereGeometry(0.012, 8, 4).scale(1, 0.4, 1), [(i + 0.5) / 3 * W - W / 2, y, (j + 0.5) / 6 * L - L / 2], { tint: '#6d6a58' });
  for (const [x, z, w] of [[0.1, -0.2, 0.7], [-0.15, 0.4, 0.55]]) kit.put('grime', mark(new THREE.PlaneGeometry(w, w).rotateX(-PI / 2), 'dirt'), [x, H + 0.004, z], { uv: 'own', turn: rnd() * 6 }); kit.put('dried', mark(new THREE.PlaneGeometry(0.6, 0.6).rotateX(-PI / 2), 'pool'), [0, H + 0.006, 0.1], { uv: 'own', turn: rnd() * 6 });
}

// ---- What the way is shut with ----
const around = (kit, y, fn) => kit.within([0, y, 0], 0, fn);   // turned around its middle, not its foot
export const BLOCKS = {
  // A bed on its side, cabinets on the landing
  beds(kit, rnd, on, o) {
    on.slope(0.48, 0.42, 0, [0, PI / 2, 0], () => kit.within([0, 0, 0], [0, 0, 1.25], () => around(kit, -0.35, () => oldBed(kit, rnd, { slip: 0.06 }))));
    on.land(0.42, 0.45, o * -PI / 2, () => cabinet(kit, rnd, 0.8, 1.9, 0.42, { open: [0, 0.5] })); on.land(0.36, -0.44, o * -PI / 2 + 0.12, () => cabinet(kit, rnd, 0.82, 1.55, 0.45, { tint: '#b4bcb6' }));
    on.foot(-0.3, -0.45, [0, 0.12, 0], () => kit.within([0, 0.36, 0], [0, 0, PI / 2 - 0.12], () => around(kit, -0.42, () => cabinet(kit, rnd, 0.72, 0.85, 0.57, { top: true, open: [0.35, 0] })))); on.foot(-0.62, 0.05, [0, 0.7, 0], () => kit.within([0, 0.21, 0], [PI / 2, 0, 0], () => chair(kit)));
  },
  // Cabinets slid down the steps, a wheelchair and chairs thrown over them
  lockers(kit, rnd, on, o) {
    on.slope(0.42, 0.02, -0.12, [0, 0.1, 0], () => kit.within([0, 0.21, 0], [-PI / 2, 0, PI / 2], () => around(kit, -0.95, () => cabinet(kit, rnd, 0.8, 1.9, 0.42, { open: [0.55, 0] }))));
    on.foot(-0.52, -0.5, [0, o * 0.5, 0], () => kit.within([0, 0.3, 0], [0, 0, PI / 2], () => around(kit, -0.45, () => DRAW.wheelchair(kit, rnd))));
    on.slope(0.8, 0.5, 0, [0.1, o * -1.3, o * 0.12], () => cabinet(kit, rnd, 0.9, 0.85, 0.57, { top: true, open: [0, 0.6] }));
    on.land(0.42, 0.42, o * -PI / 2 + 0.15, () => cabinet(kit, rnd, 0.85, 1.9, 0.4, { tint: '#8aa39b' })); on.land(0.34, -0.42, o * -PI / 2, () => cabinet(kit, rnd, 0.85, 0.85, 0.57, { top: true })); on.land(0.34, -0.42, 0, () => kit.within([0, 1.12, 0], [2.9, 0.6, 0.1], () => around(kit, -0.3, () => chair(kit))));
    on.slope(0.45, 0.5, 0.1, [0, 0.16, o * -PI / 2], () => around(kit, -0.98, () => drip(kit)));
  },
  // Boards nailed across, behind them what was in the ward
  boards(kit, rnd, on, o) {
    for (const z of [-0.03, -0.89]) on.foot(0.02, z, 0, () => kit.within([0, 0, 0], [0, PI / 2, PI / 2], () => plank(kit, rnd, 2.1, [1.05, -0.045, 0], 0, { w: 0.09, thick: 0.07, nails: false })));
    for (let i = 0; i < 7; i++) on.foot(-0.035 - (i % 2) * 0.004, -0.45, PI / 2, () => plank(kit, rnd, rnd.of(1.02, 1.15), [rnd.of(-0.03, 0.03), 0.1 + i * 0.27, 0], [0, 0, rnd.of(-0.1, 0.1)]));
    for (const s of [-1, 1]) on.foot(-0.068 - (s > 0 ? 0.03 : 0), -0.45, PI / 2, () => plank(kit, rnd, 1.35, [0, 1, 0], [0, 0, s * 0.85]));
    on.foot(0.34, -0.45, [0, o * PI / 2, 0], () => kit.within([0, 0.2, 0], [-PI / 2 + 0.1, 0, 0.05], () => kit.within([0, 0, 0.93], 0, () => mattressOf(kit, rnd))));
    on.step(3, 0.02, o * -PI / 2 + 0.12, () => cabinet(kit, rnd, 0.78, 1.55, 0.4, { tint: '#b4bcb6', open: [0.3, 0] })); on.step(3, 0, 0, () => kit.within([0, 1.57, 0], 0.7, () => chair(kit)));
    on.land(0.63, 0.42, o * -PI / 2, () => cabinet(kit, rnd, 0.85, 0.85, 0.57, { top: true })); on.land(0.63, 0.42, 0, () => kit.within([0, 0.89, 0], 0.3, () => chair(kit))); on.land(0.42, -0.42, o * -PI / 2 - 0.1, () => cabinet(kit, rnd, 0.8, 1.9, 0.42));
  }
};

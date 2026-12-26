// Stairs behind a gate that go on up: a flight to a landing, another one back over it, a third one that is lost in the dark. Nobody gets there, the first flight and the landing are packed with whatever was at hand, but one sees that a floor is above
//   stairwell(kit, { side, front, high, name, tint, rnd, block })   inside of kit.within(gate), side = the one where nobody comes, front = z of the inner face of the wall with the hole, high = m to where it ends in the dark, name = material of the steps, block = one of BLOCKS
// What stops people is `stepsOf` in gate.js. The map gives it walls with `well()`
import * as THREE from 'three';
import { DRAW, bed, cupboard, drip, locker, stool } from './hospital-things.js';
import { ROOM, STEPS } from './gate.js';
import { bar, pipe } from './things.js';
import { LITTER, cyl, shade } from './tower/site.js';
import { board } from './tower/materials.js';

const { PI, atan2, hypot } = Math, HALF = ROOM.wide / 2, UP = 0.2, RUN = 0.23, FIRST = 7, SECOND = 14, THICK = 0.2;   // m: a step; how many of them to the landing and from there to the next one
const TURN = STEPS.from + (FIRST - 1) * RUN, LAND = FIRST * UP, END = TURN - (SECOND - 1) * RUN, TOP = LAND + SECOND * UP, SLOPE = atan2(UP, RUN);   // x where the first landing begins and its height, the same of the second one, how steep
const DARKER = [1, 0.75, 0.4];   // the higher, the less light

const dim = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
// Walls and the lid of it, from y = from up. The front is only over the hole, `over` m
export function well(kit, { front, high, name, tint, from = 0, over = 2.7, hit = null }) {
  const D = ROOM.deep, mid = front - D / 2, t = 0.1;
  for (const [y0, y1, k] of [[from, 2.7, DARKER[0]], [2.7, 4.2, DARKER[1]], [4.2, high, DARKER[2]]]) {
    const a = Math.max(from, y0), h = y1 - a, o = { tint: dim(tint, k), edge: 0, hit };
    if (h <= 0) continue;
    for (const s of [-1, 1]) kit.box(name, t, h, D + 0.1, [s * (HALF + t / 2 - 0.01), a, mid], o);
    kit.box(name, ROOM.wide + 0.1, h, t, [0, a, front - D - t / 2 + 0.01], o);
    const low = Math.max(a, over); if (y1 > low) kit.box(name, ROOM.wide + 0.1, y1 - low, t, [0, low, front + t / 2 - 0.01], o);
  }
  kit.box('dark', ROOM.wide + 0.3, 0.1, D + 0.4, [0, high, mid], { edge: 0 });
  coat(kit, { front, high, out: 0.1 });
}
// Another skin `out` m outside of the inner faces, over the corners: without it the moon shines in along them as thin lines
export function coat(kit, { front, high, out }) {
  const D = ROOM.deep, t = 0.04, o = { edge: 0 }, tall = high + out + 0.5, x = HALF + out + t / 2;
  for (const s of [-1, 1]) kit.box('dark', t, tall, D + 2 * out, [s * x, -0.4, front - D / 2], o);
  kit.box('dark', 2 * x, tall, t, [0, -0.4, front - D - out - t / 2], o);
  kit.box('dark', 2 * x, t, D + 2 * out + 2 * t, [0, high + out + 0.1, front - D / 2], o);
}

export function stairwell(kit, { side: o, front, high, name, tint, rnd, block, rail = '#3f4a45' }) {
  const near = front - STEPS.front, back = front - ROOM.deep, wide = (near - back) / 2, lanes = [near - wide / 2, back + wide / 2];
  const form = (points, lane, k, w = wide) => kit.put(name, new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(o * x, y))), { depth: w, bevelEnabled: false }), [0, 0, lane - w / 2], { tint: dim(tint, k), hit: 'concrete' });
  // A flight: n steps from x, y on the way `s`, under it a slab, or it stands on the ground
  const flight = (x, y, s, n, lane, k, solid = false) => {
    const points = [[x, y]], end = x + s * (n - 1) * RUN, top = y + n * UP;
    for (let i = 0; i < n; i++) { points.push([x + s * i * RUN, y + (i + 1) * UP]); if (i < n - 1) points.push([x + s * (i + 1) * RUN, y + (i + 1) * UP]); }
    if (solid) points.push([end, 0]); else points.push([end, top - THICK - 0.06], [x, y - THICK]);
    form(points, lane, k);
    for (let i = 0; i < n && y + i * UP < 3; i++) kit.box('stripes', 0.035, 0.004, wide - 0.02, [o * (x + s * (i * RUN + 0.02)), y + (i + 1) * UP, lane], { edge: 0, tint: dim('#ffffff', k) });
  };
  const deck = (x0, x1, y, lane, w, k, thick) => kit.box(name, x1 - x0, thick, w, [o * (x0 + x1) / 2, y - thick, lane], { edge: 0, tint: dim(tint, k), hit: 'concrete' });
  flight(STEPS.from, 0, 1, FIRST, lanes[0], DARKER[0], true); deck(TURN, HALF, LAND, near - wide, 2 * wide, 0.9, LAND);
  flight(TURN, LAND, -1, SECOND, lanes[1], 0.75);
  if (TOP < high) { deck(-HALF, END, TOP, near - wide, 2 * wide, DARKER[1], THICK); if (TOP + 0.4 < high) flight(END, TOP, 1, Math.floor((high - TOP) / UP), lanes[0], DARKER[2]); }
  // Rails on the open sides, they follow the steps
  const railing = (x, y, s, n, z, k) => {
    const at = i => [o * (x + s * (i + 0.5) * RUN), y + (i + 1) * UP], iron = { tint: dim(rail, k), hit: 'metal' }, last = n - 1;
    for (let i = 0; i < n; i += 2) { const [u, v] = at(i); if (v + 0.9 < high) kit.put('steel' in kit.materials ? 'steel' : 'iron', new THREE.CylinderGeometry(0.012, 0.012, 0.9, 8), [u, v + 0.45, z], iron); }
    for (const v of [0.5, 0.9]) kit.put('steel' in kit.materials ? 'steel' : 'iron', pipe([[at(0)[0], at(0)[1] + v, z], [at(last)[0], Math.min(high, at(last)[1] + v), z]], v > 0.6 ? 0.022 : 0.012, 8), [0, 0, 0], iron);
  };
  railing(STEPS.from, 0, 1, FIRST, near - 0.04, 1); railing(TURN, LAND, -1, SECOND, near - wide - 0.03, 0.8);
  // What shuts the way. Only bullets meet it, the steps are shut for people as they are. slope(at, fn) = lying on the first flight, `at` m up along it
  const { solid } = kit;
  kit.solid = (w, h, d, at, surface, how) => solid(w, h, d, at, surface, { ...how, walk: false });
  const long = hypot((FIRST - 1) * RUN, LAND - UP), on = {
    slope: (at, up, across, turn, fn) => kit.within([o * STEPS.from, UP, lanes[0]], [0, 0, o * SLOPE], () => kit.within([o * at * long, up, across], turn, fn)),
    step: (i, across, turn, fn) => kit.within([o * (STEPS.from + (i + 0.5) * RUN), (i + 1) * UP, lanes[0] + across], turn, fn),
    land: (x, z, turn, fn) => kit.within([o * (TURN + x), LAND, near - wide + z], turn, fn),
    foot: (x, z, turn, fn) => kit.within([o * (STEPS.from + x), 0, near + z], turn, fn)
  };
  try { BLOCKS[block](kit, rnd, on, o); } finally { kit.solid = solid; }
}

// ---- What the way is shut with ----
const plank = (kit, rnd, long, at, turn) => kit.box('ply' in kit.materials ? 'ply' : 'wood', long, 0.2, 0.03, at, { turn, tint: shade(rnd, '#a58c62', 0.2), edge: 0.003, uv: 'grain', hit: 'wood' });
export const BLOCKS = {
  // A bed on its side, lockers on the landing
  beds(kit, rnd, on, o) {
    on.slope(0.48, 0.42, 0, [0, PI / 2, 0], () => kit.within([0, 0, 0], [0, 0, 1.25], () => kit.within([0, -0.35, 0], 0, () => bed(kit, rnd))));
    on.land(0.42, 0.45, o > 0 ? -PI / 2 : PI / 2, () => locker(kit, 0.8, 1.9, 0.42)); on.land(0.36, -0.44, [0.0, o * -PI / 2 + 0.12, 0], () => locker(kit, 0.82, 1.55, 0.45, '#b4bcb6'));
    on.foot(-0.3, -0.45, [0, 0.12, 0], () => kit.within([0, 0.36, 0], [0, 0, PI / 2 - 0.12], () => kit.within([0, -0.42, 0], 0, () => cupboard(kit, 0.72)))); on.foot(-0.62, 0.05, [0, 0.7, 0], () => kit.within([0, 0.2, 0], [PI / 2, 0, 0], () => stool(kit)));
  },
  // Lockers slid down the steps, a wheelchair and chairs thrown over them
  lockers(kit, rnd, on, o) {
    on.slope(0.42, 0.02, -0.12, [0, 0.1, 0], () => kit.within([0, 0.21, 0], [PI / 2, 0, PI / 2], () => kit.within([0, -0.95, 0], 0, () => locker(kit, 0.8, 1.9, 0.42))));
    on.slope(0.28, 0.75, 0.1, [0.5, o * 0.9, 2.4], () => kit.within([0, -0.4, 0], 0, () => DRAW.wheelchair(kit, rnd)));
    on.slope(0.8, 0.5, 0, [0.3, o * 1.2, 0.2], () => cupboard(kit, 0.9));
    on.land(0.42, 0.42, o * -PI / 2 + 0.15, () => locker(kit, 0.85, 1.9, 0.4, '#8aa39b')); on.land(0.34, -0.42, o * -PI / 2, () => cupboard(kit, 0.85)); on.land(0.34, -0.42, 0, () => kit.within([0, 1.12, 0], [2.9, 0.6, 0.1], () => kit.within([0, -0.3, 0], 0, () => stool(kit))));
    on.foot(-0.2, -0.45, 0.4, () => kit.within([0, 0.03, 0], [PI / 2 - 0.05, 0.3, 0], () => drip(kit)));
  },
  // Boards nailed across, behind them what was in the ward
  boards(kit, rnd, on, o) {
    for (const z of [0.0, -0.86]) kit.within([0, 0, 0], 0, () => on.foot(0.02, z - 0.03, 0, () => kit.box('wood', 0.09, 2.05, 0.09, [0, 0, 0], { tint: '#7d6844', edge: 0.004, uv: 'grain', hit: 'wood' })));
    for (let i = 0; i < 5; i++) on.foot(-0.05, -0.45, PI / 2, () => plank(kit, rnd, rnd.of(1.02, 1.2), [rnd.of(-0.04, 0.04), 0.22 + i * 0.36, 0], [0, 0, rnd.of(-0.13, 0.13)]));
    on.slope(0.55, 0.4, 0, [0, PI / 2, 0], () => kit.within([0, 0, 0], [0, 0, -1.3], () => kit.within([0, -0.35, 0], 0, () => bed(kit, rnd, { sheet: false }))));
    on.slope(0.62, 1.1, 0, [0.4, 0.8, 2.6], () => kit.within([0, -0.4, 0], 0, () => stool(kit)));
    on.land(0.4, 0.42, o * -PI / 2, () => cupboard(kit, 0.85)); on.land(0.4, 0.42, 0, () => kit.within([0, 0.9, 0], 0.3, () => stool(kit))); on.land(0.42, -0.42, o * -PI / 2 - 0.1, () => locker(kit, 0.8, 1.9, 0.42));
  },
  // On a building site: bags of cement on the steps, sheets that lean on them, boards and a barrow
  cement(kit, rnd, on, o) {
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) on.step(i, (j % 2 ? 0.02 : -0.02), rnd.of(-0.08, 0.08), () => { for (const s of [-1, 1]) if (j < 3 || rnd() < 0.6) kit.box('card', 0.4, 0.135, 0.43, [0, j * 0.13, s * 0.22], { tint: shade(rnd, '#8f8776', 0.09), edge: 0.045, hit: 'sand' }); });
    on.slope(0.45, 0.95, 0.05, [PI, 0.35, 0.1], () => kit.within([0, -0.35, 0], 0, () => LITTER.barrow(kit, rnd)));
    for (let i = 0; i < 3; i++) on.foot(-0.18 - i * 0.05, -0.42 + i * 0.05, [0, 0, o * (-0.16 - i * 0.02)], () => kit.box('ply', 0.022, 1.5 - i * 0.28, 0.84, [0, 0, 0], { tint: shade(rnd, '#c4a572'), edge: 0, uv: 'grain', hit: 'wood' }));
    pack(kit, rnd, on);
  },
  // Boards across, a sign, pipes of the scaffolding jammed between the steps and the rail
  closed(kit, rnd, on, o) {
    for (const z of [0.0, -0.86]) on.foot(0.02, z - 0.03, 0, () => cyl(kit, 'iron', 0.03, 2.1, [0, 1.05, 0], { tint: '#a9b0b2', seg: 10, hit: 'metal' }));
    for (let i = 0; i < 4; i++) on.foot(-0.05, -0.45, o * -PI / 2, () => plank(kit, rnd, rnd.of(1.02, 1.2), [0, 0.2 + i * 0.46, 0], [0, 0, rnd.of(-0.12, 0.12)]));
    on.foot(-0.075, -0.45, o * -PI / 2, () => kit.put('boards', board(0.5, 0.5, 'stairs'), [0, 1.22, 0.012], { uv: 'own' }));
    for (let i = 0; i < 7; i++) on.slope(0.5, 0.12 + i * 0.13, rnd.of(-0.3, 0.3), [0, rnd.of(-0.25, 0.25), rnd.of(-0.2, 0.2)], () => cyl(kit, 'iron', 0.026, rnd.of(1.5, 2.1), [0, 0, 0], { lie: 'x', seg: 8, tint: '#a9b0b2', hit: 'metal' }));
    on.slope(0.6, 0.3, 0, [0, 0, 0], () => LITTER.wood(kit, rnd)); on.step(1, 0.1, 0.3, () => LITTER.blocks(kit, rnd));
    pack(kit, rnd, on);
  }
};
// Boxes and blocks that fill the landing of the building site
function pack(kit, rnd, on) {
  for (const z of [-0.45, 0.42]) { let y = 0; for (let j = 0; j < 3; j++) { const h = rnd.of(0.42, 0.6), w = rnd.of(0.66, 0.8), at = y; on.land(0.45, z, rnd.of(-0.12, 0.12), () => { kit.box('ply', w, h - 0.01, w, [0, at, 0], { tint: shade(rnd, '#8a7048'), edge: 0.004, uv: 'grain', hit: 'wood' }); for (const s of [-1, 1]) for (const v of [0.02, h - 0.12]) { kit.box('ply', w + 0.03, 0.09, 0.02, [0, at + v, s * (w / 2 + 0.008)], { tint: shade(rnd, '#b0925f'), edge: 0, uv: 'grain' }); kit.box('ply', 0.02, 0.09, w + 0.03, [s * (w / 2 + 0.008), at + v, 0], { tint: shade(rnd, '#b0925f'), edge: 0, uv: 'grain' }); } }); y += h; } }
}

// The mall in numbers: everything one meets there and the ways to chain moves over it. No three.js, runs in Node, so routes and the opponent can be tried without a picture.
// All of it is one half, turned half around the middle for the other one, so neither side is better. Metres, y up, the hall goes along x
//
//   z -11 to -7.2   two shops in a row: in under a shutter that did not close, over tables, out through the window
//   z -7.2 to -4.6  the arcade, over it the gallery at 3 m with an escalator at one end and an open edge at the other
//   z -4.6 to 0     the atrium under the glass roof, with a bridge across its middle and a coffee bar under that
// Sizes come from the moves like those of rooftop/plan.js. What is new here: a railing is vaulted and then one falls 3 m, panes of glass break under whoever runs into them (throughPane of the engine)
export const X = 17, Z = 11, UP = 3, DECK = 0.3, SHOP = 7.2, EDGE = 4.6, ROOF = 7.2;   // half of the hall, the gallery and how thick it is, the shop fronts, the edge of the gallery, the glass roof
export const STEP = 0.2, TREAD = 0.36, RAIL = 1.02, DOOR = 2.5;                         // steps of the escalator, railing, height of shop windows

const box = (kind, x0, x1, z0, z1, y1, y0 = 0, more = {}) => ({ kind, min: [x0, y0, z0], max: [x1, y1, z1], ...more });
// Steps from height y0 at `from` up to y1 along x or z (way = [1, 0], [0, -1] ...), wide on the other axis from a to b. Each reaches to the end of the flight
function stairs(kind, from, way, a, b, y0, y1, tread, step) {
  const n = Math.round((y1 - y0) / step), along = way[0] ? 0 : 1, dir = way[along];
  return Array.from({ length: n }, (_, i) => {
    const u = [from + dir * i * tread, from + dir * n * tread].sort((p, q) => p - q), [x, z] = along ? [[a, b], u] : [u, [a, b]];
    return box(kind, ...x, ...z, y0 + (i + 1) * step, 0, { stair: true, first: i === 0, way, n: i });
  });
}
// Glass in a shop front or under a hand rail
const pane = (x0, x1, z0, z1, y1 = DOOR, y0 = 0, of = 'front') => box('glass', x0, x1, z0, z1, y1, y0, { of });
// Railing of the gallery from a to b along x at z, or along z at x: panes with a rail over them
function railing(a, b, at, alongZ = false) {
  const n = Math.round(Math.abs(b - a) / 1.55), T = 0.03, list = [], put = (make, u0, u1, t, ...more) => list.push(alongZ ? make(at - t, at + t, u0, u1, ...more) : make(u0, u1, at - t, at + t, ...more));
  for (let i = 0; i < n; i++) put(pane, a + (b - a) * i / n + 0.02, a + (b - a) * (i + 1) / n - 0.02, 0.012, UP + RAIL - 0.07, UP, 'rail');
  put((...o) => box('rail', ...o), a, b, T, UP + RAIL, UP + RAIL - 0.07);
  return list;
}
const E0 = -14.6, E1 = E0 + 15 * TREAD, G = 9;   // the escalator from its first step to the gallery, the open end of the gallery
export const HALF = [
  // Both shops: walls, windows and doors. The first is entered under a shutter from the west, the second has one in front
  box('wall', E1 - 0.1, E1 + 0.1, -Z, -10.3, UP - DECK), box('shutter', E1 - 0.08, E1 + 0.08, -10.3, -8.3, UP - DECK, 1.3), box('wall', E1 - 0.1, E1 + 0.1, -8.3, -SHOP, UP - DECK),
  box('pier', E1 - 0.1, -8.9, -SHOP - 0.1, -SHOP + 0.1, UP - DECK), pane(-8.9, -6.1, -SHOP - 0.02, -SHOP + 0.02), pane(-4.3, -1.5, -SHOP - 0.02, -SHOP + 0.02), box('pier', -1.5, 0.9, -SHOP - 0.1, -SHOP + 0.1, UP - DECK),
  pane(0.9, 3.7, -SHOP - 0.02, -SHOP + 0.02), box('shutter', 3.7, 5.5, -SHOP - 0.08, -SHOP + 0.08, UP - DECK, 1.3), pane(5.5, 8.3, -SHOP - 0.02, -SHOP + 0.02), box('pier', 8.3, G + 0.1, -SHOP - 0.1, -SHOP + 0.1, UP - DECK),
  box('wall', -0.1, 0.1, -Z, -10.3, UP - DECK), box('wall', -0.1, 0.1, -8.3, -SHOP - 0.1, UP - DECK), box('lintel', -0.1, 0.1, -10.3, -8.3, UP - DECK, 2.2),
  box('wall', G - 0.1, G + 0.1, -Z, -10.4, UP - DECK), pane(G - 0.02, G + 0.02, -10.4, -8.2), box('wall', G - 0.1, G + 0.1, -8.2, -SHOP - 0.1, UP - DECK),
  ...[[-8.9, -6.1], [-6.1, -4.3], [-4.3, -1.5], [0.9, 3.7], [5.5, 8.3]].map(([a, b]) => box('lintel', a, b, -SHOP - 0.1, -SHOP + 0.1, UP - DECK, DOOR)), box('lintel', G - 0.1, G + 0.1, -10.4, -8.2, UP - DECK, DOOR),
  box('shelf', -8.4, -1, -Z, -10.6, 2.2), box('shelf', 1, 8.2, -Z, -10.6, 2.2),
  box('table', -4, -3.1, -10.2, -8.5, 0.85), box('seat', 2, 2.7, -10.1, -8.5, 0.5), box('till', 5.6, 6.2, -10.2, -8.5, 1.05),
  // The gallery and what stands on it, over the shops a wall of closed ones
  box('deck', E1, G, -SHOP, -EDGE, UP, UP - DECK), box('upper', E1, G, -SHOP - 0.3, -SHOP, ROOF, UP), box('slab', E1, G, -Z, -SHOP, UP, UP - DECK),
  ...railing(E1, -1.3, -EDGE), ...railing(1.3, G, -EDGE), ...railing(-5.7, -EDGE, E1, true), ...railing(-EDGE, 0, -1.3, true), ...railing(-EDGE, 0, 1.3, true),
  box('tub', -5.2, -4.4, -7.1, -5.5, UP + 0.5, UP), box('bench', 3.8, 5.4, -7.1, -6.5, UP + 0.46, UP),
  // The escalator, its sides follow the steps
  ...stairs('escalator', E0, [1, 0], -6.9, -5.9, 0, UP, TREAD, STEP),
  ...[-7.1, -5.9].flatMap(z => Array.from({ length: 5 }, (_, i) => box('side', E0 + i * 3 * TREAD, E0 + (i + 1) * 3 * TREAD, z, z + 0.2, (i * 3 + 2) * STEP + 0.92, 0, { n: i }))),
  // The arcade
  ...[-7.6, -2.7, 2.7, 7.6].map(x => box('column', x - 0.22, x + 0.22, -5.12, -4.68, UP - DECK)),
  box('stand', -3.4, -2.4, -6.7, -5.5, 1), box('bin', 5.9, 6.9, -6.5, -5.5, 0.88),
  // The atrium
  box('cart', -10.4, -9.6, -3.9, -2, 1), box('tub', -6.7, -5.7, -4.2, -1.5, 0.5, 0, { tree: true }), box('tree', -6.28, -6.12, -4.03, -3.87, 5, 0.5),
  box('board', -0.03, 0.03, -3.95, -1.75, 1.6, 1.3), box('bar', -3.9, -3.3, -1.8, 1.8, 1.05), box('sofa', 4.6, 5.5, -3.9, -2, 0.75), box('booth', 8.7, 10.1, -3.4, -2.4, 2.1),
  // The corner with a stage of wood
  box('stage', 11.6, X, -Z, -7.5, 0.9), ...stairs('step', -6.6, [0, -1], 14.6, 16.4, 0, 0.9, 0.3, 0.18), box('machine', -13.2, -11.4, -Z, -10.2, 1.95)
];
const around = ({ min: a, max: b, way, ...o }) => ({ ...o, min: [-b[0], a[1], -b[2]], max: [-a[0], b[1], -a[2]], ...(way && { way: way.map(v => -v || 0) }), side: 1 });
export const CORE = [box('bridge', -1.3, 1.3, -EDGE, EDGE, UP, UP - DECK, { side: 0 }), box('core', -1.3, 1.3, -1, 1, UP - DECK, 0, { side: 0 })];   // in the middle, only once
export const THINGS = [
  ...HALF.map(o => ({ ...o, side: 0 })), ...HALF.map(around),
  ...CORE
];
const T = 0.4;
export const EDGES = [box('edge', -X - T, X + T, -Z - T, -Z, 9), box('edge', -X - T, X + T, Z, Z + T, 9), box('edge', -X - T, -X, -Z - T, Z + T, 9), box('edge', X, X + T, -Z - T, Z + T, 9)];
export const AREA = { min: [-X + 0.3, -Z + 0.3], max: [X - 0.3, Z - 0.3] }, START = [-14, -2.9];

const turnedAround = list => [...list, ...list.map(([x, z]) => [-x, -z])];
export const SPAWNS = turnedAround([[-15.6, -9.2], [-15.6, -3.2], [-15.2, 2.6]]), APART = 20;

// Ways to chain moves, for the opponent, see duel/lines.js
const lines = [
  // Through both shops: under the shutter, over the table, the seat and the till, out through the window. And back
  [[-14, -9.3], [-11.2, -9.3, 'slide'], [-6, -9.3, 'vault'], [-2.4, -9.3], [0.2, -9.3, 'roll'], [3.8, -9.3, 'vault'], [7, -9.3], [10.3, -9.2], [10.5, -5.6]],
  [[10.4, -5.6], [10.4, -9.1], [7.8, -9.3, 'vault'], [4.4, -9.3, 'roll'], [0.6, -9.3], [-1.6, -9.3, 'vault'], [-5.4, -9.3, 'slide'], [-12.4, -9]],
  // The atrium: over the cart and the tub, under the board, over the sofa
  [[-14, -2.9], [-11.9, -2.9, 'vault'], [-8.4, -2.7, 'roll'], [-4.2, -2.8, 'slide'], [2.6, -2.9, 'vault'], [7, -2.9]],
  [[7.4, -2.9], [7, -2.9, 'vault'], [3.4, -2.9, 'slide'], [-3.8, -2.7, 'roll'], [-8, -2.9, 'vault'], [-12.6, -2.9]],
  // Up the escalator, over the tub and with a flip off the open end of the gallery
  [[-15.8, -6.4], [-14, -6.4], [-8.8, -6.4], [-6.8, -6.2, 'roll'], [-2, -5.9], [6.6, -5.9], [8.6, -5.9, 'flip'], [15.9, -4.4]],
  // Up and over the railing, with a roll where it comes down
  [[-15.8, -6.4], [-14, -6.4], [-9, -6.4], [-8, -6, 'vault'], [-7.9, -4, 'drop'], [-7.8, 2.4]],
  // Over the bridge, off it onto the ground beside the bar
  [[-15.8, -6.4], [-14, -6.4], [-8.8, -6.4], [-6.8, -6.2, 'roll'], [-1.4, -6], [-0.2, -4.6], [0, -2.6, 'vault'], [2.2, -2.7, 'drop'], [6.6, -1]],
  // Through the window of the first shop with a roll
  [[-8.3, -0.6], [-8.3, -4.8, 'roll'], [-8.1, -9.2], [-5.4, -9.3]]
];
export const LINES = lines.flatMap(l => [l, l.map(([x, z, ...what]) => [-x, -z, ...what])]);
export const SURFACES = { wall: 'concrete', pier: 'concrete', lintel: 'concrete', shutter: 'metal', shelf: 'wood', table: 'wood', seat: 'cloth', till: 'wood', deck: 'tile', slab: 'concrete', upper: 'concrete', bridge: 'tile', rail: 'metal', glass: 'tile', tub: 'concrete', tree: 'wood', bench: 'wood', escalator: 'metal', side: 'metal', column: 'concrete', stand: 'plastic', bin: 'metal', cart: 'wood', board: 'metal', bar: 'wood', sofa: 'cloth', booth: 'metal', stage: 'wood', step: 'wood', machine: 'metal', core: 'concrete', edge: 'concrete' };
// What person.solid() takes, `clear` = one sees through it
export const solidOf = ({ min, max, kind, stair }) => ({ min, max, surface: SURFACES[kind], ...(stair && { stair }), ...(kind === 'glass' && { clear: true }) });

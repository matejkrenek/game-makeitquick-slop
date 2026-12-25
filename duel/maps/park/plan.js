// The park in numbers: everything one meets there and the ways to chain moves over it, as rooftop/plan.js. No three.js, runs in Node.
// All of it is one half, the other one is the same turned half around the middle, so neither side is better. Metres, y up, the lanes go along x.
// Sizes come from the moves, they are listed in rooftop/plan.js. What is new here: slopes one runs up and flies off, hedges that hide but let bullets through, and a stream in which every step is heard
export const X = 17, Z = 12, LOW = 1.2, TOP = 2.4;   // half of the park, the height of the bandstand and that of the bridge
export const STEP = 0.2, TREAD = 0.28, STREAM = 1.4, WATER = 0.4;   // half of the width of the stream, how high the water of a fountain stands
const RISE = 0.08;   // m between the unseen steps a slope is made of

// kind = how it is drawn, see ../park.js. min and max = its corners. walk: false = only drawn and hit by bullets
const box = (kind, x0, x1, z0, z1, y1, y0 = 0, more = {}) => ({ kind, min: [x0, y0, z0], max: [x1, y1, z1], ...more });
// Steps from the ground at `from` up to y1 along x or z (way = [1, 0], [0, -1] ...), wide on the other axis from a to b. Each reaches to the end of the flight
function stairs(kind, from, way, a, b, y1, { rise = STEP, tread = TREAD } = {}) {
  const n = Math.round(y1 / rise), list = [], along = way[0] ? 0 : 1, dir = way[along];
  for (let i = 0; i < n; i++) {
    const u = [from + dir * i * tread, from + dir * n * tread].sort((p, q) => p - q), v = [a, b], [x, z] = along ? [v, u] : [u, v];
    list.push(box(kind, x[0], x[1], z[0], z[1], y1 * (i + 1) / n, 0, { stair: true, first: i === 0, way, n: i, long: n * tread, high: y1 }));
  }
  return list;
}
// A slope for skates, from the ground at x0 up to y at x1
// The unseen steps begin a little further, because feet stand on the highest thing under the whole body, so over a slope they would hover
const slope = (x0, x1, z0, z1, y) => { const n = Math.round(y / RISE), way = Math.sign(x1 - x0), from = x0 + way * 0.22; return stairs('slope', from, [way, 0], z0, z1, y, { rise: y / n, tread: Math.abs(x1 - from) / n }).map(o => ({ ...o, long: Math.abs(x1 - x0) })); };

const HALF = [
  // The north lane from west to east. Skatepark: a bank up to a platform, a box with a slope on both sides, a ledge beside it
  box('platform', -X, -15, -11, -6.2, LOW),
  ...slope(-13, -15, -11, -6.2, LOW),
  ...slope(-9.7, -7.9, -9.5, -6.9, 1), box('table', -7.9, -6.4, -9.5, -6.9, 1), ...slope(-4.6, -6.4, -9.5, -6.9, 1),
  box('ledge', -10.6, -7.6, -11.4, -10.9, 0.45),
  // Over the stream, over a hedge, through the bandstand
  box('hedge', 4.3, 5, -10.6, -5.6, 0.95),
  box('stand', 7.8, 12.4, -10.3, -5.7, LOW),
  ...stairs('step', -5.7 + 6 * TREAD, [0, -1], 9.2, 11, LOW),
  ...[7.9, 12.3].flatMap(x => [-10.2, -5.8].map(z => box('post', x - 0.08, x + 0.08, z - 0.08, z + 0.08, 4, LOW))),
  box('rail', 8, 12.2, -10.26, -10.14, LOW + 0.9, LOW),
  // A tree that fell over the stream, one slides under it
  box('log', -3, 2.7, -4.9, -4.3, 1.86, 1.26), box('roots', -3.8, -3, -5.3, -3.9, 2), box('rock', 2.1, 2.9, -5, -4.2, 1.26),
  // The middle: up to the bridge, the fountain, hedges as walls between the lanes
  ...stairs('stone', -4.24 - 12 * TREAD, [1, 0], -1.1, 1.1, TOP),
  box('pier', -4.24, -1.8, -1.1, 1.1, TOP),
  ...[[-13.4, -13, -1.8, 1.8], [-10.2, -9.8, -1.8, 1.8], [-13, -10.2, -1.8, -1.4], [-13, -10.2, 1.4, 1.8]].map(([a, b, c, d]) => box('rim', a, b, c, d, 0.5)),
  box('water', -13, -10.2, -1.4, 1.4, WATER), box('basin', -12.05, -11.15, -0.45, 0.45, 2.2, WATER),
  box('hedge', -13.2, -9, -4.7, -3.9, 2.2),
  box('hedge', 6.2, 7, -4.7, -2.7, 2.2),
  box('bench', 13.2, 15, -3.4, -2.8, 0.9),
  // Trees, only their trunks are met
  ...[[-11.9, -5.6], [-3.4, -10.9], [6.2, -11.1], [15.9, -5], [-7.6, -5.2]].map(([x, z], n) => box('tree', x - 0.2, x + 0.2, z - 0.2, z + 0.2, 6, 0, { n }))
];
const around = ({ min: a, max: b, way, ...o }) => ({ ...o, min: [-b[0], a[1], -b[2]], max: [-a[0], b[1], -a[2]], ...(way && { way: way.map(v => -v || 0) }), side: 1 });
export const THINGS = [
  ...HALF.map(o => ({ ...o, side: 0 })), ...HALF.map(around),
  // The arch of the bridge over the stream: a run goes under it
  box('arch', -1.8, 1.8, -1.1, 1.1, TOP, 2.1, { side: 0 })
];
// Around the park a wall with a fence, higher than anybody gets
const T = 0.4;
export const EDGES = [box('edge', -X - T, X + T, -Z - T, -Z, 9), box('edge', -X - T, X + T, Z, Z + T, 9), box('edge', -X - T, -X, -Z - T, Z + T, 9), box('edge', X, X + T, -Z - T, Z + T, 9)];
export const AREA = { min: [-X + 0.3, -Z + 0.3], max: [X - 0.3, Z - 0.3] }, START = [-14.6, -3];
// Crowns hide who is behind them, from the bridge and in the air: x, z, half of the width, from, to
export const CROWNS = THINGS.filter(o => o.kind === 'tree').map(({ min, max, n, side }) => ({ at: [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2], n, side }));

const turnedAround = list => [...list, ...list.map(([x, z]) => [-x, -z])];
export const SPAWNS = turnedAround([[-14.8, -4.2], [-15.6, 4.2], [-15.4, 8.6]]), APART = 20;

// Ways to chain moves, for the opponent, see duel/lines.js: [x, z, what to do from there on the way to the next point]
const lines = [
  // The whole lane east: up the slope and off it, over the stream and the hedge, through the bandstand
  [[-12.6, -8.2], [-10, -8.2], [-7.2, -8.2, 'flip'], [-2.4, -8, 'jump'], [2.4, -8, 'vault'], [6.3, -8, 'vault'], [11.4, -8, 'flip'], [16.1, -8]],
  // And back west, a roll out of the bandstand
  [[15.8, -8.4], [14.2, -8, 'vault'], [8.2, -8, 'jump'], [1.9, -8, 'jump'], [-2.6, -8.2], [-6.2, -8.2, 'flip'], [-10.6, -8.4]],
  // Over the bridge and off it
  [[-8.7, 0.6], [-7.4, 0], [-3.6, 0], [-1.6, -0.6, 'flip'], [3, -3.8]],
  [[-8.7, -0.6], [-7.4, 0], [-3.6, 0], [0.2, 0.6, 'flip'], [4.8, 3.6]],
  // Down the stream, under the fallen tree and the bridge
  [[-0.4, -10.6], [-0.4, -7, 'slide'], [-0.2, -1.6], [0.2, 2.2, 'slide'], [0.4, 7.6]],
  // Up the bank and off its side
  [[-9.6, -10.3], [-12.7, -9.6], [-15.6, -7.6], [-15.7, -6.6, 'drop'], [-15, -0.9]]
];
export const LINES = lines.flatMap(l => [l, l.map(([x, z, ...what]) => [-x, -z, ...what])]);
// What person.solid() takes
export const solidOf = ({ min, max, kind, stair }) => ({ min, max, surface: SURFACES[kind], ...(stair && { stair }) });
export const SURFACES = { platform: 'concrete', slope: 'concrete', table: 'concrete', ledge: 'concrete', hedge: 'leaves', stand: 'wood', step: 'wood', post: 'wood', rail: 'wood', log: 'wood', roots: 'dirt', rock: 'concrete', stone: 'concrete', pier: 'concrete', arch: 'concrete', rim: 'concrete', water: 'puddle', basin: 'concrete', bench: 'wood', tree: 'wood', edge: 'concrete' };

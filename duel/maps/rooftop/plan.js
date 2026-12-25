// The rooftop in numbers: everything one meets there and the ways to chain moves over it. No three.js, runs in Node, so routes and the opponent can be tried without a picture.
// All of it is one half, `both` adds the same turned half around the middle, so neither side is better. Metres, y up, the lanes go along x
//
// The sizes come from the moves (3d/person.js, vault.js and stunts.js of the engine), for a run of 5.6 m/s:
//   a slide goes 4 to 5 m and needs 1.16 m over the ground, a run and a jump clear 3.3 m on the level, a vault goes over 1.4 m, a roll over 1.2 m ahead and 1.05 m back, both at most 1.6 m deep,
//   one climbs up to 1.25 m, a fall from 0.7 m on may go over into a roll. After each of them 2.5 to 4 m are enough for the next one, so that is how far the things in a lane are apart
export const X = 16, Z = 11, LOW = 1.2, TOP = 2.4;   // half of the roof, the height of the landings and that of the catwalk
export const STEP = 0.2, TREAD = 0.28;

// kind = how it is drawn, see ../rooftop.js. at = the middle of its bottom, size = [x, y, z]
const box = (kind, x0, x1, z0, z1, y1, y0 = 0, more = {}) => ({ kind, min: [x0, y0, z0], max: [x1, y1, z1], ...more });
// Steps from height y0 at `from` up to y1 along x or z (way = [1, 0], [0, -1] ...), wide on the other axis from a to b
function stairs(from, way, a, b, y0, y1) {
  const n = Math.round((y1 - y0) / STEP), list = [], along = way[0] ? 0 : 1, dir = way[along];
  for (let i = 0; i < n; i++) {
    const u = [from + dir * i * TREAD, from + dir * n * TREAD].sort((p, q) => p - q), v = [a, b], y = y0 + (i + 1) * STEP, [x, z] = along ? [v, u] : [u, v];
    list.push(box('stair', x[0], x[1], z[0], z[1], y, 0, { stair: true, first: i === 0, way, n: i }));
  }
  return list;
}

const HALF = [
  // The north lane from west to east: over the fire wall, under the duct, over the skylight, up onto the landing, across the gap, onto the terrace
  box('firewall', -9.38, -9.02, -10.8, -5, 1),
  box('duct', -4.4, -3.7, -10, -5.6, 1.92, 1.26),
  box('riser', -4.5, -3.6, -10.8, -9.95, 1.98),
  box('cooler', -5.1, -3, -5.65, -4.4, 1.3),
  box('skylight', -0.5, 0.7, -9.4, -5.6, 0.85),
  box('landing', 5.2, 7.1, -9.6, -7, LOW),
  box('terrace', 9.3, X, -Z, -5.4, LOW),
  ...stairs(-3.7 - 0.02, [0, -1], 13.3, 15, 0, LOW),
  // From the landing up to the catwalk, which goes over the lift house to the same on the other side
  ...stairs(-7, [0, 1], 5.4, 6.8, LOW, TOP),
  box('deck', 5.4, 6.8, -5.32, -0.7, TOP, TOP - 0.12),
  box('deck', 2.2, 6.8, -0.7, 0.7, TOP, TOP - 0.12),
  ...stairs(6.8 + 12 * TREAD, [-1, 0], -0.7, 0.7, 0, TOP),
  // Beside the lift house
  box('chimney', -7.4, -6.6, -3.8, -3, 2.9),
  box('bench', 2.9, 4.1, -4.4, -3.7, 0.95),
  box('vent', 12.9, 13.8, -2.3, -1.4, 1.05),
  box('vent', -12.9, -12, -5.4, -4.5, 1.05)
];
const around = ({ min: a, max: b, way, ...o }) => ({ ...o, min: [-b[0], a[1], -b[2]], max: [-a[0], b[1], -a[2]], ...(way && { way: way.map(v => -v || 0) }), side: 1 });
export const THINGS = [
  ...HALF.map(o => ({ ...o, side: 0 })), ...HALF.map(around),
  box('house', -2.2, 2.2, -1.5, 1.5, TOP, 0, { side: 0 }),
  // Legs of the water tower on it, in the corners, so that one runs between them
  ...[-1, 1].flatMap(a => [-1, 1].map(b => box('leg', a * 2 - 0.08, a * 2 + 0.08, b * 1.3 - 0.08, b * 1.3 + 0.08, 5, TOP, { side: 0 })))
];
// Around the roof a parapet with a fence, higher than anybody gets
const T = 0.4;
export const EDGES = [box('edge', -X - T, X + T, -Z - T, -Z, 9), box('edge', -X - T, X + T, Z, Z + T, 9), box('edge', -X - T, -X, -Z - T, Z + T, 9), box('edge', X, X + T, -Z - T, Z + T, 9)];
export const AREA = { min: [-X + 0.3, -Z + 0.3], max: [X - 0.3, Z - 0.3] };

const turnedAround = list => [...list, ...list.map(([x, z]) => [-x, -z])];
export const SPAWNS = turnedAround([[-13.6, -8.4], [-14.2, -3.2], [-11.4, -7]]), APART = 20;

// Ways to chain moves, for the opponent, see duel/lines.js: [x, z, what to do from there on the way to the next point]
const lines = [
  // The whole lane east and off the terrace
  [[-13, -7.6], [-10.5, -7.6, 'vault'], [-6.1, -7.6, 'slide'], [-2.3, -7.6, 'roll'], [4.1, -8.2, 'vault'], [6.8, -8.2, 'jump'], [9.9, -8.2], [11.3, -5.9, 'flip'], [12, -1.4]],
  // And back west, the roll off the landing goes on over the skylight
  [[14.1, -3], [14.1, -6.4], [11.4, -8.2], [9.65, -8.2, 'jump'], [5.7, -7.9, 'drop'], [-1.9, -7.6, 'slide'], [-7.9, -7.6, 'roll'], [-12.4, -7.6]],
  // Over the top: up the stairs, along the catwalk, off the roof of the lift house
  [[-11.2, 0], [-6.6, 0], [-2, 0], [0.2, -1.1, 'flip'], [2.4, -6]],
  [[-11.2, 0], [-6.6, 0], [-3.2, 0], [-1.2, 1.15, 'flip'], [0.8, 6]],
  // From the landing up to the catwalk and down beside it
  [[2.6, -8.3], [4.1, -8.3, 'vault'], [6.1, -8.1], [6.1, -4.6], [5.9, -3.8, 'flip'], [2.8, -2.1]],
  // Under the catwalk to the other lane
  [[-4.6, -3.2], [-4.6, -2.2, 'slide'], [-4.4, 2.4, 'jump'], [-4.9, 5.4]],
  [[-4.9, 5], [-4.4, 2.2, 'slide'], [-4.6, -2.6]]
];
export const LINES = lines.flatMap(l => [l, l.map(([x, z, ...what]) => [-x, -z, ...what])]);
// What person.solid() takes
export const solidOf = ({ min, max, kind, stair }) => ({ min, max, surface: SURFACES[kind], ...(stair && { stair }) });
export const SURFACES = { firewall: 'concrete', duct: 'metal', riser: 'metal', cooler: 'metal', skylight: 'metal', landing: 'metal', terrace: 'concrete', stair: 'metal', deck: 'metal', chimney: 'concrete', bench: 'wood', vent: 'metal', house: 'concrete', leg: 'metal', edge: 'concrete' };

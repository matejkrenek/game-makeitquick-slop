// The yard of the tutorial in numbers, only data, runs in Node: three lanes side by side, joined at their ends, 19.6 x 34 m. The player goes up the first one, down the second and up the third.
// Everything goes across the whole lane, so there is no way around a lesson. kind = how place.js draws it. Tests: tools/tests/tutorial.test.js
export const X = 9.4, Z = 17, WIDE = 6, HIGH = 4.2, LANES = [-6.4, 0, 6.4], CLIMBS = 2.2;   // CLIMBS = m, what is higher nobody climbs onto: walls and gates
export const START = [-6.4, 14.6];
const across = (kind, lane, z0, z1, y0, y1, surface = 'concrete') => ({ kind, min: [LANES[lane] - WIDE / 2, y0, z0], max: [LANES[lane] + WIDE / 2, y1, z1], surface });

export const THINGS = [
  { kind: 'wall', min: [-3.4, 0, -12], max: [-3, HIGH, Z], surface: 'concrete' },
  { kind: 'wall', min: [3, 0, -Z], max: [3.4, HIGH, 12], surface: 'concrete' },
  across('low', 0, -6.8, -6.3, 0, 1),
  across('block', 1, -8.6, -6, 0, 2, 'wood'),
  across('roof', 1, -0.9, 0.9, 1.4, 3.2),
  across('bar', 1, 8.6, 9.2, 1.4, 3.2),
  across('table', 2, -9.4, -8.8, 0, 0.98, 'wood')
];
export const EDGES = [
  { min: [-X - 0.4, 0, -Z - 0.4], max: [-X, HIGH, Z + 0.4], surface: 'concrete' }, { min: [X, 0, -Z - 0.4], max: [X + 0.4, HIGH, Z + 0.4], surface: 'concrete' },
  { min: [-X, 0, -Z - 0.4], max: [X, HIGH, -Z], surface: 'concrete' }, { min: [-X, 0, Z], max: [X, HIGH, Z + 0.4], surface: 'concrete' }
];
// after = the lesson that opens it
const gate = (after, lane, z) => ({ after, ...across('gate', lane, z - 0.06, z + 0.06, 0, 3, 'metal') });
export const GATES = [gate('walk', 0, 8.4), gate('jump', 0, -1), gate('vault', 0, -10.6), gate('climb', 1, -3), gate('crouch', 1, 2.4), gate('slide', 1, 12.4), gate('flip', 2, 4.2), gate('wallrun', 2, -6.6)];
// Papers to shoot at, [x, y, z]
export const PAPERS = [[4.7, 1.5, -15.6], [6.4, 1.5, -16], [8.1, 1.5, -15.6]];

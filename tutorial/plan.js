// The yard of the tutorial in numbers, only data, runs in Node: five lanes side by side, joined at their ends, 32 x 40 m. The player goes up the first one, down the second and so on.
// Every move has a part of a lane for itself. Everything goes across the whole lane, so there is no way around a lesson. kind = how place.js draws it. Tests: tools/tests/tutorial.test.js
export const X = 15.8, Z = 20, WIDE = 6, HIGH = 4.2, LANES = [-12.8, -6.4, 0, 6.4, 12.8], CLIMBS = 2.2;   // CLIMBS = m, what is higher nobody climbs onto: walls and gates
export const START = [-12.8, 18.4];
const across = (kind, lane, z0, z1, y0, y1, surface = 'concrete', wide = WIDE) => ({ kind, min: [LANES[lane] - wide / 2, y0, z0], max: [LANES[lane] + wide / 2, y1, z1], surface });
const between = (lane, turn) => ({ kind: 'wall', min: [LANES[lane] + WIDE / 2, 0, turn < 0 ? -Z + 4 : -Z], max: [LANES[lane + 1] - WIDE / 2, HIGH, turn < 0 ? Z : Z - 4], surface: 'concrete' });

export const THINGS = [
  between(0, -1), between(1, 1), between(2, -1), between(3, 1),
  across('low', 0, -8.5, -8, 0, 1),
  across('block', 1, -12.6, -10, 0, 2, 'wood'),
  across('roof', 1, -3.4, -1.6, 1.4, 3.2),
  across('roof', 1, 3.6, 5.1, 0.8, 3.2),
  across('bar', 1, 12.4, 13, 1.4, 3.2),
  across('pillar', 2, -9, -8.4, 0, 3.4, 'concrete', 2.6),
  across('block', 3, 5.6, 7, 0, 2, 'wood'),
  across('table', 4, -11.4, -10.8, 0, 0.98, 'wood')
];
export const EDGES = [
  { min: [-X - 0.4, 0, -Z - 0.4], max: [-X, HIGH, Z + 0.4], surface: 'concrete' }, { min: [X, 0, -Z - 0.4], max: [X + 0.4, HIGH, Z + 0.4], surface: 'concrete' },
  { min: [-X, 0, -Z - 0.4], max: [X, HIGH, -Z], surface: 'concrete' }, { min: [-X, 0, Z], max: [X, HIGH, Z + 0.4], surface: 'concrete' }
];
// after = the lesson that opens it. Behind a block it is higher, from up there and off a wall one gets over 3 m
const gate = (after, lane, z, high = 3) => ({ after, lane, ...across('gate', lane, z - 0.06, z + 0.06, 0, high, 'metal') });
export const GATES = [
  gate('walk', 0, 12), gate('run', 0, 4), gate('jump', 0, -2), gate('vault', 0, -12.5),
  gate('climb', 1, -6.6, HIGH), gate('crouch', 1, 0.4), gate('lie', 1, 7), gate('slide', 1, 15.6),
  gate('dodge', 2, 11), gate('roll', 2, 4), gate('flip', 2, -3), gate('walljump', 2, -12.5),
  gate('wallrun', 3, -4.2), gate('wallvault', 3, 11.5, HIGH),
  gate('flykick', 4, 5), gate('push', 4, -4.4)
];
// Where one runs along the walls of a lane, they are yellow: [lane, from, to]
export const RUNS = [[3, -16, -5], [3, -2.6, 5.5]];
// Bags on a foot to kick and to push, [x, z]
export const BAGS = [[12.8, 8.6], [12.8, -0.8]];
// Papers to shoot at, [x, y, z]
export const PAPERS = [[11.1, 1.5, -18.6], [12.8, 1.5, -19], [14.5, 1.5, -18.6]];

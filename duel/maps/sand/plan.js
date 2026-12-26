// Desert town in numbers: how large it is and what stands where. No three.js here, runs in Node too.
// All but the middle and the houses around is one half, the other one is it turned half around the middle, so nobody starts in a better place. Metres, x to the east, z to the south
//
// Three streets go along x: the northern one, the wide one in the middle with the well, the southern one. Between them stand houses to walk through and a courtyard of broken walls, at both ends a lane joins all of them.
// Long views (20 to 25 m) are only along the streets, and something to hide behind comes every 5 m. Every house and yard has two ways out or more
export const X = 21, Z = 16;   // half of the map
export const SUN = [0.56, 0.7, 0.4].map(v => v / Math.hypot(0.56, 0.7, 0.4));   // the way to it

// openings: side = which wall ('n' = -z, 's', 'w' = -x, 'e'), at = its middle on x or z, y0 = 0 is a door. inner = walls between rooms, along z. mats = colour here and on the other side
const door = (side, at, w = 1.25) => ({ side, at, w, y0: 0, y1: 2.35, arch: true }), hatch = (side, at, w = 0.95, y0 = 1, y1 = 2.05) => ({ side, at, w, y0, y1 });
export const HOMES = [
  { x: [-15.4, -9.8], z: [-11, -5.6], high: 2.9, mats: ['ochre', 'white'], openings: [door('s', -11.2), hatch('s', -13.5), door('n', -13.7), hatch('n', -11.2, 0.8, 1.15, 2), hatch('w', -8.3), hatch('e', -7.4)] },
  { x: [5.8, 13.8], z: [-11.4, -6], high: 3, mats: ['rose', 'ochre'], openings: [door('w', -7.6), door('s', 12), hatch('s', 8.1), door('n', 7.7), hatch('n', 11.7), hatch('e', -8.8)], inner: [{ x: 9.7, holes: [{ at: -9.4, w: 1.25, y0: 0, y1: 2.35, arch: true }] }] }
];
const turned = ([a, b]) => [-b, -a];
export const HOUSES = HOMES.flatMap(({ x, z, high }) => [{ x, z, high }, { x: turned(x), z: turned(z), high }]);   // all of them, for the light inside

// What is left of old walls. Along x with their middle at z, or along z at x. top = [[place, height], ...]
export const RUINS = [
  // The courtyard: its high side to the northern street, a gap to the alley, a low wall to the middle
  { x0: -7.2, x1: 2.2, z: -10.9, holes: [{ at: -2.6, w: 1.75, y0: 0, y1: 2.55, arch: true }], top: [[-7.2, 2.55], [-6.3, 2.7], [-5.4, 3.12], [-3.6, 3.2], [-1.4, 3.15], [-0.6, 2.8], [0.2, 2.65], [0.7, 1.9], [1.3, 1.75], [1.7, 1.15], [2.2, 0.85]] },
  { x: -7, z0: -10.7, z1: -5.9, holes: [{ at: -7.9, w: 1.4, y0: 0, y1: 2.3, arch: true }], top: [[-10.7, 2.6], [-9.6, 3], [-8.6, 3.05], [-7, 2.9], [-6.6, 2.4], [-5.9, 2.1]] },
  { x0: -4.4, x1: 1.6, z: -5.8, top: [[-4.4, 0.7], [-3.9, 1.02], [-1.5, 1.08], [-0.2, 1], [1.1, 1.08], [1.6, 0.7]] },
  // A gate over the northern street, and a wall that ends the view along the middle one
  { x: 3.9, z0: -Z, z1: -11.5, holes: [{ at: -13.4, w: 1.9, y0: 0, y1: 2.6, arch: true }], top: [[-Z, 3.3], [-14.9, 3.45], [-13, 3.4], [-12.3, 3], [-11.9, 2.2], [-11.5, 1.6]] },
  { x: -9.6, z0: -2.1, z1: 2.5, top: [[-2.1, 0.8], [-1.7, 1.3], [-1.2, 2.1], [-0.4, 2.55], [0.9, 2.6], [1.5, 2.2], [2, 2.1], [2.5, 1.5]] }
];

// [x, z, turn, ...]. A thing has its front to +z, a long one lies along x
const S = Math.PI / 2;
export const STALLS = [[-10.4, -15.1, 0, ['spices', 'fruit'], ['red', 'blue']], [-14.6, 3.4, S, ['textiles', 'spices'], ['saffron', 'green']], [20, -3.4, -S, ['fruit', 'brass'], ['blue', 'red']]];
export const CARTS = [[-17.4, -2.2, 1.35, ['sacks', 'jars']], [9.4, -13.8, 0.12, ['rugs', 'fruit']], [6.6, -3.1, -0.45, ['fruit', 'broken']]];
export const CRATES = [[-0.9, -14.9, 0.2, 1.05], [-0.85, -14.9, -0.25, 0.7, 1.05], [0.1, -15.1, -0.1, 0.75], [-5.6, -3.9, 0.15, 1.05], [-4.7, -4.1, -0.2, 0.7], [-14.7, -6.4, 0.1, 0.72], [-20.2, -8.8, 0.08, 1], [17.6, -9.6, 0.1, 1.05], [17.7, -8.6, -0.2, 0.7]];   // ..., size, y
export const BAGS = [[-18, -6.6, 0, 4, 5], [-6.4, -13.4, S, 4, 6], [17.2, -13.2, S, 4, 5], [16.6, -5.2, 0, 4, 5], [-12.6, 0.2, S, 3, 5]];   // ..., count, rows
export const JARS = [[-15.8, -6.6, 'tall'], [-15.8, -7.3, 'tall', 0.85], [-9.35, -10.6, 'wide'], [1.9, -9.9, 'wide'], [-6.3, -10.2, 'tall'], [13.1, -10.8, 'wide'], [5.4, -6.4, 'tall']];   // x, z, kind, size
export const PALMS = [[-19.6, -14.6, [6.4, 5.6]], [15.4, -14.7, [5.2, 6.1]], [-5.2, -7.2, [6.8, 6.3]]];   // x, z, height here and on the other side
export const RUGS = [[-12.7, -8.2, 0.12, [0, 1]], [11.8, -8.6, 1.45, [2, 0]]];   // on the floor of houses, pattern here and on the other side
export const AWNINGS = [[-11.2, -5.6, 0, ['blue', 'saffron']], [12, -6, 0, ['green', 'blue']]];   // over doors of houses
export const POLES = [[3.25, -3.68]];
export const SAIL = [[-4.45, 3.3, -2.45], [3.1, 3.68, -3.5], [4.45, 3.3, 2.45], [-3.1, 3.68, 3.5]], ROPES = [[-9.75, 3.15, -5.65], [3.25, 3.72, -3.68], [9.75, 3.15, 5.65], [-3.25, 3.72, 3.68]];   // its corners and where each is tied: houses and poles
export const PENNANTS = [[[-9.9, 3.25, -10.9], [-13, 3.4, -Z]], [[2.6, 4.1, -Z], [-1, 3.15, -10.9]], [[13.7, 3.3, -6.1], [X, 3.5, -8]]];   // strings of small flags, from and to

// Houses around, each side as if it was the one at -Z: from, to, height, colour and what is on the front (see houseFront() in buildings.js), cloth = an awning over the door
export const FRONTS = [
  { turn: 0, at: Z, list: [
    [-21.3, -15, 4.3, 'rose', { door: -17.2, windows: [[-19.6, 2.35], [-16, 2.75, 0.5, 0.7]], cloth: { of: 'red' } }],
    [-15, -8.4, 3.5, 'clay', { windows: [[-13.8, 1.7], [-9.4, 1.7]] }],
    [-8.4, -1.9, 5.2, 'white', { door: -5, windows: [[-7.2, 3.2], [-5, 3.2], [-2.9, 3.2]] }],
    [-1.9, 4.6, 3.8, 'ochre', { windows: [[2.2, 1.8]], rug: 0.9 }],
    [4.6, 11.2, 4.7, 'rose', { door: 6.6, windows: [[8.4, 2.8], [10, 2.8]], cloth: { of: 'blue' } }],
    [11.2, 16.4, 3.4, 'clay', { windows: [[12.8, 1.6]] }],
    [16.4, 21.3, 4.5, 'white', { windows: [[17.8, 2.6], [19.8, 2.6]] }]
  ] },
  { turn: 2 * S, at: Z, list: [
    [-21.3, -14.2, 3.6, 'ochre', { door: -16.4, windows: [[-19.4, 1.8]], cloth: { of: 'blue' } }],
    [-14.2, -7.8, 4.9, 'rose', { windows: [[-13, 2.9], [-11, 2.9], [-9, 2.9]] }],
    [-7.8, -1.4, 3.4, 'clay', { door: -3, windows: [[-6.3, 1.7]] }],
    [-1.4, 4.6, 4.4, 'white', { windows: [[0.2, 2.6], [3, 2.6]], rug: 1.6 }],
    [4.6, 12.4, 3.6, 'ochre', { door: 7.2, windows: [[10.4, 1.7]], cloth: { of: 'red', w: 2.4 } }],
    [12.4, 21.3, 5, 'rose', { windows: [[14, 3], [16.4, 3], [18.8, 3]] }]
  ] },
  { turn: S, at: X, list: [   // at -X, from the south to the north
    [-16, -10.2, 4.2, 'white', { windows: [[-14.4, 2.5], [-11.8, 2.5]] }],
    [-10.2, -3.6, 3.7, 'clay', { door: -6.2, windows: [[-8.6, 1.8]], cloth: { of: 'blue', w: 2.2 } }],
    [-3.6, 2.6, 5.4, 'rose', { windows: [[-2.4, 3.3], [-0.5, 3.3], [1.4, 3.3]] }],
    [2.6, 9.4, 3.3, 'ochre', { windows: [[4, 1.6]], rug: 6.4 }],
    [9.4, 16, 4.5, 'white', { door: 11.4, windows: [[13.6, 2.6]] }]
  ] },
  { turn: -S, at: X, list: [   // at +X
    [-16, -9, 4.6, 'rose', { windows: [[-14, 2.7], [-11.4, 2.7]], rug: -9.9 }],
    [-9, -2, 3.4, 'clay', { door: -5.6, windows: [[-7.6, 1.7]], cloth: { of: 'red' } }],
    [-2, 4.4, 4.9, 'ochre', { windows: [[-0.8, 3], [1.2, 3], [3.2, 3]] }],
    [4.4, 10.4, 3.7, 'white', { door: 8.6, windows: [[6, 1.8]] }],
    [10.4, 16, 4.2, 'clay', { windows: [[12, 2.4], [14, 2.4]] }]
  ] }
];

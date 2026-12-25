// What hands do with a revolver whose cylinder swings out: loading, unloading, looking it over, cocking the hammer. The format is that of moves.js: [time in s, what, value, needs]. Only numbers, runs in Node.
// Done as shooters really do it: the right hand never leaves the grip, its thumb pushes the latch and two fingers of the left hand push the cylinder out into the palm. The muzzle goes up and the thumb pushes the rod, so all the cases fall straight down. (A palm on the rod is quicker still, but from the eyes of the player its sleeve hides everything.)
// Then the muzzle goes down and the left hand brings a speedloader from the belt, turns its knob, lets it fall and the thumb closes the cylinder. Nobody flicks it shut, that bends the crane.
// `pose` is where the weapon is held: [up, left, roll] in radians, [right, up, back] in metres, how long it takes
import { idleHeavy } from './idle.js';
import { loosely, pick, timed } from './reloads.js';

const N = [0, 0, 0], ROD = 27, AWAY = 330;
const HELD = { at: [-0.004, -0.004, 0.012], turn: [0, 0.02, 0.02] };
const later = (moves, by) => moves.map(([t, ...rest]) => [t + by, ...rest]);
const home = at => [[at, 'hand', ['support', 0.24]], [at, 'pose', [N, N, 0.34]], [at + 0.05, 'work', false]];

// The thumb on the latch, the fingers push. slow = how much longer it takes
const opening = (slow = 1) => [
  [0, 'work', true], [0, 'hand', ['cylinder', 0.17 * slow]], [0, 'ease', ['latch', 1, 0.12 * slow]], [0.02, 'pose', [[0.16, 0.12, 0.3], [0, 0.02, 0.02], 0.26 * slow]],
  [0.15 * slow, 'catch', true], [0.2 * slow, 'swing', [1, 8.5 / slow]], [0.3 * slow, 'catch', false], [0.28 * slow, 'ease', ['latch', 0, 0.2]]
];

// How the cases get out. from the moment the cylinder is open, next = when the left hand is free
export const OUT = {
  thumb: { name: 'Thumb on the rod', often: 4, next: 0.54, moves: [
    [0, 'pose', [[0.86, 0.22, 0.3], [-0.01, 0.03, 0.05], 0.3]], [0.04, 'hand', ['rod-thumb', 0.22]], [0.3, 'grip', 0.25], [0.34, 'rod', [ROD, 620]], [0.37, 'tilt', [0.05, 0, 0.06]], [0.47, 'tilt', N], [0.52, 'let']
  ] },
  // One of them hangs on the star, so the thumb pushes once more
  twice: { name: 'Pushed twice', often: 1, next: 0.76, moves: [
    [0, 'pose', [[0.9, 0.2, 0.26], [-0.01, 0.03, 0.05], 0.3]], [0.04, 'hand', ['rod-thumb', 0.22]], [0.3, 'grip', 0.25], [0.34, 'rod', [ROD, 600]], [0.37, 'tilt', [0.05, 0, 0.05]], [0.45, 'rod', [4, 300]], [0.46, 'tilt', [-0.03, 0, 0]], [0.56, 'rod', [ROD, 760]], [0.58, 'tilt', [0.07, 0, 0.07]], [0.68, 'tilt', N], [0.73, 'let']
  ] },
  // The weapon is thrown up and stopped, the cases fly out by their own weight too
  shaken: { name: 'With a jerk up', often: 2, next: 0.5, moves: [
    [0, 'pose', [[1.08, 0.14, 0.16], [-0.01, 0.015, 0.05], 0.26]], [0.03, 'hand', ['rod-thumb', 0.2]], [0.22, 'tilt', [-0.12, 0, 0.02]], [0.3, 'rod', [ROD, 800]], [0.31, 'tilt', [0.14, 0, 0.05]], [0.42, 'tilt', N], [0.48, 'let']
  ] }
};
// The cylinder is empty already, the hand goes straight to the belt
const NOTHING = { next: 0.04, moves: [] };

// The full speedloader, from the moment the hand leaves for the belt. next = when it fell away
const fetched = [[0, 'hand', ['pouch', 0.26, true]], [0.02, 'pose', [[-0.26, 0.14, 0.34], [0.01, -0.005, 0.02], 0.36]], [0.27, 'grip', 0.45], [0.27, 'loader', 8], [0.275, 'hand', ['loader', 0.08, true]]];
export const INTO = {
  straight: { name: 'Straight in', often: 4, next: 1.08, moves: [
    ...fetched, [0.29, 'feed', [40, 1050]], [0.66, 'feed', [0, 460]], [0.68, 'tilt', [0.05, 0, 0]], [0.8, 'release'], [0.82, 'settle', { side: 'left', turn: [0, 0, -16], time: 0.08 }], [0.86, 'tilt', N],
    [0.92, 'feed', [96, 760]], [1.05, 'toss']
  ] },
  // The noses do not find the chambers at once, so the hand wiggles it a little
  wiggle: { name: 'Wiggled in', often: 2, next: 1.34, moves: [
    ...fetched, [0.29, 'feed', [42, 980]], [0.68, 'feed', [31, 160]], [0.7, 'settle', { side: 'left', turn: [3, 3, 7], time: 0.07 }], [0.78, 'settle', { side: 'left', turn: [-3, -2, -7], time: 0.07 }], [0.86, 'settle', { side: 'left', turn: N, time: 0.06 }],
    [0.9, 'feed', [0, 420]], [0.92, 'tilt', [0.05, 0, 0]], [1.05, 'release'], [1.07, 'settle', { side: 'left', turn: [0, 0, -16], time: 0.09 }], [1.11, 'tilt', N], [1.18, 'feed', [96, 720]], [1.31, 'toss']
  ] }
};
export const CLOSE = {
  thumb: { name: 'Pushed shut by the thumb', often: 5, moves: [
    [0, 'hand', ['cylinder', 0.17]], [0, 'pose', [[0.08, 0.02, 0.16], [0, 0.012, 0.03], 0.24]], [0.17, 'swing', [0, 9.5]], [0.22, 'tilt', [0.02, -0.08, -0.12]], [0.32, 'tilt', N], ...home(0.33)
  ] },
  // The weapon is rolled to the hand that waits for it, both go against each other
  meet: { name: 'Rolled into the hand', often: 2, moves: [
    [0, 'hand', ['cylinder', 0.16]], [0, 'pose', [[0.14, 0.1, 0.5], [0.004, 0.02, 0.03], 0.2]], [0.17, 'swing', [0, 11]], [0.18, 'pose', [[0.04, -0.03, -0.1], [0, 0.005, 0.02], 0.16]], [0.24, 'tilt', [0, -0.05, -0.1]], [0.34, 'tilt', N], ...home(0.35)
  ] }
};
export const EASED = [[0, 'ease', ['latch', 3, 0.1]], [0.1, 'lower', 9], [0.1, 'ease', ['latch', 2, 0.11]], [0.21, 'ease', ['latch', 0, 0.1]]];   // a cocked hammer goes down first, the cylinder does not open with it
const uncocked = (cocked, moves) => cocked ? [...EASED, ...later(moves, 0.24)] : moves;
const OPENED = 0.33;

let last = {};
// now = { rounds: live ones in the cylinder, filled: something is in it, a fired case too, cocked, style: { out, into, close } instead of chance }
export function reloadingCylinder({ rounds = 0, filled = true, cocked = false, style }, random = Math.random) {
  if (rounds >= 8) return [];   // a full one stays shut
    last = { out: pick(OUT, last.out, random), into: pick(INTO, last.into, random), close: pick(CLOSE, last.close, random), ...style };
  const out = filled ? OUT[last.out] : NOTHING, into = INTO[last.into], a = OPENED + out.next, b = a + into.next;
  return loosely(timed(uncocked(cocked, [...opening(), ...later(out.moves, OPENED), ...later(into.moves, a), ...later(CLOSE[last.close].moves, b)]), { had: true }, random), random, 0.6, HELD);
}
reloadingCylinder.ways = { out: OUT, into: INTO, close: CLOSE };
reloadingCylinder.names = { cases: 'Reload, the cases', loader: 'Reload, the speedloader', shut: 'Reload, the cylinder' };

// Everything out, a look through the empty chambers and shut
export function unloadingCylinder({ filled = true, cocked = false }, random = Math.random) {
  if (!filled) return [];
  const { moves, next } = OUT[random() < 0.6 ? 'thumb' : 'shaken'], at = OPENED + next;
  return loosely(timed(uncocked(cocked, [
    ...opening(1.1), ...later(moves, OPENED + 0.04), [at + 0.08, 'hand', ['cylinder', 0.24]], [at + 0.08, 'pose', [[0.5, 0.5, 0.5], [-0.01, 0.03, 0.06], 0.4]], [at + 0.75, 'pose', [[0.06, 0.02, 0.14], [0, 0.01, 0.03], 0.3]],
    [at + 0.92, 'swing', [0, 6.5]], [at + 1, 'tilt', [0.02, -0.06, -0.09]], [at + 1.12, 'tilt', N], ...home(at + 1.14)
  ]), { had: true }, random), random, 0.6, HELD);
}

const shutting = at => [[at, 'swing', [0, 7]], [at + 0.08, 'tilt', [0.02, -0.06, -0.1]], [at + 0.2, 'tilt', N], ...home(at + 0.24)];
export const LOOK = {
  // First its left side, then it is turned over by the wrists
  sides: { name: 'Both sides', often: 3, moves: [
    [0, 'work', true], [0, 'hand', ['pouch', 0.4, true]], [0.02, 'pose', [[0.16, -0.75, 0.1], [-0.03, 0.02, 0.05], 0.7]], [0.8, 'pose', [[0.24, -0.95, 0.22], [-0.035, 0.03, 0.07], 1]],
    [1.75, 'grip', 0.25], [1.75, 'pose', [[0.3, 0.75, 0.5], [0.02, 0.03, 0.08], 0.75]], [2.5, 'pose', [[0.36, 0.95, 0.75], [0.025, 0.035, 0.1], 1]], ...home(3.4)
  ] },
  // The cylinder comes out and the bottoms of the cases are looked at, is it loaded?
  brass: { name: 'Rounds in the cylinder', often: 4, open: true, moves: [
    ...opening(1.35), [0.5, 'pose', [[0.42, 0.42, 0.42], [-0.01, 0.03, 0.08], 0.55]], [1.05, 'grip', 0.2], [1.15, 'pose', [[0.52, 0.55, 0.5], [-0.015, 0.035, 0.1], 0.9]], [2, 'pose', [[0.06, 0.04, 0.16], [0, 0.01, 0.03], 0.35]], ...shutting(2.2)
  ] },
  // The thumb throws it round and it runs with clicks until it is shut
  spin: { name: 'Spin of the cylinder', often: 3, open: true, moves: [
    ...opening(1.25), [0.46, 'pose', [[0.3, 0.34, 0.5], [-0.01, 0.03, 0.07], 0.45]], [0.76, 'settle', { side: 'left', fingers: { thumb: [10, -14, -8, 14] }, time: 0.12 }], [0.92, 'settle', { side: 'left', fingers: { thumb: [-14, 10, 6, -12] }, time: 0.07 }], [0.95, 'spin', 1900], [0.96, 'tilt', [0.04, 0, 0.09]], [1.06, 'tilt', N],
    [1.1, 'settle', { side: 'left', fingers: { thumb: [-22, -10, -4, 6] }, time: 0.14 }], [1.2, 'pose', [[0.38, 0.44, 0.56], [-0.012, 0.035, 0.09], 0.9]], [2.1, 'settle', { side: 'left', fingers: { thumb: [0, 0, 0, 0] }, time: 0.14 }], [2.06, 'pose', [[0.06, 0.04, 0.16], [0, 0.01, 0.03], 0.35]], ...shutting(2.28)
  ] },
  // The hammer goes back by the thumb and is let down again, the muzzle up meanwhile
  hammer: { name: 'Hammer back and down', often: 2, moves: [
    [0, 'work', true], [0.02, 'pose', [[0.42, 0.22, 0.2], [0, 0.03, 0.06], 0.5]], [0.3, 'ease', ['latch', 2, 0.18]], [0.52, 'cock', 5], [0.52, 'ease', ['latch', 3, 0.2]], [0.8, 'ease', ['latch', 0, 0.3]], [0.85, 'pose', [[0.5, 0.42, 0.34], [0, 0.035, 0.08], 0.8]],
    [1.6, 'ease', ['latch', 3, 0.22]], [1.86, 'lower', 3], [1.86, 'ease', ['latch', 2, 0.33]], [2.22, 'grip', 0.2], [2.24, 'ease', ['latch', 0, 0.2]], ...home(2.3)
  ] }
};
let looked = '';
export function inspectingCylinder({ cocked = false, style }, random = Math.random) {
  looked = style ?? pick(LOOK, looked, random);
  return loosely(timed(uncocked(cocked, LOOK[looked].moves), { had: true }, random), random, 0.5, HELD);
}
inspectingCylinder.ways = LOOK;

// Broken off with the cylinder out or a speedloader in the hand: that falls, the cylinder is shut and the hands are back.
export const mending = ({ crane, load, rod }) => {
  if (!crane.x && !load) return null;
  const t = rod.x > 0.5 ? 0.08 : 0;
  return [...load ? [[0, 'toss']] : [], [0, 'catch', false], [0, 'hand', ['cylinder', 0.13, true]], [0.13 + t, 'swing', [0, 11]], [0.26 + t, 'hand', ['support', 0.22]], [0.26 + t, 'work', false]];
};
// The hammer by the thumb, for a short light pull. The weapon stays where it is, also in front of the eye. Once more lets it down
export const cocking = ({ cocked }) => cocked ? EASED : [[0, 'ease', ['latch', 2, 0.08]], [0.08, 'cock', 8], [0.08, 'ease', ['latch', 3, 0.12]], [0.22, 'ease', ['latch', 0, 0.12]]];

export const wheelgun = { reload: reloadingCylinder, unload: unloadingCylinder, inspect: inspectingCylinder, mend: mending, cocks: cocking, idle: idleHeavy };

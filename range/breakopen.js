// What hands do with a weapon that breaks open, the M79: loading, unloading and looking it over. The format is that of moves.js: [time in s, what, value, needs]. Only numbers, runs in Node.
// The thumb of the right hand pushes the latch aside, the left one pulls the barrel down by the forend. A jerk throws the case over the shoulder, the left hand brings a grenade from the belt, puts its nose into the barrel, the palm pushes it home and the barrel goes up again.
// After every shot it is loaded by itself as long as there is something to load, `pump` in weapons.js. The machine is the one of a revolver, so its words are used: `swing` = the barrel, `rod` = the case goes out, `loader` = a grenade in the hand
import { idleRifle } from './idle.js';
import { loosely, pick, timed } from './reloads.js';

const N = [0, 0, 0], THROW = 12, NOSE = 104, HALF = 72;   // mm that are left when the nose is at the barrel, and when the palm takes over
const HELD = { at: [-0.004, 0.002, 0.008], turn: [0, 0.02, 0] };
const later = (moves, by) => moves.map(([t, ...rest]) => [t + by, ...rest]);
const home = at => [[at, 'pose', [N, N, 0.34]], [at + 0.05, 'work', false]];

// slow = how much longer it takes
const opening = (slow = 1) => [
  [0, 'work', true], [0, 'ease', ['latch', 1, 0.12 * slow]], [0.02, 'pose', [[0.14, 0.06, 0.05], [-0.01, 0.02, 0.02], 0.24 * slow]],
  [0.12 * slow, 'catch', true], [0.15 * slow, 'swing', [1, 8 / slow]], [0.17 * slow, 'tilt', [-0.05, 0, 0.02]], [0.3 * slow, 'catch', false], [0.3 * slow, 'ease', ['latch', 0, 0.2]], [0.32 * slow, 'tilt', N]
];
const OPENED = 0.31;

// How the case gets out, from the moment the barrel is open. next = when the left hand may leave
export const OUT = {
  jerk: { name: 'Jerked over the shoulder', often: 4, next: 0.16, moves: [
    [0, 'pose', [[0.34, 0.05, 0.08], [0, 0.035, 0.05], 0.12]], [0.08, 'tilt', [0.1, 0, 0.04]], [0.1, 'rod', [THROW, 600]], [0.17, 'tilt', N], [0.2, 'let']
  ] },
  // Tipped to the right, it slides out and falls beside the player
  tipped: { name: 'Tipped out', often: 2, next: 0.24, moves: [
    [0, 'pose', [[0.4, 0.02, -0.42], [0.01, 0.03, 0.05], 0.2]], [0.16, 'tilt', [0.05, -0.05, -0.1]], [0.18, 'rod', [THROW, 520]], [0.27, 'tilt', N], [0.3, 'let']
  ] }
};
const NOTHING = { next: 0.02, moves: [] };

// The grenade, from the moment the hand leaves for the belt. next = when it is in and the hand is free
const fetched = [[0, 'hand', ['pouch', 0.27, true]], [0.04, 'pose', [[0.02, 0.16, 0.16], [-0.03, 0.03, 0.03], 0.36]], [0.27, 'grip', 0.45], [0.27, 'loader', 1], [0.275, 'hand', ['grenade', 0.08, true]]];
const home1 = [[0, 'hand', ['grenade-push', 0.15]], [0.16, 'feed', [0, 760]], [0.18, 'tilt', [-0.06, 0, 0.02]], [0.31, 'release'], [0.33, 'tilt', N], [0.35, 'toss']];
export const INTO = {
  straight: { name: 'Straight in', often: 4, next: 1.05, moves: [
    ...fetched, [0.29, 'feed', [NOSE, 960]], [0.57, 'feed', [HALF, 420]], ...later(home1, 0.68)
  ] },
  // The nose meets the edge of the barrel first
  edge: { name: 'Catches on the edge', often: 2, next: 1.24, moves: [
    ...fetched, [0.29, 'feed', [NOSE, 920]], [0.58, 'settle', { side: 'left', turn: [4, 5, 0], time: 0.07 }], [0.6, 'grip', 0.3], [0.62, 'tilt', [0.03, 0.02, 0]], [0.67, 'settle', { side: 'left', turn: [-2, -2, 0], time: 0.07 }],
    [0.74, 'settle', { side: 'left', turn: N, time: 0.06 }], [0.74, 'tilt', N], [0.76, 'feed', [HALF, 400]], ...later(home1, 0.87)
  ] }
};
export const CLOSE = {
  // The left hand takes the forend and lifts the barrel
  lifted: { name: 'Lifted by the forend', often: 3, moves: [
    [0, 'hand', ['support', 0.22]], [0.02, 'pose', [[0.1, 0.05, 0.06], [-0.005, 0.015, 0.02], 0.22]], [0.21, 'swing', [0, 9]], [0.26, 'tilt', [0.06, 0, -0.03]], [0.38, 'tilt', N], ...home(0.36)
  ] },
  // The right hand alone throws the stock down and the barrel snaps shut, the left one only comes to it
  snapped: { name: 'Snapped shut', often: 2, moves: [
    [0, 'hand', ['support', 0.26]], [0, 'pose', [[-0.16, 0.06, 0.02], [0, 0.03, -0.01], 0.13]], [0.12, 'pose', [[0.2, 0.03, 0], [0, 0, 0.03], 0.13]], [0.13, 'swing', [0, 11.5]], [0.24, 'tilt', [0.05, 0, -0.04]], [0.36, 'tilt', N], ...home(0.32)
  ] }
};

let last = {};
// now = { rounds: 1 = it is loaded, filled: something is in it, a fired case too, spare = grenades at the belt, style: { out, into, close } instead of chance }
export function reloadingGrenade({ rounds = 0, filled = true, spare = Infinity, style } = {}, random = Math.random) {
  if (rounds || spare <= 0) return [];
  last = { out: pick(OUT, last.out, random), into: pick(INTO, last.into, random), close: pick(CLOSE, last.close, random), ...style };
  const out = filled ? OUT[last.out] : NOTHING, into = INTO[last.into], a = OPENED + out.next, b = a + into.next;
  return loosely(timed([...opening(), ...later(out.moves, OPENED), ...later(into.moves, a), ...later(CLOSE[last.close].moves, b)], { had: true }, random), random, 0.5, HELD);
}
reloadingGrenade.ways = { out: OUT, into: INTO, close: CLOSE };
reloadingGrenade.names = { cases: 'Reload, the case', loader: 'Reload, the grenade', shut: 'Reload, the barrel' };
// After a shot the weapon first comes down
export const AFTER = 0.3;
export const reloadingAtOnce = (now = {}, random = Math.random) => later(reloadingGrenade(now, random), AFTER);

// What is in it goes out, a look through the barrel and shut
export function unloadingGrenade({ filled = true } = {}, random = Math.random) {
  if (!filled) return [];
  const { moves, next } = OUT.tipped, at = OPENED + next + 0.1;
  return loosely(timed([...opening(1.1), ...later(moves, OPENED + 0.04), [at + 0.05, 'pose', [[0.5, 0.2, 0.2], [-0.02, 0.05, 0.05], 0.4]], [at + 0.85, 'pose', [[0.1, 0.05, 0.06], [0, 0.015, 0.02], 0.3]], [at + 0.95, 'swing', [0, 7]], [at + 1.06, 'tilt', [0.05, 0, -0.03]], [at + 1.18, 'tilt', N], ...home(at + 1.16)], { had: true }, random), random, 0.5, HELD);
}

export const LOOK = {
  sides: { name: 'Both sides', often: 3, moves: [
    [0, 'work', true], [0.02, 'pose', [[0.12, -0.5, 0.25], [-0.03, 0.03, 0.04], 0.7]], [0.8, 'pose', [[0.2, -0.62, 0.36], [-0.035, 0.04, 0.05], 0.9]], [1.7, 'grip', 0.25], [1.7, 'pose', [[0.16, 0.55, -0.35], [0.01, 0.03, 0.05], 0.75]], [2.5, 'pose', [[0.2, 0.66, -0.5], [0.015, 0.04, 0.06], 0.9]], ...home(3.3)
  ] },
  // Is it loaded? The barrel is opened a little and shut again
  loaded: { name: 'Look into the barrel', often: 3, moves: [
    ...opening(1.4), [0.55, 'pose', [[0.24, 0.2, 0.22], [-0.03, 0.045, 0.05], 0.5]], [1.2, 'pose', [[0.3, 0.26, 0.3], [-0.035, 0.05, 0.06], 0.8]], [1.95, 'pose', [[0.1, 0.05, 0.06], [0, 0.015, 0.02], 0.3]], [2.1, 'swing', [0, 6]], [2.24, 'tilt', [0.05, 0, -0.03]], [2.36, 'tilt', N], ...home(2.34)
  ] }
};
let looked = '';
export function inspectingGrenade({ style } = {}, random = Math.random) {
  looked = style ?? pick(LOOK, looked, random);
  return loosely(timed(LOOK[looked].moves, { had: true }, random), random, 0.5, HELD);
}
inspectingGrenade.ways = LOOK;

// Broken off with the barrel open or a grenade in the hand: that falls, the barrel goes up and the hands are back
export const mendingGrenade = ({ crane, load }) => crane.x || load ? [...load ? [[0, 'toss']] : [], [0, 'catch', false], [0, 'hand', ['support', 0.16, true]], [0.14, 'swing', [0, 11]], [0.26, 'work', false]] : null;

export const breaking = { reload: reloadingGrenade, pump: reloadingAtOnce, unload: unloadingGrenade, inspect: inspectingGrenade, mend: mendingGrenade, idle: idleRifle };

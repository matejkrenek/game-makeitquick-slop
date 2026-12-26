// How hands work with a weapon whose cocking handle hangs in a notch, the MP5. With an empty chamber the left hand draws the handle back and hangs it there first, then it changes the magazine and slaps the handle down.
// The right hand never leaves the grip. With a round in the chamber only the magazine is changed. The format of the moves is described in moves.js. Only numbers, runs in Node
import { idleRifle } from './idle.js';
import { LOOK_RIFLE, inspectingBy } from './inspects.js';
import { loosely, pick, timed } from './reloads.js';

const N = [0, 0, 0], ROUNDS = 30, LONG = 120, BACK = 78;   // rounds, way of the magazine out of the well and way of the bolt in mm
const later = (moves, by) => moves.map(([t, ...rest]) => [t + by, ...rest]);

// The handle back and up into the notch, `done` = when the hand may leave it
const HANG = [
  [0, 'hand', ['handle', 0.3]], [0.04, 'tilt', [0.12, -0.08, -0.1]], [0.3, 'grip', 0.3], [0.32, 'grab'], [0.34, 'tilt', [0.05, -0.04, -0.06]], [0.34, 'drag', [BACK, 900]],
  // The handle turns up into the notch, the hand goes only half of that with it, so that the wrist does not break
  [0.44, 'thumb', 1], [0.44, 'settle', { side: 'left', at: N, turn: [18, -3.5, 17], time: 0.12 }], [0.52, 'let'], [0.55, 'thumb', 0], [0.55, 'settle', { side: 'left', at: N, turn: N, time: 0.24 }]
], HUNG = 0.55;

// out = the empty magazine, next = when the left hand is at the belt
const OUT = {
  // The thumb pushes the paddle, the hand pulls the magazine down and lets it fall
  drop: { name: 'Pulled down and dropped', often: 3, next: 0.66, moves: [
    [0, 'hand', ['magazine', 0.26, true], 'had'], [0.04, 'tilt', [0.02, -0.06, -0.12], 'had'], [0.18, 'ease', ['latch', 1, 0.1], 'had'], [0.26, 'grip', 0.4, 'had'],
    [0.29, 'catch', true, 'had'], [0.3, 'push', [64, 820], 'had'], [0.385, 'letMagazine', undefined, 'had'], [0.4, 'tilt', [-0.04, 0.03, 0.06], 'had'],
    [0.4, 'hand', ['pouch', 0.34, true], 'had'], [0.42, 'ease', ['latch', 0, 0.2], 'had'], [0.58, 'catch', false, 'had'], [0.1, 'hand', ['pouch', 0.36, true], 'none']
  ] },
  // The weapon is rolled to the right while the hand tears it out
  tear: { name: 'Torn out', often: 2, next: 0.6, moves: [
    [0, 'hand', ['magazine', 0.22, true], 'had'], [0.04, 'tilt', [-0.05, 0.05, 0.2], 'had'], [0.14, 'ease', ['latch', 1, 0.1], 'had'], [0.22, 'grip', 0.6, 'had'],
    [0.24, 'catch', true, 'had'], [0.245, 'push', [84, 1200], 'had'], [0.25, 'tilt', [0.12, -0.1, -0.24], 'had'], [0.31, 'fling', -0.6, 'had'], [0.32, 'letMagazine', undefined, 'had'],
    [0.33, 'hand', ['pouch', 0.34, true], 'had'], [0.36, 'ease', ['latch', 0, 0.2], 'had'], [0.52, 'catch', false, 'had'], [0.1, 'hand', ['pouch', 0.36, true], 'none']
  ] },
  // There is time and rounds are left in it, so it goes back to the belt
  keep: { name: 'Put away to the belt', often: 0, next: 1.44, moves: [
    [0, 'hand', ['magazine', 0.32, true]], [0.06, 'tilt', [0.06, 0, -0.1]], [0.24, 'ease', ['latch', 1, 0.12]], [0.34, 'grip', 0.4], [0.38, 'catch', true], [0.4, 'push', [LONG, 620]], [0.64, 'catch', false], [0.6, 'ease', ['latch', 0, 0.2]],
    [0.68, 'stow', 0.48], [0.76, 'tilt', [0, 0.04, 0]], [1.18, 'hand', ['pouch', 0.2, true]], [1.18, 'gone'], [1.22, 'grip', 0.25]
  ] }
};
const taken = [[0, 'carry', 0.56], [0, 'hand', ['magazine', 0.12, true]], [0.05, 'grip', 0.45], [0.2, 'tilt', [0.06, -0.1, -0.2]], [0.52, 'insert', ROUNDS]];
// seat = when it is in and the hand may leave it
const INTO = {
  push: { name: 'Pushed in', often: 3, seat: 0.86, moves: [
    ...taken, [0.54, 'push', [16, 620]], [0.72, 'tilt', [-0.06, -0.02, -0.04]], [0.75, 'push', [0, 900]], [0.8, 'grip', 0.35]
  ] },
  // Pulled down once more: is it really in?
  tug: { name: 'Pushed in and tugged', often: 2, calm: true, seat: 1.12, moves: [
    ...taken, [0.54, 'push', [16, 560]], [0.74, 'tilt', [-0.06, -0.02, -0.04]], [0.77, 'push', [0, 860]], [0.92, 'tilt', [0.07, 0, 0.02]], [0.93, 'grip', 0.5], [1.05, 'tilt', N]
  ] }
};
const TURNED = [0.02, -0.02, -0.14];   // the handle that hangs up is seen
const CLOSE = {
  // The flat hand comes from above, hits the handle out of the notch and goes on down to the handguard
  slap: { name: 'Handle slapped down', often: 4, moves: [
    [0, 'hand', ['handle-slap', 0.26, true]], [0.02, 'tilt', TURNED], [0.05, 'settle', { side: 'left', at: [-0.012, 0.05, 0.008], turn: [14, 0, 10], time: 0.2 }],
    [0.27, 'settle', { side: 'left', at: [0.004, -0.012, 0], turn: [-8, 0, -6], time: 0.07 }], [0.32, 'thumb', -1], [0.325, 'grip', 0.8], [0.33, 'tilt', [-0.05, 0.02, 0.05]], [0.36, 'thumb', 0],
    [0.38, 'settle', { side: 'left', at: [-0.03, -0.04, 0], turn: [-10, 0, -24], time: 0.1 }], [0.44, 'hand', ['support', 0.3, true]], [0.46, 'work', false], [0.5, 'tilt', N]
  ] },
  // Without the swing, the palm only presses it down
  press: { name: 'Handle pressed down', often: 1, moves: [
    [0, 'hand', ['handle-slap', 0.3, true]], [0.02, 'tilt', TURNED], [0.31, 'grip', 0.3], [0.32, 'settle', { side: 'left', at: [0.002, -0.01, 0], turn: [-5, 0, -8], time: 0.1 }],
    [0.4, 'thumb', -1], [0.42, 'tilt', [-0.02, 0, 0.02]], [0.45, 'thumb', 0], [0.46, 'hand', ['support', 0.32, true]], [0.5, 'work', false], [0.52, 'tilt', N]
  ] }
};
const BACKHOLD = [[0.02, 'hand', ['support', 0.32, true]], [0.04, 'tilt', N], [0.06, 'work', false]];

let last = {};
// now = as for the pistols, open = nothing is in the chamber. `style` in now chooses instead of chance
function reload(now, random = Math.random) {
  const { had, open, calm = false, rounds = 0, wastes = false } = now;
  last = {
    out: had && calm && !wastes && !open && rounds > 0 && random() < 0.6 ? 'keep' : pick(OUT, last.out, random),
    into: pick(INTO, last.into, random, w => calm || !w.calm),
    close: pick(CLOSE, last.close, random), ...now.style
  };
  const out = OUT[last.out], into = INTO[last.into], begin = open ? HUNG : 0, belt = begin + out.next;
  return loosely(timed([[0, 'work', true], ...open ? HANG : [], ...later(out.moves, begin), ...later(into.moves, belt), ...later(open ? CLOSE[last.close].moves : BACKHOLD, belt + into.seat)], now, random), random, 0.7);
}
// Magazine out and away, the handle is hung up, the port is looked into and a slap closes the bolt on nothing
const HOLD = 1.2, SEEN = HOLD + HUNG;
const UNLOAD = [
  [0, 'work', true], [0, 'hand', ['magazine', 0.32], 'had'], [0.08, 'tilt', [0.06, 0, -0.1], 'had'], [0.24, 'ease', ['latch', 1, 0.12], 'had'], [0.34, 'grip', 0.45, 'had'], [0.38, 'catch', true, 'had'], [0.4, 'push', [LONG, 640], 'had'],
  [0.64, 'catch', false, 'had'], [0.62, 'ease', ['latch', 0, 0.2], 'had'], [0.68, 'lay', 0.4, 'had'], [0.74, 'tilt', [0, 0.05, 0.05], 'had'], [HOLD + 0.02, 'leave', undefined, 'had'],   // after the hand let go, otherwise it would jump back with the magazine
  ...later(HANG.map(m => m[1] === 'hand' ? [m[0], 'hand', ['handle', 0.3, true]] : m), HOLD),
  [SEEN + 0.05, 'hand', ['support', 0.36, true]], [SEEN + 0.1, 'tilt', [0.12, 0.3, 0.9]], [SEEN + 0.5, 'tilt', [0.16, 0.36, 1.05]],
  ...later(CLOSE.slap.moves, SEEN + 1.15)
];

const LOOKS = {
  sides: LOOK_RIFLE.sides,
  // The left hand draws the handle back a little, the port is turned to the eyes: brass in the chamber
  chamber: { name: 'Round in the chamber', often: 3, needs: ['closed'], moves: [
    [0, 'work', true], [0.02, 'pose', [[0.04, 0, 0.1], [0, 0, 0.02], 0.5]], [0.1, 'hand', ['handle', 0.38]],
    [0.52, 'grip', 0.3], [0.54, 'grab'], [0.56, 'drag', [30, 150]], [0.62, 'pose', [[0.1, 0.32, 0.95], [-0.02, 0.01, 0.06], 0.7]], [1.4, 'pose', [[0.13, 0.4, 1.1], [-0.02, 0.015, 0.08], 0.8]],
    [2, 'drag', [0, 380]], [2.12, 'let'], [2.2, 'hand', ['support', 0.36, true]], [2.2, 'pose', [N, N, 0.6]], [2.3, 'work', false]
  ] }
};

const some = from => Object.fromEntries(Object.entries(from).filter(([id, w]) => w.often || id === 'keep'));
export const slapped = {
  reload: Object.assign(reload, { ways: { out: some(OUT), into: some(INTO), close: some(CLOSE) } }),
  unload: (now, random = Math.random) => loosely(timed(UNLOAD, now, random), random, 0.5),
  inspect: inspectingBy({ looks: LOOKS }), idle: idleRifle
};

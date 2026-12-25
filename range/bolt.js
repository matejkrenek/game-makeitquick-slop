// What hands do with a bolt action rifle: the bolt after every shot, a new magazine, unloading and looking it over. Only numbers, runs in Node. The format of the moves is described in moves.js, the way of the bolt in weapons/ssg10/mechanics.js
import { LIFT, TRAVEL } from '../weapons/ssg10/mechanics.js';
import { inspectingBy } from './inspects.js';
import { loosely, pick, timed } from './reloads.js';

const FULL = 5, HOME = LIFT, NONE = [0, 0, 0];
const later = (moves, by) => moves.map(([t, ...rest]) => [t + by, ...rest]);
const lived = (moves, tempo) => moves.map(([t, what, value, needs]) => [t * tempo, what, what === 'drag' ? [value[0], value[1] / tempo] : what === 'hand' ? [value[0], value[1] * tempo, ...value.slice(2)] : value, needs]);

// The right hand lets the grip go, throws the handle up, pulls the bolt to the end, pushes it home and presses the handle down. The rifle goes a little the other way than the hand
const REACH = [[0, 'hand', ['handle', 0.23, true, 'right']], [0.02, 'tilt', [0.02, -0.02, 0.08]], [0.2, 'grip', 0.25]];
const BOLT = [
  [0, 'grab'], [0, 'drag', [HOME + 0.5, 210]], [0, 'tilt', [0.02, 0.02, 0.17]],
  [0.105, 'drag', [TRAVEL, 860]], [0.11, 'tilt', [0.075, -0.02, 0.1]],
  [0.265, 'drag', [HOME + 0.5, 900]], [0.27, 'tilt', [-0.035, 0.03, 0.06]],
  [0.385, 'say', ['sniper-bolt-home', { force: 0.8 }]], [0.4, 'drag', [0, 240]], [0.4, 'tilt', [-0.02, 0.01, -0.1]], [0.505, 'let']
];
const LONG = 0.51;
const BACK = [[0, 'hand', ['pistol', 0.22, true, 'right']], [0.03, 'tilt', NONE], [0.05, 'work', false], [0.21, 'grip', 0.2]];
const cycle = tempo => [...lived(REACH, tempo), ...later(lived(BOLT, tempo), 0.24 * tempo), ...later(lived(BACK, tempo), (0.24 + LONG) * tempo)];

// `ways` after a shot, wait = s after it: the eye stays in the scope and sees where the bullet went, then the rifle leaves it
const BOLTS = {
  brisk: { name: 'Worked at once', often: 3, wait: 0.34, tempo: 1 },
  hard: { name: 'Worked hard', often: 2, wait: 0.3, tempo: 0.9 },
  calm: { name: 'After a look at the target', often: 2, wait: 0.46, tempo: 1.12 }
};
let last = '';
export const bolting = Object.assign(({ style } = {}, random = Math.random) => {
  last = BOLTS[style] ? style : pick(BOLTS, last, random);
  const { wait, tempo } = BOLTS[last], from = wait * (0.93 + 0.14 * random());
  return [[from, 'work', true], ...later(cycle(tempo * (0.95 + 0.1 * random())), from + 0.03)];
}, { ways: BOLTS });

// The left hand presses the lever, pulls the magazine down and lets it fall, a new one goes straight up. With an empty chamber the right hand works the bolt then
// It is raised so that the magazine is seen
const HIGH = [[0.05, -0.02, -0.05], [-0.03, 0.05, -0.02], 0.5], LOW = [NONE, NONE, 0.45];
const RELOAD = [
  [0, 'work', true], [0.01, 'pose', HIGH],
  [0.02, 'hand', ['magazine', 0.32], 'had'], [0.1, 'tilt', [0.12, 0.02, -0.32], 'had'], [0.33, 'grip', 0.4, 'had'], [0.24, 'ease', ['latch', 1, 0.16], 'had'], [0.42, 'catch', true, 'had'],
  [0.56, 'ease', ['latch', 0, 0.3], 'had'], [0.52, 'hand', ['pouch', 0.38, true], 'had'], [0.66, 'catch', false, 'had'], [0.3, 'hand', ['pouch', 0.4], 'none'], [0.3, 'tilt', [0.12, 0.02, -0.32], 'none'],
  [1, 'carry', 0.62], [1.01, 'pose', HIGH], [1, 'hand', ['magazine', 0.12, true]], [1.06, 'grip', 0.5], [1.3, 'tilt', [0.15, 0.05, -0.38]],
  [1.64, 'insert', FULL], [1.65, 'push', [22, 520]], [1.88, 'tilt', [0.1, 0, -0.28]], [1.92, 'push', [0, 620]], [1.98, 'tilt', [0.15, 0, -0.26]],
  [2.12, 'hand', ['support', 0.4, true]], [2.12, 'pose', LOW], [2.14, 'tilt', NONE], [2.2, 'work', false, 'closed']
];
export const reloadingBolt = (now, random = Math.random) => {
  const list = timed(RELOAD, now, random), at = list.at(-1)[0];
  return loosely((now.open ? [...list, ...later(cycle(1.02 + 0.1 * random()), at + 0.12)] : list).sort((a, b) => a[0] - b[0]), random, 0.6);
};

// The magazine goes out and the bolt is worked once, that throws the round out of the chamber
const UNLOAD = [
  ...RELOAD.slice(0, 10).filter(m => m[1] !== 'hand' || m[2][0] !== 'pouch'), [0.52, 'hand', ['support', 0.42, true], 'had'], [0.66, 'catch', false, 'had'], [0.68, 'pose', LOW], [0.7, 'tilt', NONE]
].sort((a, b) => a[0] - b[0]);
export const unloadingBolt = (now, random = Math.random) => {
  const list = timed(UNLOAD, now, random), at = list.at(-1)[0];
  return loosely([...list, ...later(cycle(1.25), at + 0.2)], random, 0.5);
};

const done = at => [[at, 'pose', [NONE, NONE, 0.6]], [at + 0.1, 'work', false]];
export const LOOK_BOLT = {
  sides: { name: 'Both sides', often: 2, moves: [
    [0, 'work', true], [0.02, 'pose', [[0.02, -0.25, -0.35], [0.02, 0, 0.02], 0.8]], [0.85, 'pose', [[0.05, -0.38, -0.6], [0.03, 0.01, 0.03], 1.3]],
    [2.1, 'grip', 0.25], [2.1, 'pose', [[0.04, 0.05, 0.2], [0, 0, 0.02], 0.6]], [2.5, 'pose', [[0.06, 0.25, 0.5], [-0.03, 0, 0.03], 0.8]], [3.2, 'pose', [[0.1, 0.38, 0.75], [-0.04, 0.01, 0.04], 1.2]],
    ...done(4.3)
  ] },
  // The bolt drawn back only so far that the brass is seen
  chamber: { name: 'Round in the chamber', often: 3, needs: ['closed'], moves: [
    [0, 'work', true], [0.02, 'pose', [[0, 0.02, 0.15], [0, 0, 0.02], 0.5]], [0.3, 'hand', ['handle', 0.34, true, 'right']],
    [0.68, 'grip', 0.3], [0.7, 'grab'], [0.72, 'drag', [HOME, 120]], [0.95, 'drag', [68, 130]], [0.98, 'pose', [[0.04, 0.22, 0.6], [-0.02, 0.02, 0.05], 0.7]], [1.7, 'pose', [[0.07, 0.3, 0.72], [-0.03, 0.03, 0.07], 0.8]],
    [2.4, 'drag', [HOME, 420]], [2.4, 'pose', [[0, 0.04, 0.15], [0, 0, 0.02], 0.5]], [2.62, 'drag', [0, 170]], [2.76, 'let'], [2.8, 'hand', ['pistol', 0.3, true, 'right']],
    ...done(2.95)
  ] }
};
export const inspectingBolt = inspectingBy({ looks: LOOK_BOLT });

// How hands work with a weapon that shoots from an open bolt, the MAC-10: its magazine is as long as a forearm and stands out of the grip, so the left hand takes it there, and what is pulled is a knob on the top.
// The bolt that waits at the back is ready to shoot, so it is cocked only when it lies in front: after the last round or when the weapon was unloaded. The format of the moves is described in moves.js. Only numbers, runs in Node
import { idleHeavy } from './idle.js';
import { LOOK, inspectingBy } from './inspects.js';
import { INTO, loosely, pick, timed } from './reloads.js';

const N = [0, 0, 0], TOP = [0.24, -0.33, 1.2], ROUNDS = 30, LONG = 124, BACK = 70;   // rounds, way of the magazine out of the grip and way of the bolt in mm
// The magazine of the Glock goes 110 mm, the last ones are the same
const longer = moves => moves.map(([t, what, value, needs]) => [t, what, what === 'insert' && value ? ROUNDS : what === 'push' && value[0] >= 103 ? [value[0] + LONG - 110, value[1]] : value, needs]);

// out = the empty magazine, next = when the left hand is at the belt
const OUT = {
  // The catch at the heel of the grip is pressed by the same hand that holds the magazine, then the hand opens
  strip: { name: 'Pulled down and dropped', often: 4, next: 0.82, moves: [
    [0, 'hand', ['magazine', 0.24], 'had'], [0.06, 'tilt', [0.08, 0.04, 0.16], 'had'], [0.24, 'grip', 0.4, 'had'],
    [0.28, 'catch', true, 'had'], [0.29, 'push', [62, 780], 'had'], [0.385, 'letMagazine', undefined, 'had'], [0.3, 'tilt', [-0.05, 0.02, 0.04], 'had'],
    [0.4, 'hand', ['pouch', 0.4, true], 'had'], [0.62, 'catch', false, 'had'], [0.52, 'tilt', [0, 0.04, -0.04], 'had'], [0.36, 'hand', ['pouch', 0.38], 'none']
  ] },
  // The weapon is jerked up while the hand tears the magazine down
  tear: { name: 'Torn out', often: 3, next: 0.74, moves: [
    [0, 'hand', ['magazine', 0.2], 'had'], [0.04, 'tilt', [-0.08, 0.1, 0.34], 'had'], [0.2, 'grip', 0.6, 'had'],
    [0.23, 'catch', true, 'had'], [0.235, 'push', [84, 1150], 'had'], [0.305, 'letMagazine', undefined, 'had'], [0.24, 'tilt', [0.16, -0.08, -0.14], 'had'], [0.29, 'fling', -0.5, 'had'],
    [0.31, 'hand', ['pouch', 0.4, true], 'had'], [0.52, 'catch', false, 'had'], [0.46, 'tilt', [0, 0.03, -0.03], 'had'], [0.3, 'hand', ['pouch', 0.38], 'none']
  ] },
  // There is time and rounds are left in it, so it goes back to the belt
  keep: { name: 'Put away to the belt', often: 0, next: 1.42, moves: [
    [0, 'hand', ['magazine', 0.32]], [0.08, 'tilt', [0.1, 0.08, 0.16]], [0.33, 'grip', 0.4], [0.38, 'catch', true], [0.4, 'push', [LONG, 620]], [0.68, 'catch', false],
    [0.7, 'stow', 0.46], [0.76, 'tilt', [0, 0.05, 0]], [1.17, 'hand', ['pouch', 0.2, true]], [1.17, 'gone'], [1.2, 'grip', 0.25]
  ] }
};

const ready = [[0.04, 'tilt', N, 'closed'], [0.04, 'work', false, 'closed'], [0.1, 'hand', ['support', 0.36], 'closed']];
const CLOSE = {
  // The weapon is rolled so that its top is before the left hand, two fingers go in front of the knob
  cock: { name: 'Bolt cocked', often: 3, moves: [
    ...ready, [0.05, 'hand', ['knob', 0.4], 'open'], [0.12, 'tilt', TOP, 'open'],
    [0.46, 'grip', 0.35, 'open'], [0.48, 'grab', undefined, 'open'], [0.51, 'tilt', [0.12, -0.4, 1.26], 'open'], [0.52, 'drag', BACK, 'open'], [0.7, 'let', undefined, 'open'],
    [0.71, 'hand', ['support', 0.4, true], 'open'], [0.76, 'tilt', N, 'open'], [0.76, 'work', false, 'open']
  ] },
  // The right hand pushes the weapon forward against the left one
  rack: { name: 'Bolt racked hard', often: 2, moves: [
    ...ready, [0.04, 'hand', ['knob', 0.34], 'open'], [0.08, 'tilt', [0.4, -0.24, 1.02], 'open'],
    [0.39, 'grip', 0.55, 'open'], [0.4, 'grab', undefined, 'open'], [0.42, 'tilt', [0.06, -0.36, 1.16], 'open'], [0.43, 'drag', [BACK, 900], 'open'], [0.56, 'let', undefined, 'open'],
    [0.56, 'hand', ['support', 0.36, true], 'open'], [0.62, 'tilt', [-0.04, 0, 0.04], 'open'], [0.62, 'work', false, 'open'], [0.78, 'tilt', N, 'open']
  ] }
};
const HOW = { into: { slap: 4, point: 2, tap: 2, edge: 1 } }, HELD = { at: [0.004, 0.012, 0.012], turn: [0.02, 0.05, 0.08] };
const some = (from, often = {}) => Object.fromEntries(Object.entries(from).filter(([id, w]) => (often[id] ?? w.often) || id === 'keep'));

let last = {};
// now = as for the pistols, open = the bolt is not at the back. `style` in now chooses instead of chance
function reload(now, random = Math.random) {
  const { had, open, calm = false, rounds = 0, wastes = false } = now;
  last = {
    out: had && calm && !wastes && !open && rounds > 0 && random() < 0.6 ? 'keep' : pick(OUT, last.out, random),
    into: pick(INTO, last.into, random, w => calm || !w.calm, HOW.into),
    close: pick(CLOSE, last.close, random), ...now.style
  };
  const later = (moves, by) => moves.map(([t, ...rest]) => [t + by, ...rest]), out = OUT[last.out], into = INTO[last.into];
  return loosely(timed([[0, 'work', true], ...out.moves, ...later(longer(into.moves), out.next), ...later(CLOSE[last.close].moves, out.next + into.seat)], now, random), random, 1, HELD);
}
// Magazine out and away, then the bolt is drawn, the port is looked into, and the trigger lets it forward slowly in the hand. A bolt left at the back would slam shut at the first touch of the trigger
const UNLOAD = [
  [0, 'work', true], [0, 'hand', ['magazine', 0.32], 'had'], [0.08, 'tilt', [0.1, 0.08, 0.16], 'had'], [0.33, 'grip', 0.45, 'had'], [0.38, 'catch', true, 'had'], [0.4, 'push', [LONG, 640], 'had'], [0.68, 'catch', false, 'had'],
  [0.7, 'lay', 0.4, 'had'], [0.76, 'tilt', [0, 0.05, 0.05], 'had'], [1.16, 'hand', ['knob', 0.44, true]], [1.16, 'leave', undefined, 'had'], [1.22, 'tilt', TOP],
  [1.63, 'grip', 0.35], [1.65, 'grab'], [1.68, 'drag', BACK], [1.86, 'tilt', [0.12, 0.2, 1.5]],
  [2.5, 'tilt', TOP], [2.6, 'pull'], [2.72, 'drag', [0, 260]], [3.06, 'free'], [3.1, 'let'],
  [3.12, 'hand', ['support', 0.4, true]], [3.16, 'tilt', N], [3.16, 'work', false]
];

const start = [[0, 'work', true], [0, 'wrist', [42, 34]]];
const end = at => [[at, 'hand', ['support', 0.46]], [at + 0.06, 'pose', [N, N, 0.6]], [at + 0.1, 'wrist', null], [at + 0.14, 'work', false]];
const LOOKS = {
  sides: LOOK.sides, seated: LOOK.seated, along: LOOK.along,
  // The weapon is turned with its port to the eyes: the bolt waits at the back and the next round is under it
  port: { name: 'Into the open port', often: 4, needs: ['closed'], moves: [
    ...start, [0.02, 'hand', ['magazine-push', 0.46]], [0.02, 'pose', [[0.08, -0.3, 0.2], [-0.02, 0.02, 0.05], 0.6]], [0.5, 'pose', [[0.08, -0.95, 0.5], [-0.05, 0.03, 0.08], 0.75]],
    [1.2, 'pose', [[0.16, -1.15, 0.7], [-0.06, 0.04, 0.1], 1.2]], [2.4, 'grip', 0.25], [2.45, 'pose', [[0.02, -0.2, 0.2], [0, 0, 0.05], 0.6]],
    ...end(2.9)
  ] }
};

export const openBolt = {
  reload: Object.assign(reload, { ways: { out: some(OUT), into: some(INTO, HOW.into), close: some(CLOSE) } }),
  unload: (now, random = Math.random) => loosely(timed(UNLOAD, now, random), random, 0.6, HELD),
  inspect: inspectingBy({ looks: LOOKS, often: { sides: 3, seated: 3, along: 1 }, held: HELD }), idle: idleHeavy
};

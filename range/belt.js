// How hands work with a machine gun that is fed by a belt, the M249. The format of the moves is described in moves.js. Only numbers, runs in Node
// The bolt waits at the back, so it is cocked only when it lies in front: after the last round or when the weapon was unloaded. The right hand does that, and it is the only time it leaves the grip.
// Then the left hand opens the feed cover, takes the box off, hangs a full one there, lays the end of its belt into the tray and slams the cover shut. It takes about four seconds, a second more after the last round
import { idleHeavy } from './idle.js';
import { LOOK_RIFLE, inspectingBy } from './inspects.js';
import { loosely, pick, timed } from './reloads.js';

const N = [0, 0, 0], ROUNDS = 100, LONG = 70, BACK = 88;   // rounds, way of the box down from the weapon and way of the bolt in mm
const HELD = { at: [0, 0.006, 0.01], turn: [0.01, 0.02, 0.02] };
const later = (moves, by) => moves.map(([t, ...rest]) => [t + by, ...rest]);

// The right hand draws the bolt back until the sear holds it and pushes the handle forward again. next = when the left hand may go for the cover
const COCK = [
  [0.02, 'tilt', [0.04, 0.05, 0.26]], [0.04, 'hand', ['handle', 0.32, false, 'right']], [0.37, 'grip', 0.4], [0.39, 'grab'], [0.41, 'tilt', [0.1, 0.02, 0.22]], [0.42, 'drag', [BACK, 950]],
  [0.56, 'drag', [0, 900]], [0.67, 'let'], [0.68, 'hand', ['pistol', 0.3, true, 'right']], [0.72, 'tilt', N]
];
const COCKED = 0.5;
// Up with the cover, by its front edge. The hand lets go half way, the cover flies the rest
const OPEN = [[0, 'hand', ['cover', 0.34]], [0.1, 'tilt', [0.05, -0.04, -0.12]], [0.35, 'grip', 0.35], [0.37, 'lid', [1, 4.6]], [0.38, 'tilt', [-0.06, -0.02, -0.06]]];
// next = when the left hand is on its way to the belt of the player
const OUT = {
  // Pulled down and let go
  drop: { name: 'Pulled down and dropped', often: 3, next: 0.58, moves: [
    [0, 'hand', ['magazine', 0.3, true], 'had'], [0.31, 'grip', 0.4, 'had'], [0.33, 'tilt', [0.06, 0.04, 0.12], 'had'], [0.34, 'catch', true, 'had'], [0.35, 'push', [48, 700], 'had'], [0.43, 'letMagazine', undefined, 'had'],
    [0.44, 'hand', ['pouch', 0.38, true], 'had'], [0.62, 'catch', false, 'had'], [0.6, 'tilt', [0, 0.03, -0.03], 'had'], [0.1, 'hand', ['pouch', 0.38, true], 'none']
  ] },
  // Thrown off to the left with a jerk of the weapon
  tear: { name: 'Torn off', often: 2, next: 0.54, moves: [
    [0, 'hand', ['magazine', 0.26, true], 'had'], [0.26, 'grip', 0.6, 'had'], [0.24, 'tilt', [0.12, -0.05, 0.2], 'had'], [0.29, 'catch', true, 'had'], [0.295, 'push', [56, 1100], 'had'], [0.36, 'letMagazine', undefined, 'had'], [0.33, 'fling', -0.7, 'had'], [0.36, 'tilt', [-0.08, 0.06, -0.14], 'had'],
    [0.37, 'hand', ['pouch', 0.38, true], 'had'], [0.56, 'catch', false, 'had'], [0.56, 'tilt', [0, 0.02, -0.02], 'had'], [0.1, 'hand', ['pouch', 0.38, true], 'none']
  ] }
};
// A full box comes up under the weapon and its hooks go in
const IN = [[0.24, 'carry', 0.68], [0.24, 'hand', ['magazine', 0.12, true]], [0.32, 'grip', 0.5], [0.5, 'tilt', [0.05, -0.04, 0.1]], [0.93, 'insert', ROUNDS], [0.95, 'push', [0, 520]], [1.09, 'tilt', [-0.05, 0, 0.02]]];
const HUNG = 1.16;
// The end of the belt goes over the edge into the tray. The hand takes it from the side, comes over it on the way and presses it down
const LAY = [[0, 'hand', ['belt-end', 0.3, true]], [0.06, 'tilt', [0.03, -0.05, -0.16]], [0.32, 'grip', 0.25], [0.34, 'belt', [1, 2.1]], [0.38, 'hand', ['belt', 0.4]], [0.6, 'tilt', [0.06, -0.03, -0.14]], [0.84, 'grip', 0.3], [0.85, 'tilt', [-0.02, -0.03, -0.1]]];
const LAID = 0.94;
// The hand meets the cover on its way down
const SHUT = {
  slam: { name: 'Cover slammed', often: 3, moves: [[0, 'hand', ['cover', 0.26, true]], [0.12, 'lid', [0, 4.4]], [0.35, 'tilt', [-0.12, 0, -0.04]], [0.41, 'hand', ['support', 0.32, true]], [0.52, 'tilt', N], [0.52, 'work', false]] },
  // Down with the hand and once more with the weight of the arm
  press: { name: 'Cover pressed down', often: 2, moves: [[0, 'hand', ['cover', 0.3, true]], [0.14, 'lid', [0, 2.9]], [0.5, 'tilt', [-0.05, 0, -0.03]], [0.58, 'grip', 0.6], [0.58, 'tilt', [-0.13, 0.01, -0.05]], [0.7, 'hand', ['support', 0.32, true]], [0.76, 'tilt', N], [0.76, 'work', false]] }
};

let last = {};
// now = as for the rifles, open = the bolt is not at the back. `style` in now chooses instead of chance
function reload(now, random = Math.random) {
  last = { out: pick(OUT, last.out, random), close: pick(SHUT, last.close, random), ...now.style };
  let t = now.open ? COCKED : 0;
  const moves = [[0, 'work', true], ...now.open ? COCK : []], add = (list, takes) => { moves.push(...later(list, t)); t += takes; };
  add(OPEN, 0.5); add(OUT[last.out].moves, now.had ? OUT[last.out].next : 0.26); add(IN, HUNG); add(LAY, LAID); add(SHUT[last.close].moves, 0);
  return loosely(timed(moves, now, random), random, 0.5, HELD);
}
// The belt is lifted out, the box put away, a look into the empty tray, then the trigger lets the bolt forward. One that is left at the back would slam shut at the first touch of the trigger
const UNLOAD = [
  [0, 'work', true], ...OPEN, [0.52, 'hand', ['belt', 0.28, true], 'had'], [0.72, 'tilt', [0.03, -0.05, -0.16], 'had'], [0.96, 'grip', 0.3, 'had'], [0.98, 'belt', [0, 2], 'had'], [1, 'hand', ['belt-end', 0.4], 'had'],
  [1.52, 'hand', ['magazine', 0.3, true], 'had'], [1.84, 'grip', 0.45, 'had'], [1.86, 'catch', true, 'had'], [1.88, 'push', [LONG, 560], 'had'], [2.06, 'catch', false, 'had'], [2.08, 'lay', 0.44, 'had'], [2.12, 'tilt', [0, 0.04, 0.05], 'had'], [2.56, 'leave', undefined, 'had'],
  [2.56, 'tilt', [-0.16, 0.05, -0.3]], [3.06, 'hand', ['cover', 0.4, true]], [3.22, 'lid', [0, 4.2]], [3.46, 'tilt', [-0.08, 0, -0.03]], [3.52, 'hand', ['support', 0.34, true]], [3.7, 'pull'], [3.95, 'free'], [3.98, 'tilt', N], [4, 'work', false]
];

const LOOKS = {
  sides: LOOK_RIFLE.sides,
  // The cover goes up: does the belt lie as it should? Then a knock on it
  tray: { name: 'Belt under the cover', often: 3, needs: ['had'], moves: [
    [0, 'work', true], [0.02, 'pose', [[0.02, -0.04, -0.1], [0, 0.01, 0.02], 0.5]], [0.04, 'hand', ['cover', 0.38]], [0.44, 'grip', 0.3], [0.46, 'lid', [1, 4.2]], [0.6, 'hand', ['belt', 0.42, true]], [0.66, 'pose', [[-0.06, 0.1, 0.1], [-0.01, 0.01, 0.04], 0.7]],
    [1.06, 'grip', 0.25], [1.4, 'pose', [[-0.1, 0.16, 0.18], [-0.02, 0.02, 0.05], 0.9]], [1.7, 'grip', 0.15], [2.3, 'hand', ['cover', 0.3, true]], [2.44, 'lid', [0, 3.6]], [2.5, 'pose', [[0.04, 0, -0.06], [0, -0.01, 0.03], 0.24]], [2.76, 'grip', 0.5], [2.8, 'hand', ['support', 0.34, true]],
    [2.9, 'pose', [N, N, 0.6]], [3, 'work', false]
  ] },
  // The box is lifted a little on the palm, how much is left in it?
  box: { name: 'Weight of the box', often: 2, needs: ['had'], moves: [
    [0, 'work', true], [0.02, 'pose', [[0.08, 0.1, 0.34], [0.01, 0.02, 0.04], 0.6]], [0.04, 'hand', ['magazine', 0.42]], [0.6, 'grip', 0.3], [0.62, 'pose', [[0.16, 0.24, 0.5], [0.02, 0.04, 0.06], 0.5]], [1.2, 'pose', [[0.1, 0.2, 0.46], [0.02, 0.025, 0.06], 0.3]],
    [1.5, 'pose', [[0.15, 0.24, 0.52], [0.02, 0.045, 0.06], 0.3]], [2, 'hand', ['support', 0.4]], [2.02, 'pose', [N, N, 0.6]], [2.12, 'work', false]
  ] }
};
const some = from => Object.fromEntries(Object.entries(from).filter(([, w]) => w.often));

export const beltFed = {
  reload: Object.assign(reload, { ways: { out: some(OUT), close: some(SHUT) } }),
  unload: (now, random = Math.random) => loosely(timed(UNLOAD, now, random), random, 0.5, HELD),
  inspect: inspectingBy({ looks: LOOKS, held: HELD }), idle: idleHeavy,
  // Looking at it was broken off with the cover up: first it is shut
  mend: ({ lid }) => lid.x > 0 || lid.to > 0 ? [[0, 'hand', ['cover', 0.2]], [0.21, 'lid', [0, 8]], [0.34, 'hand', ['support', 0.28, true]], [0.36, 'tilt', N], [0.36, 'work', false]] : null
};

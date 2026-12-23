// What the body of the player does and how strong it is, for the weapon and for the sound. Only numbers, runs in Node
import { LEANT, TUGGED, compose, loosely, reloading, timed } from './reloads.js';

const { min, max, sqrt } = Math, G = 9.81;

// Reloading: [time in s, what, value, needs]. `grip` = the sound of a glove taking hold, `hand` = [where a hand goes, how long it takes, free = it lets the part go, which hand, the left one if it is not said],
// `work` = the weapon is raised in front of the eyes, `tilt` = how the right hand turns it (person.tilt), `ease` = [number that fingers follow, where it goes, how long] (gun.ease), `carry` = a full magazine comes from the belt to the weapon in that time, `stow` = the one in the hand goes there, `gone` = and stays, `fling` = how fast the next one that falls out flies to the right, m/s, `shift` and `settle` = person.shift() and hands.shift(), the rest are actions of the weapon, `needs` = only then.
// Ways to reload and how they differ every time are in reloads.js. The other pistols know one: about 2.3 s from the magazine catch to the slide, as a calm shooter does it
const RELOAD = compose({ out: 'drop', into: 'slap', close: 'pull' });
// had = a magazine is in the weapon, none = there is not, open = the slide is held open or the chamber is empty, so the hand has to pull it
export { reloading };
export const unloading = (now, random) => loosely(timed(UNLOAD, now, random), random, 0.7);
// The same moves with a bigger pistol: how many rounds, how long its magazine is, how far its slide goes, where the slide stop catches it. A heavy slide goes back with a jerk of the whole hand, so the pulls are a little longer
const bigger = (moves, { rounds, length, travel, open }) => {
  let late = 0;
  return moves.map(([at, what, value, needs]) => {
    const t = at + late;
    if (what === 'insert') value = rounds;
    if (what === 'push' && value[0] === 110) value = [length, 640];
    if (what === 'drag') { late += value === 42 ? 0.05 : 0; value = value === 42 ? travel : [open, 120]; }
    return [t, what, value, needs];
  });
};
export const reloadingColt = (now, random) => timed(COLT_RELOAD, now, random);
export const unloadingColt = (now, random) => timed(COLT_UNLOAD, now, random);
export const reloadingRifle = (now, random) => timed(RIFLE_RELOAD, now, random);
export const unloadingRifle = (now, random) => timed(RIFLE_UNLOAD, now, random);
export const reloadingBig = (now, random) => timed(BIG_RELOAD, now, random);
export const unloadingBig = (now, random) => timed(BIG_UNLOAD, now, random);

// Unloading: the left palm waits under the grip, takes the magazine, lays it on the table or throws it away. Then it pulls the slide three times, so that nothing stays in the barrel, and the eyes look into the chamber.
// `lay` = the magazine goes from the grip to the table or aside in that time, `leave` = the fingers let it go. `wrist` = how far the right wrist bends meanwhile, degrees, null = as usual
const PULL = ['slide-pinch', 0.17], BACK = ['slide-ready', 0.15, true], PORT = [0.1, 0.75, 2.3];   // PORT = the weapon turned with its ejection port to the eyes
const UNLOAD = [
  [0, 'work', true, 'had'], [0, 'hand', ['magazine-push', 0.32], 'had'], [0.1, 'tilt', [0.12, 0.1, 0.16], 'had'],
  [0.16, 'ease', ['latch', 1, 0.22], 'had'], [0.4, 'catch', true, 'had'], [0.405, 'push', [38, 560], 'had'],   // onto the palm
  [0.45, 'tilt', [0.04, -0.06, 0.24], 'had'], [0.49, 'hand', ['magazine', 0.15], 'had'], [0.62, 'grip', 0.45, 'had'],
  [0.65, 'push', [110, 640], 'had'], [0.68, 'catch', false, 'had'], [0.66, 'ease', ['latch', 0, 0.34], 'had'],
  [0.85, 'lay', 0.4, 'had'], [0.9, 'tilt', [0, 0.05, 0.05], 'had'],
  [1.44, 'tilt', LEANT], [1.34, 'hand', ['slide-pinch', 0.42, true]], [1.34, 'leave', undefined, 'had'],   // in this order, the hand must not go back with the magazine
  [1.78, 'grip', 0.3], [1.79, 'grab'], [1.81, 'tilt', TUGGED], [1.82, 'drag', 42], [1.96, 'let'], [1.96, 'hand', BACK], [1.97, 'tilt', LEANT],
  [2.14, 'hand', PULL], [2.32, 'grab'], [2.34, 'tilt', TUGGED], [2.35, 'drag', 42], [2.49, 'let'], [2.49, 'hand', BACK], [2.5, 'tilt', LEANT],
  [2.67, 'hand', PULL], [2.85, 'grip', 0.25], [2.86, 'grab'], [2.88, 'tilt', TUGGED], [2.89, 'drag', 42],
  [3.08, 'drag', [39.5, 120]], [3.12, 'thumb', 1], [3.15, 'let'], [3.17, 'thumb', 0],                          // the slide stop holds it open
  [3.17, 'hand', ['pouch', 0.45, true]], [3.19, 'wrist', [42, 34]], [3.22, 'tilt', [0.05, 0.5, 1.2]], [3.38, 'tilt', PORT], [3.95, 'tilt', [0.2, 0.62, 2.1]],
  [4.5, 'tilt', LEANT], [4.5, 'wrist', null], [4.55, 'hand', ['slide-pinch', 0.42]], [5, 'grip', 0.25], [5.01, 'grab'], [5.03, 'tilt', TUGGED], [5.03, 'drag', 42], [5.15, 'let'],
  [5.15, 'hand', ['support', 0.36, true]], [5.17, 'tilt', [0, 0, 0]], [5.17, 'work', false]
];
const EAGLE = { rounds: 7, length: 118, travel: 67, open: 65.1 }, BIG_RELOAD = bigger(RELOAD, EAGLE), BIG_UNLOAD = bigger(UNLOAD, EAGLE);
const COLT = { rounds: 7, length: 118, travel: 50, open: 49 }, COLT_RELOAD = bigger(RELOAD, COLT), COLT_UNLOAD = bigger(UNLOAD, COLT);
// Looking the weapon over: its left side, the right one, then the slide a little back to see the round in the chamber. A weapon that is open only shows itself
const INSPECT = [
  [0, 'work', true], [0, 'wrist', [42, 34]], [0, 'hand', ['pouch', 0.5]], [0.04, 'tilt', [-0.2, 0.7, 0.6]],
  [0.75, 'tilt', [-0.12, 0.84, 0.44]], [1.35, 'tilt', [0.12, -1.25, 0.72]], [2, 'tilt', [0.2, -1.12, 0.5]],
  [2.6, 'tilt', [0.05, 0.3, 1.2]], [2.75, 'tilt', PORT], [2.72, 'hand', ['slide-pinch', 0.5], 'closed'], [3.24, 'grip', 0.25, 'closed'], [3.25, 'grab', undefined, 'closed'], [3.3, 'drag', [15, 110], 'closed'],
  [3.5, 'tilt', [0.18, 0.68, 2.2]], [4.15, 'drag', [0, 160], 'closed'], [4.28, 'let', undefined, 'closed'],
  [4.32, 'hand', ['support', 0.46]], [4.36, 'tilt', [0.03, 0.2, 0.9]], [4.36, 'wrist', null], [4.42, 'work', false], [4.52, 'tilt', [0, 0, 0]]
];
export const inspecting = (now, random) => loosely(timed(INSPECT, now, random), random, 0.7);
// The rifle: the left hand rocks the empty magazine out and lets it fall, hooks the front of a full one and pulls its back up. The right hand leaves the grip only to pull the handle, about 3 s with it
const RIFLE_RELOAD = [
  [0, 'work', true],
  [0.02, 'hand', ['magazine', 0.3], 'had'], [0.1, 'tilt', [0.05, -0.05, -0.12], 'had'],
  [0.33, 'grip', 0.4, 'had'], [0.24, 'ease', ['latch', 1, 0.16], 'had'], [0.4, 'catch', true, 'had'], [0.56, 'ease', ['latch', 0, 0.3], 'had'], [0.42, 'tilt', [-0.05, 0.03, 0.08], 'had'], [0.64, 'catch', false, 'had'],
  [0.54, 'hand', ['pouch', 0.36, true], 'had'], [0.3, 'hand', ['pouch', 0.4], 'none'],
  [0.95, 'carry', 0.62], [0.95, 'hand', ['magazine', 0.12, true]], [1.02, 'grip', 0.5],
  [1.2, 'tilt', [0.08, -0.06, -0.14]],            // the opening turns to the magazine
  [1.6, 'insert', 30], [1.62, 'push', [40, 620]],    // its front edge goes in first
  [1.86, 'tilt', [-0.04, 0, 0.05]], [1.88, 'push', [0, 420]],   // then it is rocked back until the catch holds it
  [2.04, 'tilt', [0, 0, 0]],
  [2.1, 'hand', ['support', 0.38]], [2.1, 'work', false, 'closed'],
  [2.12, 'tilt', [-0.05, -0.1, 0.6], 'open'], [2.14, 'hand', ['handle', 0.34, false, 'right'], 'open'],   // rolls so that the handle is up
  [2.5, 'grip', 0.3, 'open'], [2.52, 'grab', undefined, 'open'], [2.56, 'drag', 100, 'open'], [2.58, 'tilt', [0, -0.12, 0.5], 'open'], [2.74, 'let', undefined, 'open'],
  [2.75, 'hand', ['pistol', 0.32, true, 'right'], 'open'], [2.8, 'tilt', [0, 0, 0], 'open'], [2.84, 'work', false, 'open']
];
const RIFLE_UNLOAD = [
  [0, 'work', true],
  [0.02, 'hand', ['magazine', 0.3], 'had'], [0.33, 'grip', 0.4, 'had'], [0.24, 'ease', ['latch', 1, 0.16], 'had'], [0.4, 'catch', true, 'had'], [0.56, 'ease', ['latch', 0, 0.3], 'had'], [0.64, 'catch', false, 'had'], [0.56, 'hand', ['support', 0.4, true], 'had'],
  [0.8, 'tilt', [-0.05, -0.1, 0.6]], [0.82, 'hand', ['handle', 0.34, false, 'right']],
  [1.18, 'grip', 0.3], [1.2, 'grab'], [1.24, 'drag', 100], [1.44, 'let'],
  [1.45, 'hand', ['pistol', 0.32, true, 'right']], [1.5, 'tilt', [0, 0, 0]], [1.54, 'work', false]
];
// How hard a foot lands: 0.3 slowly while aiming, 0.5 walking, 0.8 in a hurry
export const stepForce = speed => max(0.15, min(1, 0.12 + speed * 0.223));

// A magazine that fell out at [x, y, z]: when it lands, on what and how hard. solids = boxes from createBodies
export function landing([x, y, z], solids) {
  let top = 0, surface = 'concrete';
  for (const { min: lo, max: hi, surface: s } of solids) if (x > lo.x && x < hi.x && z > lo.z && z < hi.z && hi.y < y && hi.y > top) { top = hi.y; surface = s; }
  const fall = max(0, y - top);
  return { time: sqrt(2 * fall / G), y: top, surface, force: min(1, sqrt(2 * G * fall) / 7) };
}

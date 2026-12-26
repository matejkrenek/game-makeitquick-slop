// What the body of the player does and how strong it is, for the weapon and for the sound. Only numbers, runs in Node
import { LEANT, TUGGED, compose, loosely, reloading, timed } from './reloads.js';

const { min, max, sqrt } = Math, G = 9.81;

// Reloading: [time in s, what, value, needs]. `grip` = the sound of a glove taking hold, `hand` = [where a hand goes, how long it takes, free = it lets the part go, which hand, the left one if it is not said],
// `work` = the weapon is raised in front of the eyes, `tilt` = how the right hand turns it (person.tilt), `ease` = [number that fingers follow, where it goes, how long] (gun.ease), `carry` = a full magazine comes from the belt to the weapon in that time, `stow` = the one in the hand goes there, `gone` = and stays, `fling` = how fast the next one that falls out flies to the right, m/s, `shift` and `settle` = person.shift() and hands.shift(), `pose` = a shift said as [turn, at, time], `show` = the magazine in the hand goes to { at, turn, time } from its place under the weapon, the rest are actions of the weapon, `needs` = only then.
// Ways to reload and how they differ every time are in reloads.js. The other pistols know one: about 2.3 s from the magazine catch to the slide, as a calm shooter does it
const RELOAD = compose({ out: 'drop', into: 'slap', close: 'pull' });
// had = a magazine is in the weapon, none = there is not, open = the slide is held open or the chamber is empty, so the hand has to pull it
export { reloading };
export const unloadingBy = ({ tempo = 1, held, fit = moves => moves } = {}) => (now, random) => loosely(timed(fit(UNLOAD), now, random, tempo), random, 0.7, held);
export const unloading = unloadingBy();
// The same moves with a bigger pistol: how many rounds, how long its magazine is, how far its slide goes, where the slide stop catches it. A heavy slide goes back with a jerk of the whole hand, so the pulls are a little longer
const bigger = (moves, { rounds, length, travel, open }) => {
  let late = 0;
  return moves.map(([at, what, value, needs]) => {
    const t = at + late;
    if (what === 'insert' && value) value = rounds;   // without a number it is the magazine that came out
    if (what === 'push' && value[0] === 110) value = [length, value[1]];
    if (what === 'drag') { const [to, speed] = [value].flat(), whole = to === 42; late += whole ? 0.05 : 0; value = whole ? speed ? [travel, speed] : travel : to === 39.5 ? [open, 120] : value; }   // shorter ones stay as they are
    return [t, what, value, needs];
  });
};
export const reloadingRifle = (now, random) => loosely(timed(RIFLE_RELOAD, now, random), random, 0.6);
// The same moves with ten rounds in a heavier rifle, a little slower
export const reloadingMarksman = (now, random) => loosely(timed(RIFLE_RELOAD.map(m => m[1] === 'insert' ? [m[0], 'insert', 10] : m), now, random, 1.08), random, 0.6);
// And with eight thick shells: the box is heavy and wide, so it goes in a little slower too
export const reloadingShotgun = (now, random) => loosely(timed(RIFLE_RELOAD.map(m => m[1] === 'insert' ? [m[0], 'insert', 8] : m), now, random, 1.06), random, 0.6);
// The M4 stays open after the last round, so nobody pulls its handle then: the magazine falls out by itself and the palm slaps the bolt catch. Without a magazine it was closed, then the handle has to be pulled
export const reloadingCarbine = (now, random) => loosely(timed([...CARBINE_RELOAD, ...now.open && !now.held ? CARBINE_PULL : CARBINE_SLAP], now, random), random, 0.6);
export const unloadingCarbine = (now, random) => loosely(timed(RIFLE_UNLOAD.map(m => m[1] === 'drag' ? [m[0], 'drag', 96] : m), now, random), random, 0.5);
export const unloadingRifle = (now, random) => loosely(timed(RIFLE_UNLOAD, now, random), random, 0.5);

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
const EAGLE = { rounds: 7, length: 118, travel: 67, open: 65.1 };
const COLT = { rounds: 7, length: 118, travel: 50, open: 49 };
export const likeEagle = moves => bigger(moves, EAGLE), likeColt = moves => bigger(moves, COLT);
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
const CARBINE_RELOAD = [
  [0, 'work', true], [0.02, 'tilt', [0.06, -0.12, 0.22], 'had'], [0.05, 'hand', ['pouch', 0.38]], [0.16, 'catch', true, 'had'], [0.4, 'catch', false, 'had'], [0.42, 'tilt', [0, 0.02, -0.05]],
  [0.52, 'carry', 0.55], [0.54, 'hand', ['magazine', 0.12, true]], [0.6, 'grip', 0.5], [0.76, 'tilt', [0.06, 0.02, -0.12]],   // the well turns to the magazine
  [1.1, 'insert', 30], [1.12, 'push', [30, 760]], [1.32, 'tilt', [-0.05, 0, 0.04]], [1.36, 'push', [0, 700]],
  [1.5, 'tilt', [0, 0, 0], 'closed'], [1.5, 'hand', ['support', 0.36], 'closed'], [1.5, 'work', false, 'closed']
];
const CARBINE_SLAP = [
  [1.48, 'hand', ['bolt-catch', 0.18], 'open'], [1.52, 'tilt', [0.02, 0.06, -0.08], 'open'], [1.66, 'grip', 0.5, 'open'], [1.67, 'thumb', -1, 'open'], [1.68, 'tilt', [0, -0.04, 0.05], 'open'], [1.75, 'thumb', 0, 'open'],
  [1.78, 'hand', ['support', 0.34], 'open'], [1.8, 'work', false, 'open'], [1.84, 'tilt', [0, 0, 0], 'open']
];
const CARBINE_PULL = [
  [1.5, 'hand', ['support', 0.36], 'open'], [1.56, 'tilt', [-0.02, -0.06, 0.18], 'open'], [1.58, 'hand', ['handle', 0.32, false, 'right'], 'open'],
  [1.92, 'grip', 0.3, 'open'], [1.94, 'grab', undefined, 'open'], [1.97, 'drag', 96, 'open'], [2.13, 'let', undefined, 'open'],
  [2.14, 'hand', ['pistol', 0.32, true, 'right'], 'open'], [2.18, 'tilt', [0, 0, 0], 'open'], [2.22, 'work', false, 'open']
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

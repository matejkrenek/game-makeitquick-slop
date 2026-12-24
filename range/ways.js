// How hands work with the pistols that move like the Glock, so that one can be told from another: which moves come and how often, how fast, and where the weapon is held meanwhile.
// at = metres to the right, up, back, turn = radians up, left, roll, compared to the Glock. The moves themselves are in reloads.js, inspects.js, moves.js and idle.js. Only numbers, runs in Node
import { idleHeavy, idleLight, idlePistol } from './idle.js';
import { inspectingBy } from './inspects.js';
import { likeColt, likeEagle, unloadingBy } from './moves.js';
import { reloadingBy } from './reloads.js';

const way = ({ held, tempo, often, looks, idle, fit }) => ({ reload: reloadingBy({ often, tempo, held, fit }), unload: unloadingBy({ tempo, held, fit }), inspect: inspectingBy({ often: looks, tempo, held, fit }), idle });

// Quick and high in front of the eyes, the empty magazine is thrown away and the full one slams the slide shut
export const quick = way({
  held: { at: [-0.006, 0.016, 0.008], turn: [0.05, -0.05, -0.14] }, tempo: 0.93, idle: idleLight,
  often: { out: { drop: 1, flick: 4, early: 3 }, into: { slap: 5, point: 1 }, close: { slam: 4, press: 2, pull: 1 } }, looks: { sides: 0, chamber: 3, magazine: 1, grip: 2, seated: 4 }
});
// Calm and lower, closer to the chest. The magazine falls straight down, a finger leads the full one in and the arm hauls the slide
export const steady = way({
  held: { at: [0.008, -0.028, 0.012], turn: [-0.05, 0.09, 0.16] }, tempo: 1.07, idle: idleHeavy,
  often: { out: { drop: 4, flick: 0, early: 2 }, into: { slap: 1, point: 5 }, close: { haul: 5, press: 1, pull: 0 } }, looks: { sides: 3, chamber: 1, magazine: 3, grip: 0, along: 4 }
});
// Two kilograms of steel, the Desert Eagle: low and close, the magazine falls by its own weight and the whole arm hauls the slide. Only ways whose grips it has, see its grips.js
export const massive = way({
  held: { at: [0.004, -0.02, 0.016], turn: [-0.04, 0.05, 0.08] }, tempo: 1.1, idle: idleHeavy, fit: likeEagle,
  often: { out: { drop: 4, flick: 0, early: 3 }, into: { slap: 1, point: 0, tap: 0, edge: 0 }, close: { haul: 4, pull: 1, press: 0, slam: 1 } }, looks: { sides: 4, chamber: 0, magazine: 3, grip: 0, seated: 2, along: 3 }
});
// The old one, the Colt: seven thick rounds, so nobody wastes time. The left hand is at the belt before the magazine falls, the palm drives the full one in and the thumb presses the slide stop. In a quiet moment it is turned from side to side and its slide is pressed back to see the brass
export const classic = way({
  held: { at: [0.004, 0.006, 0.02], turn: [0.03, 0.03, 0.1] }, tempo: 1.02, idle: idlePistol, fit: likeColt,
  often: { out: { drop: 2, flick: 1, early: 4 }, into: { slap: 5, point: 1, tap: 3, edge: 1 }, close: { press: 5, pull: 2, haul: 1 } }, looks: { sides: 4, chamber: 4, magazine: 2, grip: 1 }
});

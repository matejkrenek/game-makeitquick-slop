// Ways to look the Glock over, one is picked by chance. Only numbers, runs in Node. The format of the moves is described in moves.js.
// The weapon goes by `pose` = [how it is turned: up, left, roll in radians, where it is: right, up, back in metres, how long it takes]: slow, never quite still, and both hands have something to do.
// Everything can be broken off at any moment by a shot, see stopLooking() in shooter.js
import { loosely, pick, timed } from './reloads.js';

const N = [0, 0, 0], start = [[0, 'work', true], [0, 'wrist', [42, 34]]];
const end = at => [[at, 'hand', ['support', 0.46]], [at + 0.06, 'pose', [N, N, 0.6]], [at + 0.1, 'wrist', null], [at + 0.14, 'work', false]];
const right = (fingers, time) => ['settle', { side: 'right', fingers, time }];

// needs: 'closed' = only with the slide closed, 'had' = only with a magazine in the weapon
export const LOOK = {
  // The palm goes under the grip and both hands turn the weapon from its left side to the right one
  sides: { name: 'Both sides', often: 2, moves: [
    ...start, [0.02, 'hand', ['magazine-push', 0.46]],
    [0.02, 'pose', [[-0.02, 0.4, 0.3], [0.03, -0.01, 0.05], 0.7]], [0.62, 'pose', [[-0.16, 0.82, 0.62], [0.05, 0, 0.08], 1.5]],
    [1.7, 'pose', [[0.14, -0.3, 0.35], [0, 0.02, 0.05], 0.6]], [1.96, 'pose', [[0.08, -1.15, 0.5], [-0.05, 0.03, 0.08], 0.75]], [2.55, 'pose', [[0.14, -1.45, 0.72], [-0.07, 0.04, 0.09], 1.6]],
    ...end(3.7)
  ] },
  // The left hand takes the front of the slide from below and presses it back a little: brass in the chamber
  chamber: { name: 'Round in the chamber', often: 3, needs: ['closed'], moves: [
    ...start, [0.02, 'hand', ['slide-under', 0.5]], [0.02, 'pose', [[0.02, 0.2, 0.7], [0, 0, 0.05], 0.6]],
    [0.5, 'grip', 0.25], [0.52, 'grab'], [0.5, 'pose', [[0.05, 0.7, 2], [0.03, 0.02, 0.11], 0.7]],
    [0.88, 'drag', [15, 75]], [1.1, 'pose', [[0.1, 0.78, 2.2], [0.035, 0.012, 0.15], 1.1]], [2.25, 'pose', [[0.04, 0.55, 1.6], [0.02, 0.02, 0.1], 0.6]],
    [2.28, 'drag', [0, 130]], [2.48, 'let'], [2.5, 'tilt', [-0.05, 0, 0.04]], [2.64, 'tilt', N],
    ...end(2.68)
  ] },
  // The magazine comes out, its back, side and top round are looked at and it goes back
  magazine: { name: 'Magazine out and back', often: 3, needs: ['had'], moves: [
    ...start.slice(0, 1), [0, 'hand', ['magazine-push', 0.34]], [0.02, 'pose', [[0.08, 0.06, 0.1], [0.01, 0, 0.02], 0.5]],
    [0.16, 'ease', ['latch', 1, 0.24]], [0.42, 'catch', true], [0.425, 'push', [38, 420]],
    [0.52, 'hand', ['magazine', 0.17]], [0.68, 'grip', 0.4], [0.72, 'push', [110, 460]], [0.76, 'catch', false], [0.74, 'ease', ['latch', 0, 0.36]],
    [0.98, 'pose', [[-0.1, -0.25, -0.3], [0.11, -0.07, 0], 0.8]], [0.98, 'show', { at: [-0.13, 0.12, 0.08], turn: [0.2, 0.2, 0.3], time: 0.8 }],
    [1.5, 'show', { at: [-0.14, 0.13, 0.1], turn: [0.26, 0.08, 0.26], time: 1.4 }],   // its back to the eyes, there the rounds are counted
    [2.5, 'show', { at: [-0.14, 0.13, 0.09], turn: [0.3, -0.9, 0.2], time: 0.75 }], [3, 'pose', [[-0.13, -0.2, -0.26], [0.1, -0.065, 0.01], 1.2]],
    [3.25, 'show', { at: [-0.14, 0.11, 0.1], turn: [0.95, -0.35, 0.18], time: 0.75 }], [3.65, 'show', { at: [-0.14, 0.112, 0.105], turn: [1.02, -0.28, 0.15], time: 0.8 }],
    [4, 'pose', [[0, 0.06, 0], [0, 0, 0], 0.6]], [4, 'show', { at: [-0.01, -0.035, 0], turn: [0.1, 0, 0], time: 0.5 }], [4.38, 'show', { at: N, turn: N, time: 0.2 }],
    [4.54, 'insert'], [4.56, 'push', [9, 420]], [4.62, 'hand', ['magazine-push', 0.18]], [4.84, 'tilt', [-0.1, 0, 0.05]], [4.94, 'push', [0, 1000]], [5.02, 'tilt', N],
    ...end(5.06)
  ] },
  // The left hand holds the front, the right one stretches its fingers and takes the grip again, then it weighs the weapon
  grip: { name: 'New hold of the grip', often: 2, moves: [
    ...start, [0.02, 'hand', ['slide-under', 0.48]], [0.02, 'pose', [[0.05, 0.42, 0.45], [0, -0.01, 0.05], 0.7]],
    [0.62, ...right({ little: [-38, -26, -14] }, 0.24)], [0.7, ...right({ ring: [-36, -24, -12] }, 0.24)], [0.78, ...right({ middle: [-26, -22, -12] }, 0.24)], [0.84, ...right({ thumb: [-16, -12, -8], index: [-16, 8, 8] }, 0.26)],
    [0.7, 'pose', [[-0.02, 0.62, 0.6], [0.02, -0.02, 0.07], 1.1]],
    [1.16, ...right({ little: [-18, -10, -4], ring: [-28, -18, -8] }, 0.16)], [1.28, ...right({ little: [-40, -26, -14], middle: [-28, -22, -12] }, 0.18)],
    [1.5, ...right({ middle: N, thumb: N }, 0.2)], [1.58, ...right({ ring: N }, 0.18)], [1.62, 'grip', 0.45], [1.66, ...right({ little: N, index: N }, 0.18)],
    [1.86, 'hand', ['pouch', 0.6, true]], [1.86, 'pose', [[0.12, 0.1, 0.35], [0.02, 0.02, 0.04], 0.45]], [2.2, 'pose', [[-0.1, 0.14, 0.45], [0.03, -0.025, 0.04], 0.36]], [2.5, 'pose', [[0.08, 0.1, 0.35], [0.02, 0.01, 0.04], 0.34]],
    [2.72, 'pose', [[-0.03, 0.05, 0.25], [0.02, -0.01, 0.03], 0.4]],
    ...end(2.84)
  ] },
  // The palm knocks on the magazine twice, is it really in?
  seated: { name: 'Knock on the magazine', often: 0, needs: ['had'], moves: [
    ...start, [0.02, 'hand', ['magazine-push', 0.36]], [0.02, 'pose', [[0.16, 0.24, 0.34], [0.01, 0.015, 0.03], 0.5]],
    [0.5, 'settle', { side: 'left', at: [0, -0.04, 0], time: 0.14 }], [0.66, 'settle', { side: 'left', at: N, time: 0.07 }], [0.71, 'grip', 0.7], [0.7, 'tilt', [0.07, 0, 0.02]], [0.78, 'tilt', N],
    [0.84, 'settle', { side: 'left', at: [0, -0.03, 0], time: 0.12 }], [0.98, 'settle', { side: 'left', at: N, time: 0.06 }], [1.02, 'grip', 0.9], [1.01, 'tilt', [0.09, 0, -0.02]], [1.1, 'tilt', N],
    [1.2, 'pose', [[0.06, 0.55, 0.5], [0.03, 0.01, 0.06], 0.6]],
    ...end(1.95)
  ] },
  // Along the top of the slide to the sights and back: the muzzle goes down and away, then up in front of the eyes
  along: { name: 'Along the slide', often: 0, moves: [
    ...start, [0.02, 'hand', ['magazine-push', 0.46]], [0.02, 'pose', [[-0.34, 0.2, 0.1], [-0.03, 0.02, 0.03], 0.75]], [0.8, 'pose', [[-0.5, 0.34, -0.12], [-0.045, 0.025, 0.05], 1.1]],
    [1.95, 'pose', [[0.3, 0.3, 0.2], [0, -0.02, 0.06], 0.7]], [2.6, 'pose', [[0.42, 0.42, 0.34], [0.01, -0.03, 0.08], 0.9]],
    ...end(3.4)
  ] }
};

// The rifle is long and its stock is at the shoulder, so it turns less. The right hand leaves the grip only to pull the handle
const done = at => [[at, 'pose', [N, N, 0.6]], [at + 0.1, 'work', false]];
export const LOOK_RIFLE = {
  // The left hand turns it by the handguard: first its left side, then it is rolled over and the right one is up
  sides: { name: 'Both sides', often: 2, moves: [
    [0, 'work', true], [0.02, 'pose', [[0.04, 0.3, 0.45], [0.02, 0, 0.04], 0.8]], [0.85, 'pose', [[0.08, 0.42, 0.7], [0.03, 0.01, 0.06], 1.3]],
    [2.1, 'grip', 0.25], [2.1, 'pose', [[0.04, 0.1, 0.7], [0, 0, 0.04], 0.6]], [2.5, 'pose', [[0.08, 0.12, 1.5], [-0.02, 0, 0.05], 0.8]], [3.2, 'pose', [[0.14, 0.3, 2.1], [-0.02, 0.01, 0.07], 1.2]],
    ...done(4.3)
  ] },
  // Rolled so that the handle is up, the right hand pulls it back a little: brass in the chamber
  chamber: { name: 'Round in the chamber', often: 3, needs: ['closed'], moves: [
    [0, 'work', true], [0.02, 'pose', [[0, -0.1, 0.55], [0, 0, 0.03], 0.5]], [0.3, 'hand', ['handle', 0.38, false, 'right']],
    [0.72, 'grip', 0.3], [0.74, 'grab'], [0.76, 'drag', [40, 170]], [0.86, 'pose', [[0.08, 0.2, 2], [0, 0.01, 0.08], 0.75]], [1.7, 'pose', [[0.12, 0.3, 2.2], [0, 0.015, 0.1], 0.8]],
    [2.3, 'drag', [0, 420]], [2.42, 'let'], [2.5, 'hand', ['pistol', 0.34, true, 'right']], [2.52, 'pose', [[0, -0.05, 0.3], [0, 0, 0.03], 0.4]],
    ...done(2.86)
  ] }
};

// Looking a pistol over in its own way: often = { id: how often } instead of the numbers above, held = see loosely() and fit = see reloadingBy() in reloads.js.
// `style` in now chooses it instead of chance. looks = its ways. open = the slide is held open or the chamber is empty. `ways` = what may come, for the Objects view
export function inspectingBy({ looks = LOOK, often = {}, tempo = 1, held, fit = moves => moves } = {}) {
  let last = '';
  const look = (now, random = Math.random) => {
    const has = { closed: !now.open, had: now.had };
    last = now.style ?? pick(looks, last, random, l => (l.needs ?? []).every(n => has[n]), often);
    return loosely(timed(fit(looks[last].moves), now, random, tempo), random, 0.6, held);
  };
  return Object.assign(look, { ways: Object.fromEntries(Object.entries(looks).filter(([id, l]) => often[id] ?? l.often)) });
}
export const inspecting = inspectingBy(), inspectingRifle = inspectingBy({ looks: LOOK_RIFLE });
// Broken off with the magazine out of the weapon: straight back with it. `out` = the hand still has it, otherwise it is only pulled down a little
export const putBack = out => [
  [0, 'catch', false], [0, 'ease', ['latch', 0, 0.2]],
  ...out ? [[0, 'show', { at: [-0.01, -0.03, 0], turn: N, time: 0.2 }], [0.16, 'show', { at: N, turn: N, time: 0.1 }], [0.24, 'insert']] : [],
  ...[[0.02, 'push', [9, 700]], [0.06, 'hand', ['magazine-push', 0.14]], [0.2, 'push', [0, 1100]], [0.23, 'hand', ['support', 0.24]], [0.23, 'tilt', N], [0.23, 'work', false]].map(([t, ...m]) => [t + (out ? 0.24 : 0), ...m])
].sort((a, b) => a[0] - b[0]);

// What the hands do while the player only stands: the weapon slips a little and they take it again, firmer. For createIdle of the engine (format in engine/3d/idle.js).
// Metres and degrees for a hand (along the axes of the part it holds, x to the right, y up, z back), metres and radians for the weapon (up, left, roll). Fingers: minus = open, in degrees added to the grip
const open = (a, b, c) => [-a, -b, -c];

// The muzzle slowly drops and the hand slides down the grip. The weapon is thrown up a little, the fingers let go one after another and close again right under the slide
const SLIP = {
  id: 'slip', name: 'Firmer grip', often: 3, home: 0.6,
  steps: [
    [0, 'thing', { at: [0.001, -0.009, 0.004], turn: [-0.07, 0.015, 0.05], time: 1.5 }],
    [0, 'right', { at: [0, -0.005, 0.002], turn: [2, 0, 0], time: 1.5 }], [0, 'left', { at: [0, -0.004, 0.001], time: 1.5 }],
    [1.2, 'right', { fingers: { little: open(24, 16, 8) }, time: 0.2 }], [1.27, 'right', { fingers: { ring: open(20, 14, 7) }, time: 0.2 }], [1.34, 'right', { fingers: { middle: open(9, 8, 4), thumb: open(5, 5, 3) }, time: 0.2 }],
    [1.2, 'left', { fingers: { little: open(18, 14, 6), ring: open(16, 12, 6), middle: open(10, 8, 4) }, time: 0.24 }],
    [1.42, 'thing', { at: [-0.002, 0.01, -0.005], turn: [0.066, -0.016, -0.075], time: 0.32 }],
    [1.44, 'right', { at: [0, 0.001, -0.001], turn: [-1.5, 0, 0], time: 0.24 }], [1.46, 'left', { at: [0, 0.001, -0.002], time: 0.28 }],
    [1.6, 'right', { fingers: { middle: [2, 2, 2], thumb: [2, 2, 1] }, time: 0.14 }], [1.63, 'grip', 0.3], [1.66, 'right', { fingers: { ring: [3, 3, 2] }, time: 0.14 }], [1.72, 'right', { fingers: { little: [3, 4, 2] }, time: 0.14 }],
    [1.7, 'left', { fingers: { middle: [2, 2, 1], ring: [3, 2, 2], little: [3, 3, 2] }, time: 0.16 }],
    [1.74, 'thing', { at: [0, -0.004, 0.003], turn: [-0.025, 0.006, 0.02], time: 0.24 }],
    [2.0, 'thing', { at: [0, 0.001, 0], turn: [0.006, 0, 0], time: 0.3 }], [2.2, 'grip', 0.12]
  ]
};
// The left hand opens, goes a little away and wraps around the right one again. Meanwhile one hand carries the weapon and it sinks
const SUPPORT = {
  id: 'support', name: 'Left hand again', often: 2, home: 0.55,
  steps: [
    [0, 'left', { fingers: { little: open(26, 18, 10) }, time: 0.24 }], [0.06, 'left', { fingers: { ring: open(26, 18, 10) }, time: 0.24 }], [0.12, 'left', { fingers: { middle: open(24, 18, 10) }, time: 0.24 }], [0.18, 'left', { fingers: { index: open(20, 18, 10), thumb: open(10, 8, 4) }, time: 0.24 }],
    [0.16, 'left', { at: [-0.022, -0.014, 0.004], turn: [0, 4, 9], time: 0.42 }], [0.2, 'thing', { at: [0.004, -0.007, 0.002], turn: [-0.035, -0.03, -0.05], time: 0.5 }],
    [0.68, 'left', { at: [-0.003, 0.002, -0.001], turn: [0, 0, 0], time: 0.3 }],
    [0.82, 'left', { fingers: { index: [2, 3, 2], thumb: [2, 2, 1] }, time: 0.16 }], [0.88, 'left', { fingers: { middle: [2, 3, 2] }, time: 0.16 }], [0.9, 'grip', 0.28], [0.94, 'left', { fingers: { ring: [3, 3, 2] }, time: 0.16 }], [1, 'left', { fingers: { little: [3, 3, 2] }, time: 0.16 }],
    [0.92, 'left', { at: [0, 0, 0], time: 0.2 }], [0.9, 'thing', { at: [-0.001, 0.005, 0.004], turn: [0.03, 0.02, 0.03], time: 0.26 }],
    [1.22, 'thing', { at: [0, -0.001, 0], turn: [-0.008, 0, 0], time: 0.3 }], [1.35, 'grip', 0.1]
  ]
};
// Only the fingers of the right hand, from the little one up. The index lifts off the frame and lies back
const FINGERS = {
  id: 'fingers', name: 'Fingers of the right hand', often: 2, home: 0.4,
  steps: [
    [0, 'right', { fingers: { little: open(28, 20, 10) }, time: 0.22 }], [0.12, 'right', { fingers: { ring: open(24, 18, 9) }, time: 0.22 }], [0.24, 'right', { fingers: { middle: open(10, 9, 5) }, time: 0.22 }], [0.3, 'right', { fingers: { index: [-14, 6, 6], thumb: open(10, 8, 4) }, time: 0.26 }],
    [0.14, 'thing', { at: [0, -0.003, 0], turn: [-0.028, 0.008, 0.02], time: 0.4 }],
    [0.42, 'right', { fingers: { little: [3, 4, 2] }, time: 0.16 }], [0.54, 'right', { fingers: { ring: [3, 3, 2] }, time: 0.16 }], [0.58, 'grip', 0.2], [0.64, 'right', { fingers: { middle: [2, 2, 2] }, time: 0.16 }], [0.8, 'right', { fingers: { index: [0, 0, 0], thumb: [2, 2, 1] }, time: 0.26 }],
    [0.6, 'thing', { at: [0, 0.003, 0.001], turn: [0.02, -0.004, -0.012], time: 0.26 }], [0.95, 'thing', { at: [0, 0, 0], turn: [0, 0, 0], time: 0.3 }]
  ]
};
// The rifle is heavier: it sinks, and the shoulder heaves it back while the hands close
const HEAVE = {
  id: 'heave', name: 'Heaved to the shoulder', often: 2, home: 0.6,
  steps: [
    [0, 'thing', { at: [0.003, -0.012, 0.004], turn: [-0.05, 0.015, 0.04], time: 1.6 }], [0, 'left', { at: [0, 0, 0.006], time: 1.6 }],
    [1.25, 'right', { fingers: { little: open(18, 14, 8) }, time: 0.2 }], [1.31, 'right', { fingers: { ring: open(16, 12, 6) }, time: 0.2 }], [1.37, 'right', { fingers: { middle: open(8, 7, 4), thumb: open(8, 6, 4) }, time: 0.2 }],
    [1.45, 'thing', { at: [-0.003, 0.014, 0.008], turn: [0.055, -0.02, -0.07], time: 0.3 }], [1.45, 'left', { at: [0, 0, -0.002], time: 0.3 }],
    [1.64, 'right', { fingers: { middle: [2, 2, 2], thumb: [2, 2, 1] }, time: 0.14 }], [1.67, 'grip', 0.35], [1.7, 'right', { fingers: { ring: [3, 3, 2] }, time: 0.14 }], [1.76, 'right', { fingers: { little: [3, 3, 2] }, time: 0.14 }],
    [1.82, 'thing', { at: [0, -0.005, 0], turn: [-0.018, 0.004, 0.015], time: 0.28 }], [2.1, 'thing', { at: [0, 0.001, 0], turn: [0.004, 0, 0], time: 0.3 }]
  ]
};
// The left hand lets the handguard lie on the palm, slides forward along it and comes back. Not the other way, there is the magazine
const HANDGUARD = {
  id: 'handguard', name: 'Along the handguard', often: 3, home: 0.7,
  steps: [
    [0, 'left', { fingers: { little: open(20, 16, 8), thumb: open(8, 14, 6) }, time: 0.24 }], [0.06, 'left', { fingers: { ring: open(20, 16, 8) }, time: 0.24 }], [0.12, 'left', { fingers: { middle: open(20, 16, 8) }, time: 0.24 }], [0.18, 'left', { fingers: { index: open(18, 14, 8) }, time: 0.24 }],
    [0.2, 'left', { at: [-0.002, -0.004, -0.024], turn: [0, 4, 0], time: 0.42 }], [0.18, 'thing', { at: [0.002, -0.006, 0], turn: [-0.03, 0.01, 0.03], time: 0.5 }],
    [0.66, 'left', { at: [0, 0, -0.004], turn: [0, -2, 0], time: 0.36 }],
    [0.84, 'left', { fingers: { index: [2, 3, 2], thumb: [2, 2, 2] }, time: 0.16 }], [0.9, 'left', { fingers: { middle: [2, 3, 2] }, time: 0.16 }], [0.92, 'grip', 0.32], [0.96, 'left', { fingers: { ring: [3, 3, 2] }, time: 0.16 }], [1.02, 'left', { fingers: { little: [3, 3, 2] }, time: 0.16 }],
    [0.92, 'thing', { at: [-0.001, 0.006, 0.005], turn: [0.024, -0.008, -0.03], time: 0.28 }], [1.25, 'thing', { at: [0, -0.001, 0], turn: [-0.006, 0, 0], time: 0.3 }]
  ]
};
// On a grip under the handguard the hand cannot slide along: the fingers let go one after another and close around it again. The same names as above, so that both kinds are chosen in the same way
const ROUND = {
  id: 'handguard', name: 'Along the handguard', often: 3, home: 0.6,
  steps: [
    [0, 'left', { fingers: { little: open(22, 16, 8) }, time: 0.24 }], [0.08, 'left', { fingers: { ring: open(22, 16, 8) }, time: 0.24 }], [0.16, 'left', { fingers: { middle: open(18, 14, 8), thumb: open(10, 10, 5) }, time: 0.24 }], [0.24, 'left', { fingers: { index: open(14, 12, 6) }, time: 0.24 }],
    [0.18, 'thing', { at: [0.002, -0.006, 0], turn: [-0.03, 0.01, 0.03], time: 0.5 }],
    [0.7, 'left', { fingers: { index: [1, 2, 1], thumb: [2, 2, 1] }, time: 0.16 }], [0.76, 'left', { fingers: { middle: [2, 2, 1] }, time: 0.16 }], [0.8, 'grip', 0.34], [0.84, 'left', { fingers: { ring: [2, 2, 1] }, time: 0.16 }], [0.92, 'left', { fingers: { little: [2, 2, 1] }, time: 0.16 }],
    [0.8, 'thing', { at: [-0.001, 0.006, 0.005], turn: [0.024, -0.008, -0.03], time: 0.28 }], [1.13, 'thing', { at: [0, -0.001, 0], turn: [-0.006, 0, 0], time: 0.3 }]
  ]
};
const inOrder = move => ({ ...move, steps: [...move.steps].sort((a, b) => a[0] - b[0]) });
export const idlePistol = [SLIP, SUPPORT, FINGERS].map(inOrder);
export const idleRifle = [HANDGUARD, HEAVE, { ...FINGERS, often: 1 }].map(inOrder);
export const idleGrip = [ROUND, { ...HEAVE, steps: HEAVE.steps.filter(s => s[1] !== 'left') }, { ...FINGERS, often: 1 }].map(inOrder);   // with a foregrip, see weapons/foregrips
// A light pistol keeps the fingers busy, a heavy one sinks and is taken again
export const idleLight = [{ ...FINGERS, often: 4 }, SUPPORT].map(inOrder), idleHeavy = [{ ...SLIP, often: 4 }, SUPPORT].map(inOrder);

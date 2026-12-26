// How hands hold the Glock 19 and its parts, as data for createHands of the engine (format in engine/3d/grips.js). Metres and degrees, `at` and `turn` are in the coordinates of the part.
// Fingers were closed on the model by fitHand of the engine, nothing goes deeper than about 2 mm. The easiest way to change a grip is the Objects view, Hands: it measures the depth too. Its Copy gives a grip for this file
// Index of the right hand: straight along the frame until it goes to the trigger, then with it. The numbers are the way of the trigger in mm
const index = {
  off: [2, 7, 7, -11, 0], by: 'trigger',
  poses: [[0, [12.4, 2.8, 9.2, -27.4, 0]], [7, [11.5, 4, 15, -27.5, 0]], [12.5, [9.2, 8.8, 19.1, -27.9, 0]]]
};

const support = {
  hand: 'left', part: 'frame', touch: ['pistol'],
  at: [-0.0532, -0.0752, 0.1047], turn: [-0.3, -8.7, 94],
  fingers: { thumb: [-7, 15, -4, -32, -17], index: [15, 42, 24, -19, 0], middle: [26, 38, 21, -3, 0], ring: [44, 21, 7, -8, 0], little: [53, -2, -2, 6, 0] }
};

// The left hand pulls the slide from behind: a fist with its palm down, the straight thumb on the right side of the slide, the side of the bent index finger on the left one
const pinch = {
  hand: 'left', part: 'slide', touch: ['pistol'],
  at: [-0.063, 0.061, 0.1377], turn: [-9.3, -9.6, -7.2],
  fingers: { thumb: [-12.4, -0.6, 22.7, -13.8, -5.6], index: [44.8, 64.1, 32.7, -4.7, 0], middle: [53.8, 70.6, 44.2, -2.9, 0], ring: [45.4, 62.2, 29.7, -2.8, 0], little: [56.7, 74.5, 40.9, -5.8, 0] }
};

// `latch` of the thumb: 0 = lies on the base of the left thumb and along the frame, 1 = presses the magazine catch
export const grips = [
  {
    id: 'pistol', name: 'Shooting grip', hand: 'right', part: 'frame', way: [0.03, -0.02, 0.04],
    at: [0.0132, -0.068, 0.1438], turn: [8.9, -17.6, -86.2],
    fingers: { thumb: { by: 'latch', poses: [[0, [23.2, 11.5, 6.6, 12.9, -29.5]], [0.55, [6, 27, 26, 7, -28]], [1, [22, 38, 34, 4, -28]]] }, index, middle: [6, 40, 30, -8, 0], ring: [21, 35, 27, 1, 0], little: [14, 25, 18, 5, 0] }
  },
  { id: 'support', name: 'Support hand', way: [-0.05, -0.03, 0], ...support },
  { id: 'support-near', name: 'Support hand, only the thumb came from elsewhere', way: [0, 0, 0], ...support },
  {
    // drop: 0 = the thumb over the slide stop, 1 = presses it down
    id: 'support-stop', name: 'Support hand, thumb on the slide stop', hand: 'left', part: 'frame', way: [0, 0, 0], touch: ['pistol'],
    at: [-0.0562, -0.0831, 0.1137], turn: [0.2, -8.5, 94.1],
    fingers: { thumb: { by: 'drop', poses: [[0, [-4, -2.9, -4.4, -21.3, -25.2]], [1, [-7.2, 1.3, 14.9, -22.5, -19.1]]] }, index: [15, 42, 24, -19, 0], middle: [26, 38, 21, -3, 0], ring: [44, 21, 7, -8, 0], little: [53, -2, -2, 6, 0] }
  },
  {
    id: 'slide', name: 'Slide from above', hand: 'left', part: 'slide', way: [-0.05, 0.06, 0.02], touch: ['pistol'],
    at: [-0.0689, 0.0309, 0.0812], turn: [5, -73.5, -9.7],
    fingers: { thumb: [7, 51, 42, 15, -1], index: [49, 51, 57, 21, 0], middle: [35, 72, 49, 0, 0], ring: [24, 65, 45, -7, 0], little: [21, 48, 32, 9, 0] }
  },
  { id: 'slide-pinch', name: 'Slide by thumb and index', way: [-0.05, 0.04, 0.03], ...pinch },
  { id: 'slide-pinch-around', name: 'Slide by thumb and index, from under the grip', way: [-0.12, 0.03, 0.1], ...pinch },   // the same, only the hand comes a longer way around the weapon
  {
    id: 'slide-ready', name: 'Fist open behind the slide', hand: 'left', part: 'slide', way: [-0.02, 0.01, 0.02], touch: ['pistol'],   // between two pulls
    at: [-0.075, 0.069, 0.1657], turn: [-9.3, -9.6, -7.2],
    fingers: { thumb: [-20.4, -0.6, 22.7, -1.8, -5.6], index: [32.8, 52.1, 32.7, -4.7, 0], middle: [53.8, 70.6, 44.2, -2.9, 0], ring: [45.4, 62.2, 29.7, -2.8, 0], little: [56.7, 74.5, 40.9, -5.8, 0] }
  },
  {
    id: 'slide-front', name: 'Front of the slide', hand: 'left', part: 'slide', way: [-0.05, 0.06, -0.02], touch: ['pistol'],   // leaves the ejection port in sight
    at: [-0.0689, 0.0309, -0.0488], turn: [5, -73.5, -9.7],
    fingers: { thumb: [7, 51, 42, 15, -1], index: [49, 51, 57, 21, 0], middle: [35, 72, 49, 0, 0], ring: [24, 65, 45, -7, 0], little: [21, 48, 32, 9, 0] }
  },
  {
    id: 'slide-under', name: 'Front of the slide from below', hand: 'left', part: 'slide', way: [-0.05, -0.05, -0.03], touch: ['pistol'],
    at: [-0.0591, -0.0794, -0.0207], turn: [5.2, -57.3, 167.9],
    fingers: { thumb: [-5.1, 37, 22.5, 5.5, 2.8], index: [42.9, 24.9, 11.2, -5.8, 0], middle: [50.4, 32.9, 16.4, 0.7, 0], ring: [50, 35.7, 21.2, -5.3, 0], little: [49.4, 34.2, 19.7, -0.9, 0] }
  },
  {
    id: 'slide-off', name: 'Slide in the hand', hand: 'left', part: 'slide', way: [-0.04, 0.06, 0], show: ['slide'],
    at: [-0.0556, 0.0454, 0.063], turn: [1.6, -45.9, -7.3],
    fingers: { thumb: [12, 25, 43, -34, 5], index: [58, 32, 4, -14, 0], middle: [42, 34, 61, 0, 0], ring: [33, 69, 44, -13, 0], little: [84, 34, 7, -16, 0] }
  },
  {
    // open: 0 = holds what is screwed on the muzzle, 1 = lets it go to turn back for the next turn, see range/fitting.js
    id: 'suppressor', name: 'Suppressor', hand: 'left', part: 'muzzle_hand', way: [-0.05, -0.05, -0.02], show: [],
    at: [-0.0392, -0.0625, 0.0168], turn: [19.4, -54.4, -171.7],
    fingers: {
      thumb: { by: 'open', poses: [[0, [10.9, 47, 9.4, 4.9, -2.3]], [1, [-3.1, 33, 3.4, 4.9, -2.3]]] },
      index: { by: 'open', poses: [[0, [20.4, 52.2, 27.7, -5.3, 0]], [1, [4.4, 38.2, 21.7, -5.3, 0]]] },
      middle: { by: 'open', poses: [[0, [54.5, 37.5, 19.8, 1.1, 0]], [1, [38.5, 23.5, 13.8, 1.1, 0]]] },
      ring: { by: 'open', poses: [[0, [61.8, 34.7, 18.8, -5.6, 0]], [1, [45.8, 20.7, 12.8, -5.6, 0]]] },
      little: { by: 'open', poses: [[0, [60.7, 34.5, 18.9, -2.1, 0]], [1, [44.7, 20.5, 12.9, -2.1, 0]]] }
    }
  },
  {
    // For short things: the thumb and two fingers turn it, the others stay under the slide
    id: 'muzzle-short', name: 'Short thing on the muzzle', hand: 'left', part: 'muzzle_hand', way: [-0.05, -0.05, -0.02], show: [],
    at: [-0.0371, -0.068, 0.0376], turn: [13.7, -54.3, 178.2],
    fingers: {
      thumb: { by: 'open', poses: [[0, [-1.1, 35.6, 3.1, 6.2, 0.5]], [1, [-15.1, 21.6, -2.9, 6.2, 0.5]]] },
      index: { by: 'open', poses: [[0, [30.3, 72.9, 46.2, -1.3, 0]], [1, [10.3, 52.9, 36.2, -1.3, 0]]] },
      middle: { by: 'open', poses: [[0, [58.9, 39.3, 18, 4.7, 0]], [1, [40.9, 25.3, 12, 4.7, 0]]] },
      ring: [68.9, 65.8, 40.5, -6.4, 0],
      little: [70.5, 71.1, 38.6, -4.9, 0]
    }
  },
  {
    id: 'magazine', name: 'Magazine', hand: 'left', part: 'magazine', way: [-0.03, -0.04, 0], show: ['magazine'],
    at: [-0.0385, -0.1283, 0.0561], turn: [25.9, -0.8, 101.4],
    fingers: { thumb: [-3, 2, 41, -29, 7], index: [0, 63, 39, 22, 0], middle: [48, 50, 35, -3, 0], ring: [50, 42, 32, -8, 0], little: [67, 16, 9, -9, 0] }
  },
  {
    id: 'magazine-point', name: 'Magazine, index finger along its front', hand: 'left', part: 'magazine', way: [-0.03, -0.04, 0], show: ['magazine'],
    at: [-0.0431, -0.138, 0.0585], turn: [32.1, 9.1, 104.6],
    fingers: { thumb: [0.7, 12.6, 43.1, -27.6, 10.6], index: [22.8, 24.9, 14.1, 14, 0], middle: [48.7, 32, 17.7, -3.9, 0], ring: [51, 33.6, 19.7, -5.9, 0], little: [51.2, 27.9, 14.6, -7.5, 0] }
  },
  {
    id: 'magazine-push', name: 'Palm under the magazine', hand: 'left', part: 'magazine', way: [-0.05, -0.06, 0.01], show: ['frame', 'magazine'], touch: ['pistol'],
    at: [-0.0201, -0.1588, 0.038], turn: [24.4, -24.2, 178.9],
    fingers: { thumb: [-5, 5, 5, -10, 0], index: [10, 18, 10, 3, 0], middle: [14, 20, 11, 0, 0], ring: [17, 24, 13, 0, 0], little: [20, 26, 14, -3, 0] }
  },
  {
    // pinch: 0 = open, 1 = holds, 2 = has pushed the round in. The 2 at the end of a name: the same a moment later
    id: 'round', name: 'Round by its nose', hand: 'left', part: 'round_chamber', way: [0, 0.03, 0], show: ['round_chamber'],
    at: [-0.0607, 0.0248, -0.1408], turn: [10.1, -142.5, -2],
    fingers: {
      thumb: { by: 'pinch', poses: [[0, [10, -8, -14, -34, -19]], [1, [27, 0, -5, -31, -19]], [2, [30, 12, 14, -24, -19]]] },
      index: { by: 'pinch', poses: [[0, [2, 24, 12, -4, 0]], [1, [20, 33, 23, -8, 0]], [2, [38, 14, 4, -6, 0]]] },
      middle: { by: 'pinch2', poses: [[0, [0, 33, 15, 8, 0]], [1, [16, 44, 25, 10, 0]], [2, [36, 24, 8, 8, 0]]] },
      ring: { by: 'rest', poses: [[0, [8, 22, 14, -4, 0]], [1, [34, 48, 30, -5, 0]]] },
      little: { by: 'rest2', poses: [[0, [6, 16, 10, 4, 0]], [1, [40, 44, 26, 0, 0]]] }
    }
  },
  {
    // thumb: 0 = above the magazine, 1 = pushes the rounds down
    id: 'magazine-fill', name: 'Magazine while it is filled', hand: 'right', part: 'magazine', way: [0.02, 0.05, 0.02], show: ['magazine'],
    at: [0.0303, -0.0628, 0.0979], turn: [6.7, -4.7, -87.5],
    fingers: {
      thumb: { by: 'thumb', poses: [[0, [-26, 0, 22, -4, -12]], [1, [-21, 30, 61, -15, -13]]] },
      index: { by: 'squeeze', poses: [[0, [-13, 63, 34, -21, 0]], [1, [-11, 70, 41, -21, 0]]] },
      middle: { by: 'squeeze', poses: [[0, [0, 66, 36, -6, 0]], [1, [2, 72, 43, -6, 0]]] },
      ring: { by: 'squeeze2', poses: [[0, [-2, 57, 29, -4, 0]], [1, [1, 65, 38, -6, 0]]] },
      little: { by: 'squeeze2', poses: [[0, [-16, 42, 18, 11, 0]], [1, [-11, 55, 30, 8, 0]]] }
    }
  },
  {
    id: 'barrel', name: 'Barrel', hand: 'right', part: 'barrel', way: [0.03, 0.05, 0.02], show: ['barrel'],
    at: [0.0972, 0.0761, 0.0415], turn: [-12.4, 20.4, -42.8],
    fingers: { thumb: [27, 5, -21, 3, 5], index: [33, 44, 15, -24, 0], middle: [68, 20, -4, 0, 0], ring: [40, 48, 24, 0, 0], little: [40, 50, 25, 0, 0] }
  },
  {
    id: 'spring', name: 'Recoil spring', hand: 'right', part: 'recoil_rod', way: [0.03, 0.05, 0.02], show: ['recoil_rod', 'recoil_sleeve', 'recoil_spring'],
    at: [0.0812, 0.0432, 0.022], turn: [-1.4, 22.5, -28.9],
    fingers: { thumb: [29, 17, -5, 9, -6], index: [51, 27, 15, -7, 0], middle: [68, 20, 16, -4, 0], ring: [45, 50, 25, 0, 0], little: [45, 50, 25, 0, 0] }
  },
  // Taking it apart at the table, see range/workbench.js
  {
    id: 'strip-ready', name: 'Open hand over the table', hand: 'left', part: 'hand', show: [],
    at: [-0.0721, 0.055, -0.0353], turn: [-2, -118, -4],
    fingers: { thumb: [-6, 34, 2, 16, -25], index: [20, 20, 12, 10, 0], middle: [20, 28, 16, -3, 0], ring: [20, 30, 18, -5, 0], little: [18, 30, 18, 2, 0] }
  },
  {
    id: 'strip-lock', name: 'Slide lock', hand: 'left', part: 'frame', way: [0, 0.03, 0], touch: ['pistol'],
    at: [-0.0572, 0.0472, -0.0976], turn: [-4.5, -149.7, -18.6],
    fingers: { thumb: [28, 24.3, -4.4, -3.1, -24.2], index: [72.1, 21.3, 7.2, 7.7, 0], middle: [-5.7, 36, 18.4, -6.7, 0], ring: [17, 51.6, 29.1, -4.9, 0], little: [36, 64.8, 36.9, 7.6, 0] }
  },
  {
    id: 'strip-slide', name: 'Slide, off the frame', hand: 'left', part: 'slide', way: [0, 0.03, 0], show: ['slide'],
    at: [-0.0692, 0.0362, -0.0052], turn: [3.7, -123.3, -5.7],
    fingers: { thumb: [17.9, 50, 9.4, 14.7, -25], index: [38, 33.3, 18.3, 19.5, 0], middle: [40.2, 51.9, 28.4, -4.2, 0], ring: [40.3, 52.3, 28.7, -6.1, 0], little: [40.6, 53.2, 29.5, 8.7, 0] }
  },
  {
    id: 'strip-slide-over', name: 'Slide that turns in the fingers', hand: 'left', part: 'hand', show: [],
    at: [-0.0692, 0.0362, -0.0252], turn: [3.7, -123.3, -5.7],
    fingers: { thumb: [17.9, 50, 9.4, 14.7, -25], index: [38, 33.3, 18.3, 19.5, 0], middle: [40.2, 51.9, 28.4, -4.2, 0], ring: [40.3, 52.3, 28.7, -6.1, 0], little: [40.6, 53.2, 29.5, 8.7, 0] }
  },
  {
    id: 'strip-recoil', name: 'Spring by the fingers', hand: 'left', part: 'recoil_rod', way: [0, -0.03, 0], show: ['recoil_rod', 'recoil_sleeve', 'recoil_spring'],
    at: [0.0716, -0.0684, -0.0832], turn: [2.8, 121.3, 178.2],
    fingers: { thumb: [33.6, 50, 12.3, 13.3, -25], index: [38.4, 35.6, 19.5, 19.3, 0], middle: [44.8, 50.3, 27.3, -2.8, 0], ring: [44.2, 52.2, 29, -6.9, 0], little: [43.8, 51.8, 28.4, 8.8, 0] }
  },
  {
    id: 'strip-barrel', name: 'Barrel upside down', hand: 'left', part: 'barrel', way: [0, -0.03, 0], show: ['barrel'],
    at: [0.069, -0.0272, -0.0653], turn: [-0.7, 121.8, 179.4],
    fingers: { thumb: [23.5, 50, 5.2, 13.3, -25], index: [38.3, 34.6, 19.1, 18.5, 0], middle: [44.3, 48.7, 26.7, -4.6, 0], ring: [46.3, 50.6, 28, -6.2, 0], little: [46.4, 50.5, 27.8, 8.2, 0] }
  },
  {
    // While the player slides over the ground: the open hand at the side, just over the floor. In the space of the arms, as the pouch
    id: 'balance', name: 'Balance in a slide', hand: 'left', part: '', show: [],
    at: [-0.26, -0.165, -0.46], turn: [8, 30, 14],
    fingers: { thumb: [-8, 4, 4, 14, 0], index: [4, 12, 8, 8, 0], middle: [8, 14, 9, 1, 0], ring: [10, 16, 10, -6, 0], little: [8, 16, 10, -14, 0] }
  },
  {
    id: 'pouch', name: 'At the belt', hand: 'left', part: '', show: [],
    at: [-0.2, -0.52, -0.12], turn: [-55, -20, 10],
    fingers: { thumb: [5, 10, 10, 0, 0], index: [15, 25, 12, 0, 0], middle: [20, 30, 15, 0, 0], ring: [25, 32, 16, 0, 0], little: [28, 35, 18, 0, 0] }
  }
];

// The left hand on a thing the player goes over, with any weapon. `ledge` is a point on its top that shooter.js puts there, its front is where the player goes
export const lean = {
  id: 'vault', name: 'On a thing he goes over', hand: 'left', part: 'ledge', way: [-0.03, 0.05, 0], show: [],
  at: [0, 0.052, 0.082], turn: [-24, 12, 4],
  fingers: { thumb: [-6, 6, 4, 18, 0], index: [-14, 8, 4, 9, 0], middle: [-14, 8, 4, 2, 0], ring: [-13, 9, 5, -6, 0], little: [-12, 10, 6, -15, 0] }
};

// The same hand while the body hangs under the edge: the palm on the wall, the fingers over it
export const hang = {
  id: 'climb', name: 'On an edge he hangs from', hand: 'left', part: 'ledge', way: [-0.03, 0.05, 0.04], show: [],
  at: [0, -0.09, 0.06], turn: [58, 8, 4],
  fingers: { thumb: [0, 10, 8, 26, 0], index: [22, 48, 18, 6, 0], middle: [24, 50, 18, 1, 0], ring: [24, 50, 20, -5, 0], little: [22, 48, 22, -11, 0] }
};

// The left hand that pushes somebody away, see range/shove.js, which moves `shove`: an open palm with its fingers up, and a fist behind the elbow
export const palm = {
  id: 'shove-palm', name: 'Pushes somebody away', hand: 'left', part: 'shove', way: [-0.04, 0, 0], show: [],
  at: [0, 0, 0], turn: [0, 0, 0],
  fingers: { thumb: [-14, 2, 2, 26, 0], index: [-12, 6, 4, 9, 0], middle: [-13, 5, 4, 2, 0], ring: [-12, 6, 5, -6, 0], little: [-9, 8, 6, -14, 0] }
};
export const fist = {
  id: 'shove-fist', name: 'Fist behind the elbow', hand: 'left', part: 'shove', way: [-0.04, 0, 0], show: [],
  at: [0, 0, 0], turn: [0, 0, 0],
  fingers: { thumb: [24, 26, 40, -14, -10], index: [58, 76, 44, 0, 0], middle: [60, 78, 46, 0, 0], ring: [62, 78, 44, 0, 0], little: [64, 74, 40, 0, 0] }
};
// Open and loose before the chest, while the right hand strikes with the pistol
export const guard = {
  id: 'shove-guard', name: 'Guards the chest', hand: 'left', part: 'shove', way: [-0.04, 0, 0], show: [],
  at: [0, 0, 0], turn: [0, 0, 0],
  fingers: { thumb: [0, 8, 10, 14, 0], index: [10, 20, 12, 6, 0], middle: [14, 24, 14, 2, 0], ring: [18, 26, 16, -4, 0], little: [20, 26, 16, -9, 0] }
};

const address = name => new URL(`../../models/${name}.gltf.json`, import.meta.url).href, model = address('arm');
// Gloves to choose from, made by tools/blender/skins.py. They fit the same grips
export const skins = [
  { id: 'tactical', name: 'Tactical' },
  { id: 'rubber', name: 'Black rubber', model: address('arm-rubber') },
  { id: 'christmas', name: 'Christmas', model: address('arm-christmas') },
  ...[['night', 'Night city'], ['glacier', 'Glacier'], ['lava', 'Lava'], ['viper', 'Viper'], ['cognac', 'Cognac'], ['tartan', 'Tartan'], ['street', 'Street fight'], ['wave', 'Big wave'], ['toxic', 'Toxic'], ['regal', 'Royal gold'],
    ['showtime', 'Showtime'], ['jackpot', 'Jackpot'], ['disco', 'Disco'], ['xray', 'X-ray'], ['toon', 'Cartoon'], ['paws', 'Cat paws'], ['dishes', 'Washing up'], ['googly', 'Googly eyes']]
    .map(([id, name]) => ({ id, name, model: address('arm-' + id) })),
  { id: 'assassin', name: 'Assassin', model: address('arm-assassin') },
  // The same shapes in other colours, `map` = the picture of them
  ...[['arm-cognac', [['agent', 'Agent']]], ['arm-assassin', [['gala', 'White tie'], ['hotdog', 'Hot dogs'], ['melon', 'Watermelon'], ['cow', 'Cow'], ['zombie', 'Zombie']]], ['arm', [['woodland', 'Woodland'], ['field', 'Field'], ['desert', 'Desert'], ['winter', 'Winter'], ['covert', 'Night ops']]]]
    .flatMap(([cut, list]) => list.map(([id, name]) => ({ id, name, model: address(cut), map: new URL(`../../models/arm-${id}-colour.webp`, import.meta.url).href })))
];
// Both hands at the start on the range, `wrist` = how far it bends (engine/3d/arms.js): elbows go apart as in a real stance, and for the Objects view the place of the eyes over the sights
export const hands = { model, skins, grips, right: 'pistol', left: 'support', wrist: [20, 24], eyes: [0, 0.0153, 0.4663] };

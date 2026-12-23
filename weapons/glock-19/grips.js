// How hands hold the Glock 19 and its parts, as data for createHands of the engine (format in engine/3d/grips.js). Metres and degrees, `at` and `turn` are in the coordinates of the part.
// Fingers were closed on the model by fitHand of the engine, nothing goes deeper than about 2 mm. The easiest way to change a grip is the Objects view, Hands: it measures the depth too. Its Copy gives a grip for this file
// Index of the right hand: straight along the frame until it goes to the trigger, then with it. The numbers are the way of the trigger in mm
const index = {
  off: [2, 7, 7, -11, 0], by: 'trigger',
  poses: [[0, [12.4, 2.8, 9.2, -27.4, 0]], [7, [11.5, 4, 15, -27.5, 0]], [12.5, [9.2, 8.8, 19.1, -27.9, 0]]]
};

export const grips = [
  {
    id: 'pistol', name: 'Shooting grip', hand: 'right', part: 'frame', way: [0.03, -0.02, 0.04],
    at: [0.0132, -0.068, 0.1438], turn: [8.9, -17.6, -86.2],
    fingers: { thumb: [8, 24, 29, 12, -28], index, middle: [6, 40, 30, -8, 0], ring: [21, 35, 27, 1, 0], little: [14, 25, 18, 5, 0] }
  },
  {
    id: 'support', name: 'Support hand', hand: 'left', part: 'frame', way: [-0.05, -0.03, 0], touch: ['pistol'],
    at: [-0.0532, -0.0752, 0.1047], turn: [-0.3, -8.7, 94],
    fingers: { thumb: [-7, 15, -4, -32, -17], index: [15, 42, 24, -19, 0], middle: [26, 38, 21, -3, 0], ring: [44, 21, 7, -8, 0], little: [53, -2, -2, 6, 0] }
  },
  {
    id: 'slide', name: 'Slide from above', hand: 'left', part: 'slide', way: [-0.05, 0.06, 0.02], touch: ['pistol'],
    at: [-0.0689, 0.0309, 0.0812], turn: [5, -73.5, -9.7],
    fingers: { thumb: [7, 51, 42, 15, -1], index: [49, 51, 57, 21, 0], middle: [35, 72, 49, 0, 0], ring: [24, 65, 45, -7, 0], little: [21, 48, 32, 9, 0] }
  },
  {
    id: 'slide-off', name: 'Slide in the hand', hand: 'left', part: 'slide', way: [-0.04, 0.06, 0], show: ['slide'],
    at: [-0.0556, 0.0454, 0.063], turn: [1.6, -45.9, -7.3],
    fingers: { thumb: [12, 25, 43, -34, 5], index: [58, 32, 4, -14, 0], middle: [42, 34, 61, 0, 0], ring: [33, 69, 44, -13, 0], little: [84, 34, 7, -16, 0] }
  },
  {
    id: 'magazine', name: 'Magazine', hand: 'left', part: 'magazine', way: [-0.03, -0.04, 0], show: ['magazine'],
    at: [-0.0385, -0.1283, 0.0561], turn: [25.9, -0.8, 101.4],
    fingers: { thumb: [-3, 2, 41, -29, 7], index: [0, 63, 39, 22, 0], middle: [48, 50, 35, -3, 0], ring: [50, 42, 32, -8, 0], little: [67, 16, 9, -9, 0] }
  },
  {
    id: 'magazine-push', name: 'Palm under the magazine', hand: 'left', part: 'magazine', way: [-0.02, -0.03, 0], show: ['frame', 'magazine'], touch: ['pistol'],
    at: [-0.0201, -0.1588, 0.038], turn: [24.4, -24.2, 178.9],
    fingers: { thumb: [-5, 5, 5, -10, 0], index: [10, 18, 10, 3, 0], middle: [14, 20, 11, 0, 0], ring: [17, 24, 13, 0, 0], little: [20, 26, 14, -3, 0] }
  },
  {
    id: 'round', name: 'Round in the fingers', hand: 'right', part: 'round_chamber', way: [0.03, 0.04, 0.02], show: ['round_chamber'],
    at: [0.0409, 0.0781, 0.1002], turn: [-16.3, 6.5, -6.4],
    fingers: { thumb: [24, -2, -5, -31, -1], index: [-18, 60, 34, -3, 0], middle: [1, 43, 41, 9, 0], ring: [25, 49, 25, -7, 0], little: [31, 50, 23, -9, 0] }
  },
  {
    id: 'round-press', name: 'Thumb on the round', hand: 'right', part: 'round_chamber', way: [0.01, 0.02, 0.02], show: ['round_chamber'],
    at: [0.0497, -0.0532, 0.096], turn: [4.6, 2.2, -94.1],
    fingers: { thumb: [1, 20, -1, -18, -13], index: [-18, 80, 46, -18, 0], middle: [0, 89, 51, 7, 0], ring: [2, 87, 51, 7, 0], little: [6, 79, 45, 4, 0] }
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
  {
    id: 'pouch', name: 'At the belt', hand: 'left', part: '', show: [],
    at: [-0.2, -0.52, -0.12], turn: [-55, -20, 10],
    fingers: { thumb: [5, 10, 10, 0, 0], index: [15, 25, 12, 0, 0], middle: [20, 30, 15, 0, 0], ring: [25, 32, 16, 0, 0], little: [28, 35, 18, 0, 0] }
  }
];

const address = name => new URL(`../../models/${name}.gltf.json`, import.meta.url).href, model = address('arm');
// Gloves to choose from, made by tools/blender/skins.py. They fit the same grips
export const skins = [
  { id: 'tactical', name: 'Tactical' },
  { id: 'rubber', name: 'Black rubber', model: address('arm-rubber') },
  { id: 'christmas', name: 'Christmas', model: address('arm-christmas') }
];
// Both hands at the start on the range, and for the Objects view the place of the eyes over the sights
export const hands = { model, skins, grips, right: 'pistol', left: 'support', eyes: [0, 0.0153, 0.4663] };

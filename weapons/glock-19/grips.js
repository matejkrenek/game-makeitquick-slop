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
    at: [-0.0432, -0.0621, 0.1113], turn: [-8.7, -0.7, 90.1],
    fingers: { thumb: [-3, 10, -4, -30, -24], index: [32, 30, 18, -19, 0], middle: [41, 28, 11, -3, 0], ring: [54, 11, -1, -3, 0], little: [51, 4, -2, -3, 0] }
  },
  {
    id: 'slide', name: 'Slide from above', hand: 'left', part: 'slide', way: [-0.05, 0.06, 0.02], touch: ['pistol'],
    at: [-0.0651, 0.0116, 0.1111], turn: [23, -47.5, 1.1],
    fingers: { thumb: [19, 23, 61, -14, -7], index: [68, 37, -1, 14, 0], middle: [43, 49, 56, 7, 0], ring: [29, 41, 49, 15, 0], little: [43, 64, 31, 0, 0] }
  },
  {
    id: 'slide-off', name: 'Slide in the hand', hand: 'left', part: 'slide', way: [-0.04, 0.06, 0], show: ['slide'],
    at: [-0.0556, 0.0454, 0.063], turn: [1.6, -45.9, -7.3],
    fingers: { thumb: [12, 25, 43, -34, 5], index: [58, 32, 4, -14, 0], middle: [42, 34, 61, 0, 0], ring: [33, 69, 44, -13, 0], little: [84, 34, 7, -16, 0] }
  },
  {
    id: 'magazine', name: 'Magazine', hand: 'left', part: 'magazine', way: [-0.03, -0.04, 0], show: ['magazine'],
    at: [-0.045, -0.1762, 0.0043], turn: [62.4, -19.1, 107.6],
    fingers: { thumb: [7, 10, -4, -28, 5], index: [-12, 30, 27, -19, 0], middle: [-9, 64, 30, 6, 0], ring: [17, 51, 23, 25, 0], little: [75, 90, 49, 0, 0] }
  },
  {
    id: 'magazine-push', name: 'Palm under the magazine', hand: 'left', part: 'magazine', way: [-0.02, -0.03, 0], show: ['frame', 'magazine'], touch: ['pistol'],
    at: [-0.0234, -0.1412, 0.039], turn: [2.9, -33.7, -179.1],
    fingers: { thumb: [0, -5, 0, -10, 0], index: [-15, 5, 5, 4, 0], middle: [-15, 5, 5, 0, 0], ring: [-12, 8, 5, 0, 0], little: [-10, 10, 5, -4, 0] }
  },
  {
    id: 'round', name: 'Round in the fingers', hand: 'right', part: 'round_chamber', way: [0.03, 0.04, 0.02], show: ['round_chamber'],
    at: [0.074, 0.0517, 0.065], turn: [4.1, 20.3, -16.7],
    fingers: { thumb: [23, 5, 8, -9, 1], index: [26, 46, 17, -4, 0], middle: [42, 38, 27, 9, 0], ring: [45, 50, 25, 0, 0], little: [45, 50, 25, 0, 0] }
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
  { id: 'rubber', name: 'Rubber', model: address('arm-rubber') },
  { id: 'christmas', name: 'Christmas', model: address('arm-christmas') }
];
// Both hands at the start on the range, and for the Objects view the place of the eyes over the sights
export const hands = { model, skins, grips, right: 'pistol', left: 'support', eyes: [0, 0.0153, 0.4663] };

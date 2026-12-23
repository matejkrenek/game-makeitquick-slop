// How hands hold the Desert Eagle and its parts, as data for createHands of the engine (format in engine/3d/grips.js). Metres and degrees, `at` and `turn` are in the coordinates of the part.
// Fingers were closed on the model by fitHand of the engine, nothing goes deeper than about 2 mm. To change a grip use the Objects view, Hands, its Copy gives a grip for this file
import { hands as glock, skins } from '../glock-19/grips.js';

// Index of the right hand: straight along the frame until it goes to the trigger, then with it. The numbers are the way of the trigger in mm
const index = {
  off: [5.7, -0.1, -0.5, -3.8, 0], by: 'trigger',
  poses: [[0, [26.2, -2.3, -2.7, -15.1, 0]], [9, [23.7, 4.3, -2.2, -14.7, 0]]]
};

// The left hand pulls the slide from behind, in a fist with the palm down: the straight thumb on the right side, the side of the bent index finger on the left one, the hammer between them
const pinch = {
  hand: 'left', part: 'slide', touch: ['pistol'],
  at: [-0.0397, 0.0668, 0.1244], turn: [-12.9, 4.6, -8.4],
  fingers: { thumb: [-12.8, -1.4, 21.6, -18.9, -6.6], index: [46.4, 66.5, 36.3, -6.5, 0], middle: [43.5, 70.5, 39.9, -3.5, 0], ring: [35, 66.3, 35.1, -6.9, 0], little: [42.4, 69.9, 39, -7.4, 0] }
};

// `latch` of the thumb: 0 = lies along the frame, 1 = presses the magazine catch
export const grips = [
  {
    id: 'pistol', name: 'Shooting grip', hand: 'right', part: 'frame', way: [0.03, -0.02, 0.04],
    at: [0.0256, -0.0755, 0.1424], turn: [7.9, -13.3, -88.5],
    fingers: { thumb: { by: 'latch', poses: [[0, [40.2, 7.4, 36.3, 15.3, -23.5]], [1, [40.5, 9.5, 1.3, 14.9, -27.3]]] }, index, middle: [20, 16.1, 8.4, -6.3, 0], ring: [31.3, 30.2, 18, -1.2, 0], little: [20.8, 22.1, 11.8, 9, 0] }
  },
  {
    id: 'support', name: 'Support hand', hand: 'left', part: 'frame', way: [-0.05, -0.03, 0], touch: ['pistol'],
    at: [-0.041, -0.0682, 0.1178], turn: [-8.4, -0.2, 95.1],
    fingers: { thumb: [-25.6, 45.8, -2.2, -26.7, -9.1], index: [21.5, 24.1, 13.8, -20.6, 0], middle: [33.2, 37.6, 20.7, -1.8, 0], ring: [37.7, 34.1, 17.1, 3.1, 0], little: [27.3, 27.1, 12.1, 5.9, 0] }
  },
  {
    id: 'slide', name: 'Slide from above', hand: 'left', part: 'slide', way: [-0.05, 0.06, 0.02], touch: ['pistol'],
    at: [-0.0804, 0.0444, 0.0569], turn: [6.1, -71.5, -3.7],
    fingers: { thumb: [-14.6, 50.7, -5.2, 18, -26.2], index: [48.5, 34.4, 18.7, 19.1, 0], middle: [34.5, 51.2, 29.9, -4.6, 0], ring: [26.8, 42.9, 24.4, -4.9, 0], little: [19.1, 38.5, 20.2, 8.8, 0] }
  },
  { id: 'slide-pinch', name: 'Slide by thumb and index', way: [-0.05, 0.04, 0.03], ...pinch },
  { id: 'slide-pinch-around', name: 'Slide by thumb and index, from under the grip', way: [-0.12, 0.03, 0.1], ...pinch },   // the same, only the hand comes a longer way around the weapon
  {
    id: 'slide-ready', name: 'Fist open behind the slide', hand: 'left', part: 'slide', way: [-0.02, 0.01, 0.02], touch: ['pistol'],   // between two pulls
    at: [-0.0517, 0.0778, 0.1524], turn: [-12.9, 4.6, -8.4],
    fingers: { thumb: [-20.8, -1.4, 21.6, -6.9, -6.6], index: [34.4, 54.5, 36.3, -6.5, 0], middle: [43.5, 70.5, 39.9, -3.5, 0], ring: [35, 66.3, 35.1, -6.9, 0], little: [42.4, 69.9, 39, -7.4, 0] }
  },
  {
    id: 'magazine', name: 'Magazine', hand: 'left', part: 'magazine', way: [-0.03, -0.04, 0], show: ['magazine'],
    at: [-0.033, -0.1189, 0.0591], turn: [18.4, 3.9, 103.9],
    fingers: { thumb: [-2.9, 4.2, 36.5, -26.5, 10.6], index: [24.3, 58.8, 31.8, 16.9, 0], middle: [61, 37.7, 21.5, -3.2, 0], ring: [54.6, 31.2, 16, -7.1, 0], little: [60.8, 31, 16.7, -6, 0] }
  },
  {
    id: 'magazine-push', name: 'Palm under the magazine', hand: 'left', part: 'magazine', way: [-0.05, -0.06, 0.01], show: ['frame', 'grips', 'magazine'], touch: ['pistol'],
    at: [-0.0208, -0.1556, 0.0544], turn: [20.3, -25.9, 177],
    fingers: { thumb: [-4.8, 5.1, 4.9, -9.9, -0.2], index: [10.2, 17.9, 9.9, 3, 0], middle: [16.3, 22, 12, 0, 0], ring: [17.1, 23.4, 12.9, 0.1, 0], little: [17.8, 24.3, 13.3, -3.2, 0] }
  },
  // Taking it apart at the table, see range/workbench.js
  {
    id: 'strip-ready', name: 'Open hand over the table', hand: 'left', part: 'hand', show: [],
    at: [-0.0721, 0.055, -0.0353], turn: [-2, -118, -4],
    fingers: { thumb: [-6, 34, 2, 16, -25], index: [20, 20, 12, 10, 0], middle: [20, 28, 16, -3, 0], ring: [20, 30, 18, -5, 0], little: [18, 30, 18, 2, 0] }
  },
  {
    id: 'strip-lock', name: 'Barrel lock', hand: 'left', part: 'frame', way: [0, 0.03, 0], touch: ['pistol'],
    at: [-0.0554, 0.0524, -0.0676], turn: [-14.2, -103.1, 3.6],
    fingers: { thumb: [-2, 50.2, -4, 22, -16.6], index: [37.4, 87.9, 48.4, 20.1, 0], middle: [44.6, 50.1, 29.4, -4.2, 0], ring: [42.2, 40.9, 20.9, -6, 0], little: [45.9, 34.7, 18.8, 8.3, 0] }
  },
  {
    id: 'strip-barrel', name: 'Barrel from above', hand: 'left', part: 'barrel', way: [0, 0.03, 0], show: ['barrel'],
    at: [-0.0655, 0.0319, -0.108], turn: [7, -116.3, 4.4],
    fingers: { thumb: [-8.6, 46.2, -1.9, 10.4, -25.2], index: [40.5, 34.3, 18.6, 17.1, 0], middle: [48.8, 56.2, 30, -4.6, 0], ring: [44, 61.2, 34.2, -6.4, 0], little: [46.4, 59.5, 32.7, 7.8, 0] }
  },
  {
    id: 'strip-slide', name: 'Slide, taken off', hand: 'left', part: 'slide', way: [0, 0.03, 0], show: ['slide', 'bolt'],
    at: [-0.0721, 0.0398, -0.0003], turn: [2, -120.2, -4.9],
    fingers: { thumb: [14.8, 50.1, 5.9, 14.4, -25], index: [38.4, 32.1, 17.7, 19.3, 0], middle: [39.1, 49.7, 27.5, -5.2, 0], ring: [38.9, 48.9, 27.7, -6.3, 0], little: [38.4, 48.4, 26.3, 8.7, 0] }
  },
  {
    id: 'strip-recoil', name: 'Springs by two fingers', hand: 'left', part: 'recoil_rods', way: [0, -0.03, 0], show: ['recoil_rods', 'recoil_springs', 'slide'],
    at: [-0.0554, 0.0524, -0.0676], turn: [-14.2, -103.1, 3.6],
    fingers: { thumb: [-2, 50.2, -4, 22, -16.6], index: [37.4, 87.9, 48.4, 20.1, 0], middle: [44.6, 50.1, 29.4, -4.2, 0], ring: [42.2, 40.9, 20.9, -6, 0], little: [45.9, 34.7, 18.8, 8.3, 0] }
  },
  {
    id: 'pouch', name: 'At the belt', hand: 'left', part: '', show: [],
    at: [-0.2, -0.52, -0.12], turn: [-55, -20, 10],
    fingers: { thumb: [5, 10, 10, 0, 0], index: [15, 25, 12, 0, 0], middle: [20, 30, 15, 0, 0], ring: [25, 32, 16, 0, 0], little: [28, 35, 18, 0, 0] }
  }
];

// The same arms and gloves as with the Glock. The eyes are over the sights, as far as `relief` in shooting.js
export const hands = { model: glock.model, skins, grips, right: 'pistol', left: 'support', wrist: [20, 24], eyes: [0, 0.0167, 0.478] };

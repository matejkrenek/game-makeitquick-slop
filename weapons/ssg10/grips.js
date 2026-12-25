// How hands hold the SSG 10 and its parts, as data for createHands of the engine (format in engine/3d/grips.js). Metres and degrees, `at` and `turn` are in the coordinates of the part.
// Fingers were closed on the model by fitHand of the engine, nothing goes deeper than about 2 mm. To change a grip use the Objects view, Hands, its Copy gives a grip for this file
import { hands as glock, skins } from '../glock-19/grips.js';

// Index of the right hand: along the chassis over the guard until it goes to the trigger, then with it. The numbers are the way of the trigger in mm
const index = {
  off: [-5.5, 9.6, 4.4, 18, 0], by: 'trigger',
  poses: [[0, [21.1, -2.3, -2.3, 6.9, 0]], [4, [21.6, 0, -1, 7, 0]], [6, [22, 1.6, 0, 7.2, 0]]]
};

export const grips = [
  {
    id: 'pistol', name: 'Shooting grip', hand: 'right', part: 'grip', way: [0.05, -0.02, 0.03],
    at: [0.0247, -0.0964, 0.2884], turn: [-2.5, -13.3, -89.8],
    fingers: { thumb: [33.1, 30.4, 13.3, 21.6, -14.8], index, middle: [20, 35.5, 19.2, -1.1, 0], ring: [36.6, 43.6, 22.3, -7.2, 0], little: [25.1, 37.5, 21.4, -8.9, 0] }
  },
  {
    // Close to the magazine, so that the arm is bent. The forend lies in the palm, the thumb on its left side and the fingers on the right one, the forearm comes from below
    id: 'support', name: 'Hand under the forend', hand: 'left', part: 'forend', way: [-0.05, -0.05, 0],
    at: [-0.0451, -0.0793, -0.0241], turn: [2.6, -50.3, -177.2],
    fingers: { thumb: [35.6, 9, -0.2, 24.2, -27], index: [21.6, 34.5, 16.1, -9.2, 0], middle: [60.6, 3.7, 9.3, -6.6, 0], ring: [73.5, -1.3, 4.2, -8.4, 0], little: [70.3, 28.4, 35, -9.8, 0] }
  },
  {
    // The magazine stands on the palm. `latch`: 0 = the thumb lies on its side, 1 = it is drawn back to the lever
    id: 'magazine', name: 'Magazine', hand: 'left', part: 'magazine', way: [-0.04, -0.05, 0], show: ['magazine', 'chassis', 'grip'],
    at: [-0.0545, -0.0441, 0.0616], turn: [-27.9, -33.6, 173.6],
    fingers: { thumb: { by: 'latch', poses: [[0, [10.7, 38.8, -3, 15.6, -17]], [1, [4, 24, 4, 24, -17]]] }, index: [11.9, 57.2, 30.1, 1.4, 0], middle: [40.7, 23.2, 14.3, -5.2, 0], ring: [49.8, 25.5, 13.8, 0.3, 0], little: [57.8, 29.8, 15.7, -7.1, 0] }
  },
  {
    // The knob lies in the fingers, the thumb goes over the handle. It is lifted by turning the forearm
    id: 'handle', name: 'Bolt handle', hand: 'right', part: 'bolt_handle', way: [0.05, -0.01, 0.03],
    at: [0.0506, -0.0913, 0.0943], turn: [-7.1, -14.9, -112.2],
    fingers: { thumb: [-4.3, 17.1, 12.5, -2.1, 0.3], index: [38.1, 53.2, 27.6, 13.4, 0], middle: [44.8, 31.6, 15.8, -3.9, 0], ring: [35.6, 36.3, 20.5, -5.3, 0], little: [42.7, 51.2, 28, -8.9, 0] }
  },
  {
    id: 'pouch', name: 'At the belt', hand: 'left', part: '', show: [],
    at: [-0.2, -0.52, -0.12], turn: [-55, -20, 10],
    fingers: { thumb: [5, 10, 10, 0, 0], index: [15, 25, 12, 0, 0], middle: [20, 30, 15, 0, 0], ring: [25, 32, 16, 0, 0], little: [28, 35, 18, 0, 0] }
  }
];

// The same arms and gloves as with the pistol. The eyes are behind the scope, as far as `relief` in shooting.js
export const hands = { model: glock.model, skins, grips, right: 'pistol', left: 'support', wrist: [20, 24], eyes: [0, 0.058, 0.263] };

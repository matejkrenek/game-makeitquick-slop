// How hands hold the Dragunov SVD and its parts, as data for createHands of the engine (format in engine/3d/grips.js). Metres and degrees, `at` and `turn` are in the coordinates of the part.
// Fingers were closed on the model by fitHand of the engine, nothing goes deeper than about 2 mm. To change a grip use the Objects view, Hands, its Copy gives a grip for this file
import { hands as glock, skins } from '../glock-19/grips.js';

// Index of the right hand: along the receiver until it goes to the trigger, then with it. The numbers are the way of the trigger in mm
const index = {
  off: [0.8, -2, -1.2, 5.3, 0], by: 'trigger',
  poses: [[0, [25.6, -0.4, -1.6, -8, 0]], [5, [25.2, 2.4, 0.6, -8.8, 0]], [7, [25, 4.6, 2.4, -9.5, 0]]]
};

export const grips = [
  {
    // The thumb goes through the hole of the stock
    id: 'pistol', name: 'Shooting grip', hand: 'right', part: 'stock', way: [0.05, -0.02, 0.03],
    at: [0.0379, -0.0793, 0.3207], turn: [1.1, -6.2, -91.4],
    fingers: { thumb: [26.1, 30.4, 18.8, 28.1, -17.6], index, middle: [22.8, 28.3, 15.2, 5.3, 0], ring: [37, 43.7, 26.5, -5.1, 0], little: [31.7, 40.1, 21.2, -7, 0] }
  },
  {
    // At the rear end of the handguard, so that the arm is bent. The wood lies in the palm from below, the thumb is on the left side and the fingers on the right one
    id: 'support', name: 'Hand under the handguard', hand: 'left', part: 'handguard', way: [-0.05, -0.05, 0],
    at: [-0.0296, -0.0471, -0.0279], turn: [-5.6, -26.5, 171.2],
    fingers: { thumb: [21.3, 6.2, -1.8, 5.8, -13.9], index: [3, 23.8, 13.1, -15.7, 0], middle: [40.4, 40.7, 25.6, -6.2, 0], ring: [62.5, 29.2, 11.4, -6.7, 0], little: [79.4, 26, 14.3, -8.4, 0] }
  },
  {
    // The magazine stands on the palm. `latch`: 0 = the thumb lies on its side, 1 = it is drawn back to the catch
    id: 'magazine', name: 'Magazine', hand: 'left', part: 'magazine', way: [-0.04, -0.05, 0], show: ['magazine', 'receiver', 'stock'],
    at: [-0.0601, -0.0888, 0.0609], turn: [-23.6, -45.1, 173.4],
    fingers: { thumb: { by: 'latch', poses: [[0, [-3.3, 40.1, 4.3, 8.7, -14.1]], [1, [-12, 24, 8, 22, -14.1]]] }, index: [22.7, 51.3, 28.8, 8.5, 0], middle: [54.5, 26.5, 16.2, -5.8, 0], ring: [63.8, 27.6, 13.2, -5.3, 0], little: [65.3, 32.7, 20.6, -9.1, 0] }
  },
  {
    // The index hooks the handle from the front
    id: 'handle', name: 'Charging handle', hand: 'right', part: 'bolt_carrier', way: [0.06, 0.03, 0.02],
    at: [0.0481, -0.0335, 0.1008], turn: [7.8, -18.4, -67.9],
    fingers: { thumb: [-14.3, 1.2, 25.8, -2.9, -1.7], index: [24.8, 59.3, 33, 14.4, 0], middle: [38.1, 46.4, 24.8, -5.3, 0], ring: [41.4, 49.6, 28.1, -6.5, 0], little: [44.5, 49.3, 27, -7.2, 0] }
  },
  {
    id: 'pouch', name: 'At the belt', hand: 'left', part: '', show: [],
    at: [-0.2, -0.52, -0.12], turn: [-55, -20, 10],
    fingers: { thumb: [5, 10, 10, 0, 0], index: [15, 25, 12, 0, 0], middle: [20, 30, 15, 0, 0], ring: [25, 32, 16, 0, 0], little: [28, 35, 18, 0, 0] }
  }
];

// The same arms and gloves as with the pistol. The eyes are behind the scope, as far as `relief` in shooting.js
export const hands = { model: glock.model, skins, grips, right: 'pistol', left: 'support', wrist: [20, 24], eyes: [0, 0.06, 0.3315] };

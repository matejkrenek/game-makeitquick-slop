// How hands hold the M4 and its parts, as data for createHands of the engine (format in engine/3d/grips.js). Metres and degrees, `at` and `turn` are in the coordinates of the part.
// Fingers were closed on the model by fitHand of the engine, nothing goes deeper than about 2 mm. To change a grip use the Objects view, Hands, its Copy gives a grip for this file
import { hands as glock, skins } from '../glock-19/grips.js';

// Index of the right hand: along the receiver, by the button of the magazine, until it goes to the trigger, then with it. The numbers are the way of the trigger in mm
const index = {
  off: [-5.4, -2.1, -1.8, 5.7, 0], by: 'trigger',
  poses: [[0, [5.8, 6.2, 3.9, -9.2, 0]], [4, [6.5, 7, 4.1, -9.2, 0]], [8, [5.6, 12.5, 7.5, -9.6, 0]]]
};

export const grips = [
  {
    id: 'pistol', name: 'Shooting grip', hand: 'right', part: 'grip', way: [0.05, -0.02, 0.03],
    at: [0.0276, -0.0828, 0.2689], turn: [-2.1, -7.8, -87.9],
    fingers: { thumb: [38, 40.9, 25.9, 25.4, -20], index, middle: [27.8, 50.2, 31.3, 5, 0], ring: [39.5, 40.1, 20.5, -7.1, 0], little: [32.2, 33.7, 18.4, -7.5, 0] }
  },
  {
    // Right in front of the magazine, so that the arm is bent. The handguard lies in the palm from below, the thumb is on the left cover and the fingers on the right one
    id: 'support', name: 'Hand under the handguard', hand: 'left', part: 'handguard_lower', way: [-0.05, -0.05, 0],
    at: [-0.0373, -0.0488, -0.0476], turn: [-3.6, -30.8, 175.8],
    fingers: { thumb: [27.6, -1.2, 13.5, 9.8, -17.9], index: [-16.7, 33.7, 17.1, -11, 0], middle: [18.5, 34.7, 22.9, -5.9, 0], ring: [47.5, 21.2, 11, -7.1, 0], little: [62.1, 16.5, 9.9, -6.4, 0] }
  },
  {
    id: 'magazine', name: 'Magazine', hand: 'left', part: 'magazine', way: [-0.05, -0.04, 0], show: ['magazine', 'receiver', 'grip'],
    at: [-0.0234, -0.1463, 0.0732], turn: [7.1, 15.6, 97.1],
    fingers: { thumb: [-24.9, 21, 11.3, -12.4, -4.3], index: [30.4, 84.5, 41.6, 9.9, 0], middle: [44.1, 38.6, 22.9, -3.8, 0], ring: [31.7, 42.6, 29.5, -7.9, 0], little: [10.8, 28.6, 16.4, -5.5, 0] }
  },
  {
    // Around the well of the magazine, the palm slaps the bolt catch
    id: 'bolt-catch', name: 'Bolt catch', hand: 'left', part: 'receiver', way: [-0.05, -0.02, 0.01],
    at: [-0.0275, -0.0728, 0.1086], turn: [0.1, 19.8, 104.3],
    fingers: { thumb: [-25, 33.7, 19, 0.4, -0.7], index: [35, 69.3, 35.2, 9.7, 0], middle: [42.6, 28.1, 13.7, -5.8, 0], ring: [32.8, 38.4, 23.8, -6.9, 0], little: [23.4, 36.6, 28.2, -10, 0] }
  },
  {
    // The index hooks the right end of the handle from the front, the thumb is behind it
    id: 'handle', name: 'Charging handle', hand: 'right', part: 'charging_handle', way: [0.06, 0.03, 0.02],
    at: [0.041, -0.0089, 0.28], turn: [5.1, -22.1, -69.3],
    fingers: { thumb: [0.5, 2.8, 9.1, -2.8, -0.8], index: [40.6, 63.3, 33.6, 12, 0], middle: [33.2, 34.5, 15.5, -6.1, 0], ring: [37.3, 44.1, 26, -5.2, 0], little: [40, 45.5, 25.4, -4, 0] }
  },
  {
    id: 'pouch', name: 'At the belt', hand: 'left', part: '', show: [],
    at: [-0.2, -0.52, -0.12], turn: [-55, -20, 10],
    fingers: { thumb: [5, 10, 10, 0, 0], index: [15, 25, 12, 0, 0], middle: [20, 30, 15, 0, 0], ring: [25, 32, 16, 0, 0], little: [28, 35, 18, 0, 0] }
  }
];

// The same arms and gloves as with the pistol. The eyes are over the sights, as far as `relief` in shooting.js
export const hands = { model: glock.model, skins, grips, right: 'pistol', left: 'support', wrist: [20, 24], eyes: [0, 0.066, 0.31] };

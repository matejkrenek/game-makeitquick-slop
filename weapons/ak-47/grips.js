// How hands hold the AK-47 and its parts, as data for createHands of the engine (format in engine/3d/grips.js). Metres and degrees, `at` and `turn` are in the coordinates of the part.
// Fingers were closed on the model by fitHand of the engine, nothing goes deeper than about 2 mm. To change a grip use the Objects view, Hands, its Copy gives a grip for this file
import { hands as glock, skins } from '../glock-19/grips.js';

// Index of the right hand: along the receiver until it goes to the trigger, then with it. The numbers are the way of the trigger in mm
const index = {
  off: [2.4, -2.3, -2, 5.6, 0], by: 'trigger',
  poses: [[0, [20.7, -1.3, 0.2, -12.4, 0]], [5, [21.7, -0.6, 0.3, -12.3, 0]], [10, [20.9, 5.1, 3.4, -12.2, 0]]]
};

export const grips = [
  {
    id: 'pistol', name: 'Shooting grip', hand: 'right', part: 'grip', way: [0.05, -0.02, 0.03],
    at: [0.0244, -0.0884, 0.2677], turn: [3.4, -12.3, -88.4],
    fingers: { thumb: [34.9, 24.8, 26.3, 20.9, -16.4], index, middle: [23.2, 35.1, 18.1, 6.3, 0], ring: [35.2, 45, 26.2, -4.2, 0], little: [33.1, 39.4, 21.8, -4.3, 0] }
  },
  {
    // Right in front of the magazine, so that the arm is bent. The wood lies in the palm from below, the forearm comes from the left and below, the thumb is on the left side and the fingers on the right one
    id: 'support', name: 'Hand under the handguard', hand: 'left', part: 'handguard_lower', way: [-0.05, -0.05, 0],
    at: [-0.0408, -0.0592, -0.0351], turn: [3.5, -37.3, 174.6],
    fingers: { thumb: [28.9, 5.9, 3.2, 9.2, -15.7], index: [-18.4, 29.6, 24.1, -9.4, 0], middle: [32.3, 44.8, 23.9, -8.3, 0], ring: [62.8, 11.2, 7, -8.7, 0], little: [76.3, 4.5, 7.2, -9.9, 0] }
  },
  {
    // The thumb lies at the catch behind the magazine. `latch`: 0 = beside it, 1 = presses it
    id: 'magazine', name: 'Magazine', hand: 'left', part: 'magazine', way: [-0.05, -0.04, 0], show: ['magazine', 'receiver', 'grip'],
    at: [-0.0161, -0.1589, 0.0387], turn: [29, 25.3, 101.6],
    fingers: { thumb: { by: 'latch', poses: [[0, [-25.3, -2.3, 20, -5.8, -3.6]], [1, [-23, 6, 38, -5.8, -3.6]]] }, index: [30.8, 85.3, 45.8, 10.1, 0], middle: [36, 40.6, 25, -2.5, 0], ring: [21.4, 38.7, 29.9, -7.7, 0], little: [14.9, 19.4, 10, -0.8, 0] }
  },
  {
    // The index hooks the handle from the front
    id: 'handle', name: 'Charging handle', hand: 'right', part: 'bolt_carrier', way: [0.06, 0.03, 0.02],
    at: [0.0563, -0.0257, 0.158], turn: [6.5, -16, -70.7],
    fingers: { thumb: [-9.8, -0.3, 16.8, -0.9, 1.3], index: [25, 53.8, 28.2, 11.1, 0], middle: [31.3, 42.8, 19.4, -3.9, 0], ring: [41.8, 52.4, 29.1, -4.5, 0], little: [46.5, 52.2, 28.3, -4.2, 0] }
  },
  {
    id: 'pouch', name: 'At the belt', hand: 'left', part: '', show: [],
    at: [-0.2, -0.52, -0.12], turn: [-55, -20, 10],
    fingers: { thumb: [5, 10, 10, 0, 0], index: [15, 25, 12, 0, 0], middle: [20, 30, 15, 0, 0], ring: [25, 32, 16, 0, 0], little: [28, 35, 18, 0, 0] }
  },
  glock.grips.find(g => g.id === 'muzzle-short')
];

// The same arms and gloves as with the pistol. The eyes are over the sights, as far as `relief` in shooting.js
export const hands = { model: glock.model, skins, grips, right: 'pistol', left: 'support', wrist: [20, 24], eyes: [0, 0.0457, 0.379] };

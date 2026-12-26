// How hands hold the MP5 and its parts, as data for createHands of the engine (format in engine/3d/grips.js). Metres and degrees, `at` and `turn` are in the coordinates of the part.
// Fingers were closed on the model by fitHand of the engine. To change a grip use the Objects view, Hands, its Copy gives a grip for this file
import { hands as glock, skins } from '../glock-19/grips.js';

// Index of the right hand: along the housing until it goes to the trigger, then with it. The numbers are the way of the trigger in mm
const index = {
  off: [0.6, 19.3, 11.6, 1.2, 0], by: 'trigger',
  poses: [[0, [-10, 28, 15.4, -10, 0]], [4, [-5, 35, 19.3, -10, 0]], [9, [-10, 35, 19.3, -10, 0]]]
};

export const grips = [
  {
    id: 'pistol', name: 'Shooting grip', hand: 'right', part: 'grip', way: [0.05, -0.02, 0.03],
    at: [0.0263, -0.1091, 0.2509], turn: [1.3, -8.6, -85.7],
    fingers: { thumb: [41, 35.1, 26.3, 22.2, -18.3], index, middle: [9.3, 16, 8.9, 7.1, 0], ring: [40.9, 36.4, 21.8, -7.1, 0], little: [30.6, 32.5, 18.6, -5.5, 0] }
  },
  {
    // Right in front of the magazine, so that the arm is bent. The handguard lies in the palm from below
    id: 'support', name: 'Hand under the handguard', hand: 'left', part: 'handguard', way: [-0.05, -0.05, 0],
    at: [-0.0387, -0.0543, -0.0134], turn: [3.8, -37.4, -179.3],
    fingers: { thumb: [22.6, 3.4, -2.5, 2.3, -15.6], index: [-13.8, 18.9, 18.4, -9.3, 0], middle: [22.7, 46, 30, -5.4, 0], ring: [55, 14.9, 8.4, -6.3, 0], little: [58.4, 25.7, 19.4, -8.9, 0] }
  },
  {
    // The thumb lies at the paddle behind the magazine. `latch`: 0 = beside it, 1 = pushes it
    id: 'magazine', name: 'Magazine', hand: 'left', part: 'magazine', way: [-0.05, -0.04, 0], show: ['magazine', 'receiver', 'grip', 'mag_catch'],
    at: [-0.0337, -0.1327, 0.0467], turn: [18, 2.3, 95.8],
    fingers: { thumb: { by: 'latch', poses: [[0, [-19.5, 2.3, 4.6, -11.7, -4.8]], [1, [-16.5, 11.3, 18.6, -11.7, -4.8]]] }, index: [40.6, 54.4, 29.2, 4.8, 0], middle: [57.5, 44.8, 26.3, -4.5, 0], ring: [49.9, 46.4, 25.8, -7.5, 0], little: [36.3, 37.6, 22.7, -4.5, 0] }
  },
  {
    // From the left with the thumb up, as the forearm comes from below: the fingers hook the knob from the front, the wrist stays straight
    id: 'handle', name: 'Cocking handle', hand: 'left', part: 'cocking_handle', way: [-0.05, 0, 0],
    at: [-0.0998, 0.0002, 0.0567], turn: [17.4, -23.2, 65.2],
    fingers: { thumb: [19.8, 25.9, 19, -6, 1], index: [73.1, 19, 7.5, 5.4, 0], middle: [67.1, 50.9, 25.6, -5.3, 0], ring: [51.6, 46.2, 26, -5.6, 0], little: [38.4, 30.8, 17.4, -7.5, 0] }
  },
  {
    // The open palm on the handle that hangs in its notch, the forearm comes from below. It holds nothing, so the handle leaves it alone
    id: 'handle-slap', name: 'Palm over the hung handle', hand: 'left', part: 'receiver', way: [-0.05, 0.05, 0], show: ['receiver'],
    at: [-0.0511, 0.0398, 0.0379], turn: [30, -27, 35],
    fingers: { thumb: [-5, 2, 4, -6, 0], index: [-10, 2.2, 1.7, 0, 0], middle: [-11.6, 2.2, 1.7, 0, 0], ring: [-10, 2.2, 1.7, 0, 0], little: [-8.4, 2.2, 1.7, 0, 0] }
  },
  {
    id: 'pouch', name: 'At the belt', hand: 'left', part: '', show: [],
    at: [-0.2, -0.52, -0.12], turn: [-55, -20, 10],
    fingers: { thumb: [5, 10, 10, 0, 0], index: [15, 25, 12, 0, 0], middle: [20, 30, 15, 0, 0], ring: [25, 32, 16, 0, 0], little: [28, 35, 18, 0, 0] }
  },
  // Held by what is on the muzzle, so the weapon behind does not matter
  ...glock.grips.filter(g => ['suppressor', 'muzzle-short'].includes(g.id))
];

// The same arms and gloves as with the pistol. The eyes are over the sights, as far as `relief` in shooting.js
export const hands = { model: glock.model, skins, grips, right: 'pistol', left: 'support', wrist: [20, 24], eyes: [0, 0.057, 0.4047] };

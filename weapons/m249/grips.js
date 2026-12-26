// How hands hold the M249 and its parts, as data for createHands of the engine (format in engine/3d/grips.js). Metres and degrees, `at` and `turn` are in the coordinates of the part.
// Fingers were closed on the model by fitHand of the engine, nothing goes deeper than about 2 mm. To change a grip use the Objects view, Hands, its Copy gives a grip for this file
import { hands as glock, skins } from '../glock-19/grips.js';

// Index of the right hand: along the receiver until it goes to the trigger, then with it. The numbers are the way of the trigger in mm
const index = {
  off: [2.4, -2.3, -2, 5.6, 0], by: 'trigger',
  poses: [[0, [18.5, 6.4, 1.2, -10.6, 0]], [3.5, [18.5, 8.6, 1.2, -10.6, 0]], [8, [18.5, 14.6, 4.4, -10.4, 0]]]
};

export const grips = [
  {
    id: 'pistol', name: 'Shooting grip', hand: 'right', part: 'grip', way: [0.05, -0.02, 0.03],
    at: [0.022, -0.1209, 0.2378], turn: [3.8, -10.9, -89.2],
    fingers: { thumb: [38.9, 46.3, 6.3, 22, -21.8], index, middle: [17.8, 31.7, 18.1, 6.3, 0], ring: [29.1, 39, 22.4, -6.4, 0], little: [28, 34, 18.5, -7.8, 0] }
  },
  {
    // Right in front of the box, so that the arm is bent. The folded bipod and the handguard lie in the palm, the thumb is on the left side and the fingers on the right one
    id: 'support', name: 'Hand under the handguard', hand: 'left', part: 'handguard', way: [-0.05, -0.05, 0],
    at: [-0.0288, -0.0993, -0.0605], turn: [-9.6, -32.6, -175.8],
    fingers: { thumb: [13.5, 16.3, 4.6, 16.3, -17.4], index: [14.5, 23.6, 14.3, -9, 0], middle: [34.4, 37.8, 12.3, -7.1, 0], ring: [54.5, 25.6, 5.1, -7.8, 0], little: [72.9, 16.7, 7.3, -8, 0] }
  },
  {
    // The box stands on the palm, the thumb is on its left side
    id: 'magazine', name: 'Box with the belt', hand: 'left', part: 'magazine', way: [-0.05, -0.05, 0], show: ['magazine', 'receiver', 'grip'],
    at: [-0.0956, -0.1665, 0.0956], turn: [-15.1, -37.8, 174.5],
    fingers: { thumb: [0, 21.1, 9.4, 15.5, -5.4], index: [32, 22.4, 9.3, -1.3, 0], middle: [21.1, 32.2, 16.1, -2.5, 0], ring: [22.3, 16.9, 13.7, -2.1, 0], little: [29.2, 8.6, 13.1, -1, 0] }
  },
  {
    // The fingers hook the handle from the front
    id: 'handle', name: 'Charging handle', hand: 'right', part: 'charging_handle', way: [0.06, 0.02, 0.02],
    at: [0.063, -0.031, 0.1085], turn: [-9, -5.1, -80.8],
    fingers: { thumb: [-17.4, -0.9, 43.8, 0.2, -5.8], index: [22.2, 55.3, 22, 14, 0], middle: [36, 44.1, 26.5, -4.2, 0], ring: [45, 48, 28, -7.6, 0], little: [52.2, 52.5, 34.6, -8.4, 0] }
  },
  {
    // From below and the left over the front of the cover, the thumb by its rail. It goes up with it, and the forearm comes from below all the way, so the wrist stays straight
    id: 'cover', name: 'Feed cover', hand: 'left', part: 'feed_cover', way: [-0.06, 0.02, 0], show: ['feed_cover', 'receiver'],
    at: [-0.0667, 0.0171, -0.1407], turn: [18.9, -33.8, 36.5],
    fingers: { thumb: [8.5, 37.8, 3.8, -3.9, -2.1], index: [66.3, 29.8, 16, 1, 0], middle: [36.3, 47.7, 28.5, -4.5, 0], ring: [22.8, 33.1, 17.9, -4.5, 0], little: [13.3, 30.8, 17.3, 4.3, 0] }
  },
  {
    // The end of the belt that hangs over the side of the box, in the hand from the left with the thumb up
    id: 'belt-end', name: 'Hanging end of the belt', hand: 'left', part: 'mag_round_01', way: [0, -0.04, 0], show: ['magazine', 'receiver'],
    at: [-0.0024, -0.073, 0.0764], turn: [14.2, 7.8, 169],
    fingers: { thumb: [20.1, 9.8, 6.2, -1.7, -0.1], index: [-7.9, 9.6, 6, -1, 0], middle: [5, 10.9, 5.8, -0.9, 0], ring: [7, 12.4, 7.1, 1, 0], little: [6, 12.1, 6.6, -0.9, 0] }
  },
  {
    // From above on the first rounds in the tray, the hand presses them down
    id: 'belt', name: 'Belt in the tray', hand: 'left', part: 'mag_round_01', way: [-0.04, 0.03, 0], show: ['magazine', 'receiver'],
    at: [-0.0901, -0.0263, 0.0843], turn: [26, -22, 35.3],
    fingers: { thumb: [-16.4, 15.3, 5.1, -1.5, -3.4], index: [23.8, 22.6, 12.7, 2.5, 0], middle: [7.3, 9.8, 5.9, -3.5, 0], ring: [4.7, 9.4, 5, -6.8, 0], little: [4.8, 9.7, 5.6, -4.2, 0] }
  },
  {
    id: 'pouch', name: 'At the belt', hand: 'left', part: '', show: [],
    at: [-0.2, -0.52, -0.12], turn: [-55, -20, 10],
    fingers: { thumb: [5, 10, 10, 0, 0], index: [15, 25, 12, 0, 0], middle: [20, 30, 15, 0, 0], ring: [25, 32, 16, 0, 0], little: [28, 35, 18, 0, 0] }
  }
];

// The same arms and gloves as with the pistol. The eyes are over the sights, as far as `relief` in shooting.js
export const hands = { model: glock.model, skins, grips, right: 'pistol', left: 'support', wrist: [20, 24], eyes: [0, 0.058, 0.307] };

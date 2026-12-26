// How hands hold the M79 and its parts, as data for createHands of the engine (format in engine/3d/grips.js). Metres and degrees, `at` and `turn` are in the coordinates of the part.
// Fingers were closed on the model by fitHand of the engine, nothing goes deeper than about 2 mm. To change a grip use the Objects view, Hands, its Copy gives a grip for this file
import { grips as pistols, hands as glock, skins } from '../glock-19/grips.js';

// Index of the right hand: along the receiver until it goes to the trigger, then with it. The numbers are the way of the trigger in mm
const index = {
  off: [1, 9, 5, -2, 0], by: 'trigger',
  poses: [[0, [25, 17.5, 8.4, -14.3, 0]], [8, [20, 32.5, 18.4, -15.5, 0]]]
};

export const grips = [
  {
    // Around the wrist of the stock. `latch` of the thumb: 0 = along the right side, 1 = on the lever on the top, which it pushes aside
    id: 'pistol', name: 'Shooting grip', hand: 'right', part: 'stock', way: [0.05, -0.02, 0.03], show: ['stock', 'receiver', 'trigger', 'trigger_guard', 'latch'],
    at: [0.0357, -0.0203, 0.175], turn: [-23.8, -12, -83],
    fingers: { thumb: { by: 'latch', poses: [[0, [-15.9, 27.2, -0.3, -22, -10.6]], [1, [-10.9, -1.5, -3.7, 3, -10.6]]] }, index, middle: [60.3, 23.5, 12.5, -6.1, 0], ring: [58.3, 15.6, 8.1, -4.9, 0], little: [76, 20.5, 12.5, -9.3, 0] }
  },
  {
    // The wood lies in the palm from below, the forearm comes from the left and below, the thumb along its left side. The hand goes with the barrel when it opens and closes
    id: 'support', name: 'Hand under the forend', hand: 'left', part: 'forend', way: [-0.05, -0.05, 0],
    at: [-0.0258, -0.0612, -0.0689], turn: [-12, -28.4, 178.4],
    fingers: { thumb: [10.8, 0.4, -2, 0.1, -16.9], index: [17, 22, 14.8, -19.6, 0], middle: [38, 23.1, 20.3, -6.5, 0], ring: [58.9, 18.9, 12.2, -4.8, 0], little: [75.9, 15.6, 9.8, -8.7, 0] }
  },
  {
    // Around the case from the left, the nose is free for the barrel
    id: 'grenade', name: 'Grenade', hand: 'left', part: 'loader', way: [-0.03, -0.03, 0.03], show: ['loader'],
    at: [-0.0158, -0.0651, 0.023], turn: [77.9, 61.5, 92.9],
    fingers: { thumb: [-4.4, 49.8, 25.2, -7.2, 4.2], index: [68.2, 26.8, 13.3, -7.8, 0], middle: [60.3, 26.8, 14, 4.5, 0], ring: [55.5, 23.5, 12.9, -0.8, 0], little: [60.2, 21.5, 12.1, -9.1, 0] }
  },
  {
    // The palm on its bottom, the forearm from the left, so that it goes past the receiver
    id: 'grenade-push', name: 'Palm behind the grenade', hand: 'left', part: 'loader', way: [-0.03, 0.01, 0.04], show: ['loader'],
    at: [-0.0323, -0.0463, 0.0333], turn: [73.3, -4, 25.6],
    fingers: { thumb: [4.9, 6.3, 4.6, 7.3, 0.3], index: [7.7, 14.9, 8.1, -0.3, 0], middle: [8.6, 16.7, 9.1, -0.2, 0], ring: [8.6, 16.9, 9.3, -0.8, 0], little: [8.9, 17.7, 9.8, -0.6, 0] }
  },
  ...pistols.filter(g => ['balance', 'pouch'].includes(g.id))
];

// The same arms and gloves as with the pistol. The eyes are over the notch, as far as `relief` in shooting.js
export const hands = { model: glock.model, skins, grips, right: 'pistol', left: 'support', wrist: [20, 40], eyes: [0, 0.047, 0.298] };

// How hands hold the pump shotgun, as data for createHands of the engine (format in engine/3d/grips.js). Metres and degrees, `at` and `turn` are in the coordinates of the part.
// Fingers were closed on the model by fitHand of the engine, nothing goes deeper than about 2 mm. To change a grip use the Objects view, Hands, its Copy gives a grip for this file
import { grips as pistols, hands as glock, skins } from '../glock-19/grips.js';

// Index of the right hand: along the receiver until it goes to the trigger, then with it. The numbers are the way of the trigger in mm
const index = {
  off: [-6, -1, -2, 6, 0], by: 'trigger',
  poses: [[0, [2.5, 13.8, 5.5, -14.5, 0]], [9, [6, 22, 10, -14.5, 0]]]
};
// While the shell goes in the hand stays under the port: fingers open and lie along the receiver, the thumb goes after the shell. The numbers are mm that are left to its place
const opens = (held, open) => ({ by: 'load', poses: [[30, open], [84, held]] });

export const grips = [
  {
    // Around the wrist of the stock, the thumb along the right side, so that it does not cover the bead
    id: 'pistol', name: 'Shooting grip', hand: 'right', part: 'stock', way: [0.05, -0.02, 0.03], show: ['stock', 'receiver', 'trigger', 'trigger_guard'],
    at: [0.0437, -0.0273, 0.2874], turn: [-17.7, -5.3, -76.4],
    fingers: { thumb: [-22.6, 26.4, 19.2, -27.8, -14.3], index, middle: [64.2, 27, 15.5, -4.8, 0], ring: [77.3, 27.2, 6.1, -5.4, 0], little: [82.3, 33.9, 12.8, -9.8, 0] }
  },
  {
    // The wood lies deep in the palm at its rear end, so that the arm is not stretched, all fingers are around it and the thumb along it. The hand goes with it when it pumps
    id: 'support', name: 'Hand under the forend', hand: 'left', part: 'forend', way: [-0.05, -0.05, 0],
    at: [-0.0368, -0.0665, -0.0758], turn: [-3.9, -36.5, -174.7],
    fingers: { thumb: [25.6, -3.1, -4.1, 0.7, -17.6], index: [-5.8, 27, 20.4, -13.3, 0], middle: [27.9, 36.3, 25.7, -7.3, 0], ring: [56.6, 12.6, 11.1, -7.7, 0], little: [72.1, 12, 4.9, -9.9, 0] }
  },
  {
    // Between the index and middle finger and the thumb, which pushes the brass
    id: 'shell', name: 'Shell for the tube', hand: 'left', part: 'load_hand', way: [-0.03, -0.06, 0.02], show: ['round_load'],
    at: [-0.0398, -0.059, 0.0632], turn: [3.2, -13.1, 150.9],
    fingers: {
      thumb: { by: 'load', poses: [[0, [36, -2, -8, 2, 3]], [30, [38, 0, -5, 5, 5]], [58, [37, 10, 2, 7, 5]], [84, [27.2, 33.5, 27.7, 10.3, 1.5]]] },
      index: opens([40, 15.3, 8.8, 1.6, 0], [26, 10, 6, 1, 0]), middle: opens([12.8, 41.7, 26.6, -5.4, 0], [14, 26, 16, -3, 0]),
      ring: opens([41.6, 48.5, 26.8, 2.7, 0], [30, 36, 20, 0, 0]), little: opens([40.6, 46.9, 25.1, -3.4, 0], [36, 42, 23, -3, 0])
    }
  },
  ...pistols.filter(g => ['balance', 'pouch', 'muzzle-short'].includes(g.id))
];

// The same arms and gloves as with the pistol. The eyes are over the bead, as far as `relief` in shooting.js. The straight stock needs a hand bent down in the wrist, as in reality, so that both elbows hang down
export const hands = { model: glock.model, skins, grips, right: 'pistol', left: 'support', wrist: [20, 40], eyes: [0, 0.0188, 0.42] };

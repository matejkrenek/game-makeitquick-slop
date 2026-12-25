// How hands hold the R8 revolver and its parts, as data for createHands of the engine (format in engine/3d/grips.js). Metres and degrees, `at` and `turn` are in the coordinates of the part.
// Fingers were closed on the model by fitHand of the engine, nothing goes deeper than about 2 mm. To change a grip use the Objects view, Hands, its Copy gives a grip for this file
import { hands as glock, skins } from '../glock-19/grips.js';

const shared = id => glock.grips.find(g => g.id === id);
// Index of the right hand: straight along the frame until it goes to the trigger, then with it all the long way. The numbers are the way of the trigger in mm
const index = {
  off: [-5, 1, 0.7, 8.1, 0], by: 'trigger',
  poses: [[0, [2.2, 35.6, 19.8, -12.2, 0]], [8.5, [2.3, 40, 22, -12.7, 0]], [14, [2.4, 42.9, 23.8, -13.4, 0]]]
};
// Fingers of the left hand under the frame, by how far the cylinder is out: they push it from the right side and the thumb waits for it on the left. The other way the thumb pushes it in
const withCrane = (shut, open) => ({ by: 'crane', poses: [[0, shut], [1, open]] });

// `latch` of the thumb: 0 = lies on the grip, 1 = pushes the latch of the cylinder, 2 = on the hammer, 3 = has pulled it back
export const grips = [
  {
    id: 'pistol', name: 'Shooting grip', hand: 'right', part: 'frame', way: [0.03, -0.02, 0.04],
    at: [0.0279, -0.067, 0.1313], turn: [-3.5, -8.8, -89.4],
    fingers: {
      thumb: { by: 'latch', poses: [[0, [10.6, 7.8, 15.3, 8.3, -25.6]], [1, [5.1, 2.9, 11.1, 5.3, -25.2]], [2, [-5.8, -2.1, -4.2, -4.1, -24.3]], [3, [-15.8, 6.2, 38, 5.1, -25]]] },
      index, middle: [48.7, 39.4, 23.4, -6.3, 0], ring: [46.9, 36.9, 20.3, -7.2, 0], little: [38.5, 29.3, 15.2, -4.4, 0]
    }
  },
  {
    id: 'support', name: 'Support hand', hand: 'left', part: 'frame', way: [-0.05, -0.03, 0], touch: ['pistol'],
    at: [-0.0415, -0.0741, 0.1169], turn: [-8, -0.6, 93.4],
    fingers: { thumb: [-23.4, 44.3, -2.6, -26.1, -9.3], index: [17.1, 29.5, 16.4, -19, 0], middle: [39.4, 36.6, 22, -2, 0], ring: [38.1, 30.7, 15.9, 1.5, 0], little: [34.2, 25, 12.8, 1.5, 0] }
  },
  {
    id: 'cylinder', name: 'Cylinder in the palm', hand: 'left', part: 'frame', way: [-0.05, -0.04, 0], touch: ['pistol'],
    at: [-0.0366, -0.0988, 0.0213], turn: [10.8, -44.4, 169.1],
    fingers: {
      thumb: withCrane([-6.4, 42.3, 4.3, 10, 4.3], [-24.8, 45.3, 20.4, 11.7, 9.1]), index: withCrane([38.8, 39.5, 21.9, 5, 0], [28.6, 59.1, 31.4, 0.8, 0]), middle: withCrane([55.8, 71.5, 47.4, -6.6, 0], [61.2, 67.9, 42.3, -1.6, 0]),
      ring: withCrane([50.9, 30.6, 8.5, -7.1, 0], [48.1, 36.3, 11.7, -5.3, 0]), little: withCrane([44.9, 32.9, 19.1, -7.5, 0], [44.4, 51.5, 31.5, -5.5, 0])
    }
  },
  {
    id: 'rod-thumb', name: 'Thumb on the ejector rod', hand: 'left', part: 'hand_rod', way: [-0.03, -0.03, 0], touch: ['pistol'],
    at: [-0.0407, -0.0805, 0.0133], turn: [-2, -47.3, 177.1],
    fingers: { thumb: [-24.4, 35.1, 5.4, -5.8, 12.7], index: [40, 34.3, 17.4, -0.9, 0], middle: [72.8, 37.1, 21.1, -4.2, 0], ring: [64, 23.1, 8, -3.1, 0], little: [57.7, 24.7, 14.2, -8.2, 0] }
  },
  {
    id: 'loader', name: 'Speedloader', hand: 'left', part: 'loader', way: [-0.02, -0.02, 0.02], show: ['loader'], touch: ['pistol'],
    at: [-0.1139, -0.0164, 0.0545], turn: [15, -33, 60.1],
    fingers: { thumb: [17.7, -2, -4.3, -17.7, 0.9], index: [19.6, 26.4, 15.4, 12.5, 0], middle: [65.7, 30.6, 21, -7.3, 0], ring: [51.3, 34.2, 13, -4.9, 0], little: [50.5, 41.3, 20.2, -5.9, 0] }
  },
  shared('balance'), shared('pouch')
];

// The same arms and gloves as with the Glock. The eyes are over the sights, as far as `relief` in shooting.js
export const hands = { model: glock.model, skins, grips, right: 'pistol', left: 'support', wrist: [20, 24], eyes: [0, 0.01705, 0.4298] };

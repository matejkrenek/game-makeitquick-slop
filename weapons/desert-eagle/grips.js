// How hands hold the Desert Eagle and its parts, as data for createHands of the engine (format in engine/3d/grips.js). Metres and degrees, `at` and `turn` are in the coordinates of the part.
// Fingers were closed on the model by fitHand of the engine, nothing goes deeper than about 2 mm. To change a grip use the Objects view, Hands, its Copy gives a grip for this file
import { hands as glock, skins } from '../glock-19/grips.js';

// Index of the right hand: straight along the frame until it goes to the trigger, then with it. The numbers are the way of the trigger in mm
const index = {
  off: [2.4, -2.5, -2.6, -3.5, 0], by: 'trigger',
  poses: [[0, [6.8, 7, 3.9, -14.4, 0]], [9, [3.3, 14.5, 7, -15.2, 0]]]
};

// The left hand pulls the slide by the thumb and index finger
const pinch = {
  hand: 'left', part: 'slide', touch: ['pistol'],
  at: [-0.0469, 0.115, 0.0831], turn: [-27.2, -71.1, -51.8],
  fingers: { thumb: [-7, -2, -3.9, 5.8, -4.8], index: [15.8, 30.4, 16.7, 17.6, 0], middle: [50.4, 44.3, 25.1, -3.6, 0], ring: [53.1, 47.5, 25.6, -6.6, 0], little: [55.5, 52.1, 30.2, -5.1, 0] }
};

// `latch` of the thumb: 0 = lies along the frame, 1 = presses the magazine catch
export const grips = [
  {
    id: 'pistol', name: 'Shooting grip', hand: 'right', part: 'frame', way: [0.03, -0.02, 0.04],
    at: [0.0293, -0.0795, 0.156], turn: [6.8, -10.9, -86.7],
    fingers: { thumb: { by: 'latch', poses: [[0, [38.3, 10.5, 27.3, 17.2, -20.7]], [1, [40.5, 9.5, 1.3, 14.9, -27.3]]] }, index, middle: [9.7, 27.8, 14.7, -6.8, 0], ring: [18.5, 27.7, 17.8, 0.5, 0], little: [12.9, 20.1, 9.3, 9.5, 0] }
  },
  {
    id: 'support', name: 'Support hand', hand: 'left', part: 'frame', way: [-0.05, -0.03, 0], touch: ['pistol'],
    at: [-0.0469, -0.0885, 0.1232], turn: [-2.5, -1.9, 91.8],
    fingers: { thumb: [-16.7, 21.4, -1, -23.9, -13.8], index: [23.2, 19.2, 10.9, -21.1, 0], middle: [29.5, 40.4, 25.3, -0.9, 0], ring: [37, 29.9, 15.4, 2.1, 0], little: [29.3, 25.4, 13.4, 9.3, 0] }
  },
  {
    id: 'slide', name: 'Slide from above', hand: 'left', part: 'slide', way: [-0.05, 0.06, 0.02], touch: ['pistol'],
    at: [-0.0804, 0.0451, 0.0659], turn: [6.1, -71.5, -3.7],
    fingers: { thumb: [-14.6, 50.7, -5.2, 18, -26.2], index: [48.5, 34.4, 18.7, 19.1, 0], middle: [34.5, 51.2, 29.9, -4.6, 0], ring: [26.8, 42.9, 24.4, -4.9, 0], little: [19.1, 38.5, 20.2, 8.8, 0] }
  },
  { id: 'slide-pinch', name: 'Slide by thumb and index', way: [-0.05, 0.04, 0.03], ...pinch },
  { id: 'slide-pinch-around', name: 'Slide by thumb and index, from under the grip', way: [-0.18, 0.03, 0.04], ...pinch },   // the same, only the hand comes a longer way around the weapon
  {
    id: 'slide-ready', name: 'Fingers open behind the slide', hand: 'left', part: 'slide', way: [-0.02, 0.02, 0.02], touch: ['pistol'],   // between two pulls
    at: [-0.0589, 0.135, 0.1231], turn: [-27.2, -71.1, -51.8],
    fingers: { thumb: [-12, -2, -4, 5.8, -4.8], index: [6, 20, 10, 14, 0], middle: [40, 36, 20, -3.6, 0], ring: [44, 40, 22, -6.6, 0], little: [47, 45, 26, -5.1, 0] }
  },
  {
    id: 'magazine', name: 'Magazine', hand: 'left', part: 'magazine', way: [-0.03, -0.04, 0], show: ['magazine'],
    at: [-0.0353, -0.1386, 0.0587], turn: [20, 3.4, 105.2],
    fingers: { thumb: [-0.4, 2.6, 38.5, -28.3, 10.1], index: [6.6, 65.4, 35.2, 18.7, 0], middle: [51.5, 39.4, 22.9, -4.1, 0], ring: [47.6, 32.6, 18.1, -6.9, 0], little: [52.6, 30.5, 16.3, -6.9, 0] }
  },
  {
    id: 'magazine-push', name: 'Palm under the magazine', hand: 'left', part: 'magazine', way: [-0.02, -0.03, 0], show: ['frame', 'grips', 'magazine'], touch: ['pistol'],
    at: [-0.021, -0.1737, 0.0529], turn: [19.9, -24.6, 178.4],
    fingers: { thumb: [-5, 5, 5, -10, 0], index: [10, 18, 9.9, 3, 0], middle: [15.6, 21.3, 11.5, 0, 0], ring: [17.1, 23.5, 12.9, 0, 0], little: [18.8, 25.1, 13.9, -3, 0] }
  },
  {
    id: 'pouch', name: 'At the belt', hand: 'left', part: '', show: [],
    at: [-0.2, -0.52, -0.12], turn: [-55, -20, 10],
    fingers: { thumb: [5, 10, 10, 0, 0], index: [15, 25, 12, 0, 0], middle: [20, 30, 15, 0, 0], ring: [25, 32, 16, 0, 0], little: [28, 35, 18, 0, 0] }
  }
];

// The same arms and gloves as with the Glock. The eyes are over the sights, as far as `relief` in shooting.js
export const hands = { model: glock.model, skins, grips, right: 'pistol', left: 'support', wrist: [20, 24], eyes: [0, 0.0196, 0.488] };

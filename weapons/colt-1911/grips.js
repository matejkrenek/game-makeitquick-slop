// How hands hold the Colt 1911, as data for createHands of the engine (format in engine/3d/grips.js). Metres and degrees, `at` and `turn` are in the coordinates of the part.
// They started as the grips of the Glock and were settled on this model by fitHand of the engine: the grip is narrower and lower under the barrel, the trigger further back
import { hands as glock } from '../glock-19/grips.js';

// Index of the right hand: straight along the frame until it goes to the trigger, then with it. The numbers are the way of the trigger in mm. `latch` of the thumb: 1 = presses the magazine catch
export const grips = [
  {
    id: 'pistol', name: 'Shooting grip', hand: 'right', part: 'frame', way: [0.03, -0.02, 0.04],
    at: [-0.0109, -0.0805, 0.1423], turn: [6.9, -35.2, -78.3],
    fingers: { thumb: { by: 'latch', poses: [[0, [19.2, -1.9, -4.5, 1.8, -25.5]], [0.55, [24.8, 0.9, -5.2, 8.7, -27.6]], [1, [30.3, 3.6, -5.9, 3.5, -29.7]]] }, index: { off: [24.9, 15.1, 8.4, -9.8, 0], by: 'trigger', poses: [[0, [25.9, 4.9, -2.3, 4.4, 0]], [1.8, [25.6, 5.6, -2, 4.5, 0]], [4, [22.4, 12.5, -2.3, 5.8, 0]]] }, middle: [34.8, 38.5, 22.3, -6, 0], ring: [37.6, 34.5, 20.2, -1.6, 0], little: [30.7, 32.2, 18.8, 4.4, 0] }
  },
  {
    id: 'support', name: 'Support hand', hand: 'left', part: 'frame', way: [-0.05, -0.03, 0], touch: ['pistol'],
    at: [-0.0563, -0.0859, 0.1127], turn: [-3.7, -10.4, 99.6],
    fingers: { thumb: [-0.3, 15.8, -4, -30.3, -17], index: [2.5, 38.3, 21.1, -15.7, 0], middle: [44.1, 26.4, 15.3, -3.2, 0], ring: [45.2, 17.9, 8.8, -7.2, 0], little: [49.1, 10.2, 4.5, 5.1, 0] }
  },
  {
    id: 'slide', name: 'Slide from above', hand: 'left', part: 'slide', way: [-0.05, 0.06, 0.02], touch: ['pistol'],
    at: [-0.0786, 0.0374, 0.0659], turn: [-2.6, -87.3, -8.1],
    fingers: { thumb: [-16.8, 26.1, 33.3, 16.2, -1.7], index: [54.5, 54.4, 32.9, 19.5, 0], middle: [28.6, 61.8, 35.1, -2.3, 0], ring: [20.6, 55.4, 32.2, -5.8, 0], little: [21.1, 47.8, 27.8, 9, 0] }
  },
  {
    id: 'slide-ready', name: 'Hand behind the slide', hand: 'left', part: 'slide', way: [-0.03, 0.03, 0.03], touch: ['pistol'],   // open, between two pulls
    at: [-0.0719, 0.0459, 0.0942], turn: [11, -66, -14],
    fingers: { thumb: [3, 36, 28, 10, 0], index: [32, 36, 36, 16, 0], middle: [22, 50, 34, 0, 0], ring: [14, 46, 32, -6, 0], little: [10, 34, 24, 2, 0] }
  },
  {
    id: 'slide-front', name: 'Front of the slide', hand: 'left', part: 'slide', way: [-0.05, 0.06, -0.02], touch: ['pistol'],   // leaves the ejection port in sight
    at: [-0.0776, 0.0407, -0.0663], turn: [3, -83, -14.3],
    fingers: { thumb: [17.6, 31, 13.1, 24.2, -5.9], index: [37.3, 53.4, 31.7, 19.6, 0], middle: [33.7, 64.1, 36, -0.5, 0], ring: [25.8, 59.6, 33.9, -6.2, 0], little: [20.4, 52.6, 29.9, 8.4, 0] }
  },
  {
    id: 'magazine', name: 'Magazine', hand: 'left', part: 'magazine', way: [-0.03, -0.04, 0], show: ['magazine'],
    at: [-0.0367, -0.1202, 0.0617], turn: [24.3, 1.3, 106.4],
    fingers: { thumb: [-0.3, 4.2, 39.4, -28.7, 7.5], index: [-2.7, 59.7, 32.9, 20.1, 0], middle: [48.8, 42.8, 24.5, -2.3, 0], ring: [54.7, 41.7, 24.9, -7.1, 0], little: [57.7, 32.2, 16.8, -8.5, 0] }
  },
  {
    id: 'magazine-push', name: 'Palm under the magazine', hand: 'left', part: 'magazine', way: [-0.02, -0.03, 0], show: ['frame', 'magazine'], touch: ['pistol'],
    at: [-0.0201, -0.158, 0.0447], turn: [19.9, -23.4, -178.9],
    fingers: { thumb: [-5, 5, 5, -10, 0], index: [10, 18, 10, 3, 0], middle: [14.9, 21, 11.3, 0, 0], ring: [17, 23.6, 13, 0, 0], little: [19.1, 25.3, 14, -3, 0] }
  },
  glock.grips.find(g => g.id === 'pouch')
];
export const hands = { ...glock, grips, eyes: [0, 0.0148, 0.4655] };

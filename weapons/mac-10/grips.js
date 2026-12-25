// How hands hold the MAC-10, as data for createHands of the engine (format in engine/3d/grips.js). Metres and degrees, `at` and `turn` are in the coordinates of the part.
// They started as the grips of the Colt and were settled on this model by fitHand of the engine. The magazine goes through the grip, so it is as thick as a wrist and the fingers only just get around it
import { hands as glock } from '../glock-19/grips.js';

const support = {
  hand: 'left', part: 'lower_receiver', touch: ['pistol'],
  at: [-0.0571, -0.0995, 0.0861], turn: [1.4, -13.5, 92.9],
  fingers: { thumb: [-10.2, 31.6, -2, -31.2, -14.8], index: [-9.4, 35.3, 19, -16.1, 0], middle: [50, 29.6, 17, -5.8, 0], ring: [55.6, 16.5, 8.3, -7.7, 0], little: [52.8, 8.7, 2.6, -4.7, 0] }
};

// Index of the right hand: straight under the receiver until it goes to the trigger, then with it. The numbers are the way of the trigger in mm
export const grips = [
  {
    id: 'pistol', name: 'Shooting grip', hand: 'right', part: 'lower_receiver', way: [0.03, -0.02, 0.04],
    at: [0.0175, -0.1208, 0.1322], turn: [21.2, -17.5, -92.6],
    fingers: { thumb: [22.8, 2.8, 8.1, 1.5, -21.2], index: { off: [1.8, -3.7, -3.9, -7.5, 0], by: 'trigger', poses: [[0, [8.9, 10.9, 1.4, -15.5, 0]], [3.5, [8.7, 11.7, 2.5, -16.1, 0]], [8, [8.3, 13.1, 3.5, -16, 0]]] }, middle: [16.8, 21.5, 11.1, -2.9, 0], ring: [17.4, 34.7, 25.2, 0.8, 0], little: [8.9, 26.9, 17.3, 8.4, 0] }
  },
  { id: 'support', name: 'Support hand', way: [-0.05, -0.03, 0], ...support },
  { id: 'support-near', name: 'Support hand, only the thumb came from elsewhere', way: [0, 0, 0], ...support },
  {
    // Two fingers hook the front of the knob and the thumb closes behind it, so the hand goes over the receiver from the left
    id: 'knob', name: 'Cocking knob', hand: 'left', part: 'bolt', way: [-0.05, 0.05, -0.01], show: ['bolt'],
    at: [-0.0808, 0.1035, -0.0059], turn: [-9.8, -65.2, -2.3],
    fingers: { thumb: [-16.6, 48, 32.9, 2.6, -25.4], index: [45.4, 53, 33.4, 19.1, 0], middle: [19.4, 33.1, 15.4, -5.2, 0], ring: [0.6, 34.5, 16.6, -3.1, 0], little: [-0.6, 52.9, 33.6, 6.7, 0] }
  },
  {
    // What of it is seen under the grip, so the hand can take it while it is in the weapon
    id: 'magazine', name: 'Magazine', hand: 'left', part: 'magazine', way: [-0.03, -0.04, 0], show: ['magazine'],
    at: [-0.043, -0.2126, 0.074], turn: [15.3, -3.6, 92.6],
    fingers: { thumb: [-23.1, 1.9, 48, -30.1, 14.2], index: [13.8, 45.2, 25.4, 18.2, 0], middle: [41.2, 46.4, 23.6, -3.2, 0], ring: [36.8, 47.3, 27.4, -5.5, 0], little: [39.1, 39, 16.9, -4.9, 0] }
  },
  {
    id: 'magazine-point', name: 'Magazine, index finger along its front', hand: 'left', part: 'magazine', way: [-0.03, -0.04, 0], show: ['magazine'],
    at: [-0.043, -0.2126, 0.074], turn: [15.3, -3.6, 92.6],
    fingers: { thumb: [-24.2, 2.4, 48, -30, 14.5], index: [18.7, 40.5, 21.7, 14.6, 0], middle: [41.2, 46.4, 23.6, -3.2, 0], ring: [36.8, 47.3, 27.4, -5.5, 0], little: [39.1, 39, 16.9, -4.9, 0] }
  },
  {
    id: 'magazine-push', name: 'Palm under the magazine', hand: 'left', part: 'magazine', way: [-0.05, -0.06, 0.01], show: ['lower_receiver', 'magazine'],
    at: [-0.0199, -0.259, 0.0371], turn: [23.6, -24.1, 178.8],
    fingers: { thumb: [-5, 4.9, 4.9, -10, 0], index: [10, 18, 9.9, 3, 0], middle: [14.6, 20.6, 11.1, 0, 0], ring: [17, 23.7, 12.9, 0, 0], little: [19.4, 25.5, 14, -3, 0] }
  },
  // Held in the air or by what is on the muzzle, so the weapon behind does not matter
  ...['suppressor', 'muzzle-short', 'balance', 'pouch'].map(id => glock.grips.find(g => g.id === id))
];
export const hands = { ...glock, grips, eyes: [0, 0.041, 0.466] };

// Holds that only taking a pistol apart needs, on top of those in weapons/glock-19/grips.js. The same format, made by fitHand of the engine on the model.
// Parts `hand_left` and `hand_right` are empty places on the table where a hand rests, see hands.js. `tap` = how far the finger is lifted from the table, `catch` = how firmly the slide lock is held
import { hands as ofGlock } from '../weapons/glock-19/grips.js';
import { hands as ofColt } from '../weapons/colt-1911/grips.js';

const glock = id => ofGlock.grips.find(g => g.id === id);
const fingers = (...list) => Object.fromEntries(['thumb', 'index', 'middle', 'ring', 'little'].map((f, i) => [f, list[i]]));
const lifted = (by, down, up) => ({ by, poses: [[0, down], [1, down.map((x, i) => x + (up[i] ?? 0))]] });

export const grips = [
  {
    id: 'over-slide', name: 'Over the slide, thumb behind the frame', hand: 'right', part: 'slide', way: [0.03, 0.05, 0.02], touch: ['strip-catch'],
    at: [0.0476, 0.0745, 0.0941], turn: [-20.7, 46.6, 27.8],
    fingers: fingers([1.8, 5.5, -3.6, 1, 0.6], [11.4, 46.4, 21.3, 7.3, 0], [14.2, 24.8, 16.2, 1.1, 0], [66, 43.6, 30.9, -7.9, 0], [24.5, 21.8, 18.6, 9.7, 0])
  },
  {
    id: 'strip-catch', name: 'Slide lock by thumb and index', hand: 'left', part: 'slide_lock', way: [-0.03, -0.05, 0.02], touch: ['over-slide'],
    at: [0.017, -0.1096, 0.0141], turn: [35.8, -25.4, 166.7],
    fingers: fingers(lifted('catch', [-26, 26, 24, 5.4, -1.1], [5.8, 6.4, 5.4]), lifted('catch', [62, 24, 11, -20.4, 0], [7.7, 4.3, 2.6]), [61.3, 58.6, 31.5, -0.1, 0], [46.9, 49, 26, -2.9, 0], [49.3, 51.6, 28.7, 0.8, 0])
  },
  {
    id: 'spring-pinch', name: 'Recoil spring by its end', hand: 'right', part: 'recoil_rod', way: [0.03, 0.05, 0.02], show: ['slide', 'recoil_rod', 'recoil_spring', 'barrel'],
    at: [-0.102, -0.0406, -0.0742], turn: [-20.5, -100.8, 173],
    fingers: fingers([22, 5.8, -4, -10.7, 9.3], [54.3, 10.7, 3.4, -1.2, 0], [36.1, 40, 22.5, -2.3, 0], [35.1, 40.2, 21.2, -4, 0], [38.7, 43.2, 24, -3.6, 0])
  },
  {
    id: 'barrel-pinch', name: 'Barrel by its lug', hand: 'right', part: 'barrel', way: [0.03, 0.05, 0.02], show: ['slide', 'barrel'],
    at: [-0.1004, -0.0326, -0.0505], turn: [-16.8, -103.3, 175.6],
    fingers: fingers([25.4, -1.7, -4.3, -11.2, 13.4], [59.6, -0.6, -1.7, -9.6, 0], [36.3, 38, 22.3, -2.3, 0], [35.4, 36.4, 19.4, -5.7, 0], [35.3, 36.7, 19.7, -4, 0])
  },
  {
    id: 'rest-right', name: 'On the table', hand: 'right', part: 'hand_right', way: [0.02, 0.05, 0.01], show: [],
    at: [0.005, 0.0247, 0.0738], turn: [6.9, 1, -8.5],
    fingers: fingers([-21.3, -1.2, 2.8, 13.6, -0.9], lifted('tap', [1.1, 11.6, 6.3, 7.7, 0], [-16, 6, 4]), lifted('tap2', [-5.5, 17, 9.4, 0.5, 0], [-14, 6, 4]), lifted('tap3', [-8, 15.4, 8.3, -5.1, 0], [-13, 6, 4]), lifted('tap4', [-11.5, 11.7, 6.4, -9.4, 0], [-12, 6, 4]))
  },
  {
    id: 'rest-left', name: 'On the table', hand: 'left', part: 'hand_left', way: [-0.02, 0.05, 0.01], show: [],
    at: [0.0008, 0.0251, 0.0735], turn: [6.3, 0.3, 8.7],
    fingers: fingers([-20.7, -2, 1.8, 13.8, -0.9], [-1.4, 13.6, 7.2, 8.3, 0], [-5.2, 14.8, 8.2, 0.6, 0], [-7.8, 13.2, 7.7, -5.3, 0], [-12, 10, 6.1, -9.3, 0])
  }
];
// How far wrists bend over the table, degrees: to the palm or back, and to the sides
export const wrists = { right: [30, 24], left: [32, 26] };

// The recoil spring of the Colt 1911 with its guide, the bushing, the barrel by its muzzle and the slide stop. `poke` = the trigger finger on the end of its pin
const fill = (at, turn, by) => ({ ...glock('magazine-fill'), at, turn, fingers: Object.fromEntries(Object.entries(glock('magazine-fill').fingers).map(([f, { by: name, poses }]) => [f, { by: name, poses: by[f] ? poses.map(([n, p]) => [n, p.map((x, i) => x + by[f][i] - poses[0][1][i])]) : poses }])) });
const slideOff = (at, turn, ...list) => ({ ...glock('slide-off'), at, turn, fingers: fingers(...list) });
export const colt = [
  glock('round'),
  fill([0.0291, -0.0624, 0.1006], [10.2, -3.5, -86.7], { index: [-11.8, 62.1, 34.2, -20, 0], middle: [5.2, 67.5, 37.8, -5.9, 0], ring: [2.4, 60.7, 33.8, -3.3, 0], little: [-9.8, 47, 24.2, 9.1, 0] }),
  slideOff([-0.0447, 0.0488, 0.064], [-2.9, -52.2, -8.7], [5.4, 47.8, 47.3, -30.4, 5.8], [73.2, 35.6, 18.4, -12.2, 0], [54.9, 47.9, 33.4, -2, 0], [32.7, 48.9, 27, -7.6, 0], [51, 44.6, 23.6, -10.2, 0]),
  {
    id: 'spring-pinch', name: 'Recoil spring by its guide', hand: 'right', part: 'recoil_guide', way: [0.03, 0.05, 0.02], show: ['slide', 'recoil_guide', 'recoil_spring', 'barrel'],
    at: [-0.0967, -0.0269, -0.0897], turn: [-26.6, -103.9, 168.5],
    fingers: fingers([19.3, 5.7, -3, -12.4, 12.2], [60.7, 3.2, -0.6, 2.4, 0], [37.5, 31.6, 19.8, -5, 0], [34.8, 32.4, 19.6, -3.5, 0], [35, 33.3, 18.9, -7.3, 0])
  },
  {
    id: 'bushing-pinch', name: 'Barrel bushing', hand: 'right', part: 'bushing', way: [0.03, 0.03, -0.03], show: ['slide', 'bushing'],
    at: [-0.0378, 0.0095, -0.2396], turn: [-24, -130.9, 147.6],
    fingers: fingers([8.9, 13.6, -6.6, -4.9, -6.1], [29.9, 35.9, 12.7, -8.5, 0], [34.4, 18.5, 7.4, -4.4, 0], [30.8, 26.4, 2.4, -7.4, 0], [23.3, 46.3, 26, -4, 0])
  },
  {
    id: 'barrel-pull', name: 'Barrel by its muzzle', hand: 'right', part: 'barrel', way: [0.03, 0.03, -0.03], show: ['slide', 'barrel'],
    at: [-0.0682, 0.0163, -0.2057], turn: [-13.2, -110.2, 131.5],
    fingers: fingers([15.4, 5.6, -5.4, -6.9, 6.8], [45.4, 17.2, 8, 5.9, 0], [47, 50.3, 30.4, -4.5, 0], [44.4, 35.4, 16.3, -2, 0], [45.6, 35.7, 22.9, -2.9, 0])
  },
  {
    id: 'stop-pinch', name: 'Slide stop by thumb and index', hand: 'left', part: 'slide_stop', way: [-0.04, 0.03, 0], show: ['frame', 'slide', 'slide_stop'], touch: ['pistol'],
    at: [-0.0942, -0.0011, 0.0871], turn: [11.4, -13.9, 57.1],
    fingers: fingers([23.2, 19, 21.4, -16.8, 10.4], [59.4, 39.2, 20, 5.9, 0], [30.6, 59.1, 38, -4.9, 0], [35.6, 45.3, 17.5, -5.6, 0], [42.1, 46.9, 20.6, 1.7, 0])
  },
  (({ fingers, ...rest }) => ({ ...rest, id: 'pistol-poke', name: 'Shooting grip, index on the pin of the slide stop', way: [0, 0, 0], fingers: { ...fingers, index: { by: 'poke', poses: [[0, fingers.index.off], [1, [20, -10, -5.5, 17, 0]]] } } }))(ofColt.grips.find(g => g.id === 'pistol'))
];
// The Desert Eagle: its barrel lock from below, the thumb on the button and the index on the lever, and its barrel from above
export const deagle = [
  glock('round'),
  fill([0.0301, -0.0615, 0.1], [10.1, -3.5, -86.9], { index: [-13.2, 60.3, 33.6, -20, 0], middle: [5.6, 63.5, 35.3, -5.3, 0], ring: [2.2, 57.9, 32.6, -3.3, 0], little: [-11.2, 46.2, 23.9, 9.2, 0] }),
  slideOff([-0.0464, 0.055, 0.0533], [-6, -49.1, -9], [7.3, 36.5, 39.6, -31.6, 7.3], [68.6, 29.9, 14.2, -13, 0], [42.6, 51.4, 32, -0.9, 0], [36.8, 72.9, 41.9, -7.7, 0], [69.6, 44.3, 15.6, -10.3, 0]),
  {
    id: 'strip-catch', name: 'Barrel lock from below', hand: 'left', part: 'frame', way: [-0.03, -0.05, 0.02], touch: ['pistol'],
    at: [0.0089, -0.1137, 0.0112], turn: [37.1, -30.4, 161.5],
    fingers: fingers(lifted('catch', [-21, 27, 14, 8.5, -7.9], [5, 5.8, 4.8]), lifted('catch', [59, 18, 10, -20.3, 0], [8.4, 4.5, 2.8]), [53.2, 62.1, 33.7, -4.9, 0], [41.7, 49.3, 26.1, 0.2, 0], [46.9, 51.6, 29.1, -4, 0])
  },
  {
    id: 'barrel-off', name: 'Barrel from above', hand: 'left', part: 'barrel', way: [-0.03, 0.05, 0], show: ['frame', 'slide', 'barrel'], touch: ['pistol'],
    at: [-0.0344, 0.0567, -0.0743], turn: [-15.1, -44.1, -8.9],
    fingers: fingers([-2.5, 46, 46.1, -30.1, 11.9], [70.5, 24.9, 13.5, -10.6, 0], [39.2, 56.3, 30.9, -2.6, 0], [38.7, 56, 32.4, -7.2, 0], [53.4, 50.7, 26.1, -9.1, 0])
  },
  {
    id: 'spring-pinch', name: 'Recoil springs by their rear end', hand: 'right', part: 'recoil_rods', way: [0.03, 0.05, 0.02], show: ['slide', 'recoil_rods', 'recoil_springs'],
    at: [-0.0994, -0.0381, -0.0837], turn: [-22, -104.3, 171.7],
    fingers: fingers([16.4, 8.8, -2.1, -13, 11.4], [53.5, 6, 3.6, -0.5, 0], [35.9, 38.1, 21.3, -3.8, 0], [34.4, 41, 22.2, -4.7, 0], [35.9, 40.4, 22.6, -5.4, 0])
  }
];

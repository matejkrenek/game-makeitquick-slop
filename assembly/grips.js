// Holds that only taking a pistol apart needs, on top of those in weapons/glock-19/grips.js. The same format, made by fitHand of the engine on the model.
// Parts `hand_left` and `hand_right` are empty places on the table where a hand rests, see hands.js. `tap` = how far the finger is lifted from the table, `catch` = how firmly the slide lock is held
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

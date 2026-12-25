// How the left hand holds each foregrip, from the zero of its model: metres, degrees, fingers as in weapons/glock-19/grips.js. Made on the AK-47, on the SVD and the SSG 10 the glove goes into the grip by 1.5 mm at most. Only data, runs in Node
export const HOLDS = {
  vertical: {
    at: [-0.0567, -0.058, 0.0704], turn: [5.4, -14, 91],
    fingers: { thumb: [40, 29.9, 43.8, 12, -17.2], index: [33.9, 49.1, 26.4, -11.2, 0], middle: [41.1, 55.4, 26.2, -5.6, 0], ring: [34.3, 52.6, 27.3, -4.5, 0], little: [9.6, 44.2, 24.7, 0.6, 0] }
  },
  stubby: {
    at: [-0.0569, -0.061, 0.0707], turn: [5.9, -13, 85.7],
    fingers: { thumb: [40.7, 27.1, 39.2, 12.2, -20.2], index: [36.8, 47.9, 27.1, -10.8, 0], middle: [41.2, 51.8, 29.8, -5.1, 0], ring: [33.5, 49.9, 27.2, -5.4, 0], little: [28.3, 48.6, 26.3, -1.4, 0] }
  },
  angled: {
    at: [-0.0339, -0.0823, 0.0892], turn: [7.5, -27.1, 169.7],
    fingers: { thumb: [33.3, -3.4, -5.2, 7.3, -7.7], index: [-10.8, -2.2, 5, -6.9, 0], middle: [30.3, 36.7, 20.6, -5.8, 0], ring: [54.5, 31.8, 17.2, -3.5, 0], little: [64.7, 41.1, 23.7, -1.5, 0] }
  }
};

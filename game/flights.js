// Flights of the camera behind the main menu, see flyover.js: the maps, one after another in this order, and how it goes through them. No three.js here, runs in Node too.
//   eye = places it goes through, look = where it looks meanwhile, both [x, y, z] in metres, as many of them as one likes. fov in degrees, 44 unless said
// What is worth seeing belongs to the right half, the menu is on the left. It is slow and never turns quickly: many people feel sick from a restless picture. tools/tests/flights.test.js looks after that. That nothing stands in the way has to be seen
export const SPEED = 0.62;   // m/s
export const ORDER = ['hospital', 'tower', 'sawmill', 'port', 'rooftop', 'mall'];   // what is shown, always from the first one and then around again. Others below have their flights ready for when they are wanted
export const FLOOR = 7;      // floors of the hospital and of the skyscraper are other ones for every number, their flights are for this one
export const FLIGHTS = {
  hospital: [
    { eye: [[-15.8, 1.6, 5.1], [-11.5, 1.55, 5.05], [-7.2, 1.6, 5]], look: [[-2, 1.45, 5.1], [2, 1.45, 5.1], [7, 1.45, 5.1]], fov: 50 },
    { eye: [[-6, 1.7, 7.6], [-2.6, 1.65, 7.7], [0.8, 1.6, 7.9]], look: [[1.2, 1.25, 14], [2, 1.25, 14.5], [3, 1.3, 15]], fov: 50 }
  ],
  tower: [
    { eye: [[17, 1.7, -16], [13.2, 1.65, -16.1], [9.4, 1.6, -16.1]], look: [[4, 1.3, -14.5], [0, 1.35, -14.5], [-4, 1.4, -14.5]], fov: 56 },
    { eye: [[-22.6, 1.7, -12], [-22.9, 1.7, -9], [-23, 1.65, -6.2]], look: [[-18.8, 1.25, 2.4], [-19, 1.25, 5.4], [-19.2, 1.25, 8.4]], fov: 56 }
  ],
  sand: [
    { eye: [[2.6, 1.8, 9.2], [-0.4, 1.7, 6.6], [-0.5, 1.9, 2.6]], look: [[-0.5, 1.5, 3], [-0.3, 1.4, 0], [2, 1.6, -5]] },
    { eye: [[-11, 3.2, -1.6], [-6, 3, -0.8]], look: [[-3, 1.2, 1], [3, 1.4, 0]] }
  ],
  christmas: [
    { eye: [[0.5, 1.3, 5.2], [3.2, 1.6, 3.4], [4.6, 1.9, 0.4]], look: [[-1.6, 2, 0], [-1.2, 2.1, 0.8], [0, 2.2, 1.6]] },
    { eye: [[-9.6, 1.6, 2.6], [-6.4, 1.9, 0.4]], look: [[-4, 1.8, -7], [0.5, 2.1, -7]] }
  ],
  garage: [
    { eye: [[-11.5, 1.3, 0.4], [-5.5, 1.2, 3.6], [0.5, 1.2, 4.2]], look: [[-4, 1, 6], [2, 1, 6], [6, 1, 7.5]] },
    { eye: [[6, 0.8, -3.4], [0, 1, -3.7]], look: [[-1, 0.9, -7], [-7, 0.9, -7.8]] }
  ],
  sawmill: [
    { eye: [[-15, 1.9, -0.6], [-10, 1.7, 1], [-4.5, 1.7, 1.9]], look: [[-6, 1.5, 0.6], [0, 1.4, 0.5], [3, 1.5, -2]] },
    { eye: [[3, 3.2, 9.5], [-4.5, 2.6, 9.2]], look: [[-8, 1.5, 14], [-14, 1.5, 12]] }
  ],
  port: [
    { eye: [[-23, 1.3, 2], [-15, 1.6, 0.6]], look: [[-14, 1.6, -2], [-4, 1.8, -2]] },
    { eye: [[2.4, 4.5, -1], [8, 4, -1.5]], look: [[14, 2, -8], [20, 2, -7]] }
  ],
  hotel: [
    { eye: [[-5.2, 1.5, 5.6], [-1, 1.7, 4.8], [2.8, 1.9, 4.4]], look: [[-0.5, 1.6, -2], [-0.6, 1.7, -2], [-1.5, 1.8, -3]] },
    { eye: [[-15.2, 1.6, 12.6], [-15.2, 1.8, 6]], look: [[-21, 0.9, 6], [-22, 1, 2]] }
  ],
  rooftop: [
    { eye: [[-14.2, 1.5, -2.6], [-11.2, 1.8, -2.4], [-8.6, 2, -2]], look: [[-3, 2, 0], [0, 2, -1], [2, 2, -1.5]] },
    { eye: [[11.5, 3.2, 4], [12, 3.4, -1]], look: [[2, 2, -4], [0, 2.5, -6]] }
  ],
  mall: [
    { eye: [[-14.5, 1.5, 0.5], [-9, 1.7, -0.4], [-4.8, 1.8, -0.2]], look: [[-6, 1.8, -5], [0, 1.9, -6], [3, 2, -7]] },
    { eye: [[-3, 4.9, -5.9], [3, 5, -5.9]], look: [[5, 2.5, 3], [11, 2.5, 3]] }
  ],
  park: [
    { eye: [[-8, 1.3, 3.6], [-8.2, 1.5, 0.4], [-8.4, 1.6, -3]], look: [[-12.6, 1.2, 1], [-12.6, 1.3, 1.4], [-12.6, 1.4, 1]] },
    { eye: [[14.2, 1.8, 3], [9, 2.2, 2.6], [4.6, 2.4, 2.8]], look: [[6, 1.6, -1], [0, 2, -1], [-5, 1.8, 0]] }
  ]
};

// A smooth line through all of the places, k = 0 to 1
function along(list, k, to) {
  const n = list.length - 1, i = Math.min(n - 1, Math.floor(k * n)), t = k * n - i, b = list[i], c = list[i + 1];
  for (let d = 0; d < 3; d++) {
    const a = list[i - 1]?.[d] ?? 2 * b[d] - c[d], e = list[i + 2]?.[d] ?? 2 * c[d] - b[d];
    to[d] = b[d] + t * ((c[d] - a) / 2 + t * (a - 2.5 * b[d] + 2 * c[d] - e / 2 + t * (1.5 * (b[d] - c[d]) + (e - a) / 2)));
  }
  return to;
}
const STEPS = 200;
// const path = pathOf(flight); path.at(seconds, eye, look) fills both arrays, always equally fast. path.lasts = seconds
export function pathOf({ eye, look }) {
  const far = [0];
  for (let i = 1, a = along(eye, 0, []); i <= STEPS; i++) { const b = along(eye, i / STEPS, []); far.push(far[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); a = b; }
  const lasts = far[STEPS] / SPEED;
  return {
    lasts,
    at(time, to, at) {
      const s = Math.max(0, Math.min(1, time / lasts)) * far[STEPS];
      let i = 1;
      while (i < STEPS && far[i] < s) i++;
      const k = (i - 1 + (s - far[i - 1]) / (far[i] - far[i - 1])) / STEPS;
      along(eye, k, to); along(look, k, at);
    }
  };
}

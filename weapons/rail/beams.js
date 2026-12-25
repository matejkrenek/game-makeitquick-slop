// What the laser and the light do. Only numbers, runs in Node. How they shine is described at the top of 3d/beams.js of the engine
export const BEAMS = {
  laser: { id: 'laser', name: 'Green laser', kind: 'laser', from: 'laser_front', lens: 'laser_lens', colour: '#18ff3a' },
  light: { id: 'light', name: 'Weapon light', kind: 'light', from: 'light_front', lens: 'light_lens', colour: '#eaf3ff', power: 60, angle: 0.36 }
};
// Eyes in the cone of a light see nothing for a moment: far = m from which it does nothing, wide = rad from the middle of the cone. For the opponent on the computer, a player sees the glare
export const DAZZLE = { far: 14, wide: 0.3 };
const { hypot, max, min } = Math;
// How much a light at `at` that goes `way` dazzles somebody whose eyes are at `eyes` and look along `look`, all [x, y, z]: 0 = not at all, 1 = fully
export function dazzled(at, way, eyes, look) {
  const to = eyes.map((v, i) => v - at[i]), far = hypot(...to), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  if (far > DAZZLE.far || far < 1e-3) return 0;
  const aside = Math.acos(max(-1, min(1, dot(to, way) / far))), sees = -dot(to, look) / far;
  if (aside > DAZZLE.wide || sees < 0.5) return 0;
  return min(1, 1.6 * (1 - aside / DAZZLE.wide)) * min(1, 2 * (1 - far / DAZZLE.far)) * min(1, (sees - 0.5) * 3);
}

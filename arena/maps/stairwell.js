// What the stairs behind a gate of the hospital (hospital-stairs.js) and of the skyscraper (tower/stairs.js) share. What stops people there is `stepsOf` in gate.js
import { ROOM } from './gate.js';

const HALF = ROOM.wide / 2;
// Another skin `out` m outside of the inner faces, over the corners: without it the moon shines in along them as thin lines
export function coat(kit, { front, high, out }) {
  const D = ROOM.deep, t = 0.04, o = { edge: 0 }, tall = high + out + 0.5, x = HALF + out + t / 2;
  for (const s of [-1, 1]) kit.box('dark', t, tall, D + 2 * out, [s * x, -0.4, front - D / 2], o);
  kit.box('dark', 2 * x, tall, t, [0, -0.4, front - D - out - t / 2], o);
  kit.box('dark', 2 * x, t, D + 2 * out + 2 * t, [0, high + out + 0.1, front - D / 2], o);
}

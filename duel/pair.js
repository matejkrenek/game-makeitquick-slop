// Where both fighters stand side by side after a match, and the camera in front of them. Only arithmetic, runs in Node.
// show = the place of the fighter in the menu of the map (maps/), walls = boxes { min, max }. Gives { left, right, back, eye, look, fov }, left and right = [x, z] as they are in the picture, back = with `three` the place of one more behind them, in the gap between the two
import { free, sees } from '../engine/3d/cameraman.js';

const APART = 0.5, NEAR = 0.34, AWAY = 3.1, FOV = 40, { sin, cos, atan2, PI } = Math;   // m from the middle to each of them, m a body needs, m of the camera
const BACK = [0.75, 0.6, 0.45];   // m behind the two
const stands = (walls, x, z) => !walls.some(({ min: a, max: b }) => b.y > 0.15 && a.y < 1.8 && x > a.x - NEAR && x < b.x + NEAR && z > a.z - NEAR && z < b.z + NEAR);
export function pairOf({ show, walls, three = false }) {
  const [X, Z] = show.at, toward = atan2(show.eye[0] - X, show.eye[2] - Z);   // from the fighter to the camera of the menu
  let best = null;
  for (let r = 0; r <= 2.01; r += 0.4) for (let i = 0; i < (r ? 8 : 1); i++) {
    const x = X + r * sin(i * PI / 4), z = Z + r * cos(i * PI / 4);
    for (let k = 0; k < 16; k++) {
      const a = toward + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * PI / 8, w = [sin(a), 0, cos(a)], side = [cos(a), -sin(a)], left = [x - side[0] * APART, z - side[1] * APART], right = [x + side[0] * APART, z + side[1] * APART];
      if (!stands(walls, ...left) || !stands(walls, ...right)) continue;
      const far = free(walls, [x, 1.15, z], w, AWAY, 0.2);
      if (far < 1.9) continue;
      const eye = [x + w[0] * far, 1.2, z + w[2] * far], seen = [left, right].every(([u, v]) => [0.4, 1.2, 1.7].every(y => sees(walls, eye, [u, y, v])));
      const score = far - r * 0.35 - Math.ceil(k / 2) * 0.12 - (seen ? 0 : 4), k3 = three ? BACK.find(d => stands(walls, x - w[0] * d, z - w[2] * d) && sees(walls, eye, [x - w[0] * d, 1.6, z - w[2] * d])) : 0;
      if (k3 === undefined) continue;
      if (!best || score > best.score) best = { score, left, right, back: k3 ? [x - w[0] * k3, z - w[2] * k3] : null, eye, look: [x, 0.98, z], fov: FOV * Math.min(1.35, AWAY / far) };
    }
  }
  if (best) return best;
  if (three) return { ...pairOf({ show, walls }), back: [X - sin(toward) * BACK[2], Z - cos(toward) * BACK[2]] };
  const side = [cos(toward), -sin(toward)];
  return { left: [X - side[0] * APART, Z - side[1] * APART], right: [X + side[0] * APART, Z + side[1] * APART], back: null, eye: show.eye, look: [X, 0.98, Z], fov: FOV * 1.2 };
}

// Where both fighters stand side by side after a match, and the camera in front of them. Only arithmetic, runs in Node.
// show = the place of the fighter in the menu of the map (maps/), walls = boxes { min, max }. Gives { left, right, back, eye, look, fov }, left and right = [x, z] as they are in the picture, back = places of the others behind them: with 3 `fighters` one in the gap between the two, with 4 one behind the right and one behind the left, with 5 one in the gap too
import { free, sees } from '../engine/3d/cameraman.js';

const BESIDE = 0.5, NEAR = 0.34, AWAY = 3.1, FOV = 40, { sin, cos, atan2, PI } = Math;   // m from the middle to each of them, m a body needs, m of the camera
const BACK = [0.75, 0.6, 0.45], CLOSER = 0.42, OUT = 0.98;   // m behind the two; with four m from the middle to the two in front and to those behind
const ROUND = 9;   // m: walls further from the place are not in anybody's way
const stands = (walls, x, z) => !walls.some(({ min: a, max: b }) => b.y > 0.15 && a.y < 1.8 && x > a.x - NEAR && x < b.x + NEAR && z > a.z - NEAR && z < b.z + NEAR);
const behind = (fighters, [x, z], w, side, d) => (fighters < 3 ? [] : fighters < 4 ? [0] : [OUT, -OUT, 0].slice(0, fighters - 2)).map(o => [x - w[0] * d + side[0] * o, z - w[2] * d + side[1] * o]);
export function pairOf({ show, walls: all, fighters = 2 }) {
  const APART = fighters > 3 ? CLOSER : BESIDE;
  const [X, Z] = show.at, toward = atan2(show.eye[0] - X, show.eye[2] - Z);   // from the fighter to the camera of the menu
  const walls = all.filter(({ min: a, max: b }) => a.x < X + ROUND && b.x > X - ROUND && a.z < Z + ROUND && b.z > Z - ROUND);
  let best = null;
  for (let r = 0; r <= 2.01; r += 0.4) for (let i = 0; i < (r ? 8 : 1); i++) {
    const x = X + r * sin(i * PI / 4), z = Z + r * cos(i * PI / 4);
    for (let k = 0; k < 16; k++) {
      const a = toward + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * PI / 8, w = [sin(a), 0, cos(a)], side = [cos(a), -sin(a)], left = [x - side[0] * APART, z - side[1] * APART], right = [x + side[0] * APART, z + side[1] * APART];
      if (!stands(walls, ...left) || !stands(walls, ...right)) continue;
      const far = free(walls, [x, 1.15, z], w, AWAY, 0.2);
      if (far < 1.9) continue;
      const eye = [x + w[0] * far, 1.2, z + w[2] * far], seen = [left, right].every(([u, v]) => [0.4, 1.2, 1.7].every(y => sees(walls, eye, [u, y, v])));
      const score = far - r * 0.35 - Math.ceil(k / 2) * 0.12 - (seen ? 0 : 4), back = BACK.map(d => behind(fighters, [x, z], w, side, d)).find(all => all.every(([u, v]) => stands(walls, u, v) && sees(walls, eye, [u, 1.6, v])));
      if (!back) continue;
      if (!best || score > best.score) best = { score, left, right, back, eye, look: [x, 0.98, z], fov: FOV * Math.min(1.35, AWAY / far) };
    }
  }
  if (best) return best;
  const side = [cos(toward), -sin(toward)];
  return { left: [X - side[0] * APART, Z - side[1] * APART], right: [X + side[0] * APART, Z + side[1] * APART], back: behind(fighters, [X, Z], [sin(toward), 0, cos(toward)], side, BACK[2]), eye: show.eye, look: [X, 0.98, Z], fov: FOV * 1.2 };
}

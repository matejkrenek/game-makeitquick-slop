// Pushing somebody away with the arms: the open left palm, the left elbow when he is right at the chest, or a long weapon across the body in both hands.
//   const shove = createShove(stage, () => gun);
//   every frame, before the weapon: shove.update(now)   now = { kind, t: s since it began } or null. shove.on until the hands hold the weapon as usual
//   shove.stop() lets it be at once
// Only what the hands do. When it lands and what it does to the other one is in the table of strikes, the times below are made for `lands` there
import { Object3D } from 'three';
import { palm as PALM, fist as FIST } from '../weapons/glock-19/grips.js';

const { min, max } = Math, RAD = Math.PI / 180;

// A smooth way through [[t, x, y, ...], ...] that never goes past its points
export function way(points) {
  const n = points[0].length - 1, last = points.length - 1, d = points.map((_, i) => i < last ? points[i + 1][0] - points[i][0] : 1);
  const slope = points.map((p, i) => Array.from({ length: n }, (_, j) => {
    if (!i || i === last) return 0;
    const l = (p[j + 1] - points[i - 1][j + 1]) / d[i - 1], r = (points[i + 1][j + 1] - p[j + 1]) / d[i];
    return l * r <= 0 ? 0 : 2 * l * r / (l + r);
  }));
  return t => {
    t = max(points[0][0], min(points[last][0], t));
    let i = 0;
    while (i < last - 1 && points[i + 1][0] < t) i++;
    const h = d[i], k = (t - points[i][0]) / h, k2 = k * k, k3 = k2 * k;
    return Array.from({ length: n }, (_, j) => points[i][j + 1] * (2 * k3 - 3 * k2 + 1) + points[i + 1][j + 1] * (3 * k2 - 2 * k3) + h * (slope[i][j] * (k3 - 2 * k2 + k) + slope[i + 1][j] * (k3 - k2)));
  };
}

// hand = the left wrist from the eyes: [s, right, up, back in metres, then turned up, left and rolled in degrees], seen = the same as others see it, whose arms start at real shoulders,
// thing = the weapon on top of its usual place: [s, right, up, back, then up, left, roll in radians], grip = the shape of the hand, back = s when it goes back to the weapon,
// low = how much lower others see the weapon, m: right before the eyes of the player it has to be higher than the chest it pushes,
// wrist = how far it bends, degrees, elbow = where it points, for those who are seen
export const SHOVES = {
  palm: {
    lands: 0.17, time: 0.6, grip: PALM, back: 0.36, wrist: [75, 30], elbow: [-0.7, -0.8, 0.1],
    hand: way([[0, -0.13, -0.17, -0.27, 40, -10, 20], [0.08, -0.15, -0.15, -0.23, 62, -14, 16], [0.17, -0.035, -0.075, -0.53, 78, -6, 8], [0.23, -0.025, -0.065, -0.55, 82, -4, 6], [0.36, -0.09, -0.12, -0.38, 55, -8, 14], [0.6, -0.12, -0.17, -0.3, 40, -10, 20]]),
    seen: way([[0, -0.15, -0.3, -0.26, 40, -10, 20], [0.08, -0.17, -0.27, -0.17, 62, -14, 16], [0.17, -0.05, -0.2, -0.6, 78, -6, 8], [0.23, -0.04, -0.19, -0.63, 82, -4, 6], [0.36, -0.1, -0.25, -0.4, 55, -8, 14], [0.6, -0.14, -0.3, -0.3, 40, -10, 20]]),
    thing: way([[0, 0, 0, 0, 0, 0, 0], [0.08, 0.03, -0.02, 0.06, 0.12, 0.06, -0.08], [0.17, 0.05, -0.035, 0.12, 0.3, 0.12, -0.22], [0.3, 0.045, -0.03, 0.1, 0.26, 0.1, -0.18], [0.52, 0, 0, 0, 0, 0, 0]])
  },
  elbow: {
    lands: 0.16, time: 0.58, grip: FIST, back: 0.33, wrist: [30, 24], elbow: [-0.7, 0.15, -1],
    hand: way([[0, -0.15, -0.14, -0.28, 10, -30, 10], [0.07, -0.1, -0.07, -0.25, 5, -75, 10], [0.16, 0.115, -0.035, -0.23, -6, -152, -10], [0.21, 0.13, -0.035, -0.22, -6, -162, -12], [0.35, 0, -0.1, -0.26, 0, -90, 4], [0.58, -0.13, -0.16, -0.3, 10, -30, 10]]),
    seen: way([[0, -0.18, -0.28, -0.28, 10, -30, 10], [0.07, -0.17, -0.22, -0.2, 5, -70, 10], [0.16, 0.04, -0.21, -0.16, -4, -130, -6], [0.21, 0.07, -0.21, -0.14, -4, -140, -8], [0.35, -0.06, -0.25, -0.22, 0, -80, 4], [0.58, -0.15, -0.3, -0.3, 10, -30, 10]]),
    thing: way([[0, 0, 0, 0, 0, 0, 0], [0.07, 0.03, -0.03, 0.05, 0.1, -0.08, -0.06], [0.16, 0.06, -0.06, 0.13, 0.28, -0.2, -0.2], [0.3, 0.05, -0.05, 0.1, 0.22, -0.14, -0.15], [0.5, 0, 0, 0, 0, 0, 0]])
  },
  bar: {
    lands: 0.18, time: 0.6, low: 0.14,
    thing: way([[0, 0, 0, 0, 0, 0, 0], [0.09, -0.02, 0.02, 0.15, 0.25, 0.75, 0.15], [0.18, -0.06, 0.05, -0.12, 0.32, 1.05, 0.2], [0.24, -0.06, 0.05, -0.14, 0.32, 1.05, 0.2], [0.4, -0.02, 0.01, 0.02, 0.12, 0.4, 0.06], [0.6, 0, 0, 0, 0, 0, 0]])
  }
};

export function createShove(stage, gunOf) {
  const { person } = stage, node = new Object3D();
  node.rotation.order = 'YXZ';
  person.hand.add(node);
  let kind = null, gun = null, held = false, was = null, end = 0;
  function free() {
    if (was) { Object.assign(gun.hands.arms.left, was); was = null; }
    if (held && gun.hands.gripOf('left')?.startsWith('shove')) gun.hands.hold('left', 'support', { time: 0.22, free: true });
    held = false;
  }
  const shove = {
    get on() { return !!kind; },
    stop() { if (!kind) return; free(); person.shift(null); kind = null; },
    update(now) {
      if (now && !SHOVES[now.kind]) now = null;
      if (!now) { shove.stop(); return; }
      const how = SHOVES[now.kind], { t } = now;
      if (kind !== now.kind || t < end) {
        shove.stop();
        kind = now.kind; gun = gunOf();
        if (how.hand) {
          const { hands } = gun, arm = hands.arms.left;
          hands.add(how.grip); gun.instead.shove = node;
          was = { wrist: arm.wrist };
          arm.wrist = how.wrist;
          if (stage.outside) { was.elbow = arm.elbow; arm.elbow = arm.elbow.clone().set(...how.elbow); }
          place(how, t);
          hands.hold('left', how.grip.id, { time: 0.09, free: true });
          held = true;
        }
      }
      end = t;
      if (held) { place(how, t); if (t >= how.back) free(); }
      const [x, y, z, up, left, roll] = how.thing(t), low = stage.outside ? how.low ?? 0 : 0;
      person.shift({ at: [x, y - low * Math.abs(left), z], turn: [up, left, roll], time: 0.045 });
      if (t >= how.time) shove.stop();
    }
  };
  // From the eyes, as the weapon in the hand
  function place(how, t) {
    const [x, y, z, up, left, roll] = (stage.outside ? how.seen : how.hand)(t);
    node.position.set(x, y, z); node.rotation.set(up * RAD, left * RAD, roll * RAD);
  }
  return shove;
}

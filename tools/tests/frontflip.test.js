// The front flip, 3d/moves/frontflip.js of the engine: how it turns, and that the posture never jumps while it is in the air
import test from 'node:test';
import assert from 'node:assert/strict';
import { kinds, turned } from '../../engine/3d/moves/frontflip.js';
import { clearPose, createPose } from '../../engine/3d/moves/pose.js';

const [flip] = kinds, DT = 1 / 60, FLIES = 2 * flip.leap / 9.81;
const b = { sides: [['R', 1], ['L', -1]], over: 0, size: { upper: 0.43, lower: 0.42, ankle: 0.075, thigh: 0.09, drop: 0 }, hips: { x: 0, y: 0.9, z: 0 } };

test('it goes around once, always ahead, and curled up more than twice as quickly as straight', () => {
  assert.equal(turned(0), 0); assert.ok(Math.abs(turned(1) - 1) < 1e-9);
  const pace = u => (turned(u + 0.01) - turned(u)) / 0.01;
  for (let u = 0; u < 0.99; u += 0.01) assert.ok(pace(u) > 0.3, `${u}`);
  assert.ok(pace(0.45) > 2.2 * pace(0) && pace(0.45) > 1.8 * pace(0.95));
  assert.ok(turned(0.84) > 0.88, 'nearly around before the legs reach for the ground');
});
test('the knees come to the chest and nothing jumps in the air, however it varies', () => {
  for (const vary of [[0, 0, 0], [1, 1, 1], [-1, -1, -1]]) for (const jumped of [true, false]) {
    let was = null, high = 0;
    for (let t = DT; t < FLIES; t += DT) {
      const p = clearPose(createPose()); for (const [s, o] of b.sides) p[s].x = o * 0.13;
      b.over = Math.max(0, flip.leap * t - 4.905 * t * t);
      flip.pose(p, b, { t: jumped ? t : t + flip.off, air: t, left: FLIES - t, u: t / FLIES, off: true, landed: -1, vary, side: 1, speed: 5, yaw: 0, x: 0, z: -1 });
      high = Math.max(high, p.R.y);
      const now = [p.pelvis.pitch, p.chest.pitch, p.head.pitch, p.hands.y, p.hands.z, p.hands.pitch, p.R.x, p.R.y, p.R.z, p.L.x, p.L.y, p.L.z];
      assert.ok(now.every(Number.isFinite));
      if (was) now.forEach((x, i) => assert.ok(Math.abs(x - was[i]) < 0.31, `${i} at ${t}: ${was[i]} to ${x}`));
      was = now;
    }
    assert.ok(high > 0.5, `${high}`);
  }
});

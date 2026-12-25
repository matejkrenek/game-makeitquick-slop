// Flips as others see them, 3d/moves/acrobat.js of the engine: room for the arms in a curled up body, a landing by the whole body, and nothing of it for the player
import test from 'node:test';
import assert from 'node:assert/strict';
import { clearPose, createPose } from '../../engine/3d/moves/pose.js';
import { STUNTS, startStunt } from '../../engine/3d/stunts.js';

const SIDES = [['R', 1], ['L', -1]], SIZE = { upper: 0.43, lower: 0.42, ankle: 0.075, thigh: 0.09, drop: 0 }, FLIPS = Object.values(STUNTS).filter(k => k.of === 'flip');
const poseOf = (kind, own, state) => {
  const p = clearPose(createPose()); p.R.x = 0.13; p.L.x = -0.13;
  kind.pose(p, { own, aim: 0, over: 0.7, sides: SIDES, size: SIZE, hips: { x: 0, y: 0.92, z: 0 } }, Object.assign(startStunt(kind, { x: kind.way === 'aside' ? 1 : 0, speed: 2.6 }), { off: true }, state));
  return p;
};
const curled = { t: 0.55, air: 0.35, left: 0.35, u: 0.48 }, down = landed => ({ t: 0.9, air: 0.7, left: 0, u: 1, landed });

test('curled up the weapon is at the chest and the thighs leave room for the arms', () => {
  for (const kind of FLIPS) {
    const out = poseOf(kind, false, curled), own = poseOf(kind, true, curled);
    assert.ok(out.hands.z > 0.15 && out.hands.y > -0.02, `${kind.id} ${out.hands.y} ${out.hands.z}`);
    for (const [s, o] of SIDES) assert.ok((out[s].x - own[s].x) * o > 0.01, `${kind.id} ${s}`);
    assert.ok(out.chest.pitch > own.chest.pitch + 0.1, kind.id);
  }
});
test('the trunk, the head and the arms take part in the landing, and it begins without a jerk', () => {
  for (const kind of FLIPS) {
    const at = t => poseOf(kind, false, down(t)), own = t => poseOf(kind, true, down(t)), part = (f, t) => f(at(t)) - f(own(t));
    for (const f of [p => p.chest.pitch, p => p.pelvis.pitch, p => p.head.pitch, p => p.hands.y]) {
      assert.ok(part(f, 0.12) < -0.01, `${kind.id} ${f} ${part(f, 0.12)}`);
      assert.ok(Math.abs(part(f, 0.004)) < 0.01, `${kind.id} ${f}`);
    }
  }
});
test('a side flip out of a stand ends on two feet apart, to both sides', () => {
  const kind = STUNTS['flip-side'];
  for (const side of [1, -1]) { const p = poseOf(kind, false, { ...down(0.29), side, x: side }); assert.ok(Math.abs(p.R.x - p.L.x) > 0.45, `${side} ${p.R.x} ${p.L.x}`); assert.ok(p.R.x > p.L.x); }
});

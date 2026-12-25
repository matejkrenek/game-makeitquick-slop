// The crouch of the fighter: on the right knee when he stands, off it when he goes, see 3d/moves/crouch.js of the engine
import assert from 'node:assert/strict';
import test from 'node:test';
import { crouch } from '../../engine/3d/moves/crouch.js';
import { createPose, mixPose } from '../../engine/3d/moves/pose.js';

const DT = 1 / 60;
// go(seconds, speed, crouch) moves him on and gives the pose he is in, each(pose, before) after every frame
function fighter(own = false) {
  const move = crouch(), b = { dt: DT, time: 0, sides: [['R', 1], ['L', -1]], speed: 0, gx: 0, gz: -1, phase: 0, long: 0.5, moving: 0, skip: 0, crouch: 0, kneel: 0, pitch: 0, aim: 0, spin: 0, own, vx: 0, vz: 0, gust: { x: 0, z: 0 }, hips: { x: 0, y: 0.5, z: 0.4 }, feet: { R: { x: 0.1, y: 0.1, z: 0.6 }, L: { x: -0.1, y: 0.1, z: -0.1 } }, size: { thigh: 0.09, drop: -0.05 } };
  let pose = createPose();
  return { b, go(seconds, speed, low, each = () => {}) {
    for (let t = 0; t < seconds; t += DT) {
      b.vx = b.gx * b.speed; b.vz = b.gz * b.speed; b.time += DT; b.speed += (speed - b.speed) * 0.15; b.moving += (Math.min(1, b.speed) - b.moving) * 0.13; b.crouch += (low - b.crouch) * 0.15; b.phase += b.speed * DT / b.long * Math.PI;
      const next = createPose(), full = createPose(), k = move.weight(b);
      if (k > 0) { move.pose(full, b); mixPose(next, full, k); }
      each(next, pose); pose = next;
    }
    return pose;
  } };
}

test('who stops in a crouch is on the right knee, who goes is off it at once', () => {
  const one = fighter(), still = one.go(1.5, 0, 1);
  assert.ok(one.b.kneel > 0.95 && still.R.z - still.L.z > 0.6 && still.R.down === 1 && still.L.down === 1);
  const going = one.go(0.5, 1, 1);
  assert.equal(one.b.kneel, 0);
  assert.ok(going.chest.pitch < still.chest.pitch - 0.3, 'he bows, so that his hips are higher');
  one.go(1, 0, 1); assert.ok(one.b.kneel > 0.95);
});
test('the trunk never jumps on the way down, up, off and back', () => {
  const one = fighter(), each = (now, was) => { for (const part of ['pelvis', 'chest']) for (const k of ['pitch', 'yaw', 'roll']) assert.ok(Math.abs(now[part][k] - was[part][k]) < 0.1, `${part} ${k} ${was[part][k]} to ${now[part][k]}`); };
  one.go(0.3, 0, 0);
  for (const [speed, low] of [[0, 1], [0, 0], [0, 1], [1, 1], [0, 1], [1, 1]]) one.go(0.7, speed, low, each);
});
test('there is always a foot that carries', () => {
  const one = fighter();
  one.go(1, 0, 1);
  one.go(3, 1, 1, p => assert.ok(p.R.down > 0.5 || p.L.down > 0.5));
});
test('the whole body works in a crouch, not only the legs', () => {
  const range = (one, seconds, speed, of) => { let low = Infinity, high = -Infinity; one.go(seconds, speed, 1, p => { low = Math.min(low, of(p)); high = Math.max(high, of(p)); }); return high - low; };
  for (const [what, of] of [['head', p => p.eyes.x], ['shoulders', p => p.chest.yaw], ['weapon', p => p.hands.yaw]]) {
    const one = fighter(); one.go(1.5, 1, 1);
    assert.ok(range(one, 2, 1, of) > 0.03, `${what} still while he goes`);
  }
  const one = fighter(); one.go(1.5, 0, 1);
  assert.ok(range(one, 6, 0, p => p.head.yaw) > 0.05, 'he looks around on the knee');
});
test('who turns straight back aside keeps the feet where they are', () => {
  for (const wait of [0, 0.1, 0.2, 0.3, 0.4]) {
    const one = fighter(), { b } = one; b.gx = 1; b.gz = 0;
    const before = one.go(1.5 + wait, 1, 1); b.gx = -1;
    const after = one.go(DT / 2, 1, 1);
    for (const side of ['R', 'L']) assert.ok(Math.hypot(after[side].x - before[side].x, after[side].z - before[side].z) < 0.12, `${side} jumps`);
  }
});
test('the own body of the player gets none of it', () => {
  const one = fighter(true);
  one.go(1, 0, 1); one.go(1, 1, 1, p => { for (const k of ['x', 'y', 'z', 'pitch', 'yaw', 'roll']) assert.equal(p.hands[k], 0); assert.equal(p.head.yaw, 0); });
});

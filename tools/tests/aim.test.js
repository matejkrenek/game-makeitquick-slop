// The trunk and the shoulders of somebody seen from the outside go with the weapon: 3d/moves/aim.js and 3d/girdle.js of the engine
import assert from 'node:assert/strict';
import test from 'node:test';
import { createGirdle } from '../../engine/3d/girdle.js';
import { aim } from '../../engine/3d/moves/aim.js';
import { createPose } from '../../engine/3d/moves/pose.js';

const PLACES = { R: { root: { x: 0.023, y: 0.18, z: -0.03 }, joint: { x: 0.19, y: 0.15, z: -0.03 } }, L: { root: { x: -0.023, y: 0.18, z: -0.03 }, joint: { x: -0.19, y: 0.15, z: -0.03 } } };
const shoulder = (side, hand, b = {}) => { const g = createGirdle(PLACES); let off; for (let i = 0; i < 120; i++) off = g.step(side, hand, 1 / 60, b); return { ...off }; };
const trunk = (b, steps = 120) => { const move = aim(), all = []; for (let i = 0; i < steps; i++) { const p = createPose(), now = { dt: 1 / 60, own: false, moving: 0, haste: 0, slide: 0, air: 0, thrown: 0, kneel: 0, pitch: 0, aim: 1, raising: 0, jolt: 0, spin: 0, rifle: false, ...(typeof b === 'function' ? b(i / 60) : b) }; if (move.weight(now)) move.pose(p, now); all.push(p); } return all; };

test('a shoulder goes up with the arm and ahead with a hand that reaches there, a little', () => {
  const down = shoulder('R', { x: 0, y: -0.5, z: 0 }), ahead = shoulder('R', { x: -0.15, y: 0, z: -0.45 }), up = shoulder('R', { x: 0, y: 0.5, z: -0.1 });
  assert.ok(Math.abs(down.y) < 0.01 && Math.abs(down.z) < 0.01);
  assert.ok(ahead.z < -0.02 && ahead.y > 0);
  assert.ok(up.y > 0.06 && up.y > ahead.y + 0.03);
  for (const o of [down, ahead, up]) assert.ok(Math.hypot(o.x, o.y, o.z) < 0.12);
});

test('the collarbone keeps its length and both sides are a mirror', () => {
  for (const [x, y, z] of [[0, 0.5, -0.1], [-0.2, 0, -0.4], [0.3, -0.2, 0.2]]) {
    const r = shoulder('R', { x, y, z }, { aim: 1 }), l = shoulder('L', { x: -x, y, z }, { aim: 1 }), { root, joint } = PLACES.R;
    assert.ok(Math.abs(Math.hypot(joint.x + r.x - root.x, joint.y + r.y - root.y, joint.z + r.z - root.z) - Math.hypot(joint.x - root.x, joint.y - root.y)) < 1e-9);
    assert.ok(Math.abs(r.x + l.x) < 1e-9 && Math.abs(r.y - l.y) < 1e-9 && Math.abs(r.z - l.z) < 1e-9);
  }
});

test('a shot pushes the right shoulder back behind a stock, both with a pistol', () => {
  const hand = { x: 0, y: 0, z: -0.4 }, pushed = (side, rifle) => shoulder(side, hand, { rifle, jolt: 0.02 }).z - shoulder(side, hand, { rifle }).z;
  assert.ok(pushed('R', true) > 0.01 && Math.abs(pushed('L', true)) < 1e-6);
  assert.ok(pushed('R', false) > 0.004 && pushed('L', false) > 0.004);
});

test('the chest and the hips bend after the weapon, more over the sights, hardly back on the knee', () => {
  const last = b => trunk(b).at(-1), up = last({ pitch: 1 }), down = last({ pitch: -1 });
  assert.ok(up.chest.pitch > 0.15 && up.pelvis.pitch > 0.05 && down.chest.pitch < -0.1 && down.pelvis.pitch < -0.05);
  assert.ok(last({ pitch: 1, aim: 0 }).chest.pitch < up.chest.pitch);
  assert.ok(last({ pitch: 1, kneel: 1 }).chest.pitch < 0.05);
});

test('in a quick turn the chest stays behind and then swings over', () => {
  const yaw = trunk(t => ({ spin: t > 0.2 && t < 0.6 ? 5 : 0 })).map(p => p.chest.yaw);
  assert.ok(Math.min(...yaw) < -0.05 && Math.max(...yaw) > 0.02 && Math.min(...yaw) > -0.17);
});

test('the own body and moves that need the trunk are left alone', () => {
  assert.equal(aim().weight({ own: true }), 0);
  assert.ok(Math.abs(trunk({ pitch: 1, stunt: {} }).at(-1).chest.pitch) < 1e-3);
});

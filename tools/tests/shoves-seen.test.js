// Pushes and blows of the hands as the poses of a body, without a picture: others see the whole body go as far as somebody is, the player who looks down sees what was always there
import test from 'node:test';
import assert from 'node:assert/strict';
import { SHOVES } from '../../engine/3d/strikes.js';
import { copyPose, createPose } from '../../engine/3d/moves/pose.js';
import { shove } from '../../engine/3d/moves/shove.js';
import { stagger } from '../../engine/3d/moves/stagger.js';

const DT = 1 / 120;
const body = extra => ({ dt: DT, time: 0, sides: [['R', 1], ['L', -1]], own: false, speed: 0, vx: 0, vz: 0, moving: 0, air: 0, slide: 0, kneel: 0, crouch: 0, thrown: 0, strike: null, brushed: null, ...extra });
function film(move, time, at, own) {
  const out = [], b = body({ own });
  for (let t = 0; t < time; t += DT) { Object.assign(b, at(t)); b.time = t; const p = createPose(); if (move.weight(b)) move.pose(p, b); out.push({ t, p: copyPose(createPose(), p) }); }
  return out;
}
const pushed = (kind, more, own) => film(shove(), 1.1, t => ({ strike: t < kind.time ? { n: 1, t, kind: { ...kind, vary: [0, 0, 0] }, ...more } : null }), own);
const thrown = (brushed, own) => film(stagger(), 1, t => ({ thrown: Math.max(0, 1 - t / 0.6), vz: 3 * Math.max(0, 1 - t / 0.6), speed: 3 * Math.max(0, 1 - t / 0.6), brushed: t < 0.05 ? brushed : null }), own);
const ahead = list => Math.max(...list.map(({ p }) => -p.eyes.z)), most = (list, value) => Math.max(...list.map(({ p }) => Math.abs(value(p))));

for (const kind of Object.values(SHOVES)) test(`${kind.id}: the whole body goes to whoever is there, and back`, () => {
  const near = pushed(kind, { far: 0.5, room: 9 }), far = pushed(kind, { far: 1.2, room: 9 });
  assert.ok(ahead(far) > ahead(near) + 0.12, 'further for somebody who is further');
  assert.ok(most(far, p => p.L.z) > 0.2, 'the left foot steps'); assert.ok(most(far, p => p.pelvis.yaw) > 0.03 && most(far, p => p.chest.pitch) > 0.1 && most(far, p => p.head.pitch) > 0.05, 'hips, trunk and head');
  assert.ok(Math.abs(far.at(-1).p.eyes.z) < 0.01 && Math.abs(far.at(-1).p.chest.yaw) < 0.01, 'and comes back');
  for (let i = 1; i < far.length; i++) assert.ok(Math.abs(far[i].p.eyes.z - far[i - 1].p.eyes.z) < 0.06, `jumps at ${far[i].t}`);
});
test('the body stays in front of a wall', () => { for (const kind of Object.values(SHOVES)) assert.ok(ahead(pushed(kind, { far: 1.2, room: 0.4 })) < 0.26, kind.id); });
test('the own body does not know how far anybody is', () => { for (const kind of Object.values(SHOVES)) assert.deepEqual(pushed(kind, { far: 1.2, room: 0.4 }, true), pushed(kind, {}, true)); });
test('whoever is pushed folds with the arms swept to the side of the blow', () => {
  const left = thrown({ yaw: 0.5, pitch: 0.2 }), right = thrown({ yaw: -0.5, pitch: 0.2 }), turn = list => list.reduce((sum, { p }) => sum + p.hands.yaw, 0);
  assert.ok(turn(left) * turn(right) < 0, 'to the other side'); assert.ok(most(left, p => p.pelvis.pitch) > 0.05 && most(left, p => p.head.pitch) > 0.05, 'the hips and the head');
  assert.deepEqual(thrown({ yaw: 0.5, pitch: 0.2 }, true), thrown(null, true));
});

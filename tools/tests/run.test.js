// How a person seen from the outside runs, starts and stops: the numbers of the pose, without a picture
import test from 'node:test';
import assert from 'node:assert/strict';
import { cycle, stepLength } from '../../engine/3d/moves/gait.js';
import { copyPose, createPose } from '../../engine/3d/moves/pose.js';
import { run } from '../../engine/3d/moves/run.js';
import { walk } from '../../engine/3d/moves/walk.js';
import { rush } from '../../engine/3d/moves/rush.js';

const V = 5.6, DT = 1 / 120, SIDES = [['R', 1], ['L', -1]];
const body = extra => ({ dt: DT, sides: SIDES, speed: V, gx: 0, gz: -1, gust: { x: 0, z: 0 }, spin: 0, phase: 0, long: stepLength(V), moving: 1, haste: 1, crouch: 0, slide: 0, pitch: 0, aim: 0, carry: 1, grip: 0.24, blade: 0, own: false, air: 0, hips: { x: 0, y: 0.9, z: 0.1 }, ...extra });
// Poses of whole steps, once it has settled
function film(extra = {}, seconds = 2, make = run) {
  const move = make(), b = body(extra), out = [];
  for (let t = 0; t < seconds; t += DT) { const p = createPose(); move.pose(p, b); if (t > seconds / 2) out.push({ phase: b.phase, p: copyPose(createPose(), p) }); b.phase += b.speed * DT / b.long * Math.PI; }
  return out;
}

test('a soldier takes about three steps a second in a sprint', () => { const steps = V / stepLength(V); assert.ok(steps > 2.8 && steps < 3.4, `${steps}`); });

for (const [name, dir] of [['ahead', { gx: 0, gz: -1 }], ['aside', { gx: 1, gz: 0 }], ['back', { gx: 0, gz: 1 }]]) test(`a foot on the ground does not slide, ${name}`, () => {
  const list = film(dir);
  let checked = 0;
  for (let i = 1; i < list.length; i++) for (const [side] of SIDES) {
    const a = list[i - 1].p[side], c = list[i].p[side];
    if (a.down < 1 || c.down < 1) continue;
    checked++;
    assert.ok(Math.hypot(c.x - a.x + dir.gx * V * DT, c.z - a.z + dir.gz * V * DT) < 0.004, side);   // the ground goes by
    assert.equal(c.y, 0);
  }
  assert.ok(checked > 30);
});

test('both feet leave the ground, the heel goes up behind and nothing jumps', () => {
  const list = film();
  assert.ok(list.some(({ p }) => !p.R.down && !p.L.down), 'it flies');
  assert.ok(Math.max(...list.map(({ p }) => p.R.y)) > 0.18 && Math.min(...list.map(({ p }) => p.R.pitch)) < -1.2);
  for (let i = 1; i < list.length; i++) for (const n of ['x', 'y', 'z']) assert.ok(Math.abs(list[i].p.R[n] - list[i - 1].p.R[n]) < 0.1, `${n} at ${cycle(list[i].phase, 1)}`);
});

test('hips and chest turn against each other and the body leans', () => {
  const list = film(), by = list.reduce((sum, { p }) => sum + p.pelvis.yaw * p.chest.yaw, 0);
  assert.ok(by < 0);
  assert.ok(list.every(({ p }) => p.pelvis.pitch < -0.1 && p.chest.pitch < -0.1));
});

// More than this and it waddles like a duck
for (const [name, make, extra] of [['running', run, {}], ['walking', walk, { speed: 2.3, long: stepLength(2.3), haste: 0 }]]) test(`hips stay calm, ${name}`, () => {
  const list = film(extra, 2, make), range = f => { const all = list.map(({ p }) => f(p)); return Math.max(...all) - Math.min(...all); };
  assert.ok(range(p => p.pelvis.yaw) < 0.2 && range(p => p.pelvis.roll) < 0.08 && range(p => p.eyes.x) < 0.02);
});

test('it throws itself forward to start and sits back to stop', () => {
  const lean = z => { const move = rush(), b = body({ gust: { x: 0, z } }); let p; for (let t = 0; t < 0.4; t += DT) { p = createPose(); move.pose(p, b); } return p; };
  assert.ok(lean(-3).chest.pitch < -0.1 && lean(-3).eyes.z < 0);
  assert.ok(lean(3).chest.pitch > 0.05 && lean(3).eyes.y < -0.05);
});

test('running aside the knees go where the feet go', () => {
  for (const gx of [1, -1]) for (const { p } of film({ gx, gz: 0 })) for (const [side, o] of SIDES) {
    const f = p[side], knee = Math.atan2(gx, 0) * -1 + o * (f.out - 0.03), between = (p.pelvis.yaw + f.yaw) / 2;
    assert.ok(Math.abs(knee - between) < 0.15, `${side} ${knee} ${between}`);
  }
});

test('the whole body runs: shoulders, head and weapon go with the steps, but not when aiming or for the player', () => {
  const range = (list, f) => { const all = list.map(({ p }) => f(p)); return Math.max(...all) - Math.min(...all); };
  const seen = film(), aims = film({ aim: 1, carry: 0 }), own = film({ own: true });
  assert.ok(range(seen, p => p.chest.yaw) > 0.25 && range(seen, p => p.head.pitch) > 0.05 && range(seen, p => p.hands.x) > 0.05);
  assert.ok(range(aims, p => p.chest.yaw) < 0.15 && range(aims, p => p.hands.x) < 1e-6);
  assert.ok(range(own, p => p.chest.yaw) < 0.18);
});

test('a pistol is held away from the chest in a hurry, a long weapon stays at the shoulder', () => {
  const far = extra => film(extra).reduce((sum, { p }, i, all) => sum + p.hands.z / all.length, 0);
  assert.ok(far({}) < -0.1);
  assert.ok(Math.abs(far({ blade: 0.3 })) < 0.01);
});

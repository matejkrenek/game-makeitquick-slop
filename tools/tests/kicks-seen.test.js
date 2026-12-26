// Kicks and falls as the poses of a body, without a picture: others see the whole body work, the player who looks down sees what was always there
import test from 'node:test';
import assert from 'node:assert/strict';
import { KICKS } from '../../engine/3d/strikes.js';
import { FALLS } from '../../engine/3d/falls.js';
import { copyPose, createPose } from '../../engine/3d/moves/pose.js';
import { floor } from '../../engine/3d/moves/floor.js';
import { kick } from '../../engine/3d/moves/kick.js';

const DT = 1 / 120, UPPER = 0.42, LOWER = 0.41;
const size = { upper: UPPER, lower: LOWER, ankle: 0.09, thigh: 0.09, drop: -0.04, at: { head: { y: 0.55 }, arm_R: { y: 0.42 } } };
const body = extra => ({ dt: DT, sides: [['R', 1], ['L', -1]], size, own: false, moving: 0, haste: 0, flying: false, phase: 0, hips: { x: 0, y: 0.92, z: 0 }, feet: { R: { x: 0.1, y: 0, z: 0.1 }, L: { x: -0.1, y: 0, z: -0.1 } }, ...extra });
const stands = () => { const p = createPose(); Object.assign(p.R, { x: 0.1, z: 0.1, down: 1 }); Object.assign(p.L, { x: -0.1, z: -0.1, down: 1 }); return p; };
function film(move, time, at, own) {
  const out = [], b = body({ own });
  for (let t = 0; t < time; t += DT) { Object.assign(b, at(t)); const p = stands(); if (move.weight(b)) move.pose(p, b); out.push({ t, p: copyPose(createPose(), p) }); }
  return out;
}
const kicked = (kind, own) => film(kick(), kind.time, t => ({ strike: { n: 1, t, kind: { ...kind, vary: [0, 0, 0] } } }), own);
const fallen = (name, own) => film(floor(), FALLS[name].time, t => ({ tumble: { n: 1, name, t, fall: FALLS[name], vary: [0, 0, 0], yaw: 0 } }), own);
const most = (list, value) => Math.max(...list.map(({ p }) => Math.abs(value(p))));

for (const kind of Object.values(KICKS).filter(k => k.id !== 'kick-drop')) test(`${kind.id}: the trunk and the arms do it with the leg, only for others`, () => {
  const seen = kicked(kind, false), own = kicked(kind, true);
  assert.ok(most(seen, p => p.chest.pitch) + most(seen, p => p.chest.yaw) + most(seen, p => p.chest.roll) > 0.5, 'the trunk leans');
  assert.ok(most(seen, p => p.hands.x) + most(seen, p => p.hands.y) + most(seen, p => p.hands.z) > 0.08, 'the arms go with it');
  assert.ok(own.some(({ p }, i) => Math.abs(p.chest.pitch - seen[i].p.chest.pitch) + Math.abs(p.chest.yaw - seen[i].p.chest.yaw) > 0.05), 'the own body does not get it');
  for (let i = 1; i < seen.length; i++) for (const n of ['x', 'y', 'z']) assert.ok(Math.abs(seen[i].p.hands[n] - seen[i - 1].p.hands[n]) < 0.03, `hands jump at ${seen[i].t}`);
});

test('whoever lies on the chest has the legs beside each other', () => {
  for (const own of [false, true]) for (const { t, p } of fallen('front', own)) if (t > 0.5 && t < 1.4) { assert.ok(p.R.x > p.L.x + 0.1, `crossed at ${t}`); assert.ok(p.R.z > 0.5 && p.L.z > 0.5, 'behind the hips'); }
});
test('the first person does not get the arms of a fall', () => {
  for (const name in FALLS) { const own = fallen(name, true), seen = fallen(name, false); assert.equal(most(own, p => p.hands.x) + most(own, p => p.hands.y) + most(own, p => p.hands.z), 0, name); assert.ok(most(seen, p => p.hands.y) > 0.05, name); }
});

test('the foot of a stomp comes down on what it is aimed at, then to the ground', () => {
  const { stomp } = KICKS, ankle = size.ankle;
  for (const own of [false, true]) for (const x of [0.15, -0.2]) {
    const aimed = { x, y: 0.28, z: -0.42 }, all = film(kick(), stomp.time, t => ({ aimed, strike: { n: 1, t, kind: { ...stomp, vary: [0, 0, 0] } } }), own), side = x < 0 ? 'L' : 'R';
    const at = s => all.find(({ t }) => t >= s).p[side], hit = at(stomp.lands), after = at(stomp.lands + 0.1), top = Math.max(...all.map(({ p }) => p[side].y));
    assert.ok(top > 0.4, `the knee comes up first, ${top}`);
    assert.ok(Math.hypot(hit.x - aimed.x, hit.z - aimed.z) < 0.12 && Math.abs(hit.y - aimed.y) < 0.05, JSON.stringify([hit.x, hit.y, hit.z]));
    assert.ok(after.y < 0.03 && after.y > -ankle, `${after.y}`);
  }
});

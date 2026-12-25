// The flip to a side, 3d/moves/sideflip.js of the engine: how the body turns in the air and which foot is down when, without a picture
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPose } from '../../engine/3d/moves/pose.js';
import { kinds, turned } from '../../engine/3d/moves/sideflip.js';
import { eyesOf, startStunt, stepStunt } from '../../engine/3d/stunts.js';

const G = 9.81, DT = 1 / 120, kind = kinds.find(k => k.id === 'flip-side'), SIDES = [['R', 1], ['L', -1]], SIZE = { upper: 0.43, lower: 0.42, ankle: 0.075, thigh: 0.09, drop: 0 };
// From a stand, or right out of a jump that has risen for 0.1 s
function flip({ side = 1, jumped = false } = {}) {
  const s = startStunt(kind, { side, x: side, z: 0, speed: 2.6 }), seen = [];
  let y = jumped ? 0.24 : 0, vy = 0, air = jumped;
  if (jumped) { s.off = true; vy = Math.sqrt(kind.leap ** 2 - 2 * G * y); }
  for (let on = true; on && seen.length < 400;) {
    if (!s.off && s.t >= kind.off) { s.off = air = true; vy = kind.leap; }
    if (air) { vy -= G * DT; y += vy * DT; if (y <= 0) { y = 0; air = false; } }
    on = stepStunt(s, DT, air, vy, y);
    const p = createPose(); p.R.x = 0.13; p.L.x = -0.13; kind.pose(p, { sides: SIDES, size: SIZE, hips: { x: 0, y: 0.92, z: 0 } }, s);
    seen.push({ landed: s.landed, u: s.u, R: { ...p.R }, L: { ...p.L }, roll: p.pelvis.roll, eyes: { ...eyesOf(s, {}) } });
  }
  return seen;
}

test('in the air it turns quicker when it is curled up, once around and never back', () => {
  const pace = u => (turned(u + 0.01) - turned(u - 0.01)) / 0.02;
  assert.ok(turned(0) === 0 && Math.abs(turned(1) - 1) < 1e-9 && pace(0.45) > pace(0.04) * 2 && pace(0.45) > pace(0.97) * 2);
  for (let u = 0; u < 1; u += 0.02) assert.ok(turned(u + 0.02) > turned(u));
});
test('the leg that was thrown lands first, the one on the side of the way after it and further that way', () => {
  for (const side of [1, -1]) for (const jumped of [false, true]) {
    const down = flip({ side, jumped }).filter(s => s.landed >= 0), first = side > 0 ? 'L' : 'R', second = side > 0 ? 'R' : 'L';
    assert.ok(down[0][first].down === 1 && down[0][second].down === 0, `${side} ${jumped}`);
    const both = down.find(s => s[second].down === 1); assert.ok(both && both.landed > 0.08 && both.landed < 0.16, `${both?.landed}`);
    assert.ok((both[second].x - both[first].x) * side > 0.3);
  }
});
test('to the left it is the same in a mirror, and the view never jumps', () => {
  for (const jumped of [false, true]) {
    const right = flip({ jumped }), left = flip({ side: -1, jumped }); assert.equal(right.length, left.length);
    right.forEach((r, i) => { const l = left[i]; assert.ok(Math.abs(r.R.x + l.L.x) + Math.abs(r.L.y - l.R.y) + Math.abs(r.roll + l.roll) + Math.abs(r.eyes.x + l.eyes.x) < 1e-6, `${i}`); });
    right.slice(1).forEach((r, i) => { const a = right[i].eyes, b = r.eyes; assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 8 * DT && Math.abs(a.roll - b.roll) < 16 * DT, `${jumped} ${i}: ${Math.hypot(a.x - b.x, a.y - b.y) / DT} m/s, ${Math.abs(a.roll - b.roll) / DT} rad/s`); });
  }
});

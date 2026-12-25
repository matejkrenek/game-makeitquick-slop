// A figure that gives way to blows and comes back. A limp one is in ragdoll.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlinch } from '../../engine/3d/flinch.js';

// Two legs, hips and a head
const at = [[-0.1, 0, 0], [0.1, 0, 0], [-0.1, 0.9, 0], [0.1, 0.9, 0], [0, 1.6, 0]].map(([x, y, z]) => ({ x, y, z }));
const make = () => createFlinch({ points: [{ w: 0 }, { w: 0 }, { w: 0.4, hold: 75 }, { w: 0.4, hold: 75 }, { w: 0.7, hold: 110 }], sticks: [[0, 2], [1, 3], [2, 3], [2, 4], [3, 4]], feet: [[0], [1]], hips: [2, 3] });
function run(flinch, seconds, steps, each = () => {}) { for (let t = 0; t < seconds; t += 1 / 60) { flinch.update(1 / 60, at, steps); each(t); } }

test('a blow moves the body the way it goes and the body comes back to rest', () => {
  const flinch = make();
  let far = 0;
  assert.equal(flinch.update(1 / 60, at), false);
  flinch.push(4, [0, 0, 5]);
  run(flinch, 4, false, () => { far = Math.max(far, flinch.offsets[4].z); assert.equal(flinch.offsets[0].z, 0); });
  assert.ok(far > 0.05 && far < 0.45, `the head went ${far} m`);
  assert.equal(flinch.awake, false);
  assert.ok(flinch.offsets.every(p => p.x === 0 && p.y === 0 && p.z === 0));
});
test('a hard one takes a step after the body and the feet come home', () => {
  const flinch = make();
  let foot = 0;
  for (const i of [2, 3, 4]) flinch.push(i, [0, 0, 3]);
  run(flinch, 6, true, () => { foot = Math.max(foot, flinch.offsets[0].z, flinch.offsets[1].z); });
  assert.ok(foot > 0.1 && foot < 0.45, `the foot went ${foot} m`);
  assert.equal(flinch.awake, false);
});
test('many blows at once never throw it apart', () => {
  const flinch = make();
  run(flinch, 3, true, () => { for (const i of [2, 3, 4]) flinch.push(i, [4, -3, 6]); assert.ok(flinch.offsets.every(p => Math.hypot(p.x, p.y, p.z) < 0.5)); });
});

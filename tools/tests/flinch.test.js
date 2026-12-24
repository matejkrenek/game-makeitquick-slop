// A figure that gives way to blows and comes back, and the muscles and edges of a limp one
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlinch } from '../../engine/3d/flinch.js';
import { createRagdoll } from '../../engine/3d/ragdoll.js';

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
test('muscles hold a limp figure for a moment, an edge holds the middle of a limb', () => {
  const chain = tone => createRagdoll({ points: [[0, 1, 0], [0, 0.55, 0.05], [0, 0.1, 0]].map(p => ({ at: p })), sticks: [[0, 1], [1, 2]], tone });
  const high = doll => { for (let i = 0; i < 15; i++) doll.update(1 / 60); return doll.points[0].y; };
  assert.ok(high(chain([[0, 2, 0.6, 1]])) > high(chain([])));
  const beam = [{ min: { x: -0.05, y: 0, z: -1 }, max: { x: 0.05, y: 0.5, z: 1 } }];
  const doll = createRagdoll({ points: [[-0.4, 0.8, 0], [0.4, 0.8, 0]].map(p => ({ at: p })), sticks: [[0, 1, undefined, 0.05]] }, { solids: beam });
  for (let i = 0; i < 40; i++) doll.update(1 / 60);
  assert.ok((doll.points[0].y + doll.points[1].y) / 2 > 0.5);
});
test('joints with flesh around them stop swinging, the fall as a whole is not braked', () => {
  const make = stiff => createRagdoll({ points: [[0, 5, 0], [0, 4.5, 0], [0, 4, 0]].map((at, i) => ({ at, v: [i === 2 ? 3 : 0, 0, 0] })), sticks: [[0, 1], [1, 2]], stiff });
  const run = doll => { for (let i = 0; i < 24; i++) doll.update(1 / 60); const [a, b, c] = doll.points; return { bent: Math.hypot(a.x - 2 * b.x + c.x, a.y - 2 * b.y + c.y), x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 }; };
  const loose = run(make([])), firm = run(make([[[0, 1, 2], 15]]));
  assert.ok(firm.bent < loose.bent * 0.5, `${firm.bent} and ${loose.bent}`);
  assert.ok(Math.abs(firm.x - loose.x) < 0.01 && Math.abs(firm.y - loose.y) < 0.01);
});
test('one that starts under the floor or folded too much is not shot up', () => {
  const doll = createRagdoll({ points: [[0, -0.1, 0], [0.1, 0.05, 0], [0.2, -0.1, 0]].map(at => ({ at })), sticks: [[0, 1], [1, 2]], limits: [[0, 2, 0.34]] });
  let high = 0;
  for (let i = 0; i < 120; i++) { doll.update(1 / 60); high = Math.max(high, ...doll.points.map(p => p.y)); }
  assert.ok(high < 0.3, `it went ${high} m high`);
});
test('a joint with tension holds a light limb, a loose one lets it fall', () => {
  const arm = hold => { const doll = createRagdoll({ points: [[-2, 1.05, 0], [0, 1.05, 0], [0.3, 1.05, 0]].map((at, i) => ({ at, w: i < 2 ? 0.01 : 1 })), sticks: [[0, 1], [1, 2]], stiff: [[[0, 1, 2], 1, 1, 1, hold]] }, { solids: [{ min: { x: -3, y: 0, z: -1 }, max: { x: 0.02, y: 1, z: 1 } }] }); for (let i = 0; i < 20; i++) doll.update(1 / 60); return doll.points[2].y; };
  assert.ok(arm(12) > arm(0) + 0.1, `${arm(12)} and ${arm(0)}`);
});
test('limits of a limp figure never lift it', () => {
  const doll = createRagdoll({ points: [[0, 0.05, 0], [0.2, 0.4, 0], [0.05, 0.1, 0]].map(at => ({ at })), sticks: [[0, 1], [1, 2]], limits: [[0, 2, 0.5]] });
  const middle = () => doll.points.reduce((sum, p) => sum + p.y, 0) / 3;
  let low = middle(), rise = 0;
  for (let i = 0; i < 180; i++) { doll.update(1 / 60); low = Math.min(low, middle()); rise = Math.max(rise, middle() - low); }
  assert.ok(rise < 0.02, `it rose ${rise} m`);
});

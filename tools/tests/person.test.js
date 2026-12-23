// The body of the player: crouching, a jump, low things to stand on and to walk under. three.js is replaced by the little of it the body needs
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const fake = `
class V { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } copy(o) { return this.set(o.x, o.y, o.z); } add(o) { return this.set(this.x + o.x, this.y + o.y, this.z + o.z); } }
class Q { copy() { return this; } }
class R { set() { return this; } }
class O { constructor() { this.position = new V(); this.rotation = new R(); this.quaternion = new Q(); this.layers = { set() {} }; } add() {} updateProjectionMatrix() {} updateMatrixWorld() {} }
export { V as Vector3, Q as Quaternion, R as Euler, R as Matrix4, O as Group, O as PerspectiveCamera };
export class Box3 { constructor(min, max) { this.min = min; this.max = max; } }
export class Ray { constructor() { this.origin = new V(); this.direction = new V(); } }`;
registerHooks({ resolve: (name, context, next) => name === 'three' ? { url: 'data:text/javascript,' + encodeURIComponent(fake), shortCircuit: true } : next(name, context) });
const { createPerson } = await import('../../engine/3d/person.js');

const run = (p, seconds, move, hurry = false, each) => { for (let t = 0; t < seconds; t += 1 / 60) { p.update(1 / 60, move, false, hurry); each?.(); } };
const AHEAD = { x: 0, y: -1 };

test('a crouch is lower and slower, hurrying stands up', () => {
  const p = createPerson();
  p.crouching = true; run(p, 1, AHEAD);
  assert.ok(Math.abs(p.height - 1.1) < 0.02 && Math.abs(p.speed - 1) < 0.05, `${p.height} ${p.speed}`);
  run(p, 1.5, AHEAD, true);
  assert.ok(!p.crouching && p.height > 1.66 && p.speed > 2.8, `${p.height} ${p.speed}`);
  p.crouching = true; run(p, 1, AHEAD, true);   // the key works in a run too
  assert.ok(p.crouching && p.height < 1.12);
});
test('a jump goes up, lands once and makes no steps on the way', () => {
  const p = createPerson(), said = []; let top = 0;
  p.onJump = () => said.push('jump'); p.onLand = v => said.push(Math.round(v)); p.onStep = () => p.airborne && said.push('step');
  run(p, 1, AHEAD); p.jump();
  run(p, 1, AHEAD, false, () => { top = Math.max(top, p.position.y); });
  assert.ok(top > 0.38 && top < 0.46, `${top}`);
  assert.deepEqual(said, ['jump', 3]);
  assert.equal(p.position.y, 0);
});
test('from a crouch a jump only stands up', () => {
  const p = createPerson(); p.crouching = true; run(p, 1); p.jump(); run(p, 1);
  assert.ok(!p.crouching && p.position.y === 0 && p.height > 1.66);
});
test('a low box can be jumped on and walked off, a high one not', () => {
  const p = createPerson(); p.solid({ min: [-1, 0, -3], max: [1, 0.35, -1] });
  run(p, 1.5, AHEAD); assert.ok(p.position.z > -0.75 && p.position.y === 0);
  p.jump(); run(p, 1, AHEAD);
  assert.ok(Math.abs(p.position.y - 0.35) < 0.001 && p.position.z < -1, `${p.position.y} ${p.position.z}`);
  run(p, 2.5, AHEAD); assert.ok(p.position.y === 0 && p.position.z < -3.2, `${p.position.y} ${p.position.z}`);
});
test('under a low beam only in a crouch, and there is no standing up below it', () => {
  const p = createPerson(); p.solid({ min: [-1, 1.4, -3], max: [1, 2, -1] });
  run(p, 1.5, AHEAD); assert.ok(p.position.z > -0.75);
  p.crouching = true; run(p, 2, AHEAD); assert.ok(p.position.z < -1.3 && p.position.z > -3, `${p.position.z}`);
  p.crouching = false; run(p, 1); assert.ok(p.height < 1.15, `${p.height}`);
  run(p, 3, AHEAD); assert.ok(p.position.z < -3.2 && p.height > 1.66, `${p.position.z} ${p.height}`);
});

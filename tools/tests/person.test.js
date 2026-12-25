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
  assert.ok(!p.crouching && p.height > 1.66 && p.speed > 4.8, `${p.height} ${p.speed}`);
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
// Runs up to full speed and then goes down
const slider = options => { const p = createPerson(options), said = []; p.onSlide = v => said.push(v); p.onSlideEnd = () => said.push('end'); p.onStep = () => p.sliding && said.push('step'); run(p, 1.5, AHEAD, true); p.duck(); return { p, said }; };
test('crouching in a run is a slide: quicker than the run, slower and slower, then the run goes on', () => {
  const { p, said } = slider(), z = p.position.z; let time = 0, lowest = 9, last = 9;
  assert.ok(p.sliding && p.speed > 5.9 && p.speed < 6.1, `${p.speed}`);
  while (p.sliding && time < 3) { run(p, 1 / 60, AHEAD, true); time += 1 / 60; lowest = Math.min(lowest, p.height); assert.ok(p.speed <= last + 1e-6); last = p.speed; }
  assert.ok(time > 0.7 && time < 1 && z - p.position.z > 2.8 && z - p.position.z < 4, `${time} s ${z - p.position.z} m`);
  assert.ok(lowest < 0.92 && lowest > 0.78, `${lowest}`);
  assert.deepEqual(said.slice(1), ['end']);
  run(p, 1.2, AHEAD, true); assert.ok(!p.crouching && p.speed > 4.8 && p.height > 1.66 && p.slide < 0.01);
});
test('after a slide without hurrying the player stays in a crouch', () => {
  const { p } = slider(); run(p, 2, AHEAD);
  assert.ok(!p.sliding && p.crouching && Math.abs(p.height - 1.1) < 0.02 && Math.abs(p.speed - 1) < 0.05, `${p.height} ${p.speed}`);
});
test('there is no slide out of a walk, backwards or right after another one', () => {
  const p = createPerson(); run(p, 1, AHEAD); p.duck(); assert.ok(p.crouching && !p.sliding);
  const back = createPerson(); run(back, 1.5, { x: 0, y: 1 }, true); back.duck(); assert.ok(back.crouching && !back.sliding);
  const { p: again } = slider(); again.duck(); run(again, 0.1, AHEAD, true); assert.ok(!again.sliding && !again.crouching); again.duck(); assert.ok(!again.sliding);
});
test('a slide goes on where it went when the eyes look elsewhere, aiming does not end it', () => {
  const { p } = slider(); p.yaw = 1.5;
  for (let i = 0; i < 30; i++) p.update(1 / 60, { x: 0, y: 0 }, i < 15, i >= 15);
  assert.ok(p.sliding && Math.abs(p.position.x) < 0.01, `${p.position.x}`);
});
test('a jump leaves a slide with its speed, and one ordered in the air begins on the ground', () => {
  const { p } = slider(); run(p, 0.2, AHEAD, true); const v = p.speed; p.jump(); run(p, 0.2, AHEAD, true);
  assert.ok(!p.sliding && p.airborne && p.position.y > 0.2 && p.speed > v - 0.4);
  run(p, 0.25, AHEAD, true); assert.ok(p.airborne); p.duck(); assert.ok(!p.sliding && !p.crouching);
  run(p, 0.3, AHEAD, true); assert.ok(p.sliding && p.position.y === 0);
});
test('a slide goes under a low beam and a wall ends it', () => {
  const { p } = slider(), at = p.position.z; p.solid({ min: [-1, 1.4, at - 3], max: [1, 2, at - 1.8] });
  run(p, 0.75, AHEAD); assert.ok(p.position.z < at - 2.9, `${p.position.z - at}`);
  const { p: hit } = slider(); hit.solid({ min: [-1, 0, hit.position.z - 3], max: [1, 2, hit.position.z - 1.5] });
  run(hit, 0.4, AHEAD); assert.ok(!hit.sliding);
});
test('somebody who is led goes where they are told, with steps, slides and jumps', () => {
  const p = createPerson(), said = []; let steps = 0;
  p.onStep = () => steps++; p.onSlide = () => said.push('slide'); p.onSlideEnd = () => said.push('end'); p.onJump = () => said.push('jump'); p.onLand = () => said.push('land');
  p.solid({ min: [-5, 0, -2], max: [5, 3, -1.8] });
  const led = p.led = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: -5, crouching: false, leaning: 0, sliding: false, air: false };
  run(p, 1, AHEAD, true, () => { led.z -= 5 / 60; });
  assert.ok(steps > 2 && Math.abs(p.position.z + 5) < 0.2, `${steps} ${p.position.z}`);   // through a wall too, whoever leads knows better
  led.crouching = led.sliding = true; run(p, 0.5, AHEAD, true); led.sliding = led.crouching = false; run(p, 0.5);
  Object.assign(led, { air: true, vy: 2.5, y: 0.2 }); run(p, 0.2); Object.assign(led, { air: false, vy: 0, y: 0 }); run(p, 0.5);
  assert.deepEqual(said, ['slide', 'end', 'jump', 'land']);
  assert.ok(p.height > 1.66);
});
test('a scope: the wheel goes through its zooms and stops at the ends, without one there is only the usual zoom', () => {
  const p = createPerson(), thing = {};
  assert.ok(p.power === p.zoom && !p.magnify(1) && p.glass === null);
  p.hold(thing, { scope: { zooms: [3.5, 7] } });
  assert.equal(p.power, 3.5);
  assert.ok(p.magnify(1) && p.power === 7 && !p.magnify(1) && p.magnify(-1) && p.power === 3.5 && !p.magnify(-1));
  assert.equal(p.scoped, 0);
});
// A dodge
const RIGHT = { x: 1, y: 0 }, FIGHTER = { eye: 1.62, low: 1.06, speed: 2.3, runSpeed: 5.6, aimSpeed: 1.2 };
test('a dodge goes quickly to any side, back without a direction, and ends', () => {
  for (const [move, x, z] of [[RIGHT, 1, 0], [{ x: -1, y: 0 }, -1, 0], [AHEAD, 0, -1], [{ x: 0, y: 0 }, 0, 1], [{ x: 0.7, y: -0.7 }, 0.71, -0.71]]) {
    const p = createPerson(FIGHTER); run(p, 0.5);
    assert.ok(p.dodge(move)); let most = 0; run(p, 0.34, undefined, false, () => { most = Math.max(most, p.speed); });
    const { x: a, z: b } = p.position, far = Math.hypot(a, b);
    assert.ok(far > 2 && far < 2.8 && Math.abs(a / far - x) < 0.02 && Math.abs(b / far - z) < 0.02, `${a} ${b}`);
    assert.ok(most > 7.5); run(p, 0.5); assert.ok(!p.dodging && p.speed < 0.1);
  }
});
test('dodges need a rest, one pressed a little too early waits for it, one long before does not', () => {
  const p = createPerson(FIGHTER); let n = 0; p.onDodge = () => n++;
  p.dodge(RIGHT); run(p, 0.36); p.dodge(RIGHT); run(p, 0.1); assert.equal(n, 1); run(p, 0.5); assert.equal(n, 1);
  p.dodge(RIGHT); assert.equal(n, 2); run(p, 0.6); p.dodge(RIGHT); run(p, 0.2); assert.equal(n, 3);
});
test('a dodge pressed in the air begins on the ground, and the weapon stays up in it', () => {
  const p = createPerson(FIGHTER); run(p, 1, AHEAD, true); p.jump(); run(p, 0.45, AHEAD, true);
  assert.ok(p.airborne && p.dodge(RIGHT) && !p.dodging); let up = 1;
  run(p, 0.45, AHEAD, true, () => { if (p.dodging) up = p.carry; });
  assert.ok(up < 0.12, `${up}`);
});
test('dodge, slide, jump: quicker than a run all the way, but never quicker than a slide after the dodge', () => {
  const p = createPerson(FIGHTER); run(p, 1, AHEAD, true); let least = 9;
  const watch = () => { least = Math.min(least, p.speed); };
  p.dodge(AHEAD); run(p, 0.3, AHEAD, true, watch); p.duck(); assert.ok(p.sliding && !p.dodging && p.speed < 6.8, `${p.speed}`);
  run(p, 0.2, AHEAD, true, watch); p.jump(); run(p, 0.3, AHEAD, true, watch); assert.ok(p.airborne && least > 5, `${least}`);
});
test('a wall stops a dodge, being thrown too, and there is none over a table', () => {
  const p = createPerson(FIGHTER); p.solid({ min: [0.5, 0, -2], max: [1, 3, 2] }); p.dodge(RIGHT); run(p, 0.12);
  assert.ok(!p.dodging && p.position.x < 0.23); run(p, 1);
  p.dodge({ x: -1, y: 0 }); p.shove(0, 3); assert.ok(!p.dodging && !p.dodge(RIGHT));
  const q = createPerson(FIGHTER); q.focus = { eye: [0, 1, 0] }; assert.equal(q.dodge(RIGHT), false);
});
test('who is led dodges when the other game says so', () => {
  const p = createPerson(FIGHTER), led = { x: 0, y: 0, z: 0, vx: 8, vy: 0, vz: 0, crouching: false, leaning: 0, sliding: false, dodging: true, air: false };
  p.led = led; run(p, 0.1); assert.ok(p.dodging?.x === 1); led.dodging = false; run(p, 0.1); assert.equal(p.dodging, null);
});

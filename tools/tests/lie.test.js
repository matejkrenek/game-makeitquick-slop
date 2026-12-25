// Lying on the ground (3d/lie.js of the engine): on what of the body somebody lies, how they get down and up, what a friend sees and what the opponent does with it
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { LYING, createLying, rollOf, sideOf } from '../../engine/3d/lie.js';
import { createFlow } from '../../engine/3d/flow.js';
import { createBrain } from '../../duel/brain.js';

const fake = `
class V { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } copy(o) { return this.set(o.x, o.y, o.z); } add(o) { return this.set(this.x + o.x, this.y + o.y, this.z + o.z); } }
class Q { copy() { return this; } setFromEuler() { return this; } multiply() { return this; } premultiply() { return this; } }
class R { set() { return this; } }
class O { constructor() { this.position = new V(); this.rotation = new R(); this.quaternion = new Q(); this.layers = { set() {} }; } add() {} updateProjectionMatrix() {} updateMatrixWorld() {} }
export { V as Vector3, Q as Quaternion, R as Euler, R as Matrix4, O as Group, O as PerspectiveCamera };
export class Box3 { constructor(min, max) { this.min = min; this.max = max; } copy() { return this; } expandByScalar() { return this; } }
export class Ray { constructor() { this.origin = new V(); this.direction = new V(); } intersectBox() { return null; } }`;
registerHooks({ resolve: (name, context, next) => name === 'three' ? { url: 'data:text/javascript,' + encodeURIComponent(fake), shortCircuit: true } : next(name, context) });
const { createPerson } = await import('../../engine/3d/person.js');

const FIGHTER = { eye: 1.62, low: 1.06, speed: 2.3, runSpeed: 5.6, aimSpeed: 1.2 }, DT = 1 / 120, STILL = { x: 0, y: 0 }, AHEAD = { x: 0, y: -1 }, BACK = { x: 0, y: 1 }, RIGHT = { x: 1, y: 0 };
const run = (p, seconds, move = STILL, hurry = false, each) => { for (let t = 0; t < seconds; t += DT) { p.update(DT, move, false, hurry); each?.(); } };
const down = (move, more = {}) => { const p = createPerson(FIGHTER); Object.assign(p, more); p.lie(); run(p, 1.2, move); return p; };
const wrap = a => a - Math.round(a / 2 / Math.PI) * 2 * Math.PI;

test('ahead is the belly, aside a side, back the back, and looking up is for the back too', () => {
  assert.equal(sideOf(rollOf(0)), 'belly'); assert.equal(sideOf(rollOf(Math.PI)), 'back'); assert.equal(sideOf(rollOf(0, 1.3)), 'back');
  const one = sideOf(rollOf(Math.PI / 2)), other = sideOf(rollOf(-Math.PI / 2));
  assert.deepEqual([one, other].sort(), ['left', 'right']);
});
test('the key lies down and gets up again, slowly enough to be seen and without a jump of the eyes', () => {
  const p = createPerson(FIGHTER); let was = p.height, most = 0, said = 0; const each = () => { most = Math.max(most, Math.abs(p.height - was)); was = p.height; }; p.onLie = () => said++;
  run(p, 0.5); p.lie(); run(p, 1, STILL, false, each);
  assert.ok(p.lying.on && p.lying.side === 'belly' && p.height < 0.45 && said === 1, `${p.height} ${said}`);
  p.lie(); run(p, 1.2, STILL, false, each);
  assert.ok(!p.lying && Math.abs(p.height - 1.62) < 0.02 && most < 0.05, `${p.height} ${most}`);
});
test('the head goes first: the way of the crawl turns the body, the eyes stay', () => {
  for (const [move, side] of [[AHEAD, ['belly']], [RIGHT, ['left', 'right']], [{ x: -1, y: 0 }, ['left', 'right']], [BACK, ['back']]]) {
    const p = down(STILL), yaw = p.yaw; run(p, 3, move);
    assert.ok(side.includes(p.lying.side), `${JSON.stringify(move)} ${p.lying.side}`); assert.equal(p.yaw, yaw);
    assert.ok(p.speed > 0.4 && p.speed < 1.4, `${p.speed}`);
    if (move !== AHEAD) assert.ok(Math.abs(wrap(p.lying.axis - Math.atan2(-move.x, -move.y))) < 0.2, `${p.lying.axis}`);
  }
});
test('who stays and looks around rolls over under the weapon and back', () => {
  const p = down(STILL), seen = new Set(); let was = p.lying.roll, most = 0;
  run(p, 6, STILL, false, () => { p.yaw += DT * 2 * Math.PI / 6; seen.add(p.lying.side); most = Math.max(most, Math.abs(wrap(p.lying.roll - was))); was = p.lying.roll; });
  assert.equal(seen.size, 4); assert.ok(most < 0.15, `${most}`);
});
test('a dive out of a run ends on the belly, out of a slide and on the way back it is the back', () => {
  const p = createPerson(FIGHTER); run(p, 1, AHEAD, true); p.lie(); run(p, 1.2, STILL); assert.equal(p.lying.side, 'belly'); assert.ok(p.position.z < -6.5 && p.speed < 0.2);
  const q = createPerson(FIGHTER); run(q, 1, AHEAD, true); q.duck(); run(q, 0.3); q.lie(); run(q, 1); assert.equal(q.lying.side, 'back');
  const r = createPerson(FIGHTER); run(r, 1, BACK); r.lie(); run(r, 1); assert.equal(r.lying.side, 'back');
});
test('a jump, a new hurry and the key of crouching get up, a held hurry does not', () => {
  const p = down(STILL); p.jump(); run(p, 1); assert.ok(!p.lying && p.height > 1.6);
  const q = down(STILL); run(q, 0.1, AHEAD, true); run(q, 1.5, AHEAD, true); assert.ok(!q.lying && q.speed > 5);
  const r = down(STILL); r.duck(); run(r, 1.2); assert.ok(!r.lying && r.crouching && Math.abs(r.height - 1.06) < 0.03, `${r.height}`);
  const s = createPerson(FIGHTER); run(s, 1, AHEAD, true); s.lie(); run(s, 1.5, AHEAD, true); assert.ok(s.lying.on);
});
test('a dodge aside rolls over the ground, the weapon cannot shoot meanwhile', () => {
  const p = down(STILL), from = p.position.x; assert.ok(p.dodge(RIGHT)); run(p, 0.2); assert.ok(p.lying.spinning && p.tucked > 0.3);
  run(p, 1); assert.ok(!p.lying.spinning && p.tucked < 0.05 && p.lying.side === 'belly' && Math.abs(p.position.x - from - LYING.spin.way) < 0.45, `${p.position.x - from}`);
});
test('under something low it stays down, and a new round begins on the feet', () => {
  const p = down(STILL); p.solid({ min: [-2, 0.7, -2], max: [2, 1, 2] }); p.lie(); p.jump(); run(p, 1); assert.ok(p.lying.on && p.position.y === 0);
  p.stand(); assert.equal(p.lying, null);
});
test('next to a wall the legs go around on the side that is free', () => {
  const turned = free => { const s = createLying(); s.begin(0, 0, 0, 1); for (let t = 0; t < 1.5; t += DT) s.step(DT, { yaw: 0, pitch: 0, dz: 1, v: 0.5, free }); return s.axis; };
  assert.ok(Math.abs(turned(1)) > 0.3 && turned(1) * turned(-1) < 0, `${turned(1)} ${turned(-1)}`);
});
test('a friend lies the same way', () => {
  const p = createPerson(FIGHTER), q = createPerson({ ...FIGHTER, outside: true }), led = { crouching: false, leaning: 0 }; q.led = led; let most = 0, off = 0;
  const go = (seconds, move, hurry = false) => { for (let t = 0; t < seconds; t += DT) {
    p.update(DT, move, false, hurry); const { gait, lying, position: { x, y, z } } = p; Object.assign(led, { x, y, z, vx: gait.vx, vy: p.vy, vz: gait.vz, air: p.airborne, sliding: p.sliding, dodging: !!p.dodging, lying: !!lying?.on, axis: lying?.axis ?? 0, spin: lying?.spin ?? 0 });
    q.yaw = p.yaw; q.pitch = p.pitch; q.update(DT, STILL, false, false); assert.ok(!!q.lying === !!p.lying || p.lying?.k < 0.05 || q.lying?.k < 0.05);
    most = Math.max(most, Math.abs(p.height - q.height)); if (lying?.k === 1) off = Math.max(off, Math.abs(wrap(lying.roll - q.lying.roll)));
  } };
  go(1, AHEAD, true); p.lie(); go(2, STILL); go(3, BACK); go(3, RIGHT); go(1, STILL); assert.ok(p.dodge(AHEAD)); go(1, STILL); p.lie(); go(1.2, STILL);
  assert.ok(most < 0.08 && off < 0.3 && !q.lying, `${most} ${off}`);
});
test('the opponent lies down now and then when it is far away, shoots from there and gets up again', () => {
  const many = {};
  for (const level of ['easy', 'hard']) {
    let s = 5, downs = 0, ups = 0, shots = 0, longest = 0, since = 0; const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const flow = createFlow({ min: [-14, -14], max: [14, 14], solids: [], radius: 0.36 }), brain = createBrain({ flow, solids: [], level, half: 13, random }), p = createPerson({ ...FIGHTER, outside: true }), d = 1 / 60; p.position.set(0, 0, 9);
    for (let i = 0; i < 60 * 400; i++) {
      const { x, y, z } = p.position, w = brain.think(d, { x, z, eye: y + p.height, yaw: p.yaw, pitch: p.pitch, aim: p.lying?.k === 1 ? 1 : 0, rounds: 9, full: 9, busy: false, speed: p.speed, sliding: p.sliding, dodging: p.dodging, lying: !!p.lying, rising: !!p.lying && !p.lying.on, thrown: false, air: p.airborne }, { x: 0, z: 0, eye: 1.6, chest: 1.2, down: false }), c = Math.cos(p.yaw), k = Math.sin(p.yaw);
      p.yaw = w.yaw; p.pitch = w.pitch;
      if (w.lie) { if (p.lying?.on) ups++; else downs++; p.lie(); }
      if (p.lying) { shots += w.fire; since += d; longest = Math.max(longest, since); } else since = 0;
      if (!p.sliding && !p.lying) p.crouching = w.crouch;
      if (w.slide && !p.sliding) p.duck();
      if (w.jump) p.jump();
      p.update(d, { x: w.x * c - w.z * k, y: w.x * k + w.z * c }, w.aim, w.run);
    }
    many[level] = downs; assert.ok(Math.abs(downs - ups) <= 1 && longest < 6, `${level} ${downs} ${ups} ${longest}`); if (level === 'hard') assert.ok(shots > 5, `${shots}`);
  }
  assert.ok(many.hard > many.easy, JSON.stringify(many));
});

// Up onto things that are too high to vault onto: the plan (3d/climb.js of the engine), the person who does it and what another game sees. three.js is replaced by the little of it the person needs
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { CLIMB, CLIMBS, findClimb, pickClimb, readClimb } from '../../engine/3d/climb.js';
import { handOn, placeAt } from '../../engine/3d/vault.js';
import { stateOf } from '../../duel/friend.js';

const fake = `
class V { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } copy(o) { return this.set(o.x, o.y, o.z); } add(o) { return this.set(this.x + o.x, this.y + o.y, this.z + o.z); } }
class Q { copy() { return this; } }
class R { set() { return this; } }
class O { constructor() { this.position = new V(); this.rotation = new R(); this.quaternion = new Q(); this.layers = { set() {} }; } add() {} updateProjectionMatrix() {} updateMatrixWorld() {} }
export { V as Vector3, Q as Quaternion, R as Euler, R as Matrix4, O as Group, O as PerspectiveCamera };
export class Box3 { constructor(min, max) { this.min = min; this.max = max; } }
export class Ray { constructor() { this.origin = new V(); this.direction = new V(); } intersectBox() { return null; } }`;
registerHooks({ resolve: (name, context, next) => name === 'three' ? { url: 'data:text/javascript,' + encodeURIComponent(fake), shortCircuit: true } : next(name, context) });
const { createPerson } = await import('../../engine/3d/person.js');

const DT = 1 / 60, AHEAD = { x: 0, y: -1 }, KINDS = Object.keys(CLIMBS);
const box = (near, deep, high, low = 0, wide = 4) => ({ min: { x: -wide / 2, y: low, z: -near - deep }, max: { x: wide / 2, y: high, z: -near } });
const from = (walls, more = {}) => findClimb(walls, { x: 0, y: 0, z: 0, dx: 0, dz: -1, ...more });
const run = (p, seconds, move, hurry = false, each) => { for (let t = 0; t < seconds; t += DT) { p.update(DT, move, false, hurry); each?.(); } };
const someone = (...walls) => { const p = createPerson({ climbs: {} }); p.walls.push(...walls); return p; };
const climber = (...walls) => { const p = someone(...walls); run(p, 0.1, AHEAD); p.jump(); return p; };

test('what can be climbed and what cannot', () => {
  for (const high of [1.45, 2, 2.6]) assert.ok(from([box(0.6, 3, high)]), String(high));
  const within = { min: [-3, -1], max: [3, 3] };
  for (const [why, walls, more] of [
    ['nothing is there', []], ['a vault does it', [box(0.6, 3, 1.2)]], ['too high', [box(0.6, 3, 2.75)]], ['too far', [box(1.6, 3, 2)]], ['too narrow to stand on', [box(0.6, 0.3, 2)]],
    ['no room up there', [box(0.6, 3, 2), box(0.6, 3, 6, 3.2)]], ['a shelf over the head', [box(0.6, 3, 2), box(0.1, 0.45, 3, 2.6)]], ['a wall behind the edge', [box(0.6, 3, 2), box(0.9, 0.2, 5)]],
    ['higher than anybody may', [box(0.6, 3, 2.3)], { highest: 2 }], ['out of the map', [box(0.6, 3, 2)], { within: { ...within, min: [-3, -0.9] } }], ['aslant past it', [box(0.6, 3, 2)], { dx: 0.8, dz: -0.6 }]
  ]) assert.equal(from(walls, more), null, why);
  assert.ok(from([box(0.6, 3, 2)], { within: { ...within, min: [-3, -2] } }));
});

test('every kind goes smoothly from the ground to the top, straight at the wall and never through it', () => {
  for (const id of KINDS) for (const high of [1.45, 2.3, 2.6]) for (const speed of [0, 2.3, 5.6]) for (const air of [false, true]) {
    if (air && high > CLIMB.reach) continue;
    const plan = from([box(0.65, 3, high)], { id, vz: -speed, air }), at = {}, n = Math.ceil(plan.time / DT), name = `${id} ${high} ${speed} ${air}`;
    assert.ok(plan.climb === id && plan.time > 0.6 && plan.time < 1.9, `${name} ${plan.time}`);
    let was = { x: 0, y: 0, z: 0 };
    for (let i = 1; i <= n; i++) {
      placeAt(plan, Math.min(plan.time, i * DT), at);
      assert.ok(Math.hypot(at.x - was.x, at.y - was.y, at.z - was.z) < 0.13, `${name}: a jump at ${i * DT}`);
      if (at.y + 1.62 < high) assert.ok(at.z > -0.65 + 0.12, `${name}: the head is in the wall, ${at.z} at ${at.y}`);
      was = { ...at };
    }
    assert.ok(Math.abs(was.y - high) < 1e-6 && was.z < -0.65 - 0.3, name);
  }
});

test('the kinds take turns and fit what is there', () => {
  const seen = new Set(), q = { speed: 5, high: 2.3, air: false, bare: false };
  for (let i = 0, last = ''; i < 300; i++) { const { id, vary } = readClimb(pickClimb(q, last)); assert.ok(id !== last && vary.every(v => Math.abs(v) <= 1)); seen.add(last = id); }
  assert.ok(seen.size >= 5 && !seen.has('climb-swing'));
  for (let i = 0; i < 50; i++) assert.ok(!['climb-pull', 'climb-step'].includes(readClimb(pickClimb({ ...q, bare: true })).id), 'no wall for the feet');
  for (const bad of ['', 'x', '-1', '1.5', '99000']) assert.equal(readClimb(bad), null);
});

test('Space climbs up, the person stands there and goes on', () => {
  for (const [high, hurry] of [[1.5, false], [2.3, true], [2.6, false]]) {
    const p = someone(box(3, 30, high)), said = [];
    p.onVault = plan => said.push(plan.kind); p.onVaultEnd = () => said.push('end');
    for (let t = 0; t < 4; t += DT) { p.update(DT, AHEAD, false, hurry); if (!said.length && p.position.z < -2.2) p.jump(); }
    assert.deepEqual(said, ['climb', 'end'], String(high));
    assert.ok(Math.abs(p.position.y - high) < 1e-9 && p.position.z < -4 && !p.vault && !p.airborne, `${p.position.y} ${p.position.z}`);
  }
});

test('without climbs, with busy hands or away from the wall it is a jump', () => {
  const plain = createPerson(); plain.walls.push(box(0.8, 3, 2)); run(plain, 0.1, AHEAD); plain.jump(); assert.ok(!plain.vault);
  const busy = someone(box(0.8, 3, 2)); busy.working = true; run(busy, 0.1, AHEAD); busy.jump(); assert.ok(!busy.vault);
  const back = someone(box(0.8, 3, 2)); run(back, 0.1, { x: 0, y: 1 }); back.jump(); assert.ok(!back.vault);
});

test('a second press in the air catches the edge', () => {
  const p = someone(box(3.4, 3, 2.3)); run(p, 0.3, AHEAD, true); p.jump(); assert.ok(!p.vault);
  for (let i = 0; i < 30 && !p.vault; i++) { p.update(DT, AHEAD, false, true); p.jump(); }
  assert.ok(p.climbing?.plan.air); run(p, 2); assert.equal(p.position.y, 2.3);
});

test('crouching or a kick lets go of the edge, but not once the arms are straight', () => {
  for (const how of ['duck', 'shove']) {
    const p = climber(box(0.8, 3, 2.3)); let fell = 0; p.onLetGo = () => fell++;
    assert.ok(p.climbing); run(p, 0.5);
    if (how === 'duck') p.duck(); else p.shove(0, 3);
    assert.ok(!p.vault && fell === 1, how); run(p, 1.5); assert.ok(p.position.y === 0 && p.position.z > -0.8 + 0.2, `${how} ${p.position.z}`);
  }
  const p = climber(box(0.8, 3, 2.3)); while (p.vault.t < p.vault.plan.at.over) p.update(DT, AHEAD); p.duck(); run(p, 1); assert.equal(p.position.y, 2.3);
});

test('nobody aims on the way up, and nobody leaves the map over its wall from up there', () => {
  const p = climber(box(0.8, 3, 2.3)); for (let i = 0; i < 40; i++) p.update(DT, AHEAD, true); assert.ok(p.climbing && p.aim < 0.02 && p.tucked > 0.5);
  const q = someone(box(0.8, 2, 2.3), box(2.8, 0.3, 3.3)); q.climbs = { within: { min: [-3, -2.7], max: [3, 3] } }; q.position.set(0, 2.3, -1.6);
  run(q, 0.3, AHEAD, true); for (let i = 0; i < 90; i++) { q.jump(); q.update(DT, AHEAD, false, true); assert.ok(q.position.z > -2.8, String(q.position.z)); }
});

test('the left hand hangs on the edge, then its palm pushes', () => {
  const plan = from([box(0.8, 3, 2.3)], { id: 'climb-pull' }), at = {}; let hangs = 0, pushes = 0;
  for (let t = 0; t < plan.time; t += DT) if (handOn({ plan, t }, 0, at, true)) { assert.ok(at.y === 2.3 && Math.abs(at.z + 0.81) < 1e-9 && at.x < 0); if (at.hooked > 0.5) hangs++; else pushes++; }
  assert.ok(hangs > 15 && pushes > 8, `${hangs} ${pushes}`);
});

test('another game sees the same climb', () => {
  for (const id of KINDS) for (const late of [0, 5]) {
    const a = someone(box(0.8, 3, 2.3)), b = someone(box(0.8, 3, 2.3)), sent = []; a.climbAs = id; let same = 0, off = 0;
    for (let i = 0; i < 170; i++) {
      if (i === 6) a.jump();
      a.update(DT, i < 100 ? AHEAD : { x: 0, y: 0 });
      const { x, y, z } = a.position, zero = { yaw: 0, pitch: 0, leaning: 0, axis: 0, spin: 0 };
      sent.push(stateOf({ ...zero, x, y, z, vx: a.gait.vx, vy: 0, vz: a.gait.vz, air: a.airborne, vaulting: !!a.vault, climb: a.climbing?.plan.seed ?? '' }));
      if (!sent[i - late]) continue;
      b.led = sent[i - late]; b.update(DT);
      if (b.climbing) { same++; assert.equal(b.climbing.plan.seed, b.led.climb || b.climbing.plan.seed); off = Math.max(off, Math.abs(b.position.y - b.led.y)); }
    }
    assert.ok(same > 30 && !b.vault && Math.abs(b.position.y - 2.3) < 0.02 && off < 0.25, `${id} ${same} ${off} ${b.position.y}`);
  }
  const s = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vy: 0, vz: 0, leaning: 0, axis: 0, spin: 0 };
  assert.equal(stateOf({ ...s, climb: '3042' }).climb, '3042'); for (const bad of [3, '<b>', '1234567', null]) assert.equal(stateOf({ ...s, climb: bad }).climb, '');
});

test('out of a run along a wall Space climbs what is ahead', () => {
  const side = { min: { x: 0.5, y: 0, z: -9 }, max: { x: 1, y: 4, z: 3 } }, p = someone(side, box(9, 3, 2.4, 0, 9)); let ran = 0;
  for (let t = 0; t < 4 && !p.climbing; t += DT) { if (t > 0.5 && !p.airborne) p.jump(); if (p.wallrun) { ran++; if (p.position.z < -7.9) p.jump(); } p.update(DT, { x: 0.25, y: -1 }, false, true); }
  assert.ok(p.climbing && !p.wallrun, `${ran} ${p.position.z}`); run(p, 2, AHEAD); assert.ok(p.position.y > 2.3, String(p.position.y));
});

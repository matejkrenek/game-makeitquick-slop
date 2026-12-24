// Going over things in the way: the plan (3d/vault.js of the engine), the person who does it, the whole body and the opponent of a duel. three.js is replaced by the little of it the person needs
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { findVault, handOn, placeAt } from '../../engine/3d/vault.js';
import { createFlow } from '../../engine/3d/flow.js';
import { createBrain } from '../../duel/brain.js';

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

const DT = 1 / 60, AHEAD = { x: 0, y: -1 }, BACK = { x: 0, y: 1 };
const box = (near, deep, high, low = 0, wide = 4) => ({ min: { x: -wide / 2, y: low, z: -near - deep }, max: { x: wide / 2, y: high, z: -near } });
const from = (walls, more = {}) => findVault(walls, { x: 0, y: 0, z: 0, dx: 0, dz: -1, speed: 0, ...more });
const run = (p, seconds, move, hurry = false, each) => { for (let t = 0; t < seconds; t += DT) { p.update(DT, move, false, hurry); each?.(); } };
const someone = (...walls) => { const p = createPerson(); p.walls.push(...walls); return p; };

test('what is in the way says how it is taken', () => {
  assert.equal(from([box(1.2, 0.3, 1)], { speed: 5.6 }).kind, 'swing');
  assert.equal(from([box(0.6, 0.9, 0.9)], { speed: 2 }).kind, 'step');
  assert.equal(from([box(0.6, 4, 1.1)], { speed: 2 }).kind, 'climb');
  for (const [why, walls] of Object.entries({
    'nothing is there': [], 'low enough to walk or jump onto': [box(0.6, 1, 0.3)], 'too high': [box(0.6, 0.3, 1.8)], 'too far': [box(3, 0.3, 1)],
    'under a shelf': [box(0.6, 0.3, 1), box(0.6, 0.3, 2.5, 1.5)], 'a wall behind it': [box(0.6, 0.3, 1.35), box(1.2, 1, 3)]
  })) assert.equal(from(walls), null, why);
});

test('the way over it has no jumps, stays above it and lands on the ground', () => {
  for (const speed of [0, 2.3, 5.6]) for (const [near, deep, high] of [[0.6, 0.3, 1], [0.7, 0.9, 0.9], [0.6, 3, 1.1], [0.7, 0.3, 0.5]]) {
    const plan = from([box(near, deep, high)], { speed }), at = {}, n = Math.ceil(plan.time / DT);
    let z = 0, y = 0;
    for (let i = 1; i <= n; i++) {
      placeAt(plan, Math.min(plan.time, i * DT), at);
      assert.ok(at.z <= z + 1e-9 && z - at.z < 0.16 && Math.abs(at.y - y) < 0.12, `${plan.kind} ${speed}: ${z} to ${at.z}, ${y} to ${at.y}`);
      ({ z, y } = at);
    }
    assert.ok(Math.abs(-z - plan.land) < 1e-6 && Math.abs(y - plan.floor) < 1e-6);
    assert.equal(plan.floor, plan.kind === 'climb' ? high : 0);
  }
});

test('a jump towards a thing goes over it and keeps the run', () => {
  const p = someone(box(4, 0.3, 1)), said = [];
  p.onVault = plan => said.push(plan.kind); p.onVaultEnd = () => said.push('end'); p.onJump = () => said.push('jump');
  while (p.position.z > -2.8) p.update(DT, AHEAD, false, true);
  p.jump();
  run(p, 1, AHEAD, true, () => assert.ok(p.position.y >= 0));
  assert.deepEqual(said, ['swing', 'end']);
  assert.ok(p.position.z < -5.5 && p.position.y === 0 && p.speed > 4.8 && !p.vault, `${p.position.z} ${p.speed}`);
});

test('without a key, away from it or with nothing in the way it is only a jump', () => {
  for (const move of [undefined, { x: 0, y: 1 }]) { const p = someone(box(0.7, 0.3, 1)); let over = 0; p.onVault = () => over++; p.jump(); run(p, 1, move); assert.equal(over, 0); }
});

test('from a crouch and out of a slide, and into a slide behind it', () => {
  const p = someone(box(0.8, 0.4, 0.9)); p.crouching = true; run(p, 0.5); run(p, 0.1, AHEAD); p.jump(); run(p, 1.2, AHEAD);
  assert.ok(p.position.z < -1.4, String(p.position.z));
  const q = someone(box(5, 0.3, 1)); let slid = false;
  while (q.position.z > -3) q.update(DT, AHEAD, false, true);
  q.duck(); run(q, 0.15, AHEAD, true); assert.ok(q.sliding); q.jump(); q.update(DT, AHEAD, false, true);
  assert.ok(q.vault && !q.sliding);
  q.duck(); run(q, 1, AHEAD, true, () => { slid ||= q.sliding && q.position.z < -5.3; });
  assert.ok(slid);
});

test('the left hand is on the top of it, and only while it can reach it', () => {
  const p = someone(box(0.8, 0.3, 1)), spot = {}; let held = 0;
  run(p, 0.1, AHEAD); p.jump();
  run(p, 1, AHEAD, false, () => { const at = p.vault && handOn(p.vault, 0, spot); if (at) { held++; assert.ok(at.y === 1 && at.z < -0.8 && at.z > -1.1 && at.x < 0); } });
  assert.ok(held > 10 && held < 50, String(held));
});

test('backwards: onto what is behind, over it or up, with the eyes where they were', () => {
  for (const [deep, high, kind] of [[0.35, 0.95, 'sit'], [0.35, 0.55, 'step'], [3, 1, 'climb'], [3, 0.6, 'climb']]) for (const aiming of [false, true]) {
    const p = someone(box(1.2, deep, high)), said = []; p.yaw = Math.PI; p.onVault = plan => said.push(plan);
    run(p, 0.25, BACK); p.jump();
    let y = 0;
    for (let t = 0; t < 1.6; t += DT) { p.update(DT, BACK, aiming); assert.ok(Math.abs(p.position.y - y) < 0.12 && p.yaw === Math.PI); y = p.position.y; }
    assert.equal(said.length, 1); assert.ok(said[0].back && said[0].kind === kind, said[0].kind);
    assert.ok(kind === 'climb' ? p.position.y === high : p.position.z < -1.2 - deep && p.position.y === 0, `${kind} ${p.position.z} ${p.position.y}`);
  }
  assert.equal(from([box(0.6, 0.3, 1.3)], { back: true }), null, 'too high for the hips'); assert.ok(from([box(0.6, 0.3, 1.3)]));
});

test('aside it is only a jump, and backwards the hand is behind him at his left', () => {
  const p = someone(box(0.7, 0.3, 0.95)); let over = 0; p.yaw = Math.PI / 2; p.onVault = () => over++; run(p, 0.05, { x: 1, y: 0 }); p.jump(); run(p, 1, { x: 1, y: 0 }); assert.equal(over, 0);
  const q = someone(box(0.8, 0.35, 0.95)), spot = {}; let held = 0; q.yaw = Math.PI;
  run(q, 0.1, BACK); q.jump();
  run(q, 1.2, BACK, false, () => { if (q.vault && handOn(q.vault, 0, spot)) { held++; assert.ok(spot.y === 0.95 && spot.z < -0.8 && spot.z > -1.15 && spot.x > 0); } });   // he looks to +Z, so his left is +X
  assert.ok(held > 10, String(held));
});

for (const back of [false, true]) test(`a friend who goes over it ${back ? 'backwards ' : ''}online ends where they said`, () => {
  const walls = box(4, 0.3, 1), a = someone(walls), b = someone(walls), way = back ? BACK : AHEAD; let both = 0;
  if (back) a.yaw = b.yaw = Math.PI;
  while (a.position.z > -2.8) a.update(DT, way, false, true);
  a.jump();
  run(a, 1.4, way, true, () => {
    const { x, y, z } = a.position, { vx, vz } = a.gait;
    b.led = { x, y, z, vx, vy: 0, vz, crouching: false, leaning: 0, sliding: false, air: a.airborne, vaulting: !!a.vault };
    b.update(DT); both += a.vault && b.vault ? 1 : 0; if (a.vault && b.vault) assert.ok(a.vault.plan.kind === b.vault.plan.kind && b.vault.plan.back === back);
    assert.ok(Math.hypot(b.position.x - x, b.position.y - y, b.position.z - z) < 0.05);
  });
  assert.ok(both > 20 && !b.vault, String(both));
});

test('the opponent goes over a wall in its way, and around one that is too high', () => {
  for (const [high, over] of [[1, true], [2.2, false]]) {
    const walls = [{ min: { x: -2, y: 0, z: -0.15 }, max: { x: 2, y: high, z: 0.15 } }], p = someone(...walls), flow = createFlow({ min: [-10, -10], max: [10, 10], solids: walls, radius: 0.36 });
    const brain = createBrain({ flow, solids: walls, spots: [[0, -6]], random: () => 0.4 }); let vaults = 0;
    p.position.set(0, 0, 1.6); p.onVault = () => vaults++;
    for (let t = 0; t < 4; t += DT) {
      const { x, z } = p.position, wish = brain.think(DT, { x, z, eye: 1.6, yaw: p.yaw, pitch: 0, aim: 0, rounds: 9, full: 9, busy: false, over: p.overThere, vaulting: !!p.vault }, { x: 0, z: 9, eye: 1.6, chest: 1.2, down: true });
      const s = Math.sin(p.yaw), c = Math.cos(p.yaw);
      p.yaw = wish.yaw;
      if (wish.jump) p.jump();
      p.update(DT, { x: wish.x * c - wish.z * s, y: wish.x * s + wish.z * c }, false, wish.run);
      if (z < -5) break;
    }
    assert.equal(vaults > 0, over, `${vaults} over ${high}`);
    assert.ok(p.position.z < -3, String(p.position.z));
  }
});

test('the opponent gets away backwards over a wall behind it and goes on aiming', () => {
  const walls = [{ min: { x: -3, y: 0, z: -1.5 }, max: { x: 3, y: 0.95, z: -1.2 } }], p = someone(...walls), flow = createFlow({ min: [-10, -10], max: [10, 10], solids: walls, radius: 0.36 });
  const brain = createBrain({ flow, solids: walls, spots: [[0, -6]], random: () => 0.3 }), foe = { x: 0, z: 2.5, eye: 1.6, chest: 1.2, down: false }; let plan = null, off = 0;
  p.yaw = Math.PI; p.onVault = o => { plan = o; };
  for (let t = 0; t < 5 && !(plan && !p.vault); t += DT) {
    const { x, z } = p.position, wish = brain.think(DT, { x, z, eye: p.position.y + p.height, yaw: p.yaw, pitch: p.pitch, aim: p.aim, rounds: 9, full: 9, busy: false, over: p.overThere, vaulting: !!p.vault }, foe), s = Math.sin(p.yaw), c = Math.cos(p.yaw);
    p.yaw = wish.yaw; p.pitch = wish.pitch;
    if (wish.jump) p.jump();
    p.update(DT, { x: wish.x * c - wish.z * s, y: wish.x * s + wish.z * c }, wish.aim, wish.run);
    if (p.vault) off = Math.max(off, Math.abs(Math.sin(p.yaw - Math.atan2(p.position.x - foe.x, p.position.z - foe.z))));
  }
  assert.ok(plan?.back && p.position.z < -1.5, `${plan?.kind} ${p.position.z}`); assert.ok(off < 0.25, String(off));
});

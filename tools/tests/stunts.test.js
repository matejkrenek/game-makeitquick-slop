// Rolls and flips (3d/stunts.js of the engine): when they come, where they go, how the eyes come back, and what another game sees
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { STUNTS, eyesOf, pickStunt, seedOf, seeded, startStunt, wayOf } from '../../engine/3d/stunts.js';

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
const all = Object.values(STUNTS), moveOf = way => ({ ahead: AHEAD, back: BACK, aside: RIGHT })[way];

test('every one has what it needs, goes around once and begins and ends as somebody who stands', () => {
  for (const kind of all) {
    assert.ok(['roll', 'flip'].includes(kind.of) && ['ahead', 'back', 'aside'].includes(kind.way) && kind.name && kind.go >= 0, kind.id);
    const s = startStunt(kind), to = {};
    const low = kind.fits && !kind.fits({ speed: 0, high: 0, low: false }) && !kind.fits({ speed: 6, high: 0, low: false }) && !kind.fits({ speed: 6, high: 2, low: false });   // only out of a crouch
    eyesOf(s, to); assert.ok(Math.abs(to.y - (low ? 1.1 : 1.62)) < 0.08 && Math.hypot(to.x, to.z) < 0.03, `${kind.id} begins at ${to.y}`);
    if (kind.of === 'roll') s.t = kind.time; else Object.assign(s, { t: 2, off: true, u: 1, landed: kind.ends });
    s.middle = kind.middle?.(s) ?? 1; eyesOf(s, to);
    assert.ok(Math.abs(to.y - 1.62) < 0.03 && Math.hypot(to.x, to.z) < 0.03, `${kind.id} ends at ${to.x} ${to.y} ${to.z}`);
    const turn = { pitch: 0, yaw: 0, roll: 0 }; kind.whole(s, turn);
    assert.ok(Math.abs(Math.abs(turn.pitch) + Math.abs(turn.roll) - 2 * Math.PI) < 0.02, kind.id);
  }
});
test('each goes its way, ends on the feet, and the eyes never jump', () => {
  for (const kind of all) for (const from of ['stand', 'run', 'crouch']) {
    const p = createPerson(FIGHTER), move = moveOf(kind.way); let whole = null, was, jump = 0, low = 9; p.onStuntEnd = (k, w) => whole = w;
    p.crouching = from === 'crouch'; run(p, 1, from === 'run' ? move : STILL, from === 'run');
    const { x, z } = p.position; was = p.position.y + p.height;
    assert.ok(p.stunt(kind.id, { move }), kind.id);
    run(p, 2, STILL, false, () => { const y = p.position.y + p.height; jump = Math.max(jump, Math.abs(y - was)); low = Math.min(low, y); was = y; });
    const dx = p.position.x - x, dz = p.position.z - z, far = Math.hypot(dx, dz), name = `${kind.id} ${from}`;
    assert.ok(whole && !p.stunting && p.position.y === 0 && Math.abs(p.height - 1.62) < 0.02 && p.tucked < 0.01, name);
    assert.ok((dx * move.x + dz * move.y) / far > 0.95 && far > 0.7 && far < 7.5, `${name} ${far}`);
    assert.ok(jump < 0.12 && low > 0.1, `${name} ${jump} ${low}`);
  }
});
test('the key of the dodge again in it is a roll, once it is only a dodge', () => {
  const p = createPerson(FIGHTER); run(p, 1, AHEAD, true); assert.equal(p.roll(AHEAD), false); p.dodge(AHEAD); run(p, 0.1, AHEAD, true);
  assert.ok(p.roll(AHEAD) && !p.dodging && p.stunting.kind.of === 'roll' && p.stunting.kind.way === 'ahead');
  run(p, 1.5, AHEAD, true); assert.ok(!p.stunting && p.speed > 5);
});
test('pressed twice in the air it is a roll on the ground', () => {
  const p = createPerson(FIGHTER); run(p, 1, AHEAD, true); p.jump(); run(p, 0.2, AHEAD, true); assert.equal(p.roll(AHEAD), false); p.dodge(AHEAD); run(p, 0.05, AHEAD, true);
  assert.ok(p.roll(AHEAD) && !p.stunting); run(p, 0.5, AHEAD, true); assert.equal(p.stunting?.kind.of, 'roll');
});
test('the key of the jump again right after the ground is a flip where the controls go, later it is not', () => {
  for (const [move, way] of [[AHEAD, 'ahead'], [BACK, 'back'], [RIGHT, 'aside'], [STILL, 'back']]) {
    const p = createPerson(FIGHTER); run(p, 0.5, move); assert.equal(p.flip(move), false); p.jump(); run(p, 0.12, move);
    assert.ok(p.flip(move) && p.stunting.kind.of === 'flip' && p.stunting.kind.way === way, way);
    let top = 0; run(p, 1.6, move, false, () => top = Math.max(top, p.position.y)); assert.ok(!p.stunting && top > 0.5 && top < 1, `${top}`);
  }
  const p = createPerson(FIGHTER); p.jump(); run(p, 0.5); assert.ok(p.airborne && !p.flip(AHEAD));
});
test('no flip under a low ceiling or into a wall, a roll goes under a table and stays low there', () => {
  const flip = pickStunt('flip', 'ahead', { speed: 3, high: 0, low: false }).id, p = createPerson(FIGHTER); p.solid({ min: [-3, 2, -3], max: [3, 2.2, 3] }); assert.equal(p.stunt(flip, { move: AHEAD }), false);
  const q = createPerson(FIGHTER); q.solid({ min: [-3, 0, -1.4], max: [3, 3, -1] }); assert.equal(q.stunt(flip, { move: AHEAD }), false); assert.ok(q.stunt('flip-back', { move: BACK }));
  const w = createPerson(FIGHTER); w.solid({ min: [-0.6, 0, -0.8], max: [0.6, 3, -0.5] }); assert.equal(w.stunt('roll-front', { move: AHEAD }), false);
});
test('a flip lasts until the ground is there, also lower than it began', () => {
  const p = createPerson(FIGHTER), box = p.solid({ min: [-1, 0, -0.5], max: [1, 1, 1] }); p.position.set(0, 1, 0); run(p, 0.3);
  assert.equal(p.position.y, box.max.y); assert.ok(p.stunt('flip-front', { move: AHEAD })); let s = null; p.onStuntEnd = (k, whole) => assert.ok(whole);
  let end = 0; run(p, 2, STILL, false, () => { if (p.stunting) s = p.stunting; if (s && p.stunting && s.landed < 0) end = s.air; });
  assert.ok(p.position.y === 0 && end > 0.85 && !p.stunting, `${end}`);
});
test('other moves wait for its end: a slide and a jump come right out of a roll, a strike does not break it', () => {
  for (const [what, said] of [['duck', 'slide'], ['jump', 'jump']]) {
    const p = createPerson(FIGHTER), heard = []; p.onSlide = () => heard.push('slide'); p.onJump = () => heard.push('jump'); run(p, 1, AHEAD, true);
    p.stunt('roll-front', { move: AHEAD }); run(p, 0.5, AHEAD, true); p[what](); assert.ok(p.stunting && !p.strike({ id: 'x', time: 1, lands: 0.5 }));
    run(p, 0.4, AHEAD, true); assert.deepEqual(heard, [said]); assert.ok(!p.stunting && !p.crouching || said === 'slide');
  }
});
test('who is thrown upside down falls, a new round ends it', () => {
  const p = createPerson(FIGHTER); p.stunt('flip-back', { move: BACK }); run(p, 0.5); p.shove(0, 5); assert.ok(p.tumble && !p.stunting);
  const q = createPerson(FIGHTER); q.stunt('roll-front', { move: AHEAD }); run(q, 0.3); q.stand(); run(q, 0.5); assert.ok(!q.stunting && Math.abs(q.height - 1.62) < 0.02);
});
test('rolling and flipping all the time is not quicker than a sprint', () => {
  for (const id of ['roll-front', 'flip-front']) {
    const p = createPerson(FIGHTER); run(p, 1, AHEAD, true); const from = p.position.z; run(p, 10, AHEAD, true, () => p.stunt(id, { move: AHEAD })); const v = (from - p.position.z) / 10; assert.ok(v < 5.7, `${id} ${v}`);
  }
});
test('one number says how it went, another game does the same', () => {
  const { move, vary } = seeded(seedOf({ x: 1, y: 0 }, 0.4)); assert.ok(Math.abs(move.x - 1) < 0.01 && Math.abs(move.y) < 0.01 && vary.every(v => v >= -1 && v <= 1));
  assert.deepEqual(seeded(90.4).vary, vary);
  for (const kind of all) {
    const p = createPerson(FIGHTER), q = createPerson({ ...FIGHTER, outside: true }); let seed; p.yaw = q.yaw = 0.8; p.onStunt = s => { seed = s.seed; };
    assert.ok(p.stunt(kind.id, { move: moveOf(kind.way) })); const led = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, crouching: false, leaning: 0, air: false }; q.led = led; assert.ok(q.stunt(kind.id, { seed }));
    assert.ok(Math.abs(p.stunting.x - q.stunting.x) < 0.01 && Math.abs(p.stunting.z - q.stunting.z) < 0.01 && p.stunting.side === q.stunting.side); assert.deepEqual(p.stunting.vary, q.stunting.vary);
    let most = 0; for (let t = 0; t < 2; t += DT) { p.update(DT, STILL); const g = p.gait; Object.assign(led, { x: p.position.x, y: p.position.y, z: p.position.z, vx: g.vx, vy: p.vy, vz: g.vz, air: p.airborne }); q.update(DT, STILL); most = Math.max(most, Math.abs(p.height - q.height)); }
    assert.ok(!q.stunting && most < 0.2, `${kind.id} ${most}`);
  }
  assert.equal(wayOf('roll', RIGHT), 'ahead');
});

test('a roll ahead is the one that fits what comes before it, and there is one for everything', () => {
  const ids = q => { const seen = new Set(); let last = ''; for (let i = 0; i < 60; i++) seen.add(last = pickStunt('roll', 'ahead', { speed: 0, high: 0, low: false, ...q }, last).id); return [...seen].sort().join(' '); };
  assert.equal(ids({}), 'roll-front roll-knee roll-tuck');
  assert.equal(ids({ speed: 5.6 }), 'roll-dive roll-front');
  assert.equal(ids({ low: true }), 'roll-low');
  assert.equal(ids({ high: 1.5 }), 'roll-land');
});
test('a roll back comes in several ways, and in the one with the weapon up on the back the player can shoot', () => {
  const back = all.filter(k => k.of === 'roll' && k.way === 'back'); assert.ok(back.length >= 4);
  for (const kind of back) {
    const p = createPerson(FIGHTER); run(p, 1); p.stunt(kind.id, { move: BACK });
    let ready = 0; run(p, kind.time, STILL, false, () => { if (p.stunting && p.tucked < 0.3 && p.height < 0.8) ready += DT; });
    assert.ok(kind.aims ? ready > 0.25 : ready < 0.15, `${kind.id} ${ready}`);
  }
});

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
import { createFlow } from '../../engine/3d/flow.js';
import { createBrain } from '../../duel/brain.js';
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
  assert.ok(time > 0.65 && time < 1 && z - p.position.z > 2.8 && z - p.position.z < 4.4, `${time} s ${z - p.position.z} m`);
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
const FAST = { speed: 2.3, runSpeed: 5.6, aimSpeed: 1.2 };
// Presses the keys at the given times, { s: 'duck' or 'jump' }, and returns the lowest and the highest speed from the first of them on
function chain(p, keys, seconds, move = AHEAD, hurry = () => true, aim = () => false) {
  const left = Object.entries(keys).map(([t, key]) => [+t, key]).sort((a, b) => a[0] - b[0]), said = []; let low = 99, high = 0;
  p.onSlide = () => said.push('slide'); p.onJump = () => said.push('jump');
  for (let t = 0; t < seconds; t += 1 / 60) { while (left.length && left[0][0] <= t) p[left.shift()[1]](); p.update(1 / 60, move, aim(t), hurry(t)); low = Math.min(low, p.speed); high = Math.max(high, p.speed); }
  return { low, high, said };
}
test('slide, jump, slide, jump, slide stays over 5 m/s and never gets quicker', () => {
  const p = createPerson(FAST); run(p, 1.5, AHEAD, true);
  const { low, high, said } = chain(p, { 0: 'duck', 0.4: 'jump', 0.6: 'duck', 1.4: 'jump', 1.6: 'duck' }, 2.4);
  assert.deepEqual(said, ['slide', 'jump', 'slide', 'jump', 'slide']);
  assert.ok(low > 5 && high < 5.6 * 1.2 + 0.01, `${low} ${high}`);
});
test('somebody who only slides and jumps is not quicker than a sprint in the end', () => {
  for (const wait of [0.02, 0.2, 0.4]) {
    const p = createPerson(FAST); run(p, 1.5, AHEAD, true);
    let top = 0, down = 0;
    const go = seconds => run(p, seconds, AHEAD, true, () => { top = Math.max(top, p.speed); down = p.sliding ? down + 1 / 60 : 0; if (p.airborne) p.duck(); else if (down > wait) p.jump(); else if (!p.sliding) p.duck(); });
    go(3); const from = p.position.z; go(10);
    assert.ok(top < 6.73 && (from - p.position.z) / 10 < 5.65, `${wait}: ${top} ${(from - p.position.z) / 10}`);
  }
});
test('the key of crouching at any time of a jump out of a run is a slide on the ground, never a crouch, also when it is pressed again and again', () => {
  for (const first of ['jump', 'duck']) for (let at = 0.02; at < 0.56; at += 0.04) for (const more of [0, 1, 3]) {
    const p = createPerson(FAST); run(p, 1.5, AHEAD, true);
    if (first === 'duck') { p.duck(); run(p, 0.25, AHEAD, true); }
    p.jump(); run(p, at, AHEAD, true); assert.ok(p.airborne);
    for (let i = 0; i <= more; i++) p.duck();
    assert.ok(!p.crouching); let slid = false; run(p, 2.2, AHEAD, true, () => { slid ||= p.sliding; assert.ok(p.sliding || !p.crouching); });
    assert.ok(slid && !p.sliding && p.speed > 5, `${first} ${at} ${more}`);
  }
});
test('right after a slide and in the first steps of a run the key waits for a slide, against a wall it is a crouch', () => {
  const { p } = slider(FAST); p.duck(); run(p, 0.1, AHEAD, true); p.duck(); assert.ok(!p.crouching && !p.sliding);
  run(p, 0.5, AHEAD, true); assert.ok(p.sliding);
  const q = createPerson(FAST); run(q, 0.05, AHEAD, true); q.duck(); run(q, 0.4, AHEAD, true); assert.ok(q.sliding);
  const w = createPerson(FAST); w.solid({ min: [-1, 0, -1], max: [1, 3, -0.3] }); run(w, 0.5, AHEAD, true); w.duck(); run(w, 0.6, AHEAD, true); assert.ok(w.crouching && !w.sliding);
});
test('in a walk the key in the air crouches', () => {
  const p = createPerson(FAST); run(p, 1, AHEAD); p.jump(); run(p, 0.2, AHEAD); p.duck(); assert.ok(p.crouching); run(p, 1, AHEAD); assert.ok(p.crouching && !p.sliding);
});
test('a slide aside goes aside', () => {
  for (const x of [-1, 1]) {
    const p = createPerson(FAST); run(p, 1.5, { x, y: 0 }, true); const from = p.position.x; p.duck(); assert.ok(p.sliding);
    run(p, 0.5, { x, y: 0 }, true); assert.ok(p.sliding && (p.position.x - from) * x > 2.8 && Math.abs(p.position.z) < 0.01);
  }
});
test('a jump out of a slide keeps its speed without keys and while aiming, turning it wins nothing, and braking works', () => {
  for (const [move, aim] of [[{ x: 0, y: 0 }, false], [AHEAD, true], [{ x: 1, y: 0 }, false]]) {
    const { p } = slider(FAST); run(p, 0.3, AHEAD, true); const v = p.speed; p.jump();
    for (let i = 0; i < 28; i++) { p.update(1 / 60, move, aim, !aim); assert.ok(p.speed <= v + 0.01); }
    assert.ok(p.airborne && p.speed > v - 0.7 && p.speed > 5.3, `${p.speed} ${v}`);
    p.duck(); run(p, 0.2, move, !aim); assert.ok(p.sliding && p.speed > 5);
  }
  const { p } = slider(FAST); run(p, 0.2, AHEAD, true); const v = p.speed; p.jump(); run(p, 0.45, { x: 0, y: 1 }, true); assert.ok(p.speed < v - 1.5);
});
test('the weapon stays up from a slide into the jump behind it, and getting up into a run does not stop', () => {
  const { p } = slider(FAST); run(p, 0.4, AHEAD, true); p.jump(); run(p, 0.55, AHEAD, true, () => assert.ok(p.carry < 0.3)); assert.ok(p.airborne && p.carry < 0.05, `${p.carry}`);
  const { p: q } = slider(FAST); let low = 9; run(q, 1.6, AHEAD, true, () => { low = Math.min(low, q.speed); }); assert.ok(low > 3.2 && q.speed > 5.4, `${low}`);
});
test('a jump and the key of crouching right after each other: the later one counts, nobody slides in the air', () => {
  for (const keys of [['duck', 'jump'], ['jump', 'duck']]) for (const at of [0.4, 0.5, 0.56]) {
    const p = createPerson(FAST); run(p, 1.5, AHEAD, true); p.jump(); run(p, at, AHEAD, true); for (const k of keys) p[k]();
    run(p, 1.5, AHEAD, true, () => assert.ok(!(p.sliding && p.airborne)));
  }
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
    assert.ok(far > 1.8 && far < 2.3 && Math.abs(a / far - x) < 0.02 && Math.abs(b / far - z) < 0.02, `${a} ${b}`);
    assert.ok(most > 6.8); run(p, 0.5); assert.ok(!p.dodging && p.speed < 0.1);
  }
});
test('dodges need a rest, one pressed a little too early waits for it, one long before does not', () => {
  const p = createPerson(FIGHTER); let n = 0; p.onDodge = () => n++;
  p.dodge(RIGHT); run(p, 0.36); p.dodge(RIGHT); run(p, 0.1); assert.equal(n, 1); run(p, 0.5); assert.equal(n, 1);
  p.dodge(RIGHT); assert.equal(n, 2); run(p, 0.7); p.dodge(RIGHT); run(p, 0.2); assert.equal(n, 3);
});
test('a dodge pressed in the air begins on the ground, and the weapon stays up in it', () => {
  const p = createPerson(FIGHTER); run(p, 1, AHEAD, true); p.jump(); run(p, 0.45, AHEAD, true);
  assert.ok(p.airborne && p.dodge(RIGHT) && !p.dodging); let up = 1;
  run(p, 0.45, AHEAD, true, () => { if (p.dodging) up = p.carry; });
  assert.ok(up < 0.12, `${up}`);
});
test('dodge, slide, jump, slide and dodge again never go under 5 m/s', () => {
  for (const way of [AHEAD, RIGHT]) {
    const p = createPerson(FIGHTER), said = []; let least = 9, most = 0; p.onSlide = () => said.push('slide'); p.onJump = () => said.push('jump'); p.onDodge = () => said.push('dodge');
    const on = s => run(p, s, way, true, () => { least = Math.min(least, p.speed); most = Math.max(most, p.speed); });
    run(p, 1, way, true); p.dodge(way); on(0.28); p.duck(); on(0.4); p.jump(); on(0.3); p.duck(); on(0.7); p.dodge(way); on(0.3); p.jump(); on(0.7);
    assert.deepEqual(said, ['dodge', 'slide', 'jump', 'slide', 'dodge', 'jump']); assert.ok(least > 5 && most < 7.6, `${least} ${most}`);
  }
});
test('dodging all the time is hardly quicker than a sprint, alone and with slides', () => {
  for (const slides of [false, true]) {
    const p = createPerson(FIGHTER); run(p, 1, AHEAD, true); const from = p.position.z; let t = 0;
    run(p, 12, AHEAD, true, () => { t += 1 / 60; p.dodge(AHEAD); if (slides && p.dodging?.t > 0.25) p.duck(); if (p.sliding && slides && t % 0.5 < 0.02) p.jump(); });
    const v = (from - p.position.z) / 12; assert.ok(v < 5.6 * (slides ? 1.07 : 1.05), `${v}`);
  }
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
test('the opponent jumps out of a slide into the next one, only on a harder level, and aims on the way', () => {
  const chains = {}, slides = {};
  for (const level of ['easy', 'normal', 'hard']) {
    let s = 77; const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const flow = createFlow({ min: [-14, -14], max: [14, 14], solids: [], radius: 0.36 }), brain = createBrain({ flow, solids: [], level, half: 13, random }), p = createPerson({ ...FAST, outside: true });
    chains[level] = slides[level] = 0; let aimed = false;
    p.onSlide = () => slides[level]++; p.position.set(0, 0, 8);
    for (let t = 0; t < 120; t += 1 / 60) {
      const { x, y, z } = p.position, w = brain.think(1 / 60, { x, z, eye: y + p.height, yaw: p.yaw, pitch: p.pitch, aim: p.aim, rounds: 9, full: 9, busy: false, speed: p.speed, sliding: p.sliding, thrown: false, air: p.airborne }, { x: 0, z: 0, eye: 1.6, chest: 1.2, down: false });
      const c = Math.cos(p.yaw), k = Math.sin(p.yaw), was = p.sliding;
      p.yaw = w.yaw; p.pitch = w.pitch; aimed ||= p.sliding && w.aim;
      if (!p.sliding) p.crouching = w.crouch;
      if (w.slide && !p.sliding) p.duck();
      if (w.jump) { if (was) chains[level]++; p.jump(); }
      p.update(1 / 60, { x: w.x * c - w.z * k, y: w.x * k + w.z * c }, w.aim, w.run);
    }
    assert.ok(aimed, level);
  }
  assert.equal(chains.easy, 0);
  assert.ok(chains.normal > 0 && chains.hard > chains.normal && slides.hard > slides.normal && slides.normal > slides.easy, JSON.stringify({ chains, slides }));
});
test('the opponent dodges aside when somebody it sees shoots, not at once, more often on a harder level', () => {
  const many = {};
  for (const level of ['easy', 'normal', 'hard']) {
    let s = 5; const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const flow = createFlow({ min: [-14, -14], max: [14, 14], solids: [], radius: 0.36 }), brain = createBrain({ flow, solids: [], level, half: 13, random }), p = createPerson({ ...FAST, outside: true });
    many[level] = 0; p.position.set(0, 0, 8); let shot = -9;
    for (let i = 0; i < 60 * 120; i++) {
      if (i % 40 === 0) { brain.alarm(); shot = i; }
      const { x, y, z } = p.position, foe = { x: 0, z: 0, eye: 1.6, chest: 1.2, down: false };
      const w = brain.think(1 / 60, { x, z, eye: y + p.height, yaw: p.yaw, pitch: p.pitch, aim: p.aim, rounds: 9, full: 9, busy: false, speed: p.speed, sliding: p.sliding, dodging: p.dodging, thrown: false, air: p.airborne }, foe), c = Math.cos(p.yaw), k = Math.sin(p.yaw);
      p.yaw = w.yaw; p.pitch = w.pitch;
      if (w.dodge) {
        many[level]++;
        assert.ok(i - shot >= 5, 'it takes a moment');
        assert.ok(Math.abs(w.dodge.x * x + w.dodge.z * z) < 0.5 * Math.hypot(x, z), 'aside');
        assert.ok(p.dodge({ x: w.dodge.x * c - w.dodge.z * k, y: w.dodge.x * k + w.dodge.z * c }));
      }
      if (!p.sliding) p.crouching = w.crouch;
      if (w.slide && !p.sliding) p.duck();
      if (w.jump) p.jump();
      p.update(1 / 60, { x: w.x * c - w.z * k, y: w.x * k + w.z * c }, w.aim, w.run);
    }
  }
  assert.ok(many.easy < many.normal && many.normal < many.hard, JSON.stringify(many));
});
test('somebody who is held hardly gets away, sees who it is, and can still be thrown over', () => {
  const p = createPerson(), by = { x: 0, z: 0.7, vx: 0, vz: 0 };   // right behind the back
  p.held = by; run(p, 1, AHEAD, true); p.jump(); assert.equal(p.dodge(AHEAD), false); p.duck(); assert.equal(p.lie(), false); run(p, 0.2, AHEAD, true);
  assert.ok(Math.hypot(p.position.x, p.position.z) < 0.4 && !p.airborne && !p.crouching && !p.sliding, `${p.position.x} ${p.position.z}`);
  const off = Math.atan2(p.position.x - by.x, p.position.z - by.z) - p.yaw;
  assert.ok(Math.abs(off - Math.round(off / (2 * Math.PI)) * 2 * Math.PI) < 0.65, `${off}`);
  p.held = null; p.knock(0, -2); assert.equal(p.tumble?.name, 'back');
  run(p, 3, AHEAD, true); assert.ok(!p.tumble && p.speed > 4.5);
});

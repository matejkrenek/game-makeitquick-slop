// Getting somebody up in the zombies with friends, arena/help.js and person.wake() of the engine
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPerson } from '../../engine/3d/person.js';
import { createHelp, placeOn, whomHelps } from '../../arena/help.js';
import { RISES } from '../../arena/waves.js';
const BODY = { eye: 1.62, low: 1.06, speed: 2.3, runSpeed: 5.6, aimSpeed: 1.2 };   // as in duel/opponent.js, which needs a browser

const PARTS = ['chest', 'arm_L', 'arm_R', 'fore_L', 'fore_R', 'shin_L', 'shin_R'];
const lies = (x, z) => ({ parts: Object.fromEntries(PARTS.map(n => [n, { x, y: 0.1, z }])) });
const at = (x, z, more = {}) => { const person = createPerson(BODY); person.position.set(x, 0, z); return { person, one: lies(x, z), shooter: { tends: null }, down: false, ...more }; };
const held = new Set(), input = { down: k => held.has(k) };
const run = (help, me, others, s) => { for (let t = 0; t < s; t += 1 / 60) { help.update(1 / 60, me, others); for (const o of [me, ...others]) o.person.update(1 / 60); } };

test('getting up: the nearest one who lies there, never one too far or on another floor', () => {
  const near = at(0.8, 0, { down: true }), far = at(1.2, 0, { down: true }), out = at(0, RISES.near + 0.1, { down: true });
  assert.equal(whomHelps({ x: 0, y: 0, z: 0 }, [far, near, out]), near);
  assert.equal(whomHelps({ x: 0, y: 0, z: 0 }, [out]), null);
  assert.equal(whomHelps({ x: 0, y: 3, z: 0 }, [near]), null);
});

test('getting up: the hand goes to the chest, or to what is much nearer, and nobody is lifted by a knee', () => {
  const { parts } = lies(0, 1); parts.shin_L = { x: 0, y: 0.1, z: 0.3 };
  assert.equal(placeOn(parts, { x: 0, z: 0 }), 'shin_L');
  assert.equal(placeOn(parts, { x: 0, z: 0 }, true), 'chest');
});

test('getting up: who helps kneels with a hand on them, a step stands up, the hand stays while they rise', () => {
  const me = at(0, 0), mate = at(0.9, 0, { down: true }), help = createHelp({ person: me.person, input }, me.shooter);
  run(help, me, [mate], 0.2);
  assert.ok(me.shooter.tends && !me.person.crouching);
  run(help, me, [mate], 0.5);
  assert.ok(me.person.crouching);
  held.add('up'); run(help, me, [mate], 0.1); held.clear();
  assert.ok(!me.person.crouching && me.shooter.tends);
  run(help, me, [mate], 0.6);
  assert.ok(me.person.crouching);
  mate.down = false; mate.person.wake();
  run(help, me, [mate], 0.2);
  assert.ok(me.shooter.tends && !me.person.crouching);
  run(help, me, [mate], 1);
  assert.equal(me.shooter.tends, null);
});

test('getting up: who crouched before stays so, and the key of crouching gets up for the rest of it', () => {
  const me = at(0, 0), mate = at(0.9, 0, { down: true }), help = createHelp({ person: me.person, input }, me.shooter);
  run(help, me, [mate], 0.6); me.person.crouching = false; run(help, me, [mate], 1);
  assert.ok(!me.person.crouching);
  me.person.crouching = true; run(help, me, [], 0.5);
  assert.ok(me.person.crouching);
});

test('getting up: from the ground onto the feet, also led by a game that says so later', () => {
  for (const led of [false, true]) {
    const p = createPerson(BODY), state = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, crouching: false, leaning: 0, falls: false };
    if (led) p.led = state;
    p.wake();
    assert.ok(p.height < 0.6 && p.tumble.wakes);
    let was = p.height, most = 0, time = 0, falls = 1;
    for (; time < 3; time += 1 / 60) {
      state.falls = time > 0.1 && time < 1.6;   // of the other game, 0.1 s later
      p.update(1 / 60); most = Math.max(most, Math.abs(p.height - was)); was = p.height;
      if (!p.tumble) falls = 0; else assert.ok(falls, 'it fell again');
    }
    assert.ok(!p.tumble && Math.abs(p.height - BODY.eye) < 0.03, `${led} ${p.height}`);
    assert.ok(most < 0.06, `it jumped by ${most}`);
  }
});

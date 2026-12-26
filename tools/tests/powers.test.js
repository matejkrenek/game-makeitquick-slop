// What upgrades do by themselves, without a picture: the vest, getting up and shots that go through
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { createPowers } from '../../arena/powers.js';
import { createUpgrades } from '../../arena/upgrades.js';

function game() {
  const upgrades = createUpgrades(), wounded = [], data = { hp: 0, max_hp: 120, shields: 0 }, person = { position: new Vector3(), gait: { vx: 0, vz: 0 }, yaw: 0 };
  const powers = createPowers({ stage: { data, person }, shooter: { sfx: { play() {} } }, upgrades, particles: { emit() {} }, say() {} });
  powers.enemies = { live: [], wound: (one, harm) => wounded.push(harm) };
  return { upgrades, powers, data, wounded };
}
test('a vest stops as many hits in a wave as there are pieces of it, acid goes under it', () => {
  const { upgrades, powers, data } = game();
  powers.wave(); assert.equal(powers.saves(), false);
  upgrades.take('riot-vest'); upgrades.take('riot-vest'); powers.wave();
  assert.ok(data.shields === 2 && !powers.saves(false) && powers.saves() && data.shields === 1);
  powers.update(1);
  assert.ok(powers.saves()); powers.update(1);
  assert.ok(!powers.saves() && data.shields === 0);
  powers.wave(); assert.equal(data.shields, 2);
});
test('somebody gets up once in a game', () => {
  const { upgrades, powers, data } = game();
  assert.equal(powers.rises(), false);
  upgrades.take('second-chance');
  assert.ok(powers.rises() && data.hp === 60 && powers.saves());
  powers.update(5);
  assert.ok(!powers.saves() && !powers.rises());
  powers.reset(); assert.ok(powers.rises());
});
test('without upgrades bullets are as they were', () => {
  const { upgrades, powers, wounded } = game();
  assert.ok(powers.through(0) === 0 && Math.abs(powers.through(0.55) - 0.55) < 1e-9 && powers.harm === 1 && powers.strikes === 1 && !powers.boot);
  powers.hit({}, { point: new Vector3() }, 30); powers.update(1);
  assert.equal(wounded.length, 0);
  upgrades.take('piercing'); assert.equal(powers.through(0), 0.5);
});
test('strikes from near hurt and throw more, most of all who is nearly dead', () => {
  const { upgrades, powers } = game();
  assert.ok(powers.blow(1) === 1 && powers.blow(0.2) === 1 && powers.throws === 1);
  upgrades.take('heavy-hands'); upgrades.take('butcher'); upgrades.take('sledgehammer');
  assert.ok(Math.abs(powers.blow(1) - 1.2) < 1e-9 && Math.abs(powers.blow(0.2) - 2.4) < 1e-9 && powers.throws === 1.25 && powers.harm === 1);
});
test('after a strike the player is hurt less, after a kill by it weapons hurt more, both only for a while', () => {
  const { upgrades, powers, data } = game(), one = { position: new Vector3() };
  data.hp = 50;
  powers.struck(); powers.slain(one); assert.ok(powers.guard === 1 && powers.harm === 1 && data.hp === 50 && !powers.furious, 'nothing without upgrades');
  powers.reset();
  for (const id of ['close-guard', 'adrenaline', 'bloodthirst']) upgrades.take(id);
  assert.ok(powers.guard === 1 && powers.harm === 1);
  powers.struck(); assert.ok(powers.guard === 0.9 && powers.harm === 1);
  powers.slain(one); assert.ok(powers.harm === 1.4 && data.hp === 55);
  data.hp = 118; powers.slain(one); assert.equal(data.hp, 120);
  powers.update(3.5); assert.ok(powers.guard === 1 && powers.harm === 1.4);
  powers.update(1); assert.equal(powers.harm, 1);
});
test('a kill by a strike knocks down those around, once and only the near ones', () => {
  const { upgrades, powers, wounded } = game(), at = (x, z = 0) => ({ position: new Vector3(x, 0, z) });
  powers.enemies.live.push(at(1), at(6));
  powers.slain(at(0)); powers.update(0.1); assert.equal(wounded.length, 0);
  upgrades.take('wrecking-ball'); powers.slain(at(0)); assert.equal(wounded.length, 0, 'not in the middle of the strike');
  powers.update(0.1); powers.update(0.1); assert.equal(wounded.length, 1);
});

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

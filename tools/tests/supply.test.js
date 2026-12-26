// Rounds the player has against zombies, when boxes come and where they lie
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SUPPLY, createNeed, createSupply, placeFor } from '../../arena/supply.js';
import { reloadingShells } from '../../range/pump.js';
import { styleOf } from '../../range/reloads.js';
import { createFlow } from '../../engine/3d/flow.js';

const glock = { id: 'glock-19', full: 15 }, ak = { id: 'ak-47', full: 30 };
const calm = { on: true, magazines: 4, health: 1, ammo: 1, aid: 1 };
const run = (need, seconds, now) => { const all = []; for (let t = 0; t < seconds; t += 0.1) all.push(...need.update(0.1, now)); return all; };

test('every weapon has its first magazines, a box brings more, but only as many as can be carried', () => {
  const supply = createSupply();
  assert.equal(supply.left(glock), SUPPLY.start * 15);
  assert.deepEqual(supply.add([glock, ak]), [SUPPLY.box * 15, SUPPLY.box * 30 * SUPPLY.share]);
  for (let i = 0; i < 9; i++) supply.add([glock, ak]);
  assert.equal(supply.left(glock), SUPPLY.most * 15);
  assert.equal(supply.room(glock), 0);
  supply.reset();
  assert.equal(supply.left(glock), SUPPLY.start * 15);
});
test('whoever has nothing left always gets another box, and only one', () => {
  const need = createNeed();
  need.update(0.1, calm);
  assert.deepEqual(run(need, 60, calm), []);
  assert.deepEqual(run(need, 3, { ...calm, magazines: 0.4, ammo: 0 }), [{ what: 'ammo', near: true }]);
  assert.deepEqual(run(need, 60, { ...calm, magazines: 0 }), []);
  assert.equal(run(need, 3, { ...calm, on: false, magazines: 0, ammo: 0 }).length, 1);
});
test('dead zombies bring rounds, low health brings first aid', () => {
  const need = createNeed();
  need.update(0.1, calm);
  for (let i = 0; i < 8; i++) need.killed(SUPPLY.every / 4);
  assert.equal(run(need, 5, calm).length, 2);
  assert.equal(run(need, SUPPLY.rest * 1.5, { ...calm, health: 0.3, aid: 0 }).length, 2);
});
test('a new wave brings no first aid too soon after the last one', () => {
  const need = createNeed(), none = { ...calm, aid: 0 }, rest = { ...none, on: false };
  assert.equal(run(need, 1, none).length, 1);
  run(need, 1, rest);
  assert.deepEqual(run(need, 1, none), []);
  run(need, SUPPLY.rest, rest);
  assert.equal(run(need, 1, none).length, 1);
});
test('a box lies where the player can get to, not in a wall or behind a gate', () => {
  const box = (min, max) => ({ min: { x: min[0], y: min[1], z: min[2] }, max: { x: max[0], y: max[1], z: max[2] } });
  const area = { min: [-20, -20], max: [20, 20] }, flow = createFlow({ ...area, solids: [box([5, 0, -20], [5.3, 3, 20])] }), gates = [{ at: [-19, 0], way: [1, 0] }];   // nobody gets behind x = 5
  flow.aim(0, 0);
  for (let i = 0; i < 200; i++) for (const near of [false, true]) {
    const [x, z] = placeFor(flow, { area, gates, near, others: [[-10, 10]] });
    assert.ok(x < 5 && flow.free(x, z), `${x}, ${z}`);
    assert.ok(!(x < -17.5 && Math.abs(z) < 3)); assert.ok(Math.hypot(x + 10, z - 10) >= 6);
  }
  assert.equal(placeFor(createFlow({ ...area, solids: [box([-20, 0, -20], [20, 3, 20])] }), { area }), null);
});
test('a shotgun takes no more shells than there are', () => {
  const shells = now => reloadingShells(now, () => 0.5).filter(m => m[1] === 'shell').length;
  assert.equal(shells({ rounds: 1, open: false }), 5);
  assert.equal(shells({ rounds: 1, open: false, spare: 2 }), 2);
});
test('a magazine that would be kept is dropped where its rounds are lost', () => {
  const now = { had: true, open: false, calm: true, rounds: 9 }, kept = more => Array.from({ length: 200 }, () => styleOf({ ...now, ...more }).out).includes('keep');
  assert.ok(kept({})); assert.ok(!kept({ wastes: true }));
});
test('upgrades put more into boxes and bring them sooner', () => {
  const supply = createSupply();
  supply.set(glock, 0); supply.box = 1.5;
  assert.deepEqual(supply.add([glock]), [SUPPLY.box * 15 * 1.5]);
  supply.reset(); assert.ok(supply.box === 1 && supply.keeps === 0);
  const need = createNeed();
  need.update(0.1, calm); need.sooner = 1.5; need.killed(SUPPLY.every * 0.7);
  assert.equal(run(need, 5, calm).length, 1);
});

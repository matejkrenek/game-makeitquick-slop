// Levels of the zombie mode: points fill them, upgrades are chosen after the wave
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLevels, needOf } from '../../arena/levels.js';
import { KINDS, waveOf } from '../../arena/waves.js';

function run({ offers = 9, rerolls = 1 } = {}) {
  const said = [], taken = [], sizes = [], offer = (n, size) => sizes.push(size) && Array.from({ length: Math.min(n, offers) }, (_, i) => ({ id: 'u' + i, name: 'U' + i, text: '', level: 1, most: 1 }));
  const upgrades = { offer, take(id) { taken.push(id); offers--; }, get rerolls() { return rerolls; }, reroll(n, size) { rerolls--; return offer(n, size); }, taken };
  return { said, taken, sizes, levels: createLevels({ upgrades, onUp: n => said.push(n), onOffer: () => said.push('offer'), onTake: one => said.push(one.id) }) };
}
test('points bring levels, more of them at once too, and each one a choice', () => {
  const { levels, said, taken } = run(), both = needOf(1) + needOf(2);
  levels.update(needOf(1) - 1); assert.deepEqual([levels.level, levels.waiting, levels.open()], [1, 0, false]);
  levels.update(both + 5); assert.deepEqual([levels.level, levels.waiting, said], [3, 2, [2, 3]]);
  assert.ok(Math.abs(levels.share - 5 / needOf(3)) < 1e-9);
  assert.equal(levels.offer, null, 'nothing is asked in the fight');
  assert.ok(levels.open() && levels.offer.length === 3);
  assert.ok(!levels.pick(3) && levels.pick(1)); assert.deepEqual([levels.offer, levels.waiting, taken], [null, 1, ['u1']]);
  assert.ok(levels.open() && levels.pick(0) && !levels.open());
  levels.reset(); assert.deepEqual([levels.level, levels.share, levels.waiting], [1, 0, 0]);
});
test('others are offered as often as the player may ask, and it goes on when there is nothing left', () => {
  const { levels } = run({ offers: 2 });
  levels.update(needOf(1) + needOf(2) + needOf(3) + needOf(4));
  assert.ok(levels.open() && levels.offer.length === 2 && levels.swap() && !levels.swap() && levels.offer);
  levels.pick(0); levels.open(); levels.pick(0);
  assert.deepEqual([levels.open(), levels.waiting, levels.offer], [false, 0, null], 'the next wave does not wait for it');
});
test('the first wave brings a level without any skill, and later ones never more than three', () => {
  let score = 0, before = 1;
  const { levels } = run();
  for (let n = 1; n <= 30; n++) {
    score += waveOf(n).list.reduce((sum, kind) => sum + KINDS[kind].points, 0) * (n === 1 ? 1 : 1.5);
    levels.update(score);
    assert.ok(levels.level - before <= 3 && (n > 1 || levels.level === 2), 'wave ' + n);
    before = levels.level;
  }
  assert.ok(before > 20 && before < 60);
});
test('a boss brings a big upgrade, chosen before the small ones', () => {
  const { levels, sizes } = run({ rerolls: 1 });
  levels.update(needOf(1)); levels.prize();
  assert.ok(levels.waiting === 2 && levels.open() && levels.size === 'big' && levels.swap() && levels.pick(0));
  assert.ok(levels.open() && levels.size === 'small' && levels.pick(0) && !levels.open());
  assert.deepEqual(sizes, ['big', 'big', 'small']);
  levels.prize(); levels.reset(); assert.equal(levels.waiting, 0);
});
test('upgrades make more of the points, only for levels', () => {
  const said = [], levels = createLevels({ upgrades: { offer: () => [], xp: 1.5 }, onUp: n => said.push(n) });
  levels.update(needOf(1) / 2); assert.ok(Math.abs(levels.share - 0.75) < 1e-9);
  levels.update(needOf(1) / 2); assert.ok(Math.abs(levels.share - 0.75) < 1e-9, 'the same points count once');
  levels.gain(needOf(1) / 4); levels.update(needOf(1) / 2); assert.deepEqual([levels.level, said], [2, [2]]);
  levels.reset(); levels.update(0); assert.deepEqual([levels.level, levels.share], [1, 0]);
});

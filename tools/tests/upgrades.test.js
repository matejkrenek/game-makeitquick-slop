// Upgrades of a game with zombies: what is offered, taken and what it makes
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RARITY, REROLLS, UPGRADES, createUpgrades } from '../../arena/upgrades.js';

const GROUPS = ['weapon', 'ammo', 'body', 'move', 'style', 'luck', 'cash', 'curse'];
test('every upgrade has all it needs', () => {
  for (const [id, u] of Object.entries(UPGRADES)) {
    assert.ok(GROUPS.includes(u.group) && RARITY[u.rarity] && u.most >= 1 && u.name && Object.keys(u.gives).length, id);
    assert.ok(u.text.length <= 45, `${id}: too long for its card`);
  }
});
test('an offer has different ones, and nothing that is full', () => {
  const up = createUpgrades();
  for (let i = 0; i < 300; i++) {
    const list = up.offer(3);
    assert.equal(new Set(list.map(o => o.id)).size, list.length);
    for (const o of list) assert.ok(o.level === up.has(o.id) + 1 && o.level <= o.most);
    if (!list.length) break;
    assert.ok(up.take(list[0].id));
  }
  assert.deepEqual(up.offer(3), []);   // everything is taken
  for (const [id, { most }] of Object.entries(UPGRADES)) assert.ok(up.has(id) === most && !up.take(id), id);
  up.reset();
  assert.ok(up.offer(3).length === 3 && !up.taken.length && up.harm === 1 && up.health === 100 && up.points === 1);
});
test('the offer can be changed only so many times, and then something else comes', () => {
  const up = createUpgrades(), first = up.offer(3).map(o => o.id), next = up.reroll(3).map(o => o.id);
  assert.ok(next.every(id => !first.includes(id)));
  assert.equal(up.rerolls, REROLLS - 1);
  assert.equal(up.reroll(3), null);
  up.take('second-look');
  assert.equal(up.rerolls, 1);
});
test('luck brings rare ones more often', () => {
  const share = (luck, size, of) => { const up = createUpgrades(); for (let i = 0; i < luck; i++) up.take('lucky-charm'); let rare = 0; for (let i = 0; i < 3000; i++) rare += up.offer(1, size)[0].rarity === of; return rare / 3000; };
  assert.ok(share(0, 'small', 'common') === 1 && share(0, 'big', 'common') === 0);
  assert.ok(share(3, 'small', 'common') < 0.85 && share(3, 'big', 'epic') > share(0, 'big', 'epic') + 0.05);
});
test('what they make adds up, a curse halves the health', () => {
  const up = createUpgrades();
  let told = null; up.onTake = (...how) => { told = how; };
  up.take('thick-skin'); up.take('thick-skin'); up.take('hollow-points');
  assert.ok(up.health === 120 && Math.abs(up.harm - 1.1) < 1e-9);
  assert.deepEqual(told, ['hollow-points', 1]);
  up.take('deep-pockets'); up.take('medic'); assert.ok(up.carry === 1.25 && up.aid === 1.25);
  up.take('glass-cannon'); up.take('dinner-bell');
  assert.ok(up.health === 60 && Math.abs(up.harm - 2.2) < 1e-9 && up.points === 1.5 && up.crowd === 1.4);
});
test('healing at once is offered only to who is hurt', () => {
  let hurt = false; const up = createUpgrades({ wounded: () => hurt }), comes = () => { for (let i = 0; i < 500; i++) if (up.offer(3).some(o => o.id === 'patch-up')) return true; return false; };
  assert.ok(!comes() && up.mends === 0);
  hurt = true; assert.ok(comes());
  up.take('second-wind'); up.take('second-wind'); assert.equal(up.mends, 0.5);
});
test('what the player has is shown by an icon, what is used up at once is not', () => {
  const src = readFileSync(new URL('../../ui/upgrade-icons.js', import.meta.url), 'utf8');   // it needs a browser
  for (const id of Object.keys(UPGRADES)) assert.ok(src.includes(`\n  '${id}': {`), `${id} has no icon in ui/upgrade-icons.js`);
  const up = createUpgrades();
  up.take('patch-up'); up.take('fire'); up.take('fire');
  assert.deepEqual(up.taken.map(({ id, level, most }) => [id, level, most]), [['fire', 2, 3]]);
});
test('all rounds back are offered only to who has few', () => {
  let few = false; const up = createUpgrades({ poor: () => few }), comes = () => { for (let i = 0; i < 500; i++) if (up.offer(3).some(o => o.id === 'resupply')) return true; return false; };
  assert.ok(!comes());
  few = true; assert.ok(comes());
  up.take('thrifty-hands'); up.take('full-crates'); up.take('supply-line');
  assert.ok(up.thrift === 0.5 && up.box === 1.25 && up.sooner === 1.2);
});

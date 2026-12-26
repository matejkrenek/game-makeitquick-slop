// Cash of a game with zombies and what the merchant sells for it
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// As in pack.test.js: weapons.js and the collection need the engine in a browser
registerHooks({ load(url, context, next) { if (url.endsWith('/collection/own.js')) return { format: 'module', shortCircuit: true, source: 'export const collection = { owns: () => true, on() {} };' }; return url.endsWith('/range/weapons.js') ? { format: 'module', shortCircuit: true, source: 'export const carried = [];' } : next(url, context); } });
const { BASE, createPack } = await import('../../arena/pack.js'), { CASH, GUNS, createShop } = await import('../../arena/shop.js'), { createUpgrades } = await import('../../arena/upgrades.js'), { BOSSES, KINDS } = await import('../../arena/waves.js');

const o = id => ({ id, name: id }), ALL = [{ id: BASE, name: 'Glock', sights: [o('dot'), o('ring')], muzzles: [o('quiet'), o('hidden')], finishes: [o('sand'), o('lava')] }, { id: 'ak-47', name: 'AK', slot: 'long', sights: [o('dot')], grips: [o('stub')] }, { id: 'svd', name: 'SVD', slot: 'long' }, { id: 'secret', name: 'Secret', slot: 'long' }];
function make() {
  const worn = { body: null, barrel: null }, own = { painted: () => worn, options: id => ALL.find(w => w.id === id).finishes ?? [], may: (what, id) => id !== 'lava', paint(gun, id) { worn.body = worn.barrel = id; } };
  const pack = createPack(ALL, own, (kind, id) => !['hidden', 'secret'].includes(id)), upgrades = createUpgrades(), seen = { fits: 0 };
  return { pack, upgrades, worn, seen, shop: createShop({ pack, all: ALL, own, upgrades, fits: () => seen.fits++ }) };
}
const ids = list => list.map(g => g.id);

test('a kill pays by who it was and how, somebody else\'s half', () => {
  const { shop, upgrades } = make();
  assert.equal(shop.earns(KINDS.walker, { how: 'head' }), KINDS.walker.points);
  assert.equal(shop.earns(KINDS.walker, { helped: true }), KINDS.walker.points * CASH.helped);
  for (const id of ['skull-money', 'prize-fighter', 'trophy-hunter', 'payday']) assert.ok(upgrades.take(id), id);
  assert.equal(shop.earns({ points: 100 }, { how: 'head' }), 125); assert.equal(shop.earns({ points: 100 }, { how: 'melee' }), 200); assert.equal(shop.earns({ points: 100 }), 100);
  assert.equal(shop.earns(BOSSES.surgeon), BOSSES.surgeon.points * 2);
  assert.equal(shop.after(), 75);
});
test('savings grow what is left, but not for ever', () => {
  const { shop, upgrades } = make();
  shop.gift(1000); upgrades.take('savings'); assert.equal(shop.after(), 100);
  shop.gift(1e6); assert.equal(shop.after(), CASH.saves);
});
test('weapons are bought once and changed for free, nothing hidden and nothing without cash', () => {
  const { shop, pack } = make();
  assert.deepEqual(ids(shop.goods('weapon')).sort(), ['ak-47', BASE, 'svd'].sort());
  assert.equal(shop.deal('weapon', 'ak-47'), ''); assert.equal(pack.weapons().length, 1);
  shop.gift(GUNS['ak-47'].price + GUNS.svd.price);
  assert.equal(shop.deal('weapon', 'ak-47'), 'bought'); assert.equal(shop.cash, GUNS.svd.price); assert.equal(shop.gun, 'ak-47');
  assert.equal(shop.deal('weapon', 'ak-47'), '');
  assert.equal(shop.deal('weapon', 'svd'), 'bought'); assert.equal(pack.weapon('long').id, 'svd');
  assert.equal(shop.cash, 0); assert.equal(shop.deal('weapon', 'ak-47'), 'on'); assert.equal(shop.cash, 0); assert.equal(pack.weapon('long').id, 'ak-47');
  assert.equal(shop.deal('weapon', 'secret'), '');
});
test('things go on the chosen weapon and come off again', () => {
  const { shop, pack, seen } = make();
  assert.deepEqual(shop.shelves.map(s => s.id), ['weapon', 'sight', 'muzzle', 'finish']); assert.deepEqual(ids(shop.goods('muzzle')), ['quiet']);
  shop.gift(5000);
  const { price } = shop.goods('sight')[0];
  assert.ok(price > 0 && price % CASH.step === 0);
  assert.equal(shop.deal('sight', 'dot'), 'bought'); assert.equal(shop.cash, 5000 - price); assert.equal(pack.fitted(BASE, 'sight'), 'dot');
  assert.equal(shop.deal('sight', 'dot'), 'off'); assert.equal(pack.fitted(BASE, 'sight'), null); assert.equal(seen.fits, 1);
  assert.equal(shop.deal('sight', 'dot'), 'on'); assert.equal(shop.cash, 5000 - price);
});
test('only owned skins, for nothing', () => {
  const { shop, worn } = make();
  assert.deepEqual(ids(shop.goods('finish')), [null, 'sand']);
  assert.equal(shop.deal('finish', 'sand'), 'on'); assert.equal(worn.body, 'sand');
  assert.equal(shop.deal('finish', 'lava'), ''); assert.equal(shop.deal('finish', null), 'on'); assert.equal(worn.body, null);
});
test('a haggler pays less, a new game begins with nothing', () => {
  const { shop, upgrades, pack } = make();
  shop.gift(9000); upgrades.take('haggler');
  assert.equal(shop.goods('weapon').find(g => g.id === 'svd').price, 2760);
  shop.deal('weapon', 'svd'); shop.reset(); pack.reset();
  assert.equal(shop.cash, 0); assert.equal(shop.gun, BASE); assert.equal(shop.goods('weapon').find(g => g.id === 'svd').mine, false);
});
test('every weapon has a short text', () => { for (const [id, { price, text }] of Object.entries(GUNS)) assert.ok(text.length <= 45 && price % CASH.step === 0 && (price > 0 || id === BASE), id); });

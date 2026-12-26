// Weapons and things on them among the upgrades of a game with zombies
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// As in pack.test.js: weapons.js and the collection need the engine in a browser
registerHooks({ load(url, context, next) { if (url.endsWith('/collection/own.js')) return { format: 'module', shortCircuit: true, source: 'export const collection = { owns: () => true, on() {} };' }; return url.endsWith('/range/weapons.js') ? { format: 'module', shortCircuit: true, source: 'export const carried = [];' } : next(url, context); } });
const { BASE, createPack } = await import('../../arena/pack.js'), { gearOf } = await import('../../arena/gear.js'), { UPGRADES, createUpgrades } = await import('../../arena/upgrades.js');

const o = id => ({ id, name: id }), KINDS = [{ id: BASE, name: 'Glock', sights: [o('dot'), o('ring')], muzzles: [o('quiet'), o('hidden')] }, { id: 'ak-47', name: 'AK', slot: 'long', sights: [o('dot')], grips: [o('stub')] }, { id: 'svd', name: 'SVD', slot: 'long' }, { id: 'secret', name: 'Secret', slot: 'long' }];
const make = (table = {}) => { const asked = [], pack = createPack(KINDS, { painted: () => ({}) }, (kind, id) => !['hidden', 'secret'].includes(id)), up = createUpgrades({ table: { ...table, ...gearOf(pack, KINDS, { ready: k => asked.push(k.id) }) } }); return { pack, up, asked }; };
const ids = list => list.map(c => c.id).sort();

test('big cards are weapons, small ones what fits a weapon in the hands, nothing hidden', () => {
  const { up, asked } = make();
  assert.deepEqual(ids(up.offer(2, 'big')), ['weapon:ak-47', 'weapon:svd']);
  assert.deepEqual(asked.sort(), ['ak-47', 'svd']);
  assert.deepEqual(ids(up.offer(3, 'small')), [`muzzle:quiet:${BASE}`, `sight:dot:${BASE}`, `sight:ring:${BASE}`]);
});
test('what is taken is in the hands, and its place is not offered again', () => {
  const { pack, up } = make();
  up.take('weapon:ak-47'); up.take(`sight:dot:${BASE}`);
  assert.equal(pack.weapon('long').id, 'ak-47'); assert.equal(pack.fitted(BASE, 'sight'), 'dot');
  assert.deepEqual(ids(up.offer(9, 'small')), ['grip:stub:ak-47', `muzzle:quiet:${BASE}`, 'weapon:svd']);   // the last one only because nothing small is left
  pack.reset(); up.reset();
  assert.deepEqual(ids(up.offer(2, 'big')), ['weapon:ak-47', 'weapon:svd']);
});
test('things do not crowd out the rest, a weapon comes often', () => {
  const { up } = make(UPGRADES), share = size => { let n = 0; for (let i = 0; i < 2000; i++) n += up.offer(3, size).some(c => c.group === 'gear'); return n / 2000; };
  assert.ok(share('small') < 0.35 && share('big') > 0.3, `${share('small')} ${share('big')}`);
});
test('the text of every one is short enough for its card', () => {
  const { pack } = make();
  for (const [id, { text, name }] of Object.entries(gearOf(pack, KINDS))) assert.ok(name && text.length <= 45, id);
});

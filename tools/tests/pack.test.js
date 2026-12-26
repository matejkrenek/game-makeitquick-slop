// What the player has against the zombies: the bare pistol first, more is won and gone with the game
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// As in loadout.test.js: weapons.js and the collection need the engine in a browser
registerHooks({ load(url, context, next) { if (url.endsWith('/collection/own.js')) return { format: 'module', shortCircuit: true, source: 'export const collection = { owns: () => true, on() {} };' }; return url.endsWith('/range/weapons.js') ? { format: 'module', shortCircuit: true, source: 'export const carried = [];' } : next(url, context); } });
const { BASE, createPack } = await import('../../arena/pack.js');

const o = id => ({ id, name: id }), WEAPONS = [{ id: 'other', muzzles: [o('quiet')] }, { id: BASE, sights: [o('dot')], muzzles: [o('quiet'), o('hidden')] }, { id: 'rifle', slot: 'long', sights: [o('dot')] }, { id: 'pump', slot: 'long' }, { id: 'secret', slot: 'long' }];
const make = () => createPack(WEAPONS, { painted: id => ({ body: 'paint of ' + id }) }, (kind, id) => !['hidden', 'secret', BASE].includes(id));
const ids = pack => pack.weapons().map(w => w.id);

test('it begins with the bare Glock in the paint of the loadout, even if the Glock were hidden', () => {
  const pack = make();
  assert.deepEqual(ids(pack), [BASE]);
  for (const what of ['sight', 'muzzle', 'grip', 'rail']) assert.equal(pack.fitted(BASE, what), null);
  assert.equal(pack.may('sight', 'dot'), false);
  pack.fit(BASE, 'sight', 'dot');
  assert.equal(pack.fitted(BASE, 'sight'), null);
  assert.equal(pack.painted(BASE).body, 'paint of ' + BASE);
});
test('a weapon goes to its slot, also instead of another one, and what is hidden is not given', () => {
  const pack = make(), heard = [];
  pack.on(id => heard.push(id));
  assert.ok(pack.give('rifle')); assert.deepEqual(ids(pack), ['rifle', BASE]);
  assert.equal(pack.give('rifle'), false);
  assert.ok(pack.give('pump')); assert.deepEqual(ids(pack), ['pump', BASE]);
  assert.ok(pack.give('rifle')); assert.deepEqual(ids(pack), ['rifle', BASE]);
  assert.ok(pack.give('other')); assert.deepEqual(ids(pack), ['rifle', 'other']);
  assert.ok(pack.give(BASE)); assert.deepEqual(ids(pack), ['rifle', BASE]);
  for (const id of ['secret', 'nothing']) assert.equal(pack.give(id), false);
  assert.deepEqual(heard, ['rifle', 'pump', 'rifle', 'other', BASE]);
});
test('things go only where they fit, the player takes them off and on, and a new game has none', () => {
  const pack = make(), heard = [];
  assert.equal(pack.add(BASE, 'muzzle', 'hidden'), false); assert.equal(pack.add('rifle', 'muzzle', 'quiet'), false);
  assert.ok(pack.add(BASE, 'muzzle', 'quiet')); assert.equal(pack.fitted(BASE, 'muzzle'), 'quiet');
  pack.fit(BASE, 'muzzle', null); assert.equal(pack.fitted(BASE, 'muzzle'), null);
  pack.fit(BASE, 'muzzle', 'quiet'); pack.give('rifle');
  pack.on(id => heard.push(id));
  pack.reset(); pack.reset();
  assert.deepEqual(ids(pack), [BASE]); assert.equal(pack.fitted(BASE, 'muzzle'), null);
  assert.deepEqual(heard, [null]);
  pack.give('other'); pack.give(BASE); assert.equal(pack.fitted(BASE, 'muzzle'), null);
});

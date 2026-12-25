// What the player takes into the game: one weapon of each kind, things that fit it, and what is remembered
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { finishes } from '../../weapons/finishes.js';

// weapons.js and the collection need the engine in a browser, the rules of the loadout need only lists
registerHooks({ load(url, context, next) { if (url.endsWith('/collection/own.js')) return { format: 'module', shortCircuit: true, source: 'export const collection = { owns: () => true, on() {} };' }; return url.endsWith('/range/weapons.js') ? { format: 'module', shortCircuit: true, source: 'export const carried = [];' } : next(url, context); } });
const { createLoadout } = await import('../../range/loadout.js');

const o = id => ({ id, name: id }), WEAPONS = [{ id: 'one', sights: [o('dot'), o('ring')], muzzles: [o('quiet')] }, { id: 'two', sights: [] }, { id: 'pump', slot: 'long', sights: [] }, { id: 'rifle', slot: 'long', sights: [o('dot')] }];
const storage = (kept = null) => ({ kept, getItem() { return this.kept; }, setItem(key, value) { this.kept = value; } });
const ids = loadout => loadout.weapons().map(w => w.id);

test('at first one weapon of each kind, the long one is the first', () => assert.deepEqual(ids(createLoadout(WEAPONS, storage())), ['pump', 'one']));
test('a weapon goes only to its slot and things only where they fit', () => {
  const l = createLoadout(WEAPONS, storage());
  let heard = 0;
  l.on(() => heard++);
  l.pick('long', 'two'); l.fit('two', 'sight', 'dot'); l.fit('one', 'muzzle', 'dot');
  assert.equal(heard, 0);
  l.pick('pistol', 'two'); l.fit('one', 'sight', 'ring'); l.fit('one', 'sight', 'ring');
  assert.equal(heard, 2);
  assert.deepEqual(ids(l), ['pump', 'two']);
  assert.equal(l.fitted('one', 'sight'), 'ring');
  l.fit('one', 'sight', null);
  assert.equal(l.fitted('one', 'sight'), null);
});
test('it is remembered, every weapon with its own things', () => {
  const store = storage(), l = createLoadout(WEAPONS, store);
  l.pick('long', 'rifle'); l.fit('rifle', 'sight', 'dot'); l.fit('one', 'muzzle', 'quiet');
  const again = createLoadout(WEAPONS, store);
  assert.deepEqual(ids(again), ['rifle', 'one']);
  assert.deepEqual([again.fitted('rifle', 'sight'), again.fitted('one', 'muzzle'), again.fitted('one', 'sight')], ['dot', 'quiet', null]);
});
test('only what the player has can be taken, and what was chosen comes back with it', () => {
  const own = new Set(['weapon:one']), store = storage('{"weapons":{"long":"rifle"},"fits":{"one":{"muzzle":"quiet"}}}'), l = createLoadout(WEAPONS, store, (kind, id) => own.has(`${kind}:${id}`));
  assert.deepEqual(ids(l), ['one']); assert.equal(l.weapon('long'), null); assert.equal(l.fitted('one', 'muzzle'), null);
  l.pick('long', 'pump'); l.pick('pistol', 'two'); l.fit('one', 'sight', 'dot');
  assert.deepEqual(ids(l), ['one']); assert.equal(l.fitted('one', 'sight'), null);
  own.add('weapon:pump'); assert.deepEqual(ids(l), ['pump', 'one']);
  own.add('weapon:rifle').add('muzzle:quiet'); assert.deepEqual(ids(l), ['rifle', 'one']); assert.equal(l.fitted('one', 'muzzle'), 'quiet');
});
test('every weapon has its own finish, only one the player has', () => {
  const own = new Set(['weapon:one', 'weapon:two', 'finish:sand']), store = storage(), all = WEAPONS.map(w => ({ ...w, finishes: [o('sand'), o('lava')] })), make = () => createLoadout(all, store, (kind, id) => own.has(`${kind}:${id}`)), l = make();
  assert.equal(l.fitted('one', 'finish'), null);
  l.fit('one', 'finish', 'lava'); assert.equal(l.fitted('one', 'finish'), null);
  l.fit('one', 'finish', 'sand');
  assert.deepEqual([make().fitted('one', 'finish'), make().fitted('two', 'finish')], ['sand', null]);
  l.fit('one', 'finish', null); assert.equal(make().fitted('one', 'finish'), null);
});
test('what is not there any more is forgotten', () => {
  assert.deepEqual(ids(createLoadout(WEAPONS, storage('{"weapons":{"long":"gone","pistol":"rifle"},"fits":{"gone":{"sight":"dot"},"one":{"sight":"gone"}}}'))), ['pump', 'one']);
  for (const kept of ['broken', '{}', 'null', '{"fits":{"one":null}}']) assert.deepEqual(ids(createLoadout(WEAPONS, storage(kept))), ['pump', 'one'], kept);
  assert.deepEqual(ids(createLoadout(WEAPONS, null)), ['pump', 'one']);
});
test('every weapon, sight, thing on the muzzle, grip and finish has its picture', () => {
  const read = name => readFileSync(new URL('../../' + name, import.meta.url), 'utf8'), pictures = read('ui/pictures/gear.js');
  const all = (text, of) => [...text.matchAll(of)].map(m => m[1]);
  for (const id of all(read('range/weapons.js'), /^    id: '([^']+)'/gm)) assert.ok(pictures.includes(`'${id}'`), id);
  for (const id of all(read('weapons/sights/sights.js'), /^  { id: '([^']+)', name/gm)) assert.ok(pictures.includes(`'sight-${id}'`), id);
  for (const { id, map } of finishes) { assert.ok(pictures.includes(`'finish-${id}'`), id); assert.ok(existsSync(new URL(map)), map); }
  for (const id of all(read('weapons/muzzle/muzzles.js'), /screwed\({ id: '([^']+)'/g)) assert.ok(pictures.includes(`'muzzle-${id}'`), id);
  for (const id of all(read('weapons/foregrips/foregrips.js'), /^  under\('([^']+)'/gm)) assert.ok(pictures.includes(`'grip-${id}'`), id);
});

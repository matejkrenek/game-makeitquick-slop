// What is hidden from the player (data/shown.js): nothing offers it, but nobody loses it
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { registerHooks } from 'node:module';
import { LIST, BUILT, PISTOLS } from '../../achievements/list.js';
import { WEAPONS } from '../../arena/waves.js';
import { createCollection } from '../../collection/collection.js';
import { itemsOf } from '../../collection/items.js';
import { SONGS } from '../../sound/songs.js';
import { ZOMBIES } from '../../sound/zombies.js';
import { isShown, offered, offeredDead, onShown, shownOf, stateOf } from '../../data/shown.js';
import { KINDS, armsOf, draw, offeredArms } from '../../duel/arms.js';
import { MAPS } from '../../duel/maps/list.js';
import { MAPS as DEAD } from '../../arena/maps/list.js';
import { LISTS, createSettings } from '../../ui/settings.js';

registerHooks({ load(url, context, next) { if (url.endsWith('/collection/own.js')) return { format: 'module', shortCircuit: true, source: 'export const collection = { owns: () => true, on() {} };' }; return url.endsWith('/range/weapons.js') ? { format: 'module', shortCircuit: true, source: 'export const carried = [];' } : next(url, context); } });
const { createLoadout } = await import('../../range/loadout.js');
const storage = (kept = null) => ({ kept, getItem() { return this.kept; }, setItem(key, value) { this.kept = value; } }), shown = id => isShown('weapons', id);
// For one test everything is as `values` say, then as before
function having(of, values, run) { const was = Object.keys(values).map(id => [id, isShown(of, id)]); try { for (const id in values) stateOf(of, id).shown = values[id]; run(); } finally { for (const [id, v] of was) stateOf(of, id).shown = v; } }

test('what is hidden exists, and the first pistol is not', () => {
  const text = readFileSync(new URL('../../data/shown.js', import.meta.url), 'utf8'), [maps, weapons] = ['maps', 'weapons'].map(of => [...text.match(new RegExp(`${of}: \\[(.*)\\]`))[1].matchAll(/'([^']+)'/g)].map(m => m[1]));
  for (const id of maps) { assert.ok(MAPS[id] ?? DEAD[id], id); assert.equal(isShown('maps', id), false); }
  for (const id of weapons) { assert.ok(WEAPONS[id], id); assert.equal(shown(id), false); }
  assert.ok(shown('glock-19')); assert.ok(isShown('maps', 'a new one'));
});
test('the zombie mode has what is shown and a few hidden things more, which nothing else offers', () => {
  const text = readFileSync(new URL('../../data/shown.js', import.meta.url), 'utf8').split('const FOR_ZOMBIES')[1].split('};')[0], [weapons, things] = ['weapons', 'attachments'].map(of => [...text.match(new RegExp(`${of}: \\[(.*)\\]`))[1].matchAll(/'([^']+)'/g)].map(m => m[1]));
  assert.ok(offered('weapon', 'colt-1911'));
  for (const id of weapons) { assert.ok(WEAPONS[id], id); assert.ok(offeredDead('weapon', id), id); assert.equal(offered('weapon', id), false, id); }
  for (const id of things) { const [kind, ...rest] = id.split('-'), value = rest.join('-'); assert.ok(offeredDead(kind, value), id); assert.equal(offered(kind, value), false, id); }
  assert.ok(offeredDead('weapon', 'glock-19')); assert.equal(offeredDead('weapon', 'cz-p10c'), false); assert.equal(offeredDead('sight', 'peep'), false);
});
test('a thing can be hidden on one weapon only', () => {
  const o = id => ({ id, name: id }), all = ['glock-19', 'mac-10'].map(id => ({ id, slot: id === 'mac-10' ? 'long' : 'pistol', sights: [o('micro'), o('wide')], finishes: [] }));
  const of = shown => { const l = createLoadout(all, storage('{"fits":{"mac-10":{"sight":"micro"}}}'), () => true, shown); return [l.options('glock-19', 'sight').map(i => i.id), l.options('mac-10', 'sight').map(i => i.id), l.fitted('mac-10', 'sight')]; };
  assert.deepEqual(of(offered), [['micro'], [], null]); assert.deepEqual(of(offeredDead), [['micro', 'wide'], ['micro', 'wide'], 'micro']);
  const items = itemsOf({ weapons: all, look: {}, start: {}, gloves: [], on: (kind, id, weapon) => isShown('attachments', `${kind}-${id}@${weapon}`) });
  assert.deepEqual(items.find(i => i.id === 'sight:micro').takes, ['glock-19']); assert.deepEqual(items.find(i => i.id === 'sight:wide').takes, ['glock-19', 'mac-10']);
});
test('the menu and chance offer only what is shown', () => {
  assert.deepEqual(Object.keys(LISTS.map).slice(1), Object.keys(MAPS).filter(id => isShown('maps', id)));
  for (const id of Object.keys(WEAPONS)) assert.equal(id in offeredArms(), shown(id), id);
  for (const rule in KINDS) for (let i = 0, last = null; i < 200; i++) { last = draw(rule, last); assert.ok(shown(last.weapon)); }
  // Another version of the game may still send it
  assert.deepEqual(armsOf({ rule: 'colt-1911', weapon: 'colt-1911' }), { rule: 'colt-1911', weapon: 'colt-1911' });
});
test('one alone comes again and again, and with every map hidden all are offered', () => {
  having('weapons', Object.fromEntries(Object.keys(KINDS.long).map(id => [id, id === 'svd'])), () => assert.equal(draw('long', { rule: 'long', weapon: 'svd' }).weapon, 'svd'));
  having('weapons', Object.fromEntries(Object.keys(KINDS.long).map(id => [id, false])), () => assert.ok(!('long' in offeredArms())));
  having('maps', Object.fromEntries(Object.keys(MAPS).map(id => [id, false])), () => assert.deepEqual(shownOf('maps', Object.keys(MAPS)), Object.keys(MAPS)));
});
test('a hidden choice in the settings waits, something else counts meanwhile', () => {
  having('maps', { hall: false }, () => having('weapons', { 'colt-1911': false }, () => {
    const store = storage('{"map":"hall","arms":"colt-1911"}'), s = createSettings(store);
    assert.ok(isShown('maps', s.now.map)); assert.equal(s.now.arms, 'own'); assert.ok(s.say('map'));
    s.set('volume', 0.5);
    having('maps', { hall: true }, () => { assert.equal(s.now.map, 'hall'); assert.equal(createSettings(store).now.map, 'hall'); });
    s.set('map', 'hall'); assert.notEqual(s.now.map, 'hall');
    s.turn('map', 1); assert.ok(isShown('maps', s.now.map) || s.now.map === 'random'); assert.equal(createSettings(store).now.map, s.now.map);
    s.set('map', 'nowhere'); assert.notEqual(s.now.map, 'nowhere');
  }));
  assert.ok(isShown('maps', createSettings(storage('{"map":"nowhere"}')).now.map));
});
test('a hidden weapon in the loadout gives way to another one and comes back', () => {
  const all = [{ id: 'glock-19', finishes: [] }, { id: 'colt-1911', finishes: [] }], store = storage('{"weapons":{"pistol":"colt-1911"}}'), l = createLoadout(all, store, () => true, offered);
  having('weapons', { 'colt-1911': false }, () => {
    assert.deepEqual(l.list('pistol').map(w => w.id), ['glock-19']); assert.equal(l.weapon('pistol').id, 'glock-19');
    l.pick('pistol', 'colt-1911'); assert.equal(l.weapon('pistol').id, 'glock-19');
  });
  having('weapons', { 'colt-1911': true }, () => assert.equal(l.weapon('pistol').id, 'colt-1911'));
});
test('of the attachments only the chosen ones are offered, and new kinds are', () => {
  const read = (file, of) => [...readFileSync(new URL('../../' + file, import.meta.url), 'utf8').matchAll(of)].map(m => m[1]), still = (kind, ids) => ids.filter(id => offered(kind, id)).sort();
  assert.deepEqual(still('sight', read('weapons/sights/sights.js', /^  { id: '([^']+)', name/gm)), ['fibre', 'micro', 'night', 'ring', 'round']);
  assert.deepEqual(still('muzzle', read('weapons/muzzle/muzzles.js', /screwed\({ id: '([^']+)'/g)), ['compensator', 'suppressor']);
  assert.ok(offered('something', 'new')); assert.ok(offered('finish', 'sand'));
});
test('a hidden attachment comes off, is not offered and comes back', () => {
  const o = id => ({ id, name: id }), all = [{ id: 'glock-19', sights: [o('micro'), o('box')], finishes: [o('sand')] }], l = createLoadout(all, storage('{"fits":{"glock-19":{"sight":"box","finish":"sand"}}}'), () => true, offered), on = () => l.fitted('glock-19', 'sight');
  having('attachments', { 'sight-box': false }, () => {
    assert.equal(on(), null); assert.equal(l.painted('glock-19').body, 'sand'); assert.deepEqual(l.options('glock-19', 'sight').map(i => i.id), ['micro']); assert.deepEqual(l.options('glock-19', 'muzzle'), []);
    l.fit('glock-19', 'sight', 'box'); assert.equal(on(), null);
  });
  having('attachments', { 'sight-box': true }, () => assert.equal(on(), 'box'));
});
test('crates do not have it, who has it keeps it, and crates can still be emptied', () => {
  const item = (kind, value, more) => ({ id: `${kind}:${value}`, kind, value, tier: 0, ...more });
  const items = [item('weapon', 'colt-1911'), item('weapon', 'svd'), item('sight', 'old', { takes: ['colt-1911'] }), item('sight', 'dot', { takes: ['colt-1911', 'svd'] }), item('sight', 'far', { takes: ['svd'] })];
  const c = createCollection(items, storage('{"brass":100000,"own":["weapon:colt-1911"]}'), (kind, id) => id !== 'colt-1911' && id !== 'far'), came = new Set();
  assert.deepEqual(c.count(0), [0, 2]);
  for (let i = 0; !c.done; i++) { assert.ok(i < 500); came.add(c.open().id); }
  assert.deepEqual([...came].sort(), ['sight:dot', 'weapon:svd']); assert.ok(c.owns('weapon', 'colt-1911')); assert.deepEqual(c.count(0), [2, 2]);
});
test('achievements ask only for weapons one can have', () => {
  const goal = id => LIST.find(i => i.id === id).goal, many = ids => ids.filter(shown).length;
  assert.deepEqual([goal('pistols'), goal('arsenal'), goal('gunsmith')], [PISTOLS, Object.keys(WEAPONS), BUILT].map(many));
  having('weapons', { 'colt-1911': !shown('colt-1911') }, () => assert.equal(goal('pistols'), many(PISTOLS)));
  const routines = readFileSync(new URL('../../assembly/view.js', import.meta.url), 'utf8').match(/ROUTINES = \{(.*)\}/)[1];
  assert.deepEqual([...routines.matchAll(/'([^']+)':/g)].map(m => m[1]), BUILT);
});
test('a change is told once', () => {
  let n = 0;
  onShown(() => n++);
  stateOf('maps', 'test').shown = false; stateOf('maps', 'test').shown = false; stateOf('maps', 'test').shown = true;
  assert.equal(n, 2);
});
test('hidden songs are real ones, and the zombies keep more than one for waves and for bosses', () => {
  const text = readFileSync(new URL('../../data/shown.js', import.meta.url), 'utf8'), hidden = [...text.match(/songs: \[(.+?)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]), all = [...SONGS, ...ZOMBIES].map(s => s.id);
  for (const id of hidden) { assert.ok(all.includes(id), id); assert.equal(isShown('songs', id), false); }
  assert.ok(SONGS.some(s => isShown('songs', s.id)));
  for (const boss of [true, false]) assert.ok(ZOMBIES.filter(s => s.boss === boss && isShown('songs', s.id)).length > 1);
});

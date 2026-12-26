// Brass and crates: what everybody has, how rare things are, what is paid, what a duplicate gives back, and that nothing is lost
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createCollection } from '../../collection/collection.js';
import { isPlaced, itemsOf } from '../../collection/items.js';
import { KNOCK, planOf } from '../../collection/opening.js';
import { LEVELS, forArena, forDuel, forWave } from '../../collection/rewards.js';
import { AGAIN, CRATE, RARE, SURE, TIERS } from '../../collection/tiers.js';
import { LEVELS as BRAINS } from '../../duel/brain.js';
import { LOOK, START, THINGS } from '../../duel/wardrobe.js';
import { CELLS as COLOURS } from '../../ui/pictures/colours.js';
import { CELLS as GEAR } from '../../ui/pictures/gear.js';
import { finishes } from '../../weapons/finishes.js';
import { BEAMS } from '../../weapons/rail/beams.js';

const read = name => readFileSync(new URL('../../' + name, import.meta.url), 'utf8'), all = (text, of) => [...text.matchAll(of)].map(m => ({ id: m[1] ?? m[3], name: m[2] ?? m[4] }));
// Lists from files that need the engine, as text
const gloves = all(read('weapons/glock-19/grips.js').split('export const skins = ')[1].split('];\n')[0], /id: '([^']+)', name: '([^']+)'|\['([a-z]+)', '([^']+)'\]/g);
const sights = all(read('weapons/sights/sights.js'), /^  { id: '([^']+)', name: '([^']+)'/gm), muzzles = all(read('weapons/muzzle/muzzles.js'), /screwed\({ id: '([^']+)', name: '([^']+)'/g), grips = all(read('weapons/foregrips/foregrips.js'), /^  under\('([^']+)', '([^']+)'/gm), rails = Object.keys(BEAMS).map(id => ({ id, name: id })), ids = all(read('range/weapons.js'), /^    id: '([^']+)'(?:, slot: '\w+')?, name: '([^']+)'/gm);
const weapons = ids.map(w => ({ ...w, finishes, rails, slot: ['ak-47', 'pump-shotgun', 'ssg10', 'svd', 'mac-10', 'm249', 'saiga-12', 'mp5', 'm4', 'm79'].includes(w.id) ? 'long' : undefined, sights: w.id === 'glock-19' || w.id === 'ak-47' ? sights : [], muzzles: w.id === 'glock-19' ? muzzles : [], grips: w.id === 'ak-47' ? grips : [] }));
const items = itemsOf({ weapons, look: LOOK, start: START, gloves }), storage = (kept = null) => ({ kept, getItem() { return this.kept; }, setItem(key, value) { this.kept = value; } });
const seeded = (a = 7) => () => (a = (a * 16807) % 2147483647) / 2147483647, tierOf = id => TIERS.findIndex(t => t.id === id);

test('everything has its tier, and tiers name only what is there', () => {
  assert.ok(weapons.length >= 7 && sights.length >= 12 && muzzles.length >= 4 && grips.length >= 3 && gloves.length >= 13);
  for (const { id, kind, value } of items) if (['weapon', 'sight', 'muzzle', 'grip', 'rail', 'finish', 'gloves', ...THINGS].includes(kind)) assert.ok(isPlaced(kind, value), `${id} is not in collection/tiers.js`);
  const known = new Set(items.map(i => i.id));
  for (const [kind, tiers] of Object.entries(RARE)) for (const [tier, list] of Object.entries(tiers)) { assert.ok(tierOf(tier) >= 0, tier); for (const id of list.split(' ')) assert.ok(known.has(`${kind}:${id}`), `${kind} ${id}`); }
  assert.equal(TIERS.reduce((sum, t) => sum + t.odds, 0), 100);
});
test('everything has its picture for the list under the crate, made by tools/ui/gear.mjs', () => {
  for (const { id, kind, value } of items) { const cell = kind === 'weapon' ? value : `${{ gloves: 'glove', shoes: 'boots' }[kind] ?? kind}-${value}`; assert.ok(COLOURS[cell] ?? GEAR[cell], id); }
});
test('colours of clothes are the most common, the snake gloves are alone at the top', () => {
  assert.ok(items.filter(i => i.value.startsWith('#')).every(i => i.tier === 0));
  assert.deepEqual(items.filter(i => i.tier === TIERS.length - 1).map(i => i.id), ['gloves:viper']);
});
test('at first there is the Glock without anything, the first clothes and every skin', () => {
  const c = createCollection(items, storage());
  assert.deepEqual(weapons.filter(w => c.owns('weapon', w.id)).map(w => w.id), ['glock-19']);
  assert.ok(!sights.some(s => c.owns('sight', s.id)) && !muzzles.some(s => c.owns('muzzle', s.id)) && !finishes.some(f => c.owns('finish', f.id)));
  assert.deepEqual(gloves.filter(s => c.owns('gloves', s.id)).map(s => s.id), ['tactical']);
  for (const key in LOOK) for (const id in LOOK[key]) assert.equal(c.owns(key, id), id === START[key] || key === 'skin' || key === 'hat' && id === 'none', key + ' ' + id);
  assert.equal(c.brass, 0); assert.equal(c.open(), null);
});
test('a crate is paid and its thing is kept, a duplicate gives a part of the brass back', () => {
  const store = storage(), c = createCollection(items, store), random = seeded(), seen = new Set();
  assert.equal(c.earn(CRATE.price - 1), CRATE.price - 1); assert.equal(c.open(random), null); assert.equal(c.brass, CRATE.price - 1);
  c.earn(1); c.earn(-50); c.earn(NaN);
  assert.ok(AGAIN.pays > 0 && AGAIN.pays < CRATE.price);
  let twice = 0;
  for (let i = 0; !c.done; i++) {
    assert.ok(i < 20000);
    if (i) c.earn(CRATE.price);
    const was = c.brass, item = c.open(random);
    assert.equal(item.again, seen.has(item.id)); assert.equal(item.back, item.again ? AGAIN.pays : 0);
    assert.equal(c.brass, was - CRATE.price + item.back);
    assert.ok(!item.takes || item.takes.some(w => c.owns('weapon', w)), item.id);
    if (item.again) twice++; else { seen.add(item.id); assert.ok(createCollection(items, store).owns(item.kind, item.value)); }
  }
  // Who has everything pays for nothing
  assert.ok(twice); assert.equal(seen.size, items.length); c.earn(CRATE.price);
  const { brass } = c;
  assert.equal(c.open(random), null); assert.equal(c.brass, brass);
});
test('odds are those that are written, and something good comes in time', () => {
  const random = seeded(11), first = TIERS.map(() => 0), n = 20000;
  for (let i = 0; i < n; i++) { const c = createCollection(items, storage()); c.earn(CRATE.price); first[c.open(random).tier]++; }
  TIERS.forEach((t, i) => assert.ok(Math.abs(first[i] / n * 100 - t.odds) < 1.2, `${t.name} ${first[i] / n * 100}`));
  for (let i = 0; i < 60; i++) {
    const c = createCollection(items, storage());
    let dry = 0;
    for (let k = 0; k < 40; k++) { c.earn(CRATE.price); const sure = c.sure, { tier } = c.open(random); dry = tier >= SURE.tier ? 0 : dry + 1; assert.ok(dry < SURE.within); if (sure === 1) assert.ok(tier >= SURE.tier); }
  }
});
test('broken memory is not a problem and what another version knows stays', () => {
  for (const kept of ['broken', 'null', '5', '{}', '{"brass":"a lot","own":5}']) assert.equal(createCollection(items, storage(kept)).brass, 0, kept);
  createCollection(items, null).earn(5);
  const store = storage('{"brass":100,"own":["gloves:later",5]}'), c = createCollection(items, store);
  c.open(seeded());
  assert.ok(JSON.parse(store.kept).own.includes('gloves:later'));
});
test('two windows of the game share the brass', () => {
  const store = storage(), a = createCollection(items, store), b = createCollection(items, store);
  a.earn(60); b.earn(60); assert.equal(b.brass, 120);
  assert.ok(a.open(seeded())); assert.equal(b.open(seeded()), null); assert.equal(b.brass, 20);
});
test('the debug menu puts in anything and gets back what was there', () => {
  const store = storage('{"brass":130,"opened":4,"dry":2,"own":["gloves:later"]}'), c = createCollection(items, store), before = c.all;
  c.put({ own: items.map(i => i.id) });
  assert.ok(c.done); assert.equal(c.brass, 130);
  c.put(before);
  assert.deepEqual(createCollection(items, store).all, before); assert.ok(!c.owns('gloves', 'viper'));
});
test('winning pays more than losing, playing on more than giving up', () => {
  assert.ok(forWave(6) > forWave(1));
  assert.equal(forArena({ waves: 0, record: true }), 0); assert.ok(forArena({ waves: 3, record: true }) > forArena({ waves: 3 }));
  assert.deepEqual(Object.keys(LEVELS).sort(), Object.keys(BRAINS).sort());
  for (const level in LEVELS) assert.ok(forDuel({ won: true, level }) > 2 * forDuel({ won: false, level }));
  assert.equal(forDuel({ won: true, level: 'normal' }), 75); assert.equal(forDuel({ won: false, level: 'normal' }), 25);
  assert.equal(forDuel({ won: true, level: 'normal', to: 2000 }), 2 * forDuel({ won: true, level: 'normal' }));
  for (const people of [3, 4, 5]) assert.ok(forDuel({ won: true, level: 'normal', people }) > forDuel({ won: true, level: 'normal', people: people - 1 }));
  assert.ok(forDuel({ won: true, level: 'hard' }) > forDuel({ won: true, level: 'easy' }));
  assert.ok(!/collection\.earn/.test(read('range/view.js')));
});
test('a crate shows one better colour after another and never says in advance where it stops', () => {
  const plans = TIERS.map((_, i) => planOf(i));
  plans.forEach((plan, tier) => {
    assert.deepEqual(plan.filter(e => e.what === 'upgrade').map(e => e.tier), Array.from({ length: tier }, (_, i) => i + 1));
    assert.ok(plan.every((e, i) => !i || e.at >= plan[i - 1].at)); assert.equal(plan.at(-1).what, 'shown');
    if (tier) { assert.ok(plan.at(-1).at > plans[tier - 1].at(-1).at); const end = plan.findIndex(e => e.what === 'upgrade' && e.tier === tier); assert.deepEqual(plan.slice(0, end), plans.at(-1).slice(0, end)); }
    for (const e of plan) if (e.what === 'charge') assert.ok(e.long > KNOCK * 3);
  });
  assert.ok(plans[0].at(-1).at < 3 && plans.at(-1).at(-1).at < 14);
});

// What a match is fought with
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isShown } from '../../data/shown.js';
import { ARMS, KINDS, OWN, armsOf, draw, handed } from '../../duel/arms.js';

test('every weapon of the game can be chosen, under its name and in its kind', () => {
  const text = readFileSync(new URL('../../range/weapons.js', import.meta.url), 'utf8'), ids = [...text.match(/const IN_GAME = \[(.*)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.deepEqual(Object.keys({ ...KINDS.pistol, ...KINDS.long }).sort(), [...ids].sort());
  for (const [, id, long, name] of text.matchAll(/^    id: '([^']+)',( slot: 'long',)? name: '([^']+)'/gm)) if (ids.includes(id)) assert.equal(KINDS[long ? 'long' : 'pistol'][id], name);
});
test('by chance all of a kind that are shown come, never one twice in a row', () => {
  for (const rule in KINDS) {
    const seen = new Set();
    for (let i = 0, last = null; i < 300; i++) { const next = draw(rule, last); assert.notEqual(next.weapon, last?.weapon); seen.add(next.weapon); last = next; }
    assert.deepEqual([...seen].sort(), Object.keys(KINDS[rule]).filter(id => isShown('weapons', id)).sort());
  }
  assert.equal(draw('own'), OWN);
  assert.deepEqual(draw('svd', draw('svd')), { rule: 'svd', weapon: 'svd' });
});
test('only what makes sense is taken from another browser', () => {
  for (const rule in ARMS) { const one = draw(rule); assert.deepEqual(armsOf(JSON.parse(JSON.stringify(one))), one); }
  for (const bad of [null, 5, {}, { rule: 'pistol', weapon: 'svd' }, { rule: 'svd', weapon: 'ak-47' }, { rule: 'toString', weapon: 'toString' }, { rule: 'long', weapon: null }]) assert.equal(armsOf(bad), OWN);
});
test('a kit with another weapon keeps the clothes and the paint', () => {
  const kit = { held: 'glock-19', gloves: 'red', look: { cap: 'none' }, weapons: [{ id: 'glock-19', sight: 'dot', muzzle: null, finish: { body: 'lava', barrel: 'sand', things: null } }] };
  assert.deepEqual(handed(kit, 'svd'), { ...kit, held: 'svd', weapons: [{ id: 'svd', sight: null, muzzle: null, grip: null, rail: null, finish: { body: 'lava', barrel: 'sand', things: null } }] });
  assert.equal(handed(kit, null).held, 'glock-19');
});

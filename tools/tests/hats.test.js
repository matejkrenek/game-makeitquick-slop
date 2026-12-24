// Every hat has its model with one mesh on bones that the fighter has too, its pictures, and not too many triangles
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { hatOf, hats } from '../../duel/hats.js';
import { START, shows } from '../../duel/wardrobe.js';

const read = url => JSON.parse(readFileSync(url)), fighter = read(new URL('../../models/fighter.gltf.json', import.meta.url)), bones = new Set(fighter.skins[0].joints.map(i => fighter.nodes[i].name));

for (const hat of hats) test(`the hat ${hat.id} fits the fighter`, () => {
  const gltf = read(hat.piece.model), node = gltf.nodes.find(n => n.name === 'cap'), { primitives } = gltf.meshes[node.mesh];
  assert.equal(primitives.length, 1);
  assert.ok(gltf.accessors[primitives[0].indices].count / 3 <= 5600);
  for (const i of gltf.skins[node.skin].joints) assert.ok(bones.has(gltf.nodes[i].name), gltf.nodes[i].name);
  assert.ok(existsSync(hat.piece.map), `${hat.id} has no colours`);
  for (const { uri } of gltf.images) assert.ok(existsSync(new URL(uri, hat.piece.model)), uri);
});

test('only plain hats take the colour of the player, an unknown one is the first', () => {
  assert.ok(shows(START, 'cap')); assert.ok(shows({ ...START, hat: 'beret' }, 'cap'));
  for (const hat of ['none', 'santa']) assert.ok(!shows({ ...START, hat }, 'cap'), hat);
  assert.equal(hatOf('none'), null); assert.equal(hatOf('gone'), hats[0]);
});

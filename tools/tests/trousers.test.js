// Every skin of the trousers has its model with one mesh, on bones that the fighter has too, its pictures, and it leaves room for boots and a shirt
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { TROUSER_SPOTS, trousers, trousersOf } from '../../duel/trousers.js';

const read = url => JSON.parse(readFileSync(url)), fighter = read(new URL('../../models/fighter.gltf.json', import.meta.url)), bones = new Set(fighter.skins[0].joints.map(i => fighter.nodes[i].name));

for (const one of trousers) test(`the trousers ${one.id} fit the fighter`, () => {
  const gltf = read(one.piece.model), node = gltf.nodes.find(n => n.name === 'trousers'), [part, ...more] = gltf.meshes[node.mesh].primitives;
  assert.equal(more.length, 0);
  for (const i of gltf.skins[node.skin].joints) assert.ok(bones.has(gltf.nodes[i].name), gltf.nodes[i].name);
  assert.ok(existsSync(one.piece.map), `${one.id} has no colours`);
  for (const { uri } of gltf.images) assert.ok(existsSync(new URL(uri, one.piece.model)), uri);
  assert.ok(gltf.accessors[part.indices].count / 3 < 9000, 'too many triangles');
  const { min, max } = gltf.accessors[part.attributes.POSITION];
  assert.ok(min[1] > (one.cut === 'suit' ? 0.075 : 0.183) && max[1] < 1.032, `${min[1]} to ${max[1]} m`);
});

test('camouflage has its picture, unknown trousers are the first', () => {
  assert.ok(existsSync(TROUSER_SPOTS));
  assert.equal(trousersOf('gone'), trousers[0]);
});

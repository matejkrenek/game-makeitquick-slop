// Every skin of the boots has its model with one mesh, on bones that the fighter has too, and its pictures
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { boots, bootsOf, bootColours } from '../../duel/boots.js';

const read = url => JSON.parse(readFileSync(url)), fighter = read(new URL('../../models/fighter.gltf.json', import.meta.url)), bones = new Set(fighter.skins[0].joints.map(i => fighter.nodes[i].name));

for (const pair of boots) test(`the boots ${pair.id} fit the fighter`, () => {
  const gltf = read(pair.piece.model), node = gltf.nodes.find(n => n.name === 'boots'), [part] = gltf.meshes[node.mesh].primitives;
  assert.equal(gltf.meshes[node.mesh].primitives.length, 1);
  for (const i of gltf.skins[node.skin].joints) assert.ok(bones.has(gltf.nodes[i].name), gltf.nodes[i].name);
  assert.ok(existsSync(pair.piece.map), `${pair.id} has no colours`);
  for (const { uri } of gltf.images) assert.ok(existsSync(new URL(uri, pair.piece.model)), uri);
  if (pair.spots) assert.ok(existsSync(pair.spots));
  assert.ok(gltf.accessors[part.indices].count / 3 <= 9000, 'too many triangles');
});

test('no boots stick out of the trousers, which are 51 x 60 mm around the shaft', () => {
  for (const { id, piece: { model } } of boots) {
    const gltf = read(model), { bufferView, count } = gltf.accessors[0], bytes = Buffer.from(gltf.buffers[0].uri.split(',')[1], 'base64');
    for (let i = 0; i < count; i++) {
      const [x, y, z] = [0, 4, 8].map(k => bytes.readFloatLE(gltf.bufferViews[bufferView].byteOffset + i * 12 + k) * 1000);
      if (y > 187) assert.ok(Math.hypot((Math.abs(x) - 197.3) / 49, (z + 11.1) / 58) < 1, `${id} at ${[x, y, z].map(Math.round)}`);
    }
  }
});

test('only plain boots take the colour of the player, on their leather', () => {
  assert.equal(bootColours(bootsOf('combat'), '#a01c18')[0], '#a01c18');
  assert.equal(bootColours(bootsOf('combat'), '#a01c18').length, 4);
  assert.equal(bootColours(bootsOf('croc'), '#a01c18'), null);
  assert.equal(bootsOf('gone'), boots[0]);
});

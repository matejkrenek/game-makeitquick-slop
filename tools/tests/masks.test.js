// Every skin of the ski mask has its model with one mesh, on bones that the fighter has too, and its pictures
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { colourOf, maskOf, masks } from '../../duel/masks.js';

const read = url => JSON.parse(readFileSync(url)), fighter = read(new URL('../../models/fighter.gltf.json', import.meta.url)), bones = new Set(fighter.skins[0].joints.map(i => fighter.nodes[i].name));

for (const mask of masks) test(`the mask ${mask.id} fits the fighter`, () => {
  const gltf = read(mask.piece.model), node = gltf.nodes.find(n => n.name === 'mask');
  assert.equal(gltf.meshes[node.mesh].primitives.length, 1);
  for (const i of gltf.skins[node.skin].joints) assert.ok(bones.has(gltf.nodes[i].name), gltf.nodes[i].name);
  assert.ok(existsSync(mask.piece.map), `${mask.id} has no colours`);
  for (const { uri } of gltf.images) assert.ok(existsSync(new URL(uri, mask.piece.model)), uri);
});

test('only plain masks take the colour of the player, an unknown one is the first', () => {
  assert.equal(colourOf(maskOf('knit'), '#a01c18'), '#a01c18');
  assert.equal(colourOf(maskOf('skull'), '#a01c18'), null);
  assert.equal(maskOf('gone'), masks[0]);
});

// Every top has its model with a mesh for the fighter and a sleeve for first person, on bones that both have too, and its pictures
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { putSleeves, putTop, topOf, tops } from '../../duel/tops.js';

const read = url => JSON.parse(readFileSync(url)), bonesOf = name => { const g = read(new URL(`../../models/${name}.gltf.json`, import.meta.url)); return new Set(g.skins[0].joints.map(i => g.nodes[i].name)); };
const fighter = bonesOf('fighter'), arm = bonesOf('arm');

for (const { cut, piece } of new Map(tops.map(t => [t.cut, t])).values()) test(`the cut ${cut} fits the fighter and the hands`, () => {
  const gltf = read(piece.model);
  for (const [name, bones, most] of [['shirt', fighter, 10500], ['sleeve', arm, 5000]]) {
    const node = gltf.nodes.find(n => n.name === name), [part, ...more] = gltf.meshes[node.mesh].primitives;
    assert.equal(more.length, 0);
    for (const i of gltf.skins[node.skin].joints) assert.ok(bones.has(gltf.nodes[i].name), gltf.nodes[i].name);
    assert.ok(gltf.accessors[part.indices].count / 3 < most, 'too many triangles');
    if (name === 'shirt') { const { min } = gltf.accessors[part.attributes.POSITION]; assert.ok(min[1] > 0.9, `it ends at ${min[1]} m, over the pockets of trousers`); }
  }
  for (const { uri } of gltf.images) assert.ok(existsSync(new URL(uri, piece.model)), uri);
});
test('every skin has its pictures, unknown ones are the first', () => {
  for (const { id, piece, spots } of tops) for (const url of [piece.map, spots]) if (url) assert.ok(statSync(url).size > 5000, id);
  assert.equal(topOf('gone'), tops[0]);
});
test('it is light grey only until the first one is there, only dyed ones take a colour', async () => {
  const done = [], figure = { paint: (name, colour) => done.push(['paint', name, colour]), wear: async (name, piece, colour) => { done.push(['wear', name, colour]); return true; } };
  await putTop(figure, 'knit', '#a01c18'); await putTop(figure, 'knit', '#24427c'); await putTop(figure, 'nordic', '#24427c');
  assert.deepEqual(done, [['paint', 'shirt', '#a01c18'], ['wear', 'shirt', '#a01c18'], ['wear', 'shirt', '#24427c'], ['wear', 'shirt', null]]);
  const arms = { paint() {}, dress: async (name, piece, colour) => { assert.deepEqual([name, colour], ['sleeve', null]); return true; } };
  assert.equal(await putSleeves(arms, 'nordic', '#24427c'), true);
});

// Faces of zombies: the models have the shapes the engine moves, and what a face does stays within what they can show
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { SHAPES, createFace } from '../../engine/3d/face.js';

const models = new URL('../../models/', import.meta.url), at = name => SHAPES.indexOf(name);
const figure = () => ({ frames: { head: new THREE.Matrix4().makeTranslation(0, 1.5, 0) }, manner: { gait: 'shamble' }, reach: 0, hits: 0, struck: 0, swing: null, limp: false, jaw: 0.1 });
const run = (face, one, s, each = () => {}) => { for (let t = 0; t < s; t += 1 / 60) { each(t); face.update(1 / 60, one, new THREE.Vector3(0, 1.6, -3)); for (const x of face.moods) assert.ok(x >= -0.451 && x <= 1.001, `a shape is at ${x}`); for (const x of face.eyes) assert.ok(Math.abs(x) < 0.55, `an eye is turned by ${x}`); } };

test('every zombie with a human body has a face the engine can move', async () => {
  const files = (await readdir(models)).filter(f => /^zombie-.*\.gltf\.json$/.test(f));
  assert.ok(files.length >= 10);
  for (const f of files) {
    const gltf = JSON.parse(await readFile(new URL(f, models)));
    if (gltf.meshes[0].extras.rest) continue;   // an animal, see restOf() in 3d/hound.js: it only opens its mouth
    const { face, eyes } = gltf.meshes[0].extras, raw = Buffer.from(face.data, 'base64'), points = gltf.accessors[0].count;
    assert.deepEqual(face.shapes, SHAPES, f);
    assert.equal(raw.length, face.count * (2 + SHAPES.length * 6), f);
    assert.ok(face.count <= 2048, `${f}: a picture as wide as this many points is not possible everywhere`);
    for (let i = 0; i < face.count; i++) assert.ok(raw.readUInt16LE(i * 2) < points, f);
    assert.ok(eyes[0][0] < 0 && eyes[1][0] > 0, `${f}: the left eye is first`);
  }
});

test('a face is angry near somebody, shuts its eyes when it is hit and goes slack when it dies', () => {
  for (let i = 0; i < 30; i++) {
    const face = createFace(), one = figure();
    run(face, one, 3);
    one.reach = 1; run(face, one, 2);
    assert.ok(face.moods[at('angry')] > 0.5, 'angry');
    one.hits = 1; one.struck = 1; run(face, one, 0.2);
    assert.ok(face.moods[at('shut_L')] > 0.6 && face.moods[at('shut_R')] > 0.6 && face.moods[at('pain')] > 0.6, 'hurt');
    for (const name of ['swipe', 'grab', 'slam', 'spit', 'scream']) { run(face, one, 1.2, t => { one.swing = { name, time: 1.2, lands: 0.6, t }; }); one.swing = null; }
    one.limp = true; run(face, one, 4);
    assert.ok(face.moods[at('angry')] < 0.05 && face.moods[at('shut_L')] > 0.2 && one.jaw > 0.2, 'slack');
    const before = [...face.moods]; run(face, one, 1);
    assert.deepEqual([...face.moods], before);
  }
});

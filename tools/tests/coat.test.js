// Finishes go on every area of a weapon on its own
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { AREAS, COATS, allOver, finishOf, wrap } from '../../weapons/finishes.js';

globalThis.fetch = async () => ({ ok: true, blob: async () => ({}) });
globalThis.createImageBitmap = async () => ({ close() {} });
const { createCoat } = await import('../../engine/3d/coat.js');

const mesh = (name, material, ...children) => { const o = new THREE.Mesh(new THREE.BoxGeometry(), material); o.name = name; if (children.length) o.add(...children); return o; };
const plain = () => new THREE.MeshStandardMaterial({ map: new THREE.Texture() });
// What a material is drawn with
const paintOf = o => { const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' }; o.material.onBeforeCompile(shader); return shader.uniforms; };
const isPainted = o => paintOf(o).coatMore.value.x > 0;

test('parts that share a material are painted by their areas, and things on the weapon by theirs', async () => {
  const one = plain(), guard = mesh('handguard_lower', one), nut = mesh('muzzle_nut', one), barrel = mesh('barrel', one, guard, nut), receiver = mesh('receiver', one), root = new THREE.Group().add(receiver, barrel), copies = [];
  const coat = createCoat(root, { ...COATS.long, own: true, copied: (from, copy) => copies.push([from, copy]) }), sight = mesh('sight', plain());
  coat.add(sight, { on: receiver });
  await wrap(coat, { body: 'sand', barrel: null, things: null });
  assert.deepEqual([receiver, guard, barrel, nut, sight].map(isPainted), [true, true, false, false, false]);
  await wrap(coat, { body: null, barrel: 'lava', things: 'sand' });
  assert.deepEqual([receiver, guard, barrel, nut, sight].map(isPainted), [false, false, true, true, true]);
  assert.equal(copies.length, 1); assert.equal(copies[0][0], one); assert.equal(copies[0][1].map, one.map);
  assert.equal(receiver.material, guard.material); assert.equal(barrel.material, nut.material);
  await coat.put(finishOf('viper')); assert.ok([receiver, guard, barrel, nut, sight].every(isPainted));
  await wrap(coat, null); assert.ok(![receiver, guard, barrel, nut, sight].some(isPainted));
});
test('every weapon has the parts its areas are made of', () => {
  const text = readFileSync(new URL('../../project.js', import.meta.url), 'utf8'), models = { 'glock-19': 'pistol', 'cz-p10c': 'pistol', 'walther-pdp': 'pistol', 'colt-1911': 'pistol', 'mac-10': 'machine', 'mp5': 'roller', 'm79': 'breaking', 'desert-eagle': 'open', 'r8-revolver': 'revolver', 'ak-47': 'long', 'm4': 'long', 'pump-shotgun': 'long', 'saiga-12': 'long', 'svd': 'scoped', 'ssg10': 'bolted', 'm249': 'belted' };
  for (const [id, kind] of Object.entries(models)) {
    assert.ok(text.includes(`COATS.${kind}`), kind);
    const { nodes } = JSON.parse(readFileSync(new URL(`../../models/${id}.gltf.json`, import.meta.url), 'utf8')), { areas, bare } = COATS[kind];
    assert.ok(Object.keys(areas).every(area => AREAS[area]), kind);
    assert.ok(nodes.some(n => areas.barrel.test(n.name) && n.mesh !== undefined && !bare.test(n.name)), `${id} has no barrel to paint`);
    if (areas.things) assert.ok(nodes.some(n => areas.things.test(n.name)), id);
  }
  assert.deepEqual([allOver('lava'), allOver('gone')], [{ body: 'lava', barrel: 'lava', things: 'lava' }, { body: null, barrel: null, things: null }]);
});

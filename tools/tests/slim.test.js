// Smaller geometry of the page for players (engine/3d/slim.js) is the same geometry
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fromSlim, toSlim } from '../../engine/3d/slim.js';

const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, NEAR = { POSITION: 2e-5, NORMAL: 5e-4, TANGENT: 5e-4, TEXCOORD_0: 1e-4, WEIGHTS_0: 5e-4 };

for (const name of ['round-9mm', 'arm', 'fighter']) test(`${name} is the same after it was made smaller`, () => {
  const gltf = JSON.parse(readFileSync(new URL(`../../models/${name}.gltf.json`, import.meta.url), 'utf8')), bin = Buffer.from(gltf.buffers[0].uri.split(',')[1], 'base64');
  const { bytes, ...slim } = toSlim(gltf, bin), back = fromSlim({ slim }, bytes);
  assert.equal(back.length, bin.length);
  assert.ok(bytes.length < bin.length * 0.75);
  const old = new DataView(bin.buffer, bin.byteOffset), now = new DataView(back.buffer);
  for (const { primitives } of gltf.meshes) for (const p of primitives) for (const [what, i] of [...Object.entries(p.attributes), ['index', p.indices]]) {
    const a = gltf.accessors[i], from = gltf.bufferViews[a.bufferView].byteOffset ?? 0, read = { 5121: ['getUint8', 1], 5123: ['getUint16', 2], 5126: ['getFloat32', 4] }[a.componentType];
    let worst = 0;
    for (let n = 0; n < a.count * WIDTH[a.type]; n++) worst = Math.max(worst, Math.abs(old[read[0]](from + n * read[1], true) - now[read[0]](from + n * read[1], true)));
    assert.ok(worst <= (NEAR[what] ?? 0), `${what} is off by ${worst}`);
  }
});

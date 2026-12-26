// Merged shapes whose parts are simplified one by one, 3d/afar.js of the engine: nothing of the whole shape may be lost on the way
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { layered } from '../../engine/3d/afar.js';

const run = making => { for (;;) { const o = making.next(); if (o.done) return o.value; } };
const ball = x => new THREE.SphereGeometry(0.5, 40, 30).translate(x, 0, 0).toNonIndexed();

test('the whole shape keeps its triangles in their order, simpler ones lie behind it', () => {
  const list = [ball(0), ball(20)], count = list[0].attributes.position.count, old = mergeGeometries(list), g = run(layered(old, [{ from: 0, count, bulky: true }, { from: count, count }]));
  assert.equal(g.runs.whole, count * 2); assert.equal(g.drawRange.count, count * 2); assert.equal(g.runs.bulky, 1);
  assert.ok(g.index.count > g.runs.whole); assert.ok(g.attributes.position.count < count * 2, 'corners that are the same are joined');
  for (let i = 0; i < count * 2; i++) for (const [name, n] of [['position', 3], ['normal', 3], ['uv', 2]]) for (let s = 0; s < n; s++) assert.equal(g.attributes[name].getComponent(g.index.getX(i), s), old.attributes[name].getComponent(i, s));
});

test('every simpler shape stays near its own part and has fewer triangles', () => {
  const list = [ball(0), ball(20)], count = list[0].attributes.position.count, g = run(layered(mergeGeometries(list), [{ from: 0, count }, { from: count, count }]));
  for (const part of [0, 1]) {
    let last = Infinity;
    for (let level = 0; level <= 6; level++) {
      const [start, n] = g.runs.of(part, level);
      assert.ok(n <= last && n > 0); last = n;
      for (let i = start; i < start + n; i++) assert.ok(Math.abs(Math.hypot(g.attributes.position.getX(g.index.getX(i)) - part * 20, g.attributes.position.getY(g.index.getX(i)), g.attributes.position.getZ(g.index.getX(i))) - 0.5) < 0.01);
    }
    assert.ok(last < count * 0.4);
  }
  assert.ok(g.userData.shade.index.count <= g.runs.whole);
});

// How zombies get onto things: the way of the body (3d/moves/clamber.js of the engine), the shape of what is in front of them, and what a game that only shows them gets to know
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { STEP, createHeights } from '../../arena/heights.js';
import { createHerd, pack, unpack } from '../../arena/herd.js';
import { createTrail } from '../../engine/net/trail.js';

// Only the numbers of the module, three.js is for the pose
const source = (await readFile(new URL('../../engine/3d/moves/clamber.js', import.meta.url), 'utf8')).replace(/^import .*$/m, 'const THREE = {};');
const { mountAt, track } = await import('data:text/javascript,' + encodeURIComponent(source));
const box = (min, max) => ({ min: { x: min[0], y: min[1], z: min[2] }, max: { x: max[0], y: max[1], z: max[2] } });

test('on the way up nobody is ever inside the thing, so whoever is hit falls beside it or onto it', () => {
  for (const [high, edge] of [[0.4, 0.2], [0.8, 0.2], [1.45, 0.3], [2.6, 0.25], [0.8, 0.5]]) for (let k = 0; k <= 1; k += 0.01) {
    const { y, z } = mountAt({ k, high, edge, far: edge + 0.35 });
    assert.ok(z <= edge || y >= high - STEP, `${high} m at ${k.toFixed(2)}`);
  }
  for (let k = 0; k <= 1; k += 0.01) { const { y, z } = mountAt({ k, high: -0.9, edge: 0.1, far: 1.4 }); assert.ok(y === 0 || z > 0.3, 'down at ' + k); }
});
test('it begins where it stands and ends where it should, without a jump on the way', () => {
  for (const m of [{ high: 0.8, far: 0.55 }, { high: -0.9, far: 1.4 }, { high: 0.95, far: 1.3, over: true }, { high: 1, far: 1, leap: true }]) {
    let last = mountAt({ ...m, k: 0 });
    assert.ok(Math.hypot(last.y, last.z) < 1e-9);
    for (let k = 0.01; k <= 1.0001; k += 0.01) { const now = mountAt({ ...m, k }); assert.ok(Math.hypot(now.y - last.y, now.z - last.z) < 0.09); last = now; }
    assert.ok(Math.abs(last.y - (m.over ? 0 : m.high)) < 1e-6 && Math.abs(last.z - m.far) < 1e-6);
  }
});
test('nothing goes past the places a limb is told to be at', () => {
  const keys = [[0, 0], [0.2, 1], [0.4, 1], [0.5, 0.2], [1, 0.9]];
  for (const [k, v] of keys) assert.ok(Math.abs(track(keys, k)[0] - v) < 1e-9);
  for (let k = 0; k <= 1; k += 0.01) assert.ok(track(keys, k)[0] >= -1e-9 && track(keys, k)[0] <= 1 + 1e-9);
});
test('the front of a thing and its depth are found', () => {
  const heights = createHeights(() => [box([-1, 0, -1.3], [1, 0.9, -1]), box([-1, 0, -5], [1, 0.8, -3])]);
  const thin = heights.shape(0, -0.7, 0, -1, 0.9, 0.62), wide = heights.shape(0, -2.7, 0, -1, 0.8, 0.62);
  assert.ok(Math.abs(thin.edge - 0.3) < 0.04 && Math.abs(thin.deep - 0.3) < 0.05 && Math.abs(wide.edge - 0.3) < 0.04 && wide.deep >= 0.8);
});
test('another game sees the same climb from its beginning to its end', () => {
  const mount = { k: 0, high: 0.8, edge: 0.22, far: 0.57, over: false, deep: 0.8 }, one = t => { const k = (t - 0.3) / 1.4, up = k >= 0 && k < 1; return { net: 4, x: 0, y: up ? mountAt({ ...mount, k }).y : k < 0 ? 0 : 0.8, z: 0, yaw: 0, climb: up ? k : 1, mount: up ? mount : null }; };
  const sent = JSON.parse(JSON.stringify(pack([one(1)])))[0], back = unpack([sent]).get(4);
  assert.deepEqual(back.mount, { high: 0.8, edge: 0.22, far: 0.57, over: false, deep: 0.8 });
  assert.equal(pack([one(0)])[0].length + 5, sent.length);
  assert.equal(unpack([sent.slice(0, -1)]), null);
  assert.equal(unpack(pack([{ ...one(1), mount: { ...mount, high: -0.9 } }])).get(4).mount.high, -0.9);
  const herd = createHerd(createTrail);
  let last = 0, seen = 0;
  for (let t = 0; t < 2.4; t += 1 / 60) {
    if (Math.floor(t * 20) !== Math.floor((t - 1 / 60) * 20)) herd.add(t, unpack(pack([one(t)])), t + 0.03);
    const s = herd.at(t + 0.03).get(4);
    if (!s?.mount) continue;
    seen++; assert.ok(s.climb >= last - 0.001 && s.climb - last < 0.12, `${last} to ${s.climb}`); last = s.climb;
  }
  assert.ok(seen > 60 && last > 0.9);
});

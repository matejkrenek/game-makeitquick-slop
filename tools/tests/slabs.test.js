// Boxes that stop people around something round: as wide as it is on every height, and one still gets over a low one
import test from 'node:test';
import assert from 'node:assert/strict';
import { slabsOf } from '../../duel/maps/large/slabs.js';
import { findVault } from '../../engine/3d/vault.js';

const { sin, cos, PI } = Math, AROUND = 24, UP = 12;
// Half of a ball, r = its radius, high = m, moved to x, z
function dome(r, high, x = 0, z = 0) {
  const at = (i, j) => { const a = i / AROUND * 2 * PI, b = j / UP * PI / 2; return [x + cos(a) * cos(b) * r, sin(b) * high, z + sin(a) * cos(b) * r]; }, list = [];
  for (let i = 0; i < AROUND; i++) for (let j = 0; j < UP; j++) list.push(...at(i, j), ...at(i + 1, j), ...at(i + 1, j + 1), ...at(i, j), ...at(i + 1, j + 1), ...at(i, j + 1));
  return Float32Array.from(list);
}
const cuts = high => [0, 0.3, 0.58, 0.82, 1].map(k => k * high);

test('boxes follow a round thing and leave its corners free', () => {
  const boxes = slabsOf(dome(1.2, 1.5, 7, -4), { cuts: cuts(1.5), rows: 4 }), stops = (x, y, z) => boxes.some(({ min, max }) => x >= min[0] && x <= max[0] && y >= min[1] && y <= max[1] && z >= min[2] && z <= max[2]);
  assert.ok(boxes.length > 6 && boxes.length < 20, `${boxes.length} boxes`);
  for (let y = 0.05; y < 1.45; y += 0.1) for (let a = 0; a < 2 * PI; a += 0.2) {
    const r = 1.2 * Math.sqrt(1 - (y / 1.5) ** 2);
    if (r > 0.6) assert.ok(stops(7 + cos(a) * (r - 0.42), y, -4 + sin(a) * (r - 0.42)), `a hole at ${y.toFixed(2)}`);
    assert.ok(!stops(7 + cos(a) * (r + 0.42), y, -4 + sin(a) * (r + 0.42)), `it stops in the air at ${y.toFixed(2)}`);
  }
});

test('one gets over a low rock and not over a high one', () => {
  const over = high => {
    const walls = slabsOf(dome(1, high), { cuts: cuts(high), rows: 4 }).map(({ min: [x, y, z], max: [u, v, w] }) => ({ min: { x, y, z }, max: { x: u, y: v, z: w } }));
    return Array.from({ length: 12 }, (_, i) => i / 6 * PI).filter(a => [0, 0.2, 0.4, 0.6, 0.8].some(d => findVault(walls, { x: -cos(a) * (2.2 - d), y: 0, z: -sin(a) * (2.2 - d), dx: cos(a), dz: sin(a), speed: 4.5, onward: true }))).length;
  };
  assert.ok(over(1.05) >= 8, `only from ${over(1.05)} sides of 12`);
  assert.equal(over(1.7), 0);
});

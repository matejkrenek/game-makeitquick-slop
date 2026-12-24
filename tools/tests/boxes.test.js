// Boxes packed in a row give the same answers as boxes asked one by one
import test from 'node:test';
import assert from 'node:assert/strict';
import { crosses, packBoxes } from '../../engine/3d/boxes.js';
import { clear } from '../../duel/brain.js';

const AXES = ['x', 'y', 'z'];
function crossed({ min, max }, a, b, edge) {   // edge = touching of a side counts
  let from = 0, to = 1;
  for (const [i, k] of AXES.entries()) {
    const d = b[i] - a[i];
    if (Math.abs(d) < 1e-9) { if (a[i] < min[k] || a[i] > max[k]) return false; continue; }
    const s = (min[k] - a[i]) / d, e = (max[k] - a[i]) / d;
    from = Math.max(from, Math.min(s, e)); to = Math.min(to, Math.max(s, e));
  }
  return edge ? from <= to : from < to;
}

test('packed boxes are crossed by the same ways as separate ones', () => {
  let seed = 5, hits = 0;
  const random = (size = 10) => ((seed = seed * 16807 % 2147483647) / 2147483647 - 0.5) * 2 * size;
  for (let n = 0; n < 5000; n++) {
    const boxes = Array.from({ length: 4 }, () => { const at = AXES.map(() => random()); return { min: Object.fromEntries(AXES.map((k, i) => [k, at[i] - 1 - Math.abs(random(2))])), max: Object.fromEntries(AXES.map((k, i) => [k, at[i] + 1 + Math.abs(random(2))])) }; });
    const a = AXES.map(() => random()), b = AXES.map(() => random());
    if (n % 5 === 0) b[1] = a[1];
    if (n % 7 === 0) b[0] = a[0];
    const wanted = boxes.some(box => crossed(box, a, b, true)); hits += wanted;
    assert.equal(crosses(packBoxes(boxes), ...a, ...b), wanted);
    assert.equal(clear(a, b, boxes), !boxes.some(box => crossed(box, a, b, false)));
  }
  assert.ok(hits > 500 && hits < 4500);
});

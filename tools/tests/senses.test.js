// What a shot does to the screen and ears: it is felt, passes quickly, adds up and can be turned off
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSenses } from '../../engine/3d/senses.js';
import { shooting as glock } from '../../weapons/glock-19/shooting.js';
import { shooting as ak } from '../../weapons/ak-47/shooting.js';
import { shooting as shotgun } from '../../weapons/pump-shotgun/shooting.js';
import { shooting as eagle } from '../../weapons/desert-eagle/shooting.js';

const top = (s, seconds, dt = 1 / 240) => { const m = { x: 0, y: 0, roll: 0, zoom: 0 }; for (let t = 0; t < seconds; t += dt) { s.update(dt); const k = s.shock; for (const i in m) m[i] = Math.max(m[i], Math.abs(k[i])); } return m; };
for (const [name, { felt }] of Object.entries({ glock, ak, eagle })) test(name + ': one shot is seen, but stays small, and the picture is still in half a second', () => {
  const s = createSenses();
  s.feel(felt.fire);
  const m = top(s, 0.5);
  assert.ok(m.y > 0.004 && m.y < 0.015, 'up ' + m.y);
  assert.ok(m.roll < 0.012 && m.zoom < 1.06, `roll ${m.roll}, zoom ${m.zoom}`);
  const k = s.shock;
  assert.ok(Math.abs(k.x) + Math.abs(k.y) + Math.abs(k.roll) < 0.0005);
});
test('ten shots ring much more than one and it fades in a few seconds', () => {
  const one = createSenses(), many = createSenses();
  one.feel(glock.felt.fire);
  for (let i = 0; i < 10; i++) { many.feel(ak.felt.fire); top(many, 0.1); }
  assert.ok(many.ears > 2.5 * one.ears && many.ears <= 1);
  assert.ok(top(many, 0.1).zoom < 1.1);
  top(many, 8);
  assert.equal(many.ears, 0);
});
test('the shotgun dulls the ears and does not make them ring, what rang before goes on', () => {
  const s = createSenses();
  s.feel(shotgun.felt.fire);
  assert.ok(s.ears > 0.2);
  assert.equal(s.ringing, 0);
  s.feel(glock.felt.fire);
  assert.ok(s.ringing > 0 && s.ringing < s.ears);
  top(s, 8);
  assert.equal(s.ears + s.ringing, 0);
});
test('the zoom always hides the edges of the moved picture', () => {
  const s = createSenses(), aspect = 16 / 9;
  for (let i = 0; i < 200; i++) {
    if (i % 12 === 0) s.feel(ak.felt.fire);
    s.update(1 / 120);
    const { x, y, roll, zoom } = s.shock;
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const px = a * aspect / 2 / zoom, py = b / 2 / zoom;
      assert.ok(Math.abs(px * Math.cos(roll) - py * Math.sin(roll) - x) <= aspect / 2 + 1e-4);
      assert.ok(Math.abs(px * Math.sin(roll) + py * Math.cos(roll) - y) <= 0.5 + 1e-4);
    }
  }
});
test('off means off', () => {
  const s = createSenses();
  s.setLevel('off');
  s.feel(glock.felt.fire);
  s.update(0.01);
  assert.deepEqual({ ...s.shock }, { x: 0, y: 0, roll: 0, zoom: 1, daze: 0, dark: 0 });
});

// What joints of the hands go by: it gets where it should, never jumps and never changes its speed at once, whatever the goal does
import test from 'node:test';
import assert from 'node:assert/strict';
import { glide } from '../../engine/3d/spring.js';

test('a goal that jumps and turns back gives a smooth way', () => {
  const g = glide(0.2), dt = 1 / 240; let x = g.step(0, dt), v = 0, jolt = 0, step = 0;
  for (let i = 0; i < 480; i++) {
    const to = i < 20 ? 1 : i < 40 ? -1 : 1, now = g.step(to, dt), speed = (now - x) / dt;
    step = Math.max(step, Math.abs(now - x)); jolt = Math.max(jolt, Math.abs(speed - v)); x = now; v = speed;
  }
  assert.ok(step < 0.08 && jolt < 4, `${step} ${jolt}`);
  assert.ok(Math.abs(x - 1) < 1e-3);
});
test('the way is the same at any frame rate, and without time it is there at once', () => {
  const at = fps => { const g = glide(0.2); g.step(0, 1 / fps); for (let i = 0; i < fps * 0.1; i++) g.step(1, 1 / fps); return g.x; };
  assert.ok(Math.abs(at(30) - at(240)) < 1e-6);
  const g = glide(0.2); g.step(0, 0.01); assert.equal(g.step(5, 0), 5);
});

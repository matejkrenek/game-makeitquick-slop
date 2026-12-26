// The course of pictures per second in the corner of a game
import assert from 'node:assert/strict';
import test from 'node:test';
import { COLUMNS, createClock, createFrames } from '../../game/frames.js';

const near = (a, b, by = 0.01) => assert.ok(Math.abs(a - b) <= by * b, `${a} is not ${b}`);
test('an even game has the same average and lows', () => {
  const f = createFrames();
  assert.deepEqual([f.average, f.low(0.01), f.slowest], [0, 0, 0]);
  for (let i = 0; i < 1800; i++) f.add(1 / 180);
  for (const v of [f.average, f.low(0.01), f.low(0.001)]) near(v, 180);
});
test('lows are the average of the slowest pictures', () => {
  const f = createFrames();
  for (let i = 0; i < 1000; i++) f.add(i % 100 === 50 ? i === 50 ? 0.25 : 0.02 : 0.005);
  near(f.low(0.001), 4); assert.equal(f.slowest, 0.25);
  near(f.low(0.01), 10 / (0.25 + 9 * 0.02));
  near(f.average, 1000 / (0.25 + 9 * 0.02 + 990 * 0.005));
});
test('the columns hold the whole game and keep every drop', () => {
  const f = createFrames();
  let n = 0;
  for (let t = 0; t < 1800; t += 1 / 120, n++) f.add(n === 5000 ? 0.08 : 1 / 120);
  assert.ok(f.used > COLUMNS / 2 && f.used <= COLUMNS);
  const all = Array.from({ length: f.used }, (_, i) => i), low = all.filter(i => f.dip(i) < 13);
  assert.equal(low.length, 1);
  assert.ok(low[0] / f.used < 0.05, 'near the beginning');
  for (const i of all) near(f.at(i), 120, 0.05);
  f.clear();
  assert.deepEqual([f.used, f.count, f.average, f.low(0.01)], [0, 0, 0, 0]);
});
test('a pause, a hidden page and a start do not count, a long stop does', () => {
  const c = createClock();
  assert.equal(c.took(1 / 60, 1000), null);
  near(c.took(0.01, 1010), 0.01);
  assert.equal(c.took(0.01, 9000), null);         // a menu was open
  near(c.took(0.1, 9400), 0.4);                   // the loop cuts it to 0.1
  c.hide(); assert.equal(c.took(0.1, 9900), null);
  near(c.took(0.01, 9910), 0.01);
});

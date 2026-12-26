// Time in the game: only what was seen, kept for the next time, also with two games open
import assert from 'node:assert/strict';
import test from 'node:test';
import { createPlaytime, playedFor } from '../../game/playtime.js';

const box = (kept = {}) => ({ kept, getItem: k => kept[k] ?? null, setItem(k, v) { kept[k] = v; } });
test('only the time in sight counts and it is kept', () => {
  let s = 100;
  const store = box({ playtime: '3600' }), one = createPlaytime({ store, now: () => s });
  assert.equal(one.seconds, 3600);
  one.seen(true); s += 10; assert.equal(one.seconds, 3610);
  one.seen(false); s += 500; assert.equal(one.seconds, 3610);
  one.seen(true); s += 20; one.save(); s += 5; assert.equal(one.seconds, 3635);
  assert.equal(createPlaytime({ store, now: () => s }).seconds, 3630);
});
test('two games add to the same time, sleep of the computer does not', () => {
  let s = 0;
  const store = box(), a = createPlaytime({ store, now: () => s }), b = createPlaytime({ store, now: () => s });
  a.seen(true); s = 10; a.save(); b.seen(true); s = 20; b.save(); a.save();
  assert.equal(a.seconds, 30);
  s += 8 * 3600; a.save(); assert.equal(a.seconds, 60);
});
test('nonsense or a browser that keeps nothing does not break it', () => {
  let s = 0;
  assert.equal(createPlaytime({ store: box({ playtime: 'x' }) }).seconds, 0);
  const none = { getItem() { throw new Error(); }, setItem() { throw new Error(); } }, one = createPlaytime({ store: none, now: () => s });
  one.seen(true); s = 10; one.save(); s = 15; assert.equal(one.seconds, 15);
});
test('minutes, then hours', () => {
  assert.deepEqual([0, 59, 3599, 3600, 45360, 360000].map(n => playedFor(n)[1]), [0, 0, 59, 1, 12.6, 100]);
});

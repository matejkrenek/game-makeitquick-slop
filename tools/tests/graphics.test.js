// What the player sets on the page Graphics: levels of details and the limit of frames
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoop } from '../../engine/2d/loop.js';
import { DETAILS, FULL, QUALITY, createGraphics, createWatch, mix, sharpness } from '../../engine/3d/quality.js';

const box = () => { const kept = {}; return { kept, getItem: k => kept[k] ?? null, setItem(k, v) { kept[k] = v; } }; };

test('every value of a level belongs to one detail', () => {
  assert.deepEqual(Object.values(DETAILS).flat().sort(), Object.keys(QUALITY.high).filter(k => k !== 'name').sort());
});
test('one detail apart from the others makes a mixture, which is remembered', () => {
  const store = box(), one = createGraphics(store);
  assert.equal(one.quality, null);
  one.choose('auto');
  one.set('shadows', 'low', 'high');   // automatic, drawn at the highest level now
  assert.equal(one.quality, 'custom');
  assert.deepEqual(mix(one.details()), { ...QUALITY.high, name: 'Custom', shadow: QUALITY.low.shadow });
  const again = createGraphics(store);
  assert.deepEqual([again.quality, again.details()], ['custom', one.details()]);
  again.set('shadows', 'high');
  assert.equal(again.quality, 'high');
  again.choose('nonsense'); again.set('shadows', 'nonsense');
  assert.equal(again.quality, 'high');
});
test('a chosen resolution stays with any quality and never goes over the screen', () => {
  const store = box(), one = createGraphics(store);
  assert.equal(one.lines, 0);
  one.resolve(1080); one.choose('low');
  assert.equal(createGraphics(store).lines, 1080);
  for (const q of Object.values(QUALITY)) {
    assert.equal(Math.round(sharpness(q, 1080, 1440, 1) * 1440), 1080);
    assert.equal(Math.round(sharpness(q, 1080, 960, 1.5) * 960), 1080);
    assert.equal(sharpness(q, 2160, 1440, 1), 1);
    assert.equal(sharpness(q, FULL, 800, 3), 3);
  }
  assert.equal(sharpness(QUALITY.low, 0, 1440, 1), 0.75);
  store.kept.lines3d = 'many';
  assert.equal(createGraphics(store).lines, 0);
});
test('the grain is as strong as the player wants, never less than none', () => {
  const one = createGraphics(box());
  assert.equal(one.grain, 1);
  one.grained(1.5); assert.equal(one.grain, 1.5);
  one.grained(-1); assert.equal(one.grain, 0);
});
test('the film is on until the player says otherwise, which is remembered', () => {
  const store = box(), one = createGraphics(store);
  assert.equal(one.film, true);
  one.filmed(false);
  assert.equal(createGraphics(store).film, false);
  createGraphics(store).filmed(true);
  assert.equal(createGraphics(store).film, true);
});
test('damaged values are left out', () => {
  const store = box();
  Object.assign(store.kept, { quality3d: 'toString', fps3d: 'fast', details3d: '{"glow":"none"}' });
  const one = createGraphics(store);
  assert.deepEqual([one.quality, one.fps], [null, 0]);
});

// A screen of `hz` that shakes a little, for ten seconds
function count(hz, most) {
  let next = null, frames = 0;
  const was = [globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame];
  globalThis.requestAnimationFrame = f => { next = f; return 1; };
  globalThis.cancelAnimationFrame = () => {};
  try {
    const loop = createLoop({ update() {}, draw() { frames++; } });
    loop.most = most;
    loop.start();
    for (let i = 0; i < hz * 10; i++) next(1000 + i * 1000 / hz + (i % 3 - 1) * 0.1);
    loop.stop();
  } finally { [globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame] = was; }
  return frames / 10;
}
test('the limit of frames slows down and never drops a frame of a screen that is as fast', () => {
  assert.equal(count(144, 0), 144);
  for (const [hz, most, least, top] of [[144, 60, 58, 62], [180, 144, 142, 147], [240, 30, 29, 31], [60, 60, 60, 60], [144, 144, 144, 144], [60, 144, 60, 60]]) {
    const fps = count(hz, most);
    assert.ok(fps >= least && fps <= top, `${hz} Hz, limit ${most}: ${fps}`);
  }
});
test('a limit is not taken for a slow picture', () => {
  const picture = { quality: 'high', setQuality(id) { this.quality = id; } }, run = least => { const watch = createWatch(picture, () => least); for (let i = 0; i < 300; i++) watch(1 / 30); };
  run(24);
  assert.equal(picture.quality, 'high');
  run(50);
  assert.notEqual(picture.quality, 'high');
});

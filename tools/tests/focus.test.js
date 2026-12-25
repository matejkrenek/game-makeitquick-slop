// Focus: style fills the bar, the whole bar is about a second of slow time, less slow for the one who earned it
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFocus } from '../../engine/3d/focus.js';
import { STYLES, createStyle } from '../../arena/style.js';

const STILL = { sliding: false, airborne: false, dodging: null };

test('time slows down for about a second, less for who started it, and comes back whole', () => {
  const f = createFocus();
  assert.equal(f.start('me', 5), true);
  assert.equal(f.start('foe', 5.5), false);
  let slow = 0, last = null;
  for (let t = 5; t < 7; t += 0.01) {
    const now = f.at(t);
    assert.ok(now.world <= now.me && now.foe === now.world && now.world > 0.2 && now.me <= 1);
    if (now.world < 0.5) { slow += 0.01; if (t > 5.2 && t < 5.9) assert.ok(now.me > 1.7 * now.world); }
    if (last) assert.ok(Math.abs(now.world - last.world) < 0.12, 'it does not jump');
    last = now;
  }
  assert.ok(slow > 0.9 && slow < 1.3, `${slow} s`);
  assert.deepEqual(last, { world: 1, me: 1, foe: 1, deep: 0 });
  f.start('foe', 8);
  const { me, foe, world } = f.at(8.5);
  assert.ok(foe > me && me === world);
});
test('two games with the same clock have the same time, each from its side', () => {
  const a = createFocus(), b = createFocus();
  a.start('me', 3); b.start('foe', 3);
  for (let t = 3.04; t < 4.6; t += 0.07) { const x = a.at(t), y = b.at(t); assert.deepEqual([x.world, x.me, x.foe], [y.world, y.foe, y.me]); }
});
test('the bar: whoever spends it has none, and does not earn in it', () => {
  const f = createFocus({ begins: 0.5 });
  assert.equal(f.add(0.9), 0.5); assert.ok(f.full);
  f.start('me', 0); assert.equal(f.energy, 0); assert.equal(f.add(1), 0);
  f.at(9); assert.equal(f.add(0.25), 0.25);
  f.start('foe', 10); assert.equal(f.add(0.25), 0.25);   // the other one's costs nothing
  f.reset(); assert.deepEqual([f.energy, f.who], [0.5, null]);
});
test('style pays more than standing, by harm and not by the number of hits', () => {
  const s = createStyle(), hit = (o = {}) => s.hit({ harm: 100, far: 9, ...o }).worth;
  s.update(0.1, STILL);
  const plain = hit();
  assert.ok(Math.abs(4 * hit({ harm: 25 }) - plain) < 1e-9);
  assert.ok(hit({ harm: 400 }) === plain);
  assert.ok(hit({ far: 2 }) > plain);
  s.update(0.1, { ...STILL, sliding: true });
  assert.ok(hit() > 3 * plain);
  assert.deepEqual(s.hit({ harm: 40, far: 2, head: true }).names, ['Slide', 'Close', 'Head']);
  for (let i = 0; i < 10; i++) s.update(0.1, STILL);
  assert.equal(hit(), plain);
});
test('acrobatics count after they end, alone they pay little and not again at once', () => {
  for (const id of ['roll-forward', 'roll-back', 'frontflip', 'sideflip', 'backflip']) {
    const s = createStyle(), alone = s.did(id);
    assert.ok(alone > 0 && alone <= 0.1, id);
    assert.equal(s.did(id), 0);
    s.update(0.6, { ...STILL, airborne: true });
    assert.equal(s.hit({ harm: 100 }).names[0], STYLES[id].name);   // the flip, not only the air
  }
  assert.equal(createStyle().did('handstand'), 0);
});

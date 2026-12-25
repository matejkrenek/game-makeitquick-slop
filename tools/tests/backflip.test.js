// Flips back (3d/moves/backflip.js of the engine): how they turn and where the eyes are
import test from 'node:test';
import assert from 'node:assert/strict';
import { STUNTS, eyesOf, pickStunt, startStunt } from '../../engine/3d/stunts.js';

const flips = Object.values(STUNTS).filter(k => k.of === 'flip' && k.way === 'back'), at = (kind, u) => Object.assign(startStunt(kind), { t: kind.off + 0.7 * u, off: true, air: 0.7 * u, left: 0.7 * (1 - u), u });
test('it turns back all the time, and much more quickly tucked than stretched', () => {
  for (const kind of flips) {
    const turn = u => { const to = { pitch: 0, yaw: 0, roll: 0 }; kind.whole(at(kind, u), to); return to.pitch; }, rate = u => (turn(u + 0.01) - turn(u - 0.01)) / 0.02;
    for (let u = 0.02; u < 0.98; u += 0.02) assert.ok(rate(u) > 0, `${kind.id} ${u}`);
    assert.ok(rate(0.45) > 1.8 * rate(0.05) && rate(0.45) > 1.8 * rate(0.95), kind.id);
  }
});
test('the ground is seen before the feet are on it, and the view ends level', () => {
  for (const kind of flips) {
    const look = u => eyesOf(at(kind, u), {}).pitch / Math.PI * 180;
    assert.ok(look(0.72) > 240 && look(0.72) < 345, `${kind.id} ${look(0.72)}`);   // 270 = straight down
    assert.ok(Math.abs(look(1) - 360) < 1, kind.id);
  }
});
test('one leg first only for whoever is on the way', () => {
  for (let i = 0; i < 50; i++) assert.equal(pickStunt('flip', 'back', { speed: 0, high: 0, low: false }).id, 'flip-back');
  assert.ok(new Set(Array.from({ length: 50 }, () => pickStunt('flip', 'back', { speed: 3, high: 0, low: false }).id)).size === 2);
});

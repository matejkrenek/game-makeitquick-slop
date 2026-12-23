// Ringing ears: follows the shots, joins them together, is never the same and never regular
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRinging } from '../../engine/sound/ringing.js';
import { createSenses } from '../../engine/3d/senses.js';
import { shooting as glock } from '../../weapons/glock-19/shooting.js';
import { shooting as ak } from '../../weapons/ak-47/shooting.js';

// Loudness and pitches over time, shots = times in s
function hear(felt, shots, seconds) {
  const s = createSenses(), r = createRinging(), dt = 1 / 100, out = [];
  for (let i = 0, k = 0; i < seconds / dt; i++) {
    while (shots[k] <= i * dt) { s.feel(felt); k++; }
    s.update(dt);
    const v = r.step(s.ears, dt);
    out.push({ loud: Math.hypot(...v.map(x => x.gain)), voices: v.filter(x => x.gain > 0.01).length, pitch: v[0].pitch, on: v[0].gain > 0.01 });
  }
  return out;
}
const mean = (list, from, to) => list.slice(from * 100, to * 100).reduce((a, x) => a + x.loud, 0) / (to - from) / 100, average = (n, f) => Array.from({ length: n }, f).reduce((a, b) => a + b) / n;
const burst = Array.from({ length: 15 }, (_, i) => i * 0.1);

test('a burst rings louder, in more voices and longer than one shot', () => {
  const one = average(40, () => mean(hear(glock.felt.fire, [0], 2), 0.2, 1)), many = average(40, () => mean(hear(ak.felt.fire, burst, 4), 1.6, 2.4));
  assert.ok(many > 2 * one, `${many} against ${one}`);
  assert.ok(average(40, () => hear(ak.felt.fire, burst, 2)[160].voices) > 1.5 * average(40, () => hear(glock.felt.fire, [0], 1)[40].voices));
});
test('it comes after the shot, not with it, and is over in time', () => {
  const h = hear(glock.felt.fire, [0], 12);
  assert.ok(h[2].loud < 0.4 * Math.max(...h.map(x => x.loud)));
  assert.ok(h.at(-1).loud < 0.001);
});
test('the pitch of a voice that rings never jumps', () => {
  const h = hear(ak.felt.fire, burst, 5);
  for (let i = 1; i < h.length; i++) if (h[i].on && h[i - 1].on) assert.ok(Math.abs(h[i].pitch / h[i - 1].pitch - 1) < 0.02);
});
test('no two shots ring the same', () => assert.notEqual(Math.round(hear(glock.felt.fire, [0], 1)[50].pitch), Math.round(hear(glock.felt.fire, [0], 1)[50].pitch)));

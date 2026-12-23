// Recoil of the Glock: the muzzle rises, comes back to the sights and no two shots are the same
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRecoil } from '../../engine/3d/recoil.js';
import { shooting } from '../../weapons/glock-19/shooting.js';
import { shooting as akShooting } from '../../weapons/ak-47/shooting.js';

const shot = fps => {
  const r = createRecoil(shooting.recoil, { random: fps ? () => 0.5 : Math.random }), rise = [];
  r.kick('fire'); for (let i = 0; i < 8; i++) r.update(0.001);
  r.kick('slide-rear', 0.85); for (let i = 0; i < 16; i++) r.update(0.001);
  r.kick('slide-front', 1);
  for (let i = 0; i < (fps || 144) * 0.6; i++) { r.update(1 / (fps || 144)); rise.push(r.turn[0]); }
  return { rise, end: r.turn, push: r.push };
};
test('the muzzle rises by a few degrees and is back in 0.6 s', () => {
  const { rise, end, push } = shot(144), top = Math.max(...rise) * 180 / Math.PI;
  assert.ok(top > 2.5 && top < 9, 'rise ' + top);
  assert.ok(end.every(x => Math.abs(x) < 0.0005) && push.every(x => Math.abs(x) < 0.0005), 'back on the sights');
});
test('the muzzle is well up before the slide is back, comes home slowly and does not dive', () => {
  const r = createRecoil(shooting.recoil, { random: () => 0.5 });
  r.kick('fire'); r.update(0.008);
  assert.ok(r.turn[0] * 180 / Math.PI > 2.5);
  const { rise } = shot(240), top = rise.indexOf(Math.max(...rise));
  assert.ok(rise.findIndex((x, i) => i > top && x < rise[top] / 4) - top > 2.5 * (top + 6), 'slower down than up');
  assert.ok(Math.min(...rise) > -0.005);
});
test('same recoil at any frame rate', () => assert.ok(Math.abs(shot(30).rise.at(-1) - shot(240).rise.at(-1)) < 1e-4));
test('two shots differ', () => assert.notEqual(shot(0).rise[5], shot(0).rise[5]));

test('a burst of the AK-47 goes above the sights but can be held, a pause brings it back', () => {
  const r = createRecoil(akShooting.recoil, { random: () => 0.5 }), before = [];
  for (let n = 0; n < 5; n++) {
    before.push(r.turn[0] * 180 / Math.PI);
    r.kick('fire'); r.update(0.021); r.kick('slide-rear', 0.9); r.update(0.055); r.kick('slide-front', 0.8); r.update(0.02);
  }
  assert.ok(before[1] > 1 && before[2] > before[1] && before[4] < 3.5, before.join(' '));
  r.update(0.6);
  assert.ok(Math.abs(r.turn[0]) < 0.001);
});

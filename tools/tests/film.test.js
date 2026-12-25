// The film after a round: how it is cut and how fast it runs (duel/cut.js), and where its camera is (3d/cameraman.js of the engine)
import test from 'node:test';
import assert from 'node:assert/strict';
import { cutOf, paceOf } from '../../duel/cut.js';
import { createCameraman, free, sees, smooth } from '../../engine/3d/cameraman.js';

const box = (x, y, z, X, Y, Z) => ({ min: { x, y, z }, max: { x: X, y: Y, z: Z } }), STEP = 1 / 30;
const inside = ({ min: a, max: b }, [x, y, z]) => x > a.x && x < b.x && y > a.y && y < b.y && z > a.z && z < b.z;
const walk = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i * STEP));

test('one view goes on where the last one ended, from the outside, through the eyes and to the fall', () => {
  for (const how of [{ end: 20, until: 23 }, { end: 20, began: 15, until: 23 }, { end: 20, began: 2, until: 23 }, { end: 1, since: 0.5, until: 4 }, { end: 20, until: 23, eyes: false }]) {
    const cuts = cutOf(how);
    cuts.forEach((c, i) => { assert.ok(c.to > c.from); if (i) assert.equal(c.from, cuts[i - 1].to); });
    assert.equal(cuts.at(-1).view, 'fall');
    assert.equal(cuts.some(c => c.view === 'eyes'), how.eyes !== false);
    assert.ok(cuts[0].from >= (how.since ?? 0) && cuts[0].from >= how.end - 6);
  }
  assert.ok(cutOf({ end: 20, began: 16, until: 23 })[0].from < 16);   // the whole combo
  assert.equal(cutOf({ end: 20, began: 15, until: 23 }).filter(c => c.view === 'who').length, 2);
});
test('time is as it was, slow at the shot, and it is over soon', () => {
  assert.equal(paceOf(18, 20), 1);
  assert.ok(paceOf(20, 20) < 0.4 && paceOf(20.1, 20) < 0.4 && paceOf(21, 20) > 0.7);
  for (let t = 19; t < 21; t += 0.01) assert.ok(Math.abs(paceOf(t + 0.01, 20) - paceOf(t, 20)) < 0.08);
  let long = 0; for (let t = 17.6; t < 21.25; t += 0.001) long += 0.001 / paceOf(t, 20);
  assert.ok(long < 5.5, `${long} s`);
});
test('the camera is never in a wall, sees who it films and goes smoothly', () => {
  const walls = [box(-6, 0, -6, -5.8, 3, 6), box(5.8, 0, -6, 6, 3, 6), box(-6, 0, -6, 6, 3, -5.8), box(-6, 0, 5.8, 6, 3, 6), box(-1, 0, -1, 0, 3, 0), box(-6, 3, -6, 6, 3.2, 6), box(2, 0, 1, 3.5, 1, 1.6)];
  const who = walk(60, t => [-4 + 3 * t, 1.25, 2.5 + 0.4 * Math.sin(9 * t)]), other = walk(60, t => [4, 1.25, -3 + t]);
  let seed = 3; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 12; i++) {
    const shot = createCameraman({ walls, random }).shot({ who, other, step: STEP, stands: i % 2 === 1, avoid: i % 3 ? i : null });
    assert.ok(shot.seen > 0.8);
    let was = null, went = null;
    for (let t = 0; t <= shot.length; t += 1 / 120) {
      const { eye } = shot.at(t);
      assert.ok(eye[1] > 0.05 && !walls.some(w => inside(w, eye)));
      const way = was && eye.map((v, n) => (v - was[n]) * 120);
      if (way) assert.ok(Math.hypot(...way) < 6);
      if (went) assert.ok(Math.hypot(...way.map((v, n) => v - went[n])) < 1, 'a jerk');
      was = eye; went = way;
    }
  }
});
test('in a narrow place there is still some view', () => {
  const walls = [box(-1, 0, -9, -0.5, 3, 9), box(0.5, 0, -9, 1, 3, 9)], shot = createCameraman({ walls }).shot({ who: walk(30, t => [0, 1.2, t]), step: STEP });
  for (const e of shot.eyes) assert.ok(e.every(Number.isFinite) && !walls.some(w => inside(w, e)));
});
test('what is free and what is seen', () => {
  const walls = [box(2, 0, -1, 3, 2, 1)];
  assert.equal(free(walls, [0, 1, 0], [1, 0, 0], 9), 2);
  assert.ok(Math.abs(free(walls, [0, 1, 0], [1, 0, 0], 9, 0.2) - 1.8) < 1e-9);
  assert.equal(free(walls, [0, 1, 0], [-1, 0, 0], 9), 9);
  assert.ok(!sees(walls, [0, 1, 0], [5, 1, 0]) && sees(walls, [0, 2.5, 0], [5, 2.5, 0]));
  assert.deepEqual(smooth([1, 1, 1, 1], STEP, 0.2).map(v => +v.toFixed(9)), [1, 1, 1, 1]);
});

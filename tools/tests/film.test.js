// The film after a round: how it is cut and how fast it runs (duel/cut.js), and where its camera is (3d/cameraman.js of the engine)
import test from 'node:test';
import assert from 'node:assert/strict';
import { bestOf, cutOf, lengthOf, livesAt, paceOf } from '../../duel/cut.js';
import { pairOf } from '../../duel/pair.js';
import { gridOf } from '../../ui/grid.js';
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
test('health in a replay is the one of that moment', () => {
  const track = [{ t: 5, hp: [100, 100] }, { t: 7, hp: [100, 40] }, { t: 9, hp: [100, 0] }];
  assert.deepEqual([4, 5, 6.9, 7, 8, 9, 20].map(t => livesAt(track, t)[1]), [100, 100, 100, 40, 40, 0, 0]);
  assert.deepEqual(livesAt([], 3), []);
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

test('a montage has the last kill and those with the most points, in their order', () => {
  const list = [75, 300, 75, 150, 225, 113, 75].map((points, i) => ({ i, points })), best = bestOf(list, 4);
  assert.deepEqual(best.map(k => k.i), [1, 3, 4, 6]);
  assert.deepEqual(bestOf(list.slice(0, 2), 4), list.slice(0, 2));
  assert.deepEqual(bestOf([], 4), []);
});
test('a kill in a montage is shorter than alone, and its length is known', () => {
  const how = { end: 20, began: 15, until: 23 }, long = lengthOf(cutOf(how), 20), short = lengthOf(cutOf({ ...how, short: true }), 20);
  assert.ok(short < long && short < 6 && short > 2);
  const cuts = cutOf({ ...how, short: true }); let real = 0;
  for (let t = cuts[0].from; t < cuts.at(-1).to; t += 0.001) real += 0.001 / paceOf(t, 20);
  assert.ok(Math.abs(real - short) < 0.1);
});
test('both stand side by side in the open, the camera sees them and the player is on the left', () => {
  const show = { at: [0, 0], eye: [0, 1.4, 4], look: [0, 1, 0] };
  for (const walls of [[], [box(0.3, 0, -1, 1, 2, 1)], [box(-3, 0, 1.2, 3, 3, 1.4)], [box(-9, 0, -2, 9, 3, -1), box(-9, 0, 2.6, 9, 3, 3)]]) {
    const { left, right, eye, look } = pairOf({ show, walls });
    assert.ok(Math.abs(Math.hypot(left[0] - right[0], left[1] - right[1]) - 1) < 1e-6);
    for (const [x, z] of [left, right]) { assert.ok(!walls.some(w => inside(w, [x, 1, z]))); assert.ok(sees(walls, eye, [x, 1.7, z])); }
    // left of the middle as the camera looks
    const way = [look[0] - eye[0], look[2] - eye[2]], side = x => (x[0] - eye[0]) * -way[1] + (x[1] - eye[2]) * way[0];
    assert.ok(side(left) < 0 && side(right) > 0);
  }
});
test('the third one stands behind the two, in the gap between them, and the camera is the same', () => {
  const show = { at: [0, 0], eye: [0, 1.4, 4], look: [0, 1, 0] }, two = pairOf({ show, walls: [] }), { left, right, back: [back], eye } = pairOf({ show, walls: [], fighters: 3 });
  assert.deepEqual(eye, two.eye); assert.deepEqual(two.back, []);
  const mid = [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2], far = ([x, z]) => Math.hypot(x - eye[0], z - eye[2]);
  assert.ok(far(back) > far(mid) + 0.4);
  const walls = [box(-9, 0, -2, 9, 3, -0.7)], close = pairOf({ show, walls, fighters: 3 });
  assert.ok(!walls.some(w => inside(w, [close.back[0][0], 1, close.back[0][1]])));
});
test('with two teams everybody has a place in the picture, the teammate behind on the left', () => {
  const show = { at: [0, 0], eye: [0, 1.4, 4], look: [0, 1, 0] }, { left, right, back: [theirs, mine], eye } = pairOf({ show, walls: [], fighters: 4 });
  const order = [mine, left, right, theirs].map(([x]) => x);
  for (let i = 1; i < 4; i++) assert.ok(order[i] - order[i - 1] > 0.5, order.join());
  for (const [, z] of [theirs, mine]) assert.ok(eye[2] - z > eye[2] - left[1] + 0.4);
});
test('the pictures of a long match fit beside the menu, few of them are large', () => {
  const b = { x: 200, y: 40, w: 390, h: 280 };
  let was = Infinity;
  for (let n = 1; n <= 24; n++) {
    const { box } = gridOf(b, n), all = Array.from({ length: n }, (_, i) => box(i));
    for (const { x, y, w, h } of all) assert.ok(x >= b.x && y >= b.y && x + w <= b.x + b.w + 0.01 && y + h <= b.y + b.h + 0.01);
    assert.ok(all[0].w <= was && all[0].w > 60); was = all[0].w;
  }
  assert.ok(gridOf(b, 4).box(0).w > 120);
});

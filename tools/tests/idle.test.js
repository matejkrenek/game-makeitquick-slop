// Small moves of the hands while the player only stands: they come now and then, never twice the same, end where they began and give way at once
import test from 'node:test';
import assert from 'node:assert/strict';
import { createIdle } from '../../engine/3d/idle.js';
import { idleGrip, idlePistol, idleRifle } from '../../range/idle.js';

function setUp(moves) {
  const now = { thing: {}, right: {}, left: {} }, note = side => v => Object.assign(now[side], structuredClone(v), { fingers: { ...now[side].fingers, ...v.fingers } });
  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647, grips = [];
  const idle = createIdle(moves, { person: { shift: note('thing') }, hands: { shift: (side, v) => note(side)(v) }, onGrip: f => grips.push(f), random });
  const home = () => Object.values(now).every(v => [v.at, v.turn, ...Object.values(v.fingers)].every(list => !list || list.every(x => x === 0)));
  return { idle, now, grips, home };
}
for (const [name, moves] of [['pistol', idlePistol], ['rifle', idleRifle], ['foregrip', idleGrip]]) test(`${name}: moves come at random times and leave the hands where they were`, () => {
  const { idle, grips, home } = setUp(moves), starts = [];
  let last = null;
  for (let t = 0; t < 600; t += 1 / 60) {
    idle.update(1 / 60);
    if (idle.move !== last) { if (idle.move) starts.push([t, idle.move]); else assert.ok(home(), last); last = idle.move; }
  }
  assert.ok(starts.length > 35 && starts.length < 100, String(starts.length));
  assert.equal(new Set(starts.map(s => s[1])).size, moves.length);
  starts.slice(1).forEach(([t, id], i) => { assert.notEqual(id, starts[i][1]); assert.ok(t - starts[i][0] > 6); });
  assert.ok(grips.every(f => f > 0 && f < 0.5));
});
test('hands that are needed are free at once, and somebody who walks does not start', () => {
  const { idle, home } = setUp(idlePistol);
  idle.start('support');
  for (let i = 0; i < 30; i++) idle.update(1 / 60);
  assert.ok(!home());
  idle.update(1 / 60, true, true);
  assert.ok(home() && idle.move === null);
  for (let t = 0; t < 60; t += 0.1) { idle.update(0.1, false); assert.equal(idle.move, null); }
});

// Waves of the arena, harm of bullets and the way of the dummies around walls
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { KINDS, PLACES, PLAYER, WEAPONS, harmOf, waveOf } from '../../arena/waves.js';
import { createFlow } from '../../engine/3d/flow.js';
import { createRagdoll } from '../../engine/3d/ragdoll.js';

const box = (min, max) => ({ min: { x: min[0], y: min[1], z: min[2] }, max: { x: max[0], y: max[1], z: max[2] } });

test('every wave is larger, kinds come one after another', () => {
  let before = 0;
  for (let n = 1; n <= 30; n++) {
    const { list, alive, gap } = waveOf(n);
    assert.ok(list.length >= before && alive <= 14 && gap > 0, 'wave ' + n);
    assert.ok(list.every(k => KINDS[k]));
    before = list.length;
  }
  assert.ok(waveOf(1).list.every(k => k === 'walker'));
  assert.ok(waveOf(2).list.includes('runner'));
  assert.ok(waveOf(3, () => 0).list.every(k => k === 'runner'));
  assert.ok(waveOf(5).list.includes('brute'));
});
test('one shot to the head is enough for all but the brute, who needs the Desert Eagle, the shotgun or the sniper rifle for that', () => {
  for (const [id, k] of Object.entries(KINDS)) for (const gun of Object.keys(WEAPONS)) assert.equal(harmOf(gun, 'head') * (WEAPONS[gun].pellets ?? 1) >= k.health, id !== 'brute' || ['desert-eagle', 'pump-shotgun', 'ssg10'].includes(gun), `${gun} ${id}`);
  assert.ok(harmOf('ak-47', 'chest') > harmOf('glock-19', 'chest'));
  for (const k of Object.values(KINDS)) assert.ok(k.harm < PLAYER.health / 2);
  assert.ok(PLACES.chest > PLACES.hand);
});
test('every weapon of the range has its line in the arena', async () => {
  const ids = [...(await readFile(new URL('../../range/weapons.js', import.meta.url), 'utf8')).matchAll(/^\s+id: '([^']+)'/gm)].map(m => m[1]);
  assert.deepEqual(ids, Object.keys(WEAPONS));
});
test('the way goes around a wall and never through it', () => {
  const flow = createFlow({ min: [-5, -5], max: [5, 5], solids: [box([-3, 0, -0.2], [3, 2, 0.2])] });
  flow.aim(0, -3);
  let x = 0, z = 3, steps = 0;
  while (Math.hypot(x, z + 3) > 0.1 && steps++ < 400) {
    const [dx, dz] = flow.way(x, z);
    x += dx * 0.05; z += dz * 0.05;
    assert.ok(Math.abs(z) > 0.2 || Math.abs(x) > 3, `in the wall at ${x}, ${z}`);
  }
  assert.ok(steps < 230, 'steps ' + steps);
});
test('nobody finds a way into a closed room', () => {
  const flow = createFlow({ min: [-5, -5], max: [5, 5], solids: [box([-5, 0, -0.5], [5, 2, 0.5])] });
  flow.aim(0, -3);
  assert.deepEqual(flow.way(0, 3), [0, 0]);
});
test('a limp figure falls, stays above the floor and out of boxes, and comes to rest', () => {
  const wall = box([0.2, 0, -1], [1, 1, 1]);
  const doll = createRagdoll({ points: [{ at: [0, 1.7, 0] }, { at: [0, 1, 0], v: [3, 0, 0] }, { at: [0, 0.1, 0] }], sticks: [[0, 1], [1, 2]] }, { solids: [wall] });
  for (let i = 0; i < 60 * 9 && !doll.asleep; i++) doll.update(1 / 60);
  assert.ok(doll.asleep);
  for (const p of doll.points) assert.ok(p.y > 0.04 && !(p.x > 0.21 && p.x < 0.99 && p.y < 0.99 && Math.abs(p.z) < 0.99), `${p.x} ${p.y}`);
  assert.ok(Math.abs(Math.hypot(doll.points[0].x - doll.points[1].x, doll.points[0].y - doll.points[1].y, doll.points[0].z - doll.points[1].z) - 0.7) < 0.03);
});

// Waves of zombies, harm of bullets and their way around walls
import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { bestScore, keepBest } from '../../arena/best.js';
import { BURST, KINDS, LIMBS, PLACES, PLAYER, SPIT, WEAPONS, harmOf, waveOf } from '../../arena/waves.js';
import { createFlow } from '../../engine/3d/flow.js';

const box = (min, max) => ({ min: { x: min[0], y: min[1], z: min[2] }, max: { x: max[0], y: max[1], z: max[2] } });

test('every wave is larger, kinds come one after another', () => {
  let before = 0;
  for (let n = 1; n <= 40; n++) {
    const { list, alive, gap, haste } = waveOf(n);
    assert.ok(list.length >= before && alive <= 24 && gap > 0 && haste >= 1 && haste < 2, 'wave ' + n);
    assert.ok(list.every(k => KINDS[k]));
    before = list.length;
  }
  assert.ok(waveOf(1).list.every(k => k === 'walker'));
  for (const [n, kind] of [[2, 'runner'], [3, 'crawler'], [4, 'spitter'], [5, 'brute'], [6, 'bloater']]) for (let i = 0; i < 20; i++) {
    assert.ok(waveOf(n).list.includes(kind), `${kind} in wave ${n}`);
    assert.ok(waveOf(n - 1).list.every(k => k !== kind), `${kind} before wave ${n}`);
  }
  // Most of them only walk, however far somebody gets
  const many = Array.from({ length: 50 }, () => waveOf(30).list).flat();
  for (const kind in KINDS) assert.ok(many.includes(kind), kind);
});
test('one shot to the head is enough for all but the bloater and the brute', () => {
  for (const [id, k] of Object.entries(KINDS)) for (const gun of Object.keys(WEAPONS)) if (!['bloater', 'brute'].includes(id)) assert.ok(harmOf(gun, 'head') * (WEAPONS[gun].pellets ?? 1) >= k.health, `${gun} ${id}`);
  assert.ok(harmOf('desert-eagle', 'head') < KINDS.brute.health && harmOf('desert-eagle', 'head') >= KINDS.bloater.health);
  assert.ok(harmOf('ak-47', 'chest') > harmOf('glock-19', 'chest'));
  for (const k of Object.values(KINDS)) assert.ok(k.harm < PLAYER.health / 2);
  assert.ok(PLACES.chest > PLACES.hand);
});
test('limbs come off before their owner dies of it, and a burst does not kill the player by itself', () => {
  for (const [part, harm] of Object.entries(LIMBS)) assert.ok(PLACES[part] && harm * PLACES[part] < KINDS.walker.health, part);
  assert.ok(KINDS.bloater.harm < PLAYER.health && BURST.harm > KINDS.walker.health && SPIT.burns * SPIT.stays < PLAYER.health);
});
test('every body has its model, and the best score belongs to a map', async () => {
  for (const { bodies } of Object.values(KINDS)) for (const name of bodies) await access(new URL(`../../models/zombie-${name}.gltf.json`, import.meta.url));
  const kept = {};
  globalThis.localStorage = { getItem: k => kept[k] ?? null, setItem(k, v) { kept[k] = v; } };
  try {
    assert.equal(bestScore(), 0);
    keepBest('cemetery', 300); keepBest('station', 120);
    assert.deepEqual([bestScore('cemetery'), bestScore('station'), bestScore('hospital'), bestScore()], [300, 120, 0, 300]);
  } finally { delete globalThis.localStorage; }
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

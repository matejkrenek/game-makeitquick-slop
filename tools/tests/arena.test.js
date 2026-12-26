// Waves of zombies, harm of bullets and their way around walls
import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { createHeights } from '../../arena/heights.js';
import { bestScore, bestWave, keepBest, keepWave } from '../../arena/best.js';
import { BOSSES, BURST, CHARGE, GROWS, JOLT, KINDS, LIMBS, PLACES, PLAYER, QUAKE, REST, SPIT, STAGE, WEAPONS, bossRound, harmOf, isBossAfter, mended, waveOf } from '../../arena/waves.js';
import { metalOf, touches, within } from '../../arena/metal.js';
import { createFlow } from '../../engine/3d/flow.js';

const box = (min, max) => ({ min: { x: min[0], y: min[1], z: min[2] }, max: { x: max[0], y: max[1], z: max[2] } });

test('every wave is larger, kinds come one after another', () => {
  let before = 0;
  for (let n = 1; n <= 40; n++) {
    const { list, alive, gap, haste } = waveOf(n);
    assert.ok(list.length >= before && alive <= 28 && gap > 0 && haste >= 1 && haste < 2, 'wave ' + n);
    assert.ok(list.every(k => KINDS[k]));
    before = list.length;
  }
  assert.ok(waveOf(1).list.length === 20 && waveOf(1).list.every(k => ['walker', 'crawler'].includes(k)));
  for (const [n, kind] of [[2, 'runner'], [3, 'spitter'], [4, 'bloater'], [4, 'cast'], [5, 'brute'], [7, 'shocker']]) for (let i = 0; i < 20; i++) {
    assert.ok(waveOf(n).list.includes(kind), `${kind} in wave ${n}`);
    assert.ok(waveOf(n - 1).list.every(k => k !== kind), `${kind} before wave ${n}`);
  }
  // Most of them only walk, however far somebody gets
  const many = Array.from({ length: 50 }, () => waveOf(30).list).flat();
  for (const kind in KINDS) assert.ok(many.includes(kind), kind);
});
test('zombies grow with every wave, but never kill a healthy player at once', () => {
  assert.deepEqual((({ haste, health, harm, eager }) => [haste, health, harm, eager])(waveOf(1)), [1, 1, 1, 1]);
  for (let n = 2; n <= 300; n++) {
    const now = waveOf(n), was = waveOf(n - 1);
    assert.ok(now.health > was.health && now.harm >= was.harm && now.eager >= was.eager, 'wave ' + n);
    for (const k of Object.values(KINDS)) assert.ok(k.harm * now.harm < PLAYER.health, `${k.name} in wave ${n}`);
    assert.ok(now.list.filter(k => k === 'brute').length <= now.list.length * 0.2, 'brutes in wave ' + n);
  }
  assert.ok(SPIT.burns * SPIT.stays * GROWS.mostHarm < PLAYER.health);
  // The first pistol kills a walker by one shot into the head for a few waves, then it takes more
  const head = n => Math.ceil(KINDS.walker.health * waveOf(n).health / harmOf('glock-19', 'head'));
  assert.deepEqual([head(1), head(10), head(20), head(40)], [1, 1, 2, 2]);
});
test('in the first wave one shot to the head is enough for all but the bloater and the brute', () => {
  for (const [id, k] of Object.entries(KINDS)) for (const gun of Object.keys(WEAPONS)) if (!['bloater', 'brute'].includes(id)) assert.ok(harmOf(gun, 'head') * (WEAPONS[gun].pellets ?? 1) >= k.health, `${gun} ${id}`);
  assert.ok(harmOf('desert-eagle', 'head') < KINDS.brute.health && harmOf('desert-eagle', 'head') >= KINDS.bloater.health);
  assert.ok(harmOf('ak-47', 'chest') > harmOf('glock-19', 'chest'));
  for (const k of Object.values(KINDS)) assert.ok(k.harm < PLAYER.health / 2);
  assert.ok(PLACES.chest > PLACES.hand);
});
test('limbs come off before their owner dies of it, and a burst does not kill the player by itself', () => {
  for (const [part, harm] of Object.entries(LIMBS)) assert.ok(PLACES[part] && harm * PLACES[part] < KINDS.walker.health, part);
  // The shot that takes it off comes while a walker, or one that is as weak as a runner, is still alive
  for (const [gun, { harm }] of Object.entries(WEAPONS)) for (const part in LIMBS) { const shots = Math.ceil(LIMBS[part] / harm); for (const { health } of [KINDS.walker, KINDS.runner]) assert.ok((shots - 1) * harmOf(gun, part) < health, `${gun} ${part}`); }
  assert.ok(KINDS.bloater.harm < PLAYER.health && BURST.harm > KINDS.walker.health && SPIT.burns * SPIT.stays < PLAYER.health);
});
test('what comes back after a wave is there before the next one, and no more than that', () => {
  for (const share of [0.25, 1]) {
    const whole = PLAYER.health * 1.5;
    let left = whole * share, hp = 0;
    for (let t = 0; t < REST; t += 1 / 60) { const some = mended(left, whole, 1 / 60); left -= some; hp += some; }
    assert.ok(Math.abs(hp - whole * share) < 1e-6 && left < 1e-6);
  }
});
test('every body has its model, and the best score belongs to a map', async () => {
  for (const { bodies } of Object.values(KINDS)) for (const name of bodies) await access(new URL(`../../models/zombie-${name}.gltf.json`, import.meta.url));
  const kept = {};
  globalThis.localStorage = { getItem: k => kept[k] ?? null, setItem(k, v) { kept[k] = v; } };
  try {
    assert.equal(bestScore(), 0);
    keepBest('cemetery', 300); keepBest('station', 120);
    assert.deepEqual([bestScore('cemetery'), bestScore('station'), bestScore('hospital'), bestScore()], [300, 120, 0, 300]);
    keepWave('hospital', 12); keepWave('hospital', 7);
    assert.deepEqual([bestWave('hospital'), bestWave('station'), bestScore('hospital')], [12, 0, 0]);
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

test('zombies find the way onto a thing and see over a low one', () => {
  const box = (x0, y0, z0, x1, y1, z1) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } }), van = box(-1, 0, -2, 1, 2, 2), wall = box(3, 0, -9, 3.2, 3, 9), roof = box(-9, 4, -9, 9, 4.2, 9), h = createHeights(() => [van, wall, roof]);
  assert.deepEqual([h.top(0, 0, 2.1), h.top(0, 0, 1.5), h.top(2, 0, 2.1)], [2, 0, 0]);
  assert.ok(h.blocked(1.1, 0, 0) && !h.blocked(0, 0, 2) && !h.blocked(2, 0, 0));
  assert.ok(h.over(-3, 0, 0, 0, 2.05) && !h.over(-3, 0, 0, 0, 1.45) && !h.over(5, 0, 0, 0, 2.05));   // the wall is too high
  assert.ok(h.sight(-2, 2.5, 0, 0, 2.7, 0) && !h.sight(-2, 1.5, 0, 2, 1.5, 0));
  const [x, z] = h.feet(0, 0, 2.05, (x, z) => !h.blocked(x, z, 0, 0.34)).next().value;
  assert.ok(x < 3 && Math.max(Math.abs(x) - 1, Math.abs(z) - 2) > 0.3);
});
test('a boss comes after every five waves, they take turns and none kills a healthy player at once', async () => {
  const ids = Object.keys(BOSSES), met = [];
  for (let n = 1; n <= 60; n++) {
    assert.equal(isBossAfter(n), n % STAGE === 0);
    if (!isBossAfter(n)) continue;
    const { boss, list, others, helpers, alive, health, harm } = bossRound(n), k = BOSSES[boss];
    met.push(boss);
    assert.ok(list.length === 1 && list[0] === boss && others.length && others.every(id => KINDS[id]) && helpers < alive && alive <= 28, 'after wave ' + n);
    assert.ok(k.harm * harm * Math.max(1, CHARGE.harm, QUAKE.harm) < PLAYER.health && health === waveOf(n).health);
  }
  assert.deepEqual(met.slice(0, 6), [...ids, ...ids]);
  for (const [id, k] of Object.entries(BOSSES)) {
    assert.ok(!KINDS[id] && k.health > 2 * KINDS.brute.health && k.scale < 1.35, id);   // it has to fit through a door
    for (const name of k.bodies) await access(new URL(`../../models/zombie-${name}.gltf.json`, import.meta.url));
  }
});
test('a shock is live only in the metal near it, and one of them kills nobody who is healthy', () => {
  const rail = box([-10, 0.86, 2], [10, 0.97, 2.1]), bed = box([1, 0, -1], [2, 0.95, 1]), far = box([8, 0, 8], [9, 1, 9]), above = box([-1, 2.6, -1], [1, 2.8, 1]);
  const hot = within([rail, bed, far, above], { x: 0, y: 0, z: 0 }, JOLT.reach);
  assert.deepEqual(hot, [box([-JOLT.reach, 0.86, 2], [JOLT.reach, 0.97, 2.1]), bed]);
  assert.ok(touches(hot, { x: 0, y: 0, z: 1.6 }, JOLT.near) && touches(hot, { x: 1.5, y: 0.95, z: 0 }, JOLT.near), 'beside a rail and on a bed');
  assert.ok(!touches(hot, { x: -1, y: 0, z: 0.5 }, JOLT.near) && !touches(hot, { x: JOLT.reach + 1, y: 0, z: 1.8 }, JOLT.near), 'in the middle, and by the same rail further away');
  assert.deepEqual(metalOf([{ ...bed, surface: 'metal' }, { ...far, surface: 'wood' }, { ...above, surface: 'metal' }]).length, 1);
  assert.ok(KINDS.shocker.harm * JOLT.harm * GROWS.mostHarm < PLAYER.health);
  assert.ok(JOLT.charges + JOLT.apart >= 0.5, 'never more than two flashes in a second');
});

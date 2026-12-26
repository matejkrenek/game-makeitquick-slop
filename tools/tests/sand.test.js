// Desert town: the whole map is put together without a picture, then looked at as the opponent sees it
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

// Only the parts of the engine it needs, the whole of it wants a browser
const at = file => new URL('../../engine/3d/' + file, import.meta.url).href;
const engine = `export * from '${at('surfaces.js')}'; export * from '${at('shapes.js')}'; export { createCrumble, outlineForm } from '${at('crumble.js')}'; export { createPanes } from '${at('panes.js')}'; export { createAfar } from '${at('afar.js')}'; export { closeUp } from '${at('close.js')}'; export { random } from '${at('../world/helpers.js')}'; export { createMotes } from '${at('motes.js')}';`;
registerHooks({ resolve: (name, context, next) => name === 'engine' ? { url: 'data:text/javascript,' + encodeURIComponent(engine), shortCircuit: true } : next(name, context) });
const { default: map, layout } = await import('../../duel/maps/sand.js'), { createKit } = await import('../../duel/maps/large/kit.js'), { createGround } = await import('../../duel/ground.js'), { clear } = await import('../../duel/brain.js');
const { HOUSES, X, Z } = await import('../../duel/maps/sand/plan.js');

const walls = [], solid = ({ min, max }) => { const wall = { min: { x: min[0], y: min[1], z: min[2] }, max: { x: max[0], y: max[1], z: max[2] } }; walls.push(wall); return wall; };
await layout(createKit({ person: { solid } }, {}, { crumble: { hit() {} }, panes: {}, hide() {} }));
const ground = createGround({ ...map, solids: walls }), sees = (a, b) => clear([a.x, 1.6, a.z], [b.x, 1.6, b.z], ground.sight);

test('nothing is wrong with the map', () => assert.deepEqual(ground.problems(), []));
test('one walks into every room and all the way around', () => {
  const free = (x, z) => ground.flow.free(x, z) && ground.flow.distance(x, z) < Infinity;
  for (const { x, z } of HOUSES) for (const k of [0.25, 0.75]) { const u = x[0] + (x[1] - x[0]) * k, v = (z[0] + z[1]) / 2; assert.ok([-0.6, 0, 0.6].some(d => free(u, v + d)), `a room at ${u.toFixed(1)}, ${v.toFixed(1)} is closed`); }
  for (const s of [-1, 1]) for (const [x, z] of [[X - 1.5, 0], [0, Z - 3], [X - 4, Z - 3.6]]) assert.ok([0, 0.7, -0.7].some(d => free(s * x, s * z + d)), `${s * x}, ${s * z}`);
});
test('up to five begin far from each other and unseen, and so do two teams', () => {
  for (let i = 0; i < 25; i++) {
    for (const n of [2, 3, 4, 5]) {
      const all = n === 2 ? ground.pair() : ground.several(n);
      all.forEach((a, j) => all.slice(j + 1).forEach(b => { assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 9, `${n} players`); assert.ok(!sees(a, b), `${n} players see each other`); }));
    }
    const [mine, his, theirs, mates] = ground.teams();
    for (const a of [mine, mates]) for (const b of [his, theirs]) assert.ok(!sees(a, b), 'teams see each other');
  }
});
test('no half is better: whoever turns around finds the same place', () => {
  const near = [-0.35, 0, 0.35], lost = ground.spots.filter(([x, z]) => !near.some(i => near.some(j => ground.flow.free(i - x, j - z))));   // ways are found on a grid, so a step aside counts
  assert.deepEqual(lost, []);
});

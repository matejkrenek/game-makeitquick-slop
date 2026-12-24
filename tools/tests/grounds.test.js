// What is under the feet and that every ground has its own steps, jumps, slides and vaults
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { CUES, ROOMS, addAdaptive, plan } from '../../engine/sound/adaptive.js';
import { findVault } from '../../engine/3d/vault.js';
import { GROUNDS, floorProblems, groundAt, groundOf, underfoot } from '../../sound/grounds.js';

// The sounds take only the building parts from the engine, the rest of it needs a browser
const parts = new URL('../../engine/sound/parts.js', import.meta.url).href;
registerHooks({ resolve: (name, context, next) => name === 'engine' ? { url: `data:text/javascript,export * as soundParts from '${parts}'`, shortCircuit: true } : next(name, context) });
const { adaptive, rooms } = await import('../../sound/cues.js'), { takes } = await import('../../sound/takes.js');
addAdaptive({ takes, adaptive, rooms });

const MOVES = { step: { force: 0.7 }, 'step-low': { force: 0.35 }, jump: {}, 'jump-land': { force: 0.7 }, vault: { force: 0.8, hand: true }, 'body-slide': {} };
const layers = (id, values) => plan(CUES.find(c => c.id === id), { ...ROOMS.field, ...values }, { random: () => 0.5 });
const sets = notes => [...new Set(notes.map(n => n.take))].sort().join();

test('the last floor that is there counts, elsewhere the ground of the map', () => {
  const map = { ground: 'grass', floors: [{ ground: 'wood', min: [0, 0], max: [4, 2] }, { ground: 'mud', at: [4, 1], r: 1 }, { ground: 'puddle', at: [-5, 0], r: [2, 0.5] }] };
  assert.deepEqual([[1, 1], [3.5, 1], [4.9, 1], [-6.5, 0], [-5, 0.8], [9, 9]].map(([x, z]) => groundAt(map, x, z)), ['wood', 'mud', 'mud', 'puddle', 'grass', 'grass']);
});
test('a thing under the feet comes first, old and unknown names still sound', () => {
  const at = on => underfoot({ ground: 'snow' }, { on, position: { x: 0, z: 0 } });
  assert.deepEqual([at(null), at({}), at({ surface: 'metal' }), at({ surface: 'cloth' })], ['snow', 'snow', 'metal', 'carpet']);
  assert.deepEqual([undefined, 'floor', 'lava', 'mat'].map(groundOf), ['concrete', 'concrete', 'concrete', 'rubber']);
});
test('mistakes in the floors of a map are told', () => {
  assert.deepEqual(floorProblems({ ground: 'sand', floors: [{ ground: 'wood', min: [0, 0], max: [1, 1] }, { ground: 'mud', at: [0, 0], r: [1, 2] }] }), []);
  assert.equal(floorProblems({ ground: 'lava', floors: [{ ground: 'wod', at: [0, 0], r: 1 }, { ground: 'wood', min: [1, 0], max: [0, 1] }, { ground: 'mud', at: [0, 0] }] }).length, 4);
});
test('every move is heard on every ground and not the same as on concrete', () => {
  for (const [id, values] of Object.entries(MOVES)) for (const ground of GROUNDS) {
    const notes = layers(id, { ...values, ground });
    assert.ok(notes.length && notes.every(n => n.vol > 0), `${id} on ${ground}`);
    if (ground !== 'concrete') assert.notDeepEqual(notes.map(n => [n.take, n.vol, n.pitch, n.lp]), layers(id, { ...values, ground: 'concrete' }).map(n => [n.take, n.vol, n.pitch, n.lp]), `${id} on ${ground}`);
  }
});
test('concrete stays as it was and is what sounds without a ground', () => {
  assert.equal(sets(layers('body-slide', { ground: 'concrete' })), 'cloth-rub,drag,gear,knee');
  for (const [id, values] of Object.entries(MOVES)) assert.equal(sets(layers(id, values)), sets(layers(id, { ...values, ground: 'concrete' })), id);
});
test('a palm sounds like the thing it leans on, only when it is there', () => {
  const vault = (top, hand = true) => sets(layers('vault', { force: 0.8, hand, ground: 'concrete', top }));
  assert.ok(vault('wood').includes('on-wood') && vault('metal').includes('on-metal'));
  assert.ok(!vault('wood', false).includes('on-wood') && !vault(false).includes('on-wood'));
});
test('the plan of a vault says which thing it goes over', () => {
  const box = (near, high, surface) => ({ min: { x: -2, y: 0, z: -near - 0.3 }, max: { x: 2, y: high, z: -near }, surface });
  const crate = box(1.2, 1, 'wood'), walls = [box(6, 1, 'metal'), crate];
  assert.equal(findVault(walls, { x: 0, y: 0, z: 0, dx: 0, dz: -1, speed: 5 }).thing, crate);
});

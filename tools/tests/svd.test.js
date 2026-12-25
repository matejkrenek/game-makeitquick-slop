// Rules of the Dragunov SVD and of what hands do with it, run by `npm test`
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPistol } from '../../engine/weapon/index.js';
import { inspectingRifle } from '../../range/inspects.js';
import { reloadingMarksman, unloadingRifle } from '../../range/moves.js';
import { shooting as ak } from '../../weapons/ak-47/shooting.js';
import { shooting as bolted } from '../../weapons/ssg10/shooting.js';
import { mechanics as spec } from '../../weapons/svd/mechanics.js';
import { ROUNDS, svd } from '../../weapons/svd/parts.js';
import { shooting } from '../../weapons/svd/shooting.js';

const nodes = new Set(JSON.parse(readFileSync(new URL('../../models/svd.gltf.json', import.meta.url))).nodes.map(n => n.name));
const DOES = ['grab', 'drag', 'let', 'catch', 'push'];
const loaded = set => { const weapon = createPistol(spec).set(set), said = []; weapon.on(e => said.push(e.name)); return { weapon, said, state: weapon.state, count: name => said.filter(n => n === name).length }; };
const shoot = (weapon, held = 0.05) => { weapon.pull(spec.trigger.travel, 400); weapon.update(held); weapon.free(); weapon.update(0.2); };
// What hands of range/moves.js do with the rifle itself
function perform(set, moves, options = {}) {
  const run = loaded(set), { weapon, state } = run, script = moves({ rounds: state.magazine?.mag.count ?? 0, had: !!state.magazine, open: !state.chamber, ...options }).map(m => [...m]), length = script.at(-1)[0] + 0.1;
  let fresh = null;
  while (state.t < length) {
    while (script.length && state.t >= script[0][0]) {
      const [, what, value] = script.shift();
      if (what === 'carry') fresh = weapon.magazine(ROUNDS); else if (what === 'insert') weapon.insert(fresh); else if (DOES.includes(what)) weapon[what](...[value].flat());
    }
    weapon.update(1 / 500);
  }
  return { ...run, length };
}

test('it moves and names only parts that the model has', () => {
  for (const { part } of [...spec.moves, ...svd.parts.map(p => ({ part: p.id }))]) assert.ok(nodes.has(part), part);
  for (let i = 1; i <= ROUNDS; i++) assert.ok(nodes.has(spec.magazine.round(i)));
  for (const n of [shooting.muzzle, shooting.port]) assert.ok(nodes.has(n), n);
});
test('one pull is one shot, however long the finger holds, and the next round comes by itself', () => {
  const { weapon, state, count } = loaded({ rounds: 5, chamber: true });
  shoot(weapon, 1);
  assert.ok(count('fire') === 1 && count('eject') === 1);
  assert.ok(state.chamber?.kind === 'live' && state.slide.x === 0 && state.striker.set && state.magazine.mag.count === 4);
});
test('eleven shots with a round in the chamber, then only a click', () => {
  const { weapon, state, count } = loaded({ rounds: ROUNDS, chamber: true });
  for (let i = 0; i < ROUNDS + 3; i++) shoot(weapon);
  assert.equal(count('fire'), ROUNDS + 1);
  assert.ok(!state.chamber && state.magazine.mag.count === 0);
});
test('a new magazine is full, the handle is pulled only when the chamber is empty', () => {
  for (const had of [true, false]) for (const chamber of [true, false]) {
    const { state, count, length } = perform({ rounds: 0, chamber, magazine: had }, reloadingMarksman);
    assert.ok(state.magazine?.seated && state.chamber?.kind === 'live' && state.slide.x === 0, `${had} ${chamber}`);
    assert.equal(state.magazine.mag.count, chamber ? ROUNDS : ROUNDS - 1);
    assert.ok(count('slide-grab') === (chamber ? 0 : 1) && count('refused') === 0 && length < 5, `${had} ${chamber} ${length}`);
  }
});
test('unloading leaves nothing in it, looking at it leaves it as it was', () => {
  const { state } = perform({ rounds: 3, chamber: true }, unloadingRifle);
  assert.ok(!state.chamber && !state.magazine && state.slide.x === 0);
  for (const style in inspectingRifle.ways) { const after = perform({ rounds: 3, chamber: true }, inspectingRifle, { style }); assert.ok(after.state.chamber?.kind === 'live' && after.state.slide.x === 0 && !after.count('eject'), style); }
});
test('through the scope it is between the AK-47 and the SSG 10, from the hip it is wild', () => {
  assert.ok(shooting.spread < ak.spread && shooting.spread >= bolted.spread && shooting.loose > 0.02);
  const { zooms, reticle } = shooting.pose.scope;
  assert.ok(zooms.every(z => z > 1) && reticle === 'chevrons');
});

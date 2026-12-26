// Rules of the M4 and of what hands do with it, run by `npm test`
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPistol, poseOf, record } from '../../engine/weapon/index.js';
import { WEAPONS } from '../../arena/waves.js';
import { inspectingRifle } from '../../range/inspects.js';
import { reloadingCarbine, reloadingRifle, unloadingCarbine } from '../../range/moves.js';
import { shooting as ak } from '../../weapons/ak-47/shooting.js';
import { mechanics as spec } from '../../weapons/m4/mechanics.js';
import { m4 } from '../../weapons/m4/parts.js';
import { shooting } from '../../weapons/m4/shooting.js';

const nodes = new Set(JSON.parse(readFileSync(new URL('../../models/m4.gltf.json', import.meta.url))).nodes.map(n => n.name));
const FULL = spec.magazine.rounds, DOES = ['grab', 'drag', 'let', 'catch', 'push', 'thumb'], times = (r, name) => r.events.filter(e => e.name === name).map(e => e.t), run = id => record(spec, spec.demos.find(d => d.id === id));
const loaded = set => { const weapon = createPistol(spec).set(set), said = []; weapon.on(e => said.push(e.name)); return { weapon, state: weapon.state, count: name => said.filter(n => n === name).length }; };
// What hands of range/moves.js do with the rifle itself
function perform(ready, moves, options = {}) {
  const { weapon, state } = ready, script = moves({ rounds: state.magazine?.mag.count ?? 0, had: !!state.magazine, open: state.stop.held || !state.chamber, held: state.stop.held, ...options }).map(m => [...m]), from = state.t, length = script.at(-1)[0] + 0.1;
  let fresh = null;
  while (state.t - from < length) {
    while (script.length && state.t - from >= script[0][0]) {
      const [, what, value] = script.shift();
      if (what === 'carry') fresh = weapon.magazine(FULL); else if (what === 'insert') weapon.insert(fresh); else if (DOES.includes(what)) weapon[what](...[value].flat());
    }
    weapon.update(1 / 500);
  }
  return { ...ready, length };
}
const emptied = () => { const ready = loaded({ rounds: 0, chamber: true }); ready.weapon.pull(spec.trigger.travel, 400); ready.weapon.update(0.05); ready.weapon.free(); ready.weapon.update(0.2); return ready; };

test('it moves and names only parts that the model has', () => {
  for (const { part } of [...spec.moves, ...m4.parts.map(p => ({ part: p.id }))]) assert.ok(nodes.has(part), part);
  for (let i = 1; i <= FULL; i++) assert.ok(nodes.has(spec.magazine.round(i)));
  for (const n of [shooting.muzzle, shooting.port]) assert.ok(nodes.has(n), n);
});
test('one pull is one shot, on automatic it shoots about twelve times a second, each with its case and its round', () => {
  assert.equal(times(run('shot'), 'fire').length, 1);
  const r = run('burst'), shots = times(r, 'fire');
  assert.ok(shots.length >= 6);
  for (const g of shots.slice(1).map((t, i) => t - shots[i])) assert.ok(g > 0.075 && g < 0.09, g);
  assert.equal(times(r, 'eject').length, shots.length); assert.equal(times(r, 'round-chamber').length, shots.length);
  assert.ok(!r.events.some(e => e.name === 'slide-stuck'));
});
test('it stays open after the last round, and the slap on the catch closes it over a new one', () => {
  const ready = emptied();
  assert.ok(ready.state.stop.held && ready.count('slide-catch') === 1);
  const { state, count, length } = perform(ready, reloadingCarbine);
  assert.ok(!state.stop.held && state.slide.x === 0 && state.chamber?.kind === 'live' && state.magazine.mag.count === FULL - 1);
  assert.ok(count('slide-drop') === 1 && count('slide-grab') === 0);
  assert.ok(length < Math.max(...reloadingRifle({ had: true, open: true }).map(m => m[0])), 'quicker than the AK-47');
});
test('the handle is pulled only when the bolt is closed on an empty chamber', () => {
  for (const had of [true, false]) for (const chamber of [true, false]) {
    const { state, count } = perform(loaded({ rounds: 0, chamber, magazine: had }), reloadingCarbine), name = `${had} ${chamber}`;
    assert.ok(state.magazine?.seated && state.chamber?.kind === 'live' && state.slide.x === 0, name);
    assert.equal(state.magazine.mag.count, chamber ? FULL : FULL - 1, name);
    assert.ok(count('slide-grab') === (chamber ? 0 : 1) && count('refused') === 0, name);
  }
});
test('the charging handle rests while it shoots and goes with the hand', () => {
  const back = s => poseOf(spec, s).charging_handle.pos[2], { weapon, state } = loaded({ rounds: 5, chamber: true });
  weapon.pull(spec.trigger.travel, 400);
  for (let i = 0; i < 100; i++) { weapon.update(0.001); assert.equal(back(state), 0); }
  weapon.free(); weapon.update(0.2); weapon.grab(); weapon.drag(60, 400); weapon.update(0.4);
  assert.ok(Math.abs(back(state) - 0.06) < 0.002, back(state));
});
test('unloading leaves nothing in it, looking at it leaves it as it was', () => {
  const { state } = perform(loaded({ rounds: 3, chamber: true }), unloadingCarbine);
  assert.ok(!state.chamber && !state.magazine && state.slide.x === 0);
  for (const style in inspectingRifle.ways) { const after = perform(loaded({ rounds: 3, chamber: true }), inspectingRifle, { style }); assert.ok(after.state.chamber?.kind === 'live' && after.state.slide.x === 0 && !after.count('eject'), style); }
});
test('next to the AK-47 it is steadier and more exact, but each hit is weaker', () => {
  assert.ok(shooting.climb.up < ak.climb.up && shooting.climb.sway < ak.climb.sway && shooting.spread < ak.spread && shooting.loose < ak.loose);
  assert.ok(shooting.recoil.kicks.fire.wrist[0] < ak.recoil.kicks.fire.wrist[0]);
  assert.ok(WEAPONS.m4.harm < WEAPONS['ak-47'].harm && WEAPONS.m4.through < WEAPONS['ak-47'].through);
});

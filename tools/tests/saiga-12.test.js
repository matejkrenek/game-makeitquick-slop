// Rules of the Saiga-12 and of what hands do with it, run by `npm test`
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMuzzleDevice } from '../../engine/3d/muzzle-device.js';
import { createPistol } from '../../engine/weapon/index.js';
import { inspectingRifle } from '../../range/inspects.js';
import { reloadingShotgun, unloadingRifle } from '../../range/moves.js';
import { LONG } from '../../weapons/muzzle/devices.js';
import { WEAPONS } from '../../arena/waves.js';
import { isShown } from '../../data/shown.js';
import { shooting as pump } from '../../weapons/pump-shotgun/shooting.js';
import { ROUNDS, mechanics } from '../../weapons/saiga-12/mechanics.js';
import { saiga12 } from '../../weapons/saiga-12/parts.js';
import { shooting } from '../../weapons/saiga-12/shooting.js';

const nodes = new Set(JSON.parse(readFileSync(new URL('../../models/saiga-12.gltf.json', import.meta.url))).nodes.map(n => n.name));
const DOES = ['grab', 'drag', 'let', 'catch', 'push'];
const loaded = set => { const weapon = createPistol(mechanics).set(set), said = []; weapon.on(e => said.push(e.name)); return { weapon, said, state: weapon.state, count: name => said.filter(n => n === name).length }; };
const shoot = (weapon, held = 0.05) => { weapon.pull(mechanics.trigger.travel, 400); weapon.update(held); weapon.free(); weapon.update(0.2); };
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
  for (const { part } of [...mechanics.moves, ...saiga12.parts.map(p => ({ part: p.id }))]) assert.ok(nodes.has(part), part);
  for (let i = 1; i <= ROUNDS; i++) assert.ok(nodes.has(mechanics.magazine.round(i)));
  for (const n of [shooting.muzzle, shooting.port]) assert.ok(nodes.has(n), n);
});
test('one pull is one shot, however long the finger holds, and the next shell comes by itself', () => {
  const { weapon, state, count } = loaded({ rounds: 5, chamber: true });
  shoot(weapon, 1);
  assert.ok(count('fire') === 1 && count('eject') === 1);
  assert.ok(state.chamber?.kind === 'live' && state.slide.x === 0 && state.striker.set && state.magazine.mag.count === 4);
});
test('nine shots with a shell in the chamber, then only a click', () => {
  const { weapon, state, count } = loaded({ rounds: ROUNDS, chamber: true });
  for (let i = 0; i < ROUNDS + 3; i++) shoot(weapon);
  assert.equal(count('fire'), ROUNDS + 1);
  assert.ok(!state.chamber && state.magazine.mag.count === 0);
});
test('a new magazine is full, the handle is pulled only when the chamber is empty', () => {
  for (const had of [true, false]) for (const chamber of [true, false]) {
    const { state, count, length } = perform({ rounds: 0, chamber, magazine: had }, reloadingShotgun);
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
test('it shoots as quickly as the finger pulls, about five times a second, and no shell gets stuck', () => {
  const { weapon, said, count } = loaded({ rounds: ROUNDS, chamber: true });
  for (let i = 0; i <= ROUNDS; i++) { weapon.pull(mechanics.trigger.travel, 400); weapon.update(0.1); weapon.free(); weapon.update(0.1); }
  assert.ok(count('fire') === ROUNDS + 1 && !said.includes('slide-stuck'));
});
test('one shot is weaker than of the pump, and it is offered everywhere', () => {
  const whole = id => WEAPONS[id].harm * WEAPONS[id].pellets;
  assert.equal(shooting.pellets.count, WEAPONS['saiga-12'].pellets);
  assert.ok(whole('saiga-12') < whole('pump-shotgun') && shooting.pellets.spread >= pump.pellets.spread);
  assert.ok(isShown('weapons', 'saiga-12'));
});
test('the choke and the duckbill of the pump shotgun work on it', () => {
  for (const id of ['choke', 'duckbill']) { const d = createMuzzleDevice(LONG[id], { body: shooting.body, speed: mechanics.bullet.speed / 1000 }); assert.ok(mechanics.sounds[id + '-fire'] && d.rise > 0.7 && d.rise <= 1 && d.heavy < 1.1, `${id} ${d.rise}`); }
});

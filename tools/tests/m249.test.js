// Rules of the M249 and of what hands do with it, run by `npm test`
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSupply } from '../../arena/supply.js';
import { WEAPONS } from '../../arena/waves.js';
import { createPistol } from '../../engine/weapon/index.js';
import { beltFed } from '../../range/belt.js';
import { shooting as ak } from '../../weapons/ak-47/shooting.js';
import { ROUNDS, mechanics as spec } from '../../weapons/m249/mechanics.js';
import { m249 } from '../../weapons/m249/parts.js';
import { shooting } from '../../weapons/m249/shooting.js';

const names = file => new Set(JSON.parse(readFileSync(new URL(`../../models/${file}.gltf.json`, import.meta.url))).nodes.map(n => n.name)), nodes = names('m249');
const DOES = ['grab', 'drag', 'let', 'catch', 'push', 'letMagazine', 'lid', 'belt', 'pull', 'free'];
const loaded = set => { const weapon = createPistol(spec).set({ auto: true, ...set }), said = []; weapon.on(e => said.push(e.name)); return { weapon, said, state: weapon.state, count: name => said.filter(n => n === name).length }; };
const shoot = (weapon, held) => { weapon.pull(spec.trigger.travel, 400); weapon.update(held); weapon.free(); weapon.update(0.2); };
// What hands of range/belt.js do with the weapon itself. stop = s after which looking at it is broken off
function perform(set, moves, options = {}, stop = Infinity) {
  const run = loaded(set), { weapon, state } = run;
  let script = moves({ rounds: state.magazine?.mag.count ?? 0, had: !!state.magazine, open: !weapon.charged, ...options }).map(m => [...m]), fresh = null, length = script.at(-1)[0] + 0.5;
  while (state.t < length) {
    if (state.t >= stop) { stop = Infinity; const from = state.t; script = (beltFed.mend(state) ?? []).map(([t, ...rest]) => [t + from, ...rest]); length = from + 1; }
    while (script.length && state.t >= script[0][0]) {
      const [, what, value] = script.shift();
      if (what === 'carry') fresh = weapon.magazine(ROUNDS); else if (what === 'insert') weapon.insert(fresh); else if (DOES.includes(what)) weapon[what](...[value].flat());
    }
    weapon.update(1 / 500);
  }
  return { ...run, length };
}
const ways = Object.keys(beltFed.reload.ways.out).flatMap(out => Object.keys(beltFed.reload.ways.close).map(close => ({ out, close })));

test('it moves and names only parts that the model has', () => {
  for (const { part } of [...spec.moves, ...m249.parts.map(p => ({ part: p.id }))]) assert.ok(nodes.has(part), part);
  for (let i = 1; i <= spec.magazine.shown; i++) for (const place of [spec.magazine.round, spec.magazine.belt.loose]) assert.ok(nodes.has(place(i)), place(i));
  for (const n of [shooting.muzzle, shooting.port, shooting.link.from, 'socket_sight']) assert.ok(nodes.has(n), n);
  for (const n of ['case', 'bullet', 'primer', 'case_fired', 'link']) assert.ok(names('round-556-link').has(n), n);
});
test('it shoots for as long as the finger holds, about thirteen times a second, a hundred times', () => {
  const { weapon, state, count } = loaded({ rounds: ROUNDS, chamber: true });
  shoot(weapon, 1);
  assert.ok(count('fire') >= 11 && count('fire') <= 14, `${count('fire')}`);
  assert.ok(weapon.ready && state.slide.held, 'the sear has the bolt again');
  shoot(weapon, 12);
  assert.equal(count('fire'), ROUNDS); assert.ok(!weapon.charged && state.magazine.mag.count === 0);
});
test('a new belt is full and laid under a shut cover, the handle is drawn only when the bolt lies in front', () => {
  for (const style of ways) for (const had of [true, false]) for (const chamber of [true, false]) {
    const name = `${style.out} ${style.close} ${had} ${chamber}`, { weapon, state, count, length } = perform({ rounds: 0, chamber, magazine: had }, beltFed.reload, { style });
    assert.ok(state.magazine?.seated && state.magazine.laid === 1 && state.lid.x === 0 && weapon.ready, name);
    assert.equal(state.magazine.mag.count, ROUNDS, name);
    assert.ok(count('slide-grab') === (chamber ? 0 : 1) && count('refused') === 0 && count('belt-laid') === 1 && count('lid-shut') === 1 && length > 3.5 && length < 6.2, `${name} ${length}`);
  }
});
test('unloading leaves nothing in it, looking at it leaves it as it was, also when it is broken off', () => {
  const { state, count } = perform({ rounds: 30, chamber: true }, beltFed.unload);
  assert.ok(!state.magazine && state.slide.x === 0 && state.lid.x === 0 && !state.lid.to && !count('fire') && !count('refused'));
  for (const style of Object.keys(beltFed.inspect.ways)) for (const stop of [Infinity, 0.6, 1.4, 2.6]) {
    const { weapon, state: s } = perform({ rounds: 30, chamber: true }, beltFed.inspect, { style }, stop);
    assert.ok(weapon.ready && s.lid.x === 0 && s.magazine.mag.count === 30 && s.magazine.laid === 1, `${style} ${stop}`);
  }
});
test('heavy and steady: slower to the eyes than the rifle, weaker by the shot, and few belts', () => {
  assert.ok(shooting.pose.heavy > 1.5 && shooting.spread > ak.spread && WEAPONS.m249.harm < WEAPONS['ak-47'].harm);
  const kind = { id: 'm249', full: ROUNDS, supply: { start: 1, box: 0.75, most: 2 } }, supply = createSupply();
  assert.equal(supply.left(kind), 100); assert.deepEqual(supply.add([kind]), [75]); supply.add([kind]); assert.equal(supply.left(kind), 200);
  assert.equal(supply.left({ id: 'ak-47', full: 30 }), 90);
});

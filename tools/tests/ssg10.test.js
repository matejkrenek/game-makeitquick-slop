// Rules of the SSG 10 and of what hands do with it, run by `npm test`
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPistol, poseOf, record } from '../../engine/weapon/index.js';
import { LIFT, TRAVEL, mechanics as spec } from '../../weapons/ssg10/mechanics.js';
import { ssg10 } from '../../weapons/ssg10/parts.js';
import { shooting } from '../../weapons/ssg10/shooting.js';
import { shooting as ak } from '../../weapons/ak-47/shooting.js';
import { bolting, inspectingBolt, reloadingBolt, unloadingBolt } from '../../range/bolt.js';

const nodes = new Set(JSON.parse(readFileSync(new URL('../../models/ssg10.gltf.json', import.meta.url))).nodes.map(n => n.name));
const DOES = ['grab', 'drag', 'let', 'catch', 'push'];
// What hands of range/bolt.js do with the rifle itself
function perform(set, moves, { shot, ...options } = {}) {
  const weapon = createPistol(spec).set(set), events = [], turns = [], { state } = weapon;
  weapon.on(e => events.push(e));
  if (shot) { weapon.pull(6, 400); weapon.update(0.08); weapon.free(); }
  const from = state.t, script = moves({ rounds: state.magazine?.mag.count ?? 0, had: !!state.magazine, open: !state.chamber, ...options }).map(([t, ...rest]) => [from + t, ...rest]), length = script.at(-1)[0] - from + 0.1;
  assert.ok(script.every((m, i) => !i || m[0] >= script[i - 1][0]), 'in order');
  let fresh = null;
  while (state.t - from < length) {
    while (script.length && state.t >= script[0][0]) {
      const [, what, value] = script.shift();
      if (what === 'carry') fresh = weapon.magazine(5); else if (what === 'insert') weapon.insert(fresh); else if (DOES.includes(what)) weapon[what](...[value].flat());
    }
    weapon.update(1 / 500);
    turns.push(poseOf(spec, state).bolt_handle);
  }
  return { state, events, length, turns, count: name => events.filter(e => e.name === name).length };
}

test('it moves and names only parts that the model has', () => {
  for (const { part } of [...spec.moves, ...ssg10.parts.map(p => ({ part: p.id }))]) assert.ok(nodes.has(part), part);
  for (let i = 1; i <= spec.magazine.rounds; i++) assert.ok(nodes.has(spec.magazine.round(i)));
  for (const n of [shooting.muzzle, shooting.port]) assert.ok(nodes.has(n), n);
});
test('a shot opens nothing and there is no second one before the bolt is worked', () => {
  const weapon = createPistol(spec).set({ rounds: 3, chamber: true }), said = [];
  weapon.on(e => said.push(e.name));
  for (let i = 0; i < 2; i++) { weapon.pull(6, 400); weapon.update(0.3); weapon.free(); weapon.update(0.2); }
  assert.equal(said.filter(n => n === 'fire').length, 1);
  assert.ok(!said.includes('eject') && weapon.state.slide.x === 0 && weapon.state.chamber.kind === 'case');
});
test('the handle goes up before the bolt goes back, and down only when it is home', () => {
  const slides = [];
  record(spec, spec.demos.find(d => d.id === 'bolt'));
  const at = x => { const w = createPistol(spec).set({ rounds: 3, chamber: true }); w.state.slide.x = x; return poseOf(spec, w.state); };
  for (const x of [0, LIFT / 2, LIFT, TRAVEL]) slides.push(at(x));
  const [shut, half, up, back] = slides.map(p => p.bolt_handle);
  assert.ok(half.rot[2] > shut.rot[2] && up.rot[2] > half.rot[2] && Math.abs(back.rot[2] - up.rot[2]) < 1e-6);
  assert.ok(Math.abs(up.pos[2] - shut.pos[2]) < 1e-6 && Math.abs(back.pos[2] - up.pos[2] - (TRAVEL - LIFT) / 1000) < 1e-6);
  assert.ok(slides.every(p => !p.bolt_shroud?.rot || p.bolt_shroud.rot[2] === 0), 'the shroud does not turn');
});
test('after every shot the hand works the bolt by itself, never quite the same way', () => {
  for (const style of [undefined, ...Object.keys(bolting.ways)]) {
    const lengths = Array.from({ length: 10 }, () => {
      const { state, count, length } = perform({ rounds: 4, chamber: true }, bolting, { shot: true, style });
      assert.ok(state.chamber?.kind === 'live' && state.slide.x === 0 && state.striker.set && state.magazine.mag.count === 3);
      assert.ok(count('eject') === 1 && count('round-strip') === 1);
      return length;
    });
    assert.ok(new Set(lengths).size === 10 && Math.max(...lengths) < 1.9 && Math.min(...lengths) > 1, String(lengths));
  }
});
test('the case is out before the next round comes', () => {
  const { events } = perform({ rounds: 4, chamber: true }, bolting, { shot: true }), at = ['fire', 'slide-grab', 'barrel-unlock', 'eject', 'slide-rear', 'round-strip', 'round-chamber', 'slide-front'].map(n => events.find(e => e.name === n).t);
  assert.deepEqual(at, [...at].sort((a, b) => a - b));
});
test('a new magazine is full, the bolt is worked only when the chamber is empty', () => {
  for (const had of [true, false]) for (const chamber of [true, false]) {
    const { state, count, length } = perform({ rounds: 1, chamber, magazine: had }, reloadingBolt);
    assert.ok(state.magazine?.seated && state.chamber?.kind === 'live' && state.slide.x === 0, `${had} ${chamber}`);
    assert.equal(state.magazine.mag.count, chamber ? 5 : 4);
    assert.ok(count('slide-grab') === (chamber ? 0 : 1) && count('refused') === 0 && length < 4);
  }
});
test('unloading leaves nothing in it, looking at it leaves it as it was', () => {
  const { state } = perform({ rounds: 3, chamber: true }, unloadingBolt);
  assert.ok(!state.chamber && !state.magazine && state.slide.x === 0);
  for (const style in inspectingBolt.ways) { const after = perform({ rounds: 3, chamber: true }, inspectingBolt, { style }); assert.ok(after.state.chamber?.kind === 'live' && after.state.slide.x === 0 && !after.count('eject'), style); }
});
test('it is exact through the scope and wild from the hip', () => {
  assert.ok(shooting.spread < ak.spread && shooting.loose > 0.02);
  const { zooms } = shooting.pose.scope;
  assert.ok(zooms.length > 1 && zooms.every((z, i) => z > (zooms[i - 1] ?? 1)));
});

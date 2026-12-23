// Rules of the pump shotgun and of what hands do with it, run by `npm test`
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPistol, poseOf, record } from '../../engine/weapon/index.js';
import { scatter } from '../../engine/3d/scatter.js';
import { mechanics as spec } from '../../weapons/pump-shotgun/mechanics.js';
import { shooting } from '../../weapons/pump-shotgun/shooting.js';
import { finishing, inspectingPump, pumping, reloadingShells, unloadingShells } from '../../range/pump.js';

const run = id => record(spec, spec.demos.find(d => d.id === id));
const count = (r, name) => r.events.filter(e => e.name === name).length;
const nodes = new Set(JSON.parse(readFileSync(new URL('../../models/pump-shotgun.gltf.json', import.meta.url))).nodes.map(n => n.name));
// What hands of range/pump.js do with the weapon itself
function perform(set, moves, options) {
  const weapon = createPistol(spec).set(set), events = [], { state } = weapon;
  weapon.on(e => events.push(e));
  if (options?.shot) { weapon.pull(9, 400); weapon.update(0.08); weapon.free(); }
  const from = state.t, script = moves({ rounds: state.magazine.mag.count, open: !state.chamber, ...options }).map(([t, ...rest]) => [from + t, ...rest]), length = script.at(-1)?.[0] - from + 0.1 || 0;
  assert.ok(script.every((m, i) => !i || m[0] >= script[i - 1][0]), 'in order');
  while (state.t - from < length) {
    while (script.length && state.t >= script[0][0]) { const [, what, value] = script.shift(); if (['shell', 'feed', 'grab', 'drag', 'let'].includes(what)) weapon[what](...[value].flat()); }
    weapon.update(1 / 500);
  }
  return { state, events, length };
}

test('it moves only parts that the model has', () => {
  for (const { part } of spec.moves) assert.ok(nodes.has(part) || ['round_load', 'load_hand'].includes(part), part);
  for (let i = 1; i <= spec.magazine.rounds; i++) assert.ok(nodes.has(spec.magazine.round(i)));
  for (const n of [shooting.muzzle, shooting.port]) assert.ok(nodes.has(n), n);
});
test('a shot alone opens nothing, the hand throws the hull out and brings the next shell', () => {
  const weapon = createPistol(spec).set({ rounds: 3, chamber: true }), said = [];
  weapon.on(e => said.push(e.name));
  weapon.pull(9, 400); weapon.update(0.3); weapon.free(); weapon.update(0.2);
  assert.ok(said.includes('fire') && !said.includes('eject') && weapon.state.slide.x === 0 && weapon.state.chamber.kind === 'case');
  weapon.pull(9, 400); weapon.update(0.3); weapon.free(); weapon.update(0.2);
  assert.equal(said.filter(n => n === 'fire').length, 1);
  const r = run('shot');
  for (const name of ['fire', 'eject', 'round-strip', 'round-chamber']) assert.equal(count(r, name), 1, name);
  assert.equal(r.state?.chamber?.kind ?? 'live', 'live');
});
test('the hull goes out before the lifter brings a shell, the bolt locks at the end', () => {
  const at = name => run('shot').events.find(e => e.name === name).t;
  const order = ['fire', 'slide-grab', 'barrel-unlock', 'eject', 'slide-rear', 'round-strip', 'round-chamber', 'slide-front'].map(at);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});
test('shells go in one by one, not more than six', () => {
  assert.equal(count(run('load'), 'round-in'), 2);
  const weapon = createPistol(spec).set({ rounds: 6, chamber: true });
  weapon.shell(); weapon.feed(0, 600); weapon.update(1);
  assert.equal(weapon.state.magazine.mag.count, 6);
});
test('the shell in the hand goes smoothly from the belt to its place', () => {
  const weapon = createPistol(spec).set({ rounds: 2, chamber: true });
  weapon.shell(); weapon.feed(0, 600);
  let last = null;
  for (let i = 0; i < 600 && weapon.state.load; i++) {
    weapon.update(1 / 1000);
    const p = poseOf(spec, weapon.state), at = [...p.round_load.pos, ...p.load_hand.pos];
    if (last) assert.ok(at.every((v, k) => Math.abs(v - last[k]) < 0.0016), `${i}: ${at}`);
    last = at;
  }
  assert.equal(weapon.state.magazine.mag.count, 3);
  assert.equal(poseOf(spec, weapon.state).round_load.visible, false);
});
test('after every shot the hands pump by themselves, never quite the same way', () => {
  const lengths = Array.from({ length: 30 }, () => {
    const { state, events, length } = perform({ rounds: 4, chamber: true }, pumping, { shot: true });
    assert.ok(state.chamber?.kind === 'live' && state.slide.x === 0 && state.magazine.mag.count === 3);
    assert.equal(events.filter(e => e.name === 'eject').length, 1);
    return length;
  });
  assert.ok(new Set(lengths).size === 30 && Math.max(...lengths) < 0.75);
});
test('loading fills the tube, with an empty chamber it ends by a pump, a full one is left alone', () => {
  for (const rounds of [0, 2, 5]) for (const chamber of [true, false]) {
    const { state, events, length } = perform({ rounds, chamber }, reloadingShells);
    assert.equal(state.magazine.mag.count, chamber ? 6 : 5, `${rounds} ${chamber}`);
    assert.ok(state.chamber && state.slide.x === 0 && !state.load);
    assert.equal(events.filter(e => e.name === 'round-in').length, 6 - rounds);
    assert.ok(length < 1.3 + 0.75 * (6 - rounds) + 0.5, String(length));
  }
  assert.deepEqual(reloadingShells({ rounds: 6, open: false }), []);
});
test('it can be broken off after every shell and unloaded by pumping', () => {
  assert.equal(reloadingShells({ rounds: 1, open: false }).filter(m => m[1] === 'breath').length, 5);
  assert.ok(perform({ rounds: 2, chamber: false }, finishing).state.chamber);
  const { state, events } = perform({ rounds: 4, chamber: true }, unloadingShells);
  assert.ok(!state.chamber && !state.magazine.mag.count && state.slide.x === 0);
  assert.equal(events.filter(e => e.name === 'eject' && e.live).length, 5);
  for (const style in inspectingPump.ways) assert.ok(perform({ rounds: 4, chamber: true }, inspectingPump, { style }).state.chamber);
});
test('nine pellets kick harder than anything else', () => {
  assert.equal(shooting.pellets.count, 9);
  assert.ok(shooting.recoil.kicks.fire.wrist[0] > 5);
});
test('pellets go apart to all sides, but not farther than the pattern', () => {
  const { count, spread } = shooting.pellets;
  for (let i = 0; i < 200; i++) {
    const shot = scatter(count, spread), far = shot.map(p => Math.hypot(...p));
    assert.ok(shot.length === count && Math.max(...far) <= spread && Math.max(...far) > spread * 0.9);
    for (const k of [0, 1]) assert.ok(shot.some(p => p[k] > 0) && shot.some(p => p[k] < 0));
  }
});

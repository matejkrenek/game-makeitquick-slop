// Moves of the player on the range: reloading by the real mechanics, strength of steps, a falling magazine
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPistol } from '../../engine/weapon/index.js';
import { mechanics } from '../../weapons/glock-19/mechanics.js';
import { mechanics as rifle } from '../../weapons/ak-47/mechanics.js';
import { mechanics as colt } from '../../weapons/colt-1911/mechanics.js';
import { mechanics as eagle } from '../../weapons/desert-eagle/mechanics.js';
import { inspecting, landing, reloading, reloadingBig, reloadingColt, reloadingRifle, stepForce, unloading, unloadingBig, unloadingColt, unloadingRifle } from '../../range/moves.js';

function reload(set, moves = reloading, spec = mechanics) {
  const weapon = createPistol(spec), said = [];
  weapon.set(set);
  weapon.on(e => said.push(e));
  if (set.open) { weapon.pull(12.5, 250); weapon.update(0.15); weapon.free(); weapon.update(0.2); said.length = 0; }
  const start = weapon.state.t, script = moves({ had: !!weapon.state.magazine, open: weapon.state.stop.held || !weapon.state.chamber });
  for (let i = 0; i < 6000; i++) {
    while (script.length && weapon.state.t - start >= script[0][0]) {
      const [, what, value] = script.shift();
      if (what === 'insert') weapon.insert(weapon.magazine(value)); else if (what === 'push') weapon.push(...value); else if (!/^(grip|hand|carry|work|tilt|ease|wrist|lay|leave)$/.test(what)) weapon[what](...(what === 'drag' ? [value].flat() : [value]));
    }
    weapon.update(0.001);
  }
  return { state: weapon.state, said, at: name => said.find(e => e.name === name)?.t - start };
}

test('reloading after the last round takes about two seconds and ends ready', () => {
  const { state, said, at } = reload({ rounds: 0, chamber: true, open: true });
  assert.ok(state.chamber && !state.stop.held && state.magazine.seated);
  assert.equal(state.magazine.mag.count, 14);
  assert.ok(at('slide-front') > 1.9 && at('slide-front') < 2.6, String(at('slide-front')));
  assert.ok(at('magazine-start') - at('magazine-out') > 0.5 && at('magazine-seat') - at('magazine-start') > 0.25);
  assert.equal(said.some(e => e.name === 'refused'), false);
});
test('reloading with a round in the chamber leaves the slide alone', () => {
  const { state, said } = reload({ rounds: 6, chamber: true });
  assert.equal(state.magazine.mag.count, 15);
  assert.equal(said.some(e => /^(slide|refused)/.test(e.name)), false);
});
test('the rifle: the right hand pulls the handle only when the chamber is empty, and both hands come back', () => {
  for (const [set, seconds] of [[{ rounds: 0, chamber: false }, 3.1], [{ rounds: 10, chamber: true }, 2.4], [{ magazine: false, chamber: false }, 3.1]]) {
    const { state, said, at } = reload(set, reloadingRifle, rifle);
    assert.ok(state.chamber && state.magazine.seated && state.striker.set, JSON.stringify(set));
    assert.equal(state.magazine.mag.count, set.chamber ? 30 : 29);
    assert.equal(said.some(e => e.name === 'refused'), false);
    assert.equal(said.some(e => /^slide/.test(e.name)), !set.chamber);
    assert.ok(at(set.chamber ? 'magazine-seat' : 'slide-front') < seconds, String(at('slide-front')));
  }
  const { state, said } = reload({ rounds: 10, chamber: true }, unloadingRifle, rifle);
  assert.ok(!state.magazine && !state.chamber && state.slide.x < 0.5);
  assert.equal(said.some(e => e.name === 'refused'), false);
});
test('the Desert Eagle is loaded and unloaded by the same moves', () => {
  const full = reload({ rounds: 0, chamber: true, open: true }, reloadingBig, eagle);
  assert.ok(full.state.chamber && !full.state.stop.held && full.state.magazine.seated);
  assert.equal(full.state.magazine.mag.count, 6);
  assert.equal(full.said.some(e => e.name === 'refused'), false);
  assert.equal(reload({ rounds: 3, chamber: true }, reloadingBig, eagle).state.magazine.mag.count, 7);
  const { state, said } = reload({ rounds: 3, chamber: true }, unloadingBig, eagle);
  assert.ok(!state.magazine && !state.chamber && !state.stop.held && state.slide.x < 0.5);
  assert.equal(said.filter(e => e.name === 'slide-grab').length, 4);
  assert.equal(said.filter(e => e.name === 'slide-catch').length > 0, true);
  assert.equal(said.some(e => e.name === 'refused'), false);
});
test('the Colt loads seven rounds after the last one and all of them go out again', () => {
  const full = reload({ rounds: 0, chamber: true, open: true }, reloadingColt, colt);
  assert.ok(full.state.chamber && !full.state.stop.held && full.state.magazine.seated && full.state.slide.x < 0.5);
  assert.equal(full.state.magazine.mag.count, 6);
  const { state, said } = reload({ rounds: 5, chamber: true }, unloadingColt, colt);
  assert.ok(!state.magazine && !state.chamber && !state.stop.held && state.slide.x < 0.5);
  assert.ok(said.some(e => e.name === 'slide-catch'));   // open to look into the chamber
  for (const s of [full.said, said]) assert.equal(s.some(e => e.name === 'refused'), false);
});
test('steps are stronger with speed', () => {
  assert.deepEqual([0.8, 1.7, 3.05].map(v => +stepForce(v).toFixed(1)), [0.3, 0.5, 0.8]);
});
test('a magazine falls on what is under it', () => {
  const box = (a, b, surface) => ({ min: { x: a[0], y: a[1], z: a[2] }, max: { x: b[0], y: b[1], z: b[2] }, surface }), solids = [box([-3, -1, -9], [3, 0, 3], 'concrete'), box([-1, 0.9, -1.3], [1, 1, -0.6], 'wood')];
  assert.equal(landing([0, 1.4, -0.9], solids).surface, 'wood');
  const floor = landing([0, 1.4, 0], solids);
  assert.equal(floor.surface, 'concrete');
  assert.ok(Math.abs(floor.time - 0.534) < 0.01 && floor.force > 0.7);
});
test('unloading leaves the weapon empty', () => {
  const { state, said } = reload({ rounds: 6, chamber: true }, unloading), out = said.find(e => e.name === 'eject');
  assert.ok(!state.magazine && !state.chamber && !state.stop.held && state.slide.x < 0.5);
  assert.equal(out.live, true);
  assert.equal(said.filter(e => e.name === 'slide-grab').length, 4);
  assert.equal(said.find(e => e.name === 'magazine-out').byHand, true);
  assert.equal(said.some(e => e.name === 'refused'), false);
});
test('looking at the weapon leaves it as it was', () => {
  const { state, said } = reload({ rounds: 6, chamber: true }, inspecting);
  assert.ok(state.chamber?.kind === 'live' && !state.slide.hand && state.slide.x < 0.01 && state.magazine.seated);
  assert.equal(state.magazine.mag.count, 6);
  assert.equal(said.some(e => /^(eject|refused|feed)/.test(e.name)), false);
});

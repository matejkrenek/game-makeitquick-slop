// Rules of taking a pistol apart by hand, run by `npm test`
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPistol } from '../../engine/weapon/index.js';
import { mechanics as eagle } from '../../weapons/desert-eagle/mechanics.js';
import { mechanics as glock } from '../../weapons/glock-19/mechanics.js';
import { better, createStripping } from '../../range/stripping.js';

function setup(spec = eagle) {
  const weapon = createPistol(spec, { random: () => 0.5 }).set({ magazine: false }), work = createStripping(weapon), said = [];
  weapon.on(e => said.push(e.name));
  const go = (px, n = 60) => { for (let i = 0; i < n && work.id; i++) { work.move(px); weapon.update(1 / 60); work.update(1 / 60); } };
  const wait = t => { for (let i = 0; i < t * 60; i++) { weapon.update(1 / 60); work.update(1 / 60); } };
  // One step of the work, as the hand would do it
  const step = () => {
    const what = work.next, away = work.together ? -8 : 8;
    if (what === 'trigger') { weapon.pull(spec.trigger.travel, 250); wait(0.3); weapon.free(); wait(0.2); return what; }
    assert.ok(work.grab(what === 'rack' ? 'slide' : what), what);
    if (what === 'rack') { go(8, 30); work.release(); wait(0.4); return what; }
    if (work.mode === 'carry') { work.near(false); assert.ok(work.near(true), what + ' goes in'); }
    for (let i = 0; i < 90 && work.id && work.mode !== 'carry'; i++) { work.move(away); weapon.update(1 / 60); work.update(1 / 60); }
    if (work.mode === 'carry') assert.equal(work.release(), 'mat');
    wait(0.2);
    return what;
  };
  return { weapon, work, said, step, wait, go };
}

test('what comes next leads through the whole work', () => {
  const { weapon, work, said, step } = setup(), steps = [];
  for (let i = 0; i < 10; i++) steps.push(step());
  assert.deepEqual(steps, ['lock', 'barrel', 'slide', 'recoil', 'recoil', 'slide', 'barrel', 'lock', 'rack', 'trigger']);
  assert.ok(work.whole && !said.includes('refused'));
  assert.ok(work.result.apart > 0.5 && work.result.together > 0.5 && work.result.mistakes === 0);
  assert.ok(Math.abs(work.result.total - work.result.apart - work.result.together) < 1e-9);
  assert.deepEqual(weapon.state.off, {});
});
test('a wrong thing is refused and counted once the work has begun', () => {
  const { work, step } = setup();
  assert.equal(work.grab('barrel'), false);
  assert.equal(work.mistakes, 0);
  step(); step();
  assert.equal(work.grab('lock'), false, 'the barrel is off');
  step(); step();
  assert.ok(work.grab('barrel')); work.near(false);
  assert.equal(work.near(true), false, 'the slide first');
  assert.equal(work.near(true), false);
  assert.equal(work.mistakes, 2, 'staying there is one mistake');
  assert.equal(work.release(), 'mat');
});
test('a hand that lets go too early leaves things where they are', () => {
  const { weapon, work, step, go } = setup();
  work.grab('lock'); go(8, 5); assert.equal(work.release(), 'home');
  assert.equal(weapon.state.takedown.open, false);
  step(); step();
  work.grab('slide'); go(8, 5); const x = weapon.state.slide.x;
  assert.ok(x < -5); assert.equal(work.release(), 'home');
  weapon.update(0.5); assert.ok(Math.abs(weapon.state.slide.x - x) < 0.5);
  step(); assert.ok(weapon.state.off.slide);
  assert.equal(work.where('recoil'), 'slide');
});
test('help does not make a record', () => {
  const a = { total: 20, mistakes: 0 }, b = { total: 18, mistakes: 2 };
  assert.equal(better(a, b), a);
  assert.equal(better({ total: 5, mistakes: 0, helped: true }, a), a);
  assert.equal(better(b, null), b);
});
test('the Glock: the trigger, the catch of the slide, then the slide with the spring and the barrel in it', () => {
  const { weapon, work, said, step } = setup(glock), steps = [];
  for (let i = 0; i < 10; i++) steps.push(step());
  assert.deepEqual(steps, ['trigger', 'lock', 'slide', 'recoil', 'barrel', 'barrel', 'recoil', 'slide', 'rack', 'trigger']);
  assert.ok(work.whole && work.result && work.result.mistakes === 0 && !said.includes('refused'));
  assert.deepEqual(weapon.state.off, {});
});
test('the Glock does not let the slide go with the striker set', () => {
  const { weapon, work, said, wait } = setup(glock);
  assert.ok(work.grab('lock')); for (let i = 0; i < 40 && work.id; i++) { work.move(8); wait(1 / 60); } wait(0.3);
  if (work.grab('slide')) for (let i = 0; i < 40 && work.id; i++) { work.move(8); wait(1 / 60); }
  assert.ok(said.includes('refused') && !weapon.state.off.slide);
  work.release(); wait(0.3);
  assert.ok(work.whole); assert.equal(work.next, 'trigger');
});

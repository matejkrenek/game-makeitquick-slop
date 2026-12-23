// Rules of the Desert Eagle, run by `npm test`
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPistol, poseOf, record } from '../../engine/weapon/index.js';
import { SIZE, mechanics as spec } from '../../weapons/desert-eagle/mechanics.js';
import { shooting } from '../../weapons/desert-eagle/shooting.js';

const run = id => record(spec, spec.demos.find(d => d.id === id));
const times = (r, name) => r.events.filter(e => e.name === name).map(e => e.t);
const nodes = new Set(JSON.parse(readFileSync(new URL('../../models/desert-eagle.gltf.json', import.meta.url))).nodes.map(n => n.name));

test('it moves only parts that the model has', () => {
  for (const { part } of spec.moves) assert.ok(nodes.has(part), part);
  for (let i = 1; i <= spec.magazine.rounds; i++) assert.ok(nodes.has(spec.magazine.round(i)));
  for (const n of [shooting.muzzle, shooting.port]) assert.ok(nodes.has(n), n);
});
test('the shot turns the bolt open before it takes it along, throws the case out and brings a round', () => {
  const r = run('shot'), order = ['fire', 'barrel-unlock', 'eject', 'slide-rear', 'round-strip', 'round-chamber'].map(n => times(r, n)[0]);
  assert.ok(order.every((t, i) => t !== undefined && (!i || t >= order[i - 1])), order.join(' '));
  assert.equal(times(r, 'fire').length, 1);
  assert.equal(r.frames.at(-1).slide.x, 0);
  const at = x => poseOf(spec, { ...r.state(0), slide: { ...r.state(0).slide, x } }).bolt;
  assert.equal(at(5).pos[2], 0);
  assert.ok(Math.abs(at(5).rot[2]) > 0.25 && Math.abs(at(40).pos[2] - 0.034 * SIZE) < 1e-6);
});
test('after the last round the slide stays open, a full magazine and the slide stop make it ready', () => {
  assert.equal(times(run('last'), 'slide-catch').length, 1);
  const r = run('reload'), end = r.frames.at(-1);
  assert.ok(end.chamber && !end.stop.held && end.striker.set);
  assert.equal(end.magazine.mag.state.rounds.length, 6);
});
test('it shoots the magazine empty', () => {
  const w = createPistol(spec, { random: () => 0.5 }).set({ rounds: 6, chamber: true });
  for (let i = 0; i < 9; i++) { w.pull(9, 300); w.update(0.15); w.free(); w.update(0.15); }
  assert.equal(w.state.shots, 7);
  assert.ok(w.state.stop.held);
});
test('the slide cocks the hammer, the shot lets it fall', () => {
  const turn = s => poseOf(spec, s).hammer.rot[0], w = createPistol(spec).set({ rounds: 0, chamber: true });
  w.update(0.001);
  const cocked = turn(w.state);
  w.pull(9, 250); w.update(0.0345);
  assert.ok(turn(w.state) < cocked - 0.35, 'fallen');
  w.update(0.12);
  assert.ok(turn(w.state) > cocked - 0.02, 'cocked again');
});
test('the barrel comes off first, then the slide with the springs in it', () => {
  const w = createPistol(spec, { random: () => 0.5 }).set({ rounds: 3, chamber: true }), said = [];
  w.on(e => said.push(e));
  const run = t => w.update(t), why = () => said.filter(e => e.name === 'refused').at(-1)?.why;
  assert.equal(w.unlock(true), false); assert.equal(why(), 'magazine');
  w.catch(true); run(0.5); w.catch(false);
  assert.equal(w.unlock(true), false); assert.equal(why(), 'chamber');
  w.grab(); w.drag(67); run(0.2); w.let(); run(0.3);
  assert.equal(w.take('barrel'), false); assert.equal(why(), 'lock');
  assert.ok(w.unlock(true)); run(0.2);
  w.grab(); w.drag(-60); run(0.3);
  assert.ok(!w.state.off.slide && w.state.slide.x === 0, 'the barrel holds the slide');
  w.let();
  assert.equal(w.take('recoil'), false); assert.equal(why(), 'barrel');
  assert.ok(w.take('barrel'));
  assert.equal(w.unlock(false), false); assert.equal(why(), 'barrel');
  w.grab(); w.drag(-60); run(0.3);
  assert.ok(w.state.off.slide);
  assert.equal(poseOf(spec, w.state).recoil_springs.with, 'slide');
  assert.ok(w.take('recoil'));
  assert.ok(!poseOf(spec, w.state).recoil_springs.with);
  assert.equal(w.put('slide'), false); assert.equal(w.put('barrel'), false);
  assert.ok(w.put('recoil') && w.put('slide'));
  assert.equal(w.put('barrel'), false, 'the slide is not home yet');
  w.drag(0, 300); run(0.4); w.let(); run(0.1);
  assert.equal(said.filter(e => e.name === 'slide-on').length, 1);
  assert.ok(w.put('barrel'));
  w.pull(9, 250); run(0.2); w.free(); run(0.2);
  assert.ok(!said.some(e => e.name === 'dry-fire'), 'it does not shoot with the lock open');
  assert.ok(w.unlock(false)); run(0.2);
  w.grab(); w.drag(67); run(0.2); w.let(); run(0.3); w.pull(9, 250); run(0.2); w.free();
  assert.equal(said.filter(e => e.name === 'function-check').length, 1);
  assert.deepEqual(w.state.off, {});
});
test('the slide does not fly off the open rails', () => {
  const w = createPistol(spec).set({ magazine: false });
  w.unlock(true); w.take('barrel'); w.grab(); w.drag(40); w.update(0.2); w.let(); w.update(0.5);
  assert.ok(!w.state.off.slide && w.state.slide.x === 0);
});
test('both demos of taking apart end as they should', () => {
  assert.deepEqual(Object.keys(run('strip').frames.at(-1).off).sort(), ['barrel', 'recoil', 'slide']);
  assert.equal(times(run('strip'), 'refused').length + times(run('put'), 'refused').length, 0);
  assert.equal(times(run('put'), 'function-check').length, 1);
});

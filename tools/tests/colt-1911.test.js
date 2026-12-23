// Rules of the Colt 1911, run by `npm test`
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPistol, poseOf, record } from '../../engine/weapon/index.js';
import { mechanics as spec } from '../../weapons/colt-1911/mechanics.js';
import { shooting } from '../../weapons/colt-1911/shooting.js';

const run = id => record(spec, spec.demos.find(d => d.id === id));
const times = (r, name) => r.events.filter(e => e.name === name).map(e => e.t);
const nodes = new Set(JSON.parse(readFileSync(new URL('../../models/colt-1911.gltf.json', import.meta.url))).nodes.map(n => n.name));

test('it moves only parts that the model has', () => {
  for (const { part } of spec.moves) assert.ok(nodes.has(part), part);
  for (let i = 1; i <= spec.magazine.rounds; i++) assert.ok(nodes.has(spec.magazine.round(i)));
  for (const n of [shooting.muzzle, shooting.port]) assert.ok(nodes.has(n), n);
});
test('one pull is one shot, it throws one case out and brings one round', () => {
  const r = run('shot');
  for (const name of ['fire', 'eject', 'round-chamber']) assert.equal(times(r, name).length, 1, name);
  assert.ok(!r.events.some(e => e.name === 'slide-stuck'));
  assert.equal(r.frames.at(-1).slide.x, 0);
});
test('after the last round the slide stays open, a full magazine and the thumb close it', () => {
  assert.equal(times(run('last'), 'slide-catch').length, 1);
  const r = run('reload');
  assert.equal(times(r, 'magazine-seat').length, 1);
  assert.equal(times(r, 'round-chamber').length, 1);
  assert.equal(r.frames.at(-1).slide.x, 0);
});
test('it shoots seven rounds from the magazine and one from the chamber', () => {
  const w = createPistol(spec, { random: () => 0.5 }).set({ rounds: 7, chamber: true });
  for (let i = 0; i < 10; i++) { w.pull(); w.update(0.15); w.free(); w.update(0.15); }
  assert.equal(w.state.shots, 8);
  assert.ok(w.state.stop.held);
});
test('the hammer falls with the shot and the slide cocks it again', () => {
  const turn = s => poseOf(spec, s).hammer.rot[0], w = createPistol(spec).set({ rounds: 5, chamber: true });
  w.update(0.001);
  const back = turn(w.state), seen = [];
  w.pull(4, 80);
  for (let i = 0; i < 300; i++) { w.update(0.001); seen.push(turn(w.state)); }
  assert.ok(back > 0.8);
  assert.ok(Math.min(...seen) < 0.1, 'fallen');
  assert.ok(Math.max(...seen) > back + 0.02, 'pushed a little further by the slide');
  assert.ok(Math.abs(seen.at(-1) - back) < 0.01, 'cocked again');
});

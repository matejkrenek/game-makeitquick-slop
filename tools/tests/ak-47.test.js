// Rules of the AK-47, run by `npm test`
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPistol, poseOf, record } from '../../engine/weapon/index.js';
import { mechanics as spec } from '../../weapons/ak-47/mechanics.js';
import { shooting } from '../../weapons/ak-47/shooting.js';

const run = id => record(spec, spec.demos.find(d => d.id === id));
const times = (r, name) => r.events.filter(e => e.name === name).map(e => e.t);
const nodes = new Set(JSON.parse(readFileSync(new URL('../../models/ak-47.gltf.json', import.meta.url))).nodes.map(n => n.name));

test('it moves only parts that the model has', () => {
  for (const { part } of spec.moves) assert.ok(nodes.has(part), part);
  for (let i = 1; i <= spec.magazine.rounds; i++) assert.ok(nodes.has(spec.magazine.round(i)));
  for (const n of [shooting.muzzle, shooting.port]) assert.ok(nodes.has(n), n);
});
test('one pull is one shot, on automatic it shoots about ten times a second until the finger is off', () => {
  assert.equal(times(run('shot'), 'fire').length, 1);
  const shots = times(run('burst'), 'fire'), gaps = shots.slice(1).map((t, i) => t - shots[i]);
  assert.ok(shots.length >= 5);
  for (const g of gaps) assert.ok(g > 0.09 && g < 0.11, g);
  assert.ok(shots.at(-1) < 0.58);
});
test('every shot throws one case out and brings one round', () => {
  const r = run('burst'), n = times(r, 'fire').length;
  assert.equal(times(r, 'eject').length, n);
  assert.equal(times(r, 'round-chamber').length, n);
  assert.ok(!r.events.some(e => e.name === 'slide-stuck'));
});
test('after the last round it closes and the next pull only clicks', () => {
  const r = run('last');
  assert.ok(!r.events.some(e => e.name === 'slide-catch'));
  assert.equal(times(r, 'dry-fire').length, 1);
  assert.equal(r.frames.at(-1).slide.x, 0);
});
test('it shoots the magazine empty', () => {
  const w = createPistol(spec, { random: () => 0.5 }).set({ rounds: 29, chamber: true, auto: true });
  w.pull();
  w.update(4);
  assert.equal(w.state.shots, 30);
});
test('the hammer stays down behind the closed bolt and falls with the shot', () => {
  const turn = s => poseOf(spec, s).hammer.rot[0], w = createPistol(spec).set({ rounds: 5, chamber: true });
  w.update(0.001);
  const down = turn(w.state);
  w.pull(10, 250); w.update(0.0385);
  assert.ok(turn(w.state) < down - 1, 'fallen');
  w.update(0.12);
  assert.ok(Math.abs(turn(w.state) - down) < 0.01, 'cocked again');
});

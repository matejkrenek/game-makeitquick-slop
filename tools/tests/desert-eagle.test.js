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

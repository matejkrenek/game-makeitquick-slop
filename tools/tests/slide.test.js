// The slide of the figure on its knees: legs go down one after the other, everything goes over smoothly and nothing is left of it afterwards
import test from 'node:test';
import assert from 'node:assert/strict';
import { slide } from '../../engine/3d/moves/slide.js';
import { clearPose, createPose } from '../../engine/3d/moves/pose.js';

const make = () => ({ dt: 1 / 60, time: 0, sides: [['R', 1], ['L', -1]], size: { hip: 0.94, upper: 0.434, lower: 0.442, ankle: 0.08 }, speed: 5.6, vx: 0, vz: -5.6, phase: 0.6 * 2 * Math.PI, spin: 0, slide: 0, pitch: 0, aim: 0, own: false, onward: false, hips: { x: 0, y: 0.94, z: 0 } });
// k(t) = how far the slide is, each(p, t) after every frame it takes part in
function run(b, seconds, k, each = () => {}, move = slide()) {
  let was = 0;
  for (let t = 0; t < seconds; t += b.dt) {
    b.time += b.dt; b.slide = k(t); b.hips.y = 0.94 - 0.7 * b.slide;
    const weight = move.weight(b), p = createPose();
    clearPose(p);
    if (weight) move.pose(p, b);
    each(p, t, weight, was); was = weight;
  }
  return move;
}
const there = t => Math.min(1, t / 0.3), back = t => t < 1 ? there(t) : Math.max(0, 1 - (t - 1) / 0.4);

test('nothing of it without a slide', () => run(make(), 1, () => 0, (p, t, weight) => assert.equal(weight, 0)));
test('the leg that is in the air goes down first, then both knees lie', () => {
  let ahead = false, last = null;
  run(make(), 1, there, p => { if (p.R.kneel > p.L.kneel + 0.1) ahead = true; assert.ok(p.L.kneel <= p.R.kneel + 1e-6); last = p; });
  assert.ok(ahead);
  assert.ok(last.R.kneel > 0.99 && last.L.kneel > 0.99 && last.R.down === 0 && last.pelvis.pitch > 0.7, JSON.stringify(last));
});
test('it goes over smoothly and ends', () => {
  let before = null, left = 1;
  const move = run(make(), 2.5, back, (p, t, weight) => {
    if (before) for (const part of ['pelvis', 'chest']) assert.ok(Math.abs(p[part].pitch - before[part].pitch) < 0.2, `${part} jumps at ${t}`);
    before = p; left = weight;
  });
  assert.equal(left, 0);
  assert.equal(move.weight(make()), 0);
});
test('the hips go where the slide goes, whoever turns the eyes, but only as far as the waist lets them', () => {
  const b = make();
  let yaw = 0;
  run(b, 1, t => { const turned = Math.max(0, Math.min(2, (t - 0.4) * 10)); b.spin = t > 0.4 && t < 0.6 ? 10 : 0; b.vx = 5.6 * Math.sin(turned); b.vz = -5.6 * Math.cos(turned); return there(t); }, p => { yaw = p.pelvis.yaw; });
  assert.ok(yaw < -1 && yaw > -1.25, `${yaw}`);
});
test('it is forgotten when the figure stands up elsewhere', () => {
  const move = run(make(), 0.6, there);
  move.clear();
  assert.equal(move.weight(make()), 0);
});
test('the feet wait until the hips are up, only the own legs of the player keep their times', () => {
  const kneels = own => { const b = { ...make(), own }, move = run(b, 1, there); let p; for (let i = 0; i < 40; i++) { b.slide = Math.max(0.3, b.slide - 0.03); b.hips.y = 0.2; const w = move.weight(b); p = createPose(); if (w) move.pose(p, b); } return p.L.kneel; };
  assert.ok(kneels(false) > 0.95, `${kneels(false)}`);
  assert.ok(kneels(true) < 0.05, `${kneels(true)}`);
});

// The opponent of a duel and its rounds, without a picture
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlow } from '../../engine/3d/flow.js';
import { LEVELS, clear, createBrain, round } from '../../duel/brain.js';
import { AFTER, FIRST_TO, READY, createMatch } from '../../duel/match.js';

const box = (x0, z0, x1, z1, high) => ({ min: { x: x0, y: 0, z: z0 }, max: { x: x1, y: high, z: z1 } });
const WALL = box(-3, -0.2, 3, 0.2, 3), LOW = box(-3, -0.2, 3, 0.2, 1);
// The same numbers every time
const dice = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;

// Runs the brain with a body that does at once what it wants. foe(t) = the other one
function run({ solids = [], me = {}, foe, seconds = 5, level = 'normal', seed = 7, rounds = 16 }) {
  const flow = createFlow({ min: [-10, -10], max: [10, 10], solids, radius: 0.36 }), brain = createBrain({ flow, solids, level, half: 9.5, random: dice(seed) });
  const body = { x: 0, z: 6, eye: 1.62, yaw: 0, pitch: 0, aim: 0, rounds, full: 15, busy: false, ...me }, shots = [], seen = [];
  for (let t = 0; t < seconds; t += 1 / 60) {
    const other = { eye: 1.62, chest: 1.25, down: false, ...foe(t) }, wish = brain.think(1 / 60, body, other), long = Math.max(1, Math.hypot(wish.x, wish.z)), v = wish.run ? 5.6 : wish.aim ? 1.2 : 2.3;
    const x = body.x + wish.x / long * v / 60, z = body.z + wish.z / long * v / 60;
    if (flow.free(x, z)) { body.x = x; body.z = z; }
    body.yaw = wish.yaw; body.pitch = wish.pitch; body.aim = Math.max(0, Math.min(1, body.aim + (wish.aim ? 4 : -4) / 60));
    assert.ok([body.x, body.z, body.yaw, body.pitch].every(Number.isFinite));
    if (wish.fire) { body.rounds--; const d = Math.hypot(other.x - body.x, other.z - body.z); shots.push({ t, off: Math.abs(round(Math.atan2(body.x - other.x, body.z - other.z) - body.yaw)) * d }); }
    seen.push({ t, ...wish, x: body.x, z: body.z });
  }
  return { body, shots, seen };
}
const there = () => ({ x: 0, z: -3 });

test('A wall hides, a low one does not hide the head', () => {
  assert.equal(clear([0, 1.6, 5], [0, 1.6, -5], [WALL]), false);
  assert.equal(clear([5, 1.6, 5], [5, 1.6, -5], [WALL]), true);
  assert.equal(clear([0, 1.6, 5], [0, 1.6, -5], [LOW]), true);
  assert.equal(clear([0, 1.6, 5], [0, 0.9, -1], [LOW]), false);
});

test('It shoots only after the time to react, and better ones sooner and closer', () => {
  const mean = list => list.reduce((a, b) => a + b, 0) / list.length, first = {}, off = {};
  for (const level in LEVELS) {
    const all = [1, 2, 3, 4, 5, 6].map(seed => run({ foe: there, level, seed: seed * 101, seconds: 7 }));
    for (const r of all) { assert.ok(r.shots.length > 1, `${level} shoots`); assert.ok(r.shots[0].t + 1 / 30 >= LEVELS[level].react, level); }
    first[level] = mean(all.map(r => r.shots[0].t)); off[level] = mean(all.flatMap(r => r.shots.map(s => s.off)));
  }
  assert.ok(first.hard < first.normal && first.normal < first.easy, JSON.stringify(first));
  assert.ok(off.hard < off.normal && off.normal < off.easy, JSON.stringify(off));
});

test('It does not know about somebody behind a wall and never shoots there', () => {
  const { shots, seen } = run({ solids: [WALL], me: { z: 3 }, foe: () => ({ x: 0, z: -1.5 }), seconds: 0.5 });
  assert.equal(shots.length, 0);
  assert.ok(seen.every(w => !w.aim));
});

test('It looks for somebody who stands still until it finds them', () => {
  for (const seed of [3, 40, 500]) assert.ok(run({ solids: [WALL], me: { z: 5 }, foe: () => ({ x: 0, z: -6 }), seconds: 40, seed }).shots.length > 0);
});

test('With an empty weapon it goes out of sight and loads', () => {
  const { shots, seen, body } = run({ solids: [WALL], me: { x: 4.5, z: 2, rounds: 0 }, foe: () => ({ x: 4.5, z: -5 }), seconds: 3, rounds: 0 });
  assert.equal(shots.length, 0);
  assert.ok(seen.some(w => w.load));
  assert.equal(clear([4.5, 1.6, -5], [body.x, 1.2, body.z], [WALL]), false);
});

test('Rounds: nobody is hurt before and after them, the first with enough wins', () => {
  const heard = [], match = createMatch({ onRound: n => heard.push(n), onEnd: won => heard.push(won) });
  match.start();
  assert.equal(match.won('me'), false);
  for (let i = 0; i < FIRST_TO; i++) {
    match.update(READY + 0.01);
    assert.equal(match.phase, 'fight');
    assert.equal(match.won('foe'), true);
    assert.equal(match.won('me'), false);
    match.update(AFTER + 0.01);
  }
  assert.deepEqual([match.me, match.foe, match.phase], [0, FIRST_TO, 'done']);
  assert.deepEqual(heard, [1, 2, 3, 4, 5, false]);
});

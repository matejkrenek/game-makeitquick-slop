// The tutorial: its lessons go one after another, and its yard lets the body of the engine do each of them where it is taught
import test from 'node:test';
import assert from 'node:assert/strict';
import { DT, onMap } from './lines.js';
import { LESSONS, createCourse } from '../../tutorial/lessons.js';
import { CLIMBS, EDGES, GATES, LANES, PAPERS, START, THINGS, X, Z } from '../../tutorial/plan.js';
import { FIRST } from '../../ui/keys.js';
import { isNew, known } from '../../tutorial/first.js';

const lesson = id => LESSONS.find(l => l.id === id);

test('Only what the lesson is about counts, and each one leads to the next', () => {
  const done = [], course = createCourse({ onDone: ({ id }, last) => done.push([id, last]) });
  course.tell('slide'); course.tell('walk', 50);
  assert.equal(course.at, 0);
  for (const { id, by, need } of LESSONS) { assert.equal(course.now.id, id); course.tell(by.at(-1), need); }
  assert.deepEqual(done.map(d => d[0]), LESSONS.map(l => l.id));
  assert.deepEqual(done.filter(d => d[1]).length, 1);
  assert.equal(course.now, null);
  course.tell('slide'); course.skip();
  assert.equal(done.length, LESSONS.length);
  course.again();
  assert.equal(course.now.id, 'look');
});
test('What is counted needs all of it, and every lesson can be skipped', () => {
  const course = createCourse();
  for (const _ of LESSONS) course.skip();
  assert.equal(course.now, null);
  course.again();
  while (course.now.id !== 'jump') course.skip();
  course.tell('jump');
  assert.equal(course.got, 1); assert.equal(course.now.id, 'jump');
  course.tell('jump');
  assert.equal(course.now.id, 'vault');
});
test('Every key of a lesson is an action of the player', () => {
  for (const { id, keys } of LESSONS) for (const key of keys) assert.ok(!key.startsWith('@') || FIRST[key.slice(1)], `${id}: ${key}`);
});
test('Every gate waits for a lesson, they stand in the order of the lessons', () => {
  const order = GATES.map(g => LESSONS.findIndex(l => l.id === g.after));
  assert.ok(!order.includes(-1));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  for (const g of GATES) assert.ok(g.max[1] > CLIMBS + 0.4);
});


// ---- The yard, gone through by the body of the engine
const { createPerson } = await import('../../engine/3d/person.js');
function player(id) {
  const [x, z, yaw] = lesson(id).at, p = createPerson({ eye: 1.62, low: 1.06, speed: 2.3, runSpeed: 5.6, leap: 2.9, x, z, yaw, climbs: { highest: CLIMBS, within: { min: [-X, -Z], max: [X, Z] } } }), gates = new Map(), done = [];
  for (const { min, max } of [...THINGS, ...EDGES]) p.solid({ min, max });
  for (const g of GATES) gates.set(g.after, p.solid({ min: g.min, max: g.max }));
  const open = after => { const wall = gates.get(after); wall.min.y = -101; wall.max.y = -100; };
  for (const g of GATES) if (LESSONS.findIndex(l => l.id === g.after) < LESSONS.findIndex(l => l.id === id)) open(g.after);
  p.onSlide = () => done.push('slide'); p.onVault = plan => done.push(plan.climb ? 'climb' : 'vault'); p.onWallRun = () => done.push('wallrun'); p.onStunt = ({ kind }) => done.push(kind.of);
  const go = (seconds, { x = 0, hurry = true, till = () => false } = {}) => { for (let t = 0; t < seconds && !till(); t += DT) p.update(DT, { x, y: -1 }, false, hurry); };
  p.update(0.2);
  return { p, open, done, go };
}
const lane = (p, i) => Math.abs(p.position.x - LANES[i]) < 3;

test('Whoever skips a lesson lands on free ground before what comes next', () => {
  for (const { id } of LESSONS) {
    const { p } = player(id);
    assert.ok(p.position.y < 0.01, id);
    for (const w of p.walls) if (w.max.y > 0) assert.ok(p.position.x < w.min.x - 0.4 || p.position.x > w.max.x + 0.4 || p.position.z < w.min.z - 0.4 || p.position.z > w.max.z + 0.4, id);
  }
  assert.deepEqual(lesson('look').at.slice(0, 2), START);
});
test('A gate stops everybody, also in a sprint with a jump, and lets them go once it is open', () => {
  const { p, open, go } = player('run');
  let jumps = 0;
  go(5, { till: () => { if (p.position.z < 0.5 && jumps++ % 20 === 0) p.jump(); return false; } });
  assert.ok(p.position.z > -1 && p.position.y < 1.5, `${p.position.z} ${p.position.y}`);
  open('jump'); go(1.5);
  assert.ok(p.position.z < -2);
});
test('The low wall is vaulted out of a sprint', () => {
  const { p, done, go } = player('vault');
  go(3, { till: () => p.position.z < -4.8 }); p.jump(); go(1.2);
  assert.ok(done.includes('vault') && p.position.z < -7 && p.position.y < 0.1, `${done} ${p.position.z}`);
});
test('The high block is climbed, and there is a way down behind it', () => {
  const { p, open, done, go } = player('climb');
  go(3, { hurry: false, till: () => p.position.z > -9.6 }); p.jump(); go(1.8, { hurry: false });
  assert.ok(done.includes('climb') && p.position.y > 1.9, `${done} ${p.position.y}`);
  open('climb'); go(3, { hurry: false });
  assert.ok(p.position.y < 0.1 && p.position.z > -5 && lane(p, 1));
});
test('Under the roof only in a crouch, under the bar only in a slide or a crouch', () => {
  const { p, open, go } = player('crouch');
  go(3, { hurry: false });
  assert.ok(p.position.z < -0.9, `${p.position.z}`);
  p.crouching = true; go(4, { hurry: false });
  assert.ok(p.position.z > 0.9, `${p.position.z}`);
  open('crouch');
  const { p: q, open: free, done, go: run } = player('slide');
  run(3, { till: () => q.position.z > 7 }); q.duck(); free('slide'); run(1.4);
  assert.ok(done.includes('slide') && q.position.z > 9.4, `${done} ${q.position.z}`);
});
test('A run along the wall of the last lane begins at once, on both of its sides', () => {
  for (const side of [-1, 1]) {
    const { p, done, go } = player('wallrun');
    p.position.x = LANES[2] + side * 2.1;
    go(2, { x: 0, till: () => p.position.z < 0.5 }); p.yaw = -side * 0.35; go(0.12); p.jump(); go(0.8);
    assert.ok(done.includes('wallrun'), `${side}: ${done} ${p.position.x} ${p.position.z}`);
  }
});
test('The papers hang over the last lane, behind the table', () => { for (const [x, , z] of PAPERS) assert.ok(Math.abs(x - LANES[2]) < 2.6 && z < -12 && z > -Z); });

// ---- When it is offered
const store = (all = {}) => ({ getItem: key => all[key] ?? null, setItem(key, value) { all[key] = value; } });
test('It is offered once and only to somebody who has not played yet', () => {
  const fresh = store();
  assert.equal(isNew(fresh), true);
  known(fresh);
  assert.equal(isNew(fresh), false);
  for (const key of ['collection', 'settings', 'achievements', 'loadout', 'zombies-points']) assert.equal(isNew(store({ [key]: '{}' })), false, key);
  assert.equal(isNew({ getItem() { throw new Error('no storage'); } }), false);
});

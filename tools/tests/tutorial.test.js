// The tutorial: its lessons go one after another, and its yard lets the body of the engine do each of them where it is taught
import test from 'node:test';
import assert from 'node:assert/strict';
import { DT, onMap } from './lines.js';
import { LESSONS, createCourse } from '../../tutorial/lessons.js';
import { STRIKES } from '../../arena/strikes.js';
import { whomStrikes } from '../../engine/3d/strikes.js';
import { BAGS, CLIMBS, EDGES, GATES, LANES, PAPERS, START, THINGS, X, Z } from '../../tutorial/plan.js';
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
  go(5, { till: () => { if (p.position.z < 6 && jumps++ % 20 === 0) p.jump(); return false; } });
  assert.ok(p.position.z > 4 && p.position.y < 1.5, `${p.position.z} ${p.position.y}`);
  open('run'); go(1.5);
  assert.ok(p.position.z < 3.4);
});
test('No gate is got over from the walls or from what stands before it', () => {
  for (const id of ['flip', 'walljump', 'wallrun', 'wallvault', 'climb']) for (const turn of [-1.2, -0.5, 0, 0.5, 1.2]) for (const every of [9, 23, 40]) {
    const { p, go } = player(id), gate = GATES.find(g => g.after === id), way = gate.lane % 2 ? 1 : -1;
    let n = 0, high = 0;
    go(9, { till: () => { n++; if (n % every === 0 && !p.wallJump()) p.jump(); p.yaw = lesson(id).at[2] + turn * Math.sin(n / 50); high = Math.max(high, p.position.y); return false; } });
    // Back into the lanes before one may go
    const { x, z } = p.position, back = x < LANES[gate.lane] - 3;
    assert.ok(back || lane(p, gate.lane) && (gate.min[2] - z) * way > 0, `${id} ${turn} ${every}: ${x} ${high} ${z}`);
  }
});
test('The low wall is vaulted out of a sprint', () => {
  const { p, done, go } = player('vault');
  go(3, { till: () => p.position.z < -7 }); p.jump(); go(1.2);
  assert.ok(done.includes('vault') && p.position.z < -9 && p.position.y < 0.1, `${done} ${p.position.z}`);
});
test('The high block is climbed, and there is a way down behind it', () => {
  const { p, open, done, go } = player('climb');
  go(4, { hurry: false, till: () => p.position.z > -13.2 }); p.jump(); go(1.8, { hurry: false });
  assert.ok(done.includes('climb') && p.position.y > 1.9, `${done} ${p.position.y}`);
  open('climb'); go(3, { hurry: false });
  assert.ok(p.position.y < 0.1 && p.position.z > -9 && lane(p, 1));
});
test('Under the first roof only in a crouch, under the lowest one only on the belly, and there one can lie down and get up again', () => {
  const { p, open, go } = player('crouch');
  go(3, { hurry: false });
  assert.ok(p.position.z < -3.4, `${p.position.z}`);
  p.crouching = true; go(4, { hurry: false });
  assert.ok(p.position.z > -1.6, `${p.position.z}`);
  open('crouch');
  const { p: q, open: free, go: on } = player('lie');
  q.crouching = true; on(3, { hurry: false });
  assert.ok(q.position.z < 3.6, `${q.position.z}`);
  q.lie(); on(5, { hurry: false });
  assert.ok(q.lying && q.position.z > 5.3, `${q.position.z}`);
  q.lie(); on(1.2, { hurry: false });
  assert.ok(!q.lying && q.position.z < 7);
  free('lie'); on(1);
  assert.ok(q.position.z > 7.2);
});
test('Under the bar only in a slide', () => {
  const { p, open, done, go } = player('slide');
  go(3, { till: () => p.position.z > 10 }); p.duck(); open('slide'); go(1.4);
  assert.ok(done.includes('slide') && p.position.z > 13, `${done} ${p.position.z}`);
});
test('The yellow wall in the way gives a jump off it, and leaves room to go around', () => {
  const { p, open, done, go } = player('walljump');
  go(3, { till: () => p.position.z < -7 }); p.jump(); go(0.2); p.wallJump(); go(0.5);
  assert.ok(done.includes('wall') && !done.includes('climb'), `${done}`);
  const { p: q, open: free, go: on } = player('walljump');
  free('walljump'); q.position.x = LANES[2] + 2.1; on(4, { till: () => q.position.z < -14 });
  assert.ok(q.position.z < -14, `${q.position.z}`);
});
test('A run along the yellow walls begins at once, on both sides, and in the second part it goes over the block', () => {
  for (const id of ['wallrun', 'wallvault']) for (const side of [-1, 1]) {
    const { p, done, go } = player(id);
    p.position.x = LANES[3] + side * 2.1;
    go(2, { till: () => p.position.z > (id === 'wallrun' ? -14 : 0) }); p.yaw = Math.PI + side * 0.35; go(0.12); p.jump();
    go(0.4); p.yaw = Math.PI + side * 0.05;
    assert.ok(done.includes('wallrun'), `${id} ${side}: ${done} ${p.position.x} ${p.position.z}`);
    if (id === 'wallrun') continue;
    go(1, { till: () => p.position.z > 5.05 });
    const ran = !!p.wallrun; p.jump();
    assert.ok(ran && p.vault, `${side}: ${done} ${p.position.y} ${p.position.z}`);
    go(1.5); assert.ok(p.position.z > 7, `${p.position.z}`);
  }
});
test('From the start of their lessons one comes to the bags, and they can be struck', () => {
  for (const [id, [x, z], kind] of [['kick', BAGS[0], 'kick-front'], ['push', BAGS[1], 'shove-palm']]) {
    const { p, go } = player(id);
    assert.ok(STRIKES[kind], kind);
    go(2, { hurry: false, till: () => p.position.z < z + 1 });
    const one = { position: { x, y: 0, z }, parts: { head: { x, y: 1.6, z }, chest: { x, y: 1.25, z }, pelvis: { x, y: 1, z } } };
    assert.equal(whomStrikes({ position: p.position, yaw: p.yaw }, STRIKES[kind].reach ?? { far: 1.4, high: 1.2 }, [one]).length, 1, id);
  }
});
test('The papers hang over the last lane, behind the table', () => { for (const [x, , z] of PAPERS) assert.ok(Math.abs(x - LANES[4]) < 2.6 && z < -12 && z > -Z); });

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

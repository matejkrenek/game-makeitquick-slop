// The opponent of a duel and its rounds, without a picture
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createAims } from '../../duel/aims.js';
import { createFlow } from '../../engine/3d/flow.js';
import { LEVELS, clear, createBrain, round } from '../../duel/brain.js';
import { createGround } from '../../duel/ground.js';
import { MAPS, pictureOf } from '../../duel/maps/list.js';
import { FINISH, KILL } from '../../arena/combo.js';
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

// The same with a body that has weight and can slide: the one of the engine
function slides({ level, foe, solids = [], seconds = 60, seed = 7, rounds = 16 }) {
  const flow = createFlow({ min: [-10, -10], max: [10, 10], solids, radius: 0.36 }), brain = createBrain({ flow, solids, level, half: 9.5, random: dice(seed) }), body = { x: 0, z: 6, vx: 0, vz: 0, yaw: 0, pitch: 0, aim: 0, sliding: false }, list = [];
  for (let t = 0; t < seconds; t += 1 / 60) {
    const speed = Math.hypot(body.vx, body.vz), wish = brain.think(1 / 60, { x: body.x, z: body.z, eye: body.sliding ? 0.8 : 1.62, yaw: body.yaw, pitch: body.pitch, aim: body.aim, rounds, full: 16, busy: false, speed, sliding: body.sliding }, { eye: 1.62, chest: 1.25, down: false, ...foe(t) });
    if (wish.slide) {
      assert.ok(!body.sliding && speed > 4.3, 'only out of a run');
      assert.ok(-(body.vx * Math.sin(body.yaw) + body.vz * Math.cos(body.yaw)) > speed * 0.5, 'and forwards, otherwise the body does not do it');
      body.sliding = true; list.push({ t, x: body.x, z: body.z });
    }
    if (body.sliding) { const k = Math.max(0, 1 - 5 / 60 / speed); body.vx *= k; body.vz *= k; if (speed < 1.8) { body.sliding = false; Object.assign(list.at(-1), { toX: body.x, toZ: body.z }); } }
    else { const long = Math.max(1, Math.hypot(wish.x, wish.z)), v = wish.run ? 5.6 : wish.aim ? 1.2 : 2.3, q = 1 - Math.exp(-9 / 60); body.vx += (wish.x / long * v - body.vx) * q; body.vz += (wish.z / long * v - body.vz) * q; }
    const x = body.x + body.vx / 60, z = body.z + body.vz / 60;
    if (flow.free(x, z)) { body.x = x; body.z = z; } else body.vx = body.vz = 0;
    body.yaw = wish.yaw; body.pitch = wish.pitch; body.aim = Math.max(0, Math.min(1, body.aim + (wish.aim ? 4 : -4) / 60));
    if (body.sliding && wish.aim) list.aimed = true;
  }
  return list;
}

test('In a fight it slides past the other one, better ones more often, and aims meanwhile', () => {
  const many = {};
  for (const level in LEVELS) {
    many[level] = 0;
    for (const seed of [11, 222, 3333, 44444]) {
      const list = slides({ level, foe: there, seed });
      many[level] += list.length;
      if (list.length) assert.ok(list.aimed);
      for (const { toX, toZ } of list) if (toX !== undefined) assert.ok(Math.hypot(toX, toZ + 3) > 1, 'not into them');
    }
  }
  assert.ok(many.easy < many.normal && many.normal < many.hard, JSON.stringify(many));
});

test('Rounds: nobody is hurt before and after them, the first with enough points', () => {
  const heard = [], match = createMatch({ onRound: n => heard.push(n), onEnd: won => heard.push(won) });
  match.start();
  assert.equal(match.won('me'), false);
  const rounds = Math.ceil(FIRST_TO / KILL);
  for (let i = 0; i < rounds; i++) {
    match.update(READY + 0.01);
    assert.equal(match.phase, 'fight');
    assert.equal(match.won('foe'), true);
    assert.equal(match.won('me'), false);
    match.update(AFTER + 0.01);
  }
  assert.deepEqual([match.me, match.foe, match.phase], [0, rounds * KILL, 'done']);
  assert.deepEqual(heard, [...Array.from({ length: rounds }, (_, i) => i + 1), false]);
});
test('Rounds: the next one waits while the end is shown once more, who follows waits for the host', () => {
  let shows = true, ended = 0;
  const match = createMatch({ onFallen: () => shows, onEnd: () => ended++ });
  match.start(); match.update(READY + 0.01); match.go(); assert.equal(match.phase, 'fight');
  match.won('me'); match.update(AFTER + 0.01); match.update(60);
  assert.deepEqual([match.phase, match.round], ['replay', 1]);
  match.go(); assert.deepEqual([match.phase, match.round], ['ready', 2]);
  match.follows = true; match.update(READY + 0.01); match.fell(200, 0); match.update(AFTER + 0.01); match.go();
  assert.deepEqual([match.phase, match.round], ['replay', 2]);
  match.take(3, 200, 0); assert.equal(match.phase, 'ready');
  match.follows = shows = false; match.update(READY + 0.01); match.me = FIRST_TO; match.won('me'); match.update(AFTER + 0.01);
  assert.deepEqual([match.phase, ended], ['done', 1]);
});
test('Points: a combo multiplies a kill, so fewer kills may win, but none never do', () => {
  const match = createMatch(), next = (...how) => { match.update(READY + 0.01); match.won(...how); };
  match.start();
  for (const _ of [1, 2, 3]) { next('foe'); match.update(AFTER + 0.01); }
  next('me', { times: 4, ago: 2.5, moves: ['slide', 'frontflip'] });
  assert.deepEqual([match.me, match.foe, match.kills], [4 * KILL, 3 * KILL, { me: 1, foe: 3, rival: 0, third: 0, fourth: 0 }]);
  assert.deepEqual(match.last, { who: 'me', points: 4 * KILL, by: '', times: 4, ago: 2.5, moves: ['slide', 'frontflip'] });
  match.update(AFTER + 0.01);
  assert.equal(match.last, null);
  next('foe', undefined, 'head');
  assert.equal(match.last.points, Math.round(KILL * FINISH.head.times)); assert.equal(match.last.by, 'head');
});

// A room 20 x 14 m with a wall in the middle and a closed cupboard in a corner
const ROOM = [box(-10.5, -7.5, 10.5, -7, 3), box(-10.5, 7, 10.5, 7.5, 3), box(-10.5, -7.5, -10, 7.5, 3), box(10, -7.5, 10.5, 7.5, 3), box(-0.2, -5, 0.2, 5, 3), box(6, 3.8, 10, 4, 3), box(6, 3.8, 6.2, 7, 3)];
const AREA = { min: [-10, -7], max: [10, 7] };

test('A map: rounds begin apart, unseen and where one can walk to', () => {
  const ground = createGround({ area: AREA, start: [-5, 0], solids: ROOM, random: dice() });
  assert.deepEqual(ground.problems(), []);
  assert.ok(ground.spots.length > 30 && ground.spots.every(([x, z]) => !(x > 6 && z > 4)), 'nothing in the cupboard');
  for (let i = 0; i < 50; i++) {
    const [a, b] = ground.pair();
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 13);
    assert.equal(clear([a.x, 1.6, a.z], [b.x, 1.6, b.z], ROOM), false);
    assert.ok(Math.abs(round(Math.atan2(a.x, a.z) - a.yaw)) < 1e-9, 'it looks to the middle');
  }
});

test('A map: three begin apart too, and nobody sees another', () => {
  const walls = [...ROOM, box(-7, -0.2, -2.5, 0.2, 3), box(2.5, -0.2, 7, 0.2, 3), box(-7, -4, -6.8, 0, 3), box(6.8, 0, 7, 3, 3)], ground = createGround({ area: AREA, start: [-5, 2], solids: walls, random: dice() });
  for (let i = 0; i < 20; i++) {
    const all = ground.several(3);
    assert.equal(all.length, 3);
    for (const [a, b] of [[0, 1], [1, 2], [0, 2]].map(l => l.map(n => all[n]))) {
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 13 * 0.5 - 1e-6);
      assert.ok(!clear([a.x, 1.6, a.z], [b.x, 1.6, b.z], ground.sight));
    }
  }
});
test('Three: a kill pays at once, the round goes on until one is left, and who leads alone wins', () => {
  const ends = [], match = createMatch({ onEnd: won => ends.push(won) }), to = () => match.update(READY + 0.01), after = () => match.update(AFTER + 0.01);
  match.to = 2 * KILL;
  match.start(); to();
  assert.equal(match.won('rival', undefined, '', true), true);
  assert.deepEqual([match.phase, match.rival], ['fight', KILL]);
  match.won('me'); after(); to();
  assert.deepEqual([match.round, match.phase, match.first], [2, 'fight', null]);
  match.won('me', undefined, '', true); match.won('rival'); after();   // both have enough: one more round
  assert.deepEqual([match.round, ends.length], [3, 0]);
  to(); match.won(null, undefined, '', true);   // an own bullet pays nobody
  assert.deepEqual([match.me, match.foe, match.rival, match.last.points], [2 * KILL, 0, 2 * KILL, 0]);
  match.leave(); match.update(0.01); to();
  assert.equal(match.round, 4);
  match.won('foe', undefined, '', true); match.won('rival'); after();
  assert.deepEqual([match.phase, match.first, ends.join()], ['done', 'rival', 'false']);
  assert.deepEqual(match.kills, { me: 2, foe: 1, rival: 3, third: 0, fourth: 0 });
});
test('A map: four and five begin at different places, on a small map too', () => {
  const ground = createGround({ area: AREA, start: [-5, 2], solids: [...ROOM, box(-7, -0.2, -2.5, 0.2, 3), box(2.5, -0.2, 7, 0.2, 3)], random: dice() });
  for (const n of [4, 5]) for (let i = 0; i < 10; i++) {
    const all = ground.several(n);
    assert.equal(all.length, n);
    for (const [k, a] of all.entries()) for (const b of all.slice(k + 1)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 3, `${n}: ${Math.hypot(a.x - b.x, a.z - b.z)}`);
  }
});
test('Five: the round goes on until one is left and the fifth can win too', () => {
  const ends = [], match = createMatch({ onEnd: won => ends.push(won) });
  match.to = 3 * KILL;
  match.start(); match.update(READY + 0.01);
  for (const [whom, goesOn] of [['foe', true], ['rival', true], ['third', false]]) match.won('fourth', undefined, '', goesOn, 'fourth', whom);
  match.update(AFTER + 0.01);
  assert.deepEqual([match.phase, match.first, match.fourth, match.kills.fourth, match.men.third.deaths, ends.join()], ['done', 'fourth', 3 * KILL, 3, 1, 'false']);
  match.start(); assert.equal(match.fourth, 0);
});
test('A map: two teams begin apart, each together', () => {
  const walls = [...ROOM, box(-7, -0.2, -2.5, 0.2, 3), box(2.5, -0.2, 7, 0.2, 3), box(-7, -4, -6.8, 0, 3), box(6.8, 0, 7, 3, 3)], ground = createGround({ area: AREA, start: [-5, 2], solids: walls, random: dice() });
  for (let i = 0; i < 20; i++) {
    const [mine, his, theirs, mates] = ground.teams(), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    for (const [a, b] of [[mine, mates], [his, theirs]]) assert.ok(far(a, b) > 1 && far(a, b) < 5, `${far(a, b)}`);
    for (const a of [mine, mates]) for (const b of [his, theirs]) assert.ok(!clear([a.x, 1.6, a.z], [b.x, 1.6, b.z], ground.sight));
  }
});
test('Teams: a side gets the points and it is known who of it did it', () => {
  const match = createMatch();
  match.start(); match.update(READY + 0.01);
  match.won('me', undefined, '', true, 'mate');
  assert.deepEqual([match.phase, match.me, match.last.who, match.kills.me], ['fight', KILL, 'mate', 1]);
  match.won('foe', undefined, '', false, 'rival');
  assert.deepEqual([match.phase, match.foe, match.last.who], ['fallen', KILL, 'rival']);
});
test('Three: it fights the nearest one it sees, and does not turn all the time', () => {
  const me = { x: 0, z: 0, eye: 1.6, yaw: 0 }, one = (x, z) => ({ x, z, eye: 1.6, chest: 1.2, down: false }), a = one(0, -8), b = one(3, -7), behind = one(0, 5), aims = createAims([], dice()), run = (list, s = 2) => { let now; for (let t = 0; t < s; t += 1 / 60) now = aims.pick(1 / 60, me, list); return now; };
  assert.equal(run([behind, a]), a);
  assert.equal(run([a, b]), a, 'a little nearer is not enough');
  b.x = 1; b.z = -3;
  assert.equal(run([a, b]), b);
  b.down = true;
  assert.equal(run([a, b], 0.02), a);
  a.down = true;
  assert.equal(run([a, b]), null);
  const walled = createAims([box(-3, -4.2, 3, -4, 3)], dice()), c = one(6, -6);
  a.down = false;
  let now; for (let i = 0; i < 200; i++) now = walled.pick(1 / 60, me, [a, c]);
  assert.equal(now, c, 'nobody behind a wall while it sees another one');
});
test('A map: what is wrong is said', () => {
  const said = o => createGround({ area: AREA, start: [-5, 0], solids: ROOM, random: dice(), ...o }).problems().join('; ');
  assert.match(said({ solids: ROOM.slice(1) }), /not closed/);
  assert.match(said({ solids: ROOM.filter((_, i) => i !== 4) }), /do not see each other/);
  assert.match(said({ start: [0, 0] }), /start/);
  assert.match(said({ spawns: [[-8, 0], [8, 0], [8, 6]] }), /1 of the spawns/);
  // Branches hide, nobody stops at them
  const tree = createGround({ area: AREA, start: [-5, 0], solids: ROOM.filter((_, i) => i !== 4), veils: [box(-0.5, -5, 0.5, 5, 3)], random: dice() });
  assert.deepEqual(tree.problems(), []);
  assert.ok(tree.flow.free(0, 0));
});

test('Every map of the menu has its file and its picture', () => {
  for (const [id, { name, load }] of Object.entries(MAPS)) {
    const file = String(load).match(/import\('(.+?)'\)/)?.[1];
    assert.ok(name && file && existsSync(new URL('../../duel/maps/' + file, import.meta.url)), id);
    assert.ok(existsSync(new URL(pictureOf(id))), `${id}: node tools/ui/maps.mjs ${id}`);
    for (const file of [id, id + '-soft']) assert.ok(existsSync(new URL(`../../duel/maps/pictures/big/${file}.webp`, import.meta.url)), `${id}: node tools/ui/covers.mjs ${id}`);
  }
});

// The film at the end of a zombie game: which moments are kept and what is shown (arena/moments.js), and how a recording puts them aside while it goes on (3d/replay.js of the engine)
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createReplay } from '../../engine/3d/replay.js';
import { BEFORE, DIES, FELL, cutsOf, lengthOf, paceAt } from '../../arena/cuts.js';
import { MOST, createMoments, scenesOf } from '../../arena/moments.js';

const play = kills => { const kept = new Set(), m = createMoments({ keep: it => kept.add(it), free: it => kept.delete(it) }); for (const [t, points] of kills) { m.update(t); m.add({ t, points }); } m.end(); return { m, kept }; };

test('kills right after each other are one moment and worth more than the same ones alone', () => {
  const { m } = play([[1, 50], [1.5, 50], [2, 50], [10, 50], [20, 50]]);
  assert.equal(m.best.length, MOST);
  assert.equal(m.best[0].kills.length, 3); assert.equal(m.best[0].from, 1); assert.equal(m.best[0].t, 2);
  assert.ok(m.best[0].score > 150);
});
test('only the best stay, the others are free again', () => {
  const { m, kept } = play([[1, 50], [10, 60], [20, 500], [30, 40], [40, 300]]);
  assert.deepEqual(m.best.map(b => b.points).sort((a, b) => a - b), [300, 500]);
  assert.deepEqual([...kept].sort((a, b) => a.t - b.t), [...m.best].sort((a, b) => a.t - b.t));
  m.reset(); assert.equal(kept.size, 0);
});
test('a moment is no longer than a few seconds', () => { const { m } = play(Array.from({ length: 20 }, (_, i) => [i, 10])); for (const b of m.best) assert.ok(b.t - b.from <= 3.2); });
test('the film goes in the order of time, alone it has two moments and the fall, with others one and all falls', () => {
  const best = [{ who: 'me', t: 50, from: 49, score: 5 }, { who: 'me', t: 20, from: 19, score: 9 }], fall = (who, t) => ({ kind: 'fall', who, t });
  assert.deepEqual(scenesOf(best, [fall('me', 60)]).map(s => s.t), [20, 50, 60]);
  assert.deepEqual(scenesOf(best, [fall('me', 60), fall(1, 55)], true).map(s => [s.t, !!s.short]), [[20, true], [55, true], [60, false]]);
  assert.deepEqual(scenesOf(best, [fall('me', 50 + BEFORE / 2)]).map(s => s.t), [20, 50 + BEFORE / 2]);   // it is in the fall already
  assert.deepEqual(scenesOf([], []), []);
  // Everybody has a moment, also who did less than the best of others
  assert.deepEqual(scenesOf([...best, { who: 1, t: 30, from: 29, score: 2 }], [fall('me', 60), fall(1, 55)], true).map(s => [s.who, s.t]), [['me', 20], [1, 30], [1, 55], ['me', 60]]);
});
test('views follow one another without a gap, a kill is seen through the eyes and with the bullet, a fall from the ground', () => {
  const best = { kind: 'best', t: 20, from: 18.5, kills: [18.5, 19.2, 20], bullet: true }, fall = { kind: 'fall', t: 20 };
  const views = (scene, since = 10) => { const cuts = cutsOf(scene, since, 20 + (scene.kind === 'fall' ? FELL : DIES)); cuts.forEach((c, i) => { assert.ok(c.to > c.from); if (i) assert.ok(Math.abs(c.from - cuts[i - 1].to) < 1e-9); for (let t = c.from; t < c.to; t += 0.002) assert.ok(paceAt(c, t) > 0.02 && paceAt(c, t) <= 1); }); return cuts.map(c => c.view).join(); };
  assert.equal(views(best), 'low,eyes,bullet,fall'); assert.equal(views({ ...best, short: true }), 'eyes,bullet,fall');
  assert.equal(views({ ...best, eyes: false, bullet: false }), 'low,fall');
  assert.equal(views(fall), 'eyes,them,eyes,down,above'); assert.equal(views({ ...fall, short: true }), 'eyes,them,eyes,down');
  assert.equal(views(fall, 19.9), 'eyes,down,above');   // somebody fell as soon as the game began
  const s = (scene, until) => lengthOf(cutsOf(scene, 10, until));
  assert.ok(s(best, 20 + DIES) < 11 && s({ ...best, short: true }, 20 + DIES) < 9 && s(fall, 20 + FELL) < 10.5 && s({ ...fall, short: true }, 20 + FELL) < 5.5, [s(best, 20 + DIES), s({ ...best, short: true }, 20 + DIES), s(fall, 20 + FELL), s({ ...fall, short: true }, 20 + FELL)].join());
  const eyes = cutsOf(best, 10, 21)[1]; assert.ok(paceAt(eyes, 19.2) < 0.35 && paceAt(eyes, 18.9) > 0.55);   // time is slow at every kill
});

function world(options) {
  const thing = new THREE.Object3D(), points = { chest: new THREE.Vector3(), head: new THREE.Vector3() }, camera = new THREE.PerspectiveCamera(), drawn = { v: 0 };
  const extra = { take: into => { into ??= {}; into.v = drawn.v; return into; }, copy: a => ({ ...a }), show(a, b, k) { drawn.v = a.v + (b.v - a.v) * k; } };
  const replay = createReplay({ fighters: { me: { person: { heldCamera: camera, see: () => ({ scoped: 0, glass: null }) }, figure: { one: { parts: points }, body: { root: new THREE.Group() } } } }, roots: () => [thing], extras: [extra], ...options });
  const go = n => { for (let i = 0; i < n; i++) { replay.record(1 / 60); thing.position.x = drawn.v = replay.time + 1 / 60; } };
  return { thing, drawn, replay, go };
}
test('a clip is put aside while the recording goes on, and outlives it', () => {
  const { thing, drawn, replay, go } = world({ seconds: 3 }), heard = [], it = { say: t => heard.push(t) };
  replay.tap(it, 'say');
  go(120); it.say('in'); const clip = replay.keep(1.5, 2.5, { every: 2 });
  assert.equal(clip.done, false);
  go(60); assert.equal(clip.done, true); it.say('out'); go(600);
  const x = thing.position.x; heard.length = 0;
  replay.use(clip); assert.ok(Math.abs(replay.since - 1.5) < 0.05 && Math.abs(replay.until - 2.5) < 0.05);
  assert.ok(replay.play(1.6)); replay.move(0.4);
  assert.ok(Math.abs(thing.position.x - 2) < 0.02 && Math.abs(drawn.v - 2) < 0.02, `${thing.position.x} ${drawn.v}`);
  while (replay.move(0.1));
  assert.deepEqual(heard, ['in']);
  replay.end(); assert.ok(Math.abs(thing.position.x - x) < 1e-5 && drawn.v === x);
});
test('at the end what has not come yet is not waited for', () => { const { replay, go } = world(); go(60); const clip = replay.keep(0.5, 9); go(3); replay.settle(); assert.ok(clip.done && clip.count > 30); replay.use(clip); assert.ok(replay.play()); replay.end(); });

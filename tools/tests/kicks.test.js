// Kicks and pushes: the person who does them (3d/person.js of the engine), whom they hit (3d/strikes.js), which one it is and what the opponent of a duel does with them. three.js is replaced by the little of it the person needs
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { KICKS, SHOVES, swell, whomStrikes } from '../../engine/3d/strikes.js';
import { createFlow } from '../../engine/3d/flow.js';
import { STRIKES, kickOf, pushed, shoveOf, shovesAt, stepTo } from '../../arena/strikes.js';
import { KINDS, harmOf, pushOf } from '../../arena/waves.js';
import { createBrain } from '../../duel/brain.js';

const fake = `
class V { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } copy(o) { return this.set(o.x, o.y, o.z); } add(o) { return this.set(this.x + o.x, this.y + o.y, this.z + o.z); } }
class Q { copy() { return this; } }
class R { set() { return this; } }
class O { constructor() { this.position = new V(); this.rotation = new R(); this.quaternion = new Q(); this.layers = { set() {} }; } add() {} updateProjectionMatrix() {} updateMatrixWorld() {} }
export { V as Vector3, Q as Quaternion, R as Euler, R as Matrix4, O as Group, O as Object3D, O as PerspectiveCamera };
export class Box3 { constructor(min, max) { this.min = min; this.max = max; } copy() { return this; } expandByScalar() { return this; } }
export class Ray { constructor() { this.origin = new V(); this.direction = new V(); } intersectBox() { return null; } }`;
registerHooks({ resolve: (name, context, next) => name === 'three' ? { url: 'data:text/javascript,' + encodeURIComponent(fake), shortCircuit: true } : next(name, context) });
const { createPerson } = await import('../../engine/3d/person.js');
const { MOVES, styleOf, varyOf } = await import('../../range/shove.js');

const DT = 1 / 60, AHEAD = { x: 0, y: -1 }, NONE = { x: 0, y: 0 };
const run = (p, seconds, move = NONE, hurry = false) => { for (let t = 0; t < seconds - 1e-9; t += DT) p.update(DT, move, false, hurry); };
// Somebody who stands there, low = crouches
const someone = (x, z, low = 0) => ({ position: { x, y: 0, z }, parts: { head: { x, y: 1.45 - low, z }, chest: { x, y: 1.1 - low, z }, pelvis: { x, y: 0.92 - low, z }, thigh_L: { x: x - 0.1, y: 0.9 - low, z }, thigh_R: { x: x + 0.1, y: 0.9 - low, z }, shin_L: { x: x - 0.1, y: 0.5, z }, shin_R: { x: x + 0.1, y: 0.5, z } } });
const me = { position: { x: 0, y: 0, z: 0 }, yaw: 0 };

test('every kick of the engine has what it does in the game', () => {
  const all = [...Object.values(KICKS), ...Object.values(SHOVES)];
  assert.deepEqual(all.map(k => k.id).sort(), Object.keys(STRIKES).sort());
  for (const k of all) { assert.ok(k.lands < k.free && k.free < k.time); assert.ok(swell(k, 0) === 0 && swell(k, k.lands) === 1 && swell(k, k.time) === 0); }
  for (const id in STRIKES) { assert.equal(harmOf(id, 'head'), STRIKES[id].harm); assert.ok(pushOf(id) > 0 && harmOf(id, 'chest') < KINDS.walker.health); }
});
test('a kick lands once, in its time, and another one waits', () => {
  const p = createPerson(), said = [];
  p.onStrike = k => said.push(k.id); p.onStrikeLand = k => said.push('lands ' + k.id);
  p.crouching = true; run(p, 0.5);
  assert.ok(p.strike(KICKS.low)); assert.equal(p.crouching, false);
  assert.equal(p.strike(KICKS.high), false);
  run(p, KICKS.low.free + DT);
  assert.ok(p.strike(KICKS.spin), 'the next one may break off the end of the last one');
  run(p, 1);
  assert.deepEqual(said, ['kick-low', 'lands kick-low', 'kick-spin', 'lands kick-spin']);
  assert.equal(p.striking, null); assert.ok(p.position.z < -0.3 && p.position.z > -1.6, `${p.position.z}`);
});
test('who is thrown flies away and cannot help it, a wall stops it', () => {
  const p = createPerson(); let slam = 0;
  p.onSlam = v => { slam = v; };
  p.strike(KICKS.front); p.shove(0, 6.8, 0.5);
  assert.equal(p.striking, null); assert.equal(p.strike(KICKS.front), false);
  run(p, 0.45, AHEAD, true);
  assert.ok(p.position.z > 1.4 && p.thrown, `${p.position.z}`);
  run(p, 1); assert.ok(!p.thrown && p.speed < 0.1 && p.position.z < 3.2 && !slam);
  p.walls.push({ min: { x: -3, y: 0, z: p.position.z + 0.8 }, max: { x: 3, y: 3, z: p.position.z + 1 } });
  p.shove(0, 9, 0.6); run(p, 0.6);
  assert.ok(slam > 4, `${slam}`);
});
test('it hits what is in front and near, not over a crouching one and not through a wall', () => {
  const hit = (id, ...others) => whomStrikes(me, STRIKES[id].reach, others).map(h => h.part);
  assert.match(hit('kick-front', someone(0, -1.2))[0], /chest|pelvis/);
  assert.match(hit('kick-low', someone(0, -1))[0], /thigh|shin/);
  assert.deepEqual(hit('kick-high', someone(0, -1)), ['head']);
  assert.deepEqual(hit('kick-high', someone(0, -1, 0.5)), []);
  assert.equal(hit('kick-front', someone(0, -1, 0.35)).length, 1);
  for (const [x, z] of [[0, 1], [1.2, 0], [0, -2]]) assert.deepEqual(hit('kick-front', someone(x, z)), []);
  assert.equal(hit('kick-front', someone(0.3, -1), someone(-0.3, -0.9)).length, 1); assert.equal(hit('kick-high', someone(0.3, -1), someone(-0.3, -0.9)).length, 2);
  assert.deepEqual(whomStrikes(me, STRIKES['kick-front'].reach, [someone(0, -1)], () => false), []);
  const [{ way }] = whomStrikes({ ...me, yaw: Math.PI / 2 }, STRIKES['kick-spin'].reach, [someone(-1.3, 0)]);
  assert.ok(way.x < -0.99);
});
test('a push hits the chest or the head, which one comes by chance and never the same twice', () => {
  const p = { ...me, height: 1.62, speed: 0 }, many = (z, how) => [...new Set(Array.from({ length: 60 }, (_, i) => shoveOf(p, z ? [someone(0, z)] : [], { random: () => i / 60, ...how })))].sort().join();
  assert.equal(many(-1.3), 'shove-jab,shove-palm'); assert.equal(many(-1.1), 'shove-jab,shove-palm,shove-whip'); assert.equal(many(0), many(-1.1)); assert.equal(many(0.7), many(0), 'one behind is not there');
  assert.equal(many(-0.7), 'shove-elbow,shove-whip'); assert.equal(many(-1.2, { long: true }), 'shove-bar'); assert.equal(many(-0.7, { long: true }), 'shove-bar,shove-elbow');
  assert.equal(many(-1.3, { last: 'shove-palm' }), 'shove-jab'); assert.equal(many(-1.2, { long: true, last: 'shove-bar' }), 'shove-bar');
  assert.equal(many(-1.1, { again: true, last: 'shove-whip' }), 'shove-palm', 'right after the right hand comes the left one'); assert.equal(many(-1.1, { again: true, last: 'shove-palm' }), 'shove-jab,shove-whip');
  for (const long of [false, true]) for (const far of [0.7, 1, 1.19, 1.34]) for (const id of shovesAt(far, long)) assert.match(whomStrikes(me, STRIKES[id].reach, [someone(0, -far)]).map(h => h.part).join(), /^(chest|head)$/, `${id} ${far}`);
});
test('no two pushes look the same, but the same seed gives the same one', () => {
  for (const { id, view, lands, time } of Object.values(SHOVES)) {
    const now = seed => { const s = styleOf(id, seed); return JSON.stringify([s.thing(lands), s.hand?.(lands), s.grip?.fingers]); }, seeds = [0, 0.1, 0.25, 0.5, 0.9, 0.99];
    assert.equal(new Set(seeds.map(now)).size, seeds.length); assert.equal(now(0.3), now(0.3)); assert.deepEqual(varyOf({ view }, 0.3), varyOf({ view }, 0.3));
    for (const seed of [...seeds, -3, 1e300]) {
      const { thing, hand, grip } = styleOf(id, seed), all = [thing(lands), hand?.(lands) ?? [], Object.values(grip?.fingers ?? {})].flat(2);
      assert.ok(all.every(Number.isFinite) && varyOf({ view }, seed).vary.every(v => Math.abs(v) <= 1));
      for (const t of [0, time + 0.15]) assert.ok(thing(t).every(v => Math.abs(v) < 1e-9), 'the weapon starts and ends at its place');
      if (hand) for (const [i, v] of hand(lands).slice(0, 3).entries()) assert.ok(Math.abs(v - MOVES[id].hand(lands)[i]) < 0.06);
    }
  }
});
test('where one looks says which kicks it can be, and it is not the same one twice', () => {
  const p = { ...me, height: 1.62, speed: 0, airborne: false }, at = [someone(0, -1.2)];
  const many = (person, others, how) => [...new Set(Array.from({ length: 100 }, (_, i) => kickOf({ ...p, ...person }, others, { random: () => i / 100, ...how })))].sort();
  const high = many({ pitch: -0.05 }, at), front = many({ pitch: -0.45 }, at), low = many({ pitch: -0.85 }, at);
  assert.ok(high.includes('kick-high') && front.includes('kick-front') && low.includes('kick-low'));
  assert.ok(high.length > 1 && front.length > 1 && low.length > 1, [high, front, low].join(' | '));
  assert.ok(many({ pitch: -0.45 }, [someone(0, -0.8)]).includes('kick-knee')); assert.ok(!front.includes('kick-knee'));
  assert.ok(!many({ pitch: 0 }, []).includes('kick-high'));
  assert.ok(!many({ pitch: -0.85 }, at, { last: 'kick-low' }).includes('kick-low'));
  assert.deepEqual(many({ pitch: -0.85 }, at, { again: true }), ['kick-spin']);
});
test('a kick in a jump out of a sprint is now and then a dropkick, mostly another one', () => {
  const p = { ...me, height: 1.62, pitch: 0, speed: 5, airborne: true }, far = [someone(0, -2.4)];
  const share = (person, how) => { let s = 0.37; const random = () => s = (s * 9301 + 0.2113) % 1, all = Array.from({ length: 2000 }, () => kickOf({ ...p, ...person }, far, { random, ...how })); return id => all.filter(k => k === id).length / all.length; };
  for (const last of ['', 'kick-front', 'kick-side']) { const of = share({}, { last }); assert.ok(of('kick-drop') > 0.1 && of('kick-drop') < 0.3, `${of('kick-drop')}`); assert.ok(of('kick-front') + of('kick-side') > 0.7); }
  assert.equal(share({}, { last: 'kick-drop' })('kick-drop'), 0); assert.equal(share({ airborne: false })('kick-drop'), 0); assert.equal(share({ speed: 3 })('kick-drop'), 0);
});
test('a dropkick from a height lies down only on the ground', () => {
  const p = createPerson(), ledge = { min: { x: -1, y: 0, z: -1 }, max: { x: 1, y: 2.4, z: 1 } }; let fell = null, at = 9;
  p.walls.push(ledge); p.position.y = 2.4; p.onFall = () => { fell = p.airborne; at = p.position.y; };
  run(p, 0.3, AHEAD, true); p.jump(); run(p, 0.1, AHEAD, true); assert.ok(p.airborne && p.strike(KICKS.drop));
  run(p, 3); assert.equal(fell, false); assert.ok(at < 0.1 && !p.tumble && p.height > 1.5, `${at}`);
});
test('who jumps in with both feet falls too, but is up sooner than whom it hit', () => {
  const p = createPerson(), foe = createPerson(), falls = [];
  p.onFall = name => falls.push(name); foe.onFall = name => falls.push(name);
  p.onStrikeLand = () => { foe.knock(0, -7); return true; };
  assert.ok(p.strike(KICKS.drop)); assert.ok(p.tumble);
  let mine = 0, his = 0, low = 9;
  for (let t = 0; t < 4; t += DT) { p.update(DT, NONE); foe.update(DT, NONE); if (p.tumble) mine = t; if (foe.tumble) his = t; low = Math.min(low, p.height); if (p.tumble) assert.equal(p.strike(KICKS.low), false); }
  assert.ok(mine > 1 && his > mine + 0.6, `${mine} ${his}`); assert.ok(low < 0.8, `${low}`); assert.deepEqual(falls.sort(), ['drop', 'front'].sort());
  assert.ok(p.height > 1.5 && foe.height > 1.5 && !p.fallen && !foe.fallen);
  foe.knock(0, 7); foe.update(DT, NONE); foe.stand(); assert.ok(!foe.tumble);
});
test('the opponent kicks somebody who comes too near, and nobody else', () => {
  const count = (far, busy = true) => {
    const brain = createBrain({ flow: createFlow({ min: [-5, -5], max: [5, 5], solids: [] }), solids: [], level: 'hard', half: 4 }), all = [];
    for (let t = 0; t < 8; t += DT) { const w = brain.think(DT, { x: 0, z: 0, eye: 1.62, yaw: 0, pitch: 0, aim: 0, rounds: 0, full: 15, busy }, { x: 0, z: -far, eye: 1.62, chest: 1.2, down: false }); if (w.kick) all.push(w.kick); }
    return all;
  };
  const near = count(1.1);
  assert.ok(near.length >= 3 && near.length <= 9 && near.every(id => id.startsWith('kick')), near.join());
  assert.equal(count(2.5).length, 0);
  let charged = 0;
  for (let i = 0; i < 200 && !charged; i++) {
    const brain = createBrain({ flow: createFlow({ min: [-9, -9], max: [9, 9], solids: [] }), solids: [], level: 'hard', half: 8 }), it = { x: 0, z: 0, eye: 1.62, yaw: 0, pitch: 0, aim: 0, rounds: 9, full: 15, busy: false, air: false };
    for (let t = 0; t < 8; t += DT) { const w = brain.think(DT, it, { x: 0, z: -4.5, eye: 1.62, chest: 1.2, down: false }); if (w.run) { it.z = Math.max(-3.4, it.z - 5 * DT); it.yaw = w.yaw; if (w.jump) it.air = true; } else { it.x = it.z = 0; it.yaw = w.yaw; it.air = false; } if (w.kick === 'kick-drop') { assert.ok(it.air); charged++; } }
  }
  assert.ok(charged, 'now and then it runs in and jumps with both feet');
  const free = [1, 2, 3].flatMap(() => count(0.8, false)); assert.ok(free.every(id => STRIKES[id] && (id.startsWith('kick') || shovesAt(0.8).includes(id))), free.join());   // the hands are free, right at the chest it is the elbow or the pistol
});

test('A push in a crowd moves three at once, the first one hardest, and tears off whoever holds the player', () => {
  const at = (x, z) => ({ position: { x, y: 0, z }, parts: { chest: { x, y: 1.17, z }, pelvis: { x, y: 0.94, z }, head: { x, y: 1.5, z } } });
  const from = { position: { x: 0, y: 0, z: 0 }, yaw: 0 }, near = at(0.1, -0.9), left = at(-0.9, -0.9), right = at(0.8, -1), far = at(0, -1.55), behind = at(0, 1), all = [far, left, near, right, behind], whom = reach => whomStrikes(from, reach, all);
  const hits = pushed('shove-elbow', whom);
  assert.equal(hits.length, 3); assert.equal(hits[0].hit.one, near); assert.deepEqual(hits.map(h => h.id), ['shove-elbow', 'shove-palm', 'shove-palm']); assert.ok(!hits.some(h => h.hit.one === behind));
  const held = pushed('shove-palm', whom, behind, from.position);
  assert.equal(held[0].hit.one, behind); assert.ok(held[0].hit.way.z > 0.99); assert.equal(held.length, 3);
  assert.deepEqual(pushed('kick-knee', whom, behind, from.position).map(h => h.hit.one), [behind]);
  assert.equal(pushed('kick-front', whom).length, 1);
});

// Somebody on the ground whose head is there, the body lies away from the player
const lying = (x, z, more = {}) => ({ position: { x, y: 0, z: z - 0.5 }, parts: { head: { x, y: 0.3, z }, chest: { x, y: 0.25, z: z - 0.4 }, pelvis: { x, y: 0.2, z: z - 0.8 } }, ...more });
test('a stomp is for heads on the ground: near, in front, and not of the dead', () => {
  const { reach } = STRIKES['kick-stomp'], hit = (...others) => whomStrikes(me, reach, others);
  const [{ part, way }] = hit(lying(0.2, -1)); assert.equal(part, 'head'); assert.ok(way.y < -0.5, 'down');
  for (const one of [someone(0, -1), lying(0, -2.1), lying(0, 1), lying(0, -1, { limp: true }), lying(0, -1, { climb: 0.5 }), lying(0, -1, { gone: new Set(['head']) })]) assert.equal(hit(one).length, 0);
  const near = lying(0.3, -0.7); assert.equal(hit(lying(0, -1.2), near)[0].one, near);
  assert.equal(whomStrikes(me, reach, [near], () => false).length, 0);
});
test('F stamps on it when the player looks down or nobody stands there', () => {
  const p = { ...me, height: 1.62, speed: 0, airborne: false }, down = lying(0, -1), pick = (pitch, others, more) => kickOf({ ...p, pitch, ...more }, others, { low: true, random: () => 0.1 });
  assert.equal(pick(-0.9, [down, someone(0, -1.2)]), 'kick-stomp'); assert.equal(pick(0, [down]), 'kick-stomp'); assert.equal(pick(-0.9, [down], { speed: 5 }), 'kick-stomp');
  assert.notEqual(pick(0, [down, someone(0, -1.2)]), 'kick-stomp'); assert.notEqual(pick(-0.9, [down], { airborne: true }), 'kick-stomp');
  assert.notEqual(kickOf({ ...p, pitch: -0.9 }, [down], { random: () => 0.1 }), 'kick-stomp');
});
test('the body comes as near to the head as the leg needs it', () => {
  for (const [x, z] of [[0, -1.95], [0, -1.3], [0.7, -0.8], [0, -0.45], [-0.5, -0.5]]) {
    const p = createPerson(), far = Math.hypot(x, z); let at = null;
    p.onStrikeLand = () => { at = Math.hypot(x - p.position.x, z - p.position.z); return true; };
    p.strike({ ...KICKS.stomp, go: stepTo(far, KICKS.stomp.lands), way: [x / far, z / far] }); run(p, 1);
    assert.ok(at > 0.35 && at < 0.65, `from ${far.toFixed(2)} it is ${at.toFixed(2)}`);
  }
});

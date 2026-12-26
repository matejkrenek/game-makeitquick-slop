// The M79: its machine, what hands do with it, its explosion and its rounds, run by `npm test`
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createPanes } from '../../engine/3d/panes.js';
import { createBallistics } from '../../engine/3d/ballistics.js';
import { createWeapon } from '../../engine/weapon/index.js';
import { BLASTS, KINDS, blastId, harmOf, pushOf } from '../../arena/waves.js';
import { SUPPLY, createSupply } from '../../arena/supply.js';
import { blastFrom } from '../../duel/friend.js';
import { WORDS } from '../../arena/party.js';
import { FIGHTERS } from '../../range/fighters.js';
import { caught, heart, bodyOf } from '../../range/blast.js';
import { AFTER, breaking, reloadingAtOnce } from '../../range/breakopen.js';
import { mechanics as spec } from '../../weapons/m79/mechanics.js';
import { shooting } from '../../weapons/m79/shooting.js';

const nodes = new Set(JSON.parse(readFileSync(new URL('../../models/m79.gltf.json', import.meta.url))).nodes.map(n => n.name));
const made = (set = {}) => { const said = [], w = createWeapon(spec).set({ rounds: 1, ...set }); w.on(e => said.push(e)); return { w, said, names: () => said.map(e => e.name), pull(t = 0.3) { w.pull(14, 150); w.update(t); w.free(); w.update(0.2); } }; };
const inside = w => w.state.chambers[0]?.kind ?? 'none', now = w => ({ rounds: w.state.magazine.mag.count, filled: !!w.state.chambers[0] });
const MACHINE = { catch: 1, swing: 2, rod: 2, feed: 2, loader: 1, release: 0, toss: 0, let: 0 };
function play(w, moves, until = Infinity) {
  const t0 = w.state.t;
  for (const [t, what, value] of moves) {
    if (t > until) break;
    w.update(Math.max(0, t0 + t - w.state.t));
    if (what in MACHINE) w[what](...[value].flat());
  }
  if (until === Infinity) w.update(0.6);
}
const shut = w => w.state.crane.x === 0 && !w.state.load && w.state.rod.x === 0;

test('it moves only parts that the model has', () => {
  for (const { part } of spec.moves) assert.ok(nodes.has(part), part);
  for (const n of [shooting.muzzle, shooting.port, spec.magazine.round(1)]) assert.ok(nodes.has(n), n);
});
test('one shot, then it only clicks', () => {
  const g = made();
  g.pull(); g.pull();
  assert.equal(g.w.state.shots, 1);
  assert.equal(inside(g.w), 'case');
});
test('every way of loading ends with a grenade in a shut barrel, whatever chance does', () => {
  const { out, into, close } = breaking.reload.ways;
  for (const o in out) for (const i in into) for (const c in close) for (const luck of [0.02, 0.5, 0.98]) for (const shot of [true, false]) {
    const g = made({ rounds: shot ? 1 : 0, ...!shot && { empty: true } }), id = [o, i, c, luck, shot].join(' ');
    if (shot) g.pull(); else g.w.state.chambers[0] = null;
    play(g.w, breaking.reload({ ...now(g.w), style: { out: o, into: i, close: c } }, () => luck));
    assert.equal(inside(g.w), 'live', id);
    assert.ok(shut(g.w) && !g.names().includes('refused'), id);
    g.pull();
    assert.equal(g.w.state.shots, shot ? 2 : 1, id);
  }
  assert.deepEqual(breaking.reload({ rounds: 1 }), []);
  assert.deepEqual(breaking.reload({ rounds: 0, spare: 0 }), []);
});
test('after a shot the weapon first comes down', () => assert.ok(reloadingAtOnce({ rounds: 0 }).every(([t]) => t >= AFTER - 0.05)));
test('unloading takes the grenade out, looking takes nothing', () => {
  const g = made();
  play(g.w, breaking.unload(now(g.w)));
  assert.ok(shut(g.w) && inside(g.w) === 'none');
  for (const style in breaking.inspect.ways) { const g = made(); play(g.w, breaking.inspect({ style })); assert.ok(shut(g.w) && inside(g.w) === 'live' && !g.w.state.shots, style); }
});
test('broken off at any moment it is put together again', () => {
  for (let t = 0.05; t < 2.6; t += 0.11) {
    const { w } = made({ rounds: 0 });
    play(w, breaking.reload({ rounds: 0, filled: true }, () => 0.4), t);
    w.let(); w.catch(false);
    play(w, breaking.mend(w.state) ?? []);
    assert.ok(w.state.crane.x === 0 && !w.state.load, t.toFixed(2));
  }
});

const it = BLASTS.m79, at = (x, y = 0.15, z = 0) => ({ x, y, z }), who = (x, z = 0) => bodyOf({ position: { x, y: 0, z }, height: 1.6 });
test('an explosion takes less from who is further, and nothing from behind a wall', () => {
  const shares = [0, 1, 2, 3, 4].map(x => caught(at(0), who(x), [], it));
  assert.equal(shares[0], 1);
  assert.ok(shares.every((s, i) => !i || s < shares[i - 1]) && shares[4] > 0);
  assert.equal(caught(at(0), who(it.reach + 0.1), [], it), 0);
  const wall = top => [{ min: { x: 0.9, y: 0, z: -3 }, max: { x: 1.1, y: top, z: 3 } }];
  assert.equal(caught(at(0), who(2), wall(3), it), 0);
  const low = caught(at(0), who(2), wall(0.4), it);
  assert.ok(low > 0 && low < shares[2], 'a low one hides the legs');
});
test('a wall that was hit hides nobody', () => {
  const h = heart({ at: new THREE.Vector3(1, 1, 0), normal: new THREE.Vector3(-1, 0, 0) });
  assert.ok(caught(h, who(0), [{ min: { x: 1, y: 0, z: -3 }, max: { x: 1.2, y: 3, z: 3 } }], it) > 0.8);
});
test('a log whose box is wider than what is seen of it hides nobody on that side', () => {
  const log = [{ min: { x: 0.6, y: 0, z: -3 }, max: { x: 3, y: 3, z: 3 } }], h = heart({ at: new THREE.Vector3(1, 1, 0), normal: new THREE.Vector3(-1, 0, 0) }, log);
  assert.ok(caught(h, who(0), log, it) > 0.8);
  assert.equal(caught(h, who(3.5), log, it), 0, 'who stands behind it');
});
test('between players a near miss does not kill who is healthy, a direct hit does', () => {
  const { health } = FIGHTERS.player, blast = harmOf(blastId('m79'), 'head');
  assert.ok(blast < health && blast > health / 2);
  for (const part of ['chest', 'pelvis', 'thigh_L']) assert.ok(blast + harmOf('m79', part) >= health, part);
  assert.ok(pushOf(blastId('m79'), true) > pushOf(blastId('m79')));
  assert.ok(it.own < health);
});
test('against zombies it kills all the usual ones that stand close together, and two take down a brute', () => {
  for (const id of ['walker', 'crawler', 'runner', 'spitter', 'bloater']) assert.ok(it.zombies * caught(at(0), who(2), [], it) > KINDS[id].health, id);
  assert.ok(it.zombies < KINDS.brute.health && 2 * it.zombies > KINDS.brute.health);
});
test('grenades are counted by a few, not by the one that is in it', () => {
  const kind = { id: 'm79', full: 1, pack: 2 }, supply = createSupply();
  assert.equal(supply.left(kind), 2 * SUPPLY.start);
  assert.deepEqual(supply.add([kind]), [2 * SUPPLY.box]);
});
test('what another browser says of an explosion is looked at', () => {
  const d = { at: [1, 0, 2], normal: [0, 1, 0], id: 'm79', by: 1 };
  assert.deepEqual(blastFrom({ ...d, more: 1 }), d);
  for (const bad of [null, { ...d, at: [1, 2] }, { ...d, normal: [0, NaN, 0] }, { ...d, id: 'toString' }, { ...d, by: 'me' }]) assert.equal(blastFrom(bad), null);
  const [, of] = WORDS.blast;
  assert.deepEqual(of(d), { at: d.at, normal: d.normal, id: 'm79' });
  for (const bad of [null, { ...d, at: 3 }, { ...d, id: 'glock-19' }]) assert.equal(of(bad), null);
});

// What the engine does for it
test('a grenade goes through nothing', () => {
  const hits = [], b = createBallistics({ bullet: shooting.bullet, onHit: h => hits.push(h) });
  for (const z of [-2, -3]) { const sheet = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 0.01)); sheet.position.z = z; sheet.updateMatrixWorld(); b.target(sheet, 'paper'); }
  b.fire(new THREE.Vector3(), new THREE.Vector3(0, 0, -1), 45);
  for (let i = 0; i < 30; i++) b.update(1 / 60);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].out, null);
});
const pane = x => { const target = new THREE.Mesh(new THREE.BoxGeometry(0.01, 2, 2)), frame = new THREE.Matrix4().makeTranslation(x, 1, 0); return { size: [0.01, 2, 2], frame, target, wall: new THREE.Box3(new THREE.Vector3(x - 0.01, 0, -1), new THREE.Vector3(x + 0.01, 2, 1)) }; };
test('an explosion breaks the glass that is near and tells the others, one of somebody else breaks nothing', () => {
  const panes = createPanes(new THREE.Scene()), told = [], place = new THREE.Vector3(0, 1, 0);
  panes.onBreak = bite => told.push(bite.i);
  for (const x of [1, 3, 8]) panes.add(pane(x));
  panes.counts = gun => gun !== 'theirs';
  panes.blast(place, 4, 'theirs');
  assert.deepEqual(panes.broken, []);
  panes.blast(place, 4, 'ours'); panes.blast(place, 4, 'ours');
  assert.deepEqual(panes.broken, [0, 1]);
  assert.deepEqual(told, [0, 1], 'what is broken stays as it is');
});

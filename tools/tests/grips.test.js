// Grips as data: every one is complete and holds a part that the model has, reloading uses only grips that exist
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { hands as glock, skins } from '../../weapons/glock-19/grips.js';
import { hands as ak } from '../../weapons/ak-47/grips.js';
import { hands as carbine } from '../../weapons/m4/grips.js';
import { hands as colt } from '../../weapons/colt-1911/grips.js';
import { hands as eagle } from '../../weapons/desert-eagle/grips.js';
import { hands as revolver } from '../../weapons/r8-revolver/grips.js';
import { wheelgun } from '../../range/revolver.js';
import { hands as saw } from '../../weapons/m249/grips.js';
import { shooting as sawShooting } from '../../weapons/m249/shooting.js';
import { hands as mac } from '../../weapons/mac-10/grips.js';
import { hands as launcher } from '../../weapons/m79/grips.js';
import { breaking } from '../../range/breakopen.js';
import { hands as mp5 } from '../../weapons/mp5/grips.js';
import { shooting as mp5Shooting } from '../../weapons/mp5/shooting.js';
import { slapped } from '../../range/slap.js';
import { openBolt } from '../../range/openbolt.js';
import { hands as pump } from '../../weapons/pump-shotgun/grips.js';
import { hands as saiga } from '../../weapons/saiga-12/grips.js';
import { hands as marksman } from '../../weapons/svd/grips.js';
import { hands as sniper } from '../../weapons/ssg10/grips.js';
import { shooting as launcherShooting } from '../../weapons/m79/shooting.js';
import { shooting as akShooting } from '../../weapons/ak-47/shooting.js';
import { shooting as m4Shooting } from '../../weapons/m4/shooting.js';
import { shooting as pumpShooting } from '../../weapons/pump-shotgun/shooting.js';
import { shooting as saigaShooting } from '../../weapons/saiga-12/shooting.js';
import { shooting as svdShooting } from '../../weapons/svd/shooting.js';
import { shooting as ssgShooting } from '../../weapons/ssg10/shooting.js';
import { beltFed } from '../../range/belt.js';
import { bolting, inspectingBolt, reloadingBolt, unloadingBolt } from '../../range/bolt.js';
import { finishing, inspectingPump, reloadingShells, unloadingShells } from '../../range/pump.js';
import { inspecting, inspectingRifle } from '../../range/inspects.js';
import { reloading, reloadingCarbine, reloadingMarksman, reloadingRifle, reloadingShotgun, unloading, unloadingCarbine, unloadingRifle } from '../../range/moves.js';
import { classic, massive } from '../../range/ways.js';

const model = name => JSON.parse(readFileSync(new URL(`../../models/${name}.gltf.json`, import.meta.url))), nodes = file => new Set(file.nodes.map(n => n.name));
const FINGERS = ['thumb', 'index', 'middle', 'ring', 'little'], idsOf = ({ grips }) => grips.map(g => g.id);
// The CZ and the Walther are held and moved as the Glock, see weapons/glock-19/family.js
const LIKE_GLOCK = ['cz-p10c', 'walther-pdp'];
// Every way that may come, not only the one chance picks now
const waysOf = ({ reload, inspect }) => [
  ...Object.keys(reload.ways.out).flatMap(out => Object.keys(reload.ways.into).flatMap(into => Object.keys(reload.ways.close).map(close => now => reload({ ...now, style: { out, into, close } })))),
  ...Object.keys(inspect.ways).map(style => now => inspect({ ...now, style }))
];
const WEAPONS = [['m79', launcher, [...waysOf(breaking), breaking.unload]], ['m249', saw, [beltFed.unload, ...['drop', 'tear'].flatMap(out => ['slam', 'press'].map(close => now => beltFed.reload({ ...now, style: { out, close } }))), ...Object.keys(beltFed.inspect.ways).map(style => now => beltFed.inspect({ ...now, style }))]], ...['glock-19', ...LIKE_GLOCK].map(name => [name, glock, [reloading, unloading, inspecting]]), ['ak-47', ak, [reloadingRifle, unloadingRifle, inspectingRifle]], ['saiga-12', saiga, [reloadingShotgun, unloadingRifle, ...Object.keys(inspectingRifle.ways).map(style => now => inspectingRifle({ ...now, style }))]], ['svd', marksman, [reloadingMarksman, unloadingRifle, ...Object.keys(inspectingRifle.ways).map(style => now => inspectingRifle({ ...now, style }))]], ['m4', carbine, [reloadingCarbine, now => reloadingCarbine({ ...now, held: now.open }), unloadingCarbine, ...Object.keys(inspectingRifle.ways).map(style => now => inspectingRifle({ ...now, style }))]], ['pump-shotgun', pump, [reloadingShells, unloadingShells, inspectingPump, finishing]], ['ssg10', sniper, [reloadingBolt, unloadingBolt, ...[bolting, inspectingBolt].flatMap(move => Object.keys(move.ways).map(style => now => move({ ...now, style })))]], ['desert-eagle', eagle, [...waysOf(massive), massive.unload]], ['colt-1911', colt, [...waysOf(classic), classic.unload]], ['r8-revolver', revolver, [...waysOf(wheelgun), wheelgun.unload]], ['mac-10', mac, [...waysOf(openBolt), openBolt.unload]], ['mp5', mp5, [...waysOf(slapped), slapped.unload]]];

for (const [name, hands] of WEAPONS) test(`${name}: every grip has a place, a turn and five fingers`, () => {
  const { grips } = hands, ids = idsOf(hands);
  assert.equal(new Set(ids).size, ids.length);
  for (const g of grips) {
    assert.match(g.hand, /^(left|right)$/);
    assert.ok([g.at, g.turn].every(a => a.length === 3 && a.every(Number.isFinite)), g.id);
    for (const f of FINGERS) {
      const x = g.fingers[f], shapes = Array.isArray(x) ? [x] : [x.off, ...x.poses.map(p => p[1])].filter(Boolean);
      for (const s of shapes) assert.ok(s.length === 5 && s.every(v => Math.abs(v) <= 95), `${g.id}: ${f}`);
    }
    for (const t of g.touch ?? []) assert.ok(ids.includes(t) && grips.find(x => x.id === t).hand !== g.hand, g.id);
  }
});
for (const name of LIKE_GLOCK) test(`${name}: parts are named and turn at the same places as on the Glock`, () => {
  const [own, glock] = [model(name), model('glock-19')].map(m => new Map(m.nodes.map(n => [n.name.replace(/^(glock19|pistol)$/, 'root'), n])));
  assert.deepEqual([...own.keys()].sort(), [...glock.keys()].sort());
  for (const [id, { translation = [0, 0, 0], rotation = [0, 0, 0, 1] }] of glock) {
    const n = own.get(id), near = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-5, `${id}: ${a} is not ${b}`));
    near(n.translation ?? [0, 0, 0], translation); near(n.rotation ?? [0, 0, 0, 1], rotation);
  }
});
for (const [name, { grips }] of WEAPONS) test(`${name}: grips hold parts of the model`, () => {
  const parts = nodes(model(name)).add('round_chamber').add('hand').add('muzzle_hand').add('round_load').add('load_hand');   // rounds and the place of the hand that loads them are added by the engine, the place of an empty hand by range/workbench.js, the hand on things on the muzzle by weapons/muzzle
  for (const g of grips) for (const p of [g.part, ...g.show ?? []]) assert.ok(!p || parts.has(p), `${g.id}: ${p}`);
});
test('the arm has all bones', () => {
  const bones = nodes(model('arm'));
  for (const b of ['upper', 'fore', 'twist', 'hand', ...FINGERS.flatMap(f => [1, 2, 3].map(k => f + k))]) assert.ok(bones.has(b), b);
});
const BARE = ['viper', 'cognac', 'agent', 'tartan', 'street', 'wave'];   // the hand is seen in the holes of the glove, arms.paint('skin') colours it
test('every skin of the hands is a glove on the same bones', () => {
  const place = file => Object.fromEntries(file.nodes.filter(n => !('mesh' in n)).map(n => [n.name, [...n.translation ?? [0, 0, 0], ...n.rotation ?? [0, 0, 0, 1]]])), own = place(model('arm'));
  for (const s of skins.filter(s => s.model)) {
    const file = model(s.model.match(/([^/]+)\.gltf\.json$/)[1]), bones = place(file);
    assert.deepEqual(file.nodes.filter(n => 'mesh' in n).map(n => n.name).sort(), BARE.includes(s.id) ? ['glove', 'skin'] : s.model.endsWith('/arm.gltf.json') ? ['glove', 'sleeve'] : ['glove'], s.id);   // the sleeve of the first model is left out by arms.wear
    if (s.map) assert.ok(existsSync(new URL(s.map)), s.map);
    assert.deepEqual(Object.keys(bones).sort(), Object.keys(own).sort(), s.id);
    for (const b in own) own[b].forEach((v, i) => assert.ok(Math.abs(v - bones[b][i]) < 1e-4, `${s.id}: ${b}`));
  }
});
for (const [name, hands, moves] of WEAPONS) test(`${name}: hands on the range use grips that exist and end where they began`, () => {
  const ids = idsOf(hands);
  for (const id of [hands.right, hands.left]) assert.ok(ids.includes(id));
  for (const move of moves) for (const set of [{ had: true, open: true }, { had: false, open: false }, { had: false, open: true }]) {
    const last = { ...hands };
    for (const [, , [id, , , side = 'left'] = []] of move(set).filter(([, what]) => what === 'hand')) { assert.ok(ids.includes(id), id); last[side] = id === 'support-near' ? 'support' : id; }   // the same grip, only reached another way
    assert.deepEqual([last.right, last.left], [hands.right, hands.left]);
  }
});

// Seen from the outside a long weapon is at the shoulder and the body stands sideways behind it, see hold() in engine/3d/person.js. The arm is 0.52 m long and a hand further than that pulls the shoulder after it. This counts the shoulder without its own reach forward, about 7 cm too little
const REACH = 0.45, SHOULDERS = 0.32;
const LONG = [['ak-47', ak, akShooting], ['pump-shotgun', pump, pumpShooting], ['ssg10', sniper, ssgShooting], ['svd', marksman, svdShooting], ['m249', saw, sawShooting], ['saiga-12', saiga, saigaShooting], ['mp5', mp5, mp5Shooting], ['m4', carbine, m4Shooting], ['m79', launcher, launcherShooting]];
test('every long weapon has its end of the stock and its hands are tested', () => {
  const ids = [...readFileSync(new URL('../../range/weapons.js', import.meta.url), 'utf8').matchAll(/id: '([^']+)', slot: 'long'(?!.*small: true)/g)].map(m => m[1]);   // a small one is held as a pistol
  assert.deepEqual(ids.sort(), LONG.map(([name]) => name).sort());
  for (const [name, , { pose }] of LONG) assert.ok(pose.butt?.length === 3 && pose.blade > 0.3 && pose.blade < 0.9, name);
});
for (const [name, hands, { pose }] of LONG) test(`${name}: the left hand reaches it with a bent arm`, () => {
  const { nodes: all } = model(name), { part, at } = hands.grips.find(g => g.id === hands.left), place = [...at];
  for (let i = all.findIndex(n => n.name === part); i >= 0; i = all.findIndex(n => n.children?.includes(i))) all[i].translation?.forEach((v, k) => { place[k] += v; });
  const [x, y, z] = place.map((v, i) => v - pose.butt[i]), far = Math.hypot(x + SHOULDERS * Math.cos(pose.blade), y, z + SHOULDERS * Math.sin(pose.blade));
  assert.ok(far < REACH, `${far.toFixed(3)} m from the left shoulder: move the hand closer to the magazine, or turn the body more by blade`);
});

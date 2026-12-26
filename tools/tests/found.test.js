// Things of maps find themselves for the Objects view, see duel/maps/found.js
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import * as THREE from 'three';
import { callsOf, createSpotter, wordsOf } from '../../engine/3d/spotter.js';

const box = (x = 0, size = 1) => new THREE.BoxGeometry(size, size, size).translate(x, 0, 0);
// A small kit of a map, as duel/maps/large/kit.js tells the spotter about its shapes
function build(draw) {
  const spotter = createSpotter(), kit = { put: (x, size) => spotter.put(box(x, size), 'wood'), within: fn => spotter.within(fn) };
  draw(kit, spotter);
  return Object.fromEntries(spotter.things().map(t => [t.id, t]));
}
function crane(kit, x = 0) { kit.put(x); kit.put(x + 1); }
function gasCage(kit, x = 0) { kit.put(x); kit.put(x + 0.5); kit.put(x + 1); }

test('names of functions are read out of a stack of any browser', () => {
  assert.deepEqual(callsOf('Error\n    at Object.sofa (http://a/b/rooms.js:12:5)\n    at async build (http://a/hotel.js:3:1)\n    at http://a/x.js:1:2').map(c => c.name), ['sofa', 'build', '']);
  assert.deepEqual(callsOf('sofa@http://a/b/rooms.js:12:5\nbuild@http://a/hotel.js:3:1\n').map(c => [c.name, c.at]), [['sofa', 'rooms.js:12:5'], ['build', 'hotel.js:3:1']]);
  assert.deepEqual(['gasCage', 'drawCrane', 'chairs4', 'liftDoors'].map(wordsOf), ['Gas cage', 'Crane', 'Chairs 4', 'Lift doors']);
});
test('every function that draws is a thing, a loop or a building is none', () => {
  const found = build(kit => { function street() { for (let i = 0; i < 3; i++) kit.within(() => crane(kit, i * 20)); gasCage(kit, 5); } street(); });
  assert.deepEqual(Object.keys(found).sort(), ['crane', 'gasCage']);
  assert.equal(found.crane.looks[0].parts.length, 2); assert.equal(found.gasCage.name, 'Gas cage');
});
test('the same line that ran again without within() is not one large thing', () => {
  const found = build(kit => { for (let i = 0; i < 3; i++) crane(kit, i * 20); });
  assert.deepEqual(found.crane.looks.map(l => l.parts.length), [2]);
});
test('what is put together of parts that touch is one, a street is not', () => {
  const shell = kit => crane(kit), door = kit => gasCage(kit, 1);
  const found = build(kit => { function cabinet() { kit.within(() => { shell(kit); door(kit); }); } cabinet(); });
  assert.deepEqual([Object.keys(found), found.cabinet.looks[0].parts.length], [['cabinet'], 5]);
  assert.deepEqual(Object.keys(build(kit => { function corner() { kit.within(() => { crane(kit); gasCage(kit, 5); }); } corner(); })).sort(), ['crane', 'gasCage']);
});
test('what is given a name is one thing whatever draws it, however large', () => {
  const found = build((kit, spotter) => { const all = { skip: () => crane(kit), deck: () => { crane(kit); kit.within(() => gasCage(kit, 30)); } }; for (const id in all) spotter.within(all[id], id); });
  assert.deepEqual(Object.values(found).map(t => [t.id, t.named, t.looks[0].parts.length]), [['deck', true, 5], ['skip', true, 2]]);
});
test('a thing that a map also draws by itself keeps its name, a stain is no thing', () => {
  const found = build((kit, spotter) => { function deck() { crane(kit); kit.put(3); } function stain() { spotter.put(new THREE.PlaneGeometry(1, 1).rotateX(1.5707963), 'blood'); spotter.put(new THREE.PlaneGeometry(1, 1).rotateX(1.5707963), 'blood'); } deck(); stain(); spotter.within(deck, 'deck'); });
  assert.deepEqual(Object.values(found).map(t => [t.id, t.named]), [['deck', true]]);
});
test('a group that is added to the scene is called like the function that adds it', () => {
  const scene = new THREE.Scene(), spotter = createSpotter(), group = size => { const g = new THREE.Group(); g.add(new THREE.Mesh(box(0, size))); return g; };
  function createLifter() { scene.add(group(2)); }
  function createTowers() { scene.add(group(200)); }
  spotter.watch(scene); createLifter(); createTowers(); spotter.whole(scene);
  assert.equal(scene.children.length, 2);
  assert.deepEqual(spotter.things().map(t => [t.id, t.name]), [['lifter', 'Lifter']]);
});
test('a group with a name is a thing', () => {
  const scene = new THREE.Scene(), one = new THREE.Group(), spotter = createSpotter();
  one.name = 'helicopter'; scene.add(one, new THREE.Group()); spotter.whole(scene);
  assert.deepEqual(spotter.things().map(t => t.name), ['Helicopter']);
});
test('every kit of a map tells the spotter, and only editors know found.js', async () => {
  const read = file => readFile(new URL('../../' + file, import.meta.url), 'utf8');
  for (const file of ['arena/kit.js', 'duel/maps/large/kit.js', 'duel/maps/christmas/kit.js', 'duel/maps/garage.js', 'duel/maps/sand.js']) assert.match(await read(file), /spotter\?\.put\(/, file);
  for (const file of ['duel/maps/list.js', 'arena/maps/list.js', 'duel/maps/make.js']) assert.doesNotMatch(await read(file), /found\.js/, file);
  const tower = await read('arena/maps/tower.js');
  for (const table of ['DRAW', 'LITTER']) assert.match(tower, new RegExp(`in ${table}\\) one\\(id`));
});

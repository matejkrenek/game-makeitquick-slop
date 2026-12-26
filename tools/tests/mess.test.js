// What a fight leaves in the map: it stays between rounds, a replay can put away what came later and give it back, and things on the ground get a lighter shape
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createBlood } from '../../engine/3d/blood.js';
import { createBodies } from '../../engine/3d/bodies.js';
import { createPanes } from '../../engine/3d/panes.js';
import { lighten, lighter } from '../../engine/3d/lighten.js';
import { marksOf, wipeMarks } from '../../engine/3d/marks.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), count = g => (g.index?.count ?? g.attributes.position.count) / 3;
const seen = mesh => { const m = new THREE.Matrix4(); let n = 0; for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, m); if (m.determinant()) n++; } return n; };

test('cases that came later go away for a replay and come back after it', () => {
  const bodies = createBodies(), add = () => bodies.add({ position: V(0, 1), quaternion: new THREE.Quaternion(), velocity: V(), spin: V() });
  for (const t of [1, 2, 3]) { bodies.now = t; add(); }
  const all = [...bodies.list];
  bodies.rewind(2); assert.deepEqual(bodies.list, all.slice(0, 2));
  add(); assert.equal(bodies.list.length, 3);
  bodies.resume(); assert.deepEqual(bodies.list, all);
  bodies.resume(); assert.deepEqual(bodies.list, all);
});
test('blood stays when somebody stands up again, and a replay leaves it as it was', () => {
  const scene = new THREE.Scene(), blood = createBlood(scene), target = new THREE.Mesh(new THREE.SphereGeometry(0.2)), figure = { targets: [target], limp: false };
  target.userData.part = 'chest'; target.position.y = 1.2; target.updateMatrixWorld();
  const shoot = () => { const fly = n => { for (let i = 0; i < n; i++) blood.update(1 / 60); }; blood.hit(figure, { part: 'chest', at: V(0, 1.2), way: V(0, 0, -1), normal: V(0, 0, 1), power: 1 }); fly(120); blood.settle(); fly(120); };   // to the end of the last drop
  const spots = scene.children.find(o => o.isInstancedMesh && o.instanceMatrix.count === 4000);
  blood.now = 1; shoot();
  const first = blood.count; assert.ok(first > 5);
  blood.now = 2; shoot();
  const both = blood.count, was = spots.instanceMatrix.array.slice(0, both * 16); assert.ok(both > first);
  for (let i = 0; i < 300; i++) blood.update(1 / 60);
  assert.equal(blood.count, both, 'nobody bleeds any more');
  blood.rewind(1); assert.equal(seen(spots), first);
  shoot(); assert.ok(blood.count > both);
  blood.resume(); assert.equal(blood.count, both); assert.deepEqual(spots.instanceMatrix.array.slice(0, both * 16), was);
  blood.clear(); assert.equal(blood.count, 0);
});
test('marks of one scene are together, the oldest ones make room', () => {
  const scene = new THREE.Scene(), marks = marksOf(scene, 'wood');
  assert.equal(marksOf(scene, 'wood'), marks); assert.notEqual(marksOf(new THREE.Scene(), 'wood'), marks);
  for (let i = 0; i < 1600; i++) marks.add(V(i), V(0, 1));
  assert.equal(marks.mesh.count, 1500);
  wipeMarks(scene); assert.equal(marks.count, 0);
});
test('a thing on the ground gets fewer triangles and stays where it was', () => {
  const ball = new THREE.SphereGeometry(0.03, 64, 48), light = lighter(ball, 0.004), box = new THREE.Box3();
  assert.ok(count(light) < count(ball) / 2 && count(light) > 50);
  assert.equal(lighter(ball, 0.004), light);
  light.computeBoundingBox(); assert.ok(light.boundingBox.getSize(V()).x > 0.055);
  const root = new THREE.Group(), metal = new THREE.MeshStandardMaterial(), inside = new THREE.Mesh(new THREE.SphereGeometry(0.005), metal); inside.name = 'round';
  const a = new THREE.Mesh(ball, metal), b = new THREE.Mesh(ball, metal); b.position.x = 0.1; root.add(a, b, inside); root.position.set(5, 0, 2); root.visible = false;
  const work = lighten(root, { cube: 0.004, skip: (o, within) => within && o.name === 'round' });
  let step; while (!(step = work.next()).done);
  assert.equal(step.value.children.length, 1); assert.equal(count(step.value.children[0].geometry), 2 * count(light));
  box.setFromObject(step.value); assert.ok(Math.abs(box.max.x - 0.13) < 0.004 && Math.abs(box.min.x + 0.03) < 0.004);
});
test('glass stays broken until a new match, a replay shows it whole until the moment it broke', () => {
  const panes = createPanes(new THREE.Scene()), bite = i => ({ i, p: [i * 3, 1, 0], w: [0, 0, 1], k: 3 }), fly = () => { for (let i = 0; i < 300; i++) panes.update(1 / 60); };
  for (let i = 0; i < 40; i++) panes.add({ size: [2, 2.4, 0.012], frame: new THREE.Matrix4().makeTranslation(i * 3, 1.2, 0), target: new THREE.Mesh(), wall: new THREE.Box3(V(i * 3 - 1, 0, -0.01), V(i * 3 + 1, 2.4, 0.01)) });
  panes.now = 1; panes.apply(bite(0)); fly();
  const first = panes.mesh.count; assert.ok(first > 50);
  panes.now = 2; panes.apply(bite(1)); panes.now = 3; panes.apply(bite(2)); fly();
  const all = panes.mesh.count, was = panes.mesh.instanceMatrix.array.slice(0, all * 16);
  panes.rewind(1); assert.deepEqual([panes.broken, panes.mesh.count], [[0], first]);
  assert.equal(panes.list[1].wall.max.y, 2.4, 'it stands there again');
  panes.apply(bite(1)); fly(); assert.deepEqual(panes.broken, [0, 1]);
  panes.resume(); assert.deepEqual([panes.broken, panes.mesh.count], [[0, 1, 2], all]);
  assert.deepEqual(panes.mesh.instanceMatrix.array.slice(0, all * 16), was);
  panes.rewind(2); assert.deepEqual(panes.broken, [0, 1]); panes.resume();   // the next film
  for (let i = 3; i < 40; i++) { panes.now = i + 1; panes.apply(bite(i)); }
  fly(); assert.equal(panes.mesh.count, 3000, 'the oldest pieces make room');
  panes.rewind(39); assert.ok(panes.mesh.count > 1000 && panes.mesh.count < 3000 && !panes.broken.includes(39)); panes.resume();
  panes.clear(); assert.deepEqual([panes.broken, panes.mesh.count], [[], 0]);
});

test('a map without a pane is cleaned and goes on, and one that comes later still breaks', () => {
  const panes = createPanes(new THREE.Scene());
  panes.clear(); panes.update(1 / 60); panes.now = 1; panes.rewind(0.5); panes.update(1 / 60); panes.resume(); panes.update(1 / 60);
  panes.add({ size: [2, 2.4, 0.012], frame: new THREE.Matrix4().makeTranslation(0, 1.2, 0), target: new THREE.Mesh(), wall: new THREE.Box3(V(-1, 0, -0.01), V(1, 2.4, 0.01)) });
  panes.apply({ i: 0, p: [0, 1, 0], w: [0, 0, 1], k: 3 }); panes.update(1 / 60);
  assert.deepEqual(panes.broken, [0]); assert.ok(panes.shards.length > 10);
});

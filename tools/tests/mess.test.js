// What a fight leaves in the map: it stays between rounds, a replay can put away what came later and give it back, and things on the ground get a lighter shape
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createBlood } from '../../engine/3d/blood.js';
import { createBodies } from '../../engine/3d/bodies.js';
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

// What bullets go through and what is left of them behind it
import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three';
import { createBallistics } from '../../engine/3d/ballistics.js';
import { createHoles } from '../../engine/3d/holes.js';

const NINE = { bullet: { mass: 0.008, radius: 0.0045 }, speed: 332 }, RIFLE = { bullet: { mass: 0.0079, radius: 0.0039 }, speed: 715 };
const box = (deep, z, wide = 2) => { const o = new Mesh(new BoxGeometry(wide, wide, deep), new MeshBasicMaterial()); o.position.z = z; o.updateMatrixWorld(); return o; };
const sheet = z => { const o = new Mesh(new PlaneGeometry(2, 2), new MeshBasicMaterial({ side: DoubleSide })); o.position.z = z; o.updateMatrixWorld(); return o; };
function shoot({ bullet, speed }, ...targets) {
  const hits = [], b = createBallistics({ bullet, onHit: h => hits.push(h) });
  for (const t of targets) b.target(...t);
  b.fire(new Vector3(), new Vector3(0, 0, -1), speed);
  for (let i = 0; i < 20; i++) b.update(0.01);
  return hits;
}

test('through paper almost as if it was not there, through a plank slower, and into the wall', () => {
  const [paper, plank, wall, ...more] = shoot(NINE, [sheet(-2), 'paper'], [box(0.06, -4), 'wood'], [box(0.3, -8), 'concrete']);
  assert.equal(more.length, 0);
  assert.ok(paper.hole && paper.out.speed > 0.99 * paper.speed);
  assert.ok(plank.hole && plank.out.speed < 0.95 * plank.speed && plank.out.speed > 0.7 * plank.speed);
  assert.ok(Math.abs(plank.out.thick - 0.06) < 1e-3 && Math.abs(plank.out.point.z + 4.03) < 1e-3 && plank.out.normal.z < -0.99);
  assert.ok(!wall.out && wall.surface === 'concrete');
});
test('cover stays cover: thick wood, concrete and people stop every bullet', () => {
  for (const [deep, surface] of [[0.6, 'wood'], [0.05, 'concrete'], [0.05, 'clay'], [0.02, 'foam'], [0.12, 'metal']]) assert.equal(shoot(RIFLE, [box(deep, -3), surface], [box(0.3, -8), 'concrete']).length, 1, surface);
});
test('an empty box has two walls, a thin sheet stops a pistol sooner than a rifle', () => {
  const gift = shoot(NINE, [box(0.8, -4), 'paper', { hollow: 0.005 }], [box(0.3, -8), 'concrete']);
  assert.deepEqual(gift.map(h => h.surface), ['paper', 'paper', 'concrete']);
  assert.ok(Math.abs(gift[1].point.z + 4.395) < 1e-3 && gift[1].normal.z > 0.99);
  const steel = [[box(0.12, -4), 'metal', { hollow: 0.0016 }], [box(0.3, -8), 'concrete']];
  assert.equal(shoot(RIFLE, ...steel).at(-1).surface, 'concrete');
  assert.equal(shoot(NINE, ...steel).at(-1).surface, 'metal');
});
test('concrete right behind a plank is not skipped', () => {
  const hits = shoot(RIFLE, [box(0.1, -4), 'wood'], [box(0.3, -4.2), 'concrete'], [box(0.3, -8), 'concrete']);
  assert.deepEqual([hits.length, hits.at(-1).surface], [2, 'concrete']);
  assert.equal(shoot(RIFLE, [box(0.1, -4), 'wood'], [box(0.3, -4.15), 'concrete'], [box(0.3, -8), 'concrete']).length, 2, 'one in the other');
});
test('the oldest hole is closed when there are too many, a new paper has none', () => {
  const paper = sheet(0), holes = createHoles({ mesh: paper, most: 5 });
  for (let i = 0; i < 8; i++) holes.add({ at: new Vector3(i * 0.05, 0, 0), way: new Vector3(0, 0, -1), length: 0.0003, radius: 0.0045, surface: 'paper' });
  assert.equal(holes.count, 5);
  assert.deepEqual(holes.holes.map(h => Math.round(h.at.x * 20)).sort(), [3, 4, 5, 6, 7]);
  holes.clear();
  assert.equal(holes.count, 0);
});

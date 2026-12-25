// Arms and weapon stay out of the body (3d/contact.js of the engine). three.js is replaced by the little of its math that this needs
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const fake = `
export class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(o) { return this.set(o.x, o.y, o.z); } clone() { return new Vector3(this.x, this.y, this.z); }
  setComponent(i, n) { this['xyz'[i]] = n; return this; } getComponent(i) { return this['xyz'[i]]; }
  addScaledVector(o, k) { return this.set(this.x + o.x * k, this.y + o.y * k, this.z + o.z * k); }
  add(o) { return this.addScaledVector(o, 1); } sub(o) { return this.addScaledVector(o, -1); } subVectors(a, b) { return this.set(a.x - b.x, a.y - b.y, a.z - b.z); }
  lerpVectors(a, b, k) { return this.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k); }
  multiplyScalar(k) { return this.set(this.x * k, this.y * k, this.z * k); } divideScalar(k) { return this.multiplyScalar(1 / k); } negate() { return this.multiplyScalar(-1); }
  dot(o) { return this.x * o.x + this.y * o.y + this.z * o.z; } lengthSq() { return this.dot(this); } length() { return Math.sqrt(this.lengthSq()); }
  distanceToSquared(o) { return (this.x - o.x) ** 2 + (this.y - o.y) ** 2 + (this.z - o.z) ** 2; } distanceTo(o) { return Math.sqrt(this.distanceToSquared(o)); }
  normalize() { return this.divideScalar(this.length() || 1); } setLength(l) { return this.normalize().multiplyScalar(l); }
  crossVectors(a, b) { return this.set(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); } cross(o) { return this.crossVectors(this, o); }
  applyQuaternion(q) { const t = new Vector3().crossVectors(q, this).multiplyScalar(2), c = new Vector3().crossVectors(q, t); return this.addScaledVector(t, q.w).add(c); }
  applyMatrix4() { return this; }
  fromBufferAttribute(a, i) { return this.set(a.getX(i), a.getY(i), a.getZ(i)); }
}
export class Quaternion {
  constructor(x = 0, y = 0, z = 0, w = 1) { Object.assign(this, { x, y, z, w }); }
  copy(o) { return Object.assign(this, { x: o.x, y: o.y, z: o.z, w: o.w }); }
  invert() { this.x *= -1; this.y *= -1; this.z *= -1; return this; }
}`;
registerHooks({ resolve: (name, context, next) => name === 'three' ? { url: 'data:text/javascript,' + encodeURIComponent(fake), shortCircuit: true } : next(name, context) });
const { Vector3, Quaternion } = await import('three');
const { createContact } = await import('../../engine/3d/contact.js');

// A trunk 60 cm long, 36 cm wide and 24 cm deep, in clothes `thick` m thick. Its front is -Z
const V = (x, y, z) => new Vector3(x, y, z), DT = 1 / 120, UPPER = 0.28, FORE = 0.26;
function trunk(thick = 0) {
  const points = [];
  for (let y = 0; y <= 0.6001; y += 0.01) for (let a = 0; a < 48; a++) points.push([Math.cos(a / 24 * Math.PI) * (0.18 + thick), y, Math.sin(a / 24 * Math.PI) * (0.12 + thick)]);
  const position = { count: points.length, getX: i => points[i][0], getY: i => points[i][1], getZ: i => points[i][2] };
  const mesh = { bindMatrix: {}, skeleton: { bones: [{ name: 'Spine' }] }, geometry: { attributes: { position, skinIndex: { getComponent: () => 0 }, skinWeight: { getComponent: (i, n) => n ? 0 : 1 } } } };
  const contact = createContact();
  contact.measure([mesh], [{ name: 'Spine', bones: ['Spine'], at: V(0, 0, 0), turn: new Quaternion(), front: true }], { upper: [], fore: [] });
  contact.place('Spine', V(0, 0, 0), new Quaternion());
  return contact;
}
// Both hands in front of the belly, the elbow hangs straight behind the line to the shoulder, so in the body
const shoulder = V(0.2, 0.5, 0), wrist = V(0.02, 0.25, -0.2);
function elbowIn(way) {
  const line = V().subVectors(wrist, shoulder), d = line.length(), x = (UPPER ** 2 - FORE ** 2 + d * d) / (2 * d);
  line.normalize(); way.addScaledVector(line, -way.dot(line)).normalize();
  return shoulder.clone().addScaledVector(line, x).addScaledVector(way, Math.sqrt(UPPER ** 2 - x * x));
}
const settle = (contact, elbow) => { let at; for (let t = 0; t < 1; t += DT) at = contact.arm('R', shoulder, elbow.clone(), wrist, DT); return at; };

test('an elbow in the body comes out of it, the arm keeps its length and the hand its place', () => {
  const contact = trunk(), elbow = elbowIn(V(-1, 0, 0.6));
  assert.ok(contact.depth(shoulder, elbow, wrist, 1) > 0.05, 'it begins in the body');
  const at = settle(contact, elbow);
  assert.ok(contact.depth(shoulder, at, wrist, 1) < 0.02, `still ${contact.depth(shoulder, at, wrist, 1)} m in the body`);
  assert.ok(Math.abs(at.distanceTo(shoulder) - UPPER) < 1e-6 && Math.abs(at.distanceTo(wrist) - FORE) < 1e-6);
  assert.deepEqual([wrist.x, wrist.y, wrist.z], [0.02, 0.25, -0.2]);
});

test('an elbow that is free is left exactly where the hold put it', () => {
  const elbow = elbowIn(V(1, -0.3, -0.2)), at = settle(trunk(), elbow);
  assert.deepEqual({ ...at }, { ...elbow });
});

test('it goes there smoothly and never jumps', () => {
  const contact = trunk(), elbow = elbowIn(V(-1, 0, 0.6));
  contact.arm('R', shoulder, elbowIn(V(1, -0.3, -0.2)), wrist, DT);
  let last = null, most = 0;
  for (let t = 0; t < 1; t += DT) { const at = contact.arm('R', shoulder, elbow.clone(), wrist, DT).clone(); if (last) most = Math.max(most, at.distanceTo(last)); last = at; }
  assert.ok(most > 0 && most < 0.08, `${most} m in one frame`);
});

test('thicker clothes hold the arm further away', () => {
  const thin = trunk(), thick = trunk(0.04), at = V(0, 0.3, -0.14);
  assert.ok(thin.deepest(at, 0) <= 0.001 && thick.deepest(at, 0) > 0.015);
});

test('a weapon in the belly is moved out ahead, one that is free or in the pocket of the shoulder stays', () => {
  const settled = (at, shoulder) => { const contact = trunk(); let to; for (let t = 0; t < 1; t += DT) to = contact.push([{ at, r: 0.004, stock: at }], DT, shoulder); return to; };
  const to = settled(V(0, 0.3, -0.06), V(0.2, 0.9, 0));
  assert.ok(to.z < -0.05 && to.z > -0.08 && Math.abs(to.x) < 0.01 && Math.abs(to.y) < 0.01, `${to.x} ${to.y} ${to.z}`);
  assert.equal(settled(V(0, 0.3, -0.3), V(0.2, 0.9, 0)).length(), 0);
  assert.equal(settled(V(0.1, 0.5, -0.09), shoulder).length(), 0);
});

test('nothing goes under the ground', () => {
  const contact = trunk(); contact.ground = 0;
  assert.ok(contact.deepest(V(1, 0.02, 0), 0.05) > 0.029);
  contact.ground = -Infinity;
  assert.ok(contact.deepest(V(1, 0.02, 0), 0.05) < 0);
});

// A thin wall right in front of somebody who stands at zero
const box = (min, max) => ({ min: V(...min), max: V(...max) }), WALL = box([-2, 0, -0.45], [2, 3, -0.35]), chest = V(0, 1.2, 0);
function room(...walls) { const contact = createContact(); contact.near(walls, V(0, 0, 0), 0, DT); return contact; }

test('a hand that went through a thin wall comes back to the side where the body is', () => {
  const contact = room(WALL), out = V();
  assert.ok(Math.abs(contact.behind(V(0, 1.2, -0.7), 0.04, chest, out) - 0.39) < 1e-9, 'right through it');
  assert.deepEqual([out.x, out.y, out.z], [0, 0, 1]);
  assert.ok(contact.behind(V(0, 1.2, -0.3), 0.04, chest) <= 0, 'in front of it');
  const to = contact.free([{ at: V(0, 1.2, -0.7), r: 0.04 }, { at: V(0.1, 1.2, -0.5), r: 0.04 }], chest, V());
  assert.ok(Math.abs(to.z - 0.39) < 1e-6 && !to.x && !to.y);
});

test('what goes past the edge of a wall is free, also far behind it', () => {
  const contact = room(box([0.3, 0, -0.45], [2, 3, -0.35]));
  assert.ok(contact.behind(V(0, 1.2, -0.8), 0.04, chest) < 0);
  assert.ok(contact.behind(V(0.6, 1.2, -0.8), 0.04, chest) > 0);
});

test('the ground under the feet is no wall, a foot in a low step goes up on it', () => {
  assert.equal(room(box([-1, -0.2, -1], [1, 0, 1])).walls.length, 0);
  const contact = room(box([-1, 0, -1], [1, 0.1, -0.2])), out = V();
  assert.ok(contact.behind(V(0, 0.07, -0.5), 0.02, V(0, 0.9, 0), out) > 0);
  assert.equal(out.y, 1);
});

test('a knee goes around to where there is room, the leg keeps its length and nothing jumps', () => {
  const contact = room(box([-2, 0, -0.35], [2, 3, -0.25])), hip = V(0.1, 0.9, 0), foot = V(0.1, 0.35, 0), knee = V(0.1, 0.62, -0.33), still = new Quaternion(), d = [knee.distanceTo(hip), knee.distanceTo(foot)];
  assert.ok(contact.behind(knee, 0.05, hip) > 0);
  contact.knee('R', hip, knee.clone(), foot, 0, still);
  let at, last = null, most = 0;
  for (let t = 0; t < 1; t += DT) { at = contact.knee('R', hip, knee.clone(), foot, DT, still); if (last) most = Math.max(most, at.distanceTo(last)); last = at.clone(); }
  assert.ok(contact.behind(at, 0.05, hip) < 0.01, `${contact.behind(at, 0.05, hip)}`);
  assert.ok(Math.abs(at.distanceTo(hip) - d[0]) < 1e-6 && Math.abs(at.distanceTo(foot) - d[1]) < 1e-6 && most < 0.06);
});

// Joints of a figure stay in the range of a human whatever a move, a blow or a fall wants (3d/joints.js of the engine)
import test from 'node:test';
import assert from 'node:assert/strict';
import { HUMAN, leg, limit, over, strain } from '../../engine/3d/joints.js';

const RAD = Math.PI / 180, SIZE = { upper: 0.434, lower: 0.442, sole: 0.08, heel: 0.055, ball: 0.135 }, NONE = { x: 0, y: 0, z: 0, w: 1 };
const about = (x, y, z, degrees) => { const s = Math.sin(degrees * RAD / 2); return { x: x * s, y: y * s, z: z * s, w: Math.cos(degrees * RAD / 2) }; };
const angle = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w))) / RAD;
const turned = (q, x, y, z) => { const a = 2 * (q.y * z - q.z * y), b = 2 * (q.z * x - q.x * z), c = 2 * (q.x * y - q.y * x); return { x: x + q.w * a + q.y * c - q.z * b, y: y + q.w * b + q.z * a - q.x * c, z: z + q.w * c + q.x * b - q.y * a }; };
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
let seed = 7;
const chance = (a = -1, b = 1) => { seed = seed * 16807 % 2147483647; return a + (b - a) * seed / 2147483647; };
const anyhow = () => { const q = { x: chance(), y: chance(), z: chance(), w: chance() }, l = Math.hypot(q.x, q.y, q.z, q.w); for (const n in q) q[n] /= l; return q; };
// A leg of one that stands, `foot` and `knee` where a move wants them, seen from the hip
const legOf = (foot, knee) => ({ P: { thigh: { x: 0, y: 0, z: 0 }, shin: { ...knee }, foot: { ...foot } }, Q: { thigh: { ...NONE }, shin: { ...NONE }, foot: { ...NONE } } });

test('a part turned anyhow ends in the range of its joint, one that is well inside is left alone', () => {
  for (const name in HUMAN) for (const side of [1, -1]) for (let i = 0; i < 400; i++) {
    const parent = anyhow(), child = anyhow();
    limit(name, side, parent, child);
    assert.ok(over(name, side, parent, child) < 1e-3, `${name} is ${over(name, side, parent, child)} rad over`);
  }
  const knee = about(1, 0, 0, -60), was = { ...knee };
  assert.equal(limit('knee', 1, NONE, knee), 0);
  assert.deepEqual(knee, was);
});
test('knees do not bend ahead and elbows do not bend back', () => {
  for (const bent of [10, 40, 90]) {
    const shin = about(1, 0, 0, bent), fore = about(1, 0, 0, -bent);
    limit('knee', 1, NONE, shin); limit('elbow', 1, NONE, fore);
    assert.ok(turned(shin, 0, -1, 0).z > -0.06, `the shin goes ${turned(shin, 0, -1, 0).z} ahead`);
    assert.ok(turned(fore, 0, -1, 0).z < 0.06, `the forearm goes ${turned(fore, 0, -1, 0).z} back`);
  }
});
test('the end of a joint is soft: nothing jumps there and it never turns the other way', () => {
  let last = null;
  for (let a = 0; a < 175; a += 1) {
    const shin = about(1, 0, 0, -a); limit('knee', 1, NONE, shin);
    if (last) assert.ok(angle(last, shin) < 1.6, `${angle(last, shin)} degrees at ${a}`);
    last = shin;
  }
});
test('the left side is the mirror of the right one', () => {
  for (const name in HUMAN) for (let i = 0; i < 100; i++) {
    const a = anyhow(), b = { x: a.x, y: -a.y, z: -a.z, w: a.w };
    limit(name, 1, NONE, a); limit(name, -1, NONE, b);
    assert.ok(Math.abs(a.x - b.x) + Math.abs(a.y + b.y) + Math.abs(a.z + b.z) + Math.abs(a.w - b.w) < 1e-6, name);
  }
});
test('whatever a move wants from a leg, bones keep their length and hip, knee and ankle their range', () => {
  for (let i = 0; i < 4000; i++) {
    const side = i % 2 ? 1 : -1, pelvis = anyhow(), { P, Q } = legOf({ x: chance() * 0.8, y: chance() * 0.8, z: chance() * 0.8 }, { x: chance() * 0.4, y: chance() * 0.4, z: chance() * 0.4 });
    Q.thigh = anyhow(); Q.foot = anyhow();
    leg(side, pelvis, P, Q, SIZE);
    for (const [name, a, b] of [['hip', pelvis, Q.thigh], ['knee', Q.thigh, Q.shin], ['ankle', Q.shin, Q.foot]]) assert.ok(over(name, side, a, b) < 1e-3, `${name} ${over(name, side, a, b)}`);
    assert.ok(Math.abs(apart(P.thigh, P.shin) - SIZE.upper) < 1e-6 && Math.abs(apart(P.shin, P.foot) - SIZE.lower) < 1e-6);
  }
});
test('a leg that broke at the knee bends ahead again and its foot stays', () => {
  const foot = { x: 0.05, y: -0.7, z: 0 }, { P, Q } = legOf(foot, { x: 0.03, y: -0.35, z: 0.25 });
  leg(1, NONE, P, Q, SIZE);
  assert.ok(P.shin.z < -0.1, `the knee is at ${P.shin.z}`);
  assert.ok(apart(P.foot, foot) < 0.01, `the foot moved ${apart(P.foot, foot)} m`);
});
test('a knee that goes around the back of the leg comes around by the front and does not jump', () => {
  let last = null, most = 0;
  for (let a = 60; a <= 300; a += 2) {   // degrees from the front
    const { P, Q } = legOf({ x: 0, y: -0.6, z: 0 }, { x: Math.sin(a * RAD) * 0.3, y: -0.3, z: -Math.cos(a * RAD) * 0.3 });
    leg(1, NONE, P, Q, SIZE);
    if (last) most = Math.max(most, apart(P.shin, last));
    last = P.shin;
  }
  assert.ok(most < 0.08, `${most} m in one step`);
});
test('an elbow is asked by the shoulder: a hold is fine, an arm turned inside out is not', () => {
  const shoulder = { x: 0.19, y: 1.4, z: 0 }, wrist = { x: 0.05, y: 1.35, z: -0.42 };
  assert.equal(strain('R', shoulder, { x: 0.24, y: 1.22, z: -0.2 }, wrist, NONE), 0);
  assert.ok(strain('R', shoulder, { x: 0.02, y: 1.56, z: -0.2 }, wrist, NONE) > 0.2);
  const m = p => ({ ...p, x: -p.x }), elbow = { x: 0.02, y: 1.56, z: -0.2 };
  assert.ok(Math.abs(strain('L', m(shoulder), m(elbow), m(wrist), NONE) - strain('R', shoulder, elbow, wrist, NONE)) < 1e-9);
});
test('without muscles only what is over goes back: a folded knee that leans aside stays folded', () => {
  const fold = about(1, 0, 0, -150), aside = about(0, 0, 1, 8), shin = { x: aside.w * fold.x, y: aside.z * fold.x, z: aside.z * fold.w, w: aside.w * fold.w };
  limit('knee', 1, NONE, shin, false);
  assert.ok(angle(shin, fold) < 9, `it went ${angle(shin, fold)} degrees from where it was folded`);
});

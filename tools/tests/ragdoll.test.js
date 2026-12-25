// A limp body: stiff bones, joints that never bend further than those of a human, limbs that do not go through each other, the ground or boxes (3d/ragdoll.js of the engine)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRagdoll } from '../../engine/3d/ragdoll.js';
import { limit } from '../../engine/3d/joints.js';

const NONE = { x: 0, y: 0, z: 0, w: 1 }, DEG = 180 / Math.PI;
let seed = 7;
const chance = (a = -1, b = 1) => { seed = seed * 16807 % 2147483647; return a + (b - a) * seed / 2147483647; };
const turned = (q, [x, y, z]) => { const a = 2 * (q.y * z - q.z * y), b = 2 * (q.z * x - q.x * z), c = 2 * (q.x * y - q.y * x); return [x + q.w * a + q.y * c - q.z * b, y + q.w * b + q.z * a - q.x * c, z + q.w * c + q.x * b - q.y * a]; };
const place = (b, of) => { const [x, y, z] = turned(b.q, of); return [b.x + x, b.y + y, b.z + z]; };
const less = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], long = a => Math.hypot(...a);

// Somebody who stands: [part, joint, side, on which one, where on it, mass, half its length down (minus = up), thickness]
const HUMAN = [['pelvis', null, 1, null, [0, 0.95, 0], 12, -0.05, 0.1], ['chest', 'back', 1, 'pelvis', [0, 0.12, 0], 26, -0.16, 0.12], ['head', 'neck', 1, 'chest', [0, 0.42, 0], 5.5, -0.1, 0.09],
  ...[-1, 1].flatMap(s => [['arm' + s, 'shoulder', s, 'chest', [s * 0.2, 0.34, 0], 2.4, 0.14, 0.05], ['fore' + s, 'elbow', s, 'arm' + s, [0, -0.28, 0], 1.5, 0.12, 0.04], ['hand' + s, 'wrist', s, 'fore' + s, [0, -0.25, 0], 0.6, 0.06, 0.03],
    ['thigh' + s, 'hip', s, 'pelvis', [s * 0.1, -0.02, 0], 8.5, 0.21, 0.08], ['shin' + s, 'knee', s, 'thigh' + s, [0, -0.43, 0], 3.6, 0.2, 0.06], ['foot' + s, 'ankle', s, 'shin' + s, [0, -0.42, 0], 1.3, 0.03, 0.035]])];
function human({ v = [0, 0, 0], y = 0, solids = [], onHit } = {}) {
  const names = HUMAN.map(h => h[0]), at = {};
  for (const [n, , , on, [x, h, z]] of HUMAN) at[n] = on ? { x: at[on].x + x, y: at[on].y + h, z: at[on].z + z } : { x, y: h + y, z };
  const bodies = HUMAN.map(([n, , , , , mass, half, r]) => ({ at: at[n], turn: NONE, mass, middle: [0, -half, 0], heavy: [mass * 0.02, mass * 0.008], balls: [[0, -half * 0.2, 0, r], [0, -half * 1.8, 0, r * 0.95]], rods: [[0, -half * 0.6, 0, 0, -half * 1.7, 0, r]], v: v.map(x => x + chance() * 0.5), spin: [chance(), chance(), chance()] }));
  const joints = HUMAN.flatMap(([n, name, side, on, place], i) => on ? [{ name, side, of: names.indexOf(on), to: i, at: place, rate: 5, first: 15, fade: 0.3, hold: 5 }] : []);
  const kin = (a, b) => HUMAN[a][3] === names[b] || HUMAN[b][3] === names[a], apart = names.flatMap((_, a) => names.slice(a + 1).flatMap((_, k) => kin(a, a + 1 + k) ? [] : [[a, a + 1 + k]]));
  return { doll: createRagdoll({ bodies, joints, apart }, { solids, ...onHit && { onHit } }), names, apart };
}
const energy = doll => doll.bodies.reduce((sum, b) => { const w = [b.wx, b.wy, b.wz], along = dot(w, turned(b.q, [0, 1, 0])); return sum + b.mass * (9.81 * b.y + (b.vx ** 2 + b.vy ** 2 + b.vz ** 2) / 2) + ((dot(w, w) - along ** 2) / b.i + along ** 2 / b.j) / 2; }, 0);
// How deep two limbs are in each other, from points along them
function deep(p, q) {
  let near = Infinity;
  const [a, b] = [p, q].map(({ body, rod }) => [place(body, rod.a), place(body, rod.b)]);
  for (let i = 0; i <= 12; i++) for (let k = 0; k <= 12; k++) near = Math.min(near, long([0, 1, 2].map(n => a[0][n] + (a[1][n] - a[0][n]) * i / 12 - b[0][n] - (b[1][n] - b[0][n]) * k / 12)));
  return p.rod.r + q.rod.r - near;
}
function fall(options, push, each) { const it = human(options); it.doll.update(1 / 60); push?.(it.doll); let n = 0; for (; n < 540 && !it.doll.asleep; n++) { it.doll.update(1 / 60); each?.(it, n); } return { ...it, frames: n }; }
const falls = (count, each) => { for (let i = 0; i < count; i++) { const way = chance(0, Math.PI * 2), hard = chance(10, 90), part = Math.floor(chance(0, HUMAN.length - 0.01)), v = [chance() * 4, chance(-1, 2), chance() * 4]; fall({ v }, doll => doll.push(part, [Math.cos(way) * hard, 0, Math.sin(way) * hard].map(x => x * Math.min(1, HUMAN[part][5] / 10))), (it, n) => each(it, n, i)); } };

test('no joint goes further than that of a human and no bone comes off in the whole fall', () => {
  let most = 0, off = 0, frames = 0, above = 0;
  falls(24, ({ doll }) => { for (const j of doll.joints) { const o = limit(j.name, j.side, j.a.q, { ...j.b.q }, false) * DEG; most = Math.max(most, o); frames++; if (o > 5) above++; off = Math.max(off, long(less(place(j.a, j.at), place(j.b, j.b.zero)))); } });
  assert.ok(above < frames * 0.003, `${(above / frames * 100).toFixed(2)} % of joints are more than 5 degrees over`);
  assert.ok(most < 30, `one went ${most.toFixed(0)} degrees over`);
  assert.ok(off < 0.01, `a bone was ${(off * 100).toFixed(1)} cm from its joint`);
});
test('limbs do not go through each other, the trunk or the ground', () => {
  let bad = 0, all = 0, under = 0;
  falls(24, ({ doll, apart }) => {
    for (const [a, b] of apart) { const [p, q] = [a, b].map(i => ({ body: doll.bodies[i], rod: doll.bodies[i].rods[0] })); all++; if (deep(p, q) > 0.03) bad++; }
    for (const b of doll.bodies) for (const { of, r } of b.balls) under = Math.max(under, r - place(b, of)[1]);
  });
  assert.ok(bad < all * 0.001, `${bad} of ${all} pairs are in each other`);
  assert.ok(under < 0.05, `something was ${(under * 100).toFixed(1)} cm under the ground`);
});
test('nothing springs back: a body without strength only loses energy, and it comes to rest', () => {
  for (let i = 0; i < 8; i++) {
    let last = Infinity, rise = 0;
    const { doll } = fall({ v: [chance() * 5, 0, chance() * 5] }, null, ({ doll }) => { const e = energy(doll); rise = Math.max(rise, e - last); last = e; });
    assert.ok(rise < 12, `it got ${rise.toFixed(1)} J from nothing`);
    assert.ok(doll.asleep, 'it lies');
    assert.ok(Math.max(...doll.bodies.map(b => b.y)) < 0.6, 'it lies low');
  }
});
test('it falls over a box and beside a wall, not into them', () => {
  const box = (a, b) => ({ min: { x: a[0], y: a[1], z: a[2] }, max: { x: b[0], y: b[1], z: b[2] } }), solids = [box([0.35, 0, -2], [0.8, 0.5, 2]), box([-2, 0, 0.45], [2, 3, 0.7])];
  let into = 0;
  for (let i = 0; i < 10; i++) fall({ v: [chance(1, 5), 0, chance(0, 3)], solids }, null, ({ doll }) => {
    for (const b of doll.bodies) for (const { of, r } of b.balls) { const [x, y, z] = place(b, of); for (const { min, max } of solids) { const d = [x - Math.max(min.x, Math.min(x, max.x)), y - Math.max(min.y, Math.min(y, max.y)), z - Math.max(min.z, Math.min(z, max.z))]; into = Math.max(into, r - long(d)); } }
  });
  assert.ok(into < 0.05, `it was ${(into * 100).toFixed(1)} cm in a box`);
});
test('one that starts in the ground or folded too far is not shot up', () => {
  const { doll } = human({ y: -0.2 });
  const middle = () => doll.bodies.reduce((sum, b) => sum + b.y * b.mass, 0) / doll.bodies.reduce((sum, b) => sum + b.mass, 0), was = middle();
  for (let i = 0; i < 120; i++) { doll.update(1 / 60); assert.ok(middle() < was + 0.25, `it is ${middle() - was} m higher`); }
});
test('joints with flesh around them stop swinging, the fall as a whole is not braked', () => {
  const run = rate => {
    const part = (y, vx, turns) => ({ at: { x: 0, y, z: 0 }, turn: NONE, mass: 2, middle: [0, -0.2, 0], heavy: [0.03, 0.01], v: [vx, 0, 0], spin: [0, 0, turns] }), doll = createRagdoll({ bodies: [part(9, 0, 0), part(8.6, 1, 6)], joints: [{ name: 'shoulder', of: 0, to: 1, at: [0, -0.4, 0], rate }] });
    for (let i = 0; i < 8; i++) doll.update(1 / 60);
    const [a, b] = doll.bodies; return { spin: long([b.wx - a.wx, b.wy - a.wy, b.wz - a.wz]), x: a.x + b.x, y: a.y + b.y };
  };
  const loose = run(0), firm = run(15);
  assert.ok(firm.spin < loose.spin * 0.3, `${firm.spin} and ${loose.spin}`);
  assert.ok(Math.abs(firm.x - loose.x) < 0.05 && Math.abs(firm.y - loose.y) < 0.05);
});
test('a joint can be let go, as a head that comes off', () => {
  const { doll } = human();
  doll.joints[1].on = false; doll.push(2, [0, 20, 20]);
  for (let i = 0; i < 60; i++) doll.update(1 / 60);
  const [, chest, head] = doll.bodies;
  assert.ok(Math.hypot(head.x - chest.x, head.y - chest.y, head.z - chest.z) > 0.7);
});
test('who listens hears hits against the ground, and a push wakes a body up', () => {
  const heard = [];
  const { doll } = fall({ onHit: (i, speed, at) => heard.push([i, speed, at]) });
  assert.ok(heard.length > 3 && heard.length < 80 && heard.every(([i, speed, at]) => i >= 0 && i < 15 && speed > 0.9 && at.length === 3), `${heard.length} hits`);
  assert.ok(doll.asleep);
  doll.push(1, [60, 20, 0]); assert.ok(!doll.asleep);
  const x = doll.bodies[1].x; for (let i = 0; i < 30; i++) doll.update(1 / 60);
  assert.ok(doll.bodies[1].x > x + 0.05);
});

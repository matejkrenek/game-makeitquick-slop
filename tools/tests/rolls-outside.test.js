// Rolls and the dodge as others see them, 3d/moves/tumble.js and dodge.js of the engine: the body lies on the ground and not over it or in it, nothing jumps, the feet stand at the end
import test from 'node:test';
import assert from 'node:assert/strict';
import { clearPose, createPose } from '../../engine/3d/moves/pose.js';
import { dodge } from '../../engine/3d/moves/dodge.js';
import { STUNTS, startStunt } from '../../engine/3d/stunts.js';

const SIDES = [['R', 1], ['L', -1]], SIZE = { hip: 0.94, upper: 0.434, lower: 0.442, ankle: 0.073, thigh: 0.111, drop: 0 }, DT = 1 / 120, ROLLS = Object.values(STUNTS).filter(k => k.of === 'roll');
const body = more => ({ own: false, dt: DT, slide: 0, pitch: 0, aim: 0, over: 0.7, rifle: false, phase: 1, skip: 0, sides: SIDES, size: SIZE, look: { x: 0, y: 1.62, z: 0 }, hips: { x: 0, y: 0.92, z: 0 }, feet: { R: { x: 0.13, y: 0, z: 0 }, L: { x: -0.13, y: 0, z: 0 } }, ...more });
const film = (kind, side, rifle = false) => {
  const s = Object.assign(startStunt(kind, { x: 0, speed: 3 }), { side, yaw: 0 }), out = [];
  for (let t = 0; t < kind.time; t += DT) { s.t = t; const p = clearPose(createPose()); p.R.x = 0.13; p.L.x = -0.13; kind.seen(p, body({ rifle }), s); out.push({ t, p }); }
  return out;
};

test('every roll has a body for others, which goes around once, near the ground, and comes back under the eyes', () => {
  for (const kind of ROLLS) for (const side of [1, -1]) {
    const shots = film(kind, side), last = shots.at(-1).p, low = Math.min(...shots.map(o => o.p.eyes.y)), way = kind.way === 'ahead' ? -1 : 1;
    assert.ok(low < -1.1 && low > -1.6, `${kind.id} ${low}`);
    let turn = 0; shots.forEach((o, i) => { if (i) turn += Math.atan2(Math.sin(o.p.chest.pitch - shots[i - 1].p.chest.pitch), Math.cos(o.p.chest.pitch - shots[i - 1].p.chest.pitch)); });
    assert.ok(Math.abs(turn - way * 2 * Math.PI) < 0.4, `${kind.id} ${turn}`);
    assert.ok(Math.hypot(last.eyes.x, last.eyes.y, last.eyes.z) < 0.05 && Math.abs(last.pelvis.pitch) < 0.1, kind.id);
  }
});
test('the feet are never under the ground and nothing jumps', () => {
  for (const kind of ROLLS) for (const side of [1, -1]) for (const rifle of [false, true]) {
    let was = null;
    for (const { t, p } of film(kind, side, rifle)) {
      for (const s of ['R', 'L']) assert.ok(p[s].y > -0.02, `${kind.id} ${s} ${t} ${p[s].y}`);
      for (const part of ['eyes', 'hands', 'R', 'L']) for (const k of ['x', 'y', 'z']) { const step = was ? Math.abs(p[part][k] - was[part][k]) : 0; assert.ok(step < (rifle && part === 'hands' ? 0.22 : 0.15), `${kind.id} ${part}.${k} ${t} ${step}`); }
      was = p;
    }
  }
});
test('the same roll over the other shoulder is its mirror', () => {
  for (const kind of ROLLS) { const vary = [0, 0, 0], a = [], b = []; for (const [side, to] of [[1, a], [-1, b]]) { const s = Object.assign(startStunt(kind, {}), { side, yaw: 0, vary }); s.t = 0.3; const p = clearPose(createPose()); kind.seen(p, body(), s); to.push(p); } assert.ok(Math.abs(a[0].chest.roll + b[0].chest.roll) < 1e-6 && Math.abs(a[0].eyes.y - b[0].eyes.y) < 1e-6, kind.id); }
});
test('after a dodge aside the other leg is still behind the one that landed, the player keeps the own legs', () => {
  for (const x of [1, -1]) {
    const run = own => { const m = dodge(), b = body({ own }); let p; for (let t = 0; t < 0.36; t += DT) { b.dodge = { n: 1, x, z: 0, t, time: 0.36 }; m.weight(b); p = clearPose(createPose()); m.pose(p, b); } return { p, b }; };
    const { p, b } = run(false), own = run(true), [lead, other] = x > 0 ? ['R', 'L'] : ['L', 'R'];
    assert.ok((p[lead].x - p[other].x) * x > 0.3, `${x} ${p.R.x} ${p.L.x}`);
    assert.ok(b.skip !== 0 && own.b.skip === 0);
  }
});

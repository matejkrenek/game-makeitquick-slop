// Steps of somebody seen from the outside: 3d/moves/walk.js of the engine
import assert from 'node:assert/strict';
import test from 'node:test';
import { stepLength } from '../../engine/3d/moves/gait.js';
import { createPose } from '../../engine/3d/moves/pose.js';
import { stand } from '../../engine/3d/moves/stand.js';
import { walk } from '../../engine/3d/moves/walk.js';

const WAYS = { ahead: [0, -1], back: [0, 1], right: [1, 0], left: [-1, 0], aslant: [-0.7071, -0.7071] };
// Two steps at a speed (m/s), after a while of walking
function steps([gx, gz], speed) {
  const move = walk(), long = stepLength(speed), dt = 1 / 240, out = [];
  for (let i = 0, phase = 0; phase < 10 * Math.PI; i++, phase += speed * dt / long * Math.PI) {
    const p = createPose(), t = i * dt;
    move.pose(p, { dt, phase, long, speed, gx, gz, aim: 0, sides: [['R', 1], ['L', -1]] });
    if (phase > 6 * Math.PI) out.push({ p, x: p.R.x + gx * speed * t, z: p.R.z + gz * speed * t });   // the right foot in the world
  }
  return out;
}

test('a foot that carries him stays where it is in the world, to every side', () => {
  for (const [name, way] of Object.entries(WAYS)) for (const speed of [1.2, 2.3]) {
    const all = steps(way, speed);
    for (let i = 1; i < all.length; i++) if (all[i].p.R.down && all[i - 1].p.R.down) assert.ok(Math.hypot(all[i].x - all[i - 1].x, all[i].z - all[i - 1].z) < 1e-3, `${name} ${speed}`);
  }
});

test('the heel lands first ahead, the toes first on the way back', () => {
  const lands = way => { const all = steps(way, 1.2), i = all.findIndex(({ p }, i) => i && p.R.down && !all[i - 1].p.R.down); return all[i].p.R.pitch; };
  assert.ok(lands(WAYS.ahead) > 0.2);
  assert.ok(lands(WAYS.back) < -0.3);
});

test('aside the hips turn where he goes, but the chest stays on the target', () => {
  const [{ p }] = steps(WAYS.right, 2.3);
  assert.ok(p.pelvis.yaw < -0.4 && Math.abs(p.chest.yaw) < 0.2);
});

const body = extra => ({ dt: 1 / 120, time: 1, phase: 0, skip: 0, long: 0.78, speed: 2.3, gx: 1, gz: 0, gust: { x: 0, z: 0 }, spin: 0, moving: 1, haste: 0, crouch: 0, pitch: 0, aim: 0, blade: 0, own: false, sides: [['R', 1], ['L', -1]], ...extra });

test('who turns straight back while going aside keeps the hips and the feet where they are', () => {
  for (let start = 0; start < 12; start++) {
    const move = walk(), b = body(), go = () => { const p = createPose(); move.weight(b); move.pose(p, b); b.phase += b.speed * b.dt / b.long * Math.PI; return p; };
    let was;
    for (let i = 0; i < 200 + start * 7; i++) was = go();
    b.gx = -1;
    for (let i = 0; i < 40; i++) { const p = go(); assert.ok(Math.abs(p.pelvis.yaw - was.pelvis.yaw) < 0.12, `hips ${start}`); for (const n of ['x', 'z']) assert.ok(Math.abs(p.R[n] - was.R[n]) < 0.12, `foot ${start} ${i}`); was = p; }
    assert.ok(was.pelvis.yaw < -0.6);
  }
});

test('the first step is that of the leg on the side of the way, for others only', () => {
  const first = (gx, gz, own) => { const move = walk(), b = body({ gx, gz, own, speed: 0, moving: 0 }), p = createPose(); move.weight(b); b.speed = 0.5; move.weight(b); b.phase += 0.3; move.pose(p, b); return p.R.down < 0.5 ? 'R' : p.L.down < 0.5 ? 'L' : ''; };
  assert.deepEqual([first(1, 0), first(-1, 0), first(0, -1), first(0, 1)], ['R', 'L', 'R', 'L']);
  const b = body({ own: true, speed: 0, moving: 0 }), move = walk(); move.weight(b); b.speed = 1; move.weight(b);
  assert.equal(b.phase, 0);
});

test('the trunk, the head and the hands work with the steps, less while aiming, and never on the own body', () => {
  const range = extra => { const move = walk(), low = {}, high = {}; for (let i = 0; i < 400; i++) { const p = createPose(), b = body({ gx: 0, gz: -1, phase: i / 400 * 4 * Math.PI, ...extra }); move.pose(p, b); if (i > 100) for (const k of ['chest', 'head', 'hands']) { low[k] = Math.min(low[k] ?? 9, p[k].yaw); high[k] = Math.max(high[k] ?? -9, p[k].yaw); } } return k => high[k] - low[k]; };
  const free = range(), aims = range({ aim: 1 }), own = range({ own: true });
  for (const k of ['chest', 'head', 'hands']) { assert.ok(free(k) > 0.03, k); assert.ok(aims(k) < free(k), k); }
  assert.equal(own('head') + own('hands'), 0);
});

test('over the sights of a long weapon the head leans to the stock, over a pistol and on the own body it does not', () => {
  const lean = extra => { const move = stand(); let p; for (let i = 0; i < 120; i++) move.pose(p = createPose(), body({ speed: 0, moving: 0, aim: 1, ...extra })); return p.head; };
  assert.ok(lean({ blade: 0.5 }).x > 0.03 && lean({ blade: 0.5 }).roll < -0.2);
  assert.equal(lean({ blade: 0 }).x, 0);
  assert.equal(lean({ blade: 0.5, own: true }).x, 0);
});

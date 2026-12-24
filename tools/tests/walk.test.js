// Steps of somebody seen from the outside: 3d/moves/walk.js of the engine
import assert from 'node:assert/strict';
import test from 'node:test';
import { stepLength } from '../../engine/3d/moves/gait.js';
import { createPose } from '../../engine/3d/moves/pose.js';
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

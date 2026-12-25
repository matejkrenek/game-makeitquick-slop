// The jump of the whole body, 3d/moves/jump.js of the engine, with a person who jumps as in person.js, without a picture
import test from 'node:test';
import assert from 'node:assert/strict';
import { jump as createJump } from '../../engine/3d/moves/jump.js';
import { clearPose, createPose } from '../../engine/3d/moves/pose.js';

const DT = 1 / 60, ANKLE = 0.075, SIZE = { upper: 0.43, lower: 0.42, ankle: ANKLE, thigh: 0.09, drop: 0 }, HIP = 0.9, SIDES = [['R', 1], ['L', -1]];
// 2.9 m/s up, then only the fall. speed = ahead, m/s, floor = where he lands, push = m/s up at the start
function jump({ speed = 0, dt = DT, floor = 0, push = 2.9, own = false } = {}) {
  const move = createJump(), p = createPose(), seen = [], b = { dt, sides: SIDES, size: SIZE, own, speed, vx: 0, vz: -speed, gx: 0, gz: -1, phase: 1, skip: 0, flying: false, airTime: 0, vy: 0, over: 0, landed: 9, fell: 0, hips: { x: 0, y: HIP, z: 0.02 }, feet: { R: { x: 0.13, y: ANKLE, z: 0.23 }, L: { x: -0.13, y: ANKLE, z: -0.02 } } };
  const step = (air, vy, y) => {
    if (air) { b.airTime = b.flying ? b.airTime + dt : dt; b.vy = vy; b.over = y - floor; b.fell = Math.max(0, -vy); } else { b.landed = b.flying ? 0 : b.landed + dt; b.vy = b.over = 0; }
    b.flying = air;
    clearPose(p);
    for (const [s, o] of SIDES) { p[s].x = o * 0.13; p[s].z = o * 0.125 + 0.1; }
    if (move.weight(b)) move.pose(p, b);
    b.hips.y = HIP + (own ? 0 : p.eyes.y);
    const at = { y, sag: -p.eyes.y, chest: p.chest.pitch, pelvis: p.pelvis.pitch, head: p.head.pitch, hands: p.hands.y, muzzle: p.hands.pitch };
    for (const [s] of SIDES) { b.feet[s].x = p[s].x; b.feet[s].y = p[s].y + ANKLE; b.feet[s].z = p[s].z; at[s] = { x: p[s].x, y: p[s].y, z: p[s].z, over: p[s].y + y - floor, down: p[s].down }; }
    seen.push(at);
  };
  step(false, 0, 0);
  for (let vy = push - 9.81 * dt, y = vy * dt; y > floor || vy > 0; vy -= 9.81 * dt, y += vy * dt) step(true, vy, y);
  const lands = seen.length;
  for (let t = 0; t < 1.6; t += dt) step(false, 0, floor);
  return { seen, lands };
}

test('the body dips, pushes and is where the person is before the top of the jump is over', () => {
  for (const speed of [0, 5.6]) {
    const { seen, lands } = jump({ speed }), body = seen.map(s => s.y - s.sag);
    assert.ok(Math.min(...body.slice(0, 12)) < (speed ? -0.03 : -0.1), `dips at ${speed}`);
    assert.ok(seen.slice(26, lands).every(s => Math.abs(s.sag) < 0.01), `flies as the person at ${speed}`);
    assert.ok(Math.max(...body) > 0.34 && Math.max(...body) < 0.45);
  }
});

test('the landing is taken over by the legs, deeper from higher, and then he stands again', () => {
  const low = jump(), high = jump({ floor: -1 }), deep = r => Math.max(...r.seen.slice(r.lands).map(s => s.sag));
  assert.ok(deep(low) > 0.1 && deep(low) < 0.2, String(deep(low)));
  assert.ok(deep(high) > deep(low) && deep(high) < 0.3);
  assert.ok(low.seen.at(-1).sag === 0 && low.seen.at(-1).R.down === 1);
});

test('nothing jumps from frame to frame and no foot goes under the ground', () => {
  for (const speed of [0, 2, 5.6]) for (const dt of [1 / 30, 1 / 60, 1 / 180]) {
    const { seen } = jump({ speed, dt });
    seen.forEach((s, i) => {
      for (const n of ['R', 'L']) assert.ok(s[n].over > -0.001, `${speed} m/s, ${dt}: ${n} at ${s[n].over}`);
      if (i) assert.ok(Math.abs((s.y - s.sag) - (seen[i - 1].y - seen[i - 1].sag)) < 5.5 * dt + 0.005, `${speed} m/s, ${dt}: frame ${i}`);
      assert.ok(Number.isFinite(s.sag + s.R.x + s.R.y + s.R.z + s.L.x + s.L.y + s.L.z));
    });
  }
});

test('out of a run one knee goes first, standing both legs do nearly the same', () => {
  const apart = r => Math.max(...r.seen.slice(0, r.lands).map(s => Math.abs(s.R.z - s.L.z)));
  assert.ok(apart(jump({ speed: 5.6 })) > 0.55, String(apart(jump({ speed: 5.6 }))));
  assert.ok(apart(jump()) < 0.35, String(apart(jump())));
});

test('after a fall over an edge there is no push, and the own body of the player never holds its feet on the ground for long', () => {
  const edge = jump({ push: 0.1, floor: -1, speed: 2 });
  assert.ok(edge.seen.slice(0, edge.lands).every(s => s.sag === 0));
  const own = jump({ own: true });
  assert.ok(own.seen[14].R.over > 0.1);
});

test('the head, the shoulders and the hands jump too, and only in somebody seen from outside', () => {
  for (const speed of [0, 5.6]) {
    const { seen, lands } = jump({ speed }), all = k => seen.map(s => s[k]), most = (k, a, b) => Math.max(...all(k).slice(a, b)), least = (k, a, b) => Math.min(...all(k).slice(a, b));
    assert.ok(least('hands', 0, 8) < -0.01 && most('hands', 8, lands) > 0.03 && least('hands', lands) < -0.02, `hands ${speed}`);
    assert.ok(most('chest', 8, lands) > 0.05 && least('chest', lands) < -0.15 && least('head', lands) < -0.05, `trunk ${speed}`);
    seen.forEach((s, i) => { if (i) for (const k of ['chest', 'pelvis', 'head', 'muzzle']) assert.ok(Math.abs(s[k] - seen[i - 1][k]) < 0.12, `${k} at ${speed}, frame ${i}`); });
  }
  assert.ok(jump({ own: true }).seen.every(s => !s.head && !s.hands && !s.muzzle));
});

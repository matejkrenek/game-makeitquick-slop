// The jump of the whole body, 3d/moves/leap.js of the engine: with the real person, without a picture
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLeap } from '../../engine/3d/moves/leap.js';

const DT = 1 / 60, UPPER = 0.43, LOWER = 0.42, ANKLE = 0.075, HIP = 0.92;
// A jump as person.js does it: 2.9 m/s up, then only the fall. speed = ahead, m/s
function jump({ speed = 0, dt = DT, leap = createLeap(), floor = 0 } = {}) {
  const feet = { R: { x: 0.12, y: ANKLE, z: 0.15 }, L: { x: -0.12, y: ANKLE, z: -0.1 } }, seen = [], step = (air, vy, y, phase = 1) => {
    leap.update(dt, { air, vy, height: air ? y - floor : 0, vx: 0, vz: -speed, phase, stance: 0.4, feet, ankle: ANKLE });
    const at = { y, sag: leap.sag, flying: leap.flying };
    for (const s of ['R', 'L']) {
      const o = s === 'R' ? 1 : -1, hip = { x: o * 0.09, y: HIP - leap.sag, z: 0.02 }, foot = { x: o * 0.13, y: ANKLE, z: -o * -0.12 }, { pitch } = leap.leg(s, hip, foot, UPPER, LOWER);
      Object.assign(feet[s], foot); at[s] = { ...foot, over: foot.y + y - floor, pitch };
    }
    seen.push(at);
  };
  step(false, 0, 0);
  for (let vy = 2.9 - 9.81 * dt, y = vy * dt; y > floor || vy > 0; vy -= 9.81 * dt, y += vy * dt) step(true, vy, y);
  const lands = seen.length;
  for (let t = 0; t < 1.5; t += dt) step(false, 0, floor);
  return { seen, lands, leap };
}

test('the body dips, pushes and is where the person is before the top of the jump is over', () => {
  for (const speed of [0, 5.6]) {
    const { seen, lands } = jump({ speed }), body = seen.map(s => s.y - s.sag);
    assert.ok(Math.min(...body.slice(0, 12)) < (speed ? -0.03 : -0.1), `dips at ${speed}`);
    assert.ok(seen.slice(26, lands).every(s => Math.abs(s.sag) < 0.01), `flies as the person at ${speed}`);
    assert.ok(Math.max(...body) > 0.35 && Math.max(...body) < 0.45);
  }
});

test('the landing is taken over by the legs, deeper from higher, and then he stands again', () => {
  const low = jump(), high = jump({ floor: -1 }), deep = r => Math.max(...r.seen.slice(r.lands).map(s => s.sag));
  assert.ok(deep(low) > 0.1 && deep(low) < 0.2, String(deep(low)));
  assert.ok(deep(high) > deep(low) && deep(high) < 0.3);
  assert.ok(low.seen.at(-1).sag < 0.01 && low.seen.at(-1).flying === 0);
});

test('nothing jumps from frame to frame and no foot goes under the ground', () => {
  for (const speed of [0, 2, 5.6]) for (const dt of [1 / 30, 1 / 60, 1 / 180]) {
    const { seen } = jump({ speed, dt });
    seen.forEach((s, i) => {
      for (const n of ['R', 'L']) assert.ok(s[n].over > ANKLE - 0.03, `${speed} m/s, ${dt}: ${n} at ${s[n].over}`);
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

test('after a fall over an edge there is no push', () => {
  const leap = createLeap(), feet = { R: { x: 0.1, y: ANKLE, z: 0 }, L: { x: -0.1, y: ANKLE, z: 0 } };
  for (let t = 0; t < 0.3; t += DT) { leap.update(DT, { air: true, vy: -9.81 * t, height: 1 - 4.9 * t * t, vx: 0, vz: -2, phase: 1, stance: 0.5, feet, ankle: ANKLE }); assert.equal(leap.sag, 0); }
});

// The mall: its lines are run by the body of the engine, both ways and on both halves, then its escalators, glass and railings
import test from 'node:test';
import assert from 'node:assert/strict';
import { DT, crash, onMap } from './lines.js';
import * as plan from '../../duel/maps/mall/plan.js';

const { UP } = plan, { body } = onMap(plan);

test('The escalator is run up and down without a stop and without a flight', () => {
  const p = body(-15.9, -6.4, -Math.PI / 2);   // looks east
  let air = 0, slow = 0;
  for (let t = 0; t < 1.8; t += DT) { p.update(DT, { x: 0, y: -1 }, false, true); if (p.airborne) air++; if (t > 0.4 && p.speed < 4.5) slow++; }
  assert.ok(Math.abs(p.position.y - UP) < 0.05 && !air && !slow, `${p.position.y} ${air} ${slow}`);
  p.yaw = Math.PI / 2;
  for (let t = 0; t < 1.9; t += DT) { p.update(DT, { x: 0, y: -1 }, false, true); if (p.airborne) air++; }
  assert.ok(p.position.y < 0.05 && !air, `${p.position.x} ${p.position.y} ${air}`);
});

test('A shop window stops who walks into it and not who runs', () => {
  for (const [run, out] of [[false, false], [true, true]]) {
    const p = body(-8.3, -4, 0);
    for (let t = 0; t < 2.4; t += DT) { crash(p); p.update(DT, { x: 0, y: -1 }, false, run); }
    assert.equal(p.position.z < -7.4, out, `${run} ${p.position.z}`);
  }
});

test('Over the railing one falls from the gallery and never hangs on it', () => {
  const p = body(-8, -6.6, Math.PI);
  p.position.y = UP; p.update(DT);
  let vaulted = null, fell = 0;
  p.onVault = plan => { vaulted = plan; }; p.onLand = speed => { fell = Math.max(fell, speed); };
  for (let t = 0; t < 2.4; t += DT) { if (!vaulted && p.position.z > -6.1) p.jump(); p.update(DT, { x: 0, y: -1 }, false, true); }
  assert.ok(vaulted?.falls && fell > 5 && p.position.y < 0.05 && p.position.z > -4, `${vaulted?.kind} ${fell} ${p.position.y} ${p.position.z}`);
});

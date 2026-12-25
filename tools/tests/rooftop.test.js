// The rooftop: its lines are run by the body of the engine, both ways and on both halves
import test from 'node:test';
import assert from 'node:assert/strict';
import { DT, onMap } from './lines.js';
import * as plan from '../../duel/maps/rooftop/plan.js';

const { TOP } = plan, { body } = onMap({ START: [-14, -3], ...plan });

test('Stairs are run up and down without a stop and without a flight', () => {
  const p = body(11.6, 0, Math.PI / 2);   // looks west
  let air = 0, slow = 0;
  for (let t = 0; t < 1.6; t += DT) { p.update(DT, { x: 0, y: -1 }, false, true); if (p.airborne) air++; if (t > 0.4 && p.speed < 4.5) slow++; }
  assert.ok(Math.abs(p.position.y - TOP) < 0.05 && !air && !slow, `${p.position.y} ${air} ${slow}`);
  p.yaw = -Math.PI / 2;
  for (let t = 0; t < 2.2; t += DT) { p.update(DT, { x: 0, y: -1 }, false, true); if (p.airborne) air++; }
  assert.ok(p.position.y < 0.05 && p.position.x > 10.5 && !air, `${p.position.x} ${p.position.y} ${air}`);
});

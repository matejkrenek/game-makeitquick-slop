// The park: its lines are run by the body of the engine, both ways and on both halves, and its slopes are as smooth as they look
import test from 'node:test';
import assert from 'node:assert/strict';
import { DT, onMap } from './lines.js';
import * as plan from '../../duel/maps/park/plan.js';

const { TOP, THINGS, SURFACES, WATER } = plan, { body } = onMap(plan);

test('The bridge is run over without a stop and without a flight', () => {
  const p = body(-9.4, 0, -Math.PI / 2);   // looks east
  let air = 0, slow = 0, high = 0;
  for (let t = 0; t < 3.6; t += DT) { p.update(DT, { x: 0, y: -1 }, false, true); if (p.airborne) air++; if (t > 0.4 && p.position.x < 8 && p.speed < 4.5) slow++; high = Math.max(high, p.position.y); }
  assert.ok(Math.abs(high - TOP) < 0.05 && !air && !slow && p.position.x > 7.6 && p.position.y < 0.05, `${high} ${air} ${slow} ${p.position.x} ${p.position.y}`);
});

test('A slope is run up and down with the feet on it', () => {
  const p = body(-10.4, -8.2, -Math.PI / 2);
  let air = 0, off = 0, high = 0;
  for (let t = 0; t < 1.5; t += DT) {
    p.update(DT, { x: 0, y: -1 }, false, true); if (p.airborne) air++;
    const { x, y } = p.position, slope = x < -9.7 || x > -4.6 ? 0 : x < -7.9 ? (x + 9.7) / 1.8 : x < -6.4 ? 1 : (-4.6 - x) / 1.8;
    off = Math.max(off, Math.abs(y - slope)); high = Math.max(high, y);
  }
  assert.ok(!air && off < 0.27 && high > 0.97 && p.position.x > -3, `${air} ${off} ${high} ${p.position.x}`);
});

test('Water is heard in the stream and in the fountains, and one gets out of them', () => {
  assert.equal(SURFACES.water, 'puddle');
  const rims = THINGS.filter(o => o.kind === 'rim');
  assert.ok(rims.every(o => o.max[1] - WATER <= 0.12));
});

test('A jump on a slope is a jump, not a climb onto the rest of it', () => {
  const p = body(-10.6, -8.2, -Math.PI / 2), done = [];
  p.onJump = () => done.push('jump'); p.onVault = () => done.push('vault');
  for (let t = 0; t < 1; t += DT) { p.update(DT, { x: 0, y: -1 }, false, true); if (p.position.x > -9.1 && !done.length) p.jump(); }
  assert.deepEqual(done, ['jump']);
});

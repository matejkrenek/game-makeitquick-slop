// The zombie that comes along the ceiling: up, over the player, down on them, and what makes it fall. Without a picture
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAbove } from '../../arena/above.js';
import { createHeights } from '../../arena/heights.js';
import { pack, unpack } from '../../arena/herd.js';
import { ABOVE, OVER } from '../../arena/waves.js';
import { createFlow } from '../../engine/3d/flow.js';

const DT = 1 / 60, HIGH = 3.1, box = (min, max) => ({ min: { x: min[0], y: min[1], z: min[2] }, max: { x: max[0], y: max[1], z: max[2] } });
// Two rooms with a door between them, a bed in the first one
const HOUSE = [box([-6, HIGH, -11], [6, 3.5, 6]), box([-6, 0, -4.1], [-0.6, HIGH, -3.9]), box([0.6, 0, -4.1], [6, HIGH, -3.9]), box([-0.6, 2.2, -4.1], [0.6, HIGH, -3.9]), box([-1, 0, 0.6], [1, 0.7, 2])];
function world(walls) {
  const area = { min: [-6, -11], max: [6, 6] }, person = { position: { x: 0, y: 0, z: -8 }, height: 1.7, gait: { vx: 0, vz: 0 } }, done = [], heights = createHeights(() => walls);
  let blow = 0;
  const one = { position: { x: 0, y: 0, z: 4 }, yaw: 0, scale: 1, vx: 0, vz: 0, over: 0, leaps: 0, down: false, gone: new Set(), get striking() { return blow > 0; }, move(vx, vz, dt) { this.vx = vx; this.vz = vz; this.position.x += vx * dt; this.position.z += vz * dt; }, data: { net: 1, pace: 1, slow: 0, thrown: 0, wander: 0, crawls: false } };
  const above = createAbove({ createFlow, walls: () => walls, heights, blow(o, id) { done.push(id); blow = id === 'dangle' ? 0.62 : 0.95; }, drop(o, dt) { const d = o.data; d.falls = (d.falls ?? 0) + 9.8 * dt; o.position.y = Math.max(0, o.position.y - d.falls * dt); if (!o.position.y) d.falls = 0; } });
  above.enter(area); above.start(one); one.data.roof.again = 0;
  const ground = createFlow({ ...area, solids: walls, radius: 0.34 });
  return { one, person, done, above, step() { blow -= DT; one.data.wander += DT; return above.step(one, DT, person, true, [one], ground); } };
}

test('it goes up, crawls through a door over things and lets itself fall on the player', () => {
  const { one, person, done, step } = world(HOUSE);
  let top = 0, door = 9, time = 0;
  for (; time < 20 && !done.includes('pounce'); time += DT) {
    step(); top = Math.max(top, one.position.y);
    if (Math.abs(one.position.z + 4) < 0.1) door = Math.min(door, one.position.y);
    if (one.data.roof.state === 'ceiling') assert.equal(one.over, 1);
  }
  assert.ok(time < 9, 'it is there soon'); assert.ok(Math.abs(top - (HIGH - OVER)) < 0.1, 'under the ceiling');
  assert.ok(door < 2.2 - OVER + 0.35, 'it ducks under the wall over a door'); assert.deepEqual(done, ['dangle', 'pounce']);
  for (let t = 0; t < 1.2; t += DT) step();
  assert.equal(one.position.y, 0); assert.equal(one.over, 0); assert.equal(one.data.roof.state, 'floor'); assert.ok(one.data.roof.again > ABOVE.again[0] - 1.5, 'it stays down for a while');
  assert.ok(Math.hypot(one.position.x - person.position.x, one.position.z - person.position.z) < 1.2, 'where the player is');
});
test('shot down or without a leg it is on the floor again, and without a ceiling or an arm it never goes up', () => {
  for (const fell of [o => { o.down = true; }, o => { o.data.crawls = true; }]) {
    const { one, step } = world(HOUSE);
    for (let t = 0; t < 1.5; t += DT) step();
    assert.equal(one.data.roof.state, 'ceiling'); fell(one);
    assert.equal(step(), false); assert.equal(one.over, 0); assert.equal(one.data.roof.state, 'floor');
  }
  const open = world(HOUSE.slice(1)), armless = world(HOUSE);
  armless.one.gone.add('fore_L');
  for (let t = 0; t < 3; t += DT) for (const w of [open, armless]) assert.equal(w.step(), false);
});
test('others in the same game see where it hangs', () => {
  const at = { net: 3, x: 1, y: 2.2, z: -4, yaw: 1 }, s = unpack(pack([{ ...at, over: 1 }, { ...at, net: 4, leaps: 1, runs: true }, { ...at, net: 5 }]));
  assert.deepEqual([3, 4, 5].map(n => [s.get(n).over, s.get(n).leaps, s.get(n).runs]), [[1, 0, false], [0, 1, true], [0, 0, false]]);
});

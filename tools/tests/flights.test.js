// Flights of the camera behind the main menu: slow and without quick turns, a restless picture makes people sick
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../../duel/maps/list.js';
import { MAPS as DEAD } from '../../arena/maps/list.js';
import { boxesOf, planFloor } from '../../arena/maps/plan.js';
import { boxesOf as towerBoxes, planTower } from '../../arena/maps/tower/plan.js';
import { FLIGHTS, FLOOR, ORDER, SPEED, pathOf } from '../../game/flights.js';

const DT = 1 / 60, TURN = 11, JERK = 14, { hypot, acos, min, PI } = Math;   // degrees a second, how quickly that may change in a second

for (const [id, list] of Object.entries(FLIGHTS)) test('flights of ' + id, () => {
  assert.ok(MAPS[id] ?? DEAD[id]);
  for (const [n, flight] of list.entries()) {
    const path = pathOf(flight);
    assert.ok(path.lasts > 6 && path.lasts < 22, `${n} lasts ${path.lasts}`);
    let last = null, way = null, turned = null, most = 0;
    for (let t = 0; t <= path.lasts; t += DT) {
      const eye = [], look = [];
      path.at(t, eye, look);
      const to = look.map((v, i) => v - eye[i]), far = hypot(...to), dir = to.map(v => v / far);
      assert.ok(far > 1.5, `${n} looks too near`);
      if (last) {
        const v = hypot(...eye.map((e, i) => e - last[i])) / DT, turn = acos(min(1, dir.reduce((s, d, i) => s + d * way[i], 0))) * 180 / PI / DT;
        if (t < path.lasts - DT) assert.ok(Math.abs(v - SPEED) < SPEED * 0.1, `${n} speed ${v}`);
        if (turned !== null) assert.ok(Math.abs(turn - turned) / DT < JERK, `${n} jerks ${Math.abs(turn - turned) / DT} at ${t}`);
        most = Math.max(most, turned = turn);
      }
      last = eye; way = dir;
    }
    assert.ok(most < TURN, `${n} turns ${most} degrees a second`);
  }
});

test('every map behind the menu has its flights', () => { for (const id of ORDER) assert.equal(FLIGHTS[id]?.length, 2, id); });

// These floors are made from a number, so a change of how they are planned moves what stands there
for (const [id, boxes] of [['hospital', boxesOf(planFloor(FLOOR))], ['tower', towerBoxes(planTower(FLOOR))]]) test('nothing stands in the flights of ' + id, () => {
  const NEAR = 0.25;   // m
  for (const [n, flight] of FLIGHTS[id].entries()) {
    const path = pathOf(flight), eye = [];
    for (let t = 0; t <= path.lasts; t += 0.1) {
      path.at(t, eye, []);
      const [x, , z] = eye;
      assert.ok(!boxes.some(({ min: a, max: b }) => a.y < 2 && x > a.x - NEAR && x < b.x + NEAR && z > a.z - NEAR && z < b.z + NEAR), `${n} goes through something at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
});

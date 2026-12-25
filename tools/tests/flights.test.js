// Flights of the camera behind the main menu: slow and without quick turns, a restless picture makes people sick
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../../duel/maps/list.js';
import { FLIGHTS, SPEED, pathOf } from '../../game/flights.js';

const DT = 1 / 60, TURN = 11, JERK = 14, { hypot, acos, min, PI } = Math;   // degrees a second, how quickly that may change in a second

for (const [id, list] of Object.entries(FLIGHTS)) test('flights of ' + id, () => {
  assert.ok(MAPS[id]);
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

// The alarm of the zombie mode, arena/alarm.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALARM, createAlarm } from '../../arena/alarm.js';

const go = (alarm, s, seen = () => {}) => { for (let t = 0; t < s; t += 1 / 60) { alarm.update(1 / 60); seen(alarm.mood); } };
test('lamps go out, red ones flash slowly with the siren, and all of it ends', () => {
  let fell = 0; const howls = [], alarm = createAlarm({ siren: f => howls.push(f), falls: () => fell++ });
  go(alarm, 5); assert.deepEqual([alarm.mood, howls.length, fell], [{ power: 1, red: 0 }, 0, 0]);
  alarm.set(true); alarm.set(true); go(alarm, ALARM.dies + 0.1);
  assert.deepEqual([alarm.mood.power, alarm.mood.red, fell], [0, 0, 1]);
  let rises = 0, up = false;
  go(alarm, 20, ({ power, red }) => { assert.equal(power, 0); if (red > 0.5 !== up) { up = !up; rises += up; } });
  assert.ok(ALARM.every >= 0.5 && rises >= 10 && rises <= 20 / ALARM.every + 1);
  assert.ok(Math.abs(howls.length - rises) <= 1 && howls[0] === 1 && howls.at(-1) === ALARM.quiet);
  alarm.set(false); const n = howls.length; go(alarm, ALARM.back + 0.2);
  assert.deepEqual([alarm.mood, howls.length], [{ power: 1, red: 0 }, n]);
  alarm.set(true); go(alarm, 3); alarm.reset(); assert.deepEqual(alarm.mood, { power: 1, red: 0 });
  alarm.jump(true); assert.deepEqual([alarm.mood, fell], [{ power: 0, red: 0 }, 2]); alarm.jump(false); go(alarm, 0.1); assert.deepEqual(alarm.mood, { power: 1, red: 0 });
});

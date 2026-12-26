// What the game says about a player: nothing without their permission
import assert from 'node:assert/strict';
import test from 'node:test';
import { createReports } from '../../game/reports.js';
import { createSettings } from '../../ui/settings.js';

function made({ able = true, kept = {} } = {}) {
  const store = { getItem: k => kept[k] ?? null, setItem(k, v) { kept[k] = v; }, removeItem(k) { delete kept[k]; } }, sent = [], clock = { ms: 0 };
  const settings = createSettings(store), reports = createReports({ settings, store, able: () => able, send: async body => { sent.push(body); throw new Error('no internet'); }, now: () => clock.ms, key: 'k', game: 'g' });
  return { settings, reports, sent, clock, kept, names: () => sent.map(s => s.event) };
}
const all = r => { r.begin(); r.opened('zombies'); r.tell('zombies_finished', { wave: 3 }); r.end(); };

test('nothing is sent before the answer, after a refusal or where it cannot be', () => {
  const one = made();
  assert.ok(one.reports.asks); all(one.reports);
  one.reports.answer(false); all(one.reports);
  assert.ok(!one.reports.asks); assert.deepEqual(one.sent, []); assert.ok(!('player-number' in one.kept));
  const app = made({ able: false, kept: { settings: '{"telemetry":"on"}' } });
  assert.ok(!app.reports.asks); all(app.reports); assert.deepEqual(app.sent, []);
});
test('who allowed it is counted once in a visit, with one number', () => {
  const { reports, clock, names, sent, kept } = made();
  reports.begin(); reports.answer(true); reports.begin();
  clock.ms = 60000; reports.seen(false); clock.ms = 600000; reports.seen(true); clock.ms = 660000;
  reports.opened('teams', true); reports.left(); reports.end();
  assert.deepEqual(names(), ['visit_started', 'mode_opened', 'visit_ended']);
  assert.deepEqual([sent[1].properties.mode, sent[1].properties.friends, sent[1].properties.minutes, sent[2].properties.mode], ['teams', true, 2, 'menu'], 'a hidden game is not played');
  assert.equal(new Set(sent.map(s => s.distinct_id)).size, 1);
  assert.ok(!made({ kept }).reports.asks, 'the answer is remembered');
});
test('turning it off in the settings forgets the number', () => {
  const { reports, settings, kept, sent } = made();
  reports.begin(); reports.answer(true); settings.set('telemetry', 'off'); reports.tell('x');
  assert.equal(sent.length, 1); assert.ok(!('player-number' in kept));
  settings.set('telemetry', 'on');
  assert.notEqual(sent[1].distinct_id, sent[0].distinct_id);
});

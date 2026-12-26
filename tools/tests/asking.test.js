// When the player is asked how the game was, and how the answers go out
import assert from 'node:assert/strict';
import test from 'node:test';
import { createAsking, EVERY } from '../../game/asking.js';
import { createReports } from '../../game/reports.js';
import { createSettings } from '../../ui/settings.js';

const storeOf = (kept = {}) => ({ getItem: k => kept[k] ?? null, setItem(k, v) { kept[k] = v; }, removeItem(k) { delete kept[k]; } });
const games = (asking, most = 50) => { for (let n = 1; n <= most; n++) { asking.played('free'); if (asking.due) return n; } return 0; };

test('it asks after every third game, less often who closes it, and remembers it', () => {
  const store = storeOf(), asking = createAsking({ able: () => true, store });
  assert.equal(asking.due, ''); assert.equal(games(asking), EVERY); assert.equal(asking.due, 'free');
  asking.ends(true); assert.equal(asking.due, ''); assert.equal(games(asking), EVERY);
  asking.ends(false); assert.equal(games(createAsking({ able: () => true, store })), EVERY * 2);
  asking.ends(true); assert.equal(games(asking), EVERY);
});
test('who does not share their progress is not asked', () => assert.equal(games(createAsking({ able: () => false, store: storeOf() })), 0));

test('answers are sent by hand, an e-mail never with the number of the player', async () => {
  const kept = {}, store = storeOf(kept), settings = createSettings(store), sent = [];
  let ok = true, able = true;
  const reports = createReports({ settings, store, able: () => able, send: async body => { sent.push(body); return { ok }; } });
  assert.equal(await reports.answers('game_rated', { fun: 5 }), 'sent');
  assert.ok(!('player-number' in kept), 'without the permission no number is kept');
  reports.answer(true);
  await reports.answers('game_rated', { fun: 5 }); await reports.answers('feedback_given', { mail: 'a@b.cz' });
  assert.equal(sent.at(-2).distinct_id, kept['player-number']); assert.notEqual(sent.at(-1).distinct_id, kept['player-number']);
  ok = false; assert.equal(await reports.answers('x', {}), 'lost');
  able = false; assert.equal(await reports.answers('x', {}), 'off');
});

// Looking for players in more modes at once, game/find.js
import assert from 'node:assert/strict';
import test from 'node:test';
import { createFind, gamesOf } from '../../game/find.js';

const tick = () => new Promise(done => setImmediate(done));
function player(kept = null) {
  const looks = [], done = [], store = { kept, getItem() { return this.kept; }, setItem(key, v) { this.kept = v; } };
  const find = createFind({ store, offers: game => ({ game }), done: (room, game) => done.push([room, game]), look(list, signal) { return new Promise((found, fail) => { looks.push({ list, signal, found, fail }); signal.onabort = () => fail(Object.assign(new Error(), { code: 'closed' })); }); } });
  return { find, looks, done, store };
}
test('only games that can be played by so many are looked for', () => {
  assert.deepEqual(gamesOf({ modes: ['arena', 'free', 'teams'], men: [2, 3, 4, 5] }), ['zombies2', 'zombies3', 'zombies', 'duel', 'trio', 'four', 'five', 'teams']);
  assert.deepEqual(gamesOf({ modes: ['free', 'teams'], men: [2, 5] }), ['duel', 'five']);
  assert.deepEqual(gamesOf({ modes: ['teams'], men: [2] }), []);
});
test('what was found is told once with its game, the rest is given up', async () => {
  const { find, looks, done } = player(), room = {};
  find.start(['duel', 'teams']); find.offer(game => game === 'teams', { map: 'port' });
  assert.deepEqual(looks[0].list.map(o => [o.game, o.max, o.data.map]), [['duel', 2, undefined], ['teams', 4, 'port']]);
  looks[0].found({ room, at: 1 }); await tick();
  assert.deepEqual([done.length, done[0][0] === room, done[0][1], find.on], [1, true, 'teams', false]);
});
test('a search can be called off, also when somebody comes just then', async () => {
  const { find, looks, done } = player();
  let left = 0;
  find.start(['duel']); looks[0].found({ room: { leave() { left++; } }, at: 0 }); find.stop(); await tick();
  assert.deepEqual([left, done.length, find.on, looks[0].signal.aborted, find.failed], [1, 0, false, true, '']);
});
test('another choice goes on with the same time, the last one stays and all is remembered', async () => {
  const { find, looks, store } = player();
  find.start(); const { since } = find;
  find.turn('modes', 'arena'); find.turn('modes', 'free'); assert.equal(find.turn('modes', 'teams'), false);
  find.follow(); await tick();
  assert.deepEqual([looks.length, looks[0].signal.aborted, find.games, find.since === since, find.on], [2, true, ['teams'], true, true]);
  find.follow(); assert.equal(looks.length, 2);
  assert.deepEqual(player(store.kept).find.wants, { modes: ['teams'], men: [2, 3, 4, 5] });
  assert.deepEqual(player('{"modes":["x"],"men":5}').find.wants.modes.length, 3);
});
test('why it failed is known until the next search', async () => {
  const { find, looks } = player();
  find.start(['duel']); looks[0].fail(Object.assign(new Error(), { code: 'page' })); await tick();
  assert.deepEqual([find.on, find.failed], [false, 'page']);
  find.start(['duel']); assert.equal(find.failed, '');
});

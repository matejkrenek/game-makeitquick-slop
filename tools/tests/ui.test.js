// The screens: every weapon of the player has its picture for the HUD and the menu
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { createSettings } from '../../ui/settings.js';

test('every weapon of the range has a silhouette, made by tools/ui/silhouettes.mjs', async () => {
  const text = await readFile(new URL('../../range/weapons.js', import.meta.url), 'utf8'), ids = [...text.matchAll(/^    id: '([^']+)'/gm)].map(m => m[1]);
  assert.ok(ids.length);
  for (const id of ids) assert.ok((await stat(new URL(`../../ui/pictures/${id}.png`, import.meta.url))).size > 1000, id);
});
test('every mode in the menu has a picture, made by tools/ui/modes.mjs', async () => {
  const text = await readFile(new URL('../../ui/modes.js', import.meta.url), 'utf8'), ids = [...text.matchAll(/^  { id: '([^']+)'/gm)].map(m => m[1]);
  assert.ok(ids.length >= 3);
  for (const id of ids) assert.ok((await stat(new URL(`../../ui/modes/${id}.webp`, import.meta.url))).size > 1000, id);
});
test('settings keep to their values and are remembered', () => {
  const kept = {}, store = { getItem: k => kept[k] ?? null, setItem(k, v) { kept[k] = v; } }, one = createSettings(store);
  let heard = 0;
  one.on(() => heard++);
  one.set('volume', 7); one.set('volume', 0.52); one.set('sense', -1); one.set('level', 'none'); one.set('music', NaN); one.set('points', '7');
  assert.deepEqual([one.now.volume, one.now.sense, one.now.level, one.now.music, one.now.points], [0.5, 0.1, 'normal', 0.8, '1000']);
  one.turn('map', -1); one.turn('volume', 1);
  assert.equal(one.say('map'), 'Random'); assert.equal(one.say('volume'), '55 %');
  assert.equal(heard, 5);   // once at the start, then every real change
  assert.deepEqual(createSettings(store).now, one.now);
  kept.settings = '{"volume":"loud","level":"none","shape":"dot"}';
  assert.equal(createSettings(store).now.volume, 1); assert.ok(!('shape' in createSettings(store).now), 'what is no longer there is forgotten');
});

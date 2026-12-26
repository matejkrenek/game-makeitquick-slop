// The screens: every weapon of the player has its picture for the HUD and the menu
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { createInput } from '../../engine/2d/input.js';
import { FIRST, createKeys } from '../../ui/keys.js';
import { TEAMS, createNames } from '../../ui/names.js';
import { createSettings } from '../../ui/settings.js';

test('every weapon of the range has a silhouette, made by tools/ui/silhouettes.mjs', async () => {
  const text = await readFile(new URL('../../range/weapons.js', import.meta.url), 'utf8'), ids = [...text.matchAll(/^    id: '([^']+)'/gm)].map(m => m[1]);
  assert.ok(ids.length);
  for (const id of ids) assert.ok((await stat(new URL(`../../ui/pictures/${id}.png`, import.meta.url))).size > 1000, id);
});
test('every mode in the menu has a picture, made by tools/ui/modes.mjs', async () => {
  const text = await readFile(new URL('../../ui/modes.js', import.meta.url), 'utf8'), ids = [...text.matchAll(/^  { id: '([^']+)'/gm)].map(m => m[1]);
  assert.ok(ids.length >= 3);
  for (const id of ids) for (const f of [id, `big/${id}`]) assert.ok((await stat(new URL(`../../ui/modes/${f}.webp`, import.meta.url))).size > 1000, f);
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
test('a key belongs to one action, the other one never stays without any', () => {
  const kept = {}, store = { getItem: k => kept[k] ?? null, setItem(k, v) { kept[k] = v; } }, one = createKeys(store);
  const input = createInput(null, {}, { actions: { aim: ['Mouse2', 'Pad6'], dodge: ['CapsLock', 'Mouse4', 'Pad5'], crouch: ['KeyC'], load: ['KeyR', 'Pad2'], kick: [] } });
  one.join(input);
  assert.ok(one.bind('crouch', 'ControlLeft'));
  assert.deepEqual([input.actions.crouch, one.name('crouch')], [['ControlLeft'], 'Ctrl']);
  one.bind('load', 'ControlLeft');
  assert.deepEqual([input.actions.load, input.actions.crouch], [['ControlLeft', 'Pad2'], ['KeyR']], 'they changed places, the gamepad stays');
  one.bind('aim', 'Mouse4');
  assert.deepEqual([one.of('dodge'), one.of('aim')], [['CapsLock', 'Mouse3'], ['Mouse4']]);
  assert.deepEqual(input.actions.kick, [], 'what the place does not use stays without a key');
  assert.ok(!one.bind('load', 'Escape') && !one.bind('load', 'F5') && !one.bind('none', 'KeyJ'));
  one.bind('up', 'KeyW');
  assert.deepEqual(createKeys(store).of('load'), ['ControlLeft']);
  one.reset();
  assert.deepEqual([one.of('load'), input.actions.aim, createKeys(store).of('up')], [['KeyR'], ['Mouse2', 'Pad6'], ['KeyW', 'ArrowUp']]);
  kept.keys = '{"load":["Escape"],"aim":"KeyJ","none":["KeyJ"]}';
  assert.deepEqual([createKeys(store).of('load'), createKeys(store).of('aim')], [['KeyR'], ['Mouse2']]);
});
test('a key is written as on the keyboard of the player', () => {
  const one = createKeys({ getItem: () => null, setItem() {} });
  one.know(new Map([['KeyZ', 'y'], ['Digit1', '+']]));
  assert.deepEqual([one.name('lie'), one.name('weapon0'), one.names('dodge')], ['Y', '1', ['Caps Lock', 'Mouse 4', 'Mouse 5']]);
});
test('every action that can be changed is on the page of keys, and only once', async () => {
  const text = await readFile(new URL('../../ui/menu.js', import.meta.url), 'utf8'), page = text.slice(text.indexOf('export const BINDS'), text.indexOf('export const keysScreen')), found = [...page.matchAll(/\['[^']+', '(\w+)'\]/g)].map(m => m[1]);
  assert.deepEqual([...found, 'weapon0', 'weapon1'].sort(), Object.keys(FIRST).sort());
});
test('an action that is switched begins with one press and ends with another', () => {
  const input = createInput(null, {}, { actions: { aim: ['Mouse2'] } }), click = () => { input.press('Mouse2'); input.press('Mouse2'); input.release('Mouse2'); };
  click(); assert.ok(!input.down('aim'));
  input.toggles.add('aim');
  click(); assert.ok(input.down('aim'));
  click(); assert.ok(!input.down('aim'));
  click(); input.off('aim'); assert.ok(!input.down('aim'));
  click(); input.clear(); assert.ok(!input.down('aim'));
});
test('names are remembered, an empty one is the first one again', () => {
  const kept = {}, store = { getItem: k => kept[k] ?? null, setItem(k, v) { kept[k] = v; } }, one = createNames(store);
  one.set('me', ' Matěj '); one.set('mine', 'Sokoli'); one.set('theirs', '   '); one.set('none', 'x');
  assert.deepEqual(createNames(store).now, { me: 'Matěj', mine: 'Sokoli', theirs: TEAMS[1] });
  one.set('me', ''); one.set('mine', ''); assert.deepEqual(one.now, { me: '', mine: TEAMS[0], theirs: TEAMS[1] });
  kept.names = '{"me":7,"mine":null}'; assert.deepEqual(createNames(store).now, one.now);
});

// The sounds of the menu, run by `npm test`: every one that a button can ask for exists in all versions, and each version is heard alone
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { CUES, ROOMS, addAdaptive, plan } from '../../engine/sound/adaptive.js';
import { menu } from '../../sound/menu.js';

const parts = new URL('../../engine/sound/parts.js', import.meta.url).href;
registerHooks({ resolve: (name, context, next) => name === 'engine' ? { url: `data:text/javascript,export * as soundParts from '${parts}'; export const createSampler = null, createLanguage = () => ({ set() {} })`, shortCircuit: true } : next(name, context) });
const { adaptive } = await import('../../sound/cues.js');
const { takes } = await import('../../sound/takes.js');
addAdaptive({ takes, adaptive });
const source = readFileSync(new URL('../../menu/sounds.js', import.meta.url), 'utf8'), names = Object.keys(menu.tap);

test('all versions have the same sounds and only the chosen one is heard', () => {
  for (const [kit, list] of Object.entries(menu)) {
    assert.deepEqual(Object.keys(list), names, kit);
    for (const id of names) assert.deepEqual(plan(CUES.find(c => c.id === 'menu-' + id), { ...ROOMS.dry, kit, value: 0.5 }).map(p => p.take), [`menu-${kit}-${id}`]);
  }
});
test('what buttons ask for exists and the version of the game too', () => {
  const rules = source.slice(source.indexOf('export const RULES'), source.indexOf('];', source.indexOf('export const RULES')));
  for (const [, name] of rules.matchAll(/, '(\w+)'/g)) assert.ok(names.includes(name), name);
  for (const [, name] of source.matchAll(/play\('(\w+)'/g)) assert.ok(names.includes(name), name);
  assert.ok(menu[source.match(/KIT = '(\w+)'/)[1]]);
});
test('they stay short, only a melody is longer', () => {
  for (const list of Object.values(menu)) for (const [id, spans] of Object.entries(list)) for (const [from, to] of spans) assert.ok(to - from < (id === 'unlock' || id === 'hover' ? 0.45 : 0.3), id);
});

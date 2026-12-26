// The sounds of the menu, run by `npm test`: they are the same in all versions, and each version is heard alone
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { CUES, ROOMS, addAdaptive, plan } from '../../engine/sound/adaptive.js';
import { menu } from '../../sound/menu.js';

const parts = new URL('../../engine/sound/parts.js', import.meta.url).href;
registerHooks({ resolve: (name, context, next) => name === 'engine' ? { url: `data:text/javascript,export * as soundParts from '${parts}'`, shortCircuit: true } : next(name, context) });
const { adaptive } = await import('../../sound/cues.js');
const { takes } = await import('../../sound/takes.js');
addAdaptive({ takes, adaptive });
const names = Object.keys(menu.tap);

test('all versions have the same sounds and only the chosen one is heard', () => {
  for (const [kit, list] of Object.entries(menu)) {
    assert.deepEqual(Object.keys(list), names, kit);
    for (const id of names) assert.deepEqual(plan(CUES.find(c => c.id === 'menu-' + id), { ...ROOMS.dry, kit, value: 0.5 }).map(p => p.take), [`menu-${kit}-${id}`]);
  }
});
test('they stay short, only a melody is longer', () => {
  for (const list of Object.values(menu)) for (const [id, spans] of Object.entries(list)) for (const [from, to] of spans) assert.ok(to - from < (id === 'unlock' || id === 'hover' ? 0.45 : 0.3), id);
});

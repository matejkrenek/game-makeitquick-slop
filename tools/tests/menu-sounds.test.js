// The sounds of the menu, run by `npm test`: whatever a page asks for exists, and the sets that were put aside are only in the Sounds view
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { CUES, ROOMS, addAdaptive, plan } from '../../engine/sound/adaptive.js';
import { sounds } from '../../engine/sound/sounds.js';

const parts = new URL('../../engine/sound/parts.js', import.meta.url).href;
registerHooks({ resolve: (name, context, next) => name === 'engine' ? { url: `data:text/javascript,export * as soundParts from '${parts}'; export const createUiSounds = null, createLanguage = () => ({ set() {} })`, shortCircuit: true } : next(name, context) });
const { RULES, SOUNDS } = await import('../../menu/sounds.js');
const { adaptive } = await import('../../sound/cues.js'), { takes } = await import('../../sound/takes.js');
const { spare, spareTakes } = await import('../../sound/spare.js');
const known = name => ['', 'hover', 'press', 'deny'].includes(name) || name in SOUNDS;

test('what pages and buttons ask for exists', () => {
  for (const id of Object.values(SOUNDS)) assert.ok(sounds.some(s => s.id === id), id);
  for (const [, ...names] of RULES) for (const name of names) assert.ok(known(name), name);
  for (const file of readdirSync(new URL('../../menu/', import.meta.url)).filter(f => f.endsWith('.js') && f !== 'sounds.js')) {
    const text = readFileSync(new URL('../../menu/' + file, import.meta.url), 'utf8');
    for (const [, of, by] of text.matchAll(/data-(?:press|hover)="(\w*)"|page\.sound\('(\w+)'\)/g)) assert.ok(known(of ?? by), `${file}: ${of ?? by}`);
  }
});
test('sounds put aside are whole and the game has none of them', () => {
  const ids = Object.values(adaptive).flat().map(c => c.id), aside = Object.values(spare).flat();
  for (const { id, layers } of aside) { assert.ok(!ids.includes(id), id); for (const l of layers) assert.ok(spareTakes[l.take], l.take); }
  for (const c of Object.values(adaptive).flat()) for (const l of c.layers) assert.ok(!l.take || takes[l.take], `${c.id}: ${l.take}`);
  addAdaptive({ takes: spareTakes, adaptive: spare });
  for (const kit of ['tap', 'rim', 'bell']) assert.deepEqual(plan(CUES.find(c => c.id === 'menu-press'), { ...ROOMS.dry, kit }).map(p => p.take), [`menu-${kit}-press`]);
});

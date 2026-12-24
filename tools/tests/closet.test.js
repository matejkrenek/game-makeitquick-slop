// Clothes are ready before they are chosen: every picture has its small copy, and all of them are brought near in the right order, only while the loadout is seen
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { DRAFTS } from '../../duel/drafts.js';

const names = ['loadDrafts', 'loadSpots', 'preparePiece', 'warmPiece'];
registerHooks({ resolve: (name, context, next) => name === 'engine' ? { url: `data:text/javascript,${names.map(n => `export const ${n} = null;`).join('')}`, shortCircuit: true } : next(name, context) });
const { createCloset } = await import('../../duel/closet.js');
const wait = ms => new Promise(done => setTimeout(done, ms));

test('every picture of the clothes has its small copy, made by tools/ui/drafts.py', () => {
  assert.ok(statSync(DRAFTS.url).size < 1.5e6);
  const pictures = readdirSync(new URL('../../models/', import.meta.url)).filter(f => /^(mask|hat|top|trousers|boots)-.*(colour|normal|packed)\.webp$/.test(f)).map(f => f.slice(0, -5));
  assert.deepEqual(Object.keys(DRAFTS.cells).sort(), pictures.sort());
});
test('pictures inside of a model are found by its name', () => {
  for (const f of readdirSync(new URL('../../models/', import.meta.url)).filter(f => /^((mask|hat|trousers|boots)-cut|top)-.*\.gltf\.json$/.test(f))) {
    const { images } = JSON.parse(readFileSync(new URL('../../models/' + f, import.meta.url)));
    for (const { name } of images) assert.ok(DRAFTS.cells[`${f.slice(0, -10)}-${name}`], `${f} ${name}`);
  }
});
test('small copies come first, then the shapes, and nothing after the player left', async () => {
  const done = [], step = what => async piece => { done.push([what, String(piece?.model ?? piece)]); await wait(1); };
  const closet = createCloset({ drafts: step('drafts'), spots: step('spots'), warm: step('warm'), prepare: step('prepare') });
  closet.open(); await wait(4); closet.rest(); await wait(20);
  const some = done.length;
  assert.equal(done[0][0], 'drafts');
  await wait(20); assert.equal(done.length, some); assert.ok(closet.left > 0);
  closet.open(); while (closet.left) await wait(5);
  const warm = done.filter(([what]) => what === 'warm').map(([, model]) => model), cuts = new Set(warm).size;
  assert.equal(new Set(warm.slice(0, cuts)).size, cuts);
  assert.equal(done.filter(([what]) => what === 'drafts').length, 1);
});
test('one that fails does not stop the others, only the last one under the mouse is made ready', async t => {
  t.mock.method(console, 'warn', () => {});
  const asked = [], closet = createCloset({ drafts: async () => { throw new Error('gone'); }, spots: async () => { throw new Error('gone'); }, warm: async () => {}, prepare: async piece => { asked.push(String(piece.map)); } });
  closet.open(); await wait(20); assert.equal(closet.left, 0);
  closet.want('mask', 'skull'); closet.want('mask', 'shark'); closet.want('hood', '#a01c18'); closet.want('mask', 'tiger');
  await wait(90);
  assert.deepEqual(asked.map(a => a.split('/').pop()), ['mask-tiger-colour.webp']);
});

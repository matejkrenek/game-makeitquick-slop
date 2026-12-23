// Every sight must have its model with the parts it names, otherwise the Objects view or the range fails only when somebody opens it
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../../weapons/sights/sights.js', import.meta.url), 'utf8');
const names = id => JSON.parse(readFileSync(new URL(`../../models/sight-${id}.gltf.json`, import.meta.url), 'utf8')).nodes.map(n => n.name);
for (const id of ['peep', 'notch', 'drum', 'window', 'wide', 'micro']) test(`the ${id} sight has all its parts`, () => {
  const have = names(id), wanted = [...new Set([...source.matchAll(new RegExp(`'(${id}_\\w+)'`, 'g'))].map(m => m[1])), ...(/peep|notch|drum/.test(id) ? [`${id}_rear`, `${id}_front`] : [`${id}_glass`])];
  for (const n of wanted) assert.ok(have.includes(n), `${n} is missing, the model has ${have.join(', ')}`);
});
test('the rails have their models', () => { assert.ok(names('rail').includes('rail')); assert.ok(names('ak-rail').includes('ak_rail')); });

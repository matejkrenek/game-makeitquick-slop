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
test('the sights for pistols are all in their model, with the heights the scripts have', () => {
  const js = source.slice(source.indexOf('export const pistolSights')), py = readFileSync(new URL('../blender/pistol_sights_parts.py', import.meta.url), 'utf8'), have = names('pistol');
  const heights = Object.fromEntries([...py.match(/LINES = \{(.*?)\}/)[1].matchAll(/'(\w+)': ([\d.]+)/g)].map(m => [m[1], +m[2]]));
  const lines = [...js.matchAll(/id: '(\w+)', name: '[^']+', kind: '\w+', line: ([\d.]+)/g)];
  assert.equal(lines.length, 6);
  for (const [, id, line] of lines) assert.ok(Math.abs(heights[id] - line * 1000) < 1e-6, id);
  for (const [, n] of js.matchAll(/'((?:fibre|night|ring|box|round|slim)_\w+|stand)'/g)) assert.ok(have.includes(n), `${n} is missing, the model has ${have.join(', ')}`);
});

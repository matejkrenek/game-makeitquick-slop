// What the fighter wears: choices are whole, they are remembered and anything from another browser is made good
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { CAMO, LOOK, START, THINGS, coloursOf, goodLook, lookOf, wear } from '../../duel/wardrobe.js';
import { createSettings } from '../../ui/settings.js';

const storage = () => { let kept = null; return { getItem: () => kept, setItem(key, value) { kept = value; } }; };
const read = name => readFileSync(new URL('../../' + name, import.meta.url), 'utf8'), COLOUR = /^#[0-9a-f]{6}$/;

test('every choice has a start and real colours', () => {
  assert.deepEqual(Object.keys(START).sort(), Object.keys(LOOK).sort());
  for (const [key, list] of Object.entries(LOOK)) {
    assert.ok(START[key] in list, key);
    if (!THINGS.includes(key)) for (const id in list) for (const c of [coloursOf(id)].flat()) assert.match(c, COLOUR, `${key} ${id}`);
  }
  for (const [id, colours] of Object.entries(CAMO)) assert.equal(colours.length, 4, id);
});
test('it is remembered in the settings', () => {
  const store = storage(), s = createSettings(store);
  assert.deepEqual(lookOf(s.now), START);
  s.set('trousers', 'urban'); s.set('hat', 'none'); s.set('skin', 'green'); s.set('shirt', 'toString');
  assert.deepEqual(lookOf(createSettings(store).now), { ...START, trousers: 'urban', hat: 'none' });
});
test('a look from another browser is made good', () => {
  for (const d of [undefined, null, 5, 'a', [], { shirt: 5, hat: {}, skin: 'constructor' }]) assert.deepEqual(goodLook(d), START);
  assert.deepEqual(goodLook({ boots: '#f2f2ee', more: 1 }), { ...START, boots: '#f2f2ee' });
});
test('it is put on meshes the model has', () => {
  const gltf = JSON.parse(read('models/fighter.gltf.json')), names = new Set(gltf.nodes.map(n => n.name)), painted = {}, cap = { visible: true };
  const worn = {};
  const figure = { paint(name, colour) { assert.ok(names.has(name), name); painted[name] = colour; }, wear: async (name, model, colour) => { worn[name] = colour; }, body: { part: name => name === 'cap' ? cap : null } };
  wear(figure, { ...START, hat: 'none', shirt: 'snow' });
  assert.equal(cap.visible, false); assert.ok(!('cap' in worn)); assert.deepEqual(worn.shirt, CAMO.snow); assert.equal(painted.face, START.skin);
  wear(figure, START);
  assert.ok(cap.visible); assert.deepEqual(worn, { mask: START.hood, cap: START.cap, shirt: START.shirt, trousers: CAMO[START.trousers], boots: [START.boots, ...worn.boots.slice(1)] });
  wear(figure, { ...START, mask: 'skull', hat: 'santa', legs: 'jeans', shoes: 'croc', top: 'nordic' });
  assert.deepEqual(worn, { mask: null, cap: null, shirt: null, trousers: null, boots: null });
});
test('all gloves, masks, hats, tops, trousers and boots have a picture', () => {
  const ids = [...read('weapons/glock-19/grips.js').split('export const skins = ')[1].split('];\n')[0].matchAll(/id: '([^']+)'|\['([a-z]+)', '/g)].map(m => m[1] ?? m[2]), pictures = read('ui/pictures/gear.js');
  assert.ok(ids.length > 5);
  for (const id of ids) assert.ok(pictures.includes(`'glove-${id}'`), id);
  for (const id in LOOK.mask) assert.ok(pictures.includes(`'mask-${id}'`), id);
  for (const id in LOOK.shoes) assert.ok(pictures.includes(`'boots-${id}'`), id);
  for (const id in LOOK.hat) if (id !== 'none') assert.ok(pictures.includes(`'hat-${id}'`), id);
  for (const id in LOOK.top) assert.ok(pictures.includes(`'top-${id}'`), id);
  for (const id in LOOK.legs) assert.ok(pictures.includes(`'legs-${id}'`), id);
});

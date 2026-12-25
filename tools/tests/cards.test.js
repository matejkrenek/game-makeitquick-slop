// The grids of the loadout: every card can be reached by the mouse and by arrows, only what the player has can be chosen, and a long list is scrolled
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

registerHooks({ resolve: (name, context, next) => name === 'engine' ? { url: 'engine:', shortCircuit: true } : next(name, context), load: (url, context, next) => url === 'engine:' ? { format: 'module', shortCircuit: true, source: 'export const measure = text => text.length * 5, drawText = () => {}, wrap = text => [text], fill = text => text;' } : next(url, context) });
const { cardGrid, headOf } = await import('../../ui/cards.js');

const quiet = new Proxy({}, { get: (o, key) => o[key] ?? (key === 'measureText' ? () => ({ width: 10 }) : key === 'getTransform' ? () => ({ a: 1 }) : () => {}), set: (o, key, value) => { o[key] = value; return true; } });
const B = { x: 50, y: 100, w: 200, h: 100 }, HEAD = 13;
function make(n, locked = []) {
  const it = { now: 0, near: [], clicks: [] }, cards = Array.from({ length: n }, (_, id) => ({ id, name: 'n' + id, mine: !locked.includes(id), tier: 'Rare', colour: '#fff', paint() {} }));
  const grid = cardGrid({ name: '', size: [200, 100], cards: () => cards, shape: () => ({ columns: 4, high: 40 }), chosen: () => it.now, choose(el, id, click) { it.now = id; it.clicks.push(click); }, head: () => [''], lock() {}, near: (el, id) => it.near.push(id) });
  const el = {}, memory = {}, draw = (pointer = null, times = 1) => { for (let i = 0; i < times; i++) grid.draw(quiet, B, el, { memory, dt: 0.1, pointer }); };
  draw();
  return { it, grid, el, draw, at: p => grid.at(el, B, null, p) };
}
test('a card is where it is drawn, nothing is between cards or in the line over them', () => {
  const { at } = make(8);
  assert.equal(at([55, B.y + HEAD + 5]).id, 0); assert.equal(at([B.x + B.w - 2, B.y + HEAD + 50]).id, 7);
  assert.equal(at([55, B.y + 5]), null); assert.equal(at([55, B.y + HEAD + 42]), null);
});
test('only what the player has is chosen, arrows go over the rest', () => {
  const { it, grid, el, at } = make(8, [1, 4]);
  const locked = at([105, B.y + HEAD + 5]);
  assert.equal(locked.id, 1); grid.press(el, B, null, locked); assert.equal(it.now, 0);
  assert.ok(grid.step(el, null, 1, 0)); assert.equal(it.now, 2);
  assert.ok(grid.step(el, null, 0, 1)); assert.equal(it.now, 6);
  assert.ok(!grid.step(el, null, 0, 1), 'down from the last row leaves the grid');
  it.now = 0; assert.ok(!grid.step(el, null, 0, 1), 'the one below is locked');
  grid.press(el, B, null, at([155, B.y + HEAD + 5])); assert.deepEqual([it.now, it.clicks], [2, [false, false, true]]);
});
test('a long list is scrolled by the wheel and no further than its end', () => {
  const { grid, el, draw, at } = make(24);   // 6 rows, less than 2 are seen
  grid.wheel(el, B, null, 1e4); draw(null, 60);
  const last = at([B.x + B.w - 12, B.y + B.h - 3]);
  assert.equal(last.id, 23);
  grid.wheel(el, B, null, -1e4); draw(null, 60);
  assert.equal(at([55, B.y + HEAD + 5]).id, 0);
});
test('the chosen card comes into sight by itself', () => {
  const { it, draw, at } = make(24);
  it.now = 23; draw(null, 60);
  assert.equal(at([B.x + B.w - 12, B.y + B.h - 3]).id, 23);
});
test('the line over a grid says how many the player has and where the others come from', () => {
  const all = [{ name: 'Sand', mine: true }, { name: 'Lava', mine: false, tier: 'Legendary', colour: '#ffb731' }];
  assert.deepEqual(headOf('Skin', all, all[0]), ['Skin   1 / 2', 'Sand', undefined]);
  assert.deepEqual(headOf('Skin', all, all[1]), ['Skin   1 / 2', 'Lava, legendary, from crates', '#ffb731']);
  assert.equal(headOf('Skin', [all[0]], all[0])[0], 'Skin');
});

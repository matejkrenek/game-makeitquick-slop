// Things of a map worked with a key, arena/uses.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createUses } from '../../arena/uses.js';

const thingAt = (at, more = {}) => { const thing = { at, reach: 1.6, state: 0, quick: [], free: [], says: () => 'Open', set(to, quick) { thing.state = to; thing.quick.push(quick); }, ...more }; return thing; };
const who = (x, z, yaw = 0) => ({ position: { x, z }, yaw });   // yaw 0 looks along -z

test('the nearest thing in reach that one looks at', () => {
  const a = thingAt([0, 0]), b = thingAt([1, 0]), uses = createUses({ list: () => [a, b] });
  assert.equal(uses.near(who(0.1, 1.2)), a);
  assert.equal(uses.near(who(1, 1.2)), b);
  assert.equal(uses.near(who(0, 1.2, Math.PI)), null);     // it is behind the back
  assert.equal(uses.near(who(0, 0.5, Math.PI)), a);        // so near that it does not matter
  assert.equal(uses.near(who(0, 3)), null);
  a.may = () => false;
  assert.equal(uses.near(who(-1, 0.6)), null);
});
test('a press changes it here and tells the others, what they did is not said again', () => {
  const said = [], a = thingAt([0, 0]), b = thingAt([5, 0], { next: () => 2 }), uses = createUses({ list: () => [a, b], tell: (...v) => said.push(v) });
  uses.press(a); uses.press(a); uses.press(b);
  assert.deepEqual(said, [[0, 1], [0, 0], [1, 2]]);
  uses.hear(0, 1); uses.hear(9, 1);
  assert.deepEqual([said.length, uses.states], [3, [1, 2]]);
});
test('a guest follows the host, but not back to what was before the own press', () => {
  const a = thingAt([0, 0]), uses = createUses({ list: () => [a] });
  uses.press(a); uses.follow([0]);
  assert.equal(a.state, 1);
  uses.update(2); uses.follow([0]);
  assert.equal(a.state, 0);
  uses.follow([1], true);
  assert.deepEqual([a.state, a.quick.at(-1)], [1, true]);
  uses.follow([]);
  assert.equal(a.state, 1);
});
test('zombies force a door, a new game shuts it, and it is out of the way while they look for ways', () => {
  const said = [], a = thingAt([0, 0], { forced: (dt, zombies) => zombies.length ? 1 : null, opened: on => a.free.push(on) }), uses = createUses({ list: () => [a, thingAt([1, 1])], tell: (...v) => said.push(v) });
  uses.watch(0.1, [], []); uses.watch(0.1, [{}], []); uses.watch(0.1, [{}], []);
  assert.deepEqual([said, a.state], [[[0, 1]], 1]);
  uses.reset();
  assert.deepEqual([a.state, a.quick.at(-1), said.length], [0, true, 1]);
  uses.opened(() => a.free.push('now'));
  assert.deepEqual(a.free, [true, 'now', false]);
  assert.doesNotThrow(() => createUses({ list: () => undefined }).reset());
});

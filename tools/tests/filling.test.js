// Filling a magazine by the mouse: down, then to the right, and what goes wrong
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMagazine, makeRound } from '../../engine/weapon/index.js';
import { mechanics } from '../../weapons/glock-19/mechanics.js';
import { createFilling, DEEP } from '../../range/filling.js';

const set = rounds => { const said = [], bus = { emit: (name, data) => said.push({ name, ...data }) }; return { magazine: createMagazine(mechanics.magazine, { rounds, bus }), filling: createFilling(), said }; };
function press(filling) { let way = 0; while (filling.press < DEEP && way < 2000) { filling.move(0, 5); way += 5; } return way; }

test('fifteen rounds go in, the sixteenth is refused', () => {
  const { magazine, filling, said } = set(0);
  for (let i = 0; i < 15; i++) {
    assert.ok(filling.start(magazine, makeRound()));
    press(filling);
    let done = '';
    for (let k = 0; k < 40 && !done; k++) done = filling.move(5, 0);
    assert.equal(done, 'in');
  }
  assert.ok(magazine.full && !filling.on);
  assert.equal(filling.start(magazine, makeRound()), false);
  assert.equal(said.filter(e => e.name === 'round-in').length, 15);
});
test('every round is harder to press', () => {
  const ways = [0, 7, 14].map(n => { const { magazine, filling } = set(n); filling.start(magazine, makeRound()); return press(filling); });
  assert.ok(ways[0] < ways[1] && ways[1] < ways[2], String(ways));
});
test('a round that is not deep enough does not slide in and jumps out', () => {
  const { magazine, filling, said } = set(5);
  filling.start(magazine, makeRound());
  filling.move(0, 60); filling.move(200, 0);
  assert.equal(filling.tuck, 0);
  assert.ok(filling.release().slip > 0);
  assert.equal(magazine.count, 5);
  assert.ok(said.some(e => e.name === 'round-slip'));
});
test('a round only laid on can be lifted away, the spring lifts a tired thumb', () => {
  const { magazine, filling, said } = set(14);
  filling.start(magazine, makeRound());
  filling.move(0, 80);
  const was = filling.press;
  filling.update(0.2);
  assert.ok(filling.press < was);
  for (let i = 0; i < 20; i++) filling.update(0.1);
  assert.equal(filling.press, 0);
  assert.equal(filling.move(0, -60), 'away');
  assert.equal(said.some(e => e.name === 'round-slip'), false);
});

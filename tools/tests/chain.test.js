// What the player is told about the own moves in the training with a dummy
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { WINDOW, createChain, doing } from '../../duel/chain.js';
import { KICKS } from '../../engine/3d/strikes.js';

// A person as the engine describes it, see 3d/person.js
const person = more => ({ striking: null, tumble: null, thrown: false, vault: null, dodging: null, sliding: false, airborne: false, crouch: 0, speed: 0, ...more });

test('every state has its word, and what counts more goes first', () => {
  const words = [[{}, 'Stand'], [{ speed: 2 }, 'Walk'], [{ speed: 5.6 }, 'Run'], [{ crouch: 1 }, 'Crouch'], [{ crouch: 1, speed: 1 }, 'Walk low'], [{ sliding: true, crouch: 1, speed: 6 }, 'Slide'], [{ airborne: true, speed: 6 }, 'Jump'], [{ dodging: {}, speed: 7 }, 'Dodge'], [{ vault: {} }, 'Vault'],
    [{ thrown: true, speed: 5 }, 'Thrown'], [{ tumble: {} }, 'On the ground'], [{ striking: { kind: KICKS.drop }, tumble: {}, airborne: true }, 'Dropkick']];
  for (const [state, word] of words) assert.equal(doing(person(state)), word);
});
test('steps follow one another with their time', () => {
  const chain = createChain();
  for (const [state, s] of [[{ speed: 5 }, 0.5], [{ sliding: true }, 0.4], [{ airborne: true }, 0.6]]) for (let i = 0; i < Math.round(s * 60); i++) chain.feed(1 / 60, { name: doing(person(state)) });
  assert.deepEqual(chain.steps.map(s => s.name), ['Run', 'Slide', 'Jump']);
  assert.ok(Math.abs(chain.steps[1].time - 0.4) < 0.02);
});
test('what blinks is no step of its own', () => {
  const chain = createChain();
  for (const [name, n] of [['Slide', 20], ['Run', 1], ['Slide', 20], ['Jump', 10]]) for (let i = 0; i < n; i++) chain.feed(1 / 60, { name });
  assert.deepEqual(chain.steps.map(s => s.name), ['Slide', 'Jump']);
});
test('only the last seconds and rows with something in them are kept', () => {
  const chain = createChain();
  for (let i = 0; i < 1200; i++) chain.feed(1 / 120, { name: 'Run', rows: { run: 1, kick: i < 20 ? 1 : 0, jump: 0 } });
  assert.deepEqual(chain.rows(), ['run']);
  assert.ok(chain.time - chain.samples[0].t <= WINDOW && chain.samples.length <= WINDOW * 60 + 2);
});
test('players get a file without any of it that offers the same', () => {
  const names = file => [...readFileSync(new URL(file, import.meta.url), 'utf8').matchAll(/^export (?:const|function) (\w+)/gm)].map(m => m[1]).sort();
  assert.ok(existsSync(new URL('../../duel/watch.players.js', import.meta.url)));
  assert.deepEqual(names('../../duel/watch.players.js'), names('../../duel/watch.js'));
});

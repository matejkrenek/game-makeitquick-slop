// Whom a player who fell watches: clicks go around those who still fight
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { PerspectiveCamera, Vector3 } from 'three';

registerHooks({ resolve: (name, context, next) => name === 'engine' ? { url: 'engine:', shortCircuit: true } : next(name, context), load: (url, context, next) => url === 'engine:' ? { format: 'module', shortCircuit: true, source: 'export const measure = text => text.length * 5, drawText = () => {}, wrap = text => [text], fill = text => text;' } : next(url, context) });
const { besides, createSpectate } = await import('../../duel/spectate.js');

const man = x => ({ person: { yaw: 0, position: new Vector3(x, 0, 0) }, figure: { limp: false } });
const [a, b, c] = [man(0), man(1), man(2)];

test('around a list both ways, from its ends when who was watched is gone', () => {
  assert.equal(besides(c, [a, b, c], 1), a);
  assert.equal(besides(a, [a, b, c], -1), c);
  assert.equal(besides(b, [a, c], 1), a);
  assert.equal(besides(b, [a, c], -1), c);
  assert.equal(besides(a, [], 1), null);
});

test('one press is one player, a button held since the fall does nothing', () => {
  const held = new Set(['fire']), input = { down: action => held.has(action), off() {} };
  const spectate = createSpectate({ person: { camera: new PerspectiveCamera() } }, { body: {}, walls: () => [] }), pick = () => (spectate.pick(input, [a, b, c]), spectate.who);
  spectate.follow(a);
  assert.equal(pick(), a);
  held.clear(); pick(); held.add('fire');
  assert.equal(pick(), b);
  assert.equal(pick(), b);
  held.clear(); pick(); held.add('aim');
  assert.equal(pick(), a);
  held.clear(); pick(); held.add('fire');
  spectate.pick(input, [a]);
  assert.equal(spectate.who, a);   // nobody else is left
});

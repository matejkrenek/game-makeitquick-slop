import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// Figures in Objects have a sampler that does nothing, so what it gives back may not be waited for as a promise
test('a weapon can be armed with a sampler that only pretends', () => {
  const code = readFileSync(new URL('../../range/shooter.js', import.meta.url), 'utf8');
  assert.doesNotMatch(code, /sfx\.prepare\(\)\.(then|catch)/);
});

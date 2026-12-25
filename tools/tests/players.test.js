// Files that stand in for tools of developers on the page for players (x.players.js) have everything the game asks them for: otherwise the game runs here and stops there
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createShowing } from '../../duel/impacts.players.js';
import { createWatch } from '../../duel/watch.players.js';

const view = readFileSync(new URL('../../duel/view.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
for (const [name, made] of [['impacts', createShowing({})], ['watch', createWatch({})]]) test(`The duel finds everything of ${name} on the page for players`, () => {
  const asked = [...new Set([...view.matchAll(new RegExp(`(?<![\\w./'])${name}\\??\\.(\\w+)`, 'g'))].map(m => m[1]))];
  assert.ok(asked.length > 2);
  assert.deepEqual(asked.filter(key => !(key in made)), []);
});

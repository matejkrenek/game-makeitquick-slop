// The screens: every weapon of the player has its picture for the HUD and the menu
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

test('every weapon of the range has a silhouette, made by tools/ui/silhouettes.mjs', async () => {
  const text = await readFile(new URL('../../range/weapons.js', import.meta.url), 'utf8'), ids = [...text.matchAll(/^    id: '([^']+)'/gm)].map(m => m[1]);
  assert.ok(ids.length);
  for (const id of ids) assert.ok((await stat(new URL(`../../ui/pictures/${id}.png`, import.meta.url))).size > 1000, id);
});

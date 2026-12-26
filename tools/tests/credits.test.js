// The credits: whoever made something that is in the game is there
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CREDITS } from '../../data/credits.js';
import { SONGS } from '../../sound/songs.js';
import { ZOMBIES } from '../../sound/zombies.js';

const rows = CREDITS.flatMap(group => group.rows), text = rows.map(r => `${r.what} ${r.who}`).join('\n');
test('every song is in the credits with its author, licence and page', () => {
  for (const { title, by, licence, page } of [...SONGS, ...ZOMBIES]) {
    assert.ok(rows.some(r => r.who === title && r.note === licence && r.page === page), title);
    assert.ok(text.includes(by), by);
  }
});
test('every author of a recording is in the credits, those under CC BY with it', async () => {
  const lines = (await readFile(new URL('../../sound/sources.md', import.meta.url), 'utf8')).split('\n').filter(l => /^\| \S+ \| \w+:/.test(l)).map(l => l.split('|').map(c => c.trim()));
  assert.ok(lines.length > 300);
  for (const [, , , author, licence] of lines) {
    const known = author.split(/, | \/ /)[0], row = rows.find(r => r.who.includes(known));
    assert.ok(row, author);
    if (/^CC.BY/.test(licence)) assert.match(row.note, /^CC BY/, author);
  }
});
test('pages in the credits are whole addresses', () => { for (const { page } of rows) if (page) assert.ok(/^https?:$/.test(new URL(page).protocol), page); });

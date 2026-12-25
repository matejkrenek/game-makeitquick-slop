// Is the list of changes in order? Also npm run changelog. The newest version has to be the one in package.json, because the apps and Steam take it from there
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import versions from '../../data/changelog.js';

const number = v => v.split('.').reduce((n, part) => n * 1000 + Number(part), 0);
test('the newest version is the one in package.json', async () => {
  const { version } = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8'));
  assert.equal(versions[0].version, version);
});
test('every version is newer than the one under it, has a date and its changes in English and Czech', () => {
  versions.forEach(({ version, date, changes }, i) => {
    assert.match(version, /^\d+\.\d+\.\d+$/);
    assert.ok(/^\d{4}-\d\d-\d\d$/.test(date) && !Number.isNaN(Date.parse(date)), `${version} has a wrong date, ${date}`);
    assert.ok(changes.length, `${version} has no changes`);
    for (const change of changes) assert.ok(change.length === 2 && change.every(text => typeof text === 'string' && text.trim()), `${version}: write [English, Czech] instead of ${JSON.stringify(change)}`);
    const next = versions[i + 1];
    if (next) assert.ok(number(version) > number(next.version) && date >= next.date, `${version} stands over ${next.version}, but is not newer`);
  });
});

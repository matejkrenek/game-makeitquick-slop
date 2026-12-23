// Every script of the game can be read, run by `npm test`. The other tests never load project.js, which needs a browser
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../../', import.meta.url));

test('every script is valid JavaScript', () => {
  for (const file of execFileSync('git', ['ls-files', '*.js'], { cwd, encoding: 'utf8' }).split('\n').filter(Boolean)) {
    const { status, stderr } = spawnSync(process.execPath, ['--check', file], { cwd, encoding: 'utf8' });
    assert.equal(status, 0, `${file}\n${stderr}`);
  }
});

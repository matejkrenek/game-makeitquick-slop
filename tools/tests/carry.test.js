// The progress as a file: all of it goes from one browser to another, nothing private goes with it, and a wrong file changes nothing
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { LocalStorage } from '../../engine/storage/local.js';
import { createCarry } from '../../game/carry.js';

function browser(kept = {}, home = '', most = Infinity) {
  const map = new Map(Object.entries(kept)), store = {
    get length() { return map.size; }, key: i => [...map.keys()][i] ?? null, getItem: k => map.get(k) ?? null, removeItem(k) { map.delete(k); },
    setItem(k, v) { if ([...map].reduce((n, [key, text]) => n + (key === k ? 0 : text.length), v.length) > most) throw new Error('full'); map.set(k, String(v)); }
  };
  return { kept: () => Object.fromEntries(map), carry: createCarry({ store, saves: new LocalStorage({ home, box: () => store }), version: '1.2.3' }) };
}
const PLAYED = {
  collection: '{"brass":120,"opened":3,"dry":1,"own":["a","b"]}', settings: '{"volume":0.5,"telemetry":"on","asked":"yes"}', loadout: '{"weapons":{}}', names: '{"me":"Žluťas"}', keys: '{}', 'zombies-points': '{"hospital":900}', 'zombies-wave': '{"hospital":7}',
  'assembly-best-glock-19': '12.50', 'strip-glock-19': '{"best":9}', playtime: '4520.5', tutorial: 'known', skin: 'rubber', senses3d: 'mild', 'music-2': '{"song":"x","heard":["x"]}'
};
const DONE = '{"version":1,"data":{"count":{},"seen":{},"done":{"boot":1,"far":2},"claimed":{}}}';

test('everything comes to another address, also what has other names there', () => {
  const from = browser({ ...PLAYED, 'game:achievements': DONE, quality3d: 'low', fullscreen: 'asked', 'player-number': 'secret', 'other-game:collection': '{}' }, 'game:'), to = browser({ collection: '{"brass":5}', 'assembly-best-ak-47': '20.00', quality3d: 'high', 'other-game:x': '1' });
  const text = from.carry.text(), got = to.carry.open(text);
  assert.ok(!/secret|telemetry|asked|quality3d|other-game/.test(text));
  assert.equal(got.version, '1.2.3'); assert.ok(got.saved instanceof Date);
  assert.deepEqual(to.carry.sum(got.data), { brass: 120, things: 2, achievements: 2 });
  assert.deepEqual(to.carry.sum(), { brass: 5, things: 0, achievements: 0 });
  assert.equal(to.carry.put(got), true);
  assert.deepEqual(to.kept(), { ...PLAYED, settings: '{"volume":0.5,"telemetry":"off","asked":"no"}', achievements: DONE, quality3d: 'high', 'other-game:x': '1' });
});
test('what the player said about sharing stays as it was in that browser', () => {
  const to = browser({ settings: '{"telemetry":"off","asked":"yes"}' });
  to.carry.put(to.carry.open(browser(PLAYED).carry.text()));
  assert.deepEqual(JSON.parse(to.kept().settings), { volume: 0.5, telemetry: 'off', asked: 'yes' });
});
test('other files are refused', () => {
  const { carry } = browser(), file = (data, more) => JSON.stringify({ game: 'deadstunt', format: 1, data, ...more });
  for (const text of ['', 'hello', 'null', '[]', '{}', file({}), file({ collection: '{}' }, { format: 2 }), file({ collection: '{}' }, { game: 'voidsector' }), file({ collection: 'broken' }), file({ collection: { brass: 1 } }), file({ evil: '{}' })]) assert.equal(carry.open(text), null, text);
  assert.deepEqual(carry.open(file({ collection: '{}', __proto__x: '1', evil: '{}', toString: '{}' })).data, { collection: '{}' });
});
test('when it does not fit, everything is as before', () => {
  const kept = { collection: '{"brass":5}', settings: '{"asked":"yes"}', achievements: DONE }, to = browser(kept, '', 200), { error } = console;
  console.error = () => {};
  try { assert.equal(to.carry.put(to.carry.open(browser(PLAYED).carry.text())), false); } finally { console.error = error; }
  assert.deepEqual(to.kept(), kept);
});
test('whatever the game saves goes into the file, or is left out on purpose', () => {
  const OUT = ['asking', 'player-number', 'fullscreen', 'show-impacts', 'collection-real', 'music'];
  const cwd = fileURLToPath(new URL('../../', import.meta.url)), carry = readFileSync(cwd + 'game/carry.js', 'utf8'), found = new Set();
  for (const file of execFileSync('git', ['ls-files', '*.js'], { cwd, encoding: 'utf8' }).split('\n').filter(f => f && !f.startsWith('tools/'))) {
    const src = readFileSync(cwd + file, 'utf8');
    if (!/localStorage|store\.setItem|openSave/.test(src)) continue;
    for (const [, name] of src.matchAll(/\b(?:KEY|KEPT|REAL|ASKED|WAVES) = '([^']+)'|(?:[gs]etItem|openSave)\('([^']+)'/g).map(m => [0, m[1] ?? m[2]])) found.add(name);
  }
  assert.ok(found.size > 14);
  assert.deepEqual([...found].filter(name => !OUT.includes(name) && !new RegExp(`(^|[ '{])${name}'?:`, 'm').test(carry)), []);
});

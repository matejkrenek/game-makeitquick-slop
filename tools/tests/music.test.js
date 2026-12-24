// Rules of the music, run by `npm test`: every layer has its file, and it follows how tense it is
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { AUTHOR, FIGHTS, situations, songs } from '../../sound/music.js';
import { createHeat, createTurns, tensionOf } from '../../game/tension.js';

globalThis.location ??= { hostname: '' };   // the storage of the engine asks where the page is and what it is called
globalThis.document ??= { documentElement: { dataset: {} } };
const { mixAt } = await import('../../engine/sound/score.js');

test('every song has its files, its author and mixes only its own layers', () => {
  for (const s of songs) assert.ok(s.credit.includes(AUTHOR) && /CC(0| BY)/.test(s.credit), s.id);
  for (const s of songs) for (const x of s.stems) assert.ok(existsSync(new URL(`${s.file}${x.id}.ogg`, s.dir)), s.file + x.id);
  for (const { id, mix } of situations) {
    const song = songs.find(s => s.id === mix.song);
    for (const [key, v] of Object.entries(mix)) if (!['song', 'tone', 'pixel'].includes(key) && v) assert.ok(song.stems.some(x => x.id === key), `${id}: ${key}`);
  }
  for (const id of FIGHTS) assert.deepEqual(situations.filter(s => s.mix.song === id).map(s => s.level), [0, 0.5, 1]);
});
test('between two levels it is mixed from both and never jumps', () => {
  for (const id of FIGHTS) {
    let last = mixAt(id, 0, situations);
    assert.equal(last.voice, 0);
    for (let k = 0.01; k <= 1.001; k += 0.01) {
      const now = mixAt(id, Math.min(1, k), situations);
      for (const key of Object.keys(now)) if (key !== 'song') assert.ok(key === 'tone' ? Math.abs(Math.log2(now.tone / last.tone)) < 0.06 : Math.abs(now[key] - last[key]) < 0.03, `${id} ${key} at ${k}`);
      last = now;
    }
    assert.equal(last.voice, 1);
  }
  assert.equal(mixAt('holizna', 0.7, situations).voice, 1);
  assert.equal(mixAt('ptsd', 1, situations, { 'ptsd-close': { voice: 0.2 } }).voice, 0.2);
  assert.equal(mixAt('nothing', 0, situations), null);
});
test('tension grows with who is near, with wounds and shots', () => {
  const at = (...far) => tensionOf({ on: true, foes: far.map(far => ({ far })) });
  assert.equal(tensionOf({}), 0);
  assert.ok(at() < at(12) && at(12) < at(5) && at(5) < at(5, 5) && at(5, 5) < at(5, 5, 5, 5));
  assert.ok(tensionOf({ on: true, foes: [{ far: 5, weight: 2.3 }] }) > at(5));
  assert.ok(tensionOf({ on: true, health: 0.2 }) > at() && tensionOf({ on: true, heat: 1 }) > at());
  assert.ok(at(1, 1, 1, 1, 1, 1, 1, 1) <= 1);
  const heat = createHeat(6);
  for (let i = 0; i < 20; i++) heat.add();
  assert.equal(heat.now, 1);
  heat.update(7);
  assert.equal(heat.now, 0);
});
test('all songs are heard before one of them comes again, and never twice in a row', () => {
  const turns = createTurns(FIGHTS), heard = Array.from({ length: 41 }, () => { const { next } = turns, id = turns.take(); assert.equal(id, next); return id; });
  heard.slice(1).forEach((id, i) => assert.notEqual(id, heard[i]));
  assert.equal(new Set(heard.slice(0, FIGHTS.length)).size, FIGHTS.length);
});

// Rules of the music, run by `npm test`: every song has its file and says whose it is, own songs are read right, and it follows how tense it is
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { CREDITS } from '../../data/credits.js';
import { SONGS } from '../../sound/songs.js';
import { PRE, ZOMBIES } from '../../sound/zombies.js';
import { fromName, readTags } from '../../game/tags.js';
import { BEAT, LEAD, PHASES, THEME, THEMES } from '../../sound/theme.js';
import { changeOf, nextBeat, phaseOf } from '../../game/theme.js';
import { levelOf, phaseIn } from '../../game/drops.js';
import { mayChange, pick } from '../../game/shuffle.js';
import { createHeat, tensionOf } from '../../game/tension.js';

test('every song has its file, its author and a licence that lets the game share it', async () => {
  const all = [...SONGS, ...ZOMBIES];
  assert.equal(new Set(all.map(s => s.id)).size, all.length);
  for (const s of all) {
    assert.ok((await stat(new URL(s.url))).size > (s.bpm ? 5e5 : 7e5), s.id);
    assert.ok(s.title && s.by && /^CC(0| BY) \d\.\d$/.test(s.licence) && /^https:\/\/(freemusicarchive\.org\/music\/.+|www\.free-stock-music\.com\/.+\.html)$/.test(s.page), s.id);
  }
});
const bytes = (...parts) => new Uint8Array(parts.flatMap(p => typeof p === 'string' ? [...Buffer.from(p, 'latin1')] : [...p]));
const four = n => [n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255], seven = n => [n >>> 21 & 127, n >>> 14 & 127, n >>> 7 & 127, n & 127];
const tagged = (version, name, frames, flags = 0) => { const size = version === 4 ? seven : version === 3 ? four : n => four(n).slice(1), all = bytes(...frames.map(([id, data]) => bytes(id, size(data.length), version === 2 ? [] : [0, 0], data)), new Uint8Array(20)); return new File([bytes('ID3', [version, 0, flags], seven(all.length)), all, new Uint8Array(500)], name); };
const jpeg = new Uint8Array(300).fill(7); jpeg.set([0xff, 0xd8, 0xff]);
test('title, author and picture of an own song are read from the file', async () => {
  const wide = t => bytes([1, 0xff, 0xfe], new Uint8Array(new Uint16Array([...t].map(c => c.charCodeAt(0))).buffer));
  const three = await readTags(tagged(3, 'x.mp3', [['TIT2', wide('Žluťoučký kůň')], ['TPE1', bytes([0], 'Somebody')], ['APIC', bytes([0], 'image/jpeg', [0, 3], 'front', [0], jpeg)]]));
  assert.deepEqual([three.title, three.by, three.picture.type], ['Žluťoučký kůň', 'Somebody', 'image/jpeg']);
  assert.deepEqual(new Uint8Array(await three.picture.arrayBuffer()), jpeg);
  const last = await readTags(tagged(4, 'x.mp3', [['TIT2', bytes([3], Buffer.from('Čau').toString('latin1'), [0])], ['APIC', bytes([1], 'image/jpeg', [0, 0, 0xff, 0xfe, 65, 0, 0, 0], jpeg)]]));
  assert.deepEqual([last.title, last.by, last.picture.size], ['Čau', '', 300]);
  const old = await readTags(tagged(2, 'x.mp3', [['TT2', bytes([0], 'Old')], ['TP1', bytes([0], 'One')], ['PIC', bytes([0], 'JPG', [3, 0], jpeg)]]));
  assert.deepEqual([old.title, old.by, old.picture.size], ['Old', 'One', 300]);
});
test('a file without tags is called by its name, a broken one does no harm', async () => {
  assert.deepEqual(fromName('03 - Some One - The Song.mp3'), { by: 'Some One', title: 'The Song' });
  assert.deepEqual(fromName('99_problems.mp3'), { by: '', title: '99 problems' });
  assert.deepEqual(fromName('1999.mp3'), { by: '', title: '1999' });
  for (const f of [new File([], 'A - B.mp3'), new File([bytes('ID3', [3, 0, 0], seven(5000), 'TIT2', four(1e6), [0, 0, 0])], 'A - B.mp3'), new File([new Uint8Array(50)], 'A - B.wav')]) assert.deepEqual(await readTags(f), { by: 'A', title: 'B', picture: null });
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
test('every phase of the main theme has its file, as long as the game thinks', async () => {
  assert.ok(THEME.title && THEME.by && THEME.about);
  for (const [id, { url, long }] of Object.entries(PHASES)) {
    const seconds = (await stat(new URL(url))).size * 8 / 128000;   // all are mp3 of 128 kb/s
    assert.ok(seconds > long + 2 * LEAD - 0.01 && seconds < long + 2 * LEAD + 0.15, `${id}: ${seconds} s`);
  }
});
test('the other theme songs have their files, authors and a place in the credits', async () => {
  const rows = CREDITS.flatMap(group => group.rows);
  assert.equal(new Set([THEME, ...THEMES, ...SONGS].map(s => s.id)).size, 1 + THEMES.length + SONGS.length);
  for (const s of THEMES) assert.ok(s.about && s.by === THEME.by && (await stat(new URL(s.url))).size > 1e6 && rows.some(r => r.who === s.title), s.id);
});
test('phases of the theme follow the tension and do not flicker', () => {
  assert.deepEqual([0, 0.2, 0.5, 0.9].map(k => phaseOf('calm', k)), ['calm', 'tense', 'fight', 'fury']);
  assert.equal(phaseOf('fury', 0.6), 'fury');
  assert.equal(phaseOf('fight', 0.6), 'fight');
  assert.equal(phaseOf('fury', 0), 'calm');
  assert.equal(phaseOf('breath', 0.2), 'tense');
});
test('a phase takes over on a beat, soon when it gets worse', () => {
  const origin = 3.1;
  for (const every of [1, 2, 4]) for (let now = origin; now < 12; now += 0.137) {
    const at = nextBeat(now, origin, every), beats = (at - origin) / (BEAT * every);
    assert.ok(Math.abs(beats - Math.round(beats)) < 1e-6 && at > now + 0.05 && at < now + BEAT * every + 0.07);
  }
  assert.ok(changeOf('tense', 'fight').every < changeOf('fight', 'tense').every);
  assert.ok(changeOf('breath', 'tense').blow > 0 && !changeOf('fight', 'breath').blow);
});
test('no song comes again until all others were heard, and never twice in a row', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'];
  let now = 'a', heard = [];
  for (let turn = 0; turn < 40; turn++) {
    const all = [now];
    while (all.length < ids.length) { const [id, past] = pick(ids, heard, now); assert.ok(!all.includes(id)); all.push(now = id); heard = past; }
    const [id, past] = pick(ids, heard, now);
    assert.notEqual(id, now); assert.deepEqual(past, [now, id]);
    now = id; heard = [now];
  }
  assert.equal(pick(['a', 'b', 'new'], ['a', 'b'], 'b')[0], 'new');   // an own song that was just added
  assert.equal(pick(['a'], [], 'a')[0], 'a');
});
test('songs change between rounds or when nothing happens, not in a fight or in a pause', () => {
  const theme = { played: 200, endless: true }, song = { played: 100, endless: false };
  assert.ok(mayChange({ ...song, rest: true }) && !mayChange({ ...song, rest: true, played: 40 }) && !mayChange(song) && !mayChange({ ...song, menu: true }));
  assert.ok(mayChange({ ...theme, menu: true }) && mayChange({ ...theme, level: 0.1 }) && !mayChange({ ...theme, level: 0.6 }));
  assert.ok(!mayChange({ ...theme, paused: true }) && !mayChange({ ...theme, menu: true, busy: true }));
  assert.ok(!mayChange({ ...song, rest: true, picked: true }) && !mayChange({ ...theme, rest: true, picked: true }));
});
test('phases of songs of the zombies are where the tool has put them', async () => {
  const tool = await readFile(new URL('../sound/zombies.py', import.meta.url), 'utf8');
  for (const { id, bpm, phases, long, boss, url } of ZOMBIES) {
    const [, tempo, , parts] = tool.match(new RegExp(`'${id.slice(7)}': \\('[\\w-]+', '[\\w-]+', (\\d+), ([\\d.]+), \\{(.+)\\}\\)`)), bars = [...parts.matchAll(/'(\w+)': \(\d+, (\d+)\)/g)].map(m => [m[1], +m[2]]);
    assert.equal(+tempo, bpm, id);
    assert.deepEqual(Object.entries(phases).map(([name, p]) => [name, Math.round(p.long * bpm / 240)]), bars, id);
    let at = 0;
    for (const p of Object.values(phases)) { assert.ok(Math.abs(p.from - at - PRE) < 1e-9, id); at = p.from + p.long; }
    assert.ok(phases.calm && phases.fight && phases.fury && (boss || phases.tense) && Math.abs(at - long) < 1e-9, id);
    const file = await readFile(new URL(url)), i = file.indexOf('mvhd') + 4;   // the length of the file, from its head
    assert.ok(Math.abs(file.readUInt32BE(i + 16) / file.readUInt32BE(i + 12) - long) < 0.05, id);
  }
  for (const boss of [true, false]) assert.ok(ZOMBIES.filter(s => s.boss === boss).length > 1);
});
test('music of the zombies grows with the fight, a boss is hard from the beginning', () => {
  const wave = (...far) => tensionOf({ on: true, foes: far.map(far => ({ far })) });
  assert.equal(levelOf('calm', { tension: wave(20) }), 'tense');
  assert.equal(levelOf('tense', { tension: wave(8, 6, 5) }), 'fight');
  assert.equal(levelOf('fight', { tension: wave(2, 2, 3, 3) }), 'fury');
  assert.equal(levelOf('fury', { tension: 0 }), 'tense');
  assert.equal(levelOf('fury', { rest: true, tension: 0.9 }), 'calm');
  assert.equal(levelOf('calm', { boss: 1 }), 'fight');
  assert.equal(levelOf('fight', { boss: 0.4 }), 'fury');
  assert.equal(phaseIn(ZOMBIES.find(s => !s.phases.tense), 'tense'), 'fight');
});

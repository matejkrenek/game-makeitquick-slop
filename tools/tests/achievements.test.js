// Achievements: every one can be finished, by what it says and by nothing plain, and the witness sees what the player did
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { FAR, GROUPS, LIST, PISTOLS } from '../../achievements/list.js';
import { createWitness } from '../../achievements/witness.js';
import { STRIKES } from '../../arena/strikes.js';
import { STYLES } from '../../arena/style.js';
import { KINDS, WEAPONS } from '../../arena/waves.js';
import { PRIZES } from '../../collection/rewards.js';
import { createAchievements } from '../../engine/lib/achievements.js';
import { CELLS } from '../../ui/pictures/achievements.js';

const read = name => readFileSync(new URL('../../' + name, import.meta.url), 'utf8');
const fresh = () => createAchievements(LIST, { save: { read: () => ({}), write: () => false } }), ids = list => list.map(i => i.id).sort();
const plain = { strike: null, part: 'chest', far: 8, hp: 1, human: false, foe: '', times: 1, moves: [], scoped: false, air: false, sliding: false, flipping: false, lying: false, spin: 0, weapon: 'glock-19', scope: false, last: false, row: 1, row3: false, focus: 0, same: 1 };
const by = more => { const all = fresh(); all.tell('kill', plain); return ids(all.tell('kill', { ...plain, ...more })); };

test('each has a medal, a picture, a kind and texts that fit', () => {
  const icons = read('ui/medals.js');
  for (const { id, icon, rank, group, name, note } of LIST) {
    assert.ok(new RegExp(`\\b${icon}: [{']`).test(icons), icon); assert.ok(PRIZES[rank] && GROUPS[group], id);
    assert.ok(CELLS[icon], icon + ' has no picture');
    assert.ok(name.length <= 32 && note.length <= 68, id);
  }
  assert.equal(new Set(LIST.map(i => i.name)).size, LIST.length);
  assert.deepEqual([...read('range/weapons.js').matchAll(/^    id: '([^']+)', name/gm)].map(m => m[1]).sort(), [...PISTOLS].sort());
  for (const id of PISTOLS) assert.ok(WEAPONS[id], id);
});
test('a plain kill is only the first blood', () => {
  assert.deepEqual(ids(fresh().tell('kill', plain)), ['first']); assert.deepEqual(by({}), []);
});
test('a kill counts for what it was', () => {
  const near = id => ({ strike: id, weapon: null });
  assert.deepEqual(by(near('kick-front')), ['boot']);
  assert.deepEqual(by({ ...near('kick-high'), part: 'head' }), ['boot', 'headkick']);
  assert.deepEqual(by({ ...near('kick-drop'), moves: ['frontflip', 'kick'] }), ['boot', 'circus', 'dropkick']);
  assert.deepEqual(by(near('shove-palm')), ['palm', 'slap']); assert.deepEqual(by(near('shove-whip')), ['slap', 'whip']);
  const sniper = { weapon: 'ssg10', scope: true };
  assert.deepEqual(by({ ...sniper, scoped: true }), []); assert.deepEqual(by(sniper), ['noscope']);
  assert.deepEqual(by({ ...sniper, spin: 360, air: true }), ['air', 'noscope', 'noscope-air', 'noscope-spin']);
  assert.deepEqual(by({ far: FAR, last: true }), ['far', 'last-round']);
  assert.deepEqual(by({ times: 5, moves: ['slide', 'jump', 'vault', 'dodge', 'frontflip', 'roll-back'] }), ['combo-2', 'combo-3', 'combo-5', 'roll', 'sink']);
  assert.deepEqual(by({ part: 'head', moves: ['slide', 'jump'] }), ['textbook']); assert.deepEqual(by({ part: 'head', moves: ['jump', 'slide'] }), []);
  assert.deepEqual(by({ ...near('kick-side'), times: 5 }), ['boot', 'combo-2', 'combo-3', 'combo-5', 'ten']);
  assert.deepEqual(by({ ...near('kick-side'), foe: 'brute', hp: 0.05, focus: 2 }), ['barely', 'boot', 'brute', 'focus', 'focus-two']);
});
test('zombies have their own', () => {
  assert.deepEqual(by({ foe: 'walker' }), []); assert.deepEqual(by({ foe: 'walker', same: 2, legless: true, window: true }), ['dead-legs', 'dead-skewer', 'dead-window']);
  assert.deepEqual(by({ same: 2 }), [], 'two opponents of a duel are no zombies');
  const on = (event, facts) => ids(fresh().tell(event, facts)), wave = more => on('wave', { n: 1, shots: 9, used: ['glock-19'], harm: 5, ...more });
  assert.deepEqual(wave({}), ['wave-one']); assert.deepEqual(wave({ harm: 0 }), ['dead-clean', 'wave-one']); assert.deepEqual(wave({ shots: 0, used: [] }), ['knuckles', 'wave-one']);
  assert.deepEqual(wave({ n: 5 }), ['dead-pistol', 'wave-five', 'wave-one']); assert.deepEqual(wave({ n: 5, used: ['glock-19', 'ak-47'] }), ['wave-five', 'wave-one']);
  assert.deepEqual(on('burst', { kills: 3, mine: false }), []); assert.deepEqual(on('burst', { kills: 3, mine: true }), ['dead-burst']);
});
test('all of them can be finished', () => {
  const all = fresh(), moves = Object.keys(STYLES).filter(id => STYLES[id].combo);
  for (const weapon of Object.keys(WEAPONS)) for (let i = 0; i < 10; i++) all.tell('kill', { ...plain, weapon, part: 'head', moves, times: 5, scope: true, spin: 360, air: true, sliding: true, flipping: true, lying: true, last: true, row: 2, row3: true, focus: 2, hp: 0.05, human: true, far: 50 });
  for (let i = 0; i < 6; i++) for (const strike of Object.keys(STRIKES)) all.tell('kill', { ...plain, strike, weapon: null, part: 'head', moves, times: 5, foe: 'brute' });
  for (let i = 0; i < 350; i++) for (const foe of Object.keys(KINDS)) all.tell('kill', { ...plain, foe, strike: i ? null : 'kick-front', headless: true, legless: true, window: true, spits: true, same: 2 });
  all.tell('burst', { kills: 3, mine: true });
  for (let i = 0; i < 50; i++) all.tell('match', { won: true, level: 'hard', online: false, to: 1000, others: 0, behind: 600, shots: 0 });
  for (let n = 1; n <= 15; n++) all.tell('wave', { n, shots: 0, used: ['glock-19'], harm: 0 });
  for (let i = 0; i < 25; i++) all.tell('crate', { tier: 5 });
  for (const weapon of PISTOLS) all.tell('build', { weapon, helped: false });
  all.tell('round', { foes: 4, kills: 4 }); all.tell('crash'); all.tell('own');
  assert.deepEqual(all.list.filter(i => !i.done).map(i => i.id), []);
});
test('a match pays only for what was in it', () => {
  const end = more => ids(fresh().tell('match', { won: true, level: 'normal', online: false, to: 1000, others: 300, behind: 100, shots: 40, ...more }));
  assert.deepEqual(end({}), ['win']); assert.deepEqual(end({ won: false, others: 0, shots: 0, behind: 900 }), []);
  assert.deepEqual(end({ level: 'hard', others: 0 }), ['hard', 'shutout', 'win']); assert.deepEqual(end({ behind: 500, shots: 0 }), ['comeback', 'pacifist', 'win']);
  const round = r => ids(fresh().tell('round', r));
  assert.deepEqual(round({ foes: 1, kills: 1 }), []); assert.deepEqual(round({ foes: 4, kills: 3 }), []); assert.deepEqual(round({ foes: 2, kills: 2 }), ['ace']);
});
test('the witness says how the player stood when the shot was fired', () => {
  const told = [], heard = [], person = { scoped: 0, airborne: true, sliding: false, stunting: null, lying: null, yaw: 0, onFall: null };
  const shooter = { kind: { id: 'ssg10', data: { shooting: { pose: { scope: {} } } } }, focus: { who: null }, rounds: 3, each(f) { f({ weapon: { on: h => heard.push(h) } }); } };
  const witness = createWitness(shooter, { tell: (event, facts) => told.push([event, facts]) }), fire = () => heard.forEach(h => h({ name: 'fire' })), play = { times: 1, moves: [] };
  witness.join(person); witness.fresh();
  const turn = (degrees, s, n = 30) => { for (let i = 0; i < n; i++) { person.yaw += degrees / n * Math.PI / 180; witness.update(s / n, person); } };
  turn(0, 0.1); turn(-360, 0.6); fire(); person.airborne = false; person.scoped = 1;
  witness.kill({ part: 'chest', play });
  let [, k] = told.at(-1);
  assert.ok(k.air && k.scope && !k.scoped && k.spin > 340 && !k.last && k.row === 1 && k.weapon === 'ssg10');
  turn(0, 0.4); fire(); shooter.rounds = 0; shooter.focus.who = 'me'; witness.kill({ part: 'head', play }); [, k] = told.at(-1);
  assert.ok(!k.air && k.scoped && k.spin < 5 && k.last && k.row === 2 && !k.row3 && k.focus === 1); assert.equal(witness.shots, 2); assert.deepEqual(witness.used, ['ssg10']); assert.equal(k.same, 1);
  turn(0, 1); witness.kill({ strike: 'kick-low', part: 'shin', play }); [, k] = told.at(-1);
  assert.ok(k.weapon === null && !k.scope && !k.last && !k.air && k.row3 && k.focus === 2);
  turn(180, 0.2); turn(-180, 0.2); fire(); witness.kill({ part: 'chest', play }); assert.ok(told.at(-1)[1].spin < 200, 'there and back is no turn');
  witness.kill({ part: 'chest', play, foe: 'walker', window: true }); [, k] = told.at(-1); assert.ok(k.same === 2 && k.window, 'the same shot went through');
  person.onFall('front'); assert.equal(told.at(-1)[0], 'kill'); person.onFall('crash'); assert.equal(told.at(-1)[0], 'crash');
});

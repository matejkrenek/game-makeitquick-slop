// Combos: different tricks right after each other multiply the points of a kill, the same ones again and again end it
import test from 'node:test';
import assert from 'node:assert/strict';
import { COMBO, FINISH, KILL, chains, createCombo, finishOf, pointsOf, repeats } from '../../arena/combo.js';
import { STYLES } from '../../arena/style.js';

function make() {
  const heard = [], c = createCombo({ onStep: (t, n) => heard.push(['step', t, n]), onWarn: k => heard.push(['warn', k]), onLost: (t, repeated) => heard.push(['lost', t, repeated]) });
  return { c, heard, all: (...ids) => { for (const id of ids) { c.did(id); c.update(0.5); } return c.times; } };
}

test('moves alone bring no points, they multiply those of a kill', () => {
  const { c, all } = make();
  assert.equal(pointsOf(c.play().times), KILL);
  assert.equal(all('slide', 'roll-forward', 'frontflip'), 1.8);
  assert.equal(pointsOf(c.play().times), 1.8 * KILL);
  assert.equal(pointsOf(3, { by: 'head' }), Math.round(3 * KILL * FINISH.head.times)); assert.equal(pointsOf(2, { by: 'head', base: 10 }), 30);
  assert.equal(pointsOf(1, { by: 'melee' }), KILL * FINISH.melee.times); assert.ok(FINISH.melee.times > FINISH.head.times);
  assert.deepEqual([finishOf('glock', 'chest'), finishOf('glock', 'head'), finishOf('kick-high', 'head'), finishOf('shove-palm', 'chest'), finishOf('shove-whip', 'head')], ['', 'head', 'melee', 'melee', 'melee']);
  assert.deepEqual(c.play(), { times: 1.8, ago: 1.5, moves: ['slide', 'roll-forward', 'frontflip'] });
  assert.equal(all('vault', 'dodge', 'dive', 'kick', 'push', 'jump'), 2.8);
});
test('it ends when nothing comes, but not while a move goes on, and by a fall', () => {
  const { c, heard } = make();
  c.did('slide'); c.update(5, { busy: true }); assert.ok(c.on);
  c.update(COMBO.lasts - 0.1); assert.ok(c.on); c.update(0.2); assert.ok(!c.on); assert.equal(c.times, 1);
  c.did('backflip'); c.drop();
  assert.deepEqual(heard.filter(h => h[0] === 'lost'), [['lost', 1.2, false], ['lost', 1.4, false]]);
});
test('a jump goes on with a combo and never begins one, an unknown move does nothing', () => {
  const { c, all } = make();
  assert.equal(all('jump', 'handstand', 'near'), 1); assert.equal(c.on, false);
  assert.equal(all('slide', 'jump'), 1.3);
});
test('the third of the same in a row ends it, with a warning before, and going on brings nothing', () => {
  const { c, heard, all } = make();
  all('frontflip', 'backflip');   // the same kind of trick
  assert.equal(c.times, 1.6); assert.equal(c.risk, 'Flip'); assert.deepEqual(heard.at(-1), ['warn', 'flip']);
  assert.equal(all('sideflip'), 1); assert.deepEqual(heard.at(-1), ['lost', 1.6, true]);
  assert.equal(all('frontflip', 'backflip', 'frontflip'), 1); assert.equal(c.on, false);
  assert.equal(all('slide', 'frontflip'), 1.6);   // something else and it goes on
});
test('a sequence that repeats ends it: flip, roll, flip, roll, and three tricks twice', () => {
  const { c, all } = make();
  all('frontflip', 'roll-forward', 'backflip'); assert.equal(c.risk, 'Roll');
  assert.equal(all('roll-back'), 1);
  const three = make();
  three.all('slide', 'vault', 'dodge', 'slide', 'vault'); assert.equal(three.c.risk, 'Dodge');
  assert.equal(three.all('dodge'), 1);
  const jumps = make();
  jumps.all('slide', 'jump', 'slide', 'jump'); assert.equal(jumps.c.risk, 'Slide');
  assert.equal(jumps.all('slide'), 1);
  const other = make();
  assert.ok(other.all('frontflip', 'roll-forward', 'backflip', 'slide', 'roll-forward', 'vault') > 2);
});
test('nobody keeps a combo or spams by any pattern of two tricks', () => {
  for (const a of Object.keys(STYLES)) for (const b of Object.keys(STYLES)) {
    if (!STYLES[a].combo || !STYLES[b].combo) continue;
    const { c } = make();
    let most = 1;
    for (let i = 0; i < 40; i++) { c.did(i % 2 ? b : a); c.update(0.8); most = Math.max(most, c.times); }
    assert.ok(most <= 1.9 && (c.times < 1.5 || [a, b].every(id => chains(id) || STYLES[id].follows)), `${a} ${b} ${most} ${c.times}`);
  }
});
test('from wall to wall it goes on: wall jumps, runs along walls and both in turns, but alone they are not worth much', () => {
  for (const line of [['wall-jump'], ['wallrun'], ['wallrun', 'wall-jump'], ['wallrun', 'wall-jump', 'wall-jump'], ['wallrun', 'jump', 'wall-jump', 'jump']]) {
    const { c, heard, all } = make();
    for (let i = 0; i < 6; i++) all(...line);
    assert.ok(c.on && c.risk === null, line.join()); assert.ok(!heard.some(([what]) => what !== 'step'), line.join());
    assert.ok(c.times > 1.3 && c.times < 2.1, `${line} ${c.times}`);
  }
  const { c, all } = make();
  all('wall-jump', 'wall-jump', 'wall-jump', 'wall-jump', 'slide'); assert.ok(c.on);
  all('wall-jump', 'slide'); assert.equal(c.on, false, 'with something else in it the sequence repeats as any other');
});
test('which moves may repeat is only a line in the table', () => {
  assert.deepEqual(['wall-jump', 'wallrun', 'slide', 'flip', 'roll'].map(chains), [true, true, false, false, false]);
  STYLES.vault.chains = true;
  try { const { all } = make(); all('vault', 'vault', 'vault', 'vault'); assert.ok(all('wall-jump', 'vault', 'wall-jump') > 1); } finally { delete STYLES.vault.chains; }
});
test('the most needs nearly everything there is', () => {
  const every = ['slide', 'jump', 'frontflip', 'roll-forward', 'wallrun', 'wall-jump', 'climb', 'dive', 'dodge', 'vault', 'kick', 'push'], { all } = make();
  assert.ok(all(...every) < COMBO.most - 0.5, 'once each is not enough');
  const line = make();
  assert.ok(line.all('slide', 'jump', 'wallrun', 'wall-jump', 'wallrun', 'wall-jump', 'slide', 'jump', 'frontflip', 'roll-forward', 'climb') < 3);
  const long = make();
  long.all(...every, 'slide', 'backflip', 'vault', 'wallrun', 'roll-back', 'wall-jump', 'dive', 'kick', 'climb', 'dodge', 'sideflip', 'slide', 'wallrun', 'push', 'vault', 'roll-forward', 'climb', 'kick', 'dive', 'dodge');
  assert.ok(long.c.on && long.c.times >= 3.5, String(long.c.times));
});
test('what repeats', () => {
  assert.deepEqual(['aaa', 'aa', 'abab', 'baa', 'abcabc', 'abcab', 'xabab', 'abba'].map(t => repeats([...t])), [true, false, true, false, true, false, true, false]);
});

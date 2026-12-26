// Against zombies moves protect the player instead of multiplying points
import test from 'node:test';
import assert from 'node:assert/strict';
import { COMBO } from '../../arena/combo.js';
import { GUARD, escapeOf, guardOf, leftOf } from '../../arena/guard.js';
import { STYLES } from '../../arena/style.js';
import { createComboing } from '../../range/combo.js';

const FLIP = 1 + STYLES.frontflip.combo;
const make = (guards = true) => createComboing({ sfx: { play() {} } }, { guards }), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const run = (c, s, person = {}) => { for (let i = 0; i < Math.round(s * 100); i++) c.update(0.01, 0.01, person); };

test('a flip protects most while it goes on and a second after, then the combo alone', () => {
  const c = make();
  near(c.harm, 1);
  c.did('frontflip'); near(c.harm, leftOf(guardOf(FLIP), GUARD.escape.flip));
  run(c, 3, { stunting: { id: 'frontflip' } }); near(c.harm, leftOf(guardOf(FLIP), GUARD.escape.flip));
  run(c, GUARD.after - 0.1); assert.ok(c.harm < 0.4);
  run(c, 0.2); near(c.harm, 1 - guardOf(FLIP));
  run(c, COMBO.lasts); near(c.harm, 1);
});
test('more moves protect more, never fully', () => {
  const c = make();
  let before = 1;
  for (const id of ['slide', 'roll-forward', 'vault', 'frontflip', 'dodge', 'backflip', 'wallrun']) { c.did(id); run(c, GUARD.after + 0.1); assert.ok(c.harm <= before, id); before = c.harm; }
  assert.ok(leftOf(guardOf(COMBO.most), GUARD.escape.flip) > 0.1); near(guardOf(99), GUARD.most);
});
test('repeating and a fall end it at once, a kick alone gets nobody away', () => {
  const c = make();
  for (const id of ['frontflip', 'backflip', 'sideflip']) c.did(id);
  near(c.harm, 1);
  c.clear(); c.did('sideflip'); c.drop(); near(c.harm, 1);
  c.did('kick'); near(c.harm, 1 - guardOf(1 + STYLES.kick.combo)); assert.equal(escapeOf('kick'), 0);
});
test('in a duel moves protect nobody', () => { const c = make(false); c.did('frontflip'); near(c.harm, 1); });

// The routine of the assembly with the real weapon, but without hands: nothing is refused and it ends ready to shoot
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPistol } from '../../engine/weapon/index.js';
import { mechanics as glockMechanics } from '../../weapons/glock-19/mechanics.js';
import { hands as glockHands } from '../../weapons/glock-19/grips.js';
import { mechanics as deagleMechanics } from '../../weapons/desert-eagle/mechanics.js';
import { hands as deagleHands } from '../../weapons/desert-eagle/grips.js';
import { mechanics as coltMechanics } from '../../weapons/colt-1911/mechanics.js';
import { hands as coltHands } from '../../weapons/colt-1911/grips.js';
import { createDeeds } from '../../assembly/deeds.js';
import { ROUNDS, START } from '../../assembly/desk.js';
import * as glock from '../../assembly/glock-19.js';
import * as deagle from '../../assembly/desert-eagle.js';
import * as colt from '../../assembly/colt-1911.js';
import { grips } from '../../assembly/grips.js';
import { createClock, lineAt } from '../../assembly/score.js';

// The CZ P-10 C and the Walther PDP are the same as the Glock inside
const PISTOLS = { 'Glock 19': [glock, glockMechanics, glockHands], 'Desert Eagle': [deagle, deagleMechanics, deagleHands], 'Colt 1911': [colt, coltMechanics, coltHands] };

// push = how much of an act the player does in a second, 0 = the hands do it alone
function perform(mechanics, score, dt, push = 0) {
  const clock = createClock(score); clock.alone = !push;
  const weapon = createPistol(mechanics, { random: () => 0.5 }).set(START), deeds = createDeeds(weapon), said = [];
  let apart = [];
  weapon.on(e => said.push(e.name === 'refused' ? `refused ${e.what} ${e.why}` : e.name));
  for (let i = 0, n = 0; clock.t < score.length + 0.5; n++) {
    assert.ok(n * dt < 400, 'it gets to the end');
    clock.push(push * dt); clock.update(dt);
    const { t } = clock;
    for (; i < score.cues.length && score.cues[i].t <= t; i++) deeds.cue(score.cues[i].what, score.cues[i].value);
    deeds.follow(Object.fromEntries(Object.entries(score.lines).map(([name, list]) => [name, lineAt(list, t)])), dt, clock.speed);
    if (deeds.pulling) weapon.pull(mechanics.trigger.travel, 60); else weapon.free();
    weapon.update(dt);
    const off = Object.keys(weapon.state.off).filter(u => weapon.state.off[u]);
    if (off.length > apart.length) apart = off;
  }
  return { weapon, said, apart };
}

for (const [name, [{ routine, holds = [] }, mechanics, hands]] of Object.entries(PISTOLS)) {
  test(name + ' is cleared, taken apart, put together and loaded, whatever the speed of the picture and of the player', () => {
    for (const dt of [1 / 240, 1 / 60, 1 / 45]) for (const [by, push] of [[0, 0], [0.5, 0.7], [0.99, 3], [0.3, 40]]) {
      const { weapon, said, apart } = perform(mechanics, routine({ chance: () => by }), dt, push), { state } = weapon, when = `step ${dt}, chance ${by}, the player pushes ${push}`;
      assert.deepEqual(said.filter(x => x.startsWith('refused')), [], when);
      assert.ok(!said.includes('fire'), 'nothing is shot at the table');
      assert.deepEqual(apart.sort(), [...mechanics.strip].sort(), when);
      assert.ok(Object.values(state.off).every(x => !x) && state.slide.x === 0, when);
      assert.equal(state.chamber?.kind, 'live', when);
      assert.equal(state.magazine.mag.count, ROUNDS - 1, when);   // one of them is in the barrel
      assert.ok(state.magazine.seated, when);
    }
  });
  test(name + ': every hold of the hands is there and both hands begin and end on the weapon or the table', () => {
    const known = new Map([...hands.grips, ...grips, ...holds].map(g => [g.id, g])), { cues, chapters } = routine(), last = {}, parts = new Set(Object.values(mechanics.units).flat());
    for (const { what, value } of cues) if (what === 'hand') { const [side, id] = value; assert.ok(known.has(id), id); assert.equal(known.get(id).hand, side, id); last[side] = id; }
    assert.deepEqual(last, { right: 'pistol', left: 'support' });
    assert.ok(chapters.every((c, i) => !i || c.t > chapters[i - 1].t));
    for (const h of holds) assert.ok(parts.has(h.part) || ['frame', 'magazine', 'round_chamber'].includes(h.part), h.id);
  });
}
test('two times are never the same', () => {
  const a = glock.routine({ chance: () => 0.1 }), b = glock.routine({ chance: () => 0.9 }), end = (s, thing) => s.ways.filter(w => w.thing === thing).map(w => w.to.join());
  for (const thing of ['slide', 'barrel', 'recoil', 'magazine', 'frame']) assert.notDeepEqual(end(a, thing), end(b, thing), thing);
});
test('the time waits in an act until the player does it', () => {
  const clock = createClock({ acts: [{ t: 1, end: 2, way: [0, 1] }] }), go = s => { for (let i = 0; i < s * 60; i++) clock.update(1 / 60); };
  go(3); assert.ok(clock.t < 1 && clock.t > 0.99 && clock.act);
  clock.push(0.5); go(2); assert.ok(Math.abs(clock.t - 1.5) < 0.01, 'the hand is where the mouse is');
  clock.push(-1); go(1); assert.ok(clock.t > 1.49, 'it never goes back');
  clock.push(1); go(1); assert.ok(clock.t > 2 && !clock.act);
});

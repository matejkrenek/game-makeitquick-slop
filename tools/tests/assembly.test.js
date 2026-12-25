// The routine of the assembly with the real weapon, but without hands: nothing is refused and it ends ready to shoot
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPistol } from '../../engine/weapon/index.js';
import { mechanics } from '../../weapons/glock-19/mechanics.js';
import { hands } from '../../weapons/glock-19/grips.js';
import { createDeeds } from '../../assembly/deeds.js';
import { ROUNDS, START, routine } from '../../assembly/glock-19.js';
import { grips } from '../../assembly/grips.js';
import { lineAt } from '../../assembly/score.js';

function perform(score, dt) {
  const weapon = createPistol(mechanics, { random: () => 0.5 }).set(START), deeds = createDeeds(weapon), said = [];
  let apart = [];
  weapon.on(e => said.push(e.name === 'refused' ? `refused ${e.what} ${e.why}` : e.name));
  for (let t = 0, i = 0; t < score.length + 0.5; t += dt) {
    for (; i < score.cues.length && score.cues[i].t <= t; i++) deeds.cue(score.cues[i].what, score.cues[i].value);
    deeds.follow(Object.fromEntries(Object.entries(score.lines).map(([name, list]) => [name, lineAt(list, t)])), dt);
    if (deeds.pulling) weapon.pull(mechanics.trigger.travel, 60); else weapon.free();
    weapon.update(dt);
    const off = Object.keys(weapon.state.off).filter(u => weapon.state.off[u]);
    if (off.length > apart.length) apart = off;
  }
  return { weapon, said, apart };
}

test('the Glock is cleared, taken apart, put together and loaded, at any speed of the picture', () => {
  for (const dt of [1 / 240, 1 / 60, 1 / 45]) for (const by of [0, 0.5, 0.99]) {
    const { weapon, said, apart } = perform(routine({ chance: () => by }), dt), { state } = weapon, name = `step ${dt}, chance ${by}`;
    assert.deepEqual(said.filter(x => x.startsWith('refused')), [], name);
    assert.ok(!said.includes('fire'), 'nothing is shot at the table');
    assert.deepEqual(apart.sort(), ['barrel', 'recoil', 'slide'], name);
    assert.ok(Object.values(state.off).every(x => !x) && state.slide.x === 0, name);
    assert.equal(state.chamber?.kind, 'live', name);
    assert.equal(state.magazine.mag.count, START.rounds + ROUNDS - 1, name);   // one of them is in the barrel
    assert.ok(state.magazine.seated, name);
  }
});
test('every hold of the hands is there and both hands begin and end on the weapon or the table', () => {
  const known = new Map([...hands.grips, ...grips].map(g => [g.id, g])), { cues, chapters } = routine(), last = {};
  for (const { what, value } of cues) if (what === 'hand') { const [side, id] = value; assert.ok(known.has(id), id); last[side] = id; }
  assert.deepEqual(last, { right: 'pistol', left: 'support' });
  assert.ok(chapters.every((c, i) => !i || c.t > chapters[i - 1].t));
});
test('two times are never the same', () => {
  const a = routine({ chance: () => 0.1 }), b = routine({ chance: () => 0.9 }), end = (s, thing) => s.ways.filter(w => w.thing === thing).map(w => w.to.join());
  for (const thing of ['slide', 'barrel', 'recoil', 'magazine', 'frame']) assert.notDeepEqual(end(a, thing), end(b, thing), thing);
});

// The man in front of the main menu, game/antics.js, with the real moves of a person: he does everything, comes back from everywhere and leaves the menu on the left alone
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPerson } from '../../engine/3d/person.js';
import { createAntics } from '../../game/antics.js';

const STEP = 1 / 60;
function seeded(n) { return () => (n = n * 16807 % 2147483647) / 2147483647; }
// Minutes with him in a picture of this shape
function lives(seed, aspect, minutes) {
  const random = seeded(seed), antics = createAntics(random), half = Math.tan(22 * Math.PI / 180) * aspect, person = createPerson({ eye: 1.62, low: 1.06, speed: 2.3, runSpeed: 5.6, aimSpeed: 1.2, outside: true }), p = person.position;
  const did = new Map(), stunts = new Set(), from = antics.start(half), seen = { left: Infinity, near: Infinity, far: 0, away: 0 };
  p.set(from.x, 0, from.z); person.yaw = from.yaw; person.clumsy = { flip: 0, vault: 0 };
  let was = '', away = 0;
  for (let t = 0; t < minutes * 60; t += STEP) {
    const busy = !!(person.stunting || person.sliding || person.airborne || person.tumble), keys = antics.next(STEP, { x: p.x, z: p.z, yaw: person.yaw, busy, hands: false, down: !!person.lying }, half);
    if (keys.jump) person.jump();
    if (keys.duck) person.duck(); else if (!person.sliding && !person.stunting && !person.lying) person.crouching = !!keys.crouch;
    if (keys.lie) person.lie();
    if (keys.stunt) { person.clumsy = { flip: keys.clumsy ? 1 : 0, vault: 0, onto: keys.clumsy ? 'back' : null }; assert.ok(person.stunt(keys.stunt, { move: keys.move }), `${keys.stunt} did not begin in ${antics.doing}`); stunts.add(keys.stunt); }
    person.yaw += (keys.turn ?? 0) * STEP;
    person.update(STEP, keys.move, !!keys.aim, !!keys.run);
    if (antics.doing !== was) { was = antics.doing; if (was) did.set(was, (did.get(was) ?? 0) + 1); }
    const part = p.x / (-p.z * half);
    away = part > 1.1 ? away + STEP : 0;
    seen.left = Math.min(seen.left, part); seen.near = Math.min(seen.near, -p.z); seen.far = Math.max(seen.far, -p.z); seen.away = Math.max(seen.away, away);
  }
  return { did, stunts, seen, antics };
}

test('he does everything he can, the calm things more often than the tricks', () => {
  const { did, stunts, antics } = lives(5, 16 / 9, 8), sum = list => list.reduce((n, id) => n + (did.get(id) ?? 0), 0);
  for (const id of [...antics.calms, ...antics.tricks]) assert.ok(did.get(id), `never ${id}`);
  for (const id of ['flip-front', 'flip-back', 'flip-side', 'roll-back']) assert.ok(stunts.has(id), `never ${id}`);
  assert.ok(sum(antics.calms) > sum(antics.tricks));
});

for (const [name, aspect, left] of [['wide', 16 / 9, -0.35], ['very wide', 21 / 9, -0.35], ['narrow', 4 / 3, -0.5]]) test(`in a ${name} picture he stays beside the menu and in sight`, () => {
  for (const seed of [3, 11, 42]) {
    const { seen } = lives(seed, aspect, 4);
    assert.ok(seen.left > left, `he went to ${seen.left.toFixed(2)} on the left`);
    assert.ok(seen.near > 2.7, `he came as near as ${seen.near.toFixed(2)} m`);
    assert.ok(seen.far < 9, `he went as far as ${seen.far.toFixed(2)} m`);
    assert.ok(seen.away < 5, `nobody was there for ${seen.away.toFixed(1)} s`);
  }
});

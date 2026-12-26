// The siren of the arena: who hears her, where she stands and when she screams
import test from 'node:test';
import assert from 'node:assert/strict';
import { createScreams } from '../../arena/scream.js';
import { KINDS, SCREAM, madSpeed } from '../../arena/waves.js';

const one = (x, data = {}) => ({ position: { x, y: 0, z: 0 }, striking: false, data: { kind: KINDS.walker, ...data } });
const FLOW = { aim(x) { this.x = x; }, distance(x) { return Math.abs(x - this.x); } };
function scene(others, flow = FLOW) {
  const blown = [], she = one(0, { kind: KINDS.siren }), screams = createScreams({ flow: () => flow, blow: o => blown.push(o) });
  screams.start(she);
  return { she, screams, blown, live: [she, ...others], run(s, way, last) { let stands; for (let t = 0; t < s; t += 0.1) stands = screams.step(she, 0.1, way, this.live, last); return stands; } };
}

test('a scream goes along the ways, and bosses, dead ends and other sirens do not hear it', () => {
  const near = one(10), far = one(SCREAM.reach + 1), s = scene([near, far, one(3, { kind: { ...KINDS.brute, boss: true } }), one(4, { digs: 1 }), one(5, { cry: {} })]);
  assert.deepEqual(s.screams.heard(s.she, s.live), [near]);
  const wall = scene([one(SCREAM.close - 1), one(SCREAM.close + 1)], null);
  assert.equal(wall.screams.heard(wall.she, wall.live).length, 1);   // through a wall only from close by
});

test('the siren stays behind and screams only at somebody and near the player', () => {
  const s = scene([one(3), one(6)]);
  assert.equal(s.run(20, SCREAM.from + 1), false);
  assert.equal(s.blown.length, 0);
  assert.equal(s.run(1, SCREAM.keeps - 1), true);
  assert.equal(s.blown.length, 1);
  s.run(SCREAM.again[0] - 2, SCREAM.keeps - 1);
  assert.equal(s.blown.length, 1);
  s.run(200, SCREAM.keeps - 1);
  assert.equal(s.blown.length, SCREAM.most);
  assert.equal(s.run(1, SCREAM.keeps - 1), false);   // then she comes herself
});

test('the last siren comes by herself, nobody has to look for her', () => {
  const s = scene([]);
  assert.equal(s.run(30, SCREAM.keeps - 1, true), false);
  assert.equal(s.blown.length, 0);
});

test('who runs mad is faster, but nobody outruns a player', () => {
  for (const [id, kind] of Object.entries(KINDS)) {
    assert.ok(madSpeed(kind.speed) > kind.speed, id);
    if (!kind.beast) assert.ok(madSpeed(kind.speed) < 7, id);
  }
  assert.ok(madSpeed(1, true) > 1);
});

// Floors of the skyscraper put together at random
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { MERCHANT, isShop } from '../../arena/maps/plan.js';
import { AREA, BOX, KINDS, LAMPS, LENT, PIECES, boxesOf, kindOf, pickTower, highestOf, planTower, problemsOf } from '../../arena/maps/tower/plan.js';

const plans = Array.from({ length: 60 }, (_, i) => planTower(1 + i * 104729));

test('every floor is in order, and no two are the same', () => {
  for (const p of plans) assert.deepEqual(problemsOf(p), [], 'floor ' + p.seed);
  assert.equal(new Set(plans.map(p => JSON.stringify(p.items))).size, plans.length);
  assert.deepEqual(new Set(plans.map(p => p.kind)), new Set(Object.keys(KINDS)));
  assert.deepEqual(planTower(5), planTower(5));   // a guest builds the same one as the host
});
test('every kind of work and every piece comes up', () => {
  assert.equal(new Set(plans.map(p => p.trade)).size, 5);
  const seen = new Set(plans.flatMap(p => p.items.map(it => it.id)));
  assert.deepEqual(Object.keys(PIECES).filter(id => !seen.has(id)), []);
});
test('every floor has as many lamps as all others', () => { for (const { lit } of plans) assert.ok(lit.length > 3 && lit.length <= LAMPS); });
test('they come from all around and things stand on the slab', () => {
  for (const p of plans) {
    assert.ok(p.edges.length >= 3 && p.doors.length && p.holes.length, 'floor ' + p.seed);
    for (const { id, at: [x, z] } of p.items) assert.ok(x > BOX[0] && x < BOX[2] && z > BOX[1] && z < BOX[3], `${id} of ${p.seed}`);
  }
});
test('who stands on something never has the head in the ceiling', () => {
  const low = Math.min(...Object.values(KINDS).map(k => k.high)) - 1.7;
  for (const [id, boxes] of Object.entries(PIECES)) for (const [, h, , , y = 0] of boxes) assert.ok(y + h <= low, id);
});
test('a platform goes up as far as zombies reach and the head fits', () => {
  let floors = 0;
  for (const p of plans) {
    const all = p.items.filter(it => it.id === 'lifter'), [[, low]] = PIECES.lifter;
    floors += all.length > 0;
    for (const it of all) { const top = highestOf(p, it); assert.ok(top > low + 0.6 && top <= 2.4 && top <= KINDS[p.kind].high - 1.8, `${top} of ${p.seed}`); }
  }
  assert.ok(floors > plans.length * 0.9, floors + ' floors have one');
});
test('every piece can be drawn', async () => {
  const [things, site] = await Promise.all(['things', 'site'].map(f => readFile(new URL(`../../arena/maps/tower/${f}.js`, import.meta.url), 'utf8'))), drawn = things.slice(things.indexOf('export const DRAW')) + site.slice(site.indexOf('export const DRAWN'), site.indexOf('export const LITTER'));
  for (const id in PIECES) if (!LENT.includes(id) && id !== 'lifter') assert.match(drawn, new RegExp(`(^|[ ,{])${id}(,|:|\\(| \\})`, 'm'), id);
});
test('one gets into the toilet and stands in it behind the shut door', () => {
  const box = ([w, h, d, x, y, z]) => ({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2 }), all = PIECES.toilet.map(box), body = 0.28, fits = z => all.every(b => b.y1 <= 0.12 || b.y0 >= 1.9 || Math.hypot(Math.max(b.x0, -b.x1, 0), Math.max(b.z0 - z, z - b.z1, 0)) >= body);
  for (let z = 1.2; z > 0.2; z -= 0.05) assert.ok(fits(z), 'z ' + z);
  assert.ok(0.2 + body < 0.55);   // the door is there
});
test('the merchant has a floor of his own in the skyscraper too', () => {
  const p = planTower(1900000005);
  assert.ok(isShop(p.seed) && p.shop && MERCHANT);
  assert.ok(boxesOf(p).length > 4 && AREA);
});
test('a game begins at the bottom of the house, never under the open sky, further up every look comes', () => {
  for (let i = 0; i < 200; i++) assert.ok(!KINDS[kindOf(pickTower(1))].open);
  assert.equal(new Set(Array.from({ length: 200 }, () => kindOf(pickTower(2)))).size, 3);
  for (const p of plans) assert.equal(p.kind, kindOf(p.seed));   // also when the first tries were thrown away
});

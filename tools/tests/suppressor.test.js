// What the suppressor does to a shot, and the hand that screws it on and off
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSuppressor, soundSpeed } from '../../engine/3d/suppressor.js';
import { createRecoil } from '../../engine/3d/recoil.js';
import { hands } from '../../weapons/glock-19/grips.js';
import { mechanics } from '../../weapons/glock-19/mechanics.js';
import { shooting } from '../../weapons/glock-19/shooting.js';
import { LENGTH, fitting, fittingAt } from '../../range/fitting.js';
import { createBrain } from '../../duel/brain.js';

const source = name => readFileSync(new URL('../../' + name, import.meta.url), 'utf8');
// The file itself needs three.js, so only its numbers are read
const spec = new Function('return ' + source('weapons/suppressor/suppressor.js').match(/export const spec = (\{[^]*?\n\});/)[1])();
const make = air => createSuppressor(spec, { body: shooting.body, speed: mechanics.bullet.speed / 1000, air });

test('less push, a muzzle that rises less and a bullet a little quicker', () => {
  const can = make();
  assert.ok(can.impulse > 0.85 && can.impulse < 0.97, 'impulse ' + can.impulse);
  assert.ok(can.rise > 0.45 && can.rise < 0.75, 'rise ' + can.rise);
  assert.ok(can.rise < can.shove && can.shove < can.impulse);
  assert.ok(can.speed > 1 && can.speed < 1.03);
  const top = less => { const r = createRecoil(shooting.recoil, { random: () => 0.5 }); let most = 0; r.kick('fire', 1, 0, less); for (let i = 0; i < 200; i++) { r.update(0.001); most = Math.max(most, r.turn[0]); } return most; };
  assert.ok(Math.abs(top(can) / top(null) - can.rise) < 0.01);
});
test('a heavier one lifts the muzzle less and is slower in the hands', () => {
  const heavy = createSuppressor({ ...spec, mass: spec.mass * 2 }, { body: shooting.body, speed: 332 });
  assert.ok(heavy.rise < make().rise && heavy.heavy > make().heavy);
});
test('the bullet is slower than sound in a warm room and cracks in the frost', () => {
  assert.ok(Math.abs(soundSpeed(20) - 343.2) < 0.3);
  assert.equal(make(20).shot().crack, false);
  const cold = make(-6);
  assert.equal(cold.shot().crack, true);
  assert.ok(cold.heard() > make(20).heard() * 2);
  for (const [map, crack] of [['christmas', true], ['sand', false], ['garage', false]]) assert.equal(make(+source(`duel/maps/${map}.js`).match(/ air: (-?\d+)/)[1]).crack, crack, map);
});
test('the first shot is louder and flashes, after a pause it does so again', () => {
  const can = make(), [first, second] = [can.shot(), can.shot()];
  assert.ok(first.first && !second.first && first.flash > second.flash * 3 && first.decibels > second.decibels && second.decibels < 135);
  can.update(spec.warm + 1);
  assert.ok(can.shot().first);
});
test('it gets hot by shooting and cools down', () => {
  const can = make();
  for (let i = 0; i < 15; i++) can.shot();
  const hot = can.heat;
  assert.ok(hot > 0.2 && hot < 1);
  can.update(60);
  assert.ok(can.heat < hot * 0.6);
});
test('the model has what the game asks for', () => {
  const names = JSON.parse(source('models/suppressor.gltf.json')).nodes.map(n => n.name), text = source('weapons/suppressor/suppressor.js');
  for (const [, id] of text.matchAll(/part\('(\w+)'/g)) assert.ok(names.includes(id), id);
  assert.ok(names.includes(text.match(/muzzle: '(\w+)'/)[1]));
});
test('it goes from the belt onto the barrel without a jump, and the same way back', () => {
  for (const way of ['on', 'off']) {
    let last = fittingAt(way, 0);
    for (let t = 0.002; t <= LENGTH[way]; t += 0.002) {
      const now = fittingAt(way, t);
      assert.ok(Math.hypot(...now.at.map((x, i) => x - last.at[i])) < 0.006, `${way} ${t}`);
      assert.ok(Math.abs(now.turn[2] - last.turn[2]) < 0.05 && Math.abs(now.hand - last.hand) < 0.05, `${way} ${t}`);
      last = now;
    }
  }
  const on = fittingAt('on', LENGTH.on), off = fittingAt('off', 0);
  for (const x of [...on.at, ...on.turn, ...off.at, ...off.turn]) assert.ok(Math.abs(x) < 1e-9);
  assert.ok(on.done && !off.done);
});
for (const way of ['on', 'off']) test(`hands screw it ${way} with grips that exist and end on the weapon`, () => {
  const ids = hands.grips.map(g => g.id), moves = fitting(way)(), left = moves.filter(m => m[1] === 'hand');
  for (const [, , [id]] of left) assert.ok(ids.includes(id), id);
  assert.equal(left.at(-1)[2][0], 'support');
  const fit = moves.find(m => m[1] === 'fit'), away = left.at(-1);
  assert.ok(away[0] >= fit[0] + LENGTH[way], 'the hand stays until it is done');
});
test('the opponent knows less exactly where a quiet shot came from', () => {
  const far = wide => { let most = 0; for (let i = 0; i < 200; i++) { const b = createBrain({ flow: { free: () => true }, solids: [], spots: [[0, 0]] }); b.hear(5, 5, wide); most = Math.max(most, Math.abs(b.known.x - 5)); } return most; };
  assert.ok(far(2) <= 1 && far(6) > 1.5);
});

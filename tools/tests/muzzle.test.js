// What things on the muzzle do to a shot, and the hand that screws them on and off
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMuzzleDevice, soundSpeed } from '../../engine/3d/muzzle-device.js';
import { createRecoil } from '../../engine/3d/recoil.js';
import { hands } from '../../weapons/glock-19/grips.js';
import { hands as rifleHands } from '../../weapons/ak-47/grips.js';
import { mechanics as rifle } from '../../weapons/ak-47/mechanics.js';
import { shooting as rifleShooting } from '../../weapons/ak-47/shooting.js';
import { hands as pumpHands } from '../../weapons/pump-shotgun/grips.js';
import { mechanics as pump } from '../../weapons/pump-shotgun/mechanics.js';
import { shooting as pumpShooting } from '../../weapons/pump-shotgun/shooting.js';
import { STATS } from '../../weapons/stats.js';
import { mechanics } from '../../weapons/glock-19/mechanics.js';
import { shooting } from '../../weapons/glock-19/shooting.js';
import { fitting, fittingAt, lengthOf } from '../../range/fitting.js';
import { DEVICES, LONG } from '../../weapons/muzzle/devices.js';
import { createBrain } from '../../duel/brain.js';

const source = name => readFileSync(new URL('../../' + name, import.meta.url), 'utf8');
const spec = DEVICES.suppressor;
const make = air => createMuzzleDevice(spec, { body: shooting.body, speed: mechanics.bullet.speed / 1000, air });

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
  const heavy = createMuzzleDevice({ ...spec, mass: spec.mass * 2 }, { body: shooting.body, speed: 332 });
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
const other = (spec, body = shooting.body) => createMuzzleDevice(spec, { body, speed: 332 });
test('nothing on the muzzle changes nothing', () => {
  const bare = other({ mass: 0, reach: 0.2 }), s = bare.shot();
  for (const x of [bare.rise, bare.shove, bare.speed, bare.heavy, s.ears, s.flash, s.port]) assert.ok(Math.abs(x - 1) < 1e-9);
  assert.ok(!s.first && !s.crack && !s.quiet && bare.heard() === Infinity);
});
test('a compensator holds the muzzle down, a brake takes the push back and is louder', () => {
  const up = other(DEVICES.compensator), back = other(DEVICES.brake), s = up.shot(), b = back.shot();
  assert.ok(up.rise < 0.35 && up.rise > 0.15 && up.shove > 0.95, `${up.rise} ${up.shove}`);
  assert.ok(back.shove < 0.45 && back.shove > 0.2 && b.ears > 1.7, `${back.shove} ${b.ears}`);
  assert.ok(s.flash > 0.3 && s.up > 0.3 && s.jet > 1 && b.side > 0.3 && b.jet > 1 && !s.quiet && up.heard() === Infinity);
});
test('anything can be screwed on, by as many turns as it needs', () => {
  for (const turns of [1, 2, 6]) {
    assert.ok(fittingAt('on', lengthOf(turns), turns).done && !fittingAt('on', lengthOf(turns) - 0.01, turns).done);
    const moves = fitting('on', { turns, grip: 'mine' })();
    assert.equal(moves.filter(m => m[1] === 'say' && m[2][0] === 'muzzle-turn').length, turns);
    assert.ok(moves.some(m => m[1] === 'hand' && m[2][0] === 'mine'));
  }
});
test('the match weight makes bullets and hands more exact and the weapon slower', () => {
  const w = other(DEVICES.weight);
  assert.ok(w.spread < 0.6 && w.steady < 0.7 && w.speed === 1 && w.shot().ears === 1);
  assert.ok(w.heavy > other(DEVICES.compensator).heavy && w.heavy > other(DEVICES.brake).heavy);
});
test('each thing is the best at something', () => {
  const made = Object.fromEntries(Object.entries(DEVICES).map(([id, d]) => [id, other(d)])), best = (what, id) => { for (const o in made) if (o !== id) assert.ok(what(made[id]) < what(made[o]), `${id} and ${o}`); };
  best(d => d.shot().ears, 'suppressor'); best(d => d.shove, 'brake'); best(d => d.rise, 'compensator'); best(d => d.pace, 'weight'); best(d => d.spread, 'weight'); best(d => d.heavy, 'compensator');
});
test('a heavy thing swings up and back slowly, but as high as its kick says', () => {
  const go = pace => { const r = createRecoil(shooting.recoil, { random: () => 0.5 }); r.pace = pace; let most = 0, at = 0; r.kick('fire'); for (let i = 0; i < 600; i++) { r.update(0.001); if (r.turn[0] > most) { most = r.turn[0]; at = i; } } return [most, at]; };
  const [high, soon] = go(1), [same, late] = go(DEVICES.weight.felt.pace);
  assert.ok(Math.abs(same / high - 1) < 0.02 && late > soon * 1.4, `${high} ${soon} ${same} ${late}`);
});
test('every pistol has its own shot through every thing', () => {
  const cues = source('sound/cues.js');
  for (const id in DEVICES) assert.match(source('weapons/muzzle/muzzles.js'), new RegExp(`id: '${id}', name: '[^']+', sound: '`));
  for (const [file, pre] of [['cz-p10c', 'cz-'], ['walther-pdp', 'pdp-']]) for (const what of ['quiet', 'compensator', 'brake', 'weight']) assert.ok(source(`weapons/${file}/feel.js`).includes(`'${what}-fire': '${pre}${what}-fire'`), pre + what);
  for (const what of ['quiet', 'compensator', 'brake', 'weight']) assert.ok(source('weapons/colt-1911/mechanics.js').includes(`'${what}-fire': 'colt-${what}-fire'`), 'colt-' + what);
  for (const what of ['quiet', 'compensator', 'brake', 'weight']) assert.ok(source('weapons/mac-10/mechanics.js').includes(`'${what}-fire': 'mac-${what}-fire'`), 'mac-' + what);
  for (const what of ['quiet', 'compensator', 'brake', 'weight']) assert.ok(source('weapons/mp5/mechanics.js').includes(`'${what}-fire': 'mp5-${what}-fire'`), 'mp5-' + what);
  for (const pre of ['', 'cz-', 'pdp-', 'colt-', 'mac-', 'mp5-']) assert.ok(cues.includes(`...devices('${pre}'`), pre);
});
test('on the shotgun the choke keeps pellets together, the duckbill sends them to the sides, on a rifle the brake takes the kick', () => {
  const on = (id, { mechanics, shooting }) => createMuzzleDevice(LONG[id], { body: shooting.body, speed: mechanics.bullet.speed / 1000 }), shotgun = { mechanics: pump, shooting: pumpShooting }, bill = on('duckbill', shotgun), choke = on('choke', shotgun), brake = on('brake', { mechanics: rifle, shooting: rifleShooting });
  assert.ok(STATS.choke.spread <= 0.6 && choke.wide === 1 && choke.flat === 1);
  assert.ok(bill.wide > 2 && bill.flat < 0.5 && !STATS.duckbill.spread);
  assert.ok(brake.shove > 0.3 && brake.shove < 0.6 && brake.rise > 0.5 && brake.rise < 0.8, `${brake.shove} ${brake.rise}`);
  for (const d of [bill, choke]) assert.ok(d.rise > 0.7 && d.rise <= 1 && d.heavy < 1.1, `${d.rise}`);
  for (const [own, id] of [[pump, 'choke'], [pump, 'duckbill'], [rifle, 'brake']]) assert.ok(source('sound/cues.js').includes(`shot('${own.sounds[id + '-fire']}'`), id);
  for (const { grips } of [rifleHands, pumpHands]) assert.ok(grips.some(g => g.id === 'muzzle-short'));
  const names = JSON.parse(source('models/muzzle-long.gltf.json')).nodes.map(n => n.name);
  for (const id in LONG) for (const n of [id, id + '_front', id + '_body']) assert.ok(names.includes(n), n);
  for (const n of ['thread_shotgun', 'thread_rifle']) assert.ok(names.includes(n), n);
});
test('the model has every thing, its parts and the end where the bullet comes out', () => {
  const names = JSON.parse(source('models/muzzle.gltf.json')).nodes.map(n => n.name), text = source('weapons/muzzle/muzzles.js');
  for (const id in DEVICES) for (const n of [id, id + '_front']) assert.ok(names.includes(n), n);
  for (const [, id] of text.matchAll(/part\('(\w+)', '/g)) assert.ok(names.includes(id) || JSON.parse(source('models/muzzle-long.gltf.json')).nodes.some(n => n.name === id), id);
  assert.ok(names.includes('muzzle_thread'));
  for (const [, id] of text.matchAll(/writing\('(\w+)'\)/g)) assert.ok(names.includes('markings_' + id), id);
});
test('it goes from the belt onto the barrel without a jump, and the same way back', () => {
  for (const way of ['on', 'off']) for (const belt of [undefined, [-0.12, -0.3, 0.5]]) {
    let last = fittingAt(way, 0, undefined, belt);
    for (let t = 0.002; t <= lengthOf(); t += 0.002) {
      const now = fittingAt(way, t, undefined, belt);
      assert.ok(Math.hypot(...now.at.map((x, i) => x - last.at[i])) < 0.006, `${way} ${t}`);
      assert.ok(Math.abs(now.turn[2] - last.turn[2]) < 0.05 && Math.abs(now.hand - last.hand) < 0.05, `${way} ${t}`);
      last = now;
    }
  }
  const on = fittingAt('on', lengthOf()), off = fittingAt('off', 0);
  for (const x of [...on.at, ...on.turn, ...off.at, ...off.turn]) assert.ok(Math.abs(x) < 1e-9);
  assert.ok(on.done && !off.done);
});
for (const way of ['on', 'off']) test(`hands screw it ${way} with grips that exist and end on the weapon`, () => {
  const ids = hands.grips.map(g => g.id), moves = fitting(way)(), left = moves.filter(m => m[1] === 'hand');
  for (const [, , [id]] of left) assert.ok(ids.includes(id), id);
  assert.equal(left.at(-1)[2][0], 'support');
  const fit = moves.find(m => m[1] === 'fit'), away = left.at(-1);
  assert.ok(away[0] >= fit[0] + lengthOf(), 'the hand stays until it is done');
});
test('the opponent knows less exactly where a quiet shot came from', () => {
  const far = wide => { let most = 0; for (let i = 0; i < 200; i++) { const b = createBrain({ flow: { free: () => true }, solids: [], spots: [[0, 0]] }); b.hear(5, 5, wide); most = Math.max(most, Math.abs(b.known.x - 5)); } return most; };
  assert.ok(far(2) <= 1 && far(6) > 1.5);
});

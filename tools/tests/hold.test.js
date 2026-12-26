// A zombie that catches the player: bites, the pull to the ground, and all that ends it. Without a picture
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHold } from '../../arena/hold.js';
import { GRIP } from '../../arena/waves.js';

const STEP = 1 / 60;
function world({ led = false } = {}) {
  const person = { position: { x: 0, y: 0, z: 0 }, held: null }, live = [], said = [], log = { hurt: [], hold: [], down: 0 };
  const zombie = (x = 0, z = -1.4) => {
    const one = { position: { x, y: 0, z }, yaw: Math.PI, scale: 1, gone: new Set(), vx: 0, vz: 0, striking: false, data: { net: live.length + 1, wait: 0, thrown: 0, charge: null }, move(vx, vz, dt) { one.position.x += vx * dt; one.position.z += vz * dt; } };
    live.push(one); return one;
  };
  const others = [], hold = createHold({ person, live, preys: () => [person, ...others], led: () => led, tell: (net, on) => said.push([net, on]), hurt: share => log.hurt.push(share), onHold: one => log.hold.push(one), onDown() { log.down++; person.tumble = {}; }, strike(one, what) { one.striking = true; one.what = [what, what === 'bite' ? 0.4 : 0.35]; } });
  const run = s => { for (let t = 0; t < s; t += STEP) { hold.update(STEP); for (const one of live) { hold.step(one, STEP); if (one.what && (one.what[1] -= STEP) <= 0) { const [what] = one.what; one.what = null; one.striking = false; hold.lands(one, what); } } } };
  return { person, live, said, log, hold, zombie, run, others };
}

test('it bites, then pulls the player down, and nobody else may do it for a while', () => {
  const { person, log, hold, zombie, run, said } = world(), one = zombie();
  assert.ok(hold.take(one)); assert.ok(person.held);
  run(1.5); assert.ok(Math.abs(Math.hypot(one.position.x, one.position.z) - GRIP.near) < 0.05, 'it comes close'); assert.equal(log.down, 0);
  run(GRIP.lasts);
  assert.equal(log.down, 1); assert.equal(person.held, null); assert.equal(hold.one, null);
  assert.deepEqual(log.hurt, [GRIP.bite, GRIP.bite, GRIP.falls]); assert.deepEqual(said, [[1, true], [1, false]]);
  person.tumble = null;
  assert.equal(hold.take(one), false); run(GRIP.rest); assert.ok(hold.take(one));
});
test('a push, a kick, death and lost arms all set the player free', () => {
  for (const end of [(w, one) => w.hold.free(one, { way: { x: 0, z: -1 }, throws: 5 }), (w, one) => { one.data.thrown = 0.5; }, w => { w.live.length = 0; }, (w, one) => { one.gone.add('arm_L').add('fore_R'); }, (w, one) => { one.data.calm = true; }]) {
    const w = world(), one = w.zombie();
    w.hold.take(one); w.run(0.5); end(w, one); w.run(0.1);
    assert.equal(w.person.held, null, end.toString()); assert.equal(w.hold.one, null); assert.equal(w.log.hold.at(-1), null);
    w.run(4); assert.equal(w.log.down, 0);
  }
});
test('who jumps, slides, dodges or lies there is not caught, neither by a zombie without arms', () => {
  for (const state of ['airborne', 'sliding', 'dodging', 'lying', 'tumble', 'vault']) { const w = world(); w.person[state] = true; assert.equal(w.hold.take(w.zombie()), false, state); }
  const w = world(), one = w.zombie(); one.gone.add('fore_L').add('arm_R'); assert.equal(w.hold.take(one), false);
});
test('somebody else who is caught only looks so here', () => {
  const w = world(), one = w.zombie(), mate = { position: { x: 3, y: 0, z: -1.4 } };
  w.others.push(mate); one.position.x = 2;
  w.hold.others(one, mate); w.run(1.5);
  assert.ok(one.hold > 0.9 && Math.abs(Math.abs(mate.position.x - one.position.x) - GRIP.near) < 0.05);
  assert.equal(w.person.held, null); assert.deepEqual(w.log.hurt, []); assert.deepEqual(w.said, []);
  w.hold.others(one, null); w.run(0.5); assert.ok(one.data.holds === null && one.hold < 0.1);
});

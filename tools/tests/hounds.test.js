// A pack of guard dogs: who leads it, who goes where and what happens when the leader falls
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHounds, legsOf } from '../../arena/hounds.js';
import { HOUND, KINDS } from '../../arena/waves.js';

// A world without the rest of the game: dogs go straight where they are told to. solid(x, z) = there is a wall
function scene({ solid = () => false, dogs = HOUND.pack, far = 14 } = {}) {
  let n = 7;
  const random = () => (n = (n * 16807) % 2147483647) / 2147483647, live = [], heard = [], strikes = [], player = { position: { x: 0, y: 0, z: 0 }, height: 1.7 };
  const clear = (x0, z0, x1, z1) => Array.from({ length: 13 }, (_, i) => i / 12).every(k => !solid(x0 + (x1 - x0) * k, z0 + (z1 - z0) * k));
  const hounds = createHounds({ clear, random, voice: (one, id) => heard.push({ one, id }), blow: (one, id) => heard.push({ one, id }) });
  for (let i = 0; i < dogs; i++) { const one = { position: { x: (i - 1) * 0.6, y: 0, z: -far - i }, yaw: Math.PI, gone: new Set(), striking: false, data: { kind: KINDS.hound } }; hounds.join(one); live.push(one); }
  let time = 0;
  function run(seconds, each = () => {}) {
    for (let t = 0; t < seconds; t += 0.05) {
      time += 0.05;
      hounds.update(0.05, live);
      for (const one of live) {
        const { position: at, data: d } = one, dx = -at.x, dz = -at.z, distance = Math.hypot(dx, dz) || 1e-6;
        if (d.leap) { at.x += d.leap[0] * 6 * 0.05; at.z += d.leap[1] * 6 * 0.05; if ((d.left -= 0.05) < 0) { hounds.struck(one, ...d.leap); d.leap = null; } continue; }
        const plan = hounds.plan(one, player, 0.05, { far: distance, dx, dz, seen: clear(at.x, at.z, 0, 0) }), [gx, gz] = plan.goal ? [plan.goal[0] - at.x, plan.goal[1] - at.z] : [dx, dz], g = Math.hypot(gx, gz) || 1, step = Math.min(g, KINDS.hound.speed * plan.speed * 0.05);
        assert.ok(Number.isFinite(plan.speed) && plan.speed >= 0 && plan.speed <= 1 && plan.hunch >= 0 && plan.hunch <= 1);
        at.x += gx / g * step; at.z += gz / g * step;
        one.yaw = plan.stares || !step ? Math.atan2(-dx, -dz) : Math.atan2(-gx, -gz);
        if (plan.strike) { strikes.push({ one, what: plan.strike, time, far: distance }); if (plan.strike === 'pounce') { d.leap = [dx / distance, dz / distance]; d.left = 0.6; } }
      }
      each(time);
    }
  }
  return { hounds, live, heard, strikes, player, run };
}

test('the leader stops in front of the player while the others go to both sides, and only then they leap', () => {
  const { hounds, live, heard, strikes, run } = scene(), [leader, ...others] = live;
  let nearest = Infinity;
  run(6, () => { if (!strikes.length) nearest = Math.min(nearest, Math.hypot(leader.position.x, leader.position.z)); if (hounds.packs[0].phase === 'stalk') others.forEach(o => { o.side = o.position.x; }); });
  assert.equal(hounds.packs.length, 1);
  assert.ok(hounds.leads(leader) && nearest > HOUND.near && nearest <= HOUND.stands + 0.1, 'the leader came to ' + nearest);
  assert.ok(Math.sign(others[0].side) !== Math.sign(others[1].side) && others.every(o => Math.abs(o.side) > 2), 'both sides');
  assert.ok(heard.some(h => h.one === leader && h.id === 'hound-growl') && heard.some(h => h.one === leader && h.id === 'bark'));
  assert.ok(strikes.length > 1 && strikes[0].one !== leader && strikes[0].what === 'pounce');
  for (const { what, far } of strikes) assert.ok(what === 'snap' ? far < HOUND.snaps : far > HOUND.from && far < HOUND.to);
});
test('two of a pack never leap in the same moment, and everybody comes again', () => {
  const { live, strikes, run } = scene();
  run(30);
  strikes.reduce((a, b) => { assert.ok(b.time - a.time >= HOUND.between - 0.06, `${a.time} and ${b.time}`); return b; });
  for (const one of live) assert.ok(strikes.filter(s => s.one === one).length >= 3, 'dog ' + live.indexOf(one));
});
test('when the leader falls the others stand for a while, then another one leads', () => {
  const { hounds, live, strikes, run } = scene();
  run(3); live.shift(); strikes.length = 0;
  run(HOUND.dazed - 0.2, () => assert.equal(strikes.length, 0));
  assert.ok(hounds.leads(live[0]));
  run(6);
  assert.ok(strikes.length);
});
test('nobody waits for ever: a player with the back in a corner, one dog alone, a dog without legs', () => {
  const corner = scene({ solid: (x, z) => x < -0.6 || x > 0.8 || z > 0.6 });
  corner.live.forEach((one, i) => { one.position.x = 0; one.position.z = -14 - i; });
  corner.run(16);
  assert.ok(corner.strikes.length, 'corner');
  const alone = scene({ dogs: 1 });
  alone.run(16);
  assert.ok(alone.strikes.length, 'alone');
  const lame = scene();
  for (const part of ['arm_L', 'fore_L', 'hand_L', 'fore_R']) lame.live[0].gone.add(part);
  assert.deepEqual(legsOf(lame.live[0]), { lost: 2, drags: true });
  lame.run(30);
  assert.ok(lame.strikes.some(s => s.one === lame.live[0] && s.what === 'snap'), 'without front legs it still bites');
});
test('a new pack begins when one is full, and an empty one is forgotten', () => {
  const { hounds, live, run } = scene({ dogs: 4 });
  assert.equal(hounds.packs.length, 2);
  assert.ok(hounds.leads(live[0]) && hounds.leads(live[3]));
  live.length = 0; run(0.1);
  assert.equal(hounds.packs.length, 0);
});

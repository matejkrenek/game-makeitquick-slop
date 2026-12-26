// Zombies together: up to four games that talk through a pretended room, without a picture
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrail } from '../../engine/net/trail.js';
import { createHerd, pack, unpack } from '../../arena/herd.js';
import { createParty, lookOf } from '../../arena/party.js';
import { bossRound, forPlayers, waveOf } from '../../arena/waves.js';

const tick = () => new Promise(done => setImmediate(done));
const STATE = { x: 1, y: 0, z: 2, yaw: 0, pitch: 0, vx: 0, vy: 0, vz: 0, leaning: 0, axis: 0, spin: 0 };

// All ends of a room like those of the engine, what one sends the others hear at once as a copy
function rooms() {
  let time = 10, host = null, count = 0;
  const guests = new Map(), copy = v => JSON.parse(JSON.stringify(v));
  const make = (hosting, data, me) => {
    const ears = {};
    return { hosting, me, code: 'abc234', data, players: new Map([['host', { id: 'host', ping: 0 }]]), time: () => time, on(e, fn) { (ears[e] ??= []).push(fn); return () => {}; }, tell(e, ...v) { for (const fn of ears[e] ?? []) fn(...v); },
      send(type, value = null, { to } = {}) { if (!hosting) { if (guests.has(me.id)) host.tell(type, copy(value), me); return; } for (const [id, guest] of [...guests]) if (to === undefined || to === id) guest.tell(type, copy(value), host.me); },
      leave() { if (hosting) { const all = [...guests.values()]; guests.clear(); for (const g of all) g.tell('close', 'closed'); host = null; } else if (guests.delete(me.id)) host.tell('leave', me); } };
  };
  return {
    pass(s) { time += s; }, guests,
    net: {
      createTrail,
      createRoom: async o => { host = make(true, o.data, { id: 'host', ping: 0 }); host.max = o.max; return host; },
      joinRoom: async () => {
        if (!host || guests.size >= host.max - 1) throw Object.assign(new Error('none'), { code: host ? 'full' : 'missing' });
        const guest = make(false, structuredClone(host.data), { id: 'guest-' + ++count, ping: 0 });
        guests.set(guest.me.id, guest); host.tell('join', guest.me); return guest;
      }
    }
  };
}
function player(net, name = '') {
  const one = { has: {}, words: [], maps: [], left: null, gone: [], slow: [], other: null };
  one.party = createParty({ net, names: () => ({ me: name }), taken: () => one.has, kit: () => ({ held: 'glock-19', gloves: 'black', look: {}, weapons: [{ id: 'glock-19' }] }), on: { word: (type, d, seat) => one.words.push([type, d, seat]), map: (id, seed) => one.maps.push([id, seed]), left(why) { one.left = why; }, gone: n => one.gone.push(n), focus: d => one.slow.push(d), other(room) { one.other = room; } } });
  one.said = type => one.words.filter(w => w[0] === type);
  return one;
}
async function group(n) {
  const world = rooms(), all = Array.from({ length: n }, (_, i) => player(world.net, 'P' + i));
  await all[0].party.host({ map: 'hospital', seed: 7 });
  for (const one of all.slice(1)) await one.party.join('abc234');
  await tick();
  return { world, all };
}

test('friends come by a code, each has a seat and knows the names, the map and the floor', async () => {
  const { all: [a, b, c] } = await group(3);
  assert.deepEqual([a, b, c].map(o => o.party.seat), [0, 1, 2]);
  assert.deepEqual(c.party.others, [0, 1]);
  assert.deepEqual([c.party.nameOf(0), c.party.nameOf(1), b.party.nameOf(2), a.party.nameOf(2)], ['P0', 'P1', 'P2', 'P2']);
  assert.deepEqual([c.party.map, c.party.seed, a.party.map], ['hospital', 7, null]);
  assert.equal(a.party.code, 'ABC 234');
  a.party.tell(0.03, STATE);   // the host says what it wears with the next picture
  assert.ok(c.party.kitOf(0) && c.party.kitOf(1) && b.party.kitOf(2) && a.party.kitOf(1));
  a.party.pick({ map: 'hospital', seed: 9 });
  assert.deepEqual(c.maps.at(-1), ['hospital', 9]);
});
test('four are all', async () => {
  const { world, all } = await group(4), late = player(world.net);
  assert.ok(all[0].party.full && !all[0].party.code);
  await late.party.join('abc234');
  assert.equal(late.party.status, 'failed');
});
test('where a guest is reaches the host and the other guest', async () => {
  const { world, all: [a, b, c] } = await group(3);
  for (let i = 0; i < 20; i++) { world.pass(0.03); b.party.tell(0.03, { ...STATE, x: 1 + i * 0.1, hp: 80, max: 110, seed: 7, present: true, down: i > 10, kills: i, heads: 3, falls: 1, score: 250, ping: 42 }); }
  for (const one of [a, c]) { const s = one.party.of(1); assert.ok(s.hp === 80 && s.max === 110 && s.seed === 7 && s.present && s.down && !s.busy); assert.deepEqual([s.kills > 15, s.heads, s.falls, s.score, s.ping], [true, 3, 1, 250, 42]); assert.ok(one.party.at(1).x > 1.5); }
});
test('rounds and upgrades of everybody are known to all, also to who comes later', async () => {
  const world = await group(2), [host, a] = world.all;
  a.has = { 'fire': 2, 'weapon:ak-47': 1, 'Not good <b>': 1, 'medic': -3 };
  const kit = host.party.kitOf(1);
  a.party.tell(1, { ...STATE, rounds: 12, spare: 45, light: true, level: 3 });
  assert.deepEqual(host.party.takenOf(1), { 'fire': 2, 'weapon:ak-47': 1 });
  assert.equal(host.party.kitOf(1), kit, 'an upgrade does not dress them again');
  assert.deepEqual([host.party.of(1).rounds, host.party.of(1).spare, host.party.of(1).light, host.party.of(1).level], [12, 45, true, 3]);
  a.party.tell(1, { ...STATE, cash: 350, focus: 0.42, slows: true });
  assert.deepEqual([host.party.of(1).cash, host.party.of(1).focus, host.party.of(1).slows], [350, 0.42, true]);
  const late = player(world.world.net, 'Late');
  await late.party.join('abc234'); await tick();
  assert.deepEqual(late.party.takenOf(1), { 'fire': 2, 'weapon:ak-47': 1 });
});
test('who takes a box says how much of it the others get', async () => {
  const { all: [host, a, b] } = await group(3);
  a.party.say('took', { i: 2, part: 0.5 }); a.party.say('took', { i: 3 }); a.party.say('took', { i: 1, part: 9 });
  for (const one of [host, b]) assert.deepEqual(one.said('took').map(([, d, seat]) => [d.i, d.part, seat]), [[2, 0.5, 1], [3, 0, 1], [1, 0, 1]]);
});
test('harm goes to all with the seat of who did it, and only the host speaks of zombies', async () => {
  const { all: [a, b, c] } = await group(3), harm = { net: 3, part: 'head', harm: 128, raw: 32, power: 1, push: 1, fall: 1.5, way: [0, 0, -1], at: [1, 1.6, 2], tears: null, throws: 0, stun: 0, with: 'glock-19', dead: true };
  b.party.say('harm', harm);
  for (const one of [a, c]) { const [[, d, seat]] = one.said('harm'); assert.ok(seat === 1 && d.dead && d.push === 1 && d.fall === 1.5 && d.with === 'glock-19'); }
  assert.equal(b.said('harm').length, 0);
  b.party.say('harm', { ...harm, tears: 'head', crushed: true, with: 'kick-stomp' });
  for (const one of [a, c]) { const [d] = one.said('harm').at(-1).slice(1); assert.ok(d.crushed && d.with === 'kick-stomp'); }
  a.party.say('harm', { ...harm, seat: 1 });   // a bloater that b shot burst in the game of the host
  assert.equal(b.said('harm')[0][2], 1);
  a.party.say('harm', harm);
  assert.equal(b.said('harm')[1][2], 0);
  b.party.say('over'); b.party.say('gone', { net: 3 });
  assert.equal(a.said('over').length + a.said('gone').length, 0);
});
test('a machine shorted by one is shorted for all, also for who comes later', async () => {
  const { all: [a, b, c] } = await group(3);
  b.party.say('short', { net: 4 }); b.party.say('short', { net: 'x' });
  for (const one of [a, c]) assert.deepEqual(one.said('short').map(([, d]) => d), [{ net: 4 }]);
  const look = { net: 1, id: 'shocker', x: 1, y: 0, z: 2, yaw: 0, voice: 1, scale: 1, pace: 1, body: 'patient', dye: 0, tone: 0, health: 90, from: 'door', manner: { gait: 'shamble' }, grown: { haste: 1, health: 1, harm: 1, eager: 1 }, gone: [] };
  assert.deepEqual([true, undefined, 1].map(broken => lookOf({ ...look, broken }).broken), [true, false, false]);
});
test('whom a siren drives mad is known to all, only the host says it', async () => {
  const { all: [a, b, c] } = await group(3);
  a.party.say('rage', { all: [3, 7, 12] }); b.party.say('rage', { all: [1] });
  for (const one of [b, c]) assert.deepEqual(one.said('rage').map(([, d]) => d.all), [[3, 7, 12]]);
  assert.equal(a.said('rage').length, 0);
});
test('what is not as it should be is not let in', async () => {
  const { world, all: [a, b] } = await group(2), [guest] = world.guests.values(), hears = (type, d) => { const n = b.words.length; guest.tell(type, d); return b.words.length > n; };
  assert.ok(!hears('harm', null) && !hears('harm', { net: 1, part: 'wing', harm: 1, raw: 1, power: 1 }) && !hears('harm', { net: 1, part: 'head', harm: -5, raw: 1, power: 1 }));
  assert.ok(!hears('box', { i: 0, x: NaN, z: 1 }) && hears('box', { i: 0, x: 1, z: 1 }));
  assert.ok(!hears('now', { phase: 'party', n: 1, wait: 0, left: 1, floor: 1, bosses: 0 }) && hears('now', { phase: 'fight', n: 1, wait: 0, left: 1, floor: 1, bosses: 0 }));
  hears('now', { phase: 'fight', n: 1, wait: 0, left: 1, alarm: true, floor: 1, bosses: 0 });
  assert.deepEqual(b.said('now').slice(-2).map(([, d]) => d.alarm), [false, true]);
  hears('now', { phase: 'fight', n: 1, wait: 0, left: 1, uses: [0, 1], floor: 1, bosses: 0 }); hears('now', { phase: 'fight', n: 1, wait: 0, left: 1, uses: [0, 'x'], floor: 1, bosses: 0 });
  assert.deepEqual(b.said('now').slice(-2).map(([, d]) => d.uses), [[0, 1], []]);
  assert.ok(hears('use', { i: 1, to: 1, seed: 7 }) && !hears('use', { i: -1, to: 1, seed: 7 }) && !hears('use', { i: 1, to: 70, seed: 7 }));
  assert.equal(lookOf({ net: 1, id: 'dragon' }), null);
  guest.tell('crew', { you: 9, men: [] }); guest.tell('at0', { x: 'a' }); guest.tell('herd', 5);
  assert.equal(b.party.seat, 1); assert.ok(a.party.live);
});
test('a guest may ask for all of it, who leaves is gone and without the host it is over', async () => {
  const { all: [a, b, c] } = await group(3);
  b.party.say('sync');
  assert.equal(a.said('sync')[0][2], 1);
  b.party.leave();
  assert.deepEqual([a.gone, c.gone, a.party.others, a.party.status], [[1], [1], [2], 'here']);
  a.party.leave();
  assert.equal(c.left, 'closed'); assert.equal(c.party.live, false);
});
test('focus of one slows all of them at the same moment', async () => {
  const { all: [a, b, c] } = await group(3);
  b.party.slow(); c.party.slow();
  for (const one of [a, b, c]) assert.deepEqual(one.slow.map(s => s.seat), [1]);
});
test('the code of a duel is handed over', async () => {
  const world = rooms(), a = player(world.net);
  await world.net.createRoom({ data: { game: 'duel' }, max: 2 });
  await a.party.join('abc234');
  assert.ok(a.other && !a.party.on);
});
test('strangers are told the map of the host and get no code', async () => {
  const world = rooms(), a = player(world.net), b = player(world.net);
  await a.party.meet(world.net.createRoom({ data: { game: 'zombies' }, max: 4 }), { map: 'hospital', seed: 7 });
  await b.party.meet(world.net.joinRoom(), { map: 'hospital', seed: 8 });
  await tick();
  assert.deepEqual([a.party.hosting, b.party.guest, b.party.seed, a.party.code, a.party.unknown], [true, true, 7, '', true]);
});

test('zombies are told as whole numbers and move smoothly', () => {
  const one = (x, net = 4) => ({ net, x, y: 0.5, z: -3.25, yaw: 1.5, climb: 0.5, hunch: 0.2, runs: true }), back = unpack(JSON.parse(JSON.stringify(pack([one(2)])))).get(4);
  assert.ok(Math.abs(back.x - 2) < 0.02 && Math.abs(back.z + 3.25) < 0.02 && Math.abs(back.yaw - 1.5) < 0.02 && back.runs);
  assert.equal(unpack('x'), null);
  const herd = createHerd(createTrail);
  for (let i = 0; i < 20; i++) herd.add(i * 0.05, unpack(pack([one(i * 0.05)])), i * 0.05 + 0.02);
  const s = herd.at(0.97).get(4);
  assert.ok(s.x > 0.5 && s.x < 0.97 && Math.abs(s.vx - 1) < 0.3);
});
test('more players meet more zombies and tougher bosses, one player the same as ever', () => {
  const w = waveOf(3, () => 0.5), b = bossRound(5);
  assert.equal(forPlayers(w, 1), w);
  const four = forPlayers(w, 4);
  assert.equal(four.list.length, Math.round(w.list.length * 2.5)); assert.ok(four.alive > w.alive && four.alive <= 28 && four.gap < w.gap);
  const boss = forPlayers(b, 3);
  assert.deepEqual([boss.list.length, boss.helpers], [1, b.helpers + 2]); assert.ok(Math.abs(boss.tough - 2.2) < 1e-9);
});

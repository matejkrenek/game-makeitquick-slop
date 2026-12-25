// A duel with a friend: two games that talk through a pretended room, without a picture
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrail } from '../../engine/net/trail.js';
import { createFriend, kitOf, stateOf } from '../../duel/friend.js';
import { createSearch } from '../../duel/search.js';
import { FINISH, KILL, pointsOf } from '../../arena/combo.js';
import { AFTER, FIRST_TO, READY, createMatch } from '../../duel/match.js';

const tick = () => new Promise(done => setImmediate(done));
const HARM = { gun: 60, 'kick-spin': 35, 'shove-whip': 20 }, harm = (weapon, part, share) => HARM[weapon] * (part === 'head' ? 2 : 1) * share;
const STATE = { x: 1, y: 0, z: 2, yaw: 0, pitch: 0, vx: 0, vy: 0, vz: 0, leaning: 0, axis: 0, spin: 0, crouching: false, sliding: false, air: false, aim: false, run: false, ready: false, vaulting: false };

// Both ends of a room like those of the engine. What one sends the other hears at once, as a copy
function rooms() {
  let time = 10, host = null, guest = null;
  const make = (hosting, data) => {
    const ears = {}, room = { hosting, code: 'abc234', data, players: new Map([['host', { ping: 0 }]]), time: () => time, on(e, fn) { (ears[e] ??= []).push(fn); }, tell(e, ...v) { for (const fn of ears[e] ?? []) fn(...v); },
      send(type, value = null) { const to = hosting ? guest : host; to?.tell(type, JSON.parse(JSON.stringify(value))); }, leave() { if (hosting) guest?.tell('close', 'closed'); else host.tell('leave'); if (!hosting) guest = null; } };
    return room;
  };
  return {
    pass(s) { time += s; },
    toGuest(type, value) { guest.tell(type, value); }, toHost(type, value) { host.tell(type, value); },
    net: {
      createTrail,
      createRoom: async o => host = make(true, o.data),
      joinRoom: async () => { if (!host) throw Object.assign(new Error('none'), { code: 'missing' }); guest = make(false, structuredClone(host.data)); setImmediate(() => host.tell('join')); return guest; }
    }
  };
}
function player(net) {
  const one = { heard: [], kits: [], maps: [], places: null, hits: [], bites: [], ended: null, slow: [], skips: 0 };
  one.match = createMatch({ onRound() { if (one.friend.hosting) one.friend.round([{ x: 1, z: 1, yaw: 0 }, { x: 9, z: 9, yaw: 3 }]); one.heard.push(one.match.round); }, onEnd(won) { one.ended = won; one.friend.end(); } });
  one.friend = createFriend({ net, match: one.match, harm, kit: () => ({ held: 'gun', gloves: 'red', look: { hood: '#f2f2ee', shirt: 'none' }, weapons: [{ id: 'gun', sight: 'dot', muzzle: null, finish: 'lava' }] }), on: { change() { one.match.follows = one.friend.guest; }, left() { one.left = true; }, skip() { one.skips++; }, map(id) { one.maps.push(id); }, kit(k) { one.kits.push(k); }, round(p) { one.places = p; }, chip(bite) { one.bites.push(bite); }, glass(bite) { one.bites.push(bite); }, hurt(e) { one.hits.push(e); }, focus(e) { one.slow.push(e); } } });
  return one;
}
async function pair() {
  const world = rooms(), a = player(world.net), b = player(world.net);
  await a.friend.host('hall'); await b.friend.join('abc234'); await tick(); await tick();
  return { world, a, b, pass(s) { world.pass(s); a.match.update(s); b.match.update(s); } };
}

test('a room, its code, the map and the points of the host', async () => {
  const world = rooms(), a = player(world.net), b = player(world.net);
  await a.friend.host('hall', 500);
  assert.equal(a.friend.status, 'waiting'); assert.equal(a.friend.code, 'ABC 234');
  a.friend.pick('garage');   // before anybody came
  await b.friend.join('abc234'); await tick();
  assert.deepEqual([a.friend.status, b.friend.status, b.friend.map, a.friend.map, b.friend.guest], ['here', 'here', 'garage', null, true]);
  assert.deepEqual([a.friend.to, b.friend.to, a.friend.code], [null, 500, '']);
  a.friend.pick('garage', 2000); assert.equal(b.friend.to, 2000); assert.equal(b.friend.map, 'garage');
  for (const bad of ['5', -1, 1.5, 1e9, null]) { world.toGuest('to', bad); assert.equal(b.friend.to, FIRST_TO); }
  assert.equal(b.kits.at(-1).gloves, 'red'); assert.equal(a.kits.at(-1).gloves, 'red');
});
test('each knows how the other one looks before they play, also when what the host said at the door was lost', async () => {
  const { a, b } = await pair();
  assert.equal(a.match.phase, 'idle');
  assert.ok(a.kits.length && b.kits.length);
  const { world } = await pair(), c = player(world.net);
  await c.friend.host('hall');
  const d = player(world.net); await d.friend.join('abc234'); d.kits.length = 0;   // the room is not heard yet
  world.toHost('join'); d.kits.length = 0; world.toHost('kit', { held: 'gun', gloves: 'red', look: {}, weapons: [{ id: 'gun' }] });
  assert.equal(d.kits.length, 1);
  world.toHost('kit', { held: 'gun', gloves: 'red', look: {}, weapons: [{ id: 'gun' }] });
  assert.equal(d.kits.length, 1);   // it is told once
});
test('a round begins when both are ready on the same map', async () => {
  const { a, b } = await pair();
  b.friend.ready('hall');
  assert.ok(a.friend.waits && a.match.phase === 'idle');
  a.friend.pick('garage'); a.friend.ready('garage');
  assert.equal(a.match.phase, 'idle'); assert.equal(b.maps.at(-1), 'garage');
  b.friend.ready('garage');
  assert.deepEqual([a.match.phase, b.match.phase, b.match.round], ['ready', 'ready', 1]);
  assert.equal(b.places[0].x, 9);   // each has their own place first
});
test('what one breaks is broken for both, but not in the next match', async () => {
  const { a, b, pass } = await pair(), bite = { p: [1, 0.9, -4], n: [0, 0, 1], r: 0.05, k: 1, s: 7, on: 'concrete' };
  a.friend.ready('hall'); b.friend.ready('hall'); pass(READY + 0.01);
  a.friend.chip(bite); b.friend.chip({ ...bite, s: 8 });
  assert.deepEqual([b.bites, a.bites], [[bite], [{ ...bite, s: 8 }]]);
  b.friend.chip({ ...bite, r: 5 }); b.friend.chip({ ...bite, p: [1, NaN, 2] }); b.friend.chip({ ...bite, match: 0 });
  assert.equal(a.bites.length, 1, 'nonsense and an older match');
});
test('a pane of glass breaks for both, but not in another match', async () => {
  const { a, b, pass } = await pair(), bite = { i: 7, p: [1, 1.2, -4], w: [0, 0, -1], k: 4 };
  a.friend.ready('hall'); b.friend.ready('hall'); pass(READY + 0.01);
  a.friend.glass(bite);
  assert.deepEqual(b.bites, [bite]);
  for (const wrong of [{ i: -1 }, { i: 1.5 }, { k: 900 }, { p: [1, NaN, 2] }, { w: [9, 9, 9] }, { match: 0 }]) b.friend.glass({ ...bite, ...wrong });
  assert.equal(a.bites.length, 0, 'nonsense and an older match');
});
test('the host counts, both have the same score up to the end', async () => {
  const { a, b, pass } = await pair();
  a.friend.ready('hall'); b.friend.ready('hall');
  b.friend.claim('head', 'gun', 1, [0, 0, 1]);
  assert.equal(b.hits.length, 0, 'nobody is hurt before the round');
  const rounds = Math.ceil(FIRST_TO / KILL);
  for (let i = 0; i < rounds + 1; i++) {
    pass(READY + 0.01);
    const [who, other] = i === 1 ? [a, b] : [b, a];
    who.friend.claim('chest', 'gun', 1, [0, 0, 1]);
    assert.deepEqual([other.hits.at(-1).me, other.hits.at(-1).hp, other.hits.at(-1).dead], [true, 40, false]);
    who.friend.claim('chest', 'gun', 1, [0, 0, 1]);
    assert.ok(who.hits.at(-1).dead && !who.hits.at(-1).me && other.hits.at(-1).dead);
    assert.deepEqual([a.match.me, a.match.foe], [b.match.foe, b.match.me]);
    pass(AFTER + 0.01);
  }
  assert.deepEqual([a.ended, b.ended, b.match.me, b.match.foe], [false, true, rounds * KILL, KILL]);
  a.friend.ready('hall'); b.friend.ready('hall');
  assert.deepEqual([a.match.round, b.match.round, b.match.me], [1, 1, 0]);
});
test('moves and shots come late together, nothing from an older round', async () => {
  const { world, a, b } = await pair();
  a.friend.ready('hall'); b.friend.ready('hall');
  b.friend.tell(1, STATE); b.friend.did('fire', 'gun');
  assert.equal(a.friend.due().length, 0);
  world.pass(0.2);
  assert.equal(a.friend.at().x, 1); assert.equal(a.friend.due()[0].what, 'fire'); assert.equal(a.friend.due().length, 0);
  b.match.round = 7; b.friend.did('fire', 'gun'); world.pass(0.2);
  assert.equal(a.friend.due().length, 0);
});
test('a kick is seen and felt by the friend', async () => {
  const { world, a, b, pass } = await pair();
  a.friend.ready('hall'); b.friend.ready('hall'); pass(READY + 0.01);
  b.friend.tell(1, { ...STATE, thrown: true }); b.friend.did('kick-spin', 'gun', 0.25); b.friend.claim('chest', 'kick-spin', 1, [0, 0, 1]); world.pass(0.2);
  const [act] = a.friend.due(); assert.deepEqual([act.what, act.seed], ['kick-spin', 0.25]); assert.equal(a.friend.at().thrown, true);
  assert.deepEqual([a.hits.at(-1).me, a.hits.at(-1).weapon, a.hits.at(-1).hp], [true, 'kick-spin', 65]);
});
test('the friend is shown only as late as the connection needs, without jumps', () => {
  for (const [way, jitter, least, most] of [[0.01, 0.002, 0.012, 0.035], [0.045, 0.015, 0.05, 0.1], [0.15, 0.01, 0.15, 0.2]]) {
    const trail = createTrail(), FPS = 120, coming = [];
    let last = null, chance = 1;
    for (let n = 0; n < FPS * 6; n++) {
      const now = n / FPS;
      chance = chance * 16807 % 2147483647;
      coming.push({ at: now + way + jitter * (chance / 2147483647), time: now, x: 5 * now });   // 5 m/s
      for (const m of coming.filter(m => m.at <= now)) { trail.add(m.time, { x: m.x }, m.at); coming.splice(coming.indexOf(m), 1); }
      const s = trail.at(now);
      if (n > FPS * 4) assert.ok(s.x >= last && s.x - last < 5 / FPS * 1.6, 'time runs evenly');
      last = s?.x;
    }
    assert.ok(trail.delay > least && trail.delay < most, `${trail.delay} s for ${way} s there`);
  }
});
test('an older message that comes later changes nothing', async () => {
  const { world, a, b, pass } = await pair();
  a.friend.ready('hall'); b.friend.ready('hall'); pass(READY + 0.01);
  const hurt = hp => world.toGuest('hurt', { n: 1, me: true, hp, part: 'chest', way: [0, 0, 1], weapon: 'gun', dead: false });
  hurt(20); hurt(60);
  assert.deepEqual(b.hits.map(h => h.hp), [20]);
  world.toGuest('act', { t: 5.2, n: 1, what: 'reload', weapon: 'gun' }); world.toGuest('act', { t: 5.1, n: 1, what: 'fire', weapon: 'gun' });
  assert.deepEqual(b.friend.due().map(d => d.what), ['fire', 'reload']);
});
test('who leaves is said to the other one, the code of the host still works', async () => {
  const { a, b } = await pair();
  b.friend.leave();
  assert.ok(a.left && a.friend.status === 'waiting' && !b.friend.on);
  await b.friend.join('abc234'); await tick();
  assert.equal(a.friend.status, 'here');
  a.friend.leave();
  assert.ok(b.left); assert.equal(b.friend.status, 'failed'); assert.match(b.friend.text, /left/);
});
// As findRoom of the engine gives them: a room each, with both already in it
async function strangers() {
  const world = rooms(), a = player(world.net), b = player(world.net), host = await world.net.createRoom({ data: { map: 'garage', to: 500 } });
  host.players.set('guest-1', { ping: 0 });
  const guest = await world.net.joinRoom();
  await Promise.all([a.friend.meet(host), b.friend.meet(guest)]);
  await tick();
  return { world, a, b, pass(s) { world.pass(s); a.match.update(s); b.match.update(s); } };
}
test('somebody unknown is an opponent like a friend, on the map and to the points of the host', async () => {
  const { a, b, pass } = await strangers();
  assert.deepEqual([a.friend.status, b.friend.status, a.friend.text, b.friend.map, b.friend.to], ['here', 'here', 'Your opponent is here', 'garage', 500]);
  a.friend.ready('garage'); b.friend.ready('garage'); pass(READY + 0.01);
  b.friend.claim('chest', 'gun', 1, [0, 0, 1]);
  assert.equal(a.hits.at(-1).hp, 40);
});
test('who leaves an unknown opponent ends the room for both', async () => {
  for (const first of ['a', 'b']) {
    const both = await strangers(), stays = both[first === 'a' ? 'b' : 'a'];
    both[first].friend.leave();
    assert.deepEqual([stays.left, stays.friend.status, stays.friend.text], [true, 'left', 'Your opponent has left']);
    stays.friend.leave(); assert.equal(stays.friend.unknown, false);
  }
});
test('nobody waits forever for an unknown opponent who does not come', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const world = rooms(), a = player(world.net), b = player(world.net), host = await world.net.createRoom({ data: { map: 'hall', to: 500 } }), guest = await world.net.joinRoom();
  await Promise.all([a.friend.meet(host), b.friend.meet(guest)]); await tick();
  a.friend.ready('hall'); t.mock.timers.tick(44e3); assert.equal(a.friend.status, 'here');
  t.mock.timers.tick(2e3);
  assert.deepEqual([a.friend.status, a.friend.text, b.friend.status], ['left', 'Your opponent did not come', 'left']);
});
test('a search can be called off, changes what it offers and gives what it found once', async () => {
  let found, asked, left = 0;
  const done = [], search = createSearch({ find(o) { asked = o; return new Promise((yes, no) => { found = yes; o.signal.onabort = () => no(new Error('closed')); }); }, change() {}, done(room) { done.push(room); } });
  search.start({ map: 'hall' }); search.offer({ map: 'park' });
  assert.deepEqual([search.on, asked.data.map], [true, 'park']);
  search.stop(); await tick();
  assert.ok(!search.on && asked.signal.aborted && !done.length);
  search.start({ map: 'hall' }); found({ leave() { left++; } }); search.stop(); await tick();
  assert.deepEqual([left, done.length], [1, 0]);
  search.start({ map: 'hall' }); const room = { leave() { left++; } }; found(room); await tick();
  assert.deepEqual([left, done.length, await done[0], search.on], [1, 1, room, false]);
});
test('no room is said in words', async () => {
  const one = player(rooms().net);
  await one.friend.join('abc234');
  assert.equal(one.friend.status, 'failed'); assert.match(one.friend.text, /code/);
});
test('who has a code and writes the one of a friend leaves the own room', async () => {
  const { net } = rooms();
  let left = 0;
  const one = player({ ...net, createRoom: async o => Object.assign(await net.createRoom(o), { leave() { left++; } }) });
  await one.friend.host('hall'); await one.friend.join('abc234'); await tick();
  assert.deepEqual([left, one.friend.status, one.friend.guest], [1, 'here', true]);
});
test('nonsense from the other browser is thrown away', async () => {
  for (const d of [null, 5, {}, { ...STATE, x: NaN }, { ...STATE, yaw: '1' }, { ...STATE, z: 1e9 }]) assert.equal(stateOf(d), null);
  assert.ok(stateOf({ ...STATE, dodging: true }).dodging && !stateOf(STATE).dodging);
  assert.equal(stateOf({ ...STATE, aim: 'yes', more: 1 }).aim, false); assert.ok(!('more' in stateOf({ ...STATE, more: 1 })));
  for (const d of [null, {}, { held: 'gun', gloves: 1, weapons: [{ id: 'gun' }] }, { held: 'gun', gloves: '', weapons: [] }, { held: 'gun', gloves: '', weapons: [{ id: 'gun' }, { id: 'gun' }] }]) assert.equal(kitOf(d), null);
  const { a, b, pass } = await pair();
  a.friend.ready('hall'); b.friend.ready('hall'); pass(READY + 0.01);
  for (const [part, weapon, share] of [['chest', 'none', 1], ['chest', 'constructor', 1], ['chest', 'gun', NaN], ['chest', 'gun', -5], [{}, 'gun', 1]]) b.friend.claim(part, weapon, share, null);
  assert.equal(a.hits.length, 0);
  b.friend.claim('chest', 'gun', 400, null);
  assert.equal(a.hits.at(-1).hp, 40);
});
test('Focus begins for both at one moment, the host decides and only one goes on', async () => {
  const { a, b, pass, world } = await pair();
  a.friend.ready('hall'); b.friend.ready('hall');
  a.friend.slow(); assert.equal(a.slow.length, 0);   // not before the fight
  pass(READY + 0.1);
  b.friend.slow();
  assert.deepEqual([a.slow.length, b.slow.length], [1, 1]);
  assert.ok(b.slow[0].me && !a.slow[0].me && a.slow[0].from === b.slow[0].from && a.slow[0].from === a.friend.now);
  pass(0.5); a.friend.slow(); assert.equal(a.slow.length, 1);
  pass(1.5); a.friend.slow(); assert.ok(a.slow[1].me && !b.slow[1].me);
  world.toGuest('focus', { n: b.match.round, me: true, from: 1e9 }); assert.equal(b.slow[2].from, b.friend.now);
  world.toGuest('focus', { n: b.match.round, me: true, from: 'x' }); assert.equal(b.slow.length, 3);
});
test('who has seen enough of a replay says it to the other one, only in the same round', async () => {
  const { a, b, pass, world } = await pair();
  a.friend.ready('hall'); b.friend.ready('hall'); pass(READY + 0.1);
  a.friend.skip(); assert.deepEqual([a.skips, b.skips], [0, 1]);
  b.friend.skip(); assert.deepEqual([a.skips, b.skips], [1, 1]);
  world.toGuest('skip', { n: 99 }); world.toGuest('skip', null); assert.equal(b.skips, 1);
});
test('a combo of either one gives both the same points, and nonsense from the other side is a kill without one', async () => {
  const { a, b, pass } = await pair();
  a.friend.ready('hall'); b.friend.ready('hall');
  const play = { times: 2.5, ago: 3.2, moves: ['slide', 'frontflip'] };
  for (const [who, other] of [[b, a], [a, b]]) {
    pass(READY + 0.01);
    who.friend.claim('head', 'gun', 1, [0, 0, 1], play);
    assert.deepEqual(who.match.last, { who: 'me', points: pointsOf(2.5, { by: 'head' }), by: 'head', ...play });
    assert.deepEqual(other.match.last, { who: 'foe', points: pointsOf(2.5, { by: 'head' }), by: 'head', ...play });
    assert.deepEqual([a.match.me, a.match.foe, a.match.kills.me], [b.match.foe, b.match.me, b.match.kills.foe]);
    pass(AFTER + 0.01);
  }
  for (const [play, times] of [[{ times: 900, ago: 1, moves: ['x', 5, 'constructor', 'slide'] }, 5], [{ times: 'a' }, 1], [null, 1]]) {
    pass(READY + 0.01);
    const was = a.match.foe;
    b.friend.claim('head', 'gun', 1, [0, 0, 1], play);
    assert.equal(a.match.foe - was, Math.round(KILL * FINISH.head.times * times)); assert.equal(b.match.me, a.match.foe);
    if (times === 5) assert.deepEqual(a.match.last.moves, ['slide']);
    pass(AFTER + 0.01);
  }
});
test('a kick or a blow that kills brings more for both, whatever part it hits', async () => {
  const { a, b, pass } = await pair();
  a.friend.ready('hall'); b.friend.ready('hall');
  for (const [weapon, part] of [['kick-spin', 'head'], ['shove-whip', 'chest']]) {
    pass(READY + 0.01);
    for (let i = 0; i < 9 && a.match.phase === 'fight'; i++) b.friend.claim(part, weapon, 1, [0, 0, 1]);
    for (const { match } of [a, b]) assert.deepEqual([match.last.points, match.last.by], [KILL * FINISH.melee.times, 'melee']);
    assert.equal(b.match.me, a.match.foe);
    pass(AFTER + 0.01);
  }
});
test('a bullet into the own leg: the host counts it for both and the other one wins the round', async () => {
  const { a, b, pass } = await pair();
  a.friend.ready('hall'); b.friend.ready('hall');
  b.friend.own('foot_L', 'gun', 1, [0, -1, 0]);
  assert.equal(b.hits.length, 0, 'nobody is hurt before the round');
  for (const [who, other] of [[a, b], [b, a]]) {
    pass(READY + 0.01);
    const mine = other.match.me;
    who.friend.own('thigh_R', 'gun', 1, [0, -1, 0]);
    assert.deepEqual([who, other].map(({ hits }) => { const { me, hp, dead, self, part } = hits.at(-1); return [me, hp, dead, self, part]; }), [[true, 40, false, true, 'thigh_R'], [false, 40, false, true, 'thigh_R']]);
    who.friend.own('thigh_R', 'gun', 1, [0, -1, 0]);
    assert.ok(who.hits.at(-1).me && who.hits.at(-1).dead && other.hits.at(-1).dead);
    assert.equal(other.match.me, mine + KILL);
    assert.deepEqual([a.match.me, a.match.foe], [b.match.foe, b.match.me]);
    pass(AFTER + 0.01);
  }
});

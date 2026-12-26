// A duel with a friend: two games that talk through a pretended room, without a picture
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTrail } from '../../engine/net/trail.js';
import { createFriend, kitOf, stateOf } from '../../duel/friend.js';
import { COMBO, FINISH, KILL, pointsOf } from '../../arena/combo.js';
import { AFTER, FIRST_TO, READY, createMatch } from '../../duel/match.js';

const tick = () => new Promise(done => setImmediate(done));
const HARM = { gun: 60, 'kick-spin': 35, 'shove-whip': 20 }, harm = (weapon, part, share) => HARM[weapon] * (part === 'head' ? 2 : 1) * share;
const STATE = { x: 1, y: 0, z: 2, yaw: 0, pitch: 0, vx: 0, vy: 0, vz: 0, leaning: 0, axis: 0, spin: 0, crouching: false, sliding: false, air: false, aim: false, run: false, ready: false, vaulting: false, walling: false };

// All ends of a room like those of the engine. What one sends the others hear at once, as a copy. world.toGuest() speaks to the last one who came, world.toHost() for them
function rooms() {
  let time = 10, host = null, count = 0;
  const guests = new Map(), copy = v => JSON.parse(JSON.stringify(v));
  const make = (hosting, data, me = { id: 'host', ping: 0 }) => {
    const ears = {};
    return { hosting, me, code: 'abc234', data, players: new Map([['host', hosting ? me : { id: 'host', ping: 0 }]]), time: () => time, on(e, fn) { (ears[e] ??= []).push(fn); }, tell(e, ...v) { for (const fn of ears[e] ?? []) fn(...v); },
      send(type, value = null, { to } = {}) { if (!hosting) { if (guests.has(me.id)) host.tell(type, copy(value), me); return; } for (const [id, guest] of [...guests]) if (to === undefined || to === id) guest.tell(type, copy(value), host.me); },
      leave() { if (hosting) { for (const guest of guests.values()) guest.tell('close', 'closed'); guests.clear(); } else if (guests.delete(me.id)) host.tell('leave', me); } };
  };
  const last = () => [...guests.values()].at(-1);
  return {
    pass(s) { time += s; },
    toGuest(type, value) { last().tell(type, value, host.me); }, toHost(type, value = last()?.me) { host.tell(type, value, last()?.me); },
    net: {
      createTrail,
      createRoom: async o => { host = make(true, o.data); host.max = o.max; return host; },
      joinRoom: async () => {
        if (!host) throw Object.assign(new Error('none'), { code: 'missing' });
        const guest = make(false, structuredClone(host.data), { id: 'guest-' + ++count, ping: 0 });
        guests.set(guest.me.id, guest); host.tell('join', guest.me); return guest;
      }
    }
  };
}
function player(net, called = {}) {
  const one = { heard: [], kits: [], maps: [], places: null, hits: [], bites: [], ended: null, slow: [], skips: 0 };
  one.match = createMatch({ onRound() { if (one.friend.hosting) one.friend.round([{ x: 1, z: 1, yaw: 0 }, ...[9, 7, 5, 3].map(x => ({ x, z: 9, yaw: 3 }))]); one.heard.push(one.match.round); }, onEnd(won) { one.ended = won; one.friend.end(); } });
  one.friend = createFriend({ net, access: called.access, match: one.match, harm, names: () => ({ me: '', mine: 'Vipers', theirs: 'Wolves', ...called }), kit: () => ({ held: 'gun', gloves: 'red', look: { hood: '#f2f2ee', shirt: 'none' }, weapons: [{ id: 'gun', sight: 'dot', muzzle: null, finish: { body: 'lava', barrel: 'sand', things: null } }] }), on: { change() { one.match.follows = one.friend.guest; }, left() { one.left = true; }, skip() { one.skips++; }, map(id) { one.maps.push(id); }, kit(k) { one.kits.push(k); }, round(p) { one.places = p; }, chip(bite) { one.bites.push(bite); }, glass(bite) { one.bites.push(bite); }, hurt(e) { one.hits.push({ ...e, me: e.who === 'me' }); }, focus(e) { one.slow.push({ ...e, me: e.who === 'me' }); }, game(g) { one.game = g; } } });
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
  const hurt = hp => world.toGuest('hurt', { n: 1, who: 1, by: 0, hp, part: 'chest', way: [0, 0, 1], weapon: 'gun', dead: false });
  hurt(20); hurt(60);
  assert.deepEqual(b.hits.map(h => h.hp), [20]);
  world.toGuest('act', { seat: 0, t: 5.2, n: 1, what: 'reload', weapon: 'gun' }); world.toGuest('act', { seat: 0, t: 5.1, n: 1, what: 'fire', weapon: 'gun' });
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
  host.players.set('guest-1', { id: 'guest-1', ping: 0 });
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
test('without the host the game with an unknown opponent is over, without the guest somebody else may come', async () => {
  const one = await strangers(); one.a.friend.leave();
  assert.deepEqual([one.b.left, one.b.friend.status, one.b.friend.text], [true, 'left', 'Your opponent has left']);
  one.b.friend.leave(); assert.equal(one.b.friend.unknown, false);
  const { world, a, b } = await strangers(); b.friend.leave();
  assert.deepEqual([a.left, a.friend.status, a.friend.unknown], [true, 'waiting', true]);
  const c = player(world.net); await c.friend.meet(world.net.joinRoom()); await tick();
  c.friend.ready('garage'); a.friend.ready('garage');
  assert.deepEqual([a.friend.status, a.match.phase, c.match.phase], ['here', 'ready', 'ready']);
});
test('the host says who may come', async () => {
  const world = rooms(); let who = 'public', said = [];
  const make = world.net.createRoom; world.net.createRoom = async o => Object.assign(await make(o), { offer: v => said.push(v), invite: async () => 'xyz789' });
  const a = player(world.net, { access: () => who }), b = player(world.net), room = () => said.at(-1);
  await a.friend.host('hall', 500, 'trio');
  assert.deepEqual([room(), a.friend.code], [{ game: 'makeitquicktrio', max: 3 }, 'ABC 234']);
  a.friend.play('five'); assert.deepEqual(room(), { game: 'makeitquickfive', max: 5 });
  await b.friend.join('abc234'); await tick(); assert.equal(b.friend.invite, 'ABC 234');
  who = 'private'; a.friend.opens(); assert.deepEqual([room(), a.friend.code, a.friend.invite, b.friend.invite], [null, '', '', '']);
  who = 'friends'; a.friend.opens(); assert.deepEqual([room(), a.friend.invite, b.friend.invite], [null, 'ABC 234', 'ABC 234']);
  // A room that was found has no code until friends are let in
  who = 'public'; const c = player(world.net, { access: () => who }); await c.friend.meet(world.net.createRoom({ data: { map: 'hall', to: 500 } }));
  assert.deepEqual([c.friend.status, c.friend.code, room()], ['waiting', '', {}]);
  who = 'friends'; c.friend.opens(); await tick(); assert.deepEqual([c.friend.code, room()], ['XYZ 789', null]);
});
test('nobody waits forever for an unknown opponent who does not come', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const world = rooms(), a = player(world.net), b = player(world.net), host = await world.net.createRoom({ data: { map: 'hall', to: 500 } }); host.players.set('guest-1', { id: 'guest-1', ping: 0 }); const guest = await world.net.joinRoom();
  await Promise.all([a.friend.meet(host), b.friend.meet(guest)]); await tick();
  a.friend.ready('hall'); t.mock.timers.tick(44e3); assert.equal(a.friend.status, 'here');
  t.mock.timers.tick(2e3);
  assert.deepEqual([a.friend.status, a.friend.text, b.friend.status], ['left', 'Your opponent did not come', 'left']);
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
  assert.deepEqual([1, undefined, 'x', -1, 1.5, 99].map(zoom => stateOf({ ...STATE, zoom }).zoom), [1, 0, 0, 0, 0, 0]);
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
  world.toGuest('focus', { n: b.match.round, who: 1, from: 1e9 }); assert.equal(b.slow[2].from, b.friend.now);
  world.toGuest('focus', { n: b.match.round, who: 1, from: 'x' }); assert.equal(b.slow.length, 3);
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
  for (const [play, times] of [[{ times: 900, ago: 1, moves: ['x', 5, 'constructor', 'slide'] }, COMBO.most], [{ times: 'a' }, 1], [null, 1]]) {
    pass(READY + 0.01);
    const was = a.match.foe;
    b.friend.claim('head', 'gun', 1, [0, 0, 1], play);
    assert.equal(a.match.foe - was, Math.round(KILL * FINISH.head.times * times)); assert.equal(b.match.me, a.match.foe);
    if (times === COMBO.most) assert.deepEqual(a.match.last.moves, ['slide']);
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

// --- More than two
async function party(game, guests, ready = true) {
  const world = rooms(), all = Array.from({ length: guests + 1 }, () => player(world.net)), [host, ...others] = all;
  await host.friend.host('hall', 500, game);
  for (const one of others) await one.friend.join('abc234');
  if (ready) for (const one of [...others, host]) one.friend.ready('hall');
  return { world, all, host, others, pass(s) { world.pass(s); for (const { match } of all) match.update(s); } };
}
const scoreOf = ({ match }) => [match.me, match.foe, match.rival];
test('three friends: each sees the other two, the host counts and all have the same score', async () => {
  const { all: [a, b, c], pass, world } = await party('trio', 2);
  assert.deepEqual([b.game, c.game, a.match.phase, c.match.phase], ['trio', 'trio', 'ready', 'ready']);
  // a: b is foe, c rival; b: a is foe, c rival; c: a is foe, b rival
  assert.deepEqual([b, c].map(o => o.places.length), [3, 3]);
  pass(READY + 0.01);
  for (let i = 0; i < 2; i++) b.friend.claim('chest', 'gun', 1, [0, 0, 1], undefined, { who: 'rival' });   // b falls c
  assert.deepEqual([a, b, c].map(o => o.hits.at(-1)).map(h => [h.who, h.by, h.dead, h.goesOn]), [['rival', 'foe', true, true], ['rival', 'me', true, true], ['me', 'rival', true, true]]);
  assert.deepEqual([a, b, c].map(scoreOf), [[0, KILL, 0], [KILL, 0, 0], [0, 0, KILL]]);
  assert.equal(a.match.phase, 'fight');
  for (let i = 0; i < 2; i++) a.friend.claim('chest', 'gun', 1, [0, 0, 1], undefined, { who: 'foe' });
  assert.deepEqual([a, b, c].map(o => o.match.phase), ['fallen', 'fallen', 'fallen']);
  assert.deepEqual([a, b, c].map(scoreOf), [[KILL, KILL, 0], [KILL, KILL, 0], [0, KILL, KILL]]);
  // Moves of a guest come to the other one through the host
  b.friend.tell(1, { ...STATE, x: 5 }); b.friend.did('fire', 'gun'); world.pass(0.3);
  assert.deepEqual([a.friend.at('foe').x, c.friend.at('rival').x, c.friend.due('rival')[0]?.what, c.friend.due('foe').length], [5, 5, 'fire', 0]);
});
test('five: each sees the other four in the order of their seats, and the last one can win a round', async () => {
  const { all, pass, world } = await party('five', 4), ids = ['foe', 'rival', 'third', 'fourth'], [a, , , , e] = all;
  assert.deepEqual(all.slice(1).map(o => o.places.length), Array(4).fill(5));
  assert.equal(a.friend.code, '');
  pass(READY + 0.01);
  for (const who of ids) for (let i = 0; i < 2; i++) e.friend.claim('chest', 'gun', 1, [0, 0, 1], undefined, { who });
  assert.deepEqual(all.map(o => [o.match.phase, o.match.men.me.deaths]), [...Array(4).fill(['fallen', 1]), ['fallen', 0]]);
  assert.deepEqual([e.match.me, ...all.slice(0, 4).map(o => o.match.fourth)], Array(5).fill(4 * KILL));
  a.friend.tell(1, { ...STATE, x: 3 }); e.friend.tell(1, { ...STATE, x: 7 }); world.pass(0.3);
  assert.deepEqual([a.friend.at('fourth').x, all[3].friend.at('fourth').x, all[3].friend.at('foe').x], [7, 7, 3]);
});
test('the host changes how many play while friends are here, the code stays, and whoever does not fit is told', async () => {
  const world = rooms(), [a, b, c, d] = Array.from({ length: 4 }, () => player(world.net));
  await a.friend.host('hall', 500, 'five');
  const { code } = a.friend;
  await b.friend.join('abc234'); await c.friend.join('abc234');
  assert.equal(a.friend.fits(2), false);
  a.friend.play('duel'); assert.equal(a.friend.game, 'five', 'nobody is sent away');
  a.friend.play('trio');
  assert.deepEqual([a, b, c].map(o => o.friend.game), ['trio', 'trio', 'trio']);
  assert.equal(a.friend.code, '');
  await d.friend.join('abc234');
  assert.deepEqual([d.friend.status, d.friend.text], ['failed', 'Somebody else already plays there']);
  a.friend.play('four'); assert.equal(a.friend.code, code);
  for (const one of [b, c, a]) one.friend.ready('hall');
  assert.deepEqual([a, b, c].map(o => o.match.phase), Array(3).fill('ready')); assert.deepEqual([b, c].map(o => o.places.length), [4, 4]);
  assert.deepEqual([a.friend.human('foe'), a.friend.human('rival'), a.friend.human('third')], [true, true, false]);
  a.friend.play('five'); assert.equal(b.friend.game, 'four', 'not in a match');
});
test('two teams: the first friend plays with the host, nobody hurts a teammate, bots have the other places', async () => {
  const { all: [a, b], pass, world } = await party('teams', 1);
  assert.deepEqual([a, b].map(o => [o.friend.invite, o.friend.full]), [['ABC 234', false], ['ABC 234', false]]);
  assert.deepEqual(['foe', 'rival', 'mate'].map(id => [a.friend.human(id), a.friend.mine(id), b.friend.human(id), b.friend.mine(id)]), [[false, true, false, false], [false, true, false, false], [true, false, true, false]]);
  pass(READY + 0.01);
  b.friend.claim('head', 'gun', 1, [0, 0, 1], undefined, { who: 'mate' });
  assert.equal(a.hits.length, 0);
  b.friend.claim('head', 'gun', 1, [0, 0, 1], undefined, { who: 'rival' });
  assert.deepEqual([a.hits.at(-1).who, a.hits.at(-1).by, a.match.last.who, b.match.last.who, a.match.me, b.match.me], ['rival', 'mate', 'mate', 'me', b.match.last.points, b.match.last.points]);
  // A bot of the host hits the guest
  a.friend.claim('chest', 'gun', 1, [0, 0, 1], undefined, { who: 'mate', by: 'foe' });
  assert.deepEqual([b.hits.at(-1).who, b.hits.at(-1).by, b.hits.at(-1).hp], ['me', 'foe', 40]);
  assert.deepEqual([a, b].map(p => ['me', 'foe', 'rival', 'mate'].map(id => p.friend.health(id))), [[100, 100, 0, 40], [40, 100, 0, 100]]);   // who watches them sees it
  a.friend.tell(1, STATE, { foe: { ...STATE, x: 7 } }); world.pass(0.3);
  assert.deepEqual([b.friend.at('foe').x, b.friend.at('mate').x], [7, 1]);
});
test('four friends: everybody has another seat and the same enemies as the teammate', async () => {
  const { all: [a, b, c, d], pass } = await party('teams', 3);
  pass(READY + 0.01);
  for (let i = 0; i < 2; i++) c.friend.claim('chest', 'gun', 1, [0, 0, 1], undefined, { who: 'foe' });   // c and d are against a and b
  assert.deepEqual([a, b, c, d].map(o => o.hits.at(-1).who), ['me', 'mate', 'foe', 'foe']);
  assert.deepEqual([a, b, c, d].map(o => [o.match.me, o.match.foe]), [[0, KILL], [0, KILL], [KILL, 0], [KILL, 0]]);
  assert.equal(a.friend.code, '', 'the room is full');
  assert.deepEqual([a, c].map(o => [o.friend.invite, o.friend.full]), [['ABC 234', true], ['ABC 234', true]]);
});
test('teams of two change before a match: a bot goes away sooner than a player, and everybody knows who wears what', async () => {
  const { all: [a, b, c], pass } = await party('teams', 2, false), mates = () => [a, b, c].map(o => o.friend.human('mate'));
  assert.deepEqual(mates(), [true, true, false]);   // a and b against c and a bot
  b.kits.length = c.kits.length = 0;
  b.friend.trade();   // b goes to c, in place of the bot
  assert.deepEqual([mates(), a.friend.human('foe'), a.friend.human('rival')], [[false, true, true], true, true]);
  assert.ok(b.kits.length >= 2 && c.kits.length >= 2);
  c.friend.trade(); assert.deepEqual(mates(), [true, false, true]);   // c goes to a
  a.friend.trade(); assert.deepEqual(mates(), [false, true, true]);   // the host: each friend, then a bot
  a.friend.trade(); assert.deepEqual(mates(), [true, true, false]);
  a.friend.trade(); assert.deepEqual(mates(), [true, false, true]);
  for (const o of [b, c, a]) o.friend.ready('hall');
  pass(READY + 0.01);
  assert.deepEqual([mates(), a.friend.trades], [[true, false, true], true]);
  c.friend.claim('head', 'gun', 1, [0, 0, 1], undefined, { who: 'mate' }); assert.equal(a.hits.length, 0);
  b.friend.claim('head', 'gun', 1, [0, 0, 1], undefined, { who: 'foe' }); assert.equal(a.hits.at(-1).who, 'me');
  const full = await party('teams', 3, false), [one, two] = full.others; one.friend.trade();   // four players: the second one comes instead
  for (const o of [...full.others, full.host]) o.friend.ready('hall');
  full.pass(READY + 0.01);
  two.friend.claim('head', 'gun', 1, [0, 0, 1], undefined, { who: 'mate' }); assert.equal(full.host.hits.length, 0);
  one.friend.claim('head', 'gun', 1, [0, 0, 1], undefined, { who: 'foe' }); assert.equal(full.host.hits.at(-1).who, 'me');
  assert.equal((await party('trio', 2, false)).host.friend.trades, false);
});
test('teams change in a match with the next round: people keep what they did, points stay with the team', async () => {
  const { all: [a, b, c], pass } = await party('teams', 2), mates = () => [a, b, c].map(o => o.friend.human('mate')), next = () => { pass(AFTER + 0.01); pass(READY + 0.01); }, last = () => [a, b, c].map(o => o.match.men.me.kills);
  const round = () => { for (const who of ['foe', 'rival']) for (let i = 0; i < 2; i++) a.friend.claim('head', 'gun', 1, [0, 0, 1], undefined, { who }); };   // a and b against c and a bot
  pass(READY + 0.01); round();
  assert.deepEqual([a.match.phase, a.match.men.me.kills, a.match.men.foe.deaths, b.match.men.mate.kills, c.match.men.me.deaths], ['fallen', 2, 1, 2, 1]);
  assert.ok(a.match.me > 0 && c.match.foe === a.match.me);
  const points = a.match.me;
  b.friend.trade(); b.friend.trade(); b.friend.trade();   // asked, called off, asked again
  assert.deepEqual([b.friend.asked, mates()], [true, [true, true, false]]);
  next();
  assert.deepEqual([b.friend.asked, mates(), last()], [false, [false, true, true], [2, 0, 0]]);
  assert.deepEqual([a, b, c].map(o => [o.match.me, o.match.foe]), [[points, 0], [0, points], [0, points]]);
  assert.deepEqual([b.match.men.foe.kills, b.match.men.mate.deaths, b.match.kills.foe], [2, 1, 2]);
  // The host goes over: for the others the team keeps its name and points
  a.friend.trade(); assert.equal(a.friend.asked, true);
  assert.deepEqual([a, b, c].map(o => o.friend.teamOf('me')), ['Vipers', 'Wolves', 'Wolves']);
  a.match.leave(); next();
  assert.deepEqual([a.friend.teamOf('me'), a.match.me, a.match.foe, a.match.men.me.kills], ['Wolves', 0, points, 2]);
  for (const o of [b, c]) assert.deepEqual([o.friend.teamOf('me'), o.match.me], o.friend.human('mate') ? ['Wolves', 0] : ['Vipers', points]);
  // Two who ask at once change places and do not come back
  const full = await party('teams', 3), [one, two] = full.others; full.pass(READY + 0.01);
  one.friend.trade(); two.friend.trade(); full.host.match.leave(); full.pass(AFTER + 0.01); full.pass(READY + 0.01);
  assert.deepEqual([one, two].map(o => o.friend.teamOf('me')), ['Wolves', 'Vipers']);
});
test('everybody knows how the others and the teams are called, also when it changes', async () => {
  const world = rooms(), a = player(world.net, { me: 'Ann', mine: 'Reds' }), own = { me: 'Bob' }, b = player(world.net, own);
  await a.friend.host('hall', undefined, 'teams'); await b.friend.join('abc234'); await tick(); await tick();
  assert.deepEqual([a.friend.nameOf('mate'), b.friend.nameOf('mate'), a.friend.nameOf('foe'), b.friend.teamOf('me'), b.friend.teamOf('foe')], ['Bob', 'Ann', '', 'Reds', 'Wolves']);
  own.me = '  Bo\u202e\nby  with a very long name'; b.friend.renamed(); assert.equal(a.friend.nameOf('mate'), 'Bo by with a v');
  b.friend.title('me', 'Blues'); b.friend.title('foe', 'Bots');   // nobody but bots is there
  assert.deepEqual([a.friend.teamOf('me'), b.friend.teamOf('me'), a.friend.teamOf('foe')], ['Blues', 'Blues', 'Bots']);
  b.friend.trade();
  assert.deepEqual([b.friend.teamOf('me'), b.friend.titles('foe'), a.friend.titles('foe')], ['Bots', false, false]);
  world.toHost('title', { side: 0, text: 'Mine' }); world.toHost('title', { side: 7, text: 'x' }); world.toHost('title', null);
  assert.equal(a.friend.teamOf('me'), 'Blues', 'the other team has a player who names it');
  world.toGuest('crew', { you: 1, men: [true, true, false, false], called: [{}, 5], titles: 'x' }); assert.deepEqual([b.friend.nameOf('foe'), b.friend.teamOf('me')], ['', 'Wolves']);
});
test('who comes in the middle of a match gets the place of a bot in the next round, and leaves it to a bot', async () => {
  const { all: [a], pass, world } = await party('trio', 0);
  assert.equal(a.match.phase, 'ready', 'the host may begin with bots');
  assert.equal(a.friend.code, 'ABC 234');
  const b = player(world.net); await b.friend.join('abc234'); b.friend.ready('hall');
  assert.ok(b.friend.goes && b.match.phase === 'idle' && !a.friend.human('foe'));
  const both = s => { pass(s); b.match.update(s); };
  both(READY + 0.01);
  for (const who of ['foe', 'rival']) a.friend.claim('head', 'gun', 1, [0, 0, 1], undefined, { who });
  assert.equal(b.hits.length, 0);
  both(AFTER + 0.01);
  assert.deepEqual([a.match.round, b.match.round, b.match.phase, b.match.foe, a.friend.human('foe')], [2, 2, 'ready', a.match.me, true]);
  both(READY + 0.01);
  b.friend.leave();
  assert.deepEqual([a.friend.human('foe'), a.match.phase, a.friend.status, a.friend.code], [false, 'fight', 'here', 'ABC 234']);
  a.friend.claim('head', 'gun', 1, [0, 0, 1], undefined, { who: 'foe' });
  assert.equal(a.hits.at(-1).who, 'foe');
});
test('a replay ends when all who play want it, and a round without players when the host says so', async () => {
  const { all: [a, b, c], pass } = await party('teams', 2);
  pass(READY + 0.01);
  a.friend.skip(); b.friend.skip();
  assert.deepEqual([a.skips, b.skips, c.skips], [0, 0, 1]);
  c.friend.skip();
  assert.deepEqual([a.skips, b.skips, c.skips], [1, 1, 1]);
  a.friend.over();
  assert.deepEqual([a, b, c].map(o => o.match.phase), ['fallen', 'fallen', 'fallen']);
});
test('all fight with the weapon the host drew, the next one is known as soon as a round begins', async () => {
  const world = rooms(), a = player(world.net), b = player(world.net), one = { rule: 'pistol', weapon: 'colt-1911' }, two = { rule: 'pistol', weapon: 'glock-19' }, three = { rule: 'pistol', weapon: 'desert-eagle' };
  await a.friend.host('hall', 500, 'duel', one); await b.friend.join('abc234'); await tick();
  assert.deepEqual([a.friend.arms, b.friend.arms], [null, one]);
  b.friend.ready('hall'); a.friend.arm(two); a.friend.ready('hall');
  assert.equal(a.match.phase, 'idle');   // the friend has to bring it first
  assert.deepEqual(b.friend.arms, two);
  b.friend.ready('hall');
  assert.equal(b.match.phase, 'ready');
  a.friend.arm(three);
  assert.deepEqual([b.friend.arms, b.match.phase], [three, 'ready']);
  world.toGuest('arms', { rule: 'pistol', weapon: 'nothing' });
  assert.equal(b.friend.arms.rule, 'own');
  b.friend.leave(); assert.equal(b.friend.arms, null);
});

// Those who found each other by a search: the first one is in the room already when the host gets it
async function found(game, more = 0) {
  const world = rooms(), all = Array.from({ length: 2 + more }, () => player(world.net)), [host, ...others] = all;
  const room = await world.net.createRoom({ data: { map: 'hall', to: 500, game }, max: 4 }), first = await world.net.joinRoom();
  room.players.set(first.me.id, first.me);
  await Promise.all([host.friend.meet(room, game), others[0].friend.meet(first, game)]);
  for (const one of others.slice(1)) await one.friend.meet(world.net.joinRoom(), game);
  return { world, all, host, others, pass(s) { world.pass(s); for (const { match } of all) match.update(s); } };
}
test('players who do not know each other play a game of more than two with bots, later ones come too', async () => {
  for (const game of ['trio', 'teams']) {
    const { all: [a, b, c], pass } = await found(game, 1);
    assert.deepEqual([a, b, c].map(o => [o.friend.status, o.friend.game, o.friend.code]), Array(3).fill(['here', game, '']));
    for (const { friend } of [a, b, c]) assert.doesNotMatch(friend.text, /friend/);
    assert.equal(a.friend.human('rival'), game === 'trio');   // in teams a bot
    for (const one of [b, c, a]) one.friend.ready('hall');
    pass(READY + 0.01);
    assert.deepEqual([a, b, c].map(o => o.match.phase), Array(3).fill('fight'));
    c.friend.leave();
    assert.deepEqual([a.friend.status, b.friend.status, a.match.phase], ['here', 'here', 'fight']);
    b.friend.leave();
    assert.deepEqual([a.friend.status, a.match.phase, a.left], ['here', 'fight', undefined], 'the host goes on with bots');
    a.friend.end();
    assert.deepEqual([a.friend.status, a.friend.text], ['waiting', 'Somebody else may come']);
  }
});
test('who came by a search waits for others when all have left, and is told when the host has', async () => {
  const one = await found('trio'); one.others[0].friend.leave();
  assert.deepEqual([one.host.friend.status, one.host.left], ['waiting', undefined]);
  const two = await found('teams', 1); two.host.friend.leave();
  assert.deepEqual(two.others.map(o => [o.friend.status, o.friend.text]), Array(2).fill(['left', 'The others have left']));
});

// Zombies together over the internet, up to PLAYERS of them: the room, who is in it, and what the games say to each other. No three.js here, `net` = { createRoom, joinRoom, createTrail } of the engine, so it runs in Node too.
//   const party = createParty({ net, names, kit, on });  party.host({ map, seed });  party.join(code or a room that is already open);  party.meet(promise of a room found by a search);  party.leave();
//   in every picture: party.tell(dt, state);  party.at(seat) = where somebody is now;  party.due(seat) = what they did meanwhile;  party.of(seat) = what else is known of them, see EXTRA;  party.takenOf(seat) = { upgrade: how many of it }
//   party.say('box', { i, x, z }) = something happened, the others hear it as on.word(type, data, seat). Only what WORDS knows is let in, after it was looked at
// Everybody has a seat, 0 is the host. Guests are connected to the host only, who passes on what the others should see.
// The host alone moves the zombies and says when a wave, a box, a boss or a floor comes. Everybody says whom the own bullets hit, all count the same harm, and everybody alone knows the own health
// on = { change(), left(why) the room is over, map(id, seed), kit(kit, seat), came(seat) = a guest is here and listens, gone(seat), word(type, data, seat), focus({ seat, from }), other(room) = the code was of another game }
import { ACTS, CODE, GAME, SAID, ZOMBIES, biteOf, good, kitOf, packState, searched, shardsOf, spoken, stateOf, strangers, wayOf } from '../duel/friend.js';
import { RELAY } from '../duel/relay.js';
import { STRIKES } from './strikes.js';
import { cleaned } from '../ui/names.js';
import { tr } from '../lang/index.js';
import { createHerd, pack, unpack } from './herd.js';
import { BLASTS, BOSSES, KINDS, WEAPONS } from './waves.js';

export const PLAYERS = 4;
const EVERY = 1 / 40, HERD = 1 / 20;             // s between two messages where a player is, and where the zombies are
// More about a player than how they stand: health, whether they lie there and how far somebody has got them up (0 to 1), they are in the game and not in the menu before it, what they did in it and their ping in ms for the scoreboard, they still choose an upgrade, they can carry more rounds, the number their floor is made from, and what the host needs for boxes and waves, rounds in the weapon in the hand and beside it, their money, how full their focus is (0 to 1) and slows = they spend it right now
const EXTRA = { hp: 100, max: 100, up: 0, seed: 0, crowd: 1, mags: 9, level: 1, sooner: 1, rounds: 0, spare: 0, kills: 0, heads: 0, falls: 0, score: 0, ping: 0, cash: 0, focus: 0 }, YES = ['down', 'busy', 'present', 'light', 'slows'];

// ---- What may come from another browser, each of them returns it cleaned or null
const whole = (v, most = 1e6) => Number.isInteger(v) && v >= 0 && v <= most, word = v => typeof v === 'string' && v.length < 40, point = l => Array.isArray(l) && l.length === 3 && l.every(good), share = (v, most) => Number.isFinite(v) && v >= 0 && v <= most;
const PART = /^(pelvis|chest|head|(arm|fore|hand|thigh|shin|foot)_[LR])$/, isPart = v => typeof v === 'string' && PART.test(v), few = (o, keys) => Object.fromEntries(keys.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
const GAITS = ['shamble', 'run', 'crawl', 'spider', 'hound'], SHAPE = ['limp', 'hunch', 'reach', 'wild', 'sway', 'wide', 'stiff', 'droop', 'neck', 'twist', 'cast', 'splint'], FROM = ['door', 'ground', 'window', 'here'];
// One zombie as it looks, for a game where it is not yet
export function lookOf(d) {
  if (!d || !whole(d.net) || !(KINDS[d.id] || BOSSES[d.id]) || ![d.x, d.y, d.z, d.yaw, d.voice].every(good) || !share(d.scale, 3) || !share(d.pace, 10) || !word(d.body) || !whole(d.dye, 20) || !whole(d.tone, 20) || !share(d.health, 1e7) || !FROM.includes(d.from)) return null;
  if (!d.manner || !GAITS.includes(d.manner.gait) || !SHAPE.every(k => d.manner[k] === undefined || share(Math.abs(d.manner[k]), 4)) || !d.grown || !['haste', 'health', 'harm', 'eager'].every(k => share(d.grown[k], 1e4)) || !Array.isArray(d.gone) || d.gone.length > 15 || !d.gone.every(isPart)) return null;
  return { ...few(d, ['net', 'id', 'x', 'y', 'z', 'yaw', 'voice', 'scale', 'pace', 'body', 'dye', 'tone', 'health', 'from']), broken: d.broken === true, manner: few(d.manner, ['gait', ...SHAPE]), grown: few(d.grown, ['haste', 'health', 'harm', 'eager']), gone: d.gone, crawls: d.crawls === true, bare: whole(d.bare, 0xffffff) ? d.bare : 0, into: share(d.into, 9) ? d.into : 0 };
}
const boxOf = d => d && whole(d.i, 20) && good(d.x) && good(d.z) ? few(d, ['i', 'x', 'z']) : null;
// Upgrades a player has: { id: how many }. Names this game does not know are left out later, by arena/upgrades.js
const takenFrom = d => Object.fromEntries(Object.entries(d && typeof d === 'object' && !Array.isArray(d) ? d : {}).slice(0, 80).filter(([id, n]) => /^[a-z][\w:-]{0,59}$/.test(id) && whole(n, 99) && n));
const seedOf = v => whole(v, 2e9) ? v : 0;
// How the game stands, a few times a second: phase = what the next thing is (KINDS below), n = the wave, wait = s until it comes, left = zombies that are left, alarm = it is on, see arena/alarm.js, uses = how things stand that players work with a key, see arena/uses.js
export const PHASES = ['wait', 'choose', 'lift', 'ride', 'boss-wait', 'fight', 'boss', 'shop'];
const nowOf = d => d && PHASES.includes(d.phase) && whole(d.n, 1e5) && share(d.wait, 999) && whole(d.left, 999) && whole(d.floor, 1e4) && whole(d.bosses, 1e4) ? { ...few(d, ['phase', 'n', 'wait', 'left', 'floor', 'bosses']), alarm: d.alarm === true, uses: list(d.uses, 40, v => whole(v, 9) ? [v] : null)?.flat() ?? [], boss: BOSSES[d.boss?.id] && share(d.boss.hp, 1e7) && share(d.boss.whole, 1e7) ? few(d.boss, ['id', 'hp', 'whole']) : null } : null;
const harmFrom = d => {
  if (!d || !whole(d.net) || !isPart(d.part) || !share(d.harm, 1e7) || !share(d.raw, 1e5) || !share(d.power, 50) || d.at && !point(d.at)) return null;
  return { ...few(d, ['net', 'part', 'harm', 'raw', 'power']), push: share(d.push, 50) ? d.push : 0, fall: share(d.fall, 80) ? d.fall : 1, way: wayOf(d.way), at: d.at ?? null, tears: isPart(d.tears) ? d.tears : null, throws: share(d.throws, 60) ? d.throws : 0, stun: share(d.stun, 5) ? d.stun : 0, with: WEAPONS[d.with] || STRIKES[d.with] ? d.with : null, ...Object.fromEntries(['floors', 'blown', 'dead', 'crushed', 'tossed', 'frees'].map(k => [k, d[k] === true])), seat: whole(d.seat, PLAYERS) ? d.seat : null, ...whole(d.breaks, 0xffffff) && { breaks: d.breaks }, ...whole(d.plate, 23) && share(d.chips, 1e7) && { plate: d.plate, chips: d.chips } };
};
const list = (v, most, of) => { if (!Array.isArray(v) || v.length > most) return null; const all = v.map(of); return all.every(Boolean) ? all : null; };
// type: [who says it: 'host', 'guest' or 'all', what it has to be, how it goes]. 'all' = the host passes it on to the rest
const URGENT = { urgent: true }, FAST = { fast: true };
export const WORDS = {
  now: ['host', nowOf, FAST],
  game: ['host', d => { const now = nowOf(d?.now), herd = list(d?.herd, 48, lookOf), boxes = list(d?.boxes, 12, boxOf); return now && herd && boxes ? { now, herd, boxes, seed: seedOf(d.seed), fresh: d.fresh === true, level: whole(d.level, 1000) ? d.level : 1 } : null; }],   // all of it, for who comes and for the beginning
  add: ['host', lookOf],
  gone: ['host', d => whole(d?.net) ? { net: d.net } : null],
  blow: ['host', d => whole(d?.net) && word(d.blow) ? { net: d.net, blow: d.blow } : null, URGENT],
  grip: ['all', d => whole(d?.net) ? { net: d.net, on: d.on === true, seat: whole(d.seat, PLAYERS) ? d.seat : null } : null, URGENT],   // it caught whoever says it, or they are free again
  spit: ['host', d => whole(d?.net) && share(d.harm, 1e4) && list(d.balls, 5, b => Array.isArray(b) && b.length === 2 && b.every(point) ? b : null) ? { net: d.net, harm: d.harm, balls: d.balls } : null, URGENT],
  burst: ['host', d => whole(d?.net) ? { net: d.net } : null, URGENT],
  short: ['all', d => whole(d?.net) ? { net: d.net } : null, URGENT],   // whoever says it shot the machine of a Defibrillator
  rage: ['host', d => { const all = list(d?.all, 48, n => whole(n) ? [n] : null); return all && { all: all.flat() }; }, URGENT],   // a siren screamed, numbers of those who heard it
  clear: ['host', d => ({ boss: d?.boss === true })],
  call: ['host', () => ({})],
  ride: ['host', d => whole(d?.floor, 1e4) ? { floor: d.floor, seed: seedOf(d.seed) } : null],
  over: ['host', () => ({})],
  box: ['host', boxOf],
  took: ['all', d => whole(d?.i, 20) ? { i: d.i, part: share(d.part, 1) ? d.part : 0, seat: whole(d.seat, PLAYERS) ? d.seat : null } : null],   // whoever says it stood at the box, part = how much of it the others get as well
  harm: ['all', harmFrom],
  blast: ['all', d => BLASTS[d?.id] && point(d.at) && point(d.normal) ? few(d, ['at', 'normal', 'id']) : null, URGENT],   // a grenade of whoever says it went off there
  chip: ['all', biteOf],
  glass: ['all', shardsOf, URGENT],
  use: ['all', d => whole(d?.i, 39) && whole(d.to, 9) ? { i: d.i, to: d.to, seed: seedOf(d.seed) } : null],   // whoever says it worked the thing number i of the floor made from `seed`
  sync: ['guest', () => ({})]
};

export function createParty({ net, names = () => ({ me: '' }), kit = () => null, taken = () => ({}), on = {}, lasts = 1.5, access = () => 'public' }) {   // access = as in duel/friend.js
  let room = null, turn = 0, status = '', text = '', about = { map: null, seed: 0 }, unknown = false, seat = 0, wait = 0, herdWait = 0, look = 0, slowed = -Infinity, worn = '', own = '';   // own = the code of a room that was found, if the host wants friends in it
  let crew = [];                  // by seats: null or { name, greeted, trail, acts, last: the newest state, kit, id: of the room, ping }
  const herd = createHerd(net.createTrail);
  const fire = (what, ...v) => on[what]?.(...v), words = t => unknown ? strangers(t, false) : t, set = (s, t) => { status = s; text = words(t); fire('change'); };
  const member = (id = null) => ({ id, name: '', greeted: false, kit: null, taken: {}, trail: net.createTrail({ angles: ['yaw', 'axis', 'spin'] }), acts: [], last: null, ping: 0 });
  const seatOf = id => crew.findIndex(m => m?.id === id), guests = () => crew.map((m, n) => [m, n]).filter(([m, n]) => m && n !== seat && n !== 0);
  const cast = (type, data, how = {}, but = null) => { for (const [m, n] of guests()) if (m.greeted && n !== but) room.send(type, data, { ...how, to: m.id }); };
  const tellCrew = () => { for (const [m, n] of guests()) room.send('crew', { you: n, men: crew.map(o => o && { name: o.name, ping: Math.round(o.ping * 1000) / 1000 }) }, { to: m.id }); };
  const reset = () => { crew = []; seat = 0; worn = ''; slowed = -Infinity; herd.clear(); };
  const here = () => { const n = guests().length; return !room?.hosting ? unknown ? 'You are in a game with others' : 'You are in the game of your friend' : tr(words(n === 1 ? 'A friend is here' : '{0} friends are here'), n); };
  const reason = why => unknown && why === 'closed' ? 'The others have left' : SAID[why] ?? SAID.lost, ENDS = { closed: 'The host has left, the game is over' };

  // Who may come into the room of this host
  function opens() {
    if (!room?.hosting) return;
    const who = access(), now = room;
    now.locked = who === 'private';
    now.offer?.(who === 'public' ? unknown ? {} : { game: searched(ZOMBIES), max: PLAYERS } : null);
    if (unknown && who === 'friends' && !own) { own = ' '; now.invite({ game: GAME.game, letters: CODE }).then(code => { if (room === now) { own = code; fire('change'); } }, e => { console.error(e); if (room === now) own = ''; }); }
  }
  const invited = () => access() === 'private' ? 'Nobody else may come into this game' : unknown ? 'Somebody else may come' : 'Tell this code to your friends, they may come at any time';

  const party = {
    herd,
    get on() { return !!status; }, get status() { return status; },   // as in duel/friend.js: '', making, waiting, joining, here, failed, left, page
    get text() { return text; }, words, get unknown() { return unknown; },
    get hosting() { return !!room?.hosting; }, get guest() { return status === 'joining' || !!room && !room.hosting; },
    get live() { return !!room && (status === 'here' || status === 'waiting'); },   // there is a room, somebody may come at any time
    get code() { return !room || !party.live || party.full || room.hosting && access() === 'private' ? '' : !unknown ? spoken(room.code) : room.hosting && access() === 'friends' ? spoken(own).trim() : ''; },
    opens() { opens(); if (room?.hosting) { if (status === 'waiting') set('waiting', invited()); else fire('change'); } },
    get full() { return crew.filter(Boolean).length >= PLAYERS; },
    get map() { return party.guest ? about.map : null; }, get seed() { return party.guest ? about.seed : 0; },   // those of the host
    get seat() { return seat; },
    get others() { return crew.map((m, n) => n).filter(n => crew[n] && n !== seat); },   // seats of all but this player
    get count() { return Math.max(1, crew.filter(Boolean).length); },
    get now() { return room ? room.time() : null; }, get ping() { return room?.hosting ? Math.max(0, ...guests().map(([m]) => room.players.get(m.id)?.ping ?? 0)) : room?.players.get('host')?.ping ?? 0; },
    nameOf: n => crew[n]?.name ?? '', pingOf: n => crew[n]?.ping ?? 0, kitOf: n => crew[n]?.kit ?? null, takenOf: n => crew[n]?.taken ?? {},
    of: n => crew[n]?.last ?? null, at: n => crew[n]?.trail.at(room.time()) ?? null,
    due(n) { const m = crew[n]; if (!m) return []; const t = room.time() - m.trail.delay, now = m.acts.filter(a => a.t <= t); if (now.length) m.acts = m.acts.filter(a => a.t > t); return now; },
    host(what) { about = { ...what }; return open('making', 'Getting a code…', () => net.createRoom({ ...GAME, relay: RELAY, max: PLAYERS, letters: CODE, data: { game: ZOMBIES, ...about } })); },
    join(code) { return open('joining', 'Joining your friend…', () => typeof code === 'string' ? net.joinRoom(code, { ...GAME, relay: RELAY }) : code); },
    // Somebody unknown, found by a search. mine = the map of this player, who may turn out to be the host
    meet(found, mine) { about = { ...mine }; return open('joining', 'Joining your friend…', () => found, true); },
    leave() { turn++; const old = room; room = null; reset(); status = text = ''; unknown = false; old?.leave(); fire('change'); },
    // The host plays elsewhere, or on another floor
    pick(what) { if (room && !room.hosting) return; const same = what.map === about.map && what.seed === about.seed; about = { ...what }; if (!room || same) return; Object.assign(room.data, about); cast('map', about); },
    renamed() { worn = ''; if (room?.hosting) { crew[0].name = cleaned(names().me); tellCrew(); fire('change'); } },
    say(type, data = {}, { to = null } = {}) {
      const [who, , how] = WORDS[type];
      if (!room || status !== 'here' || who === 'host' && !room.hosting) return;
      if (!room.hosting) { room.send(type, data, how); return; }
      if (to !== null) { if (crew[to]) room.send(type, data, { ...how, to: crew[to].id }); return; }
      cast(type, data, how);
    },
    // Where this player is, and what EXTRA and YES say
    tell(dt, state) {
      if (!room || status !== 'here') return;
      if ((look -= dt) <= 0) { look = 0.25; dress(); if (room.hosting) for (const [m] of guests()) m.ping = room.players.get(m.id)?.ping ?? 0; }
      if ((wait -= dt) > 0) return;
      wait = Math.max(0, wait + EVERY);
      const d = packState(state, room.time());
      for (const k in EXTRA) d[k] = Math.round((Number.isFinite(state[k]) ? state[k] : EXTRA[k]) * 100) / 100;
      for (const k of YES) if (state[k]) d[k] = true;
      if (room.hosting) cast('at0', d, FAST); else room.send('me', d, FAST);
    },
    // The host says where the zombies are, live = as pack() of herd.js wants them, asked for only when it is time
    drive(dt, live) { if (!room?.hosting || status !== 'here' || (herdWait -= dt) > 0) return; herdWait = Math.max(0, herdWait + HERD); cast('herd', { t: Math.round(room.time() * 1e4) / 1e4, all: pack(live()) }, FAST); },
    zombies: () => room ? herd.at(room.time()) : new Map(),
    did(what, weapon, seed) { if (!room || status !== 'here') return; const d = { t: room.time(), seat, what, weapon, seed }; if (room.hosting) cast('act', d, URGENT); else room.send('act', d, URGENT); },
    // Focus slows the time of all, the host says from when
    slow() { if (!room) return; if (room.hosting) focus(0); else room.send('slow', null, URGENT); }
  };
  // Clothes, weapons and upgrades of this player, when they are other than before
  function dress() {
    const now = kit(), me = { name: cleaned(names().me), taken: taken() }, s = JSON.stringify([now, me]);
    if (!now || s === worn) return;
    worn = s;
    const d = { seat, ...now, ...me };
    if (room.hosting) cast('kit', d); else room.send('kit', d);
  }
  // What came of it from another one. The same clothes stay the same object, so nobody is dressed again for an upgrade
  function wears(m, k, d) { if (JSON.stringify(k) !== JSON.stringify(m.kit)) m.kit = k; m.taken = takenFrom(d.taken); }
  function focus(who) {
    const from = room.time();
    if (from < slowed) return;
    slowed = from + lasts;
    cast('focus', { seat: who, from }, URGENT);
    fire('focus', { seat: who, from });
  }
  function over(why, said = reason(why)) { const old = room; turn++; room = null; reset(); set(unknown ? 'left' : 'failed', said); old?.leave(); fire('left', why); }

  async function open(as, said, make, stranger = false) {
    const mine = ++turn, old = room;
    room = null; old?.leave(); reset(); unknown = stranger;
    own = '';
    set(as, said);
    let made;
    try { made = await make(); if (made.closed) throw Object.assign(new Error('closed'), { code: 'closed' }); } catch (e) {
      if (mine !== turn) return;
      const code = SAID[e.code] ? e.code : 'server';
      if (!SAID[e.code]) console.error(e);
      return set(code === 'page' ? 'page' : unknown ? 'left' : 'failed', reason(code));
    }
    if (mine !== turn) return made.leave();
    if (made.data?.game !== ZOMBIES) { party.leave(); fire('other', made); return; }   // the code of a duel
    room = made; herdWait = wait = look = 0;
    if (room.hosting) {
      if (room.data) Object.assign(room.data, about);   // it may have changed while the room was made
      crew = [Object.assign(member('host'), { name: cleaned(names().me), greeted: true })];
      listen();
      for (const p of room.players.values()) if (p !== room.me) came(p);
      if (!guests().length) set('waiting', invited());
      opens();
      return;
    }
    seat = 1; crew = [member('host'), member(room.me?.id)];   // until the host says it
    about = { map: word(room.data.map) ? room.data.map : null, seed: seedOf(room.data.seed) };
    listen(); fire('map', about.map, about.seed);
    if (mine !== turn) return;
    dress();
    set('here', here());
  }
  function came(p) {
    const free = [1, 2, 3].find(n => !crew[n]);
    if (free === undefined || seatOf(p.id) >= 0) return;
    crew[free] = member(p.id);
    set('here', here());
  }
  function listen() {
    const mine = turn, now = room, live = () => turn === mine && room === now;
    const hear = (type, fn) => room.on(type, (d, p) => { if (!live()) return; const n = room.hosting ? seatOf(p?.id) : 0; if (n >= 0) fn(d, n, p); });
    const arrived = (n, d) => {
      const s = stateOf(d), m = crew[n];
      if (!s || !m || !Number.isFinite(d.t)) return null;
      const more = {};
      for (const k in EXTRA) more[k] = share(d[k], 1e10) ? d[k] : EXTRA[k];
      for (const k of YES) more[k] = d[k] === true;
      if (m.last && d.t < m.last.t) return null;
      if (m.last && Math.hypot(s.x - m.last.x, s.y - m.last.y, s.z - m.last.z) > 6) m.trail.clear();   // into the lift or onto another floor: nobody glides there
      m.last = { ...s, ...more, t: d.t };
      m.trail.add(d.t, s, room.time());
      return { ...packState(s, d.t), ...more };
    };
    const acts = (n, d) => {
      const m = crew[n];
      if (!d || !m || n === seat || !Number.isFinite(d.t) || !ACTS.includes(d.what) || !word(d.weapon) || m.acts.length >= 50) return null;
      const one = { t: d.t, what: d.what, weapon: d.weapon, ...Number.isFinite(d.seed) && { seed: d.seed } };
      m.acts.push(one); m.acts.sort((a, b) => a.t - b.t);
      return one;
    };
    for (const [type, [who, of, how]] of Object.entries(WORDS)) {
      if (who === (room.hosting ? 'host' : 'guest')) continue;
      hear(type, (d, n) => {
        const said = of(d);
        if (!said || room.hosting && !crew[n].greeted) return;
        if (type === 'harm' || type === 'grip' || type === 'took') said.seat = room.hosting ? n : said.seat ?? 0;
        if (room.hosting && who === 'all') cast(type, said, how, n);
        fire('word', type, said, 'seat' in said ? said.seat : n);
      });
    }
    if (room.hosting) {
      hear('me', (d, n) => { const s = crew[n].greeted && arrived(n, d); if (s) cast('at' + n, s, FAST, n); });
      hear('act', (d, n) => { const one = acts(n, d); if (one) cast('act', { seat: n, ...one }, URGENT, n); });
      hear('slow', (d, n) => focus(n));
      hear('kit', (d, n, p) => {
        const m = crew[n], k = kitOf(d);
        // Now the guest surely listens, what was said at the door may be lost
        if (!m.greeted) { m.greeted = true; m.name = cleaned(d?.name); room.send('map', about, { to: p.id }); tellCrew(); for (const [o, i] of crew.map((o, i) => [o, i])) if (o?.kit && i !== n) room.send('kit', { seat: i, ...o.kit, name: o.name, taken: o.taken }, { to: p.id }); worn = ''; fire('change'); fire('came', n); }
        if (m.name !== cleaned(d?.name)) { m.name = cleaned(d.name); fire('change'); }
        tellCrew();
        if (!k) return;
        wears(m, k, d);
        cast('kit', { seat: n, ...k, name: m.name, taken: m.taken }, {}, n);
        fire('kit', k, n);
      });
      room.on('join', p => { if (live()) came(p); });
      room.on('leave', p => {
        const n = seatOf(p?.id);
        if (!live() || n < 0) return;
        crew[n] = null;
        tellCrew(); fire('gone', n);
        if (guests().length) set('here', here()); else set('waiting', unknown ? 'The others have left, somebody else may come' : 'Your friends have left. The code still works');
      });
    } else {
      for (let n = 0; n < PLAYERS; n++) hear('at' + n, d => { if (n !== seat) arrived(n, d); });
      hear('act', d => { if (whole(d?.seat, PLAYERS - 1)) acts(d.seat, d); });
      hear('herd', d => { if (d && Number.isFinite(d.t)) herd.add(d.t, unpack(d.all), room.time()); });
      hear('map', d => { if (!word(d?.map)) return; about = { map: d.map, seed: seedOf(d.seed) }; fire('map', about.map, about.seed); });
      hear('kit', d => { const k = kitOf(d), n = d?.seat; if (!k || !whole(n, PLAYERS - 1) || n === seat || !crew[n]) return; wears(crew[n], k, d); crew[n].name = cleaned(d.name); fire('kit', k, n); });
      hear('crew', d => {
        if (!d || !whole(d.you, PLAYERS - 1) || !d.you || !Array.isArray(d.men) || d.men.length > PLAYERS) return;
        const before = crew, kept = before[seat], lost = [];
        if (d.you !== seat) { before[d.you] = kept; if (seat !== 0) before[seat] = null; seat = d.you; }
        crew = Array.from({ length: PLAYERS }, (_, n) => { const m = n === seat || n === 0 || d.men[n] ? before[n] ?? member() : null; if (before[n] && !m) lost.push(n); if (m && d.men[n]) { m.name = cleaned(d.men[n].name); m.ping = share(d.men[n].ping, 60) ? d.men[n].ping : 0; } return m; });
        for (const n of lost) fire('gone', n);
        fire('change');
      });
      hear('focus', d => { if (!d || !whole(d.seat, PLAYERS - 1) || !Number.isFinite(d.from)) return; const t = room.time(); fire('focus', { seat: d.seat, from: Math.max(t - 1, Math.min(t, d.from)) }); });
    }
    room.on('close', why => { if (live() && !room.hosting && why) over(why, ENDS[why]); });
  }
  return party;
}

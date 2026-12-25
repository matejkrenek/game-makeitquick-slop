// A duel with a friend over the internet: the room, what the two games say to each other, and who decides. No three.js here, `net` = { createRoom, joinRoom, createTrail } of the engine, so it runs in Node too.
// Everybody moves their own fighter and sees what their own bullets hit. The host alone counts health and points, so both always have the same score
//   const friend = createFriend({ net, match, harm, kit, on }); friend.host(map, points to win); friend.join(code); friend.ready(map); friend.leave();
//   friend.meet(promise of a room) = somebody unknown instead of a friend, found by search.js. When one of the two leaves, the room is over
//   in every picture: friend.tell(dt, state); friend.at() = where the friend is now; friend.due() = what the friend did meanwhile
// match = createMatch() of match.js, a guest's one follows the host. harm(weapon, part, share) = how much a hit takes, kit() = what this player wears, null = not known yet
// on = { change(), left(), map(id), kit(kit), round(places), hurt({ me, hp, part, way, weapon, dead, self }), chip(bite), glass(bite), focus({ me, from }), skip() }
// Focus slows the time of both. The host alone says when one begins, `from` = that moment on the clock of the room, lasts = s in which another one cannot
import { STUNTS } from '../engine/3d/stunts.js';
import { PLAIN, finishOf, playOf } from '../arena/combo.js';
import { STRIKES } from '../arena/strikes.js';
import { FIRST_TO } from './match.js';
import { goodLook } from './wardrobe.js';
import { RELAY } from './relay.js';

export const GAME = { game: 'makeitquick', version: 28 };   // raise the version whenever messages change, only the same ones meet
export const CODE = 6;   // letters of the code that brings a friend
export const PAGE = 'https://matejkrenek.github.io/game-makeitquick-slop/';   // where the game may connect players, an artifact may not
const PATIENCE = 45;   // s a player who wants to begin waits for somebody unknown
const HEALTH = 100, EVERY = 1 / 120, FAR = 500;   // least s between two states, m
const ACTS = ['fire', 'reload', 'unload', 'inspect', ...Object.keys(STRIKES), ...Object.keys(STUNTS)], NUMBERS = ['x', 'y', 'z', 'yaw', 'pitch', 'vx', 'vy', 'vz', 'leaning', 'axis', 'spin'], FLAGS = ['crouching', 'sliding', 'dodging', 'air', 'aim', 'run', 'ready', 'vaulting', 'thrown', 'falls', 'onBack', 'lying'];
const round = v => Math.round(v * 1e4) / 1e4;   // short numbers are quicker on the way
const SAID = {
  missing: 'No game has this code. Check it or ask for a new one', full: 'Somebody else already plays there', version: 'One of you has an older game. Both reload the page',
  blocked: 'Your networks do not let you connect. Try another one', server: 'The server that connects players does not answer', page: 'This page may not connect players. The game can here:',
  closed: 'Your friend has left', lost: 'The connection is lost', absent: 'Your opponent did not come'
};

// What comes from another browser may be anything, null = it is not what it should be
const good = v => Number.isFinite(v) && Math.abs(v) < FAR, name = v => typeof v === 'string' && v.length < 40;
export function stateOf(d) {
  if (!d || !NUMBERS.every(k => good(d[k]))) return null;
  const s = {};
  for (const k of NUMBERS) s[k] = d[k];
  for (const k of FLAGS) s[k] = d[k] === true;
  return s;
}
export function biteOf(d) {
  if (!d || ![d.p, d.n].every(l => Array.isArray(l) && l.length === 3 && l.every(good)) || ![d.r, d.k].every(v => good(v) && v >= 0) || d.r > 0.3 || d.k > 3 || !Number.isInteger(d.s) || !name(d.on)) return null;
  return { p: d.p, n: d.n, r: d.r, k: d.k, s: d.s, on: d.on };
}
// A pane of glass that broke, see 3d/panes.js of the engine
export function shardsOf(d) {
  if (!d || ![d.p, d.w].every(l => Array.isArray(l) && l.length === 3 && l.every(good)) || !Number.isInteger(d.i) || d.i < 0 || !good(d.k) || d.k < 0 || d.k > 20 || Math.hypot(...d.w) > 2) return null;
  return { i: d.i, p: d.p, w: d.w, k: d.k };
}
export function kitOf(d) {
  if (!d || ![d.held, d.gloves].every(name) || !Array.isArray(d.weapons)) return null;
  const thing = v => name(v) ? v : null, weapons = d.weapons.slice(0, 2).filter(w => w && name(w.id)).map(w => ({ id: w.id, sight: thing(w.sight), muzzle: thing(w.muzzle), finish: thing(w.finish) }));
  return new Set(weapons.map(w => w.id)).size === weapons.length && weapons.length ? { held: d.held, gloves: d.gloves, look: goodLook(d.look), weapons } : null;
}
const goal = v => Number.isInteger(v) && v > 0 && v < 1e5 ? v : FIRST_TO;
const wayOf = d => Array.isArray(d) && d.length === 3 && d.every(good) ? d : [0, 0, -1];

export function createFriend({ net, match, harm, kit, on, lasts = 1.5 }) {
  const trail = net.createTrail({ angles: ['yaw', 'axis', 'spin'] });
  let room = null, turn = 0, status = '', text = '', map = null, to = FIRST_TO, mine = null, his = null, hp = null, acts = [], wait = 0, look = 0, worn = '', greeted = false, slowed = -Infinity;
  let unknown = false, patience = 0;   // the other one is not a friend; the timer of PATIENCE
  const say = text => unknown ? text.replace(/friend/g, 'opponent') : text;
  let bout = 0;   // which match it is, so that late damage of walls does not come into the next one
  const set = (s, t) => { status = s; text = say(t); on.change(); };
  const fresh = () => { clearTimeout(patience); slowed = -Infinity; mine = his = null; hp = { me: HEALTH, foe: HEALTH }; acts = []; trail.clear(); };
  const harmed = (weapon, part, share) => { try { const h = harm(weapon, part, share); return h > 0 && Number.isFinite(h) ? h : 0; } catch { return 0; } };
  const sayKit = () => { const now = kit(), s = JSON.stringify(now); if (now && s !== worn) { worn = s; room.send('kit', now); } };

  const friend = {
    get on() { return !!status; },
    get status() { return status; },   // '' = no friend, making, waiting = somebody may come by the code, joining, here, failed, left = there is nobody unknown any more, page = this page may not
    get text() { return text; },
    get unknown() { return unknown; },
    say,   // a sentence about the friend, right for somebody unknown too
    get code() { const c = status === 'waiting' ? room.code.toUpperCase() : ''; return c && `${c.slice(0, CODE / 2)} ${c.slice(CODE / 2)}`; },   // as it is told to the friend
    get hosting() { return !!room?.hosting; },
    get guest() { return status === 'joining' || !!room && !room.hosting; },
    get map() { return friend.guest ? map : null; },   // the one of the host, null = this player chooses
    get to() { return friend.guest ? to : null; },     // points that win, of the host too
    get late() { return trail.delay; },   // s the friend is shown late, as little as the connection allows
    get ping() { return room?.hosting ? [...room.players.values()].find(p => p !== room.me)?.ping ?? 0 : room?.players.get('host')?.ping ?? 0; },
    host(id, points = FIRST_TO) { map = id; to = points; return open('making', 'Getting a code…', () => net.createRoom({ ...GAME, relay: RELAY, max: 2, letters: CODE, data: { map: id, to } })); },
    join(code) { return open('joining', 'Joining your friend…', () => net.joinRoom(code, { ...GAME, relay: RELAY })); },
    meet(found) { return open('joining', 'Joining your friend…', () => found, true); },
    leave() { turn++; const r = room; room = null; map = null; if (r) r.leave(); fresh(); status = text = ''; unknown = false; on.change(); },
    // The host plays on another map or to other points
    pick(id, points = to) {
      if (!room?.hosting) return;
      if (points !== to) { to = room.data.to = points; room.send('to', to); }
      if (id !== map) { map = room.data.map = id; his = null; room.send('map', id); }
    },
    // This player waits for a round on the map `id`, null = not any more. The game begins when both do
    ready(id) { if (!room) return; mine = id; sayKit(); room.send('ready', id); clearTimeout(patience); if (unknown && id !== null) { patience = setTimeout(over, PATIENCE * 1000, 'absent'); patience.unref?.(); } if (room.hosting) begin(); },
    get waits() { return his !== null; },
    // For the host: a round begins. places = [mine, the friend's]
    round([a, b]) { if (match.round === 1) bout++; slowed = -Infinity; hp = { me: HEALTH, foe: HEALTH }; acts = []; trail.clear(); room.send('round', { n: match.round, match: bout, me: match.foe, foe: match.me, places: [b, a] }); },
    end() { mine = his = null; if (room?.hosting) room.send('end'); },
    // What this player wears, when it is something else than before. tell() does it too
    clothe(dt) { if (room && status === 'here' && (look -= dt) <= 0) { look = 0.2; sayKit(); } },
    // Where this player is, as often as it is worth it
    tell(dt, state) {
      if (!room || status !== 'here') return;
      friend.clothe(dt);
      if ((wait -= dt) > 0) return;
      wait = Math.max(0, wait + EVERY);
      const said = { t: round(room.time()), n: match.round };
      for (const k of NUMBERS) said[k] = round(state[k]);
      for (const k of FLAGS) if (state[k]) said[k] = true;
      room.send('me', said, { fast: true });
    },
    // seed = the number that says how a push looked, see range/shove.js, or how and where a roll or a flip went, see 3d/stunts.js of the engine
    did(what, weapon, seed) { if (room && status === 'here') room.send('act', { t: room.time(), n: match.round, what, weapon, seed }, { urgent: true }); },
    // A bullet of this player broke something of the map, bite = see 3d/crumble.js of the engine
    chip(bite) { if (room && status === 'here') room.send('chip', { match: bout, ...bite }); },
    // The same for a pane of glass
    glass(bite) { if (room && status === 'here') room.send('glass', { match: bout, ...bite }, { urgent: true }); },
    get now() { return room ? room.time() : null; },   // s, the same moment for both
    // This player spends Focus. It begins when on.focus() says so
    slow() { if (!room || status !== 'here') return; if (room.hosting) focus(true); else room.send('slow', { n: match.round }, { urgent: true }); },
    at: () => room && trail.at(room.time()),
    // This player has seen enough of the end of the round, film.js
    skip() { if (room && status === 'here') room.send('skip', { n: match.round }); },
    due() { const now = room ? room.time() - trail.delay : 0, list = acts.filter(a => a.t <= now); if (list.length) acts = acts.filter(a => a.t > now); return list; },
    // A bullet or a strike of this player hit the friend, weapon = its id, play = the combo it came from. share = how much of its speed is left
    claim(part, weapon, share, way, play = PLAIN) { if (!room) return; if (room.hosting) strike('foe', part, weapon, share, way, { play }); else room.send('hit', { n: match.round, part, weapon, share, way, play }, { urgent: true }); },
    // A bullet of this player hit this player
    own(part, weapon, share, way) { if (!room) return; if (room.hosting) strike('me', part, weapon, share, way, { self: true }); else room.send('own', { n: match.round, part, weapon, share, way }, { urgent: true }); }
  };

  async function open(as, words, make, stranger = false) {
    const now = ++turn, old = room;
    room = null; old?.leave();   // whoever got a code and then writes the one of a friend
    unknown = stranger;
    fresh(); worn = '';
    set(as, words);
    let made;
    try { made = await make(); } catch (e) {
      if (now !== turn) return;
      const code = SAID[e.code] ? e.code : 'server';
      if (!SAID[e.code]) console.error(e);
      map = null;
      return set(code === 'page' ? 'page' : unknown ? 'left' : 'failed', SAID[code]);
    }
    if (now !== turn) return made.leave();
    room = made;
    listen(room);
    if (room.hosting && unknown) { ({ map, to } = room.data); came(); } else if (room.hosting) set('waiting', 'Tell this code to your friend and wait here');
    else { map = name(room.data?.map) ? room.data.map : null; to = goal(room.data?.to); on.map(map); sayKit(); set('here', 'Your friend is here'); }
  }
  function begin() {
    if (mine === null || mine !== his || mine !== map) return;
    clearTimeout(patience); mine = his = null;
    on.change();
    match.start();
  }
  // Only the host comes here
  function strike(who, part, weapon, share, way, { self = false, play = PLAIN } = {}) {
    if (match.phase !== 'fight') return;
    const h = harmed(weapon, part, Math.max(0, Math.min(1, share)));
    if (!h) return;
    hp[who] = Math.max(0, hp[who] - h);
    const dead = hp[who] === 0;
    if (dead) match.won(who === 'me' ? 'foe' : 'me', play, self ? '' : finishOf(weapon, part));
    room.send('hurt', { n: match.round, me: who === 'foe', hp: hp[who], part, way, weapon, dead, self, score: [match.foe, match.me], ...dead && { play } }, { urgent: true });
    on.hurt({ me: who === 'me', hp: hp[who], part, way, weapon, dead, self });
  }

  // Only the host comes here, mine = the host spends it
  function focus(mine) {
    const from = room.time();
    if (match.phase !== 'fight' || from < slowed) return;
    slowed = from + lasts;
    room.send('focus', { n: match.round, me: !mine, from }, { urgent: true });
    on.focus({ me: mine, from });
  }

  // Somebody is in the room of this host
  function came() { fresh(); worn = ''; greeted = false; sayKit(); set('here', 'Your friend is here'); }
  // Nothing more comes of this room
  function over(why) { const old = room; fail(why); old?.leave(); on.left(); }

  function listen(room) {
    const hear = (type, fn) => room.on(type, d => { if (friend.on) fn(d); });
    hear('me', d => { const s = stateOf(d); if (s && d.n === match.round) trail.add(d.t, s, room.time()); });
    hear('act', d => { if (d && d.n === match.round && Number.isFinite(d.t) && ACTS.includes(d.what) && name(d.weapon) && acts.length < 50) { acts.push({ t: d.t, what: d.what, weapon: d.weapon, ...Number.isFinite(d.seed) && { seed: d.seed } }); acts.sort((a, b) => a.t - b.t); } });   // an urgent one may overtake another
    hear('chip', d => { const b = d?.match === bout && biteOf(d); if (b) on.chip?.(b); });
    hear('glass', d => { const b = d?.match === bout && shardsOf(d); if (b) on.glass?.(b); });
    hear('skip', d => { if (d && d.n === match.round) on.skip?.(); });
    hear('kit', d => {
      if (room.hosting && !greeted) { greeted = true; worn = ''; sayKit(); }   // now the guest surely listens, what was said at the door may be lost
      const k = kitOf(d); if (k) on.kit(k);
    });
    if (room.hosting) {
      hear('ready', id => { his = name(id) ? id : null; begin(); on.change(); });
      hear('hit', d => { if (d && d.n === match.round && name(d.part) && name(d.weapon) && good(d.share)) strike('me', d.part, d.weapon, d.share, wayOf(d.way), { play: playOf(d.play) }); });
      hear('own', d => { if (d && d.n === match.round && name(d.part) && name(d.weapon) && good(d.share)) strike('foe', d.part, d.weapon, d.share, wayOf(d.way), { self: true }); });
      hear('slow', d => { if (d && d.n === match.round) focus(false); });
      hear('join', came);
      hear('leave', () => { if (unknown) return over('closed'); fresh(); set('waiting', 'Your friend has left. The code still works'); on.left(); });
    } else {
      hear('ready', id => { his = name(id) ? id : null; on.change(); });   // only to be told, the host begins
      hear('map', id => { if (name(id)) { map = id; mine = null; on.map(id); } });
      hear('to', points => { to = goal(points); on.change(); });
      hear('round', d => {
        if (!d || ![d.n, d.me, d.foe].every(Number.isInteger) || !Number.isInteger(d.match) || !Array.isArray(d.places) || !d.places.every(p => p && good(p.x) && good(p.z) && good(p.yaw))) return;
        hp = { me: HEALTH, foe: HEALTH }; acts = []; trail.clear(); clearTimeout(patience); mine = his = null; bout = d.match;
        on.round(d.places);
        match.take(d.n, d.me, d.foe);
      });
      hear('hurt', d => {
        if (!d || d.n !== match.round || !good(d.hp) || !name(d.part) || !name(d.weapon) || !harmed(d.weapon, d.part, 1)) return;
        const who = d.me === true ? 'me' : 'foe';
        if (d.hp >= hp[who]) return;   // a newer one has overtaken it
        hp[who] = d.hp;
        if (d.dead && Array.isArray(d.score) && d.score.every(Number.isInteger)) match.fell(d.score[0], d.score[1], playOf(d.play), d.self === true ? '' : finishOf(d.weapon, d.part));
        on.hurt({ me: d.me === true, hp: d.hp, part: d.part, way: wayOf(d.way), weapon: d.weapon, dead: d.dead === true, self: d.self === true });
      });
      hear('focus', d => {
        if (!d || d.n !== match.round || !Number.isFinite(d.from)) return;
        const now = room.time();
        on.focus({ me: d.me === true, from: Math.max(now - 1, Math.min(now, d.from)) });   // it can only have begun a moment ago
      });
      hear('end', () => match.finish());
    }
    room.on('close', why => { if (friend.on && !room.hosting && why) { fail(why); on.left(); } });
  }
  function fail(why) { turn++; room = null; map = null; fresh(); set(unknown ? 'left' : 'failed', SAID[why] ?? SAID.lost); }
  return friend;
}

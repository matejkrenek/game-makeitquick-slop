// A duel with friends over the internet: the room, what the games say to each other, and who decides. No three.js here, `net` = { createRoom, joinRoom, createTrail } of the engine, so it runs in Node too.
// Everybody moves their own fighter and sees what their own bullets hit. The host alone counts health and points, so all always have the same score
//   const friend = createFriend({ net, match, harm, kit, on }); friend.host(map, points to win, game, arms), game = a key of PEOPLE; friend.join(code); friend.leave();
// Only the host begins: friend.ready(map) of a guest says that they are here and have the map, of the host that it wants to play. Then on.round comes to all of them
//   in every picture: friend.tell(dt, state, states of the bots); friend.at('foe') = where they are now; friend.due('foe') = what they did meanwhile
//   friend.meet(promise of a room, game) = somebody unknown instead of a friend, found by game/find.js. When one of two leaves, or all but the host, the room is over
// Fighters are called as this player sees them: 'me', 'foe', and with more of them the others of OTHERS in match.js, a teammate is 'mate'. In messages everybody has a seat, 0 is the host. Where nobody sits the host moves a bot, and whoever comes later gets such a place in the next round.
// All guests are connected to the host only, who passes on what others should see
// match = createMatch() of match.js, a guest's one follows the host. harm(weapon, part, share) = how much a hit takes, kit(id) = what this player or a bot of this game wears, null = not known yet
// arms = what the next round is fought with, see arms.js. The host draws it and says it right after a round began, so that all have the weapon ready when the next one does
// names() = what this player is called and what the teams of an own room are at first, see ui/names.js. The host says to all how everybody and both teams are called. Teams change in a match too, then with the next round: people keep what they did, points stay with the team
// access() = who may come to an own room: 'public' = whoever searches finds it, also in the middle of a match, 'friends' = only with the code, 'private' = nobody else. friend.opens() when it changes
// on = { change(), left(), game(game), map(id), arms(), kit(kit, id), round(places), hurt({ who, by, hp, part, way, weapon, dead, self, goesOn }), chip(bite), glass(bite), blast({ at, normal, id, by }), focus({ who, from }), skip() }
// Focus slows the time of all. The host alone says when one begins, `from` = that moment on the clock of the room, lasts = s in which another one cannot
import { STUNTS } from '../engine/3d/stunts.js';
import { WALLRUNS } from '../engine/3d/wallrun.js';
import { PLAIN, finishOf, playOf } from '../arena/combo.js';
import { FIGHTERS } from '../range/fighters.js';
import { STRIKES } from '../arena/strikes.js';
import { BLASTS } from '../arena/waves.js';
import { OWN, armsOf } from './arms.js';
import { FIRST_TO, OTHERS, SIDES } from './match.js';
import { tr } from '../lang/index.js';
import { TEAMS, cleaned } from '../ui/names.js';
import { goodLook } from './wardrobe.js';
import { RELAY } from './relay.js';
import { AREAS } from '../weapons/finishes.js';

export const GAME = { game: 'makeitquick', version: 60 };   // raise the version whenever messages change, only the same ones meet
export const ZOMBIES = 'zombies';   // `game` in the data of a room of arena/party.js, a code says by it what is played there
export const CODE = 6;   // letters of the code that brings a friend
export const PAGE = 'https://matejkrenek.github.io/game-makeitquick-slop/';   // where the game may connect players, an artifact may not
const FAR = 500, PATIENCE = 15;   // m, s the host of more than two waits for friends who are here but not ready
const STRANGER = 45;       // s a host who wants to begin waits for somebody unknown
export const FREE = { 2: 'duel', 3: 'trio', 4: 'four', 5: 'five' };   // everybody against everybody by the number of players
export const PEOPLE = { duel: 2, trio: 3, four: 4, five: 5, teams: 4 }, EVERY = { duel: 1 / 120, trio: 1 / 60, four: 1 / 50, five: 1 / 40, teams: 1 / 60 };   // seats, least s between two states: the host sends those of everybody to everybody
const FIRST = { duel: [1], trio: [1, 2], four: [1, 2, 3], five: [1, 2, 3, 4], teams: [2, 1, 3] };   // who comes gets the first free one. In teams 0 and 2 are together, so the first friend plays with the host
const IDS = { ...Object.fromEntries(Object.entries(FREE).map(([n, game]) => [game, SIDES.slice(0, n)])), teams: ['me', 'foe', 'rival', 'mate'] };   // the order in which places are given, as in fighters() of view.js
export const ACTS = ['fire', 'reload', 'unload', 'inspect', ...Object.keys(STRIKES), ...Object.keys(STUNTS), ...Object.keys(WALLRUNS)], NUMBERS = ['x', 'y', 'z', 'yaw', 'pitch', 'vx', 'vy', 'vz', 'leaning', 'axis', 'spin'], FLAGS = ['crouching', 'sliding', 'dodging', 'air', 'aim', 'beam', 'run', 'ready', 'vaulting', 'walling', 'thrown', 'falls', 'onBack', 'lying'];
export const searched = game => game === 'duel' ? GAME.game : GAME.game + game;   // how findRoom of the engine knows a game of PEOPLE or of HORDES in game/find.js
export const spoken = code => { const c = code.toUpperCase(); return `${c.slice(0, CODE / 2)} ${c.slice(CODE / 2)}`; };
const round = v => Math.round(v * 1e4) / 1e4;   // short numbers are quicker on the way
export const SAID = {   // by the codes of the room of the engine
  missing: 'No game has this code. Check it or ask for a new one', full: 'Somebody else already plays there', version: 'One of you has an older game. Both reload the page',
  blocked: 'Your networks do not let you connect. Try another one', server: 'The server that connects players does not answer', page: 'This page may not connect players. The game can here:',
  private: 'Nobody else may come into this game', closed: 'Your friend has left', lost: 'The connection is lost', absent: 'Your opponent did not come'
};
const GONE = { closed: 'The others have left' };   // more than two who do not know each other

// What comes from another browser may be anything, null = it is not what it should be
export const good = v => Number.isFinite(v) && Math.abs(v) < FAR, name = v => typeof v === 'string' && v.length < 40;
export function stateOf(d) {
  if (!d || !NUMBERS.every(k => good(d[k]))) return null;
  const s = {};
  for (const k of NUMBERS) s[k] = d[k];
  for (const k of FLAGS) s[k] = d[k] === true;
  s.zoom = Number.isInteger(d.zoom) && d.zoom > 0 && d.zoom < 10 ? d.zoom : 0;   // which magnification of a scope
  s.climb = typeof d.climb === 'string' && /^\d{1,5}$/.test(d.climb) ? d.climb : '';   // which way up onto something high, see 3d/climb.js of the engine
  return s;
}
// The same on its way there: t = when it was so, n = in which round
export function packState(state, t, n = 0) {
  const d = { t: round(t), n };
  for (const k of NUMBERS) d[k] = round(state[k]);
  for (const k of FLAGS) if (state[k]) d[k] = true;
  if (state.zoom) d.zoom = state.zoom;
  if (state.climb) d.climb = state.climb;
  return d;
}
export function biteOf(d) {
  if (!d || ![d.p, d.n].every(l => Array.isArray(l) && l.length === 3 && l.every(good)) || ![d.r, d.k].every(v => good(v) && v >= 0) || d.r > 0.3 || d.k > 3 || !Number.isInteger(d.s) || !name(d.on)) return null;
  return { p: d.p, n: d.n, r: d.r, k: d.k, s: d.s, on: d.on };
}
// A pane of glass that broke, see 3d/panes.js of the engine
export function shardsOf(d) {
  if (!d || ![d.p, d.w].every(l => Array.isArray(l) && l.length === 3 && l.every(good)) || !Number.isInteger(d.i) || d.i < 0 || !good(d.k) || d.k < 0 || d.k > 20 || Math.hypot(...d.w) > 2) return null;
  return { i: d.i, p: d.p, w: d.w, k: d.k, ...d.c === 1 && { c: 1 } };   // c = only a hole with cracks around it
}
// A grenade that went off, see range/blast.js. id = of its weapon, by = the seat of who shot it
export function blastFrom(d) {
  if (!d || ![d.at, d.normal].every(l => Array.isArray(l) && l.length === 3 && l.every(good)) || !Object.hasOwn(BLASTS, d.id) || !Number.isInteger(d.by) || d.by < 0 || d.by > 9) return null;
  return { at: d.at, normal: d.normal, id: d.id, by: d.by };
}
export function kitOf(d) {
  if (!d || ![d.held, d.gloves].every(name) || !Array.isArray(d.weapons)) return null;
  const thing = v => name(v) ? v : null, weapons = d.weapons.slice(0, 2).filter(w => w && name(w.id)).map(w => ({ id: w.id, sight: thing(w.sight), muzzle: thing(w.muzzle), grip: thing(w.grip), rail: thing(w.rail), finish: Object.fromEntries(Object.keys(AREAS).map(area => [area, thing(w.finish?.[area])])) }));
  return new Set(weapons.map(w => w.id)).size === weapons.length && weapons.length ? { held: d.held, gloves: d.gloves, look: goodLook(d.look), weapons } : null;
}
const goal = v => Number.isInteger(v) && v > 0 && v < 1e5 ? v : FIRST_TO;
export const wayOf = d => Array.isArray(d) && d.length === 3 && d.every(good) ? d : [0, 0, -1];

// The same text about somebody the player does not know, one = there is only one of them
export const strangers = (text, one) => one ? text.replace(/friend/g, 'opponent') : text.replace(/your friends?/g, 'the others').replace(/Your friends?/g, 'The others').replace(/friend/g, 'player');
export function createFriend({ net, match, harm, kit, on, lasts = 1.5, names = () => ({ me: '', mine: TEAMS[0], theirs: TEAMS[1] }), access = () => 'public' }) {
  let room = null, turn = 0, status = '', text = '', map = null, to = FIRST_TO, arms = OWN, game = 'duel', wait = 0, look = 0, slowed = -Infinity, patience = null;
  let seat = 0, bout = 0, goes = false;   // of this player; which match it is, so that late damage of walls does not come into the next one; the host is in the middle of one
  let men = [], hp = [], seen = [], worn = [], wishes = new Set(), told = new Set();   // by seats: whether a player moves them, health, { trail, acts }, what was said about clothes; who has seen enough of a replay, who knows that all the others have
  let called = [], titles = [...TEAMS], pings = [], asked = false, tired = 0;   // by seats: names of players and how far they are in s; names of the two sides; this player goes to the other team with the next round; s to the next pings
  let mine = null;                        // the map on which this player waits for the beginning
  const guests = new Map();               // for the host: id in the room to { seat, ready: map or null, plays, greeted }
  let hostReady = false;                  // for a guest
  let unknown = false;                    // the other one is not a friend
  let own = '', shut = false;             // the code of a room that was found, if the host wants friends in it; nobody else may come
  const say = text => unknown ? strangers(text, game === 'duel') : text;
  const set = (s, t) => { status = s; text = say(t); on.change(); };
  const people = () => PEOPLE[game], seats = () => Array.from({ length: people() }, (_, i) => i), sideOf = n => game === 'teams' ? n % 2 : n, sides = () => [...new Set(seats().map(sideOf))];
  // Seats and sides as this player calls them, and back
  const localOf = n => {
    if (n === seat) return 'me';
    if (game === 'teams' && sideOf(n) === sideOf(seat)) return 'mate';
    return OTHERS[seats().filter(o => sideOf(o) !== sideOf(seat)).indexOf(n)];
  };
  const seatOf = id => seats().find(n => localOf(n) === id), localSide = side => side === sideOf(seat) ? 'me' : OTHERS[sides().filter(o => o !== sideOf(seat)).indexOf(side)];
  const scores = () => sides().map(side => match[localSide(side)]), scored = list => Object.fromEntries(sides().map((side, i) => [localSide(side), list[i]]));
  const calm = () => { hp = seats().map(n => FIGHTERS[men[n] === false ? 'bot' : 'player'].health); wishes = new Set(); told = new Set(); slowed = -Infinity; for (const n of seats()) { seen[n] ??= { trail: net.createTrail({ angles: ['yaw', 'axis', 'spin'] }), acts: [] }; seen[n].trail.clear(); seen[n].acts = []; } };
  const fresh = () => { mine = null; shut = false; hostReady = goes = false; asked = false; seat = 0; worn = []; called = []; pings = []; guests.clear(); clearTimeout(patience); calm(); seated(); };
  const harmed = (weapon, part, share) => { try { const h = harm(weapon, part, share); return h > 0 && Number.isFinite(h) ? h : 0; } catch { return 0; } };
  const inside = n => Number.isInteger(n) && n >= 0 && n < people();
  // Which seats have players in them. Everybody is there from the beginning, in a match only who came into a round of it
  function seated() { if (room && !room.hosting) return; men = seats().map(() => false); men[0] = true; for (const g of guests.values()) men[g.seat] = goes ? g.plays : true; }
  // The host to those who play, but not back to who said it
  const cast = (type, data, how, but = null) => { for (const [id, g] of guests) if (g.plays && id !== but) room.send(type, data, { ...how, to: id }); };
  const said = (type, data, how) => { if (room.hosting) cast(type, data, how); else room.send(type, data, how); };
  const crewOf = g => ({ you: g.seat, men, goes, called, titles, shut });
  const crew = () => { seated(); called = seats().map(() => ''); called[0] = cleaned(names().me); for (const g of guests.values()) called[g.seat] = g.name; for (const [id, g] of guests) room.send('crew', crewOf(g), { to: id }); };
  // Clothes of everybody this game moves, when they are other than before
  function sayKits() {
    for (const n of seats()) {
      if (!room) return;
      if (n !== seat && (!room.hosting || men[n])) continue;
      const now = kit(localOf(n)), more = n === seat ? { name: cleaned(names().me) } : {}, s = JSON.stringify([now, more]);
      if (now && s !== worn[n]) { worn[n] = s; room.send('kit', { seat: n, ...now, ...more }); }
    }
  }
  // The host to the others, what a guest wears
  const wears = (id, g) => { for (const o of guests.keys()) if (o !== id) room.send('kit', { seat: g.seat, ...g.kit }, { to: o }); };
  // Teams of two: who has the seat `n` goes to the other side and somebody from there comes instead, a bot sooner than a player. The host always has the seat 0, so another one of the others becomes the teammate: each friend, then a bot
  // In a match it waits for the next round, asked once more it is called off
  function trade(n) {
    if (!room?.hosting || game !== 'teams' || !guests.size) return;
    if (!goes) { swap(n); return; }
    if (n === 0) asked = !asked; else for (const g of guests.values()) if (g.seat === n) g.asks = g.asks === undefined ? sideOf(n) : undefined;
    on.change();
  }
  // Everybody who asked for it, but not who is there already because another one changed places with them
  function traded() {
    for (const g of guests.values()) { const from = g.asks; g.asks = undefined; if (from === sideOf(g.seat)) swap(g.seat); }
    if (asked) { asked = false; if (guests.size) swap(0); }
  }
  function swap(n) {
    const all = [...guests.values()], sits = s => all.find(g => g.seat === s), empty = [1, 3].find(s => !sits(s));
    let from = 2, to = 2;
    if (n === 0) { const next = [...all, ...all.length < people() - 1 ? [undefined] : []], one = next[(next.indexOf(sits(2)) + 1) % next.length]; to = one ? one.seat : empty; } else if (n === 2) to = empty ?? 1; else from = n;
    // For all the others it is the host who went over, so the names and points of the teams do
    if (n === 0) { titles.reverse(); [match.me, match.foe] = [match.foe, match.me]; [match.kills.me, match.kills.foe] = [match.kills.foe, match.kills.me]; }
    const a = sits(from), b = sits(to), { men: did } = match, x = localOf(from), y = localOf(to);
    [did[x], did[y]] = [did[y], did[x]];
    if (a) a.seat = to;
    if (b) b.seat = from;
    crew(); on.change();
    worn = []; sayKits();   // the clothes go by seats
    for (const [id, g] of guests) if (g.kit) { wears(id, g); on.kit(g.kit, localOf(g.seat)); }
  }
  // For the host: the player on the seat `n` calls a side something else
  function entitle(n, side, text) {
    if (side !== 0 && side !== 1 || game !== 'teams') return;
    if (sideOf(n) !== side && [0, ...[...guests.values()].map(g => g.seat)].some(o => sideOf(o) === side)) return;
    titles[side] = cleaned(text) || TEAMS[side];
    crew(); on.change();
  }
  // Who may come into the room of this host
  function opens() {
    if (!room?.hosting) return;
    const who = access(), now = room;
    now.locked = shut = who === 'private';
    now.offer?.(who === 'public' ? unknown ? {} : { game: searched(game), max: people() } : null);
    if (unknown && who === 'friends' && !own) { own = ' '; now.invite({ game: GAME.game, letters: CODE }).then(code => { if (room === now) { own = code; on.change(); } }, e => { console.error(e); if (room === now) own = ''; }); }
  }
  const codeNow = () => !room || shut ? '' : !unknown ? room.code : access() === 'friends' && room.hosting ? own.trim() : '';
  const reason = code => unknown && game !== 'duel' && GONE[code] || SAID[code];
  const here = () => { const n = guests.size, ready = [...guests.values()].filter(g => g.ready !== null).length; return game === 'duel' ? say('Your friend is here') : goes ? 'The match goes on' : tr(say(n === 1 ? 'A friend is here' : '{0} friends are here'), n) + (ready ? ready === n ? tr(', ready') : tr(', {0} ready', ready) : n < people() - 1 ? tr(', bots take the other places') : ''); };

  const inGame = () => game === 'duel' ? 'Your friend is here' : unknown ? 'You are in a game with others' : 'You are in the game of your friend';
  const invited = () => unknown ? 'Somebody else may come' : shut ? 'Nobody else may come into this game' : game === 'duel' ? 'Tell this code to your friend and wait here' : 'Tell this code to your friends, bots take the other places';

  const friend = {
    get on() { return !!status; },
    get status() { return status; },   // '' = no friend, making, waiting = somebody may come by the code, joining, here, failed, left = there is nobody unknown any more, page = this page may not
    get text() { return text; },
    get unknown() { return unknown; },
    say,   // a sentence about the friend, right for somebody unknown too
    get code() { return status === 'waiting' || status === 'here' && !!room?.hosting && guests.size < people() - 1 ? spoken(codeNow()).trim() : ''; },   // as it is told to the friend
    get invite() { return status === 'here' || status === 'waiting' ? spoken(codeNow()).trim() : ''; },   // the same for everybody in the room, also when it is full
    get full() { return room?.hosting ? guests.size >= people() - 1 : men.every(Boolean); },
    opens() { opens(); if (room?.hosting) { crew(); if (status === 'waiting') set('waiting', invited()); else on.change(); } },
    get hosting() { return !!room?.hosting; },
    get guest() { return status === 'joining' || !!room && !room.hosting; },
    get game() { return game; },
    get goes() { return goes; },       // a match goes on, who is ready now comes in its next round
    get map() { return friend.guest ? map : null; },   // the one of the host, null = this player chooses
    get to() { return friend.guest ? to : null; },     // points that win, of the host too
    get arms() { return friend.guest ? arms : null; },   // what the next round is fought with, of the host too
    late: (id = 'foe') => seen[seatOf(id)].trail.delay,   // s they are shown late, as little as the connection allows
    get ping() { return room?.hosting ? Math.max(0, ...[...room.players.values()].filter(p => p !== room.me).map(p => p.ping ?? 0)) : room?.players.get('host')?.ping ?? 0; },
    health: id => hp[seatOf(id)] ?? 0,   // as the host counts it
    human: id => !!men[seatOf(id)],      // whether a player moves them, false = a bot of the host
    taken: id => !!room?.hosting && [...guests.values()].some(g => g.seat === seatOf(id)),   // for the host: a guest has this place, or gets it in the next round
    get trades() { return game === 'teams' && status === 'here' && (!room?.hosting || !!guests.size); },   // whether players may change the teams, in a match it happens with the next round
    get asked() { return goes && asked; },   // this player goes over with the next round
    // How a player is called, '' = a bot or somebody without a name. How a side is, 'me' = the own one
    nameOf: id => { const n = seatOf(id); return men[n] && called[n] || ''; },
    teamOf: side => titles[side === 'me' ? sideOf(seat) : 1 - sideOf(seat)],
    // Everybody names the own team, the other one only while nobody but bots is there
    titles: side => side === 'me' || !(room?.hosting ? [...guests.values()].map(g => g.seat) : seats().filter(n => men[n])).some(n => sideOf(n) !== sideOf(seat)),
    title(side, text) { if (!room || status === 'failed' || game !== 'teams') return; const n = side === 'me' ? sideOf(seat) : 1 - sideOf(seat); if (room.hosting) entitle(0, n, text); else room.send('title', { side: n, text: cleaned(text) }); },
    // The player has another name now
    renamed() { if (!room) return; if (room.hosting) { crew(); on.change(); } else sayKits(); },
    // s to the host and back, null = a bot, 0 = the host
    pingOf(id) { const n = seatOf(id); if (!men[n]) return null; if (n === 0) return 0; return room?.hosting ? room.players.get([...guests].find(([, g]) => g.seat === n)?.[0])?.ping ?? 0 : n === seat ? friend.ping : pings[n] ?? 0; },
    // This player goes to the other team
    trade() { if (!friend.trades) return; if (room.hosting) trade(0); else { if (goes) { asked = !asked; on.change(); } room.send('trade', goes ? match.round : 0); } },
    mine: id => id === 'me' || !!room?.hosting && !men[seatOf(id)],   // whether this game moves them and says what they hit
    host(id, points = FIRST_TO, kind = 'duel', weapons = OWN) { map = id; to = points; arms = weapons; return open('making', 'Getting a code…', () => net.createRoom({ ...GAME, relay: RELAY, max: kind === 'teams' ? PEOPLE.teams : PEOPLE.five, letters: CODE, data: { map: id, to, arms, game: kind } }), kind); },
    join(code) { return open('joining', 'Joining your friend…', () => typeof code === 'string' ? net.joinRoom(code, { ...GAME, relay: RELAY }) : code); },   // or a room, or a promise of one
    meet(found, kind = 'duel') { return open('joining', 'Joining your friend…', () => found, kind, true); },
    leave() { turn++; const r = room; room = null; map = null; if (r) r.leave(); fresh(); status = text = ''; unknown = false; on.change(); },
    // Everybody against everybody with another number of players: how many are here already may play, and nobody does yet. The code stays
    fits: n => !goes && !unknown && guests.size < n,
    play(kind) {
      if (kind === game || game === 'teams' || kind === 'teams' || !friend.fits(PEOPLE[kind])) return;
      game = kind;
      if (!room?.hosting) return;
      room.data.game = game; calm(); opens();
      [...guests.values()].forEach((g, i) => { g.seat = FIRST[game][i]; g.ready = null; });   // nobody sits beyond the last seat
      room.send('game', game); crew();
      worn = []; sayKits();
      for (const [id, g] of guests) if (g.kit) { wears(id, g); on.kit(g.kit, localOf(g.seat)); }
      if (guests.size) set('here', here()); else set('waiting', invited());
    },
    // The host plays on another map or to other points
    pick(id, points = to) {
      if (!room?.hosting) return;
      if (points !== to) { to = room.data.to = points; room.send('to', to); }
      if (id !== map) { map = room.data.map = id; for (const g of guests.values()) g.ready = null; room.send('map', id); }
    },
    // The host drew this for the next round. Between matches everybody has to get ready with it once more
    arm(weapons) {
      if (!room?.hosting || weapons.rule === arms.rule && weapons.weapon === arms.weapon) return;
      arms = room.data.arms = weapons;
      if (!goes) for (const g of guests.values()) g.ready = null;
      room.send('arms', arms);
    },
    // This player is ready for a round on the map `id`, null = not any more. A guest is as soon as the map is there and comes in when the host begins. The host waits for all of them, who takes too long is replaced by a bot until the next round
    ready(id) {
      if (!room) return;
      mine = id; sayKits(); room.send('ready', id);
      clearTimeout(patience);
      if (unknown && id !== null && !goes && game === 'duel' && room.hosting) { patience = setTimeout(over, STRANGER * 1000, 'absent'); patience.unref?.(); }
      if (!room.hosting) return;
      if (!begin() && id !== null && game !== 'duel') { patience = setTimeout(() => begin(true), PATIENCE * 1000); patience.unref?.(); }
    },
    get offers() { return mine; },   // the map this player is ready for
    // Whether another player is ready. A guest knows it only of the host
    readyOf(id) { const n = seatOf(id); return room?.hosting ? [...guests.values()].some(g => g.seat === n && g.ready !== null) : n === 0 && hostReady; },
    get waits() { return room?.hosting ? [...guests.values()].some(g => g.ready !== null) : hostReady; },
    // For the host: a round begins. places = in the order of IDS
    round(places) {
      if (match.round === 1) bout++;
      goes = true;
      for (const g of guests.values()) if (g.ready === map) { if (!g.plays) match.men[localOf(g.seat)] = { points: 0, kills: 0, deaths: 0 }; g.plays = true; g.ready = null; }   // who comes later does not get what the bot did
      traded(); calm(); crew(); text = here();
      const bySeat = seats().map(n => places[IDS[game].indexOf(localOf(n))]);
      cast('round', { n: match.round, match: bout, score: scores(), places: bySeat, kills: sides().map(side => match.kills[localSide(side)]), men: seats().map(n => { const m = match.men[localOf(n)]; return [m.points, m.kills, m.deaths]; }) });
    },
    end() {
      mine = null; goes = asked = false; for (const g of guests.values()) g.asks = undefined;
      if (!room?.hosting) return;
      cast('end');
      for (const g of guests.values()) g.plays = false;
      crew(); if (status === 'here') set(guests.size || game === 'duel' ? 'here' : 'waiting', guests.size ? here() : invited());
    },
    // For the host: nobody of the players stands any more, so nobody has to watch the bots
    over() { if (!room?.hosting) return; cast('over', { n: match.round }); match.leave(); },
    // What this player and the bots wear, when it is something else than before. tell() does it too
    clothe(dt) { if (room && status === 'here' && (look -= dt) <= 0) { look = 0.2; sayKits(); } },
    // Where this player is, null = lies there, and for the host its bots: { foe: state }. As often as it is worth it
    tell(dt, state, bots = {}) {
      if (!room || status !== 'here') return;
      friend.clothe(dt);
      if ((wait -= dt) > 0) return;
      wait = Math.max(0, wait + EVERY[game]);
      if (state) if (room.hosting) cast('at0', packed(state), { fast: true }); else room.send('me', packed(state), { fast: true });
      if (room.hosting && (tired -= EVERY[game]) <= 0) { tired = 1; cast('pings', seats().map(n => friend.pingOf(localOf(n)) ?? 0), { fast: true }); }
      if (room.hosting) for (const id in bots) cast('at' + seatOf(id), packed(bots[id]), { fast: true });
    },
    // seed = the number that says how a push looked, see range/shove.js, or how and where a roll or a flip went, see 3d/stunts.js of the engine. id = who did it, one of those this game moves
    did(what, weapon, seed, id = 'me') { if (room && status === 'here' && match.phase !== 'idle' && match.phase !== 'done') said('act', { t: room.time(), n: match.round, seat: seatOf(id), what, weapon, seed }, { urgent: true }); },
    // A bullet of this player or of a bot broke something of the map, bite = see 3d/crumble.js of the engine
    chip(bite) { if (room && status === 'here') said('chip', { match: bout, ...bite }); },
    // A grenade of this player or of a bot of the host went off, the others only see it: whom it hurt says claim()
    blast(d, id = 'me') { if (room && status === 'here') said('blast', { match: bout, ...d, by: seatOf(id) }, { urgent: true }); },
    // The same for a pane of glass
    glass(bite) { if (room && status === 'here') said('glass', { match: bout, ...bite }, { urgent: true }); },
    get now() { return room ? room.time() : null; },   // s, the same moment for all
    // This player spends Focus. It begins when on.focus() says so
    slow() { if (!room || status !== 'here' && !goes) return; if (room.hosting) focus(0); else room.send('slow', { n: match.round }, { urgent: true }); },
    at: (id = 'foe') => room && seen[seatOf(id)].trail.at(room.time()),
    due(id = 'foe') { const one = seen[seatOf(id)], now = room ? room.time() - one.trail.delay : 0, list = one.acts.filter(a => a.t <= now); if (list.length) one.acts = one.acts.filter(a => a.t > now); return list; },
    // This player has seen enough of the end of the round, film.js
    skip() { if (!room) return; if (room.hosting) { wishes.add(0); settle(); } else room.send('skip', { n: match.round }); },
    // A bullet or a strike of `by` hit `who`, weapon = its id, play = the combo it came from. share = how much of its speed is left
    claim(part, weapon, share, way, play = PLAIN, { who = 'foe', by = 'me' } = {}) { if (!room) return; if (room.hosting) strike(seatOf(who), seatOf(by), part, weapon, share, way, play); else room.send('hit', { n: match.round, who: seatOf(who), part, weapon, share, way, play }, { urgent: true }); },
    // A bullet of this player hit this player
    own(part, weapon, share, way) { friend.claim(part, weapon, share, way, PLAIN, { who: 'me' }); }
  };
  const packed = state => packState(state, room.time(), match.round);

  async function open(as, words, make, kind = null, stranger = false) {
    const now = ++turn, old = room;
    room = null; old?.leave();   // whoever got a code and then writes the one of a friend
    if (kind) game = kind;
    unknown = stranger;
    { const { mine: own, theirs } = names(); titles = [own, theirs]; }
    fresh(); own = '';
    set(as, words);
    let made;
    try { made = await make(); } catch (e) {
      if (now !== turn) return;
      const code = SAID[e.code] ? e.code : 'server';
      if (!SAID[e.code]) console.error(e);
      map = null;
      return set(code === 'page' ? 'page' : unknown ? 'left' : 'failed', reason(code));
    }
    if (now !== turn) return made.leave();
    if (made.closed) { map = null; return set(unknown ? 'left' : 'failed', reason('closed')); }
    if (made.data?.game === ZOMBIES) { friend.leave(); on.other?.(made); return; }
    room = made;
    // Somebody unknown is already there, a friend comes later
    if (room.hosting && unknown) { listen(room); ({ map, to } = room.data); arms = armsOf(room.data.arms); for (const p of room.players.values()) if (p !== room.me) came(p); if (!guests.size) set('waiting', invited()); opens(); return; }
    if (room.hosting) { listen(room); opens(); set('waiting', invited()); return; }
    if (!unknown || PEOPLE[room.data?.game]) game = PEOPLE[room.data?.game] ? room.data.game : 'duel';
    fresh();
    seat = FIRST[game][0]; men = seats().map(n => n === 0 || n === seat);   // until the host says it
    listen(room);
    map = name(room.data?.map) ? room.data.map : null; to = goal(room.data?.to); arms = armsOf(room.data?.arms);
    on.game?.(game); on.map(map); on.arms?.(); sayKits();
    if (now !== turn) return;   // there was no place
    set('here', inGame());
  }
  // true = it has begun. late = without those who are not ready
  function begin(late = false) {
    if (!room?.hosting || goes || mine === null || mine !== map || game === 'duel' && !guests.size) return false;
    if (!late && [...guests.values()].some(g => g.ready !== map)) return false;
    mine = null;
    clearTimeout(patience);
    on.change();
    match.start();
    return true;
  }
  // Only the host comes here, who and by = seats
  function strike(who, by, part, weapon, share, way, play = PLAIN) {
    if (match.phase !== 'fight' || !(hp[who] > 0)) return;
    const self = who === by, h = harmed(weapon, part, Math.max(0, Math.min(1, share)));
    if (!h || !self && sideOf(who) === sideOf(by)) return;
    hp[who] = Math.max(0, hp[who] - h);
    const dead = hp[who] === 0, goesOn = new Set(seats().filter(n => hp[n] > 0).map(sideOf)).size > 1;
    const wins = self ? game === 'duel' ? 1 - who : null : by, finish = self ? '' : finishOf(weapon, part);   // an own bullet pays only in a duel of two
    if (self) play = PLAIN;
    if (dead) match.won(wins === null ? null : localSide(sideOf(wins)), play, finish, goesOn, wins === null ? null : localOf(wins), localOf(who));
    cast('hurt', { n: match.round, who, by, hp: hp[who], part, way, weapon, dead, ...dead && { score: scores(), wins, goesOn, play } }, { urgent: true });
    on.hurt({ who: localOf(who), by: localOf(by), hp: hp[who], part, way, weapon, dead, self, goesOn });
  }
  // Only the host comes here, who = the seat that spends it
  function focus(who) {
    const from = room.time();
    if (match.phase !== 'fight' || from < slowed) return;
    slowed = from + lasts;
    cast('focus', { n: match.round, who, from }, { urgent: true });
    on.focus({ who: localOf(who), from });
  }
  // Only the host comes here: everybody is told once all the others want to skip it
  function settle() {
    const all = [[null, 0], ...[...guests].filter(([, g]) => g.plays).map(([id, g]) => [id, g.seat])];
    if (!wishes.size) return;
    for (const [id, n] of all) if (!told.has(n) && all.every(([, o]) => o === n || wishes.has(o))) { told.add(n); if (id === null) on.skip?.(); else room.send('skip', { n: match.round }, { to: id }); }
  }

  // Somebody is in the room of this host
  function came(p) {
    if (game === 'duel' && (!guests.size || guests.has(p?.id))) fresh();
    const taken = [...guests.values()].map(g => g.seat), free = FIRST[game].find(n => !taken.includes(n));
    if (free === undefined) return;   // the room itself may have more places, see play(). Who has none is told when they speak
    guests.set(p?.id, { seat: free, ready: null, plays: false, greeted: false, kit: null, name: '', asks: undefined });
    crew(); worn = []; sayKits(); set('here', here());
  }
  // Nothing more comes of this room
  function over(why) { const old = room; fail(why); old?.leave(); on.left(); }

  function listen(room) {
    const since = turn, live = () => !!status && turn === since;   // not a room that was left
    // from = the seat of who said it, of a guest who plays or null
    const hear = (type, fn) => room.on(type, (d, p) => { if (live()) fn(d, room.hosting ? guests.get(p?.id) : null, p?.id); });
    const arrived = (n, d) => { const s = stateOf(d); if (!s || d.n !== match.round || !Number.isFinite(d.t)) return null; seen[n].trail.add(d.t, s, room.time()); return s; };
    const act = (n, d) => {
      if (!d || d.n !== match.round || !Number.isFinite(d.t) || !ACTS.includes(d.what) || !name(d.weapon) || !inside(n) || n === seat || seen[n].acts.length >= 50) return null;
      const one = { t: d.t, what: d.what, weapon: d.weapon, ...Number.isFinite(d.seed) && { seed: d.seed } };
      seen[n].acts.push(one); seen[n].acts.sort((a, b) => a.t - b.t);   // an urgent one may overtake another
      return one;
    };
    for (const [type, of, how] of [['chip', biteOf], ['glass', shardsOf, { urgent: true }], ['blast', blastFrom, { urgent: true }]]) hear(type, (d, g, id) => {
      const b = d?.match === bout && (!g || g.plays) && of(d);
      if (!b) return;
      if (room.hosting) cast(type, { match: bout, ...b }, how, id);
      on[type]?.(type === 'blast' ? { ...b, by: inside(b.by) ? localOf(b.by) : 'foe' } : b);
    });
    if (room.hosting) {
      hear('me', (d, g, id) => { const s = g?.plays && arrived(g.seat, d); if (s) cast('at' + g.seat, { t: d.t, n: d.n, ...s }, { fast: true }, id); });
      hear('act', (d, g, id) => { const one = g?.plays && act(g.seat, d); if (one) cast('act', { n: d.n, seat: g.seat, ...one }, { urgent: true }, id); });
      hear('skip', (d, g) => { if (g?.plays && d && d.n === match.round) { wishes.add(g.seat); settle(); } });
      hear('kit', (d, g, id) => {
        if (!g) { room.send('full', null, { to: id }); return; }
        const k = kitOf(d);
        // Now the guest surely listens, what was said at the door may be lost
        if (!g.greeted) { g.greeted = true; worn = []; sayKits(); room.send('crew', crewOf(g), { to: id }); for (const [o, other] of guests) if (o !== id && other.kit) room.send('kit', { seat: other.seat, ...other.kit }, { to: id }); }
        if (!k) return;
        g.kit = k;
        if (g.name !== cleaned(d.name)) { g.name = cleaned(d.name); crew(); on.change(); }
        wears(id, g);
        on.kit(k, localOf(g.seat));
      });
      hear('ready', (id, g) => { if (!g) return; g.ready = name(id) ? id : null; if (game !== 'duel') text = here(); if (!begin()) on.change(); });
      hear('hit', (d, g) => { if (g?.plays && d && d.n === match.round && inside(d.who) && name(d.part) && name(d.weapon) && good(d.share)) strike(d.who, g.seat, d.part, d.weapon, d.share, wayOf(d.way), playOf(d.play)); });
      hear('trade', (d, g) => { if (g && (!goes ? !d : !g.plays || d === match.round)) trade(g.seat); });   // not what was asked for in a round before
      hear('title', (d, g) => { if (g && d) entitle(g.seat, d.side, d.text); });
      hear('slow', (d, g) => { if (g?.plays && d && d.n === match.round) focus(g.seat); });
      room.on('join', p => { if (live()) came(p); });
      room.on('leave', p => {
        if (!live() || !guests.has(p?.id)) return;
        const { seat: n } = guests.get(p.id);
        guests.delete(p.id); worn[n] = null; wishes.delete(n); told.delete(n);
        if (game === 'duel') { fresh(); opens(); set('waiting', unknown ? 'Your opponent has left, somebody else may come' : 'Your friend has left. The code still works'); on.left(); return; }
        crew();   // from now on a bot has the place, where the friend stood
        if (guests.size) set('here', here()); else if (unknown) set(goes ? 'here' : 'waiting', goes ? 'The others have left, bots play on' : 'The others have left, somebody else may come'); else set(goes ? 'here' : 'waiting', 'Your friends have left. The code still works');
        if (match.phase === 'replay') settle();
        begin();
      });
    } else {
      for (let n = 0; n < Math.max(...Object.values(PEOPLE)); n++) hear('at' + n, d => { if (n !== seat && inside(n)) arrived(n, d); });
      hear('game', d => { if (d === game || !Object.values(FREE).includes(d) || game === 'teams') return; game = d; mine = null; hostReady = false; calm(); on.game?.(game); set('here', inGame()); });   // who sits where comes right after it
      hear('full', () => over('full'));
      hear('act', d => { act(d?.seat, d); });
      hear('skip', d => { if (d && d.n === match.round) on.skip?.(); });
      hear('kit', d => { const k = kitOf(d); if (k && inside(d.seat) && d.seat !== seat) on.kit(k, localOf(d.seat)); });
      hear('crew', d => { if (!d || !inside(d.you) || !d.you || !Array.isArray(d.men) || d.men.length !== people()) return; seat = d.you; men = d.men.map(v => v === true); called = seats().map(n => cleaned(d.called?.[n])); titles = TEAMS.map((t, i) => cleaned(d.titles?.[i]) || t); goes = d.goes === true; shut = d.shut === true; on.change(); });
      hear('pings', d => { if (Array.isArray(d)) pings = seats().map(n => good(d[n]) && d[n] >= 0 ? d[n] : 0); });
      hear('ready', id => { hostReady = name(id); on.change(); });   // only to be told, the host begins
      hear('map', id => { if (name(id)) { map = id; mine = null; on.map(id); } });
      hear('arms', d => { arms = armsOf(d); if (!goes) mine = null; on.arms?.(); on.change(); });
      hear('to', points => { to = goal(points); on.change(); });
      hear('round', d => {
        if (!d || !Number.isInteger(d.n) || !scoreOf(d.score) || !Number.isInteger(d.match) || !Array.isArray(d.places) || d.places.length !== people() || !d.places.every(p => p && good(p.x) && good(p.z) && good(p.yaw))) return;
        clearTimeout(patience); calm(); mine = null; hostReady = asked = false; goes = true; bout = d.match;
        on.round(IDS[game].map(id => d.places[seatOf(id)]));
        const count = v => Number.isInteger(v) && v >= 0 ? v : 0;
        match.take(d.n, scored(d.score), { ...scoreOf(d.kills) && { kills: scored(d.kills) }, men: Object.fromEntries(seats().map(n => [localOf(n), { points: count(d.men?.[n]?.[0]), kills: count(d.men?.[n]?.[1]), deaths: count(d.men?.[n]?.[2]) }])) });
      });
      hear('hurt', d => {
        if (!d || d.n !== match.round || !inside(d.who) || !inside(d.by) || !good(d.hp) || !name(d.part) || !name(d.weapon) || !harmed(d.weapon, d.part, 1)) return;
        if (d.hp >= hp[d.who]) return;   // a newer one has overtaken it
        hp[d.who] = d.hp;
        const self = d.who === d.by, goesOn = d.goesOn === true, wins = inside(d.wins) ? d.wins : null;
        if (d.dead && scoreOf(d.score)) match.fell(scored(d.score), wins === null ? null : localSide(sideOf(wins)), playOf(d.play), self ? '' : finishOf(d.weapon, d.part), goesOn, wins === null ? null : localOf(wins), localOf(d.who));
        on.hurt({ who: localOf(d.who), by: localOf(d.by), hp: d.hp, part: d.part, way: wayOf(d.way), weapon: d.weapon, dead: d.dead === true, self, goesOn });
      });
      hear('focus', d => {
        if (!d || d.n !== match.round || !inside(d.who) || !Number.isFinite(d.from)) return;
        const now = room.time();
        on.focus({ who: localOf(d.who), from: Math.max(now - 1, Math.min(now, d.from)) });   // it can only have begun a moment ago
      });
      hear('over', d => { if (d && d.n === match.round) match.leave(); });
      hear('end', () => { goes = asked = false; match.finish(); });
    }
    room.on('close', why => { if (live() && !room.hosting && why) { fail(why); on.left(); } });
  }
  const scoreOf = list => Array.isArray(list) && list.length === sides().length && list.every(Number.isInteger);
  function fail(why) { turn++; room = null; map = null; fresh(); set(unknown ? 'left' : 'failed', reason(why) ?? SAID.lost); }
  fresh();
  return friend;
}

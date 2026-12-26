// Duel view: one against one on a map from maps/, alone or with a friend over the internet (friend.js). stage.among('free') = everybody against everybody, as many as the settings say: there are up to three more opponents, `rival`, `third` and `fourth`, and a round goes on until one is left. stage.among('teams') = the player and `mate` against `foe` and `rival`, a round goes on until one side lies there. The opponent looks like the player and can do the same, see opponent.js. Before the first round both stand beside the menu, see lobby.js
import { breath, createBlood, createRoom, createStage3d, createTrail, joinRoom } from 'engine';
import { LOOK } from '../game/look.js';
import { Frustum, Matrix4, Sphere, Vector3 } from 'three';
import { achieve } from '../achievements/own.js';
import { calls } from '../game/find.js';
import { find } from '../game/finding.js';
import { frames } from '../game/frames.js';
import { asking, telemetry } from '../game/telemetry.js';
import { createWitness } from '../achievements/witness.js';
import { FINISH, finishOf, pointsOf } from '../arena/combo.js';
import { STRIKES, toss } from '../arena/strikes.js';
import { BLASTS, WEAPONS, blastId, blastOf, harmOf, pushOf } from '../arena/waves.js';
import { createOwnBody, shootsSelf } from '../game/body.js';
import { createHeat, tensionOf } from '../game/tension.js';
import { createComboing } from '../range/combo.js';
import { away, boom, breaks, caught, heart, bodyOf, scorches } from '../range/blast.js';
import { FOCUS, createFocusing } from '../range/focus.js';
import { KEYS, createShooter } from '../range/shooter.js';
import { carried } from '../range/weapons.js';
import { tr } from '../lang/index.js';
import { faceOf } from '../ui/avatars.js';
import { write } from '../ui/draw.js';
import { TEAMS, names } from '../ui/names.js';
import { overHead, slowed } from '../ui/hud.js';
import { settings } from '../ui/settings.js';
import { collection } from '../collection/own.js';
import { forDuel } from '../collection/rewards.js';
import { createMenu } from '../menu/index.js';
import { NEW_HUD } from '../menu/switch.js';
import { behind, packs, pages, QUIET, screen } from '../ui/menu.js';
import { hudOf } from '../ui/places.js';
import { createWounds } from '../ui/wounds.js';
import { createFlesh } from '../sound/flesh.js';
import { underfoot } from '../sound/grounds.js';
import { createAims } from './aims.js';
import { paintBoard } from './board.js';
import { ARMS, draw, handed } from './arms.js';
import { clear } from './brain.js';
import { disguise } from './disguise.js';
import { createFilm } from './film.js';
import { createFinale } from './finale.js';
import { FREE, PEOPLE, createFriend } from './friend.js';
import { createGround } from './ground.js';
import { createLobby } from './lobby.js';
import { pull } from '../game/pull.js';
import { shownOf } from '../data/shown.js';
import { MAPS } from './maps/list.js';
import { makeMap, surroundOf } from './maps/make.js';
import { OTHERS, READY, createMatch } from './match.js';
import { FIGHTERS } from '../range/fighters.js';
import { BODY, createOpponent } from './opponent.js';
import { seenAs as stateOf } from './seen.js';
import { createSpectate } from './spectate.js';
import { createVeil } from './veil.js';
import { createWatch } from './watch.js';
import { createShowing } from './impacts.js';

const FADE = 0.35, REST = 250, PATIENCE = 3000, LIES = 1.7, SAID = 2.2, CALLS = 4, ALONE = 6;   // s, ms for which the choice of a map has to rest before it is made ready, ms a match waits for the clothes of the opponent, s the player sees who shot them before they watch the other two, s a message stays while the fight goes on, s after which they know again where the others are, s for which friends who all fell watch the bots
const COVER = 500;   // ms, the longest wait for the picture of the map to be over everything

export const screens = () => [
  screen('duel', 'Duel', hudOf([
    ['text', { name: 'Speed', a: 'lt', x: 10, y: 6, w: 90, h: 12, text: '{fps} fps  {ping}', font: 'small', color: '#9aa097', edge: 'none' }],
    ['text', { name: 'Search', a: 'lt', x: 10, y: 18, w: 160, h: 12, text: '{search}', font: 'small', color: '#9aa097', edge: 'none' }],
    ['hud-plate', { a: 'ct', x: 0, y: 7, w: 96, h: 40, over: 'Round {round}', value: 'tally', under: 'first to {goal}', show: 'rounds' }],
    ['hud-standings', { a: 'ct', x: 0, y: 7, w: 204, h: 42, over: 'Round {round}', under: 'first to {goal}', show: 'many' }],
    [NEW_HUD ? 'hud-message' : 'text', { name: 'Message', a: 'ct', x: 0, y: 66, w: 420, h: 24, text: '{message}', font: 'num', align: 0.5 }],
    ['text', { name: 'Detail', a: 'ct', x: 0, y: 90, w: 420, h: 14, text: '{detail}', font: 'text', align: 0.5 }],
    ['hud-brass', { a: 'lb', x: 11, y: -26, w: 90, h: 14 }],
    ['hud-health', { a: 'cb', x: -76, y: -10, w: 92, h: 30, show: 'stands' }],
    ['hud-rounds', { a: 'cb', x: 76, y: -10, w: 92, h: 30, show: 'stands' }],
    ['hud-weapons', { a: 'rb', x: -11, y: -8, w: 130, h: 100, show: 'stands' }],
    ['hud-watched', { a: 'cb', x: 0, y: -10, w: 130, h: 30, show: 'watches' }],
    ['hud-focus', { a: 'cb', x: 0, y: -10, w: 44, h: 30, show: 'stands' }],
    ['hud-combo', { a: 'cc', x: 150, y: 24, w: 120, h: 72 }],
    ['hud-hints', { a: 'cb', x: 0, y: -52, w: 300, h: 14, show: 'stands' }]
  ])),
  ...pages('duel', ['ready', 'friend', 'names', 'away', 'loadout', 'character', 'settings', 'graphics', 'keys', 'controls', 'over', 'films'])
];

// menu() = back to the main menu, or to the screen of it that is given, loadout() and crates() = open them and come back, other(room) = the code was of the zombies, see game/view.js. It begins on the map from the settings and follows them while its first screen is open: only the map is changed, fighters and weapons stay
export function createDuelStage(host, { menu, loadout, crates, music, other: elsewhere = () => {} }) {
  const heat = createHeat(8);
  let met = 0;   // s for which the music still remembers that the player saw him
  const shooter = createShooter({ room: 'arena', fighter: 'player' }), wounds = createWounds(shooter), veil = createVeil(), places = new Map();
  let film = null, finale = null, lobby = null, gone = false;   // the end of a round once more, the end of the match, the friend left after it
  let place = null, foe = null, blood = null, flesh = null, ground = null, changing = null, wanted = null, soon = 0, hits = 0, down = false, last = 0, polled = 0, showing = false;
  const counted = { shot: 0, head: false };   // the last shot that hit
  const step = { y: 0, vy: 0 };   // how quickly the player rises, for the friend
  let before = '', next = null;   // the screen before this one, weapons picked while a duel with a friend went on: they are loaded and wait for the next round
  let given = null;   // places of the next round, from the host
  const other = { x: 0, z: 0, eye: 1.6, chest: 1.2, down: false };
  const more = {};   // rival, mate, third and fourth, each made when somebody first wants them
  let size = 2, many = false, teams = false, spectate = null, lies = 0, says = 0, hurries = false;   // how many play with the player, whether more than two, whether in two teams; s since the player fell; s for which a message stays; the player skipped the rest of a round, so its end is not shown once more
  const fighters = () => many ? (teams ? ['foe', 'rival', 'mate'] : OTHERS.slice(0, size - 1)).map(id => more[id] ?? foe) : [foe], every = () => [foe, ...Object.values(more)].filter(Boolean);   // who plays besides the player, who was made
  const sideOf = who => who === 'me' || who === 'mate' ? 'me' : teams ? 'foe' : who;   // sides are 'me' and those of OTHERS, in teams only 'foe', only somebody of another side can be hurt
  const against = who => fighters().filter(f => sideOf(f.id) !== sideOf(who));   // all but the player
  const outside = Object.fromEntries([...OTHERS, 'mate'].map(id => [id, { x: 0, z: 0, eye: 1.6, chest: 1.2, down: false }])), aims = {};   // fighters as the others see them
  const nameOf = who => who === 'me' ? names.now.me || tr('You') : friend.on && friend.nameOf(who) ? friend.nameOf(who) : friend.on && !many && !friend.unknown ? tr('Your friend') : friend.on && many && who !== 'mate' ? unnamed(who) : !many ? tr('Opponent') : who === 'mate' ? tr('Teammate') : tr('Opponent {0}', OTHERS.indexOf(who) + 1);
  // With friends: who is one and who is a bot
  function unnamed(who) { const human = friend.human(who), all = OTHERS.filter(id => fighters().some(f => f.id === id) && friend.human(id) === human); return tr(!human ? 'Bot' : friend.unknown ? 'Player' : 'Friend') + (all.length > 1 ? ` ${all.indexOf(who) + 1}` : ''); }
  let rolled = null, random = false, used = false, dressing = null, clad = new Set(), starts = false, wants = false;   // the map of Random, whether that is chosen, a match was played since; the opponent changes his clothes, who has those of a friend who is here, a match waits for them or for its map; this host has pressed Play and waits until the others have the map
  const match = createMatch({
    onRound(n, first) { if (first) { if (friend.on) together(); used = true; film.reset(); finale.forget(); gone = false; tidy(); Object.assign(stage.data, blank(), { begun: true, goal: match.to }); hits = counted.shot = trailed = 0; focus.reset(); combo.reset(); frames.clear(); } met = 0; heat.reset(); stage.data.message = tr('Round {0}', n); begins(); if (first && friend.on) pull(stage, 'duel'); stage.data.detail = teams ? tr('You are with {0}', teamOf('me')) : ''; },
    onFight() { stage.data.message = stage.data.detail = ''; for (const f of fighters()) f.mortal = true; },
    onFallen: () => { bring(); watch.rest(); spectate.leave(); if (hurries) { hurries = false; return false; } let on = false; try { on = film.start(); } catch (e) { console.error(e); film.stop(); } if (on) { stage.data.message = stage.data.detail = ''; shooter.letGo(); } return on; },
    onEnd(won) {
      film.keep(match.round); film.clear();
      const { data } = stage;
      tell('match', { won, level: level(), online: friend.on, to: match.to, others: Math.max(...points(match).slice(1)), behind: trailed, shots: data.shots });
      telemetry.tell('match_finished', { won, map: place.id, level: friend.on ? null : level(), players: teams ? 4 : size, points: match.to, friends: friend.on });
      asking.played(teams ? 'teams' : 'free');
      pay(forDuel({ won, level: level(), to: match.to, people: teams ? 2 : size }));
      Object.assign(data, { won, table: tableOf(), score: points(match), names: sides().map(teamOf), result: won ? 'You won' : 'You lost', kills: size > 3 && !teams ? match.kills.me : points(match.kills).join(' : '), combo: combo.best > 1 ? `×${combo.best.toFixed(1)}` : 'none', accuracy: data.shots ? `${Math.round(100 * hits / data.shots)} %` : 'none', against: friend.on ? '' : shooter.choices.level });
      friend.end();
      shooter.letGo();
      stage.data.message = stage.data.detail = '';
      ending = () => music.end(won); finale.back = 'duel-over';
      try { finale.begin({ won, first: match.first, points: Object.fromEntries(sides().map(side => [side, match[side]])) }); if (stage.ui.screen !== 'duel') finale.stop(); } catch (e) { console.error(e); finale.stop(); }
      if (!finale.on) over();
    }
  });
  const sides = () => [...new Set(['me', ...fighters().map(f => sideOf(f.id))])], points = of => sides().map(side => of[side]);
  const titled = title => TEAMS.includes(title) ? tr(title) : title;   // those that nobody has named
  const maskOf = who => who === 'me' ? faceOf(settings.now) : faceOf(fighters().find(f => f.id === who)?.worn?.look);   // for the picture of a player
  const teamOf = side => !teams ? nameOf(side) : titled(friend.on ? friend.teamOf(side) : side === 'me' ? names.now.mine : names.now.theirs);
  let ending = null;   // what still comes after the montage
  function over() { stage.show(finale.back); ending?.(); ending = null; }
  // One of data.films, then the menu it was chosen from
  function watchFilm(i) {
    const { screen } = stage.ui;
    if (match.phase !== 'done') return;
    if (!finale.pick(i)) { finale.still(); return; }
    finale.back = screen;
    stage.enter('duel');
  }
  // What the match is fought with, see arms.js. drawn = what this player chose or drew for the next round, the one of a host counts more. armed = the weapon everybody has now, null = their own ones, late = the one of this round is still on its way
  let drawn = draw(settings.now.arms), armed = null, arming = null, late = null;
  const arms = () => friend.arms ?? drawn, only = id => id ? [carried.find(w => w.id === id)] : undefined;
  const bot = f => !friend.on || friend.mine(f.id);   // this game says what they have
  // Before a match, it waits for the weapons
  function arm() {
    if (!friend.guest && drawn.rule !== settings.now.arms) drawn = draw(settings.now.arms, drawn);
    friend.arm(drawn);
    const { weapon } = arms();
    if (weapon === armed) return;
    const mine = arming = give(weapon, bot).finally(() => { if (arming !== mine) return; arming = null; follow(); });
  }
  // The weapon for the player and for all others who are `whom`, a friend says a moment later what is on it
  function give(weapon, whom = () => true, list = only(weapon)) {
    armed = weapon;
    return Promise.all([shooter.equip(list), ...fighters().filter(whom).map(f => { const now = bot(f) ? f.kit : f.worn; if (!now) return null; const kit = handed(now, weapon); if (bot(f)) f.kit = kit; return f.dress(kit); })]).catch(console.error);
  }
  // The weapon of the next round is brought while nobody plays, only its file comes sooner
  function bring() { const { weapon } = arms(); if (weapon && weapon !== armed) for (const s of [shooter, ...fighters().map(f => f.shooter)]) s.fetch(only(weapon)).catch(console.error); }
  function warm() { const { weapon } = arms(); if (weapon && weapon !== armed) fetch(only(weapon)[0].data.model).then(r => r.arrayBuffer()).catch(() => {}); }
  const kind = () => teams ? 'teams' : FREE[size];
  let joining = null, built = null, opened = false;   // the stage gets as many fighters as the settings or the room of a friend say; somebody has chosen what is played on it
  const ready = new Promise(done => { built = done; });   // all of the stage is there
  const watch = createWatch({ shooter, begin });   // only with the editors, not in the page for players
  const impacts = createShowing({ shooter });      // the same
  const another = than => { const some = shownOf('maps', Object.keys(MAPS)), others = some.filter(id => id !== than), ids = others.length ? others : some; return ids[Math.floor(Math.random() * ids.length)]; };
  const own = () => settings.now.map === 'random' ? rolled ??= another(place?.id) : settings.now.map, chosen = () => friend.map ?? own(), goal = () => friend.to ?? +settings.now.points;
  const friend = createFriend({
    net: { createRoom, joinRoom, createTrail }, match, lasts: FOCUS, names: () => names.now, harm: harmOf, access: () => settings.now.access, kit: id => id === 'me' ? foe && shooter.kit : fighters().find(f => f.id === id)?.kit,   // the weapons may still be loading
    on: {
      other: elsewhere,
      change() {
        const { data } = stage, { status } = friend;
        Object.assign(data, { net: status, friend: friend.text, running: friend.guest && friend.goes, starting: wants && friend.hosting, whom: whom(), code: friend.code, guest: friend.guest, goal: goal(), unknown: friend.unknown, arms: ARMS[arms().rule], standing: status ? 'The duel goes on' : 'Paused', invite: friend.invite && !friend.full ? tr('Code for a friend: {0}', friend.invite) : '', calls: friend.full ? '' : friend.invite ?? '' });
        match.follows = friend.guest;
        if (friend.hosting) friend.arm(drawn);   // it may have changed while the room was made
        data.trades = friend.trades; data.swap = friend.asked ? 'Stay in the team' : data.begun && friend.goes ? 'Switch team, next round' : 'Switch team'; called();
        if (status !== 'here') clad.clear();
        // A bot does not go on in the clothes of a friend who had its place
        if (friend.hosting) for (const f of fighters()) if (clad.has(f.id) && !friend.taken(f.id)) { clad.delete(f.id); film.after(() => { if (!clad.has(f.id)) wear([f.dress(f.kit = handed(f.kit ?? disguise(), armed))]); }); }
        lead(); if (foe) resize();
      },
      // Back to the screen where one waits for somebody
      left() { wants = false; if (match.phase === 'done' && stage.data.begun) { gone = true; return; } film?.reset(); finale?.forget(); fresh(); if (stage.loop.running) stage.show('duel-friend'); },
      // The room is for another number of players than this screen
      game(game) { returns(); stage.among(game, true).catch(console.error); },
      map() { returns(); if (foe) follow(); },
      arms() { if (foe && match.phase === 'idle') follow(); else warm(); },
      kit(kit, id) { ready.then(() => joining).then(() => film.after(() => { const f = fighters().find(f => f.id === id); if (!f) return; clad.add(id); wear([f.dress(kit)]); })).catch(console.error); },
      skip() { film.wants(); },
      round(places) { given = places; },
      chip(bite) { place?.crumble.apply(bite); },
      glass(bite) { if (film) film.after(() => place?.panes.apply(bite)); else place?.panes.apply(bite); },   // what breaks during a replay would be whole again after it
      blast({ at, normal, id, by }) {
        const blast = { at: new Vector3(...at), normal: new Vector3(...normal), id };
        if (film) film.after(() => { every().find(f => f.id === by)?.shooter.blow(blast); boom(stage, shooter.sfx, blast.at); });
      },
      focus({ who, from }) { focus.begin(who === 'me' ? 'me' : 'foe', from); },
      hurt(e) {
        const way = new Vector3(...e.way), power = pushOf(e.weapon, e.dead), blunt = !!STRIKES[e.weapon], by = every().find(f => f.id === e.by), one = every().find(f => f.id === e.who);
        if (e.who === 'me') { suffer(e.part, way, e.hp, power, e.self ? { ...blastOf(e.weapon) ? {} : wound, self: true } : { blunt, by }); thrown(way, e.weapon); }
        else {
          if (e.by === 'me') wounds.mark(e.dead); else if (!e.dead && (e.self || !friend.mine(e.by))) one.figure.hit(e.part, way, power);   // nobody here has seen it yet
          if (e.dead) one.die(e.part, way, power, { blunt }); else if (!e.self) one.startle(way, e.weapon, (by ?? stage).person.position);
        }
        if (!e.dead) return;
        if (many) tellMany(e.who, e.by, e.self, e.goesOn); else if (e.who !== 'me') tellTwo('me');
        if (e.by === 'me' && e.who !== 'me' && !e.self) wrote(e.who, e.weapon, e.part);
      }
    }
  });
  function seeks() { Object.assign(stage.data, { search: !find.on ? '' : tr(many ? 'Searching for players' : 'Searching for an opponent') }); }
  { let who = ''; settings.on(now => { if (now.access === who) return; who = now.access; friend.opens(); }); }
  // The host has gone back from the results and plays elsewhere, so the others wait before a match again
  function returns() { if (!friend.guest || match.phase !== 'done' || !stage.data.begun) return; film.reset(); finale.forget(); fresh(); if (stage.loop.running) stage.show('duel-friend'); }
  // The first round with others, from the menu: the host has begun it or this guest came in the middle
  function together() { unshow(); wants = false; match.to = goal(); }
  // The host presses Play. It begins when all the others have the map, until then all stay in the menu
  function play() { wants = true; stage.data.starting = true; if (!stage.data.loading) friend.ready(place.id); }
  // A guest is ready as long as they are where a match may take them from
  function readies() {
    if (!friend.guest || friend.status !== 'here' || !foe || joining) return;
    const { screen } = stage.ui, here = match.phase === 'idle' ? lobbied(screen) && !stage.data.begun && !stage.data.loading : match.phase === 'done' && (screen === 'duel-over' || screen === 'duel-films'), id = here && place.id === friend.map ? place.id : null;
    if (id !== friend.offers) friend.ready(id);
  }
  // Somebody unknown over the internet, see game/finding.js. The player may fight the computer meanwhile, which then ends
  find.hear(() => { if (stage?.data) seeks(); });
  // With a friend the host says when it begins and both count it on the clock of the room, so time is the same for both
  const focus = shooter.focus = createFocusing(shooter, { may: () => match.phase === 'fight' && !down, ask: () => friend.on && (friend.slow(), true), clock: () => friend.on ? friend.now : null, free: () => !friend.on && watch.tunes });
  const combo = shooter.combo = createComboing(shooter, { may: () => !down && (match.phase === 'fight' || watch.combos) });
  // For achievements: kills of the player in this round, by how much somebody was ahead of them in this match
  const tell = achieve(shooter.sfx), witness = createWitness(shooter, { tell });
  let kills = 0, trailed = 0;
  function wrote(whom, weapon, part) {
    const f = fighters().find(f => f.id === whom), foes = against('me').length;
    kills++;
    witness.kill({ strike: STRIKES[weapon] ? weapon : null, part, far: f.person.position.distanceTo(stage.person.position), hp: stage.data.hp / stage.data.max_hp, play: match.last, human: friend.on && friend.human(whom) });
    if (!teams) tell('round', { foes, kills });
  }
  const blank = () => ({ hp: FIGHTERS.player.health, max_hp: FIGHTERS.player.health, round: 0, tally: '0 : 0', message: '', detail: '', dummy: false, shots: 0, heads: 0, earned: 0, begun: false, films: [], filmnote: '', score: null, table: null, won: false, names: [], goes: false, watching: false, watched: null, standings: [] });
  const level = () => friend.on ? 'normal' : settings.now.level;
  const pay = n => { stage.data.earned += collection.earn(n); shooter.sfx.play('brass-earned', { much: Math.min(1, n / 60) }); };
  // How much somebody has left and had at the start, whoever counts it
  const lifeOf = who => { if (who === 'me') return { hp: stage.data.hp, whole: stage.data.max_hp, ours: true }; const f = every().find(f => f.id === who); return { hp: Math.max(0, friend.on ? friend.health(who) : f.health), whole: f.whole, ours: f.side === 'me' }; };
  // With more than two: who has how much and who is out of this round
  const standing = () => ['me', ...fighters().map(f => f.id)].filter(who => who === 'me' ? !down : !fighters().find(f => f.id === who).figure.limp);
  const standings = () => {
    const up = standing(), all = ['me', ...fighters().map(f => f.id)];
    stage.data.standings = sides().map(side => { const men = all.filter(who => sideOf(who) === side).map(who => up.includes(who)); return { name: teamOf(side), points: match[side], out: !men.includes(true), men, who: all.filter(who => sideOf(who) === side).map(who => ({ name: nameOf(who), mask: maskOf(who) })) }; });
  };
  // Somebody fell. `who` did it with a combo `play`, by = what hit last. With more than two the fight goes on while two sides stand, and an own bullet pays nobody
  function falls(whom, who, play, by, self = false) {
    const goesOn = new Set(standing().map(sideOf)).size > 1;
    if (!match.won(many && self ? null : sideOf(who), play, by, goesOn, who, whom)) return false;
    if (many) tellMany(whom, who, self, goesOn); else tellTwo(who, self);
    return true;
  }
  // Who won the round, also over its replay
  let outcome = '';
  function wins(side, detail) {
    const own = side === 'me' && !teams && !names.now.me;
    outcome = tr('Round {0}', match.round) + '   ·   ' + (own ? tr('You won') : tr('{0} won', teamOf(side)));
    Object.assign(stage.data, { message: side === 'me' && !teams ? tr('You won the round') : tr('{0} won the round', teamOf(side)), detail });
  }
  // own = the player did it to themselves
  function counts(own) { trailed = Math.max(trailed, Math.max(...points(match).slice(1)) - match.me); if (own) tell('own'); }
  function tellMany(whom, who, self, goesOn) {
    const { data } = stage, { last } = match, how = (last.times > 1 ? `  ×${last.times.toFixed(1)}` : '') + (last.by ? '  ' + tr(FINISH[last.by].short) : '');
    film.killed(who, { self, last, whom });
    counts(self && whom === 'me');
    if (who === 'me') combo.pays(last.points, last);
    data.goes = goesOn; standings();
    data.message = self ? tr('Your own bullet') : who === 'me' ? tr('{0} is down', nameOf(whom)) : (whom === 'me' ? tr('{0} got you', nameOf(who)) : tr('{0} got {1}', nameOf(who), nameOf(whom))) + `   +${last.points}${how}`;
    says = goesOn ? SAID : 0;
    if (!goesOn) { const [last] = standing().map(sideOf); if (last) wins(last, data.message); for (const f of fighters()) f.mortal = false; }
    else for (const f of fighters()) if (f.id !== whom) aims[f.id].reset();
  }
  const tellTwo = (who, self = false) => { const { data } = stage; counts(self && who === 'foe'); film.killed(who, { self, last: match.last }); const { points, times, by } = match.last, how = (times > 1 ? `  ×${times.toFixed(1)}` : '') + (by ? '  ' + tr(FINISH[by].short) : ''); if (who === 'me') combo.pays(points, match.last); data.tally = `${match.me} : ${match.foe}`; wins(who === 'me' ? 'me' : 'foe', self ? tr(who === 'me' ? 'Their own bullet' : 'Your own bullet') : who === 'me' ? '' : `+${points}${how}`); foe.mortal = false; };

  // Whoever is not moved by this game follows the one that does: a friend theirs, a bot the one of the host. So a bot is at the same place for all. The harm of bots is counted by friend.js too
  const peers = Object.fromEntries([...OTHERS, 'mate'].map(id => [id, {
    get led() { return !friend.mine(id); }, get human() { return friend.human(id); }, at: () => friend.at(id), due: () => friend.due(id),
    counts: by => friend.mine(by.id ?? 'me'), claim: (part, weapon, share, way, play, by) => friend.claim(part, weapon, share, way, play, { who: id, by: by.id ?? 'me' })
  }]));
  function lead() { for (const f of every()) f.follow(friend.on && (many || friend.status === 'here') && fighters().includes(f) ? peers[f.id] : null); }
  const whom = () => many ? !friend.unknown ? teams ? '2 v 2 with friends' : 'With friends' : ['joining', 'here'].includes(friend.status) ? teams ? '2 v 2 online' : 'Free for all online' : 'Search' : !friend.unknown ? 'With a friend' : friend.status === 'here' ? 'Opponent found' : 'Search';
  // Everybody new, but in a game with friends only the bots
  const dress = () => wear(fighters().filter(f => !clad.has(f.id)).map(f => { f.kit = handed(disguise(), arms().weapon); return f.dress(f.kit); }));
  function wear(all) {
    const mine = dressing = Promise.race([Promise.all([dressing, ...all]), new Promise(done => setTimeout(done, PATIENCE))]).catch(console.error).then(() => { if (dressing === mine) { dressing = null; go(); } });
  }
  // Nobody sees the last match any more, or there was none: the next one is on another map when it goes by chance, and against somebody who looks different
  function fresh() {
    match.phase = 'idle'; stage.data.begun = showing = gone = starts = wants = stage.data.starting = false;
    if (used && rolled) rolled = another(rolled);
    used = false;
    if (friend.status !== 'here' || many && friend.hosting) dress();
    follow();
  }
  // A match that waited, once everything is there
  function go() { if (!starts || stage.data.loading || dressing) return; starts = false; match.start(); }

  // A new round: both stand somewhere else with everything as it was
  function begins() {
    const { data } = stage, places = given ?? (teams ? ground.teams() : many ? ground.several(size) : ground.pair());
    given = null;
    film.keep(match.round - 1); film.clear();
    if (friend.hosting) friend.round(places);
    lead();   // who came during the last round has a place now
    rise(places);
    const { weapon } = arms();
    if (weapon !== armed) { const mine = late = give(weapon).then(() => { if (late === mine) late = null; }); } else if (next) shooter.equip(next).catch(console.error);
    next = null;
    if (!friend.guest) { drawn = draw(drawn.rule, drawn); friend.arm(drawn); }
    warm();
    for (const f of fighters()) f.mortal = false;
    data.hp = data.max_hp = FIGHTERS.player.health; data.round = match.round; data.goes = data.watching = false; says = kills = 0; witness.fresh(); outcome = '';
    if (many || NEW_HUD) standings();
  }
  // What a match left in the map is gone: blood, holes, broken walls and glass, cases, magazines and weapons on the ground. Only a new match begins like this, between rounds just the bodies go and the mess grows
  function tidy() { impacts.clear(); blood.clear(); place.crumble.clear(); place.panes.clear(); scorches(stage.scene).clear(); shooter.tidy(); for (const f of every()) f.shooter.tidy(); }
  // All on their feet, healthy and with everything in their hands. The first place is the one of the player, others as in fighters()
  function rise([mine, ...others]) {
    const { person } = stage;
    spectate.leave(); lies = 0;
    for (const f of fighters()) f.figure.show(true);
    for (const action of ['aim', 'run']) stage.input.off(action);   // where one press begins them
    down = false; wounds.clear(); blood.settle(); focus.fresh(); combo.clear();
    person.stand(); person.focus = null; person.hand.visible = true; body.rise(); body.show(true);
    person.position.set(mine.x, 0, mine.z); person.yaw = mine.yaw; person.pitch = person.leaning = 0; person.crouching = false;
    for (let i = 0; i < 4; i++) person.update(0.25);   // up from the floor, nobody sees it
    shooter.renew({ keep: true });
    fighters().forEach((f, i) => { f.mortal = false; f.start(others[i]); aims[f.id].reset(); });
  }
  // With a friend the game does not stand, so other weapons come only between rounds
  function pack() {
    shooter.fetch(only(armed)).then(list => { if (match.phase === 'idle' || match.phase === 'done') return shooter.equip(list); next = list; }).catch(console.error);
  }
  function begin() {
    unshow();
    match.to = goal(); starts = false;
    Object.assign(stage.data, blank(), { goal: match.to }); hits = counted.shot = 0;
    if (!many && watch.training) { practice(); return; }
    match.phase = 'idle';
    follow();   // another weapon than in the last round is brought first
    if (!stage.data.loading && !dressing) { match.start(); return; }
    // The first round begins when the map and the opponent are ready
    film.reset(); finale.forget();
    match.phase = 'idle';
    stage.data.message = '';
    down = false; wounds.clear(); tidy(); body.rise(); spectate.leave(); for (const f of fighters()) { f.start({ x: 0, z: 0, yaw: 0 }); f.figure.show(false); f.mortal = false; }
    const [{ x, z, yaw }] = ground.pair();
    Object.assign(stage.person, { focus: null, yaw, pitch: 0 }); stage.person.position.set(x, 0, z); stage.person.hand.visible = true; body.show(true);
    shooter.renew();
    starts = true;
  }
  // No rounds, the opponent only stands there and can be hit, see watch.js
  function practice() {
    match.phase = 'idle';
    tidy();
    begins();
    combo.reset();
    Object.assign(stage.data, { begun: true, dummy: true });
    watch.dummy(true);
  }
  function hurt(part, hit, by) {
    if (down || match.phase !== 'fight' || by.side === 'me' || friend.on && !friend.mine(by.id)) return;   // a friend says it, the bullets seen here are only a picture
    const { id } = by.shooter.kind, share = Math.min(1, hit.speed * 1000 / by.shooter.gun.weapon.spec.bullet.speed), harm = harmOf(id, part, share);
    if (friend.on) { friend.claim(part, id, share, hit.way.toArray(), by.combo.play(), { who: 'me', by: by.id }); return; }
    if (suffer(part, hit.way, Math.max(0, stage.data.hp - harm), WEAPONS[id].push, { at: hit.point, normal: hit.normal, by })) falls('me', by.id, by.combo.play(), finishOf(id, part));
  }
  // The player shot the own body. With a friend the host counts it, `wound` waits here for the answer
  let wound = null;
  function hurtSelf({ part, id, share, way, place }) {
    if (down || match.phase !== 'fight') return;
    if (friend.on) { wound = place; friend.own(part, id, share, way.toArray()); return; }
    if (suffer(part, way, Math.max(0, stage.data.hp - harmOf(id, part, share)), WEAPONS[id].push, { ...place, self: true })) falls('me', 'foe', undefined, '', true);
  }
  // A grenade of `by` went off, without `by` one of the player. Its game takes the harm from everybody who is near, also from who shot it, but never from their team
  function goesOff(blast, gun, by = null) {
    const { person } = stage, it = BLASTS[blast.id], solids = [...place.walls], at = heart(blast, solids), side = by?.side ?? 'me', id = blastId(blast.id);
    if (by) boom(stage, shooter.sfx, blast.at);
    breaks(place, blast, gun);
    if (friend.on) friend.blast({ at: blast.at.toArray(), normal: blast.normal.toArray(), id: blast.id }, by?.id ?? 'me');
    if (match.phase !== 'fight') return;
    const mine = !down && (!by || side !== 'me') ? caught(at, bodyOf(person), solids, it) : 0;   // all of them were where they are now, whoever falls first
    const met = fighters().filter(f => !f.figure.limp && (f === by || f.side !== side)).map(f => [f, caught(at, bodyOf(f.person), solids, it)]);
    for (const [f, share] of met) if (share) f.caught(blast.id, share, away(at, f.person.position), by ?? f.first);
    if (!mine || match.phase !== 'fight') return;
    const way = away(at, person.position), hp = Math.max(0, stage.data.hp - harmOf(id, 'chest', mine));
    if (friend.on) { friend.claim('chest', id, mine, way.toArray(), by ? by.combo.play() : undefined, { who: 'me', by: by?.id ?? 'me' }); return; }
    if (!suffer('chest', way, hp, hp ? it.push * mine : it.fells, by ? { by } : { self: true })) toss(person, way, { throws: it.throws * mine, stun: it.stun * mine });
    else if (by) falls('me', by.id, by.combo.play(), ''); else falls('me', 'foe', undefined, '', true);
  }
  // The opponent kicked the player. A friend says it like any other hit
  function kicked({ part, at, way }, id, by) {
    if (down || match.phase !== 'fight' || friend.on && !friend.mine(by.id)) return;
    const to = new Vector3(way.x, way.y, way.z).normalize();
    if (friend.on) { friend.claim(part, id, 1, to.toArray(), by.combo.play(), { who: 'me', by: by.id }); return; }
    const hp = Math.max(0, stage.data.hp - harmOf(id, part));
    if (suffer(part, to, hp, pushOf(id, !hp), { at: new Vector3(...at), normal: to.clone().negate(), blunt: true, by })) falls('me', by.id, by.combo.play(), finishOf(id, part)); else thrown(to, id);
  }
  function thrown(way, id) { const s = STRIKES[id] ?? blastOf(id); if (s && !down) toss(stage.person, way, s); }
  // The player has `hp` left after a hit, true = none. self = nobody else did it, by = who did
  function suffer(part, way, hp, power = 1, { self = false, by = foe, ...place } = {}) {
    const { data, person } = stage, harm = Math.max(0, data.hp - hp);
    if (down) return false;
    data.hp = hp;
    wounds.hurt(stage, self ? person.position : by.person.position, harm);
    if (hp > 0) body.hit(part, way, power, place); else body.fall({ part, way: way.clone(), power: power * 1.3, ...place });
    watch.felt(part, way, power, place);
    if (data.hp > 0) return false;
    // The head falls to the side of the floor and looks at who did it
    down = true;
    const { x, y, z } = person.position, s = Math.sin(person.yaw), c = Math.cos(person.yaw);
    shooter.letGo(); shooter.letFall(new Vector3(-s, 0.8, -c));
    person.hand.visible = false; body.show(false);
    shooter.sfx.play('body-fall', { force: 0.9, ground: underfoot(stage.map, person) }, { delay: 0.4 });   // when the eyes come down
    person.focus = { eye: [x + 0.25 * s, y + 0.2, z + 0.25 * c], yaw: Math.atan2(x - by.person.position.x, z - by.person.position.z), pitch: 0.14, fov: person.fov };
    if (friend.on && !many) tellTwo('foe', self);
    return true;
  }
  // The player has the same body as the opponent: who looks down sees it, it casts the shadow and bullets hit it, see game/body.js
  let body = null;
  async function buildBody(s) {
    body = await createOwnBody(s);
    meetsPlayer(foe);
    shootsSelf(shooter, body, hurtSelf);
  }
  function meetsPlayer(by) { by.shooter.each(gun => { for (const mesh of body.targets) gun.target(mesh, 'foam', { marks: 0, onHit: hit => hurt(mesh.userData.part, hit, by) }); }); }
  function look({ person }) {
    const head = person.camera.position, { chest } = body.one.parts;
    Object.assign(other, { x: chest.x, z: chest.z, eye: head.y, chest: chest.y, down, beam: shooter.gun.beam.shines });
    if (many) for (const f of fighters()) { const { chest, head } = f.figure.one.parts; Object.assign(outside[f.id], { x: chest.x, z: chest.z, eye: head.y + 0.08, chest: chest.y, down: f.figure.limp, beam: f.shooter.gun.beam.shines }); }
  }
  // --- Opponents
  const owners = new WeakMap();   // whose a weapon or a person is, the ones of this player are not there
  async function opponent(s, id) {
    const { surround, room, ground: under, floors } = place;
    const one = await createOpponent(s, { player: shooter, surround, ground, room, under, floors, onHit: (...hit) => landed(one, ...hit) });
    one.id = id; one.side = sideOf(id);
    one.holds = () => teams && fighters().some(f => f !== one && f.side === one.side && blocks(one, f.person.position)) || one.side === 'me' && blocks(one, stage.person.position);
    aims[id] = createAims(ground.sight);
    // Friends see what the bots of the host do
    const tells = (what, seed) => { if (many && friend.on && friend.mine(id)) friend.did(what, one.shooter.kind.id, seed, id); };
    one.shooter.onBlast = (blast, gun) => goesOff(blast, gun, one);
    impacts.follow(one);
    one.shooter.each(gun => { owners.set(gun, id); gun.weapon.on(e => { if (e.name === 'fire') tells('fire'); }); });
    owners.set(one.person, id);
    one.shooter.onStrike = one.shooter.onStunt = tells; one.shooter.onBegin = what => tells(what);
    return one;
  }
  // Whether somebody at `there` stands before the weapon of `one`, whose friend it is: then he does not shoot
  function blocks({ person: { position: p, yaw } }, there) {
    const x = there.x - p.x, z = there.z - p.z, ahead = -x * Math.sin(yaw) - z * Math.cos(yaw);
    return ahead > 0 && ahead < 25 && Math.abs(z * Math.sin(yaw) - x * Math.cos(yaw)) < 0.5;
  }
  // Somebody hit the fighter `whom`, by = another one or, without `id`, the player
  function landed(whom, part, dead, strike = null, was, by = {}) {
    if (by === whom) { if (dead) falls(whom.id, many ? whom.id : 'me', undefined, '', true); return; }   // the own grenade
    if (by.id) { if (dead) falls(whom.id, by.id, by.combo.play(), finishOf(strike ?? by.shooter.kind.id, part)); return; }
    if (whom === foe) watch.hit(part, dead, strike, was);
    const { data, person } = stage, a = person.position, b = whom.person.position;
    focus.hit(harmOf(strike ?? shooter.kind.id, part), { part, far: Math.hypot(a.x - b.x, a.z - b.z), strike });
    wounds.mark(dead);
    // A strike is no shot, so it does not count as one. Many pellets are one hit
    if (!strike) {
      if (counted.shot !== data.shots) { counted.shot = data.shots; counted.head = false; hits++; }
      if (part === 'head' && !counted.head) { counted.head = true; data.heads++; }
    }
    // The dummy: no round is won, only what it would have brought is shown
    if (dead && data.dummy && watch.combos) { const { times } = combo.play(), by = finishOf(strike ?? shooter.kind.id, part), points = pointsOf(times, { by }); combo.pays(points, { times, by }); watch.paid(points, times, by); }
    if (dead && falls(whom.id, 'me', combo.play(), finishOf(strike ?? shooter.kind.id, part))) wrote(whom.id, strike ?? shooter.kind.id, part);
  }
  // Whom he kicks and pushes: everybody of another side
  function strikes(one) {
    const others = () => against(one.id);
    one.shooter.melee = { others: () => [...down || one.side === 'me' ? [] : [body.one], ...others().map(f => f.figure.one)], onHit: (hit, id) => hit.one === body.one ? kicked(hit, id, one) : others().find(f => f.figure.one === hit.one)?.strike(hit, id, one) };
  }
  // A shot e from `at`, `source` = who fired as the others see them: whoever is near enough knows about it, and who fights them may dodge
  function heardBy(e, at, source, ears) {
    for (const f of ears) {
      if (f.figure.limp || at.distanceTo(f.person.position) > e.heard) continue;
      f.brain.hear(at.x, at.z, e.quiet ? 6 : 2);
      if (!many || aims[f.id].now === source) f.brain.alarm();
    }
  }
  function films(s) {
    film?.dispose();
    film = createFilm(s, { shooter, foes: every(), among: fighters, body, blood, friend, nameOf, maskOf, lifeOf, sight: () => place.walls, panes: () => place.panes, weather: dt => place.made?.update?.(dt, s) });
    finale = createFinale(s, { film, foes: fighters, sideOf, body, shooter, rise, friend, music, nameOf, maskOf, teamOf, place: () => place });
  }
  // Whoever comes is not ready to be drawn at once, so the picture of the map is over everything first. Where there is none it goes on without it
  async function covered() { for (const from = performance.now(); stage.loop.running && lobbied(stage.ui.screen) && !stage.data.begun && !stage.still && performance.now() - from < COVER;) await breath(); }
  // One more fighter, id = one of `more`
  async function join(id) {
    const old = every(), made = await opponent(stage, id);
    more[id] = made;
    made.follow(null); made.leave();
    meetsPlayer(made); strikes(made);
    for (const one of old) { made.meets(one); one.meets(made); }
    film.dispose(); film = null;   // before blood and sounds listen to him too
    blood.follow(made.figure); flesh.follow(made.figure);
    films(stage);
    for (const one of old.length > 1 ? [made] : [foe, made]) one.shooter.each(gun => gun.weapon.on(e => { if (e.name === 'fire' && many && match.phase === 'fight') heardBy(e, one.person.position, outside[one.id], against(one.id)); }));
    made.shooter.each(gun => gun.weapon.on(e => { if (e.name === 'fire') heat.add(0.25); }));
    Object.assign(stage, more, { film, finale });
    await stage.settle();
    made.leave();
  }
  // Of more fighters those out of the picture move only in every other frame, by the time of both. At 180 frames per second they still make 90 steps
  const owed = new Map(), sight = new Frustum(), lens = new Matrix4(), around = new Sphere(new Vector3(), 1.8);   // fighter: s he has not lived yet
  let turn = 0;
  function aside(f, s) {
    const eye = s.eyes ?? s.person.camera;
    if (f.figure.limp) return false;
    around.center.copy(f.person.position).y += 1;
    return !sight.setFromProjectionMatrix(lens.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)).intersectsSphere(around);
  }
  // How tense it is. Only by what the player can know: the music must not give away that somebody hides nearby
  const at = new Vector3(), heard = new Vector3();
  function listen(dt, { person, data }) {
    const { camera } = person;
    let sees = false, far = Infinity;
    for (const { person: { position: his }, figure } of against('me')) {
      if (figure.limp) continue;
      at.set(his.x, his.y + 1.3, his.z);
      const seen = clear(camera.position.toArray(), at.toArray(), ground.sight), p = at.applyMatrix4(camera.matrixWorldInverse);
      sees ||= seen && p.z < 0 && Math.abs(p.x) < -p.z * 1.2;
      far = Math.min(far, Math.hypot(his.x - person.position.x, his.z - person.position.z));
    }
    met = sees ? 4 : Math.max(0, met - dt);
    heat.update(dt);
    music.feel(match.phase !== 'fight' ? 0 : tensionOf({ on: true, health: data.hp / data.max_hp, heat: heat.now, foes: met ? [{ far: Math.min(6, far), weight: 1.8 * Math.min(1, met / 2) }] : [] }), match.phase === 'ready' || match.phase === 'fallen');
    music.update(dt);
  }
  // What is heard all over the map, such as rain: { id, at(eyes) } gives the values of a lasting sound
  const lasting = {};
  function sound() {
    const { air } = place.made ?? {};
    if (air) (lasting[air.id] ??= shooter.sfx.loop(air.id)).set(air.at((stage.eyes ?? stage.person.camera).position));
  }
  // How far from the player and from which side
  function ear(point) {
    const p = heard.copy(point).applyMatrix4(stage.person.camera.matrixWorldInverse), distance = p.length();
    return { distance, pan: distance > 0.01 ? 0.8 * p.x / distance : 0 };
  }
  const risen = {};
  function riseOf({ id, person: { position: { y } } }, dt) { const one = risen[id] ??= { y, vy: 0 }; if (dt) { one.vy = (y - one.y) / dt; one.y = y; } return one.vy; }
  // Two bodies cannot be at one place
  function apart({ person }) {
    if (!(down || foe.figure.limp || friend.on && match.phase === 'idle')) separate(person.position, foe.person.position, true, !foe.led);
    if (!many) return;
    const up = fighters().filter(f => !f.figure.limp);
    up.forEach((f, i) => { if (!down && f !== foe) separate(person.position, f.person.position, true, !f.led); for (const o of up.slice(i + 1)) separate(f.person.position, o.person.position, !f.led, !o.led); });
  }
  // moves, yields = whether a and b can be moved, a friend goes where they want
  function separate(a, b, moves, yields) {
    const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz), k = (0.62 - d) / (moves && yields ? 2 : 1);
    if (k <= 0 || d < 1e-4 || Math.abs(a.y - b.y) > 1.5) return;
    if (moves) { a.x += dx / d * k; a.z += dz / d * k; }
    if (yields) { b.x -= dx / d * k; b.z -= dz / d * k; }
  }
  // Whom he fights now, with more than two
  function target(f, dt) {
    const { person, brain } = f, aim = aims[f.id], { x, y, z } = person.position, was = aim.now, others = [...f.side === 'me' ? [] : [other], ...against(f.id).map(o => outside[o.id])];
    const now = f.figure.limp ? null : aim.pick(dt, { x, z, eye: y + person.height, yaw: person.yaw }, others);
    if (now && was !== now) brain.turn();
    return now ?? others.find(o => !o.down) ?? others[0];
  }
  // The player fell and the others go on: first who did it, then a camera behind one of them, the teammate if there is one. They look for each other sooner, so that it does not take long
  function watching(dt, s) {
    if (match.phase !== 'fight' && !spectate.who) return;
    const left = fighters().filter(f => !f.figure.limp);
    if ((lies += dt) < LIES) return;
    if (match.phase === 'fight' && !spectate.who) { spectate.follow(left.find(f => f.side === 'me') ?? left[0]); s.data.watching = true; }
    if (match.phase === 'fight' && lies - dt < LIES + CALLS * Math.floor((lies - LIES) / CALLS)) for (const f of left) { const near = against(f.id).filter(o => !o.figure.limp).map(o => o.person.position).sort((a, b) => a.distanceTo(f.person.position) - b.distanceTo(f.person.position))[0]; if (near && !f.led) f.brain.hear(near.x, near.z, 3); }
    // With friends it ends sooner only when bots alone are left
    if (friend.on) { if (friend.hosting && match.phase === 'fight' && lies > ALONE && !left.some(f => f.led)) friend.over(); }
    else if (match.phase === 'fight' && spectate.hold(s.input.down('jump'))) { hurries = true; match.leave(); }
    if (match.phase === 'fight') spectate.pick(s.input, s.ui.screen === 'duel' ? left : []);
    spectate.turn(s.input.down('shove'));   // a key that whoever lies there does not need
    spectate.frame(dt);
    const { who } = spectate;
    if (who) { const { hp, whole } = lifeOf(who.id); s.data.watched = { name: nameOf(who.id), mask: maskOf(who.id), hp, max_hp: whole, ...spectate.about(!friend.on) }; }
  }
  // In the menu before a duel. The game stands, so this moves both of them
  function show(dt) {
    watch.rest();
    if (!showing) { showing = true; tidy(); lobby.stand(); for (const f of fighters()) f.mortal = false; }
    friend.clothe(dt);
    const net = friend.on || stage.ui.screen === 'duel-friend';
    lobby.live(dt, !dressing && (!net || (many ? !friend.guest || clad.size === fighters().length : clad.has('foe') && friend.status === 'here')));
  }

  // The teammate is known by a sign over the head, also behind a wall
  function badge(g, w, h, camera) {
    const { mate } = more;
    if (!mate.figure.limp) overHead(g, w, h, camera, mate.figure.one.parts.head, nameOf('mate'));
  }
  const lobbied = screen => ['duel-ready', 'duel-friend', 'duel-names'].includes(screen);   // both stand beside these
  // Names as the menu shows them, and as they are over the fight
  function called() {
    const { data } = stage;
    Object.assign(data, { name_me: names.now.me, name_mine: teams ? teamOf('me') : '', name_theirs: teams ? teamOf('foe') : '', titles: !friend.on || friend.titles('foe'), people: foe ? people() : [] });
    if ((many || NEW_HUD && !data.dummy) && data.begun && match.phase !== 'idle' && match.phase !== 'done') standings();
  }
  // Who is here for the menu before a match, bots too: { id, name, side, me, bot, host, ready, ping in ms or null }. Of two players an empty place waits for the other one
  const people = () => ['me', ...fighters().map(f => f.id)].map(id => {
    const me = id === 'me', real = me || friend.on && friend.human(id), ping = friend.status === 'here' && real && !me ? friend.pingOf(id) || friend.ping : null;   // the host's own is 0, to them it takes as long as from them
    return { id, side: sideOf(id), me, bot: !real, free: !real && friend.on && !many, name: me ? names.now.me : nameOf(id), host: friend.status === 'here' && friend.pingOf(id) === 0, ready: !me && real && friend.readyOf(id), ping: ping ? Math.round(ping * 1000) : null };
  });
  // Teams of a room are named by the room, those of the own one are remembered
  function named(which, text) {
    if (text === stage.data['name_' + which]) return;   // it may be the first name in the language of the player
    if (which !== 'me' && friend.on) friend.title(which === 'mine' ? 'me' : 'foe', text);
    if (which === 'me' || !friend.guest) names.set(which, text);
    called();
  }
  // What everybody did in this match, for the scoreboard and for the page after it
  function tableOf() {
    const up = standing(), ping = id => { const p = friend.on ? friend.pingOf(id) : id === 'me' ? 0 : null; return p === null ? 'bot' : !friend.on ? '' : p === 0 ? 'host' : `${Math.round(p * 1000)} ms`; };
    const all = ['me', ...fighters().map(f => f.id)].map(id => ({ id, name: nameOf(id), mask: maskOf(id), me: id === 'me', down: !up.includes(id), ping: ping(id), ...match.men[id] })).sort((a, b) => b.points - a.points);
    const list = teams ? sides().map(side => ({ name: teamOf(side), points: match[side], own: side === 'me', men: all.filter(m => sideOf(m.id) === side) })) : [{ men: all }];
    return { sides: list, teams };
  }
  function showBoard(g, w, h, s) {
    s.data.board = s.input.down('board') && s.data.begun && !s.data.dummy && !['idle', 'done'].includes(match.phase);
    if (!s.data.board) return;
    const { sides: list } = tableOf();
    paintBoard(g, w, h, { title: tr('Round {0}', match.round) + '   ·   ' + tr('first to {0}', match.to), sides: list, teams, code: friend.invite, full: friend.full, note: friend.asked ? 'You go to the other team with the next round' : '' });
  }
  function unshow() { showing = false; lobby?.leave(); }

  // Maps are made once and kept. calm() = the wait between two pieces of the work
  const prepare = (id, calm) => {
    if (!places.has(id)) { const made = make(id, calm); places.set(id, made); made.catch(() => places.delete(id)); }
    return places.get(id);
  };
  async function make(id, calm = null) {
    const { map, place, kit } = await makeMap(id, { calm });
    calm ??= breath;
    place.crumble = kit.crumble; place.panes = kit.panes;
    const counts = who => !friend.on || !owners.has(who) || friend.mine(owners.get(who));   // what a friend breaks comes as a message
    kit.crumble.counts = counts;
    kit.crumble.onBreak = bite => friend.chip(bite);
    kit.panes.counts = counts;
    kit.panes.onBreak = bite => friend.glass(bite);
    kit.panes.onBurst = ({ point, area }) => { shooter.sfx.play('glass-break', { ...ear(point), force: Math.min(1, 0.5 + area / 8) }); };
    place.floors = [...place.floors ?? [], ...place.made?.floors ?? []];
    await calm();
    const { old, surround } = surroundOf(place.made?.surround ?? kit.surround);
    return Object.assign(place, { area: map.area, old, surround, land: createGround({ ...map, floors: place.floors, solids: place.walls, veils: kit.veils }) });
  }
  // The map from the settings instead of the one that is there. The choice may change again meanwhile, then the last one counts
  async function change() {
    for (let id; (id = chosen()) !== place.id;) {
      const next = await prepare(wanted = id);
      if (chosen() !== id) continue;
      const before = place, { old } = place, surroundings = { ...next, old };
      const there = stage.visit(next);
      stage.person.climbs = { within: next.area };
      place = stage.map = next; stage.air = next.air; ground = stage.ground = next.land;
      shooter.move(surroundings); for (const f of every()) { f.move(surroundings, ground); aims[f.id].move(ground.sight); } watch.move(place, ground); impacts.moved(); blood.surround({ things: [...place.old.filter(o => !o.userData.pane), ...place.made?.seen ?? []], walls: place.walls });
      stage.data.place = MAPS[id].name; showing = false;
      show(0);
      await Promise.all([there, lobby.calm()]);
      if (before !== place) stage.forget(before);   // one map at a time is on the graphics card
    }
  }
  // Free for all with as many players as the settings say. In a room the host changes it until the match begins, but nobody who is here is sent away
  function resize() {
    const players = +settings.now.players;
    if (!opened || teams || players === size || joining || friend.guest || friend.unknown || friend.status === 'making' || match.phase !== 'idle' || stage.data.begun) return;
    if (!friend.fits(players)) { settings.set('players', String(size)); return; }
    stage.among(FREE[players], friend.on).catch(console.error);
    friend.play(FREE[players]);
  }
  function follow() {
    clearTimeout(soon);
    resize();
    const chance = settings.now.map === 'random';
    if (chance && !random) rolled = another(place.id);
    random = chance;
    if (match.phase === 'done' && stage.data.begun) return;   // the results still show the old map
    friend.pick(own(), +settings.now.points); if (match.phase === 'idle') arm(); find.offer(game => Object.hasOwn(PEOPLE, game), { map: own(), to: +settings.now.points, arms: drawn });
    stage.data.arms = ARMS[arms().rule];
    stage.data.loading = !!changing || !!joining || !!arming || chosen() !== place.id;
    if (!stage.data.loading) { if (wants) friend.ready(place.id); go(); return; }
    if (changing || chosen() === place.id) return;   // whatever else is on its way comes back here
    soon = setTimeout(() => {
      changing = change().catch(e => { console.error(e); if (friend.map) { friend.leave(); stage.show(stage.home()); } if (random) rolled = place.id; else settings.set('map', place.id); }).finally(() => { changing = wanted = null; follow(); });
    }, REST);
  }
  // The others are made ready while the player looks around the menu, never while somebody plays
  async function ahead() {
    for (const id of shownOf('maps', Object.keys(MAPS))) {
      const calm = async () => { do await breath(); while (wanted !== id && (wanted || !stage.loop.running || stage.ui.screen !== 'duel-ready' && stage.ui.screen !== 'duel-friend')); };
      await calm();
      await prepare(id, calm).catch(console.error);
    }
  }

  let use = null;   // what an action of a screen does, for the pages of the menu too
  const page = createMenu(host, { act: id => use({ snd: QUIET }, 'do', id, stage), join: code => stage.join(code) });
  const stage = createStage3d(host, {
    look: LOOK,
    live: ['duel'], guard: true, away: 'duel-away', person: BODY,
    data: { keys: KEYS, sofar: () => ({ map: place?.id, hits }), fps: 0, ping: '', ...blank(), result: '', accuracy: '', against: '', place: '', loading: false, packing: false, net: '', friend: '', running: false, starting: false, whom: '', people: [], trades: false, swap: 'Switch team', invite: '', calls: '', teams: false, titles: true, name_me: '', name_mine: '', name_theirs: '', search: '', code: '', goal: goal(), arms: '', guest: false, unknown: false, standing: 'Paused', title: 'Free for all', size: 2, many: false, shooter },
    actions: { ...shooter.actions, ...watch.actions, ...impacts.actions, board: ['Tab'] },
    async build(s) {
      random = settings.now.map === 'random';
      place = await prepare(chosen());
      await s.visit(place);
      s.air = place.air;   // degrees: in the cold a bullet is quicker than sound and cracks, see 3d/muzzle-device.js of the engine
      s.person.climbs = { within: place.area };   // up onto everything that is not too high, but never out of the map
      ground = place.land; s.data.place = MAPS[place.id].name;
      const { surround, room, ground: under, floors, start: [x, z] } = place;
      s.person.position.set(x, 0, z);
      await shooter.arm(s, () => {});
      shooter.move({ ...place, old: [] });
      witness.join(s.person);
      foe = await opponent(s, 'foe');
      await buildBody(s);
      shooter.melee = { others: () => down ? [] : against('me').map(f => f.figure.one), onHit: (hit, id) => against('me').find(f => f.figure.one === hit.one)?.strike(hit, id) };
      strikes(foe);
      shooter.onBlast = goesOff;
      shooter.onStrike = (id, seed) => { friend.did(id, shooter.kind.id, seed); watch.did(id, seed); };
      shooter.onStunt = (id, seed) => { friend.did(id, shooter.kind.id, seed); watch.did(id, seed); };
      blood = createBlood(s.scene);
      blood.surround({ things: [...place.old.filter(o => !o.userData.pane), ...place.made?.seen ?? []], walls: place.walls });
      blood.follow(foe.figure); blood.follow(body);
      flesh = createFlesh({ play: (...how) => shooter.sfx.play(...how), ear });
      flesh.follow(foe.figure);
      shooter.each(gun => gun.weapon.on(e => { if (e.name === 'fire') friend.did('fire', shooter.kind.id); if (e.name === 'fire' && match.phase !== 'idle') { s.data.shots++; heardBy(e, s.person.position, other, against('me')); } }));
      for (const one of [shooter, foe.shooter]) one.each(gun => gun.weapon.on(e => { if (e.name === 'fire') heat.add(0.25); }));
      shooter.onBegin = what => { friend.did(what, shooter.kind.id); watch.did(what); };
      watch.join(s, { foe, body, ground, place });
      impacts.join(s, { all: every, own: body, map: () => place });
      spectate = createSpectate(s, { body, walls: () => place.walls });
      films(s);
      lobby = createLobby(s, { foes: fighters, body, shooter, rise, place: () => place });
      Object.assign(stage, { map: place, ground, foe, body, blood, film, finale, lobby, spectate, match, shooter, begin, friend, watch });   // for tests
      dress();
      show(0);
      await lobby.calm();
      settings.on(follow);
      let own = names.now.me; names.on(({ me }) => { if (me === own) return; own = me; friend.renamed(); called(); });   // written in the corner of any menu
      built();
      ahead();
    },
    frame(dt, s) {
      impacts.frame(dt / s.loop.speed, s, { fights: match.phase !== 'done' && match.phase !== 'replay', friends: friend.on });
      const real = dt / s.loop.speed, mine = dt * s.pace, his = dt * foe.actor.pace, { data } = s;
      if (data.begun) sound();
      match.update(late && !friend.on && match.phase === 'ready' ? 0 : dt);   // against the computer a round waits for its weapon
      if (match.phase === 'done') {
        if (!finale.on) return;
        finale.hold(s.input.down('jump') || s.input.down('fire'));
        if (!finale.frame(real)) over();
        return;
      }
      if (match.phase === 'replay') {
        film.hold(s.input.down('jump') || s.input.down('fire'));
        if (!film.frame(real)) { film.stop(); match.go(); }
        focus.fresh(); listen(real, s);
        return;
      }
      watch.before(s);
      focus.update(real, mine, s.person); combo.update(real, mine, s.person); witness.update(real, s.person);
      if (says > 0 && (says -= real) <= 0) data.message = '';
      if (down) shooter.gun.trigger(false); else shooter.update(mine, s);
      place.made?.update?.(dt, s);
      place.crumble.update(dt);
      place.panes.meet([...down ? [] : [s.person], ...fighters().map(f => f.person)], dt); place.panes.update(dt);
      apart(s);
      body.pose(mine, shooter.gun.hands.arms);   // whoever fell is seen in the replay
      look(s);
      // Quick steps are heard far away
      if (s.person.speed > 3.5 && !s.person.airborne && Math.random() < dt) for (const f of against('me')) if (s.person.position.distanceTo(f.person.position) < 9) f.brain.hear(s.person.position.x, s.person.position.z);
      const now = s.person.position;
      if (mine) { step.vy = (now.y - step.y) / mine; step.y = now.y; }
      const state = !friend.on && !watch.on ? null : stateOf(s, step.vy, shooter.lit);
      if (friend.on) friend.tell(real, down ? null : state, many && friend.hosting ? Object.fromEntries(fighters().filter(f => !f.led && !f.figure.limp).map(f => [f.id, stateOf(f.actor, riseOf(f, his))])) : undefined);
      if (many) turn++;
      if (many) for (const [i, f] of fighters().entries()) {
        const own = dt * f.actor.pace + (owed.get(f) ?? 0);
        if (dt && !friend.on && !owed.has(f) && (turn + i) % 2 && aside(f, s)) { owed.set(f, own); continue; }
        owed.delete(f);
        f.update(own, target(f, own), f.led ? match.phase !== 'idle' : match.phase === 'fight' || match.phase === 'fallen');
      }
      else foe.update(his, other, friend.on ? match.phase !== 'idle' : match.phase === 'fight' || match.phase === 'fallen');
      shooter.after(mine, s);
      body.draw(mine);
      focus.apply(s, foe.actor); { const spent = foe.actor.pace; for (const f of fighters()) f.actor.pace = friend.on && !f.human ? Math.min(spent, s.pace) : spent; }
      if (many && down) watching(real, s);
      watch.frame(mine, s, { state, down, alone: !friend.on });
      blood.update(dt); flesh.update(real);
      wounds.update(real);
      if (match.phase === 'fight' || match.phase === 'fallen') film.record(Math.max(mine, his), real);   // whoever is quicker in slow motion goes at the usual speed
      listen(real, s);
      data.fps = s.loop.fps;
      data.ping = friend.status === 'here' ? `${Math.round(friend.ping * 1000)} ms` : '';
    },
    paint(g, w, h, s) {
      page.frame(); readies();
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), { screen } = s.ui;
      last = now;
      if (!s.data.begun && foe && lobbied(screen) && (polled -= dt) <= 0) { polled = 0.5; s.data.people = people(); }   // pings
      if (!s.data.begun && foe && lobbied(screen)) {
        if (!s.arriving && !s.still) show(dt);
        veil.paint(g, w, h, dt, chosen(), !s.data.loading);
        s.still = s.data.loading && veil.covers;   // all the time for the new map
        return;
      }
      if (match.phase === 'done' && (screen === 'duel-films' || screen === 'duel-over')) finale?.tend(dt, screen === 'duel-films');
      if (screen !== 'duel') return;
      veil.paint(g, w, h, dt, chosen(), !starts);
      if (starts) return;   // the match begins as soon as its map is there
      if (finale?.on) { finale.paint(g, w, h); return; }
      if (film?.on) { film.paint(g, w, h); if (outcome) write(g, outcome, w / 2, h * 0.045, { font: 'hud-name', align: 0.5, shadow: false, raw: true }); showBoard(g, w, h, s); return; }
      slowed(g, w, h, focus.deep);
      if (!spectate.who) wounds.paint(g, w, h, down ? 0 : s.data.hp);
      if (!down) watch.paint(g, w, h, s);
      impacts.paint(g, w, h);
      if (teams && !spectate.who) badge(g, w, h, s.person.camera);
      // Black between two rounds
      const { phase, left } = match, dark = phase === 'replay' ? 1 : phase === 'fallen' ? 1 - left / FADE : phase === 'ready' ? 1 - (READY - left) / FADE : 0;
      if (dark > 0) { g.fillStyle = `rgba(0,0,0,${Math.min(1, dark).toFixed(3)})`; g.fillRect(0, 0, w, h); }
      showBoard(g, w, h, s);
    },
    onScreen(id, s) {
      page.show(id);
      if (id === 'duel' && !s.data.begun && friend.on && !friend.guest && !friend.hosting) { s.show('duel-friend'); return; }   // the search failed while the mouse was being locked
      const clear = id === 'duel' || !s.data.begun && lobbied(id) || id === 'duel-ready' || id === 'duel-friend';
      called();
      if (match.phase === 'done' && s.data.begun && id === 'duel-away') { finale.stop(); over(); return; }   // Esc in the montage
      if (before === 'duel-loadout' && id !== before) pack();
      before = id;
      music.menu(id !== 'duel', s.data.begun && match.phase !== 'done');
      if (!lobbied(id) || id === 'duel-names' && s.data.begun) unshow();
      const after = id === 'duel-over' || id === 'duel-films';
      if (!after) finale?.drop(); else if (match.phase === 'done') finale.still();
      behind(s, !clear, id === 'duel-over');
      // With a friend nothing stops under a menu
      if (friend.on && s.data.begun && match.phase !== 'done') { s.loop.paused = false; s.sfx.mute(false); }
      s.still = false;
      if (id === 'duel') { if (!s.data.begun) { begin(); s.data.begun = true; } } else { shooter.letGo(); if (foe) for (const f of every()) f.shooter.letGo(); }
    },
    onUse: use = (el, kind, id, s) => {
      if (kind !== 'do') return;
      s.uiSounds.use(el);
      if (packs(id, s.ui.screen)) return false;
      if (id === 'continue') { if (friend.on && !s.data.begun) { if (friend.hosting) play(); } else if (!s.data.loading) s.enter('duel'); }
      else if (id.startsWith('keep-')) finale.save(+id.slice(5));
      else if (id.startsWith('film-')) watchFilm(+id.slice(5));
      else if (id === 'films') s.show('duel-films');
      else if (id === 'results') s.show('duel-over');
      else if (id === 'again' && match.phase === 'done') { const left = gone; film.reset(); finale.forget(); fresh(); if (left || friend.on) s.show(stage.home()); if (friend.hosting) { if (!left) play(); } else if (!left && !friend.on) s.enter('duel'); }
      else if (id === 'again') { s.data.begun = false; s.enter('duel'); }
      else if (id === 'setup') { film.reset(); finale.forget(); friend.ready(null); fresh(); s.show(stage.home()); }
      else if (id === 'friend') { stage.invite(); s.show('duel-friend'); }
      else if (id === 'search') { if (find.on) find.stop(); else { film.reset(); finale.forget(); if (friend.on) alone(); else if (match.phase === 'done') fresh(); find.start([stage.playing()]); s.show('duel-ready'); } }
      else if (id === 'trade') friend.trade();
      else if (id === 'names') s.show('duel-names');
      else if (id === 'music') music.toggle();
      else if (id === 'copy') navigator.clipboard.writeText(friend.code).then(() => 'Copied. Send it to your friend and wait here', () => 'It cannot be copied here, tell it to your friend').then(said => { if (friend.code) s.data.friend = said; });
      else if (id === 'alone') { alone(); s.show('duel-ready'); }
      else if (id === 'loadout') { if (friend.on) s.show('duel-loadout'); else loadout(); }
      else if (id.startsWith('slot-')) { const to = id === 'slot-character' ? 'duel-character' : 'duel-loadout'; if (s.ui.screen !== to) s.show(to); }
      else if (id === 'settings' || id === 'controls') s.show('duel-' + id);
      else if (id === 'menu') { if (friend.on || match.phase === 'done') { film.reset(); finale.forget(); alone(); } menu(); }
      else if (id === 'modes') menu('menu-modes');
      else if (id === 'back') s.show(stage.home());
      else if (id === 'crates') { finale.drop(); crates(); }
      else shooter.use(id);
      return false;
    }
  });
  page.join(stage);
  function alone() {
    friend.leave();
    fresh();
    // `friend` in the address is used up
    const url = new URL(location.href);
    if (!url.searchParams.has('friend')) return;
    url.searchParams.delete('friend');
    try { history.replaceState(history.state, '', url); } catch {}
  }
  return Object.assign(stage, {
    // The room of a friend by its code, whatever is played there. What went on before is over
    join(code) { find.stop(); film.reset(); finale.forget(); spectate.leave(); alone(); opened = true; return friend.join(code); },
    // Somebody unknown who was found, a room or a promise of one, game = a key of PEOPLE
    async meet(found, game) {
      film.reset(); finale.forget(); spectate.leave(); alone(); opened = true;
      const met = friend.meet(found, game);
      if (game !== kind()) stage.among(game, true).catch(console.error);
      await met;
      if (friend.status === 'here') calls(tr(game === 'duel' ? 'Opponent found' : 'Players found'));
    },
    invite() { find.stop(); friend.host(own(), +settings.now.points, kind(), drawn); },   // a room at once, for who came to play with friends
    // 'free' = everybody against everybody with as many as the settings say, or a key of PEOPLE in friend.js. What went on before is over, `stays` = but not the room of a friend, who plays this
    async among(game, stays = false) {
      if (game === 'free') game = FREE[settings.now.players];
      opened = true;
      if (!joining && game === kind()) return;
      const mine = joining = Promise.all([ready, joining?.catch(() => {})]).then(change);
      try { await mine; } catch (e) { if (!teams && !friend.guest) settings.set('players', String(size)); throw e; } finally { if (joining === mine) { joining = null; follow(); } }
      async function change() {
        if (game === kind()) return;
        stage.data.loading = true;
        for (const id of game === 'teams' ? ['rival', 'mate'] : OTHERS.slice(1, PEOPLE[game] - 1)) if (!more[id]) { await covered(); await join(id); }
        unshow(); spectate.leave(); film.reset(); finale.forget();
        if (friend.on && !stays) alone();
        size = PEOPLE[game]; many = size > 2; teams = game === 'teams'; seeks();
        for (const f of every()) { f.side = sideOf(f.id); if (!fighters().includes(f)) f.leave(); }
        Object.assign(stage.data, { many, teams, size: String(size), title: teams ? '2 v 2' : 'Free for all' }); stage.data.whom = whom(); called();
        if (stays) clad.clear();
        if (stays && !friend.hosting) showing = false; else fresh();
        lead();
      }
    },
    playing: kind,
    named,   // the player calls 'me', 'mine' or 'theirs' something else
    // The screen it opens on
    home: () => !stage.data.begun ? friend.on ? 'duel-friend' : 'duel-ready' : match.phase === 'done' ? 'duel-over' : 'duel-away',
    equip() { finale?.drop(); unshow(); return shooter.equip(only(armed)); },
    sound(on) { shooter.sound(on); if (foe) for (const f of every()) f.shooter.sound(on); }
  });
}

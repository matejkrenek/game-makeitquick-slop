// The zombie mode: waves of them come out of the gates of a map, the player shoots them with the weapons of the range, is hurt, heals by boxes and upgrades and starts again after falling.
// It begins on a screen where the map is chosen, some of them stand there already
import { PerspectiveCamera, Vector3 } from 'three';
import { createBlood, createRoom, createStage3d, createTrail, hurry, joinRoom } from 'engine';
import { tr } from '../lang/index.js';
import { achieve } from '../achievements/own.js';
import { asking, telemetry } from '../game/telemetry.js';
import { createWitness } from '../achievements/witness.js';
import { collection } from '../collection/own.js';
import { loadout } from '../range/loadout.js';
import { forArena, forBoss, forWave } from '../collection/rewards.js';
import { paintBoard } from '../duel/board.js';
import { makeMap, surroundOf } from '../duel/maps/make.js';
import { ZOMBIES } from '../duel/friend.js';
import { pairOf } from '../duel/pair.js';
import { calls, isHorde } from '../game/find.js';
import { find } from '../game/finding.js';
import { frames } from '../game/frames.js';
import { createSpectate } from '../duel/spectate.js';
import { createVeil } from '../duel/veil.js';
import { createOwnBody, shootsSelf } from '../game/body.js';
import { seenAs as stateOf } from '../duel/seen.js';
import { LOOK } from '../game/look.js';
import { createHeat, tensionOf } from '../game/tension.js';
import { createComboing } from '../range/combo.js';
import { FIGHTERS } from '../range/fighters.js';
import { FOCUS, createFocusing } from '../range/focus.js';
import { away, boom, breaks, caught, heart, bodyOf, scorches } from '../range/blast.js';
import { KEYS, createShooter } from '../range/shooter.js';
import { carried } from '../range/weapons.js';
import { faceOf } from '../ui/avatars.js';
import { overHead, showWay, slowed } from '../ui/hud.js';
import { createMenu } from '../menu/index.js';
import { NEW_HUD } from '../menu/switch.js';
import { behind, packs, pages, QUIET, screen } from '../ui/menu.js';
import { keys } from '../ui/keys.js';
import { settings } from '../ui/settings.js';
import { READY } from '../ui/levels.js';
import { counter } from '../ui/shop.js';
import { names } from '../ui/names.js';
import { hudOf } from '../ui/places.js';
import { createWounds } from '../ui/wounds.js';
import { underfoot } from '../sound/grounds.js';
import { sayEffect } from '../weapons/stats.js';
import { bestScore, bestWave, keepBest, keepWave } from './best.js';
import { finishOf, pointsOf } from './combo.js';
import { createAlarm } from './alarm.js';
import { createEnemies } from './enemies.js';
import { createFilm } from './film.js';
import { guardOf } from './guard.js';
import { AT, createJourney } from './journey.js';
import { createLevels, needOf } from './levels.js';
import { MERCHANT, SHOP, isShop } from './maps/plan.js';
import { createMerchant } from './merchant.js';
import { createShop } from './shop.js';
import * as maps from './maps/list.js';
import { createMates } from './mates.js';
import { pull } from '../game/pull.js';
import { createParty } from './party.js';
import { createReels } from './reels.js';
import { createBoxes } from './boxes.js';
import { SUPPLY, createNeed, createSupply } from './supply.js';
import { createPack } from './pack.js';
import { createPowers } from './powers.js';
import { createTesting } from './testing.js';
import { UPGRADES, createUpgrades } from './upgrades.js';
import { createUses } from './uses.js';
import { toss } from './strikes.js';
import { BLASTS, BOSSES, KINDS, PLAYER, REST, RISES, WEAPONS, bossRound, forPlayers, harmOf, isBossAfter, longer, mended, waveOf } from './waves.js';

export const screens = () => [
  screen('arena', 'Zombies', hudOf([
    ['text', { name: 'Speed', a: 'lt', x: 10, y: 6, w: 60, h: 12, text: '{fps} fps', font: 'small', color: '#9aa097', edge: 'none' }],
    ['text', { name: 'Ping', a: 'lt', x: 56, y: 6, w: 60, h: 12, text: '{ping}', font: 'small', color: '#9aa097', edge: 'none' }],
    ['text', { name: 'Search', a: 'lt', x: 110, y: 6, w: 160, h: 12, text: '{search}', font: 'small', color: '#9aa097', edge: 'none' }],
    ['hud-mates', { a: 'rt', x: -11, y: 4, w: 104, h: 150 }],
    ['hud-plate', { a: 'ct', x: 0, y: 7, w: 66, h: 40, over: '{round}', value: 'left', under: 'left', show: 'fighting' }],
    ['hud-boss', { a: 'ct', x: 0, y: 51, w: 220, h: 14 }],
    [NEW_HUD ? 'hud-message' : 'text', { name: 'Message', a: 'ct', x: 0, y: 66, w: 420, h: 24, text: '{message}', font: 'num', align: 0.5 }],
    ['text', { name: 'Next wave', a: 'ct', x: 0, y: 90, w: 420, h: 14, text: '{hint}', font: 'text', align: 0.5 }],
    ['hud-score', { a: 'lb', x: 11, y: -8, w: 120, h: 16 }],
    ['hud-level', { a: 'lb', x: 11, y: -36, w: 92, h: 14 }],
    ['hud-upgrades', { a: 'cc', x: 0, y: -12, w: 464, h: 174 }],
    ['hud-brass', { a: 'lb', x: 11, y: -54, w: 90, h: 14 }],
    ['hud-cash', { a: 'lb', x: 11, y: -70, w: 90, h: 14 }],
    ['hud-health', { a: 'cb', x: -76, y: -10, w: 92, h: 30, show: 'stands' }],
    ['hud-rounds', { a: 'cb', x: 76, y: -10, w: 92, h: 30, show: 'stands' }],
    ['hud-weapons', { a: 'rb', x: -11, y: -8, w: 130, h: 100, show: 'stands' }],
    ['hud-watched', { a: 'cb', x: 0, y: -10, w: 130, h: 30, show: 'watches' }],
    ['hud-focus', { a: 'cb', x: 0, y: -10, w: 44, h: 30, show: 'stands' }],
    ['hud-combo', { a: 'cc', x: 150, y: 24, w: 120, h: 72 }],
    ...NEW_HUD ? [['hud-revive', { a: 'cc', x: 0, y: 52, w: 124, h: 24 }]] : [],
    ['hud-hints', { a: 'cb', x: 0, y: -52, w: 300, h: 14 }],
    ['hud-taken', { a: 'lt', x: 10, y: 24, w: 124, h: 100 }]
  ])),
  ...pages('arena', ['ready', 'friend', 'away', 'shop', 'loadout', 'character', 'settings', 'graphics', 'keys', 'controls', 'over', 'films'])
];
const PICKS = { pick0: ['Digit1', 'Numpad1', 'Pad14'], pick1: ['Digit2', 'Numpad2', 'Pad12'], pick2: ['Digit3', 'Numpad3', 'Pad15'], swap: ['Digit4', 'Numpad4', 'Pad13'] };   // one of the upgrades, or others instead, as ui/levels.js says
const LOOT = 0.4;   // of a magazine a zombie has on it, for Scrounger
const BREATH = 1.1, STAYS = 12, SINKS = 1.6, AFTER = 4;   // s from the last zombie to the upgrades, s in the lift at the merchant until it goes on with somebody who wants nothing, s in which the bodies sink before the rest of the mess goes, s at least from the choice to the next wave
const REST_OF_CHOICE = 250, FAR = 9, FEW = 5, BURNS = 0.4;   // ms a choice of a map has to stay before it is loaded, m from the player to a gate that is used, how many of the nearest ones are, s between two burns by acid
const ALONE = [['Kills', 176, 'kills'], ['Headshots', 118, 'heads'], ['Score', 72, 'score'], ['Best protection', 10, 'combo']], TOGETHER = [['Kills', 174, 'kills'], ['Headshots', 118, 'heads'], ['Score', 76, 'score'], ['Falls', 46, 'falls'], ['Ping', 10, 'ping']], ENDED = TOGETHER.slice(0, -1).map(([name, off, what]) => [name, off - 36, what]);   // columns of the scoreboard, as duel/board.js wants them
const lobbied = screen => screen === 'arena-ready' || screen === 'arena-friend';
const TELLS = 0.2, SAYS_OVER = 0.5;   // s between two messages how the game stands, s all of them lie there before it is over
const LOBBY = ['walker', 'runner', 'brute', 'bloater'];   // who stands beside the first screen

// menu() = back to the main menu, or to the screen of it that is given, loadout() and crates() = open them and come back, other(room) = the code was of a duel, see game/view.js
// room = { map, seed } of a friend this player comes to: the stage is made with that floor right away, not with one of its own first
export function createArenaStage(host, { menu, loadout: dress, crates, music, other = () => {}, room = null }) {
  const testing = createTesting();   // only for developers
  const supply = createSupply(), need = createNeed();   // rounds beside the weapons, and when more of them come
  const heat = createHeat(), pack = createPack(), shooter = createShooter({ room: 'arena', fighter: 'player', pack }), from = new Vector3(), wounds = createWounds(shooter), veil = createVeil(maps), places = new Map(), camera = new PerspectiveCamera(40, 1, 0.05, 250);
  shooter.supply = supply;
  const upgrades = createUpgrades({ health: () => PLAYER.health, wounded: () => stage.data.hp < stage.data.max_hp * 0.9, friends: () => online(), poor: () => shooter.list.some(kind => supply.room(kind) > supply.left(kind)) });
  const wears = () => shooter.equip().catch(console.error), shop = createShop({ pack, all: carried, own: loadout, upgrades, say: sayEffect, fits: wears });   // cash of this game and what the merchant sells for it
  let powers = null, place = null, merchant = null, visited = false, near = false, enemies = null, body = null, blood = null, wave = null, waiting = 2.5, gap = 0, over = false, changing = null, soon = 0, lobby = false, last = 0, polled = 0, burnt = 0, burning = 0, harmed = 0, rested = 0, mending = 0, before = 0, boxes = null, wanted = [], again = 0, told = 0, fought = 0, climb = false, flash = 0, mates = null, spectate = null, film = null, reels = null, ending = 0, opened = '', chose = 'arena-over';   // opened = the last screen, chose = the one a replay was chosen from, ending = s until the film of the end begins, 0 = there is nothing to wait for, before = the best score when this game began, wanted = boxes that wait for a place, s to the next look for one, s for which it is said what was in one, fought = the wave after which a boss is already dead, climb = the lift comes as soon as the upgrades are chosen, flash = s a message stays
  // With others, see "Together" below
  let down = false, up = 0, cause = '', joined = false, since = 0, together = false, said = null, began = '', slow = 0, lag = 0, stays = 0, lying = 0, tells = 0, slower = -1, spoke = false, held = null, mess = 0, vy = 0, high = 0, stood = 0, crewed = null;   // crewed = everybody() of the last picture with others, down = the player fell and others still stand, up = how far somebody got them up, joined = this guest is in the game of the host, since = waves that were over before, said = how the game of the host stands, began = the wave a guest is in, slow and lag = s the next wave waits for those who choose or who are still on the way here, lying = s for which nobody stands, slower = seat of who slows the time, held = what was said while a floor is made, mess = s until the map is clean again after a wave
  const known = new WeakMap(), cardsOf = have => { if (!known.has(have)) known.set(have, upgrades.cards(have)); return known.get(have); };   // upgrades of the others as cards, made once for every change
  let asked = 0;   // s to the next question of a guest who waits in the menu
  const pace = { pace: 1 }, asks = new Set();   // seats of guests who want to know how the game stands
  const party = createParty({ net: { createRoom, joinRoom, createTrail }, names: () => names.now, kit: () => enemies && shooter.kit, taken: () => Object.fromEntries(upgrades.taken.map(one => [one.id, one.level])), lasts: FOCUS, access: () => settings.now.access, on: {
    change: () => { film ? film.after(changed) : changed(); }, other,
    left() { if (joined && runs()) finish('The host has left, the game is over'); else if (stage.data.begun && !lobby && !over) { quit(); if (stage.loop.running) stage.show('arena-friend'); } changed(); },
    map() { follow(); },
    came() { film ? film.after(changed) : changed(); },
    gone(seat) { asks.delete(seat); film?.after(() => { film.gone(seat); reels?.gone(); }); if (film) film.after(changed); else changed(); },
    kit() { if (film) film.after(() => mates.tend()); },
    focus({ seat, from }) { if (!runs()) return; slower = seat; focus.begin(seat === party.seat ? 'me' : 'foe', from); },
    word(type, d, seat) {
      if (type === 'sync') { asks.add(seat); return; }
      if (type === 'game') { taken(d); return; }
      if (held) { if (type !== 'now') held.push([type, d, seat]); return; }
      if (runs()) hears[type]?.(d, seat);
    }
  } });
  const online = () => party.live && party.others.length > 0, runs = () => stage.data.begun && !lobby && !over && (!party.guest || joined);
  const focus = shooter.focus = createFocusing(shooter, { may: () => !over && !down, pays: () => 0.35 * upgrades.focus, ask: () => online() && (party.slow(), true), clock: () => online() ? party.now : null });   // there is always somebody to hit
  const combo = shooter.combo = createComboing(shooter, { may: () => !over && !down, longer: () => upgrades.sum('combo'), guards: true }), shield = () => combo.best > 1 ? `−${Math.round(100 * guardOf(combo.best))} %` : '';   // the best one of this game
  const achieved = achieve(shooter.sfx), tell = (...what) => { if (testing.counts) achieved(...what); }, witness = createWitness(shooter, { tell });   // for achievements
  // Points of this run bring levels, and each of them one of the upgrades after the wave
  const levels = createLevels({
    upgrades,
    onUp(level) { stage.data.level = level; shooter.sfx.play('level-up', {}); },
    onOffer() { shooter.sfx.play('upgrade-offer', {}); },
    onTake({ rarity }) { waiting = Math.max(waiting, AFTER); shooter.sfx.play('upgrade-taken', { rarity: rarity === 'epic' ? 2 : rarity === 'rare' ? 1 : 0 }); }
  });
  function choose() {   // by keys, the mouse keeps looking around
    const keys = Object.keys(PICKS).filter(key => shooter.pressed(stage, key));
    if (levels.offer && !over && !down && levels.age > READY && keys.length) if (keys[0] === 'swap') levels.swap(); else levels.pick(+keys[0].slice(4));
    shooter.asked = !!levels.offer && !over;
    stage.data.board = stage.input.down('board') && !levels.offer && !over;   // cards of upgrades need the same place
    stage.data.peek = stage.input.down('board') && !over && levels.taken.length ? stage.data.peek ?? [8, 8] : null;   // the mouse goes over the upgrades in the corner, see ui/levels.js
  }
  // What was bought goes into the hands at once, a new weapon comes up by itself. Only the bare pistol is left for a new game
  pack.on(got => shooter.equip().then(() => { const i = shooter.list.findIndex(w => w.id === got); if (i >= 0) shooter.use('weapon-' + i); }).catch(console.error));
  const journey = createJourney({
    people, led: () => party.guest, others: () => enemies.live, say: (...a) => say(...a), feel: force => stage.senses.feel({ shake: [0.1, 0.55, 0.05] }, force), may: () => !over, stop: () => inShop() ? 0 : SHOP + journey.floor, pick: n => place.map.pick(n),
    build: seed => nextFloor(seed), arrive: floor => arrive(floor),
    onRide(floor, seed) { if (stage.ui.screen === 'arena-shop') stage.show('arena-away'); stage.data.hint = stage.data.message = ''; if (party.hosting && runs()) party.say('ride', { floor, seed }); },
    onFloor(n) { stage.data.floor = n; if (inShop()) { stage.data.round = stage.data.message = tr('Merchant'); flash = 2.6; return; } if (stage.data.wave) stage.data.round = tr('Floor {0}', n); if (stage.data.wave) waiting = REST; else waiting = 5; stage.data.message = tr('Floor {0}', n); flash = 2.6; }
  });
  // A boss comes in the dark, the siren is heard from the nearest red light
  const alarm = createAlarm({
    falls: () => shooter.sfx.play('power-off', {}),
    siren(force) { const p = stage.person.position, [at] = [...place.made?.beacons ?? []].sort((a, b) => a.distanceToSquared(p) - b.distanceToSquared(p)); if (at) say('siren', { force }, at); }
  });
  let dark = Infinity;   // since when in the time of the film: a boss is the last on its floor, so all that comes later was in the alarm
  const shines = (dt, heard = false) => { alarm.update(dt, heard); place.made?.mood?.(alarm.mood, stage.scene); place.made?.update?.(dt, stage, [...enemies.live, ...people()].map(o => o.position), say); };
  const calm = () => { alarm.reset(); dark = Infinity; shines(0); };
  let awaited = Object.hasOwn(maps.MAPS, room?.map ?? '') ? { map: room.map, seed: Number.isInteger(room.seed) && room.seed > 0 ? room.seed : 0 } : null;   // where this player is about to come, until they are there
  const chosen = () => party.map ?? awaited?.map ?? settings.now.undead, seedOf = at => at?.map.plan?.seed ?? 0, inShop = () => isShop(seedOf(place));   // the host says which map and which floor of it
  const ear = at => { const p = from.copy(at).applyMatrix4(stage.person.camera.matrixWorldInverse), distance = p.length(); return { distance, pan: distance ? 0.8 * p.x / distance : 0 }; };
  // From a place, or from a zombie: then it goes with its mouth, or with its feet for what they do, as long as it sounds
  const LOW = /step|dig|quake|fall/;
  const say = (id, values, at) => {
    const one = at.frames && at, foot = one && LOW.test(id), spot = new Vector3();
    if (one) spot.setFromMatrixPosition(one.frames.head); else if (at.isVector3) spot.copy(at); else spot.set(at.x ?? at[0], at.y ?? at[1], at.z ?? at[2]);
    const where = !one ? spot : foot ? one.position : () => spot.setFromMatrixPosition(one.frames.head);
    shooter.sfx.play(id, { ...values, distance: ear(foot ? one.position : spot).distance }, { at: where });
  };
  // The game has no end but the fall, so the best is kept on the way: whoever closes the page in the thirtieth wave does not lose it
  function keep() {
    const { score, wave: n } = stage.data;
    if (!testing.counts || together) return;   // a record is what one can do alone
    if (score > bestScore(place.id)) keepBest(place.id, score);
    keepWave(place.id, n);
  }
  // What the whole game brings, also to those who leave it before they fall
  function settle() {
    const { data } = stage, record = testing.counts && !together && data.score > before;
    keep();
    telemetry.tell('zombies_finished', { map: place.id, wave: data.wave, score: data.score, friends: together });
    if (data.wave) asking.played('zombies');
    pay(forArena({ waves: Math.max(0, (wave && !wave.boss ? data.wave - 1 : data.wave) - since), record }));
    return record;
  }
  // Everything a fight left in the map: blood, holes, cases, magazines, broken walls and glass. Boxes stay
  function tidy() { mess = 0; blood.clear(); place.crumble.clear(); place.panes.clear(); shooter.tidy(); scorches(stage.scene).clear(); mates.tidy(); enemies.tidy(); }
  function reset() {
    unstand(); calm();
    if (stage.data.begun && !over && stage.data.wave) settle();
    ended = null; reels.forget(); film.reset(); ending = 0; enemies.tame = false;
    if (down) rises(1, false); spectate.leave();
    testing.reset();
    joined = together = false; crewed = null; since = slow = lag = lying = up = 0; began = cause = ''; said = null; asks.clear();
    before = bestScore(place.id);
    enemies.clear(); wave = null; waiting = 3; over = false; wounds.clear(); tidy(); upgrades.reset(); powers.reset(); levels.reset(); shooter.asked = shooter.talks = near = false; thing = null; label = ''; uses.reset(); burnt = burning = rested = mending = 0;
    Object.assign(stage.data, { hp: PLAYER.health, max_hp: PLAYER.health, wave: 0, round: tr('Wave {0}', 1), boss: null, bosses: 0, floor: 1, level: 1, left: 0, kills: 0, heads: 0, falls: 0, score: 0, earned: 0, message: '', hint: '' }); fought = 0; climb = false;
    const { person } = stage; cabin(); person.yaw = place.map.yaw ?? 0; person.pitch = 0; person.leaning = 0; person.crouching = false;
    boxes.clear(); need.reset(); supply.reset(); wanted = ['ammo']; again = told = 0; stage.data.hints = [];
    shop.reset(); pack.reset(); counter.open(); stage.data.cash = 0; shooter.renew(); focus.reset(); combo.reset(); frames.clear();
  }
  // ---- Maps are made when they are wanted, and kept
  async function make(id, calm = null, seed = undefined, storey = 1) {   // seed = the number a floor is made from, place.map.plan.seed, none = a new one
    const { map, place: made, kit } = await makeMap(id, { calm, load: id => maps.loadMap(id, seed, storey) });
    kit.panes.onBurst = ({ point, area }) => say('glass-break', { force: Math.min(1, 0.5 + area / 8) }, point);
    const { old, surround } = surroundOf(made.made?.surround ?? kit.surround);
    for (const o of made.made?.moving ?? []) o.onMove = (box, by) => enemies.lifted(box, by);   // platforms, see maps/tower/lifter.js
    // What somebody else breaks comes as a message
    for (const [of, type] of [[kit.crumble, 'chip'], [kit.panes, 'glass']]) { of.counts = who => !mates?.owns(who); of.onBreak = bite => { if (runs()) party.say(type, bite); }; }
    return Object.assign(made, { map, old, surround, crumble: kit.crumble, panes: kit.panes, floors: [...made.floors ?? [], ...made.made?.floors ?? []] });
  }
  // seed = the same floor as somebody else has, 0 = any
  async function prepare(id, seed = 0) {
    if (places.has(id) && seed && seedOf(await places.get(id).catch(() => null)) !== seed) { const old = places.get(id); places.delete(id); old.then(o => { if (o !== place) stage.drop(o); }, () => {}); }
    if (!places.has(id)) { const made = make(id, null, seed || undefined); places.set(id, made); made.catch(() => places.delete(id)); }
    return places.get(id);
  }
  // Doors and machines of the map that the player works with a key
  const uses = createUses({ list: () => place?.made?.uses, tell: (i, to) => { if (runs()) party.say('use', { i, to, seed: seedOf(place) }); } }), BUSY = 2;   // m within which a zombie matters more, then the key kicks
  let thing = null, label = '';   // what is in reach and what the key does with it
  const wet = () => blood.surround({ things: [...place.old.filter(o => !o.userData.pane), ...place.made?.seen ?? []], walls: place.walls });
  // Up onto what is not too high, on maps that are made for it, but never out of them
  function climbs() { stage.person.climbs = place.map.climbs ? { within: place.map.area } : null; }
  function into(next) {
    calm();
    const { old } = place, there = stage.visit(next);
    place = stage.map = next; stage.air = next.air;
    journey.begin(place);
    climbs();
    shooter.move({ ...next, old }); journey.opened(() => uses.opened(() => enemies.enter(place.map, place.made?.rooms, place.made?.metal))); boxes.enter(place.map); wet(); mates.move({ ...place, old });
    shares();
    merchant.enter(place.map.plan); visited = false;
    return there;
  }
  // ---- Floors: the next one is made while the lift goes, the one before is gone for ever
  function shares() { party.pick({ map: place.id, seed: seedOf(place) }); find.offer(isHorde, { map: place.id, seed: seedOf(place) }); }
  async function nextFloor(seed) { const { id } = place, floor = await make(id, () => new Promise(done => setTimeout(done)), seed, journey.floor); await stage.prepare(floor); if (isShop(seed)) await merchant.ready(); return Object.assign(floor, { leave: () => stage.drop(floor) }); }
  async function arrive(floor) {
    const before = place, there = into(floor);
    places.set(place.id, Promise.resolve(place));
    film.reset(); tidy();   // the floor of those moments is gone
    await there;
    stage.drop(before);
    if (party.guest && joined) party.say('sync');   // what came to this floor meanwhile
  }
  // Another map or, for a guest, the same one as the host has
  const wrong = () => chosen() !== place.id || party.guest && party.seed > 0 && party.seed !== seedOf(place);
  async function change() { hurry(true); try { await changes(); } finally { hurry(false); } }   // only a picture of the map is seen meanwhile, see duel/veil.js
  async function changes() {
    while (wrong()) {
      const id = chosen(), seed = party.seed, next = await prepare(id, seed);
      if (chosen() !== id || party.seed !== seed) continue;
      const before = place, there = into(next);
      reset(); stand();
      await there;
      if (before.id === id) stage.drop(before); else if (before !== place) stage.forget(before);   // one map at a time is on the graphics card
    }
  }
  function follow() {
    clearTimeout(soon);
    stage.data.record = record();
    if (stage.data.begun) return;   // the game that goes on keeps its map
    stage.data.loading = !!changing || wrong();
    if (changing || !stage.data.loading) return;
    soon = setTimeout(() => { changing = change().catch(e => { console.error(e); if (party.guest) { party.leave(); stage.show('arena-ready'); } else settings.set('undead', place.id); }).finally(() => { changing = null; follow(); }); }, REST_OF_CHOICE);
  }
  const record = () => { if (find.on) return stage.data.search; const best = bestScore(chosen()), wave = bestWave(chosen()); return best ? wave ? tr('Best here: {0} points, wave {1}', best, wave) : tr('Best score here {0}', best) : 'Hold out as long as you can'; };
  // ---- Before it begins: some of them look at whoever chooses the map
  function stand() {
    enemies.clear(); lobby = true; body.show(false); journey.rest();
    const { eye, look, fov, left, right, back } = pairOf({ show: place.map.show, walls: place.walls, fighters: 4 }), wide = stage.person.camera.aspect;
    if (!inShop()) [left, right, ...back].forEach(([x, z], i) => { const a = Math.atan2(x - eye[0], z - eye[2]) + (i % 2 ? -0.3 : 0.3); enemies.add(LOBBY[i], { at: [x, z], way: [-Math.sin(a), -Math.cos(a)], wide: 0 }); });
    camera.position.set(...eye); camera.lookAt(...look); camera.fov = fov; camera.aspect = wide;
    camera.setViewOffset(wide, 1, -Math.max(0, Math.min(0.41, wide / 2 - 0.4)), 0.03, wide, 1);   // as in duel/lobby.js: they stand right of the menu
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    for (let i = 0; i < 15; i++) enemies.update(1 / 30, false);
    stage.eyes = camera;
  }
  // ---- Together: party.js says who is there and carries what happens, mates.js shows them. The host decides about waves, bosses, boxes and floors, a guest only hears of them
  function people() { return [...down || over ? [] : [stage.person], ...mates.people()]; }
  const crowd = () => 1 + mates.list.length, nameOf = seat => party.nameOf(seat) || tr('Player {0}', seat + 1), idle = () => ({ ...stateOf(stage, 0), present: false, seed: seedOf(place) });
  // Who is here for the menu before a game, see duel/view.js. The others may already be in it
  function attending() {
    const me = { id: 0, me: true, name: names.now.me, host: party.live && party.hosting, ping: null };
    return [me, ...party.live ? party.others.map(seat => ({ id: seat, name: nameOf(seat), host: seat === 0, playing: !!party.of(seat)?.present, ping: Math.round((party.hosting || seat ? party.pingOf(seat) : party.ping) * 1000) })) : []];
  }
  function changed() {
    if (!stage?.data) return;
    const { data } = stage, live = party.live;
    Object.assign(data, { net: party.status, friend: party.text, running: party.guest && !!party.of(0)?.present, code: party.code, guest: party.guest, unknown: party.unknown, standing: online() ? 'The game goes on' : 'Paused', invite: party.code ? tr('Code for a friend: {0}', party.code) : '', calls: party.code });
    data.people = attending();
    if (!live) { data.mates = []; data.ping = ''; }
    mates?.tend();
    goesOn(); follow();
  }
  { let who = ''; settings.on(now => { if (now.access === who) return; who = now.access; party.opens(); }); }
  // Nothing stops under a menu while others play
  function goesOn() { if ((online() || stage.ui?.screen === 'arena-shop') && runs() && stage.loop.running) { stage.loop.paused = false; stage.sfx.mute(false); } }
  // Somebody unknown who looks for others too, see game/finding.js. The player may fight alone meanwhile
  find.hear(() => { if (!stage?.data) return; Object.assign(stage.data, { search: find.on ? tr('Searching for players') : '' }); follow(); });
  // Out of the game and before a new one. The others go on, but not without the host
  function quit() { if (party.hosting && runs()) party.say('over'); if (!stage.data.begun) return; reset(); stage.data.begun = false; stand(); }
  function alone() { party.leave(); }
  function play(again) {
    if (party.guest) return;   // only the host begins
    if (['failed', 'left', 'page'].includes(party.status)) party.leave();
    reset();
    if (party.on) stage.data.begun = true;   // the others may answer before the screen has changed
    if (online()) party.say('game', { ...standing(), fresh: true });   // before a ride begins
    journey.start(again || inShop() || journey.high);   // nobody begins at the merchant, or high up in the skyscraper
    stage.enter('arena');
  }
  // The host has begun, or this guest came into the middle: from the menu before a game or from the results straight into it
  const waits = () => stage.loop.running && !changing && (over || !stage.data.begun && !stage.data.loading && lobbied(stage.ui.screen));
  function taken(d) {
    if (!party.guest) return;
    if (waits()) { reset(); stage.data.begun = true; journey.start(false); pull(stage, 'arena'); }
    enters(d).catch(console.error);
  }
  // Where a game begins: all of them in the cabin, each in another corner
  function cabin() { const [x, z] = place.start, n = party.seat, far = online() ? 0.55 : 0; stage.person.position.set(x + (n % 2 ? far : -far), 0, z + (n > 1 ? far : -far)); }
  // How the game stands, for who comes and a few times a second
  const phaseOf = () => wave ? wave.boss ? 'boss' : 'fight' : journey.riding ? 'ride' : inShop() ? 'shop' : journey.busy || climb ? 'lift' : isBossAfter(stage.data.wave) && fought !== stage.data.wave ? 'boss-wait' : slow > 0 && slow < RISES.waits ? 'choose' : 'wait';
  const nowIs = () => { const { data } = stage; return { phase: phaseOf(), n: data.wave, wait: Math.round(Math.max(0, waiting) * 10) / 10, left: data.left, alarm: alarm.on, uses: uses.states, floor: journey.floor, bosses: data.bosses, boss: wave?.boss && data.boss ? { id: wave.boss, hp: Math.max(0, data.boss.hp), whole: data.boss.whole } : null }; };
  const standing = () => ({ now: nowIs(), herd: enemies.describe(), boxes: boxes.lying, seed: seedOf(place), fresh: false, level: levels.level });
  // Everything at once: the game of the host begins, this guest comes into it, or something was missed
  async function enters(d) {
    if (!party.guest || !stage.data.begun || lobby || over || held) return;
    const first = !joined || d.fresh;
    if (d.seed && d.seed !== seedOf(place) && !journey.riding || party.map && party.map !== place.id) {
      held = [];
      try {
        stage.data.hint = tr('Loading…');
        const before = place, next = await make(party.map ?? place.id, null, d.seed || undefined, d.now?.floor);
        if (!party.guest || lobby) { stage.drop(next); return; }
        const there = into(next);
        places.set(place.id, Promise.resolve(place)); if (before.id !== place.id) places.delete(before.id);
        await there; stage.drop(before);
      } finally { const all = held; held = null; queueMicrotask(() => { for (const [type, more, seat] of all) if (runs()) hears[type]?.(more, seat); }); }
    }
    const { data } = stage, { now } = d;
    if (first) {
      reset(); joined = together = true; since = Math.max(0, now.phase === 'fight' ? now.n - 1 : now.n);
      journey.start(false); journey.land(now.floor, d.seed);
      Object.assign(data, { wave: now.n, bosses: now.bosses, floor: now.floor, hint: '', round: isShop(d.seed) ? tr('Merchant') : now.floor > 1 ? tr('Floor {0}', now.floor) : tr('Wave {0}', Math.max(1, now.n)) }); waiting = now.wait;
      if (!d.fresh) levels.lend(Math.max(0, d.level - 1));
      if (now.phase === 'lift' || now.phase === 'shop') journey.call();
    }
    for (const look of d.herd) enemies.come(look);
    const there = boxes.lying.map(b => b.i);
    for (const { i, x, z } of d.boxes) if (!there.includes(i)) boxes.place(i, x, z);
    for (const i of there) if (!d.boxes.some(b => b.i === i)) boxes.drop(i);
    said = now; uses.follow(now.uses, true);
  }
  // What the others say, see WORDS of party.js
  const hears = {
    now(d) { said = d; if (d.floor === journey.floor && !journey.riding) uses.follow(d.uses); },
    use({ i, to, seed }) { if (seed === seedOf(place)) uses.hear(i, to); },
    add: look => enemies.come(look), gone: ({ net }) => enemies.gone(net), blow: ({ net, blow }) => enemies.blown(net, blow), spit: ({ net, balls, harm }) => enemies.spits(net, balls, harm), burst: ({ net }) => enemies.bursts(net), short: ({ net }) => enemies.shorted(net), rage: ({ all }) => enemies.maddens(all),
    grip: ({ net, on }, seat) => { if (seat !== party.seat) enemies.grips(net, on ? mates.of(seat)?.foe?.person ?? null : null); },
    harm: (h, seat) => enemies.harmed(h, seat === party.seat ? null : seat),
    clear: ({ boss }) => cleared(boss),
    call() { journey.call(); },
    ride({ floor, seed }) { if (down) rises(RISES.cleared, false); cabin(); journey.go(floor, seed); },
    over() { finish(cause || 'They got you'); },
    box: ({ i, x, z }) => boxes.place(i, x, z), took({ i, part }, seat) { const p = boxes.list[i]; if (!p?.on) return; boxes.drop(i); const text = part && gets(p.what, part); if (text) shows(p.what, `${nameOf(seat)}: ${text}`); },
    blast({ at, normal, id }, seat) { const blast = { at: new Vector3(...at), normal: new Vector3(...normal), id }; mates.of(seat)?.foe?.shooter.blow(blast); boom(stage, shooter.sfx, blast.at); },
    chip: bite => place.crumble.apply(bite), glass: bite => place.panes.apply(bite)
  };
  // The waves of a guest: whatever the host says
  function hear(dt) {
    const { data } = stage, d = said;
    if (!joined || !d) return;
    const { phase, n } = d, key = phase + n;
    if ((phase === 'fight' || phase === 'boss') && began !== key) { began = key; data.wave = n; wave = phase === 'boss' ? bossRound(n) : waveOf(n); wave.list = []; if (phase === 'boss') fought = n; wave.alarm = d.alarm; starts(); }
    alarm.set(!!wave && d.alarm);
    if (wave) {
      if ((wave.shown -= dt) < 0) data.message = data.hint = '';
      if (wave.boss && d.boss) data.boss = { name: BOSSES[d.boss.id].name, hp: d.boss.hp, whole: d.boss.whole };
      return;
    }
    if (data.wave && (rested += dt) > BREATH && levels.open()) { data.hint = ''; return; }
    data.hint = journey.riding ? '' : phase === 'shop' ? inShop() ? shopping() : '' : phase === 'lift' ? journey.open ? tr('The lift is waiting') : '' : phase === 'choose' ? tr('Waiting for the others') : phase === 'ride' || rested < BREATH ? '' : soonIs(phase === 'boss-wait', d.wait);
  }
  const soonIs = (boss, s) => boss ? tr('Something big is coming in {0}', Math.max(1, Math.ceil(s))) : stage.data.wave ? tr('Next one in {0}', Math.max(1, Math.ceil(s))) : '';
  // The player lies there until somebody comes, or until the wave is over
  function falls(why) {
    down = true; stage.data.falls++; up = 0; stood = 0; cause = why;
    sinks(); film.fell('me', why);
  }
  function sinks() {
    const { person } = stage, { x, y, z } = person.position, s = Math.sin(person.yaw), c = Math.cos(person.yaw);
    down = true;
    body.fall({ part: 'chest', way: new Vector3(s, 0, c), power: 1 });
    shooter.letGo(); shooter.letFall(new Vector3(-s, 0.8, -c));
    person.hand.visible = false; body.show(false);
    shooter.sfx.play('body-fall', { force: 0.9, ground: underfoot(place, person) }, { delay: 0.4 });   // when the eyes come down
    person.focus = { eye: [x + 0.25 * s, y + 0.2, z + 0.25 * c], yaw: person.yaw, pitch: 0.14, fov: person.fov };
    stage.data.hints = []; told = 0;
  }
  // wakes = gets up from the ground, false = stands there at once
  function rises(share = 1, wakes = true) {
    const { person, data } = stage;
    down = data.watching = false; up = 0; spectate.leave(); film.rose('me'); wounds.clear(); focus.fresh();
    for (const action of ['aim', 'run']) stage.input.off(action);   // where one press begins them
    person.focus = null; if (wakes) person.wake(); else person.stand();
    person.hand.visible = true; body.rise({ blend: wakes ? RISES.blends : 0 }); body.show(true);
    if (wakes) { const ground = underfoot(place, person); shooter.sfx.play('crawl', { force: 0.7, ground }); shooter.sfx.play('step', { force: 0.4, ground }, { delay: 0.75 }); }
    shooter.renew({ keep: true, same: true });
    data.hp = data.max_hp * share; data.hint = data.message = '';
  }
  // While the player lies there: a camera behind one of the others, and whether somebody helps
  function lies(real, s) {
    const { data } = s;
    stood += real;
    if (stood > 1.6) {
      const fight = mates.list.filter(m => !m.down).map(m => m.foe);
      if (fight.length && !fight.includes(spectate.who)) spectate.follow(fight[0]);
      if (spectate.who) { spectate.pick(s.input, s.ui.screen === 'arena' ? fight : []); spectate.turn(s.input.down('shove')); spectate.frame(real); }
      const m = mates.list.find(m => m.foe === spectate.who), of = m && party.of(m.seat);
      data.watching = !!spectate.who; data.watched = of ? { name: nameOf(m.seat), mask: maskOf(m.seat), hp: m.down ? 0 : of.hp, max_hp: of.max, ...spectate.about(false) } : null;
    }
    up = Math.max(0, Math.min(1, up + (mates.helps(s.person.position) ? real : -real) / RISES.takes));
    data.message = tr('You are down'); data.hint = up > 0 ? '' : tr('Somebody has to come and get you up');
    if (up >= 1) rises(RISES.health);
  }
  // What `hud-revive` shows to both: the one who lies there and the one who gets them up. The part comes from who lies there, their game counts it
  function reviving({ person: { position: p } }) {
    if (over || !party.live || !runs()) return null;
    const m = down ? mates.helps(p) : mates.helped(p), name = m && nameOf(m.seat);
    if (down) return up > 0 ? { text: name ? tr('{0} gets you up', name) : tr('Nobody holds you'), up, left: name ? (1 - up) * RISES.takes : null } : null;
    const share = m && party.of(m.seat)?.up || 0;
    return m && { text: tr('You get {0} up', name), up: share, left: (1 - share) * RISES.takes };
  }
  // Every picture of a game with others: who is where, and what the host tells
  function meets(real, mine, s) {
    const { data, person } = s, { position: p } = person;
    if (mine) { vy = (p.y - high) / mine; high = p.y; }
    spoke = true;
    mates.see(party.live && runs(), seedOf(place));
    if (!party.live) return;
    const { load } = shooter;
    party.tell(real, { ...stateOf(s, vy, shooter.lit), present: !over && !lobby, down, up, hp: data.hp, max: data.max_hp, seed: seedOf(place), crowd: upgrades.crowd, sooner: upgrades.sooner, mags: Math.min(9, shooter.magazines), level: levels.level, kills: data.kills, heads: data.heads, falls: data.falls, score: data.score, ping: Math.round(party.ping * 1000), busy: !wave && levels.waiting > 0, light: carries(), rounds: load.count + load.chamber, spare: load.spare ?? 0, cash: shop.cash, slows: focus.who === 'me', focus: focus.who === 'me' ? focus.left : focus.full ? 1 : Math.min(0.99, focus.energy) });
    if (mates.list.length) together = true;
    if (online() && runs()) crewed = everybody();
    data.mates = mates.list.map(({ seat, down }) => { const { hp, max, up, rounds, spare, level, cash, focus, slows } = party.of(seat); return { name: nameOf(seat), mask: maskOf(seat), hp: down ? 0 : hp, whole: max, down, up, level, rounds, spare, cash, focus, slows, weapon: party.kitOf(seat)?.held, taken: cardsOf(party.takenOf(seat)) }; });
    data.ping = party.status === 'here' ? `${Math.round(party.ping * 1000)} ms` : '';
    if (!party.hosting || !runs()) return;
    party.drive(real, () => enemies.where());
    if ((tells -= real) <= 0) { tells = TELLS; party.say('now', nowIs()); }
    if (asks.size && !journey.riding) { for (const seat of asks) party.say('game', standing(), { to: seat }); asks.clear(); }
    lying = down && !mates.people().length ? lying + real : 0;
    if (lying > SAYS_OVER) { party.say('over'); finish(cause); }
  }
  const maskOf = seat => faceOf(party.kitOf(seat)?.look);   // for the picture of a player
  // What everybody did in this game, for the scoreboard: while its key is held and at the end
  function everybody() {
    const { data } = stage, many = online(), me = { name: names.now.me || tr('You'), mask: faceOf(settings.now), me: true, down, kills: data.kills, heads: data.heads, score: data.score, falls: data.falls, combo: shield() || '0 %', ping: party.hosting ? 'host' : `${Math.round(party.ping * 1000)} ms` };
    return [me, ...!many ? [] : party.others.map(seat => { const o = party.of(seat), here = !!o?.present; return { name: nameOf(seat), mask: maskOf(seat), down: !here || o.down, kills: o?.kills ?? 0, heads: o?.heads ?? 0, score: o?.score ?? 0, falls: o?.falls ?? 0, ping: !here ? 'in the menu' : seat === 0 ? 'host' : `${o.ping} ms` }; })].sort((a, b) => b.kills - a.kills || b.score - a.score);
  }
  const tableOf = (men, columns) => { const { data } = stage; return { title: [tr('Floor {0}', data.floor), data.wave ? tr('Wave {0}', data.wave) : ''].filter(Boolean).join('   ·   '), columns: men.length > 1 ? columns : ALONE, sides: [{ men }], men: men.length, note: men.length > 1 ? tr('Killed together: {0}', men.reduce((n, m) => n + m.kills, 0)) : '' }; };
  function showBoard(g, w, h, { data }) { if (data.board && !over) paintBoard(g, w, h, { ...tableOf(everybody(), TOGETHER), code: party.code, wide: 300 }); }
  function unstand() { if (!lobby) return; lobby = false; body.show(true); if (stage.eyes === camera) stage.eyes = null; }
  // What the player took changes what does not ask by itself
  upgrades.onTake = id => {
    const { data, person } = stage, { player } = FIGHTERS, { speed: k, health, reload, rounds, steady } = upgrades, more = health - data.max_hp;
    data.max_hp = health; data.hp = Math.min(health, data.hp + Math.max(0, more));
    if (id === 'patch-up') data.hp = health;
    if (id === 'second-wind') mending += health * UPGRADES[id].gives.mends;   // it was taken after a wave, so it helps at once
    person.tune({ speed: player.speed * k, runSpeed: player.runSpeed * k, aimSpeed: player.aimSpeed * k, lowSpeed: player.lowSpeed * k });
    const larger = rounds > shooter.boost.rounds;
    shooter.boost = { reload, rounds, steady };
    if (larger) shooter.refill();
    supply.more = upgrades.carry; supply.box = upgrades.box; supply.keeps = upgrades.thrift;
    if (id === 'resupply') gains(Infinity, true);
    if (id === 'air-drop') gains(UPGRADES[id].gives.drop, true);   // it was taken after a wave, so it helps at once
  };
  // Rounds that come by upgrades and not out of a box
  function gains(magazines, every = false) {
    const n = shooter.gain(magazines, every);
    if (!n && !every) return;
    shooter.sfx.play('box-ammo', { force: every ? 0.8 : 0.35 });
    if (n && !enemies.held) { stage.data.hints = [['', tr('+{0} rounds', n)]]; told = 1.6; }
  }
  const pay = all => { if (!testing.counts) return; const n = Math.round(all * upgrades.brass); stage.data.earned += collection.earn(n); if (n) shooter.sfx.play('brass-earned', { much: Math.min(1, n / 60) }); };
  // one = who did it, null = the player or `acid` on the ground
  function hurt(harm, one = null, by = '') {
    if (over || down || stage.person.tumble?.wakes || testing.peace && !party.guest && (one || by)) return;
    if (one || by) { if (powers.saves(by !== 'acid')) return; harm *= upgrades.hurts * combo.harm * powers.guard; }
    harmed += harm;
    if (by === 'acid') { burnt += harm; if (burning > 0) return; harm = burnt; burnt = 0; burning = BURNS; }
    const { data, person } = stage;
    data.hp = Math.max(testing.immortal ? 1 : 0, data.hp - harm);
    wounds.hurt(stage, (one ?? person).position, harm);
    if (data.hp > 0 || powers.rises()) return;
    if (!one && !by) tell('own');
    const why = one || by ? 'They got you' : 'You shot yourself';
    if (mates.list.length) falls(why); else { if (party.hosting) party.say('over'); finish(why); }
  }
  function finish(why) {
    if (over) return;
    over = true;
    const { data } = stage, record = settle();
    data.result = why;
    data.message = data.hint = ''; data.watching = false; data.hints = []; data.peek = null; data.board = false;
    data.combo = shield() || tr('none');
    data.fresh = record;   // the score is a new record
    data.best = record ? tr('{0}, a new one', data.score) : before;
    data.furthest = bestWave(place.id);
    const men = party.guest || party.hosting ? everybody() : crewed ?? everybody();   // when the host has left nobody is there any more
    data.table = tableOf(men.map(m => ({ ...m, down: false })), ENDED);
    shooter.letGo(); shooter.asked = false; reels.soon();
    // The fall is still seen, then the film and after it the results
    if (data.hp <= 0 && !down) { sinks(); film.fell('me', why); }
    enemies.free(); enemies.tame = true;   // they come, but it is over
    ending = Math.max(0.01, film.waits);
    ended = () => { ended = null; ending = 0; reels.stop(); film.stop(); reels.ends(); spectate.leave(); mates.tend(); if (stage.ui.screen !== 'arena-over') stage.show('arena-over'); music.end(record); };
  }
  let ended = null;   // shows the results, once
  // After the end of a game, instead of it
  function ends(dt, real, mine, s) {
    if (film.on) {
      film.hold(s.input.down('jump') || s.input.down('fire'));
      if (film.skipped || !reels.frame(real)) ended();
      return;
    }
    focus.update(real, mine, s.person); shines(dt); place.crumble.update(dt); place.panes.update(dt);
    mates.helping(mine, { body, down });   // lets go of whoever was being got up
    body.pose(mine, shooter.gun.hands.arms);
    mates.update(dt, { x: s.person.position.x, eye: s.person.position.y + s.person.height, z: s.person.position.z });
    enemies.update(dt);
    shooter.after(mine, s); body.draw(mine); blood.update(dt); focus.apply(s, pace); wounds.update(real); music.update(real);
    film.record(Math.max(dt, mine), real);
    if ((ending -= dt) > 0) return;
    let on = false;
    spectate.leave(); focus.fresh();
    try { on = reels.begin(); } catch (e) { console.error(e); reels.stop(); film.stop(); }
    if (!on) ended();
  }
  // One of data.films, then the menu it was chosen from
  function watchFilm(i) { const { screen } = stage.ui; if (!over || ended || !reels.pick(i)) return; chose = screen; stage.enter('arena'); }
  function watched() { reels.stop(); stage.show(chose); }
  // What is in a box for this player, or a part of it, '' = there is no room for it. Who lies there is got up by a friend, not by first aid
  const carries = () => shooter.list.some(kind => supply.room(kind) > 0);
  function gets(what, part = 1) {
    const { data } = stage;
    if (over) return '';
    if (what === 'aid') {
      const heal = down ? 0 : Math.min(data.max_hp - data.hp, data.max_hp * SUPPLY.heals * upgrades.aid * part);
      if (heal < 1) return '';
      data.hp += heal;
      return tr('+{0} health', Math.round(heal));
    }
    const n = shooter.restock(part);
    return n === null ? '' : n ? tr('+{0} rounds', n) : tr('Rounds for the other weapon');
  }
  function shows(what, text) { stage.data.hints = [['', text]]; told = 1.6; shooter.sfx.play(what === 'aid' ? 'box-aid' : 'box-ammo', { force: 1 }); }
  // A box belongs to who takes it. With an upgrade the others get a part of it too, then it can be taken for them alone: they hear of it as 'took'
  function take(what) {
    if (over) return false;
    const text = gets(what), wanted = m => { const s = party.of(m.seat); return what === 'aid' ? !m.down && s.max - s.hp >= 1 : s.light; };
    if (!text && !(upgrades.gift && mates.list.some(wanted))) return false;
    shows(what, text || tr('For your friends'));
    return true;
  }
  const wants = () => enemies?.held ? [[keys.name('shove'), 'Push it off']] : near ? [[keys.name('kick'), 'Talk to the merchant']] : thing ? [[keys.name('kick'), label]] : [];   // what the player should do right now
  function bring(dt) {
    const { data } = stage;
    if (told > 0 && (told -= dt) <= 0) data.hints = wants();
    if (over || party.guest || inShop()) return;
    const all = mates.list.filter(m => !m.down).map(m => ({ person: m.foe.person, ...party.of(m.seat) })), poor = all.reduce((a, b) => b.mags < a.mags ? b : a, { person: stage.person, mags: down ? Infinity : shooter.magazines });   // for all who stand
    need.sooner = Math.max(upgrades.sooner, ...all.map(o => o.sooner));
    for (const { what, near } of need.update(dt, { on: !!wave, magazines: poor.mags, health: Math.min(down ? 1 : data.hp / data.max_hp, ...all.map(o => o.hp / o.max)), ammo: boxes.count('ammo') + wanted.filter(w => w !== 'aid').length, aid: boxes.count('aid') + wanted.filter(w => w === 'aid').length })) wanted.push(near ? 'near' : what);
    if (!wanted.length || (again -= dt) > 0) return;
    again = 0.4;
    const [what] = wanted;
    if (boxes.put(what === 'near' ? 'ammo' : what, enemies.flow, what === 'near', poor.person)) wanted.shift();
  }
  // From where: one of the nearest gates the player does not stand in front of, so that nobody walks for a minute
  function gateFor(kind) {
    const all = people(), { x, z } = (all[Math.floor(Math.random() * all.length)] ?? stage.person).position, off = (g, p) => Math.hypot(g.at[0] - p.x, g.at[1] - p.z), far = place.map.gates.filter(g => g.kind !== 'window' || kind !== 'crawler' && !KINDS[kind]?.beast && !BOSSES[kind]).filter(g => all.every(o => off(g, o.position) > FAR)).map(g => ({ g, d: off(g, { x, z }) })).sort((a, b) => a.d - b.d).slice(0, FEW);
    return far[Math.floor(Math.random() * far.length)]?.g;
  }
  // A curse calls more of the same ones
  const more = list => longer(list, Math.max(upgrades.crowd, ...mates.list.map(m => party.of(m.seat).crowd)));
  // wave and data.wave are set: what a new one means for this player
  function starts() {
    const { data } = stage, { boss } = wave;
    wave.shown = 2.4; enemies.wave = wave; powers.wave(); witness.fresh(); harmed = 0;
    data.round = boss ? tr('Boss') : tr('Wave {0}', data.wave); data.message = boss ? tr(BOSSES[boss].name) : data.round; data.hint = wave.alarm ? tr('The power is out') : '';
    alarm.set(!!wave.alarm); if (wave.alarm) dark = film.time;
    shooter.sfx.play('wave-start', { force: 1 });
  }
  function cleared(boss) {
    const { data } = stage;
    shop.after();
    if (party.hosting) party.say('clear', { boss });
    wave = null; alarm.set(false); waiting = REST; rested = slow = lag = 0; mending = data.max_hp * upgrades.mends;
    if (down) rises(RISES.cleared);
    if (upgrades.sum('drop')) gains(upgrades.sum('drop'), true);
    levels.gain(needOf(levels.level) * upgrades.sum('homework'));
    if (boss) { levels.prize(); data.boss = null; data.bosses++; keep(); pay(forBoss(data.bosses)); data.message = tr('The boss is dead'); flash = 1; }
    else { keep(); pay(forWave(data.wave)); if (!together) tell('wave', { n: data.wave, shots: witness.shots, used: witness.used, harm: harmed }); data.message = tr('Clear'); }
    enemies.sweep(); mess = SINKS;
  }
  // ---- Grenades: whoever shot one takes its harm from the zombies and only from themselves, the others get the place and see it
  function goesOff(blast, gun) {
    breaks(place, blast, gun);
    if (runs()) party.say('blast', { at: blast.at.toArray(), normal: blast.normal.toArray(), id: blast.id });
    if (over || !stage.data.begun) return;
    const it = BLASTS[blast.id], solids = [...place.walls], at = heart(blast, solids);
    let met = 0, dead = false;
    for (const one of [...enemies.live]) {
      const share = caught(at, one.climb < 1 ? bodyOf(one).slice(1) : bodyOf(one), solids, it);
      if (!share) continue;
      met++;
      dead = enemies.wound(one, it.zombies * share * powers.harm, { way: away(at, one.position), power: 1 + 1.6 * share, throws: 2 + 8 * share, floors: share > 0.3 }) || dead;
    }
    if (met) wounds.mark(dead);
    const mine = down ? 0 : caught(at, bodyOf(stage.person), solids, it);
    if (mine) { toss(stage.person, away(at, stage.person.position), { throws: it.throws * mine, stun: it.stun * mine }); hurt(it.own * mine); }
  }
  // ---- The merchant: beside his counter a key opens the page menu/merchant.js, and the eyes go to him meanwhile
  const shopping = () => near ? '' : tr(visited && journey.open ? 'The lift is waiting' : 'Buy what you need, then take the lift');
  function trades() {
    const { person: { position: p }, data } = stage, [x, , z] = MERCHANT.face, was = near;
    data.cash = shop.cash; data.shopping = inShop();
    near = inShop() && !down && !journey.riding && Math.hypot(p.x - x, p.z - z) < MERCHANT.reach;
    const { person } = stage, before = label;
    thing = near || down || over || journey.riding || enemies.held || enemies.live.some(o => Math.hypot(o.position.x - p.x, o.position.z - p.z) < BUSY) ? null : uses.near(person);
    label = thing?.says() ?? ''; shooter.talks = near || !!thing;
    if ((near !== was || label !== before) && told <= 0) data.hints = wants();
    if (thing && stage.ui.screen === 'arena' && shooter.pressed(stage, 'kick')) uses.press(thing);
    if (near && !levels.offer && stage.ui.screen === 'arena' && shooter.pressed(stage, 'kick')) { visited = true; counter.open(); stage.show('arena-shop'); }
  }
  let faces = false;
  function facing(on) {
    if (on === faces) return;
    faces = on;
    const { person } = stage, [x, , z] = MERCHANT.face;
    person.focus = on ? { eye: [x, 1.6, z + 1.05], yaw: 0.36, pitch: -0.2, fov: 50 } : null;
    person.hand.visible = !on; body.show(!on);
  }
  counter.shop = shop;
  counter.onLook = (what, id) => { const kind = what === 'weapon' && carried.find(w => w.id === id); if (kind) shooter.fetch([kind]).catch(console.error); };   // so that it is there when it is bought
  counter.onDeal = done => { stage.data.cash = shop.cash; shooter.sfx.play(done === 'bought' ? 'brass-earned' : 'upgrade-taken', done === 'bought' ? { much: 1 } : { rarity: 0 }); if (done === 'bought') merchant.nod(); };
  function send(dt) {
    const { data } = stage;
    if (party.guest) { hear(dt); return; }
    // Nobody comes to the merchant. The lift waits since somebody has left it
    if (!wave && inShop()) {
      const choosing = data.wave && (rested += dt) > BREATH && levels.open();
      // Whoever wants nothing stays in the lift, and after a while it goes on by itself
      stays = journey.out || journey.state !== 'open' || choosing || stage.ui.screen !== 'arena' && !mates.list.length ? 0 : stays + dt;
      if ((journey.out || stays > STAYS) && !journey.busy) { journey.call(); party.say('call'); }
      data.hint = choosing || journey.riding ? '' : stays > 0 && !journey.busy ? tr('Buy what you need, or stay here and the lift goes on in {0}', Math.max(1, Math.ceil(STAYS - stays))) : shopping();
      return;
    }
    if (testing.holds) { if (wave) { wave = null; data.message = ''; alarm.set(false); } waiting = rested = BREATH; data.hint = ''; levels.open(); return; }
    if (!wave) {
      // The next wave waits until all upgrades are chosen
      const choosing = data.wave && (rested += dt) > BREATH && levels.open(), others = data.wave && mates.list.some(m => party.of(m.seat).busy);
      if (mates.list.length && rested > BREATH && slow < RISES.waits && (choosing || others)) { slow += dt; data.hint = choosing ? '' : tr('Waiting for the others'); return; }   // but not for ever
      if (choosing && !mates.list.length) { data.hint = ''; return; }
      slow = 0;
      // After a boss the lift comes, and nobody else before the player is on the next floor
      if (climb) { if (rested > BREATH) { climb = false; journey.call(); party.say('call'); } return; }
      if (journey.busy) { if (journey.open) data.hint = tr('The lift is waiting'); return; }
      // Those who are still on their way to this floor
      if (lag < RISES.waits && party.live && party.others.some(n => party.of(n)?.present && party.of(n).seed !== seedOf(place))) { lag += dt; data.hint = tr('Waiting for the others'); return; }
      const boss = isBossAfter(data.wave) && fought !== data.wave;
      waiting -= dt;
      data.hint = soonIs(boss, waiting);
      if (waiting > 0) return;
      wave = forPlayers(boss ? bossRound(data.wave) : waveOf(++data.wave), crowd()); gap = 0.8; if (boss) wave.alarm = !!place.made?.mood; else more(wave.list);
      starts();
    }
    if ((wave.shown -= dt) < 0) data.message = data.hint = '';
    gap -= dt;
    if (wave.list.length && gap <= 0 && enemies.live.length < wave.alive) {
      const gate = gateFor(wave.list[0]);
      const one = gate && enemies.add(wave.list[0], gate);
      if (one) {
        if (BOSSES[wave.list.shift()]) { one.data.health = wave.hurt ?? one.data.health; wave.whole ??= one.data.health; wave.big = one; data.boss = { name: BOSSES[wave.boss].name, hp: one.data.health, whole: wave.whole }; }
        gate.alarm?.(); gap = wave.gap * (0.6 + Math.random() * 0.8);
      } else gap = 0.3;
    }
    if (wave.big) {   // others come as long as it lives
      data.boss.hp = Math.max(0, wave.big.data.health);
      if (data.boss.hp > 0 && !wave.list.length && enemies.live.length <= wave.helpers) wave.list.push(wave.others[Math.floor(Math.random() * wave.others.length)]);
      if (data.boss.hp <= 0 && !wave.fell) { wave.fell = true; wave.list.length = 0; }
    }
    enemies.last = !wave.list.length;
    if (wave.list.length || enemies.live.length) return;
    if (wave.boss) { fought = data.wave; climb = true; }
    cleared(!!wave.boss);
  }
  let use = null;   // what an action of a screen does, for the pages of the menu too
  const page = createMenu(host, { act: id => use({ snd: QUIET }, 'do', id, stage), join: code => stage.join(code) });
  const stage = createStage3d(host, {
    look: LOOK,
    live: ['arena'], guard: true, away: 'arena-away', person: { x: 0, z: 0 },
    data: { keys: KEYS, sofar: () => ({ map: place?.id }), hints: [], fps: 0, hp: PLAYER.health, max_hp: PLAYER.health, wave: 0, round: '', boss: null, bosses: 0, floor: 1, level: 1, levels, left: 0, kills: 0, heads: 0, falls: 0, score: 0, earned: 0, cash: 0, message: '', hint: '', result: '', mates: [], people: [], unknown: false, watching: false, watched: null, ping: '', net: '', friend: '', code: '', guest: false, standing: 'Paused', invite: '', calls: '', search: '', best: 0, fresh: false, furthest: 0, record: '', loading: false, begun: false, shooter },
    actions: { ...shooter.actions, ...PICKS, board: ['Tab'], ...testing.actions },
    async build(s) {
      const { person } = s, turn = person.look;
      person.look = (dx, dy) => { const at = s.data.peek, k = 360 / (globalThis.innerHeight || 720); if (at) { at[0] += dx * k; at[1] += dy * k; } else turn(dx, dy); };
      place = s.map = await prepare(chosen(), awaited?.seed);
      await s.visit(place);
      s.air = place.air;
      const [x, z] = place.start;
      s.person.position.set(x, 0, z);
      await shooter.arm(s, () => {});
      shooter.move({ ...place, old: [] });
      body = await createOwnBody(s);
      witness.join(s.person);
      shooter.each(gun => gun.weapon.on(e => { if (e.name === 'fire') { heat.add(); party.did('fire', shooter.kind.id); if (Math.random() < upgrades.sum('free')) shooter.gain(0); } }));
      shooter.onBlast = goesOff;
      shooter.onStrike = shooter.onStunt = (id, seed) => party.did(id, shooter.kind.id, seed);
      shooter.onBegin = what => party.did(what, shooter.kind.id);
      spectate = createSpectate(s, { body, walls: () => place.walls });
      merchant = createMerchant(s);
      blood = createBlood(s.scene); wet(); blood.follow(body);
      mates = createMates(s, { shooter, party, blood, walls: () => place.walls, zombies: () => enemies?.live ?? [], onDown: seat => film.fell(seat), onUp: seat => film?.rose(seat) });
      shootsSelf(shooter, body, ({ part, id, share, way, place }) => { if (over || down) return; body.hit(part, way, WEAPONS[id].push, place); hurt(harmOf(id, part, share)); });
      powers = createPowers({ stage: s, shooter, upgrades, particles: blood.particles, say });
      enemies = powers.enemies = await createEnemies(s, shooter, blood, {
        powers,
        say, ear, onHurt: hurt,
        shared: { get led() { return party.guest && !lobby; }, preys: () => lobby || ended ? [s.person] : people(), say(type, data) { if (party.live && runs()) party.say(type, data); }, zombies: () => party.zombies(), onStrange() { if (joined) party.say('sync'); } },
        onHit(one, part, dead, strike = null, by = null) { if (by !== null) return; if (strike && !one.limp) powers.struck(); wounds.mark(dead); focus.hit(harmOf(strike ?? shooter.kind.id, part), { part, far: Math.hypot(one.position.x - s.person.position.x, one.position.z - s.person.position.z), strike }); },
        onKill(one, part, strike, doing, by = null) {
          if (party.live && by !== null) {   // somebody else did it, this player helped
            need.killed(one.data.kind.health * one.data.grown.health); s.data.score += Math.round(one.data.kind.points * upgrades.points / 2); shop.earns(one.data.kind, { helped: true });
            film.killed(one, Math.round(pointsOf(1, { by: finishOf(strike ?? party.kitOf(by)?.held, part), base: one.data.kind.points })), finishOf(strike ?? party.kitOf(by)?.held, part), by);
            return;
          }
          const play = combo.play(), how = finishOf(strike ?? shooter.kind.id, part), points = Math.round(pointsOf(1, { by: how, base: one.data.kind.points }) * upgrades.points);
          need.killed(one.data.kind.health * one.data.grown.health);
          film.killed(one, points, how); s.data.kills++; if (how === 'head') s.data.heads++; s.data.score += points; shop.earns(one.data.kind, { how }); combo.pays(points, { times: 1, by: how });
          levels.gain(points * (how === 'head' ? upgrades.sum('headxp') : how === 'melee' ? upgrades.sum('fistxp') : 0));
          if (strike) { powers.slain(one); if (powers.furious && told <= 0 && !enemies.held) { s.data.hints = [['', tr('Adrenaline')]]; told = 1.6; } }
          if (part === 'head' && !strike) for (let i = upgrades.sum('heads'); i > 0; i--) shooter.gain(0);
          if (strike && upgrades.sum('looting')) gains(upgrades.sum('looting')); else if (Math.random() < upgrades.sum('loot')) gains(LOOT);
          if (doing) witness.kill({ ...doing, headless: one.gone.has('head'), strike, part, play, far: one.position.distanceTo(s.person.position), hp: s.data.hp / s.data.max_hp, foe: Object.keys(KINDS).find(id => KINDS[id] === one.data.kind) });
        },
        onLost(id, health) { if (!wave || BOSSES[id] && !wave.boss) testing.lost(id); else if (BOSSES[id]) { wave.hurt = health; wave.list.unshift(id); } else wave.list.push(id); },
        onCall(n) { if (wave?.others && enemies.live.length < 16) { for (let i = 0; i < n; i++) wave.list.push(wave.others[Math.floor(Math.random() * wave.others.length)]); gap = 0.5; } else testing.helped(n); },
        onHold(one) {
          told = 0; s.data.hints = wants();
          if (!one) return;
          shooter.sfx.play('shove-hit', { kind: 'bar', force: 0.8 });
          stage.senses.feel({ shake: [0.3, 0.5, 0.25], punch: 0.5 }, 0.8);
        },
        onShake(force) { stage.senses.feel({ shake: [0.35, 0.9, 0.18], punch: 0.5 }, force); },
        onScream(force, first) { if (!over) stage.senses.feel(first ? { shake: [0.25, 0.3, 0.2], punch: 0.4, daze: 0.8, strain: 0.7, ring: 0.8 } : { shake: [0.05, 0.05, 0.08], daze: 0.32, strain: 0.04 }, force); },
        onBurst(one, kills, mine) { tell('burst', { kills, mine }); }
      });
      const called = who => who === 'me' ? names.now.me || tr('You') : nameOf(who);
      film = createFilm(s, { shooter, body, blood, enemies, mates, sight: () => place.walls, panes: () => place.panes, moves: () => place.made?.moving?.map(o => o.root) ?? [], waveOf: () => s.data.wave, maskOf: who => who === 'me' ? faceOf(settings.now) : maskOf(who), nameOf: called });
      reels = createReels(s, { film, music, nameOf: called, mood: (scene, dt = 0) => { alarm.jump((scene?.t ?? film.time) >= dark); shines(dt); } });
      climbs(); journey.begin(place); enemies.enter(place.map, place.made?.rooms, place.made?.metal);
      boxes = createBoxes(s, { say, onTake: take, onPut(i, x, z) { party.say('box', { i, x, z }); }, onTook(i) { party.say('took', { i, part: upgrades.gift }); } }); boxes.enter(place.map);
      shooter.melee = { others: () => enemies.live, onHit: enemies.strike, crowd: true, grip: () => enemies.held ?? enemies.grip?.one ?? null };
      Object.assign(stage, { alarm, film, reels, party, mates, hurt, boxes, enemies, body, blood, shooter, pack, shop, merchant, upgrades, powers, levels, testing, reset, runs, play: () => play(false), journey, send: n => { stage.data.wave = fought = n - 1; wave = null; waiting = rested = 0; }, boss: n => { stage.data.wave = n; fought = 0; wave = null; waiting = rested = 0; } });   // for tests
      testing.join({ stage, shop, enemies, upgrades, powers, levels, shooter, journey, alarm });
      stand(); mates.move({ ...place, old: [] }); mates.tend(); shares();
      settings.on(follow); names.on(() => { party.renamed(); changed(); });
    },
    frame(dt, s) {
      const real = dt / s.loop.speed, mine = dt * s.pace, { data } = s;
      if (ended) { ends(dt, real, mine, s); if (party.live && film.on) party.tell(real, idle()); return; }
      if (reels.behind) return;
      if (reels.on) { film.hold(s.input.down('jump') || s.input.down('fire')); if (film.skipped || !reels.frame(real)) watched(); return; }
      shooter.sfx.listen(s.person.camera.matrixWorldInverse);   // zombies are heard from where they are now, also when the player turns
      focus.update(real, mine, s.person); combo.update(real, mine, s.person); witness.update(real, s.person);
      mates.helping(mine, { body, down });
      if (down) shooter.gun.trigger(false); else shooter.update(mine, s);
      shines(dt, !over);
      place.crumble.update(dt); place.panes.meet(people(), dt); place.panes.update(dt);
      body.pose(mine, shooter.gun.hands.arms);
      if (!down) mates.apart();
      meets(real, mine, s);
      if (over) { s.data.revive = null; return; }
      mates.update(dt, { x: s.person.position.x, eye: s.person.position.y + s.person.height, z: s.person.position.z }, seat => focus.who === 'foe' && seat === slower ? pace.pace ?? 1 : 1);
      journey.update(dt); trades(); uses.update(dt); if (!party.guest) uses.watch(dt, enemies.live, people()); merchant.update(dt);
      levels.update(data.score, real);
      choose();
      send(dt);
      if (mess > 0 && (mess -= dt) <= 0) tidy();
      if (down) lies(real, s);
      s.data.revive = reviving(s);
      if (!wave && flash > 0 && (flash -= dt) <= 0) data.message = '';
      bring(dt); if (!down) boxes.update(dt);
      burning -= dt;
      if (!party.guest) testing.frame(dt, over);
      enemies.update(dt, !over && !testing.stands);
      powers.update(dt);
      shooter.after(mine, s);
      body.draw(mine);
      blood.update(dt);
      focus.apply(s, pace);
      if (!wave && !over && !down && mending > 0) { const some = mended(mending, data.max_hp, dt); mending -= some; data.hp = Math.min(data.max_hp, data.hp + some); }   // mending = how much is still to come back
      film.record(Math.max(dt, mine), real);   // whoever is quicker in slow motion goes at the usual speed
      wounds.update(real);
      heat.update(real);
      music.feel(tensionOf({ on: !!wave, health: data.hp / data.max_hp, heat: heat.now, foes: enemies.live.map(({ position: p, data: { kind } }) => ({ far: Math.hypot(p.x - s.person.position.x, p.z - s.person.position.z), weight: kind.harm / 14 })) }), !wave, wave?.boss ? data.boss ? data.boss.hp / data.boss.whole : 1 : null);
      music.update(real);
      data.left = party.guest ? said?.left ?? 0 : enemies.live.length + (wave?.list.length ?? 0);
      data.fps = s.loop.fps;
    },
    paint(g, w, h, s) {
      page.frame();
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), { screen } = s.ui;
      last = now;
      if (!spoke && !ended && enemies && party.live) party.tell(dt, idle());
      spoke = false;
      if (party.guest && enemies && waits() && party.of(0)?.present && (asked -= dt) <= 0) { asked = 0.5; party.say('sync'); }   // the host plays already
      if (lobbied(screen) && enemies) {
        if ((polled -= dt) <= 0) { polled = 0.5; s.data.people = attending(); s.data.running = party.guest && !!party.of(0)?.present; }   // pings
        if (lobby && !s.arriving && !s.still) { enemies.update(dt, false); blood.update(dt); place.made?.update?.(dt, s); }
        veil.paint(g, w, h, dt, chosen(), !s.data.loading);
        s.still = s.data.loading && veil.covers;
        return;
      }
      s.still = false;
      if (over && !ended && (screen === 'arena-over' || screen === 'arena-films')) reels.tend(dt, screen === 'arena-films');
      if (screen !== 'arena') return;
      if (film?.on) { reels.paint(g, w, h); return; }
      slowed(g, w, h, focus.deep);
      if (!over && !down && !shooter.asked) boxes.paint(g, w, h);
      if (!spectate.who) wounds.paint(g, w, h, down ? 0 : s.data.hp);
      for (const { foe, seat, down: fell } of mates.list) {
        const { x, y, z } = foe.person.position, camera = s.eyes ?? s.person.camera;
        if (foe === spectate.who) continue;
        if (!fell) overHead(g, w, h, camera, foe.figure.one.parts.head, nameOf(seat));
        else if (down || Math.hypot(x - s.person.position.x, z - s.person.position.z) < 2.2) overHead(g, w, h, camera, { x, y, z }, nameOf(seat), !down && mates.helped(s.person.position)?.seat === seat ? 0 : party.of(seat)?.up ?? 0);   // whom the player gets up has it in the middle, see reviving()
        else showWay(g, w, h, s.person, [x, y + 0.3, z], nameOf(seat));
      }
      testing.paint(g, w);
      showBoard(g, w, h, s);
      if (inShop() && !visited && !journey.riding && !over) showWay(g, w, h, s.person, MERCHANT.face, 'Merchant');
      else if (journey.open && !over && !down) showWay(g, w, h, s.person, AT, 'Lift');
    },
    onScreen(id, s) {
      page.show(id);
      if (ended && id === 'arena-away') { queueMicrotask(() => ended?.()); return; }   // Esc in the film leads to the results
      if (reels?.on && id === 'arena-away') { queueMicrotask(watched); return; }
      if (!['arena', 'arena-over', 'arena-films'].includes(id)) reels?.drop();
      if (['arena-loadout', 'arena-character'].includes(opened) && id !== opened) wears();
      opened = id;
      music.menu(id !== 'arena', s.data.begun && !over, id === 'arena' || s.data.begun && !lobbied(id));
      facing(id === 'arena-shop');
      behind(s, id !== 'arena' && !lobbied(id), id === 'arena-shop');
      if (id === 'arena') s.data.begun = true; else { shooter.letGo(); if (id === 'arena-away') keep(); }
      if (lobbied(id)) follow();
      goesOn();
      testing.screen(id);
    },
    onUse: use = (el, kind, id, s) => {
      if (kind !== 'do') return;
      s.uiSounds.use(el);
      if (packs(id, s.ui.screen)) return false;
      if (id === 'continue') s.enter('arena');
      else if (id === 'deal') counter.deal();
      else if (id === 'again') play(true);
      else if (id.startsWith('keep-')) reels.save(+id.slice(5));
      else if (id.startsWith('film-')) watchFilm(+id.slice(5));
      else if (id === 'films') s.show('arena-films');
      else if (id === 'setup') { quit(); s.show(stage.home()); }
      else if (id === 'friend') { find.stop(); quit(); party.host({ map: place.id, seed: seedOf(place) }); s.show('arena-friend'); }
      else if (id === 'search') { if (find.on) find.stop(); else { if (over) quit(); if (party.on) party.leave(); find.start([ZOMBIES]); shares(); s.show('arena-ready'); } }
      else if (id === 'alone') { alone(); s.show('arena-ready'); }
      else if (id === 'copy') navigator.clipboard.writeText(party.code).then(() => 'Copied. Send it to your friend and wait here', () => 'It cannot be copied here, tell it to your friend').then(said => { if (party.code) s.data.friend = said; });
      else if (id === 'settings' || id === 'controls') s.show('arena-' + id);
      else if (id === 'loadout') { if (party.on) s.show('arena-loadout'); else dress(); }
      else if (id.startsWith('slot-')) { const to = id === 'slot-character' ? 'arena-character' : 'arena-loadout'; if (s.ui.screen !== to) s.show(to); }
      else if (id === 'crates') { reels.drop(); crates(); }
      else if (id === 'music') music.toggle();
      else if (id === 'play') { if (!s.data.loading) play(false); }
      else if (id === 'menu') { if (party.on) quit(); alone(); menu(); }
      else if (id === 'modes') { alone(); menu('menu-modes'); }
      else if (id === 'back') s.show(over ? 'arena-over' : 'arena-away');
      else shooter.use(id);
      return false;
    }
  });
  page.join(stage);
  return Object.assign(stage, {
    // The room of a friend by its code, or a promise of one that is already open
    async join(code) { find.stop(); quit(); try { await party.join(code); } finally { awaited = null; follow(); } },
    // Somebody unknown who was found, a room or a promise of one
    async meet(found) {
      quit();
      try { await party.meet(found, { map: place.id, seed: seedOf(place) }); } finally { awaited = null; follow(); }
      if (party.live) calls(tr('Players found'));
    },
    sound(on) { shooter.sound(on); mates?.sound(on); },
    equip: () => shooter.equip(),
    home: () => !stage.data.begun ? party.on ? 'arena-friend' : 'arena-ready' : over ? 'arena-over' : 'arena-away'
  });
}

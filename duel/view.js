// Duel view: one against one on a map from maps/, alone or with a friend over the internet (friend.js). The opponent looks like the player and can do the same, see opponent.js. Before the first round he stands there and the player picks how both of them look
import { breath, createBlood, createPlace, createRoom, createStage3d, createTrail, gradually, joinRoom } from 'engine';
import { LOOK } from '../game/look.js';
import { Box3, Vector3 } from 'three';
import { FINISH, finishOf } from '../arena/combo.js';
import { createKit } from '../arena/kit.js';
import { STRIKES, toss } from '../arena/strikes.js';
import { WEAPONS, harmOf, pushOf } from '../arena/waves.js';
import { createOwnBody, shootsSelf } from '../game/body.js';
import { createHeat, tensionOf } from '../game/tension.js';
import { createComboing } from '../range/combo.js';
import { FOCUS, createFocusing } from '../range/focus.js';
import { CLUMSY, KEYS, createShooter } from '../range/shooter.js';
import { slowed } from '../ui/hud.js';
import { desk } from '../ui/loadout.js';
import { LISTS, settings } from '../ui/settings.js';
import { collection } from '../collection/own.js';
import { forDuel, forRound } from '../collection/rewards.js';
import { CRATES, behind, characterScreen, controlsScreen, filmsScreen, friendScreen, graphicsScreen, loadoutScreen, overScreen, pauseScreen, readyScreen, screen, settingsScreen } from '../ui/menu.js';
import { createWounds } from '../ui/wounds.js';
import { createFlesh } from '../sound/flesh.js';
import { underfoot } from '../sound/grounds.js';
import { clear } from './brain.js';
import { disguise } from './disguise.js';
import { createFilm } from './film.js';
import { createFinale } from './finale.js';
import { PAGE, createFriend } from './friend.js';
import { createGround } from './ground.js';
import { MAPS, loadMap } from './maps/list.js';
import { READY, createMatch } from './match.js';
import { BODY, createOpponent } from './opponent.js';
import { createSheet } from './sheet.js';
import { createVeil } from './veil.js';
import { createWatch } from './watch.js';

const HEALTH = 100, FADE = 0.35, REST = 250, PATIENCE = 3000;   // s, ms for which the choice of a map has to rest before it is made ready, ms a match waits for the clothes of the opponent
const CHOICES = [['Opponent', 'level'], ['Mask', 'mask'], ['Gloves', 'gloves'], ['Sight', 'sight'], ['Muzzle', 'muzzle']];

export const screens = () => [
  readyScreen('duel-ready', 'Duel, before it begins', '1 v 1'),
  friendScreen('duel-friend', 'Duel with a friend, before it begins'),
  screen('duel', 'Duel', [
    ['text', { name: 'Speed', a: 'lt', x: 10, y: 6, w: 90, h: 12, text: '{fps} fps  {ping}', font: 'small', color: '#9aa097', edge: 'none' }],
    ['hud-plate', { a: 'ct', x: 0, y: 7, w: 96, h: 40, over: 'Round {round}', value: 'tally', under: 'first to {goal}', show: 'rounds' }],
    ['text', { name: 'Message', a: 'ct', x: 0, y: 66, w: 420, h: 24, text: '{message}', font: 'num', align: 0.5 }],
    ['hud-brass', { a: 'lb', x: 11, y: -26, w: 90, h: 14 }],
    ['hud-health', { a: 'cb', x: -76, y: -10, w: 92, h: 30 }],
    ['hud-rounds', { a: 'cb', x: 76, y: -10, w: 92, h: 30 }],
    ['hud-weapons', { a: 'rb', x: -11, y: -8, w: 130, h: 100 }],
    ['hud-focus', { a: 'cb', x: 0, y: -10, w: 44, h: 30 }],
    ['hud-combo', { a: 'cc', x: 150, y: 24, w: 120, h: 72 }],
    ['hud-hints', { a: 'cb', x: 0, y: -52, w: 300, h: 14 }]
  ]),
  pauseScreen('duel-away', '1 v 1', [['Start again', 'do:again', { show: 'alone' }], ['New match', 'do:setup', { show: 'alone' }]], CHOICES, '{standing}'),
  loadoutScreen('duel-loadout', '1 v 1 with a friend, loadout', 'The duel goes on. You get this in the next round'),
  characterScreen('duel-character', '1 v 1 with a friend, character', 'The duel goes on. Your friend sees it at once'),
  settingsScreen('duel-settings', '1 v 1, settings'),
  graphicsScreen('duel-graphics', '1 v 1, graphics'),
  controlsScreen('duel-controls', '1 v 1, controls', KEYS),
  overScreen('duel-over', '1 v 1, over', '{result}', [['Points', 'tally'], ['Kills', 'kills'], ['Best combo', 'combo'], ['Shots', 'shots'], ['Hits', 'accuracy'], ['Headshots', 'heads'], ['Opponent', 'against'], ['Map', 'place'], ['Brass', 'earned']], [['{film}', 'do:film', { show: 'film' }], ['Replays', 'do:films', { show: 'film' }], [CRATES[0], CRATES[1], { ...CRATES[2], show: 'alone' }], ['Change map', 'do:setup']], '{filmnote}'),
  filmsScreen('duel-films', '1 v 1, replays')
];

// What of a map bullets and cases hit, asked for once and then given to every weapon
function surroundOf(surround) {
  const hits = [], stops = [];
  surround({ target(...a) { hits.push(a); return a[0]; }, solid(o, surface) { stops.push([o.isObject3D ? new Box3().setFromObject(o) : o, surface]); return o; } });
  // Nothing in a map moves unless it says so, so marks on all of it are drawn at once
  return { old: hits.map(([o]) => o), surround(gun) { for (const [o, surface, options] of hits) gun.target(o, surface, { still: true, ...options }); for (const a of stops) gun.solid(...a); } };
}

// menu() = back to the main menu, or to the screen of it that is given, loadout() and crates() = open them and come back, see game/view.js. It begins on the map from the settings and follows them while its first screen is open: only the map is changed, fighters and weapons stay
export function createDuelStage(host, { menu, loadout, crates, music }) {
  const heat = createHeat(8);
  let met = 0;   // s for which the music still remembers that the player saw him
  const shooter = createShooter({ room: 'arena', clumsy: CLUMSY }), wounds = createWounds(shooter), veil = createVeil(), places = new Map();
  let film = null, finale = null, gone = false;   // the end of a round once more, the end of the match, the friend left after it
  let place = null, foe = null, blood = null, flesh = null, ground = null, changing = null, wanted = null, soon = 0, hits = 0, down = false, last = 0, showing = false;
  const counted = { shot: 0, head: false };   // the last shot that hit
  const step = { y: 0, vy: 0 };   // how quickly the player rises, for the friend
  let before = '', next = null;   // the screen before this one, weapons picked while a duel with a friend went on: they are loaded and wait for the next round
  let given = null;   // places of the next round, from the host
  const other = { x: 0, z: 0, eye: 1.6, chest: 1.2, down: false };
  let rolled = null, random = false, used = false, dressing = null, starts = false;   // the map of Random, whether that is chosen, a match was played since; the opponent changes his clothes, a match waits for them or for its map
  const match = createMatch({
    onRound(n) { if (n === 1) { used = true; film.reset(); finale.forget(); gone = false; tidy(); Object.assign(stage.data, blank(), { begun: true }); hits = counted.shot = 0; focus.reset(); combo.reset(); } met = 0; heat.reset(); stage.data.message = `Round ${n}`; begins(); },
    onFight() { stage.data.message = ''; foe.mortal = true; },
    onFallen: () => { watch.rest(); let on = false; try { on = film.start(); } catch (e) { console.error(e); film.stop(); } if (on) { stage.data.message = ''; shooter.letGo(); } return on; },
    onEnd(won) {
      film.keep(match.round); film.clear();
      const { data } = stage;
      pay(forDuel({ won, level: level(), to: match.to }));
      Object.assign(data, { result: won ? 'You won' : 'You lost', kills: `${match.kills.me} : ${match.kills.foe}`, combo: combo.best > 1 ? `×${combo.best.toFixed(1)}` : 'none', accuracy: data.shots ? `${Math.round(100 * hits / data.shots)} %` : 'none', against: friend.on ? 'Your friend' : shooter.choices.level });
      friend.end();
      shooter.letGo();
      stage.data.message = '';
      ending = () => music.end(won); finale.back = 'duel-over';
      try { finale.begin({ won, me: match.me, foe: match.foe }); if (stage.ui.screen !== 'duel') finale.stop(); } catch (e) { console.error(e); finale.stop(); }
      if (!finale.on) over();
    }
  });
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
  const watch = createWatch({ shooter, begin });   // only with the editors, not in the page for players
  const sheet = createSheet(host, code => friend.join(code));
  const another = than => { const ids = Object.keys(MAPS).filter(id => id !== than); return ids[Math.floor(Math.random() * ids.length)]; };
  const own = () => settings.now.map === 'random' ? rolled ??= another(place?.id) : settings.now.map, chosen = () => friend.map ?? own(), goal = () => friend.to ?? +settings.now.points;
  const friend = createFriend({
    net: { createRoom, joinRoom, createTrail }, match, lasts: FOCUS, harm: harmOf, kit: () => foe && shooter.kit,   // the weapons may still be loading
    on: {
      change() {
        const { data } = stage, { status } = friend;
        Object.assign(data, { net: status, again: friend.waits ? 'Your friend wants to play again' : '', friend: friend.waits ? 'Your friend is ready' : friend.text, code: friend.code, guest: friend.guest, goal: goal(), standing: status ? 'The duel goes on' : 'Paused' });
        match.follows = friend.guest;
        foe?.follow(status === 'here' ? friend : null);
        sheets();
      },
      // Back to the screen where one waits for somebody
      left() { if (match.phase === 'done' && stage.data.begun) { gone = true; return; } film?.reset(); finale?.forget(); fresh(); if (stage.loop.running) stage.show('duel-friend'); },
      map() { if (foe) follow(); },
      kit(kit) { if (foe) film.after(() => dress(kit)); },
      skip() { film.wants(); },
      round(places) { given = places; },
      chip(bite) { place?.crumble.apply(bite); },
      glass(bite) { if (film) film.after(() => place?.panes.apply(bite)); else place?.panes.apply(bite); },   // what breaks during a replay would be whole again after it
      focus({ me, from }) { focus.begin(me ? 'me' : 'foe', from); },
      hurt(e) {
        const way = new Vector3(...e.way);
        if (e.me) { suffer(e.part, way, e.hp, pushOf(e.weapon, e.hp <= 0), e.self ? { ...wound, self: true } : { blunt: !!STRIKES[e.weapon] }); thrown(way, e.weapon); return; }
        if (!e.self) wounds.mark(e.dead); else if (!e.dead) foe.figure.hit(e.part, way, pushOf(e.weapon));   // nobody here has seen it yet
        if (!e.dead) return;
        foe.die(e.part, way, pushOf(e.weapon, true), { blunt: !!STRIKES[e.weapon] });
        tell('me');
      }
    }
  });
  // With a friend the host says when it begins and both count it on the clock of the room, so time is the same for both
  const focus = shooter.focus = createFocusing(shooter, { may: () => match.phase === 'fight' && !down, ask: () => friend.on && (friend.slow(), true), clock: () => friend.on ? friend.now : null, free: () => !friend.on && watch.tunes });
  const combo = shooter.combo = createComboing(shooter, { may: () => !down && (match.phase === 'fight' || !!stage.data.dummy) });
  function sheets() { const here = stage.ui.screen === 'duel-friend'; sheet.show(here && ['making', 'waiting', 'failed'].includes(friend.status), here && friend.status === 'page' ? { href: PAGE + '?friend', text: PAGE.replace(/^https:\/\/|\/$/g, '') } : null); }
  const blank = () => ({ hp: HEALTH, max_hp: HEALTH, round: 0, tally: '0 : 0', message: '', dummy: false, shots: 0, heads: 0, earned: 0, begun: false, film: '', one: '', films: [], filmnote: '', again: '' });
  const level = () => friend.on ? 'normal' : settings.now.level;
  const pay = n => { stage.data.earned += collection.earn(n); shooter.sfx.play('brass-earned', { much: Math.min(1, n / 60) }); };
  const tell = (who, self = false) => { const { data } = stage; film.killed(who, { self, last: match.last }); const { points, times, by } = match.last, how = (times > 1 ? `  ×${times.toFixed(1)}` : '') + (by ? '  ' + FINISH[by].short : ''); if (who === 'me') { pay(forRound(level(), points)); combo.pays(points, match.last); } data.tally = `${match.me} : ${match.foe}`; data.message = who === 'me' ? 'Round won' : `Round lost   +${points} for them${how}`; foe.mortal = false; };

  function dress(kit) {
    const mine = dressing = Promise.race([foe.dress(kit), new Promise(done => setTimeout(done, PATIENCE))]).catch(console.error).then(() => { if (dressing === mine) { dressing = null; go(); } });
  }
  // Nobody sees the last match any more, or there was none: the next one is on another map when it goes by chance, and against somebody who looks different
  function fresh() {
    match.phase = 'idle'; stage.data.begun = showing = gone = starts = false;
    if (used && rolled) rolled = another(rolled);
    used = false;
    if (friend.status !== 'here') dress(disguise());
    follow();
  }
  // A match that waited, once everything is there
  function go() { if (!starts || stage.data.loading || dressing) return; starts = false; match.start(); }

  // A new round: both stand somewhere else with everything as it was
  function begins() {
    const { data } = stage, [mine, his] = given ?? ground.pair();
    given = null;
    film.keep(match.round - 1); film.clear();
    if (friend.hosting) friend.round([mine, his]);
    rise(mine, his);
    if (next) { shooter.equip(next).catch(console.error); next = null; }
    foe.mortal = false;
    data.hp = HEALTH; data.round = match.round;
  }
  // What a match left in the map is gone: blood, holes, broken walls and glass, cases, magazines and weapons on the ground. Only a new match begins like this, between rounds just the bodies go and the mess grows
  function tidy() { blood.clear(); place.crumble.clear(); place.panes.clear(); shooter.tidy(); foe.shooter.tidy(); }
  // Both on their feet, healthy and with everything in their hands
  function rise(mine, his) {
    const { person } = stage;
    foe.figure.show(true);
    down = false; wounds.clear(); blood.settle(); focus.fresh(); combo.clear();
    person.stand(); person.focus = null; person.hand.visible = true; body.rise(); body.show(true);
    person.position.set(mine.x, 0, mine.z); person.yaw = mine.yaw; person.pitch = person.leaning = 0; person.crouching = false;
    for (let i = 0; i < 4; i++) person.update(0.25);   // up from the floor, nobody sees it
    shooter.renew({ keep: true });
    foe.mortal = false; foe.start(his);
  }
  // With a friend the game does not stand, so other weapons come only between rounds
  function pack() {
    shooter.fetch().then(list => { if (match.phase === 'idle' || match.phase === 'done') return shooter.equip(list); next = list; }).catch(console.error);
  }
  function begin() {
    showing = false;
    match.to = goal(); starts = false;
    Object.assign(stage.data, blank(), { goal: match.to }); hits = counted.shot = 0;
    if (!friend.on && watch.training) { practice(); return; }
    if (!friend.on && !stage.data.loading && !dressing) { match.start(); return; }
    // The first round begins when both are here, or when the map and the opponent are ready
    film.reset(); finale.forget();
    match.phase = 'idle';
    stage.data.message = 'Waiting for your friend';
    down = false; wounds.clear(); tidy(); body.rise(); foe.start({ x: 0, z: 0, yaw: 0 }); foe.figure.show(false); foe.mortal = false;
    const [{ x, z, yaw }] = ground.pair();
    Object.assign(stage.person, { focus: null, yaw, pitch: 0 }); stage.person.position.set(x, 0, z); stage.person.hand.visible = true; body.show(true);
    shooter.renew();
    if (friend.on) friend.ready(stage.data.loading ? null : place.id); else starts = true;
  }
  // No rounds, the opponent only stands there and can be hit, see watch.js
  function practice() {
    match.phase = 'idle';
    tidy();
    begins();
    Object.assign(stage.data, { begun: true, dummy: true });
    watch.dummy();
  }
  function hurt(part, hit) {
    if (down || friend.on || match.phase !== 'fight') return;   // a friend says it, the bullets seen here are only a picture
    const { id } = foe.shooter.kind, harm = harmOf(id, part, Math.min(1, hit.speed * 1000 / foe.shooter.gun.weapon.spec.bullet.speed));
    if (suffer(part, hit.way, Math.max(0, stage.data.hp - harm), WEAPONS[id].push, { at: hit.point, normal: hit.normal }) && match.won('foe', foe.combo.play(), finishOf(id, part))) tell('foe');
  }
  // The player shot the own body. With a friend the host counts it, `wound` waits here for the answer
  let wound = null;
  function hurtSelf({ part, id, share, way, place }) {
    if (down || match.phase !== 'fight') return;
    if (friend.on) { wound = place; friend.own(part, id, share, way.toArray()); return; }
    if (suffer(part, way, Math.max(0, stage.data.hp - harmOf(id, part, share)), WEAPONS[id].push, { ...place, self: true }) && match.won('foe')) tell('foe', true);
  }
  // The opponent kicked the player. A friend says it like any other hit
  function kicked({ part, at, way }, id) {
    if (down || friend.on || match.phase !== 'fight') return;
    const to = new Vector3(way.x, way.y, way.z).normalize();
    const hp = Math.max(0, stage.data.hp - harmOf(id, part));
    if (suffer(part, to, hp, pushOf(id, !hp), { at: new Vector3(...at), normal: to.clone().negate(), blunt: true })) { if (match.won('foe', foe.combo.play(), finishOf(id, part))) tell('foe'); } else thrown(to, id);
  }
  function thrown(way, id) { const s = STRIKES[id]; if (s && !down) toss(stage.person, way, s); }
  // The player has `hp` left after a hit, true = none. self = nobody else did it
  function suffer(part, way, hp, power = 1, { self = false, ...place } = {}) {
    const { data, person } = stage, harm = Math.max(0, data.hp - hp);
    if (down) return false;
    data.hp = hp;
    wounds.hurt(stage, self ? person.position : foe.person.position, harm);
    if (hp > 0) body.hit(part, way, power, place); else body.fall({ part, way: way.clone(), power: power * 1.3, ...place });
    watch.felt(part, way, power, place);
    if (data.hp > 0) return false;
    // The head falls to the side of the floor and looks at who did it
    down = true;
    const { x, y, z } = person.position, s = Math.sin(person.yaw), c = Math.cos(person.yaw);
    shooter.letGo(); shooter.letFall(new Vector3(-s, 0.8, -c));
    person.hand.visible = false; body.show(false);
    shooter.sfx.play('body-fall', { force: 0.9, ground: underfoot(stage.map, person) }, { delay: 0.4 });   // when the eyes come down
    person.focus = { eye: [x + 0.25 * s, y + 0.2, z + 0.25 * c], yaw: Math.atan2(x - foe.person.position.x, z - foe.person.position.z), pitch: 0.14, fov: person.fov };
    if (friend.on) tell('foe', self);
    return true;
  }
  // The player has the same body as the opponent: who looks down sees it, it casts the shadow and bullets hit it, see game/body.js
  let body = null;
  async function buildBody(s) {
    body = await createOwnBody(s);
    foe.shooter.each(gun => { for (const mesh of body.targets) gun.target(mesh, 'foam', { marks: 0, onHit: hit => hurt(mesh.userData.part, hit) }); });
    shootsSelf(shooter, body, hurtSelf);
  }
  function look({ person }) {
    const head = person.camera.position, { chest } = body.one.parts;
    Object.assign(other, { x: chest.x, z: chest.z, eye: head.y, chest: chest.y, down });
  }
  // How tense it is. Only by what the player can know: the music must not give away that somebody hides nearby
  const at = new Vector3(), heard = new Vector3();
  function listen(dt, { person, data }) {
    const his = foe.person.position, { camera } = person;
    at.set(his.x, his.y + 1.3, his.z);
    const seen = clear(camera.position.toArray(), at.toArray(), ground.sight), p = at.applyMatrix4(camera.matrixWorldInverse);
    met = seen && p.z < 0 && Math.abs(p.x) < -p.z * 1.2 ? 4 : Math.max(0, met - dt);
    heat.update(dt);
    music.feel(match.phase !== 'fight' ? 0 : tensionOf({ on: true, health: data.hp / HEALTH, heat: heat.now, foes: met ? [{ far: Math.min(6, Math.hypot(his.x - person.position.x, his.z - person.position.z)), weight: 1.8 * Math.min(1, met / 2) }] : [] }), match.phase === 'ready' || match.phase === 'fallen');
    music.update(dt);
  }
  // How far from the player and from which side
  function ear(point) {
    const p = heard.copy(point).applyMatrix4(stage.person.camera.matrixWorldInverse), distance = p.length();
    return { distance, pan: distance > 0.01 ? 0.8 * p.x / distance : 0 };
  }
  // Two bodies cannot be at one place
  function apart({ person }) {
    if (down || foe.figure.limp || friend.on && match.phase === 'idle') return;
    const a = person.position, b = foe.person.position, dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz), k = (0.62 - d) / 2;
    if (k <= 0 || d < 1e-4 || Math.abs(a.y - b.y) > 1.5) return;
    if (friend.on) { a.x += dx / d * k * 2; a.z += dz / d * k * 2; return; }   // the friend goes where they want
    a.x += dx / d * k; a.z += dz / d * k; b.x -= dx / d * k; b.z -= dz / d * k;
  }
  // In the menu before a duel: the fighter in the hall, the eyes in front of him. The game stands, so this moves him
  function show(dt) {
    const { camera, person } = stage, { show: SHOW } = place;
    watch.rest();
    if (!showing) { showing = true; tidy(); person.hand.visible = false; body.show(false); foe.mortal = false; foe.figure.show(true); foe.start({ x: SHOW.at[0], z: SHOW.at[1], yaw: Math.PI + SHOW.yaw }); }
    Object.assign(other, { x: SHOW.eye[0], eye: SHOW.eye[1], z: SHOW.eye[2] });   // he looks at the one who chooses
    foe.update(dt, other, false);
    camera.position.set(...SHOW.eye); camera.fov = SHOW.fov;
    camera.lookAt(...SHOW.look);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  }

  // Maps are made once and kept. calm() = the wait between two pieces of the work
  const prepare = (id, calm) => {
    if (!places.has(id)) { const made = make(id, calm); places.set(id, made); made.catch(() => places.delete(id)); }
    return places.get(id);
  };
  async function make(id, calm = null) {
    const map = await loadMap(id), surfaces = map.surfaces && await gradually(map.surfaces, calm ? { calm, spend: 3 } : { spend: 12 });   // more at once for somebody who waits, hardly anything while the picture has to be smooth
    let kit = null;
    calm ??= breath;
    await calm();
    const place = await createPlace({ room: 'arena', ground: 'concrete', ...map, build: s => map.build(s, kit = createKit(s), surfaces) });
    place.crumble = kit.crumble; kit.crumble.join(); place.panes = kit.panes;
    kit.crumble.counts = gun => !friend.on || !gun.outside;   // what the friend breaks comes as a message
    kit.crumble.onBreak = bite => friend.chip(bite);
    kit.panes.counts = who => !friend.on || !(who.outside || who === foe?.person);
    kit.panes.onBreak = bite => friend.glass(bite);
    kit.panes.onBurst = ({ point, area }) => { shooter.sfx.play('glass-break', { ...ear(point), force: Math.min(1, 0.5 + area / 8) }); };
    place.floors = [...place.floors ?? [], ...place.made?.floors ?? []];
    await calm();
    const { old, surround } = surroundOf(place.made?.surround ?? kit.surround);
    return Object.assign(place, { old, surround, land: createGround({ ...map, floors: place.floors, solids: place.walls, veils: kit.veils }) });
  }
  // The map from the settings instead of the one that is there. The choice may change again meanwhile, then the last one counts
  async function change() {
    for (let id; (id = chosen()) !== place.id;) {
      const next = await prepare(wanted = id);
      if (chosen() !== id) continue;
      const { old } = place, surroundings = { ...next, old };
      const there = stage.visit(next);
      place = stage.map = next; stage.air = next.air; ground = stage.ground = next.land;
      shooter.move(surroundings); foe.move(surroundings, ground); watch.move(place, ground); blood.surround({ things: [...place.old.filter(o => !o.userData.pane), ...place.made?.seen ?? []], walls: place.walls });
      stage.data.place = LISTS.map[id]; showing = false;
      show(0);
      await there;
    }
  }
  function follow() {
    clearTimeout(soon);
    const chance = settings.now.map === 'random';
    if (chance && !random) rolled = another(place.id);
    random = chance;
    if (match.phase === 'done' && stage.data.begun) return;   // the results still show the old map
    friend.pick(own(), +settings.now.points);
    stage.data.loading = !!changing || chosen() !== place.id;
    if (!stage.data.loading) { if (friend.on && stage.data.begun && match.phase === 'idle') friend.ready(place.id); go(); return; }
    if (changing) return;
    soon = setTimeout(() => {
      changing = change().catch(e => { console.error(e); if (friend.map) { friend.leave(); stage.show(stage.home()); } if (random) rolled = place.id; else settings.set('map', place.id); }).finally(() => { changing = wanted = null; follow(); });
    }, REST);
  }
  // The others are made ready while the player looks around the menu, never while somebody plays
  async function ahead() {
    for (const id in MAPS) {
      const calm = async () => { do await breath(); while (wanted !== id && (wanted || !stage.loop.running || stage.ui.screen !== 'duel-ready' && stage.ui.screen !== 'duel-friend')); };
      await calm();
      await prepare(id, calm).catch(console.error);
    }
  }

  const stage = createStage3d(host, {
    look: LOOK,
    live: ['duel'], away: 'duel-away', person: BODY,
    data: { fps: 0, ping: '', ...blank(), result: '', accuracy: '', against: '', place: '', loading: false, packing: false, net: '', friend: '', code: '', goal: goal(), guest: false, standing: 'Paused', shooter },
    actions: { ...shooter.actions, ...watch.actions },
    async build(s) {
      random = settings.now.map === 'random';
      place = await prepare(chosen());
      await s.visit(place);
      s.air = place.air;   // degrees: in the cold a bullet is quicker than sound and cracks, see 3d/muzzle-device.js of the engine
      ground = place.land; s.data.place = LISTS.map[place.id];
      const { surround, room, ground: under, floors, start: [x, z] } = place;
      s.person.position.set(x, 0, z);
      await shooter.arm(s, () => {});
      shooter.move({ ...place, old: [] });
      foe = await createOpponent(s, {
        player: shooter, surround, ground, room, under, floors,
        onHit(part, dead, strike = null, was) {
          watch.hit(part, dead, strike, was);
          const a = s.person.position, b = foe.person.position;
          focus.hit(harmOf(strike ?? shooter.kind.id, part), { part, far: Math.hypot(a.x - b.x, a.z - b.z), strike });
          if (strike) { wounds.mark(dead); if (dead && match.won('me', combo.play(), finishOf(strike, part))) tell('me'); return; }   // no shot, so it does not count as one
          // Many pellets are one hit
          if (counted.shot !== s.data.shots) { counted.shot = s.data.shots; counted.head = false; hits++; }
          if (part === 'head' && !counted.head) { counted.head = true; s.data.heads++; }
          wounds.mark(dead);
          if (dead && match.won('me', combo.play(), finishOf(shooter.kind.id, part))) tell('me');
        }
      });
      await buildBody(s);
      shooter.melee = { others: () => down ? [] : [foe.figure.one], onHit: foe.strike };
      foe.shooter.melee = { others: () => down ? [] : [body.one], onHit: kicked };
      shooter.onStrike = (id, seed) => { friend.did(id, shooter.kind.id, seed); watch.did(id, seed); };
      shooter.onStunt = (id, seed) => { friend.did(id, shooter.kind.id, seed); watch.did(id, seed); };
      blood = createBlood(s.scene);
      blood.surround({ things: [...place.old.filter(o => !o.userData.pane), ...place.made?.seen ?? []], walls: place.walls });
      blood.follow(foe.figure); blood.follow(body);
      flesh = createFlesh({ play: (...how) => shooter.sfx.play(...how), ear });
      flesh.follow(foe.figure);
      shooter.each(gun => gun.weapon.on(e => { if (e.name === 'fire') friend.did('fire', shooter.kind.id); if (e.name === 'fire' && match.phase !== 'idle') { s.data.shots++; if (!(s.person.position.distanceTo(foe.person.position) > e.heard)) { foe.brain.hear(s.person.position.x, s.person.position.z, e.quiet ? 6 : 2); foe.brain.alarm(); } } }));
      for (const one of [shooter, foe.shooter]) one.each(gun => gun.weapon.on(e => { if (e.name === 'fire') heat.add(0.25); }));
      shooter.onBegin = what => { friend.did(what, shooter.kind.id); watch.did(what); };
      watch.join(s, { foe, body, ground, place });
      film = createFilm(s, { shooter, foe, body, blood, friend, sight: () => place.walls, panes: () => place.panes });
      finale = createFinale(s, { film, foe, body, shooter, rise, friend, music, place: () => place });
      Object.assign(stage, { map: place, ground, foe, body, blood, film, finale, match, shooter, begin, friend, watch });   // for tests
      dress(disguise());
      show(0);
      settings.on(follow);
      ahead();
    },
    frame(dt, s) {
      const real = dt / s.loop.speed, mine = dt * s.pace, his = dt * foe.actor.pace, { data } = s;
      match.update(dt);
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
      focus.update(real, mine, s.person); combo.update(real, mine, s.person);
      if (down) shooter.gun.trigger(false); else shooter.update(mine, s);
      place.made?.update?.(dt, s);
      place.crumble.update(dt);
      place.panes.meet(down ? [foe.person] : [s.person, foe.person], dt); place.panes.update(dt);
      apart(s);
      body.pose(mine, shooter.gun.hands.arms);   // whoever fell is seen in the replay
      look(s);
      // Quick steps are heard far away
      if (s.person.speed > 3.5 && !s.person.airborne && s.person.position.distanceTo(foe.person.position) < 9 && Math.random() < dt) foe.brain.hear(s.person.position.x, s.person.position.z);
      const now = s.person.position, { gait, lying } = s.person;
      if (mine) { step.vy = (now.y - step.y) / mine; step.y = now.y; }
      const state = !friend.on && !watch.on ? null : { x: now.x, y: now.y, z: now.z, yaw: s.person.yaw, pitch: s.person.pitch, vx: gait.vx, vy: step.vy, vz: gait.vz, leaning: s.person.leaning, crouching: s.person.crouching, sliding: s.person.sliding, dodging: !!s.person.dodging, air: s.person.airborne, aim: s.input.down('aim'), run: s.input.down('run') && s.person.speed > 0.5, ready: s.person.ready, vaulting: !!s.person.vault, thrown: s.person.thrown, falls: !!s.person.tumble, onBack: !!s.person.tumble && s.person.tumble.name !== 'front', lying: !!lying?.on, axis: lying?.axis ?? 0, spin: lying?.spin ?? 0 };
      if (friend.on && !down) friend.tell(real, state);
      foe.update(his, other, friend.on ? match.phase !== 'idle' : match.phase === 'fight' || match.phase === 'fallen');
      shooter.after(mine, s);
      body.draw(mine);
      focus.apply(s, foe.actor);
      watch.frame(mine, s, { state, down, alone: !friend.on });
      blood.update(dt); flesh.update(real);
      wounds.update(real);
      if (match.phase === 'fight' || match.phase === 'fallen') film.record(Math.max(mine, his), real);   // whoever is quicker in slow motion goes at the usual speed
      listen(real, s);
      data.fps = s.loop.fps;
      data.ping = friend.status === 'here' ? `${Math.round(friend.ping * 1000)} ms` : '';
    },
    paint(g, w, h, s) {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), { screen } = s.ui;
      last = now;
      if (!s.data.begun && foe && (screen === 'duel-ready' || screen === 'duel-friend')) {
        if (!s.arriving && !s.still) show(dt);
        veil.paint(g, w, h, dt, chosen(), !s.data.loading);
        s.still = s.data.loading && veil.covers;   // all the time for the new map
        return;
      }
      if (screen !== 'duel') return;
      veil.paint(g, w, h, dt, chosen(), !starts);
      if (starts) return;   // the match begins as soon as its map is there
      if (finale?.on) { finale.paint(g, w, h); return; }
      if (film?.on) { film.paint(g, w, h); return; }
      slowed(g, w, h, focus.deep);
      wounds.paint(g, w, h, down ? 0 : s.data.hp);
      if (!down) watch.paint(g, w, h, s);
      // Black between two rounds
      const { phase, left } = match, dark = phase === 'replay' ? 1 : phase === 'fallen' ? 1 - left / FADE : phase === 'ready' ? 1 - (READY - left) / FADE : 0;
      if (dark > 0) { g.fillStyle = `rgba(0,0,0,${Math.min(1, dark).toFixed(3)})`; g.fillRect(0, 0, w, h); }
    },
    onScreen(id, s) {
      const clear = ['duel', 'duel-ready', 'duel-friend'].includes(id);
      if (match.phase === 'done' && s.data.begun && id === 'duel-away') { finale.stop(); over(); return; }   // Esc in the montage
      if (before === 'duel-loadout' && id !== before) pack();
      before = id;
      music.menu(id !== 'duel', s.data.begun && match.phase !== 'done');
      const after = id === 'duel-over' || id === 'duel-films';
      if (!after) finale?.drop(); else if (match.phase === 'done') finale.still();
      behind(s, !clear, after);
      sheets();
      // With a friend nothing stops under a menu
      if (friend.on && s.data.begun && match.phase !== 'done') { s.loop.paused = false; s.sfx.mute(false); }
      s.still = false;
      if (id === 'duel') { if (!s.data.begun) { begin(); s.data.begun = true; } } else { shooter.letGo(); foe?.shooter.letGo(); }
    },
    onUse(el, kind, id, s) {
      if (kind !== 'do') return;
      s.uiSounds.use(el);
      if (id === 'continue') { if (!s.data.loading) s.enter('duel'); }
      else if (id === 'film' || id === 'one') { if (!finale.save(id === 'one')) watchFilm(0); }
      else if (id.startsWith('film-')) watchFilm(+id.slice(5));
      else if (id === 'films') s.show('duel-films');
      else if (id === 'results') s.show('duel-over');
      else if (id === 'again' && match.phase === 'done') { const left = gone; film.reset(); finale.forget(); fresh(); if (left) s.show(stage.home()); else s.enter('duel'); }
      else if (id === 'again') { s.data.begun = false; s.enter('duel'); }
      else if (id === 'setup') { film.reset(); finale.forget(); friend.ready(null); fresh(); s.show(stage.home()); }
      else if (id === 'friend') { stage.invite(); s.show('duel-friend'); }
      else if (id === 'music') music.toggle();
      else if (id === 'copy') navigator.clipboard.writeText(friend.code).then(() => 'Copied. Send it to your friend and wait here', () => 'It cannot be copied here, tell it to your friend').then(said => { if (friend.code) s.data.friend = said; });
      else if (id === 'alone') { alone(); s.show('duel-ready'); }
      else if (id === 'loadout') { if (friend.on) s.show('duel-loadout'); else loadout(); }
      else if (id === 'slot-character') s.show('duel-character');
      else if (id.startsWith('slot-')) { desk.open(id.slice(5)); if (s.ui.screen !== 'duel-loadout') s.show('duel-loadout'); }
      else if (id === 'settings' || id === 'controls') s.show('duel-' + id);
      else if (id === 'menu') { if (friend.on || match.phase === 'done') { film.reset(); finale.forget(); alone(); } menu(); }
      else if (id === 'modes') menu('menu-modes');
      else if (id === 'back') s.show(stage.home());
      else if (id === 'crates') { finale.drop(); crates(); }
      else shooter.use(id);
      return false;
    }
  });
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
    invite() { friend.host(own(), +settings.now.points); },   // a room at once, for who came to play with a friend
    // The screen it opens on
    home: () => !stage.data.begun ? friend.on ? 'duel-friend' : 'duel-ready' : match.phase === 'done' ? 'duel-over' : 'duel-away',
    equip() { finale?.drop(); return shooter.equip(); },
    sound(on) { shooter.sound(on); foe?.shooter.sound(on); }
  });
}

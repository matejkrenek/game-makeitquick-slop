// Duel view: one against one on a map from maps/. The opponent looks like the player and can do the same, see opponent.js. Before the first round he stands there and the player picks how both of them look
import { breath, createFigure, createPlace, createStage3d, gradually } from 'engine';
import { Box3, Vector3 } from 'three';
import { createKit } from '../arena/kit.js';
import { harmOf } from '../arena/waves.js';
import { createHeat, tensionOf } from '../game/tension.js';
import { KEYS, createShooter } from '../range/shooter.js';
import { aimAtHip } from '../ui/crosshair.js';
import { feedLasts } from '../ui/hud.js';
import { LISTS, settings } from '../ui/settings.js';
import { behind, controlsScreen, overScreen, pauseScreen, readyScreen, screen, settingsScreen } from '../ui/menu.js';
import { createWounds } from '../ui/wounds.js';
import { clear } from './brain.js';
import { createGround } from './ground.js';
import { MAPS, loadMap } from './maps/list.js';
import { FIRST_TO, READY, createMatch } from './match.js';
import { BODY, FIGHTER, createOpponent } from './opponent.js';
import { createVeil } from './veil.js';

const HEALTH = 100, FADE = 0.35, REST = 250;   // s, ms for which the choice of a map has to rest before it is made ready
const CHOICES = [['Opponent', 'level'], ['Mask', 'hood'], ['Gloves', 'gloves'], ['Sight', 'sight'], ['Muzzle', 'muzzle']];

export const screens = () => [
  readyScreen('duel-ready', 'Duel, before it begins', '1 v 1'),
  screen('duel', 'Duel', [
    ['text', { name: 'Speed', a: 'lt', x: 10, y: 6, w: 60, h: 12, text: '{fps} fps', font: 'small', color: '#9aa097', edge: 'none' }],
    ['hud-plate', { a: 'ct', x: 0, y: 7, w: 66, h: 40, over: 'Round {round}', value: 'tally', under: `first to ${FIRST_TO}` }],
    ['text', { name: 'Message', a: 'ct', x: 0, y: 66, w: 420, h: 24, text: '{message}', font: 'num', align: 0.5 }],
    ['hud-feed', { a: 'rt', x: -11, y: 8, w: 120, h: 70 }],
    ['hud-health', { a: 'cb', x: -76, y: -10, w: 92, h: 30 }],
    ['hud-rounds', { a: 'cb', x: 76, y: -10, w: 92, h: 30 }],
    ['hud-weapons', { a: 'rb', x: -11, y: -8, w: 130, h: 100 }],
    ['text', { name: 'Slow motion', a: 'lb', x: 11, y: -10, w: 200, h: 14, text: '{slow}', font: 'small' }],
    ['hud-hints', { a: 'cb', x: 0, y: -52, w: 300, h: 14 }]
  ]),
  pauseScreen('duel-away', '1 v 1', [['Start again', 'do:again', { show: 'begun' }], ['Change map', 'do:setup', { show: 'begun' }]], CHOICES),
  settingsScreen('duel-settings', '1 v 1, settings'),
  controlsScreen('duel-controls', '1 v 1, controls', KEYS),
  overScreen('duel-over', '1 v 1, over', '{result}', [['Rounds', 'tally'], ['Shots', 'shots'], ['Hits', 'accuracy'], ['Headshots', 'heads'], ['Opponent', 'against'], ['Map', 'place']], [['Change map', 'do:setup']])
];

// What of a map bullets and cases hit, asked for once and then given to every weapon
function surroundOf(surround) {
  const hits = [], stops = [];
  surround({ target(...a) { hits.push(a); return a[0]; }, solid(o, surface) { stops.push([o.isObject3D ? new Box3().setFromObject(o) : o, surface]); return o; } });
  return { old: hits.map(([o]) => o), surround(gun) { for (const a of hits) gun.target(...a); for (const a of stops) gun.solid(...a); } };
}

// menu() = back to the main menu, see game/view.js. It begins on the map from the settings and follows them while its first screen is open: only the map is changed, fighters and weapons stay
export function createDuelStage(host, { menu, music }) {
  const heat = createHeat(8);
  let met = 0;   // s for which the music still remembers that the player saw him
  const shooter = createShooter({ room: 'arena' }), wounds = createWounds(shooter), veil = createVeil(), places = new Map();
  let place = null, foe = null, ground = null, changing = null, wanted = null, soon = 0, hits = 0, down = false, last = 0, showing = false;
  const counted = { shot: 0, head: false };   // the last shot that hit
  const other = { x: 0, z: 0, eye: 1.6, chest: 1.2, down: false };
  const match = createMatch({
    onRound(n) { if (n > 1 && n % 2) music.next(); else music.ready(); met = 0; heat.reset(); stage.data.message = `Round ${n}`; begins(); },
    onFight() { stage.data.message = ''; foe.mortal = true; },
    onEnd(won) {
      const { data } = stage;
      Object.assign(data, { result: won ? 'You won' : 'You lost', accuracy: data.shots ? `${Math.round(100 * hits / data.shots)} %` : 'none', against: shooter.choices.level });
      shooter.letGo();
      stage.show('duel-over');
    }
  });
  const blank = () => ({ hp: HEALTH, max_hp: HEALTH, round: 0, tally: '0 : 0', message: '', feed: [], shots: 0, heads: 0, begun: false });
  const tell = who => { const { data } = stage; data.tally = `${match.me} : ${match.foe}`; data.message = who === 'me' ? 'Round won' : 'Round lost'; foe.mortal = false; };

  // A new round: both stand somewhere else with everything as it was
  function begins() {
    const { person, data } = stage, [mine, his] = ground.pair();
    down = false; wounds.clear();
    person.focus = null; person.hand.visible = true; body.rise(); body.show(true);
    person.position.set(mine.x, 0, mine.z); person.yaw = mine.yaw; person.pitch = person.leaning = 0; person.crouching = false;
    for (let i = 0; i < 4; i++) person.update(0.25);   // up from the floor, nobody sees it
    shooter.renew();
    foe.mortal = false; foe.start(his);
    data.hp = HEALTH; data.round = match.round;
  }
  function begin() {
    showing = false;
    Object.assign(stage.data, blank()); hits = counted.shot = 0;
    match.start();
  }
  function hurt(part, hit) {
    const { data, person } = stage;
    if (down || match.phase !== 'fight') return;
    const { id } = foe.shooter.kind, harm = harmOf(id, part, Math.min(1, hit.speed * 1000 / foe.shooter.gun.weapon.spec.bullet.speed));
    data.hp = Math.max(0, data.hp - harm);
    wounds.hurt(stage, foe.person.position, harm);
    body.hit(part, hit.way, 0.7);
    if (data.hp > 0) return;
    // The head falls to the side of the floor and looks at who did it
    down = true;
    const { x, y, z } = person.position, s = Math.sin(person.yaw), c = Math.cos(person.yaw);
    shooter.letGo(); shooter.letFall(new Vector3(-s, 0.8, -c));
    person.hand.visible = false; body.show(false);
    person.focus = { eye: [x + 0.25 * s, y + 0.2, z + 0.25 * c], yaw: Math.atan2(x - foe.person.position.x, z - foe.person.position.z), pitch: 0.14, fov: person.fov };
    match.won('foe'); tell('foe');
  }
  // The player has the same body as the opponent: it casts the shadow and bullets hit it, see createFigure of the engine
  let body = null;
  async function buildBody(s) {
    body = await createFigure(s, { ...FIGHTER, own: true });
    foe.shooter.each(gun => { for (const mesh of body.targets) gun.target(mesh, 'foam', { marks: 0, onHit: hit => hurt(mesh.userData.part, hit) }); });
  }
  function look({ person }) {
    const head = person.camera.position, { chest } = body.one.parts;
    Object.assign(other, { x: chest.x, z: chest.z, eye: head.y, chest: chest.y, down });
  }
  // How tense it is. Only by what the player can know: the music must not give away that somebody hides nearby
  const at = new Vector3();
  function listen(dt, { person, data }) {
    const his = foe.person.position, { camera } = person;
    at.set(his.x, his.y + 1.3, his.z);
    const seen = clear(camera.position.toArray(), at.toArray(), ground.sight), p = at.applyMatrix4(camera.matrixWorldInverse);
    met = seen && p.z < 0 && Math.abs(p.x) < -p.z * 1.2 ? 4 : Math.max(0, met - dt);
    heat.update(dt);
    music.feel(match.phase !== 'fight' ? 0 : tensionOf({ on: true, health: data.hp / HEALTH, heat: heat.now, foes: met ? [{ far: Math.min(6, Math.hypot(his.x - person.position.x, his.z - person.position.z)), weight: 1.8 * Math.min(1, met / 2) }] : [] }));
    music.update(dt);
  }
  // Two bodies cannot be at one place
  function apart({ person }) {
    if (down || foe.figure.limp) return;
    const a = person.position, b = foe.person.position, dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz), k = (0.62 - d) / 2;
    if (k <= 0 || d < 1e-4 || Math.abs(a.y - b.y) > 1.5) return;
    a.x += dx / d * k; a.z += dz / d * k; b.x -= dx / d * k; b.z -= dz / d * k;
  }
  // In the menu before a duel: the fighter in the hall, the eyes in front of him. The game stands, so this moves him
  function show(dt) {
    const { camera, person } = stage, { show: SHOW } = place;
    if (!showing) { showing = true; person.hand.visible = false; body.show(false); foe.mortal = false; foe.start({ x: SHOW.at[0], z: SHOW.at[1], yaw: Math.PI + SHOW.yaw }); }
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
    const map = await loadMap(id), surfaces = map.surfaces && await gradually(map.surfaces, calm ? { calm } : { spend: 12 });   // more at once for somebody who waits
    let kit = null;
    calm ??= breath;
    await calm();
    const place = await createPlace({ room: 'arena', ground: 'floor', ...map, build: s => map.build(s, kit = createKit(s), surfaces) });
    await calm();
    const { old, surround } = surroundOf(place.made?.surround ?? kit.surround);
    return Object.assign(place, { old, surround, land: createGround({ ...map, solids: place.walls, veils: kit.veils }) });
  }
  // The map from the settings instead of the one that is there. The choice may change again meanwhile, then the last one counts
  async function change() {
    for (let id; (id = settings.now.map) !== place.id;) {
      const next = await prepare(wanted = id);
      if (settings.now.map !== id) continue;
      const { old } = place, surroundings = { ...next, old };
      const there = stage.visit(next);
      place = stage.map = next; stage.air = next.air; ground = stage.ground = next.land;
      shooter.move(surroundings); foe.move(surroundings, ground);
      stage.data.place = LISTS.map[id]; showing = false;
      show(0);
      await there;
    }
  }
  function follow() {
    clearTimeout(soon);
    stage.data.loading = !!changing || settings.now.map !== place.id;
    if (!stage.data.loading || changing) return;
    soon = setTimeout(() => {
      changing = change().catch(e => { console.error(e); settings.set('map', place.id); }).finally(() => { changing = wanted = null; follow(); });
    }, REST);
  }
  // The others are made ready while the player looks around the menu, never while somebody plays
  async function ahead() {
    for (const id in MAPS) {
      const calm = async () => { do await breath(); while (wanted !== id && (wanted || !stage.loop.running || stage.ui.screen !== 'duel-ready')); };
      await calm();
      await prepare(id, calm).catch(console.error);
    }
  }

  const stage = createStage3d(host, {
    live: ['duel'], away: 'duel-away', person: BODY,
    data: { fps: 0, slow: '', ...blank(), result: '', accuracy: '', against: '', place: '', loading: false, shooter },
    actions: { ...shooter.actions },
    async build(s) {
      place = await prepare(settings.now.map);
      await s.visit(place);
      s.air = place.air;   // degrees: in the cold a bullet is quicker than sound and cracks, see 3d/muzzle-device.js of the engine
      ground = place.land; s.data.place = LISTS.map[place.id];
      const { surround, room, ground: under, start: [x, z] } = place;
      s.person.position.set(x, 0, z);
      await shooter.arm(s, () => {});
      shooter.move({ ...place, old: [] });
      foe = await createOpponent(s, {
        player: shooter, surround, ground, room, under,
        onHit(part, dead) {
          // Many pellets are one hit
          if (counted.shot !== s.data.shots) { counted.shot = s.data.shots; counted.head = false; hits++; }
          if (part === 'head' && !counted.head) { counted.head = true; s.data.heads++; }
          wounds.mark(dead);
          if (!dead || !match.won('me')) return;
          tell('me');
          s.data.feed.unshift({ weapon: shooter.kind.id, name: 'Opponent', head: part === 'head', age: 0 });
          s.data.feed.length = Math.min(4, s.data.feed.length);
        }
      });
      await buildBody(s);
      shooter.each(gun => gun.weapon.on(e => { if (e.name === 'fire' && match.phase !== 'idle') { s.data.shots++; if (!(s.person.position.distanceTo(foe.person.position) > e.heard)) foe.brain.hear(s.person.position.x, s.person.position.z, e.quiet ? 6 : 2); } }));
      for (const one of [shooter, foe.shooter]) one.each(gun => gun.weapon.on(e => { if (e.name === 'fire') heat.add(0.25); }));
      Object.assign(stage, { map: place, ground, foe, match, shooter, begin });   // for tests
      show(0);
      settings.on(follow);
      ahead();
    },
    frame(dt, s) {
      const real = dt / s.loop.speed, { data } = s;
      match.update(dt);
      if (match.phase === 'done') return;
      if (down) shooter.gun.trigger(false); else shooter.update(dt, s);
      place.made?.update?.(dt, s);
      apart(s);
      if (!down) body.pose(dt, shooter.gun.hands.arms);
      look(s);
      // Quick steps are heard far away
      if (s.person.speed > 3.5 && !s.person.airborne && s.person.position.distanceTo(foe.person.position) < 9 && Math.random() < dt) foe.brain.hear(s.person.position.x, s.person.position.z);
      foe.update(dt, other, match.phase === 'fight' || match.phase === 'fallen');
      shooter.after(dt, s);
      if (!down) body.draw(dt);
      wounds.update(real);
      listen(real, s);
      for (const f of data.feed) f.age += real;
      while (data.feed.at(-1)?.age > feedLasts) data.feed.pop();
      data.slow = shooter.slow ? `Time runs ${shooter.slow} times slower` : '';
      data.fps = s.loop.fps;
    },
    paint(g, w, h, s) {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), { screen } = s.ui;
      last = now;
      if (!s.data.begun && foe && screen === 'duel-ready') {
        if (!s.arriving && !s.still) show(dt);
        veil.paint(g, w, h, dt, settings.now.map, !s.data.loading);
        s.still = s.data.loading && veil.covers;   // all the time for the new map
        return;
      }
      if (screen !== 'duel') return;
      if (down) wounds.paint(g, w, h, 0, () => {}); else wounds.paint(g, w, h, s.data.hp, () => aimAtHip(g, w, h, s.person, shooter));
      // Black between two rounds
      const { phase, left } = match, dark = phase === 'fallen' ? 1 - left / FADE : phase === 'ready' ? 1 - (READY - left) / FADE : 0;
      if (dark > 0) { g.fillStyle = `rgba(0,0,0,${Math.min(1, dark).toFixed(3)})`; g.fillRect(0, 0, w, h); }
    },
    onScreen(id, s) {
      music.enter('fight'); music.behind(id !== 'duel' && id !== 'duel-ready');
      behind(s, id !== 'duel' && id !== 'duel-ready');
      s.still = false;
      if (id === 'duel') { if (!s.data.begun) { begin(); s.data.begun = true; } } else { shooter.letGo(); foe?.shooter.letGo(); }
    },
    onUse(el, kind, id, s) {
      if (kind !== 'do') return;
      s.uiSounds.use(el);
      if (id === 'continue') { if (!s.data.loading) s.enter('duel'); }
      else if (id === 'again') { s.data.begun = false; s.enter('duel'); }
      else if (id === 'setup') { match.phase = 'idle'; s.data.begun = showing = false; s.show('duel-ready'); }
      else if (id === 'settings' || id === 'controls') s.show('duel-' + id);
      else if (id === 'menu') { if (match.phase === 'done') { match.phase = 'idle'; s.data.begun = false; } menu(); }
      else if (id === 'back') s.show(stage.home());
      else shooter.use(id);
      return false;
    }
  });
  return Object.assign(stage, {
    // The screen it opens on
    home: () => !stage.data.begun ? 'duel-ready' : match.phase === 'done' ? 'duel-over' : 'duel-away',
    equip: () => shooter.equip(),
    sound(on) { shooter.sound(on); foe?.shooter.sound(on); }
  });
}

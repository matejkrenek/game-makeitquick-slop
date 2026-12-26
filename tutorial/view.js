// Tutorial view: how the player moves, one lesson after another in a yard where a gate opens behind each part. lessons.js says what is taught, plan.js where it stands, place.js draws it, hud.js shows the lesson, first.js offers it to a new player
import { createStage3d } from 'engine';
import { LOOK } from '../game/look.js';
import { createOwnBody } from '../game/body.js';
import { createHeat } from '../game/tension.js';
import { KEYS, createShooter } from '../range/shooter.js';
import { tr } from '../lang/index.js';
import { bare, createMenu } from '../menu/index.js';
import { NEW_MENU } from '../menu/switch.js';
import { behind, controlsScreen, graphicsScreen, keysScreen, overScreen, pauseScreen, QUIET, screen, settingsScreen } from '../ui/menu.js';
import { hudOf } from '../ui/places.js';
import { known } from './first.js';
import { LESSONS, createCourse } from './lessons.js';
import { buildYard } from './place.js';
import { START, Z } from './plan.js';

const FAST = 3.4, END = 1.6, OFF = 0.35, NOTES = [0, 2, 4, 7, 9];   // m/s that count as a sprint, s after the last lesson, s after a run along a wall when a vault still belongs to it, notes of the lessons

export const screens = () => bare([
  screen('tutorial', 'Tutorial', hudOf([
    ['text', { name: 'Speed', a: 'lt', x: 10, y: 6, w: 60, h: 12, text: '{fps} fps', font: 'small', color: '#9aa097', edge: 'none' }],
    ['tutorial-lesson', { a: 'ct', x: 0, y: 14, w: 320, h: 84 }],
    ['hud-rounds', { a: 'cb', x: 0, y: -10, w: 92, h: 30 }],
    ['hud-hints', { a: 'cb', x: 0, y: -52, w: 400, h: 14 }]
  ])),
  pauseScreen('tutorial-away', 'Tutorial', [['Skip this lesson', 'do:next'], ['Start again', 'do:again']], [], 'Paused', [], '', false),
  settingsScreen('tutorial-settings', 'Tutorial, settings'),
  graphicsScreen('tutorial-graphics', 'Tutorial, graphics'),
  keysScreen('tutorial-keys', 'Tutorial, keys'),
  controlsScreen('tutorial-controls', 'Tutorial, controls', KEYS),
  overScreen('tutorial-over', 'Tutorial, over', 'You are ready', [['Lessons', 'learned'], ['Time', 'took']], [['Choose a mode', 'do:modes']])
]);

// menu() = back to the main menu, or to the screen of it that is given, loadout() = open it and come back, see game/view.js
export function createTutorialStage(host, { menu, loadout, music }) {
  // Nothing goes wrong while somebody learns it
  const shooter = createShooter({ room: 'field', fighter: 'player', clumsy: null }), heat = createHeat(12), lesson = { now: null, was: null, at: 0, count: LESSONS.length, got: 0, share: 0, since: 0 };
  let yard = null, body = null, took = 0, skipped = 0, ends = 0, yaw = 0, pitch = 0, ran = 9, over = null, x = 0, z = 0;
  const course = createCourse({ onDone(done, last) {
    yard.open(done.id);
    Object.assign(lesson, { was: done, since: 0 });
    shooter.sfx.play('combo-step', { note: 7 + NOTES[course.at % 5], much: 1, big: last });
    if (last) { ends = END; shooter.sfx.play('achievement'); }
  } });
  // Moves tell what they are, see did() in shooter.js
  shooter.combo = { did: id => course.tell(id), drop() {} };
  // The bags
  shooter.melee = { others: () => yard.bags.map(b => b.one), onHit(hit, id) { yard.bags.find(b => b.one === hit.one).strike(hit, id); if (stage.person.airborne && id.startsWith('kick')) course.tell('fly-kick'); } };
  shooter.onBegin = what => { if (what === 'reload') course.tell('load'); };

  function put([to, there, way]) {
    const { person } = stage;
    person.stand?.();
    person.position.set(to, 0, there); person.yaw = way; person.pitch = person.leaning = 0; person.crouching = false;
    follow();
  }
  function follow() { const { person } = stage; ({ yaw, pitch } = person); ({ x, z } = person.position); }
  function reset() {
    course.again(); yard.shut();
    took = skipped = ends = 0;
    Object.assign(lesson, { was: null, since: 0 });
    Object.assign(stage.data, { begun: false, over: false });
    shooter.renew(); shooter.tidy();
    put([...START, 0]);
    tell(0);
  }
  // The next lesson, and to where it is taught: what is taught now may stand in the way
  function next() {
    if (!course.now) return;
    skipped++;
    const { now } = course;
    course.skip();
    if (course.now && course.now.at !== now.at) put(course.now.at);
  }
  function tell(real) {
    const { now, at, got, share } = course;
    lesson.since += real;
    Object.assign(lesson, { now, at, got, share });
  }
  // What the body did since the last picture
  function watch(dt) {
    const { person } = stage, far = Math.hypot(person.position.x - x, person.position.z - z);
    course.tell('turn', Math.abs(person.yaw - yaw) + Math.abs(person.pitch - pitch));
    if (!person.airborne && far < 1) {
      course.tell('walk', far);
      if (person.speed > FAST && !person.sliding) course.tell('run', far);
      if (person.lying) course.tell('crawl', far);
      else if (person.crouch > 0.6 && !person.sliding) course.tell('crouch', far);
    }
    // From the wall over an edge
    ran = person.wallrun ? 0 : ran + dt;
    if (person.vault && person.vault !== over && ran < OFF) course.tell('wall-vault');
    over = person.vault;
    follow();
  }
  let use = null;   // what an action of a screen does, for the pages of the menu too
  const page = NEW_MENU ? createMenu(host, { act: id => use({ snd: QUIET }, 'do', id, stage) }) : null;
  const stage = createStage3d(host, {
    look: LOOK,
    live: ['tutorial'], guard: true, away: 'tutorial-away', light: [START[0], 1.6, Z - 5], person: { x: START[0], z: START[1] },
    data: { keys: KEYS, fps: 0, hints: [], lesson, begun: false, over: false, loading: false, packing: false, learned: '', took: '', shooter },
    actions: { ...shooter.actions, slow: [] },   // time goes as it does
    async build(s) {
      shooter.join(s);
      yard = await buildYard(s);
      s.person.climbs = yard.climbs;
      yard.onHit = paper => { if (course.now?.by.includes('hit') && !paper.hit) { paper.hit = true; course.tell('hit'); } };
      [body] = await Promise.all([createOwnBody(s), shooter.arm(s, yard.surround)]);
      shooter.each(gun => gun.weapon.on(e => { if (e.name === 'fire') heat.add(0.15); }));
      Object.assign(stage, { yard, course, shooter, reset, next });   // for tests
      reset();
    },
    frame(dt, s) {
      const real = dt / s.loop.speed, { data } = s;
      shooter.update(dt, s);
      body.pose(dt, shooter.gun.hands.arms);
      watch(dt);
      yard.update(dt);
      shooter.after(dt, s);
      body.draw(dt);
      heat.update(real); music.feel(heat.now); music.update(real);
      tell(real);
      data.fps = s.loop.fps;
      if (course.now) { took += real; return; }
      if ((ends -= real) > 0) return;
      const all = LESSONS.length;
      Object.assign(data, { over: true, learned: tr('{0} of {1}', all - skipped, all), took: `${Math.floor(took / 60)}:${String(Math.floor(took % 60)).padStart(2, '0')}` });
      s.show('tutorial-over');
    },
    paint() { page?.frame(); },
    onScreen(id, s) {
      page?.show(id);
      music.menu(id !== 'tutorial', s.data.begun); behind(s, id !== 'tutorial');
      if (id === 'tutorial') { s.data.begun = true; known(); } else shooter.letGo();
    },
    onUse: use = (el, kind, id, s) => {
      if (kind !== 'do') return;
      s.uiSounds.use(el);
      if (id === 'continue') s.enter('tutorial');
      else if (id === 'again') { reset(); s.enter('tutorial'); }
      else if (id === 'next') { next(); s.enter('tutorial'); }
      else if (id === 'loadout') loadout();
      else if (id === 'settings' || id === 'controls') s.show('tutorial-' + id);
      else if (id === 'music') music.toggle();
      else if (id === 'menu') menu();
      else if (id === 'modes') menu('menu-modes');
      else if (id === 'back') s.show(home());
      else shooter.use(id);
      return false;
    }
  });
  page?.join(stage);
  const home = () => stage.data.over ? 'tutorial-over' : 'tutorial-away';
  return Object.assign(stage, {
    sound: shooter.sound, home, equip: () => shooter.equip(),
    // From the main menu: a lesson that was left in the middle waits there
    fresh() { if (stage.data.over) reset(); }
  });
}

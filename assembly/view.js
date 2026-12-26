// Assembly view: a weapon is chosen, then the player clears it, takes it apart, puts it together, fills the magazine, loads it and fires the test shots. The hands reach for things by themselves, every act is done with the mouse, see act() in score.js
import { createStage3d } from 'engine';
import { LOOK } from '../game/look.js';
import { buildRange } from '../range/build.js';
import { isShown } from '../data/shown.js';
import { loadout } from '../range/loadout.js';
import { createShooter } from '../range/shooter.js';
import { carried } from '../range/weapons.js';
import { wrap } from '../weapons/finishes.js';
import { createOwnBody } from '../game/body.js';
import { createHeat } from '../game/tension.js';
import { achieve } from '../achievements/own.js';
import { telemetry } from '../game/telemetry.js';
import { tr } from '../lang/index.js';
import { keys } from '../ui/keys.js';
import { bare, createMenu } from '../menu/index.js';
import { NEW_MENU } from '../menu/switch.js';
import { behind, controlsScreen, graphicsScreen, keysScreen, overScreen, pauseScreen, pickScreen, QUIET, screen, settingsScreen } from '../ui/menu.js';
import { hudOf } from '../ui/places.js';
import { keepBest } from './best.js';
import { createHandwork } from './hands.js';
import { ROUNDS, START } from './desk.js';
import * as colt from './colt-1911.js';
import * as deagle from './desert-eagle.js';
import * as glock19 from './glock-19.js';

// Weapons that can be chosen, by their ids in range/weapons.js. Another one = its routine here, its id in BUILT of achievements/list.js, `pick_` in project.js and its grips in grips.js
export const ROUTINES = { 'glock-19': glock19, 'cz-p10c': glock19, 'walther-pdp': glock19, 'desert-eagle': deagle, 'colt-1911': colt };
const FAST = 2.4, STEP = 1 / 45, RISE = 0.5, STAY = 1.3;   // Space; the longest step of the hands, s; from the table to the eyes, s; after the last shot, s
const KEYS = [[[['@fire'], 'Hold and move the mouse: do it'], [['Space'], 'Hold: the hands do it alone'], [['@slow'], 'Slow motion'], [['Wheel'], 'How slow'], [['Mouse'], 'Look around a little']], [[['@fire'], 'Test shot'], [['@aim'], 'Aim'], [['@up', '@left', '@down', '@right'], 'Walk'], [['Esc'], 'Pause']]];
const KEPT = ['fire', 'slow', 'help'];   // controls of the shooter that mean something here

export const screens = () => bare([
  pickScreen('assembly-pick', 'Assembly', 'Assembly', Object.keys(ROUTINES).length),
  screen('assembly', 'Assembly', hudOf([
    ['text', { name: 'Speed', a: 'lt', x: 10, y: 6, w: 60, h: 12, text: '{fps} fps', font: 'small', color: '#9aa097', edge: 'none' }],
    ['assembly-steps', { a: 'ct', x: 0, y: 10, w: 220, h: 26 }],
    ['hud-rounds', { a: 'cb', x: 0, y: -10, w: 92, h: 30, show: 'testing' }],
    ['text', { name: 'Slow motion', a: 'lb', x: 11, y: -10, w: 200, h: 14, text: '{slow}', font: 'small' }],
    ['assembly-act', { a: 'cb', x: 0, y: -30, w: 360, h: 44 }],
    ['hud-hints', { a: 'cb', x: 0, y: -10, w: 400, h: 14, load: false, show: 'working' }],
    ['hud-hints', { name: 'What to do with it', a: 'cb', x: 0, y: -52, w: 400, h: 14, load: false, show: 'testing' }]
  ])),
  pauseScreen('assembly-away', 'Assembly', [['Start again', 'do:again']], [['Gloves', 'gloves']]),
  settingsScreen('assembly-settings', 'Assembly, settings'),
  graphicsScreen('assembly-graphics', 'Assembly, graphics'),
  keysScreen('assembly-keys', 'Assembly, keys'),
  controlsScreen('assembly-controls', 'Assembly, controls', KEYS),
  overScreen('assembly-over', 'Assembly, over', 'It works', [['Weapon', 'weapon'], ['Time at the table', 'took'], ['Best time', 'best'], ['Holes in the paper', 'hits']], [['Choose a weapon', 'do:pick']])
]);

// menu() = back to the main menu, or to the screen of it that is given, loadout() = open it and come back, see game/view.js
export function createAssemblyStage(host, { menu, loadout: pack, crates, music }) {
  const list = carried.filter(({ id }) => ROUTINES[id] && isShown('weapons', id)), heat = createHeat(12), works = new Map();
  const shooter = createShooter({ room: 'range', weapons: list, work: async (s, gun, kind) => {
    const work = await createHandwork(s, gun, { round: kind.data.round, rounds: ROUNDS, spring: ROUTINES[kind.id].spring, holds: ROUTINES[kind.id].holds, sound: (id, values) => shooter.sfx.play(id, values), onCue: what => { if (what === 'ready') rise = RISE; } });
    works.set(kind.id, work);
    return work;
  } });
  let range = null, body = null, rise = 0, empty = 0, took = 0, helped = false;   // helped = the hands did something alone, it is no time to keep
  const work = () => works.get(shooter.kind.id);
  // Everything lies on the table and the hands beside it
  function reset() {
    const { routine } = ROUTINES[shooter.kind.id], { person, data } = stage, one = work();
    if (one.on) one.leave();
    shooter.renew(); range.newPaper(); shooter.gun.bodies.clear();
    rise = empty = took = 0; helped = false;
    person.yaw = person.pitch = person.leaning = 0; person.crouching = false;
    one.play(routine({ chance: Math.random }), START);
    Object.assign(data, { begun: false, over: false, testing: false, working: true, slow: '', act: null, steps: one.score.chapters.map(c => c.t), length: one.score.length });
    for (let i = 0; i < 12; i++) hands(0.06, i ? 0 : 1e-4);   // the player is bent over it at once
    body.show(false);
    tell();
  }
  function hands(dt, real = dt) { stage.person.update(dt, { x: 0, y: 0 }, false, false); shooter.update(real, stage); shooter.after(real, stage); }
  function tell() {
    const one = work(), { data } = stage;
    data.chapter = one.on ? one.chapter : ''; data.at = one.on ? one.t : data.length;
    data.hints = !one.on ? [['', data.testing ? 'Test it on the paper' : '']] : rise ? [] : [['Space', 'Do it for me'], [keys.name('slow'), 'Slow motion']];
    data.act = one.act && Object.assign(data.act ?? {}, { text: tr(one.act.text, ...one.act.with), way: one.act.way, k: one.k, held: one.held });
    data.slow = shooter.slow ? tr('Time runs {0} times slower', shooter.slow) : '';
  }
  // From the table to the eyes: the weapon is the player's again
  function raise(dt) {
    const one = work(), { person, data } = stage;
    if (!rise) return;
    if (person.focus) person.focus = null;
    rise = Math.max(0, rise - dt);
    one.letLay(rise / RISE);
    if (!rise) { one.leave(); data.testing = true; data.working = false; body.show(true); }
  }
  let use = null;   // what an action of a screen does, for the pages of the menu too
  const page = NEW_MENU ? createMenu(host, { act: id => use({ snd: QUIET }, 'do', id, stage) }) : null;
  const stage = createStage3d(host, {
    look: LOOK,
    live: ['assembly'], guard: true, away: 'assembly-away', light: [0, 1.5, 0.1], person: { x: 0, z: -0.31 },
    data: { keys: KEYS, fps: 0, slow: '', hints: [], chapter: '', at: 0, length: 1, steps: [], testing: false, working: true, act: null, best: '', begun: false, over: false, loading: false, packing: false, picks: list.map(w => w.id), weapon: '', took: '', hits: '', shooter },
    actions: Object.fromEntries(Object.entries(shooter.actions).map(([id, keys]) => [id, KEPT.includes(id) ? keys : []])),
    async build(s) {
      shooter.join(s);
      range = await buildRange(s, shooter);
      s.scene.traverse(o => { if (o.isLight && o.castShadow) o.shadow.intensity = 0.72; });   // the arms are between the lamp and the hands, which have to be seen
      [body] = await Promise.all([createOwnBody(s), range.arm()]);
      shooter.each(gun => gun.weapon.on(e => { if (e.name === 'fire') heat.add(0.15); }));
      await paint();
      Object.defineProperties(Object.assign(stage, { range, shooter, reset }), { work: { get: work } });   // for tests
      reset();
    },
    frame(dt, s) {
      const real = dt / s.loop.speed, { data } = s, one = work(), press = s.input.down('fire'), alone = one.on && s.input.down('help'), n = Math.max(1, Math.ceil(dt / STEP));
      if (one.on) { if (press && !one.held) one.click(); one.held = press; one.alone = alone; if (alone) helped = true; }
      // Small steps also when the hands hurry or the picture is slow, so that nothing is passed over
      for (let i = 0; i < n; i++) { shooter.update(dt / n, s); if (i === n - 1) body.pose(dt, shooter.gun.hands.arms); raise(dt / n); shooter.after(dt / n, s); }
      range.update(dt);
      body.draw(dt);
      if (alone && one.on && !rise) s.loop.speed = FAST;
      if (one.on) took += real;
      heat.update(real); music.feel(heat.now); music.update(real);
      tell();
      data.fps = s.loop.fps;
      if (!data.testing || shooter.rounds) return;
      if ((empty += real) < STAY) return;
      const holes = range.holes().length, best = keepBest(shooter.kind.id, helped ? 0 : took);
      Object.assign(data, { over: true, weapon: shooter.kind.name, took: helped ? tr('{0} s, with help', took.toFixed(1)) : `${took.toFixed(1)} s`, best: best ? `${best.toFixed(1)} s` : 'None yet', hits: tr('{0} of {1}', holes, ROUNDS) });
      achieve(shooter.sfx)('build', { weapon: shooter.kind.id, helped });
      telemetry.tell('weapon_built', { weapon: shooter.kind.id, helped, seconds: Math.round(took * 10) / 10 });
      s.show('assembly-over');
    },
    paint() { page?.frame(); },
    onScreen(id, s) { page?.show(id); music.menu(id !== 'assembly', s.data.begun); behind(s, !['assembly', 'assembly-pick'].includes(id)); if (id === 'assembly') s.data.begun = true; else shooter.letGo(); },
    onUse: use = (el, kind, id, s) => {
      if (kind !== 'do') return;
      s.uiSounds.use(el);
      if (id === 'continue') s.enter('assembly');
      else if (id === 'again') { reset(); s.enter('assembly'); }
      else if (id === 'pick') { reset(); s.show('assembly-pick'); }
      else if (id.startsWith('take-')) begin(list[id.slice(5)].id);
      else if (id === 'settings' || id === 'controls') s.show('assembly-' + id);
      else if (id === 'loadout') pack();
      else if (id === 'music') music.toggle();
      else if (id === 'crates') crates();
      else if (id === 'menu') menu();
      else if (id === 'modes') menu('menu-modes');
      else if (id === 'back') s.show(home());
      else shooter.use(id);
      return false;
    }
  });
  page?.join(stage);
  function begin(id) {
    if (id !== shooter.kind.id) { if (work().on) work().leave(); shooter.settle(id); reset(); }
    stage.enter('assembly');
  }
  const home = () => { const { begun, over } = stage.data; return over ? 'assembly-over' : begun ? 'assembly-away' : 'assembly-pick'; };
  // The skin the player has on the weapon. Things on it would be in the way of the hands
  const paint = () => Promise.all(shooter.guns.map((gun, i) => wrap(gun.coat, loadout.painted(list[i].id), texture => stage.picture.ready(texture)).catch(console.error)));
  return Object.assign(stage, {
    sound: shooter.sound, home,
    equip: () => shooter.equip().then(paint),
    // From the main menu: a routine that was left in the middle waits there
    fresh() { if (stage.data.over) reset(); }
  });
}

// Assembly view: a weapon is chosen, then two hands clear it, take it apart, rest, put it together, fill the magazine and load it by themselves. The player holds Space to hurry them and fires the test shots
import { createStage3d } from 'engine';
import { LOOK } from '../game/look.js';
import { buildRange } from '../range/build.js';
import { loadout } from '../range/loadout.js';
import { createShooter } from '../range/shooter.js';
import { carried } from '../range/weapons.js';
import { finishOf } from '../weapons/finishes.js';
import { createOwnBody } from '../game/body.js';
import { createHeat } from '../game/tension.js';
import { aimAtHip } from '../ui/crosshair.js';
import { behind, controlsScreen, graphicsScreen, overScreen, pauseScreen, pickScreen, screen, settingsScreen } from '../ui/menu.js';
import { createHandwork } from './hands.js';
import * as glock19 from './glock-19.js';

// Weapons that can be chosen, by their ids in range/weapons.js. Another one = its routine here and its grips in grips.js
export const ROUTINES = { 'glock-19': glock19 };
const FAST = 2.4, STEP = 1 / 45, RISE = 0.5, STAY = 1.3;   // Space; the longest step of the hands, s; from the table to the eyes, s; after the last shot, s
const KEYS = [[[['Space'], 'Hold: faster hands'], [['T'], 'Slow motion'], [['Wheel'], 'How slow'], [['Mouse'], 'Look around a little']], [[['Left button'], 'Test shot'], [['Right button'], 'Aim'], [['W', 'A', 'S', 'D'], 'Walk'], [['Esc'], 'Pause']]];
const KEPT = ['fire', 'slow', 'help'];   // controls of the shooter that mean something here

export const screens = () => [
  pickScreen('assembly-pick', 'Assembly', 'Weapon assembly', Object.keys(ROUTINES)),
  screen('assembly', 'Assembly', [
    ['text', { name: 'Speed', a: 'lt', x: 10, y: 6, w: 60, h: 12, text: '{fps} fps', font: 'small', color: '#9aa097', edge: 'none' }],
    ['assembly-steps', { a: 'ct', x: 0, y: 10, w: 220, h: 26 }],
    ['hud-rounds', { a: 'cb', x: 0, y: -10, w: 92, h: 30, show: 'testing' }],
    ['text', { name: 'Slow motion', a: 'lb', x: 11, y: -10, w: 200, h: 14, text: '{slow}', font: 'small' }],
    ['hud-hints', { a: 'cb', x: 0, y: -52, w: 400, h: 14, load: false }]
  ]),
  pauseScreen('assembly-away', 'Assembly', [['Start again', 'do:again']], [['Gloves', 'gloves']]),
  settingsScreen('assembly-settings', 'Assembly, settings'),
  graphicsScreen('assembly-graphics', 'Assembly, graphics'),
  controlsScreen('assembly-controls', 'Assembly, controls', KEYS),
  overScreen('assembly-over', 'Assembly, over', 'It works', [['Weapon', 'weapon'], ['Time at the table', 'took'], ['Holes in the paper', 'hits']], [['Choose a weapon', 'do:pick']])
];

// menu() = back to the main menu, loadout() = open it and come back, see game/view.js
export function createAssemblyStage(host, { menu, loadout: pack, music }) {
  const list = carried.filter(({ id }) => ROUTINES[id]), heat = createHeat(12), works = new Map();
  const shooter = createShooter({ room: 'range', weapons: list, work: async (s, gun, kind) => {
    const work = await createHandwork(s, gun, { round: kind.data.round, rounds: ROUTINES[kind.id].ROUNDS, sound: (id, values) => shooter.sfx.play(id, values), onCue: what => { if (what === 'ready') rise = RISE; } });
    works.set(kind.id, work);
    return work;
  } });
  let range = null, body = null, rise = 0, empty = 0, took = 0;
  const work = () => works.get(shooter.kind.id);
  // Everything lies on the table and the hands beside it
  function reset() {
    const { START, routine } = ROUTINES[shooter.kind.id], { person, data } = stage, one = work();
    if (one.on) one.leave();
    shooter.renew(); range.newPaper(); shooter.gun.bodies.clear();
    rise = empty = took = 0;
    person.yaw = person.pitch = person.leaning = 0; person.crouching = false;
    one.play(routine({ chance: Math.random }), START);
    Object.assign(data, { begun: false, over: false, testing: false, slow: '', steps: one.score.chapters.map(c => c.t), length: one.score.length });
    for (let i = 0; i < 12; i++) hands(0.06, i ? 0 : 1e-4);   // the player is bent over it at once
    body.show(false);
    tell();
  }
  function hands(dt, real = dt) { stage.person.update(dt, { x: 0, y: 0 }, false, false); shooter.update(real, stage); shooter.after(real, stage); }
  function tell() {
    const one = work(), { data } = stage;
    data.chapter = one.on ? one.chapter : ''; data.at = one.on ? one.t : data.length;
    data.hints = !one.on ? [['', data.testing ? 'Test it on the paper' : '']] : rise ? [] : [['Space', 'Faster'], ['T', 'Slow motion']];
    data.slow = shooter.slow ? `Time runs ${shooter.slow} times slower` : '';
  }
  // From the table to the eyes: the weapon is the player's again
  function raise(dt) {
    const one = work(), { person, data } = stage;
    if (!rise) return;
    if (person.focus) person.focus = null;
    rise = Math.max(0, rise - dt);
    one.letLay(rise / RISE);
    if (!rise) { one.leave(); data.testing = true; body.show(true); }
  }
  const stage = createStage3d(host, {
    look: LOOK,
    live: ['assembly'], away: 'assembly-away', light: [0, 1.5, 0.1], person: { x: 0, z: -0.31 },
    data: { fps: 0, slow: '', hints: [], chapter: '', at: 0, length: 1, steps: [], testing: false, begun: false, over: false, loading: false, packing: false, weapon: '', took: '', hits: '', shooter },
    actions: Object.fromEntries(Object.entries(shooter.actions).map(([id, keys]) => [id, KEPT.includes(id) ? keys : []])),
    async build(s) {
      shooter.join(s);
      range = await buildRange(s, shooter);
      s.scene.traverse(o => { if (o.isLight && o.castShadow) o.shadow.intensity = 0.72; });   // the arms are between the lamp and the hands, which have to be seen
      [body] = await Promise.all([createOwnBody(s), range.arm()]);
      shooter.each(gun => gun.weapon.on(e => { if (e.name === 'fire') heat.add(0.15); }));
      await paint();
      Object.assign(stage, { range, shooter, reset, get work() { return work(); } });   // for tests
      reset();
    },
    frame(dt, s) {
      const real = dt / s.loop.speed, { data } = s, n = Math.max(1, Math.ceil(dt / STEP));
      // Small steps also when the hands hurry or the picture is slow, so that nothing is passed over
      for (let i = 0; i < n; i++) { shooter.update(dt / n, s); if (i === n - 1) body.pose(dt, shooter.gun.hands.arms); raise(dt / n); shooter.after(dt / n, s); }
      range.update(dt);
      body.draw(dt);
      if (work().on && !rise && s.input.down('help')) s.loop.speed = FAST;
      if (work().on) took += real;
      heat.update(real); music.feel(heat.now); music.update(real);
      tell();
      data.fps = s.loop.fps;
      if (!data.testing || shooter.rounds) return;
      if ((empty += real) < STAY) return;
      const holes = range.holes().length, { START, ROUNDS } = ROUTINES[shooter.kind.id];
      Object.assign(data, { over: true, weapon: shooter.kind.name, took: `${Math.round(took)} s`, hits: `${holes} of ${START.rounds - 1 + ROUNDS + 1}` });
      s.show('assembly-over');
    },
    paint(g, w, h, s) { if (s.ui.screen === 'assembly' && s.data.testing) aimAtHip(g, w, h, s.person, shooter); },
    onScreen(id, s) { music.menu(id !== 'assembly', s.data.begun); behind(s, !['assembly', 'assembly-pick'].includes(id)); if (id === 'assembly') s.data.begun = true; else shooter.letGo(); },
    onUse(el, kind, id, s) {
      if (kind !== 'do') return;
      s.uiSounds.use(el);
      if (id === 'continue') s.enter('assembly');
      else if (id === 'again') { reset(); s.enter('assembly'); }
      else if (id === 'pick') { reset(); s.show('assembly-pick'); }
      else if (id.startsWith('take-')) begin(id.slice(5));
      else if (id === 'settings' || id === 'controls') s.show('assembly-' + id);
      else if (id === 'loadout') pack();
      else if (id === 'music') music.toggle();
      else if (id === 'menu') menu();
      else if (id === 'back') s.show(home());
      else shooter.use(id);
      return false;
    }
  });
  function begin(id) {
    if (id !== shooter.kind.id) { shooter.settle(id); reset(); }
    stage.enter('assembly');
  }
  const home = () => { const { begun, over } = stage.data; return over ? 'assembly-over' : begun ? 'assembly-away' : 'assembly-pick'; };
  // The skin the player has on the weapon. Things on it would be in the way of the hands
  const paint = () => Promise.all(shooter.guns.map((gun, i) => gun.coat.put(finishOf(loadout.fitted(list[i].id, 'finish')), texture => stage.picture.ready(texture)).catch(console.error)));
  return Object.assign(stage, {
    sound: shooter.sound, home,
    equip: () => shooter.equip().then(paint),
    // From the main menu: a routine that was left in the middle waits there
    fresh() { if (stage.data.over) reset(); }
  });
}

// Range view: the player stands at the table, walks, leans, aims and shoots weapons from weapons.js into the paper
import { createStage3d } from 'engine';
import { buildRange } from './build.js';
import { bestScore } from '../arena/best.js';
import { KEYS, createShooter } from './shooter.js';
import { aimAtHip } from '../ui/crosshair.js';
import { layTable } from '../game/table.js';
import { createHeat } from '../game/tension.js';
import { createPortrait } from '../game/portrait.js';
import { createShowcase } from '../game/showcase.js';
import { desk } from '../ui/loadout.js';
import { behind, characterScreen, controlsScreen, loadoutScreen, mainScreen, pauseScreen, screen, settingsScreen } from '../ui/menu.js';

// Filling magazines (F) and taking the weapon apart (N) at the table are hidden from the player, they were not fun. true brings both back with their keys and hints
const TABLE_WORK = false;
const CONTROLS = [[...KEYS[0], [['G'], 'New paper, in the range']], [...KEYS[1], ...TABLE_WORK ? [[['F'], 'Table: magazine'], [['N'], 'Table: take apart']] : []]];
export const screens = () => [
  mainScreen('menu', 'Main menu', 'MakeItQuick', [['Arena', 'do:arena', '{arena_note}', { loads: 'loading' }], ['1 v 1', 'do:duel', 'The computer or a friend, first to five rounds', { loads: 'duel_loading' }], ['Range', 'do:range', TABLE_WORK ? 'Paper at 10 metres and a table to work at' : 'Paper at 10 metres', { loads: 'range_loading' }]]),
  loadoutScreen('menu-loadout', 'Main menu, loadout'),
  characterScreen('menu-character', 'Main menu, character'),
  settingsScreen('menu-settings', 'Main menu, settings'),
  controlsScreen('menu-controls', 'Main menu, controls', CONTROLS),
  screen('range', 'Range', [
    ['text', { name: 'Speed', a: 'lt', x: 10, y: 6, w: 60, h: 12, text: '{fps} fps', font: 'small', color: '#9aa097', edge: 'none' }],
    ['hud-plate', { a: 'ct', x: 0, y: 7, w: 66, h: 40, over: 'Paper', value: 'holes', under: 'holes' }],
    ['hud-rounds', { a: 'cb', x: 0, y: -10, w: 92, h: 30 }],
    ['hud-weapons', { a: 'rb', x: -11, y: -8, w: 130, h: 100 }],
    ['text', { name: 'Slow motion', a: 'lb', x: 11, y: -10, w: 200, h: 14, text: '{slow}', font: 'small' }],
    ['hud-hints', { a: 'cb', x: 0, y: -52, w: 400, h: 14 }]
  ]),
  pauseScreen('range-away', 'Range', [['New paper', 'do:paper']]),
  settingsScreen('range-settings', 'Range, settings'),
  controlsScreen('range-controls', 'Range, controls', CONTROLS)
];

// Speed of the picture on the player's computer, for README: after 5 s of walking at one quality it is saved to the database as `trial/range-<quality>`
function createMeter() {
  let quality = '', time = 0, slow = 0, frames = 0;
  return (dt, { picture }) => {
    if (quality !== picture.quality) { quality = picture.quality; time = -2; frames = slow = 0; }   // the first 2 s after a change do not count
    const before = time;
    time += dt;
    if (time < 0 || before >= 5) return;
    frames++; slow = Math.max(slow, dt);
    if (time < 5) return;
    const gl = picture.renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), { w, h } = picture.size;
    const doc = { fps: Math.round(frames / time), slowest: Math.round(slow * 1000), size: `${w} x ${h}`, gpu: String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), at: new Date().toISOString() }, id = quality;
    window.claude?.use?.('db').then(db => db?.doc('trial/range-' + id).set(doc)).catch(console.error);
  };
}

// What the mouse does at the table, by what the left hand is doing
const TAKE = [['Left button', 'Hold to take a round'], ['Space', 'Do it for me'], ['F', 'Stop']];
const HINTS = { free: TAKE, reach: TAKE, carry: [['', 'Bring it over the magazine']], offer: [['', 'Down to press, then right to slide it in']] };

// The range is also what is seen behind the main menu and the loadout. menu(), arena(), duel(), range() and loadout() are what the game does when they are asked for, back() = from a screen of the menu, packed() = the loadout was left, see game/view.js.
// data.visiting = the loadout is open from the pause of some place, its music goes on
export function createRangeStage(host, { menu, arena, duel, range: play, loadout, back, packed, music }) {
  const meter = createMeter(), heat = createHeat(12), shooter = createShooter({ room: 'range', table: TABLE_WORK });
  let range = null, table = null, showcase = null, portrait = null, seen = 0, out = false, arming = null;   // out = in the main menu
  // The menu is seen before there are weapons, they come while the player is in it
  const arm = () => arming ??= range.arm().then(() => stage.settle());
  const stage = createStage3d(host, {
    live: ['range'], away: 'range-away', light: [0, 1.5, 0.1], data: { fps: 0, holes: 0, slow: '', hints: [], begun: false, loading: false, duel_loading: false, range_loading: false, packing: false, visiting: false, arena_note: '', shooter }, person: { x: 0, z: 0.05 },
    actions: { ...shooter.actions, paper: ['KeyG', 'Pad3'] },
    async build(s) {
      shooter.join(s);
      const laid = layTable(s);   // its models are downloaded while the surfaces are computed
      laid.catch(() => {});       // it fails below
      range = stage.range = await buildRange(s, shooter);
      shooter.each(gun => gun.weapon.on(e => { if (e.name === 'fire') heat.add(0.15); }));
      stage.shooter = shooter;
      table = await laid;
      showcase = createShowcase(s); portrait = createPortrait(s);
    },
    frame(dt, s) {
      table.glide(dt / s.loop.speed);
      meter(dt / s.loop.speed, s);
      shooter.update(dt, s);
      if (shooter.pressed(s, 'paper')) range.newPaper();
      range.update(dt);
      shooter.after(dt, s);
      const real = dt / s.loop.speed;
      heat.update(real); music.feel(heat.now); music.update(real);
      const { bench, kind, slow } = shooter;
      s.data.holes = range.holes().length;
      s.data.slow = slow ? `Time runs ${slow} times slower` : '';
      // Work at the table: how it goes and what the mouse does now, or that there is something to do
      s.data.hints = shooter.clearing ? [['', 'It must be empty first']] : bench.on ? bench.text ? [['', bench.text]] : [['', `${bench.count} of ${kind.full}`], ...HINTS[bench.phase] ?? []]
        : bench.near && !shooter.busy ? [...kind.fills ? [['F', 'Fill a magazine']] : [], ...shooter.strips ? [['N', 'Take it apart']] : []] : [];
      s.data.fps = s.loop.fps;
    },
    paint(g, w, h, s) {
      if (s.ui.screen === 'range') return aimAtHip(g, w, h, s.person, shooter);
      if (!out) return;
      const t = performance.now(); (showcase.on ? showcase : portrait.on ? portrait : table).look(Math.min(0.1, (t - seen) / 1000)); seen = t;
    },
    onScreen(id, s) {
      const was = out;
      const packing = showcase.on || portrait.on, hangs = id === 'menu-loadout', stands = id === 'menu-character';
      out = id.startsWith('menu');
      if (!s.data.visiting) music.enter(out ? 'menu' : 'range');
      music.behind(s.data.visiting || !out && id !== 'range');
      behind(s, !['range', 'menu', 'menu-loadout', 'menu-character'].includes(id));
      // What goes away first gives back the lamps
      if (showcase.on && !hangs) showcase.show(false);
      if (portrait.on && !stands) portrait.show(false);
      if (hangs && !showcase.on) showcase.show(true);
      if (stands && !portrait.on) portrait.show(true);
      if (packing && !hangs && !stands) packed();
      if (out && !was) { table.show(true); const best = bestScore(); s.data.arena_note = best ? `Waves of dummies, best score ${best}` : 'Waves of dummies run at you'; }
      if (id === 'range') { s.data.begun = true; if (was) table.leave(); } else { shooter.letGo(); if (was && !out) table.show(false); }
    },
    onUse(el, kind, id, s) {
      if (kind !== 'do') return;
      s.uiSounds.use(el);
      if (id === 'continue') s.enter('range');
      else if (id === 'range') play();
      else if (id === 'arena') arena();
      else if (id === 'duel') duel();
      else if (id === 'menu') menu();
      else if (id === 'loadout') { if (out) s.show('menu-loadout'); else loadout(); }
      else if (id === 'settings' || id === 'controls') s.show((out ? 'menu-' : 'range-') + id);
      else if (id === 'back') { if (out) back(); else s.show('range-away'); }
      else if (id === 'slot-character') s.show('menu-character');
      else if (id.startsWith('slot-')) { desk.open(id.slice(5)); if (s.ui.screen !== 'menu-loadout') s.show('menu-loadout'); }
      else if (id === 'paper') { range.newPaper(); s.enter('range'); }
      else shooter.use(id);
      return false;
    }
  });
  return Object.assign(stage, { sound: shooter.sound, arm, equip: () => arm().then(() => shooter.equip()) });
}

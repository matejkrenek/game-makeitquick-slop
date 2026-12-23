// Range view: the player stands at the table, walks, leans, aims and shoots weapons from weapons.js into the paper
import { createStage3d } from 'engine';
import { buildRange } from './build.js';
import { KEYS, createShooter } from './shooter.js';
import { carried } from './weapons.js';
import { aimAtHip } from '../ui/crosshair.js';
import { behind, controlsScreen, pauseScreen, screen, settingsScreen } from '../ui/menu.js';

export const screens = () => [
  screen('range', 'Range', [
    ['text', { name: 'Speed', a: 'lt', x: 10, y: 6, w: 60, h: 12, text: '{fps} fps', font: 'small', color: '#9aa097', edge: 'none' }],
    ['hud-plate', { a: 'ct', x: 0, y: 7, w: 66, h: 40, over: 'Paper', value: 'holes', under: 'holes' }],
    ['hud-rounds', { a: 'cb', x: 0, y: -10, w: 92, h: 30 }],
    ['hud-weapons', { a: 'rb', x: -11, y: -8, w: 130, h: 100 }],
    ['text', { name: 'Slow motion', a: 'lb', x: 11, y: -10, w: 200, h: 14, text: '{slow}', font: 'small' }],
    ['hud-hints', { a: 'cb', x: 0, y: -52, w: 400, h: 14 }]
  ]),
  pauseScreen('range-away', 'Range', [['New paper', 'do:paper']], carried),
  settingsScreen('range-settings', 'Range, settings'),
  controlsScreen('range-controls', 'Range, controls', [[...KEYS[0], [['G'], 'New paper']], [...KEYS[1], [['F'], 'Table: magazine'], [['N'], 'Table: take apart']]])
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

export function createRangeStage(host) {
  const meter = createMeter(), shooter = createShooter({ room: 'range', table: true });
  let range = null;
  const stage = createStage3d(host, {
    live: ['range'], away: 'range-away', light: [0, 1.5, 0.1], data: { fps: 0, holes: 0, slow: '', hints: [], begun: false, shooter }, person: { x: 0, z: 0.05 },
    actions: { ...shooter.actions, paper: ['KeyG', 'Pad3'] },
    async build(s) {
      range = stage.range = await buildRange(s, shooter);
      stage.shooter = shooter;
    },
    frame(dt, s) {
      meter(dt / s.loop.speed, s);
      shooter.update(dt, s);
      if (shooter.pressed(s, 'paper')) range.newPaper();
      range.update(dt);
      shooter.after(dt, s);
      const { bench, kind, slow } = shooter;
      s.data.holes = range.holes().length;
      s.data.slow = slow ? `Time runs ${slow} times slower` : '';
      // Work at the table: how it goes and what the mouse does now, or that there is something to do
      s.data.hints = shooter.clearing ? [['', 'It must be empty first']] : bench.on ? bench.text ? [['', bench.text]] : [['', `${bench.count} of ${kind.full}`], ...HINTS[bench.phase] ?? []]
        : bench.near && !shooter.busy ? [...kind.fills ? [['F', 'Fill a magazine']] : [], ...shooter.strips ? [['N', 'Take it apart']] : []] : [];
      s.data.fps = s.loop.fps;
    },
    paint(g, w, h, s) { if (s.ui.screen === 'range') aimAtHip(g, w, h, s.person, shooter); },
    onScreen(id, s) { behind(s, id !== 'range'); if (id === 'range') s.data.begun = true; else shooter.letGo(); },
    onUse(el, kind, id, s) {
      if (kind !== 'do') return;
      s.uiSounds.use(el);
      if (id === 'continue') s.enter('range');
      else if (id === 'settings' || id === 'controls') s.show('range-' + id);
      else if (id === 'back') s.show('range-away');
      else if (id === 'paper') { range.newPaper(); s.enter('range'); }
      else shooter.use(id);
      return false;
    }
  });
  return Object.assign(stage, { sound: shooter.sound });
}
// A view of the bar on the left around a stage. It is made when it is first opened
export function createStageView(root, create, name) {
  let stage = null;
  const note = Object.assign(document.createElement('p'), { textContent: 'Loading…' });   // surfaces take a few seconds to compute
  note.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;color:var(--dim)';
  root.append(note);
  return {
    show() {
      stage ??= create(root);
      stage.start().then(() => { note.remove(); stage.sound(true); }, e => { console.error(e); note.textContent = `${name} did not load: ${e.message}`; });
    },
    hide() { stage?.sound(false); stage?.stop(); }
  };
}
export const createRangeView = root => createStageView(root, createRangeStage, 'The range');

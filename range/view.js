// Range view: the player stands at the table, walks, leans, aims and shoots weapons from weapons.js into the paper
import { createElement as E, createStage3d, VERSION } from 'engine';
import { buildRange } from './build.js';
import { skins } from '../weapons/glock-19/grips.js';
import { CONTROLS, createShooter } from './shooter.js';

export const screen = (id, name, els) => ({ id, name, under: '', pan: 0, music: '', v: VERSION, els: els.map(([type, el], i) => ({ id: `${id}-${i}`, ...E(type, el) })) });
// How much shots shake the screen and make the ears ring, and quality of the picture. For the paused screen of every place
export const choices = () => [
  ...['off', 'mild', 'full'].map((e, i) => ['button', { name: 'Effects ' + e, a: 'ct', x: -94 + i * 94, y: 24, w: 88, h: 20, text: 'Shake: ' + e, font: 'small', look: 'panel', align: 0.5, action: 'do:effects-' + e }]),
  ...['auto', 'high', 'medium', 'low'].map((q, i) => ['button', { name: 'Quality ' + q, a: 'cb', x: -114 + i * 76, y: -24, w: 70, h: 20, text: q[0].toUpperCase() + q.slice(1), font: 'small', look: 'panel', align: 0.5, action: 'do:quality-' + q }])
];
export const screens = () => [
  screen('range', 'Range', [['text', { name: 'Speed', a: 'rt', x: -8, y: 6, w: 160, h: 14, text: '{fps} fps', font: 'small', align: 1, edge: 'outline' }],
    ['text', { name: 'Holes', a: 'lt', x: 8, y: 6, w: 200, h: 14, text: 'Holes: {holes}', font: 'small', align: 0, edge: 'outline' }],
    ['text', { name: 'Weapon', a: 'rb', x: -8, y: -10, w: 240, h: 14, text: '{gun}', font: 'small', align: 1, edge: 'outline' }],
    ['text', { name: 'Slow motion', a: 'cb', x: 0, y: -10, w: 300, h: 14, text: '{slow}', font: 'small', align: 0.5, edge: 'outline' }],
    ['text', { name: 'Table', a: 'cb', x: 0, y: -28, w: 600, h: 14, text: '{table}', font: 'small', align: 0.5, edge: 'outline' }]]),
  screen('range-away', 'Range, paused', [
    ['text', { name: 'Start', a: 'cc', x: 0, y: -58, w: 320, h: 24, text: 'Click to walk', font: 'big', align: 0.5, edge: 'outline' }],
    ...[...CONTROLS, 'R to load, X to unload, G for new paper, I to look the weapon over', 'At the table F to fill a magazine, N to take the weapon apart', 'T for slow motion, wheel changes it', 'V for another sight, H for other gloves', 'Esc to stop']
      .map((text, i) => ['text', { name: 'Controls ' + (i + 1), a: 'cc', x: 0, y: -34 + i * 15, w: 420, h: 14, text, font: 'small', align: 0.5, edge: 'outline' }]),
    ...skins.map((s, i) => ['button', { name: 'Gloves ' + s.id, a: 'cb', x: -94 + i * 94, y: -50, w: 88, h: 20, text: s.name, font: 'small', look: 'panel', align: 0.5, action: 'do:gloves-' + s.id }]),
    ...choices()
  ])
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
const TAKE = 'Hold left to take a round, Space does it for you, F to stop';
const HINTS = { free: TAKE, reach: TAKE, carry: 'Bring it over the magazine', offer: 'Down to press, then right to slide it in' };

export function createRangeStage(host) {
  const meter = createMeter(), shooter = createShooter({ room: 'range', table: true });
  let range = null;
  const stage = createStage3d(host, {
    live: ['range'], away: 'range-away', light: [0, 1.5, 0.1], data: { fps: 0, holes: 0, slow: '', table: '', gun: '' }, person: { x: 0, z: 0.05 },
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
      const can = [kind.fills && 'F to fill a magazine', shooter.strips && 'N to take it apart'].filter(Boolean).join(', ');
      s.data.table = shooter.clearing ? 'It must be empty first' : bench.on ? bench.text ?? `${bench.count} of ${kind.full}.  ${HINTS[bench.phase] ?? ''}` : bench.near && !shooter.busy ? can : '';
      s.data.gun = shooter.label;
      s.data.fps = s.loop.fps;
    },
    onScreen(id) { if (id !== 'range') shooter.letGo(); },
    onUse(el, kind, id, s) {
      if (kind !== 'do') return;
      if (shooter.use(id)) return false;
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

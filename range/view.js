// Range view: the player stands at the table, walks, aims and shoots the Glock into the paper
import { createElement as E, createSampler, createStage3d, createWeaponSound, VERSION } from 'engine';
import { mechanics } from '../weapons/glock-19/mechanics.js';
import { buildRange } from './build.js';

const QUALITY = ['auto', 'high', 'medium', 'low'];
const screen = (id, name, els) => ({ id, name, under: '', pan: 0, music: '', v: VERSION, els: els.map(([type, el], i) => ({ id: `${id}-${i}`, ...E(type, el) })) });
export const screens = () => [
  screen('range', 'Range', [['text', { name: 'Speed', a: 'rt', x: -8, y: 6, w: 160, h: 14, text: '{fps} fps', font: 'small', align: 1, edge: 'outline' }],
    ['text', { name: 'Holes', a: 'lt', x: 8, y: 6, w: 200, h: 14, text: 'Holes: {holes}', font: 'small', align: 0, edge: 'outline' }],
    ['text', { name: 'Slow motion', a: 'cb', x: 0, y: -10, w: 300, h: 14, text: '{slow}', font: 'small', align: 0.5, edge: 'outline' }]]),
  screen('range-away', 'Range, paused', [
    ['text', { name: 'Start', a: 'cc', x: 0, y: -20, w: 320, h: 24, text: 'Click to walk', font: 'big', align: 0.5, edge: 'outline' }],
    ['text', { name: 'Controls', a: 'cc', x: 0, y: 4, w: 420, h: 16, text: 'WASD to walk, right button to aim, left to shoot', font: 'small', align: 0.5, edge: 'outline' }],
    ['text', { name: 'Controls 2', a: 'cc', x: 0, y: 20, w: 420, h: 16, text: 'R to load, G for new paper, Esc to stop', font: 'small', align: 0.5, edge: 'outline' }],
    ['text', { name: 'Controls 3', a: 'cc', x: 0, y: 36, w: 420, h: 16, text: 'T for slow motion, the wheel changes how slow', font: 'small', align: 0.5, edge: 'outline' }],
    ...QUALITY.map((q, i) => ['button', { name: 'Quality ' + q, a: 'cb', x: -114 + i * 76, y: -24, w: 70, h: 20, text: q[0].toUpperCase() + q.slice(1), font: 'small', look: 'panel', align: 0.5, action: 'do:quality-' + q }])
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

const SLOW = [5, 10, 25, 50, 100, 200];   // how many times slower
const RELOAD = mechanics.demos.find(d => d.id === 'reload').script.filter(([t]) => t > 0.2);   // until there are hands: the same moves the Objects view plays

export function createRangeStage(host) {
  const meter = createMeter(), sfx = createSampler({ room: 'range' }), before = {};
  let range = null, voice = null, sleeve = null, slow = 0, last = 2, script = null;
  // Read every frame, not in the fixed steps, those are rare in slow motion
  const pressed = (s, action) => { const now = s.input.down(action), was = before[action]; before[action] = now; return now && !was; };
  function load() {
    const { gun } = range, { state } = gun.weapon;
    if (script) return;
    const from = state.t - 0.2, open = state.stop.held, had = state.magazine;
    script = RELOAD.filter(([, what]) => (open || what !== 'thumb') && (had || what !== 'catch')).map(([t, ...rest]) => [from + t, ...rest]);
  }
  function play(weapon) {
    while (script?.length && weapon.state.t >= script[0][0]) {
      const [, what, value] = script.shift();
      weapon[what](what === 'insert' ? weapon.magazine(value) : value);
    }
    if (script?.length === 0) script = null;
  }
  const stage = createStage3d(host, {
    live: ['range'], away: 'range-away', light: [0, 1.5, 0.1], data: { fps: 0, holes: 0, slow: '' }, person: { x: 0, z: 0.05 },
    actions: { fire: ['Mouse0', 'Pad7'], load: ['KeyR', 'Pad2'], paper: ['KeyG', 'Pad3'], slow: ['KeyT', 'Pad1'] },
    async build(s) {
      range = stage.range = await buildRange(s);
      sfx.prepare();
      s.person.onStep = (foot, speed) => sfx.play('step', { force: Math.min(1, 0.25 + speed * 0.3) }, { pan: foot ? 0.15 : -0.15 });
    },
    frame(dt, s) {
      const { gun } = range, real = dt / s.loop.speed;
      meter(real, s);
      if (pressed(s, 'load')) load();
      if (pressed(s, 'paper')) range.newPaper();
      if (pressed(s, 'slow')) slow = slow ? 0 : SLOW[last];
      if (s.input.wheel && slow) { last = Math.max(0, Math.min(SLOW.length - 1, last - Math.sign(s.input.wheel))); slow = SLOW[last]; }
      s.input.wheel = 0;
      gun.trigger(s.input.down('fire') && !script);
      play(gun.weapon);
      range.update(dt);
      gun.update(dt);
      voice?.update(real);
      sleeve?.set({ speed: Math.min(1, s.person.speed * 0.25 + Math.hypot(...gun.recoil.turn) * 3) });
      s.loop.speed = slow ? 1 / slow : 1;
      s.data.holes = range.holes().length;
      s.data.slow = slow ? `Time runs ${slow} times slower` : '';
      s.data.fps = s.loop.fps;
    },
    onScreen(id) { if (id !== 'range') range?.gun.trigger(false); },
    onUse(el, kind, id, s) { if (kind === 'do' && id.startsWith('quality-')) { s.setQuality(id.slice(8)); return false; } }
  });
  return Object.assign(stage, {
    sound(on) {
      voice?.stop(); sleeve?.stop(); voice = sleeve = null;
      if (on) { voice = createWeaponSound(range.gun.weapon, sfx); sleeve = sfx.loop('sleeve-move'); } else sfx.stop();
    }
  });
}
export function createRangeView(root) {
  let stage = null;
  const note = Object.assign(document.createElement('p'), { textContent: 'Loading…' });   // surfaces take a few seconds to compute
  note.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;color:var(--dim)';
  root.append(note);
  return {
    show() {
      stage ??= createRangeStage(root);
      stage.start().then(() => { note.remove(); stage.sound(true); }, e => { console.error(e); note.textContent = 'The range did not load: ' + e.message; });
    },
    hide() { stage?.sound(false); stage?.stop(); }
  };
}
